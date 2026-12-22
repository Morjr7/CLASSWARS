# Sons do ClassWars (agente "sons")

Tudo é sintetizado com Web Audio (0 KB de arquivos). Nada quebra sem áudio.

## API
- `sfx.play(nome, { delay? })` — `src/lib/sfx.ts`. Nomes novos: `hover`, `promote`, `shuffle`, `shot`,
  `domino-draw`, `domino-shuffle`, `tock`, `medal`, `level-up` (além dos antigos).
- Volume: `getMix()/setMix({ master, ui, game, music })` (0..1, salvo no aparelho).
- Música ambiente: `src/lib/sfx-music.ts` (`music.start/stop`, `setMusicEnabled`). Desligada por padrão.
- Sons de partida: `useGameSounds(gameId, view, seat, result)` já ligado em `MatchScreen.tsx`.

## Onde colocar (para o agente de layout / Lovable)
1. **Cabeçalho do app** (`src/routes/layout.tsx` ou o header global): `<SoundToggle className="ghost" />`
   de `@/components/classwars/sound-toggle`, ao lado do avatar/menu, à direita.
2. **Saguão/início** (página dos jogos): `<MusicToggle />` ao lado do SoundToggle. A música só toca
   enquanto o botão está na tela e o usuário ligou.
3. **Ajustes**: `<SoundMixer />` (volume geral + Interface / Jogo / Música).
4. Opcional: `sfx.play("click")` nos botões principais; `sfx.play("medal")` ao ganhar medalha;
   `sfx.play("level-up")` ao subir de nível; `sfx.play("match-found")` quando o matchmaking acha partida.
