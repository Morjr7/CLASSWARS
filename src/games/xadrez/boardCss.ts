// Estilos do tabuleiro de xadrez (escopo "cwx-"). Cores da paleta do ClassWars: preto, branco, cinza; limão só no destaque.
export const BOARD_CSS = `
.cwx-root{width:100%;max-width:min(100cqw,620px,max(220px,calc(100cqh - 110px)));margin:0 auto;display:flex;flex-direction:column;gap:6px;user-select:none;-webkit-user-select:none}
.cwx-board{position:relative;width:100%;aspect-ratio:1/1;touch-action:none;border:3px solid #0a0a0a;border-radius:6px;overflow:hidden;box-shadow:0 0 0 2px var(--border-strong)}
.cwx-sq{position:absolute;width:12.5%;height:12.5%;border:0;padding:0;margin:0;outline:none;transition:background-color .15s}
.cwx-light{background-color:#ebe9df}
.cwx-dark{background-color:#7d7d76}
.cwx-wood .cwx-light{background:#f3e6cc url(/boards/wood-light.webp) center/cover}
.cwx-wood .cwx-dark{background:#8a3c1c url(/boards/wood-dark.webp) center/cover}
.cwx-wood .cwx-light .cwx-rank,.cwx-wood .cwx-light .cwx-file{color:#8a3c1c}
.cwx-wood .cwx-dark .cwx-rank,.cwx-wood .cwx-dark .cwx-file{color:#f3e6cc}
.cwx-board:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E\");background-size:120px;opacity:.16;mix-blend-mode:multiply}
.cwx-sq:focus-visible{box-shadow:inset 0 0 0 3px var(--lime);z-index:3}
.cwx-last.cwx-light{background-color:#dcef9c}
.cwx-last.cwx-dark{background-color:#a2b850}
.cwx-sel{box-shadow:inset 0 0 0 4px var(--lime)}
.cwx-pre{background:#4a4a46!important;box-shadow:inset 0 0 0 3px var(--lime)}
.cwx-hover{box-shadow:inset 0 0 0 4px #0a0a0a88}
.cwx-check{background-color:#ff4d3d!important}
.cwx-check:after{content:"";position:absolute;inset:8%;border-radius:50%;border:4px solid #fff;animation:cwx-checkring .9s ease-out infinite;pointer-events:none}
.cwx-rank,.cwx-file{position:absolute;font:800 clamp(8px,2.2vw,11px)/1 "JetBrains Mono",monospace;pointer-events:none;letter-spacing:-.02em;text-transform:uppercase;z-index:2}
.cwx-rank{top:4%;left:5%}.cwx-file{bottom:4%;right:6%}
.cwx-light .cwx-rank,.cwx-light .cwx-file{color:#7d7d76}.cwx-dark .cwx-rank,.cwx-dark .cwx-file{color:#ebe9df}
.cwx-dot{position:absolute;left:50%;top:50%;width:28%;height:28%;margin:-14% 0 0 -14%;border-radius:50%;background:#0a0a0a55;animation:cwx-pop .18s cubic-bezier(.3,1.6,.5,1) both;pointer-events:none}
.cwx-ring{position:absolute;inset:4%;border-radius:50%;border:5px solid #0a0a0a55;animation:cwx-pop .18s cubic-bezier(.3,1.6,.5,1) both;pointer-events:none}
.cwx-circle{position:absolute;inset:6%;border-radius:50%;border:4px solid var(--lime);opacity:.9;pointer-events:none;animation:cwx-pop .2s ease-out both}
.cwx-piece{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:2;will-change:transform}
.cwx-fx{display:block;width:100%;height:100%}
.cwx-intro .cwx-fx{animation:cwx-land .42s cubic-bezier(.3,1.5,.5,1) both;animation-delay:var(--d,0ms)}
.cwx-topple .cwx-fx{transform-origin:50% 88%;animation:cwx-topple .7s cubic-bezier(.5,0,.7,1.4) both;animation-delay:var(--d,0ms)}
.cwx-topple-k .cwx-fx{animation-duration:1s}
.cwx-svg{width:100%;height:100%;display:block;padding:5%;overflow:visible}
.cwx-ghost{opacity:.3}
.cwx-piece .cwx-svg{transition:transform .16s cubic-bezier(.3,1.6,.5,1),filter .16s}
.cwx-lifted .cwx-svg{transform:translateY(-7%) scale(1.1);filter:drop-shadow(0 6px 3px #0007)}
.cwx-promoted .cwx-svg{animation:cwx-promo-pop .5s cubic-bezier(.3,1.6,.5,1) both}
.cwx-drag{position:absolute;width:12.5%;height:12.5%;transform:translate(-50%,-62%) scale(1.22);pointer-events:none;z-index:20;filter:drop-shadow(0 10px 6px #0008);transition:transform .08s}
.cwx-burst{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:4}
.cwx-burst:before{content:"";position:absolute;inset:20%;border-radius:50%;border:4px solid var(--lime);animation:cwx-shock .45s ease-out both}
.cwx-burst i{position:absolute;left:44%;top:44%;width:12%;height:12%;background:#0a0a0a;border:2px solid var(--lime);clip-path:polygon(50% 0,100% 70%,20% 100%);transform:rotate(var(--a)) translateY(0);animation:cwx-shard .5s cubic-bezier(.2,.8,.3,1) both}
.cwx-check-badge{position:absolute;width:12.5%;height:12.5%;display:flex;align-items:flex-start;justify-content:center;pointer-events:none;z-index:6;font:900 11px/1 "Archivo",sans-serif;text-transform:uppercase;color:#fff;letter-spacing:.02em}
.cwx-check-badge{animation:cwx-badge 1.1s ease-out both}
.cwx-arrows{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:7}
.cwx-arrow{stroke-linecap:round;animation:cwx-fade .15s ease-out both}
.cwx-promo{position:absolute;inset:0;z-index:30;background:#0a0a0acc;animation:cwx-fade .15s both}
.cwx-promo-col{position:absolute;top:0;width:12.5%;display:flex;flex-direction:column;z-index:2}
.cwx-promo-btn{aspect-ratio:1/1;width:100%;border:0;background:#f2f2ee;border-bottom:2px solid #0a0a0a;transform-origin:50% 0;animation:cwx-fan .38s cubic-bezier(.3,1.5,.5,1) both;transition:transform .12s,background-color .12s}
.cwx-promo-btn:hover,.cwx-promo-btn:focus-visible{background:var(--lime);transform:scale(1.08)}
.cwx-promo-cancel{position:absolute;inset:0;background:transparent;border:0}
.cwx-captured{display:flex;align-items:center;min-height:24px;gap:0;flex-wrap:wrap}
.cwx-cap{width:20px;height:20px;margin-right:-6px;animation:cwx-pop .3s cubic-bezier(.3,1.6,.5,1) both}
.cwx-cap .cwx-svg{padding:0}
.cwx-cap svg *{stroke-width:3px}
.cwx-lead{animation:cwx-pop .35s cubic-bezier(.3,1.6,.5,1) both;margin-left:12px;font:700 12px/1 "JetBrains Mono",monospace;color:var(--text-2)}
.cwx-premove-chip{align-self:center;display:inline-flex;align-items:center;gap:6px;transition:transform .12s;border:2px solid var(--border-strong);background:var(--surface-2);color:var(--text);border-radius:999px;padding:4px 12px;font:700 12px/1.2 "JetBrains Mono",monospace;animation:cwx-pop .2s both}
.cwx-moves{display:flex;gap:6px;overflow-x:auto;list-style:none;margin:0;padding:4px 0;scrollbar-width:thin;font:600 12px/1.4 "JetBrains Mono",monospace;color:var(--text-2)}
.cwx-move{white-space:nowrap;padding:2px 6px;border-radius:4px}
.cwx-move-no{color:var(--text-3);margin-right:4px}
.cwx-move-last{background:var(--lime);color:var(--on-lime);animation:cwx-move-in .35s cubic-bezier(.3,1.5,.5,1) both}
.cwx-end{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:#0a0a0ab3;animation:cwx-fade .25s both;overflow:hidden}
.cwx-end-card{background:#0a0a0a;color:#fff;border:3px solid #fff;border-radius:10px;padding:18px 22px;min-width:66%;text-align:center;animation:cwx-slam .5s cubic-bezier(.2,1.5,.4,1) both}
.cwx-end-win .cwx-end-card{border-color:var(--lime)}
.cwx-end-loss .cwx-end-card{border-color:#ff4d3d}
.cwx-end-reason{font:700 11px/1.2 "JetBrains Mono",monospace;text-transform:uppercase;letter-spacing:.08em;color:#a6a6a6}
.cwx-end-title{font-size:44px;margin:4px 0 10px;font-stretch:75%;font-weight:900;text-transform:uppercase}
.cwx-end-win .cwx-end-title{color:var(--lime)}
.cwx-end-stats{display:flex;justify-content:center;gap:16px;margin:0 0 14px}
.cwx-end-stats div{animation:cwx-rise .35s ease-out both}
.cwx-end-stats dt{font:700 10px/1 "JetBrains Mono",monospace;text-transform:uppercase;color:#8a8a8a}
.cwx-end-stats dd{margin:4px 0 0;font:800 24px/1 "JetBrains Mono",monospace}
.cwx-end-btn{border:0;border-radius:999px;background:#fff;color:#0a0a0a;font-weight:800;text-transform:uppercase;padding:10px 18px;transition:transform .12s}
.cwx-end-btn:hover{transform:translateY(-2px) scale(1.04)}.cwx-end-btn:active{transform:scale(.96)}
.cwx-confetti{position:absolute;inset:0;pointer-events:none}
.cwx-confetti i{position:absolute;top:-8%;width:10px;height:14px;background:var(--lime);border:2px solid #0a0a0a;animation:cwx-fall 1.6s cubic-bezier(.3,.6,.4,1) both}
.cwx-confetti i:nth-child(3n){background:#fff}
.cwx-premove-chip:hover{transform:scale(1.05)}
@keyframes cwx-checkring{from{transform:scale(.55);opacity:1}to{transform:scale(1.15);opacity:0}}
@keyframes cwx-land{0%{transform:translateY(-140%) scale(1.15);opacity:0}60%{transform:translateY(6%) scale(1,.92);opacity:1}100%{transform:none}}
@keyframes cwx-topple{0%{transform:none}30%{transform:rotate(-8deg)}100%{transform:rotate(var(--rot,84deg)) translateY(-6%);opacity:.55}}
@keyframes cwx-pulse{from{box-shadow:inset 0 0 0 0 #fff0}to{box-shadow:inset 0 0 18px 4px #fff8}}
@keyframes cwx-pop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes cwx-fade{from{opacity:0}to{opacity:1}}
@keyframes cwx-shock{from{transform:scale(.2);opacity:1}to{transform:scale(1.6);opacity:0}}
@keyframes cwx-shard{from{transform:rotate(var(--a)) translateY(0) scale(1);opacity:1}to{transform:rotate(var(--a)) translateY(-260%) scale(.3);opacity:0}}
@keyframes cwx-badge{0%{transform:translateY(10%) scale(.5);opacity:0}25%{transform:translateY(-40%) scale(1.25);opacity:1}100%{transform:translateY(-55%) scale(1);opacity:0}}
@keyframes cwx-drop{from{transform:translateY(-40%) scale(.6);opacity:0}to{transform:none;opacity:1}}
@keyframes cwx-promo-pop{0%{transform:scale(.4) rotate(-20deg)}70%{transform:scale(1.25) rotate(6deg)}100%{transform:none}}
@keyframes cwx-slam{0%{transform:scale(2.2) rotate(-6deg);opacity:0}60%{transform:scale(.94) rotate(1deg);opacity:1}100%{transform:none}}
@keyframes cwx-rise{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
.cwx-trail{position:absolute;height:3.2%;margin-top:-1.6%;transform-origin:0 50%;background:var(--lime);opacity:0;border-radius:999px;pointer-events:none;z-index:1;animation:cwx-trail .55s ease-out both}
.cwx-flyout{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:8;animation:cwx-flyout .75s cubic-bezier(.3,.1,.5,1) both}
.cwx-flyout .cwx-svg{filter:drop-shadow(0 6px 3px #0008)}
.cwx-mate .cwx-piece:not(.cwx-topple) .cwx-svg{animation:cwx-mate-glow 1.4s ease-in-out .2s both}
.cwx-end-card{position:relative}
.cwx-end-card:after{content:"";position:absolute;inset:-10px;border:3px solid currentColor;border-radius:14px;opacity:0;animation:cwx-stamp-ring .6s ease-out .25s both}
.cwx-cap:last-child{animation:cwx-cap-in .5s cubic-bezier(.3,1.6,.5,1) both}
.cwx-bar{display:flex;align-items:center;justify-content:space-between;gap:8px}
.cwx-tool{flex:none;width:36px;height:36px;display:grid;place-items:center;border:2px solid var(--border-strong);border-radius:10px;background:var(--surface-2);color:var(--text);box-shadow:0 3px 0 var(--border-strong);transition:transform .1s,box-shadow .1s,background-color .15s}
.cwx-tool:hover{transform:translateY(-1px);box-shadow:0 4px 0 var(--border-strong)}
.cwx-tool:active{transform:translateY(3px);box-shadow:0 0 0 var(--border-strong)}
.cwx-tool[aria-pressed=true]{background:var(--lime);color:var(--on-lime);border-color:#0a0a0a}
.cwx-tool:focus-visible{outline:3px solid var(--lime);outline-offset:2px}
.cwx-tool-ico{display:grid}
.cwx-spin{animation:cwx-spin .45s cubic-bezier(.3,1.4,.5,1) both}
@keyframes cwx-spin{from{transform:rotate(-180deg) scale(.6)}to{transform:none}}
.cwx-promo-up{top:auto;bottom:0;flex-direction:column-reverse}
.cwx-promo-up .cwx-promo-btn{transform-origin:50% 100%;--dir:1}
.cwx-promo-btn:first-child{box-shadow:inset 0 0 0 3px var(--lime)}
.cwx-promo-burst{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:5}
.cwx-promo-burst:before{content:"";position:absolute;inset:-30%;border-radius:50%;background:#fff;opacity:0;animation:cwx-flash .55s ease-out both}
.cwx-promo-burst:after{content:"";position:absolute;inset:10%;border-radius:50%;border:4px solid var(--lime);animation:cwx-shock .6s ease-out both}
.cwx-promo-burst i{position:absolute;left:46%;top:30%;width:8%;height:40%;background:var(--lime);border:1.5px solid #0a0a0a;border-radius:2px;transform-origin:50% 50%;animation:cwx-ray .6s cubic-bezier(.2,.8,.3,1) both}
.cwx-promo-burst i:nth-child(odd){background:#fff}
.cwx-castle-badge{color:var(--lime);text-shadow:0 2px 0 #0a0a0a}
@keyframes cwx-fan{from{transform:translateY(calc(var(--k) * var(--dir,-1) * 100%)) rotate(calc(var(--k) * -16deg)) scale(.7);opacity:0}to{transform:none;opacity:1}}
@keyframes cwx-flash{0%{opacity:.85;transform:scale(.3)}100%{opacity:0;transform:scale(1.2)}}
@keyframes cwx-ray{0%{transform:rotate(var(--a)) translateY(0) scaleY(.2);opacity:1}60%{opacity:1}100%{transform:rotate(var(--a)) translateY(-190%) scaleY(1);opacity:0}}
@keyframes cwx-move-in{0%{transform:translateX(24px) scale(.7);opacity:0}100%{transform:none;opacity:1}}
@media (min-width:900px) and (orientation:landscape){.cwx-root{max-width:min(100cqw,max(300px,calc(100cqh - 110px)))}}
@keyframes cwx-trail{0%{opacity:0;clip-path:inset(0 100% 0 0)}25%{opacity:.75;clip-path:inset(0 0 0 0)}100%{opacity:0;clip-path:inset(0 0 0 100%)}}
@keyframes cwx-flyout{0%{transform:translate(0,0) rotate(0) scale(1);opacity:1}35%{transform:translate(calc(var(--fx) * .3),-90%) rotate(200deg) scale(1.1);opacity:1}100%{transform:translate(var(--fx),120%) rotate(620deg) scale(.4);opacity:0}}
@keyframes cwx-mate-glow{0%,100%{transform:none}50%{transform:translateY(-4%) scale(1.06)}}
@keyframes cwx-stamp-ring{from{transform:scale(.8);opacity:.9}to{transform:scale(1.25);opacity:0}}
@keyframes cwx-cap-in{0%{transform:translateY(-120%) rotate(-180deg) scale(.3);opacity:0}100%{transform:none;opacity:1}}
@keyframes cwx-fall{from{transform:translateY(0) rotate(0)}to{transform:translateY(900%) rotate(540deg);opacity:.2}}
.cwx-last{background-image:linear-gradient(rgb(198 244 50 / .42),rgb(198 244 50 / .42))}
.cwx-sel{background-image:linear-gradient(rgb(198 244 50 / .6),rgb(198 244 50 / .6))}
.cwx-check{background-color:rgb(229 52 43 / .85)!important}
.cwx-own{cursor:grab}
.cwx-rank{top:4%;right:6%;left:auto}.cwx-file{bottom:4%;left:6%;right:auto}
.cwx-dot{width:38%;height:38%;margin:-19% 0 0 -19%;background:rgb(10 10 10 / .32)}
.cwx-ring{inset:0;border:0;background:radial-gradient(transparent 79%,rgb(10 10 10 / .38) 80%)}
@media (hover:hover){.cwx-target:hover{background-image:linear-gradient(rgb(198 244 50 / .35),rgb(198 244 50 / .35))}}
.cwx-check-ring{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:1;border-radius:50%;box-shadow:inset 0 0 0 4px #e5342b;animation:cwx-chk 300ms ease-out 2}
@keyframes cwx-chk{50%{transform:scale(1.15)}}
.cwx-fading{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:1;animation:cwx-fading 320ms linear both}
@keyframes cwx-fading{0%,62%{opacity:.5;transform:none}100%{opacity:0;transform:scale(.6)}}
.cwx-instant .cwx-fading{animation-duration:120ms}
.cwx-burst,.cwx-burst:before,.cwx-burst i{animation-delay:var(--hit,0ms)!important}
.cwx-points{position:absolute;width:12.5%;height:12.5%;display:grid;place-items:center;pointer-events:none;z-index:9;font:900 16px/1 "JetBrains Mono",monospace;color:var(--lime);text-shadow:0 2px 0 #0a0a0a;animation:cwx-float 700ms ease-out var(--hit,0ms) both}
.cwx-points-opp{color:#fff}
@keyframes cwx-float{0%{opacity:0;transform:scale(.5)}20%{opacity:1;transform:translateY(-20%) scale(1.2)}100%{opacity:0;transform:translateY(-90%)}}
.cwx-swap{display:block;width:100%;height:100%;animation:cwx-swap 240ms cubic-bezier(.2,.8,.2,1) both}.cwx-swapless{display:block;width:100%;height:100%}
@keyframes cwx-swap{from{transform:scale(.4) rotate(-20deg);opacity:0}to{transform:none;opacity:1}}
.cwx-arrow-line{stroke-dasharray:1;animation:cwx-draw 160ms ease-out both}.cwx-arrow{opacity:.85}.cwx-arrow-preview{opacity:.45}
@keyframes cwx-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.cwx-brush-white{border-color:#fff}
.cwx-tools{display:flex;gap:6px}.cwx-tool-piece{width:22px;height:22px}.cwx-hop{animation:cwx-spin .3s both}
.cwx-cap-group{display:inline-flex;margin-right:10px}.cwx-cap{width:18px;height:18px}
.cwx-chip-piece{width:18px;height:18px}.cwx-premove-tag{opacity:.7}
.cwx-history{display:flex;align-items:center;gap:4px}.cwx-history .cwx-moves{flex:1}
.cwx-pair{display:flex;align-items:center;gap:2px;white-space:nowrap}
.cwx-mv{display:inline-flex;align-items:center;gap:1px;border:0;background:transparent;color:var(--text);font:inherit;padding:2px 6px;border-radius:4px;transition:background-color 150ms,transform 90ms}
.cwx-mv:hover{background:var(--surface-2)}.cwx-mv:active{transform:scale(.94)}
.cwx-mv-cur{background:var(--lime)!important;color:var(--on-lime)}.cwx-mv-new{animation:cwx-move-in 260ms cubic-bezier(.3,1.5,.5,1) both}
.cwx-mv-check{font-weight:800}.cwx-mv-empty{color:var(--text-3)}.cwx-mv-fig{width:16px;height:16px}
.cwx-nav{flex:none;width:30px;height:30px;display:grid;place-items:center;border:2px solid var(--border-strong);border-radius:8px;background:var(--surface-2);color:var(--text);box-shadow:0 2px 0 var(--border-strong);transition:transform 90ms}
.cwx-nav:active{transform:translateY(2px);box-shadow:none}.cwx-nav:disabled{opacity:.35}
.cwx-nav-live{background:var(--lime);color:var(--on-lime);animation:cwx-pop .3s both}
.cwx-review-pill{position:absolute;top:6px;left:50%;transform:translateX(-50%);z-index:35;display:flex;gap:8px;border:2px solid #0a0a0a;border-radius:999px;background:#fff;color:#0a0a0a;font:800 11px/1 "JetBrains Mono",monospace;padding:6px 10px;text-transform:uppercase}
.cwx-review-pill span{color:#0a0a0a;background:var(--lime);border-radius:999px;padding:0 6px}
.cwx-confetti i{animation-name:cwx-fall2}
@keyframes cwx-fall2{from{transform:translate(0,0) rotate(0)}to{transform:translate(var(--dx,0),900%) rotate(var(--r,540deg));opacity:.2}}
.cwx-intro .cwx-fx{animation-duration:.38s}
.cwx-cap:last-child{animation-duration:.3s}
@media (prefers-reduced-motion: reduce){
  .cwx-root *,.cwx-root *:before,.cwx-root *:after{animation-duration:1ms!important;animation-iteration-count:1!important;transition:none!important}
  .cwx-confetti,.cwx-burst,.cwx-trail,.cwx-flyout,.cwx-promo-burst{display:none}
}

.cwx-wood .cwx-last.cwx-light{background-image:linear-gradient(rgb(198 244 50 / .42),rgb(198 244 50 / .42)),url(/boards/wood-light.webp)}
.cwx-wood .cwx-last.cwx-dark{background-image:linear-gradient(rgb(198 244 50 / .42),rgb(198 244 50 / .42)),url(/boards/wood-dark.webp)}
.cwx-wood .cwx-sel.cwx-light{background-image:linear-gradient(rgb(198 244 50 / .6),rgb(198 244 50 / .6)),url(/boards/wood-light.webp)}
.cwx-wood .cwx-sel.cwx-dark{background-image:linear-gradient(rgb(198 244 50 / .6),rgb(198 244 50 / .6)),url(/boards/wood-dark.webp)}
.cwx-logo{position:absolute;left:50%;top:50%;z-index:1;pointer-events:none;white-space:nowrap;transform:translate(-50%,-50%) rotate(-17deg);font:900 clamp(40px,13cqw,120px)/1 "Archivo Black","Archivo",sans-serif;letter-spacing:-.02em;color:rgb(255 248 232 / .55);text-shadow:0 6px 14px rgb(0 0 0 / .35);filter:blur(1.2px);container-type:normal}
.cwx-logo b{color:rgb(198 244 50 / .6);font-weight:900}
.cwx-board{container-type:inline-size}
`;

/* Acessibilidade: mantém foco, seleção e xeque distinguíveis em temas de alto contraste do sistema. */
@media (forced-colors: active) {
  .cwx-sq:focus-visible {
    outline: 3px solid Highlight;
    outline-offset: -3px;
  }
  .cwx-sel {
    outline: 3px solid Highlight;
    outline-offset: -3px;
  }
  .cwx-last {
    outline: 2px dashed CanvasText;
    outline-offset: -2px;
  }
  .cwx-check,
  .cwx-check-ring {
    outline: 3px solid Highlight;
    outline-offset: -3px;
  }
  .cwx-tool:focus-visible,
  .cwx-nav:focus-visible,
  .cwx-mv:focus-visible,
  .cwx-promo-btn:focus-visible {
    outline: 3px solid Highlight;
    outline-offset: 2px;
  }
}
