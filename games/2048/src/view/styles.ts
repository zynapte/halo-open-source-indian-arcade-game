import { CONFIG, TILE_STYLES, BEYOND_STYLE } from '../config';

const tileRules = Object.entries(TILE_STYLES)
  .map(
    ([value, s]) =>
      `.g48-tile[data-v="${value}"]{background:${s.bg};color:${s.text};${s.glow ? `box-shadow:0 0 22px ${s.glow};` : ''}}`,
  )
  .join('\n');

/** All CSS for the game, scoped under .g48 so it can never leak into the shell. */
export const STYLES = `
.g48{--gap:${CONFIG.gapPx}px;position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;
  padding:calc(env(safe-area-inset-top,0px) + 64px) 16px calc(env(safe-area-inset-bottom,0px) + 20px);
  gap:16px;box-sizing:border-box;color:var(--g-text);background:radial-gradient(120% 70% at 50% 0%,var(--g-surface) 0%,var(--g-bg) 70%);
  font-family:var(--font-ui,system-ui,sans-serif);user-select:none;touch-action:none;overflow:hidden}
.g48-head{width:min(100%,${CONFIG.maxBoardPx}px);display:flex;align-items:stretch;gap:10px}
.g48-title{flex:1;display:flex;flex-direction:column;justify-content:center;min-width:0}
.g48-name{font-family:var(--font-display,system-ui);font-weight:700;font-size:40px;line-height:1;letter-spacing:-.02em}
.g48-mode{margin-top:4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--g-muted)}
.g48-stat{min-width:78px;padding:8px 12px;border-radius:14px;background:var(--g-surface2);text-align:center;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.05)}
.g48-stat-label{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--g-muted)}
.g48-stat-value{font-family:var(--font-display,system-ui);font-weight:700;font-size:20px;font-variant-numeric:tabular-nums}
.g48-timer-bar{width:min(100%,${CONFIG.maxBoardPx}px);display:flex;justify-content:center;align-items:center}
.g48-bar{width:min(100%,${CONFIG.maxBoardPx}px);display:flex;align-items:center;gap:10px}
.g48-spacer{flex:1}
.g48-chip{display:inline-flex;align-items:center;gap:6px;padding:0 14px;height:44px;border-radius:14px;border:0;
  background:var(--g-surface2);color:var(--g-text);font:600 14px var(--font-ui,system-ui);cursor:pointer;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);transition:transform 120ms,opacity 120ms}
.g48-chip:active{transform:scale(.96)}
.g48-chip[disabled]{opacity:.38;cursor:default}
.g48-chip.timer{display:inline-flex;align-items:center;gap:8px;padding:0 20px;height:42px;border-radius:21px;
  border:0;background:var(--g-surface2);
  box-shadow:0 4px 16px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.08);font-family:var(--font-display,system-ui);
  font-weight:700;font-size:18px;font-variant-numeric:tabular-nums;letter-spacing:.02em;color:var(--g-text);
  cursor:default;pointer-events:none}
.g48-chip.timer svg{width:18px;height:18px;color:var(--g-accent);flex-shrink:0;filter:drop-shadow(0 0 4px var(--g-accent))}
.g48-chip.timer.low{color:var(--g-danger);border-color:rgba(255,75,75,.4);background:rgba(255,75,75,.12);
  box-shadow:0 0 18px rgba(255,75,75,.35),inset 0 0 0 1px var(--g-danger);animation:g48-timer-pulse .8s infinite ease-in-out}
.g48-chip.timer.low svg{color:var(--g-danger);filter:drop-shadow(0 0 6px var(--g-danger))}
@keyframes g48-timer-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.06);opacity:.85}}
.g48-board{position:relative;margin-block:auto;width:min(100%,${CONFIG.maxBoardPx}px);aspect-ratio:1;border-radius:22px;padding:var(--gap);
  box-sizing:border-box;background:var(--g-surface2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06),0 18px 40px rgba(0,0,0,.45)}
.g48-cells,.g48-tiles{position:absolute;inset:var(--gap)}
.g48-cells{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:var(--gap)}
.g48-cell{border-radius:12px;background:rgba(255,255,255,.04)}
.g48-tile{position:absolute;left:0;top:0;width:calc((100% - var(--gap) * (var(--n) - 1)) / var(--n));
  height:calc((100% - var(--gap) * (var(--n) - 1)) / var(--n));border-radius:12px;display:flex;align-items:center;
  justify-content:center;font-family:var(--font-display,system-ui);font-weight:700;font-size:clamp(18px,7.5vw,36px);
  font-variant-numeric:tabular-nums;transform:translate(calc(var(--c) * (100% + var(--gap))),calc(var(--r) * (100% + var(--gap))));
  transition:transform ${CONFIG.slideMs}ms cubic-bezier(.2,.8,.2,1)}
.g48-tile[data-v="128"],.g48-tile[data-v="256"],.g48-tile[data-v="512"]{font-size:clamp(16px,6.5vw,32px)}
.g48-tile[data-v="1024"],.g48-tile[data-v="2048"],.g48-tile.big{font-size:clamp(14px,5.5vw,28px)}
.g48-tile > span{display:block;animation:none}
.g48-tile.appear > span{animation:g48-appear ${CONFIG.appearMs}ms ${CONFIG.slideMs}ms backwards}
.g48-tile.pop > span{animation:g48-pop ${CONFIG.popMs}ms ${CONFIG.slideMs}ms}
${tileRules}
.g48-tile.beyond{background:${BEYOND_STYLE.bg};color:${BEYOND_STYLE.text};box-shadow:0 0 22px ${BEYOND_STYLE.glow}}
.g48-hint{font-size:13px;color:var(--g-muted);text-align:center}
.g48-overlay{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;
  border-radius:22px;background:rgba(11,11,18,.82);backdrop-filter:blur(6px);text-align:center;padding:24px;z-index:5}
.g48-overlay.show{display:flex;animation:g48-fade 220ms both}
.g48-overlay h2{margin:0;font-family:var(--font-display,system-ui);font-size:30px}
.g48-overlay p{margin:0;color:var(--g-muted);font-size:14px}
.g48-overlay .row{display:flex;gap:10px}
.g48-overlay .g48-chip.primary{background:var(--g-accent);color:#04241A}
.g48 .reduce *,.g48.reduce *{animation-duration:0ms !important;transition-duration:0ms !important}
@keyframes g48-appear{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes g48-pop{0%{transform:scale(1)}45%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes g48-fade{from{opacity:0}to{opacity:1}}
@keyframes g48-pulse{50%{opacity:.55}}
`;
