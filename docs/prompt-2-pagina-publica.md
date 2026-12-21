# CLASSWARS — PROMPT 2: REFAZER A PÁGINA PÚBLICA (ANTES DO LOGIN)

Neste prompt, mexa SOMENTE na página pública `/` (arquivo `src/routes/index.tsx` e os estilos usados só por ela). Não altere `/entrar`, o cadastro, as telas logadas, o banco de dados, os tokens globais de cor e fonte, nem os componentes compartilhados (logotipo, brasões, botões). Se precisar de um componente novo, crie-o só para esta página.

O dono do projeto não gostou da página atual por dois motivos: **ela é comprida demais** e **ainda tem cara de site feito por IA**. Objetivo: uma página **curta (3 blocos + rodapé)**, direta, com cara de cartaz de campeonato escolar e não de "landing page de startup".

---

## 1. O QUE REMOVER DA PÁGINA ATUAL

Remova completamente:

1. **O card de placar inclinado com sombra** ("Confronto entre escolas", "E.E. Exemplo A 128 × Colégio Exemplo B 096"). Card flutuante inclinado com sombra é um clichê de landing page de IA.
2. **A seção "Do cadastro ao pódio / Vista a camisa"** com os três cards numerados 01, 02, 03. Passos numerados em cards são um dos padrões mais reconhecíveis de site gerado por IA.
3. **A seção "O placar não para / Todo dia tem campeão"** com o ranking de exemplo e as abas de temporada. Dados de exemplo na página pública parecem falsos.
4. **A seção "Jogo limpo / Rivalidade no jogo"** com a lista de segurança (o conteúdo dela vai virar uma única linha, ver bloco 3).
5. O subtítulo no cabeçalho "ORGULHO DE ESCOLA. ESPÍRITO DE JOGO." (texto de efeito que não informa nada).
6. A linha "SUA TURMA. SEU TIME. SUA VEZ." abaixo do botão.
7. Qualquer círculo, linha de quadra ou elemento decorativo de fundo que não faça parte dos três blocos abaixo.
8. Qualquer rótulo "EXEMPLO".

## 2. REGRAS VISUAIS DESTA PÁGINA (além das regras globais do projeto)

- Continua tudo valendo: fundo `--bg` preto, texto branco, verde-limão em pouquíssima área, Archivo condensada nos títulos, JetBrains Mono só para números, ícones Phosphor, nada de roxo/azul/gradiente/blur/glow.
- **Nenhum card** nesta página. Nada de caixas com borda e cantos arredondados agrupando conteúdo. Use **tipografia grande, linhas finas de 1px (`--border`) e alinhamento em grade**. Pense em cartaz, tabela de campeonato e escalação de time impressa.
- **Nenhuma animação de entrada** (nada de elementos subindo/aparecendo ao rolar). A única animação permitida é o hover descrito no bloco 2.
- **Nenhum ícone decorativo** ao lado de textos. Ícone só onde é botão (seta do botão, "G" do Google).
- **Alinhamento à esquerda** em tudo no desktop e no celular. Nada centralizado, exceto o rodapé no celular.
- Altura total da página no desktop (1440×900): no máximo **~2,5 telas**. No celular (375×812): no máximo **~4 telas**.
- Espaços para fotos: a página deve funcionar e ficar bonita **sem fotos** agora. Deixe os espaços de imagem preparados (ver seção 4): enquanto o arquivo não existir, o espaço simplesmente não aparece e o layout se ajusta sozinho, sem placeholder cinza e sem imagem quebrada.

---

## 3. A NOVA PÁGINA, BLOCO A BLOCO

### Cabeçalho

- Uma linha só: logotipo ClassWars à esquerda; à direita, link "Entrar" (texto `--text-2`, hover `--text`) e botão primário pequeno "Criar conta" (limão, 36px de altura).
- Sem borda inferior, sem fundo diferente, não fixo (rola junto com a página).
- Padding lateral: 20px no celular, 48px no desktop. Altura: 64px.

### Bloco 1 — Abertura (ocupa exatamente 1 tela no desktop: `min-height: calc(100svh - 64px)`)

Layout de cartaz, alinhado à esquerda e ancorado embaixo (o conteúdo fica na parte de BAIXO do bloco, não no meio):

- Linha pequena no topo do conteúdo, em JetBrains Mono, 12px, `--text-3`, CAIXA ALTA: `TEMPORADA 01 — ABERTA`, com um quadradinho limão de 6px antes (indicador "ao vivo", sem piscar).
- Título enorme em Archivo condensada 900, CAIXA ALTA, branco, line-height 0.88, `letter-spacing: -0.02em`, em três linhas:
  - `SUA ESCOLA`
  - `CONTRA`
  - `TODAS.`
  - Tamanho: `clamp(56px, 13vw, 200px)`. Ele deve ser o elemento dominante da tela, ocupando ~70% da largura no desktop.
  - Remova o itálico serifado da palavra "escola". Tudo na mesma fonte condensada.
  - Apenas o ponto final de "TODAS." em verde-limão.
- Abaixo do título, separada por uma linha horizontal de 1px `--border` com largura total, uma **faixa de rodapé do bloco** em duas colunas (no celular, empilhadas):
  - Coluna esquerda (máx. 420px), texto 17px `--text-2`: `Xadrez, damas, dominó, batalha naval e truco. Cada vitória soma pontos pra você, pra sua turma e pra sua escola.`
  - Coluna direita, alinhada à direita no desktop: botão primário grande "ESCOLHER MINHA ESCOLA →" (56px de altura) e, ao lado (desktop) ou abaixo (celular), o link de texto "Já tenho conta".
- **Espaço de imagem `hero`**: quando existir, a foto ocupa a metade direita do bloco no desktop, por trás do título (o título passa por cima dela), em preto e branco, com `object-fit: cover`, ancorada à direita. Para o título continuar legível, aplique sobre a foto uma camada de cor sólida `--bg` com 35% de opacidade (NÃO use gradiente). No celular, a foto `hero-mobile` aparece no topo do bloco, ocupando 45% da altura, e o título vem abaixo dela.

### Bloco 2 — Os jogos (formato "tabela de campeonato")

- Rótulo pequeno acima, JetBrains Mono 12px `--text-3`: `MODALIDADES — 06`
- Uma **lista em linhas**, não cards. Cada linha ocupa a largura total, separada por linha de 1px `--border` acima e abaixo, altura ~88px no desktop / ~72px no celular. Colunas de cada linha:
  1. Número da modalidade em JetBrains Mono 14px `--text-3` (`01` a `06`).
  2. Nome do jogo em Archivo condensada 900, CAIXA ALTA, `clamp(32px, 5vw, 64px)`, branco.
  3. Descrição curta, 15px `--text-2` (esconder no celular abaixo de 480px):
     - Xadrez — `Regras oficiais. Relógio de 5 minutos.`
     - Damas — `Regras brasileiras. Dama voadora.`
     - Dominó — `Duplo-seis, com compra. Até 50 pontos.`
     - Batalha Naval — `Grade 10×10. Um tiro por vez.`
     - Truco Paulista — `Vira e manilha que muda.`
     - Truco Mineiro — `Manilhas fixas. Zap é o rei.`
  4. À direita, `1×1` em JetBrains Mono 13px `--text-3`.
- **Hover (somente desktop)**: a linha inteira ganha fundo `--surface-1`, o nome do jogo desliza 12px para a direita (180ms) e, se existir a foto daquele jogo (seção 4), ela aparece como uma miniatura 4:5 de 160×200px que segue o cursor dentro da linha. Sem foto, só o fundo e o deslize.
- A lista inteira não é clicável (não leva a lugar nenhum por enquanto). Cursor padrão.

### Bloco 3 — Fechamento + rodapé (um bloco só)

- Faixa de largura total com fundo `--lime` e texto `--on-lime` (preto). Padding vertical generoso (96px desktop / 64px celular).
- Título em Archivo condensada 900, CAIXA ALTA, `clamp(44px, 8vw, 120px)`, line-height 0.9: `A TEMPORADA` / `JÁ COMEÇOU.`
- Abaixo, à esquerda: botão preto (fundo `--bg`, texto branco, 56px) "Continuar com Google" com o "G" oficial colorido do Google. Ao lado, texto 14px preto a 70%: `A partir de 13 anos. Seu nome completo nunca aparece no jogo.`
- **Espaço de imagem `closing`**: quando existir, a foto fica à direita dentro da faixa limão no desktop (40% da largura, altura total da faixa), em preto e branco, sem bordas arredondadas. No celular, não mostrar.
- Logo abaixo da faixa limão, o rodapé em fundo `--bg`, uma linha só no desktop:
  - Esquerda: logotipo pequeno + `© 2026 ClassWars`
  - Centro: `Termos de Uso` · `Privacidade` · `Suporte`
  - Direita: seletor de idioma (o atual)
  - Abaixo, em 12px `--text-3`: `ClassWars não tem vínculo oficial com as escolas listadas.`
  - No celular: tudo empilhado e centralizado.

---

## 4. ESPAÇOS DE IMAGEM (preparar agora, as fotos chegam depois)

Crie um componente `OptionalImage` usado só nesta página:

- Recebe `src`, `alt`, `className` e `sizes`.
- Tenta carregar a imagem; se der erro 404 ou o arquivo não existir, **não renderiza nada** (retorna `null`) e o layout deve continuar correto sem ela.
- Usa `loading="lazy"` (exceto `hero`, que usa `fetchpriority="high"`), `decoding="async"` e `<picture>` com WebP.
- Aplica `filter: grayscale(1) contrast(1.05)` por segurança, para manter tudo em preto e branco.

Caminhos (os arquivos serão adicionados depois na pasta `public/images/landing/`):

| Espaço | Arquivo | Formato |
|---|---|---|
| hero (desktop) | `/images/landing/hero.webp` | 16:9 |
| hero (celular) | `/images/landing/hero-mobile.webp` | 9:16 |
| jogo xadrez | `/images/landing/game-xadrez.webp` | 4:5 |
| jogo damas | `/images/landing/game-damas.webp` | 4:5 |
| jogo dominó | `/images/landing/game-domino.webp` | 4:5 |
| jogo batalha naval | `/images/landing/game-batalha-naval.webp` | 4:5 |
| jogo truco paulista | `/images/landing/game-truco-paulista.webp` | 4:5 |
| jogo truco mineiro | `/images/landing/game-truco-mineiro.webp` | 4:5 |
| fechamento (desktop) | `/images/landing/closing.webp` | 16:9 |

Crie a pasta `public/images/landing/` com um arquivo `.gitkeep`. NÃO coloque nenhuma imagem de exemplo, placeholder, ilustração ou foto de banco de imagens.

---

## 5. TEXTOS

- Todos os textos novos vão para `src/locales/pt-BR.json` e `src/locales/en.json` (inglês com tradução de verdade, não provisória):
  - "SUA ESCOLA / CONTRA / TODAS." → "YOUR SCHOOL / AGAINST / EVERYONE."
  - "A TEMPORADA / JÁ COMEÇOU." → "THE SEASON / HAS STARTED."
  - "ESCOLHER MINHA ESCOLA" → "PICK MY SCHOOL"
  - "Já tenho conta" → "I already have an account"
  - "MODALIDADES" → "GAMES"
  - descrições dos jogos traduzidas de forma natural.
- Remova do arquivo de tradução as chaves das seções removidas.

---

## 6. SEO E DESEMPENHO

- Manter o título da página "ClassWars — Sua escola contra todas" e a descrição.
- A página não pode carregar nenhum dado do Supabase (é estática).
- Nenhum script ou biblioteca nova.
- Pontuação de desempenho alta no celular: a fonte do título pré-carregada, nenhuma imagem acima da dobra além do `hero`.

---

## 7. CHECKLIST (confira antes de terminar)

- [ ] A página tem só: cabeçalho, abertura, lista de jogos, faixa limão + rodapé.
- [ ] Nenhum card com borda arredondada, nenhum card inclinado, nenhuma sombra.
- [ ] Nenhum passo numerado em cards, nenhum ranking de exemplo, nenhum rótulo "EXEMPLO".
- [ ] Título da abertura enorme, alinhado à esquerda, ancorado na parte de baixo da tela, só o ponto final em limão.
- [ ] Lista de jogos em linhas, com hover só no desktop.
- [ ] Sem animações de entrada.
- [ ] Sem fotos ainda, e o layout fica correto mesmo assim (nenhum espaço vazio, nenhuma imagem quebrada).
- [ ] Altura total: ~2,5 telas no desktop e ~4 telas no celular.
- [ ] Testado em 360px, 375px, 768px, 1280px e 1440px de largura.
- [ ] Nenhuma outra página do site foi alterada.
