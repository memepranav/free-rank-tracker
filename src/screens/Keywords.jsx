// Keywords.jsx

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Icon, IntentTag, PositionCell } from "../components/kit.jsx";

// ── helpers ───────────────────────────────────────────────────────────────────

function timeAgo(val) {
  if (!val) return "—";
  const diff = Date.now() - new Date(val).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d < 30) return `${d}d ago`;
  return new Date(val).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const fmt = n => n != null ? Number(n).toLocaleString("en-US") : "—";

// ── small components ──────────────────────────────────────────────────────────

function FilterPill({ active, onClick, children }) {
  return (
    <button onClick={onClick} className="btn btn-sm" style={{
      background: active ? "var(--accent)" : "var(--surface)",
      color: active ? "var(--on-accent)" : "var(--ink-2)",
      borderColor: active ? "var(--accent)" : "var(--border)",
    }}>{children}</button>
  );
}

function SortHead({ label, col, sort, setSort }) {
  const active = sort.col === col;
  return (
    <span onClick={() => setSort(s => ({ col, dir: s.col === col && s.dir === "asc" ? "desc" : "asc" }))}
      style={{ cursor: "pointer", userSelect: "none", display: "inline-flex", alignItems: "center", gap: 4,
        color: active ? "var(--ink)" : "var(--ink-3)", fontSize: 11, letterSpacing: "0.04em",
        textTransform: "uppercase", fontWeight: 600 }}>
      {active && <Icon name={sort.dir === "asc" ? "arrowUp" : "arrowDown"} size={11}/>}
      {label}
    </span>
  );
}

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div style={{
      position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)",
      zIndex: 200, display: "flex", alignItems: "center", gap: 10,
      padding: "13px 20px", borderRadius: 12,
      background: toast.ok ? "#1a3a2a" : "#3a1a1a",
      border: `1px solid ${toast.ok ? "#2d6e4a" : "#6e2d2d"}`,
      boxShadow: "0 8px 32px rgba(0,0,0,0.28)",
      color: toast.ok ? "#6effa8" : "#ff8a8a",
      fontSize: 13.5, fontWeight: 500, animation: "slideUp .22s ease",
      maxWidth: 500,
    }}>
      <span style={{ fontSize: 16 }}>{toast.ok ? "✓" : "✕"}</span>
      {toast.text}
    </div>
  );
}

function TrackingOverlay({ keywords, project }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setElapsed(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const devices = project?.device === "Both" ? ["Desktop", "Mobile"] : [project?.device];
  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");
  return (
    <>
      <div style={{ position: "fixed", inset: 0, background: "rgba(15,13,10,0.55)", backdropFilter: "blur(3px)", zIndex: 150 }}/>
      <div style={{ position: "fixed", inset: 0, zIndex: 151, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="card" style={{ width: 380, padding: "32px 28px", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-pop)", display: "flex", flexDirection: "column", alignItems: "center", gap: 20, textAlign: "center" }}>
          <div style={{ position: "relative", width: 56, height: 56 }}>
            <svg width="56" height="56" viewBox="0 0 56 56" style={{ animation: "spin 1s linear infinite" }}>
              <circle cx="28" cy="28" r="22" fill="none" stroke="var(--border)" strokeWidth="4"/>
              <circle cx="28" cy="28" r="22" fill="none" stroke="var(--accent)" strokeWidth="4" strokeDasharray="138" strokeDashoffset="100" strokeLinecap="round"/>
            </svg>
            <Icon name="target" size={20} style={{ position: "absolute", inset: 0, margin: "auto", color: "var(--accent)" }}/>
          </div>
          <div>
            <div className="serif" style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>Tracking rankings…</div>
            <div className="faint" style={{ fontSize: 13, lineHeight: 1.6 }}>
              Fetching positions for <strong style={{ color: "var(--ink)" }}>{keywords} keyword{keywords !== 1 ? "s" : ""}</strong>
              {devices.length > 1 && <> across <strong style={{ color: "var(--ink)" }}>{devices.join(" & ")}</strong></>}
              <br/>on <strong style={{ color: "var(--ink)" }}>{project?.domain}</strong>
            </div>
          </div>
          <div style={{ display: "flex", gap: 20, width: "100%" }}>
            <div style={{ flex: 1, background: "var(--surface-sunk)", borderRadius: 10, padding: "10px 0" }}>
              <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: "var(--ink)" }}>{keywords * devices.length}</div>
              <div className="faint" style={{ fontSize: 11, marginTop: 2 }}>API CALLS</div>
            </div>
            <div style={{ flex: 1, background: "var(--surface-sunk)", borderRadius: 10, padding: "10px 0" }}>
              <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: "var(--ink)" }}>{mins}:{secs}</div>
              <div className="faint" style={{ fontSize: 11, marginTop: 2 }}>ELAPSED</div>
            </div>
          </div>
          <div className="faint" style={{ fontSize: 12 }}>Please wait…</div>
        </div>
      </div>
    </>
  );
}

function AddKeywordsModal({ open, onClose, onAdd }) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);
  useEffect(() => { if (open) setText(""); }, [open]);
  if (!open) return null;
  const terms = text.split(/[\n,]/).map(s => s.trim().toLowerCase()).filter(Boolean);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target.result;
      const parsed = content.split(/[\n,]/).map(s => s.replace(/^["']|["']$/g, "").trim()).filter(Boolean);
      setText(prev => (prev ? prev + "\n" : "") + parsed.join("\n"));
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const submit = async () => {
    if (!terms.length) return;
    setSaving(true);
    await onAdd(terms);
    setSaving(false);
    onClose();
  };
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,13,10,0.32)", backdropFilter: "blur(1.5px)", zIndex: 70 }}/>
      <div style={{ position: "fixed", inset: 0, zIndex: 71, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, pointerEvents: "none" }}>
        <div className="card" style={{ width: 480, pointerEvents: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 16, borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-pop)" }}>
          <div className="serif" style={{ fontSize: 18, fontWeight: 500 }}>Add keywords</div>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={7}
            placeholder={"product analytics\nsession replay\n…one per line or comma-separated"}
            style={{ resize: "vertical", padding: "10px 12px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)", fontFamily: "var(--font-mono)", fontSize: 13, lineHeight: 1.6 }}/>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="faint" style={{ fontSize: 12, flex: 1 }}>{terms.length} keyword{terms.length !== 1 ? "s" : ""} ready</span>
            <input ref={fileRef} type="file" accept=".csv,.txt" style={{ display: "none" }} onChange={handleFile}/>
            <button className="btn btn-sm" onClick={() => fileRef.current?.click()} title="Upload CSV or TXT">
              <Icon name="upload" size={13}/> Upload
            </button>
            <button className="btn btn-sm" onClick={onClose}>Cancel</button>
            <button className="btn btn-sm btn-primary" onClick={submit} disabled={!terms.length || saving}>
              <Icon name="plus" size={14}/> {saving ? "Adding…" : "Add keywords"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Position history chart ────────────────────────────────────────────────────

const toDay = ts => new Date(ts).toLocaleDateString("en-CA"); // YYYY-MM-DD

// Latest run per day per device — gives clean daily snapshots
function groupByDay(pts) {
  const map = {};
  for (const p of pts) {
    const d = toDay(p.ranked_at);
    if (!map[d] || new Date(p.ranked_at) > new Date(map[d].ranked_at)) map[d] = p;
  }
  return Object.values(map).sort((a, b) => new Date(a.ranked_at) - new Date(b.ranked_at));
}

function PositionChart({ history, isBoth, activeDevice }) {
  const [tooltip, setTooltip] = useState(null);
  useEffect(() => { setTooltip(null); }, [activeDevice]);

  const W = 760, H = 220, PAD = { t: 20, r: 16, b: 36, l: 40 };

  const rawDesktop = history.filter(r => r.device === "Desktop");
  const rawMobile  = history.filter(r => r.device === "Mobile");
  const showDesktop = !isBoth || activeDevice === "Desktop";
  const showMobile  = isBoth && activeDevice === "Mobile";

  // Decide whether to aggregate by day or show individual runs
  // If all runs are on a single calendar day → show every run with time labels
  // If spans multiple days → one point per day (latest run)
  const allRaw = [...(showDesktop ? rawDesktop : []), ...(showMobile ? rawMobile : [])];
  if (!allRaw.length) return (
    <div style={{ height: H, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span className="faint" style={{ fontSize: 13 }}>No ranking history yet — click Track now.</span>
    </div>
  );

  const uniqueDays = [...new Set(allRaw.map(r => toDay(r.ranked_at)))];
  const singleDay  = uniqueDays.length === 1;

  // Points to plot per device
  const deskPts = showDesktop ? (singleDay ? rawDesktop.sort((a,b) => new Date(a.ranked_at)-new Date(b.ranked_at)) : groupByDay(rawDesktop)) : [];
  const mobPts  = showMobile  ? (singleDay ? rawMobile.sort((a,b)  => new Date(a.ranked_at)-new Date(b.ranked_at)) : groupByDay(rawMobile))  : [];

  // Build a merged sorted x-axis key list (day strings or ISO timestamps for single-day)
  const keyOf = r => singleDay ? r.ranked_at : toDay(r.ranked_at);
  const allKeys = [...new Set([...deskPts, ...mobPts].map(keyOf))].sort();
  const n = allKeys.length;

  const xIdx  = (r) => allKeys.indexOf(keyOf(r));
  const xAt   = (i) => n === 1 ? PAD.l + (W - PAD.l - PAD.r) / 2 : PAD.l + (i / (n - 1)) * (W - PAD.l - PAD.r);

  const allPos = [...deskPts, ...mobPts].map(r => r.position);
  const maxPos = Math.max(...allPos, 10);
  const yScale = (pos) => PAD.t + ((pos - 1) / Math.max(maxPos - 1, 1)) * (H - PAD.t - PAD.b);

  const linePath = (pts) => pts.map((p, i) =>
    `${i === 0 ? "M" : "L"} ${xAt(xIdx(p)).toFixed(1)} ${yScale(p.position).toFixed(1)}`
  ).join(" ");

  const yTicks = [];
  const yStep = maxPos <= 10 ? 2 : maxPos <= 20 ? 5 : 10;
  for (let p = 1; p <= maxPos; p += yStep) yTicks.push(p);

  const fmtLabel = (key) => {
    const d = new Date(key);
    return singleDay
      ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
      : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const fmtTooltip = (ts) => {
    const d = new Date(ts);
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      time: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }),
    };
  };

  // Thin x-axis labels if too many (max ~8 visible without overlap)
  const labelStep = n <= 8 ? 1 : Math.ceil(n / 7);
  const visibleLabels = allKeys.filter((_, i) => i % labelStep === 0 || i === n - 1);

  const handleEnter = (p, device) => {
    const { date, time } = fmtTooltip(p.ranked_at);
    setTooltip({ x: xAt(xIdx(p)), y: yScale(p.position), pos: p.position, date, time, device });
  };

  return (
    <div style={{ position: "relative", width: "100%", paddingBottom: 2 }}>
      {singleDay && (
        <div style={{ textAlign: "center", fontSize: 11.5, color: "var(--ink-3)", marginBottom: 4 }}>
          {new Date(allRaw[0].ranked_at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · {allRaw.length} run{allRaw.length !== 1 ? "s" : ""}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: H, display: "block", overflow: "visible" }}
        onMouseLeave={() => setTooltip(null)}>

        {/* y grid */}
        {yTicks.map(p => (
          <g key={p}>
            <line x1={PAD.l} x2={W - PAD.r} y1={yScale(p)} y2={yScale(p)}
              stroke="var(--border)" strokeWidth="1" strokeDasharray="3 4"/>
            <text x={PAD.l - 7} y={yScale(p) + 4} textAnchor="end"
              style={{ fontSize: 10, fill: "var(--ink-3)", fontFamily: "monospace" }}>{p}</text>
          </g>
        ))}

        {/* x-axis labels — one per day (or per run on single-day) */}
        {visibleLabels.map((key, i) => (
          <text key={key} x={xAt(allKeys.indexOf(key))} y={H - 4} textAnchor="middle"
            style={{ fontSize: 10, fill: "var(--ink-3)", fontFamily: "sans-serif" }}>
            {fmtLabel(key)}
          </text>
        ))}

        {/* desktop */}
        {deskPts.length > 0 && <>
          {deskPts.length > 1 && <path d={linePath(deskPts)} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>}
          {deskPts.map((p, i) => (
            <circle key={i} cx={xAt(xIdx(p))} cy={yScale(p.position)} r="5"
              fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" style={{ cursor: "pointer" }}
              onMouseEnter={() => handleEnter(p, "Desktop")}/>
          ))}
        </>}

        {/* mobile */}
        {mobPts.length > 0 && <>
          {mobPts.length > 1 && <path d={linePath(mobPts)} fill="none" stroke="#06B6D4" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 3"/>}
          {mobPts.map((p, i) => (
            <circle key={i} cx={xAt(xIdx(p))} cy={yScale(p.position)} r="5"
              fill="#06B6D4" stroke="var(--surface)" strokeWidth="2" style={{ cursor: "pointer" }}
              onMouseEnter={() => handleEnter(p, "Mobile")}/>
          ))}
        </>}

        {tooltip && <circle cx={tooltip.x} cy={tooltip.y} r="9" fill="none"
          stroke={tooltip.device === "Mobile" ? "#06B6D4" : "var(--accent)"} strokeWidth="2" opacity="0.35"/>}
      </svg>

      {tooltip && (
        <div style={{
          position: "absolute",
          left: `calc(${(tooltip.x / W) * 100}% + 12px)`,
          top: `calc(${(tooltip.y / H) * 100}% - 20px)`,
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: 8, padding: "8px 12px", boxShadow: "var(--shadow-pop)",
          pointerEvents: "none", zIndex: 10, whiteSpace: "nowrap", minWidth: 130,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: tooltip.device === "Mobile" ? "#06B6D4" : "var(--accent)" }}/>
            <span style={{ fontSize: 11, color: "var(--ink-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{tooltip.device}</span>
          </div>
          <div className="mono" style={{ fontSize: 20, fontWeight: 700, lineHeight: 1 }}>#{tooltip.pos}</div>
          <div style={{ fontSize: 11, color: "var(--ink-3)", marginTop: 4 }}>{tooltip.date}</div>
          <div style={{ fontSize: 11, color: "var(--ink-3)" }}>{tooltip.time}</div>
        </div>
      )}
    </div>
  );
}

// ── Keyword Detail page ───────────────────────────────────────────────────────

function KeywordDetail({ keyword, project, onBack }) {
  const [history, setHistory] = useState([]);
  const [loadingH, setLoadingH] = useState(true);
  const [activeDevice, setActiveDevice] = useState("Desktop");
  const isBoth   = project?.device === "Both";
  const isMobile = project?.device === "Mobile";

  useEffect(() => {
    setLoadingH(true);
    fetch(`/api/settings/projects/${project.id}/keywords/${keyword.id}/history`)
      .then(r => r.json())
      .then(rows => { setHistory(rows); setLoadingH(false); })
      .catch(() => setLoadingH(false));
  }, [keyword.id, project.id]);

  const dPos = keyword.desktop_position;
  const mPos = keyword.mobile_position;
  const dDelta = keyword.desktop_delta != null ? Number(keyword.desktop_delta) : null;
  const mDelta = keyword.mobile_delta  != null ? Number(keyword.mobile_delta)  : null;

  const StatCard = ({ label, value, sub, accent }) => (
    <div style={{ flex: 1, minWidth: 110, background: "var(--surface-sunk)", borderRadius: 12, padding: "16px 18px" }}>
      <div className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div className="mono" style={{ fontSize: 24, fontWeight: 700, color: accent || "var(--ink)", lineHeight: 1 }}>{value ?? "—"}</div>
      {sub && <div className="faint" style={{ fontSize: 11, marginTop: 4 }}>{sub}</div>}
    </div>
  );

  const DeltaBadge = ({ delta }) => {
    if (delta == null) return null;
    const color = delta < 0 ? "var(--up)" : delta > 0 ? "var(--down)" : "var(--ink-3)";
    const label = delta < 0 ? `▲ ${Math.abs(delta)}` : delta > 0 ? `▼ ${delta}` : "—";
    return <span className="mono" style={{ fontSize: 12, color }}>{label}</span>;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {/* header */}
      <div style={{ padding: "16px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
        <button className="btn btn-sm" onClick={onBack} style={{ gap: 6 }}>
          <Icon name="arrowLeft" size={14}/> Back
        </button>
        <div>
          <div className="eyebrow" style={{ fontSize: 10, marginBottom: 2 }}>{project?.domain}</div>
          <h1 className="serif" style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>{keyword.term}</h1>
        </div>
        <div style={{ flex: 1 }}/>
        {keyword.intent && <IntentTag intent={keyword.intent}/>}
        {keyword.cluster && <span className="mono faint" style={{ fontSize: 11, background: "var(--surface-sunk)", padding: "3px 8px", borderRadius: 6 }}>{keyword.cluster}</span>}
      </div>

      {/* scrollable body */}
      <div style={{ flex: 1, overflow: "auto", minHeight: 0, padding: "24px" }}>

        {/* position cards */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 28 }}>
          {(isBoth || !isMobile) && (
            <div style={{ flex: 1, minWidth: 130, background: "var(--surface-sunk)", borderRadius: 12, padding: "16px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <Icon name="monitor" size={13} style={{ color: "var(--ink-3)" }}/>
                <span className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Desktop</span>
              </div>
              <div className="mono" style={{ fontSize: 28, fontWeight: 700, color: "var(--ink)", lineHeight: 1 }}>
                {dPos != null ? `#${dPos}` : "—"}
              </div>
              <div style={{ marginTop: 6 }}><DeltaBadge delta={dDelta}/></div>
            </div>
          )}
          {(isBoth || isMobile) && (
            <div style={{ flex: 1, minWidth: 130, background: "var(--surface-sunk)", borderRadius: 12, padding: "16px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <Icon name="phone" size={13} style={{ color: "var(--ink-3)" }}/>
                <span className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Mobile</span>
              </div>
              <div className="mono" style={{ fontSize: 28, fontWeight: 700, color: "var(--ink)", lineHeight: 1 }}>
                {mPos != null ? `#${mPos}` : "—"}
              </div>
              <div style={{ marginTop: 6 }}><DeltaBadge delta={mDelta}/></div>
            </div>
          )}
          <div style={{ flex: 1, minWidth: 130, background: "var(--surface-sunk)", borderRadius: 12, padding: "16px 18px" }}>
            <div className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, marginBottom: 6 }}>Best ever</div>
            <div className="mono" style={{ fontSize: 28, fontWeight: 700, color: "var(--accent)", lineHeight: 1 }}>
              {keyword.best_position != null ? `#${keyword.best_position}` : "—"}
            </div>
          </div>
          <StatCard label="Volume"      value={fmt(keyword.volume)}      />
          <StatCard label="Clicks"      value={fmt(keyword.clicks)}      />
          <StatCard label="Impressions" value={fmt(keyword.impressions)} />
          <StatCard label="CTR"         value={keyword.ctr != null ? `${(keyword.ctr * 100).toFixed(1)}%` : null}/>
        </div>

        {/* chart */}
        <div className="card" style={{ padding: "20px 24px", borderRadius: 14, marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Position history</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span className="faint" style={{ fontSize: 12 }}>
                {[...new Set(history.filter(r => r.device === (isBoth ? activeDevice : history[0]?.device)).map(r => r.ranked_at))].length} run{[...new Set(history.filter(r => r.device === (isBoth ? activeDevice : history[0]?.device)).map(r => r.ranked_at))].length !== 1 ? "s" : ""} · lower = better
              </span>
              {isBoth && (
                <div style={{ display: "flex", background: "var(--surface-sunk)", borderRadius: 8, padding: 3, gap: 2 }}>
                  {["Desktop", "Mobile"].map(d => (
                    <button key={d} onClick={() => setActiveDevice(d)}
                      style={{
                        display: "flex", alignItems: "center", gap: 5,
                        padding: "5px 12px", borderRadius: 6, border: "none", cursor: "pointer",
                        fontSize: 12, fontWeight: 500,
                        background: activeDevice === d ? "var(--surface)" : "transparent",
                        color: activeDevice === d ? "var(--ink)" : "var(--ink-3)",
                        boxShadow: activeDevice === d ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        transition: "all .15s",
                      }}>
                      <Icon name={d === "Desktop" ? "monitor" : "phone"} size={12}/>
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {loadingH
            ? <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}><span className="faint" style={{ fontSize: 13 }}>Loading…</span></div>
            : <PositionChart history={history} isBoth={isBoth} activeDevice={activeDevice}/>
          }
        </div>

        {/* meta */}
        <div className="card" style={{ padding: "16px 20px", borderRadius: 14, display: "flex", gap: 28, flexWrap: "wrap" }}>
          <div>
            <div className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, marginBottom: 4 }}>Added</div>
            <div style={{ fontSize: 13 }}>{timeAgo(keyword.created_at)}</div>
          </div>
          <div>
            <div className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, marginBottom: 4 }}>Last tracked</div>
            <div style={{ fontSize: 13 }}>{timeAgo(keyword.ranked_at)}</div>
          </div>
          {keyword.page && (
            <div>
              <div className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, marginBottom: 4 }}>Target URL</div>
              <div className="mono" style={{ fontSize: 12, color: "var(--ink-2)" }}>{keyword.page}</div>
            </div>
          )}
          <div>
            <div className="faint" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, marginBottom: 4 }}>Device</div>
            <div style={{ fontSize: 13 }}>{project?.device}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function KeywordsScreen({ project, onAsk, initialSearch = "" }) {
  if (!project) return null;
  const [keywords, setKeywords]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [tracking, setTracking]     = useState(false);
  const [toast, setToast]           = useState(null);
  const [addOpen, setAddOpen]       = useState(false);
  const [selected, setSelected]     = useState(null);
  const [checkedIds, setCheckedIds] = useState(new Set());
  const [cluster, setCluster]       = useState("All");
  const [intent, setIntent]         = useState("All");
  const [q, setQ]                   = useState(initialSearch);
  const defaultSortCol = project?.device === "Mobile" ? "mobile_position" : "desktop_position";
  const [sort, setSort]             = useState({ col: defaultSortCol, dir: "asc" });

  useEffect(() => { if (initialSearch) setQ(initialSearch); }, [initialSearch]);

  const load = () => {
    if (!project?.id) return;
    setLoading(true);
    fetch(`/api/settings/projects/${project.id}/keywords`)
      .then(r => r.json())
      .then(rows => { setKeywords(rows); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  };

  useEffect(load, [project?.id]);

  const addKeywords = async (terms) => {
    const res = await fetch(`/api/settings/projects/${project.id}/keywords`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ terms }),
    });
    if (res.ok) setKeywords(await res.json());
  };

  const showToast = (ok, text) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 5000);
  };

  const trackNow = async () => {
    setTracking(true);
    try {
      const body = checkedIds.size > 0 ? { keywordIds: [...checkedIds] } : {};
      const res = await fetch(`/api/settings/projects/${project.id}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      load();
      setCheckedIds(new Set());
      const devLabel = data.devices?.length > 1 ? "desktop + mobile" : data.devices?.[0]?.toLowerCase();
      showToast(true, `Tracked ${data.tracked} keywords (${devLabel}) — ${data.found} ranked, ${data.notFound} not found on ${data.date}.`);
    } catch (e) {
      showToast(false, e.message || "Tracking failed. Please try again.");
    } finally {
      setTracking(false);
    }
  };

  const clusters = useMemo(() => ["All", ...new Set(keywords.map(k => k.cluster).filter(Boolean))], [keywords]);
  const rows = useMemo(() => {
    let r = keywords.filter(k =>
      (cluster === "All" || k.cluster === cluster) &&
      (intent  === "All" || k.intent  === intent)  &&
      (!q || k.term.toLowerCase().includes(q.toLowerCase()))
    );
    r = r.sort((a, b) => {
      const va = a[sort.col] ?? 9999, vb = b[sort.col] ?? 9999;
      return sort.dir === "asc" ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });
    return r;
  }, [keywords, cluster, intent, q, sort]);

  const isBoth   = project?.device === "Both";
  const isMobile = project?.device === "Mobile";
  const hasRankings = keywords.some(k => k.desktop_position != null || k.mobile_position != null);

  // show keyword detail page
  if (selected) {
    return (
      <>
        <KeywordDetail
          keyword={selected}
          project={project}
          onBack={() => setSelected(null)}
        />
        <Toast toast={toast}/>
      </>
    );
  }

  // ── keyword list ─────────────────────────────────────────────────────────

  const DeltaBadge = ({ delta }) => (
    <span className="mono" style={{
      fontSize: 11, display: "inline-block", minWidth: 30,
      color: delta > 0 ? "var(--down)" : delta < 0 ? "var(--up)" : "var(--ink-3)",
    }}>
      {delta != null ? (delta > 0 ? `▼${delta}` : delta < 0 ? `▲${Math.abs(delta)}` : "—") : ""}
    </span>
  );

  const DeviceRow = ({ icon, pos, delta }) => (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <Icon name={icon} size={11} style={{ color: "var(--ink-3)", flexShrink: 0 }}/>
      <span className="mono" style={{ fontSize: 15, fontWeight: 500, minWidth: 22, textAlign: "right", letterSpacing: "-0.02em" }}>
        {pos != null ? pos : <span className="faint" style={{ fontWeight: 400 }}>—</span>}
      </span>
      <DeltaBadge delta={pos != null ? delta : null}/>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>

      {/* toolbar */}
      <div style={{ padding: "18px 24px 14px", borderBottom: "1px solid var(--border)", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 4 }}>Keywords</div>
          <h1 className="serif" style={{ margin: 0, fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em" }}>
            {project?.name ?? "…"}
            <span className="mono faint" style={{ fontSize: 13, marginLeft: 10, fontWeight: 400 }}>{keywords.length} tracked</span>
          </h1>
        </div>
        <div style={{ flex: 1 }}/>
        <button className="btn btn-sm" onClick={() => setAddOpen(true)}>
          <Icon name="plus" size={14}/> Add keywords
        </button>
        <button className="btn btn-sm btn-primary" onClick={trackNow} disabled={tracking || !keywords.length}>
          <Icon name="target" size={14}/>
          {tracking ? " Tracking…" : checkedIds.size > 0 ? ` Track ${checkedIds.size} selected` : " Track now"}
        </button>
      </div>

      {/* filters */}
      <div style={{ padding: "10px 24px", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, alignItems: "center", flexShrink: 0, flexWrap: "wrap" }}>
        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
          <Icon name="search" size={13} style={{ position: "absolute", left: 9, color: "var(--ink-3)" }}/>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filter…"
            style={{ padding: "6px 10px 6px 28px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)", fontSize: 12.5, width: 160, fontFamily: "var(--font-ui)" }}/>
        </div>
        {clusters.map(c => <FilterPill key={c} active={cluster === c} onClick={() => setCluster(c)}>{c}</FilterPill>)}
        <div style={{ width: 1, height: 18, background: "var(--border)" }}/>
        {(["All", ...["informational","navigational","commercial","transactional","local"]
            .filter(i => keywords.some(k => k.intent === i))
          ]).map(i => (
          <FilterPill key={i} active={intent === i} onClick={() => setIntent(intent === i && i !== "All" ? "All" : i)}>
            {i === "All" ? "All intents" : i}
          </FilterPill>
        ))}
      </div>

      {/* table */}
      <div style={{ flex: 1, overflow: "auto", minHeight: 0 }}>
        {loading ? (
          <div style={{ padding: "60px 24px", textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>Loading keywords…</div>
        ) : keywords.length === 0 ? (
          <div style={{ padding: "60px 24px", textAlign: "center" }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>No keywords yet</div>
            <div className="faint" style={{ fontSize: 13, marginBottom: 20 }}>Add keywords to start tracking positions for <strong>{project?.domain}</strong>.</div>
            <button className="btn btn-sm btn-primary" onClick={() => setAddOpen(true)}><Icon name="plus" size={14}/> Add keywords</button>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ position: "sticky", top: 0, background: "var(--surface)", zIndex: 2 }}>
                <th style={{ padding: "10px 8px 10px 16px", borderBottom: "1px solid var(--border)", width: 16 }}>
                  <input type="checkbox"
                    checked={rows.length > 0 && rows.every(k => checkedIds.has(k.id))}
                    onChange={e => setCheckedIds(e.target.checked ? new Set(rows.map(k => k.id)) : new Set())}
                    style={{ cursor: "pointer", width: 14, height: 14, accentColor: "var(--accent)" }}/>
                </th>
                <th style={{ padding: "10px 24px", textAlign: "left", borderBottom: "1px solid var(--border)", minWidth: 200, fontWeight: 500 }}>
                  <SortHead label="Keyword" col="term" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Position" col="desktop_position" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Best" col="best_position" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Volume" col="volume" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Clicks" col="clicks" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Impr." col="impressions" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Intent" col="intent" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Added" col="created_at" sort={sort} setSort={setSort}/>
                </th>
                <th style={{ padding: "10px 16px", textAlign: "center", borderBottom: "1px solid var(--border)", fontWeight: 500 }}>
                  <SortHead label="Updated" col="ranked_at" sort={sort} setSort={setSort}/>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(k => {
                const dDelta  = k.desktop_delta != null ? Number(k.desktop_delta) : null;
                const mDelta  = k.mobile_delta  != null ? Number(k.mobile_delta)  : null;
                const posCol   = isMobile ? k.mobile_position : k.desktop_position;
                const deltaCol = isMobile ? mDelta : dDelta;
                return (
                  <tr key={k.id} className="rt-hoverrow" style={{ borderBottom: "1px solid var(--border)", cursor: "pointer" }}
                    onClick={() => setSelected(k)}>
                    <td style={{ padding: "11px 8px 11px 16px" }} onClick={e => e.stopPropagation()}>
                      <input type="checkbox"
                        checked={checkedIds.has(k.id)}
                        onChange={e => setCheckedIds(prev => {
                          const next = new Set(prev);
                          e.target.checked ? next.add(k.id) : next.delete(k.id);
                          return next;
                        })}
                        style={{ cursor: "pointer", width: 14, height: 14, accentColor: "var(--accent)" }}/>
                    </td>
                    <td style={{ padding: "11px 24px" }}>
                      <div style={{ fontWeight: 500 }}>{k.term}</div>
                      {(() => {
                        const url = isMobile ? k.mobile_url : k.desktop_url;
                        if (!url) return null;
                        const display = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
                        return (
                          <a href={url} target="_blank" rel="noopener noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="mono rt-url-link"
                            style={{ fontSize: 11, marginTop: 1, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 3, color: "var(--ink-3)", textDecoration: "none" }}
                            title={url}>
                            {display}<Icon name="external" size={10} style={{ flexShrink: 0, opacity: 0.6 }}/>
                          </a>
                        );
                      })()}
                    </td>
                    <td style={{ padding: "11px 16px", textAlign: "center" }}>
                      {isBoth ? (
                        <div style={{ display: "inline-flex", gap: 12, alignItems: "center" }}>
                          <DeviceRow icon="monitor" pos={k.desktop_position} delta={dDelta}/>
                          <span style={{ width: 1, height: 14, background: "var(--border)" }}/>
                          <DeviceRow icon="phone" pos={k.mobile_position} delta={mDelta}/>
                        </div>
                      ) : (
                        <DeviceRow icon={isMobile ? "phone" : "monitor"} pos={posCol} delta={deltaCol}/>
                      )}
                    </td>
                    <td style={{ padding: "11px 16px", textAlign: "center" }}>
                      {k.best_position != null ? (() => {
                        const bestDelta = posCol != null ? posCol - k.best_position : null;
                        return (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: "var(--accent)" }}>{k.best_position}</span>
                            {bestDelta != null && bestDelta !== 0 && (
                              <span className="mono" style={{ fontSize: 11, color: bestDelta > 0 ? "var(--down)" : "var(--up)" }}>
                                {bestDelta > 0 ? `▼${bestDelta}` : `▲${Math.abs(bestDelta)}`}
                              </span>
                            )}
                          </div>
                        );
                      })() : <span className="faint" style={{ fontSize: 12 }}>—</span>}
                    </td>
                    <td className="mono" style={{ padding: "11px 16px", textAlign: "center", color: "var(--ink-2)", fontSize: 12 }}>{fmt(k.volume)}</td>
                    <td className="mono" style={{ padding: "11px 16px", textAlign: "center", color: "var(--ink-2)", fontSize: 12 }}>{fmt(k.clicks)}</td>
                    <td className="mono" style={{ padding: "11px 16px", textAlign: "center", color: "var(--ink-2)", fontSize: 12 }}>{fmt(k.impressions)}</td>
                    <td style={{ padding: "11px 16px", textAlign: "center" }}>
                      {k.intent ? <IntentTag intent={k.intent}/> : <span className="faint" style={{ fontSize: 12 }}>—</span>}
                    </td>
                    <td style={{ padding: "11px 16px", textAlign: "center" }}>
                      <span className="faint" style={{ fontSize: 12 }}>{timeAgo(k.created_at)}</span>
                    </td>
                    <td style={{ padding: "11px 16px", textAlign: "center" }}>
                      <span className="faint" style={{ fontSize: 12 }}>{timeAgo(k.ranked_at)}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {!hasRankings && keywords.length > 0 && (
        <div style={{ padding: "12px 24px", borderTop: "1px solid var(--border)", background: "var(--surface)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <Icon name="target" size={15} style={{ color: "var(--ink-3)" }}/>
          <span className="faint" style={{ fontSize: 12.5, flex: 1 }}>No rankings yet. Click <strong>Track now</strong> to fetch current positions.</span>
          <button className="btn btn-sm btn-primary" onClick={trackNow} disabled={tracking}>
            {tracking ? "Tracking…" : "Track now"}
          </button>
        </div>
      )}

      <AddKeywordsModal open={addOpen} onClose={() => setAddOpen(false)} onAdd={addKeywords}/>
      {tracking && <TrackingOverlay keywords={keywords.length} project={project}/>}
      <Toast toast={toast}/>
    </div>
  );
}
