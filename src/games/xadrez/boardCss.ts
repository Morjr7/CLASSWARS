// Estilos do tabuleiro de xadrez (escopo "cwx-"). Cores da paleta do ClassWars: preto, branco, cinza; limão só no destaque.
export const BOARD_CSS = `
.cwx-root{width:100%;max-width:min(92vw,620px);margin:0 auto;display:flex;flex-direction:column;gap:6px;user-select:none;-webkit-user-select:none}
.cwx-board{position:relative;width:100%;aspect-ratio:1/1;touch-action:none;border:3px solid #0a0a0a;border-radius:6px;overflow:hidden;box-shadow:0 0 0 2px var(--border-strong)}
.cwx-sq{position:absolute;width:12.5%;height:12.5%;border:0;padding:0;margin:0;outline:none;transition:background-color .15s}
.cwx-light{background:#e4e4de}
.cwx-dark{background:#8c8c86}
.cwx-sq:focus-visible{box-shadow:inset 0 0 0 3px var(--lime);z-index:3}
.cwx-last.cwx-light{background:#d9ec9a}
.cwx-last.cwx-dark{background:#a3b75a}
.cwx-sel{box-shadow:inset 0 0 0 4px var(--lime)}
.cwx-pre{background:#4a4a46!important;box-shadow:inset 0 0 0 3px var(--lime)}
.cwx-hover{box-shadow:inset 0 0 0 4px #0a0a0a88}
.cwx-check{background:#ff4d3d!important;animation:cwx-pulse 0.9s ease-in-out infinite alternate}
.cwx-rank,.cwx-file{position:absolute;font:700 10px/1 "JetBrains Mono",monospace;pointer-events:none;opacity:.8}
.cwx-rank{top:3px;left:3px}.cwx-file{bottom:3px;right:4px}
.cwx-light .cwx-rank,.cwx-light .cwx-file{color:#6f6f6a}.cwx-dark .cwx-rank,.cwx-dark .cwx-file{color:#ececE6}
.cwx-dot{position:absolute;left:50%;top:50%;width:28%;height:28%;margin:-14% 0 0 -14%;border-radius:50%;background:#0a0a0a55;animation:cwx-pop .18s cubic-bezier(.3,1.6,.5,1) both;pointer-events:none}
.cwx-ring{position:absolute;inset:4%;border-radius:50%;border:5px solid #0a0a0a55;animation:cwx-pop .18s cubic-bezier(.3,1.6,.5,1) both;pointer-events:none}
.cwx-circle{position:absolute;inset:6%;border-radius:50%;border:4px solid var(--lime);opacity:.9;pointer-events:none;animation:cwx-pop .2s ease-out both}
.cwx-piece{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:2;will-change:transform}
.cwx-svg{width:100%;height:100%;display:block;padding:6%}
.cwx-ghost{opacity:.3}
.cwx-piece .cwx-svg{transition:transform .16s cubic-bezier(.3,1.6,.5,1),filter .16s}
.cwx-lifted .cwx-svg{transform:translateY(-7%) scale(1.1);filter:drop-shadow(0 6px 3px #0007)}
.cwx-promoted .cwx-svg{animation:cwx-promo-pop .5s cubic-bezier(.3,1.6,.5,1) both}
.cwx-drag{position:absolute;width:12.5%;height:12.5%;transform:translate(-50%,-62%) scale(1.22);pointer-events:none;z-index:20;filter:drop-shadow(0 10px 6px #0008);transition:transform .08s}
.cwx-burst{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:4}
.cwx-burst:before{content:"";position:absolute;inset:20%;border-radius:50%;border:4px solid var(--lime);animation:cwx-shock .45s ease-out both}
.cwx-burst i{position:absolute;left:50%;top:50%;width:12%;height:12%;background:#0a0a0a;border:2px solid var(--lime);transform:rotate(var(--a)) translateY(0);animation:cwx-shard .5s cubic-bezier(.2,.8,.3,1) both}
.cwx-check-badge{position:absolute;width:12.5%;height:12.5%;display:flex;align-items:flex-start;justify-content:center;pointer-events:none;z-index:6;font:900 11px/1 "Archivo",sans-serif;text-transform:uppercase;color:#fff;letter-spacing:.02em}
.cwx-check-badge{animation:cwx-badge 1.1s ease-out both}
.cwx-arrows{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:7}
.cwx-arrow{stroke-linecap:round;animation:cwx-fade .15s ease-out both}
.cwx-promo{position:absolute;inset:0;z-index:30;background:#0a0a0acc;animation:cwx-fade .15s both}
.cwx-promo-col{position:absolute;top:0;width:12.5%;display:flex;flex-direction:column;z-index:2}
.cwx-promo-btn{aspect-ratio:1/1;width:100%;border:0;background:#f2f2ee;border-bottom:2px solid #0a0a0a;animation:cwx-drop .25s cubic-bezier(.3,1.5,.5,1) both;transition:transform .12s,background-color .12s}
.cwx-promo-btn:hover,.cwx-promo-btn:focus-visible{background:var(--lime);transform:scale(1.08)}
.cwx-promo-cancel{position:absolute;inset:0;background:transparent;border:0}
.cwx-captured{display:flex;align-items:center;min-height:24px;gap:0;flex-wrap:wrap}
.cwx-cap{width:20px;height:20px;margin-right:-6px;animation:cwx-pop .3s cubic-bezier(.3,1.6,.5,1) both}
.cwx-cap .cwx-svg{padding:0}
.cwx-cap svg *{stroke-width:3px}
.cwx-lead{margin-left:12px;font:700 12px/1 "JetBrains Mono",monospace;color:var(--text-2)}
.cwx-premove-chip{align-self:center;display:inline-flex;align-items:center;gap:6px;transition:transform .12s;border:2px solid var(--border-strong);background:var(--surface-2);color:var(--text);border-radius:999px;padding:4px 12px;font:700 12px/1.2 "JetBrains Mono",monospace;animation:cwx-pop .2s both}
.cwx-moves{display:flex;gap:6px;overflow-x:auto;list-style:none;margin:0;padding:4px 0;scrollbar-width:thin;font:600 12px/1.4 "JetBrains Mono",monospace;color:var(--text-2)}
.cwx-move{white-space:nowrap;padding:2px 6px;border-radius:4px}
.cwx-move-no{color:var(--text-3);margin-right:4px}
.cwx-move-last{background:var(--lime);color:var(--on-lime);animation:cwx-pop .25s both}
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
@keyframes cwx-fall{from{transform:translateY(0) rotate(0)}to{transform:translateY(900%) rotate(540deg);opacity:.2}}
@media (prefers-reduced-motion: reduce){
  .cwx-root *,.cwx-root *:before{animation-duration:1ms!important;animation-iteration-count:1!important;transition:none!important}
  .cwx-confetti,.cwx-burst{display:none}
}
`;
