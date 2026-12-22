// Estilos do tabuleiro de damas (escopo "cwd-"). Preto, branco e cinza; limão só no destaque.
export const DAMAS_CSS = `
.cwd-root{width:100%;max-width:min(92vw,620px);margin:0 auto;display:flex;flex-direction:column;gap:6px;user-select:none;-webkit-user-select:none}
.cwd-board{position:relative;width:100%;aspect-ratio:1/1;touch-action:none;border:3px solid #0a0a0a;border-radius:6px;overflow:hidden;box-shadow:0 0 0 2px var(--border-strong)}
.cwd-sq{position:absolute;width:12.5%;height:12.5%;border:0;padding:0;margin:0;outline:none;transition:background-color .15s}
.cwd-sq:disabled{opacity:1;cursor:default}
.cwd-light{background:#e4e4de}
.cwd-dark{background:#5e5e5a}
.cwd-sq:focus-visible{box-shadow:inset 0 0 0 3px var(--lime);z-index:3}
.cwd-last.cwd-dark{background:#7f8f45}
.cwd-sel{box-shadow:inset 0 0 0 4px var(--lime)}
.cwd-must{animation:cwd-must 0.8s ease-in-out infinite alternate}
.cwd-rank,.cwd-file{position:absolute;font:700 10px/1 "JetBrains Mono",monospace;pointer-events:none;opacity:.8}
.cwd-rank{top:3px;left:3px}.cwd-file{bottom:3px;right:4px}
.cwd-light .cwd-rank,.cwd-light .cwd-file{color:#6f6f6a}.cwd-dark .cwd-rank,.cwd-dark .cwd-file{color:#e4e4de}
.cwd-dot{position:absolute;left:50%;top:50%;width:30%;height:30%;margin:-15% 0 0 -15%;border-radius:50%;background:#0a0a0a77;animation:cwd-pop .18s cubic-bezier(.3,1.6,.5,1) both;pointer-events:none}
.cwd-dot-cap{background:var(--lime);box-shadow:0 0 0 3px #0a0a0a}
.cwd-x{position:absolute;inset:30%;pointer-events:none;z-index:5}
.cwd-x:before,.cwd-x:after{content:"";position:absolute;left:45%;top:-10%;width:10%;height:120%;background:#ff4d3d;border-radius:2px;transform:rotate(45deg)}
.cwd-x:after{transform:rotate(-45deg)}
.cwd-piece,.cwd-victim{position:absolute;width:12.5%;height:12.5%;pointer-events:none;z-index:2;will-change:transform}
.cwd-svg{width:100%;height:100%;display:block;padding:8%}
.cwd-ghost{opacity:.3}
.cwd-piece .cwd-svg{transition:transform .16s cubic-bezier(.3,1.6,.5,1),filter .16s}
.cwd-lifted .cwd-svg{transform:translateY(-7%) scale(1.1);filter:drop-shadow(0 6px 3px #0007)}
.cwd-crowned .cwd-crown{transform-origin:50% 48%;animation:cwd-crown .55s cubic-bezier(.3,1.7,.5,1) both;animation-delay:var(--delay,0ms)}
.cwd-crowned .cwd-svg{animation:cwd-flash .5s ease-out both;animation-delay:var(--delay,0ms)}
.cwd-victim{z-index:1;animation:cwd-vanish .28s ease-in both}
.cwd-burst{position:absolute;inset:14%;border-radius:50%;border:4px solid var(--lime);animation:cwd-shock .45s ease-out both;opacity:0}
.cwd-drag{position:absolute;width:12.5%;height:12.5%;transform:translate(-50%,-62%) scale(1.22);pointer-events:none;z-index:20;filter:drop-shadow(0 10px 6px #0008)}
.cwd-tally{display:flex;min-height:22px;align-items:center}
.cwd-tally-chip{width:20px;height:20px;margin-right:-7px;animation:cwd-pop .3s cubic-bezier(.3,1.6,.5,1) both}
.cwd-tally-chip .cwd-svg{padding:0}
.cwd-hint{align-self:center;font:800 12px/1.2 "Archivo",sans-serif;text-transform:uppercase;letter-spacing:.06em;background:var(--lime);color:var(--on-lime);padding:4px 12px;border-radius:999px;animation:cwd-wiggle .5s ease-out both}
.cwd-end{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:#0a0a0ab3;animation:cwd-fade .25s both;overflow:hidden}
.cwd-end-card{background:#0a0a0a;color:#fff;border:3px solid #fff;border-radius:10px;padding:18px 22px;min-width:66%;text-align:center;animation:cwd-slam .5s cubic-bezier(.2,1.5,.4,1) both}
.cwd-end-win .cwd-end-card{border-color:var(--lime)}
.cwd-end-loss .cwd-end-card{border-color:#ff4d3d}
.cwd-end-reason{font:700 11px/1.2 "JetBrains Mono",monospace;text-transform:uppercase;letter-spacing:.08em;color:#a6a6a6}
.cwd-end-title{font-size:44px;margin:4px 0 10px;font-weight:900;text-transform:uppercase}
.cwd-end-win .cwd-end-title{color:var(--lime)}
.cwd-end-stats{display:flex;justify-content:center;gap:16px;margin:0 0 14px}
.cwd-end-stats div{animation:cwd-rise .35s ease-out both}
.cwd-end-stats dt{font:700 10px/1 "JetBrains Mono",monospace;text-transform:uppercase;color:#8a8a8a}
.cwd-end-stats dd{margin:4px 0 0;font:800 24px/1 "JetBrains Mono",monospace}
.cwd-end-btn{border:0;border-radius:999px;background:#fff;color:#0a0a0a;font-weight:800;text-transform:uppercase;padding:10px 18px;transition:transform .12s}
.cwd-end-btn:hover{transform:translateY(-2px) scale(1.04)}.cwd-end-btn:active{transform:scale(.96)}
.cwd-confetti{position:absolute;inset:0;pointer-events:none}
.cwd-confetti i{position:absolute;top:-8%;width:10px;height:14px;background:var(--lime);border:2px solid #0a0a0a;animation:cwd-fall 1.6s cubic-bezier(.3,.6,.4,1) both}
.cwd-confetti i:nth-child(3n){background:#fff}
@keyframes cwd-must{from{box-shadow:inset 0 0 0 0 #c8f13500}to{box-shadow:inset 0 0 0 4px #c8f135}}
@keyframes cwd-pop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes cwd-fade{from{opacity:0}to{opacity:1}}
@keyframes cwd-vanish{0%{transform:scale(1);opacity:1}40%{transform:scale(1.18);opacity:1}100%{transform:scale(0);opacity:0}}
@keyframes cwd-shock{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.7);opacity:0}}
@keyframes cwd-crown{0%{transform:scale(0) rotate(-30deg)}100%{transform:none}}
@keyframes cwd-flash{0%{filter:brightness(1)}40%{filter:brightness(1.8)}100%{filter:none}}
@keyframes cwd-wiggle{0%{transform:scale(.6)}50%{transform:scale(1.1) rotate(-2deg)}100%{transform:none}}
@keyframes cwd-slam{0%{transform:scale(2.2) rotate(-6deg);opacity:0}60%{transform:scale(.94) rotate(1deg);opacity:1}100%{transform:none}}
@keyframes cwd-rise{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
@keyframes cwd-fall{from{transform:translateY(0) rotate(0)}to{transform:translateY(900%) rotate(540deg);opacity:.2}}
@media (prefers-reduced-motion: reduce){
  .cwd-root *,.cwd-root *:before,.cwd-root *:after{animation-duration:1ms!important;animation-delay:0ms!important;animation-iteration-count:1!important;transition:none!important}
  .cwd-confetti{display:none}
}
`;
