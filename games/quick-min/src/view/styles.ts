/** All Quick Min CSS. Cards are keycaps that share the free height, so the screen is always full. */
export const QUICK_MIN_CSS = `
.quick-min-container{position:relative;width:100%;height:100%;display:flex;flex-direction:column;box-sizing:border-box;
  padding:calc(var(--safe-top,0px) + 64px) var(--space-4,16px) calc(var(--safe-bottom,0px) + 16px);gap:12px;color:#F3F4F6;
  background:radial-gradient(120% 60% at 50% 0%,rgba(99,102,241,.28),transparent 70%),radial-gradient(90% 50% at 50% 100%,rgba(16,185,129,.16),transparent 70%),#0A0E1A;
  user-select:none;touch-action:manipulation;overflow:hidden;font-family:var(--font-ui,system-ui,sans-serif)}
.qm-hud{display:flex;flex-direction:column;gap:10px}
.qm-hud-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
.qm-score-box{display:flex;flex-direction:column;min-width:96px}
.qm-label{font-size:10px;font-weight:800;color:#94A3B8;letter-spacing:1px}
.qm-score-val{font-family:var(--font-display,system-ui);font-size:34px;line-height:1;font-weight:800;color:#fff;font-variant-numeric:tabular-nums}
.qm-score-val.pop{animation:qmScore .35s cubic-bezier(.34,1.56,.64,1)}
.qm-streak-pill{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:800;padding:6px 12px;border-radius:999px;
  background:#1B2440;color:#94A3B8;border:0;transition:all .2s}
.qm-streak-pill.active{background:linear-gradient(135deg,#F97316,#EF4444);color:#fff;border-color:#FDBA74;box-shadow:0 0 18px rgba(249,115,22,.55);animation:qmBeat 1s ease-in-out infinite}
.qm-status-box{min-width:96px;display:flex;justify-content:flex-end}
.qm-chip{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:800;padding:6px 12px;border-radius:12px;background:#141B33;border:0;font-variant-numeric:tabular-nums}
.qm-chip.urgent{color:#FCA5A5;border-color:#EF4444;animation:qmBeat .5s ease-in-out infinite}
.qm-lives{display:flex;gap:6px}
.qm-life{color:#38BDF8;transition:all .25s}
.qm-life svg{fill:currentColor;fill-opacity:.25;filter:drop-shadow(0 0 5px rgba(56,189,248,.6))}
.qm-life.dead{color:#475569;transform:scale(.85)}
.qm-life.dead svg{fill-opacity:0;filter:none}
.qm-progress-track{height:10px;border-radius:6px;background:#141B33;overflow:hidden;border:0}
.qm-progress-fill{height:100%;border-radius:6px;box-shadow:0 0 12px currentColor;transition:width .08s linear,background-color .2s;position:relative}
.qm-progress-fill::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.5),transparent 70%);transform:translateX(-100%);animation:qmSheen 2.2s ease-in-out infinite;animation-play-state:var(--ambient,running)}
.qm-prompt-bar{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border-radius:14px;
  background:linear-gradient(135deg,rgba(99,102,241,.25),rgba(236,72,153,.18));border:0}
.qm-prompt-icon{color:#FBBF24;flex-shrink:0}
.qm-prompt-text{font-size:13px;font-weight:800;letter-spacing:.8px;text-transform:uppercase}
.qm-board-wrap{flex:1;min-height:0;display:flex;align-items:stretch;justify-content:center}
.qm-board{width:100%;max-width:440px;display:grid;gap:14px;height:100%;max-height:760px;align-self:center;grid-auto-rows:minmax(84px,1fr)}
.qm-board.count-3{grid-template-columns:1fr}
.qm-board.count-4,.qm-board.count-6{grid-template-columns:1fr 1fr}
.qm-card{--c:#6366F1;--d:#312E81;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
  padding:10px;border:0;border-radius:22px;cursor:pointer;outline:none;color:#fff;overflow:hidden;
  background:linear-gradient(165deg,color-mix(in srgb,var(--c) 55%,#1B2342),#141B33 85%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -6px 0 var(--d),0 10px 22px rgba(0,0,0,.45);
  transition:transform .09s ease,box-shadow .09s ease,filter .2s;animation:qmIn .42s cubic-bezier(.34,1.56,.64,1) both;animation-delay:calc(var(--i,0) * var(--stagger,60ms))}
.qm-card:nth-child(4n+1){--c:#6366F1;--d:#25226A}
.qm-card:nth-child(4n+2){--c:#EC4899;--d:#6B1646}
.qm-card:nth-child(4n+3){--c:#F59E0B;--d:#6B4106}
.qm-card:nth-child(4n+4){--c:#10B981;--d:#064E3B}
.qm-card::before{content:'';position:absolute;inset:0 0 auto 0;height:46%;background:linear-gradient(180deg,rgba(255,255,255,.2),transparent);pointer-events:none}
.qm-card:active{transform:translateY(5px);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -1px 0 var(--d),0 4px 10px rgba(0,0,0,.4)}
.qm-card-expr{position:relative;font-family:var(--font-display,system-ui);font-size:clamp(24px,8vw,40px);font-weight:800;text-align:center;letter-spacing:-.5px;text-shadow:0 2px 0 rgba(0,0,0,.35)}
.qm-board.count-6 .qm-card-expr{font-size:clamp(20px,6.4vw,30px)}
.qm-card-val{position:relative;font-size:14px;font-weight:800;padding:2px 12px;border-radius:999px;background:rgba(0,0,0,.35);color:#E2E8F0;animation:qmIn .25s ease both}
.qm-card .qm-badge{position:absolute;top:10px;right:10px;display:none;width:28px;height:28px;border-radius:50%;align-items:center;justify-content:center}
.qm-card.correct{background:linear-gradient(165deg,#10B981,#065F46)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -6px 0 #064E3B,0 0 30px rgba(16,185,129,.7)!important;animation:qmCorrect .45s ease both}
.qm-card.correct .qm-badge{display:flex;background:#fff;color:#047857}
.qm-card.lowest:not(.correct){background:linear-gradient(165deg,#FBBF24,#92400E)!important;box-shadow:inset 0 -6px 0 #78350F,0 0 24px rgba(251,191,36,.6)!important;animation:qmBeat .6s ease-in-out infinite}
.qm-card.wrong{background:linear-gradient(165deg,#EF4444,#7F1D1D)!important;box-shadow:inset 0 -6px 0 #450A0A,0 0 24px rgba(239,68,68,.6)!important;animation:qmShake .4s ease-out}
.qm-card.dimmed{filter:saturate(.3) brightness(.7)}
.qm-feedback-banner{position:absolute;left:50%;bottom:calc(var(--safe-bottom,0px) + 26px);transform:translate(-50%,20px);opacity:0;pointer-events:none;
  padding:10px 18px;border-radius:999px;font-size:14px;font-weight:800;background:rgba(10,14,26,.92);border:0;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.5)}
.qm-feedback-banner.show{animation:qmToast 1.3s ease both}
@keyframes qmIn{from{opacity:0;transform:translateY(26px) scale(.9)}to{opacity:1;transform:none}}
@keyframes qmScore{0%{transform:scale(1)}40%{transform:scale(1.25);color:#FDE68A}100%{transform:scale(1)}}
@keyframes qmBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes qmSheen{0%{transform:translateX(-100%)}60%,100%{transform:translateX(100%)}}
@keyframes qmCorrect{0%{transform:scale(1)}40%{transform:scale(1.07)}100%{transform:scale(1.02)}}
@keyframes qmShake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
@keyframes qmToast{0%{opacity:0;transform:translate(-50%,20px)}15%{opacity:1;transform:translate(-50%,0)}80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-10px)}}
`;
