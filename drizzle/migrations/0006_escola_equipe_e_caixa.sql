-- 0006 · Escola da equipe "ADMINISTRADOR" e caixa de entrada do painel admin.
-- 1. Uma escola especial (network='equipe') que ninguém escolhe sozinho: só um admin coloca
--    ou tira alguém dela (admin_set_staff_school), guardando a escola anterior para devolver.
--    Ela não aparece na busca de escolas nem nos rankings de escola/cidade/turma.
-- 2. Papéis: admin_set_role (só admin; ninguém tira o próprio admin nem o último admin).
-- 3. Caixa de entrada: linha do tempo única (suporte, réplicas, denúncias, sugestões de escola,
--    pedidos de troca) com lidos/não lidos por membro da equipe, e aviso in-app para a equipe
--    quando chega algo novo (no máximo um aviso não lido acumulado por pessoa).
-- Mesmo estilo da 0004: o navegador nunca escreve direto; toda ação passa por função security
-- definer que confere o papel e grava admin_audit_log. Idempotente.

-- =====================================================================================
-- 1. ESCOLA DA EQUIPE
-- =====================================================================================

-- 1.1 A rede aceita 'equipe' (troca a checagem antiga, qualquer que seja o nome dela).
do $$declare c text;begin
  for c in select conname from pg_constraint
    where conrelid='public.schools'::regclass and contype='c' and pg_get_constraintdef(oid) like '%network%' loop
    execute format('alter table public.schools drop constraint %I',c);
  end loop;
end$$;
alter table public.schools add constraint schools_network_check check(network in('publica','particular','equipe'));

-- 1.2 A escola. Id fixo para o site e as funções acharem sem depender do nome.
insert into public.schools(id,inep_code,name,short_name,city_id,state_code,country_code,network,approved,active,source,crest_seed)
values('00000000-0000-4000-8000-00000000ad01',null,'ADMINISTRADOR','ADMIN',null,null,'BR','equipe',true,true,'admin','equipe')
on conflict(id) do update set name=excluded.name,short_name=excluded.short_name,network='equipe',approved=true,active=true,
  inep_code=null,city_id=null,state_code=null,source='admin',updated_at=now();

create or replace function public.staff_school_id() returns uuid
language sql immutable parallel safe set search_path=public as $$select '00000000-0000-4000-8000-00000000ad01'::uuid$$;

create or replace function public.is_staff_school(_school uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select _school is not null and exists(select 1 from public.schools where id=_school and network='equipe')
$$;

-- 1.3 Quem está na escola da equipe e de onde veio (para devolver ao tirar).
create table if not exists public.staff_school_members(
  user_id uuid primary key references public.profiles(id) on delete cascade,
  previous_school_id uuid references public.schools(id) on delete set null,
  previous_locked_until timestamptz,
  added_by uuid references auth.users(id) on delete set null,
  added_at timestamptz not null default now()
);
alter table public.staff_school_members enable row level security;
revoke all on public.staff_school_members from public,anon,authenticated;
grant select on public.staff_school_members to authenticated;
grant all on public.staff_school_members to service_role;
drop policy if exists staff_members_read on public.staff_school_members;
create policy staff_members_read on public.staff_school_members for select to authenticated
  using(user_id=(select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));

-- 1.4 Trava no perfil (vale para save_onboarding, update_settings, troca aprovada e qualquer
-- função futura): entrar ou sair da escola da equipe só pela função do admin.
-- SQL Editor / service role (auth.uid() nulo) passa, como no profile_guard.
create or replace function public.staff_school_guard() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or coalesce(auth.role(),'')='service_role'
     or coalesce(current_setting('classwars.staff_assign',true),'')='on' then return new; end if;
  if tg_op='INSERT' then
    if public.is_staff_school(new.school_id) then raise exception 'school_reserved'; end if;
  elsif new.school_id is distinct from old.school_id then
    if public.is_staff_school(new.school_id) then raise exception 'school_reserved'; end if;
    if public.is_staff_school(old.school_id) then raise exception 'staff_school_locked'; end if;
  end if;
  return new;
end$$;
drop trigger if exists staff_school_guard on public.profiles;
create trigger staff_school_guard before insert or update of school_id on public.profiles
  for each row execute function public.staff_school_guard();

-- Pedido de troca para a escola da equipe também é recusado na hora.
create or replace function public.staff_school_change_guard() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or coalesce(auth.role(),'')='service_role' then return new; end if;
  if public.is_staff_school(new.to_school_id) then raise exception 'school_reserved'; end if;
  return new;
end$$;
drop trigger if exists staff_school_change_guard on public.school_change_requests;
create trigger staff_school_change_guard before insert or update of to_school_id on public.school_change_requests
  for each row execute function public.staff_school_change_guard();

-- 1.5 Busca de escolas: igual à 0003, sem a escola da equipe.
create or replace function public.search_schools(query text, city uuid default null, state text default null)
returns setof public.schools language sql stable security invoker set search_path = public, extensions as $$
  with q as (
    select public.normalize_search(coalesce(query, '')) as n,
           regexp_replace(coalesce(query, ''), '[^0-9]', '', 'g') as d
  ), w as (
    select q.n, q.d, array_remove(string_to_array(q.n, ' '), '') as words from q
  )
  select s.*
  from public.schools s, w
  where s.approved and s.active
    and s.network is distinct from 'equipe'
    and (city is null or s.city_id = city)
    and (state is null or s.state_code = state)
    and (
      (char_length(w.n) >= 3
        and s.search_name like '%' || w.n || '%'
        or (cardinality(w.words) > 1 and char_length(w.n) >= 3
          and not exists (select 1 from unnest(w.words) x where s.search_name not like '%' || x || '%')))
      or (char_length(w.d) = 8 and w.d = w.n and s.inep_code = w.d)
    )
  order by
    (s.search_name = w.n) desc,
    (s.search_name like w.n || '%') desc,
    (' ' || s.search_name like '% ' || w.n || '%') desc,
    extensions.similarity(s.search_name, w.n) desc,
    s.name, s.id
  limit 20
$$;

-- 1.6 Ranking: igual à 0000, mas a escola da equipe não entra nos rankings de escola,
-- cidade e turma (no ranking de alunos a pessoa continua aparecendo).
create or replace function public.get_ranking(category text,game_id text default 'geral',season_type text default 'week',scope text default 'city')returns table(entity_id text,name text,school_id uuid,avatar_id text,points numeric,"position" bigint)language plpgsql stable security definer set search_path=public as $$declare since timestamptz;me public.profiles;begin select * into me from public.profiles where id=auth.uid();since:=case season_type when 'day' then date_trunc('day',now())when 'month' then date_trunc('month',now())when 'bimester' then date_trunc('year',now())+make_interval(months=>((extract(month from now())::int-1)/2)*2)when 'semester' then date_trunc('year',now())+make_interval(months=>((extract(month from now())::int-1)/6)*6)when 'year' then date_trunc('year',now())else date_trunc('week',now())end;
return query with scores as(select m.player1_id uid,m.p1_school_id sid,m.p1_class_key ck,m.points_p1 pts from public.matches m where m.ended_at>=since and (get_ranking.game_id='geral' or m.game_id=get_ranking.game_id)union all select m.player2_id,m.p2_school_id,m.p2_class_key,m.points_p2 from public.matches m where m.ended_at>=since and (get_ranking.game_id='geral' or m.game_id=get_ranking.game_id)),players as(select uid,sid,ck,sum(pts)::numeric total from scores where uid is not null group by uid,sid,ck),filtered as(select a.*,s.city_id from players a join public.schools s on s.id=a.sid where s.approved and (category='student' or s.network is distinct from 'equipe') and (scope='brasil' or me.id is null or (scope='city' and s.city_id=me.city_id)or(scope='school' and a.sid=me.school_id)or(scope='class' and a.sid=me.school_id and a.ck=me.school_id::text||':'||me.grade||':'||me.class_letter||':'||me.shift||':'||extract(year from now())::int))),grouped as(select f.*,case category when 'school' then f.sid::text when 'class' then f.ck when 'city' then f.city_id::text else f.uid::text end eid from filtered f),numbered as(select g.*,row_number()over(partition by eid order by total desc)rn,count(*)over(partition by eid)cnt from grouped g),totals as(select eid,max(sid::text)::uuid sid,sum(total)filter(where category='student')student_points,avg(total)filter(where rn<=ceil(cnt/2.0))team_points,max(cnt)cnt from numbered group by eid),result as(select t.eid,case category when 'student' then p.public_name when 'school' then s.name when 'city' then c.name else split_part(t.eid,':',2)||split_part(t.eid,':',3)||' · '||s.short_name end label,t.sid,p.avatar_id,case when category='student' then t.student_points else t.team_points end pts from totals t left join public.profiles p on p.id::text=t.eid left join public.schools s on s.id=t.sid left join public.cities c on c.id::text=t.eid where(category='student' or t.cnt>=5)and(category<>'student' or(p.status='active' and p.onboarding_completed)))select r.eid,coalesce(r.label,'Jogador removido'),r.sid,r.avatar_id,r.pts,rank()over(order by r.pts desc)from result r order by r.pts desc,r.eid limit 100;end$$;

-- 1.7 Coloca/tira alguém da escola da equipe (só admin).
create or replace function public.admin_set_staff_school(_target uuid,_on boolean) returns jsonb
language plpgsql security definer set search_path=public as $$
declare p public.profiles; m public.staff_school_members; sid uuid:=public.staff_school_id(); back uuid;
begin
  perform public.require_staff(true);
  select * into p from public.profiles where id=_target for update;
  if p.id is null then raise exception 'not_found'; end if;
  perform set_config('classwars.staff_assign','on',true);
  if coalesce(_on,false) then
    if p.school_id is not distinct from sid then
      perform set_config('classwars.staff_assign','',true);
      return jsonb_build_object('ok',true,'changed',false,'on',true);
    end if;
    insert into public.staff_school_members(user_id,previous_school_id,previous_locked_until,added_by)
      values(p.id,p.school_id,p.school_locked_until,auth.uid())
      on conflict(user_id) do update set previous_school_id=excluded.previous_school_id,
        previous_locked_until=excluded.previous_locked_until,added_by=excluded.added_by,added_at=now();
    update public.profiles set school_id=sid,school_locked_until=null where id=p.id;
    insert into public.notifications(user_id,type,payload) values(p.id,'staff_school',jsonb_build_object('on',true));
    perform public.admin_log('staff_school.add','profile',p.id::text,jsonb_build_object('previous_school',p.school_id));
  else
    if p.school_id is distinct from sid then
      delete from public.staff_school_members where user_id=p.id;
      perform set_config('classwars.staff_assign','',true);
      return jsonb_build_object('ok',true,'changed',false,'on',false);
    end if;
    select * into m from public.staff_school_members where user_id=p.id;
    back:=case when m.previous_school_id is not null and not public.is_staff_school(m.previous_school_id)
      and exists(select 1 from public.schools where id=m.previous_school_id and approved) then m.previous_school_id end;
    update public.profiles set school_id=back,school_locked_until=m.previous_locked_until where id=p.id;
    delete from public.staff_school_members where user_id=p.id;
    insert into public.notifications(user_id,type,payload) values(p.id,'staff_school',jsonb_build_object('on',false));
    perform public.admin_log('staff_school.remove','profile',p.id::text,jsonb_build_object('restored_school',back));
  end if;
  perform set_config('classwars.staff_assign','',true);
  return jsonb_build_object('ok',true,'changed',true,'on',coalesce(_on,false),'school_id',case when coalesce(_on,false) then sid else back end);
end$$;

-- =====================================================================================
-- 2. PAPÉIS DA EQUIPE
-- =====================================================================================
create or replace function public.admin_set_role(_target uuid,_role text,_on boolean) returns jsonb
language plpgsql security definer set search_path=public as $$
declare r public.app_role; had boolean;
begin
  perform public.require_staff(true);
  if _role not in('moderator','admin') then raise exception 'invalid_role'; end if;
  r:=_role::public.app_role;
  if not exists(select 1 from public.profiles where id=_target) then raise exception 'not_found'; end if;
  had:=public.has_role(_target,r);
  if coalesce(_on,false) then
    if had then return jsonb_build_object('ok',true,'changed',false); end if;
    insert into public.user_roles(user_id,role) values(_target,r) on conflict(user_id,role) do nothing;
  else
    if not had then return jsonb_build_object('ok',true,'changed',false); end if;
    if r='admin' and _target=auth.uid() then raise exception 'cannot_remove_self'; end if;
    if r='admin' and (select count(*) from public.user_roles where role='admin')<=1 then raise exception 'last_admin'; end if;
    delete from public.user_roles where user_id=_target and role=r;
  end if;
  insert into public.notifications(user_id,type,payload) values(_target,'staff_role',jsonb_build_object('role',_role,'on',coalesce(_on,false)));
  perform public.admin_log(case when coalesce(_on,false) then 'role.grant' else 'role.revoke' end,'profile',_target::text,jsonb_build_object('role',_role));
  return jsonb_build_object('ok',true,'changed',true);
end$$;

-- Situação de equipe de um usuário (complementa admin_find_user da 0004, que não muda).
create or replace function public.admin_user_flags(_user uuid) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  perform public.require_staff();
  return jsonb_build_object(
    'staff_school',exists(select 1 from public.profiles where id=_user and school_id=public.staff_school_id()),
    'roles',(select coalesce(jsonb_agg(r.role),'[]'::jsonb) from public.user_roles r where r.user_id=_user));
end$$;

-- =====================================================================================
-- 3. CAIXA DE ENTRADA
-- =====================================================================================

-- 3.1 Lido por pessoa da equipe: item a item, mais uma marca "tudo antes disto está lido".
create table if not exists public.admin_inbox_reads(
  admin_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check(kind in('ticket','ticket_reply','report','suggestion','school_change')),
  item_id uuid not null,
  read_at timestamptz not null default now(),
  primary key(admin_id,kind,item_id)
);
create table if not exists public.admin_inbox_marks(
  admin_id uuid primary key references auth.users(id) on delete cascade,
  read_before timestamptz not null default now()
);
do $$declare t text;begin foreach t in array array['admin_inbox_reads','admin_inbox_marks'] loop
  execute format('alter table public.%I enable row level security; revoke all on public.%I from public,anon,authenticated; grant select on public.%I to authenticated; grant all on public.%I to service_role',t,t,t,t);
  execute format('drop policy if exists own_inbox on public.%I',t);
  execute format('create policy own_inbox on public.%I for select to authenticated using(admin_id=(select auth.uid()))',t);
end loop;end$$;
create index if not exists support_replies_student on public.support_replies(created_at desc) where not from_staff;
create index if not exists reports_created on public.reports(created_at desc);

-- 3.2 Todos os itens numa linha do tempo (interna: sem checagem de papel; não exposta).
create or replace function public.inbox_items(_since timestamptz)
returns table(kind text,id uuid,created_at timestamptz,user_id uuid,title text,body text,status text,pending boolean,grave boolean,ref_id uuid)
language sql stable security definer set search_path=public as $$
  select 'ticket',t.id,t.created_at,t.user_id,t.subject,left(t.message,240),t.status,t.status in('open','in_review'),false,t.id
    from public.support_tickets t where t.created_at>=_since
  union all
  select 'ticket_reply',r.id,r.created_at,r.author_id,t.subject,left(r.body,240),t.status,t.status in('open','in_review'),false,t.id
    from public.support_replies r join public.support_tickets t on t.id=r.ticket_id where not r.from_staff and r.created_at>=_since
  union all
  select 'report',x.id,x.created_at,x.reporter_id,x.reason,left(x.details,240),x.status,x.status='open',x.reason in('assedio','conteudo_sexual'),x.reported_user_id
    from public.reports x where x.created_at>=_since
  union all
  select 'suggestion',g.id,g.created_at,g.user_id,g.name,coalesce(c.name||' · '||c.state_code,''),g.status,g.status='pending',false,g.id
    from public.school_suggestions g left join public.cities c on c.id=g.city_id where g.created_at>=_since
  union all
  select 'school_change',q.id,q.created_at,q.user_id,s.name,left(q.reason,240),q.status,q.status='pending',false,q.id
    from public.school_change_requests q left join public.schools s on s.id=q.to_school_id where q.created_at>=_since
$$;

-- 3.3 Caixa paginada (mais novo primeiro). Janela de 180 dias.
create or replace function public.admin_inbox(_limit int default 50,_before timestamptz default null) returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare mark timestamptz;
begin
  perform public.require_staff();
  select read_before into mark from public.admin_inbox_marks where admin_id=auth.uid();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id) from(
    select i.kind,i.id,i.created_at,i.title,i.body,i.status,i.pending,i.grave,i.ref_id,
      p.public_name as user_name,p.user_code,
      case when i.kind='report' then (select q.public_name from public.profiles q where q.id=i.ref_id) end as target_name,
      case when i.kind='report' then (select q.user_code from public.profiles q where q.id=i.ref_id) end as target_code,
      (i.created_at<=coalesce(mark,'-infinity'::timestamptz)
        or exists(select 1 from public.admin_inbox_reads r where r.admin_id=auth.uid() and r.kind=i.kind and r.item_id=i.id)) as read
    from public.inbox_items(now()-interval '180 days') i
    left join public.profiles p on p.id=i.user_id
    where _before is null or i.created_at<_before
    order by i.created_at desc,i.id
    limit greatest(1,least(coalesce(_limit,50),200))) x),'[]'::jsonb);
end$$;

-- 3.4 Não lidos (para o cabeçalho e a aba). Conta até 99.
create or replace function public.admin_unread_count() returns int
language plpgsql stable security definer set search_path=public as $$
declare mark timestamptz; n int;
begin
  if auth.uid() is null or not(public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) then return 0; end if;
  select read_before into mark from public.admin_inbox_marks where admin_id=auth.uid();
  select count(*) into n from(
    select 1 from public.inbox_items(greatest(coalesce(mark,'-infinity'::timestamptz),now()-interval '180 days')) i
    where i.created_at>coalesce(mark,'-infinity'::timestamptz)
      and not exists(select 1 from public.admin_inbox_reads r where r.admin_id=auth.uid() and r.kind=i.kind and r.item_id=i.id)
    limit 99) x;
  return n;
end$$;

-- 3.5 Marca como lido: um item (kind,id) ou tudo (kind='all'). Também limpa o aviso in-app.
create or replace function public.admin_mark_read(_kind text,_id uuid default null) returns jsonb
language plpgsql security definer set search_path=public as $$
begin
  perform public.require_staff();
  if _kind='all' then
    insert into public.admin_inbox_marks(admin_id,read_before) values(auth.uid(),now())
      on conflict(admin_id) do update set read_before=now();
    delete from public.admin_inbox_reads where admin_id=auth.uid();
    update public.notifications set read_at=now() where user_id=auth.uid() and type='admin_inbox' and read_at is null;
  elsif _kind in('ticket','ticket_reply','report','suggestion','school_change') and _id is not null then
    insert into public.admin_inbox_reads(admin_id,kind,item_id) values(auth.uid(),_kind,_id) on conflict do nothing;
  else
    raise exception 'invalid_action';
  end if;
  return jsonb_build_object('ok',true,'unread',public.admin_unread_count());
end$$;

-- 3.6 Aviso in-app para a equipe. Anti-spam: cada pessoa tem no máximo UM aviso 'admin_inbox'
-- não lido; os próximos itens só somam no contador dele. Nunca quebra a inserção original.
create or replace function public.notify_staff_inbox() returns trigger
language plpgsql security definer set search_path=public as $$
declare k text:=case tg_table_name when 'support_tickets' then 'ticket' when 'support_replies' then 'ticket_reply'
  when 'reports' then 'report' when 'school_suggestions' then 'suggestion' else 'school_change' end;
begin
  if tg_table_name='support_replies' then
    if (to_jsonb(new)->>'from_staff')::boolean then return null; end if;
  end if;
  begin
    update public.notifications n set payload=jsonb_build_object('count',coalesce((n.payload->>'count')::int,1)+1,'last_kind',k,'last_id',new.id),created_at=now()
      where n.type='admin_inbox' and n.read_at is null
        and n.user_id in(select r.user_id from public.user_roles r where r.role in('admin','moderator'));
    insert into public.notifications(user_id,type,payload)
      select distinct r.user_id,'admin_inbox',jsonb_build_object('count',1,'last_kind',k,'last_id',new.id)
      from public.user_roles r join public.profiles p on p.id=r.user_id
      where r.role in('admin','moderator') and r.user_id is distinct from auth.uid()
        and not exists(select 1 from public.notifications n where n.user_id=r.user_id and n.type='admin_inbox' and n.read_at is null);
  exception when others then null;
  end;
  return null;
end$$;
do $$declare t text;begin foreach t in array array['support_tickets','support_replies','reports','school_suggestions','school_change_requests'] loop
  execute format('drop trigger if exists notify_staff_inbox on public.%I',t);
  execute format('create trigger notify_staff_inbox after insert on public.%I for each row execute function public.notify_staff_inbox()',t);
end loop;end$$;

-- =====================================================================================
-- 4. PERMISSÕES DAS FUNÇÕES
-- =====================================================================================
revoke all on function public.staff_school_guard(),public.staff_school_change_guard(),public.notify_staff_inbox(),
  public.inbox_items(timestamptz) from public,anon,authenticated;
revoke all on function public.admin_set_staff_school(uuid,boolean),public.admin_set_role(uuid,text,boolean),public.admin_user_flags(uuid),
  public.admin_inbox(int,timestamptz),public.admin_unread_count(),public.admin_mark_read(text,uuid),public.is_staff_school(uuid) from public,anon;
grant execute on function public.admin_set_staff_school(uuid,boolean),public.admin_set_role(uuid,text,boolean),public.admin_user_flags(uuid),
  public.admin_inbox(int,timestamptz),public.admin_unread_count(),public.admin_mark_read(text,uuid) to authenticated,service_role;
grant execute on function public.staff_school_id(),public.is_staff_school(uuid) to anon,authenticated,service_role;
grant execute on function public.inbox_items(timestamptz) to service_role;
