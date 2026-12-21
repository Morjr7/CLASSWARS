-- 0003: estrutura para a lista oficial de escolas (Censo Escolar / INEP) e para
-- todos os municípios (códigos IBGE), mais a busca de escolas e de cidades.
-- Os DADOS (5.570 municípios e as escolas reais) entram numa migração gerada por
-- scripts/escolas/gerar_sql.py a partir dos microdados do INEP (ver docs/escolas-inep.md).
-- Esta migração é segura de rodar antes dos dados: não apaga nem esconde nada.

-- Texto de busca: minúsculas, sem acento e sem pontuação ("E.E. João" -> "e e joao").
create or replace function public.normalize_search(t text) returns text
language sql immutable strict parallel safe set search_path = public, extensions as
$$select btrim(regexp_replace(lower(extensions.unaccent('extensions.unaccent'::regdictionary, t)), '[^a-z0-9]+', ' ', 'g'))$$;

-- Escolas: rede detalhada, bairro, ativa/inativa, origem do registro, ano do Censo
-- em que a escola apareceu pela última vez (inep_year) e texto de busca.
alter table public.schools
  add column if not exists dependency text check (dependency in ('federal', 'estadual', 'municipal', 'privada')),
  add column if not exists neighborhood text,
  add column if not exists active boolean not null default true,
  add column if not exists source text not null default 'suggestion' check (source in ('inep', 'suggestion', 'seed', 'admin')),
  add column if not exists updated_at timestamptz default now(),
  add column if not exists inep_year smallint,
  add column if not exists search_name text generated always as (public.normalize_search(coalesce(name, '') || case when short_name is null or short_name = name then '' else ' ' || short_name end)) stored;

-- Linhas que já existiam: as "Escola Estadual Exemplo ..." vieram da semente da 0000.
update public.schools set source = 'seed' where inep_code is null and created_by is null and name like 'Escola Estadual Exemplo %';
update public.schools set source = 'inep' where inep_code is not null;

create index if not exists schools_search_trgm on public.schools using gin (search_name extensions.gin_trgm_ops);
create index if not exists schools_city_listed on public.schools (city_id) where approved and active;
create index if not exists schools_state_listed on public.schools (state_code) where approved and active;

-- Municípios: um código IBGE por cidade (vários NULL continuam permitidos) e texto de busca.
create unique index if not exists cities_ibge_code on public.cities (ibge_code);
alter table public.cities
  add column if not exists search_name text generated always as (public.normalize_search(name)) stored;
create index if not exists cities_search_trgm on public.cities using gin (search_name extensions.gin_trgm_ops);

-- Busca de escolas: sem acento, por trecho, palavras em qualquer ordem, filtro por
-- cidade/UF, código INEP de 8 dígitos, ordenada por semelhança, no máximo 20 resultados.
-- Mesma assinatura e mesmo retorno da versão da 0000 (o site não precisa mudar).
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

-- Busca de cidades (para o cadastro não precisar baixar os 5.570 municípios de uma vez).
create or replace function public.search_cities(query text, state text default null)
returns setof public.cities language sql stable security invoker set search_path = public, extensions as $$
  with q as (select public.normalize_search(coalesce(query, '')) as n)
  select c.*
  from public.cities c, q
  where (state is null or c.state_code = state)
    and char_length(q.n) >= 2
    and c.search_name like '%' || q.n || '%'
  order by
    (c.search_name = q.n) desc,
    (c.search_name like q.n || '%') desc,
    extensions.similarity(c.search_name, q.n) desc,
    c.name, c.id
  limit 30
$$;

revoke all on function public.search_cities(text, text) from public;
grant execute on function public.search_cities(text, text) to anon, authenticated, service_role;
grant execute on function public.normalize_search(text) to anon, authenticated, service_role;
