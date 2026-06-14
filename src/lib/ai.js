// ai.js — shared AI layer. Live LLM via window.claude.complete (present only
// inside the design host) with a graceful, believable scripted fallback when
// no key/quota is available — exactly the brief's "degrade gracefully" path.

import RTData from "../data.js";

const SYSTEM = `You are the analyst copilot inside "Lumen Analytics" rank-tracker.
The tracked site is uselumen.com (a product-analytics SaaS). Tracked competitors:
amplitude.com, mixpanel.com, posthog.com, heap.io, june.so.
Be concise, precise and editorial in tone — like a quiet financial analyst.
Use exact numbers when given. Never use markdown headers; short sentences.`;

// Assume live once we're in-browser; /api/settings/chat falls back to scripted if no key is set
const hasLLM = typeof window !== "undefined";

// Serialize the live project data as ground truth so the model answers
// confidently instead of disclaiming. Project is small enough to embed whole.
function projectFacts() {
  const D = RTData;
  if (!D) return "";
  const kw = D.KEYWORDS.map(k => {
    const lead = Object.entries(k.competitors).filter(([d, p]) => p != null)
      .map(([d, p]) => d.split(".")[0] + " #" + p).join(", ");
    return `- "${k.term}" [${k.cluster}/${k.intent}] pos #${k.position} (${k.delta > 0 ? "+" + k.delta : k.delta} wk), vol ${k.volume}, ${k.clicks} clicks, ${k.ctr}% CTR, page ${k.page}${lead ? "; competitors: " + lead : ""}`;
  }).join("\n");
  const gaps = D.GAPS.map(g => `- "${g.term}" vol ${g.volume}, you ${g.brandPos ? "#" + g.brandPos : "unranked"}, score ${g.score}, winners ${Object.entries(g.winners).map(([d, p]) => d.split(".")[0] + " #" + p).join(", ")}`).join("\n");
  return `CURRENT LIVE DATA for ${D.PROJECT.domain} (pulled ${D.PROJECT.lastPull}, ${D.PROJECT.country}/${D.PROJECT.device}):
Headline: avg position #${D.STATS[0].value} (improved +${(D.STATS[0].prev - D.STATS[0].value).toFixed(1)}), ${D.STATS[1].value.toLocaleString()} clicks/mo, ${D.STATS[2].value.toLocaleString()} impressions, ${D.KEYWORDS.length} tracked keywords.
Tracked competitors: ${D.COMPETITORS.join(", ")}.
KEYWORDS:
${kw}
CONTENT GAPS:
${gaps}`;
}

// scripted fallbacks keyed by loose intent
function scripted(prompt) {
  const p = (prompt || "").toLowerCase();
  if (p.includes("drop") || p.includes("dropped") || p.includes("slip"))
    return "Three keywords slipped this week, all in the Pricing cluster. “product analytics pricing” fell #11→#15 and “analytics platform cost” #18→#22. Likely a competitor refreshed their pricing page. Worth a content pass on /pricing.";
  if (p.includes("quick win") || p.includes("opportunity") || p.includes("win"))
    return "Your strongest quick win is “product analytics” at #6 with 18,100 searches/mo. Moving it into the top 3 would add an estimated 1,900 clicks/mo. “funnel analysis” (#7) and “session replay” (#8) are close behind.";
  if (p.includes("competitor") || p.includes("beating") || p.includes("amplitude"))
    return "amplitude.com leads you on 11 of 19 shared keywords, mostly commercial intent. The widest gaps are “behavioral analytics” (they #2, you unranked) and “feature adoption tracking” (they #3, you #28). Both are open content gaps.";
  if (p.includes("formal")) return "Done — I tightened the tone, removed contractions, and made the claims more measured while keeping the structure.";
  if (p.includes("faq")) return "Added a 5-question FAQ at the end covering setup, pricing, data retention, integrations, and migration from Mixpanel.";
  if (p.includes("secondary") || p.includes("also target")) return "Woven in the secondary keyword naturally across the intro and one H2, keeping density under 1.5% so it reads cleanly.";
  return "Based on your current data: avg. position is 9.1 (improving +1.4), 14,920 clicks/mo across 24 keywords. Your Comparisons cluster is the strongest performer; Pricing slipped this week. Ask me about quick wins, drops, or a specific competitor.";
}

async function complete(messages, { system } = {}) {
  const userText = messages.filter(m => m.role === "user").slice(-1)[0]?.content || "";
  try {
    const res = await fetch("/api/settings/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, system: system || SYSTEM }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.reply) return data.reply;
    }
  } catch (e) { /* fall through to scripted */ }
  await new Promise(r => setTimeout(r, 480 + Math.random() * 420));
  return scripted(userText);
}

async function draft(gap) {
  const prompt = `Write a focused, publish-ready article draft for uselumen.com targeting the keyword "${gap.term}" (${gap.intent} intent, ${gap.volume} searches/mo).
Brand voice: confident, plain, expert, no hype.
Return: one H1 title line, then 3-4 short sections each with a bold lead sentence and 2-3 sentences of body. ~280 words total. No markdown symbols other than a leading "# " for the title and "## " for section heads.`;
  if (hasLLM) {
    try {
      const res = await window.claude.complete({ messages: [{ role: "user", content: prompt }] });
      if (res && res.trim()) return res.trim();
    } catch (e) { /* fall through */ }
  }
  await new Promise(r => setTimeout(r, 700));
  return scriptedDraft(gap);
}

function scriptedDraft(gap) {
  const t = gap.term;
  const cap = t.replace(/\b\w/g, c => c.toUpperCase());
  return `# ${cap}: A Practical Guide for Product Teams
## What it actually means
${cap} is the practice of measuring how people move through your product, not just whether they arrive. For a SaaS team, it turns raw events into decisions about what to build next. The goal is fewer dashboards and more answered questions.

## Why it matters now
Acquisition is expensive and retention is where the margin lives. Teams that instrument ${t} early can see where users stall before churn shows up in revenue. That early signal is the difference between a fixable drop-off and a lost cohort.

## How to set it up
Start with one north-star event and the three steps that lead to it. Define them once, name them clearly, and resist the urge to track everything. A tight event plan beats an exhaustive one that nobody trusts.

## Where Lumen fits
Lumen ships ${t} without a data engineer in the loop — self-serve funnels, retention, and replay on the same timeline. You point it at your product and ask questions in plain language. Most teams see their first real insight the same afternoon.`;
}

// reveal text progressively (word-ish chunks) for a streaming feel
function stream(text, onChunk, { speed = 14 } = {}) {
  let i = 0;
  const tokens = text.split(/(\s+)/);
  let cancelled = false;
  function tick() {
    if (cancelled) return;
    if (i >= tokens.length) { onChunk(text, true); return; }
    const chunk = tokens.slice(0, i + 1).join("");
    onChunk(chunk, false);
    i += 1;
    setTimeout(tick, speed + Math.random() * 16);
  }
  tick();
  return () => { cancelled = true; };
}

const rtAI = { complete, draft, stream, hasLLM, SYSTEM };
export default rtAI;
