# CLASSWARS — PROMPT 1: BASE, IDENTIDADE VISUAL, CADASTRO E TELAS PRINCIPAIS

Leia este documento inteiro antes de escrever qualquer código. Ele é longo de propósito: cada decisão aqui já foi discutida e tomada. Não substitua decisões por "padrões" seus. Quando algo não estiver especificado, escolha a opção mais simples e coerente com o restante do documento.

Este é o PRIMEIRO de vários prompts. Neste prompt NÃO implemente as regras dos jogos, a partida online, a inteligência do computador nem o painel de administração. Implemente a base: identidade visual, componentes, navegação, autenticação, cadastro, banco de dados e as telas principais com dados reais do banco quando existirem e dados de exemplo claramente marcados quando ainda não existirem.

---

## 0. O QUE É O CLASSWARS

ClassWars é uma plataforma web (depois também app) de competições online de jogos de tabuleiro e cartas entre alunos, turmas e escolas.

- O aluno cria a conta, escolhe a escola em que estuda, a série e a turma, e passa a REPRESENTAR a escola dele, como um time.
- Cada partida vale pontos para o aluno, para a turma e para a escola.
- Existem rankings de aluno, turma, escola e cidade, por jogo e geral, e por temporada (hoje, semana, mês, bimestre, semestre, ano).
- Prêmios são virtuais: medalhas, troféus, títulos e certificados.
- A plataforma NÃO tem vínculo oficial com as escolas. Nunca use logotipos ou brasões oficiais de escolas. Cada escola recebe um brasão gerado pela própria plataforma (ver seção 4.9).
- Jogos do lançamento (6 modalidades): Xadrez, Damas, Dominó, Batalha Naval, Truco Paulista, Truco Mineiro. Todos por turnos, 1 contra 1 no lançamento.
- Público: 13 anos ou mais (6º ano do fundamental ao 3º ano do médio). Celular é o dispositivo principal; computador também precisa ficar excelente.
- Nome da marca: ClassWars (sempre assim: C e W maiúsculos, sem espaço). Domínio: classwarsapp.com.
- Idioma inicial: português do Brasil. Estrutura pronta para inglês e outros idiomas.

Tom da marca: competitivo, direto, jovem, com orgulho de escola. Como um campeonato interescolar de verdade, não como um app corporativo nem como um app infantil.

---

## 1. REGRA NÚMERO 1: O SITE NÃO PODE PARECER FEITO POR IA

Este é o requisito mais importante do projeto. Sites gerados por IA têm sinais muito reconhecíveis. O ClassWars precisa parecer desenhado por um estúdio com identidade própria.

### 1.1 PROIBIDO (não use em nenhum lugar)

1. Roxo, violeta, índigo, lilás, ou azul elétrico como cor de marca, de botão, de link, de foco ou de destaque. Não use nenhuma classe Tailwind `indigo-*`, `violet-*`, `purple-*`, `fuchsia-*`, `blue-*` ou `sky-*` em nenhum componente.
2. Gradientes de qualquer tipo em fundos, botões, textos ou bordas (incluindo "texto com gradiente"). A única exceção é a máscara de esmaecimento de rolagem horizontal descrita na seção 4.6.
3. Glassmorphism: `backdrop-blur` com fundo translúcido em cards, modais ou barras. Proibido.
4. Brilhos/glow coloridos em volta de cards e botões. A única exceção é o brilho verde-limão do interruptor de tema (seção 4.2) e do item ativo da barra de navegação (seção 4.1).
5. Blobs, orbes, manchas de cor desfocadas no fundo, "aurora", "mesh gradient", partículas flutuando.
6. Hero centralizado genérico com título gigante + subtítulo cinza + dois botões lado a lado + "badge" em formato de pílula acima do título dizendo "Novo" ou "✨ Lançamento".
7. Seção de "3 cards de features com ícone em um quadrado colorido em cima, título e parágrafo" em grade de 3 colunas.
8. Emojis usados como ícones na interface (✨🚀⚡🎯 etc.). Emojis só podem aparecer onde o usuário os escolhe (mensagens prontas do chat no futuro).
9. Ícones Lucide (o pacote padrão). Use Phosphor Icons (`@phosphor-icons/react`), estilo "bold" para navegação e "fill" para estados ativos. Seja consistente.
10. Fonte Inter, Roboto, Arial, Poppins, Montserrat ou a fonte padrão do sistema como fonte principal. Use as fontes da seção 3.
11. Sombras suaves e difusas grandes (`shadow-lg`, `shadow-xl`, `shadow-2xl`) como forma principal de separar cards. Separe com bordas finas e diferença de tom de superfície.
12. Todos os cantos iguais e muito arredondados (`rounded-2xl`/`rounded-3xl` em tudo). Use a escala de raios da seção 3.4.
13. Componentes shadcn/ui com aparência padrão. Se usar shadcn como base, reestilize todos os tokens (cores, raios, fontes, alturas, bordas) conforme este documento. Nenhum componente pode ter a aparência "de fábrica".
14. Textos genéricos de marketing: "Desbloqueie seu potencial", "Eleve sua experiência", "A plataforma definitiva", "Revolucione", "Experiência perfeita", "Feito para você", "Seamless", "Powered by". Escreva textos concretos (seção 8).
15. Números falsos de prova social na página pública ("+10.000 usuários", "4,9 ★"). Ainda não temos esses números.
16. Ilustrações 3D genéricas, personagens estilo "blob" ou imagens de banco de imagem.
17. Animações em tudo. Animação só onde comunica algo (troca de aba, progresso, conquista, tema).
18. Seções com fundo cinza-azulado (`slate-*`) ou creme/bege.

### 1.2 O QUE FAZ O CLASSWARS TER CARA PRÓPRIA

- Base quase toda preta e branca, com o verde-limão em pouca quantidade e sempre com função (ação principal, item ativo, progresso, vitória).
- Estética de CAMPEONATO ESCOLAR: placar eletrônico de ginásio, número de camisa, brasão de time, linhas de quadra, chaveamento de torneio, faixa de campeão.
- Tipografia condensada e pesada nos títulos (camisa de time / placar), números com fonte monoespaçada de placar.
- Brasões de escola gerados pela plataforma, usados em todo lugar.
- Bordas finas de 1px, layouts em grade com alinhamento rigoroso, textos em caixa alta pequenos com espaçamento de letras para rótulos (como em placar e uniforme).
- Detalhes gráficos discretos: uma textura de ruído (grain) muito sutil no fundo escuro e linhas finas de "quadra" em algumas seções.

---

## 2. STACK E ESTRUTURA TÉCNICA

- React + TypeScript + Vite + Tailwind CSS (padrão do Lovable).
- Supabase: Auth (login com Google), Postgres, Storage, Row Level Security em TODAS as tabelas.
- Roteamento: React Router.
- Ícones: `@phosphor-icons/react`.
- Animações: `framer-motion` (somente onde especificado).
- i18n: `react-i18next`. NENHUM texto de interface escrito direto nos componentes: todo texto vem de arquivos de tradução `src/locales/pt-BR.json` e `src/locales/en.json` (o inglês pode ter as chaves com tradução provisória).
- QR code: biblioteca `qrcode.react`.
- Datas: `date-fns` com locale.
- Mobile-first: escreva o CSS primeiro para 360px de largura e depois adapte para telas maiores.
- Organização sugerida de pastas:
  - `src/components/ui/` (componentes base do design system)
  - `src/components/brand/` (brasão, logotipo, placar, faixa de campeão)
  - `src/components/layout/` (barra de navegação, cabeçalho, rodapé)
  - `src/pages/` (uma pasta por tela)
  - `src/lib/` (supabase client, helpers de nome público, gerador de código, gerador de brasão)
  - `src/hooks/`
  - `src/locales/`
- Todas as cores, fontes, raios e espaçamentos devem estar definidos como tokens (CSS variables + `tailwind.config`). Nenhuma cor hexadecimal solta nos componentes.

---

## 3. DESIGN SYSTEM (TOKENS)

### 3.1 Paleta — tema escuro (PADRÃO)

Proporção alvo da tela: ~80% preto/cinzas escuros, ~15% branco/cinzas claros (texto), ~5% verde-limão.

| Token | Hex | Uso |
|---|---|---|
| `--bg` | `#0A0A0A` | Fundo da página (preto-meia-noite) |
| `--surface-1` | `#121212` | Cards, barras |
| `--surface-2` | `#1A1A1A` | Card dentro de card, inputs, hover |
| `--surface-3` | `#232323` | Estados pressionados, trilhos de barra de progresso |
| `--border` | `#2A2A2A` | Bordas de 1px |
| `--border-strong` | `#3A3A3A` | Bordas de foco/hover neutras |
| `--text` | `#FFFFFF` | Texto principal (branco-puro) |
| `--text-2` | `#A6A6A6` | Texto secundário |
| `--text-3` | `#6B6B6B` | Rótulos discretos, placeholders |
| `--lime` | `#C8F135` | Verde-limão: ação principal, item ativo, progresso, vitória |
| `--lime-press` | `#B3DB22` | Limão pressionado/hover |
| `--on-lime` | `#0A0A0A` | Texto e ícones SOBRE o limão (sempre preto) |
| `--gold` | `#E9B949` | SOMENTE troféus, medalhas e 1º lugar |
| `--silver` | `#C9CCD1` | SOMENTE 2º lugar e medalha de prata |
| `--bronze` | `#C58A5A` | SOMENTE 3º lugar e medalha de bronze |
| `--danger` | `#FF4D3D` | Derrota, erro, denúncia, excluir |
| `--warning` | `#FFB020` | Avisos (ex.: reconectando) |

### 3.2 Paleta — tema claro (OPCIONAL, escolhido pelo usuário)

| Token | Hex |
|---|---|
| `--bg` | `#FFFFFF` |
| `--surface-1` | `#F5F5F3` |
| `--surface-2` | `#ECECE9` |
| `--surface-3` | `#E2E2DE` |
| `--border` | `#DEDEDA` |
| `--border-strong` | `#C4C4BF` |
| `--text` | `#0A0A0A` |
| `--text-2` | `#555555` |
| `--text-3` | `#8A8A8A` |
| `--lime` | `#C8F135` (usado SOMENTE como preenchimento de botão/indicador, com texto preto em cima) |
| `--lime-text` | `#4E6B00` (quando o verde precisar aparecer como TEXTO ou ícone sobre fundo branco, use este, pois o limão puro não tem contraste em fundo branco) |
| demais | iguais ao tema escuro |

Regra de contraste: nunca coloque texto verde-limão sobre fundo branco; nunca coloque texto branco sobre o verde-limão. Sobre o limão, sempre preto.

### 3.3 Tipografia (Google Fonts)

- **Títulos / display:** `Archivo` com eixo de largura condensado (`font-stretch: 75%` / `wdth 75`), peso 800–900, CAIXA ALTA, `letter-spacing: -0.01em`. É a "fonte de camisa de time". Use em títulos de página, nomes de jogos, nomes de escolas em destaque, faixas de campeão.
- **Texto / interface:** `Archivo` largura normal (`wdth 100`), pesos 400, 500, 600.
- **Números de placar:** `JetBrains Mono`, peso 700, `font-variant-numeric: tabular-nums`. Use em pontos, ratings, posições de ranking, cronômetros, código do usuário (ex.: LUCAS#4821), placares.
- **Acento editorial (uso raríssimo):** `Instrument Serif` itálico, somente em 1 ou 2 palavras de destaque por tela na página pública (ex.: a palavra "escola" no título principal). Nunca em botões ou na área logada.
- **Rótulos tipo uniforme:** `Archivo` 600, 11–12px, CAIXA ALTA, `letter-spacing: 0.12em`, cor `--text-3`. Usado acima de seções e em cabeçalhos de tabela.

Escala (mobile → desktop):
- Display: 40px → 72px, line-height 0.95
- H1: 32px → 48px, line-height 1.0
- H2: 24px → 32px
- H3: 18px → 20px
- Corpo: 16px, line-height 1.5
- Pequeno: 14px
- Rótulo: 11–12px

### 3.4 Raios, bordas, espaçamento, sombras

- Raios: `--r-sm: 6px` (inputs, chips, tags), `--r-md: 10px` (cards, botões), `--r-lg: 16px` (folhas/modais que sobem de baixo), `--r-full: 999px` (SOMENTE barra de navegação, avatar, interruptor de tema, abas deslizantes).
- Bordas: 1px `--border` em cards e inputs. Hover: `--border-strong`. Foco de teclado: contorno de 2px `--lime` com 2px de afastamento.
- Espaçamento: escala de 4px (4, 8, 12, 16, 24, 32, 48, 64, 96).
- Sombras: praticamente não usar. Permitido apenas uma sombra curta e escura (`0 8px 24px rgba(0,0,0,0.5)`) em elementos flutuantes (barra de navegação, menus, modais).
- Largura máxima do conteúdo no desktop: 1200px. Área logada: 1080px.

### 3.5 Texturas e detalhes gráficos

- Grain: uma camada de ruído SVG fixa sobre o fundo, opacidade 3–4% no tema escuro, 2% no claro. Deve ser quase imperceptível.
- Linhas de quadra: em algumas seções (página pública e cabeçalho do ranking), desenhar em SVG linhas finas (1px, `--border`) que lembram marcações de quadra (um círculo central, uma linha de meio). Muito discretas.
- Nada de imagens de fundo, fotos genéricas ou ilustrações.

### 3.6 Movimento

- Duração padrão: 180ms. Transições de layout: 260ms. Curva: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Molas (framer-motion) somente na barra de navegação e nas abas deslizantes: `stiffness: 500, damping: 35`.
- Respeitar `prefers-reduced-motion`: com essa preferência ativa, desligar molas, efeito de pixels e contadores animados (trocar por mudança direta).

---

## 4. COMPONENTES (construir todos como componentes reutilizáveis)

### 4.1 Barra de navegação com ícone ativo "saltando" (referência de vídeo)

Referência: barra em forma de pílula; o ícone da aba ativa sai para fora da barra, dentro de um círculo colorido que flutua acima dela, e desliza com efeito de mola até a nova aba quando o usuário troca; um tracinho indicador fica abaixo da aba ativa.

Implementação no ClassWars:
- **Celular (até 767px):** barra fixa na parte inferior, flutuando 12px acima da borda (respeitar `env(safe-area-inset-bottom)`), largura da tela menos 24px, altura 64px, `--r-full`, fundo `--surface-1`, borda 1px `--border`, sombra curta escura.
- Cinco itens, nesta ordem: Início (`House`), Ranking (`Trophy`), **Jogar** (`GameController`, no centro), Amigos (`UsersThree`), Perfil (avatar do usuário em miniatura, 24px, em vez de ícone).
- Item ativo: um círculo de 52px, fundo `--lime`, ícone `--on-lime` estilo "fill", que fica deslocado ~18px para cima, saindo da barra. Em volta do círculo, um anel de 6px da cor `--bg` (dá a impressão de "recorte" na barra). Brilho permitido aqui: `0 0 24px rgba(200,241,53,0.35)`.
- Ao trocar de aba: o círculo desliza horizontalmente com mola até a nova posição (usar `layoutId` do framer-motion), o ícone antigo volta para dentro da barra e o novo sobe. Um tracinho de 16×3px `--lime` fica sob a aba ativa, também deslizando.
- Itens inativos: ícone "bold" `--text-3`, rótulo de 10px abaixo (Início, Ranking, Jogar, Amigos, Perfil). O item ativo não mostra rótulo.
- O botão "Jogar" do centro é sempre levemente maior (ícone 26px) mesmo inativo.
- **Desktop (768px+):** a mesma barra vira uma pílula no TOPO da página, centralizada, com o logotipo ClassWars à esquerda (fora da pílula) e, à direita (fora da pílula), o sino de notificações e o avatar. Os itens mostram ícone + rótulo lado a lado. O item ativo vira uma pílula interna `--lime` com texto `--on-lime` que desliza com mola entre os itens (mesmo `layoutId`).
- A barra só aparece na área logada. Acessível: `nav` com `aria-label`, itens com `aria-current="page"`.

### 4.2 Interruptor de tema com efeito de pixels (referência de vídeo)

Referência: interruptor com lua (escuro) e sol (claro); ao trocar, o ícone dentro do botão se desfaz em pixels e se remonta como o outro ícone; brilho na borda do botão.

Implementação:
- Interruptor em pílula de 72×36px. Trilho `--surface-2` com borda `--border`. O "botão" (knob) quadrado de 30px com `--r-md`, fundo `--surface-3`.
- No tema escuro: knob à esquerda com ícone de lua. No claro: knob à direita com ícone de sol.
- Ao clicar: o knob desliza (180ms) e o ícone se desfaz em uma grade de ~8×8 "pixels" (pequenos quadrados) que se espalham e se reorganizam formando o novo ícone em ~400ms. Implementar com um `<canvas>` pequeno ou com uma grade de `div`s animadas.
- Brilho: borda inferior do knob com um brilho `--lime` suave (`0 4px 14px rgba(200,241,53,0.45)`). Nada de azul ou lilás.
- O tema escolhido fica salvo no perfil (`profiles.theme`) e em `localStorage` para carregar sem piscar. Padrão: escuro.
- Onde aparece: Configurações e o menu do avatar no desktop.

### 4.3 Barras de progresso

Um componente `ProgressBar` com variantes:
- **XP / nível:** trilho `--surface-3`, altura 8px, `--r-full`, preenchimento `--lime`. Ao ganhar XP, o preenchimento anima da posição antiga para a nova (600ms). Ao lado: "NV 7" em JetBrains Mono e "340/500 XP".
- **Segmentada:** a barra dividida em 10 segmentos com 2px de espaço, cada segmento acende em `--lime` (estilo placar). Usada no onboarding (etapa X de 7) e nas partidas de classificação (3/10 partidas de classificação).
- **Indeterminada (procurando adversário):** um bloco `--lime` de 30% de largura que vai e volta no trilho. Texto ao lado: "Procurando adversário…" com cronômetro em JetBrains Mono (00:12).
- **Contagem regressiva (reconexão):** barra que esvazia da direita para a esquerda, cor `--warning`, passando para `--danger` nos últimos 10 segundos. Texto: "Lucas M. Oliveira está reconectando… 0:42". (Neste prompt, só criar o componente e exibi-lo numa página de demonstração interna, sem lógica de jogo.)
- **Carregamento de página:** uma linha fina de 2px `--lime` no topo da tela durante a navegação entre rotas e carregamentos do Supabase.

### 4.4 Abas deslizantes (segmented control)

- Pílula `--surface-1` com borda `--border`. Opções em texto 14px `--text-2`.
- A opção ativa tem um fundo `--surface-3` com borda `--border-strong` e texto `--text`, que desliza com mola até a opção clicada (`layoutId`).
- Variante "destaque": fundo ativo `--lime` com texto `--on-lime` (usar somente no filtro principal da tela de ranking).
- No celular, quando as opções não cabem, a pílula rola horizontalmente com rolagem suave e "snap", e as bordas esquerda/direita recebem uma máscara de esmaecimento (`mask-image`) — esta é a única exceção permitida de gradiente.
- Usos: temporadas do ranking (Hoje · Semana · Mês · Bimestre · Semestre · Ano), categorias do ranking (Aluno · Turma · Escola · Cidade), abas do perfil, abas de amigos.

### 4.5 Botões

- **Primário:** fundo `--lime`, texto `--on-lime`, Archivo 700, 15px, CAIXA ALTA com `letter-spacing: 0.04em`, altura 48px (celular) / 44px (desktop), `--r-md`. Pressionado: `--lime-press` e `translateY(1px)`. No máximo UM botão primário visível por tela.
- **Secundário:** fundo transparente, borda 1px `--border-strong`, texto `--text`.
- **Fantasma:** só texto `--text-2`, sublinhado no hover.
- **Perigo:** texto `--danger`, borda `--danger` a 40% de opacidade.
- **Ícone:** quadrado 40px, `--r-md`, fundo `--surface-1`, borda `--border`.
- Estado de carregamento: o texto é substituído por três quadradinhos que acendem em sequência (estilo placar), nunca por um spinner circular genérico.
- Desabilitado: opacidade 40%, cursor não permitido.

### 4.6 Cards

- Fundo `--surface-1`, borda 1px `--border`, `--r-md`, padding 16px (celular) / 20px (desktop). Sem sombra.
- Hover (desktop): borda `--border-strong`. Cards clicáveis: no clique, `scale(0.99)`.
- Cabeçalho de card: rótulo tipo uniforme (CAIXA ALTA, 11px, espaçado) à esquerda e uma ação em texto à direita ("Ver tudo →").

### 4.7 Campos de formulário

- Altura 48px, fundo `--surface-2`, borda 1px `--border`, `--r-sm`, texto 16px (16px evita zoom automático no iPhone).
- Rótulo acima do campo, 13px, `--text-2`. Mensagem de ajuda abaixo, 12px, `--text-3`. Erro: borda e texto `--danger`, com ícone `WarningCircle`.
- Foco: borda `--lime`.
- Seletores (série, turma, turno) devem ser grandes e tocáveis: no celular, use listas de opções em grade (chips grandes de 48px de altura) em vez de `<select>` nativo pequeno.
- Busca de escola: campo com ícone `MagnifyingGlass`, resultados em lista abaixo com o brasão gerado de cada escola, nome em negrito, cidade/UF em `--text-2`, e o trecho buscado destacado em `--lime` (no escuro) / `--lime-text` (no claro). Busca com debounce de 250ms, mínimo de 3 caracteres.

### 4.8 Placar (componente de números)

- `ScoreNumber`: número em JetBrains Mono 700, com contagem animada de 0 até o valor quando entra na tela (desligado com movimento reduzido).
- `RankPosition`: posição no ranking em um bloco quadrado de 36px; 1º lugar fundo `--gold` texto preto, 2º `--silver`, 3º `--bronze`, demais `--surface-2` com texto `--text`.
- `RatingDelta`: "+12" em `--lime` (no claro, `--lime-text`) ou "−8" em `--danger`, com setinha.

### 4.9 Brasão de escola (gerado, NUNCA oficial)

Componente `SchoolCrest` que gera um brasão SVG único e determinístico a partir do id da escola:
- Formato de escudo clássico (5 variações de silhueta escolhidas pelo hash do id).
- Duas cores escolhidas de uma paleta fixa de 12 cores "de uniforme" (vermelho, vinho, laranja, amarelo, verde-bandeira, verde-escuro, azul-marinho, azul-royal, preto, branco, cinza, marrom). Atenção: azul-marinho e azul-royal são permitidos AQUI porque são cores de uniforme de escola, não cores da interface.
- Uma divisão interna (faixa diagonal, metade vertical, chevron, faixa horizontal ou listras) escolhida pelo hash.
- As iniciais da escola (2 ou 3 letras, ignorando palavras como "Escola", "Estadual", "Municipal", "Colégio", "de", "da", "do", "E.E.", "EMEF") em Archivo condensada 900 no centro, com contorno para legibilidade.
- Tamanhos: 24, 32, 48, 96 e 160px.
- O mesmo componente com `variant="class"` gera um "número de camisa" para a turma: um quadrado com o número da série e a letra (ex.: "8B") em Archivo condensada, nas cores do brasão da escola.

### 4.10 Avatares

- 12 avatares iniciais (depois serão 50) em estilo ilustrado plano (flat), geométrico e simples, com diversidade de gênero, tom de pele, cabelo e acessórios. Gere-os como SVGs simples no próprio projeto (rostos/bustos geométricos sobre fundo de cor sólida da paleta de uniforme), NÃO use fotos, NÃO use estilo 3D, NÃO use os estilos genéricos de bibliotecas de avatar.
- Salvar em `public/avatars/avatar-01.svg` até `avatar-12.svg` e registrar na tabela `avatars`.
- Componente `Avatar`: círculo, borda 2px `--bg` (para sobrepor bem), e um pequeno brasão da escola no canto inferior direito (16px) quando `showCrest`.
- Foto real de perfil NÃO existe neste momento (será liberada apenas para maiores de 18 anos no futuro).

### 4.11 Outros componentes

- **Toast/notificação:** surge de baixo no celular e no canto inferior direito no desktop; fundo `--surface-2`, borda `--border`, barra lateral de 3px na cor do tipo (lime sucesso, danger erro, warning aviso).
- **Folha inferior (bottom sheet)** no celular para menus e confirmações; modal centralizado no desktop. Fundo `--surface-1`, `--r-lg` nos cantos superiores, puxador de 36×4px.
- **Skeleton:** blocos `--surface-2` com uma varredura de brilho muito sutil. Usar enquanto carrega dados.
- **Estado vazio:** ícone Phosphor grande em `--text-3`, uma frase curta e direta e uma ação. Ex.: "Nenhum amigo ainda. Adicione pelo código ou pelo QR code."
- **Faixa de campeão:** uma faixa diagonal com texto em Archivo condensada 900 CAIXA ALTA sobre `--gold` com texto preto ("CAMPEÃO DA TURMA — SEMANA 12"). Usada no perfil e no ranking.
- **Medalha:** círculo com contorno duplo, ícone Phosphor no centro, cor por raridade (bronze, prata, ouro, e "limão" para medalhas especiais). Medalhas bloqueadas em `--surface-3` com cadeado.
- **Chip de jogo:** pequeno rótulo com ícone do jogo e nome (Xadrez, Damas, Dominó, Batalha Naval, Truco Paulista, Truco Mineiro).

### 4.12 Ícones dos jogos

Desenhe 6 ícones SVG próprios, monocromáticos, traço grosso (2px), mesmo grid de 24px, para: Xadrez (peão ou cavalo), Damas (duas peças empilhadas), Dominó (peça com pontos), Batalha Naval (alvo/mira sobre grade), Truco Paulista e Truco Mineiro (cartas em leque, com um pequeno "SP" e "MG" respectivamente para diferenciar). Eles serão usados nos cards de jogo, chips e rankings.

### 4.13 Logotipo

- Logotipo tipográfico: "CLASSWARS" em Archivo condensada 900, CAIXA ALTA, com o "W" substituído por um W formado por dois chevrons (como divisas de uniforme), na cor `--lime` (escuro) ou `--text` (claro). O restante em `--text`.
- Versão compacta (ícone do app e favicon): um escudo preto com o W de chevrons em limão.
- Gerar favicon e ícones para PWA (192 e 512px) e `manifest.json` com `theme_color: #0A0A0A`.

---

## 5. ROTAS E TELAS

Rotas públicas: `/`, `/entrar`, `/termos`, `/privacidade`, `/u/:codigo` (perfil público de um usuário, somente dados públicos).
Rotas logadas: `/cadastro` (onboarding), `/inicio`, `/jogar`, `/jogar/:jogo`, `/ranking`, `/amigos`, `/perfil`, `/configuracoes`, `/suporte`, `/notificacoes`, `/dev/componentes` (página interna de demonstração de todos os componentes, acessível somente para `role = admin`).

Regras de acesso:
- Usuário não logado que acessa rota logada → `/entrar`.
- Usuário logado sem cadastro completo (`profiles.onboarding_completed = false`) → sempre redirecionado para `/cadastro`.
- Usuário logado e completo que acessa `/` ou `/entrar` → `/inicio`.

### 5.1 Página pública `/` (para quem ainda não tem conta)

Não use o hero genérico (ver 1.1). Estrutura:

1. **Cabeçalho:** logotipo à esquerda; à direita, link "Entrar" (fantasma) e botão primário "Criar conta". Fundo `--bg`, borda inferior 1px.
2. **Abertura em formato de placar:** em vez de um hero centralizado, um "placar de ginásio" grande, alinhado à esquerda:
   - Rótulo: "TEMPORADA 1 · ABERTA"
   - Título display em duas linhas, em CAIXA ALTA condensada: "SUA ESCOLA" / "CONTRA TODAS." com a palavra "escola" podendo usar o acento editorial em Instrument Serif itálico em minúsculas.
   - Abaixo, uma frase curta: "Xadrez, damas, dominó, batalha naval e truco. Cada partida que você ganha soma pontos pra você, pra sua turma e pra sua escola."
   - Um único botão primário: "Escolher minha escola". Abaixo, link fantasma "Já tenho conta".
   - À direita (desktop) ou abaixo (celular): um componente de placar ilustrativo, mostrando um confronto de exemplo entre dois brasões gerados ("E.E. EXEMPLO A" × "COLÉGIO EXEMPLO B") com pontos em JetBrains Mono e uma barra segmentada. Marcar visualmente como exemplo (rótulo "EXEMPLO" discreto).
3. **Faixa dos jogos:** uma linha horizontal (rolável no celular, com snap) com os 6 jogos, cada um como um card alto e estreito com o ícone próprio grande, nome em condensada e uma linha descritiva ("Truco Mineiro — manilhas fixas, 1x1"). Sem grade de "3 features".
4. **Como funciona, em formato de chaveamento de torneio:** três etapas desenhadas como um chaveamento (linhas conectando caixas, como uma chave de campeonato): "1. Escolha sua escola e sua turma" → "2. Jogue partidas valendo pontos" → "3. Suba no ranking da turma, da escola e da cidade".
5. **Rankings explicados:** um bloco com as abas deslizantes de temporada funcionando (Hoje · Semana · Mês · Bimestre · Semestre · Ano) e uma tabela de exemplo abaixo, com rótulo "EXEMPLO". Texto: "Todo dia tem campeão. E toda semana, todo mês, todo ano."
6. **Segurança, de forma direta:** bloco com 4 itens em lista (não em cards de feature): "Só a partir de 13 anos." / "Seu nome completo nunca aparece: no jogo, você é Lucas M. Oliveira." / "Chat com filtro e mensagens prontas." / "Denúncias analisadas por pessoas." Cada item com um ícone Phosphor pequeno à esquerda.
7. **Chamada final:** fundo `--lime` em faixa de largura total, texto preto em condensada: "A TEMPORADA JÁ COMEÇOU." e um botão preto (fundo `--bg`, texto branco) "Entrar com Google".
8. **Rodapé:** logotipo, links (Termos de Uso, Política de Privacidade, Suporte), seletor de idioma, "ClassWars não tem vínculo oficial com as escolas listadas." e o ano.

### 5.2 Entrar `/entrar`

- Tela simples, alinhada à esquerda no desktop (coluna de 420px), centralizada no celular.
- Logotipo, título "ENTRAR", frase "Use sua conta Google. A gente nunca publica nada nela."
- Botão "Continuar com Google" (secundário, com o "G" oficial do Google em cores originais, conforme as diretrizes de marca do Google).
- Texto pequeno: "Ao continuar, você concorda com os Termos de Uso e a Política de Privacidade" (com links). "É preciso ter 13 anos ou mais."
- Implementar login com Google via Supabase Auth (`signInWithOAuth({ provider: 'google' })`), com redirecionamento de volta para o site.
- Depois do login, criar automaticamente a linha em `profiles` (trigger no banco, seção 6) e redirecionar para `/cadastro` se o onboarding não estiver completo.

### 5.3 Cadastro / onboarding `/cadastro`

Uma etapa por tela, com barra de progresso segmentada no topo ("ETAPA 3 DE 8"), botão "Voltar" (fantasma) e botão primário "Continuar" fixo na parte de baixo no celular. Os dados ficam salvos a cada etapa (se o usuário fechar, continua de onde parou). Linguagem simples e direta.

1. **Nome completo.** Título: "Qual é o seu nome completo?" Ajuda: "Fica guardado em sigilo. No jogo, aparece abreviado." Mostrar ao vivo, abaixo do campo, a prévia de como o nome vai aparecer (ver regra 7.1), ex.: "No jogo você aparece como: Lucas M. Oliveira". Validação: pelo menos 2 palavras, só letras, espaços, hífen e apóstrofo, 3 a 80 caracteres.
2. **Data de nascimento.** Três campos (dia, mês, ano) com teclado numérico. Se a idade for menor que 13 anos: mostrar uma tela de bloqueio respeitosa ("O ClassWars é para quem tem 13 anos ou mais. Esperamos você em breve!"), não salvar a data de nascimento, marcar a conta como `blocked_underage = true` e encerrar a sessão. Se maior que 100 anos, erro de validação.
3. **Telefone celular.** Seletor de país (padrão Brasil +55) e número com máscara. Ajuda: "Só a equipe do ClassWars vê. Usamos para recuperar sua conta e para segurança." Validação de formato.
4. **Onde você estuda?** País (padrão Brasil), estado (lista de UFs) e cidade (busca na lista de municípios da tabela `cities`, filtrada pelo estado).
5. **Sua escola.** Busca por nome na tabela `schools`, filtrada pela cidade escolhida (com opção "buscar em todo o estado"). Cada resultado mostra o brasão gerado. Ao selecionar, mostrar o brasão grande e o nome da escola com animação curta de "vestir a camisa". Aviso destacado: "Você só pode trocar de escola a cada 6 meses. Se mudar de escola antes, peça pelo suporte." Link "Minha escola não está na lista" abre uma folha com campos: nome da escola, tipo (pública/particular), bairro (opcional). Isso grava em `school_suggestions` com status `pending`, e o usuário segue o cadastro com a escola "pendente de aprovação" (ele pode jogar, mas a escola só entra no ranking depois de aprovada).
6. **Sua série e turma.** Série em chips grandes: 6º ano, 7º ano, 8º ano, 9º ano, 1º médio, 2º médio, 3º médio. Letra da turma em grade de chips A a Z (+ opção "Única" para escolas com uma turma só). Turno em chips: Manhã, Tarde, Noite, Integral. Mostrar a prévia do "número de camisa" da turma (ex.: "8B").
7. **Seu avatar.** Grade com os 12 avatares; o escolhido ganha borda `--lime` de 2px e um selo. Mostrar a prévia do cartão do jogador (avatar + nome público + brasão + turma).
8. **Pronto.** Tela de boas-vindas: o cartão do jogador completo com o código gerado (ex.: LUCAS#4821) em JetBrains Mono, botão "Copiar código" e o QR code. Texto: "Seu código serve para seus amigos te adicionarem." Botão primário "Ir para o início". Ao concluir, `onboarding_completed = true` e conceder a medalha "Primeira matrícula".

### 5.4 Início / lobby `/inicio`

Celular, de cima para baixo:
1. **Cabeçalho do jogador:** avatar 48px, "E aí, Lucas" (primeiro nome), brasão da escola + nome curto da escola + turma ("8B · Manhã"). À direita, sino de notificações com contador. Abaixo, barra de XP com "NV 1" e "0/100 XP".
2. **Card "Sua escola hoje":** posição da escola no ranking da cidade hoje (RankPosition), pontos de hoje (ScoreNumber), e posição da sua turma dentro da escola. Se ainda não houver dados: estado vazio "Sua escola ainda não pontuou hoje. Seja o primeiro."
3. **Jogos:** grade 2 colunas (celular) / 3 colunas (desktop) com os 6 jogos. Cada card: ícone próprio grande, nome em condensada, seu rating naquele jogo (JetBrains Mono, "1000" inicial) e o rótulo "CLASSIFICAÇÃO 0/10" enquanto não completar as 10 partidas de classificação. Clicar leva a `/jogar/:jogo`.
4. **Torneio da semana:** card com faixa "PRÓXIMO TORNEIO", nome ("Copa Interescolar de Damas"), data e hora com contagem regressiva em JetBrains Mono. Dados de exemplo, marcados com rótulo "EXEMPLO" discreto.
5. **Ranking rápido da turma:** top 5 da sua turma no geral da semana, com link "Ver ranking completo".
6. **Amigos online:** fileira horizontal de avatares com ponto verde-limão de online. Estado vazio com ação "Adicionar amigos".

Desktop: duas colunas (conteúdo principal 2/3, coluna lateral 1/3 com ranking rápido e amigos online).

### 5.5 Jogar `/jogar` e `/jogar/:jogo`

- `/jogar`: a mesma grade de jogos em tamanho maior, com o seu rating em cada um.
- `/jogar/:jogo`: tela do jogo com cabeçalho (ícone, nome, seu rating, posição na escola nesse jogo) e três modos em lista grande:
  1. "Partida ranqueada" — "Encontre alguém do seu nível."
  2. "Desafiar um amigo" — "Mande o link no WhatsApp."
  3. "Treinar contra o computador" — "Fácil, médio ou difícil. Vale menos pontos."
  Neste prompt os três modos abrem uma folha "Em breve: estamos terminando este jogo." com a barra indeterminada de exemplo. NÃO implementar o jogo.
- Para os trucos, mostrar abaixo do nome uma linha: Truco Paulista "Vira e manilha que muda" / Truco Mineiro "Manilhas fixas".

### 5.6 Ranking `/ranking`

- Cabeçalho com linhas de quadra discretas, título "RANKING".
- Filtros, todos com o componente de abas deslizantes:
  - Categoria (variante destaque): Aluno · Turma · Escola · Cidade
  - Jogo: Geral · Xadrez · Damas · Dominó · Batalha Naval · Truco Paulista · Truco Mineiro (rolável)
  - Temporada: Hoje · Semana · Mês · Bimestre · Semestre · Ano
  - Escopo (para Aluno e Turma): Minha turma · Minha escola · Minha cidade · Brasil
- Pódio para os 3 primeiros: três colunas de alturas diferentes (2º, 1º, 3º) com brasão/avatar, nome e pontos, cores ouro/prata/bronze. Sem confete.
- Lista do 4º em diante: posição (RankPosition), avatar ou brasão, nome público (aluno) / "8B · E.E. Exemplo" (turma) / nome da escola (escola), pontos (ScoreNumber) e variação (RatingDelta).
- A linha do próprio usuário (ou da sua turma/escola) fica fixa na parte de baixo da lista se estiver fora da tela, com borda `--lime`.
- Ranking de turma e escola: rodapé explicativo pequeno: "A pontuação da turma e da escola é a média dos 50% melhores jogadores. Mínimo de 5 jogadores para entrar no ranking."
- Neste prompt, os rankings podem usar dados de exemplo, mas a consulta deve já ser feita por uma função do banco (ver 6.3) que, por enquanto, retorna dados de `matches` (vazia) e, se vazia, a interface mostra o estado vazio "Ninguém pontuou nesta temporada ainda." Adicionar um interruptor de desenvolvimento (somente admin) "Mostrar dados de exemplo" que preenche com dados fictícios claramente marcados.

### 5.7 Perfil `/perfil` e perfil público `/u/:codigo`

- Cartão do jogador no topo, estilo "figurinha de time": avatar grande, nome público, código (JetBrains Mono, botão copiar), brasão + escola + turma, nível e barra de XP, faixa de campeão se houver título.
- Botões: "Mostrar QR code" (abre folha com QR grande para adicionar pessoalmente) e "Editar perfil" (somente no próprio perfil).
- Abas deslizantes: Estatísticas · Medalhas · Histórico.
  - Estatísticas: um bloco por jogo com rating, partidas, vitórias, derrotas, % de vitória, melhor posição.
  - Medalhas: grade de medalhas conquistadas e bloqueadas (com o critério para desbloquear).
  - Histórico: lista de partidas (vazia por enquanto).
- Perfil público (`/u/:codigo`) mostra apenas: avatar, nome público, código, escola, turma, nível, medalhas e estatísticas. Nunca nome completo, telefone, data de nascimento, cidade exata além da escola, ou e-mail. Botão "Adicionar amigo" se logado. Se o usuário tiver bloqueado o visitante, mostrar "Perfil indisponível".

### 5.8 Amigos `/amigos`

- Abas deslizantes: Amigos · Pedidos · Adicionar.
- Adicionar: campo para digitar o código (formato `NOME#1234`, aceitar minúsculas e converter), botão "Enviar pedido"; botão "Escanear QR code" (abre a câmera via leitor de QR no navegador; se não suportado, mostrar aviso); e o próprio código e QR do usuário para compartilhar, com botão "Compartilhar no WhatsApp" (link `https://wa.me/?text=` com mensagem pronta: "Me adiciona no ClassWars! Meu código: LUCAS#4821 — classwarsapp.com/u/LUCAS4821").
- Pedidos: recebidos (Aceitar / Recusar) e enviados (Cancelar).
- Amigos: lista com avatar, nome público, escola/turma, status (online agora / visto há X), e menu com "Ver perfil", "Desfazer amizade", "Bloquear", "Denunciar".
- Regras: pedido de amizade só vira amizade se aceito; não é possível enviar pedido para quem bloqueou você (a interface mostra apenas "Não foi possível enviar o pedido", sem revelar o bloqueio); limite de 30 pedidos enviados por dia; nesta versão, amizades só são possíveis dentro da mesma faixa de idade (ambos menores de 18 ou ambos com 18 ou mais), em qualquer direção do pedido. Mensagem neutra se bloqueado pela regra.

### 5.9 Configurações `/configuracoes`

Seções em lista, estilo ajustes de celular:
- **Aparência:** interruptor de tema com efeito de pixels (4.2).
- **Idioma:** Português (Brasil) / English.
- **Privacidade:** "Esconder meu sobrenome" (interruptor; quando ativo, o nome público fica "Lucas M. O."). "Quem pode me enviar pedido de amizade": Todos / Ninguém.
- **Conta:** e-mail do Google (somente leitura), telefone (editar), avatar (trocar), escola (mostra a data a partir da qual pode trocar; antes disso, botão "Pedir troca pelo suporte"; depois disso, permite trocar, mostrando de novo o aviso de 6 meses), série/turma/turno (pode trocar a qualquer momento, mas no máximo 1 vez por mês, exceto na virada do ano letivo).
- **Notificações:** interruptores para pedidos de amizade, torneios, conquistas.
- **Zona de perigo:** "Sair da conta" e "Apagar minha conta" (confirmação digitando "APAGAR"; apaga perfil e dados pessoais conforme LGPD; partidas passadas ficam anonimizadas como "Jogador removido").

### 5.10 Suporte `/suporte`

- Formulário: assunto (Trocar de escola · Problema na conta · Denúncia · Sugestão · Outro), mensagem (10 a 2000 caracteres) e, se "Trocar de escola", o campo de busca de escola nova e o motivo.
- Grava em `support_tickets` (e em `school_change_requests` quando for troca de escola).
- Lista "Meus pedidos" com status: Aberto, Em análise, Resolvido, Recusado.

### 5.11 Notificações `/notificacoes`

- Lista de notificações (pedido de amizade, amizade aceita, medalha conquistada, troca de escola aprovada/recusada, escola sugerida aprovada). Marcar como lida. Estado vazio.

### 5.12 Termos `/termos` e Privacidade `/privacidade`

- Páginas de texto longas, com tipografia confortável (coluna de 680px), sumário com âncoras no topo. Texto provisório marcado no início com "VERSÃO PROVISÓRIA — será substituída pela versão revisada". Incluir as seções: quem somos, idade mínima de 13 anos, dados coletados (nome completo, data de nascimento, telefone, escola, série/turma, e-mail do Google) e para quê, o que é público e o que é privado, ausência de vínculo com escolas, regras de conduta, denúncias e punições, exclusão de conta, direitos do titular (LGPD), contato.

### 5.13 Página interna `/dev/componentes` (somente admin)

Mostrar todos os componentes do design system com todas as variantes e estados, nos dois temas, incluindo as barras de progresso (inclusive a de reconexão), o interruptor de tema, a barra de navegação, os brasões gerados para 20 nomes de escola diferentes, os avatares, as medalhas e a faixa de campeão. Serve para revisar o visual.

---

## 6. BANCO DE DADOS (SUPABASE)

Criar com migrations SQL. Ativar Row Level Security em TODAS as tabelas. Usar `uuid` como chave primária (`gen_random_uuid()`), `created_at timestamptz default now()` e `updated_at` com trigger onde fizer sentido.

### 6.1 Tabelas

**profiles** (1 linha por usuário, `id` = `auth.users.id`)
- `id uuid pk references auth.users on delete cascade`
- `full_name text` (PRIVADO)
- `birth_date date` (PRIVADO)
- `phone text` (PRIVADO)
- `public_name text` (calculado por trigger a partir de `full_name` e `hide_surname`, ver 7.1)
- `hide_surname boolean default false`
- `user_code text unique` (ex.: `LUCAS#4821`, ver 7.2)
- `user_code_slug text unique` (ex.: `LUCAS4821`, para a URL `/u/LUCAS4821`)
- `avatar_id text references avatars(id)`
- `country_code text default 'BR'`, `state_code text`, `city_id uuid references cities(id)`
- `school_id uuid references schools(id)`
- `school_locked_until timestamptz` (data a partir da qual pode trocar de escola sozinho)
- `grade text check (grade in ('6EF','7EF','8EF','9EF','1EM','2EM','3EM'))`
- `class_letter text` (A–Z ou 'U' para única)
- `shift text check (shift in ('manha','tarde','noite','integral'))`
- `class_changed_at timestamptz`
- `is_adult boolean` (calculado: idade >= 18, atualizado por função diária)
- `level int default 1`, `xp int default 0`
- `theme text default 'dark'`, `locale text default 'pt-BR'`
- `friend_requests_policy text default 'everyone'`
- `onboarding_step int default 1`, `onboarding_completed boolean default false`
- `role text default 'user' check (role in ('user','moderator','admin'))`
- `status text default 'active' check (status in ('active','suspended','banned','deleted'))`, `suspended_until timestamptz`
- `blocked_underage boolean default false`
- `last_seen_at timestamptz`

**public_profiles** — uma VIEW com somente os campos públicos: `id, public_name, user_code, user_code_slug, avatar_id, school_id, grade, class_letter, shift, level, last_seen_at`. A interface sempre lê dados de outros usuários por esta view, nunca da tabela `profiles`.

**countries**, **states**, **cities** — `cities(id, name, state_code, country_code, ibge_code)`. Popular estados do Brasil agora. Cidades: criar a tabela e popular com as capitais e mais 20 cidades de exemplo; a lista completa do IBGE será importada depois.

**schools**
- `id uuid pk`, `inep_code text unique null`, `name text`, `short_name text`, `city_id uuid`, `state_code text`, `country_code text default 'BR'`, `network text check (network in ('publica','particular'))`, `approved boolean default true`, `crest_seed text` (para o brasão), `created_by uuid null`.
- Índice de busca por nome sem acento (`unaccent` + `pg_trgm`).
- Popular com ~30 escolas FICTÍCIAS claramente nomeadas como exemplo (ex.: "Escola Estadual Exemplo Alfa") em 3 cidades, só para desenvolvimento. A lista oficial do INEP será importada depois.

**school_suggestions** — `id, user_id, name, network, neighborhood, city_id, status ('pending','approved','rejected'), reviewed_by, reviewed_at, created_school_id`.

**school_change_requests** — `id, user_id, from_school_id, to_school_id, reason, status ('pending','approved','rejected'), reviewed_by, reviewed_at`.

**support_tickets** — `id, user_id, subject, message, status ('open','in_review','resolved','rejected'), admin_notes, created_at, updated_at`.

**avatars** — `id text pk ('avatar-01'...)`, `file_path text`, `active boolean`, `unlock_rule text null`.

**friendships** — `id, requester_id, addressee_id, status ('pending','accepted','declined','cancelled'), created_at, responded_at`, com restrição única para o par (independente da ordem).

**blocks** — `blocker_id, blocked_id, created_at`, pk composta.

**games** — `id text pk` ('xadrez','damas','domino','batalha-naval','truco-paulista','truco-mineiro'), `name_key text` (chave i18n), `luck_factor numeric` (xadrez 0, damas 0, batalha naval 0.3, dominó 0.5, truco 0.6 — será usado para o rating), `players int default 2`, `active boolean`, `sort_order int`. Popular os 6.

**ratings** — `user_id, game_id, rating int default 1000, games_played int default 0, wins int, losses int, draws int, placement_games_left int default 10, peak_rating int`, pk (`user_id`, `game_id`). Criar automaticamente as 6 linhas quando o onboarding for concluído.

**matches** — `id, game_id, mode ('ranked','friend','bot'), player1_id, player2_id (null se bot), winner_id null, result ('p1','p2','draw','abandon_p1','abandon_p2'), p1_rating_before, p1_rating_after, p2_rating_before, p2_rating_after, points_p1, points_p2, p1_school_id, p2_school_id, p1_class_key, p2_class_key, started_at, ended_at`. (A escola e a turma ficam gravadas na partida, para que trocar de escola não altere rankings passados.) Somente leitura pelo cliente; escrita apenas por funções do servidor (nos próximos prompts).

**medals** — `id text pk, name_key, description_key, rarity ('bronze','silver','gold','special'), icon text, criteria jsonb`. Popular com pelo menos: "Primeira matrícula" (completar o cadastro), "Primeira vitória", "10 vitórias", "Campeão da turma (dia)", "Campeão da turma (semana)", "Campeão da escola (semana)", "Invicto (5 seguidas)", "Poliglota de tabuleiro (jogar os 6 jogos)", "Amigo de verdade (5 amigos)".

**user_medals** — `user_id, medal_id, awarded_at, context jsonb`, pk (`user_id`, `medal_id`, `context`).

**titles** — títulos de campeão por temporada: `id, user_id null, class_key null, school_id null, game_id null, scope ('student','class','school','city'), season_type ('day','week','month','bimester','semester','year'), season_key text (ex.: '2027-W12'), position int`.

**reports** — `id, reporter_id, reported_user_id, reason ('ofensa','assedio','conteudo_sexual','trapaca','perfil_falso','outro'), details text, context jsonb, status ('open','valid','invalid'), reviewed_by, reviewed_at, created_at`. Regra no banco: um mesmo usuário só pode denunciar o mesmo alvo uma vez a cada 24h. Contas com menos de 3 dias não têm a denúncia contada para punição automática (o campo existe, a lógica de punição vem depois).

**notifications** — `id, user_id, type, payload jsonb, read_at, created_at`.

**xp_events** — `id, user_id, amount, reason, created_at` (por enquanto só a XP de concluir o cadastro: +50).

### 6.2 Triggers e funções

- Ao criar usuário em `auth.users`: criar `profiles` com `onboarding_step = 1`.
- `public_name`: recalcular sempre que `full_name` ou `hide_surname` mudar (regra 7.1).
- `user_code`: gerar ao salvar o nome pela primeira vez (regra 7.2). Imutável depois.
- Ao concluir o onboarding: criar as 6 linhas de `ratings`, conceder a medalha "Primeira matrícula", criar `xp_events` +50, definir `school_locked_until = now() + interval '6 months'`.
- Trocar `school_id` diretamente pelo cliente só é permitido se `now() >= school_locked_until`; caso contrário, a política RLS/trigger recusa. Ao trocar, `school_locked_until = now() + 6 months`.
- Função `search_schools(query text, city uuid, state text)` com busca sem acento e por similaridade.
- Função `get_ranking(category, game_id, season_type, scope)` que retorna as linhas do ranking a partir de `matches` agregando pontos no período da temporada. Para turma e escola, a pontuação é a MÉDIA dos 50% melhores jogadores (arredondando para cima o número de jogadores considerados) e só entram turmas/escolas com 5 ou mais jogadores com pontos no período. Por enquanto retornará vazio.
- Função `send_friend_request(code text)` com todas as regras de 5.8 (bloqueio, faixa etária, limite diário, duplicidade), retornando mensagens neutras.

### 6.3 Segurança (RLS)

- `profiles`: o usuário lê e edita SOMENTE a própria linha. Os campos `role`, `status`, `user_code`, `school_locked_until`, `level`, `xp`, `is_adult` NÃO podem ser alterados pelo cliente (usar trigger que rejeita a alteração desses campos se não for admin/função de servidor). Admin lê todas.
- Dados de outros usuários: somente pela view `public_profiles`.
- `friendships`, `blocks`: cada usuário vê apenas as linhas em que participa.
- `reports`, `support_tickets`, `school_suggestions`, `school_change_requests`: o usuário cria e vê os próprios; admin/moderador vê todos.
- `matches`, `ratings`, `titles`, `user_medals`: leitura pública (sem dados privados); escrita só pelo servidor.
- `notifications`: somente o dono.
- Nenhuma chave secreta do Supabase (service role) no código do cliente.

---

## 7. REGRAS DE NEGÓCIO DESTA ETAPA

### 7.1 Nome público
- Entrada: nome completo, ex.: "Lucas Martins de Oliveira Souza".
- Ignorar partículas minúsculas ao abreviar: de, da, do, das, dos, e.
- Regra padrão: primeiro nome + iniciais dos nomes do meio com ponto + último sobrenome completo → "Lucas M. O. Souza". Com só dois nomes ("Ana Lima") → "Ana Lima". Com três ("Lucas Martins Oliveira") → "Lucas M. Oliveira".
- Com `hide_surname = true`: primeiro nome + iniciais de todos os demais → "Lucas M. O. S.".
- Capitalizar corretamente (primeira letra maiúscula de cada nome), preservando acentos.
- Nunca exibir `full_name` em nenhum lugar público, em nenhuma API pública, em nenhum metadado de página (title, og:tags).

### 7.2 Código do usuário
- Formato: primeiro nome sem acentos, em maiúsculas, cortado em 10 letras + `#` + 4 dígitos. Ex.: `LUCAS#4821`.
- Gerar aleatoriamente e garantir unicidade (tentar de novo se já existir).
- Não usar os dígitos de forma que formem sequências ofensivas conhecidas (ex.: evitar 0024, 1488, 6969). Manter uma pequena lista de bloqueio.
- Slug para URL: sem `#` (`LUCAS4821`).

### 7.3 Escola e turma
- Troca de escola: sozinho só depois de `school_locked_until`; antes disso, somente por pedido ao suporte (aprovado por admin no painel do próximo prompt).
- Troca de série/turma/turno: no máximo 1 vez a cada 30 dias.
- Chave da turma usada em rankings: `school_id + grade + class_letter + shift + ano letivo`.

### 7.4 Idade
- Idade mínima 13 anos, calculada no servidor também (não confiar apenas no cliente).
- `is_adult` usado para as regras de amizade e, no futuro, de chat e de foto.

---

## 8. TEXTOS E VOZ DA MARCA

- Frases curtas, diretas, na segunda pessoa ("você"), com leve gíria escolar quando natural ("E aí", "bora"), sem exagero e sem palavrão.
- Rótulos e títulos em CAIXA ALTA condensada; corpo de texto em frase normal.
- Exemplos de microtextos:
  - Botão principal da página pública: "Escolher minha escola"
  - Lobby sem pontos: "Sua escola ainda não pontuou hoje. Seja o primeiro."
  - Ranking vazio: "Ninguém pontuou nesta temporada ainda."
  - Amigos vazio: "Nenhum amigo ainda. Adicione pelo código ou pelo QR code."
  - Erro genérico: "Algo deu errado aqui. Tenta de novo em alguns segundos."
  - Sem internet: "Você está sem conexão. Assim que voltar, a gente continua."
- Proibido: textos de marketing genéricos (lista em 1.1, item 14), emojis na interface, ponto de exclamação em excesso (no máximo um por tela).

---

## 9. RESPONSIVIDADE, ACESSIBILIDADE E QUALIDADE

- Breakpoints: 360 (base), 768 (tablet/desktop pequeno), 1024, 1280.
- Alvos de toque de no mínimo 44×44px.
- Contraste mínimo AA em todos os textos, nos dois temas.
- Navegação completa por teclado no desktop, com foco visível (contorno limão).
- `alt` em todas as imagens; avatares com o nome público como texto alternativo.
- Todas as telas com estados de: carregando (skeleton), vazio, erro e sucesso.
- Sem rolagem horizontal acidental em nenhuma largura.
- Performance: carregar fontes com `font-display: swap`, pré-carregar Archivo; dividir o código por rota (lazy loading).
- SEO básico na página pública: título "ClassWars — Sua escola contra todas", descrição, imagem de compartilhamento (og:image) gerada com o logotipo e o placar, em fundo preto.
- PWA: `manifest.json`, ícones, tela inicial preta com o logotipo.

---

## 10. O QUE NÃO FAZER NESTE PROMPT

- Não implementar as regras de nenhum jogo, tabuleiros, partidas em tempo real, fila de partidas ou o computador adversário.
- Não implementar o chat.
- Não implementar o painel de administração (apenas o campo `role` e a página `/dev/componentes`).
- Não implementar anúncios.
- Não implementar o cálculo de rating (só as tabelas e o campo `luck_factor`).
- Não inventar números de usuários, depoimentos ou avaliações.
- Não usar nenhuma cor, fonte, ícone ou padrão listado em 1.1.

---

## 11. CHECKLIST FINAL (confira antes de terminar)

- [ ] Nenhuma classe `indigo`, `violet`, `purple`, `fuchsia`, `blue`, `sky` ou `slate` em componentes de interface.
- [ ] Nenhum gradiente (exceto a máscara de rolagem das abas).
- [ ] Nenhum `backdrop-blur`.
- [ ] Nenhum ícone Lucide; todos Phosphor ou SVGs próprios.
- [ ] Nenhuma fonte Inter; Archivo, JetBrains Mono e (raramente) Instrument Serif carregadas.
- [ ] Verde-limão ocupa pouca área e sempre com texto preto em cima.
- [ ] Barra de navegação com o ícone ativo saltando e deslizando com mola, no celular embaixo e no desktop no topo.
- [ ] Interruptor de tema com efeito de pixels e brilho limão, salvando a preferência.
- [ ] Barras de progresso: XP, segmentada, indeterminada, contagem regressiva e carregamento de página.
- [ ] Abas deslizantes funcionando no ranking.
- [ ] Brasões gerados para escolas e números de camisa para turmas.
- [ ] Login com Google, onboarding de 8 etapas com bloqueio para menores de 13 anos.
- [ ] Nome público abreviado corretamente e nome completo nunca exposto.
- [ ] Código do usuário único e QR code funcionando.
- [ ] Amigos: pedido, aceite, recusa, bloqueio, regra de faixa etária.
- [ ] Todas as tabelas com RLS e as políticas descritas.
- [ ] Todos os textos vindos de `pt-BR.json`.
- [ ] Todas as telas com estados de carregando, vazio e erro.
- [ ] Funciona bem em 360px de largura e em 1440px.
