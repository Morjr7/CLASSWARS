# ClassWars — Arquitetura das partidas e regras dos jogos

Versão 0.2 · regras fixadas pela variante mais comum de cada jogo (podem ser ajustadas depois).

---

## 1. A ideia central: não guardamos possibilidades, guardamos regras

O número de partidas possíveis é astronômico (só no xadrez é maior que o número de átomos do universo). Mas nenhum jogo de computador guarda isso. O que guardamos é:

1. **O estado atual** da partida: onde estão as peças, quais cartas cada um tem, de quem é a vez, o placar.
2. **As regras**, escritas como funções:
   - `jogadasValidas(estado, jogador)` → lista as jogadas permitidas AGORA (no máximo algumas dezenas).
   - `aplicarJogada(estado, jogada)` → devolve o novo estado.
   - `fimDeJogo(estado)` → diz se acabou e quem ganhou.

A cada jogada o sistema só olha para a situação atual. Por isso o "número absurdo de possibilidades" nunca é um problema de armazenamento ou de processamento.

---

## 2. Arquitetura comum (vale para os 6 jogos)

### 2.1 Um "motor" por jogo, todos com a mesma interface

Cada jogo é um módulo TypeScript puro (sem interface gráfica, sem banco), com a mesma forma:

```ts
interface MotorDeJogo<Estado, Jogada, Visao> {
  id: 'xadrez' | 'damas' | 'domino' | 'batalha-naval' | 'truco-paulista' | 'truco-mineiro';
  iniciar(semente: string, jogadores: [string, string], opcoes?: object): Estado;
  jogadasValidas(estado: Estado, jogador: 0 | 1): Jogada[];
  aplicarJogada(estado: Estado, jogador: 0 | 1, jogada: Jogada): Estado; // lança erro se inválida
  vezDe(estado: Estado): 0 | 1 | null;
  resultado(estado: Estado): null | { vencedor: 0 | 1 | null; motivo: string; placar?: [number, number] };
  visaoDoJogador(estado: Estado, jogador: 0 | 1): Visao; // o que esse jogador pode ver
}
```

Vantagens:
- O **mesmo código** roda no navegador (para mostrar jogadas possíveis e animar) e no servidor (para validar de verdade).
- A tela, a fila, o relógio, a reconexão, o rating e o ranking são escritos **uma vez** e servem para todos os jogos.
- Cada motor é testado sozinho com testes automáticos (milhares de partidas aleatórias simuladas para garantir que nunca quebra).

### 2.2 O servidor é o juiz (anti-trapaça)

- O estado oficial da partida fica no **servidor** (Supabase), nunca só no navegador.
- O aluno envia apenas "quero fazer a jogada X". Uma **Edge Function** do Supabase carrega o estado, chama `aplicarJogada`, e se a jogada for inválida, recusa.
- Assim ninguém consegue mexer no código do navegador para jogar lance impossível, ver cartas do adversário ou mudar o placar.

### 2.3 Informação escondida (truco, dominó, batalha naval)

- O estado completo (mão do adversário, monte, posição dos navios) fica numa tabela que **o navegador não consegue ler** (RLS bloqueia; só o servidor acessa).
- Cada jogador recebe só a sua `visaoDoJogador`: as próprias cartas, o número de cartas do outro, as cartas já jogadas na mesa.
- Isso impede o truque de "abrir o inspetor do navegador e ver a mão do outro".

### 2.4 Embaralhar e sortear de forma justa

- O embaralhamento é feito no **servidor**, com gerador aleatório criptográfico, usando o algoritmo Fisher–Yates (o padrão para embaralhar sem viés).
- **Sorteio verificável:** no início da partida o servidor publica o "hash" (impressão digital) da semente; no fim revela a semente. Qualquer um pode conferir que as cartas não foram trocadas no meio. Isso responde à reclamação clássica "o jogo está roubado".
- A semente também permite o **dominó espelhado** dos torneios: a mesma semente gera as mesmas mãos, trocadas entre os jogadores na segunda partida.

### 2.5 Tabelas novas (próximo prompt de banco)

- `matches` (já existe) — dados públicos da partida e resultado.
- `match_states` — estado completo e privado, `version` (número da jogada), `turn_deadline`. Só o servidor lê/escreve.
- `match_moves` — histórico de jogadas (para replay, auditoria e detecção de trapaça).
- `match_views` — a visão de cada jogador, atualizada pelo servidor a cada jogada; cada jogador lê só a própria linha (RLS). É essa tabela que o Supabase Realtime transmite.
- `matchmaking_queue` — fila de partidas ranqueadas.

### 2.6 Fluxo de uma partida

1. **Entrar na fila** (ou criar desafio por link). O servidor junta dois jogadores com rating próximo; se ninguém aparece, a faixa de rating vai abrindo a cada 10 s.
2. **Criar partida:** servidor gera a semente, chama `iniciar`, grava `match_states`, gera as duas `match_views`.
3. **Cada jogada:** navegador → Edge Function `fazer-jogada(matchId, versao, jogada)` → valida → grava → atualiza as duas visões → Realtime avisa o adversário (latência típica: 100–300 ms).
   - O campo `versao` evita jogadas duplicadas (clique duplo, internet lenta).
4. **Relógio:** o servidor grava o prazo de cada jogada (`turn_deadline`). O navegador só mostra a contagem. Se o prazo passa, a próxima ação de qualquer um dos lados (ou uma rotina agendada) aplica a regra de tempo esgotado.
5. **Desconexão:** detectada pelo "presence" do Realtime. O adversário vê "reconectando… 0:45". Se não voltar no tempo, perde. Se voltar, recebe a visão atual e continua.
6. **Fim:** servidor grava o resultado, calcula o rating (Elo com fator ajustado pela sorte do jogo e pelas partidas de classificação), XP, medalhas, e libera a revanche.

### 2.7 Computador adversário

- Roda no **navegador** do jogador (custo zero) e usa a mesma `visaoDoJogador` que um humano teria (o bot não "vê" as cartas do aluno).
- As jogadas do bot também passam pelo servidor (para registrar a partida e evitar trapaça no ranking de "contra o computador").
- Xadrez: Stockfish (WebAssembly). Damas: busca minimax com poda alfa-beta. Dominó e truco: MCTS com determinização (simula muitas distribuições possíveis das cartas escondidas) + regras de estratégia. Batalha naval: caçar/mirar e mapa de probabilidade.
- Níveis fácil/médio/difícil = profundidade de busca, tempo de pensamento e uma pitada de erro proposital.

### 2.8 Relógio por jogo

| Jogo | Tempo |
|---|---|
| Xadrez | 5 min para cada + 3 s por lance (modos extras no futuro: 3+2, 10+0) |
| Damas | 5 min para cada + 3 s por lance |
| Dominó | 30 s por jogada |
| Batalha naval | 90 s para posicionar a frota, 20 s por tiro |
| Truco | 30 s por jogada/resposta |

Tempo de reconexão: 60 s (até 2 desconexões por partida; na 3ª, 20 s).

---

## 3. Regras de cada jogo

### 3.1 Xadrez

- Regras oficiais da FIDE: roque, en passant, promoção (escolha da peça), xeque-mate, afogamento (empate), três repetições, regra dos 50 lances, material insuficiente, oferta de empate e desistência.
- Motor: biblioteca **chess.js** (código aberto, licença BSD) para validar lances; estado em FEN + lista de lances em PGN.
- Tempo esgotado: perde, exceto se o adversário não tiver material para dar mate (empate).

### 3.2 Damas (regras brasileiras)

- Tabuleiro 8×8, 12 peças para cada lado, jogando nas casas escuras. Brancas começam (regra oficial); a cor de cada jogador é sorteada.
- Peça comum anda 1 casa na diagonal para frente e **captura para frente e para trás**.
- **Captura é obrigatória.** Havendo mais de uma opção, é obrigatório o lance que captura **o maior número de peças** (lei da maioria).
- Capturas em sequência no mesmo lance; peças capturadas só saem do tabuleiro no fim do lance; não se pode passar duas vezes pela mesma peça.
- Ao chegar à última fileira vira **dama**. Se chegar lá no meio de uma captura e puder continuar capturando como peça comum, continua e não vira dama nesse lance.
- **Dama voadora:** anda quantas casas quiser na diagonal e captura à distância, podendo parar em qualquer casa livre depois da peça capturada (respeitando a obrigação de continuar capturando).
- Empates: repetição de posição 3 vezes; 20 lances seguidos só com damas e sem captura; acordo.
- Estado: 32 casas + de quem é a vez + contadores de empate. Lances válidos gerados por busca das sequências de captura.

### 3.3 Dominó (1×1)

Variante adotada (a mais jogada no Brasil, adaptada para 2 jogadores):

- Jogo duplo-seis: 28 peças.
- Cada jogador recebe 7 peças; as 14 restantes formam o **monte (dormidas)**.
- Primeira mão: começa quem tiver a maior bucha (6-6, depois 5-5...). Se ninguém tiver bucha, a peça mais alta. Nas mãos seguintes, começa quem ganhou a anterior, com qualquer peça.
- Na vez, joga uma peça que encaixe numa das pontas. Se não tiver, **compra do monte** até conseguir jogar; se o monte acabar, **passa**.
- **Batida:** quem fica sem peças vence a mão e soma os pontos das peças que sobraram na mão do adversário.
- **Jogo trancado:** se ninguém consegue jogar, vence quem tiver menos pontos na mão; soma os pontos do adversário (empate na soma: ninguém pontua).
- Partida até **50 pontos** (ranqueada) ou 100 (torneio).
- Informação escondida: mão do adversário e monte. A visão mostra quantas peças ele tem e quantas há no monte.
- Torneio: formato espelhado (2 partidas com a mesma semente, mãos trocadas).

### 3.4 Batalha naval

- Grade 10×10 (colunas A–J, linhas 1–10).
- Frota adotada: porta-aviões (5), encouraçado (4), cruzador (3), submarino (3), destróier (2). Navios na horizontal ou vertical, sem sobrepor; os navios não podem se tocar, nem na diagonal.
- Fase 1: os dois posicionam a frota ao mesmo tempo (botão "posicionar aleatoriamente" disponível).
- Fase 2: tiros alternados. Resposta: água, acerto ou "afundou o [navio]". Um tiro por vez, mesmo acertando (regra clássica).
- Vence quem afundar toda a frota adversária.
- Informação escondida: a frota do adversário só existe no servidor; o navegador recebe apenas o resultado de cada tiro.

### 3.5 Truco Paulista (1×1)

- Baralho de 40 cartas (sem 8, 9, 10 e coringas).
- Ordem das cartas comuns, da mais forte para a mais fraca: 3, 2, A, K, J, Q, 7, 6, 5, 4.
- **Vira:** após distribuir 3 cartas para cada um, uma carta é virada na mesa. As **manilhas** são as quatro cartas do valor seguinte ao da vira (se a vira é 7, manilha é Q; se é 3, manilha é 4).
- Ordem das manilhas por naipe: paus (zap) > copas > espadas > ouros (pica-fumo).
- Uma mão tem até 3 rodadas; ganha a mão quem fizer 2. Regras de empate ("cangou"): empate na 1ª → quem ganhar a 2ª leva; empate na 2ª ou 3ª → quem ganhou a 1ª leva; empate nas três → ninguém pontua.
- Valor da mão: 1 ponto. Pedidos: **truco** (3), **seis** (6), **nove** (9), **doze** (12). O adversário pode aceitar, correr (quem pediu ganha o valor anterior) ou aumentar.
- **Mão de onze:** quem chega a 11 vê as próprias cartas e decide se joga (valendo 3) ou corre (o adversário ganha 1). Ninguém pode pedir truco nessa mão. **Mão de ferro** (11 a 11): jogam no escuro, sem ver as cartas.
- Partida até 12 pontos. Opcional: melhor de 3 partidas nos torneios.
- Embaralhar e distribuir no servidor; jogador vê suas 3 cartas, a vira e as cartas já jogadas. Opção de jogar carta **coberta** ("encoberta") a partir da 2ª rodada, como na regra mais comum.

### 3.6 Truco Mineiro (1×1)

- Baralho de 40 cartas, mesma ordem das comuns: 3, 2, A, K, J, Q, 7, 6, 5, 4.
- **Manilhas fixas, sem vira**, da mais forte para a mais fraca: 4 de paus (zap), 7 de copas (copas/sete-copas), A de espadas (espadilha), 7 de ouros (pica-fumo).
- Mesma estrutura de rodadas e regras de empate do paulista.
- Valor da mão: 2 pontos. Pedidos: truco (4), seis (6), nove (10), doze (12). (Escada mais comum; variações regionais podem virar opção no futuro.)
- **Mão de dez:** quem chega a 10 decide se joga (valendo 4) ou corre (o adversário ganha 2). Sem pedido de truco nessa mão.
- Partida até 12 pontos.
- Implementação: o mesmo motor do truco paulista com uma configuração diferente (manilhas, escada de pontos, mão de 11/10). Duplas (4 jogadores) entram depois sem refazer o motor.

### 3.7 Gestos e blefe no truco

- No truco presencial há sinais e conversa. No ClassWars: botões de "pedir truco", "aceitar", "correr", "aumentar", mais **frases prontas** de provocação saudável ("Vem!", "Tá com medo?", "Desce!"), que fazem parte da graça e já se encaixam no chat de mensagens prontas.

---

## 4. Ordem de construção sugerida

1. Infra comum: tabelas, Edge Function `fazer-jogada`, fila, relógio, reconexão, tela genérica de partida, rating.
2. **Batalha naval** primeiro (regras simples, ótimo para testar informação escondida e fluxo completo).
3. Xadrez (chess.js + Stockfish).
4. Damas.
5. Dominó.
6. Truco paulista e mineiro (mesmo motor).
7. Bots fácil/médio de todos com MCTS; difícil específico por jogo.

Cada motor sai com testes automáticos simulando milhares de partidas aleatórias, para garantir que nenhuma situação rara trava o jogo.
