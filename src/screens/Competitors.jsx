import React, { useState, useEffect } from "react";
import { Icon, OverlapBar, PanelHead } from "../components/kit.jsx";

export default function CompetitorsScreen({ project }) {
  const [phase, setPhase]           = useState("discovery");
  const [comps, setComps]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(new Set());
  const [matrix, setMatrix]         = useState([]);
  const [matrixLoading, setMatrixLoading] = useState(false);

  useEffect(() => {
    if (!project?.id) return;
    setLoading(true);
    fetch(`/api/settings/projects/${project.id}/serp-competitors`)
      .then(r => r.json())
      .then(data => { setComps(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [project?.id]);

  const toggle = (domain) => setSelected(prev => {
    const next = new Set(prev);
    next.has(domain) ? next.delete(domain) : next.add(domain);
    return next;
  });

  const goTracking = async () => {
    if (!selected.size) return;
    setPhase("tracking");
    setMatrixLoading(true);
    const domains = [...selected].join(",");
    fetch(`/api/settings/projects/${project.id}/competitor-matrix?domains=${encodeURIComponent(domains)}`)
      .then(r => r.json())
      .then(data => { setMatrix(data); setMatrixLoading(false); })
      .catch(() => setMatrixLoading(false));
  };

  const selectedList = [...selected];

  if (!project) return null;

  return (
    <div style={{ padding: "24px 28px 80px", display: "flex", flexDirection: "column", gap: 18 }}>

      {/* header */}
      <header style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Competitors</div>
          <h1 className="serif" style={{ margin: 0, fontSize: 26, fontWeight: 500, letterSpacing: "-0.02em" }}>Who shares your SERPs</h1>
          <div className="faint" style={{ fontSize: 13, marginTop: 5 }}>
            Domains found in your tracked keyword results — ranked by overlap.
          </div>
        </div>
        <div style={{ display: "inline-flex", background: "var(--surface-sunk)", borderRadius: "var(--radius-sm)", padding: 3, gap: 2 }}>
          {[["discovery", "Discovery"], ["tracking", "Tracking"]].map(([k, l]) => {
            const isTracking = k === "tracking";
            const disabled = isTracking && selected.size === 0;
            return (
              <button key={k} onClick={() => isTracking ? goTracking() : setPhase(k)}
                disabled={disabled}
                className="btn btn-sm" style={{
                  border: "none", background: phase === k ? "var(--surface)" : "transparent",
                  color: phase === k ? "var(--ink)" : disabled ? "var(--ink-3)" : "var(--ink-2)",
                  boxShadow: phase === k ? "var(--shadow-soft)" : "none",
                  fontWeight: phase === k ? 600 : 500,
                  cursor: disabled ? "default" : "pointer",
                }}>
                {l}
                {isTracking && selected.size > 0 && (
                  <span className="mono" style={{ marginLeft: 5, opacity: .6 }}>{selected.size}</span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {phase === "discovery" ? (
        <div className="card" style={{ overflow: "hidden" }}>
          <PanelHead
            title="Competing domains"
            sub={loading ? "Loading…" : comps.length === 0 ? "Run Track Now to populate competitor data" : `${selected.size} selected · sorted by shared-keyword count`}
            right={selected.size > 0 && (
              <button className="btn btn-sm btn-primary" onClick={goTracking}>
                <Icon name="check" size={14}/> View tracking matrix
              </button>
            )}
          />

          {loading ? (
            <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>
              Loading competitor data…
            </div>
          ) : comps.length === 0 ? (
            <div style={{ padding: "48px 24px", textAlign: "center" }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>No competitor data yet</div>
              <div className="faint" style={{ fontSize: 13 }}>
                Click <strong>Track Now</strong> on the Keywords page — competitor domains are extracted from the SERP results automatically.
              </div>
            </div>
          ) : (
            comps.map((c, i) => {
              const on = selected.has(c.domain);
              return (
                <div key={c.domain} onClick={() => toggle(c.domain)} className="rt-hoverrow" style={{
                  display: "grid", gridTemplateColumns: "32px 1.6fr 1fr 100px 100px",
                  alignItems: "center", gap: 16, padding: "14px 20px",
                  borderBottom: i < comps.length - 1 ? "1px solid var(--border)" : "none",
                  cursor: "pointer",
                }}>
                  <span style={{
                    width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                    border: "1.6px solid " + (on ? "var(--accent)" : "var(--border-strong)"),
                    background: on ? "var(--accent)" : "transparent",
                    color: "var(--on-accent)", display: "flex", alignItems: "center", justifyContent: "center",
                  }}>{on && <Icon name="check" size={11}/>}</span>

                  <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
                    <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="mono rt-url-link"
                      style={{ fontSize: 13.5, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4, textDecoration: "none", color: "var(--ink)" }}>
                      {c.domain}
                      <Icon name="external" size={11} style={{ opacity: 0.45, flexShrink: 0 }}/>
                    </a>
                    <span className="faint" style={{ fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {Array.isArray(c.terms) ? c.terms.slice(0, 4).join(", ") + (c.terms.length > 4 ? ` +${c.terms.length - 4}` : "") : ""}
                    </span>
                  </div>

                  <OverlapBar value={Number(c.overlap_pct)}/>

                  <div style={{ textAlign: "right" }}>
                    <div className="mono tnum" style={{ fontSize: 15 }}>#{c.avg_position}</div>
                    <div className="eyebrow" style={{ fontSize: 9.5 }}>avg pos</div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <span className="mono tnum" style={{ fontSize: 15 }}>{c.shared_keywords}</span>
                    <div className="eyebrow" style={{ fontSize: 9.5 }}>shared kw</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="card" style={{ overflow: "auto" }}>
          <PanelHead
            title="You vs. competitors"
            sub="Your position alongside each competitor per keyword · green = you lead"
            right={<button className="btn btn-sm" onClick={() => setPhase("discovery")}><Icon name="plus" size={14}/> Edit selection</button>}
          />

          {matrixLoading ? (
            <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>
              Building matrix…
            </div>
          ) : matrix.length === 0 ? (
            <div style={{ padding: "48px 24px", textAlign: "center" }}>
              <div className="faint" style={{ fontSize: 13 }}>Select competitors in Discovery and click View tracking matrix.</div>
            </div>
          ) : (
            <table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", minWidth: 600, fontSize: 13 }}>
              <thead>
                <tr style={{ background: "var(--surface-2)" }}>
                  <th style={{ position: "sticky", left: 0, background: "var(--surface-2)", textAlign: "left", padding: "11px 16px", borderBottom: "1px solid var(--border-strong)", borderRight: "1px solid var(--border)", minWidth: 220, fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink-3)", fontWeight: 600 }}>Keyword</th>
                  <th style={{ textAlign: "center", padding: "11px 14px", borderBottom: "1px solid var(--border-strong)", fontSize: 11, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--ink)", fontWeight: 700, width: 70 }}>You</th>
                  {selectedList.map(d => (
                    <th key={d} style={{ textAlign: "center", padding: "11px 14px", borderBottom: "1px solid var(--border-strong)", fontSize: 11.5, color: "var(--ink-2)", fontWeight: 500, fontFamily: "var(--font-mono)", whiteSpace: "nowrap" }}>
                      {d.replace(/\.(com|io|co|net|org)$/, "")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map(row => (
                  <tr key={row.id} className="rt-hoverrow">
                    <td style={{ position: "sticky", left: 0, background: "var(--surface)", padding: "10px 16px", borderBottom: "1px solid var(--border)", borderRight: "1px solid var(--border)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 220 }}>{row.term}</td>
                    <td style={{ textAlign: "center", padding: "10px 14px", borderBottom: "1px solid var(--border)" }}>
                      <span className="mono tnum" style={{ fontSize: 14, fontWeight: 600 }}>
                        {row.our_position != null ? `#${row.our_position}` : <span className="faint">—</span>}
                      </span>
                    </td>
                    {selectedList.map(d => {
                      const cp = row.competitors[d];
                      const weWin = cp != null && row.our_position != null && row.our_position < cp;
                      const theyWin = cp != null && row.our_position != null && row.our_position > cp;
                      return (
                        <td key={d} style={{ textAlign: "center", padding: "10px 14px", borderBottom: "1px solid var(--border)" }}>
                          {cp == null
                            ? <span className="mono faint">—</span>
                            : <span className="mono tnum" style={{ fontSize: 13.5, fontWeight: 500, color: weWin ? "var(--up)" : theyWin ? "var(--down)" : "var(--ink-2)" }}>#{cp}</span>
                          }
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
