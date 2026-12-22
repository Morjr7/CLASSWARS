# Página pública (home e /entrar) — pedidos para o Lovable

O código da nova home já está no repo (src/routes/index.tsx, src/components/landing/{mate-puzzle,mascot,rank-climb,live-ticker,stickers}.tsx, home.css). Falta o que depende do Lovable:

1. **Imagem de compartilhamento (public/og.png, 1200×630):** fundo preto, "SUA ESCOLA CONTRA TODAS." em branco com "CONTRA" num bloco verde-limão (#c8f135) inclinado, um tabuleiro em canto com carimbo "XEQUE-MATE!" verde. Sem roxo, azul, gradiente ou emoji.
2. **Analytics (se o projeto tiver):** registrar eventos `home_puzzle_tentativa`, `home_puzzle_mate` e `home_login_click` (botão do topo e barra fixa do celular) para medir se o desafio aumenta o login.
3. **Login Google:** conferir no painel que o redirect para a raiz continua liberado (o botão não mudou).
