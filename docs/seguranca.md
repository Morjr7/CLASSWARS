# ClassWars: segurança do backend

Auditoria de 21/12/2026: migrações 0000 e 0001, `src/integrations/supabase`, `src/hooks/use-auth.tsx`, chamadas `rpc` do front e o novo servidor de partidas.
As correções de banco estão em `drizzle/migrations/0002_online_matches.sql`. Testei a migração num Postgres 16 local que imita o Supabase (papéis `anon`, `authenticated` e `service_role`, `auth.uid()`, os privilégios padrão do schema `public` e a publicação `supabase_realtime`). Ela foi aplicada duas vezes (é idempotente) e funcionou junto com 0003 e 0004.

## 1. O que foi achado e corrigido (na 0002)

| # | Gravidade | Achado | Correção |
|---|---|---|---|
| 1 | **Crítica** | As views `public_profiles`, `public_player_ratings`, `public_player_medals` e `public_player_titles` aceitam escrita automática. Elas rodam com o dono, que ignora o RLS. No Supabase, os privilégios padrão do schema `public` dão ALL para `anon`/`authenticated`. Testei localmente: **um visitante sem login conseguiu `UPDATE public_player_ratings SET rating=3000` e `UPDATE public_profiles SET level=99`** (e um DELETE apagaria perfis). | `revoke insert,update,delete,truncate,references,trigger` nas 4 views para `public`, `anon` e `authenticated`. Depois do revoke, o mesmo teste dá `permission denied`. |
| 2 | Alta (proteção de menores) | `save_onboarding` aceitava refazer etapas depois do cadastro concluído (`onboarding_step=8`). Com isso dava para **trocar a data de nascimento a qualquer hora**: um adulto vira "menor" e passa a adicionar menores. Também dava para trocar o nome completo e trocar de turma sem a trava de 30 dias. | Trigger `profile_guard` em `profiles`. Com o cadastro concluído, bloqueia a troca de `birth_date` (`birth_date_locked`), de `full_name` (`name_locked`) e de série, turma ou turno fora de `update_settings` (`class_locked`). Admin e service role passam. Testado. |
| 3 | Média (privacidade) | `public_profiles` mostrava para **visitante sem login** a letra da turma, o turno e o "visto por último" de qualquer aluno. Com nome + escola + série + turma + turno, um estranho sabe onde e quando encontrar um aluno de 13 anos. | A view foi recriada com as mesmas colunas e tipos. Para visitante sem login, `class_letter`, `shift` e `last_seen_at` vêm `null`. Quem está logado continua vendo. |
| 4 | Média | `schools` tinha `public_read using(true)`: escolas sugeridas e não aprovadas (o texto livre que o aluno digitou) e o `created_by` ficavam públicos. | Visitante vê só as aprovadas. Logado vê as aprovadas e as que ele sugeriu. Admin e moderador veem tudo. |
| 5 | Média | Denúncia em massa: o único limite era 1 denúncia por alvo a cada 24 h. Dava para denunciar centenas de pessoas por dia. | Trigger: no máximo 10 denúncias em 24 h por pessoa. A partir da 6ª no dia, a denúncia não conta para ação automática. Isso complementa o `reporter_weight` da 0004. |
| 6 | Baixa | Spam: `support_tickets` e `school_suggestions` não tinham limite. | No máximo 10 chamados por dia e 3 sugestões de escola pendentes por pessoa. |
| 7 | Baixa (defesa em profundidade) | Tabelas com o ALL padrão do Supabase para `anon`/`authenticated`. Hoje o RLS bloqueia a escrita, mas uma política `for all` esquecida no futuro abriria escrita direta. | `revoke insert,update,delete,truncate,...` de `anon` e `authenticated` em todas as 22 tabelas de 0000. Nada no front escreve direto: tudo passa por `rpc`. |

## 2. Partidas online: como ficou protegido

- **O servidor é o juiz.** O navegador só manda "quero jogar X" (`submitMatchMove`). O servidor carrega o estado, confere assento, vez, versão e prazo, chama `parseMove` e `applyMove` do motor e grava tudo numa única transação (`match_commit`, com `where version = esperada`). Clique duplo ou dois lances ao mesmo tempo: só um vale. Os testes cobrem isso.
- **Informação escondida.** `match_states` (estado completo e semente) e `matchmaking_queue`/`match_challenges` não têm nenhum grant para `anon` ou `authenticated`. Só o service role acessa. Cada jogador lê **só a própria linha** de `match_views` (RLS `user_id = auth.uid()`), e o Realtime respeita esse RLS. Em `match_moves`, cada um lê só os próprios lances, porque o lance do adversário pode revelar a frota, por exemplo. Há um teste que confere que a visão de um jogador nunca contém o segredo do outro.
- **Sorteio verificável.** A semente tem 32 bytes de `crypto.getRandomValues` em hex. `seed_hash = hex(sha256(utf8(semente)))` é público desde o início, e a semente é revelada em `matches.seed_revealed` no fim (a página `/verificar` confere). A semente fica em texto puro em `match_states`. Cifrar só ela não adiantaria, porque o estado (baralho, mãos) fica na mesma tabela fechada.
- **Funções do juiz** (`match_create`, `match_commit`, `match_finalize`, `matchmaking_claim`, `match_heartbeat`, `match_offer_rematch`, `award_medal`, `award_season_champions`): `security definer` com `set search_path=public` e EXECUTE **só para service_role**. Elas foram revogadas explicitamente de `anon` e `authenticated`, porque o Supabase concede EXECUTE por padrão.
- **Chave service role:** só em `client.server.ts` (process.env). O juiz carrega essa chave por `import()` dinâmico dentro dos handlers (`matches.functions.ts` → `repo.server.ts`). Arquivos `*.server.ts` são bloqueados no bundle do navegador pelo import-protection do TanStack Start.
- **Entradas:** todas validadas com zod `.strict()`: uuid, versão inteira, código do desafio com alfabeto fixo e lance de no máximo 8 KB. O formato do lance é validado pelo `parseMove` do motor.
- **Limite de taxa:** balde de fichas por usuário (8 de rajada, 4 por segundo). Vale por instância do Worker, então é melhor esforço. A proteção forte é a versão no banco. Desafios: no máximo 20 por dia.
- **Erros:** o cliente recebe só códigos curtos (`stale_version`, `illegal_move`…). Erros de banco viram `internal`, sem vazar detalhes.
- **Anti-farm:** depois de 3 partidas no dia contra o mesmo adversário, a partida não vale rating nem pontos. Contra o computador nunca vale rating; os pontos e o XP têm limite diário.
- **Desafio por link** só entre a mesma faixa etária (menor com menor, adulto com adulto), a mesma regra das amizades. Bloqueados não se enfrentam (nem na fila).

## 3. O que falta (não corrigi, por estar fora da minha migração ou por depender de decisão)

1. **`has_role(_user_id, role)` aceita qualquer `_user_id`** (0000, linhas 12-13 e 95). Qualquer usuário logado descobre quem é admin ou moderador. Correção sugerida: dentro da função, `and (_user_id = auth.uid() or auth.uid() is null)`. Antes, conferir se alguma função da 0004 checa o papel de **outra** pessoa.
2. **`get_ranking` é `security definer`, executável por `anon` e varre `matches` inteira** em cada chamada (0000, linhas 77-78). Isso permite ataque de negação de serviço quando houver volume. Sugestões: cache (view materializada atualizada por pg_cron) e limite por IP no front. Também não respeita bloqueios (`blocks`).
3. **Logados ainda veem escola, série, turma e turno de todos** (`public_profiles`). Essa é uma decisão de produto do dono, ciente do risco. Uma opção para decidir: mostrar turma e turno só para quem é da mesma escola ou é amigo.
4. **`update_settings`** (0000, linha 86) não confere se o avatar está ativo ou desbloqueado (`unlock_rule`) e aceita `notification_preferences` de qualquer tamanho. Sugestão: validar `avatars.active` e limitar as chaves.
5. **Funções `security definer` com `search_path=public` sem `pg_temp` no fim.** Não é explorável pela API (ninguém cria tabela temporária via PostgREST). A boa prática é `set search_path = public, pg_temp`.
6. **Realtime Presence em canal público** (`match:<id>`). Quem souber o id da partida pode entrar no canal e fingir presença. Isso só afeta o aviso "adversário conectado" na tela. A decisão de abandono usa o sinal de vida que o **servidor** registra (`match_heartbeat`). Melhoria futura: canais privados com RLS em `realtime.messages`.
7. **Limite de taxa global por IP** (login, ranking, busca de escolas): precisa de Cloudflare Rate Limiting ou KV. O Lovable não dá acesso.
8. **pg_cron** para `award_season_champions` e `lift_expired_suspensions` (0004): agendar no painel do Supabase (ver o relatório).

## 4. Front-end conferido

- `.env` tem só a chave pública (publishable). Não achei segredo no código.
- `use-auth.tsx` lê `profiles` pelo RLS (só o próprio). `classwars-data.ts` usa as views públicas para perfis de outras pessoas e não pede o histórico de partidas de outros.
- Todas as mutações usam `rpc` de funções com checagem (`require_player`). Não há `.insert`, `.update` nem `.delete` direto.
- `start.ts` mantém o middleware CSRF nas server functions, e o token vai como Bearer (`attachSupabaseAuth`).
