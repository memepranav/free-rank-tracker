// Copilot.jsx — slide-in analyst panel. Renders data inline, not just text.

import React, { useState, useEffect, useRef } from "react";
import { RT } from "./data.js";
import rtAI from "./lib/ai.js";
import { Icon, Sparkline, PositionCell, IntentTag, Delta } from "./components/kit.jsx";

// Build an optional inline data block based on the user's question.
function dataFor(query) {
  const D = RT(), q = query.toLowerCase();
  if (q.includes("mover") || q.includes("changed") || q.includes("moved"))
    return { type: "table", title: "Biggest movers this week", rows: D.MOVERS };
  if (q.includes("quick win") || q.includes("opportunity") || q.includes("5-15") || q.includes("5–15"))
    return { type: "table", title: "Quick wins · ranking 5–15", rows: D.QUICKWINS };
  if (q.includes("drop") || q.includes("slip") || q.includes("fell") || q.includes("lost"))
    return { type: "table", title: "Lost ground this week", rows: D.KEYWORDS.filter(k => k.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 4) };
  if (q.includes("competitor") || q.includes("amplitude") || q.includes("mixpanel") || q.includes("beating"))
    return { type: "compare", title: "Where amplitude.com leads", domain: "amplitude.com",
      rows: D.KEYWORDS.filter(k => k.competitors["amplitude.com"] != null && k.competitors["amplitude.com"] < k.position).slice(0, 4) };
  // single keyword mention
  const hit = D.KEYWORDS.find(k => q.includes(k.term.toLowerCase()));
  if (hit) return { type: "keyword", kw: hit };
  return null;
}

function InlineTable({ block }) {
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 9, overflow: "hidden", marginTop: 10 }}>
      <div style={{ padding: "8px 11px", background: "var(--surface-sunk)", fontSize: 11, fontWeight: 600, color: "var(--ink-2)", letterSpacing: "0.03em" }}>{block.title}</div>
      {block.rows.map((k) => (
        <div key={k.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 11px", borderTop: "1px solid var(--border)" }}>
          <span style={{ flex: 1, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{k.term}</span>
          <Sparkline data={k.history} width={48} height={18} delta={k.delta} animate={false}/>
          <span className="mono tnum" style={{ fontSize: 12.5, width: 24, textAlign: "right" }}>{k.position}</span>
          <span style={{ width: 40, textAlign: "right" }}><Delta value={k.delta} size={11}/></span>
        </div>
      ))}
    </div>
  );
}

function InlineCompare({ block }) {
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 9, overflow: "hidden", marginTop: 10 }}>
      <div style={{ padding: "8px 11px", background: "var(--surface-sunk)", fontSize: 11, fontWeight: 600, color: "var(--ink-2)" }}>{block.title}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 40px 40px", gap: 6, padding: "7px 11px", borderTop: "1px solid var(--border)" }}>
        <span></span><span className="eyebrow" style={{ fontSize: 9, textAlign: "right" }}>you</span><span className="eyebrow" style={{ fontSize: 9, textAlign: "right" }}>them</span>
      </div>
      {block.rows.map(k => (
        <div key={k.id} style={{ display: "grid", gridTemplateColumns: "1fr 40px 40px", gap: 6, padding: "7px 11px", borderTop: "1px solid var(--border)", alignItems: "center" }}>
          <span style={{ fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{k.term}</span>
          <span className="mono tnum" style={{ fontSize: 12.5, textAlign: "right", color: "var(--down)" }}>{k.position}</span>
          <span className="mono tnum" style={{ fontSize: 12.5, textAlign: "right", color: "var(--up)" }}>{k.competitors[block.domain]}</span>
        </div>
      ))}
    </div>
  );
}

function InlineKeyword({ kw }) {
  const f = RT().fmt;
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 9, padding: 12, marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{kw.term}</span>
        <IntentTag intent={kw.intent} mini/>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <PositionCell pos={kw.position} delta={kw.delta} big/>
        <Sparkline data={kw.history} width={100} height={28} delta={kw.delta} animate={false}/>
      </div>
      <div style={{ display: "flex", gap: 16 }}>
        {[["vol", f.int(kw.volume)], ["clicks", f.int(kw.clicks)], ["ctr", kw.ctr + "%"]].map(([l, v]) => (
          <div key={l}><div className="eyebrow" style={{ fontSize: 9 }}>{l}</div><div className="mono" style={{ fontSize: 13 }}>{v}</div></div>
        ))}
      </div>
    </div>
  );
}

function CopilotMsg({ msg }) {
  if (msg.role === "user") {
    return <div style={{ display: "flex", justifyContent: "flex-end" }}>
      <div style={{ maxWidth: "85%", padding: "9px 12px", borderRadius: 12, background: "var(--accent)", color: "var(--on-accent)", fontSize: 13.5, lineHeight: 1.5 }}>{msg.content}</div>
    </div>;
  }
  return (
    <div style={{ display: "flex", gap: 9 }}>
      <div style={{ width: 24, height: 24, borderRadius: 7, background: "var(--surface-sunk)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "var(--ink-2)", marginTop: 1 }}>
        <Icon name="copilot" size={14}/>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{msg.content}{msg.streaming && <span className="rt-caret">▊</span>}</div>
        {msg.data && msg.data.type === "table" && <InlineTable block={msg.data}/>}
        {msg.data && msg.data.type === "compare" && <InlineCompare block={msg.data}/>}
        {msg.data && msg.data.type === "keyword" && <InlineKeyword kw={msg.data.kw}/>}
        {msg.actions && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
            {msg.actions.map(a => <button key={a} className="btn btn-sm" style={{ fontSize: 11.5 }}><Icon name="bolt" size={12}/> {a}</button>)}
          </div>
        )}
      </div>
    </div>
  );
}

const SUGGESTIONS = [
  "Which keywords dropped this week?",
  "What’s my biggest quick win?",
  "Where is amplitude beating me?",
  "Summarize this week’s movement",
];

export default function Copilot({ open, onClose, seed, onSeedConsumed }) {
  const [messages, setMessages] = useState([
    { role: "assistant", content: "I’m your analyst. I read your live rankings, Search Console and competitor data. Ask me anything — or pick a thread below." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);

  const send = async (text) => {
    const t = (text || input).trim();
    if (!t || busy) return;
    setInput("");
    const next = [...messages, { role: "user", content: t }];
    setMessages(next); setBusy(true);
    const data = dataFor(t);
    const actions = /add|track|generate|brief/.test(t.toLowerCase())
      ? (t.toLowerCase().includes("gap") ? ["Generate 7 briefs"] : t.toLowerCase().includes("competitor") ? ["Track this competitor"] : ["Add 10 keywords"])
      : null;
    const reply = await rtAI.complete(next.map(m => ({ role: m.role, content: m.content })));
    setMessages(m => [...m, { role: "assistant", content: "", streaming: true, data, actions }]);
    rtAI.stream(reply, (partial, done) => {
      setMessages(m => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], content: partial, streaming: !done }; return c; });
      if (done) setBusy(false);
    }, { speed: 8 });
  };

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages]);
  useEffect(() => {
    if (open && seed) {
      const s = typeof seed === "string" ? seed : seed.text;
      // Defer BOTH the seed-clear and the send until the slide-in transition
      // has settled. Clearing seed synchronously would re-render mid-transition
      // and freeze the panel; sending early would stall it with streaming work.
      const id = setTimeout(() => { onSeedConsumed && onSeedConsumed(); send(s); }, 440);
      return () => clearTimeout(id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, open]);

  return (
    <>
      <div onClick={onClose} style={{
        position: "fixed", inset: 0, background: "rgba(15,13,10,0.28)", zIndex: 60,
        opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none", transition: "opacity .25s ease",
        backdropFilter: open ? "blur(1.5px)" : "none",
      }}></div>
      <aside style={{
        position: "fixed", top: 0, right: 0, bottom: 0, width: 416, maxWidth: "92vw", zIndex: 61,
        background: "var(--surface)", borderLeft: "1px solid var(--border)", boxShadow: "var(--shadow-pop)",
        transform: open ? "translateX(0)" : "translateX(100%)",
        transition: "transform .34s cubic-bezier(.4,0,.1,1)",
        display: "flex", flexDirection: "column",
      }}>
        <header style={{ display: "flex", alignItems: "center", gap: 11, padding: "16px 18px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: "var(--accent)", color: "var(--on-accent)", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="copilot" size={17}/></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 7 }}>Analyst
              <span style={{ fontSize: 10, fontWeight: 600, color: rtAI.hasLLM ? "var(--up)" : "var(--ink-3)", background: rtAI.hasLLM ? "var(--up-soft)" : "var(--surface-sunk)", padding: "1px 6px", borderRadius: 99 }}>{rtAI.hasLLM ? "LIVE" : "DEMO"}</span>
            </div>
            <div className="faint" style={{ fontSize: 11.5 }}>grounded in {RT().PROJECT.domain}</div>
          </div>
          <button className="btn btn-ghost" style={{ padding: 7 }} onClick={onClose}><Icon name="x" size={16}/></button>
        </header>

        <div ref={scrollRef} style={{ flex: 1, overflow: "auto", padding: "18px", display: "flex", flexDirection: "column", gap: 16 }}>
          {messages.map((m, i) => <CopilotMsg key={i} msg={m}/>)}
          {messages.length === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 7, marginTop: 4 }}>
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)} className="rt-suggest" style={{
                  textAlign: "left", padding: "10px 13px", borderRadius: 9, border: "1px solid var(--border)",
                  background: "var(--surface-2)", color: "var(--ink)", fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", gap: 8,
                }}><Icon name="chevRight" size={13} style={{ color: "var(--ink-3)" }}/>{s}</button>
              ))}
            </div>
          )}
        </div>

        <div style={{ padding: "12px 14px", borderTop: "1px solid var(--border)" }}>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <textarea value={input} onChange={e => setInput(e.target.value)} rows={1}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask over your data…"
              style={{ flex: 1, resize: "none", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--ink)", fontSize: 13.5, fontFamily: "var(--font-ui)", maxHeight: 110 }}/>
            <button className="btn btn-primary" onClick={() => send()} disabled={busy || !input.trim()} style={{ padding: 11 }}><Icon name="send" size={16}/></button>
          </div>
        </div>
      </aside>
    </>
  );
}
