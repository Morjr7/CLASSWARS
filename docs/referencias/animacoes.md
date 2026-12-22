# ClassWars: referências de animação, micro-interação e "game feel"

> Pesquisa feita em 22/12/2026. O código deste documento foi **reescrito do zero** para o ClassWars (nada foi colado das fontes). Os links servem para estudar a ideia, não para copiar.
>
> Stack: React 19 + Tailwind v4 + `framer-motion` (já instalado) + Phosphor Icons.
> Tokens usados (de `src/styles.css`): `--bg`, `--surface-1/2/3`, `--border`, `--text`, `--text-2`, `--lime`, `--lime-press`, `--lime-depth`, `--on-lime`, `--gold`, `--silver`, `--bronze`, `--danger`.

## Regras fixas (valem para tudo abaixo)

- **Cores:** preto e branco dominam, `--lime` é o destaque, `--gold` só em troféu/1º lugar, `--danger` só em erro e naipes vermelhos. Nada de roxo, azul, gradiente decorativo, glassmorphism, neon, glow difuso nem blob.
- **Performance:** anime **só `transform` e `opacity`**. `box-shadow`, `width`, `top/left`, `filter: blur` e `background-position` animados derrubam o FPS no celular. Sombra "dura" se resolve com um elemento por trás que se move via `transform` (ver A1).
- **Acessibilidade:** todo efeito precisa de uma alternativa em `prefers-reduced-motion: reduce`. No framer-motion, use `useReducedMotion()` ou `<MotionConfig reducedMotion="user">` na raiz do app. Com movimento reduzido: sem shake, sem confete, sem loop infinito. Fades curtos podem ficar.
- **Já existe no projeto** (`src/styles.css`): `cw-burst`, `cw-reveal`, `cw-tab-stretch`, `cw-nav-hop`, `cw-wiggle`, `cw-page-in`, `cw-glint`, `cw-podium`, `cw-countdown`. Este catálogo **padroniza e amplia** esses efeitos. Ao implementar, prefira trocar o efeito antigo pelo novo em vez de manter os dois.

---

## 1. Princípios de "game feel" aplicados à interface

Fontes principais:
- "Juice it or lose it", Martin Jonasson & Petri Purho (GDC Europe 2012): https://www.gdcvault.com/play/1016487/Juice-It-or-Lose
- "The art of screenshake", Jan Willem Nijman (Vlambeer, INDIGO 2013), recomendado na lista do Kenney: https://kenney.nl/knowledge-base/learning/must-see-videos-for-indie-developers
- "Math for Game Programmers: Juicing Your Cameras With Math", Squirrel Eiserloh (GDC 2016), que traz o modelo de *trauma* para o shake: https://www.gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing
- Game Maker's Toolkit, "Secrets of Game Feel and Juice": https://www.youtube.com/watch?v=216_5nu4aVQ
- Brad Woods, "Juice" (aplicado à web): https://garden.bradwoods.io/notes/design/juice
- "Juicy UI: why the smallest interactions make the biggest difference", István Mező (Medium)
- Josh W. Comeau, "Building a Magical 3D Button": https://www.joshwcomeau.com/animation/3d-button/
- web.dev, "Building a 3D game menu component": https://web.dev/articles/building/a-3d-game-menu-component

### 1.1 Tabela de tempos e curvas (padrão ClassWars)

Ponha isto em `:root`, no `styles.css`:

```css
:root {
  /* durações */
  --t-press: 80ms;      /* afundar botão */
  --t-hover: 140ms;     /* hover, foco */
  --t-fast: 180ms;      /* saídas, fechar menu */
  --t-base: 260ms;      /* entradas de UI */
  --t-slow: 420ms;      /* modais grandes, troca de tela */
  --t-reward: 700ms;    /* vitória, medalha, carimbo */

  /* curvas */
  --ease-out: cubic-bezier(0.2, 0.8, 0.2, 1);        /* entrada padrão */
  --ease-in: cubic-bezier(0.5, 0, 0.75, 0);          /* saída: some rápido */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);     /* deslocamentos (cortina) */
  --ease-back: cubic-bezier(0.34, 1.56, 0.64, 1);    /* overshoot leve (~10%) */
  --ease-back-strong: cubic-bezier(0.2, 1.8, 0.4, 1);/* overshoot de recompensa */
  --ease-snap: cubic-bezier(0.3, 0.7, 0.4, 1);       /* soltar botão em CSS */
}
```

Molas do framer-motion, para usar em `transition`:

```ts
// src/lib/motion.ts
export const spring = {
  press:   { type: "spring", stiffness: 700, damping: 30, mass: 0.6 }, // afundar: seco, sem quique
  release: { type: "spring", stiffness: 500, damping: 18, mass: 0.7 }, // soltar: 1 quique pequeno
  pop:     { type: "spring", stiffness: 420, damping: 14 },            // badge, número, toast
  layout:  { type: "spring", stiffness: 380, damping: 32 },            // indicador de aba, reordenar lista
  heavy:   { type: "spring", stiffness: 220, damping: 20, mass: 1.2 }, // carimbo, medalha, troféu
  card:    { type: "spring", stiffness: 260, damping: 24 },            // cartas e peças
} as const;

export const ease = {
  out: [0.2, 0.8, 0.2, 1],
  in: [0.5, 0, 0.75, 0],
  inOut: [0.65, 0, 0.35, 1],
  back: [0.34, 1.56, 0.64, 1],
} as const;
```

### 1.2 Os 10 princípios, com números

| # | Princípio | Como aplicar no ClassWars | Números |
|---|---|---|---|
| 1 | **Resposta imediata** | O clique precisa ter feedback visual no **mesmo frame**. A ação de rede vem depois. | `pointerdown` reage em <16ms. O afundar leva 80ms. |
| 2 | **Antecipação** | Antes de um movimento grande (lançar carta, abrir baú, iniciar partida), recue um pouco na direção oposta. | 60 a 100ms recuando (`scale .94` ou `y +4px`) e depois a ação. |
| 3 | **Squash & stretch** | Ao pousar, o objeto achata. Ao saltar, estica. O volume se conserva (`scaleX` sobe quando `scaleY` desce). | Achatar `scaleX 1.12 / scaleY .88` por 90ms e depois a mola `release`. |
| 4 | **Overshoot** | Tudo que *entra* passa um pouco do alvo e volta. Tudo que *sai* não volta. | UI comum: 4 a 8% (`--ease-back`). Recompensa: 15 a 25% (`--ease-back-strong`). |
| 5 | **Saída mais rápida que entrada** | Fechar, esconder e descartar levam cerca de 65% do tempo da entrada. | Entrada 260ms com `ease-out`, saída 180ms com `ease-in`. |
| 6 | **Hit-stop (congelar)** | No impacto (captura no xadrez, tiro que acerta, truco aceito), congele tudo por alguns ms antes da reação. | Golpe leve 50 a 70ms, golpe forte 90 a 120ms. Nunca passe de 150ms. |
| 7 | **Screen shake com decaimento** | Só em eventos fortes (acerto na batalha naval, xeque-mate, "TRUCO!"). Use translação e rotação pequenas, com ruído, decaindo ao quadrado. | Amplitude máx. 6px e 1,5°, 280 a 400ms, `intensidade = trauma²`. |
| 8 | **Camadas de feedback** | Um evento forte junta 3 ou 4 camadas: movimento + partículas + número/rótulo + som (e `navigator.vibrate(15)` no celular). | Escalone em 0 / 40 / 80ms. Não dispare tudo no mesmo frame. |
| 9 | **Cascata (stagger)** | Listas, grades e pódio entram em sequência, não em bloco. | 30 a 45ms por item, com **teto de 8 itens** (os seguintes entram juntos). |
| 10 | **Hierarquia de intensidade** | Quanto mais raro o evento, maior a animação. Clicar num botão vale 1, ganhar partida vale 8, subir de liga vale 10. | Ver tabela 1.3. |

### 1.3 Escala de intensidade (qual animação para qual evento)

| Nível | Evento | Animações |
|---|---|---|
| 1 | Hover, foco, clicar em aba | A1 (press), A10 (sublinhado), C3 (ripple opcional) |
| 2 | Clicar em "Jogar", marcar opção, receber mensagem | A2 (respirando), B3 (toast), A4 (check) |
| 3 | Jogada válida, carta jogada, peça movida | D1 (carta), D5 (peça deslizando), D6 (captura) |
| 4 | Ponto ganho, acerto | C1 (+10), C4 (partículas), C6 (hit-stop) |
| 6 | Vitória na partida, streak | E1 (carimbo), E5 (foguinho), C2 (contador) |
| 8 | Recorde, medalha, 1º lugar | E3 (medalha), E2 (confete), C5 (shake) |
| 10 | Subir de nível ou liga, título de escola | Tudo isso em sequência, com tela cheia (E7) |

---

## 2. Catálogo (41 animações)

Convenção: o CSS usa classes `cw-*`. Os componentes React ficam em `src/components/fx/`. Cada item traz **onde usar**, a **referência** e o **código**.

### Utilitário base (use em tudo)

```css
/* desliga loops e grandes deslocamentos para quem pediu menos movimento */
@media (prefers-reduced-motion: reduce) {
  .cw-motion-safe { animation: none !important; transition-duration: 1ms !important; }
}
```

```tsx
// src/main.tsx (raiz)
import { MotionConfig } from "framer-motion";
<MotionConfig reducedMotion="user">{/* app */}</MotionConfig>
```

---

### A. Botões

#### A1. Botão "tecla 3D" com sombra dura
- **Onde:** botão primário (Jogar, Confirmar, Entrar na fila) e botões secundários em versão escura.
- **Referência:** Josh W. Comeau, 3D button: https://www.joshwcomeau.com/animation/3d-button/. Estilo de botão do Duolingo (borda inferior sólida).
- **Ideia:** a "sombra" é um elemento real atrás do botão, com cor sólida (`--lime-depth`). O que se move é a face (`transform`). Nenhum `box-shadow` é animado.

```html
<button class="cw-key">
  <span class="cw-key__edge" aria-hidden="true"></span>
  <span class="cw-key__face">Jogar agora</span>
</button>
```

```css
.cw-key {
  position: relative; border: 0; padding: 0; background: transparent;
  cursor: pointer; -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.cw-key__edge {
  position: absolute; inset: 0; border-radius: var(--r-md);
  background: var(--lime-depth);
}
.cw-key__face {
  position: relative; display: inline-flex; align-items: center; gap: .5rem;
  padding: .85rem 1.4rem; border-radius: var(--r-md);
  background: var(--lime); color: var(--on-lime);
  font-weight: 800; letter-spacing: .02em; text-transform: uppercase;
  transform: translateY(-5px);
  transition: transform 260ms var(--ease-snap);
  will-change: transform;
}
@media (hover: hover) {
  .cw-key:hover .cw-key__face { transform: translateY(-7px); transition-duration: var(--t-hover); }
}
.cw-key:active .cw-key__face { transform: translateY(-1px); transition: transform var(--t-press) ease-out; }
.cw-key:focus-visible { outline: 3px solid var(--text); outline-offset: 4px; border-radius: var(--r-md); }
.cw-key:disabled .cw-key__face { transform: translateY(-1px); background: var(--surface-3); color: var(--text-2); }
.cw-key:disabled .cw-key__edge { background: var(--border); }

/* variante escura */
.cw-key--dark .cw-key__face { background: var(--surface-2); color: var(--text); border: 2px solid var(--border-strong); }
.cw-key--dark .cw-key__edge { background: var(--bg); border: 2px solid var(--border-strong); }

@media (prefers-reduced-motion: reduce) { .cw-key__face { transition-duration: 1ms !important; } }
```

Versão framer-motion, com mola de soltar:

```tsx
import { motion, useReducedMotion } from "framer-motion";
import { spring } from "@/lib/motion";

export function KeyButton({ children, ...p }: React.ComponentProps<"button">) {
  const reduce = useReducedMotion();
  return (
    <button {...p} className="relative rounded-[var(--r-md)] bg-[var(--lime-depth)] p-0 touch-manipulation">
      <motion.span
        className="relative block rounded-[var(--r-md)] bg-[var(--lime)] px-6 py-3 font-extrabold uppercase text-[var(--on-lime)]"
        initial={false}
        style={{ y: -5 }}
        whileHover={reduce ? undefined : { y: -7 }}
        whileTap={{ y: -1, transition: spring.press }}
        transition={spring.release}
      >
        {children}
      </motion.span>
    </button>
  );
}
```

#### A2. Botão "Jogar" respirando (idle)
- **Onde:** só **um** CTA por tela (Jogar na home, "Procurar partida"). Pare a animação no hover e durante a fila.
- **Referência:** botão "Battle" de Clash Royale e Brawl Stars (pulsa devagar quando a tela está parada). Idle pulse dos Pokémon e dos jogos da Supercell.
- **Ideia:** escala de 1 para 1,035 em 2,4s, e um "anel" chapado (borda, sem blur) que expande e some a cada ciclo.

```css
.cw-breathe { animation: cw-breathe 2.4s var(--ease-in-out) infinite; }
.cw-breathe::after {
  content: ""; position: absolute; inset: -2px; border-radius: inherit;
  border: 2px solid var(--lime); pointer-events: none;
  animation: cw-breathe-ring 2.4s var(--ease-out) infinite;
}
.cw-breathe:hover, .cw-breathe:focus-visible, .cw-breathe[aria-busy="true"] { animation-play-state: paused; }
.cw-breathe:hover::after { animation: none; opacity: 0; }

@keyframes cw-breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.035); }
}
@keyframes cw-breathe-ring {
  0% { transform: scale(1); opacity: .9; }
  70%, 100% { transform: scale(1.18, 1.45); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .cw-breathe, .cw-breathe::after { animation: none; } }
```
> Combine com A1 colocando `.cw-breathe` no `.cw-key` (que precisa de `position: relative`, que ele já tem).

#### A3. Botão com antecipação + lançamento ("Iniciar partida")
- **Onde:** confirmar o início de uma partida, "Aceitar desafio", "Pedir TRUCO".
- **Referência:** princípio de antecipação (Disney, "12 principles of animation") e o "Juice it or lose it".

```tsx
import { motion, useAnimate } from "framer-motion";

export function LaunchButton({ onLaunch, children }: { onLaunch: () => void; children: React.ReactNode }) {
  const [scope, animate] = useAnimate();
  async function go() {
    await animate(scope.current, { scale: 0.92, y: 3 }, { duration: 0.09, ease: "easeOut" });      // antecipa
    await animate(scope.current, { scale: 1.08, y: -4 }, { type: "spring", stiffness: 600, damping: 14 }); // estoura
    animate(scope.current, { scale: 1, y: 0 }, { type: "spring", stiffness: 400, damping: 20 });
    onLaunch();
  }
  return (
    <motion.button ref={scope} onClick={go}
      className="rounded-[var(--r-md)] bg-[var(--lime)] px-6 py-3 font-extrabold text-[var(--on-lime)]">
      {children}
    </motion.button>
  );
}
```

#### A4. Check de confirmação (o ícone vira check)
- **Onde:** "Salvo", "Convite enviado", "Pronto!" no lobby, copiar o código da sala.
- **Referência:** micro-interações de botão de download e envio no Dribbble e no CodePen. SitePoint, "Button micro-interactions": https://www.sitepoint.com/button-micro-interactions/

```tsx
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Check } from "@phosphor-icons/react";

export function CopyButton({ done }: { done: boolean }) {
  return (
    <button className="relative grid size-10 place-items-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--surface-2)]">
      <AnimatePresence mode="popLayout" initial={false}>
        {done ? (
          <motion.span key="ok" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
            <Check weight="bold" color="var(--lime)" size={20} />
          </motion.span>
        ) : (
          <motion.span key="copy" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.14 }}>
            <Copy weight="bold" size={20} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
```

#### A5. Ripple chapado (só no toque)
- **Onde:** itens de lista tocáveis (escolher escola, escolher jogo), botões fantasma. **Não** use no A1, que já tem afundar.
- **Referência:** Material ripple, reinterpretado sem blur e com cor sólida em baixa opacidade. CSS-Tricks, "How to recreate the ripple effect of Material Design buttons".

```tsx
export function useRipple() {
  return (e: React.PointerEvent<HTMLElement>) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 2;
    const s = document.createElement("span");
    s.className = "cw-ripple";
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    el.appendChild(s);
    s.addEventListener("animationend", () => s.remove());
  };
}
```
```css
.cw-ripple-host { position: relative; overflow: hidden; }
.cw-ripple {
  position: absolute; border-radius: 50%; pointer-events: none;
  background: var(--text); opacity: .14; transform: scale(0);
  animation: cw-ripple 420ms var(--ease-out) forwards;
}
@keyframes cw-ripple { to { transform: scale(1); opacity: 0; } }
```

#### A6. Ícone que reage ao hover (cada ícone tem "personalidade")
- **Onde:** botões de ícone da navbar e das ações dos jogos (Phosphor). Sino balança, troféu pula, engrenagem gira 90°, seta avança.
- **Referência:** animações de ícone por hover da coleção `ibelick/motion-primitives` (https://github.com/ibelick/motion-primitives) e da lucide-animated. Hover.css, efeitos "Buzz" e "Wobble": https://github.com/IanLunn/Hover

```css
@media (hover: hover) {
  .cw-ico-bell:hover svg   { animation: cw-ring 560ms var(--ease-out); transform-origin: 50% 10%; }
  .cw-ico-trophy:hover svg { animation: cw-hop 420ms var(--ease-back); }
  .cw-ico-gear:hover svg   { transform: rotate(90deg); transition: transform 360ms var(--ease-back); }
  .cw-ico-arrow:hover svg  { transform: translateX(4px); transition: transform 180ms var(--ease-out); }
}
@keyframes cw-ring {
  0%,100% { transform: rotate(0) } 15% { transform: rotate(14deg) } 30% { transform: rotate(-12deg) }
  45% { transform: rotate(8deg) } 60% { transform: rotate(-5deg) } 75% { transform: rotate(2deg) }
}
@keyframes cw-hop {
  0%,100% { transform: translateY(0) scale(1) } 30% { transform: translateY(-5px) scale(1.06, .94) }
  60% { transform: translateY(0) scale(1.08, .92) } 80% { transform: scale(.98, 1.02) }
}
```

#### A7. Botão "segurar para confirmar" (hold-to-confirm)
- **Onde:** ações destrutivas ou decisivas: "Desistir da partida", "Correr" no truco, "Sair da escola".
- **Referência:** padrão de jogos de console (Destiny, Overwatch), em que você segura para confirmar.
- **Ideia:** uma barra de preenchimento com `scaleX` de 0 a 1 em 900ms enquanto o botão está pressionado. Soltar antes faz a barra voltar.

```tsx
import { motion, useAnimate } from "framer-motion";

export function HoldButton({ onConfirm, label }: { onConfirm: () => void; label: string }) {
  const [scope, animate] = useAnimate();
  const start = () =>
    animate(".fill", { scaleX: 1 }, { duration: 0.9, ease: "linear" }).then(() => {
      navigator.vibrate?.(20); onConfirm();
    });
  const cancel = () => animate(".fill", { scaleX: 0 }, { duration: 0.2, ease: "easeOut" });
  return (
    <button ref={scope} onPointerDown={start} onPointerUp={cancel} onPointerLeave={cancel}
      className="relative overflow-hidden rounded-[var(--r-md)] border-2 border-[var(--danger)] px-5 py-3 font-bold text-[var(--text)]">
      <motion.span className="fill absolute inset-0 origin-left bg-[var(--danger)]" initial={{ scaleX: 0 }} />
      <span className="relative">{label}</span>
    </button>
  );
}
```
> Acessibilidade: para teclado, Enter/Espaço segurados chamam `start`/`cancel`, ou ofereça um diálogo de confirmação comum.

---

### B. Navegação, abas e transições

#### B1. Sublinhado deslizante das abas (indicador compartilhado)
- **Onde:** abas de Ranking (Escola / Turma / Geral), filtros de jogo, abas do perfil. Substitui o `cw-tab-stretch`.
- **Referência:** `layoutId` do framer-motion (docs: https://motion.dev/docs/react-layout-animations). Abas do Vercel e do Linear.
- **Ideia:** o indicador "estica" na direção do movimento (é a própria mola de layout com damping baixo).

```tsx
import { motion, LayoutGroup } from "framer-motion";

export function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <LayoutGroup id="tabs">
      <div role="tablist" className="relative flex gap-1 border-b border-[var(--border)]">
        {tabs.map((t) => (
          <button key={t} role="tab" aria-selected={t === value} onClick={() => onChange(t)}
            className={`relative px-4 py-3 font-bold transition-colors duration-150 ${t === value ? "text-[var(--text)]" : "text-[var(--text-2)] hover:text-[var(--text)]"}`}>
            {t}
            {t === value && (
              <motion.span layoutId="tab-underline"
                className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-[var(--lime)]"
                transition={{ type: "spring", stiffness: 380, damping: 30 }} />
            )}
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}
```

#### B2. Pílula de aba que "salta" (segmented control)
- **Onde:** seletor de dificuldade (Fácil / Médio / Difícil) no xadrez, truco e dominó, e seletor de modo (Rápida / Ranqueada).
- **Referência:** segmented control do iOS. Seletor de modo do Duolingo e do Gartic.

```tsx
<div className="relative grid grid-cols-3 rounded-full border border-[var(--border)] bg-[var(--surface-1)] p-1">
  {levels.map((l) => (
    <button key={l} onClick={() => set(l)} className="relative z-10 py-2 text-sm font-extrabold uppercase">
      {l === value && (
        <motion.span layoutId="seg-pill" className="absolute inset-0 -z-10 rounded-full bg-[var(--lime)]"
          transition={{ type: "spring", stiffness: 500, damping: 34 }} />
      )}
      <span className={l === value ? "text-[var(--on-lime)]" : "text-[var(--text-2)]"}>{l}</span>
    </button>
  ))}
</div>
```

#### B3. Transição de página em cortina diagonal
- **Onde:** entrar numa partida (lobby para tabuleiro), sair de uma partida, abrir o resultado. **Não** use em toda navegação: nas comuns, mantenha o `cw-page-in`.
- **Referência:** transições de "wipe" de Brawl Stars e Clash Royale ao entrar em batalha. Codrops, "Page transitions": https://tympanus.net/codrops/tag/page-transition/
- **Ideia:** duas faixas chapadas (preta com borda lime e lime) atravessam a tela inclinadas em −12°. A tela troca no meio do caminho.

```tsx
import { motion } from "framer-motion";

export function DiagonalWipe({ onCovered }: { onCovered: () => void }) {
  const common = "fixed inset-[-20%] z-[100] origin-left pointer-events-none";
  return (
    <>
      <motion.div className={`${common} bg-[var(--lime)]`} style={{ skewX: -12 }}
        initial={{ x: "-120%" }} animate={{ x: ["-120%", "0%", "120%"] }}
        transition={{ duration: 0.75, times: [0, 0.45, 1], ease: [0.65, 0, 0.35, 1] }} />
      <motion.div className={`${common} bg-[var(--bg)] border-l-8 border-[var(--lime)]`} style={{ skewX: -12 }}
        initial={{ x: "-120%" }} animate={{ x: ["-120%", "0%", "120%"] }}
        transition={{ duration: 0.75, delay: 0.06, times: [0, 0.45, 1], ease: [0.65, 0, 0.35, 1] }}
        onUpdate={(l) => { /* troque a rota quando x ≈ 0 */ }}
        onAnimationComplete={onCovered} />
    </>
  );
}
```
> Forma mais simples: dispare `navigate()` com `setTimeout(…, 340)`, no momento em que a faixa preta cobre a tela.
> Com movimento reduzido: troque por um fade preto de 150ms.

#### B4. Entrada VS (dois lados batendo)
- **Onde:** começo de partida, com "Escola A VS Escola B" ou "Jogador VS Jogador".
- **Referência:** tela de versus de Street Fighter, Brawl Stars e Stumble Guys.

```tsx
<div className="grid grid-cols-[1fr_auto_1fr] items-center overflow-hidden">
  <motion.div initial={{ x: "-110%" }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>{a}</motion.div>
  <motion.span className="text-6xl font-black italic text-[var(--lime)]"
    initial={{ scale: 3, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -6 }}
    transition={{ delay: 0.28, type: "spring", stiffness: 500, damping: 13 }}>VS</motion.span>
  <motion.div initial={{ x: "110%" }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>{b}</motion.div>
</div>
```
> Faça o shake (C5) com trauma 0,35 no instante em que o "VS" pousa (cerca de 380ms).

#### B5. Entrada em cascata (stagger)
- **Onde:** lista de jogos, cards do lobby, linhas do ranking, conquistas.
- **Referência:** `staggerChildren` (motion.dev). Animate.css, `fadeInUp`: https://github.com/animate-css/animate.css

```tsx
const list = { show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } } };
const item = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 420, damping: 30 } },
};
<motion.ul variants={list} initial="hidden" animate="show">
  {rows.map((r, i) => (
    <motion.li key={r.id} variants={i < 8 ? item : undefined}>{/* … */}</motion.li>
  ))}
</motion.ul>
```
Versão CSS (sem JS), aproveitando o `--reveal-delay` que o projeto já usa:
```css
.cw-stagger > * { animation: cw-rise 360ms var(--ease-out) both; }
.cw-stagger > *:nth-child(n) { animation-delay: calc(min(var(--i, 0), 8) * 40ms); }
@keyframes cw-rise { from { opacity: 0; transform: translateY(14px) scale(.98); } }
```
(`style={{ "--i": index }}` em cada filho.)

#### B6. Navbar inferior com "hop" do ícone ativo
- **Onde:** barra inferior no celular. Padroniza o `cw-nav-hop-mobile` que já existe.
- **Referência:** tab bar do Duolingo (o ícone dá um pulo e "assenta").

```css
.cw-nav-item[aria-current="page"] svg { animation: cw-nav-hop2 520ms var(--ease-out) both; }
@keyframes cw-nav-hop2 {
  0%   { transform: translateY(0) scale(1); }
  25%  { transform: translateY(2px) scale(1.12, .86); }   /* agacha */
  55%  { transform: translateY(-7px) scale(.94, 1.08); }  /* salta */
  80%  { transform: translateY(0) scale(1.06, .94); }     /* pousa */
  100% { transform: translateY(0) scale(1); }
}
```

---

### C. Feedback de jogo (juice)

#### C1. Número flutuante "+10"
- **Onde:** ganhar pontos/XP, acertar quiz, capturar peça (+3), fazer a mão no truco.
- **Referência:** "damage numbers" dos RPGs e o "+XP" do Duolingo. Talk "Juice it or lose it".

```tsx
import { AnimatePresence, motion } from "framer-motion";

export function FloatingNumber({ id, value, x, y }: { id: string; value: number; x: number; y: number }) {
  return (
    <motion.span key={id}
      className="pointer-events-none fixed z-50 font-black text-2xl text-[var(--lime)] [paint-order:stroke] [-webkit-text-stroke:4px_var(--bg)]"
      style={{ left: x, top: y }}
      initial={{ opacity: 0, y: 0, scale: 0.4 }}
      animate={{ opacity: [0, 1, 1, 0], y: -56, scale: [0.4, 1.25, 1, 0.9] }}
      transition={{ duration: 0.9, times: [0, 0.18, 0.7, 1], ease: "easeOut" }}>
      +{value}
    </motion.span>
  );
}
// Uso: guarde uma lista de {id, value, x, y} e remova cada item após 900ms. Com <AnimatePresence>.
```
> Deixe X aleatório ±12px quando vários números saírem juntos, para eles não se sobreporem.

#### C2. Contador que rola (odômetro)
- **Onde:** pontuação da escola, XP total, contador de jogadores online, placar final.
- **Referência:** `NumberFlow` (https://number-flow.barvian.me/) e "Counter" de `DavidHDev/react-bits` (https://github.com/DavidHDev/react-bits). Código reescrito abaixo.

```tsx
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";

/** Variante simples: interpola o número (barato e bom para XP). */
export function CountUp({ to, duration = 0.9 }: { to: number; duration?: number }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString("pt-BR"));
  useEffect(() => {
    const c = animate(mv, to, { duration, ease: [0.2, 0.8, 0.2, 1] });
    return c.stop;
  }, [to]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** Variante odômetro: cada dígito é uma coluna 0-9 que desliza. */
export function Odometer({ value }: { value: number }) {
  const digits = String(value).split("");
  return (
    <span className="inline-flex overflow-hidden tabular-nums leading-none" aria-label={String(value)}>
      {digits.map((d, i) => (
        <span key={digits.length - i} className="relative h-[1em] w-[0.62em] overflow-hidden" aria-hidden>
          <motion.span className="absolute inset-x-0 flex flex-col"
            animate={{ y: `-${Number(d) * 10}%` }}
            transition={{ type: "spring", stiffness: 140, damping: 18, delay: (digits.length - i) * 0.03 }}>
            {"0123456789".split("").map((n) => <span key={n} className="h-[1em]">{n}</span>)}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
```
> Ao terminar de subir, dê um "pop" no número (`scale 1 → 1.12 → 1`, 240ms) e troque a cor para `--lime` por 400ms.

#### C3. Estouro de partículas no clique
- **Onde:** botão de curtir ou torcer pela escola, ganhar moeda, ação certa no quiz, ícone de conquista. Padroniza o `cw-burst`.
- **Referência:** "Like" do Twitter/X (explosão radial), `canvas-confetti` (https://github.com/catdad/canvas-confetti), "Click Spark" de react-bits.
- **Ideia:** 8 a 10 quadradinhos e tracinhos **chapados** (lime e branco) saem em raio. Só `transform`.

```tsx
import { motion } from "framer-motion";

export function Burst({ count = 10, radius = 42 }: { count?: number; radius?: number }) {
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
        const r = radius * (i % 2 ? 0.7 : 1);
        return (
          <motion.span key={i}
            className="absolute -ml-[3px] -mt-[3px] size-[6px]"
            style={{ background: i % 3 === 0 ? "var(--text)" : "var(--lime)", rotate: (a * 180) / Math.PI }}
            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 0, opacity: [1, 1, 0] }}
            transition={{ duration: 0.55, ease: [0.1, 0.7, 0.3, 1] }} />
        );
      })}
    </span>
  );
}
// Monte <Burst key={clickId}/> dentro do botão (position: relative) a cada clique.
```

#### C4. Anel de impacto (shockwave chapado)
- **Onde:** acerto na batalha naval, peça capturada, carta "manilha" jogada. Use junto com C3.
- **Referência:** "impact ring" de jogos de ação e o "Juice it or lose it".

```css
.cw-shock {
  position: absolute; left: 50%; top: 50%; width: 80px; height: 80px; margin: -40px 0 0 -40px;
  border: 3px solid var(--lime); border-radius: 50%; pointer-events: none;
  animation: cw-shock 460ms var(--ease-out) forwards;
}
@keyframes cw-shock {
  from { transform: scale(.2); opacity: 1; }
  to   { transform: scale(1.6); opacity: 0; }
}
.cw-shock--hit { border-color: var(--danger); } /* navio atingido = erro/dano */
```

#### C5. Sacudida de tela com decaimento (modelo de trauma)
- **Onde:** acerto num navio, xeque-mate, "TRUCO!", "SEIS!", derrota. **Só no tabuleiro**, nunca na página inteira com texto.
- **Referência:** Squirrel Eiserloh (GDC 2016, trauma²) e Jan Willem Nijman ("The art of screenshake").

```ts
// src/components/fx/useShake.ts
import { useAnimationFrame, useMotionValue, useReducedMotion } from "framer-motion";
import { useRef } from "react";

export function useShake({ maxOffset = 6, maxAngle = 1.5, decayPerSec = 2.6 } = {}) {
  const x = useMotionValue(0), y = useMotionValue(0), rotate = useMotionValue(0);
  const trauma = useRef(0);
  const reduce = useReducedMotion();
  const seed = useRef(Math.random() * 1000);

  useAnimationFrame((t, dt) => {
    if (trauma.current <= 0) { if (x.get() !== 0) { x.set(0); y.set(0); rotate.set(0); } return; }
    trauma.current = Math.max(0, trauma.current - (decayPerSec * dt) / 1000);
    const s = trauma.current ** 2;                  // intensidade = trauma²
    const n = (k: number) => Math.sin(t * 0.045 + seed.current * k) * Math.cos(t * 0.031 * k); // "ruído" barato
    x.set(maxOffset * s * n(1));
    y.set(maxOffset * s * n(2.3));
    rotate.set(maxAngle * s * n(3.7));
  });

  const add = (amount: number) => { if (!reduce) trauma.current = Math.min(1, trauma.current + amount); };
  return { style: { x, y, rotate }, add };
}
// <motion.div style={shake.style}>…tabuleiro…</motion.div>
// leve: add(0.3) | acerto: add(0.5) | xeque-mate/afundou navio: add(0.8)
```

#### C6. Hit-stop (congelar no impacto)
- **Onde:** instante da captura no xadrez, do tiro que acerta e da carta que mata a outra no truco.
- **Referência:** jogos de luta (Street Fighter: freeze frames de 8 a 13 frames). Masahiro Sakurai, canal "Masahiro Sakurai on Creating Games" (vídeos sobre hit stop; resumo: https://www.gonintendo.com/contents/13581-sakurai-s-latest-game-dev-video-features-8-hit-stop-techniques)

```ts
// Achata o elemento, segura por "ms" (o congelamento) e solta com overshoot. Usa a Web Animations API, só transform.
export async function hitStop(el: HTMLElement, ms = 80) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.14, .9)" }],
    { duration: 30, fill: "forwards", easing: "ease-out" },
  );
  await new Promise((r) => setTimeout(r, ms));        // congela
  el.animate(
    [{ transform: "scale(1.14, .9)" }, { transform: "scale(.96, 1.04)" }, { transform: "scale(1)" }],
    { duration: 220, easing: "cubic-bezier(.34,1.56,.64,1)" },
  );
}
// Sequência de um acerto: hitStop(peça, 80) → Burst + Shock → shake.add(0.5) → FloatingNumber.
```

#### C7. Tremida de erro (shake horizontal)
- **Onde:** senha errada, jogada inválida (peça que não pode ir), código de sala inválido. Padroniza o `cw-wiggle`.
- **Referência:** tela de senha do macOS e do iOS (o campo nega com a "cabeça"). Animate.css, `headShake`.

```css
.cw-nope { animation: cw-nope 420ms cubic-bezier(.36,.07,.19,.97) both; }
@keyframes cw-nope {
  10%, 90% { transform: translateX(-1px); }
  20%, 80% { transform: translateX(3px); }
  30%, 50%, 70% { transform: translateX(-6px); }
  40%, 60% { transform: translateX(6px); }
}
.cw-nope { outline: 2px solid var(--danger); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .cw-nope { animation: none; } }
```
> Para re-disparar: remova a classe, force o reflow (`el.offsetWidth`) e adicione de novo. Ou use `key` no React.

#### C8. Pop de badge / notificação
- **Onde:** contador de convites, "novo" em conquistas, número de mensagens no chat da partida.

```tsx
<AnimatePresence>
  {count > 0 && (
    <motion.span key={count}
      className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-[var(--lime)] px-1 text-xs font-black text-[var(--on-lime)]"
      initial={{ scale: 0 }} animate={{ scale: [0, 1.35, 1] }} exit={{ scale: 0 }}
      transition={{ duration: 0.36, times: [0, 0.6, 1], ease: "easeOut" }}>
      {count}
    </motion.span>
  )}
</AnimatePresence>
```

---

### D. Cartas, peças e tabuleiros

#### D1. Carta virando em 3D
- **Onde:** truco (revelar a vira, desvirar as cartas), figurinha Frente/Verso, abrir recompensa.
- **Referência:** David DeSandro, "Intro to CSS 3D transforms: card flip": https://3dtransforms.desandro.com/card-flip. Animação de carta do PlayTruco e do MegaJogos.

```css
.cw-card { perspective: 900px; width: 72px; aspect-ratio: 5 / 7; }
.cw-card__inner {
  position: relative; width: 100%; height: 100%;
  transform-style: preserve-3d;
  transition: transform 520ms cubic-bezier(.3,1.4,.5,1);  /* leve overshoot */
}
.cw-card[data-flipped="true"] .cw-card__inner { transform: rotateY(180deg); }
.cw-card__face, .cw-card__back {
  position: absolute; inset: 0; border-radius: 8px; backface-visibility: hidden;
}
.cw-card__face { background: var(--text); color: var(--bg); transform: rotateY(180deg); }
.cw-card__back {
  background: var(--surface-2); border: 2px solid var(--lime);
  /* padrão chapado (listras), sem gradiente decorativo */
  background-image: repeating-linear-gradient(45deg, transparent 0 6px, color-mix(in srgb, var(--lime) 18%, transparent) 6px 8px);
}
/* "levanta" a carta no meio do giro (dá sensação de peso) */
.cw-card[data-flipped="true"] { animation: cw-lift 520ms ease-out; }
@keyframes cw-lift { 50% { transform: translateY(-10px) scale(1.06); } }
@media (prefers-reduced-motion: reduce) { .cw-card__inner { transition: none; } .cw-card { animation: none !important; } }
```
> As listras são `repeating-linear-gradient` com faixas duras (padrão, não degradê). Se a regra de gradiente for interpretada à risca, use um SVG de padrão no `background-image`.

#### D2. Distribuir cartas (deal)
- **Onde:** começo de cada mão no truco e no dominó (compra das pedras).
- **Referência:** react-playing-cards e demos de "card dealing animation" no CodePen. Mão de cartas do Hearthstone.

```tsx
{hand.map((c, i) => (
  <motion.div key={c.id} layout
    initial={{ x: deckX - slotX(i), y: deckY - slotY, rotate: -20, opacity: 0, scale: 0.7 }}
    animate={{ x: 0, y: 0, rotate: (i - (hand.length - 1) / 2) * 6, opacity: 1, scale: 1 }}
    transition={{ delay: i * 0.09, type: "spring", stiffness: 260, damping: 24 }}>
    <Card {...c} flipped={revealed} />
  </motion.div>
))}
// Revele (flip D1) só depois que a última carta pousar: delay = hand.length*90ms + 300ms.
```

#### D3. Jogar carta (arrastar/lançar até a mesa)
- **Onde:** truco. A carta sai da mão, "voa" com arco e pousa na mesa com squash.
- **Referência:** Balatro (cartas com inclinação conforme a velocidade) e Hearthstone.

```tsx
import { motion, useMotionValue, useTransform } from "framer-motion";

export function DraggableCard({ onPlay, children }: { onPlay: () => void; children: React.ReactNode }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-150, 150], [-14, 14]); // inclina conforme arrasta
  return (
    <motion.div drag dragSnapToOrigin style={{ x, rotate }}
      whileHover={{ y: -14, scale: 1.05 }} whileDrag={{ scale: 1.1, zIndex: 50 }}
      onDragEnd={(_, i) => { if (i.offset.y < -90) onPlay(); }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}>
      {children}
    </motion.div>
  );
}
// Ao pousar na mesa: animate(el, { scaleX:[1.1,1], scaleY:[.9,1] }, { duration:.22 })
```

#### D4. Cartão com tilt (inclinação 3D sob o cursor)
- **Onde:** card do jogo na home, figurinha do jogador, card da escola no ranking. **Só com mouse** (`hover: hover`).
- **Referência:** "Tilted Card" de react-bits e vanilla-tilt.js (https://github.com/micku7zu/vanilla-tilt.js). Hover das cartas do Pokémon TCG Live.
- **Sem brilho holográfico nem gradiente.** O "reflexo" é uma faixa branca chapada em opacidade baixa.

```tsx
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

export function TiltCard({ children }: { children: React.ReactNode }) {
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [8, -8]), { stiffness: 300, damping: 20 });
  const ry = useSpring(useTransform(px, [0, 1], [-10, 10]), { stiffness: 300, damping: 20 });
  const shineX = useTransform(px, [0, 1], ["-60%", "160%"]);
  return (
    <motion.div style={{ rotateX: rx, rotateY: ry, transformPerspective: 800 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => { px.set(0.5); py.set(0.5); }}
      whileHover={{ scale: 1.03 }}
      className="relative overflow-hidden rounded-[var(--r-lg)] border-2 border-[var(--border)] bg-[var(--surface-1)]">
      {children}
      <motion.span aria-hidden style={{ x: shineX, skewX: -20 }}
        className="pointer-events-none absolute inset-y-0 w-1/4 bg-[var(--text)] opacity-[.06]" />
    </motion.div>
  );
}
```

#### D5. Peça deslizando (xadrez / dama)
- **Onde:** movimento de peça no xadrez. Lichess usa 200ms (`animation.duration: 200` em `chessground/src/state.ts`) com curva ease-in-out cúbica.
- **Referência:** chessground: https://github.com/lichess-org/chessground (`src/anim.ts`, que calcula o vetor de origem para destino e interpola com easing cúbico).

```tsx
// Cada peça é um motion.div com layoutId = id único da peça.
// Ao mudar de casa, o framer anima do quadrado antigo para o novo.
<motion.div layoutId={piece.id} className="absolute"
  style={{ left: `${file * 12.5}%`, top: `${rank * 12.5}%`, width: "12.5%", height: "12.5%" }}
  transition={{ duration: 0.2, ease: [0.65, 0, 0.35, 1] }}>
  <PieceSvg type={piece.type} />
</motion.div>
// Destaque da última jogada: casas de origem/destino com fundo lime a 30% (cor sólida, sem animar).
```
> A peça "levanta" ao ser pega (`scale 1.12`, sem sombra animada). Ao soltar: `scale 1.12 → .96 → 1` (squash de 160ms).

#### D6. Captura (a peça capturada sai girando)
- **Onde:** xadrez e dama, quando uma peça é tomada.
- **Referência:** chess.com (som + peça some), turbinado com hit-stop.

```tsx
<AnimatePresence>
  {pieces.map((p) => (
    <motion.div key={p.id} layoutId={p.id}
      exit={{ scale: [1, 1.25, 0], rotate: [0, -12, 25], opacity: [1, 1, 0], transition: { duration: 0.34, times: [0, 0.3, 1] } }}>
      …
    </motion.div>
  ))}
</AnimatePresence>
// Na mesma jogada: hitStop(peçaQueCaptura, 70) + Burst(count 8) + FloatingNumber("+3").
```

#### D7. Projétil + marcador (batalha naval)
- **Onde:** tiro na batalha naval. O projétil faz arco, e **só depois** aparece o X (água) ou o fogo (acerto).
- **Referência:** jogos de batalha naval no celular (Fleet Battle) e o radar do Sea Battle 2.

```tsx
<motion.span className="absolute size-3 rounded-full bg-[var(--text)]"
  initial={{ x: fromX, y: fromY, scale: 0.6 }}
  animate={{ x: [fromX, (fromX + toX) / 2, toX], y: [fromY, Math.min(fromY, toY) - 120, toY], scale: [0.6, 1.4, 0.8] }}
  transition={{ duration: 0.55, ease: "easeIn", times: [0, 0.5, 1] }}
  onAnimationComplete={onLand} />
// onLand: acerto → C4 (shock vermelho) + C5 add(0.5) + marcador com pop (scale 0→1.3→1).
//         água  → anel branco pequeno (C4 com border var(--text-2)), sem shake.
```

#### D8. Radar girando (procurando partida)
- **Onde:** fila de matchmaking, "procurando adversário". Padroniza o `cw-search`.

```css
.cw-radar { position: relative; width: 120px; aspect-ratio: 1; border-radius: 50%; border: 2px solid var(--border-strong); overflow: hidden; }
.cw-radar::before { /* círculos concêntricos chapados */
  content: ""; position: absolute; inset: 25%; border-radius: 50%; border: 1px solid var(--border-strong);
}
.cw-radar__sweep {
  position: absolute; inset: 0; transform-origin: 50% 50%;
  /* setor sólido de 40° (conic com paradas duras = forma, não degradê) */
  background: conic-gradient(from 0deg, color-mix(in srgb, var(--lime) 35%, transparent) 0 40deg, transparent 40deg);
  animation: cw-spin 1.6s linear infinite;
}
.cw-radar__blip { position: absolute; width: 8px; height: 8px; border-radius: 50%; background: var(--lime); animation: cw-blip 1.6s ease-out infinite; }
@keyframes cw-spin { to { transform: rotate(360deg); } }
@keyframes cw-blip { 0%, 60% { transform: scale(0); opacity: 0; } 65% { transform: scale(1.4); opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .cw-radar__sweep, .cw-radar__blip { animation-duration: 6s; } }
```

#### D9. Pedra de dominó encaixando
- **Onde:** dominó, quando a pedra é jogada na ponta.

```tsx
<motion.div layout initial={{ y: -40, rotate: rotEnd + 25, scale: 1.15, opacity: 0 }}
  animate={{ y: 0, rotate: rotEnd, scale: 1, opacity: 1 }}
  transition={{ type: "spring", stiffness: 520, damping: 22 }}
  onAnimationComplete={() => shake.add(0.15) /* "clac" leve */} />
```

---

### E. Recompensa e celebração

#### E1. Carimbo de vitória ("VITÓRIA!" / "EMPATE" / "DERROTA")
- **Onde:** tela de resultado da partida.
- **Referência:** carimbo "VICTORY" de Clash Royale e "BRILLIANT" do chess.com (selo que bate com rotação).

```tsx
<motion.div
  className="inline-block -rotate-6 rounded-[var(--r-md)] border-[6px] border-[var(--lime)] px-6 py-2 text-5xl font-black uppercase tracking-tight text-[var(--lime)]"
  initial={{ scale: 3.2, opacity: 0, rotate: -18 }}
  animate={{ scale: 1, opacity: 1, rotate: -6 }}
  transition={{ type: "spring", stiffness: 520, damping: 16, mass: 1.1 }}
  onAnimationComplete={() => shake.add(0.45)}>
  Vitória!
</motion.div>
// DERROTA: border/text var(--text-2), sem shake, sem overshoot (damping 30).
// EMPATE: border var(--text), shake 0.2.
```

#### E2. Confete chapado
- **Onde:** vitória, 1º lugar, conquista rara. **Máximo 1 vez por tela.**
- **Referência:** `canvas-confetti` (https://github.com/catdad/canvas-confetti). Confete do Duolingo no fim da lição.
- **Cores:** só `--lime`, `--text` e `--gold` (ouro só se for troféu). Formas: retângulo, tracinho e quadrado.

```ts
import confetti from "canvas-confetti"; // NÃO está instalado: bun add canvas-confetti (~6kb, canvas). Ou use a alternativa DOM abaixo.

export function celebrate(kind: "win" | "trophy" = "win") {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const css = getComputedStyle(document.documentElement);
  const colors = [css.getPropertyValue("--lime").trim(), css.getPropertyValue("--text").trim()];
  if (kind === "trophy") colors.push(css.getPropertyValue("--gold").trim());
  const base = { colors, shapes: ["square"] as const, scalar: 0.9, ticks: 180, gravity: 1.1, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 60, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
  confetti({ ...base, particleCount: 60, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
}
```
Alternativa sem dependência (DOM, 24 peças):
```tsx
{Array.from({ length: 24 }, (_, i) => (
  <motion.i key={i} className="fixed left-1/2 top-1/3 block h-3 w-1.5"
    style={{ background: ["var(--lime)", "var(--text)"][i % 2] }}
    initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
    animate={{ x: (Math.random() - 0.5) * 600, y: [0, -220 - Math.random() * 120, 500], rotate: Math.random() * 720, opacity: [1, 1, 0] }}
    transition={{ duration: 1.6 + Math.random() * 0.6, ease: [0.2, 0.6, 0.4, 1], times: [0, 0.3, 1] }} />
))}
```

#### E3. Medalha girando (moeda 3D)
- **Onde:** conquista desbloqueada, medalha de 1º/2º/3º no ranking semanal.
- **Referência:** moeda do Mario e "achievement unlocked" do Xbox e do Steam.

```css
.cw-medal {
  width: 88px; aspect-ratio: 1; border-radius: 50%;
  background: var(--gold); color: var(--bg); border: 4px solid var(--bg); outline: 3px solid var(--gold);
  display: grid; place-items: center; font-weight: 900;
  animation: cw-medal-in 1100ms cubic-bezier(.2,.8,.2,1) both;
}
.cw-medal--silver { background: var(--silver); outline-color: var(--silver); }
.cw-medal--bronze { background: var(--bronze); outline-color: var(--bronze); }
@keyframes cw-medal-in {
  0%   { transform: perspective(600px) translateY(-60px) rotateY(0) scale(.3); opacity: 0; }
  40%  { opacity: 1; }
  70%  { transform: perspective(600px) translateY(6px) rotateY(720deg) scale(1.1); }
  85%  { transform: perspective(600px) translateY(-3px) rotateY(720deg) scale(.97); }
  100% { transform: perspective(600px) translateY(0) rotateY(720deg) scale(1); }
}
@media (prefers-reduced-motion: reduce) { .cw-medal { animation: none; } }
```

#### E4. Barra de progresso/XP com brilho chapado
- **Onde:** barra de XP do perfil, progresso da liga, progresso da temporada. Padroniza o `cw-glint`.
- **Referência:** barra de XP do Duolingo (a faixa branca "corre" pela barra ao encher).

```html
<div class="cw-xp" role="progressbar" aria-valuenow="64" aria-valuemin="0" aria-valuemax="100">
  <div class="cw-xp__fill" style="--p:.64"></div>
</div>
```
```css
.cw-xp { position: relative; height: 14px; border-radius: 999px; background: var(--surface-3); overflow: hidden; border: 2px solid var(--bg); }
.cw-xp__fill {
  position: absolute; inset: 0; transform-origin: left; border-radius: inherit;
  background: var(--lime); transform: scaleX(var(--p));
  transition: transform 900ms cubic-bezier(.2,.8,.2,1);
  overflow: hidden;
}
/* faixa de "luz" chapada no topo (fixa, dá volume) */
.cw-xp__fill::before { content: ""; position: absolute; left: 6px; right: 6px; top: 2px; height: 3px; border-radius: 3px; background: var(--text); opacity: .35; }
/* reflexo que corre quando ganha XP: adicione data-gain por 1s */
.cw-xp__fill[data-gain]::after {
  content: ""; position: absolute; top: 0; bottom: 0; width: 30%;
  background: var(--text); opacity: .45; transform: translateX(-120%) skewX(-20deg);
  animation: cw-glint2 700ms 250ms ease-out forwards;
}
@keyframes cw-glint2 { to { transform: translateX(420%) skewX(-20deg); } }
```
> Cuidado: com `scaleX` no fill, o `::after` também escala. Para o brilho não "achatar", aplique o `scaleX` num wrapper e o brilho num irmão com `clip-path: inset(0 calc((1 - var(--p)) * 100%) 0 0)`. Ou aceite o achatamento, que é leve.

#### E5. Streak / foguinho
- **Onde:** dias seguidos jogando, vitórias seguidas ("3 vitórias seguidas!").
- **Referência:** streak do Duolingo, com o redesign dos marcos: https://blog.duolingo.com/streak-milestone-design-animation. Ícone `Fire` do Phosphor.

```tsx
import { Fire } from "@phosphor-icons/react";

export function Streak({ days, bumped }: { days: number; bumped: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 font-black text-[var(--text)]">
      <motion.span className="inline-block origin-bottom"
        animate={bumped
          ? { scale: [1, 0.8, 1.45, 1], rotate: [0, -8, 6, 0], y: [0, 2, -6, 0] }
          : { scaleY: [1, 1.08, 0.96, 1.04, 1], scaleX: [1, 0.96, 1.03, 0.98, 1] }}  /* chama "viva" */
        transition={bumped ? { duration: 0.6, ease: "easeOut" } : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }}>
        <Fire weight="fill" size={22} color={days > 0 ? "var(--lime)" : "var(--text-3)"} />
      </motion.span>
      <Odometer value={days} />
    </span>
  );
}
```
> O loop da chama precisa parar com movimento reduzido (o `MotionConfig reducedMotion="user"` desliga transforms automaticamente).

#### E6. Pódio subindo
- **Onde:** resultado do torneio e ranking semanal (top 3). Padroniza o `cw-podium`.
- **Ordem:** 3º sobe primeiro, depois 2º, e o 1º por último e mais alto. O troféu cai no 1º com E3.

```tsx
const order = [{ place: 2, h: 70, d: 0.35 }, { place: 1, h: 100, d: 0.6 }, { place: 3, h: 50, d: 0.1 }];
{order.map(({ place, h, d }) => (
  <motion.div key={place} className="origin-bottom rounded-t-[var(--r-md)] border-2 border-[var(--border-strong)] bg-[var(--surface-2)]"
    style={{ height: `${h}%` }}
    initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
    transition={{ delay: d, type: "spring", stiffness: 260, damping: 16 }} />
))}
```

#### E7. Level up / subir de liga (sequência de tela cheia)
- **Onde:** subir de nível ou de liga, ou a escola entrar no top 10.
- **Sequência (2,2s no total, com "toque para pular"):**
  1. 0ms: overlay preto 85% (fade 180ms).
  2. 120ms: o emblema da liga entra com `scale 0 → 1.25 → 1` (mola `heavy`) e `rotate -20 → 0`.
  3. 500ms: anel de raios chapados (12 retângulos `--lime` girando a 0,15 volta/s).
  4. 650ms: texto "NÍVEL 12" com `Odometer` de 11 para 12.
  5. 900ms: confete E2 + shake 0.4.
  6. 1400ms: botão "Continuar" com A2 (respirando).

```tsx
// raios chapados (sunburst sem gradiente)
<motion.div className="absolute inset-0 grid place-items-center" animate={{ rotate: 360 }}
  transition={{ duration: 7, repeat: Infinity, ease: "linear" }}>
  {Array.from({ length: 12 }, (_, i) => (
    <span key={i} className="absolute h-[46vmin] w-3 origin-bottom bg-[var(--lime)] opacity-15"
      style={{ transform: `rotate(${i * 30}deg) translateY(-50%)` }} />
  ))}
</motion.div>
```

---

### F. Estados de sistema

#### F1. Toast quicando
- **Onde:** "Convite enviado", "Você entrou na fila", "Erro de conexão" (com borda `--danger`).
- **Referência:** Sonner (https://github.com/emilkowalski/sonner), de Emil Kowalski, que também escreveu sobre animação em https://emilkowal.ski/ui/great-animations

```tsx
<AnimatePresence>
  {toasts.map((t) => (
    <motion.div key={t.id} layout
      className={`flex items-center gap-3 rounded-[var(--r-md)] border-2 bg-[var(--surface-1)] px-4 py-3 font-bold text-[var(--text)] shadow-[0_6px_0_var(--bg)] ${t.error ? "border-[var(--danger)]" : "border-[var(--lime)]"}`}
      initial={{ y: 80, scale: 0.9, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      exit={{ x: 120, opacity: 0, transition: { duration: 0.18, ease: [0.5, 0, 0.75, 0] } }}
      transition={{ type: "spring", stiffness: 420, damping: 18 }}
      drag="x" dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, i) => i.offset.x > 80 && dismiss(t.id)}>
      {t.icon} {t.text}
    </motion.div>
  ))}
</AnimatePresence>
```

#### F2. Skeleton (carregando)
- **Onde:** ranking, perfil e lista de partidas enquanto carregam.
- **Sem shimmer de gradiente.** Use pulso de opacidade, ou uma faixa sólida que passa via `transform`.

```css
.cw-skel { position: relative; overflow: hidden; background: var(--surface-2); border-radius: var(--r-sm); }
.cw-skel::after {
  content: ""; position: absolute; inset: 0; width: 35%;
  background: var(--surface-3);               /* faixa sólida, sem degradê */
  transform: translateX(-120%) skewX(-18deg);
  animation: cw-skel 1.3s cubic-bezier(.65,0,.35,1) infinite;
}
@keyframes cw-skel { to { transform: translateX(420%) skewX(-18deg); } }
/* variação: escalonar as linhas */
.cw-skel:nth-child(2)::after { animation-delay: .08s; }
.cw-skel:nth-child(3)::after { animation-delay: .16s; }
@media (prefers-reduced-motion: reduce) {
  .cw-skel::after { animation: none; }
  .cw-skel { animation: cw-skel-pulse 1.6s ease-in-out infinite; }
}
@keyframes cw-skel-pulse { 50% { opacity: .55; } }
```

#### F3. Contador regressivo da jogada (o anel esvazia e treme no fim)
- **Onde:** timer de turno no xadrez e no truco. Nos últimos 5s, fica vermelho e dá um "tique".

```tsx
<svg viewBox="0 0 36 36" className="size-10 -rotate-90">
  <circle cx="18" cy="18" r="16" fill="none" stroke="var(--surface-3)" strokeWidth="4" />
  <motion.circle cx="18" cy="18" r="16" fill="none" strokeWidth="4" strokeLinecap="round"
    stroke={left <= 5 ? "var(--danger)" : "var(--lime)"}
    initial={{ pathLength: 1 }} animate={{ pathLength: left / total }}
    transition={{ duration: 1, ease: "linear" }} />
</svg>
<motion.span key={left} animate={left <= 5 ? { scale: [1.35, 1] } : {}} transition={{ duration: 0.25 }}>{left}</motion.span>
```
> `pathLength` anima `stroke-dashoffset`. Num único SVG pequeno isso é aceitável, uma exceção controlada à regra de transform/opacity.

#### F4. Estado vazio com mascote (bobbing)
- **Onde:** "Nenhuma partida ainda", "Sua escola ainda não tem pontos".

```css
.cw-bob { animation: cw-bob 3s ease-in-out infinite; }
@keyframes cw-bob { 0%,100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-6px) rotate(2deg); } }
@media (prefers-reduced-motion: reduce) { .cw-bob { animation: none; } }
```

---

## 3. Onde aplicar primeiro (impacto x esforço)

1. **A1 em todos os botões primários.** É o que mais muda a "cara" do site, e é só CSS.
2. **B1 e B2** nas abas e no seletor de dificuldade (que falta no truco e no dominó).
3. **D5, D6 e C6** no xadrez. **D2, D1 e D3** no truco. **D7 e C5** na batalha naval. **D9** no dominó.
4. **E1, E2 e C2** na tela de resultado.
5. **C1 e E4** sempre que houver XP.
6. **B3 e B4** ao entrar numa partida.
7. **F1 e F2** em todo o app (troca de toasts e loaders genéricos).

Componentes a criar em `src/components/fx/`: `KeyButton`, `Burst`, `FloatingNumber`, `CountUp`/`Odometer`, `useShake`, `hitStop`, `Tabs`, `Segmented`, `DiagonalWipe`, `VersusIntro`, `ResultStamp`, `celebrate`, `TiltCard`, `Streak`, `Toast`. E em `src/lib/motion.ts`: as molas e curvas da seção 1.1.

---

## 4. Dez erros a evitar (o que deixa cara de site de IA ou cansativo)

1. **Fade-in-up igual em tudo.** Se toda seção sobe 20px com opacidade ao rolar, nada se destaca, e é a assinatura nº 1 de template gerado. Reserve a entrada animada para o que muda (lista nova, resultado), não para cada bloco de texto.
2. **Gradiente animado, glow, "aurora", blob e vidro fosco.** Além de proibidos aqui, viraram o clichê dos sites de IA (Aceternity, Magic UI, "spotlight", "border beam"). Aproveite dessas bibliotecas só a *mecânica* (mola, layoutId, stagger), nunca o visual.
3. **Animação lenta.** Mais de 400ms em UI comum faz o site parecer "pesado" e o usuário esperar. Botão: 80 a 260ms. Só recompensa passa de 500ms, e sempre com "toque para pular".
4. **Loop infinito em vários elementos ao mesmo tempo.** Um único elemento "respirando" por tela, no máximo. Três coisas pulsando juntas é ansiedade, não energia.
5. **Mesmo nível de festa para tudo.** Confete por salvar o perfil desvaloriza o confete da vitória. Siga a escala de intensidade (1.3).
6. **Hover sem estado de toque.** O público é celular. Todo `:hover` precisa de `:active` equivalente, e efeitos como tilt e cursor precisam de `@media (hover: hover)`, senão o efeito "gruda" no toque.
7. **Animar `box-shadow`, `width`, `top`, `filter: blur` ou `backdrop-filter`.** Engasga em Android barato, que é o celular de boa parte dos alunos de escola pública. Só `transform` e `opacity`.
8. **Ignorar `prefers-reduced-motion`.** Shake, confete e cortina diagonal podem causar enjoo. Toda animação deste catálogo tem uma saída reduzida.
9. **Easing linear ou o `ease` padrão em tudo.** O movimento parece robótico. Entrada com `ease-out`, saída com `ease-in`, deslocamento com `ease-in-out`, e mola para o que é tocado.
10. **Animação que bloqueia a ação.** O usuário não pode esperar a animação acabar para clicar de novo, nem perder o clique durante uma transição. Anime o feedback, mas processe o input na hora. Na tela de resultado, o botão "Jogar de novo" fica clicável desde o primeiro frame.

Bônus:
- Ícones de linha fina misturados com ícones cheios. Use Phosphor `bold` na UI e `fill` no estado ativo.
- Texto que "digita" letra por letra (typewriter) em títulos é outro clichê de IA.
- Partículas coloridas demais: mantenha 2 cores (lime e branco) e, só em troféu, o ouro.

---

## 5. Referências consultadas

**Game feel / juice**
- Juice it or lose it (Jonasson & Purho, GDC Europe 2012): https://www.gdcvault.com/play/1016487/Juice-It-or-Lose
- The art of screenshake (Jan Willem Nijman): na lista "Must see videos for indie developers", https://kenney.nl/knowledge-base/learning/must-see-videos-for-indie-developers
- Juicing your cameras with math (Squirrel Eiserloh, GDC 2016): https://www.gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing
- Game Maker's Toolkit, Secrets of game feel and juice: https://amara.org/v/C3BGA
- Brad Woods, Juice: https://garden.bradwoods.io/notes/design/juice
- "6 mistakes that'll drain the juice out of your game": https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game
- itch.io, Making a game feel juicy with simple effects: https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects
- CSS animations for game juice (Chris McCormick): https://mccormick.cx/news/entries/css-animations-for-game-juice
- Juicy UI (István Mező, Medium)

**Botões / micro-interações**
- Josh W. Comeau, 3D button: https://www.joshwcomeau.com/animation/3d-button/
- web.dev, 3D game menu: https://web.dev/articles/building/a-3d-game-menu-component
- SitePoint, Button micro-interactions: https://www.sitepoint.com/button-micro-interactions/
- Uiverse (MIT): https://uiverse.io/buttons
- Hover.css: https://github.com/IanLunn/Hover
- Animate.css: https://github.com/animate-css/animate.css
- Emil Kowalski, Great animations: https://emilkowal.ski/ui/great-animations e Sonner: https://github.com/emilkowalski/sonner

**Bibliotecas React (usar a mecânica, não o visual)**
- React Bits (DavidHDev): https://github.com/DavidHDev/react-bits
- Motion Primitives (ibelick): https://github.com/ibelick/motion-primitives
- Motion (framer-motion) docs: https://motion.dev/docs/react-animation
- NumberFlow: https://number-flow.barvian.me/
- canvas-confetti: https://github.com/catdad/canvas-confetti
- vanilla-tilt.js: https://github.com/micku7zu/vanilla-tilt.js

**Jogos**
- Lichess chessground (animação de 200ms, `src/anim.ts`): https://github.com/lichess-org/chessground
- David DeSandro, card flip 3D: https://3dtransforms.desandro.com/card-flip
- Duolingo, design dos marcos de streak: https://blog.duolingo.com/streak-milestone-design-animation
- chess.com Game Review (classificação "Brilliant"): https://www.chess.com/news/view/chesscom-releases-new-game-review
- Masahiro Sakurai on Creating Games, hit stop: https://www.gonintendo.com/contents/13581-sakurai-s-latest-game-dev-video-features-8-hit-stop-techniques

> Sobre Reddit e TikTok: as buscas não retornaram threads ou vídeos específicos indexados. Os termos de pesquisa recomendados para o time conferir direto nos apps são "button animation css", "micro interactions", "game UI juice", "juicy UI", "screen shake" e "card flip css" no TikTok e no YouTube Shorts, e "game feel", "juice" e "best button hover" em r/gamedev, r/webdev e r/Frontend.
