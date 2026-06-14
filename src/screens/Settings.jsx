// Settings.jsx — Account + Project settings, backed by PostgreSQL via /api/settings

import React, { useState, useEffect } from "react";
import { Icon } from "../components/kit.jsx";

// ── fetch helpers ─────────────────────────────────────────────────────────────

async function apiFetch(path, opts) {
  const res = await fetch(`/api/settings${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
const apiGet  = (path)       => apiFetch(path);
const apiPut  = (path, body) => apiFetch(path, { method: "PUT",    body: JSON.stringify(body) });
const apiPost = (path, body) => apiFetch(path, { method: "POST",   body: JSON.stringify(body) });
const apiDel  = (path)       => apiFetch(path, { method: "DELETE" });

// ── shared primitives ─────────────────────────────────────────────────────────

function SettingRow({ label, sub, children }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 24, alignItems: "center", padding: "15px 0", borderBottom: "1px solid var(--border)" }}>
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{label}</div>
        {sub && <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>{sub}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Segmented({ options, value, onChange }) {
  return (
    <div style={{ display: "inline-flex", background: "var(--surface-sunk)", borderRadius: "var(--radius-sm)", padding: 3, gap: 2 }}>
      {options.map(o => (
        <button key={o} onClick={() => onChange(o)} className="btn btn-sm" style={{
          border: "none",
          background: value === o ? "var(--surface)" : "transparent",
          color: value === o ? "var(--ink)" : "var(--ink-2)",
          boxShadow: value === o ? "var(--shadow-soft)" : "none",
          fontWeight: value === o ? 600 : 500,
        }}>{o}</button>
      ))}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, password, mono }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
      <input
        type={password && !show ? "password" : "text"}
        value={value ?? ""}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          padding: password ? "9px 36px 9px 12px" : "9px 12px",
          borderRadius: "var(--radius-sm)",
          border: "1px solid var(--border)",
          background: "var(--surface-2)",
          color: "var(--ink)",
          fontSize: 13,
          fontFamily: mono ? "var(--font-mono)" : "var(--font-ui)",
          width: 280,
        }}
      />
      {password && (
        <button className="btn btn-ghost btn-sm" style={{ position: "absolute", right: 4, padding: 5 }} onClick={() => setShow(s => !s)}>
          <Icon name="eye" size={14}/>
        </button>
      )}
    </div>
  );
}

const COUNTRIES = ["United States", "United Kingdom", "Germany", "Canada", "Australia", "France", "Netherlands", "Spain", "India", "Brazil", "Japan"];
const LANGUAGES = ["English", "German", "French", "Spanish", "Dutch", "Portuguese", "Italian", "Japanese"];

function SelectInput({ options, value, onChange }) {
  return (
    <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        appearance: "none", WebkitAppearance: "none", cursor: "pointer",
        padding: "8px 34px 8px 12px", borderRadius: "var(--radius-sm)",
        border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)",
        fontSize: 13.5, fontFamily: "var(--font-ui)", minWidth: 190,
      }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <Icon name="chevDown" size={14} style={{ position: "absolute", right: 11, color: "var(--ink-3)", pointerEvents: "none" }}/>
    </div>
  );
}

// ── SaveBar ───────────────────────────────────────────────────────────────────

function SaveBar({ dirty, status, error, onSave }) {
  if (!dirty && status !== "saved") return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      {error && <span style={{ fontSize: 12.5, color: "var(--down)" }}>{error}</span>}
      <button className="btn btn-sm btn-primary" onClick={onSave} disabled={status === "saving"}>
        <Icon name="check" size={14}/>
        {status === "saving" ? " Saving…" : status === "saved" ? " Saved" : " Save changes"}
      </button>
    </div>
  );
}

// ── AccountTab ────────────────────────────────────────────────────────────────

function AccountTab() {
  const [data, setData]     = useState(null);
  const [form, setForm]     = useState(null);
  const [dirty, setDirty]   = useState(false);
  const [status, setStatus] = useState("idle");
  const [error, setError]   = useState(null);

  useEffect(() => {
    apiGet("/account").then(d => { setData(d); setForm(d); }).catch(console.error);
  }, []);

  const set = (field) => (val) => {
    setForm(f => ({ ...f, [field]: val }));
    setDirty(true);
    setStatus("idle");
  };

  const save = async () => {
    setStatus("saving");
    setError(null);
    try {
      const updated = await apiPut("/account", {
        serp_key:     form.serp_key     || null,
        llm_key:      form.llm_key      || null,
        llm_provider: form.llm_provider,
        serp_depth:   form.serp_depth,
        credit_cap:          Number(form.credit_cap),
        credit_per_request:  Number(form.credit_per_request),
        gsc_connected: form.gsc_connected,
        gsc_account:  form.gsc_account  || null,
        ga4_connected: form.ga4_connected,
        ga4_account:  form.ga4_account  || null,
      });
      setData(updated);
      setForm(updated);
      setDirty(false);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2500);
    } catch (e) {
      console.error(e);
      setError("Save failed — try again.");
      setStatus("error");
      setTimeout(() => { setStatus("idle"); setError(null); }, 4000);
    }
  };

  if (!form) return <div className="faint" style={{ padding: "40px 0", textAlign: "center", fontSize: 13 }}>Loading…</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

      {/* API keys */}
      <section className="card" style={{ padding: 22 }}>
        <div style={{ marginBottom: 18 }}>
          <div className="serif" style={{ fontSize: 16, fontWeight: 500 }}>API keys</div>
          <div className="faint" style={{ fontSize: 12.5, marginTop: 3 }}>Keys are stored locally in your database.</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <SettingRow label="SERP scraping — DataBlue" sub="Powers position tracking & discovery.">
            <TextInput value={form.serp_key} onChange={set("serp_key")} placeholder="Paste key…" password mono/>
          </SettingRow>
          <SettingRow label="LLM provider">
            <Segmented options={["Anthropic", "ChatGPT"]} value={form.llm_provider} onChange={set("llm_provider")}/>
          </SettingRow>
          <SettingRow label="LLM key" sub="Powers the copilot & content.">
            <TextInput value={form.llm_key} onChange={set("llm_key")} placeholder="Paste key…" password mono/>
          </SettingRow>
        </div>
      </section>

      {/* Google connections */}
      <section className="card" style={{ padding: 22 }}>
        <div className="serif" style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>Google connections</div>
        <div className="faint" style={{ fontSize: 12.5, marginBottom: 16 }}>Connect your Google properties to enrich tracking data.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <SettingRow label="Search Console" sub="Clicks, impressions, CTR, position">
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              {form.gsc_connected
                ? <>
                    <span style={{ fontSize: 12, color: "var(--up)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--up)", display: "inline-block" }}/>
                      Connected
                    </span>
                    <button className="btn btn-sm" onClick={() => set("gsc_connected")(false)}>Connect</button>
                    <button className="btn btn-sm btn-ghost" style={{ color: "var(--down)", fontSize: 11.5 }} onClick={() => { set("gsc_connected")(false); set("gsc_account")(""); }}>Disconnect</button>
                  </>
                : <button className="btn btn-sm btn-primary" onClick={() => set("gsc_connected")(true)}>Connect</button>
              }
            </div>
          </SettingRow>
          {form.gsc_connected && (
            <SettingRow label="Account">
              <TextInput value={form.gsc_account} onChange={set("gsc_account")} placeholder="e.g. seo@example.com"/>
            </SettingRow>
          )}
          <SettingRow label="Analytics (GA4)" sub="Conversions & revenue">
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              {form.ga4_connected
                ? <>
                    <span style={{ fontSize: 12, color: "var(--up)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--up)", display: "inline-block" }}/>
                      Connected
                    </span>
                    <button className="btn btn-sm" onClick={() => set("ga4_connected")(true)}>Connect</button>
                    <button className="btn btn-sm btn-ghost" style={{ color: "var(--down)", fontSize: 11.5 }} onClick={() => { set("ga4_connected")(false); set("ga4_account")(""); }}>Disconnect</button>
                  </>
                : <button className="btn btn-sm btn-primary" onClick={() => set("ga4_connected")(true)}>Connect</button>
              }
            </div>
          </SettingRow>
          {form.ga4_connected && (
            <SettingRow label="Account">
              <TextInput value={form.ga4_account} onChange={set("ga4_account")} placeholder="e.g. analytics@example.com"/>
            </SettingRow>
          )}
        </div>
      </section>

      {/* Usage & cost caps */}
      <section className="card" style={{ padding: 22 }}>
        <div className="serif" style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>Usage & credit caps</div>
        <div className="faint" style={{ fontSize: 12.5, marginBottom: 6 }}>1 credit per keyword per device per tracking run. Pulls pause when the cap is reached.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <SettingRow label="Monthly credit cap" sub="Pauses pulls when reached">
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <input
                type="number" min="0" step="100"
                value={form.credit_cap ?? ""}
                onChange={e => set("credit_cap")(e.target.value)}
                style={{ padding: "8px 12px", width: 100, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)", fontSize: 13, fontFamily: "var(--font-mono)", textAlign: "right" }}
              />
              <span className="faint" style={{ fontSize: 12 }}>credits</span>
            </div>
          </SettingRow>
          <SettingRow label="Credits per request" sub="1 keyword × 1 device per tracking run">
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <input
                type="number" min="0.1" step="0.1"
                value={form.credit_per_request ?? ""}
                onChange={e => set("credit_per_request")(e.target.value)}
                style={{ padding: "8px 12px", width: 80, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)", fontSize: 13, fontFamily: "var(--font-mono)", textAlign: "right" }}
              />
              <span className="faint" style={{ fontSize: 12 }}>credits</span>
            </div>
          </SettingRow>
          <SettingRow label="Pending credits" sub="Remaining balance this month">
            <span className="mono" style={{ fontSize: 16, fontWeight: 600 }}>
              {Math.max(0, Number(data?.credit_cap ?? 0) - Number(data?.credits_used ?? 0)).toLocaleString()}
              <span className="faint" style={{ fontSize: 12, fontWeight: 400, marginLeft: 6 }}>credits</span>
            </span>
          </SettingRow>
          <SettingRow label="SERP depth" sub="How deep each scrape reads">
            <Segmented options={["Top 10", "Top 20", "Top 100"]} value={form.serp_depth} onChange={set("serp_depth")}/>
          </SettingRow>
          {(() => {
            const used = Number(data?.credits_used ?? 0);
            const cap  = Number(data?.credit_cap  ?? 0);
            const pct  = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;
            const overThreshold = pct >= 80;
            return (
              <SettingRow label="Used this month" sub="Resets on the 1st">
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 140, height: 6, background: "var(--surface-sunk)", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: overThreshold ? "var(--down)" : "var(--accent)", transition: "width .4s" }}/>
                  </div>
                  <span className="mono" style={{ fontSize: 13, color: overThreshold ? "var(--down)" : "var(--ink)" }}>
                    {used.toLocaleString()} / {cap.toLocaleString()}
                  </span>
                  <span className="faint" style={{ fontSize: 11.5 }}>credits</span>
                </div>
              </SettingRow>
            );
          })()}
        </div>
      </section>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <SaveBar dirty={dirty} status={status} error={error} onSave={save}/>
      </div>

    </div>
  );
}

// ── ProjectTab ────────────────────────────────────────────────────────────────

function ProjectTab() {
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(null);
  const [form, setForm]     = useState(null);
  const [dirty, setDirty]   = useState(false);
  const [status, setStatus] = useState("idle");
  const [error, setError]   = useState(null);
  const [newComp, setNewComp] = useState("");

  useEffect(() => {
    apiGet("/projects").then(rows => {
      setProjects(rows);
      if (rows[0]) setProjectId(rows[0].id);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (!projectId) return;
    setForm(null);
    apiGet(`/projects/${projectId}`).then(setForm).catch(console.error);
  }, [projectId]);

  const set = (field) => (val) => {
    setForm(f => ({ ...f, [field]: val }));
    setDirty(true);
    setStatus("idle");
  };
  const setVoice = (field) => (val) => {
    setForm(f => ({ ...f, voice: { ...f.voice, [field]: val } }));
    setDirty(true);
    setStatus("idle");
  };

  const save = async () => {
    setStatus("saving");
    setError(null);
    try {
      const [updated] = await Promise.all([
        apiPut(`/projects/${projectId}`, { country: form.country, language: form.language, device: form.device, frequency: form.frequency }),
        apiPut(`/projects/${projectId}/voice`, { tone: form.voice?.tone, default_length: form.voice?.default_length }),
      ]);
      setForm(f => ({ ...f, ...updated }));
      setDirty(false);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2500);
    } catch (e) {
      console.error(e);
      setError("Save failed — try again.");
      setStatus("error");
      setTimeout(() => { setStatus("idle"); setError(null); }, 4000);
    }
  };

  const addCompetitor = async () => {
    const d = newComp.trim().toLowerCase();
    if (!d || !projectId) return;
    const comps = await apiPost(`/projects/${projectId}/competitors`, { domain: d });
    setForm(f => ({ ...f, competitors: comps }));
    setNewComp("");
  };

  const removeCompetitor = async (domain) => {
    const comps = await apiDel(`/projects/${projectId}/competitors/${encodeURIComponent(domain)}`);
    setForm(f => ({ ...f, competitors: comps }));
  };

  if (!form) return <div className="faint" style={{ padding: "40px 0", textAlign: "center", fontSize: 13 }}>Loading…</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

      {projects.length > 1 && (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 13, color: "var(--ink-2)" }}>Project:</span>
          {projects.map(p => (
            <button key={p.id} className="btn btn-sm" onClick={() => { setProjectId(p.id); setDirty(false); }}
              style={{ fontWeight: projectId === p.id ? 700 : 500, background: projectId === p.id ? "var(--accent-2)" : undefined }}>
              {p.name}
            </button>
          ))}
        </div>
      )}

      <section className="card" style={{ padding: 22 }}>
        <div style={{ marginBottom: 8 }}>
          <div className="serif" style={{ fontSize: 16, fontWeight: 500 }}>Targeting defaults</div>
          <div className="faint" style={{ fontSize: 12.5, marginTop: 3 }}>{form.domain}</div>
        </div>
        <SettingRow label="Country">
          <SelectInput options={COUNTRIES} value={form.country} onChange={set("country")}/>
        </SettingRow>
        <SettingRow label="Language">
          <SelectInput options={LANGUAGES} value={form.language} onChange={set("language")}/>
        </SettingRow>
        <SettingRow label="Device">
          <Segmented options={["Desktop", "Mobile", "Both"]} value={form.device} onChange={set("device")}/>
        </SettingRow>
        <SettingRow label="Tracking frequency" sub="The main cost lever — higher frequency, more scrapes">
          <Segmented options={["Daily", "Weekly"]} value={form.frequency} onChange={set("frequency")}/>
        </SettingRow>
      </section>

      <section className="card" style={{ padding: 22 }}>
        <div className="serif" style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>Content voice</div>
        <div className="faint" style={{ fontSize: 12.5, marginBottom: 6 }}>The copilot writes drafts in this voice.</div>
        <SettingRow label="Tone">
          <Segmented options={["Confident", "Friendly", "Technical"]} value={form.voice?.tone ?? "Confident"} onChange={setVoice("tone")}/>
        </SettingRow>
        <SettingRow label="Default length">
          <Segmented options={["Short", "Standard", "Deep"]} value={form.voice?.default_length ?? "Standard"} onChange={setVoice("default_length")}/>
        </SettingRow>
        <SettingRow label="Language">
          <span className="mono" style={{ fontSize: 13 }}>{form.voice?.language ?? "English (US)"}</span>
        </SettingRow>
      </section>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <SaveBar dirty={dirty} status={status} error={error} onSave={save}/>
      </div>

    </div>
  );
}

// ── Shell ─────────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const [tab, setTab] = useState("account");

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", padding: "28px 32px 80px", display: "flex", flexDirection: "column", gap: 22 }}>
      <header>
        <div className="eyebrow" style={{ marginBottom: 6 }}>Settings</div>
        <h1 className="serif" style={{ margin: 0, fontSize: 26, fontWeight: 500, letterSpacing: "-0.02em" }}>Configuration</h1>
      </header>

      <div style={{ display: "inline-flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[["account", "Account"], ["project", "Project"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} style={{
            background: "none", border: "none", padding: "10px 4px", marginRight: 18, cursor: "pointer",
            fontSize: 14, fontWeight: tab === k ? 600 : 500,
            color: tab === k ? "var(--ink)" : "var(--ink-2)",
            borderBottom: "2px solid " + (tab === k ? "var(--accent)" : "transparent"),
            marginBottom: -1,
          }}>{l}</button>
        ))}
      </div>

      {tab === "account" ? <AccountTab/> : <ProjectTab/>}
    </div>
  );
}
