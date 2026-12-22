# ClassWars — complete context for a new collaborator (ChatGPT)

> Read this whole document before helping. Then, with GitHub connected, read the repository **Morjr7/CLASSWARS** (branch `main`), starting with the files listed in section 14. Everything here describes the project as of December 22, 2026.

---

## 1. Who I am and what ClassWars is

I'm Guilherme, the creator of **ClassWars**. It's a site where students aged 13 and up compete in classic games and score points **for their own school**. The idea is a war between schools: every win adds to the player's personal ranking and to their school's ranking, by city and nationally. Each player is tied to a real Brazilian school, taken from the INEP school registry.

The site is in Portuguese (pt-BR), with an English version. Live address: https://classwars.lovable.app.

### The 6 games
1. **Xadrez** (chess)
2. **Damas** (Brazilian checkers)
3. **Dominó**
4. **Batalha Naval** (battleship)
5. **Truco Paulista**
6. **Truco Mineiro**

Every game can be played against **another person** (online match, invite link or challenge) or **against the computer**, which is practice mode.

- **Chess and checkers** have levels (Fácil / Médio / Difícil).
- **Truco and dominó have NO levels**, on purpose, because they're games of chance. Against the computer they start straight away.

---

## 2. How the project was built (history)

1. **Lovable.** The site started on Lovable, an AI site builder that creates React code and runs the database on Supabase. Lovable also publishes the site. My Lovable credits are short, so today Lovable is used **only** for:
   - database changes (migrations), because Lovable is what has access to the database;
   - publishing the site: in Lovable, **Publish → Update**.
2. **Claude Code on my notebook.** I started working with Claude, an Anthropic AI, on my local computer.
3. **Claude Code in the cloud.** I wanted it to keep working while my notebook was off, so we moved to a cloud session. Claude reads and edits the GitHub repository directly. It merges into `main` **only** code that compiles and passes the tests. Lovable syncs from GitHub.
4. **Agents.** Claude works with several AI "agents" in parallel. Each agent takes care of one part (one game, the layout, animations, research), and Claude then joins everything together and tests it.

### Sprints done so far
- **Sprint 1.** Built the games, the match screen, the admin panel and security. Database migrations 0002 to 0004 were applied through Lovable.
- **Sprint 2.**
  - Redesign of the pieces and the tables.
  - Shuffle and deal animation for dominó and truco.
  - More "human" bots, with varied thinking time, personalities and bluffing. There is no clock when playing chess or checkers against the computer.
  - Synthesized sounds.
  - A new home page with a mate-in-1 chess puzzle and a mascot.
  - The staff school "ADMINISTRADOR" and the admin inbox.
- **Lovable design pass.** Lovable did part of it before its credits ran out:
  - social share image (og.png), icons and manifest;
  - game thumbnails;
  - mascots for empty screens;
  - staff badge.
- **Sprint 3.** Lots of animation and design detail across the whole site.
- **Sprint 4.**
  - Research into Lichess, chess.com and truco sites.
  - The board **fits on the screen without scrolling**, checked in 8 screen sizes: two columns on desktop like Lichess, focus mode during a match.
  - Redesign of all 6 games.
  - A site-wide animation system: 3D-key buttons, particles on click, underline on tabs, skeleton loading, a diagonal curtain transition.
- **Later adjustments.**
  - **Chess board in wood (brown and cream)**, using a texture taken from an image I made. The **CLASSWARS logo sits blurred and tilted in the middle of the board**, behind the pieces.
  - In truco, the whole deck shuffles (2 riffles plus a cut) before dealing, and the card backs carry the logo.
  - Levels were removed from truco and dominó.
  - Page changes got faster.

---

## 3. Visual identity — rules I want followed

**Mandatory. These are my preferences:**
- **Nothing that looks AI-made:**
  - no **purple**, no **blue**;
  - no **gradients**;
  - no glassmorphism (blurred glass);
  - no generic "startup" icons.
- **Black and white dominate.** The default theme is dark: near-black background, white text, gray borders.
- **Lime green** (around `#c6f432`) is the **only accent**, and it's used **sparingly**: the main button, the "your turn" indicator, the W in the logo, highlights.
- **Gold, silver and bronze** only for trophies, podiums and the staff seal.
- **Red** only for errors, suit symbols (hearts and diamonds), check in chess and explosions/hits in battleship.
- **The one exception so far:** the **chess board is wood** (reddish brown with cream), as in my image.
- **Style:** bold, competitive, slightly "esports" and slightly "school" (notebook, ruler, school sports court). Flat illustration with thick black outlines and short solid shadows (a sticker look), not realistic 3D.
- **Fonts:** heavy, condensed sans-serifs for titles (Archivo / Archivo Black). A monospaced font for numbers, the clock and the score.
- **Icons:** Phosphor Icons, not Lucide.
- **Logo:** the word **CLASSWARS** in heavy letters, with the **W in lime green**. On the chess board it appears blurred and tilted by about −17°.
- **Mascot:** an original character, used on empty screens and for celebrations.
- **Original and copyright-free:** don't copy art, characters or screens from other games (chess.com, Megajogos, PlayTruco and so on). Taking them as a **reference** for how things work is fine; copying their images isn't.

---

## 4. Technical stack (summary)

- **Front end:**
  - React 19 with TanStack Start / TanStack Router, file-based routes in `src/routes`;
  - Tailwind CSS v4, design tokens in `src/styles.css`;
  - framer-motion for animation.
- **Tooling:** the `bun` package manager, Vite, `vitest` tests (266 tests passing), TypeScript checked with `tsc`.
- **Backend:** Supabase (Postgres, Auth with Google login, Row Level Security), managed through Lovable Cloud. Migrations live in `supabase/migrations`.
- **Deploy:** nitro builds for Cloudflare, published through Lovable.
- **Translations:** `src/locales/features/<area>.json`, holding `pt-BR` and `en`.
- **Sounds:** synthesized with the Web Audio API (`src/lib/sfx.ts`, `src/lib/sfx-game.ts`, `src/lib/sfx-music.ts`), with no audio files. Volume and music can be switched off.
- **Games:** each one lives in `src/games/<id>/`, with:
  - `core.ts` or `engine`: the rules;
  - `bot.ts`: the computer opponent;
  - `Board.tsx`: the visuals;
  - tests.
  - The shared contract is in `src/games/types.ts`.
- **Security:**
  - no secret key in the code that reaches the browser;
  - RLS on every table;
  - an under-age block;
  - suspension of accounts.

---

## 5. Site pages

- **Public pages:**
  - `/`: home page. A mate-in-1 puzzle, mascot, "Entrar com Google" button and a fixed dock at the bottom after scrolling.
  - `/entrar`: login.
  - `/sobre`, `/faq`, `/termos`, `/privacidade`.
  - `/u/<code>`: public profile.
  - `/desafio/<code>`: challenge link.
- **Pages for logged-in users:**
  - `/inicio`: the logged-in home.
  - `/jogar`: lobby with the 6 games.
  - `/jogar/<game>`: choose the mode.
  - `/jogar/<game>/computador`: match against the bot.
  - `/partida/<id>`: online match.
  - `/ranking`: podium plus player and school rankings.
  - `/perfil`, `/amigos`, `/notificacoes`, `/configuracoes`, `/suporte`.
  - `/cadastro`: onboarding. Choose your school, receive your jersey, celebration.
  - `/admin`: admin panel. Metrics, users and inbox.
- **Match flow:**
  1. A "VS" intro screen between the two players, which can be skipped.
  2. Board in the middle.
  3. Player strips with avatar, school and clock.
  4. A turn bar ("SUA VEZ").
  5. A result panel with win/loss/draw, points earned and a celebration.

---

## 6. State of each game (design)

### Chess
- **Board:** wood board (brown and cream) with the blurred CLASSWARS logo in the middle.
- **Pieces:** a "Clube" set in tournament style, with a button to switch to the "Figurinha" sticker set.
- **Moving:**
  - the piece slides in 200 ms;
  - drag and drop works;
  - legal moves show as dots;
  - capture rings;
  - the last move is highlighted in lime;
  - check is red with a pulsing ring.
- **Analysis:** arrows with right-click, a numbered move history in Lichess style with buttons to step back through it, and coordinates inside the squares.

### Checkers
- **Pieces:** flat-style checkers stones with serrated edges. The king is two stacked stones with a crown.
- **Capture:** the path is drawn before you move. When a capture is mandatory, the pieces that can capture pulse.
- **Promotion:** crowning spins the piece and shows a "DAMA!" seal.

### Dominó
- **Tiles:** ivory tiles with raised pips.
- **Table:** a dark table with a dotted pattern. Each end shows a chip with the number it accepts.
- **Hand:** playable tiles rise and glow. A tips button switches this on and off.
- **Placing a tile:** the tile flies to the table and settles with a spring motion.

### Battleship
- **Shots:**
  - miss: two white rings;
  - hit: a red star and a red X;
  - sunk: a black silhouette with an "AFUNDOU!" stamp.
- **Effects:** a spinning radar and a "2× seguidos" counter for hits in a row.
- **Mobile:** on a phone, your own fleet shows as a miniature.

### Truco Paulista and Truco Mineiro
- **Cards:**
  - court cards drawn as double-headed figures, like the traditional deck;
  - the backs have a black stripe with CLASSWARS in it.
- **Shuffling and dealing:** the full deck shuffles with 2 riffles and a cut, then deals alternately.
- **Hand and table:**
  - the hand is a fan;
  - the "TRUCO!" call is a comic-book speech bubble and the table shakes;
  - response buttons: CORRER · ACEITAR · SEIS!;
  - a "mão de onze" screen;
  - a "O robô não vê suas cartas" seal;
  - ready-made phrases and signals (blinking, eyebrows and so on).
- **Fixed scene:** "mesa do boteco", a flat wooden bar table.
- **Mode:** today **1 vs 1 only**.

---

## 7. What's MISSING / next steps (where help is needed)

1. **Truco for 2 (2 vs 2, in pairs)**, like Megajogos: a partner sitting across from you, a "NÓS × ELES" score, shuffle and deal for 4 seats, and secret signals to your partner. This needs the rules logic rewritten for 4 seats.
2. **Look more like the well-known apps** (Megajogos, Lichess, chess.com, PlayTruco). I believe that if something already exists and people know it, their way is the right way.
3. **Images for the site.** Original art matching the visual identity:
   - card backs and the full card deck;
   - a felt or wood texture for the truco table and the dominó table;
   - a board texture for checkers;
   - illustrations for the 6 games (thumbnails);
   - mascot poses (celebrating, sad, thinking, sleeping);
   - avatars, jerseys and school badges;
   - an image for the home page, social share images and banners;
   - backgrounds for each screen.
   - **Formats:** PNG with a transparent background, or SVG, at high resolution. Tell me where each one goes.
4. **More animation and polish** on buttons, page changes and celebrations, without slowing down navigation.
5. **Database (through Lovable):** **migration 0006 is still NOT applied**. It creates the "ADMINISTRADOR" school and the admin inbox. The ready-made prompt is in `docs/lovable/admin.md`.
6. **Smaller items:**
   - a draw-offer button in chess and checkers;
   - challenging a friend directly from `/amigos`;
   - the battleship ship colors in the light theme;
   - selecting a truco card before playing it;
   - cards falling over when someone runs;
   - the scoreboard matchsticks drawing themselves.

---

## 8. How I'd like you to help

- **Be critical and direct.** If something is ugly or wrong, say so.
- **Everything in Portuguese.** I'm Brazilian. Use simple language and avoid technical jargon when you talk to me.
- **When you make images:**
  - follow section 3 strictly (black/white plus lime, no purple, blue or gradients);
  - deliver them in high resolution with a transparent background when it's an object;
  - suggest the filename and where on the site the image goes;
  - suggest variations.
- **When you suggest code or design:** base it on what's already in the repository (read the files in section 14) and say which file it goes in. Claude will apply it and test it.
- **Don't propose rebuilding the site from scratch.** It's in production and working.
- **Don't spend my Lovable credits** on things that can be done in the code.

---

## 9. Important files in the repository (read these on GitHub)

| File | What it has |
|---|---|
| `docs/CONTEXTO.md` | Original project context |
| `docs/contexto-chatgpt.md` | This document |
| `docs/relatorio-sprint-1.md`, `docs/relatorio-sprint-4.md` | Reports of what was done |
| `docs/referencias/jogos.md` | Research on Lichess, chess.com and truco sites: what to copy |
| `docs/referencias/animacoes.md` | Catalogue of 41 animations, with timings and references |
| `docs/referencias/megajogos-truco.md` | Research on the Megajogos truco and similar apps |
| `docs/prompts-imagens-classwars.md` | Image prompts already written for the project |
| `docs/lovable/*.md` | Prompts sent or still to send to Lovable (admin, home, sounds, screens) |
| `docs/seguranca.md`, `docs/arquitetura-partidas.md` | Security and how matches work |
| `docs/escolas-inep.md` | How the INEP schools come in |
| `src/styles.css` | Colors, fonts, buttons and global animations |
| `src/games/xadrez/boardCss.ts` + `Board.tsx` | Chess board, wood and logo |
| `src/games/truco/CardArt.tsx`, `Shuffle.tsx`, `TrucoBoard.tsx` | Truco cards, shuffle and table |
| `src/games/domino/Tile.tsx`, `Board.tsx` | Dominó |
| `src/games/damas/Board.tsx`, `boardCss.ts` | Checkers |
| `src/games/batalha-naval/Board.tsx`, `ShipArt.tsx` | Battleship |
| `src/components/match/MatchScreen.tsx`, `match.css`, `GameModes.tsx` | Match screen and choosing the mode |
| `src/components/landing/*` and `src/routes/index.tsx` | Home page |
| `src/components/fx/*` | Animation kit (particles, confetti, stamps, 3D buttons, counters) |
| `public/` | Images (icons, og.png, wood textures in `public/boards/`) |

---

## 10. First thing to do

1. Confirm you've read this document and the repository.
2. Tell me in a few lines what you think is most ugly or out of place, compared with Megajogos, Lichess and chess.com.
3. Suggest a list of **images** to create first, in order of impact, and make the first ones following the visual identity.
