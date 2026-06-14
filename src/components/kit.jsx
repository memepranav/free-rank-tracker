// kit.jsx — reusable component kit + icon set (ported from the prototype).

import React, { useEffect, useRef } from "react";
import { RT } from "../data.js";

/* ---------------- Icons (line, editorial) ---------------- */
export function Icon({ name, size = 18, stroke = 1.6, style, className }) {
  const p = {
    width: size, height: size, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: stroke, strokeLinecap: "round",
    strokeLinejoin: "round", style, className, "aria-hidden": true,
  };
  const paths = {
    overview: <><path d="M3 13a9 9 0 0 1 18 0"/><path d="M12 13l4-3"/><circle cx="12" cy="13" r="1.3" fill="currentColor" stroke="none"/></>,
    keywords: <><path d="M4 6h16M4 12h16M4 18h10"/></>,
    competitors: <><path d="M3 7l5 5-5 5M21 7l-5 5 5 5M10 4l4 16"/></>,
    content: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></>,
    copilot: <><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><circle cx="18" cy="17" r="1.4" fill="currentColor" stroke="none"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></>,
    filter: <><path d="M3 5h18l-7 8v5l-4 2v-7z"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    check: <><path d="M5 12l4 4L19 6"/></>,
    x: <><path d="M6 6l12 12M18 6L6 18"/></>,
    chevDown: <><path d="M6 9l6 6 6-6"/></>,
    chevUp: <><path d="M18 15l-6-6-6 6"/></>,
    chevRight: <><path d="M9 6l6 6-6 6"/></>,
    minus: <><path d="M5 12h14"/></>,
    arrowUp: <><path d="M12 19V5M6 11l6-6 6 6"/></>,
    arrowDown: <><path d="M12 5v14M6 13l6 6 6-6"/></>,
    arrowLeft: <><path d="M19 12H5M11 6l-6 6 6 6"/></>,
    external: <><path d="M14 4h6v6M20 4l-9 9M19 14v5H5V5h5"/></>,
    retry: <><path d="M21 12a9 9 0 1 1-3-6.7M21 4v4h-4"/></>,
    bolt: <><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></>,
    send: <><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></>,
    sparkles: <><path d="M12 3l1.6 4L18 8.5l-4.4 1.5L12 14l-1.6-4L6 8.5 10.4 7z"/><path d="M19 14l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></>,
    drag: <><circle cx="9" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1" fill="currentColor" stroke="none"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></>,
    moon: <><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></>,
    link: <><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></>,
    key: <><circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M17 4l3 3M15 6l2 2"/></>,
    google: <><path d="M12 11v3h4.5a5 5 0 1 1-1.3-5.4"/><path d="M21 12h-9"/></>,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>,
    doc: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></>,
    upload: <><path d="M12 15V4"/><path d="M7.5 8.5 12 4l4.5 4.5"/><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16"/></>,
    grid: <><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></>,
    target: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.6" fill="currentColor" stroke="none"/></>,
    monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></>,
    phone: <><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></>,
    lock: <><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></>,
  };
  return <svg {...p}>{paths[name] || null}</svg>;
}

/* ---------------- Delta (directional movement) ---------------- */
// positive delta = improvement (green up). For positions, caller passes prev-pos.
export function Delta({ value, suffix = "", size = 12, neutralZero = true }) {
  const up = value > 0, down = value < 0;
  const color = up ? "var(--up)" : down ? "var(--down)" : "var(--ink-3)";
  const glyph = up ? "▲" : down ? "▼" : "–";
  const mag = Math.abs(value);
  return (
    <span className="mono" style={{ color, fontSize: size, fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 3, letterSpacing: "-0.02em" }}>
      <span style={{ fontSize: size * 0.72 }}>{glyph}</span>
      {(value === 0 && neutralZero) ? "0" : RT().fmt.compact ? (mag >= 1000 ? RT().fmt.compact(mag) : mag) : mag}{suffix}
    </span>
  );
}

/* ---------------- Position cell ---------------- */
export function PositionCell({ pos, delta, big = false }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "baseline", gap: 8 }}>
      <span className="mono tnum" style={{ fontSize: big ? 22 : 15, fontWeight: 500, letterSpacing: "-0.02em" }}>
        {pos == null ? <span className="faint">—</span> : pos}
      </span>
      {delta != null && pos != null && <Delta value={delta} size={big ? 13 : 11} />}
    </div>
  );
}

/* ---------------- Intent tag (monochrome, no rainbow) ---------------- */
export function IntentTag({ intent, mini = false }) {
  // distinguish by dot fill, not hue
  const cfg = {
    transactional: { dot: "solid", short: "TRN", label: "Transactional" },
    commercial: { dot: "half", short: "COM", label: "Commercial" },
    informational: { dot: "hollow", short: "INF", label: "Informational" },
  }[intent] || { dot: "hollow", short: "?", label: intent };
  const dotStyle = {
    width: 7, height: 7, borderRadius: 99, flexShrink: 0,
    border: "1.4px solid var(--ink-2)",
    background: cfg.dot === "solid" ? "var(--ink-2)" : "transparent",
    backgroundImage: cfg.dot === "half" ? "linear-gradient(90deg, var(--ink-2) 50%, transparent 50%)" : "none",
  };
  return (
    <span title={cfg.label} style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      fontSize: 10.5, letterSpacing: "0.06em", fontWeight: 600,
      color: "var(--ink-2)", textTransform: "uppercase",
      padding: mini ? 0 : "2px 0", whiteSpace: "nowrap",
    }}>
      <span style={dotStyle}></span>{mini ? cfg.short : cfg.label}
    </span>
  );
}

/* ---------------- Status chip ---------------- */
export function StatusChip({ status, label }) {
  const cfg = {
    connected: { c: "var(--up)", bg: "var(--up-soft)", t: label || "Connected" },
    connecting: { c: "var(--ink-2)", bg: "var(--accent-2)", t: label || "Connecting…", pulse: true },
    error: { c: "var(--down)", bg: "var(--down-soft)", t: label || "Error" },
    idle: { c: "var(--ink-3)", bg: "var(--surface-sunk)", t: label || "Not connected" },
    valid: { c: "var(--up)", bg: "var(--up-soft)", t: label || "Valid" },
    pending: { c: "var(--ink-2)", bg: "var(--accent-2)", t: label || "Pending", pulse: true },
  }[status] || { c: "var(--ink-3)", bg: "var(--surface-sunk)", t: label };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      fontSize: 11.5, fontWeight: 550, color: cfg.c, background: cfg.bg,
      padding: "3px 9px", borderRadius: 99,
    }}>
      <span className={cfg.pulse ? "rt-pulse" : ""} style={{ width: 6, height: 6, borderRadius: 99, background: cfg.c }}></span>
      {cfg.t}
    </span>
  );
}

/* ---------------- Sparkline (position history; lower=better, inverted) ---------------- */
export function Sparkline({ data, width = 96, height = 26, animate = true, showDot = true, delta = 0 }) {
  const ref = useRef(null);
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * (width - 4) + 2;
    // invert: low position (good) -> top
    const y = ((v - min) / range) * (height - 8) + 4;
    return [x, y];
  });
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const last = pts[pts.length - 1];
  const dotColor = delta > 0 ? "var(--up)" : delta < 0 ? "var(--down)" : "var(--ink-2)";
  useEffect(() => {
    if (!animate || !ref.current) return;
    const path = ref.current;
    const len = path.getTotalLength();
    path.style.transition = "none";
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    requestAnimationFrame(() => {
      path.style.transition = "stroke-dashoffset 0.9s cubic-bezier(.4,0,.1,1)";
      path.style.strokeDashoffset = 0;
    });
  }, []);
  return (
    <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
      <path ref={ref} d={d} fill="none" stroke="var(--ink-3)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      {showDot && <circle cx={last[0]} cy={last[1]} r="2.4" fill={dotColor}/>}
    </svg>
  );
}

/* ---------------- Stat card ---------------- */
export function StatCard({ stat, loading }) {
  const f = RT().fmt;
  const isPos = stat.format === "pos";
  // for positions, lower is better → improvement when value < prev
  const deltaVal = isPos ? +(stat.prev - stat.value).toFixed(1) : stat.delta;
  const display = stat.format === "pos" ? stat.value.toFixed(1) : f.int(stat.value);
  return (
    <div className="card" style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 12, minHeight: 110, position: "relative" }}>
      <div className="eyebrow">{stat.label}</div>
      {loading ? (
        <><div className="skel" style={{ height: 30, width: "60%" }}></div>
          <div className="skel" style={{ height: 14, width: 64 }}></div></>
      ) : (
        <>
          <div className="mono tnum" style={{ fontSize: 34, fontWeight: 500, letterSpacing: "-0.03em", lineHeight: 1 }}>
            {isPos ? "#" : ""}{display}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <Delta value={deltaVal} />
            <span className="faint" style={{ fontSize: 11.5 }}>vs last period</span>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- Overlap bar ---------------- */
export function OverlapBar({ value, width = 120 }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
      <div style={{ width, height: 6, background: "var(--surface-sunk)", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ width: (value * 100) + "%", height: "100%", background: "var(--accent)", borderRadius: 99, transition: "width .8s cubic-bezier(.4,0,.1,1)" }}></div>
      </div>
      <span className="mono tnum faint" style={{ fontSize: 12, minWidth: 34 }}>{Math.round(value * 100)}%</span>
    </div>
  );
}

/* ---------------- Insight strip ---------------- */
export function InsightStrip({ insight, onAsk }) {
  const iconFor = { drop: "arrowDown", win: "arrowUp", opportunity: "bolt" };
  const colorFor = { drop: "var(--down)", win: "var(--up)", opportunity: "var(--ink-2)" };
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "13px 16px", borderBottom: "1px solid var(--border)" }}>
      <div style={{ color: colorFor[insight.kind], marginTop: 1, flexShrink: 0 }}>
        <Icon name={iconFor[insight.kind]} size={16}/>
      </div>
      <div style={{ flex: 1, fontSize: 13.5, lineHeight: 1.5, color: "var(--ink)" }}>{insight.text}</div>
      <button className="btn btn-ghost btn-sm" style={{ flexShrink: 0, color: "var(--ink-2)" }} onClick={() => onAsk && onAsk(insight)}>
        <Icon name="copilot" size={14}/> Ask
      </button>
    </div>
  );
}

/* ---------------- Section header ---------------- */
export function PanelHead({ title, sub, right }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
      <div>
        <div className="serif" style={{ fontSize: 17, fontWeight: 500, letterSpacing: "-0.01em" }}>{title}</div>
        {sub && <div className="faint" style={{ fontSize: 12.5, marginTop: 2 }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

/* ---------------- Lead bar (brand vs competitor, who wins) ---------------- */
export function LeadCell({ brandPos, compPos }) {
  if (brandPos == null && compPos == null) return <span className="faint mono">—</span>;
  if (compPos == null) return <span className="mono tnum" style={{ color: "var(--up)" }}>{brandPos} ✓</span>;
  if (brandPos == null) return <span className="mono tnum faint">—</span>;
  const brandLeads = brandPos < compPos;
  return (
    <span className="mono tnum" style={{ color: brandLeads ? "var(--up)" : "var(--down)", fontWeight: 500 }}>
      {compPos}
    </span>
  );
}
