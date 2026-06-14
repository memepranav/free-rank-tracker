// NewProjectModal.jsx — focused multi-step "track a new site" panel.
// Step 1 domain + name · Step 2 targeting · Step 3 keywords.
// Per-step validation, back navigation, and the cost hint near frequency.

import React, { useState, useEffect, useRef } from "react";
import { Icon } from "./components/kit.jsx";

const STEPS = [
  { key: "site", label: "Site" },
  { key: "targeting", label: "Targeting" },
  { key: "keywords", label: "Keywords" },
];

const COUNTRIES = [
  "United States", "United Kingdom", "Germany", "Canada", "Australia",
  "France", "Netherlands", "Spain", "India", "Brazil", "Japan",
];
const LANGUAGES = [
  "English", "German", "French", "Spanish", "Dutch", "Portuguese", "Italian", "Japanese",
];

// Styled dropdown (native select + editorial chevron).
function Select({ value, onChange, options }) {
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        appearance: "none", WebkitAppearance: "none", width: "100%", cursor: "pointer",
        padding: "10px 36px 10px 12px", borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)",
        fontSize: 14, fontFamily: "var(--font-ui)", lineHeight: 1.2,
      }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <Icon name="chevDown" size={15} style={{ position: "absolute", right: 12, color: "var(--ink-3)", pointerEvents: "none" }}/>
    </div>
  );
}

// Small segmented selector (clear options, not a buried dropdown).
function Segmented({ options, value, onChange, full }) {
  return (
    <div style={{ display: "inline-flex", background: "var(--surface-sunk)", borderRadius: "var(--radius-sm)", padding: 3, gap: 2, width: full ? "100%" : "auto" }}>
      {options.map(o => (
        <button key={o} type="button" onClick={() => onChange(o)} className="btn btn-sm" style={{
          flex: full ? 1 : "0 0 auto", justifyContent: "center",
          border: "none", background: value === o ? "var(--surface)" : "transparent",
          color: value === o ? "var(--ink)" : "var(--ink-2)", boxShadow: value === o ? "var(--shadow-soft)" : "none",
          fontWeight: value === o ? 600 : 500,
        }}>{o}</button>
      ))}
    </div>
  );
}

function Field({ label, children, hint, error }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
      {children}
      {error ? (
        <div style={{ fontSize: 12, color: "var(--down)" }}>{error}</div>
      ) : hint ? (
        <div className="faint" style={{ fontSize: 12 }}>{hint}</div>
      ) : null}
    </div>
  );
}

// strip protocol / path / leading www, then validate it looks like a domain
function normalizeDomain(raw) {
  return (raw || "").trim().toLowerCase()
    .replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "").replace(/\s+/g, "");
}
const DOMAIN_RE = /^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

function parseKeywords(raw) {
  const seen = new Set();
  return (raw || "")
    .split(/[\n,]/).map(s => s.trim().toLowerCase()).filter(Boolean)
    .filter(k => (seen.has(k) ? false : (seen.add(k), true)));
}

// Pull keywords out of an imported file. TXT → one per line; CSV → first column
// of each row, skipping an obvious header (keyword/term/query).
function keywordsFromFile(text, filename) {
  const isCsv = /\.csv$/i.test(filename || "");
  let lines = String(text).split(/\r?\n/);
  if (isCsv) lines = lines.map(l => (l.split(",")[0] || "").replace(/^["']|["']$/g, ""));
  let out = lines.map(s => s.trim()).filter(Boolean);
  if (out.length && /^(keyword|keywords|term|terms|query|queries)$/i.test(out[0])) out = out.slice(1);
  return out;
}

export default function NewProjectModal({ open, onClose, onCreate }) {
  const [step, setStep] = useState(0);
  const [domain, setDomain] = useState("");
  const [name, setName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [touchedDomain, setTouchedDomain] = useState(false);
  const [country, setCountry] = useState("United States");
  const [language, setLanguage] = useState("English");
  const [device, setDevice] = useState("Desktop");
  const [frequency, setFrequency] = useState("Daily");
  const [kwText, setKwText] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [importNote, setImportNote] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const firstRef = useRef(null);
  const fileRef = useRef(null);

  // reset to a clean slate whenever the modal opens
  useEffect(() => {
    if (!open) return;
    setStep(0); setDomain(""); setName(""); setNameEdited(false); setTouchedDomain(false);
    setCountry("United States"); setLanguage("English"); setDevice("Desktop");
    setFrequency("Daily"); setKwText(""); setDragOver(false); setImportNote("");
    setCreating(false); setCreateError(null);
  }, [open]);

  // focus the first input on open and on step change
  useEffect(() => {
    if (open && firstRef.current) firstRef.current.focus();
  }, [open, step]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);

  if (!open) return null;

  const cleanDomain = normalizeDomain(domain);
  const domainValid = DOMAIN_RE.test(cleanDomain);
  const keywords = parseKeywords(kwText);

  // read one or more dropped/picked files and merge their keywords in (deduped)
  const importFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(f => /\.(txt|csv)$/i.test(f.name));
    if (!files.length) { setImportNote("Only .txt and .csv files are supported."); return; }
    const before = parseKeywords(kwText).length;
    let merged = kwText;
    for (const f of files) {
      const text = await f.text();
      merged = [merged, ...keywordsFromFile(text, f.name)].join("\n");
    }
    const deduped = parseKeywords(merged);
    setKwText(deduped.join("\n"));
    const added = deduped.length - before;
    setImportNote(`Imported ${added} new keyword${added === 1 ? "" : "s"} from ${files.length} file${files.length === 1 ? "" : "s"}.`);
  };

  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    importFiles(e.dataTransfer.files);
  };

  // auto-suggest a name from the domain until the user edits it themselves
  const onDomainChange = (v) => {
    setDomain(v);
    if (!nameEdited) {
      const base = normalizeDomain(v).split(".")[0] || "";
      setName(base ? base.charAt(0).toUpperCase() + base.slice(1) : "");
    }
  };

  const canContinue =
    step === 0 ? (domainValid && name.trim().length > 0) :
    step === 1 ? true :
    keywords.length > 0;

  const next = async () => {
    if (!canContinue) { if (step === 0) setTouchedDomain(true); return; }
    if (step < STEPS.length - 1) { setStep(step + 1); return; }

    // final step — save to DB
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch("/api/settings/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), domain: cleanDomain,
          country, language, device, frequency,
          keywords,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const proj = await res.json();
      onCreate(proj);
    } catch (e) {
      setCreateError("Failed to create project — " + e.message);
    } finally {
      setCreating(false);
    }
  };

  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: "var(--radius-sm)",
    border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)",
    fontSize: 14, fontFamily: "var(--font-ui)",
  };

  return (
    <>
      <div className="rt-backdrop" onClick={onClose} style={{
        position: "fixed", inset: 0, background: "rgba(15,13,10,0.32)", backdropFilter: "blur(1.5px)", zIndex: 70,
      }}/>
      <div role="dialog" aria-modal="true" aria-label="Track a new site" style={{
        position: "fixed", inset: 0, zIndex: 71, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, pointerEvents: "none",
      }}>
        <div className="card rt-modal" style={{
          width: 580, maxWidth: "100%", maxHeight: "calc(100vh - 40px)", display: "flex", flexDirection: "column",
          boxShadow: "var(--shadow-pop)", borderRadius: "var(--radius-lg)", overflow: "hidden", pointerEvents: "auto",
        }}>
          {/* header */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "20px 22px 0" }}>
            <div style={{ flex: 1 }}>
              <div className="eyebrow" style={{ marginBottom: 6 }}>New project</div>
              <h2 className="serif" style={{ margin: 0, fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em" }}>Track a new site</h2>
            </div>
            <button className="btn btn-ghost" style={{ padding: 7 }} onClick={onClose} aria-label="Close"><Icon name="x" size={16}/></button>
          </div>

          {/* step indicator */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "18px 22px 4px" }}>
            {STEPS.map((s, i) => {
              const done = i < step, current = i === step;
              return (
                <React.Fragment key={s.key}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: 99, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 11.5, fontWeight: 600, fontFamily: "var(--font-mono)",
                      background: done || current ? "var(--accent)" : "transparent",
                      color: done || current ? "var(--on-accent)" : "var(--ink-3)",
                      border: done || current ? "none" : "1px solid var(--border-strong)",
                    }}>{done ? <Icon name="check" size={13}/> : i + 1}</span>
                    <span style={{ fontSize: 12.5, fontWeight: current ? 600 : 500, color: current ? "var(--ink)" : "var(--ink-3)", whiteSpace: "nowrap" }}>{s.label}</span>
                  </div>
                  {i < STEPS.length - 1 && <div style={{ flex: 1, height: 1, background: i < step ? "var(--accent)" : "var(--border)", transition: "background .2s" }}/>}
                </React.Fragment>
              );
            })}
          </div>

          {/* body */}
          <div style={{ padding: "20px 22px", overflowY: "auto", minHeight: 0, flex: 1 }}>
            {step === 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <Field label="Domain"
                  error={touchedDomain && !domainValid ? "Enter a valid domain, e.g. example.com" : null}
                  hint="The site you want to track. We verify ownership automatically through Search Console.">
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <Icon name="link" size={15} style={{ position: "absolute", left: 12, color: "var(--ink-3)" }}/>
                    <input ref={firstRef} value={domain}
                      onChange={e => onDomainChange(e.target.value)}
                      onBlur={() => setTouchedDomain(true)}
                      onKeyDown={e => { if (e.key === "Enter") next(); }}
                      placeholder="uselumen.com" autoComplete="off" spellCheck={false}
                      style={{ ...inputStyle, paddingLeft: 34, fontFamily: "var(--font-mono)", fontSize: 13.5,
                        borderColor: touchedDomain && !domainValid ? "var(--down)" : "var(--border)" }}/>
                    {domainValid && <Icon name="check" size={16} style={{ position: "absolute", right: 12, color: "var(--up)" }}/>}
                  </div>
                </Field>
                <Field label="Project name" hint="Shown in your project list. We pre-filled it from the domain.">
                  <input value={name}
                    onChange={e => { setName(e.target.value); setNameEdited(true); }}
                    onKeyDown={e => { if (e.key === "Enter") next(); }}
                    placeholder="Lumen Analytics" autoComplete="off"
                    style={inputStyle}/>
                </Field>
              </div>
            )}

            {step === 1 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ display: "flex", gap: 16 }}>
                  <div style={{ flex: 1 }}><Field label="Country"><Select options={COUNTRIES} value={country} onChange={setCountry}/></Field></div>
                  <div style={{ flex: 1 }}><Field label="Language"><Select options={LANGUAGES} value={language} onChange={setLanguage}/></Field></div>
                </div>
                <Field label="Device"><Segmented full options={["Desktop", "Mobile", "Both"]} value={device} onChange={setDevice}/></Field>
                <Field label="Tracking frequency"
                  hint="The main cost lever — higher frequency means more scrapes and a bigger SERP bill.">
                  <Segmented full options={["Daily", "Weekly"]} value={frequency} onChange={setFrequency}/>
                </Field>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>Keywords</div>
                  <button type="button" className="btn btn-sm" onClick={() => fileRef.current && fileRef.current.click()}>
                    <Icon name="upload" size={14}/> Upload .txt / .csv
                  </button>
                  <input ref={fileRef} type="file" accept=".txt,.csv,text/plain,text/csv" multiple
                    style={{ display: "none" }}
                    onChange={e => { importFiles(e.target.files); e.target.value = ""; }}/>
                </div>

                <div onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={e => { e.preventDefault(); setDragOver(false); }}
                  onDrop={onDrop}
                  style={{ position: "relative", borderRadius: "var(--radius-sm)" }}>
                  <textarea value={kwText} onChange={e => setKwText(e.target.value)} rows={7}
                    placeholder={"product analytics\nsession replay\nfunnel analysis\nmixpanel alternative\n\n…or drop a .txt / .csv file here"}
                    style={{ ...inputStyle, resize: "vertical", minHeight: 150, fontFamily: "var(--font-mono)", fontSize: 13, lineHeight: 1.6,
                      borderColor: dragOver ? "var(--accent)" : "var(--border)", borderStyle: dragOver ? "dashed" : "solid" }}/>
                  {dragOver && (
                    <div style={{
                      position: "absolute", inset: 0, borderRadius: "var(--radius-sm)", pointerEvents: "none",
                      background: "var(--accent-2)", border: "1px dashed var(--accent)",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                      fontSize: 13, fontWeight: 600, color: "var(--ink)",
                    }}><Icon name="upload" size={16}/> Drop to import keywords</div>
                  )}
                </div>

                <div className="faint" style={{ fontSize: 12 }}>
                  One per line, or comma-separated — or upload a .txt / .csv (we read the first column). We dedupe and validate, then the AI clusters them by topic and intent after the first pull.
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span className="mono" style={{
                      fontWeight: 600, padding: "2px 9px", borderRadius: 99,
                      background: keywords.length ? "var(--up-soft)" : "var(--surface-sunk)",
                      color: keywords.length ? "var(--up)" : "var(--ink-3)",
                    }}>{keywords.length}</span>
                    <span className="faint">{keywords.length === 1 ? "keyword ready to track" : "keywords ready to track"}</span>
                  </span>
                  {importNote && <span style={{ color: "var(--ink-2)" }}>· {importNote}</span>}
                </div>
              </div>
            )}
          </div>

          {/* footer */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 22px", borderTop: "1px solid var(--border)", background: "var(--surface-2)" }}>
            <button className="btn btn-sm" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>
              {step === 0 ? "Cancel" : <><Icon name="chevRight" size={14} style={{ transform: "rotate(180deg)" }}/> Back</>}
            </button>
            <div style={{ flex: 1 }}/>
            <span className="mono faint" style={{ fontSize: 11.5 }}>Step {step + 1} of {STEPS.length}</span>
            {createError && <span style={{ fontSize: 12, color: "var(--down)" }}>{createError}</span>}
            <button className="btn btn-sm btn-primary" onClick={next} disabled={!canContinue || creating}>
              {step < STEPS.length - 1
                ? <>Continue <Icon name="chevRight" size={14}/></>
                : creating ? "Creating…" : <><Icon name="check" size={14}/> Create project</>}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
