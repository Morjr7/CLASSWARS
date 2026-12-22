# ClassWars: a complete brief for an image generator (interface concept)

> Read the whole document before generating anything. The goal is **interface mockups** (app screens) for ClassWars, plus visual pieces that fit inside those screens. Every rule in section 3 must be followed in every image.

---

## 1. What ClassWars is (the idea)

ClassWars is a **competitive gaming site and app for Brazilian students aged 13 and up**. Each player represents **their own real school**. Every match won adds points to the player's personal ranking **and** to their school's ranking, by city and nationwide. It's a **war between schools**: the student plays for the honor of their school, the way a sports team does in an inter-school tournament.

The games are classics that everyone knows:
1. **Xadrez** (chess)
2. **Damas** (checkers)
3. **Dominó** (dominoes)
4. **Batalha Naval** (battleship)
5. **Truco Paulista**
6. **Truco Mineiro**

You can play against **another person** online (by invite link or challenge) or **against the computer**, which is practice mode. The feel should be: **school championship + esports + classic games in a Brazilian bar**. Competitive, young, energetic, but clean and easy to read.

All text in the interface is in **Brazilian Portuguese**.

---

## 2. Who uses it

- Students aged 13 to 18, mostly **on their phones** (vertical screen, around 390×844), but also on computers (1280×720 up to 1920×1080).
- They know Megajogos, Lichess, chess.com, PlayTruco and Clash Royale, and they're used to games with lots of animation and visual feedback.
- They want to show off their school, climb the ranking and taunt friends.

---

## 3. Visual identity (MANDATORY RULES)

### Colors
- **Black dominates.** The default theme is dark: background near black (#0a0a0a / #111), cards in dark gray (#161616 / #1d1d1d), borders in medium gray (#2a2a2a).
- **White** for text and main elements.
- **Lime green (#c6f432)** is the **only accent color**. Use it **sparingly**: the main button, the "SUA VEZ" (your turn) indicator, the W in the logo, the last move highlight, small details. Never paint large areas lime.
- **Gold, silver and bronze** only on trophies, the podium (1st, 2nd and 3rd place) and the staff badge.
- **Red** only for errors, card suits (hearts and diamonds), check in chess and hits in battleship.
- **Wood** (reddish brown with cream) only on the **chess board**.

### Strictly FORBIDDEN
- **Purple** and **blue** of any shade.
- **Gradients** of any kind.
- **Glassmorphism** (frosted, blurred glass), soft neon, and "generic AI startup" glow.
- A realistic, plastic or shiny 3D look.
- Copying art, characters, logos or screens from other games (Megajogos, chess.com, Clash Royale and so on). They can be a reference for **how things work**, never copied.

### Illustration style
- **Flat**, with a **thick black outline** (2 to 3 px) and a **short, solid drop shadow** (offset, no blur). Like a sticker or figurine.
- Light **school** touches as texture: notebook ruled lines, a ruler, a school sports court, sketches in the margin.
- Solid, high-contrast shapes that read well at small sizes.

### Typography
- Titles: a **heavy, condensed** sans-serif (in the style of Archivo Black), uppercase, with tight letter spacing.
- Body text: a clean sans-serif (Archivo).
- Numbers, clock and score: a **monospaced** font.

### Buttons
- **3D keys**: a flat face with a solid black "base" underneath, so the button looks like a keyboard key. When pressed, it sinks in.
- Main button: lime with black text. Secondary button: dark with white text and a gray border. Danger button: dark with red text.
- Rounded corners, medium (10 to 14 px).

### Icons
- In the style of **Phosphor Icons** (bold, simple strokes). Not Lucide or Material.

### Logo
- The word **CLASSWARS** in very heavy letters, with the **"W" in lime green** and the rest in white (on a dark background) or black (on a light background).
- On the chess board, the logo appears **large, tilted at about −17°, blurred and semi-transparent** in the middle, behind the pieces, like a watermark.

### Mascot
- An **original character**: a student with a game jersey, an expressive face, in flat style with a thick outline. Poses: celebrating, sad, thinking, sleeping, pointing.

---

## 4. Screens to imagine (one mockup each)

### 4.1 Home page (public, for people who aren't logged in)
- Top: the CLASSWARS logo and an "Entrar" (Log in) button.
- Hero section: a large title such as **"SUA ESCOLA CONTRA O BRASIL"**, a subtitle, and a large lime **"Entrar com Google"** button.
- Beside it (or below, on a phone), a **mate-in-1 chess puzzle** the visitor can solve on the spot, plus the mascot cheering.
- Sections: "Como funciona" (choose your school → play → climb the ranking), the 6 games in cards with illustrations, the top schools of the week, and FAQ.
- On a phone, after scrolling, a **fixed bar at the bottom** with the "Entrar com Google" button.

### 4.2 Logged-in home ("Início")
- A greeting with the player's name, their school, a **level/XP bar** and a win streak.
- A large card: **"Jogar agora"** (Play now).
- Cards: "Ranking da sua escola" (your school's ranking), "Desafios de amigos" (friend challenges), "Missões do dia" (daily missions).
- A **bottom navigation bar** on the phone: Início, Jogar, Ranking, Amigos, Perfil. The active icon is lime.

### 4.3 Games lobby ("Jogar")
- A grid of 6 large cards, one per game, each with an **illustration** (pieces, cards, ship), the name, and the player's rating in that game.
- On a phone: 2 columns. On a computer: 3 columns.

### 4.4 Choosing the mode (example: Xadrez)
- **"Online"** card: play against someone of your level.
- **"Desafiar amigo"** card (challenge a friend): generates an invite link.
- **"Contra o computador"** card. **Only chess and checkers** show the levels **Fácil / Médio / Difícil**. **Truco and dominoes have NO levels** (they're games of luck) and start straight away.

### 4.5 "VS" intro screen
- Split diagonally: on the left, the player (avatar, name, school, jersey); on the right, the opponent. A large **"VS"** in the middle, with lime impact.
- A "Pular" (Skip) button.

### 4.6 Chess match
- **Board in wood**: reddish-brown squares and cream squares with wood grain, and the **CLASSWARS logo blurred in the middle**.
- Pieces in classic tournament style, white and black, with an outline.
- The last move highlighted in lime. Legal-move dots. In check, the king's square turns red with a ring.
- **On a computer:** the board on the left (taking the full height) and, on the right, a column with the opponent's strip (avatar, name, school, clock), the **"SUA VEZ"** bar in lime, the player's strip, and the **move history** in numbered pairs (1. e4 e5 2. Nf3 …).
- **On a phone:** opponent at the top, board in the middle, player at the bottom.
- A focus mode that hides the site's menu during the match.

### 4.7 Checkers match
- Board with cream and dark gray squares, and flat-style **checkers stones** with a serrated edge (cream and black). The king is two stacked stones with a crown.
- The capture path drawn in lime before the move. A "DAMA!" stamp when a piece is crowned.

### 4.8 Dominoes match
- A dark table with a subtle dotted texture and a dashed seam around the edge.
- **Ivory** tiles with black raised pips and a black center line.
- At each end of the line, a chip with the number that fits.
- The player's hand at the bottom: playable tiles raised with a lime border, the others faded.
- Score "VOCÊ × ADVERSÁRIO" (You × Opponent), "META 50" (target 50), and the pile of remaining tiles.

### 4.9 Battleship match
- Two grids: **"Sua frota"** (your fleet, smaller, with ships drawn in flat style) and **"Tiros"** (shots, large).
- Miss: white rings. Hit: a red star plus a thick red X. Sunk: a black silhouette and an "AFUNDOU!" (SUNK!) stamp.
- A radar sweeping around in lime. An "Inimigo mirando…" (Enemy aiming…) label and a "2× seguidos" (2 in a row) counter.

### 4.10 Truco match (THE MOST IMPORTANT ONE: make several versions)
- A **bar table** in flat wood, with glass rings and a bottle cap (no green felt).
- **Cards**: a Spanish-style or traditional Brazilian deck, with court cards drawn as **two-headed figures** (mirrored), a large corner index, and red suits (hearts and diamonds) and black suits (spades and clubs).
- **Card back**: black with a diagonal stripe that says **CLASSWARS** (W in lime).
- At the top: the opponent (avatar) with 3 face-down cards.
- On the side: the **vira** card face up and the **MANILHA** chip in lime.
- At the top of the screen: the **score with tentos** ("NÓS 00 × 00 ELES", meaning US × THEM, with matchsticks), "Vale 1" (worth 1), and 3 dots for the rounds.
- At the bottom: the player's hand in a **fan** (−8°, 0°, +8°).
- Buttons: a large **"TRUCO!"** key (the main action), "ENCOBRIR" (play face down), and the chat/signals button.
- A small badge: **"O robô não vê suas cartas"** (The robot can't see your cards).
- Scenes that must appear in separate images:
  1. **Shuffling**: the whole deck shuffled with a riffle (the two halves interleaving), a cut, and cards flying to each player.
  2. **Calling truco**: an open hand slamming onto the table next to whoever called, the word **"TRUCO!"** in a curved arc, and the table shaking. Response options: **CORRER · ACEITAR · SEIS!** (run · accept · six!).
  3. **Zap played (the strongest card)**: the **OPPONENT'S screen CRACKS like broken glass**. Radial cracks spread from the card's point of impact, with a white flash and a round **"ZAP!"** stamp (black with a lime border).
  4. **Winning card**: a burst of white and lime sparks.
  5. **Someone ran**: a large round **"CORREU!"** stamp (black with a lime border) with a little running figure.
  6. **Mão de onze** (hand of eleven): a special screen with the cards highlighted and the question "Jogar valendo 3 ou correr?" (Play for 3 or run?).
- Future version: **truco in pairs (2×2)**, with the partner sitting across the table and the score showing NÓS × ELES.

### 4.11 Match result
- A big stamp: **"VITÓRIA!"** (lime), **"DERROTA"** (gray/red) or **"EMPATE"** (white).
- Points earned for you and for your school (+18 pts), an animated counter, confetti in lime and white on a win, and buttons for "Jogar de novo" (Play again) and "Voltar" (Back).

### 4.12 Ranking
- A **podium** with steps: 1st place in the middle and tallest (gold), 2nd (silver), 3rd (bronze), with trophies.
- Tabs: Jogadores (players) / Escolas (schools), Cidade (city) / Brasil.
- A list with position, avatar, name, school, points and a trend arrow (up/down).

### 4.13 Profile
- A large avatar, name, school with its badge, the **school jersey** (customizable), a rating per game, achievements and trophies, and a match history.

### 4.14 Onboarding (first sign-up)
- Choose your school (searching by name and city, from the official registry of Brazilian schools).
- The **jersey drops** onto the screen with confetti and the message "Bem-vindo ao time!" (Welcome to the team!).

### 4.15 Friends, notifications, settings, support
- Friends: a list with online status and a "Desafiar" (Challenge) button.
- Notifications: a bell that rings, with challenges received and ranking changes.
- Settings: sound, music, theme (dark/light), language.
- Support: a form that goes to the admin.

### 4.16 Admin panel
- Cards with numbers (users, matches, schools, cities), the inbox, and a user list with actions (suspend, give the staff badge).
- A gold **staff badge** and the school "ADMINISTRADOR".

### 4.17 Empty and loading states
- The mascot sleeping or thinking, with short text ("Nenhum amigo ainda", meaning No friends yet).
- Loading in **skeleton** blocks (solid blocks, no gradient shine).

---

## 5. Animations (show the key frame in the image)

- 3D buttons that sink when pressed. Particles bursting from a click.
- Pieces sliding, cards flying with a slight rotation, tiles settling with a spring.
- The table shaking on impact (truco, zap, a domino round won, a ship sunk).
- Stamps landing like a rubber stamp (big → normal, tilted).
- Numbers counting up (points, XP).
- A diagonal curtain between screens.

---

## 6. Pieces to generate separately (assets)

1. Icon and logo (CLASSWARS, W in lime), on transparent and dark backgrounds.
2. Illustrations for the 6 games (lobby cards), in a square format.
3. A complete truco deck (40 cards), plus the back with the logo.
4. The bar-table texture for truco and a dark table texture for dominoes (seamless).
5. Checkers stones (cream, black, kings).
6. Flat-style ships for battleship (aircraft carrier, battleship, cruiser, submarine, destroyer).
7. The mascot in 6 poses.
8. School jerseys (templates in black/white plus one accent color).
9. Trophies (gold, silver, bronze) and the staff badge.
10. Stamps: VITÓRIA!, DERROTA, EMPATE, TRUCO!, ZAP!, CORREU!, AFUNDOU!, DAMA!.
11. A cracked-glass effect (transparent PNG) for the zap.
12. A share image (1200×630) and banners.

Formats: **PNG with a transparent background** for objects, high resolution (at least 1024 px), and the phone format (9:19.5) or computer format (16:9) for screens.

---

## 7. Ready-to-use prompt summary (copy and paste)

"Mockup of the interface of a mobile app called **CLASSWARS**: a competitive gaming platform between Brazilian schools for students aged 13 and up. Dark theme in black and white, with **lime green (#c6f432) as the only accent**, used sparingly. Flat style with thick black outlines and solid short shadows, like stickers. 3D-key buttons. Heavy condensed uppercase titles, monospaced numbers. **No purple, no blue, no gradients, no glassmorphism.** All text in Brazilian Portuguese. Show [SCREEN] with [DETAILS FROM SECTION 4]. Clean, readable, energetic, esports-like but school-themed."

Swap [SCREEN] and [DETAILS] for any item in section 4. Start with: 4.10 Truco (calling truco and the cracked zap), 4.6 Chess on the wooden board, 4.3 Lobby and 4.1 Home page.
