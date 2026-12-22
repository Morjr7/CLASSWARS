# Truco: como o Megajogos e os apps parecidos fazem, e o que copiar no ClassWars

> Pesquisa de 22/12/2026 (18:02–18:10 UTC). **Limite:** a App Store, megajogos.com.br, playtruco e pagat.com
> não abrem desta rede (DNS bloqueado). Tudo saiu de **trechos de busca**: descrições da App Store, artigos
> (Buscapé, Guia da Semana, focusgn, Band), regulamento da Federação Paulista de Truco (via UFFS) e GitHub.
> Onde um detalhe de interface **não** foi confirmado em fonte, está marcado como **[padrão do gênero]**, ou seja,
> é como esses apps costumam funcionar e vale conferir abrindo o Megajogos no celular.
> Complementa a §3 de `docs/referencias/jogos.md`, sem repetir o que já está lá.
>
> Regras de cor do ClassWars: **preto e branco dominam, verde-limão (`--cw-lime`) é o destaque, vermelho só
> para naipes e erro, dourado só em troféu. Nada de roxo, azul, degradê ou glassmorphism.**
> Regra do dono: **truco não tem nível de dificuldade.** É jogo de sorte, então não aparece Fácil/Médio/Difícil.

---

## 1. O que as fontes confirmam

- **Truco MegaJogos (GameVelvet):** Paulista e Mineiro; **duplas (2×2) e individual (1×1)**; tutorial guiado e
  treino contra robôs; chat com reações animadas para parceiro e oponentes; baralho espanhol ou francês; mesas e
  cartas temáticas; ranking e torneios ([App Store](https://apps.apple.com/BR/app/id641801046)).
- **Truco Blyts:** aceitar ou recusar o truco por **botões**, balões de fala nos oponentes, modos 2×2 e 3×3,
  torneios privados e um "tour" por regiões ([Blyts](https://en.blyts.com/truco), [App Store](https://apps.apple.com/app/id732850167)).
- **Truco Arena:** **sinais das cartas para o parceiro** e frases que só ele ouve ([App Store](https://apps.apple.com/us/app/-/id1578919784)).
- **Truco Brasil:** Paulista ("Manilha Nova") ou Mineiro ("Manilha Velha"), frases prontas e emojis, 2 ou 4
  jogadores ([App Store](https://apps.apple.com/app/id1123052458)).
- **ZingPlay:** "sinais secretos" para o parceiro ([App Store](https://apps.apple.com/BR/app/id1594138003)).
- **PlayTruco:** web, Paulista e Mineiro, ranking e "sinais que simulam a mesa real", com chat. A fonte é uma
  matéria paga ([Band](https://www.band.com.br/band-vale/noticias/truco-online-como-jogar-na-playtruco-a-melhor-plataforma-do-brasil-202512171024)).
- **Truco Gaudério (gaúcho):** usa baralho espanhol, os pontos são "tentos" (originalmente sementes) e vence quem
  chega a 12. Os apps achados para ele são só **marcadores de placar**, sem mesa de jogo
  ([Contador Truco Gaudério](https://appgoblin.info/apps/com.vinifdb.tcheplacar/keywords/discovery)).
- **Regras que mudam a interface** (regulamento FPT via [UFFS](https://site-antigo-2025.uffs.edu.br/pastas-ocultas/bd/pro-reitoria-de-assuntos-estudantis/arquivos/regulamento-truco-paulista/@@download/file), [Buscapé](https://www.buscape.com.br/baralho/conteudo/como-jogar-truco)):
  - **Mão de onze:** quem tem 11 vê as próprias cartas e as do parceiro e escolhe **Jogar** (vale 3) ou
    **Correr** (o adversário ganha 1). Nessa mão **não se pode pedir truco**. Se pedir, o adversário ganha 3.
  - **Mão de ferro:** as duas duplas com 11, então todos jogam **com as cartas fechadas**, às cegas.
  - **Paulista:** a vira define a manilha (a carta seguinte à vira). **Mineiro:** as manilhas são fixas
    (4♣ Zap · 7♥ Copilha · A♠ Espadilha · 7♦ Pica-fumo).
- **Sinais clássicos** (não há padrão oficial, cada dupla combina os seus) ([focusgn](https://focusgn.com/brasil/sinais-do-truco)):
  Zap = piscar um olho · Copilha = levantar a sobrancelha · Espadilha = língua na bochecha ·
  Pica-fumo = ponta da língua · "pede truco" = passar o dedo no pescoço.
- **Carta coberta (esconder):** a carta vai virada para baixo e não vale nada. Não é permitido na primeira rodada
  da mão ([Super Trukas 64](https://vyctor-huggo.itch.io/super-trukas-64), um jogo independente).

---

## 2. Como o ClassWars está hoje (lido no código)

- `src/games/truco/Shuffle.tsx` já faz **2 riffles, 1 corte e distribui 3 cartas alternadas** (~1,6s; um toque pula).
- `src/games/truco/core.ts` tem **só 2 lugares** (`Seat = 0 | 1`), ou seja, **não existe 2×2**.
- `TableBadges` em `TrucoExtras.tsx` ainda recebe `level: BotLevel`. Pela regra do dono, isso tem que sair da
  mesa e da tela de início do truco.

---

## 3. O que copiar, em ordem de prioridade

### 3.1 Tela de início do truco (antes da mesa)

1. **Uma tela, 3 decisões grandes**, sem acordeão:
   - **Variante:** `Paulista` | `Mineiro` (dois botões-pílula. O ativo fica preto com texto limão.)
   - **Modo:** `1 contra 1` | `Duplas 2×2` (ícone de 2 ou 4 cadeiras, desenhado em linha branca.)
   - **Adversário:** `Robô` | `Amigo (link)` | `Online`.
   - **Sem nível.** No lugar do seletor de nível, mostre uma linha só: "Truco é sorte e blefe, sem nível."
2. Botão principal **"Sentar na mesa"** (fundo limão, texto preto, 56px de altura, largura total no celular).
3. A tela abre em **menos de 100ms**: nada de carregar a mesa antes do clique (o dono reclamou que a navegação
   "demora 1 ano"). Pré-carregue a arte das cartas em `requestIdleCallback` enquanto a pessoa escolhe.
4. **[padrão do gênero]** Mostrar a última escolha já marcada (salvar em `localStorage`). Quem volta joga em 1 toque.

### 3.2 Mesa 2×2 (duplas) — o que falta de verdade

5. **Parceiro sempre de frente**: você embaixo, parceiro em cima, adversários à esquerda e à direita. É assim na
   mesa real e em todos os apps ([Buscapé](https://www.buscape.com.br/baralho/conteudo/como-jogar-truco)).
6. A ordem de jogo é **anti-horária** a partir de quem está depois do "pé". **[padrão do gênero]** Destaque de quem
   joga: anel limão de 2px no avatar e uma barra de tempo fina embaixo dele.
7. **Placar "NÓS × ELES"** (nunca "Jogador 1 × 2"). No 1×1 fica "VOCÊ × ROBÔ" ou o apelido.
8. As cartas do parceiro ficam **fechadas** (verso), menos na **mão de onze**, em que se abrem por 3s na tela de decisão.
9. Implementação: `Seat = 0|1|2|3`; o time é `seat % 2`. Robô parceiro e robôs adversários usam o mesmo bot
   (sem nível). Comece só com robôs e deixe o 2×2 online para depois.

### 3.3 Embaralhar, cortar e distribuir (o que já existe e o que melhorar)

10. **Quem embaralha** é o "pé" da mão (a mão anterior passa para o próximo, no sentido anti-horário). Mostre um
    rótulo pequeno: "Fulano embaralha".
11. **O corte é feito por quem está à esquerda do pé.** **[padrão do gênero]** Em apps com humano cortando aparece
    um aviso "Cortar" com a pilha dividida em 2 e um toque escolhe onde cortar. No robô, o corte é automático
    (200ms, já existe).
12. **Distribuir em sentido anti-horário, 1 carta por vez, 3 voltas** (já existe para 2 jogadores, é só estender
    para 4 lugares). Mantenha **90ms entre cartas e 260ms de voo** e **um toque pula** a animação.
13. **A vira**: depois da distribuição, a carta de cima do monte **gira no lugar** (rotateY 180°→0, 300ms) e fica
    meio enfiada embaixo do monte. Abaixo dela, um texto pequeno: "Manilha: 5". No Mineiro **não tem vira**:
    mostre um chip fixo "Manilhas: Zap · Copilha · Espadilha · Pica-fumo".
14. **Verso das cartas com a logo do ClassWars**: fundo preto, moldura branca de 2px, logo branca no centro e
    uma trama fina em losango (padrão SVG a 6–8% de opacidade, não degradê). No monte de embaralhar, a logo aparece
    **desfocada e grande atrás do maço** (`filter: blur(6px)`, `opacity: .12`), como o dono pediu para o tabuleiro.

### 3.4 Botões de aposta

15. **Só aparece o botão que vale agora** (padrão confirmado em jogos de navegador, ver `jogos.md` §3):
    - Na sua vez, sem aposta pendente: **`TRUCO`** (ou `SEIS`/`NOVE`/`DOZE` quando já subiu) e **`Esconder`**
      (carta coberta, desativado na 1ª rodada).
    - Quando pedem para você: **`Aceitar`** · **`Correr`** · **`Pedir SEIS`** (ou o próximo degrau).
    - **Mão de onze:** **`Jogar`** · **`Correr`**, sem botão de truco.
16. **Escada de valores:** Paulista 1 → 3 (Truco) → 6 (Seis) → 9 (Nove) → 12 (Doze). Mineiro 2 → 4 → 6 → 10 → 12.
    O botão sempre mostra o **valor em número** embaixo do nome ("SEIS · vale 6").
17. **Quem pode subir:** só o time que **recebeu** o último pedido. No 2×2, **qualquer um da dupla** pode aceitar
    ou correr (o primeiro que responde vale). **[padrão do gênero]**
18. **Visual:** `TRUCO` com fundo limão e texto preto em caixa-alta, 64px de altura e um tremor de 2px por 120ms
    ao aparecer. `Correr` com fundo branco e texto preto. `Aceitar` preto com borda limão. Use vermelho **só** no
    contador de tempo acabando.
19. **O grito**: quando alguém pede, aparece um balão grande "TRUCO!" saindo do avatar de quem pediu (escala
    0.6→1.1→1, 400ms), um som curto e o fundo da mesa escurece 20%. **Seis, Nove e Doze** usam o mesmo balão,
    cada degrau 10% maior. Isso já existe (`shout` no `TrucoBoard.tsx`), então é só estender para 4 lugares.

### 3.5 Placar e tentos

20. **Placar fixo no canto superior esquerdo:** "NÓS 7 × 4 ELES" e, embaixo, **tentos como palitos** em grupos de
    5 (o 5º risca os 4). Cada ponto desenha um palito em 200ms.
21. **Rodadas da mão:** 3 bolinhas. Limão se você ganhou, branca vazia se perdeu e um traço se empatou ("cangou").
22. **Valor da mão atual** ao lado: "Vale 3". Ele pulsa uma vez quando sobe.
23. **Mão de onze e mão de ferro** ganham uma faixa no topo: "MÃO DE ONZE: olhe as cartas e decida" e
    "MÃO DE FERRO: todos jogam às cegas" (fundo branco, texto preto). Na mão de ferro, as 3 cartas da mão
    ficam de verso e você toca uma sem saber qual é.
24. **Fim da partida (12 pontos):** tela com "Revanche" (limão) e "Trocar modo" (branco). Sem "Subir de nível".

### 3.6 Sinais e comunicação

25. **Botão "Sinal"** (só no 2×2, só o parceiro vê): abre 6 ícones P&B desenhados em linha. Piscar = Zap,
    Sobrancelha = Copilha, Bochecha = Espadilha, Língua = Pica-fumo, Ombro = "sem manilha" e Pescoço = "pede truco".
    O avatar do parceiro mostra o gesto por 1,2s. O robô parceiro **manda sinais verdadeiros** e o robô adversário
    **pode ver um sinal com 15% de chance** (é assim na mesa real e deixa o jogo mais divertido).
26. **Sem chat livre** (o público é 13+ e as avaliações dos apps reclamam de assédio no chat). Use só
    **frases prontas** ("Vem pro truco!", "Tô fraco", "Boa, parceiro!", "Cadê a coragem?") em balões que somem
    em 2s, mais 4 emojis.

### 3.7 Sons (curtos, menos de 250ms, com botão de mudo visível na mesa)

27. Embaralhar (riffle de papel), cada carta saindo, a vira girando, a carta batendo na mesa, "TRUCO!" (voz ou
    bumbo curto), aceitar (clique seco), correr (assobio descendo), ponto ganho (palito riscando) e vitória.
    O `useGameSounds.ts` já tem a base. Faltam o riffle, a vira e o palito.

### 3.8 Detalhes que dão sensação de app pronto

28. **A carta jogada vai até o centro com uma rotação aleatória de ±6°** (fica com cara de mesa real) e a carta
    que vence a rodada sobe 4px e ganha um contorno limão.
29. **Arrastar ou tocar para jogar**: tocar uma carta a levanta 12px; tocar de novo, ou arrastar para cima, joga.
    Assim ninguém joga sem querer.
30. **Tempo por jogada** (online): 15s com uma barra fina que fica vermelha nos últimos 5s. Contra o robô, não há tempo.
31. **Robô "pensando"**: de 600 a 1200ms aleatórios antes de jogar, com 3 pontinhos no avatar (já existe `ThinkingDots`).
32. **Tudo com `prefers-reduced-motion`**: sem tremor e sem voo; as cartas só aparecem.

---

## 4. Lista de tarefas para o código (resumo)

| # | Tarefa | Arquivo provável |
|---|--------|------------------|
| 1 | Tirar o nível do truco (UI, `TableBadges`, tela de início) | `src/games/truco/TrucoExtras.tsx`, `GameModes.tsx` |
| 2 | Tela de início: Variante, Modo 1×1/2×2 e Adversário | página do jogo / `GameModes.tsx` |
| 3 | Motor 2×2: `Seat` 0–3, time = `seat % 2` e ordem anti-horária | `src/games/truco/core.ts` |
| 4 | Embaralhar e distribuir para 4 lugares, com rótulo "X embaralha / Y corta" | `src/games/truco/Shuffle.tsx` |
| 5 | Verso com a logo e logo desfocada atrás do maço | `src/games/truco/CardArt.tsx` |
| 6 | Botões dinâmicos e Esconder (bloqueado na 1ª rodada) | `src/games/truco/TrucoBoard.tsx` |
| 7 | Mão de onze (abre as cartas do parceiro) e mão de ferro (às cegas) | `core.ts` + `TrucoBoard.tsx` |
| 8 | Placar NÓS × ELES com palitos | `TrucoExtras.tsx` |
| 9 | Sinais e frases prontas no 2×2 | `TrucoExtras.tsx`, `phrases.ts` |
| 10 | Sons de riffle, vira e palito | `useGameSounds.ts` |

## 5. Fontes

- [Truco MegaJogos, App Store](https://apps.apple.com/BR/app/id641801046) · [MegaJogos, App Store](https://apps.apple.com/BR/app/id570050950)
- [Truco Blyts](https://en.blyts.com/truco) · [Truco Blyts, App Store](https://apps.apple.com/app/id732850167)
- [Truco Arena](https://apps.apple.com/us/app/-/id1578919784) · [Truco Brasil](https://apps.apple.com/app/id1123052458) · [ZingPlay](https://apps.apple.com/BR/app/id1594138003)
- [PlayTruco na Band (publi)](https://www.band.com.br/band-vale/noticias/truco-online-como-jogar-na-playtruco-a-melhor-plataforma-do-brasil-202512171024)
- [Regulamento Truco Paulista (UFFS/FPT)](https://site-antigo-2025.uffs.edu.br/pastas-ocultas/bd/pro-reitoria-de-assuntos-estudantis/arquivos/regulamento-truco-paulista/@@download/file) · [Buscapé: como jogar truco](https://www.buscape.com.br/baralho/conteudo/como-jogar-truco) · [focusgn: sinais](https://focusgn.com/brasil/sinais-do-truco) · [focusgn: truco mineiro](https://focusgn.com/brasil/como-jogar-truco-mineiro)
- [Super Trukas 64 (carta coberta)](https://vyctor-huggo.itch.io/super-trukas-64) · [Pagat: Brazilian Truco](https://www.pagat.com/put/truco_br.html) (só pelo trecho da busca)
- [gcb/jstruco (GitHub, regras SP)](https://github.com/gcb/jstruco) · [@kakegurui/shuffle (riffle, corte e distribuição)](https://www.npmjs.com/package/%40kakegurui%2Fshuffle)
