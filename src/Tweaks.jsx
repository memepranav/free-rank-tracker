// Tweaks.jsx — self-contained preferences panel (accent, theme, density, number
// font). Ported from the prototype's Tweaks kit, but the design-host postMessage
// protocol is replaced with a floating trigger + localStorage persistence so it
// works as a real in-app control rather than a design-tool affordance.

import React from "react";
import { Icon } from "./components/kit.jsx";

const STORE_KEY = "rt_tweaks";

// ── useTweaks ───────────────────────────────────────────────────────────────
export function useTweaks(defaults) {
  const [values, setValues] = React.useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      return saved ? { ...defaults, ...saved } : defaults;
    } catch { return defaults; }
  });
  const setTweak = React.useCallback((keyOrEdits, val) => {
    const edits = typeof keyOrEdits === "object" && keyOrEdits !== null ? keyOrEdits : { [keyOrEdits]: val };
    setValues(prev => {
      const next = { ...prev, ...edits };
      try { localStorage.setItem(STORE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);
  return [values, setTweak];
}

const PANEL_STYLE = `
  .twk-fab{position:fixed;right:18px;bottom:18px;z-index:2147483645;width:42px;height:42px;
    border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--ink-2);
    display:flex;align-items:center;justify-content:center;cursor:pointer;
    box-shadow:var(--shadow-soft);transition:color .15s,border-color .15s,transform .08s}
  .twk-fab:hover{color:var(--ink);border-color:var(--border-strong)}
  .twk-fab:active{transform:translateY(.5px)}

  .twk-panel{position:fixed;right:18px;bottom:18px;z-index:2147483646;width:280px;
    max-height:calc(100vh - 36px);display:flex;flex-direction:column;
    background:var(--surface);color:var(--ink);
    border:1px solid var(--border);border-radius:14px;
    box-shadow:var(--shadow-pop);
    font:11.5px/1.4 var(--font-ui);overflow:hidden}
  .twk-hd{display:flex;align-items:center;justify-content:space-between;
    padding:11px 9px 11px 15px;user-select:none;border-bottom:1px solid var(--border)}
  .twk-hd b{font-size:12.5px;font-weight:600;letter-spacing:.01em}
  .twk-x{appearance:none;border:0;background:transparent;color:var(--ink-3);
    width:24px;height:24px;border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:center}
  .twk-x:hover{background:var(--accent-2);color:var(--ink)}
  .twk-body{padding:4px 15px 16px;display:flex;flex-direction:column;gap:11px;
    overflow-y:auto;overflow-x:hidden;min-height:0}
  .twk-row{display:flex;flex-direction:column;gap:6px}
  .twk-row-h{flex-direction:row;align-items:center;justify-content:space-between;gap:10px}
  .twk-lbl{display:flex;justify-content:space-between;align-items:baseline;color:var(--ink-2)}
  .twk-lbl>span:first-child{font-weight:500}

  .twk-sect{font-size:10px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;
    color:var(--ink-3);padding:9px 0 0}
  .twk-sect:first-child{padding-top:0}

  .twk-field{appearance:none;box-sizing:border-box;width:100%;min-width:0;height:28px;padding:0 8px;
    border:1px solid var(--border);border-radius:7px;
    background:var(--surface-2);color:inherit;font:inherit;outline:none}
  .twk-field:focus{border-color:var(--border-strong)}
  select.twk-field{padding-right:22px}

  .twk-seg{position:relative;display:flex;padding:3px;border-radius:8px;
    background:var(--surface-sunk);user-select:none}
  .twk-seg button{appearance:none;position:relative;z-index:1;flex:1;border:0;
    background:transparent;color:var(--ink-2);font:inherit;font-weight:500;min-height:22px;
    border-radius:6px;cursor:pointer;padding:4px 6px;line-height:1.2;transition:color .15s}
  .twk-seg button[data-on="1"]{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-soft)}

  .twk-toggle{position:relative;width:34px;height:19px;border:0;border-radius:999px;
    background:var(--border-strong);transition:background .15s;cursor:pointer;padding:0}
  .twk-toggle[data-on="1"]{background:var(--up)}
  .twk-toggle i{position:absolute;top:2px;left:2px;width:15px;height:15px;border-radius:50%;
    background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .15s}
  .twk-toggle[data-on="1"] i{transform:translateX(15px)}

  .twk-chips{display:flex;gap:7px}
  .twk-chip{position:relative;appearance:none;flex:1;min-width:0;height:34px;
    padding:0;border:0;border-radius:7px;overflow:hidden;cursor:pointer;
    box-shadow:0 0 0 1px var(--border);transition:transform .12s,box-shadow .12s}
  .twk-chip:hover{transform:translateY(-1px)}
  .twk-chip[data-on="1"]{box-shadow:0 0 0 2px var(--accent)}
  .twk-chip svg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:15px;height:15px;
    filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}
`;

function TweakSection({ label }) {
  return <div className="twk-sect">{label}</div>;
}

function TweakRow({ label, children }) {
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>{label}</span></div>
      {children}
    </div>
  );
}

function TweakToggle({ label, value, onChange }) {
  return (
    <div className="twk-row twk-row-h">
      <div className="twk-lbl"><span>{label}</span></div>
      <button type="button" className="twk-toggle" data-on={value ? "1" : "0"}
        role="switch" aria-checked={!!value} onClick={() => onChange(!value)}><i/></button>
    </div>
  );
}

function TweakRadio({ label, value, options, onChange }) {
  return (
    <TweakRow label={label}>
      <div className="twk-seg" role="radiogroup">
        {options.map(o => (
          <button key={o} type="button" role="radio" aria-checked={o === value}
            data-on={o === value ? "1" : "0"} onClick={() => onChange(o)}
            style={{ textTransform: "capitalize" }}>{o}</button>
        ))}
      </div>
    </TweakRow>
  );
}

function TweakSelect({ label, value, options, onChange }) {
  return (
    <TweakRow label={label}>
      <select className="twk-field" value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </TweakRow>
  );
}

function isLight(hex) {
  const h = String(hex).replace("#", "");
  const x = h.length === 3 ? h.replace(/./g, c => c + c) : h.padEnd(6, "0");
  const n = parseInt(x.slice(0, 6), 16);
  if (Number.isNaN(n)) return true;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r * 299 + g * 587 + b * 114 > 148000;
}

function TweakColor({ label, value, options, onChange }) {
  return (
    <TweakRow label={label}>
      <div className="twk-chips" role="radiogroup">
        {options.map(hex => {
          const on = String(hex).toLowerCase() === String(value).toLowerCase();
          return (
            <button key={hex} type="button" className="twk-chip" role="radio" aria-checked={on}
              data-on={on ? "1" : "0"} aria-label={hex} title={hex}
              style={{ background: hex }} onClick={() => onChange(hex)}>
              {on && (
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M3 7.2 5.8 10 11 4.2" fill="none" strokeWidth="2.2"
                    strokeLinecap="round" strokeLinejoin="round"
                    stroke={isLight(hex) ? "rgba(0,0,0,.78)" : "#fff"}/>
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </TweakRow>
  );
}

// ── TweaksPanel ─────────────────────────────────────────────────────────────
export function TweaksPanel({ title = "Tweaks", children }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <style>{PANEL_STYLE}</style>
      {open ? (
        <div className="twk-panel">
          <div className="twk-hd">
            <b>{title}</b>
            <button className="twk-x" aria-label="Close tweaks" onClick={() => setOpen(false)}>
              <Icon name="x" size={15}/>
            </button>
          </div>
          <div className="twk-body">{children}</div>
        </div>
      ) : (
        <button className="twk-fab" aria-label="Open tweaks" title="Tweaks" onClick={() => setOpen(true)}>
          <Icon name="settings" size={19}/>
        </button>
      )}
    </>
  );
}

export { TweakSection, TweakToggle, TweakRadio, TweakSelect, TweakColor };
