import React, { useState, useEffect, useRef, useMemo } from "react";
import { Icon, IntentTag } from "../components/kit.jsx";

// ── Trend chart ───────────────────────────────────────────────────────────────

function TrendChart({ trend }) {
  const lineRef = useRef(null);
  const W = 760, H = 220, padL = 38, padR = 16, padT = 16, padB = 28;

  useEffect(() => {
    if (!lineRef.current || trend.length < 2) return;
    const path = lineRef.current, len = path.getTotalLength();
    path.style.transition = "none";
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    requestAnimationFrame(() => {
      path.style.transition = "stroke-dashoffset 1.1s cubic-bezier(.4,0,.1,1)";
      path.style.strokeDashoffset = 0;
    });
  }, [trend]);

  if (trend.length === 0) {
    return (
      <div style={{ height: H, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, color: "var(--ink-3)" }}>
        <Icon name="target" size={28} style={{ opacity: 0.2 }}/>
        <div style={{ fontSize: 13 }}>No ranking data yet — run <strong>Track Now</strong> on the Keywords page</div>
      </div>
    );
  }

  if (trend.length < 2) {
    return (
      <div style={{ height: H, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, color: "var(--ink-3)" }}>
        <div className="mono" style={{ fontSize: 32, fontWeight: 700, color: "var(--ink)" }}>#{trend[0].avg_pos}</div>
        <div style={{ fontSize: 13 }}>avg position · track again tomorrow to see the trend</div>
      </div>
    );
  }

  const vals = trend.map(d => Number(d.avg_pos));
  const minV = Math.floor(Math.min(...vals)) - 1;
  const maxV = Math.ceil(Math.max(...vals)) + 1;
  const range = maxV - minV || 1;
  const n = trend.length;

  const xFor = i => padL + (i / (n - 1)) * (W - padL - padR);
  const yFor = v => padT + ((v - minV) / range) * (H - padT - padB);

  const linePath = vals.map((v, i) => `${i ? "L" : "M"}${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`).join(" ");
  const areaPath = linePath + ` L${xFor(n - 1).toFixed(1)} ${(H - padB).toFixed(1)} L${padL} ${(H - padB).toFixed(1)} Z`;

  const yTicks = [minV, Math.round((minV + maxV) / 2), maxV];

  // x-axis labels: show every Nth so they don't overlap
  const step = n <= 10 ? 1 : n <= 20 ? 2 : Math.ceil(n / 10);
  const xLabels = trend.filter((_, i) => i % step === 0 || i === n - 1);

  const fmtDay = iso => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div style={{ padding: "8px 12px 4px" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", overflow: "visible" }}>
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={padL} y1={yFor(t)} x2={W - padR} y2={yFor(t)} stroke="var(--border)" strokeWidth="1"/>
            <text x={padL - 8} y={yFor(t) + 4} textAnchor="end" fontSize="10" fill="var(--ink-3)" fontFamily="var(--font-mono)">#{t}</text>
          </g>
        ))}
        {xLabels.map((d, i) => {
          const origIdx = trend.indexOf(d);
          return (
            <text key={i} x={xFor(origIdx)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--ink-3)" fontFamily="var(--font-mono)">
              {fmtDay(d.day)}
            </text>
          );
        })}
        <path d={areaPath} fill="var(--accent)" opacity="0.06"/>
        <path ref={lineRef} d={linePath} fill="none" stroke="var(--accent-line)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx={xFor(n - 1)} cy={yFor(vals[n - 1])} r="3.5" fill="var(--accent)"/>
      </svg>
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, delta, deltaLabel, color, loading }) {
  if (loading) return (
    <div className="card" style={{ padding: "18px 20px" }}>
      <div className="skel" style={{ height: 11, width: 80, marginBottom: 14 }}/>
      <div className="skel" style={{ height: 32, width: 60 }}/>
    </div>
  );
  return (
    <div className="card" style={{ padding: "18px 20px" }}>
      <div className="eyebrow" style={{ fontSize: 10, marginBottom: 10 }}>{label}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <div className="mono" style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.03em", color: color || "var(--ink)" }}>
          {value ?? <span className="faint" style={{ fontSize: 20 }}>—</span>}
        </div>
        {delta != null && (
          <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: delta < 0 ? "var(--up)" : delta > 0 ? "var(--down)" : "var(--ink-3)" }}>
            {delta < 0 ? `▲${Math.abs(delta)}` : delta > 0 ? `▼${delta}` : "—"}
          </span>
        )}
      </div>
      {sub && <div className="faint" style={{ fontSize: 11.5, marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

// ── Insight strip ─────────────────────────────────────────────────────────────

function InsightItem({ icon, color, text, onAsk }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "13px 18px", borderBottom: "1px solid var(--border)" }}>
      <div style={{ width: 28, height: 28, borderRadius: 8, background: color + "18", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon name={icon} size={14} style={{ color }}/>
      </div>
      <div style={{ flex: 1, fontSize: 13, lineHeight: 1.55, paddingTop: 4 }}>{text}</div>
      {onAsk && (
        <button onClick={() => onAsk(text)} className="btn btn-sm btn-ghost" style={{ flexShrink: 0, marginTop: 2, fontSize: 11.5 }}>
          Ask
        </button>
      )}
    </div>
  );
}

// ── Mini keyword table ────────────────────────────────────────────────────────

function MiniTable({ title, icon, rows, loading, emptyMsg, onRow, onViewAll }) {
  return (
    <div className="card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
        <Icon name={icon} size={15} style={{ color: "var(--ink-2)" }}/>
        <span style={{ fontSize: 13, fontWeight: 600, flex: 1 }}>{title}</span>
        {onViewAll && rows.length > 0 && (
          <button onClick={onViewAll} className="btn btn-sm btn-ghost" style={{ fontSize: 11.5 }}>View all</button>
        )}
      </div>
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <div key={i} style={{ display: "flex", gap: 12, padding: "11px 16px", borderBottom: i < 4 ? "1px solid var(--border)" : "none" }}>
            <div className="skel" style={{ height: 14, flex: 1 }}/>
            <div className="skel" style={{ height: 14, width: 40 }}/>
          </div>
        ))
      ) : rows.length === 0 ? (
        <div style={{ padding: "28px 16px", textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>{emptyMsg}</div>
      ) : (
        rows.map((k, i) => (
          <div key={k.id} onClick={() => onRow?.(k)}
            className="rt-hoverrow"
            style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", borderBottom: i < rows.length - 1 ? "1px solid var(--border)" : "none", cursor: "pointer" }}>
            <span className="mono faint" style={{ width: 16, textAlign: "right", fontSize: 11, flexShrink: 0 }}>{i + 1}</span>
            <span style={{ flex: 1, fontSize: 13, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{k.term}</span>
            {k.intent && <IntentTag intent={k.intent} mini/>}
            <span className="mono" style={{ fontSize: 13.5, fontWeight: 600, flexShrink: 0 }}>#{k.best_pos}</span>
            {k.delta != null && (
              <span className="mono" style={{ fontSize: 11, minWidth: 28, textAlign: "right", flexShrink: 0,
                color: k.delta < 0 ? "var(--up)" : k.delta > 0 ? "var(--down)" : "var(--ink-3)" }}>
                {k.delta < 0 ? `▲${Math.abs(k.delta)}` : k.delta > 0 ? `▼${k.delta}` : "—"}
              </span>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// ── Overview screen ───────────────────────────────────────────────────────────

export default function OverviewScreen({ project, onAsk, onOpenKeyword, onNavigate }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!project?.id) return;
    setLoading(true);
    fetch(`/api/settings/projects/${project.id}/overview`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [project?.id]);

  const insights = useMemo(() => {
    if (!data) return [];
    const { stats } = data;
    const out = [];
    if (stats.improved > 0)
      out.push({ id: "imp", icon: "arrowUp", color: "var(--up)",
        text: `${stats.improved} keyword${stats.improved > 1 ? "s" : ""} moved up in position since yesterday.` });
    if (stats.declined > 0)
      out.push({ id: "dec", icon: "arrowDown", color: "var(--down)",
        text: `${stats.declined} keyword${stats.declined > 1 ? "s" : ""} dropped in position since yesterday — worth monitoring.` });
    if (stats.top10 > 0) {
      const pct = Math.round(stats.top10 / stats.total * 100);
      out.push({ id: "t10", icon: "bolt", color: "var(--accent)",
        text: `${stats.top10} of ${stats.total} keywords (${pct}%) are ranking in the top 10.` });
    }
    if (stats.top3 > 0)
      out.push({ id: "t3", icon: "target", color: "var(--up)",
        text: `${stats.top3} keyword${stats.top3 > 1 ? "s are" : " is"} in the top 3 — strong visibility signals.` });
    if (stats.total - stats.ranked > 0) {
      const n = stats.total - stats.ranked;
      out.push({ id: "unranked", icon: "search", color: "var(--ink-3)",
        text: `${n} keyword${n > 1 ? "s have" : " has"} no ranking data yet. Run Track Now to capture positions.` });
    }
    if (stats.not_in_top10 > 0 && data.quickwins.length > 0)
      out.push({ id: "qw", icon: "chevUp", color: "#C27803",
        text: `${data.quickwins.length} keyword${data.quickwins.length > 1 ? "s are" : " is"} ranking between 5–15 — small optimisations could push them into the top 5.` });
    return out.slice(0, 4);
  }, [data]);

  const fmtDate = iso => iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : null;
  const lastPull = fmtDate(data?.last_tracked);

  const goKeywords = (kw) => {
    if (onNavigate) onNavigate("keywords", kw?.term);
    else if (onOpenKeyword) onOpenKeyword(kw);
  };

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "28px 32px 80px", display: "flex", flexDirection: "column", gap: 22 }}>

      {/* header */}
      <header style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Overview</div>
          <h1 className="serif" style={{ margin: 0, fontSize: 30, fontWeight: 500, letterSpacing: "-0.02em" }}>Rankings standing</h1>
          <div className="faint" style={{ fontSize: 13, marginTop: 5 }}>
            {loading ? "Loading…" : lastPull ? `Last tracked ${lastPull} · ${project?.domain}` : `No tracking data yet · ${project?.domain}`}
          </div>
        </div>
      </header>

      {/* stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
        <StatCard loading={loading} label="Total keywords" value={data?.stats.total} sub={`${data?.stats.ranked ?? 0} have ranking data`}/>
        <StatCard loading={loading} label="Ranking top 10" value={data?.stats.top10}
          sub={data?.stats.total ? `${Math.round((data.stats.top10 / data.stats.total) * 100)}% of all keywords` : ""}
          color={data?.stats.top10 > 0 ? "var(--up)" : undefined}/>
        <StatCard loading={loading} label="Average position"
          value={data?.stats.avg_pos != null ? `#${data.stats.avg_pos}` : null}
          delta={data?.stats.avg_delta}
          sub="best position per keyword"/>
        <StatCard loading={loading} label="Improved today" value={data?.stats.improved}
          color={data?.stats.improved > 0 ? "var(--up)" : undefined}
          sub={data?.stats.declined > 0 ? `${data.stats.declined} declined` : "no declines today"}/>
      </div>

      {/* trend + insights */}
      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 14, alignItems: "stretch" }}>
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "14px 18px 4px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Average position over time</div>
              <div className="faint" style={{ fontSize: 11.5, marginTop: 2 }}>lower number = better ranking</div>
            </div>
            {data?.trend.length > 0 && (
              <span className="mono faint" style={{ fontSize: 11 }}>{data.trend.length} day{data.trend.length !== 1 ? "s" : ""} of data</span>
            )}
          </div>
          {loading
            ? <div className="skel" style={{ height: 220, margin: 16, borderRadius: 8 }}/>
            : <TrendChart trend={data?.trend ?? []}/>
          }
        </div>

        <div className="card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
            <Icon name="sparkles" size={15} style={{ color: "var(--ink-2)" }}/>
            <span style={{ fontSize: 13, fontWeight: 600 }}>What the data shows</span>
          </div>
          {loading ? (
            <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
              {[80, 100, 65].map((w, i) => <div key={i} className="skel" style={{ height: 14, width: `${w}%` }}/>)}
            </div>
          ) : insights.length === 0 ? (
            <div style={{ padding: "32px 18px", textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>
              Track keywords to generate insights.
            </div>
          ) : (
            <div style={{ flex: 1, overflowY: "auto" }}>
              {insights.map(ins => (
                <InsightItem key={ins.id} icon={ins.icon} color={ins.color} text={ins.text}
                  onAsk={onAsk ? () => onAsk({ text: ins.text }) : null}/>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* movers + quick wins */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <MiniTable
          title="Biggest movers today"
          icon="arrowUp"
          rows={data?.movers ?? []}
          loading={loading}
          emptyMsg="No position improvements yet — track to see movers."
          onRow={goKeywords}
          onViewAll={() => onNavigate?.("keywords")}
        />
        <MiniTable
          title="Quick wins · ranking 5–15"
          icon="bolt"
          rows={data?.quickwins ?? []}
          loading={loading}
          emptyMsg="No keywords in positions 5–15. Keep tracking!"
          onRow={goKeywords}
          onViewAll={() => onNavigate?.("keywords")}
        />
      </div>
    </div>
  );
}
