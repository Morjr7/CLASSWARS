// Estilos do tabuleiro de damas (escopo "cwd-"). Preto, branco e cinza; limão só no destaque.
// Toda animação mexe só em transform/opacity (60fps no celular); reduced-motion desliga.
const STAR =
  "polygon(50% 0%,59.8% 13.3%,75% 6.7%,76.9% 23.1%,93.3% 25%,86.7% 40.2%,100% 50%,86.7% 59.8%,93.3% 75%,76.9% 76.9%,75% 93.3%,59.8% 86.7%,50% 100%,40.2% 86.7%,25% 93.3%,23.1% 76.9%,6.7% 75%,13.3% 59.8%,0% 50%,13.3% 40.2%,6.7% 25%,23.1% 23.1%,25% 6.7%,40.2% 13.3%)";
const SPRING = "cubic-bezier(.3,1.6,.5,1)";

export const DAMAS_CSS = `
@media (min-width:900px) and (orientation:landscape){.cwd-root{max-width:min(100cqw,max(300px,calc(100cqh - 124px)))!important}}
.cwd-root{width:100%;max-width:min(100cqw,620px,max(220px,calc(100cqh - 124px)));margin:0 auto;display:flex;flex-direction:column;gap:8px;user-select:none;-webkit-user-select:none;overflow-x:clip}
.cwd-board{position:relative;width:100%;aspect-ratio:1/1;touch-action:none;border:3px solid #0a0a0a;border-radius:6px;box-shadow:0 0 0 2px var(--border-strong),0 8px 0 0 #0a0a0a;will-change:transform}
.cwd-squares{position:absolute;inset:0;overflow:hidden;border-radius:3px}
.cwd-sq{position:absolute;width:12.5%;height:12.5%;border:0;padding:0;margin:0;outline:none;transition:background-color .15s;-webkit-tap-highlight-color:transparent}
.cwd-sq:disabled{opacity:1;cursor:default}
.cwd-light{background-color:#f2f2ee}
.cwd-dark{background-color:#3d3d3a;box-shadow:inset 0 0 0 1px #0000002e}
.cwd-board:after{content:"";position:absolute;inset:0;border-radius:3px;pointer-events:none;z-index:1;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E");background-size:120px;opacity:.16;mix-blend-mode:multiply}
.cwd-sq:focus-visible{box-shadow:inset 0 0 0 3px var(--lime);z-index:3}
.cwd-last.cwd-dark{background-color:#667731}.cwd-last-to.cwd-dark{background-color:#80962f}
.cwd-sel{box-shadow:inset 0 0 0 4px var(--lime)}
.cwd-must.cwd-dark{background-color:#636b45}
.cwd-board-intro .cwd-sq{animation:cwd-sqin .32s ${SPRING} both;animation-delay:var(--d,0ms)}
.cwd-rank,.cwd-file{position:absolute;font:800 clamp(8px,2.2vw,11px)/1 "JetBrains Mono",monospace;pointer-events:none;text-transform:uppercase;z-index:2}
.cwd-rank{top:4%;left:5%}.cwd-file{bottom:4%;right:6%}
.cwd-light .cwd-rank,.cwd-light .cwd-file{color:#6f6f6a}.cwd-dark .cwd-rank,.cwd-dark .cwd-file{color:#e4e4de}

/* casas possíveis: pingos que nascem em onda a partir da peça */
.cwd-dot{position:absolute;left:50%;top:50%;width:30%;height:30%;margin:-15% 0 0 -15%;border-radius:50%;background:#0a0a0a77;animation:cwd-dotin .26s cubic-bezier(.3,1.9,.5,1) both;pointer-events:none}
.cwd-dot-cap{background:var(--lime);box-shadow:0 0 0 3px #0a0a0a}
.cwd-dot-cap:after{content:"";position:absolute;inset:-45%;border-radius:50%;border:2px solid var(--lime);animation:cwd-dotring 1.1s ease-out .3s infinite both}
.cwd-ripple{position:absolute;inset:8%;border-radius:50%;border:3px solid var(--lime);pointer-events:none;z-index:3;animation:cwd-ripple .4s ease-out both}
.cwd-ripple:after{content:"";position:absolute;inset:-3px;border-radius:50%;border:2px solid #0a0a0a;animation:cwd-ripple .4s ease-out .12s both}

/* captura obrigatória: anel limão pulsando nas peças que precisam capturar + mira nas vítimas */
.cwd-ring{position:absolute;inset:1%;border-radius:50%;border:3px solid var(--lime);pointer-events:none;animation:cwd-ringpulse .6s ease-in-out infinite alternate}
.cwd-target{position:absolute;inset:2%;z-index:4;pointer-events:none;animation:cwd-targetpulse .7s ease-in-out infinite alternate}
.cwd-target i{position:absolute;inset:0;border-radius:50%;border:3px dashed #f2f2ee;animation:cwd-spin 2.8s linear infinite}
.cwd-x{position:absolute;inset:30%;pointer-events:none;z-index:5;animation:cwd-xin .3s ${SPRING} both}
.cwd-x:before,.cwd-x:after{content:"";position:absolute;left:45%;top:-10%;width:10%;height:120%;background:#ff4d3d;border-radius:2px;transform:rotate(45deg)}
.cwd-x:after{transform:rotate(-45deg)}

/* peças: deslocamento (WAAPI) no contêiner, sombra fixa, efeitos e "squash" em camadas próprias */
.cwd-piece,.cwd-victim,.cwd-trail,.cwd-hit,.cwd-sparks{position:absolute;width:12.5%;height:12.5%;pointer-events:none}
.cwd-piece{z-index:2;will-change:transform;transform-origin:50% 78%}
.cwd-shadow{position:absolute;left:13%;right:9%;top:17%;bottom:5%;border-radius:50%;background:#000;opacity:.3;transition:transform .3s ${SPRING},opacity .3s}
.cwd-svg{width:100%;height:100%;display:block;padding:7%;overflow:visible;transform-origin:50% 85%}
.cwd-fx{position:absolute;inset:0;display:block}
.cwd-intro .cwd-fx{animation:cwd-land .4s cubic-bezier(.3,1.5,.5,1) both;animation-delay:var(--d,0ms)}
.cwd-intro .cwd-shadow{animation:cwd-shadowin .46s ease-out both;animation-delay:var(--d,0ms)}
.cwd-ghost,.cwd-pending{opacity:.3;transition:opacity .12s}
.cwd-mustp .cwd-svg{animation:cwd-mustp .6s ease-in-out infinite alternate}
.cwd-path{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none;animation:cwd-fade .18s ease-out both}
.cwd-path-under{stroke:#0a0a0a;stroke-width:12;fill:none;stroke-linecap:round}
.cwd-path-line{stroke:var(--lime);stroke-width:6;fill:none;stroke-linecap:round}
.cwd-path-next .cwd-path-line{stroke-dasharray:8 6}
.cwd-path-next .cwd-path-under{opacity:.55}
.cwd-path-stop{fill:var(--lime);stroke:#0a0a0a;stroke-width:3}
.cwd-path-end{animation:cwd-pop .22s cubic-bezier(.34,1.56,.64,1) both}
.cwd-hint-nope{animation:cwd-nope .16s ease-out both!important}
.cwd-shine{position:absolute;inset:4%;border-radius:50%;border:6px solid var(--lime);opacity:0;animation:cwd-shine .3s ease-out both;animation-delay:calc(var(--delay,0ms) + var(--crown,250ms))}
.cwd-lifted .cwd-svg{animation:cwd-lift .22s cubic-bezier(.3,1.4,.5,1) both,cwd-bob 1.3s ease-in-out .22s infinite alternate}
.cwd-lifted .cwd-shadow{transform:translate(5%,8%) scale(.74);opacity:.16}
.cwd-topple .cwd-fx{animation:cwd-topple .8s cubic-bezier(.5,0,.7,1.3) both;animation-delay:var(--d,0ms)}
.cwd-topple .cwd-shadow{animation:cwd-fadeout .8s ease-in both;animation-delay:var(--d,0ms)}
.cwd-cheer .cwd-fx{animation:cwd-cheer .55s cubic-bezier(.3,1.5,.5,1) 3 both;animation-delay:calc(var(--d,0ms) + 250ms)}
.cwd-shrug .cwd-fx{animation:cwd-shrug .7s ease-in-out 2 both;animation-delay:var(--d,0ms)}

/* coroação: coroa cai do alto e quica, peça dá um pulo, faíscas e selo DAMA! */
.cwd-crowned .cwd-crown,.cwd-crowned .cwd-kbase{transform-box:fill-box;transform-origin:50% 50%;animation:cwd-pop .26s cubic-bezier(.34,1.56,.64,1) both;animation-delay:calc(var(--delay,0ms) + var(--crown,250ms))}
.cwd-crowned .cwd-fx{animation:cwd-kingspin .5s cubic-bezier(.65,0,.35,1) both;animation-delay:var(--delay,0ms)}
.cwd-sparks{z-index:9}
.cwd-sparks i{position:absolute;left:44%;top:35%;width:12%;height:30%;background:var(--lime);border:1.5px solid #0a0a0a;border-radius:2px;opacity:0;transform:rotate(var(--a));animation:cwd-spark .52s cubic-bezier(.15,.8,.3,1) both;animation-delay:calc(var(--delay,0ms) + var(--crown,250ms))}
.cwd-sparks i:nth-child(odd){height:20%;background:#fff}
.cwd-shockring{position:absolute;inset:6%;border-radius:50%;border:5px solid var(--lime);box-shadow:0 0 0 2px #0a0a0a;opacity:0;animation:cwd-bigshock .45s ease-out both;animation-delay:calc(var(--delay,0ms) + var(--crown,250ms))}
.cwd-kingtag{position:absolute;left:50%;bottom:92%;white-space:nowrap;font:900 clamp(12px,3.4vw,18px)/1 "Archivo",sans-serif;text-transform:uppercase;letter-spacing:.04em;background:var(--lime);color:var(--on-lime);border:2px solid #0a0a0a;border-radius:6px;padding:4px 8px;box-shadow:3px 3px 0 #0a0a0a;opacity:0;animation:cwd-tag .9s cubic-bezier(.3,1.4,.5,1) both;animation-delay:calc(var(--delay,0ms) + var(--crown,250ms))}

/* dama voando: ecos limão atrás dela */
.cwd-trail{z-index:2;opacity:0;transform-origin:50% 78%;will-change:transform,opacity}
.cwd-trail i{position:absolute;inset:14%;border-radius:50%;background:var(--lime);border:3px solid #0a0a0a;transform:scale(var(--ts,1))}

/* capturada: atingida, salta girando e cai no cemitério */
.cwd-capslot{position:absolute;inset:0;pointer-events:none;z-index:7}
.cwd-victim{z-index:8;opacity:0;will-change:transform,opacity}
.cwd-hit{z-index:9}
.cwd-burst{position:absolute;inset:8%;border-radius:50%;border:4px solid var(--lime);opacity:0;animation:cwd-shock .45s ease-out both;animation-delay:var(--delay,0ms)}
.cwd-hit i{position:absolute;left:45%;top:36%;width:10%;height:26%;background:#fff;border:1.5px solid #0a0a0a;border-radius:2px;opacity:0;transform:rotate(var(--a));animation:cwd-spark .5s cubic-bezier(.2,.8,.3,1) both;animation-delay:var(--delay,0ms);--r:300%}
.cwd-hit i:nth-child(even){background:var(--lime)}

/* cemitério com contador que salta */
.cwd-cem{display:flex;align-items:center;gap:8px;min-height:34px;padding:4px 12px 4px 8px;border:2px dashed var(--border-strong);border-radius:999px}
.cwd-cem-slots{display:flex;align-items:center;min-height:24px;padding-right:8px}
.cwd-chip{display:block;width:24px;height:24px;margin-right:-9px;flex:none}
.cwd-chip .cwd-svg{padding:0}
.cwd-chip-new{animation:cwd-chipin .45s cubic-bezier(.3,1.8,.5,1) both}
.cwd-cem-count{margin-left:auto;font:800 15px/1 "JetBrains Mono",monospace;display:inline-block;animation:cwd-count .55s cubic-bezier(.3,1.9,.5,1) both}

/* arrasto: sem filtro; sombra própria */
.cwd-drag{position:absolute;left:0;top:0;width:12.5%;height:12.5%;pointer-events:none;z-index:20;will-change:transform}
.cwd-drag-shadow{position:absolute;left:20%;right:4%;top:44%;bottom:-20%;border-radius:50%;background:#000;opacity:.22}
.cwd-drag-body{position:absolute;inset:0;transform:scale(1.24) rotate(-4deg)}

.cwd-hint{align-self:center;font:800 12px/1.2 "Archivo",sans-serif;text-transform:uppercase;letter-spacing:.06em;background:var(--lime);color:var(--on-lime);border:2px solid #0a0a0a;padding:5px 14px;border-radius:999px;animation:cwd-wiggle .5s ease-out both,cwd-hintpulse 1.2s ease-in-out .5s infinite alternate}

/* COMBO x2 / x3!: estrela limão atrás, cada um maior */
.cwd-combo{position:absolute;left:50%;top:40%;z-index:12;pointer-events:none;transform:translate(-50%,-50%) scale(var(--s,1))}
.cwd-combo-in{position:relative;isolation:isolate;display:block;white-space:nowrap;padding:.35em .5em;font:900 clamp(20px,6vw,42px)/1 "Archivo",sans-serif;font-stretch:75%;text-transform:uppercase;color:#fff;-webkit-text-stroke:2px #0a0a0a;paint-order:stroke;text-shadow:3px 3px 0 #0a0a0a;opacity:0;animation:cwd-comboblip 300ms cubic-bezier(.2,1.4,.4,1) both}
.cwd-combo-in:before,.cwd-combo-in:after{content:"";position:absolute;inset:-45% -4%;z-index:-1;clip-path:${STAR}}
.cwd-combo-in:before{background:#0a0a0a;transform:scale(1.08) rotate(8deg)}
.cwd-combo-in:after{background:var(--lime);transform:rotate(8deg)}
.cwd-combo-in b{color:var(--lime)}
.cwd-combo-last{animation-name:cwd-combo}

/* fim de jogo */
.cwd-end{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:#0a0a0ab3;border-radius:3px;animation:cwd-fade .25s both;overflow:hidden}
.cwd-end-card{background:#0a0a0a;color:#fff;border:3px solid #fff;border-radius:10px;padding:18px 22px;min-width:66%;text-align:center;box-shadow:6px 6px 0 #000;animation:cwd-slam .55s cubic-bezier(.2,1.5,.4,1) both}
.cwd-end-win .cwd-end-card{border-color:var(--lime)}
.cwd-end-loss .cwd-end-card{border-color:#ff4d3d}
.cwd-end-reason{font:700 11px/1.2 "JetBrains Mono",monospace;text-transform:uppercase;letter-spacing:.08em;color:#a6a6a6}
.cwd-end-title{font-size:44px;margin:4px 0 10px;font-weight:900;text-transform:uppercase}
.cwd-end-title span{display:inline-block;white-space:pre;animation:cwd-letter .5s cubic-bezier(.3,1.8,.5,1) both}
.cwd-end-win .cwd-end-title{color:var(--lime)}
.cwd-end-loss .cwd-end-title span{animation-name:cwd-letterdrop}
.cwd-end-stats{display:flex;justify-content:center;gap:16px;margin:0 0 14px}
.cwd-end-stats div{animation:cwd-rise .35s ease-out both}
.cwd-end-stats dt{font:700 10px/1 "JetBrains Mono",monospace;text-transform:uppercase;color:#8a8a8a}
.cwd-end-stats dd{margin:4px 0 0;font:800 24px/1 "JetBrains Mono",monospace}
.cwd-confetti{position:absolute;inset:0;pointer-events:none}
.cwd-confetti i{position:absolute;top:-8%;width:10px;height:14px;background:var(--lime);border:2px solid #0a0a0a;animation:cwd-fall 1.7s cubic-bezier(.3,.6,.4,1) both}
.cwd-confetti i:nth-child(3n){background:#fff}
.cwd-confetti i:nth-child(4n){width:7px;height:18px}

/* botões: pressionar elástico (afunda rápido, volta quicando) */
.cwd-btn{position:relative;isolation:isolate;border:2px solid #0a0a0a;border-radius:999px;background:#fff;color:#0a0a0a;font-weight:800;text-transform:uppercase;padding:10px 20px;box-shadow:0 4px 0 #6a6a6a;transition:transform .5s cubic-bezier(.25,2.4,.4,1),box-shadow .2s;-webkit-tap-highlight-color:transparent;animation:cwd-rise .4s ease-out .65s both}
.cwd-btn:hover{transform:translateY(-2px) scale(1.05)}
.cwd-btn:active{transform:translateY(3px) scale(.88,.82);box-shadow:0 1px 0 #6a6a6a;transition-duration:.07s}
.cwd-btn:after{content:"";position:absolute;inset:-2px;border-radius:inherit;border:2px solid var(--lime);opacity:0;pointer-events:none}
.cwd-btn:active:after{animation:cwd-btnring .45s ease-out}
.cwd-btn:focus-visible{outline:3px solid var(--lime);outline-offset:3px}

@keyframes cwd-sqin{from{transform:scale(.2) rotate(-30deg);opacity:0}to{transform:none;opacity:1}}
@keyframes cwd-dotin{0%{transform:scale(0);opacity:0}60%{transform:scale(1.45);opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes cwd-dotring{0%{transform:scale(.5);opacity:.9}100%{transform:scale(1.5);opacity:0}}
@keyframes cwd-ripple{0%{transform:scale(.6);opacity:1}100%{transform:scale(2.7);opacity:0}}
@keyframes cwd-ringpulse{from{transform:scale(.94);opacity:.5}to{transform:scale(1.04);opacity:1}}
@keyframes cwd-targetpulse{from{transform:scale(.9);opacity:.55}to{transform:scale(1.06);opacity:1}}
@keyframes cwd-spin{to{transform:rotate(360deg)}}
@keyframes cwd-xin{from{transform:scale(2.2) rotate(-40deg);opacity:0}to{transform:none;opacity:1}}
@keyframes cwd-lift{0%{transform:none}22%{transform:scale(1.18,.8)}58%{transform:translateY(-18%) scale(.9,1.15)}100%{transform:translateY(-10%) scale(1.1)}}
@keyframes cwd-bob{from{transform:translateY(-10%) scale(1.1)}to{transform:translateY(-14%) scale(1.08,1.12)}}
@keyframes cwd-pop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes cwd-fade{from{opacity:0}to{opacity:1}}
@keyframes cwd-fadeout{to{opacity:0}}
@keyframes cwd-shadowin{0%{transform:scale(.3);opacity:0}100%{transform:none;opacity:.3}}
@keyframes cwd-shock{0%{transform:scale(.3);opacity:1}100%{transform:scale(2);opacity:0}}
@keyframes cwd-crownfall{0%{transform:translateY(-430%) rotate(-28deg) scale(1.4);opacity:0}12%{opacity:1}55%{transform:translateY(0) rotate(4deg) scale(1.3,.65);opacity:1}72%{transform:translateY(-45%) rotate(-4deg) scale(.92,1.12)}86%{transform:translateY(0) scale(1.08,.92)}100%{transform:none;opacity:1}}
@keyframes cwd-kingpop{0%{transform:none}35%{transform:translateY(-12%) scale(1.22)}65%{transform:scale(.94,1.06)}100%{transform:none}}
@keyframes cwd-tag{0%{transform:translate(-50%,50%) scale(.2) rotate(8deg);opacity:0}22%{transform:translate(-50%,0) scale(1.25) rotate(-6deg);opacity:1}38%{transform:translate(-50%,0) scale(1) rotate(-3deg);opacity:1}80%{transform:translate(-50%,-10%) scale(1) rotate(-3deg);opacity:1}100%{transform:translate(-50%,-70%) scale(.9) rotate(-3deg);opacity:0}}
@keyframes cwd-land{0%{transform:translateY(-140%) scale(1.15);opacity:0}60%{transform:translateY(5%) scale(1.12,.84);opacity:1}80%{transform:translateY(-3%) scale(.96,1.05)}100%{transform:none}}
@keyframes cwd-topple{0%{transform:none}35%{transform:translateY(-10%) rotate(calc(var(--rot,1) * 12deg))}100%{transform:translate(calc(var(--rot,1) * 14%),8%) rotate(calc(var(--rot,1) * 70deg)) scale(.82,.5);opacity:.45}}
@keyframes cwd-cheer{0%{transform:none}35%{transform:translateY(-26%) scale(.92,1.1)}65%{transform:translateY(0) scale(1.14,.86)}100%{transform:none}}
@keyframes cwd-shrug{0%,100%{transform:none}25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}
@keyframes cwd-wiggle{0%{transform:scale(.6)}50%{transform:scale(1.1) rotate(-2deg)}100%{transform:none}}
@keyframes cwd-hintpulse{from{transform:none}to{transform:scale(1.04)}}
@keyframes cwd-slam{0%{transform:scale(2.2) rotate(-6deg);opacity:0}60%{transform:scale(.94) rotate(1deg);opacity:1}100%{transform:none}}
@keyframes cwd-rise{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
@keyframes cwd-letter{from{transform:translateY(-90%) scale(.3) rotate(-20deg);opacity:0}to{transform:none;opacity:1}}
@keyframes cwd-letterdrop{0%{transform:translateY(-60%);opacity:0}60%{transform:translateY(8%) rotate(3deg);opacity:1}100%{transform:rotate(calc(var(--rot,1) * 2deg));opacity:1}}
@keyframes cwd-bigshock{0%{transform:scale(.5);opacity:1}100%{transform:scale(3.2);opacity:0}}
@keyframes cwd-spark{0%{transform:rotate(var(--a)) translateY(-40%) scale(1);opacity:1}70%{opacity:1}100%{transform:rotate(var(--a)) translateY(calc(-1 * var(--r,300%))) scale(.15);opacity:0}}
@keyframes cwd-chipin{0%{transform:scale(1.8) rotate(-120deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes cwd-count{0%{transform:scale(2.6) rotate(-12deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes cwd-comboblip{0%{transform:scale(.2) rotate(-14deg);opacity:0}30%{transform:scale(1.3) rotate(4deg);opacity:1}55%{transform:scale(1) rotate(-2deg);opacity:1}88%{opacity:1}100%{transform:scale(1.5);opacity:0}}
@keyframes cwd-combo{0%{transform:scale(.2) rotate(-14deg);opacity:0}16%{transform:scale(1.45) rotate(5deg);opacity:1}30%{transform:scale(.94) rotate(-3deg);opacity:1}42%{transform:scale(1.08) rotate(-1deg)}75%{transform:scale(1);opacity:1}100%{transform:translateY(-45%) scale(.9);opacity:0}}
@keyframes cwd-fall{from{transform:translate(0,0) rotate(0)}to{transform:translate(var(--sway,0px),900%) rotate(560deg);opacity:.2}}
@keyframes cwd-btnring{0%{transform:scale(1);opacity:.9}100%{transform:scale(1.18,1.4);opacity:0}}
@keyframes cwd-mustp{from{transform:none}to{transform:scale(1.05)}}
@keyframes cwd-nope{0%,100%{transform:none}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
@keyframes cwd-shine{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.9);opacity:0}}
@keyframes cwd-kingspin{0%{transform:perspective(400px) rotateY(0)}50%{transform:perspective(400px) rotateY(180deg) scale(1.15)}100%{transform:perspective(400px) rotateY(360deg)}}
@media (prefers-reduced-motion: reduce){
  .cwd-root *,.cwd-root *:before,.cwd-root *:after{animation-duration:1ms!important;animation-delay:0ms!important;animation-iteration-count:1!important;transition:none!important}
  .cwd-confetti,.cwd-combo,.cwd-sparks,.cwd-path-end,.cwd-victim,.cwd-hit,.cwd-trail,.cwd-ripple,.cwd-kingtag{display:none}
  .cwd-target i{animation:none}
}
`;
