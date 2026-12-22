# Lovable · Admin: escola ADMINISTRADOR e caixa de entrada (migração 0006)

O que a 0006 faz (arquivo `drizzle/migrations/0006_escola_equipe_e_caixa.sql`):

- Cria a escola especial **ADMINISTRADOR** (id fixo `00000000-0000-4000-8000-00000000ad01`, rede `equipe`).
  Ela não aparece na busca de escolas nem nos rankings de escola, cidade e turma. Ninguém consegue
  escolhê-la no cadastro, nas configurações ou num pedido de troca (erro `school_reserved`), e quem
  está nela não sai sozinho (`staff_school_locked`). Só um admin coloca ou tira alguém pelo painel
  (`admin_set_staff_school`). Ao tirar, a pessoa volta para a escola anterior.
- Papéis: `admin_set_role`, só para admin. Ninguém tira o próprio admin e precisa sobrar pelo menos um admin.
- Caixa de entrada do /admin: `admin_inbox`, `admin_mark_read`, `admin_unread_count`, com avisos
  in-app para a equipe (no máximo um aviso não lido por pessoa, que vai somando).

## Prompt para colar no Lovable

```
Aplique no banco a migração que está no GitHub: drizzle/migrations/0006_escola_equipe_e_caixa.sql.
Não altere o conteúdo do arquivo. Ela é idempotente (pode rodar de novo sem problema).
Repare os snapshots do histórico se precisar, sem mudar o banco nem o .sql.

Depois rode este SQL, uma vez, para colocar a minha conta (user_id 7883ddb8-23a7-428c-b754-e07bd46344db)
na escola ADMINISTRADOR:

insert into public.staff_school_members(user_id, previous_school_id, previous_locked_until, added_by)
select p.id, p.school_id, p.school_locked_until, p.id
from public.profiles p
where p.id = '7883ddb8-23a7-428c-b754-e07bd46344db'
  and p.school_id is distinct from public.staff_school_id()
on conflict (user_id) do nothing;

update public.profiles
set school_id = public.staff_school_id(), school_locked_until = null
where id = '7883ddb8-23a7-428c-b754-e07bd46344db';

insert into public.admin_audit_log(actor_id, actor_role, action, target_type, target_id, details)
values ('7883ddb8-23a7-428c-b754-e07bd46344db', 'admin', 'staff_school.add', 'profile',
        '7883ddb8-23a7-428c-b754-e07bd46344db', '{"via":"sql_editor"}');

Depois me mostre o resultado destas consultas:
1) select id, name, network, approved, active from public.schools where network = 'equipe';
2) select p.public_name, p.user_code, s.name from public.profiles p join public.schools s on s.id = p.school_id
   where p.id = '7883ddb8-23a7-428c-b754-e07bd46344db';
3) select count(*) from public.search_schools('administrador');   -- deve dar 0
4) select proname from pg_proc where proname in ('admin_inbox','admin_mark_read','admin_unread_count',
   'admin_set_staff_school','admin_set_role','admin_user_flags') order by 1;   -- 6 linhas
Me diga se deu algum erro.
```

Observações:

- O SQL acima roda no SQL Editor (sem usuário logado), por isso passa pela trava. Pelo site, a mesma
  coisa é o botão **Usuários → buscar GUILHERME#2465 → Colocar na equipe**.
- Para dar acesso a outra pessoa: aba Usuários, buscar o código, "Colocar na equipe" e, se quiser,
  "Dar papel de moderador".
- Função para o contador do cabeçalho: `admin_unread_count()` (retorna 0 para quem não é da equipe;
  no front: `unreadCountOptions()` em `src/components/admin/api.ts`).
