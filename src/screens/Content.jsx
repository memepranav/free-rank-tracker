import React, { useState, useEffect } from "react";
import { Icon, IntentTag } from "../components/kit.jsx";

const CATEGORIES = [
  { key: "not_covered",    label: "Not covered",     color: "var(--down)",   bg: "var(--down-soft)",  icon: "minus" },
  { key: "low_performance",label: "Low performance",  color: "#C27803",       bg: "#FEF9C3",           icon: "chevDown" },
  { key: "winning",        label: "Winning",          color: "var(--up)",     bg: "var(--up-soft)",    icon: "check" },
];

function CategoryBadge({ cat, count, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      display: "inline-flex", alignItems: "center", gap: 7,
      padding: "7px 14px", borderRadius: 99, border: "none", cursor: "pointer",
      background: active ? cat.color : "var(--surface-sunk)",
      color: active ? "#fff" : "var(--ink-2)",
      fontWeight: active ? 600 : 500, fontSize: 13,
      transition: "all .15s",
    }}>
      <Icon name={cat.icon} size={13}/>
      {cat.label}
      <span style={{
        background: active ? "rgba(255,255,255,0.25)" : "var(--surface)",
        borderRadius: 99, padding: "1px 7px", fontSize: 11, fontWeight: 700,
      }}>{count}</span>
    </button>
  );
}

function CompetitorSuggestion({ c }) {
  const display = (c.url || c.domain).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
      <span className="mono" style={{
        fontSize: 11, fontWeight: 700, minWidth: 24, textAlign: "center",
        background: "var(--surface-sunk)", borderRadius: 6, padding: "2px 6px", color: "var(--ink-2)",
      }}>#{c.position}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {c.title && (
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--ink)", marginBottom: 3, lineHeight: 1.4 }}>{c.title}</div>
        )}
        <a href={c.url || `https://${c.domain}`} target="_blank" rel="noopener noreferrer"
          className="mono rt-url-link"
          style={{ fontSize: 11, color: "var(--ink-3)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>
          {display}<Icon name="external" size={10} style={{ flexShrink: 0, opacity: 0.5 }}/>
        </a>
      </div>
      <span className="mono faint" style={{ fontSize: 11, flexShrink: 0 }}>{c.domain.replace(/\.(com|io|co|net|org|so)$/, "")}</span>
    </div>
  );
}

function KeywordGapCard({ kw, cat }) {
  const [open, setOpen] = useState(false);
  const comps = kw.top_competitors || [];
  const pos = kw.best_pos != null ? Number(kw.best_pos) : null;

  return (
    <div style={{ borderBottom: "1px solid var(--border)", padding: "0 20px" }}>
      <div onClick={() => comps.length && setOpen(o => !o)}
        className="rt-hoverrow"
        style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", cursor: comps.length ? "pointer" : "default" }}>

        {/* status dot */}
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: cat.color, flexShrink: 0 }}/>

        {/* keyword + intent */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 500, fontSize: 13.5, marginBottom: 3 }}>{kw.term}</div>
          {kw.intent && <IntentTag intent={kw.intent} mini/>}
        </div>

        {/* current position */}
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          {pos != null ? (
            <>
              <div className="mono" style={{ fontSize: 15, fontWeight: 600, color: cat.color }}>#{pos}</div>
              <div className="eyebrow" style={{ fontSize: 9 }}>current</div>
            </>
          ) : (
            <span style={{ fontSize: 12, color: cat.color, fontWeight: 600 }}>Unranked</span>
          )}
        </div>

        {/* competitor count + expand */}
        {comps.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <span className="faint" style={{ fontSize: 11 }}>{comps.length} competitor{comps.length !== 1 ? "s" : ""}</span>
            <Icon name={open ? "chevUp" : "chevDown"} size={13} style={{ color: "var(--ink-3)" }}/>
          </div>
        )}
        {comps.length === 0 && (
          <span className="faint" style={{ fontSize: 11 }}>No SERP data yet</span>
        )}
      </div>

      {/* competitor suggestions */}
      {open && comps.length > 0 && (
        <div style={{ paddingBottom: 14 }}>
          <div className="eyebrow" style={{ fontSize: 9.5, marginBottom: 8, color: "var(--ink-3)" }}>
            {cat.key === "not_covered" ? "Pages you need to create content for:" : "Pages outranking you — use as reference:"}
          </div>
          {comps.map((c, i) => <CompetitorSuggestion key={i} c={c}/>)}
        </div>
      )}
    </div>
  );
}

export default function ContentScreen({ project }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive]   = useState("not_covered");

  useEffect(() => {
    if (!project?.id) return;
    setLoading(true);
    fetch(`/api/settings/projects/${project.id}/content-gaps`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [project?.id]);

  const cat     = CATEGORIES.find(c => c.key === active);
  const items   = data?.[active] ?? [];
  const total   = data ? (data.not_covered.length + data.low_performance.length + data.winning.length) : 0;

  return (
    <div style={{ padding: "24px 28px 80px", display: "flex", flexDirection: "column", gap: 20 }}>

      {/* header */}
      <header style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Content</div>
          <h1 className="serif" style={{ margin: 0, fontSize: 26, fontWeight: 500, letterSpacing: "-0.02em" }}>Content gaps</h1>
          <div className="faint" style={{ fontSize: 13, marginTop: 5 }}>
            {loading ? "Analysing keywords…" : `${total} keywords analysed across ${project?.domain}`}
          </div>
        </div>
      </header>

      {/* category tabs */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {CATEGORIES.map(c => (
          <CategoryBadge key={c.key} cat={c}
            count={data?.[c.key]?.length ?? 0}
            active={active === c.key}
            onClick={() => setActive(c.key)}/>
        ))}
      </div>

      {/* list */}
      <div className="card" style={{ overflow: "hidden" }}>
        {/* section header */}
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: cat.color }}/>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{cat.label}</div>
            <div className="faint" style={{ fontSize: 12 }}>
              {cat.key === "not_covered"    && "Your domain doesn't appear in SERP results for these keywords."}
              {cat.key === "low_performance" && "Your domain ranks but position is 6 or lower — room to improve."}
              {cat.key === "winning"         && "Ranking in the top 5 — these pages are performing well."}
            </div>
          </div>
          <span className="mono" style={{ marginLeft: "auto", fontSize: 12, color: cat.color, fontWeight: 700 }}>{items.length} keywords</span>
        </div>

        {loading ? (
          <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>Loading…</div>
        ) : items.length === 0 ? (
          <div style={{ padding: "48px 24px", textAlign: "center" }}>
            <div className="faint" style={{ fontSize: 13 }}>
              {total === 0 ? "Run Track Now on the Keywords page to populate gap analysis." : `No keywords in this category.`}
            </div>
          </div>
        ) : (
          items.map(kw => <KeywordGapCard key={kw.id} kw={kw} cat={cat}/>)
        )}
      </div>
    </div>
  );
}
