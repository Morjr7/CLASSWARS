# ClassWars — Contexto completo do projeto

Documento-mestre: tudo o que foi discutido, decidido e feito até agora. Leia este arquivo antes de continuar qualquer trabalho no projeto (pessoa ou IA).

Última atualização: 21/12/2026.

---

## 1. Como trabalhamos

- **Dono do projeto:** decide, testa, gera imagens, conversa com sócio e (no futuro) com patrocinadores.
- **Claude (Claude Code):** estratégia, arquitetura, banco de dados, regras de segurança, prompts para o Lovable, revisão do código e do visual, lógica pesada (motores dos jogos, bots, testes).
- **Lovable:** constrói as telas e publica o site. Trabalha direto na branch `main` deste repositório.
- **ChatGPT / geradores de imagem:** segunda opinião, nomes, imagens.
- **Regra de convivência no repositório:** o Lovable mexe em telas e visual na `main`; trabalhos do Claude vão em branches separadas e entram por pull request. Nunca os dois mexendo nos mesmos arquivos ao mesmo tempo.
- **Preferências do dono:** quer análise crítica e honesta (não concordar com tudo); quer prompts muito grandes e detalhados para o Lovable; o site **não pode parecer feito por IA**; comunicação em português do Brasil, direta.

---

## 2. Como chegamos nesta ideia (ideias avaliadas e descartadas)

Antes do ClassWars, foram avaliadas outras ideias. Registro para não repetir a discussão:

1. **Achados e perdidos + pessoas desaparecidas.** Problema do "ovo e da galinha", uso raro, AdSense fraco. A parte de desaparecidos tem alto risco jurídico e de segurança. Melhor caminho seria B2B (shoppings, faculdades). Não seguida.
2. **Marketplace global de serviços (digitais e presenciais).** Mercado lotado (GetNinjas, Workana, Fiverr, Upwork…), vazamento de comissão, custo e risco altos. Descartada.
3. **Plataforma de concursos públicos com alertas.** Uso recorrente bom, mas concorrência forte no Google e 6–12 meses até ter tráfego. Não seguida.
4. **Listas diversas (SaaS de nicho, calculadoras, comparadores, guias, ferramentas de criadores, "meu pet pode comer?", conversor de tamanhos…).** O dono não gostou; objetivo dele: site global, muito acesso, pouca concorrência, ticket baixo em grande volume, e que **a IA não substitua** (coisas que envolvem outras pessoas, grupos, comunidade).
5. **Ideias de coordenação em grupo (amigo secreto, "quando todo mundo pode?", bolão, homenagens, lista de presentes).** Boas, mas o dono trouxe a própria ideia.
6. **ClassWars (escolhida):** competições online entre escolas. Ponto forte: rivalidade "minha sala × sua sala / minha escola × sua escola", que gera divulgação orgânica.

---

## 3. O produto: decisões tomadas

### 3.1 Conceito
- Plataforma web (depois app/PWA e Play Store) de **competições online de jogos por turnos entre alunos, turmas e escolas**.
- O aluno **representa a escola** como um time, mas **sem vínculo oficial** com a instituição. Nunca usar logos/brasões oficiais de escolas: cada escola recebe um **brasão gerado** pela plataforma.
- Ganho de dinheiro: **anúncios** (Google AdSense; detalhes ficam para o futuro). Patrocínio local de torneios é uma possibilidade futura.

### 3.2 Jogos do lançamento (6 modalidades, todas 1×1)
1. Xadrez
2. Damas (regras brasileiras)
3. Dominó
4. Batalha naval
5. Truco paulista
6. Truco mineiro
- O dono fez questão de ter vários jogos desde o início (com um só jogo, o aluno iria para o chess.com). O diferencial é a **competição entre escolas**, não o jogo.
- Truco em duplas (4 jogadores) vem depois. Novos jogos podem ser adicionados.
- Regras detalhadas em `arquitetura-partidas.md` (fixadas pela variante mais comum de cada jogo).

### 3.3 Usuários e perfil
- **Idade mínima: 13 anos.** Bloqueio no cadastro.
- **Login com Google.**
- Coleta: nome completo (privado), data de nascimento (privada), telefone (privado, só admin vê), país/estado/cidade, escola, série, letra da turma, turno, avatar.
- **Nome público:** abrevia só os nomes do meio. Ex.: "Lucas Martins Oliveira" → **"Lucas M. Oliveira"**. Opção de privacidade para esconder o sobrenome ("Lucas M. O."). Decisão do dono, ciente do risco (nome + escola facilitam encontrar o aluno em redes sociais).
- **Foto real só para maiores de 18** (no futuro). Todos usam **avatares** (12 agora, meta de ~50, diversidade de gênero e aparência). Ideia futura: avatar montável com itens desbloqueados por medalhas.
- **Código de usuário** no formato `LUCAS#4821` + QR code, para adicionar amigos.
- **Certificado em PDF** com o nome completo para campeões (o próprio aluno decide se compartilha).

### 3.4 Escolas e turmas
- Lista oficial de escolas do **Censo Escolar (INEP)**; o aluno escolhe na lista. Botão "minha escola não está na lista" → sugestão aprovada pelo admin. Faculdades (e-MEC) ficam para depois.
- **Troca de escola: a cada 6 meses** ou antes, com pedido ao suporte e autorização do admin.
- Troca de série/turma: no máximo 1 vez por mês (exceto virada do ano letivo).
- Turma escolhida em listas (ano + letra + turno), para não haver "8B" / "8º B" / "oitavo b".
- **Temporada por ano letivo:** na virada do ano, todos confirmam a nova turma; histórico fica guardado.

### 3.5 Rankings e pontuação
- Rankings de **aluno, turma, escola e cidade**, por jogo e geral.
- **Temporadas: diária, semanal, mensal, bimestral, semestral e anual** (a diária dá chance a todos de serem campeões de algo).
- Pontuação da turma e da escola: **média dos 50% melhores jogadores**, com mínimo de 5 jogadores para entrar no ranking (justo entre escolas grandes e pequenas e reduz o efeito de sabotadores).
- **Rating estilo Elo por jogo:** ganhar de alguém melhor vale mais; bons perdem mais e ganham menos contra fracos. **10 partidas de classificação** com variação maior. Busca de adversário por nível quando houver gente suficiente.
- **Jogos com sorte** (dominó, truco, batalha naval): rating varia menos, partidas com várias rodadas, torneios em melhor de 3, **dominó espelhado** em torneios (mesmas peças trocadas entre os jogadores).
- Partidas contra o computador valem menos pontos.
- Limite de pontos em partidas repetidas contra o mesmo adversário no mesmo dia (contra "farm" com contas falsas).
- Contas múltiplas: aceitas como risco (login Google reduz).

### 3.6 Prêmios
- **Medalhas, troféus e títulos online** (custo zero). XP e níveis.

### 3.7 Engajamento quando há pouca gente online
- Jogar contra o computador (fácil, médio, difícil).
- Desafiar amigo por link (WhatsApp).
- Torneios em horário fixo.

### 3.8 Chat, segurança e moderação
- Menores mais novos: **só mensagens prontas e emojis**. A partir de certa idade: texto livre **com filtro automático** (palavrões, ofensas, bloqueio de telefone, links e @ de redes sociais). Filtro vale para todas as idades (idade é autodeclarada).
- **Amizades só dentro da mesma faixa etária** (menores com menores, adultos com adultos).
- Pedido de amizade precisa ser aceito; bloquear e desfazer amizade.
- **Denúncias** vão para o admin analisar. Proteção contra denúncia em massa (contas distintas, contas com mais de alguns dias, denúncia falsa também é punida). **Punição progressiva** (aviso → 24h → 7 dias → banimento) e/ou perda de pontos. Casos graves (adulto tentando contato com menor, pedido de foto, ameaça) bloqueiam na hora; se necessário, denunciar à SaferNet/polícia.
- **Uso durante a aula:** o dono prefere confiar na consciência do aluno; rever se virar problema.

### 3.9 Jogos online (técnico)
- Detalhes em `arquitetura-partidas.md`. Resumo: um motor por jogo com interface comum; **servidor é o juiz** (Edge Functions do Supabase validam cada jogada); cartas/peças/navios escondidos ficam só no servidor; **embaralhamento justo e verificável** (Fisher–Yates + hash da semente revelado no fim).
- **Reconexão:** o adversário vê "reconectando…" com contagem regressiva (60 s); se acabar, ele vence.
- **Bots** rodam no navegador (custo zero): Stockfish (WebAssembly) no xadrez — atenção à licença GPLv3 (créditos + link do código-fonte); para os demais, minimax/MCTS e estratégias escritas por nós. Avaliar o framework `boardgame.io`.
- **Supabase Realtime:** plano grátis ~200 conexões simultâneas e ~2 milhões de mensagens/mês. Estratégia: conectar o Realtime **só durante a partida**; sala de espera como proteção de emergência; plano Pro (US$ 25/mês) quando encher.
- Ordem de construção: infraestrutura comum → batalha naval → xadrez → damas → dominó → trucos → bots.

### 3.10 Jurídico (LGPD)
- Termos de Uso e Política de Privacidade (texto provisório já no site). **Revisão por advogado antes do lançamento**, incluindo a dúvida da licença GPL do Stockfish.
- Opção de apagar conta e dados.

---

## 4. Marca e identidade visual

- **Nome:** ClassWars (C e W maiúsculos). Alternativas avaliadas: ClassWar (descartado: em inglês "class war" = luta de classes), Rivalz, Classmatch, Duelo, SchoolWars, CampusWars, TurmaWars etc.
- **Domínio escolhido:** `classwarsapp.com` (estava livre na consulta; `classwars.com` é registrado desde 2005 e está estacionado). Sugestão de reserva: `classwars.com.br`. `.io` foi considerado (incerteza sobre o futuro do domínio .io). **Compra do domínio: pendente, feita pelo dono.** Registro de marca no INPI (classes 41 e 9): pendente, consulta feita pelo dono.
- **Site atual:** https://classwars.lovable.app
- **Cores:** preto (`#0A0A0A`) e branco predominando; **verde-limão** (`#C8F135`) em pouca quantidade e sempre com texto preto em cima; dourado/prata/bronze só para pódio e medalhas; vermelho para derrota/erro. Tema escuro padrão, claro opcional.
- **Tipografia:** Archivo (condensada e pesada nos títulos, estilo camisa de time), JetBrains Mono para números de placar.
- **Estética:** campeonato escolar (placar de ginásio, camisa de time, brasão, chaveamento), **sem cara de IA**. Proibidos: roxo/azul/índigo, gradientes, glassmorphism, glow, fonte Inter, ícones Lucide, shadcn sem personalizar, cards de "3 features", passos numerados em cards, textos de marketing genéricos, emojis como ícones. Lista completa no `prompt-1-classwars-lovable.md`.
- **Referências de interação trazidas pelo dono:** barra de navegação com ícone ativo que "salta" para fora da barra e desliza (celular embaixo, desktop em cima, "Jogar" no centro); interruptor de tema com efeito de pixels; barras de progresso (XP, procurando adversário, reconexão); abas deslizantes.
- **Logo:** W formado por duas divisas (chevrons) em verde-limão; símbolo em escudo preto. Prompts para gerar rascunhos foram entregues; a versão final será redesenhada em SVG pelo Claude.
- **Imagens da página pública:** fotos em preto e branco, estilo filme 35mm com flash, **sem pessoas**, objetos da vida escolar com os jogos. Cada foto tem uma **"zona de marca"** (superfície preta lisa) onde a logo real será aplicada depois. Prompts em `prompts-imagens-classwars.md`. **Pendente: o dono vai gerar depois.**
- **Cartas do truco no jogo:** verso com a marca ClassWars (desenho em SVG, futuro).

---

## 5. Stack técnica (como o Lovable montou)

- TanStack Start (React + TypeScript + Vite), Tailwind CSS v4, Supabase (Auth com Google, Postgres, Storage), Drizzle (migrations em `drizzle/migrations/`), i18n com arquivos em `src/locales/`, ícones Phosphor, framer-motion, qrcode.react, Vitest.
- Banco com RLS em todas as tabelas; leitura pública só via view `public_profiles` e tabelas públicas de competição; gravações via funções `security definer` que conferem as regras.
- O arquivo `.env` contém apenas chaves **públicas** do Supabase (normal).
- No Windows, clonar com `git -c core.longpaths=true` (caminhos longos).

---

## 6. O que já foi feito

- [x] Prompt 1 (base completa) executado pelo Lovable: identidade visual, componentes, login Google, cadastro de 8 etapas, telas logadas, banco de dados com RLS, termos/privacidade provisórios, PWA, página de componentes para admin.
- [x] Revisão do Claude: código sem padrões proibidos; banco bem protegido; página pública conferida no desktop e no celular.
- [x] Arquitetura das partidas e regras dos jogos documentadas.
- [x] Prompt 2 (página pública mais curta e sem cara de IA) escrito e enviado ao Lovable (em execução quando este documento foi escrito).
- [x] Documentos salvos em `docs/`.

## 7. Pendências e próximos passos

1. **Revisar a nova página pública** após o Lovable terminar o prompt 2.
2. **Testar com conta real:** login Google, cadastro de 8 etapas e todas as telas logadas (o dono precisa fazer; o Claude não entra na conta dele).
3. **Prompt 3: painel de administração** (aprovar escolas sugeridas, trocas de escola, denúncias, suporte, banimentos).
4. Importar a **lista oficial de escolas do INEP** e a lista completa de **municípios do IBGE**.
5. Infraestrutura de partidas + primeiro jogo (batalha naval), depois os demais e os bots (bom candidato para sessão na nuvem).
6. Logo final em SVG, verso das cartas, 50 avatares, ícones dos jogos.
7. Fotos da página pública (dono gera; Claude aplica a marca e otimiza).
8. Comprar domínio, consultar INPI, revisão jurídica (LGPD, GPL).
9. Decidir depois: anúncios, torneios (formato e horários), valores de XP/medalhas, regras finais do chat por idade.
10. Remover o selo "Edit with Lovable" (plano pago ou domínio próprio).
11. Publicação na Play Store: conta de desenvolvedor US$ 25 (taxa única); contas pessoais novas exigem teste fechado com 12 pessoas por 14 dias.

## 8. Dúvidas já respondidas (para não repetir)

- **Sessão na nuvem:** a sessão local para se o computador desligar; sessões na nuvem continuam, mas só enxergam o que está no GitHub e não têm navegador. Por isso os documentos estão aqui.
- **Fila acima de 200 conexões:** possível (sala de espera), mas a solução principal é conectar o Realtime só durante a partida.
- **Bots de xadrez:** Stockfish roda no navegador, sem API e sem custo. Para damas existem motores (Scan, Kingsrow, Cake), mas de outras variantes; para dominó e truco não há nada pronto.
- **Embaralhar e manilha do truco:** baralho único embaralhado; cartas distribuídas saem do baralho (a vira nunca se repete); manilha = carta seguinte à vira na sequência 4-5-6-7-Q-J-K-A-2-3 (circular).
