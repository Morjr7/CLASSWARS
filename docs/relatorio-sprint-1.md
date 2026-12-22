# ClassWars — Relatório da sprint 1 (21–22/12/2026)

## O que entrou na main (site no ar via Lovable)

Tudo abaixo compilou, passou na checagem de tipos e nos **241 testes automáticos**, e foi aberto no navegador em tela de celular.

| Área | O que tem |
|---|---|
| **Os 6 jogos, contra o computador** | Xadrez (Stockfish, 3 níveis), damas (regras brasileiras, alfa-beta), dominó (até 50, dominó espelhado), batalha naval (navios sem encostar), truco paulista e truco mineiro (manilhas, truco/seis/nove/doze, mão de onze/dez, mão de ferro, carta encoberta). Tudo roda no navegador, sem depender do banco. |
| **Tela de partida** | Saguão dos jogos, tela "VS" com contagem 3-2-1, relógio por jogo, faixa dos jogadores, desistir, resultado com animação. A barra de baixo some durante a partida. |
| **Página antes do login** | Refeita: menor (1,5 tela no celular), placar de ginásio animado, ícones em pixel art, sem roxo/azul/gradiente. Páginas novas: Sobre, FAQ, 404, Verificar sorteio. |
| **Animações** | Interruptor de tema com pixels (sem o brilho azul-lilás), barra de navegação que salta, botões que afundam como tecla, partículas no clique, entrada dos blocos ao rolar. |
| **Sons** | Sons gerados no próprio navegador (sem arquivos) + botão de silenciar (`src/lib/sfx.ts`). Ainda não ligados em todos os tabuleiros. |
| **Segurança no navegador** | Cabeçalhos de segurança (CSP, HSTS etc.), robots.txt que esconde perfis de menores do Google, nada do servidor vazando para o navegador (conferido no build). |
| **Correções nas telas internas** | Barra de XP ("420/100" → curva de níveis), turma "9º A", telefone formatado, "turma única" separada da turma U, cidades carregadas por estado (com os 5.570 municípios a lista cortaria em 1.000), "não achei minha escola", suspensão vencida volta sozinha. |
| **Selo "Edit with Lovable"** | Escondido por CSS. ⚠️ No plano gratuito isso pode ir contra os termos do Lovable — a forma oficial é o plano pago ou domínio próprio. |

## O que está pronto mas **esperando sua aprovação** (branch `claude/classwars-sprint-1`)

As migrações do banco **não** foram para a main, porque o Lovable aplica o que está na main e você pediu para não quebrar nada:

- **0002 — partidas online**: servidor como juiz, fila ranqueada, desafio por link, Elo, XP, medalhas automáticas. **Inclui uma correção de segurança grave**: hoje um visitante sem login consegue alterar ratings e perfis pelas views públicas. Recomendo aprovar logo.
- **0003 — busca de escolas** melhor (sem acento, por código INEP).
- **0004 — painel admin** (/admin): escolas sugeridas, trocas, denúncias com punição progressiva, suporte, auditoria.

As três foram testadas juntas num Postgres local. Para aplicar: junte a branch na main e cole no Lovable:

> Aplique no banco as migrações que estão no GitHub, na ordem: drizzle/migrations/0002_online_matches.sql, 0003_escolas_inep_busca.sql e 0004_painel_admin.sql. Não altere o conteúdo dos arquivos. Confirme que a tabela public.match_views entrou na publicação supabase_realtime e me mostre se deu algum erro.

Depois, dê o papel de admin para sua conta (SQL no painel do Supabase): `insert into user_roles(user_id, role) values ('<seu-uuid>', 'admin');`

## O que não deu para fazer

1. **Lista real de escolas do INEP**: o site do INEP manda um certificado de segurança incompleto e a nuvem recusa o download. O gerador está pronto (`scripts/escolas/gerar_sql.py`). Saídas: você baixa o zip pelo navegador e me manda, **ou** libera o host `secure.globalsign.com` na rede da nuvem e eu faço tudo aqui.
2. **Partidas online não testadas de verdade**: a nuvem não alcança o banco do Lovable. Só depois das migrações dá para testar com duas contas.
3. **Telas logadas com login real**: testei com dados simulados; falta você entrar com o Google e conferir.
4. Chat de mensagens prontas na partida (as frases do truco já existem), sons em todos os tabuleiros, truco em duplas.

## Decisões que tomei sozinho (mude se quiser)

- **Tempo esgotado**: no dominó, batalha naval e truco, nas 2 primeiras vezes o sistema joga pelo aluno; na 3ª perde. No xadrez e nas damas, perde na hora (relógio de xadrez).
- **XP**: vitória 30, empate 15, derrota 10, contra o computador 5 (máx. 50/dia). Níveis: NV2 = 100, NV3 = 300, NV4 = 600…
- **Rating**: K 64 nas 10 partidas de classificação, 32 depois; menor em jogos de sorte. Partidas entre amigos não valem rating. Depois de 3 partidas no dia contra o mesmo adversário, não vale mais rating.
- **Turma**: A até T + "turma única".
- **Truco**: carta encoberta liberada da 2ª rodada nas duas variantes; mão de ferro em 10×10 no mineiro; empate de rodada no mineiro chama "Melou".
- **Damas**: "20 lances só com damas" = 20 de cada jogador.
- **Bloqueio automático**: um menor denunciando um adulto por conteúdo sexual bloqueia o adulto na hora, até a equipe revisar.

## Para levar ao advogado

- **ECA Digital (Lei 15.211/2025, em vigor desde 17/03/2026)**: pede verificação de idade confiável (não só a data digitada) e ferramentas de supervisão para os pais. Hoje não temos nenhuma das duas.
- Licença GPL do Stockfish (está como arquivo separado, com créditos na página Sobre).
- Termos de Uso e Privacidade ainda são provisórios.

## Pendências simples suas

- E-mail público de contato (`CONTACT_EMAIL` em `src/routes/sobre.tsx`).
- Comprar o domínio `classwarsapp.com` e depois trocar `SITE_URL` (em `src/components/landing/seo.ts`, `public/robots.txt`, `public/sitemap.xml`).
- Gerar as imagens; o verso das cartas tem o espaço da logo reservado.
