# Sprint 4 — relatório

**Na main.** Antes de subir para a main, conferi: `tsc` sem erros, os 266 testes passando, build ok e nenhuma chave secreta no código que vai para o navegador.

## O que mudou
- **O jogo cabe na tela.** Testei os 6 jogos contra o computador em 8 tamanhos de tela (5 de computador e 3 de celular), e os 48 casos couberam sem rolar a página; antes eram só 14. No computador, a tela ficou em duas colunas, como no lichess: o tabuleiro à esquerda e os jogadores à direita. O cabeçalho do site some durante a partida.
- **Níveis.** Fácil, Médio e Difícil agora aparecem sempre na página de cada jogo. Antes ficavam escondidos atrás do botão "Contra o computador". Os robôs de truco e dominó já jogavam diferente em cada nível; o problema era só que a escolha não aparecia.
- **Xadrez.**
  - Novo jogo de peças, o "Clube", com um botão para voltar ao antigo.
  - Lance deslizando em 200 ms.
  - Histórico no estilo lichess, com botões para rever os lances.
  - Setas e marcações no tabuleiro.
  - Coordenadas dentro das casas.
  - Aviso de xeque com um anel pulsando.
- **Damas.**
  - Peça nova, desenhada como uma pedra de verdade.
  - O caminho da captura aparece desenhado antes da jogada.
  - Quando a captura é obrigatória, as peças que podem capturar pulsam.
  - Coroação com giro e o selo "DAMA!".
  - Todas as animações ficaram mais rápidas.
- **Truco.**
  - Cartas novas: figuras de duas cabeças, como no baralho tradicional.
  - A distribuição caiu de 2,9 s para 1,2 s.
  - As cartas da mão ficam em leque.
  - Balão "TRUCO!" com a mesa tremendo.
  - Selo "O robô não vê suas cartas".
  - Frases prontas e sinais.
  - Tela própria para a mão de onze.
  - Um cenário para cada nível: escola no fácil, boteco no médio e quadra no difícil.
- **Dominó.**
  - Pedra nova.
  - Chip mostrando o número que encaixa em cada ponta da mesa.
  - Dicas que se podem ligar e desligar.
  - A pedra voa da mão até a mesa e assenta com uma mola.
- **Batalha naval.**
  - Tiro na água: dois anéis.
  - Acerto: estrela e X vermelho. Saiu o fogo laranja.
  - Navio afundado: silhueta com o carimbo "AFUNDOU!".
  - Radar girando.
  - Contador de acertos seguidos.
  - No celular, a sua frota aparece em miniatura.
- **Site inteiro.**
  - Botões em tecla 3D, que afundam ao clicar.
  - Partículas ao clicar.
  - Abas com sublinhado que desliza.
  - Carregamento com blocos (skeleton).
  - Cortina diagonal ao aceitar um desafio.
  - Loops infinitos reduzidos.
  - Respeita a opção de "menos movimento" do sistema.
- **Referências.** O resultado da pesquisa sobre lichess, chess.com e sites de truco está em `docs/referencias/jogos.md`. O catálogo de 41 animações está em `docs/referencias/animacoes.md`.

## O que falta / conferir
- Quase nada foi visto em uma partida de verdade, porque você pediu poucos testes. Jogue e me diga o que achou.
- Em telas muito pequenas (360×640), o truco e a batalha naval encolhem até 62% para caber.
- Truco: falta poder selecionar a carta antes de jogar, as cartas tombarem quando alguém corre e os palitos do placar se desenharem.
- **A migração 0006 continua pendente no Lovable.** Sem ela não funcionam a escola ADMINISTRADOR nem a caixa de entrada do admin. As instruções estão em `docs/lovable/admin.md`.
