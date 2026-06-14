// App.jsx — shell: sidebar, topbar, routing, theme/accent/density, copilot, tweaks

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Icon, IntentTag } from "./components/kit.jsx";
import OverviewScreen from "./screens/Overview.jsx";
import KeywordsScreen from "./screens/Keywords.jsx";
import CompetitorsScreen from "./screens/Competitors.jsx";
import ContentScreen from "./screens/Content.jsx";
import SettingsScreen from "./screens/Settings.jsx";
import Copilot from "./Copilot.jsx";
import NewProjectModal from "./NewProjectModal.jsx";
import { useTweaks, TweaksPanel, TweakSection, TweakColor, TweakToggle, TweakRadio, TweakSelect } from "./Tweaks.jsx";

const TWEAK_DEFAULTS = {
  accent: "#1C1A17",
  dark: false,
  density: "comfortable",
  numFont: "Geist Mono",
};

const NUM_FONTS = {
  "Geist Mono": '"Geist Mono", ui-monospace, monospace',
  "JetBrains Mono": '"JetBrains Mono", ui-monospace, monospace',
  "DM Mono": '"DM Mono", ui-monospace, monospace',
  "IBM Plex Mono": '"IBM Plex Mono", ui-monospace, monospace',
};

// derive accent CSS vars from chosen hex + theme
function applyAccent(hex, dark) {
  const root = document.documentElement;
  const isInk = hex.toLowerCase() === "#1c1a17";
  let accent = hex, onAccent = "#FFFFFF";
  if (isInk) {
    accent = dark ? "#F2EFE9" : "#1C1A17";
    onAccent = dark ? "#16140F" : "#F7F5F0";
  } else if (dark) {
    // brighten chromatic accents slightly in dark
    accent = hex === "#3B30D9" ? "#6A60F2" : "#1FB6AB";
  }
  root.style.setProperty("--accent", accent);
  root.style.setProperty("--accent-line", accent);
  root.style.setProperty("--on-accent", onAccent);
  // soft tint
  const r = parseInt(accent.slice(1, 3), 16), g = parseInt(accent.slice(3, 5), 16), b = parseInt(accent.slice(5, 7), 16);
  root.style.setProperty("--accent-2", `rgba(${r},${g},${b},${dark ? 0.16 : 0.09})`);
}

const NAV = [
  ["overview", "Overview", "overview"],
  ["keywords", "Keywords", "keywords"],
  ["competitors", "Competitors", "competitors"],
  ["content", "Content", "content"],
  ["settings", "Settings", "settings"],
];

function GlobalSearch({ project, onSelect }) {
  const [q, setQ]           = useState("");
  const [open, setOpen]     = useState(false);
  const [keywords, setKW]   = useState([]);
  const [idx, setIdx]       = useState(-1);
  const ref                 = useRef(null);
  const inputRef            = useRef(null);
  const fetchedFor          = useRef(null);

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  useEffect(() => { fetchedFor.current = null; setKW([]); }, [project?.id]);

  const ensureFetched = () => {
    if (!project?.id || fetchedFor.current === project.id) return;
    fetchedFor.current = project.id;
    fetch(`/api/settings/projects/${project.id}/keywords`)
      .then(r => r.json())
      .then(rows => setKW(Array.isArray(rows) ? rows : []))
      .catch(() => {});
  };

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const lo = q.toLowerCase();
    return keywords.filter(k => k.term.toLowerCase().includes(lo)).slice(0, 8);
  }, [q, keywords]);

  const pick = (kw) => { setQ(""); setOpen(false); setIdx(-1); onSelect(kw); };

  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setIdx(i => Math.min(i + 1, results.length - 1)); }
    else if (e.key === "ArrowUp")  { e.preventDefault(); setIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && idx >= 0) pick(results[idx]);
    else if (e.key === "Escape") { setOpen(false); setIdx(-1); inputRef.current?.blur(); }
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <Icon name="search" size={15} style={{ position: "absolute", left: 11, color: "var(--ink-3)", pointerEvents: "none" }}/>
        <input ref={inputRef} value={q} placeholder="Search keywords…"
          onFocus={() => { ensureFetched(); setOpen(true); }}
          onChange={e => { setQ(e.target.value); setOpen(true); setIdx(-1); }}
          onKeyDown={onKey}
          style={{ padding: "8px 12px 8px 34px", paddingRight: q ? 30 : 12, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)", fontSize: 13, width: 220, fontFamily: "var(--font-ui)" }}/>
        {q && (
          <button onClick={() => { setQ(""); setOpen(false); inputRef.current?.focus(); }}
            style={{ position: "absolute", right: 8, background: "none", border: "none", cursor: "pointer", color: "var(--ink-3)", padding: 2, display: "flex" }}>
            <Icon name="x" size={13}/>
          </button>
        )}
      </div>

      {open && results.length > 0 && (
        <div className="card" style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, width: 320, boxShadow: "var(--shadow-pop)", zIndex: 100, overflow: "hidden", padding: "4px 0" }}>
          <div style={{ padding: "6px 14px 4px", fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ink-3)", fontWeight: 600 }}>Keywords</div>
          {results.map((kw, i) => {
            const pos = kw.desktop_position ?? kw.mobile_position ?? null;
            return (
              <div key={kw.id} onClick={() => pick(kw)} onMouseEnter={() => setIdx(i)}
                className="rt-hoverrow"
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", cursor: "pointer", background: i === idx ? "var(--surface-2)" : "transparent" }}>
                <Icon name="keywords" size={13} style={{ color: "var(--ink-3)", flexShrink: 0 }}/>
                <span style={{ flex: 1, fontSize: 13.5, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{kw.term}</span>
                {kw.intent && <IntentTag intent={kw.intent} mini/>}
                {pos != null
                  ? <span className="mono" style={{ fontSize: 12, color: "var(--ink-3)", flexShrink: 0 }}>#{pos}</span>
                  : <span className="faint" style={{ fontSize: 11, flexShrink: 0 }}>unranked</span>
                }
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ProjectSwitcher({ projects, active, onSelect, onNew }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button className="btn" onClick={() => setOpen(o => !o)} style={{ gap: 10, paddingLeft: 10 }}>
        <span style={{ width: 22, height: 22, borderRadius: 6, background: "var(--accent)", color: "var(--on-accent)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12, fontFamily: "var(--font-display)" }}>{active.name[0]}</span>
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.2 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{active.name}</span>
          <span className="mono faint" style={{ fontSize: 10.5 }}>{active.domain}</span>
        </span>
        <Icon name="chevDown" size={14} style={{ color: "var(--ink-3)", marginLeft: 2 }}/>
      </button>
      {open && (
        <div className="card" style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, width: 260, boxShadow: "var(--shadow-pop)", zIndex: 40, overflow: "hidden", padding: 6 }}>
          {projects.map(p => (
            <button key={p.id} onClick={() => { onSelect(p); setOpen(false); }} className="rt-hoverrow" style={{
              display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 10px", border: "none",
              background: p.id === active.id ? "var(--accent-2)" : "transparent", borderRadius: 7, cursor: "pointer", textAlign: "left",
            }}>
              <span style={{ width: 22, height: 22, borderRadius: 6, background: "var(--surface-sunk)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12, fontFamily: "var(--font-display)" }}>{p.name[0]}</span>
              <span style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
                <div className="mono faint" style={{ fontSize: 10.5 }}>{p.domain}</div>
              </span>
              <span className="mono faint" style={{ fontSize: 11 }}>{p.keywords}</span>
            </button>
          ))}
          <div style={{ height: 1, background: "var(--border)", margin: "6px 4px" }}></div>
          <button onClick={() => { setOpen(false); onNew(); }} className="rt-hoverrow" style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "9px 10px", border: "none", background: "transparent", borderRadius: 7, cursor: "pointer", color: "var(--ink-2)", fontSize: 13 }}>
            <Icon name="plus" size={15}/> New project
          </button>
        </div>
      )}
    </div>
  );
}

const VALID_ROUTES = new Set(["overview", "keywords", "competitors", "content", "settings"]);
const routeFromHash = () => {
  const h = window.location.hash.replace(/^#\/?/, "");
  return VALID_ROUTES.has(h) ? h : "overview";
};

export default function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [route, setRoute] = useState(routeFromHash);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [kwSearch, setKwSearch] = useState("");
  const [seed, setSeed] = useState(null);
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  // overview async-fill demo (once per session)
  const [loading, setLoading] = useState(() => !sessionStorage.getItem("rt_loaded"));
  const [partial, setPartial] = useState(() => !sessionStorage.getItem("rt_loaded"));
  const fillTimers = useRef([]);

  const navigate = (r) => { setRoute(r); window.location.hash = r; };

  useEffect(() => {
    const handler = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  // run the SERP→GSC→GA "filling in" sequence; reused on first load and on
  // creating a project (its first data pull lands the dashboard mid-fill).
  const startFill = () => {
    fillTimers.current.forEach(clearTimeout);
    setLoading(true); setPartial(true);
    fillTimers.current = [
      setTimeout(() => setLoading(false), 1300),
      setTimeout(() => { setPartial(false); sessionStorage.setItem("rt_loaded", "1"); }, 2600),
    ];
  };

  // load projects from DB on mount — only set activeProject if none is selected yet
  useEffect(() => {
    fetch("/api/settings/projects")
      .then(r => r.json())
      .then(rows => {
        setProjects(rows);
        setActiveProject(prev => prev ?? rows[0] ?? null);
      })
      .catch(console.error);
  }, []);

  const createProject = (proj) => {
    setProjects(p => [...p, proj]);
    setActiveProject(proj);
    setNewProjectOpen(false);
    navigate("keywords");
    // don't call startFill — that's only for the overview skeleton
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", t.dark ? "dark" : "light");
    document.documentElement.setAttribute("data-density", t.density === "compact" ? "compact" : "comfortable");
    document.documentElement.style.setProperty("--font-mono", NUM_FONTS[t.numFont] || NUM_FONTS["Geist Mono"]);
    applyAccent(t.accent, t.dark);
  }, [t.accent, t.dark, t.density, t.numFont]);

  useEffect(() => {
    if (loading) startFill();
    return () => fillTimers.current.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCopilot = (s) => { setSeed(s); setCopilotOpen(true); };
  const askInsight = (ins) => openCopilot("About this finding — " + ins.text + " What should I do?");
  const openKeyword = (k) => openCopilot(`Tell me about “${k.term}” and how to improve it`);

  const screen = () => {
    if (!activeProject) return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", flexDirection: "column", gap: 12 }}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: "var(--accent)", opacity: 0.15 }}/>
        <div style={{ fontSize: 13, color: "var(--ink-3)" }}>Loading projects…</div>
      </div>
    );
    switch (route) {
      case "overview":   return <OverviewScreen project={activeProject} onAsk={askInsight} onOpenKeyword={openKeyword} onNavigate={(r, kw) => { navigate(r); if (kw) setKwSearch(kw); }}/>;
      case "keywords":   return <KeywordsScreen project={activeProject} onAsk={(p) => openCopilot(p.text)} initialSearch={kwSearch}/>;
      case "competitors":return <CompetitorsScreen loading={false} onAsk={openCopilot} project={activeProject}/>;
      case "content":    return <ContentScreen project={activeProject}/>;
      case "settings":   return <SettingsScreen/>;
      default: return null;
    }
  };

  const fullBleed = route === "content"; // workspace fills

  return (
    <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", height: "100%", minHeight: 0 }}>
      {/* sidebar */}
      <nav style={{ borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", padding: "16px 12px", background: "var(--surface)", minHeight: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "4px 8px 18px" }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: "var(--accent)", color: "var(--on-accent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="target" size={17}/>
          </div>
          <div style={{ lineHeight: 1.05, display: "flex", flexDirection: "column", gap: 2 }}>
            <div className="serif" style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>Rank Tracker</div>
            <div className="eyebrow" style={{ fontSize: 8.5 }}>precision SEO</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {NAV.map(([key, label, icon]) => (
            <button key={key} onClick={() => navigate(key)} style={{
              display: "flex", alignItems: "center", gap: 11, padding: "9px 11px", borderRadius: 8, border: "none", cursor: "pointer",
              background: route === key ? "var(--accent-2)" : "transparent", color: route === key ? "var(--ink)" : "var(--ink-2)",
              fontSize: 13.5, fontWeight: route === key ? 600 : 500, textAlign: "left", fontFamily: "var(--font-ui)",
              position: "relative", transition: "background .12s",
            }} className="rt-navitem">
              {route === key && <span style={{ position: "absolute", left: -12, top: "50%", transform: "translateY(-50%)", width: 3, height: 18, background: "var(--accent)", borderRadius: 99 }}></span>}
              <Icon name={icon} size={17}/> {label}
            </button>
          ))}
        </div>

        <div style={{ flex: 1 }}></div>

        <button onClick={() => openCopilot(null)} className="rt-navitem" style={{
          display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", borderRadius: 9, cursor: "pointer",
          background: "var(--accent)", color: "var(--on-accent)", border: "none", fontSize: 13.5, fontWeight: 600, fontFamily: "var(--font-ui)", marginBottom: 10, whiteSpace: "nowrap",
        }}>
          <Icon name="copilot" size={17}/> Ask the analyst
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px", borderTop: "1px solid var(--border)" }}>
          <div style={{ width: 28, height: 28, borderRadius: 99, background: "var(--surface-sunk)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600 }}>SK</div>
          <div style={{ flex: 1, lineHeight: 1.2 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600 }}>Sam Keller</div>
            <div className="faint" style={{ fontSize: 10.5 }}>Growth team</div>
          </div>
        </div>
      </nav>

      {/* main column */}
      <div style={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0 }}>
        <header style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 22px", borderBottom: "1px solid var(--border)", background: "var(--surface)", flexShrink: 0 }}>
          {activeProject && <ProjectSwitcher projects={projects} active={activeProject} onSelect={setActiveProject} onNew={() => setNewProjectOpen(true)}/>}
          <div style={{ flex: 1 }}></div>
          <GlobalSearch project={activeProject} onSelect={kw => { setKwSearch(kw.term); navigate("keywords"); }}/>
          <button className="btn btn-ghost" style={{ padding: 9 }} onClick={() => setTweak("dark", !t.dark)} title="Toggle theme">
            <Icon name={t.dark ? "sun" : "moon"} size={17}/>
          </button>
          <button className="btn btn-primary" onClick={() => openCopilot(null)}><Icon name="copilot" size={15}/> Copilot</button>
        </header>

        <main style={{ flex: 1, overflow: fullBleed ? "hidden" : "auto", minHeight: 0, background: "var(--paper)" }}>
          {screen()}
        </main>
      </div>

      <Copilot open={copilotOpen} onClose={() => setCopilotOpen(false)} seed={seed} onSeedConsumed={() => setSeed(null)}/>

      <NewProjectModal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} onCreate={createProject}/>

      <TweaksPanel>
        <TweakSection label="Accent"/>
        <TweakColor label="Signal color" value={t.accent} options={["#1C1A17", "#3B30D9", "#0E8C84"]} onChange={v => setTweak("accent", v)}/>
        <TweakSection label="Surface"/>
        <TweakToggle label="Command-center (dark)" value={t.dark} onChange={v => setTweak("dark", v)}/>
        <TweakSection label="Tables"/>
        <TweakRadio label="Density" value={t.density} options={["comfortable", "compact"]} onChange={v => setTweak("density", v)}/>
        <TweakSection label="Numbers"/>
        <TweakSelect label="Number font" value={t.numFont} options={["Geist Mono", "JetBrains Mono", "DM Mono", "IBM Plex Mono"]} onChange={v => setTweak("numFont", v)}/>
      </TweaksPanel>
    </div>
  );
}
