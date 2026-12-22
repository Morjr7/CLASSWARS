-- 0004 · Painel de administração: escolas sugeridas, trocas de escola, denúncias com
-- punição progressiva, suporte, busca de usuário e auditoria.
-- Regras: o navegador nunca escreve direto nas tabelas. Toda ação da equipe passa por
-- uma função security definer que (1) confere o papel com has_role, (2) valida a regra
-- de negócio e (3) grava uma linha em admin_audit_log.
-- Idempotente onde o Postgres permite (if not exists / create or replace / drop ... if exists).

-- =====================================================================================
-- 1. TABELAS NOVAS
-- =====================================================================================

-- 1.1 Auditoria: quem fez o quê, em quem, quando. actor_id nulo = ação automática.
create table if not exists public.admin_audit_log(
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null default 'system' check(actor_role in('admin','moderator','system')),
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created on public.admin_audit_log(created_at desc);
create index if not exists admin_audit_log_target on public.admin_audit_log(target_type,target_id);
create index if not exists admin_audit_log_actor on public.admin_audit_log(actor_id,created_at desc);

-- 1.2 Sanções (histórico da punição progressiva). ends_at nulo = sem prazo.
create table if not exists public.user_sanctions(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check(kind in('warning','suspend_24h','suspend_7d','ban','preventive','false_report')),
  reason text not null,
  report_ids uuid[] not null default '{}',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists user_sanctions_user on public.user_sanctions(user_id,created_at desc);

-- 1.3 Conversa do suporte (resposta da equipe e réplica do aluno).
create table if not exists public.support_replies(
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  from_staff boolean not null default true,
  body text not null check(char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists support_replies_ticket on public.support_replies(ticket_id,created_at);

-- 1.4 Colunas de revisão nas tabelas que já existiam.
alter table public.school_suggestions add column if not exists review_note text;
alter table public.school_suggestions add column if not exists merged_into uuid references public.schools(id) on delete set null;
create index if not exists suggestions_status on public.school_suggestions(status,created_at);
create index if not exists suggestions_merged on public.school_suggestions(merged_into);
alter table public.school_change_requests add column if not exists review_note text;
create index if not exists changes_status on public.school_change_requests(status,created_at);
alter table public.reports add column if not exists resolution text check(resolution in('valid','false','insufficient'));
alter table public.reports add column if not exists review_note text;
create index if not exists reports_status on public.reports(status,reported_user_id);
create index if not exists tickets_status on public.support_tickets(status,created_at);

-- 1.5 Acesso: só leitura, e só o que o RLS deixa. Nada de escrita direta do navegador.
-- (No Supabase os privilégios padrão dão ALL em tabelas novas para anon/authenticated.)
do $$declare t text;begin foreach t in array array['admin_audit_log','user_sanctions','support_replies'] loop
  execute format('alter table public.%I enable row level security; revoke all on public.%I from public,anon,authenticated; grant select on public.%I to authenticated; grant all on public.%I to service_role',t,t,t,t);
end loop;end$$;
drop policy if exists audit_admin_read on public.admin_audit_log;
create policy audit_admin_read on public.admin_audit_log for select to authenticated
  using((select public.has_role((select auth.uid()),'admin')));
drop policy if exists sanctions_read on public.user_sanctions;
create policy sanctions_read on public.user_sanctions for select to authenticated
  using(user_id=(select auth.uid()) or (select public.has_role((select auth.uid()),'admin')) or (select public.has_role((select auth.uid()),'moderator')));
drop policy if exists replies_read on public.support_replies;
create policy replies_read on public.support_replies for select to authenticated
  using(exists(select 1 from public.support_tickets t where t.id=ticket_id and t.user_id=(select auth.uid()))
    or (select public.has_role((select auth.uid()),'admin')) or (select public.has_role((select auth.uid()),'moderator')));

-- =====================================================================================
-- 2. FUNÇÕES INTERNAS (não podem ser chamadas pelo navegador)
-- =====================================================================================

-- 2.1 Confere se quem chamou é da equipe. Devolve 'admin' ou 'moderator'.
create or replace function public.require_staff(admin_only boolean default false) returns text
language plpgsql stable security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  if exists(select 1 from public.profiles where id=auth.uid() and status<>'active') then raise exception 'forbidden' using errcode='42501'; end if;
  if public.has_role(auth.uid(),'admin') then return 'admin'; end if;
  if not admin_only and public.has_role(auth.uid(),'moderator') then return 'moderator'; end if;
  raise exception 'forbidden' using errcode='42501';
end$$;

-- 2.2 Grava a auditoria.
create or replace function public.admin_log(_action text,_target_type text,_target_id text,_details jsonb default '{}') returns void
language plpgsql security definer set search_path=public as $$
begin
  insert into public.admin_audit_log(actor_id,actor_role,action,target_type,target_id,details)
  values(auth.uid(),
    case when auth.uid() is null then 'system' when public.has_role(auth.uid(),'admin') then 'admin' when public.has_role(auth.uid(),'moderator') then 'moderator' else 'system' end,
    _action,_target_type,_target_id,coalesce(_details,'{}'));
end$$;

-- 2.3 Peso de quem denuncia (proteção contra denúncia em massa):
-- conta com mais de 3 dias = 1; conta nova (ou que denunciou demais no dia) = 0,25;
-- quem teve 2 ou mais denúncias julgadas falsas nos últimos 90 dias = 0.
create or replace function public.reporter_weight(_reporter uuid,_counts boolean) returns numeric
language sql stable security definer set search_path=public as $$
  select case
    when _reporter is null then 0
    when (select count(*) from public.reports f where f.reporter_id=_reporter and f.resolution='false' and f.reviewed_at>now()-interval '90 days')>=2 then 0
    when _counts then 1
    else 0.25 end::numeric
$$;

-- 2.4 Suspensões vencidas voltam a "active".
create or replace function public.lift_expired_suspensions() returns int
language plpgsql security definer set search_path=public as $$
declare n int;
begin
  update public.profiles set status='active',suspended_until=null
  where status='suspended' and suspended_until is not null and suspended_until<=now();
  get diagnostics n=row_count;
  return n;
end$$;

-- 2.5 Bloqueio preventivo automático para casos graves (dispara depois de cada denúncia):
-- (a) denúncia de conteúdo sexual feita por menor contra adulto, de conta com mais de 3 dias; ou
-- (b) peso somado de denunciantes DISTINTOS >= 3 por assédio/conteúdo sexual em 7 dias.
-- A conta fica suspensa sem prazo até a equipe revisar (sanção 'preventive').
create or replace function public.reports_auto_protect() returns trigger
language plpgsql security definer set search_path=public as $$
declare target public.profiles; reporter public.profiles; weighted numeric;
begin
  if new.reported_user_id is null or new.reason not in('assedio','conteudo_sexual') then return new; end if;
  select * into target from public.profiles where id=new.reported_user_id;
  if target.id is null or target.status<>'active' then return new; end if;
  if public.has_role(target.id,'admin') or public.has_role(target.id,'moderator') then return new; end if;
  select * into reporter from public.profiles where id=new.reporter_id;
  select coalesce(sum(w),0) into weighted from(
    select max(public.reporter_weight(r.reporter_id,r.counts_for_automatic_action)) w
    from public.reports r
    where r.reported_user_id=target.id and r.reason in('assedio','conteudo_sexual') and r.status='open'
      and r.created_at>now()-interval '7 days'
    group by r.reporter_id) x;
  if (new.reason='conteudo_sexual' and new.counts_for_automatic_action and reporter.id is not null
        and not coalesce(reporter.is_adult,false) and coalesce(target.is_adult,false)
        and public.reporter_weight(reporter.id,true)>0)
     or weighted>=3 then
    update public.profiles set status='suspended',suspended_until=null where id=target.id;
    insert into public.user_sanctions(user_id,kind,reason,report_ids,ends_at,created_by)
    values(target.id,'preventive','automatico:'||new.reason,array[new.id],null,null);
    insert into public.admin_audit_log(actor_id,actor_role,action,target_type,target_id,details)
    values(null,'system','report.auto_block','profile',target.id::text,jsonb_build_object('report_id',new.id,'reason',new.reason,'weighted',weighted));
  end if;
  return new;
end$$;
drop trigger if exists reports_auto_protect on public.reports;
create trigger reports_auto_protect after insert on public.reports for each row execute function public.reports_auto_protect();

-- =====================================================================================
-- 3. FUNÇÕES PARA O PAINEL (equipe) E PARA O ALUNO
-- =====================================================================================

-- 3.1 Papel de quem está logado: 'admin', 'moderator' ou null (o site usa para esconder o painel).
create or replace function public.my_staff_role() returns text
language sql stable security definer set search_path=public as $$
  select case when auth.uid() is null then null
    when public.has_role(auth.uid(),'admin') then 'admin'
    when public.has_role(auth.uid(),'moderator') then 'moderator' end
$$;

-- 3.2 Aluno: libera a própria suspensão vencida e devolve o status atual.
create or replace function public.refresh_my_status() returns jsonb
language plpgsql security definer set search_path=public as $$
declare p public.profiles;
begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  update public.profiles set status='active',suspended_until=null
  where id=auth.uid() and status='suspended' and suspended_until is not null and suspended_until<=now();
  select * into p from public.profiles where id=auth.uid();
  return jsonb_build_object('status',p.status,'suspended_until',p.suspended_until);
end$$;

-- 3.3 Aluno: responde a um chamado de suporte dele (reabre o chamado).
create or replace function public.reply_support_ticket(_ticket uuid,_body text) returns void
language plpgsql security definer set search_path=public as $$
declare p public.profiles; t public.support_tickets;
begin
  p:=public.require_player(false);
  select * into t from public.support_tickets where id=_ticket and user_id=p.id for update;
  if t.id is null then raise exception 'not_found'; end if;
  if char_length(trim(coalesce(_body,''))) not between 2 and 2000 then raise exception 'invalid_message'; end if;
  if (select count(*) from public.support_replies where author_id=p.id and created_at>now()-interval '24 hours')>=20 then raise exception 'support_limit'; end if;
  insert into public.support_replies(ticket_id,author_id,from_staff,body) values(t.id,p.id,false,trim(_body));
  update public.support_tickets set status='open',updated_at=now() where id=t.id;
end$$;

-- 3.4 Resumo do painel (também libera suspensões vencidas).
create or replace function public.admin_overview() returns jsonb
language plpgsql security definer set search_path=public as $$
declare role text; lifted int;
begin
  role:=public.require_staff();
  lifted:=public.lift_expired_suspensions();
  return jsonb_build_object(
    'role',role,
    'lifted',lifted,
    'suggestions',(select count(*) from public.school_suggestions where status='pending'),
    'school_changes',(select count(*) from public.school_change_requests where status='pending'),
    'reported_users',(select count(distinct reported_user_id) from public.reports where status='open' and reported_user_id is not null),
    'grave_reports',(select count(*) from public.reports where status='open' and reason in('assedio','conteudo_sexual')),
    'tickets',(select count(*) from public.support_tickets where status in('open','in_review')),
    'preventive',(select count(*) from public.profiles where status='suspended' and suspended_until is null),
    'suspended',(select count(*) from public.profiles where status='suspended'),
    'banned',(select count(*) from public.profiles where status='banned'),
    'schools',(select count(*) from public.schools where approved and active),
    'cities',(select count(*) from public.cities));
end$$;

-- 3.5 Fila de escolas sugeridas, com possíveis duplicatas na mesma cidade.
create or replace function public.admin_list_school_suggestions(_status text default 'pending',_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path=public,extensions as $$
begin
  perform public.require_staff();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from(
    select g.id,g.name,g.network,g.neighborhood,g.status,g.review_note,g.created_at,g.reviewed_at,
      g.created_school_id,g.merged_into,g.city_id,c.name as city_name,c.state_code,
      p.public_name as requester_name,p.user_code as requester_code,
      (select count(*) from public.profiles x where x.school_id=g.created_school_id) as linked_players,
      coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'neighborhood',s.neighborhood,'inep_code',s.inep_code,'score',s.score) order by s.score desc)
        from(select s.id,s.name,s.neighborhood,s.inep_code,round(extensions.similarity(s.search_name,public.normalize_search(g.name))::numeric,2) as score
          from public.schools s
          where s.approved and s.active and s.city_id=g.city_id and s.id is distinct from g.created_school_id
            and extensions.similarity(s.search_name,public.normalize_search(g.name))>0.2
          order by 5 desc limit 5) s),'[]'::jsonb) as similar
    from public.school_suggestions g
    left join public.cities c on c.id=g.city_id
    left join public.profiles p on p.id=g.user_id
    where _status='all' or g.status=_status
    order by g.created_at
    limit greatest(1,least(coalesce(_limit,100),500))) x),'[]'::jsonb);
end$$;

-- 3.6 Decide uma sugestão: approve (cria/aprova a escola), merge (une a uma escola existente)
-- ou reject (recusa com motivo; quem estava ligado pode escolher outra escola na hora).
create or replace function public.admin_review_school_suggestion(_suggestion uuid,_action text,_fields jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=public as $$
declare g public.school_suggestions; target uuid; n text; short text; net text; hood text; note text; moved int:=0;
begin
  perform public.require_staff();
  select * into g from public.school_suggestions where id=_suggestion for update;
  if g.id is null then raise exception 'not_found'; end if;
  if g.status<>'pending' then raise exception 'already_reviewed'; end if;
  _fields:=coalesce(_fields,'{}');
  note:=nullif(trim(_fields->>'note'),'');
  if _action='approve' then
    n:=coalesce(nullif(trim(_fields->>'name'),''),g.name);
    short:=coalesce(nullif(trim(_fields->>'short_name'),''),n);
    net:=coalesce(nullif(_fields->>'network',''),g.network,'publica');
    hood:=coalesce(nullif(trim(_fields->>'neighborhood'),''),g.neighborhood);
    if char_length(n) not between 3 and 160 or char_length(short) not between 2 and 160 or net not in('publica','particular') then raise exception 'invalid_school'; end if;
    if g.created_school_id is null then
      insert into public.schools(name,short_name,city_id,state_code,network,neighborhood,approved,active,source,created_by)
      select n,short,g.city_id,c.state_code,net,hood,true,true,'suggestion',g.user_id from public.cities c where c.id=g.city_id
      returning id into target;
      if target is null then raise exception 'invalid_city'; end if;
    else
      update public.schools set name=n,short_name=short,network=net,neighborhood=hood,approved=true,active=true,updated_at=now()
      where id=g.created_school_id returning id into target;
    end if;
    update public.school_suggestions set status='approved',reviewed_by=auth.uid(),reviewed_at=now(),review_note=note,created_school_id=target where id=g.id;
    insert into public.notifications(user_id,type,payload) values(g.user_id,'school_approved',jsonb_build_object('name',n,'school_id',target));
  elsif _action='merge' then
    target:=(_fields->>'school_id')::uuid;
    if not exists(select 1 from public.schools where id=target and approved and active) then raise exception 'invalid_school'; end if;
    if g.created_school_id is not null and g.created_school_id<>target then
      update public.profiles set school_id=target where school_id=g.created_school_id;
      get diagnostics moved=row_count;
      update public.matches set p1_school_id=target where p1_school_id=g.created_school_id;
      update public.matches set p2_school_id=target where p2_school_id=g.created_school_id;
      update public.titles set school_id=target where school_id=g.created_school_id;
      update public.school_change_requests set to_school_id=target where to_school_id=g.created_school_id;
      update public.school_change_requests set from_school_id=target where from_school_id=g.created_school_id;
      update public.schools set approved=false,active=false,updated_at=now() where id=g.created_school_id;
    end if;
    update public.school_suggestions set status='merged',merged_into=target,reviewed_by=auth.uid(),reviewed_at=now(),review_note=note where id=g.id;
    insert into public.notifications(user_id,type,payload) values(g.user_id,'school_merged',jsonb_build_object('name',(select name from public.schools where id=target),'school_id',target));
  elsif _action='reject' then
    if note is null or char_length(note)<3 then raise exception 'reason_required'; end if;
    if g.created_school_id is not null then
      update public.schools set approved=false,active=false,updated_at=now() where id=g.created_school_id;
      update public.profiles set school_locked_until=now() where school_id=g.created_school_id;
    end if;
    update public.school_suggestions set status='rejected',reviewed_by=auth.uid(),reviewed_at=now(),review_note=note where id=g.id;
    insert into public.notifications(user_id,type,payload) values(g.user_id,'school_rejected',jsonb_build_object('name',g.name,'reason',note));
  else
    raise exception 'invalid_action';
  end if;
  perform public.admin_log('school_suggestion.'||_action,'school_suggestion',g.id::text,
    jsonb_build_object('school_id',target,'name',g.name,'note',note,'players_moved',moved));
  return jsonb_build_object('ok',true,'school_id',target);
end$$;

-- 3.7 Pedidos de troca de escola. Regra: troca livre a cada 6 meses; antes disso só com
-- autorização da equipe (o painel mostra se o pedido está dentro da trava e o histórico).
create or replace function public.admin_list_school_changes(_status text default 'pending',_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_staff();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from(
    select r.id,r.status,r.reason,r.review_note,r.created_at,r.reviewed_at,r.user_id,
      p.public_name,p.user_code,p.school_locked_until,
      (p.school_locked_until is not null and p.school_locked_until>now()) as within_lock,
      (p.school_id is distinct from r.from_school_id) as school_changed_since,
      r.from_school_id,fs.name as from_school,fc.name as from_city,fs.state_code as from_state,
      r.to_school_id,ts.name as to_school,tc.name as to_city,ts.state_code as to_state,
      coalesce(ts.approved and ts.active,false) as to_school_valid,
      (select count(*) from public.school_change_requests h where h.user_id=r.user_id and h.status='approved' and h.reviewed_at>now()-interval '12 months') as approved_last_year,
      (select count(*) from public.school_change_requests h where h.user_id=r.user_id) as total_requests
    from public.school_change_requests r
    left join public.profiles p on p.id=r.user_id
    left join public.schools fs on fs.id=r.from_school_id left join public.cities fc on fc.id=fs.city_id
    left join public.schools ts on ts.id=r.to_school_id left join public.cities tc on tc.id=ts.city_id
    where _status='all' or r.status=_status
    order by r.created_at
    limit greatest(1,least(coalesce(_limit,100),500))) x),'[]'::jsonb);
end$$;

create or replace function public.admin_review_school_change(_request uuid,_action text,_note text default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare r public.school_change_requests; note text:=nullif(trim(_note),'');
begin
  perform public.require_staff();
  select * into r from public.school_change_requests where id=_request for update;
  if r.id is null then raise exception 'not_found'; end if;
  if r.status<>'pending' then raise exception 'already_reviewed'; end if;
  if _action='approve' then
    if not exists(select 1 from public.schools where id=r.to_school_id and approved and active) then raise exception 'invalid_school'; end if;
    update public.profiles set school_id=r.to_school_id,school_locked_until=now()+interval '6 months' where id=r.user_id;
    update public.school_change_requests set status='approved',reviewed_by=auth.uid(),reviewed_at=now(),review_note=note where id=r.id;
    insert into public.notifications(user_id,type,payload) values(r.user_id,'school_change_approved',jsonb_build_object('school_id',r.to_school_id,'name',(select name from public.schools where id=r.to_school_id)));
  elsif _action='reject' then
    if note is null or char_length(note)<3 then raise exception 'reason_required'; end if;
    update public.school_change_requests set status='rejected',reviewed_by=auth.uid(),reviewed_at=now(),review_note=note where id=r.id;
    insert into public.notifications(user_id,type,payload) values(r.user_id,'school_change_rejected',jsonb_build_object('reason',note));
  else
    raise exception 'invalid_action';
  end if;
  perform public.admin_log('school_change.'||_action,'school_change_request',r.id::text,
    jsonb_build_object('user_id',r.user_id,'from',r.from_school_id,'to',r.to_school_id,'note',note));
  return jsonb_build_object('ok',true);
end$$;

-- 3.8 Denúncias agrupadas por denunciado: denunciantes distintos, peso (contas novas valem
-- menos; quem mente muito não conta), motivos, gravidade e próxima punição da escada.
create or replace function public.next_sanction(_user uuid) returns text
language sql stable security definer set search_path=public as $$
  select (array['warning','suspend_24h','suspend_7d','ban'])[least(count(*),3)+1]
  from public.user_sanctions
  where user_id=_user and revoked_at is null and kind in('warning','suspend_24h','suspend_7d')
$$;

create or replace function public.admin_list_report_groups(_status text default 'open',_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_staff();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.grave desc,x.weighted desc,x.last_at desc) from(
    with r as(
      select r.*,public.reporter_weight(r.reporter_id,r.counts_for_automatic_action) as w
      from public.reports r
      where r.reported_user_id is not null and (_status='all' or r.status=_status)
    ), per_reporter as(
      select reported_user_id,reporter_id,max(w) as w from r group by 1,2
    ), g as(
      select r.reported_user_id,count(*) as total,max(r.created_at) as last_at,
        bool_or(r.reason in('assedio','conteudo_sexual')) as grave,
        (select count(*) from per_reporter pr where pr.reported_user_id=r.reported_user_id) as reporters,
        (select coalesce(sum(pr.w),0) from per_reporter pr where pr.reported_user_id=r.reported_user_id) as weighted,
        (select jsonb_object_agg(reason,n) from(select reason,count(*) n from r r2 where r2.reported_user_id=r.reported_user_id group by reason) z) as reasons
      from r group by r.reported_user_id
    )
    select g.reported_user_id as user_id,g.total,g.reporters,round(g.weighted,2) as weighted,g.grave,g.last_at,g.reasons,
      p.public_name,p.user_code,p.status,p.suspended_until,p.is_adult,p.created_at as account_created_at,
      public.next_sanction(g.reported_user_id) as next_sanction,
      (select count(*) from public.user_sanctions s where s.user_id=g.reported_user_id and s.revoked_at is null) as sanctions
    from g left join public.profiles p on p.id=g.reported_user_id
    order by g.grave desc,g.weighted desc,g.last_at desc
    limit greatest(1,least(coalesce(_limit,100),500))) x),'[]'::jsonb);
end$$;

-- Detalhe de um denunciado: todas as denúncias (com peso de cada denunciante) e sanções.
create or replace function public.admin_user_reports(_user uuid) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_staff();
  return jsonb_build_object(
    'reports',coalesce((select jsonb_agg(jsonb_build_object(
        'id',r.id,'reason',r.reason,'details',r.details,'context',r.context,'status',r.status,'resolution',r.resolution,
        'created_at',r.created_at,'reporter_id',r.reporter_id,'reporter_name',p.public_name,'reporter_code',p.user_code,
        'reporter_is_adult',p.is_adult,'weight',public.reporter_weight(r.reporter_id,r.counts_for_automatic_action)) order by r.created_at desc)
      from public.reports r left join public.profiles p on p.id=r.reporter_id where r.reported_user_id=_user),'[]'::jsonb),
    'sanctions',coalesce((select jsonb_agg(jsonb_build_object(
        'id',s.id,'kind',s.kind,'reason',s.reason,'starts_at',s.starts_at,'ends_at',s.ends_at,'revoked_at',s.revoked_at,
        'automatic',s.created_by is null) order by s.created_at desc)
      from public.user_sanctions s where s.user_id=_user),'[]'::jsonb),
    'next_sanction',public.next_sanction(_user));
end$$;

-- 3.9 Moderação. Ações:
--   next (próximo degrau da escada), warning, suspend_24h, suspend_7d, ban (só admin),
--   block_now (bloqueio imediato sem prazo, para casos graves), lift (tira suspensão/bloqueio;
--   tirar banimento só admin), dismiss (denúncias sem provas), dismiss_false (denúncias falsas:
--   cada denunciante recebe uma advertência e perde peso nas próximas denúncias).
create or replace function public.admin_moderate(_user uuid,_action text,_reason text,_report_ids uuid[] default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare role text; target public.profiles; v_kind text:=_action; v_reason text:=nullif(trim(_reason),''); until timestamptz; ids uuid[]; rep uuid;
begin
  role:=public.require_staff();
  if _user=auth.uid() then raise exception 'not_allowed'; end if;
  select * into target from public.profiles where id=_user for update;
  if target.id is null then raise exception 'not_found'; end if;
  if role<>'admin' and (public.has_role(_user,'admin') or public.has_role(_user,'moderator')) then raise exception 'forbidden' using errcode='42501'; end if;
  if v_reason is null or char_length(v_reason)<3 or char_length(v_reason)>500 then raise exception 'reason_required'; end if;
  select coalesce(array_agg(id),'{}') into ids from public.reports
  where reported_user_id=_user and status='open' and (_report_ids is null or id=any(_report_ids));
  if v_kind='next' then v_kind:=public.next_sanction(_user); end if;

  if v_kind in('warning','suspend_24h','suspend_7d','ban','block_now') then
    if v_kind='ban' and role<>'admin' then raise exception 'forbidden' using errcode='42501'; end if;
    until:=case v_kind when 'suspend_24h' then now()+interval '24 hours' when 'suspend_7d' then now()+interval '7 days' end;
    insert into public.user_sanctions(user_id,kind,reason,report_ids,ends_at,created_by)
    values(_user,case when v_kind='block_now' then 'preventive' else v_kind end,v_reason,ids,until,auth.uid());
    if v_kind in('suspend_24h','suspend_7d') then
      update public.profiles set status='suspended',suspended_until=greatest(until,case when status='suspended' then suspended_until end) where id=_user and status<>'banned';
    elsif v_kind='block_now' then
      update public.profiles set status='suspended',suspended_until=null where id=_user and status<>'banned';
    elsif v_kind='ban' then
      update public.profiles set status='banned',suspended_until=null where id=_user;
    else
      insert into public.notifications(user_id,type,payload) values(_user,'moderation_warning',jsonb_build_object('reason',v_reason));
    end if;
    update public.reports set status='resolved',resolution='valid',reviewed_by=auth.uid(),reviewed_at=now(),review_note=v_reason where id=any(ids);
  elsif v_kind='lift' then
    if target.status='banned' and role<>'admin' then raise exception 'forbidden' using errcode='42501'; end if;
    update public.profiles set status='active',suspended_until=null where id=_user and status in('suspended','banned');
    update public.user_sanctions set revoked_at=now(),revoked_by=auth.uid()
    where user_id=_user and revoked_at is null and kind in('suspend_24h','suspend_7d','ban','preventive') and (ends_at is null or ends_at>now());
  elsif v_kind in('dismiss','dismiss_false') then
    if cardinality(ids)=0 then raise exception 'nothing_to_review'; end if;
    update public.reports set status='dismissed',resolution=case when v_kind='dismiss_false' then 'false' else 'insufficient' end,
      reviewed_by=auth.uid(),reviewed_at=now(),review_note=v_reason where id=any(ids);
    if v_kind='dismiss_false' then
      for rep in select distinct reporter_id from public.reports where id=any(ids) and reporter_id is not null loop
        insert into public.user_sanctions(user_id,kind,reason,report_ids,created_by)
        values(rep,'false_report',v_reason,ids,auth.uid());
        insert into public.notifications(user_id,type,payload) values(rep,'moderation_false_report',jsonb_build_object('reason',v_reason));
      end loop;
    end if;
    -- Bloqueio preventivo automático sem nenhuma denúncia válida restante: libera a conta.
    if target.status='suspended' and target.suspended_until is null
       and not exists(select 1 from public.reports where reported_user_id=_user and status='open')
       and not exists(select 1 from public.user_sanctions where user_id=_user and revoked_at is null and kind='preventive' and created_by is not null) then
      update public.profiles set status='active' where id=_user;
      update public.user_sanctions set revoked_at=now(),revoked_by=auth.uid() where user_id=_user and revoked_at is null and kind='preventive';
    end if;
  else
    raise exception 'invalid_action';
  end if;
  perform public.admin_log('moderation.'||v_kind,'profile',_user::text,jsonb_build_object('reason',v_reason,'reports',ids,'requested',_action));
  return jsonb_build_object('ok',true,'applied',v_kind,'reports',cardinality(ids));
end$$;

-- 3.10 Suporte.
create or replace function public.admin_list_tickets(_status text default 'open',_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_staff();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from(
    select t.id,t.subject,t.message,t.status,t.admin_notes,t.created_at,t.updated_at,t.user_id,
      p.public_name,p.user_code,
      (select count(*) from public.support_replies r where r.ticket_id=t.id) as replies,
      (select max(r.created_at) from public.support_replies r where r.ticket_id=t.id) as last_reply_at
    from public.support_tickets t left join public.profiles p on p.id=t.user_id
    where _status='all' or t.status=_status or (_status='open' and t.status='in_review')
    order by t.created_at
    limit greatest(1,least(coalesce(_limit,100),500))) x),'[]'::jsonb);
end$$;

create or replace function public.admin_ticket_thread(_ticket uuid) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_staff();
  return coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'body',r.body,'from_staff',r.from_staff,'created_at',r.created_at,
      'author',case when r.from_staff then 'staff' else p.public_name end) order by r.created_at)
    from public.support_replies r left join public.profiles p on p.id=r.author_id where r.ticket_id=_ticket),'[]'::jsonb);
end$$;

create or replace function public.admin_reply_ticket(_ticket uuid,_body text,_status text default 'in_review') returns jsonb
language plpgsql security definer set search_path=public as $$
declare t public.support_tickets; body text:=trim(coalesce(_body,''));
begin
  perform public.require_staff();
  select * into t from public.support_tickets where id=_ticket for update;
  if t.id is null then raise exception 'not_found'; end if;
  if char_length(body) not between 2 and 2000 then raise exception 'invalid_message'; end if;
  if _status not in('open','in_review','resolved','rejected') then raise exception 'invalid_status'; end if;
  insert into public.support_replies(ticket_id,author_id,from_staff,body) values(t.id,auth.uid(),true,body);
  update public.support_tickets set status=_status,updated_at=now() where id=t.id;
  insert into public.notifications(user_id,type,payload) values(t.user_id,'support_reply',jsonb_build_object('ticket_id',t.id));
  perform public.admin_log('support.reply','support_ticket',t.id::text,jsonb_build_object('status',_status));
  return jsonb_build_object('ok',true);
end$$;

create or replace function public.admin_update_ticket(_ticket uuid,_status text,_notes text default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare t public.support_tickets;
begin
  perform public.require_staff();
  select * into t from public.support_tickets where id=_ticket for update;
  if t.id is null then raise exception 'not_found'; end if;
  if _status not in('open','in_review','resolved','rejected') then raise exception 'invalid_status'; end if;
  if char_length(coalesce(_notes,''))>2000 then raise exception 'invalid_notes'; end if;
  update public.support_tickets set status=_status,admin_notes=coalesce(_notes,admin_notes),updated_at=now() where id=t.id;
  perform public.admin_log('support.status','support_ticket',t.id::text,jsonb_build_object('from',t.status,'to',_status,'notes_changed',_notes is not null));
  return jsonb_build_object('ok',true);
end$$;

-- 3.11 Busca de usuário por código (NOME#1234 ou NOME1234). Moderador vê só dados públicos
-- e de moderação; dados privados (nome completo, nascimento, telefone, e-mail) só para admin
-- que pedir explicitamente — e cada visualização fica registrada na auditoria.
create or replace function public.admin_find_user(_code text,_include_private boolean default false) returns jsonb
language plpgsql security definer set search_path=public as $$
declare role text; p public.profiles; code text:=upper(regexp_replace(coalesce(_code,''),'\s','','g')); out jsonb;
begin
  role:=public.require_staff();
  if _include_private and role<>'admin' then raise exception 'forbidden' using errcode='42501'; end if;
  select * into p from public.profiles where user_code=code or user_code_slug=replace(code,'#','') limit 1;
  if p.id is null then
    perform public.admin_log('user.lookup_miss','profile',null,jsonb_build_object('code',left(code,40)));
    return null;
  end if;
  out:=jsonb_build_object(
    'id',p.id,'public_name',p.public_name,'user_code',p.user_code,'avatar_id',p.avatar_id,
    'status',p.status,'suspended_until',p.suspended_until,'is_adult',p.is_adult,'level',p.level,'xp',p.xp,
    'grade',p.grade,'class_letter',p.class_letter,'shift',p.shift,'onboarding_completed',p.onboarding_completed,
    'created_at',p.created_at,'last_seen_at',p.last_seen_at,'school_locked_until',p.school_locked_until,
    'school',(select jsonb_build_object('id',s.id,'name',s.name,'approved',s.approved,'active',s.active,'city',c.name,'state',s.state_code)
      from public.schools s left join public.cities c on c.id=s.city_id where s.id=p.school_id),
    'roles',(select coalesce(jsonb_agg(r.role),'[]'::jsonb) from public.user_roles r where r.user_id=p.id),
    'reports_received',(select count(*) from public.reports where reported_user_id=p.id),
    'reports_made',(select count(*) from public.reports where reporter_id=p.id),
    'false_reports',(select count(*) from public.reports where reporter_id=p.id and resolution='false'),
    'sanctions',coalesce((select jsonb_agg(jsonb_build_object('kind',s.kind,'reason',s.reason,'starts_at',s.starts_at,'ends_at',s.ends_at,'revoked_at',s.revoked_at) order by s.created_at desc)
      from public.user_sanctions s where s.user_id=p.id),'[]'::jsonb),
    'next_sanction',public.next_sanction(p.id),
    'private',null);
  if _include_private then
    out:=jsonb_set(out,'{private}',jsonb_build_object('full_name',p.full_name,'birth_date',p.birth_date,'phone',p.phone,
      'email',(select u.email from auth.users u where u.id=p.id)));
    perform public.admin_log('user.view_private','profile',p.id::text,jsonb_build_object('fields',jsonb_build_array('full_name','birth_date','phone','email')));
  else
    perform public.admin_log('user.lookup','profile',p.id::text,'{}'::jsonb);
  end if;
  return out;
end$$;

-- 3.12 Auditoria (só admin).
create or replace function public.admin_list_audit(_limit int default 200,_before bigint default null) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_staff(true);
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.id desc) from(
    select a.id,a.actor_id,a.actor_role,a.action,a.target_type,a.target_id,a.details,a.created_at,p.public_name as actor_name,p.user_code as actor_code
    from public.admin_audit_log a left join public.profiles p on p.id=a.actor_id
    where _before is null or a.id<_before
    order by a.id desc
    limit greatest(1,least(coalesce(_limit,200),500))) x),'[]'::jsonb);
end$$;

-- =====================================================================================
-- 4. PERMISSÕES DAS FUNÇÕES
-- =====================================================================================
-- Funções novas nascem executáveis por PUBLIC: fecha tudo e abre só o necessário.
revoke all on function public.require_staff(boolean),public.admin_log(text,text,text,jsonb),public.reporter_weight(uuid,boolean),
  public.lift_expired_suspensions(),public.reports_auto_protect(),public.next_sanction(uuid) from public,anon,authenticated;
revoke all on function public.my_staff_role(),public.refresh_my_status(),public.reply_support_ticket(uuid,text),public.admin_overview(),
  public.admin_list_school_suggestions(text,int),public.admin_review_school_suggestion(uuid,text,jsonb),
  public.admin_list_school_changes(text,int),public.admin_review_school_change(uuid,text,text),
  public.admin_list_report_groups(text,int),public.admin_user_reports(uuid),public.admin_moderate(uuid,text,text,uuid[]),
  public.admin_list_tickets(text,int),public.admin_ticket_thread(uuid),public.admin_reply_ticket(uuid,text,text),
  public.admin_update_ticket(uuid,text,text),public.admin_find_user(text,boolean),public.admin_list_audit(int,bigint) from public,anon;
grant execute on function public.my_staff_role(),public.refresh_my_status(),public.reply_support_ticket(uuid,text),public.admin_overview(),
  public.admin_list_school_suggestions(text,int),public.admin_review_school_suggestion(uuid,text,jsonb),
  public.admin_list_school_changes(text,int),public.admin_review_school_change(uuid,text,text),
  public.admin_list_report_groups(text,int),public.admin_user_reports(uuid),public.admin_moderate(uuid,text,text,uuid[]),
  public.admin_list_tickets(text,int),public.admin_ticket_thread(uuid),public.admin_reply_ticket(uuid,text,text),
  public.admin_update_ticket(uuid,text,text),public.admin_find_user(text,boolean),public.admin_list_audit(int,bigint) to authenticated,service_role;
grant execute on function public.require_staff(boolean),public.admin_log(text,text,text,jsonb),public.reporter_weight(uuid,boolean),
  public.lift_expired_suspensions(),public.next_sanction(uuid) to service_role;

-- 4.1 Se o pg_cron estiver ligado no projeto, libera suspensões vencidas a cada 10 minutos.
do $$begin
  if exists(select 1 from pg_extension where extname='pg_cron') then
    perform cron.schedule('classwars-lift-suspensions','*/10 * * * *','select public.lift_expired_suspensions()');
  end if;
exception when others then null;
end$$;
