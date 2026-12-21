# Stockfish 19 (WebAssembly, "lite single-threaded")

Arquivos: `stockfish-19-lite-single.js` e `stockfish-19-lite-single.wasm`.

- Origem: pacote npm `stockfish` 19.0.2 (https://github.com/nmrugg/stockfish.js), pasta `bin/`, sem modificações.
- Motor original: Stockfish (https://github.com/official-stockfish/Stockfish), (c) T. Romstad, M. Costalba,
  J. Kiiski, G. Linscott e colaboradores. Rede neural "lite" por Chris Bao (sscg13).
- Licença: **GNU GPL v3** — texto completo em `Copying.txt` nesta pasta.
- Código-fonte correspondente: https://github.com/nmrugg/stockfish.js/tree/v19.0.2 e
  https://github.com/official-stockfish/Stockfish.

Como é usado no ClassWars: o navegador carrega estes arquivos como um programa separado (Web Worker),
conversando só pelo protocolo UCI (texto). Eles não são misturados ao código do site (não entram no bundle).
O restante do ClassWars não é derivado do Stockfish. Mesmo assim, a revisão jurídica (LGPD/GPL) prevista em
docs/CONTEXTO.md deve confirmar esse entendimento e a página de créditos deve citar o Stockfish com link para o
código-fonte.

Para atualizar: `bun add -d stockfish@<versão>` e copie `node_modules/stockfish/bin/stockfish-*-lite-single.*`
e `Copying.txt` para esta pasta (ajuste `STOCKFISH_URL` em `src/games/xadrez/bot.ts`).
