-- 0002 · Partidas online com o servidor como juiz + correções de segurança.
-- Escrita para ser aplicada uma vez, mas é idempotente sempre que o Postgres permite
-- (if not exists / create or replace / drop policy if exists), para não quebrar se for reaplicada.
-- Detalhes e justificativas: docs/seguranca.md e docs/arquitetura-partidas.md §2.

-- =====================================================================================
-- 1. CORREÇÕES DE SEGURANÇA NO QUE JÁ EXISTE
-- =====================================================================================

-- 1.1 As views públicas são "auto-atualizáveis" e rodam com o dono (que ignora RLS).
-- No Supabase, os privilégios padrão do schema public dão ALL para anon/authenticated em
-- tabelas e views novas. Sem este revoke, um PATCH em /rest/v1/public_player_ratings
-- poderia alterar o rating de qualquer jogador (ou um DELETE em public_profiles apagar perfis).
revoke insert,update,delete,truncate,references,trigger on public.public_profiles,public.public_player_medals,public.public_player_ratings,public.public_player_titles from public,anon,authenticated;

-- 1.2 Tabelas: navegadores só leem (e só o que o RLS deixa). Toda escrita passa por funções
-- security definer ou pelo servidor (service role). Defesa em profundidade: hoje o RLS já
-- bloqueia, mas um "create policy ... for all" esquecido no futuro abriria escrita direta.
do $$declare t text;begin foreach t in array array['countries','states','cities','avatars','games','schools','ratings','matches','medals','user_medals','titles','profiles','user_roles','school_suggestions','school_change_requests','support_tickets','friendships','friend_request_events','blocks','reports','notifications','xp_events'] loop execute format('revoke insert,update,delete,truncate,references,trigger on public.%I from public,anon,authenticated',t);end loop;end$$;

-- 1.3 Perfil público: visitante sem login não vê turno, letra da turma nem "visto por último"
-- (nome + escola + série + turma + turno de um aluno de 13 anos diz onde e quando encontrá-lo).
-- Quem está logado continua vendo (rivalidade de turma). Mesmas colunas, mesmos tipos.
create or replace view public.public_profiles with(security_barrier=true) as
select id,public_name,user_code,user_code_slug,avatar_id,school_id,grade,
  case when auth.uid() is null then null else class_letter end as class_letter,
  case when auth.uid() is null then null else shift end as shift,
  level,
  case when auth.uid() is null then null else last_seen_at end as last_seen_at
from public.profiles p
where onboarding_completed and status='active' and not blocked_underage
  and not exists(select 1 from public.blocks b where b.blocker_id=p.id and b.blocked_id=auth.uid());

-- 1.4 Escolas sugeridas (ainda não aprovadas) e o id de quem sugeriu ficavam públicos.
-- Visitante: só aprovadas. Logado: aprovadas + as que ele mesmo sugeriu + equipe vê tudo.
-- (Políticas separadas porque has_role não pode ser executada por anon.)
alter policy public_read on public.schools to anon using (approved);
drop policy if exists school_read_authenticated on public.schools;
create policy school_read_authenticated on public.schools for select to authenticated using(approved or created_by=(select auth.uid()) or (select public.has_role((select auth.uid()),'admin')) or (select public.has_role((select auth.uid()),'moderator')));

-- 1.5 save_onboarding aceitava repetir etapas depois do cadastro concluído (onboarding_step=8):
-- dava para trocar a data de nascimento a qualquer momento (adulto virar "menor" e adicionar
-- menores), trocar o nome completo e trocar de turma sem a trava de 30 dias.
-- Trava no próprio perfil (vale para qualquer função, presente ou futura). Admin e service role passam.
create or replace function public.profile_guard() returns trigger language plpgsql set search_path=public as $$
begin
  if auth.uid() is null or coalesce(auth.role(),'')='service_role' or public.has_role(auth.uid(),'admin') then return new; end if;
  if old.onboarding_completed then
    if new.birth_date is distinct from old.birth_date then raise exception 'birth_date_locked'; end if;
    if new.full_name is distinct from old.full_name then raise exception 'name_locked'; end if;
    if (new.grade,new.class_letter,new.shift) is distinct from (old.grade,old.class_letter,old.shift)
       and new.class_changed_at is not distinct from old.class_changed_at then raise exception 'class_locked'; end if;
  end if;
  return new;
end$$;
drop trigger if exists profile_guard on public.profiles;
create trigger profile_guard before update on public.profiles for each row execute function public.profile_guard();

-- 1.6 Limites contra spam / denúncia em massa (valem para qualquer caminho de inserção).
create or replace function public.limit_user_inserts() returns trigger language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if auth.uid() is null or coalesce(auth.role(),'')='service_role' then return new; end if;
  if tg_table_name='reports' then
    select count(*) into n from public.reports where reporter_id=new.reporter_id and created_at>now()-interval '24 hours';
    if n>=10 then raise exception 'report_limit'; end if;
    -- conta nova ou que já fez muitas denúncias no dia não dispara ação automática
    if n>=5 then new.counts_for_automatic_action:=false; end if;
  elsif tg_table_name='support_tickets' then
    select count(*) into n from public.support_tickets where user_id=new.user_id and created_at>now()-interval '24 hours';
    if n>=10 then raise exception 'support_limit'; end if;
  elsif tg_table_name='school_suggestions' then
    select count(*) into n from public.school_suggestions where user_id=new.user_id and status='pending';
    if n>=3 then raise exception 'suggestion_limit'; end if;
  end if;
  return new;
end$$;
drop trigger if exists limit_reports on public.reports;
create trigger limit_reports before insert on public.reports for each row execute function public.limit_user_inserts();
drop trigger if exists limit_support on public.support_tickets;
create trigger limit_support before insert on public.support_tickets for each row execute function public.limit_user_inserts();
drop trigger if exists limit_suggestions on public.school_suggestions;
create trigger limit_suggestions before insert on public.school_suggestions for each row execute function public.limit_user_inserts();

-- =====================================================================================
-- 2. PARTIDAS ONLINE
-- =====================================================================================

-- 2.1 Colunas novas em matches (dados da partida que os dois participantes podem ler).
-- Linhas antigas (se houver) ficam como 'finished'; as novas começam 'active'.
alter table public.matches add column if not exists status text not null default 'finished';
alter table public.matches alter column status set default 'active';
do $$begin
  if not exists(select 1 from pg_constraint where conname='matches_status_check' and conrelid='public.matches'::regclass) then
    alter table public.matches add constraint matches_status_check check(status in('active','finished','aborted'));
  end if;
end$$;
alter table public.matches add column if not exists version int not null default 0;
alter table public.matches add column if not exists seed_hash text;
alter table public.matches add column if not exists seed_revealed text;
alter table public.matches add column if not exists result_reason text;
alter table public.matches add column if not exists rated boolean not null default false;
alter table public.matches add column if not exists bot_level text check(bot_level in('facil','medio','dificil'));
alter table public.matches add column if not exists rematch_of uuid references public.matches(id) on delete set null;
alter table public.matches add column if not exists turn_deadline timestamptz;
create index if not exists matches_active_p1 on public.matches(player1_id) where status='active';
create index if not exists matches_active_p2 on public.matches(player2_id) where status='active';
create index if not exists matches_rematch_of on public.matches(rematch_of);
create index if not exists matches_p1_ended on public.matches(player1_id,ended_at desc);
create index if not exists matches_p2_ended on public.matches(player2_id,ended_at desc);

-- 2.2 Estado completo e PRIVADO (mão do adversário, monte, frota, semente). Só o servidor.
create table if not exists public.match_states(
  match_id uuid primary key references public.matches(id) on delete cascade,
  game_id text not null references public.games(id),
  state jsonb not null,
  version int not null default 0,
  turn_seat smallint check(turn_seat in(0,1)),
  pending_seats smallint[] not null default '{}',
  phase_started_at timestamptz not null default now(),
  turn_started_at timestamptz not null default now(),
  turn_deadline timestamptz,
  clock_kind text not null check(clock_kind in('fischer','per-move')),
  clocks_ms bigint[],
  seed text not null,
  seed_hash text not null,
  last_seen_at timestamptz[] not null default array[now(),now()],
  disconnects int[] not null default '{0,0}',
  rematch_offers smallint[] not null default '{}',
  rematch_match_id uuid,
  finalized boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists match_states_game on public.match_states(game_id);
create index if not exists match_states_deadline on public.match_states(turn_deadline) where not finalized;

-- 2.3 Histórico de lances (replay, auditoria, antitrapaça). Cada um lê só os PRÓPRIOS lances
-- (o lance do adversário pode conter informação escondida, ex.: posição da frota).
create table if not exists public.match_moves(
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  version int not null,
  seat smallint check(seat in(0,1)),
  kind text not null default 'move' check(kind in('move','timeout','resign','disconnect','abort')),
  move jsonb,
  created_at timestamptz not null default now(),
  unique(match_id,version)
);

-- 2.4 Visão de cada jogador. Uma linha por (partida, assento). Transmitida pelo Realtime.
create table if not exists public.match_views(
  match_id uuid not null references public.matches(id) on delete cascade,
  seat smallint not null check(seat in(0,1)),
  user_id uuid references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id),
  mode text not null check(mode in('ranked','friend','bot')),
  status text not null default 'active' check(status in('active','finished','aborted')),
  view jsonb not null,
  version int not null default 0,
  turn_seat smallint check(turn_seat in(0,1)),
  pending_seats smallint[] not null default '{}',
  turn_deadline timestamptz,
  clocks_ms bigint[],
  result jsonb,
  rating_delta int,
  rematch_offers smallint[] not null default '{}',
  rematch_match_id uuid,
  updated_at timestamptz not null default now(),
  primary key(match_id,seat)
);
create index if not exists match_views_user on public.match_views(user_id,updated_at desc);
create index if not exists match_views_game on public.match_views(game_id);

-- 2.5 Fila ranqueada (privada). match_id é preenchido no pareamento, antes da partida existir
-- (por isso sem FK).
create table if not exists public.matchmaking_queue(
  user_id uuid primary key references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id),
  rating int not null,
  joined_at timestamptz not null default now(),
  last_poll_at timestamptz not null default now(),
  match_id uuid,
  matched_at timestamptz
);
create index if not exists matchmaking_waiting on public.matchmaking_queue(game_id,rating) where match_id is null;
create index if not exists matchmaking_match on public.matchmaking_queue(match_id) where match_id is not null;

-- 2.6 Desafio por link (privado; o código é o segredo). Expira em 24 h.
create table if not exists public.match_challenges(
  code text primary key check(code ~ '^[A-Z2-9]{8}$'),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id),
  status text not null default 'open' check(status in('open','accepted','cancelled')),
  accepted_by uuid references public.profiles(id) on delete set null,
  match_id uuid references public.matches(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '24 hours'
);
create index if not exists match_challenges_creator on public.match_challenges(creator_id,created_at desc);
create index if not exists match_challenges_accepted on public.match_challenges(accepted_by);
create index if not exists match_challenges_match on public.match_challenges(match_id);
create index if not exists match_challenges_game on public.match_challenges(game_id);

-- 2.7 Permissões: nada para anon; authenticated só lê a própria visão e os próprios lances.
do $$declare t text;begin foreach t in array array['match_states','match_moves','match_views','matchmaking_queue','match_challenges'] loop
  execute format('alter table public.%I enable row level security; revoke all on public.%I from public,anon,authenticated; grant all on public.%I to service_role',t,t,t);
end loop;end$$;
grant select on public.match_views,public.match_moves to authenticated;
drop policy if exists own_view on public.match_views;
create policy own_view on public.match_views for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists own_moves on public.match_moves;
create policy own_moves on public.match_moves for select to authenticated using(exists(select 1 from public.matches m where m.id=match_id and ((seat=0 and m.player1_id=(select auth.uid())) or (seat=1 and m.player2_id=(select auth.uid())))));
create index if not exists match_moves_match on public.match_moves(match_id,seat);

-- 2.8 Realtime só na tabela de visões (o RLS decide quem recebe cada linha).
do $$begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='match_views') then
    alter publication supabase_realtime add table public.match_views;
  end if;
end$$;

-- =====================================================================================
-- 3. FUNÇÕES DO JUIZ (só service role; cada uma é uma transação atômica)
-- =====================================================================================

-- 3.1 Cria partida + estado privado + duas visões de uma vez.
create or replace function public.match_create(
  p_match_id uuid,p_game_id text,p_mode text,p_player1 uuid,p_player2 uuid,p_bot_level text,p_rated boolean,
  p_seed text,p_seed_hash text,p_state jsonb,p_turn_seat int,p_pending jsonb,p_deadline timestamptz,
  p_clock_kind text,p_clocks jsonb,p_view0 jsonb,p_view1 jsonb,p_rematch_of uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare a public.profiles;b public.profiles;r1 int;r2 int;pend smallint[];clk bigint[];
begin
  select * into a from public.profiles where id=p_player1;
  if a.id is null then raise exception 'player_not_found'; end if;
  if p_player2 is not null then
    select * into b from public.profiles where id=p_player2;
    if b.id is null then raise exception 'player_not_found'; end if;
  end if;
  insert into public.ratings(user_id,game_id) values(p_player1,p_game_id) on conflict do nothing;
  if p_player2 is not null then insert into public.ratings(user_id,game_id) values(p_player2,p_game_id) on conflict do nothing; end if;
  select rating into r1 from public.ratings where user_id=p_player1 and game_id=p_game_id;
  if p_player2 is not null then select rating into r2 from public.ratings where user_id=p_player2 and game_id=p_game_id; end if;
  pend:=array(select x::smallint from jsonb_array_elements_text(coalesce(p_pending,'[]'::jsonb)) x);
  clk:=case when p_clocks is null or jsonb_typeof(p_clocks)<>'array' then null else array(select x::bigint from jsonb_array_elements_text(p_clocks) x) end;
  insert into public.matches(id,game_id,mode,player1_id,player2_id,p1_rating_before,p2_rating_before,p1_school_id,p2_school_id,p1_class_key,p2_class_key,started_at,status,version,seed_hash,rated,bot_level,rematch_of,turn_deadline)
  values(p_match_id,p_game_id,p_mode,p_player1,p_player2,r1,r2,a.school_id,b.school_id,
    case when a.school_id is null then null else a.school_id::text||':'||a.grade||':'||a.class_letter||':'||a.shift||':'||extract(year from now())::int end,
    case when b.school_id is null then null else b.school_id::text||':'||b.grade||':'||b.class_letter||':'||b.shift||':'||extract(year from now())::int end,
    now(),'active',0,p_seed_hash,p_rated,p_bot_level,p_rematch_of,p_deadline);
  insert into public.match_states(match_id,game_id,state,version,turn_seat,pending_seats,turn_deadline,clock_kind,clocks_ms,seed,seed_hash)
  values(p_match_id,p_game_id,p_state,0,p_turn_seat,pend,p_deadline,p_clock_kind,clk,p_seed,p_seed_hash);
  insert into public.match_views(match_id,seat,user_id,game_id,mode,view,version,turn_seat,pending_seats,turn_deadline,clocks_ms)
  values(p_match_id,0,p_player1,p_game_id,p_mode,p_view0,0,p_turn_seat,pend,p_deadline,clk),
        (p_match_id,1,case when p_mode='bot' then p_player1 else p_player2 end,p_game_id,p_mode,p_view1,0,p_turn_seat,pend,p_deadline,clk);
  return p_match_id;
end$$;

-- 3.2 Grava um lance: estado + histórico + as duas visões, com checagem de versão (sem corrida).
create or replace function public.match_commit(
  p_match_id uuid,p_expected_version int,p_state jsonb,p_turn_seat int,p_pending jsonb,
  p_turn_started_at timestamptz,p_phase_started_at timestamptz,p_deadline timestamptz,p_clocks jsonb,
  p_move_seat int,p_move_kind text,p_move jsonb,p_view0 jsonb,p_view1 jsonb,p_status text,p_result jsonb)
returns int language plpgsql security definer set search_path=public as $$
declare v int;pend smallint[];clk bigint[];
begin
  if p_status not in('active','finished','aborted') then raise exception 'invalid_status'; end if;
  pend:=array(select x::smallint from jsonb_array_elements_text(coalesce(p_pending,'[]'::jsonb)) x);
  clk:=case when p_clocks is null or jsonb_typeof(p_clocks)<>'array' then null else array(select x::bigint from jsonb_array_elements_text(p_clocks) x) end;
  update public.match_states set state=p_state,version=version+1,turn_seat=p_turn_seat,pending_seats=pend,
    turn_started_at=p_turn_started_at,phase_started_at=p_phase_started_at,turn_deadline=p_deadline,clocks_ms=clk,updated_at=now()
  where match_id=p_match_id and version=p_expected_version and not finalized
  returning version into v;
  if v is null then raise exception 'version_conflict' using errcode='40001'; end if;
  insert into public.match_moves(match_id,version,seat,kind,move) values(p_match_id,v,p_move_seat,p_move_kind,p_move);
  update public.match_views set view=case when seat=0 then p_view0 else p_view1 end,version=v,status=p_status,
    turn_seat=p_turn_seat,pending_seats=pend,turn_deadline=p_deadline,clocks_ms=clk,result=p_result,updated_at=now()
  where match_id=p_match_id;
  update public.matches set version=v,turn_deadline=p_deadline where id=p_match_id;
  return v;
end$$;

-- 3.3 Fim de partida: resultado, rating (com checagem otimista), estatísticas, pontos, XP,
-- nível (mesma curva de src/lib/classwars-rules.ts) e notificação. Roda uma vez só. Medalhas: trigger em matches (seção 4).
create or replace function public.match_finalize(
  p_match_id uuid,p_status text,p_result text,p_reason text,p_winner_seat int,p_rated boolean,
  p_r0_before int,p_r0_after int,p_r1_before int,p_r1_after int,
  p_points0 int,p_points1 int,p_xp0 int,p_xp1 int,p_count_stats boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare s public.match_states;m public.matches;uid uuid;i int;cur int;before_r int;after_r int;outcome text;gain int;
begin
  select * into s from public.match_states where match_id=p_match_id for update;
  if s.match_id is null then raise exception 'match_not_found'; end if;
  if s.finalized then return false; end if;
  select * into m from public.matches where id=p_match_id for update;
  for i in 0..1 loop
    uid:=case when i=0 then m.player1_id else m.player2_id end;
    continue when uid is null;
    continue when m.mode='bot' and i=1;
    before_r:=case when i=0 then p_r0_before else p_r1_before end;
    after_r:=case when i=0 then p_r0_after else p_r1_after end;
    outcome:=case when p_status='aborted' then 'none' when p_winner_seat is null then 'draw' when p_winner_seat=i then 'win' else 'loss' end;
    insert into public.ratings(user_id,game_id) values(uid,m.game_id) on conflict do nothing;
    select rating into cur from public.ratings where user_id=uid and game_id=m.game_id for update;
    if p_rated and outcome<>'none' then
      if cur is distinct from before_r then raise exception 'rating_conflict'; end if;
      update public.ratings set rating=after_r,peak_rating=greatest(peak_rating,after_r),placement_games_left=greatest(0,placement_games_left-1)
      where user_id=uid and game_id=m.game_id;
    end if;
    if p_count_stats and outcome<>'none' then
      update public.ratings set games_played=games_played+1,
        wins=wins+(outcome='win')::int,losses=losses+(outcome='loss')::int,draws=draws+(outcome='draw')::int
      where user_id=uid and game_id=m.game_id;
    end if;
    gain:=coalesce(case when i=0 then p_xp0 else p_xp1 end,0);
    if gain>0 then
      insert into public.xp_events(user_id,amount,reason) values(uid,gain,'match:'||m.game_id||':'||outcome);
      update public.profiles set xp=coalesce(xp,0)+gain,
        level=greatest(1,floor((1+sqrt(1+(coalesce(xp,0)+gain)/12.5))/2)::int) where id=uid;
    end if;
    if m.mode<>'bot' then
      insert into public.notifications(user_id,type,payload) values(uid,'match_result',jsonb_build_object(
        'match_id',m.id,'game_id',m.game_id,'outcome',outcome,'reason',p_reason,
        'rating_delta',case when p_rated and outcome<>'none' then after_r-before_r else null end));
    end if;
  end loop;
  update public.matches set status=p_status,result=p_result,result_reason=p_reason,rated=p_rated,
    winner_id=case when p_winner_seat=0 then m.player1_id when p_winner_seat=1 then m.player2_id else null end,
    p1_rating_after=case when p_rated then p_r0_after else p1_rating_before end,
    p2_rating_after=case when p_rated then p_r1_after else p2_rating_before end,
    points_p1=p_points0,points_p2=p_points1,ended_at=now(),seed_revealed=s.seed,turn_deadline=null
  where id=p_match_id;
  update public.match_states set finalized=true,turn_deadline=null,updated_at=now() where match_id=p_match_id;
  update public.match_views set status=p_status,turn_deadline=null,updated_at=now(),
    rating_delta=case when not p_rated or p_status='aborted' then null when seat=0 then p_r0_after-p_r0_before else p_r1_after-p_r1_before end
  where match_id=p_match_id;
  delete from public.matchmaking_queue where match_id=p_match_id;
  return true;
end$$;

-- 3.4 Pareamento atômico: os dois ainda esperando → recebem o mesmo match_id. Senão, nada muda.
create or replace function public.matchmaking_claim(p_a uuid,p_b uuid,p_game text,p_match uuid)
returns boolean language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if p_a=p_b then return false; end if;
  update public.matchmaking_queue set match_id=p_match,matched_at=now()
  where user_id in(p_a,p_b) and game_id=p_game and match_id is null;
  get diagnostics n=row_count;
  if n<>2 then raise exception 'pair_taken'; end if;
  return true;
end$$;

-- 3.5 Sinal de vida (reconexão): conta desconexões quando o intervalo passa de 20 s.
create or replace function public.match_heartbeat(p_match uuid,p_seat int)
returns void language plpgsql security definer set search_path=public as $$
begin
  if p_seat not in(0,1) then raise exception 'invalid_seat'; end if;
  update public.match_states set
    disconnects[p_seat+1]=disconnects[p_seat+1]+(last_seen_at[p_seat+1]<now()-interval '20 seconds')::int,
    last_seen_at[p_seat+1]=now()
  where match_id=p_match and not finalized;
end$$;

-- 3.6 Revanche: os dois precisam pedir. Quem completa o par recebe o id da nova partida.
create or replace function public.match_offer_rematch(p_match uuid,p_seat int)
returns jsonb language plpgsql security definer set search_path=public as $$
declare s public.match_states;offers smallint[];create_new boolean:=false;new_id uuid;
begin
  select * into s from public.match_states where match_id=p_match for update;
  if s.match_id is null then raise exception 'match_not_found'; end if;
  if not s.finalized then raise exception 'match_not_finished'; end if;
  if s.rematch_match_id is not null then return jsonb_build_object('match_id',s.rematch_match_id,'create',false); end if;
  offers:=case when p_seat::smallint=any(s.rematch_offers) then s.rematch_offers else s.rematch_offers||p_seat::smallint end;
  if 0::smallint=any(offers) and 1::smallint=any(offers) then create_new:=true;new_id:=gen_random_uuid(); end if;
  update public.match_states set rematch_offers=offers,rematch_match_id=new_id where match_id=p_match;
  update public.match_views set rematch_offers=offers,updated_at=now() where match_id=p_match;
  return jsonb_build_object('match_id',new_id,'create',create_new);
end$$;

revoke all on function public.match_create(uuid,text,text,uuid,uuid,text,boolean,text,text,jsonb,int,jsonb,timestamptz,text,jsonb,jsonb,jsonb,uuid) from public,anon,authenticated;
revoke all on function public.match_commit(uuid,int,jsonb,int,jsonb,timestamptz,timestamptz,timestamptz,jsonb,int,text,jsonb,jsonb,jsonb,text,jsonb) from public,anon,authenticated;
revoke all on function public.match_finalize(uuid,text,text,text,int,boolean,int,int,int,int,int,int,int,int,boolean) from public,anon,authenticated;
revoke all on function public.matchmaking_claim(uuid,uuid,text,uuid) from public,anon,authenticated;
revoke all on function public.match_heartbeat(uuid,int) from public,anon,authenticated;
revoke all on function public.match_offer_rematch(uuid,int) from public,anon,authenticated;
revoke all on function public.profile_guard(),public.limit_user_inserts() from public,anon,authenticated;
grant execute on function public.match_create(uuid,text,text,uuid,uuid,text,boolean,text,text,jsonb,int,jsonb,timestamptz,text,jsonb,jsonb,jsonb,uuid),
  public.match_commit(uuid,int,jsonb,int,jsonb,timestamptz,timestamptz,timestamptz,jsonb,int,text,jsonb,jsonb,jsonb,text,jsonb),
  public.match_finalize(uuid,text,text,text,int,boolean,int,int,int,int,int,int,int,int,boolean),
  public.matchmaking_claim(uuid,uuid,text,uuid),public.match_heartbeat(uuid,int),public.match_offer_rematch(uuid,int) to service_role;

-- =====================================================================================
-- 4. MEDALHAS AUTOMÁTICAS (triggers; as funções grandes de 0000 não foram recriadas)
-- =====================================================================================

-- Concede uma medalha; só notifica se ela é nova (não duplica quem já tem).
create or replace function public.award_medal(p_user uuid,p_medal text,p_context jsonb default '{}'::jsonb)
returns boolean language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if p_user is null then return false; end if;
  insert into public.user_medals(user_id,medal_id,context) values(p_user,p_medal,coalesce(p_context,'{}'::jsonb)) on conflict do nothing;
  get diagnostics n=row_count;
  if n>0 then insert into public.notifications(user_id,type,payload) values(p_user,'medal',jsonb_build_object('medal_id',p_medal)); end if;
  return n>0;
end$$;

-- 'matricula': quando o cadastro é concluído. save_onboarding (0000) já concede a matrícula;
-- este trigger é adiado para o fim da transação, então só age se ela faltar (sem notificação dupla).
create or replace function public.medal_on_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.onboarding_completed and not coalesce(old.onboarding_completed,false) then perform public.award_medal(new.id,'matricula'); end if;
  return null;
end$$;
drop trigger if exists medal_on_profile on public.profiles;
create constraint trigger medal_on_profile after update of onboarding_completed on public.profiles deferrable initially deferred
  for each row execute function public.medal_on_profile();

-- 'amigo': primeira amizade aceita, para os dois lados.
create or replace function public.medal_on_friendship() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.status='accepted' and (tg_op='INSERT' or old.status is distinct from 'accepted') then
    perform public.award_medal(new.requester_id,'amigo');
    perform public.award_medal(new.addressee_id,'amigo');
  end if;
  return null;
end$$;
drop trigger if exists medal_on_friendship on public.friendships;
create trigger medal_on_friendship after insert or update of status on public.friendships for each row execute function public.medal_on_friendship();

-- 'primeira-vitoria', 'dez-vitorias' (ranqueada ou amistosa), 'invicto' (5 vitórias ranqueadas seguidas),
-- 'poliglota' (ao menos 1 partida não-bot em cada um dos 6 jogos). Dispara quando a partida termina.
create or replace function public.medal_on_match() returns trigger language plpgsql security definer set search_path=public as $$
declare uid uuid;wins_total int;streak int;games_played int;
begin
  if new.status<>'finished' or old.status='finished' or new.mode='bot' then return null; end if;
  foreach uid in array array[new.player1_id,new.player2_id] loop
    continue when uid is null;
    if new.winner_id=uid then
      select count(*) into wins_total from public.matches where status='finished' and mode<>'bot' and winner_id=uid;
      if wins_total>=1 then perform public.award_medal(uid,'primeira-vitoria'); end if;
      if wins_total>=10 then perform public.award_medal(uid,'dez-vitorias'); end if;
      if new.mode='ranked' then
        select count(*) filter(where x.winner_id=uid),count(*) into streak,games_played from(
          select winner_id from public.matches where status='finished' and mode='ranked' and uid in(player1_id,player2_id)
          order by ended_at desc nulls last limit 5) x;
        if streak=5 and games_played=5 then perform public.award_medal(uid,'invicto'); end if;
      end if;
    end if;
    select count(distinct game_id) into games_played from public.matches where status='finished' and mode<>'bot' and uid in(player1_id,player2_id);
    if games_played>=(select count(*) from public.games where active) then perform public.award_medal(uid,'poliglota'); end if;
  end loop;
  return null;
end$$;
drop trigger if exists medal_on_match on public.matches;
create trigger medal_on_match after update of status on public.matches for each row execute function public.medal_on_match();

-- Campeões da temporada (turma do dia, turma da semana, escola da semana). NÃO está agendada.
-- Calcula o período que ACABOU de terminar no horário de Brasília. Mesma regra do ranking:
-- média dos 50% melhores jogadores, mínimo de 5 jogadores. Empate: todos os empatados levam.
-- Agendar (pg_cron): select cron.schedule('campeoes-dia','5 3 * * *',$$select public.award_season_champions('day')$$);
--                    select cron.schedule('campeoes-semana','10 3 * * 1',$$select public.award_season_champions('week')$$);
create or replace function public.award_season_champions(p_season text)
returns int language plpgsql security definer set search_path=public as $$
declare local_now timestamp:=now() at time zone 'America/Sao_Paulo';since timestamptz;until timestamptz;skey text;cat text;medal text;r record;n int:=0;
begin
  if p_season='day' then
    until:=date_trunc('day',local_now) at time zone 'America/Sao_Paulo';since:=until-interval '1 day';skey:=to_char(since at time zone 'America/Sao_Paulo','YYYY-MM-DD');
  elsif p_season='week' then
    until:=date_trunc('week',local_now) at time zone 'America/Sao_Paulo';since:=until-interval '7 days';skey:=to_char(since at time zone 'America/Sao_Paulo','IYYY-"W"IW');
  else raise exception 'invalid_season'; end if;
  foreach cat in array case when p_season='day' then array['class'] else array['class','school'] end loop
    medal:=case when cat='school' then 'escola-semana' when p_season='day' then 'turma-dia' else 'turma-semana' end;
    for r in
      with scores as(
        select m.player1_id uid,m.p1_school_id sid,m.p1_class_key ck,coalesce(m.points_p1,0) pts from public.matches m where m.status='finished' and m.ended_at>=since and m.ended_at<until
        union all select m.player2_id,m.p2_school_id,m.p2_class_key,coalesce(m.points_p2,0) from public.matches m where m.status='finished' and m.ended_at>=since and m.ended_at<until),
      players as(select s.uid,s.sid,s.ck,sum(s.pts)::numeric total from scores s join public.schools sc on sc.id=s.sid and sc.approved where s.uid is not null group by 1,2,3),
      grouped as(select case when cat='school' then sid::text else ck end eid,sid,ck,uid,total from players where (cat='school' and sid is not null) or (cat='class' and ck is not null)),
      numbered as(select g.*,row_number()over(partition by eid order by total desc) rn,count(*)over(partition by eid) cnt from grouped g),
      teams as(select eid,avg(total) filter(where rn<=ceil(cnt/2.0)) pts from numbered group by eid having count(*)>=5),
      best as(select eid from teams where pts>0 and pts=(select max(pts) from teams))
      select nb.uid,nb.sid,nb.ck,nb.eid from numbered nb where nb.eid in(select eid from best)
    loop
      if public.award_medal(r.uid,medal,jsonb_build_object('season',p_season,'key',skey,'entity',r.eid)) then
        insert into public.titles(user_id,class_key,school_id,scope,season_type,season_key,position) values(r.uid,r.ck,r.sid,cat,p_season,skey,1);
        n:=n+1;
      end if;
    end loop;
  end loop;
  return n;
end$$;

revoke all on function public.award_medal(uuid,text,jsonb),public.medal_on_profile(),public.medal_on_friendship(),public.medal_on_match(),public.award_season_champions(text) from public,anon,authenticated;
grant execute on function public.award_medal(uuid,text,jsonb),public.award_season_champions(text) to service_role;
