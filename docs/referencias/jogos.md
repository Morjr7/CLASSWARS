# Referências de design dos jogos — ClassWars

> Pesquisa de 22/12/2026. Fontes principais: o **código aberto do Lichess** (lila + chessground), o do **Lidraughts**
> (draughtsground), as páginas de ajuda e os fóruns do chess.com, as descrições dos apps de truco e dominó
> (MegaJogos, Jogatina, Truco Arena, Truco Brasil, ZingPlay, Copag Play), a documentação do Board Game Arena,
> uma crítica de design da Batalha Naval do Papergames e artigos sobre "game feel".
>
> **Limite desta pesquisa:** a rede desta sessão só alcançava a busca e o GitHub. Não deu para abrir chess.com,
> playtruco.com.br, megajogos.com.br, App Store nem Play Store diretamente (o DNS desses hosts não resolve aqui).
> O que vem desses sites saiu dos trechos da busca e está marcado como tal. Os números do Lichess e do Lidraughts
> foram lidos **direto no código-fonte** e são exatos.
>
> **Nada aqui copia arte protegida** (peças do chess.com, logos, cartas de terceiros). São princípios, medidas e
> padrões, já traduzidos para as regras fixas do ClassWars: **preto e branco dominam, verde-limão é o destaque,
> dourado só em troféus, vermelho só para erro e naipes; sem roxo, azul, gradiente decorativo nem glassmorphism.**
> (Um `radial-gradient` usado só para desenhar um ponto ou anel numa casa conta como forma, não como gradiente decorativo.)

Tokens usados nos exemplos (ajuste aos nomes reais do `styles.css`):

```css
:root {
  --cw-ink: #0a0a0a;        /* preto */
  --cw-paper: #f2f2ee;      /* branco quente */
  --cw-lime: #c6f432;       /* destaque */
  --cw-lime-a: rgb(198 244 50 / .45);
  --cw-red: #e5342b;        /* erro, xeque, naipes */
  --cw-gold: #e0b43a;       /* só troféu */
  --ease-out: cubic-bezier(.2, .8, .2, 1);
  --ease-inout: cubic-bezier(.65, 0, .35, 1);   /* = easing do chessground */
  --ease-spring: cubic-bezier(.3, 1.5, .5, 1);  /* "pop" com overshoot */
}
```

---

## 0. O que vale para todos os jogos

### Como os grandes fazem

- **O Lichess nunca deixa o tabuleiro rolar.** O tamanho sai de uma fórmula: o *menor* entre "largura que sobra depois da coluna lateral" e "altura que sobra depois do cabeçalho". Código: `ui/lib/css/abstract/_uniboard.scss` ([lila](https://github.com/lichess-org/lila/blob/master/ui/lib/css/abstract/_uniboard.scss)).
  ```scss
  $col2-uniboard-max-width:  calc(100vw - #{$block-gap} - 240px /*coluna mín.*/ - 2*var(---main-margin) - 20px /*scrollbar*/);
  $col2-uniboard-max-height: calc(100vh - #{$site-header-outer-height} - 1rem);
  $col2-uniboard-width:      calc(min(max-width, max-height) * var(---board-scale));
  ```
  A coluna da direita é `minmax(240px, 400px)`. Há 3 layouts: **col1** (até 800px *e* retrato), **col2** (800px ou mais, ou qualquer paisagem), **col3** (1260px ou mais, com uma terceira coluna). Breakpoints: 400/500/650/800/980/1120/1260/1500px; altura "curta" < 500px, "alta" ≥ 600px ([_variables.scss](https://github.com/lichess-org/lila/blob/master/ui/lib/css/abstract/_variables.scss), [_media-queries.scss](https://github.com/lichess-org/lila/blob/master/ui/lib/css/abstract/_media-queries.scss)).
- **No celular, o Lichess limita a largura da página pela altura** para o tabuleiro caber com os dois relógios (`ui/botPlay/css/play/_layout.scss`):
  ```scss
  ---main-max-width: calc(100vh - header - 2 * 50px /*barra jogador+relógio*/ - 4em /*lances*/);
  ```
  Linhas da grade no celular: `jogador de cima (50px) · material (20px) · TABULEIRO · material · jogador de baixo (50px) · navegação · ações · lances (4em, horizontal)`.
- **Board Game Arena** oferece três modos de tela: *"Ajustar à tela (sem rolar)"*, *"Largura total (rola na vertical)"* e *"Manual (zoom)"*. A reclamação nº 1 nos bugs públicos deles é "o tabuleiro fica pequeno demais / preciso rolar para ver o básico" ([bug 44936](https://br.boardgamearena.com/bug?id=44936), [bug 86784](https://br.boardgamearena.com/bug?id=86784), [doc mobile](https://fi.boardgamearena.com/doc/Your_game_mobile_version)). No celular, os painéis dos jogadores vão para cima do tabuleiro, e abaixo de 490px ficam numa coluna só.
- **O chess.com tem um "modo foco"** e um controle de tamanho ao lado do tabuleiro. Os fóruns estão cheios de "tabuleiro grande demais / preciso rolar" ([fórum](https://chess.com/forum/view/help-support/board-too-big), [fórum 2](https://chess.com/forum/view/help-support/chess-board-way-too-big)). Ou seja: até o maior site do mundo apanha disso quando o tamanho não vem de uma fórmula.
- **Usuários comparando os dois** ([Lichess vs chess.com, compilado](https://www.chess.com/blog/Scrumptiousty/chess-com-vs-lichess-which-should-you-use), [fórum Lichess](https://lichess.org/forum/general-chess-discussion/why-you-prefer-lichess-over-chesscom-which-chesscom-features-you-miss-on-lichesscom?page=2)): o Lichess ganha em **resposta instantânea e tela limpa** ("no chess.com as peças parecem presas na lama"). O chess.com ganha em **calor, polimento, animações e temas** ("o Lichess é escuro e triste"). **O alvo do ClassWars é juntar os dois: a resposta do Lichess com o "suco" do chess.com.**
- **Som (Lichess, conjunto padrão em `public/sound/standard/`):** Move, Capture, Check, Checkmate, Victory, Defeat, Draw, LowTime, CountDown0–10, Select, Error, Explosion, Confirmation, GenericNotify, NewChallenge. Cada evento tem um som curto próprio.
- **Bot "pensando" (Lichess botPlay, `ui/botPlay/src/play/botMove.ts`):** o lance do bot só aparece depois de `max(0, tempoDeLance − tempoJáGasto)`, e a primeira jogada sai 500ms depois do início. O bot **nunca responde instantâneo**, porque um bot instantâneo parece máquina e tira a graça.
- **"Suco" de jogo** ([itch.io](https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects), [Game Developer](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game), [Godot hit-stop](https://dev.to/saltmire/godot-4-screen-shake-and-hit-stop-in-one-script-11eh)):
  - tremor de 0,1 a 0,3s, com intensidade ao quadrado (golpe leve quase não mexe, golpe forte chacoalha);
  - hit-stop (congelar) de 60 a 120ms, porque mais que isso parece travamento;
  - golpe forte = tremor + congelar + flash + número + partículas, tudo junto;
  - jogos de carta usam animação "ociosa" para preencher a espera entre turnos;
  - não exagerar: pare quando a interação já comunica o suficiente.
- **Botão 3D "apertável"** ([Josh Comeau](https://www.joshwcomeau.com/animation/3d-button/)): a face frontal fica levantada com `translateY(-4px)`, sobe para `-6px` no hover e desce para `-2px` no `:active` com transição de **34ms** (2 frames). A volta é lenta (~600ms) e o hover tem leve overshoot. Anima só `transform` (barato), nunca `box-shadow` nem borda. Coleções MIT para ideias: [uiverse.io](https://uiverse.io/buttons) (licença MIT), [ui-buttons](https://github.com/ui-buttons/core).

### O que aplicar no ClassWars (todos os jogos)

1. **Modo foco na partida:** durante o jogo, esconda o cabeçalho e a navegação globais e fique só com a barra da partida (`.ms-top`, 44px). Mova o hash de justiça (`.ms-fair`) para um ícone "i" que abre um popover. Isso devolve ~120px de altura ao tabuleiro.
2. **O tamanho do tabuleiro vem de uma variável única calculada em CSS** (seção "Layout que cabe na tela"). Nada de `max-width: 620px` fixo no `.ms-root` no desktop. Em paisagem com 900px ou mais, a partida vira **grade de 2 colunas** (tabuleiro | trilho lateral de 280–340px).
3. **Barra do jogador padronizada:** 44px no celular e 52px no desktop. Avatar de 32/40px, nome, nível do bot ("Robô · Difícil"), relógio à direita e material capturado em 18px. Relógio ativo: fundo verde-limão e texto preto. Pouco tempo (≤10s): fundo vermelho 25% (50% quando é a vez), número pulsando 1×/s e som `LowTime` uma única vez.
4. **Bot pensando:** atraso mínimo de **450–900ms** (aleatório, maior quando há mais opções). Mostre três pontinhos pulsando na barra do oponente (`opacity .3→1`, 900ms, defasagem de 150ms) e um anel girando no avatar.
5. **Botão padrão ClassWars (`.cw-press`):** use a técnica do botão 3D com a sombra sólida preta que já existe (`0 3px 0`):
   ```css
   .cw-btn3d{position:relative;border:0;padding:0;background:var(--cw-ink);border-radius:12px;cursor:pointer}
   .cw-btn3d > span{display:block;padding:12px 20px;border:2px solid var(--cw-ink);border-radius:12px;
     background:var(--cw-lime);color:var(--cw-ink);font-weight:900;text-transform:uppercase;
     transform:translateY(-4px);transition:transform 600ms var(--ease-out);will-change:transform}
   .cw-btn3d:hover > span{transform:translateY(-6px);transition:transform 250ms var(--ease-spring)}
   .cw-btn3d:active > span{transform:translateY(-1px);transition:transform 34ms}
   .cw-btn3d:focus-visible{outline:3px solid var(--cw-lime);outline-offset:3px}
   @media (prefers-reduced-motion:reduce){.cw-btn3d > span{transition:none}}
   ```
   Variações: **brilho** (uma faixa branca a 20% de opacidade cruzando o botão em 700ms, só no CTA principal, a cada 4s) e **pop de confirmação** (`scale 1→1.08→1` em 220ms com `--ease-spring`).
6. **Escala de durações (usar sempre as mesmas):** 90ms toque/pressão · 150ms hover e cor · 200ms peça movendo · 250–350ms carta/pedra voando · 400–600ms entrada de painel, "TRUCO!" e afundamento de navio · 1,2–2s celebração de fim.
7. **Som por evento** (já existe `useGameSounds.ts`): mover, capturar, xeque, inválido, pedir truco, aceitar, correr, pedra batida, água, acerto, afundou, vitória, derrota, empate e relógio baixo. Toque curto (<250ms), com volume do inválido menor.
8. **Dificuldade sempre visível:** o `GameModes.tsx` já tem Fácil/Médio/Difícil (e os bots de truco, dominó e batalha naval já respeitam o `BotLevel`), mas o seletor fica escondido num acordeão. Mostre os 3 níveis **direto na página do jogo como 3 cartões de mascote** (padrão "bot card" do Lichess: imagem saindo 20% acima do cartão, brilho na borda no hover e balanço de ±4px por 1s). Mostre o nível também na barra do oponente e no resultado ("Revanche" no mesmo nível e "Subir para Difícil" se ganhou).
9. **Acessibilidade de movimento:** todo efeito novo entra dentro de `@media (prefers-reduced-motion: no-preference)`. Cor nunca é o único sinal (acerto/água, casa possível e xeque também mudam de forma).

---

## 1. Xadrez

### Como os grandes fazem

- **Chessground (Lichess)**, lido no código ([state.ts](https://github.com/lichess-org/chessground/blob/master/src/state.ts), [anim.ts](https://github.com/lichess-org/chessground/blob/master/src/anim.ts), [chessground.base.css](https://github.com/lichess-org/chessground/blob/master/assets/chessground.base.css)):
  - animação de peça **ligada, 200ms**, easing *cubic in-out* `t<.5 ? 4t³ : (t−1)(2t−2)²+1` (equivale a `cubic-bezier(.65,0,.35,1)`);
  - a peça capturada fica no lugar com `opacity:.5` (classe `fading`, z-index baixo) enquanto a outra chega;
  - peça arrastada: `z-index` acima de tudo; "fantasma" na origem com `opacity:.3`;
  - arrastar só começa depois de **3px** de movimento (`draggable.distance: 3`). Em tela de toque o padrão é **tocar e tocar** (`stats.dragged = !('ontouchstart' in window)`);
  - pré-lance (premove) ligado; destaques `lastMove: true`, `check: true`;
  - casas e peças em `12.5%` × `12.5%`, posicionadas por `transform`, com `will-change: transform`;
  - setas: verde `#15781B`, vermelho `#882020`, amarelo `#e68f00`, `lineWidth: 10`, opacidade 1 (versões "pale": opacidade .4 e largura 15).
- **Cores das casas no Lichess** ([_chessground.scss](https://github.com/lichess-org/lila/blob/master/ui/lib/css/theme/board/_chessground.scss)):
  - lance possível: `radial-gradient(rgb(20 85 30 / .5) 19%, transparent 20%)`, um **ponto** de ~38% do diâmetro da casa;
  - captura possível (casa ocupada): `radial-gradient(transparent 79%, rgb(20 85 0 / .3) 80%)`, um **anel** na borda;
  - hover num destino: a casa inteira a 30%;
  - casa selecionada: `rgb(20 85 30 / .5)`;
  - **último lance: `rgb(155 199 0 / .41)`, um verde-limão translúcido** (cai direto na nossa paleta);
  - xeque: `radial-gradient(ellipse, #ff0000 0%, #e70000 25%, transparent 89%)` na casa do rei.
- **Coordenadas:** fonte 9px com `opacity .8`, números à direita e letras embaixo, por dentro do tabuleiro.
- **Relógio Lichess** ([_clock.scss](https://github.com/lichess-org/lila/blob/master/ui/lib/css/game/_clock.scss)): `running` muda o fundo; `emerg` (pouco tempo) usa fundo vermelho 25%, e 50% se estiver rodando.
- **Contra o computador, Lichess:** 8 níveis numerados 1–8 num grupo de botões únicos (`ui/lobby/src/view/setup/components/levelButtons.ts`); o nível 8 é força total. Na seção nova "bots" há cartões com mascote, cor própria e brilho no hover.
- **Contra o computador, chess.com** ([anúncio](https://www.chess.com/announcements/view/new-vs-computer-taken-over-by-bots), via busca): mais de 100 bots com personalidade e 3 modos de ajuda:
  - **Desafio:** sem ajuda;
  - **Amigável:** 3 voltas de lance + avaliação, sem dicas;
  - **Assistido:** dicas, ameaças e linhas.
  - Coroas por vitória: 3 sem ajuda, 2 com 1–3 ajudas, 1 com 4 ou mais.
- **Animações do chess.com** (busca + [fórum](https://www.chess.com/forum/view/site-feedback/site-feedback-natural-and-arcade-animations-dont-work)): estilos Lento / Médio (padrão) / Rápido / Natural / Arcade (o Arcade tem raio e pesa em PC fraco). "Efeitos do tabuleiro" incluem **confete caindo sobre o tabuleiro na vitória** e "vitrine de tema" no fim.
- **Reclamações recorrentes** ([fórum toque](https://lichess.org/forum/lichess-feedback/problem-when-playing-on-a-touchscreen), [premove mobile](https://www.chess.com/forum/view/livechess/plz-improve-premoves-on-mobile-app)): toque errado no celular, pré-lance difícil de cancelar e "toquei e selecionou a peça de cima". Tocar e tocar é preferido a arrastar em tablet.

### O que aplicar no ClassWars

1. **Movimento: 200ms com `var(--ease-inout)`.** Lance do bot: os mesmos 200ms. Arrastar e soltar: **sem animação** (encaixa na hora). Captura: a peça comida fica a 50% durante os 200ms e depois some com `scale(.6)` em 120ms.
2. **Destaques (paleta ClassWars):**
   ```css
   .cwx-sq.last  {background-color:rgb(198 244 50 / .42)}           /* último lance, origem e destino */
   .cwx-sq.sel   {background-color:rgb(198 244 50 / .60)}
   .cwx-sq.dest  {background:radial-gradient(rgb(10 10 10 / .32) 19%, transparent 20%)}
   .cwx-sq.dest.occ{background:radial-gradient(transparent 79%, rgb(10 10 10 / .38) 80%)}
   @media (hover:hover){.cwx-sq.dest:hover{background:rgb(198 244 50 / .35)}}
   .cwx-sq.check {background:radial-gradient(ellipse at center, #e5342b 0%, #c41f17 25%, transparent 89%)}
   ```
   O ponto preto a 32% lê bem tanto na casa clara quanto na escura do tabuleiro P&B. Não use verde em cima do limão.
3. **Tabuleiro P&B "papel e tinta":** casas claras `#f2f2ee` e escuras `#2b2b2b` (ou `#6b6b6b` para contraste suave), borda preta de 3px, cantos de 6px e coordenadas em 9–11px dentro das casas.
4. **Entrada:** as peças "caem" fileira por fileira, 20ms por peça e 420ms de `--ease-spring` (já existe `cwx-land`). Mantenha, mas limite o total a 600ms.
5. **Xeque:** o anel vermelho pulsa 2× (`scale 1→1.15`, 300ms) e sai um selo "XEQUE" acima do rei com o som `Check`. **Xeque-mate:** o rei tomba (já existe `cwx-topple`) com tremor de 200ms e intensidade 6px, e o confete preto, branco e limão cai **só sobre o tabuleiro** (padrão chess.com) por 1,6s.
6. **Toque:** no celular, tocar e tocar por padrão; arrastar só depois de 3px. O alvo de toque é a casa inteira (≥40px em 360px de largura: 344/8 = 43px ✓).
7. **Setas** (análise e dica): limão `#c6f432` com contorno preto de 1px, largura 10 e opacidade .8. Nada de azul, roxo ou rosa (os pincéis padrão do chessground usam azul e roxo).
8. **Níveis:** manter 3 (Fácil/Médio/Difícil). Mostrar o rating aproximado embaixo de cada um, como o Lichess faz ("~800", "~1200", "~1600"), e dar 3/2/1 "coroas" conforme o uso de ajuda (voltar lance e dica), como o chess.com.
9. **Pré-lance:** chip "Pré-lance: e4 ✕" (já existe `cwx-premove-chip`). Tocar no tabuleiro vazio cancela, que é a reclamação nº 1 no celular.

---

## 2. Damas (brasileiras, 8×8)

### Como os grandes fazem

- **Lidraughts** (fork do Lichess para damas), lido no código ([repo](https://github.com/roepstoep/lidraughts), `ui/draughtsground/src/anim.ts` e `state.ts`):
  - animação base de **200ms**, igual ao xadrez;
  - **captura múltipla:** cada salto dura `200 / 2.2 ≈ 90ms` e os saltos são encadeados (`plan.nextPlan`);
  - as peças capturadas ficam como **fantasma** (`opacity .3`) até a sequência terminar e só então saem. É a regra oficial: na captura múltipla as peças só saem no fim;
  - cores iguais às do Lichess: último lance `rgba(155,199,0,.41)` (limão), destino em ponto e anel;
  - **dama (rei)** marcada com um `●` em cima da pedra (`king1:before { content:'\25CF' }`).
  - Opção "capturar tudo num clique" existe só na análise; no jogo valendo, fazer os saltos rápido é considerado habilidade ([blog](https://lidraughts.org/blog/XpYPHhAAACAAHWqY/whats-new-on-lidraughts)).
- Regras que a interface precisa mostrar: captura obrigatória, **maioria** (a sequência mais longa é obrigatória) e promoção só no fim do lance.

### O que aplicar no ClassWars

1. **Captura obrigatória visível:** quando há captura, **só** as pedras que podem capturar ficam clicáveis, com um anel limão pulsando (1,2s, opacidade .5↔1). Toque numa pedra que não pode jogar: tremor de 3px e 160ms, som `Error` baixo e o aviso "Captura obrigatória" (já há `ms-illegal`).
2. **Caminho da captura:** ao selecionar, desenhe o caminho inteiro (linha limão de 6px, tracejada `8 6`, com pontos nas casas de pouso). Para crianças, 90ms por salto é rápido demais: use **150ms por salto** e 40ms de pausa entre saltos. As capturadas ficam a 30% até o fim e depois somem juntas com `scale(.5)` e 140ms.
3. **Promoção:** a pedra gira `rotateY(360deg)` em 500ms, ganha uma coroa preta ou branca em relevo, solta um brilho limão de 300ms e toca um som de confirmação.
4. **Pedras:** discos com borda de 2px e sombra sólida de 3px para baixo (`box-shadow: 0 3px 0 #0a0a0a`, sem blur). Pedras brancas `#f2f2ee` com anel interno `#d0d0c8`; pretas `#1a1a1a` com anel `#3a3a3a`. Diâmetro: 78% da casa.
5. **Tabuleiro:** casas escuras jogáveis `#3a3a3a` e claras `#f2f2ee`. Se a casa jogável for a escura, use o mesmo ponto e anel do xadrez, mas **brancos** (`rgb(255 255 255 / .45)`).
6. Layout e fórmula: iguais aos do xadrez (seção "Layout que cabe na tela").

---

## 3. Truco Paulista e Truco Mineiro

### Como os grandes fazem

> A rede não abriu os sites e as lojas; o que segue saiu dos trechos de busca das páginas oficiais e dos artigos.

- **Os apps mais populares:**
  - **Truco MegaJogos/GameVelvet** (4,8★, 12 mil avaliações): Paulista e Mineiro, treino com robôs, salas por nível de habilidade, ranking, torneios, baralho espanhol ou francês, mesas e cartas temáticas, avatar/foto ([App Store](https://apps.apple.com/BR/app/id641801046)).
  - **Truco Jogatina:** 3D, "animações impactantes", **sistema de sinais para blefar** e emojis para provocar ([TapTap](https://www.taptap.io/app/34134893)).
  - **Truco Arena:** critica explicitamente "a mesa verde comum" dos outros e usa **cenários temáticos com efeitos animados**, mapa de fases offline, passe de temporada, sinais e frases que só o parceiro ouve, vozes e gestos regionais ([App Store](https://apps.apple.com/us/app/-/id1578919784)).
  - **Truco Brasil (Brasmobi):** 4,8★, 2 ou 4 jogadores ([App Store](https://apps.apple.com/BR/app/id1123052458)).
  - **Truco Animado:** 1×1, 2×2 e 3×3.
  - **PlayTruco:** plataforma web, apresentada como "a melhor do Brasil" numa matéria **paga** ([Band](https://www.band.com.br/band-vale/noticias/truco-online-como-jogar-na-playtruco-a-melhor-plataforma-do-brasil-202512171024)), com mesas para jogar com amigos e também com dinheiro. Tem página no Reclame Aqui ([link](https://www.reclameaqui.com.br/empresa/playtruco/lista-reclamacoes)). Não deu para ver a interface.
- **Controles de aposta** (jogo de navegador descrito em [wisechecker](https://wisechecker.com/pt/jogo-de-truco-online/)): botões grandes e rotulados (**Truco · Seis · Aceitar · Correr · Ir ao baralho**) que **só aparecem quando valem**. Escada Paulista 1→3→6→9→12; Mineiro 2→4→6→10→12 (quem pede é quem muda o valor).
- **Mão de onze:** quem chega a 11 vê as cartas (e as do parceiro, no 2×2) e decide jogar ou correr; não se pode pedir truco. Os apps tratam isso como uma tela de decisão separada.
- **Dificuldade:** um guia cita uma máquina com **Fácil, Normal e Valente** ([valorfinal](https://valorfinal.com.br/jogos/truco)), sem dizer de qual app.
- **Robô que não rouba** ([TabNews, Retrucada](https://www.tabnews.com.br/rfoel/fiz-um-truco-11-num-boteco-3d-com-um-robo-que-nao-rouba-e-uma-campanha-pela-cidade)): o autor destaca que o robô tem a mesma informação que o humano, blefa às vezes e lê a força da sua mão pelo seu pedido. A **desconfiança de "robô que rouba"** é um tema forte entre jogadores de truco. Ele também fez uma campanha com 9 bares, cada adversário com uma mania ("sempre pede truco com manilha", "esconde a vira").
- **Reclamações** ([Reclame Aqui Truco Brasil](https://www.reclameaqui.com.br/empresa/truco-brasil-truco-online/lista-reclamacoes/), [gamebrain MegaJogos](https://gamebrain.co/game/truco-megajogos-cartas)): propaganda demais, partida travando, saldo de moedas e **assédio no chat**.
- **Bibliotecas de carta** para estudar animação: [deck-of-cards](https://github.com/deck-of-cards/deck-of-cards) (embaralhar, leque, virar; CSS3), [baraja-js](https://www.npmjs.com/package/baraja-js) (leque com easing e abertura configuráveis), [BgaCards](https://en.boardgamearena.com/doc/BgaCards) (mover entre pilhas, virar, girar).

### O que aplicar no ClassWars

1. **Mesa:** feltro preto (`#111`) com uma trama sutil (padrão SVG de 4px a 4% de opacidade, que não é gradiente) e uma moldura branca de 2px com cantos de 24px. **Cenários por nível de bot** em P&B (Fácil "Pracinha", Médio "Boteco", Difícil "Final do campeonato"), trocando só ilustração de fundo e frase do mascote. É o diferencial do Truco Arena dentro das nossas regras.
2. **Cartas:** proporção 5:7 (63×88mm). Face `#fafaf7`, borda preta de 2px e cantos de 8% da largura. Índice no canto com fonte condensada 900; naipes ♥♦ em vermelho e ♠♣ em preto. Manilha: selo limão no canto e brilho limão de 2px. **Verso:** preto com o padrão "CW" em linhas brancas a 15%.
3. **Mão do jogador:** leque em arco, 3 cartas com rotação de `-8°, 0°, 8°`, sobreposição de 18% e centro 6px mais alto. Hover/foco: a carta sobe 14px e escala 1.06 em 150ms. Tocar seleciona (sobe 18px e ganha contorno limão); tocar de novo ou arrastar para a mesa joga. Carta que não pode ser jogada: `opacity .45` e `filter: grayscale(1)`.
4. **Carta jogada:** voa da mão até o lugar do jogador na mesa em **320ms** `cubic-bezier(.2,.8,.2,1)`, com rotação aleatória final de ±6° e um "pouso" (`scale 1.08→1` nos últimos 80ms). Som de carta batendo. Carta do bot: sai de trás do avatar dele, virada, e **vira no ar** (`rotateY 180→0`) na metade do caminho. "Encoberta": pousa virada, com selo "?" .
5. **Distribuição:** 3 cartas por jogador, alternadas, com 90ms entre cartas e 260ms por voo. Depois a **vira** sai do monte e gira `rotateY` em 400ms. A manilha é anunciada com um chip "Manilha: 5" que dá um pop. Total abaixo de 1,6s; tocar na mesa pula a animação.
6. **"TRUCO!"** (o momento-chave):
   - balão em quadrinho preto com letras brancas gigantes (`clamp(48px, 14vw, 96px)`, condensada 900 e itálico) saindo do avatar de quem pediu;
   - entrada: `scale .2→1.15→1` em 420ms com `--ease-spring` e rotação de −6°, mais tremor da mesa de 180ms e 6px;
   - escalas seguintes: "SEIS!", "NOVE!", "DOZE!", cada uma com mais tremor (intensidade ao quadrado: 4/6/8/10px). No Mineiro: "QUATRO!", "SEIS!", "DEZ!", "DOZE!";
   - o valor em jogo pula no placar (`+3`, `+6` …) com cor limão.
7. **Resposta ao pedido:** trava a mão e mostra uma barra de 3 botões grandes (altura ≥56px no celular) **na ordem: CORRER (contorno, esquerda) · ACEITAR (limão, centro) · SEIS! (preto com texto limão, direita)**. Só aparecem as respostas válidas. Um anel de tempo em volta do avatar mostra a contagem. O bot "pensa" de 700 a 1400ms antes de responder.
8. **Correr:** as cartas de quem correu tombam viradas (`rotate 12°`, `translateY 30px`, opacidade 0, 300ms). Aceitar: um selo "DESCE!" de 600ms.
9. **Placar Nós × Eles** (canto superior esquerdo): tentos como **palitos/fósforos** (marcação tradicional de truco) em grupos de 5. Cada ponto ganho desenha um palito em 200ms. A rodada (1ª/2ª/3ª) aparece como 3 bolinhas: limão para quem ganhou, branca para empate ("cangou").
10. **Mão de onze:** tela própria, com as cartas viradas para cima em destaque, a frase "Mão de onze: jogar valendo 3 ou correr?" e 2 botões.
11. **Comunicação sem chat livre** (por causa do assédio citado nas reclamações e do público 13+): só frases rápidas prontas e **sinais de truco** clássicos (piscar, levantar sobrancelha…) como 6 ícones P&B. Os sinais só aparecem para o parceiro no 2×2.
12. **Transparência:** um selo fixo "O robô não vê suas cartas" ao lado do hash de justiça. É o que os jogadores de truco desconfiam.
13. **Dificuldade:** 3 níveis com nomes do truco, **"Fácil · Esperto · Valente"** (ou manter Fácil/Médio/Difícil com subtítulo). O Valente blefa mais e pede truco com mão média.

---

## 4. Dominó

### Como os grandes fazem

- **Dominó Jogatina** ([App Store BR](https://apps.apple.com/BR/app/id922516896), [App Store MX](https://apps.apple.com/MX/app/id922516896), via busca): 4 modalidades (**Clássico, Pontos/"5 em 5", Bloqueado, Turbo**), 2 ou 4 jogadores, contra robôs ou online, **3 níveis de dificuldade** e **personalização de estilo da pedra, da mesa e da velocidade das animações**.
- **Dominó MegaJogos** ([App Store](https://apps.apple.com/BR/app/id641797733)): online e offline, individual e duplas, salas por nível e regras oficiais da Federação Internacional de Dominó.
- **Padrões de interação** em apps e especificações de design ([Dominoes Classic, suporte](https://snrgwa-bot.github.io/dominoes-site/support.html), via busca):
  - no início do turno, as pedras **jogáveis sobem ou brilham** e as outras **escurecem**;
  - se só uma ponta serve, tocar na pedra **joga direto**;
  - se as duas pontas servem, aparecem **2 pedras-fantasma** nas pontas (ou 2 botões "esquerda/direita") para escolher;
  - arrastar também funciona, e as zonas válidas acendem;
  - a pedra desliza da mão até a mesa com tween; vibração de 50ms ao encaixar;
  - pedras com no mínimo 44px de toque; com a fila longa, zoom/pan;
  - um usuário pediu para **poder desligar a dica** de pedras jogáveis.
- **Carroça (dupla):** entra atravessada (perpendicular) na fila. Batida: quando o jogador fica sem pedras.

### O que aplicar no ClassWars

1. **Pedra:** branco marfim `#f6f5ef` com borda preta de 2px e cantos de 14% da largura. Pontos pretos em relevo (círculo `#0a0a0a` com um brilho branco de 1px no topo, que é forma, não gradiente). Linha central preta de 2px com um "pino" no meio. Sombra sólida de 3px para baixo. Proporção 1:2.
2. **Mão:** fileira inferior com pedras em pé, ~6% de sobreposição no celular e espaço de 8px no desktop. **Pedras jogáveis:** sobem 10px, borda limão de 3px e um pulso leve (`translateY -10→-13px`, 1,4s). **Não jogáveis:** `opacity .4` e `filter: grayscale(1)`. Opção nas configurações: "Mostrar dicas de pedras jogáveis" (ligada por padrão no Fácil e no Médio, desligada no Difícil).
3. **Pontas:** marque as duas pontas da fila com um **chip do número que serve** (ex.: "⚃ 4"). Pedra selecionada que cabe nas duas pontas: **fantasmas pontilhados limão nas duas pontas**, cada um pulsando; tocar escolhe. Se cabe só em uma, joga direto.
4. **Jogar a pedra:** voo de **300ms** `--ease-out` da mão até a ponta, girando para a orientação final durante o voo, e um "clack" com hit-stop de 70ms + `scale 1.06→1` + som de pedra batendo. Pedra do bot: sai do avatar dele, virada, e vira no ar.
5. **Carroça:** entra girando 90° e dá um flash limão de 200ms em volta. **Passe ("toc-toc"):** balão "PASSO" saindo do avatar, que treme 2× (x ±4px), com som de duas batidas na mesa. **Batida:** a última pedra bate com tremor de 240ms e 8px, as pedras restantes dos outros viram para cima uma a uma (80ms cada) e os pontos sobem contando até o placar.
6. **Fila que cabe sem rolar:** a fila faz **serpentina** (vira 90° quando chega na borda) e o tamanho da pedra se ajusta à mesa (fórmula na seção "Layout"). Nunca rolagem horizontal.
7. **Placar até o alvo:** barra horizontal que enche em limão (já existe). Ganho de pontos aparece como "+15" flutuando 24px para cima em 700ms.
8. **Níveis:** manter 3, como a Jogatina. No Difícil o bot conta pedras e "tranca" pontas.
9. **Velocidade de animação** (como a Jogatina): configuração "Animações: Normal / Rápida" (a rápida multiplica as durações por 0,5).

---

## 5. Batalha Naval

### Como os grandes fazem

- **Papergames.io**, segundo uma crítica de design ([Medium, Critical Play](https://medium.com/game-design-fundamentals/critical-play-battleship-b6c471dc6649)):
  - os navios começam **posicionados aleatoriamente** (o jogador pode mudar);
  - partidas curtas;
  - **armas especiais** descobertas durante o jogo;
  - **animação + som** para acerto e bomba especial;
  - **água: animação de respingo circular** onde o míssil caiu.
- **Convenções comuns** (vários jogos web e documentos de design, via busca):
  - acerto = explosão laranja ou vermelha com fumaça subindo;
  - água = anel branco de respingo e ondulação;
  - afundou = o navio escurece e inclina, com bolhas, som metálico longo e explosão maior;
  - **os navios inimigos só aparecem quando afundam**;
  - no posicionamento: botão "Girar" (ou tecla R) com pré-visualização válida/inválida;
  - vibração forte ao acertar ou afundar.
- [Designing BattleTabs](https://battletabs.squarespace.com/blog/2020/11/13/designing-battletabs) e [Making Battleship fun again](https://gamedeveloper.com/design/making-battleship-fun-again) discutem como tirar a monotonia de "clicar casa por casa": habilidades, ritmo e drama a cada tiro.

### O que aplicar no ClassWars

1. **Grade:** mar P&B, com casas `#141414` e linhas `#2a2a2a` de 1px no tema escuro (ou papel quadriculado no claro). Letras A–J e números 1–10 em fonte mono de 10px.
2. **Mira:** no hover/toque, a casa ganha uma mira limão (cruz + círculo SVG) que entra com `scale 1.3→1` em 120ms. A linha e a coluna inteiras ficam a 8% de limão (ajuda a ler a coordenada).
3. **Tiro:** projétil em arco (já existe) de **450ms**. No impacto:
   - **Água:** dois anéis brancos expandindo (`scale .2→1.6`, opacidade 1→0, 500ms, defasagem de 120ms) e depois um **ponto branco** fixo. Som "plop".
   - **Acerto:** hit-stop de 80ms, flash branco na casa (60ms), estrela de explosão vermelha recortada (forma, não gradiente) com `scale 0→1.2→1` em 260ms, 6 estilhaços pretos e brancos voando 20–30px, e tremor da grade de 160ms e 5px. A marca final é um **X vermelho grosso**. Som "boom".
   - **Afundou:** o navio aparece em silhueta preta sobre as casas, inclina 8° e desce 6px em 700ms; um carimbo "AFUNDOU!" (preto com borda limão, rotação de −8°) cai com `scale 2→1` em 300ms; tremor de 260ms e 9px; o ícone do navio na lista da frota fica riscado.
4. **Radar** (já existe): varredura com cone limão a 18% de opacidade e 2,4s por volta, só na grade do alvo enquanto é sua vez. Quando é a vez do bot, o radar para e o rótulo "Inimigo mirando…" pulsa.
5. **Posicionamento:** "Aleatório" é o padrão (como no Papergames) + "Girar" + arrastar. A pré-visualização mostra casas válidas com contorno limão e inválidas com contorno vermelho tracejado e tremor de 120ms ao soltar. Botão "Pronto" em CTA 3D.
6. **Sequência:** em acertos seguidos, um contador "2× SEGUIDOS" que dá um pop. Isso dá ritmo de combo sem mudar a regra.
7. **Níveis:** manter 3 (o bot já usa paridade, caça e não-encostar no Difícil). Mostrar "Robô Difícil: caça em xadrez" como dica de personalidade.

---

## 6. Layout que cabe na tela

**Regra de ouro (Lichess e BGA):** o tabuleiro ou a mesa tem o tamanho do **menor** entre a largura útil e a altura útil, sempre calculado em CSS, usando `dvh` para a barra de endereço do celular não estourar. O resto (relógios, lances, botões) cabe em volta, ou vai para o trilho lateral no desktop.

Tamanhos fixos usados abaixo (celular / desktop):

| Elemento | Celular | Desktop |
|---|---|---|
| Barra da partida (`.ms-top`), modo foco | 44px | 48px |
| Barra de jogador | 44px | 52px (no trilho) |
| Barra de ações | 52px | (no trilho) |
| Margem/gap | 8px | 16–24px |
| Trilho lateral | — | `minmax(280px, 340px)` |

> **Viewport real:** um monitor 1280×720 com o navegador aberto dá ~**1280×630** de área útil, e um 1920×1080 dá ~**1920×960**. Por isso as fórmulas usam `100dvh`, nunca a resolução da tela.

### Variáveis base

```css
.ms-root{
  --ms-top: 44px; --ms-gap: 8px; --ms-pad: 8px;
  --ms-strip: 44px; --ms-actions: 52px;
  --ms-rail: clamp(280px, 24vw, 340px);
}
@media (min-width: 900px) and (orientation: landscape){
  .ms-root{ --ms-top: 48px; --ms-gap: 16px; --ms-pad: 24px; --ms-strip: 52px; }
}
```

### Grade do desktop (estilo Lichess col2)

```css
@media (min-width: 900px) and (orientation: landscape){
  .ms-root{max-width:none; height:100dvh; overflow:hidden; display:grid;
    grid-template-columns: var(--board) var(--ms-rail);
    grid-template-rows: var(--ms-top) 1fr;
    grid-template-areas: "top top" "board rail";
    column-gap: var(--ms-gap); padding: 0 var(--ms-pad) var(--ms-pad);
    justify-content:center; align-items:center}
  .ms-rail{grid-area:rail; display:grid; align-self:stretch;
    grid-template-rows: 1fr auto auto minmax(0,auto) auto auto auto 1fr;
    /* vazio · relógio oponente · oponente · lances (rola por dentro) · ações · você · seu relógio · vazio */}
}
```
O trilho fica **centralizado na vertical ao lado do tabuleiro**, com o oponente em cima e você embaixo, como no Lichess. A lista de lances rola **dentro do trilho**, nunca a página.

### Xadrez e Damas (quadrado)

| | Fórmula |
|---|---|
| **Celular retrato (360–430px)** | `--board: min(100vw - 16px, 100dvh - var(--ms-top) - 2*var(--ms-strip) - var(--ms-actions) - 5*var(--ms-gap))`, ou seja `min(100vw - 16px, 100dvh - 224px)` |
| **Desktop paisagem (≥900px)** | `--board: clamp(320px, min(100dvh - var(--ms-top) - var(--ms-pad), 100vw - var(--ms-rail) - var(--ms-gap) - 2*var(--ms-pad)), 960px)` |
| **Celular deitado** | usa a mesma grade do desktop com `--ms-rail: 200px` (Lichess "col2-squeeze": `minmax(200px, 240px)`) |

Conferência:

| Tela | Área útil | Tabuleiro | Observação |
|---|---|---|---|
| 360×640 | — | 344px | casa de 43px ✓ |
| 390×844 | — | 374px | — |
| 430×932 | — | 414px | — |
| 1280×720 | ~1280×630 | 558px | o trilho de 307px sobra folgado |
| 1366×768 | ~1366×680 | 608px | — |
| 1920×1080 | ~1920×960 | 888px | — |

No celular, a lista de lances vira uma faixa horizontal de 32px **só se** `@media (min-height: 740px)`; senão, fica num botão "Lances". Material capturado: 18px, dentro da barra do jogador.

```css
.cwx-root{ width: var(--board); max-width:none }   /* substitui o max-width atual com 100dvh - 270/436px */
```

### Batalha Naval (duas grades 10×10)

| | Fórmula |
|---|---|
| **Celular retrato** | Uma grade grande (a vez é sua: grade do alvo; vez do bot: sua frota) + a outra em miniatura num cartão de 40% do tamanho ao lado do status. `--sea: min(100vw - 16px, 100dvh - var(--ms-top) - var(--ms-strip) - 40px /*status*/ - 0.4*(100vw - 16px) /*mini*/ - 4*var(--ms-gap))`. Em 390×844: min(374, 844−44−44−40−150−32 = 534) = **374px**. A troca de grade dura 350ms (`translateX` + `scale .4↔1`). |
| **Desktop** | Duas grades lado a lado, a do alvo maior. `--sea: min((100vw - 2*var(--ms-pad) - 3*var(--ms-gap)) * 0.58, 100dvh - var(--ms-top) - var(--ms-strip) - 40px - 2*var(--ms-pad))` e `--fleet: calc(var(--sea) * 0.72)`. Em 1280×630: min(686, 442) = **442px** e frota de 318px. Em 1920×960: min(1058, 772) = 772px, com teto de 720px. |
| **Posicionamento** | Uma grade só no centro: `min(100vw - 16px, 100dvh - 44px - 120px /*navios e botões*/)` no celular; no desktop, a grade à esquerda e os navios num trilho à direita. |

### Dominó (mesa retangular + mão)

| | Fórmula |
|---|---|
| **Celular retrato** | Coluna flex com `height: calc(100dvh - var(--ms-top))` e `overflow: hidden`. Linhas: `auto` (oponente: 44px; pedras dele como contador "×5", não as pedras) · **`1fr` mesa** · `auto` mão · `auto` ações (Passar/Comprar, 52px). |
| **Desktop** | Mesa à esquerda com `aspect-ratio: 16/10` e `width: min(100vw - var(--ms-rail) - var(--ms-gap) - 2*var(--ms-pad), (100dvh - var(--ms-top) - 120px /*mão*/ - var(--ms-pad)) * 1.6)`. Mão embaixo da mesa; trilho com placar, jogadores e botões. |
| **Pedra na mesa (comprimento)** | `--tile: clamp(26px, min(var(--mesa-w) / 13, var(--mesa-h) / 8), 68px)`, medido com `ResizeObserver` na mesa. Se a serpentina passar de 3 voltas, reduza `--tile` em 10% (já há lógica `Math.floor(width / 14)`; troque para mín. entre largura e altura). |
| **Pedra na mão** | Celular: `min(14vw, 56px)` de largura × 2 de altura, ou seja 56×112 em 390px. Com 7 pedras, 7×56 = 392px; com 6% de sobreposição dá ~368px, que cabe em 374px. Desktop: 64×128. |

### Truco (mesa + leque)

| | Fórmula |
|---|---|
| **Celular retrato** | Coluna `height: calc(100dvh - var(--ms-top))`. Linhas: oponente (44px, com 3 versos de 34px de largura em leque fechado) · **mesa `1fr`** (cartas jogadas no centro, vira e monte à esquerda, placar no topo esquerdo) · mão · barra de pedido (56px: TRUCO / ações). |
| **Carta da mão, celular** | `--card: min(27vw, 118px, (100dvh - 44px - 44px - 56px) * 0.24 * 0.714)`. Em 390×844: min(105, 118, 120) = **105×147px**. Em 360×640: min(97, 118, 85) = **85×119px**. |
| **Carta na mesa** | `calc(var(--card) * .78)`; vira e monte: `calc(var(--card) * .62)`. |
| **Desktop** | Mesa como palco central `aspect-ratio: 16/10`, `width: min(100vw - var(--ms-rail) - var(--ms-gap) - 2*var(--ms-pad), (100dvh - var(--ms-top) - var(--ms-pad)) * 1.6)`. Em 1280×630: min(909, 893) ≈ **893×558**. Carta da mão: `calc(var(--stage-w) * .12)`, ou seja ~107px. No 2×2: parceiro em cima, adversários nas laterais (versos girados 90°). O trilho guarda placar, histórico de rodadas, frases rápidas e o botão "Ir ao baralho". |
| **Barra de pedido** | Sempre no mesmo lugar (embaixo, na zona do polegar). No desktop, embaixo à direita da mesa. Altura de 56px e botões com ≥48px de largura de toque. |

### Checklist de "não rola"

- [ ] `.ms-root` em partida: `height: 100dvh; overflow: hidden` (o conteúdo interno com `min-height: 0`).
- [ ] Nenhum elemento com largura fixa maior que `100vw - 16px` no celular.
- [ ] Testar em 360×640, 390×844, 430×932, 1280×630 (área útil), 1366×680 e 1920×960, mais o celular deitado (844×390).
- [ ] O teclado virtual não importa (não há campo de texto na partida); as frases rápidas abrem em folha por cima.

---

## 7. Fontes

- Lichess, código: [lila](https://github.com/lichess-org/lila) (`ui/lib/css/abstract/_uniboard.scss`, `ui/round/css/_app-layout.scss`, `ui/botPlay/css/play/_layout.scss`, `ui/lib/css/theme/board/_chessground.scss`, `ui/lib/css/game/_clock.scss`, `ui/botPlay/src/play/botMove.ts`, `ui/botPlay/css/setup/_card.scss`, `ui/lobby/src/view/setup/components/levelButtons.ts`, `public/sound/standard/`) · [chessground](https://github.com/lichess-org/chessground) (`src/state.ts`, `src/anim.ts`, `assets/chessground.base.css`)
- Lidraughts, código: [lidraughts](https://github.com/roepstoep/lidraughts) (`ui/draughtsground/src/anim.ts`, `state.ts`, `ui/common/css/vendor/draughtsground/_draughtsground.scss`) · [blog de novidades](https://lidraughts.org/blog/XpYPHhAAACAAHWqY/whats-new-on-lidraughts)
- chess.com (via busca): [animações de peça](https://support.chess.com/en/articles/15880023-how-do-i-change-piece-animations) · [efeitos do tabuleiro](https://support.chess.com/en/articles/9090964-what-are-the-board-animations-on-chess-com) · [jogar com bots](https://support.chess.com/en/articles/8614091-how-can-i-play-against-the-chess-com-computer) · [anúncio dos bots](https://www.chess.com/announcements/view/new-vs-computer-taken-over-by-bots) · [fórum, tabuleiro grande](https://chess.com/forum/view/help-support/board-too-big)
- Board Game Arena: [bug 44936](https://br.boardgamearena.com/bug?id=44936) · [bug 86784](https://br.boardgamearena.com/bug?id=86784) · [doc mobile](https://fi.boardgamearena.com/doc/Your_game_mobile_version) · [BgaCards](https://en.boardgamearena.com/doc/BgaCards)
- Truco: [MegaJogos](https://apps.apple.com/BR/app/id641801046) · [Jogatina](https://www.taptap.io/app/34134893) · [Truco Arena](https://apps.apple.com/us/app/-/id1578919784) · [Truco Brasil](https://apps.apple.com/BR/app/id1123052458) · [ZingPlay](https://apps.apple.com/BR/app/id1594138003) · [PlayTruco na Band (publi)](https://www.band.com.br/band-vale/noticias/truco-online-como-jogar-na-playtruco-a-melhor-plataforma-do-brasil-202512171024) · [PlayTruco no Reclame Aqui](https://www.reclameaqui.com.br/empresa/playtruco/lista-reclamacoes) · [Retrucada (TabNews)](https://www.tabnews.com.br/rfoel/fiz-um-truco-11-num-boteco-3d-com-um-robo-que-nao-rouba-e-uma-campanha-pela-cidade) · [jogo de navegador](https://wisechecker.com/pt/jogo-de-truco-online/)
- Dominó: [Jogatina BR](https://apps.apple.com/BR/app/id922516896) · [Jogatina MX](https://apps.apple.com/MX/app/id922516896) · [MegaJogos](https://apps.apple.com/BR/app/id641797733) · [Dominoes Classic, suporte](https://snrgwa-bot.github.io/dominoes-site/support.html)
- Batalha naval: [Critical Play: Papergames Battleship](https://medium.com/game-design-fundamentals/critical-play-battleship-b6c471dc6649) · [Designing BattleTabs](https://battletabs.squarespace.com/blog/2020/11/13/designing-battletabs) · [Making Battleship fun again](https://gamedeveloper.com/design/making-battleship-fun-again)
- Game feel e botões: [Josh Comeau, botão 3D](https://www.joshwcomeau.com/animation/3d-button/) · [web.dev, menu 3D de jogo](https://web.dev/articles/building/a-3d-game-menu-component) · [uiverse (MIT)](https://uiverse.io/buttons) · [itch.io juice](https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects) · [Game Developer juice](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game) · [deck-of-cards](https://github.com/deck-of-cards/deck-of-cards)
- Comparativos de usuários: [chess.com vs Lichess](https://www.chess.com/blog/Scrumptiousty/chess-com-vs-lichess-which-should-you-use) · [fórum Lichess](https://lichess.org/forum/general-chess-discussion/why-you-prefer-lichess-over-chesscom-which-chesscom-features-you-miss-on-lichesscom?page=2) · [toque no Lichess](https://lichess.org/forum/lichess-feedback/problem-when-playing-on-a-touchscreen)
