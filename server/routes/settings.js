import { Router } from "express";
import { query } from "../db.js";

const router = Router();

// ── Account settings ──────────────────────────────────────────────────────────

router.get("/account", async (_req, res) => {
  const { rows } = await query("SELECT * FROM account_settings LIMIT 1");
  res.json(rows[0] ?? {});
});

router.put("/account", async (req, res) => {
  const {
    serp_key, llm_key, llm_provider, serp_depth,
    credit_cap, credit_per_request, pending_credits,
    gsc_connected, gsc_account, ga4_connected, ga4_account,
  } = req.body;

  const { rows } = await query(
    `UPDATE account_settings SET
       serp_key           = COALESCE($1, serp_key),
       llm_key            = COALESCE($2, llm_key),
       llm_provider       = COALESCE($3, llm_provider),
       serp_depth         = COALESCE($4, serp_depth),
       credit_cap         = COALESCE($5, credit_cap),
       credit_per_request = COALESCE($6, credit_per_request),
       pending_credits    = COALESCE($7, pending_credits),
       gsc_connected      = COALESCE($8, gsc_connected),
       gsc_account        = COALESCE($9, gsc_account),
       ga4_connected      = COALESCE($10, ga4_connected),
       ga4_account        = COALESCE($11, ga4_account),
       updated_at         = NOW()
     WHERE id = 1
     RETURNING *`,
    [serp_key || null, llm_key || null, llm_provider, serp_depth,
     credit_cap        != null ? Number(credit_cap)        : null,
     credit_per_request!= null ? Number(credit_per_request): null,
     pending_credits   != null ? Number(pending_credits)   : null,
     gsc_connected, gsc_account, ga4_connected, ga4_account],
  );
  res.json(rows[0]);
});

// ── Projects ──────────────────────────────────────────────────────────────────

router.get("/projects", async (_req, res) => {
  const { rows } = await query(
    `SELECT p.id, p.name, p.domain, p.country, p.language, p.device, p.frequency,
            p.updated_at,
            COUNT(k.id)::int AS keywords_count
     FROM projects p
     LEFT JOIN keywords k ON k.project_id = p.id
     GROUP BY p.id
     ORDER BY p.id`
  );
  res.json(rows);
});

router.post("/projects", async (req, res) => {
  const { name, domain, country = "United States", language = "English",
          device = "Desktop", frequency = "Daily", keywords = [] } = req.body;

  if (!name?.trim() || !domain?.trim())
    return res.status(400).json({ error: "name and domain required" });

  // create project
  const { rows: [proj] } = await query(
    `INSERT INTO projects (name, domain, country, language, device, frequency)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [name.trim(), domain.trim(), country, language, device, frequency]
  );

  // insert content_voice row
  await query("INSERT INTO content_voice (project_id) VALUES ($1)", [proj.id]);

  // bulk-insert keywords if any
  if (keywords.length > 0) {
    const vals = keywords.map((_, i) => `($1, $${i + 2})`).join(", ");
    await query(
      `INSERT INTO keywords (project_id, term) VALUES ${vals} ON CONFLICT DO NOTHING`,
      [proj.id, ...keywords]
    );
  }

  res.status(201).json({ ...proj, keywords_count: keywords.length, competitors: [] });
});

router.get("/projects/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [proj, comps, voice] = await Promise.all([
    query("SELECT * FROM projects WHERE id = $1", [id]),
    query("SELECT domain FROM project_competitors WHERE project_id = $1 ORDER BY created_at", [id]),
    query("SELECT * FROM content_voice WHERE project_id = $1", [id]),
  ]);
  if (!proj.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json({
    ...proj.rows[0],
    competitors: comps.rows.map(r => r.domain),
    voice: voice.rows[0] ?? {},
  });
});

router.put("/projects/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { country, language, device, frequency } = req.body;
  const { rows } = await query(
    `UPDATE projects SET
       country    = COALESCE($1, country),
       language   = COALESCE($2, language),
       device     = COALESCE($3, device),
       frequency  = COALESCE($4, frequency),
       updated_at = NOW()
     WHERE id = $5 RETURNING *`,
    [country, language, device, frequency, id],
  );
  res.json(rows[0]);
});

// ── Competitors ───────────────────────────────────────────────────────────────

router.post("/projects/:id/competitors", async (req, res) => {
  const id = Number(req.params.id);
  const { domain } = req.body;
  if (!domain?.trim()) return res.status(400).json({ error: "domain required" });
  await query(
    "INSERT INTO project_competitors (project_id, domain) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [id, domain.trim().toLowerCase()],
  );
  const { rows } = await query(
    "SELECT domain FROM project_competitors WHERE project_id = $1 ORDER BY created_at", [id]
  );
  res.json(rows.map(r => r.domain));
});

router.delete("/projects/:id/competitors/:domain", async (req, res) => {
  const id = Number(req.params.id);
  await query(
    "DELETE FROM project_competitors WHERE project_id = $1 AND domain = $2",
    [id, req.params.domain],
  );
  const { rows } = await query(
    "SELECT domain FROM project_competitors WHERE project_id = $1 ORDER BY created_at", [id]
  );
  res.json(rows.map(r => r.domain));
});

// ── Content voice ─────────────────────────────────────────────────────────────

router.put("/projects/:id/voice", async (req, res) => {
  const id = Number(req.params.id);
  const { tone, default_length, language } = req.body;
  const { rows } = await query(
    `UPDATE content_voice SET
       tone           = COALESCE($1, tone),
       default_length = COALESCE($2, default_length),
       language       = COALESCE($3, language),
       updated_at     = NOW()
     WHERE project_id = $4 RETURNING *`,
    [tone, default_length, language, id],
  );
  res.json(rows[0]);
});

// ── Keywords ──────────────────────────────────────────────────────────────────

const classifyingProjects = new Set(); // guard against concurrent classification calls

router.get("/projects/:id/keywords", async (req, res) => {
  const id = Number(req.params.id);

  // Always return both desktop + mobile latest rankings so the frontend
  // can show whichever columns the project device setting requires.
  const { rows } = await query(
    `SELECT
       k.id, k.term, k.cluster, k.intent, k.page, k.created_at,
       k.best_position,
       -- desktop current
       d.position AS desktop_position,
       d.volume, d.clicks, d.impressions, d.ctr,
       d.ranked_at, d.url AS desktop_url,
       -- desktop day-over-day delta (today vs previous day)
       (d.position - dp.position) AS desktop_delta,
       -- mobile current
       m.position AS mobile_position,
       m.url AS mobile_url,
       -- mobile day-over-day delta
       (m.position - mp.position) AS mobile_delta
     FROM keywords k
     LEFT JOIN LATERAL (
       SELECT * FROM keyword_rankings
       WHERE keyword_id = k.id AND device = 'Desktop'
       ORDER BY ranked_at DESC LIMIT 1
     ) d ON true
     LEFT JOIN LATERAL (
       SELECT position FROM keyword_rankings
       WHERE keyword_id = k.id AND device = 'Desktop'
         AND ranked_at::date < (SELECT MAX(ranked_at)::date FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop')
       ORDER BY ranked_at DESC LIMIT 1
     ) dp ON true
     LEFT JOIN LATERAL (
       SELECT * FROM keyword_rankings
       WHERE keyword_id = k.id AND device = 'Mobile'
       ORDER BY ranked_at DESC LIMIT 1
     ) m ON true
     LEFT JOIN LATERAL (
       SELECT position FROM keyword_rankings
       WHERE keyword_id = k.id AND device = 'Mobile'
         AND ranked_at::date < (SELECT MAX(ranked_at)::date FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile')
       ORDER BY ranked_at DESC LIMIT 1
     ) mp ON true
     WHERE k.project_id = $1
     ORDER BY k.created_at`,
    [id]
  );
  res.json(rows);

  // Background: classify any keywords still missing intent (fire & forget, one project at a time)
  const unclassified = rows.filter(r => !r.intent).map(r => r.term);
  if (unclassified.length && !classifyingProjects.has(id)) {
    classifyingProjects.add(id);
    query("SELECT llm_key, llm_provider FROM account_settings LIMIT 1")
      .then(({ rows: [acct] }) => {
        if (!acct?.llm_key) return;
        return classifyIntents(acct.llm_provider || "Anthropic", acct.llm_key, unclassified).then(intents =>
          Promise.all(Object.entries(intents).map(([term, intent]) =>
            query("UPDATE keywords SET intent = $1 WHERE project_id = $2 AND term = $3 AND intent IS NULL",
              [intent, id, term])
          ))
        );
      })
      .catch(e => console.error("[intent] bg classify failed:", e.message))
      .finally(() => classifyingProjects.delete(id));
  }
});

router.post("/projects/:id/keywords", async (req, res) => {
  const id = Number(req.params.id);
  const { terms } = req.body; // array of strings
  if (!Array.isArray(terms) || !terms.length)
    return res.status(400).json({ error: "terms[] required" });

  const cleanTerms = terms.map(t => t.trim().toLowerCase());
  const vals = cleanTerms.map((_, i) => `($1, $${i + 2})`).join(", ");
  await query(
    `INSERT INTO keywords (project_id, term) VALUES ${vals} ON CONFLICT DO NOTHING`,
    [id, ...cleanTerms]
  );

  // classify intents via LLM for newly inserted keywords
  try {
    const { rows: [acct] } = await query("SELECT llm_key, llm_provider FROM account_settings LIMIT 1");
    if (acct?.llm_key) {
      const intents = await classifyIntents(acct.llm_provider || "Anthropic", acct.llm_key, cleanTerms);
      await Promise.all(
        Object.entries(intents).map(([term, intent]) =>
          query("UPDATE keywords SET intent = $1 WHERE project_id = $2 AND term = $3 AND intent IS NULL",
            [intent, id, term])
        )
      );
      console.log(`[intent] Classified ${Object.keys(intents).length}/${cleanTerms.length} terms`);
    }
  } catch (err) {
    console.error("[intent] Classification error:", err.message);
  }

  // return full updated list with both device rankings
  const { rows } = await query(
    `SELECT k.id, k.term, k.cluster, k.intent, k.page, k.created_at,
            k.best_position,
            d.position AS desktop_position,
            d.volume, d.clicks, d.impressions, d.ctr, d.ranked_at,
            d.url AS desktop_url,
            (d.position - dp.position) AS desktop_delta,
            m.position AS mobile_position,
            m.url AS mobile_url,
            (m.position - mp.position) AS mobile_delta
     FROM keywords k
     LEFT JOIN LATERAL (SELECT * FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop' ORDER BY ranked_at DESC LIMIT 1) d ON true
     LEFT JOIN LATERAL (SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop' AND ranked_at::date < (SELECT MAX(ranked_at)::date FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop') ORDER BY ranked_at DESC LIMIT 1) dp ON true
     LEFT JOIN LATERAL (SELECT * FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile' ORDER BY ranked_at DESC LIMIT 1) m ON true
     LEFT JOIN LATERAL (SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile' AND ranked_at::date < (SELECT MAX(ranked_at)::date FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile') ORDER BY ranked_at DESC LIMIT 1) mp ON true
     WHERE k.project_id = $1 ORDER BY k.created_at`,
    [id]
  );
  res.json(rows);
});

router.delete("/projects/:id/keywords/:kwId", async (req, res) => {
  await query("DELETE FROM keywords WHERE id = $1 AND project_id = $2",
    [Number(req.params.kwId), Number(req.params.id)]);
  res.json({ ok: true });
});

router.get("/projects/:id/keywords/:kwId/history", async (req, res) => {
  const { rows } = await query(
    `SELECT ranked_at, position, device
     FROM keyword_rankings
     WHERE keyword_id = $1 AND position IS NOT NULL
     ORDER BY ranked_at ASC, device`,
    [Number(req.params.kwId)]
  );
  res.json(rows);
});

// ── LLM abstraction (Anthropic + OpenAI) ─────────────────────────────────────

async function llmComplete(provider, apiKey, { system, prompt, maxTokens = 512 }) {
  if (provider === "ChatGPT") {
    const messages = [];
    if (system) messages.push({ role: "system", content: system });
    messages.push({ role: "user", content: prompt });
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o-mini", max_tokens: maxTokens, messages }),
    });
    if (!res.ok) throw new Error(`OpenAI API error: ${res.status} ${await res.text()}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? "";
  } else {
    // Anthropic (default)
    const body = { model: "claude-haiku-4-5-20251001", max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] };
    if (system) body.system = system;
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Anthropic API error: ${res.status} ${await res.text()}`);
    const data = await res.json();
    return data.content?.[0]?.text ?? "";
  }
}

// ── Intent classification ─────────────────────────────────────────────────────

const INTENT_CODE = { I: "informational", N: "navigational", C: "commercial", T: "transactional", L: "local" };

async function classifyIntents(provider, apiKey, terms) {
  if (!terms.length) return {};
  try {
    const text = await llmComplete(provider, apiKey, {
      maxTokens: 128,
      prompt: `Classify search intent for each keyword in order. Reply ONLY with a JSON array of single-letter codes — same order as input. I=informational N=navigational C=commercial T=transactional L=local\n\n${terms.join("\n")}`,
    });
    const codes = JSON.parse(text.replace(/```json?\n?|\n?```/g, "").trim());
    return Object.fromEntries(
      terms.map((term, i) => [term, INTENT_CODE[codes[i]]]).filter(([, v]) => v)
    );
  } catch (e) {
    console.error("[intent] classify failed:", e.message);
    return {};
  }
}

// ── Copilot chat endpoint ─────────────────────────────────────────────────────

router.post("/chat", async (req, res) => {
  const { messages, system } = req.body ?? {};
  if (!Array.isArray(messages) || !messages.length)
    return res.status(400).json({ error: "messages[] required" });

  const { rows: [acct] } = await query("SELECT llm_key, llm_provider FROM account_settings LIMIT 1");
  if (!acct?.llm_key)
    return res.status(400).json({ error: "No LLM key configured. Add one in Settings → Account." });

  try {
    // Build a single prompt from the message history for simplicity
    const history = messages.map(m => `${m.role === "user" ? "User" : "Analyst"}: ${m.content}`).join("\n");
    const lastUser = messages.filter(m => m.role === "user").slice(-1)[0]?.content ?? "";
    const prompt = `${history}\nAnalyst:`;

    const reply = await llmComplete(acct.llm_provider || "Anthropic", acct.llm_key, {
      system: system ?? null,
      prompt,
      maxTokens: 512,
    });
    res.json({ reply: reply.trim() });
  } catch (e) {
    console.error("[chat]", e.message);
    res.status(502).json({ error: e.message });
  }
});

// ── Rank tracking ─────────────────────────────────────────────────────────────

const DATABLUE_BASE = "https://api.datablue.dev/v1";
const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS  = 120_000; // 2 min max per keyword

async function startSearch(apiKey, term, numResults, isMobile = false) {
  const res = await fetch(`${DATABLUE_BASE}/search`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: term, num_results: numResults, engine: "google", formats: [], mobile: isMobile }),
  });
  if (!res.ok) throw new Error(`Search submit failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  if (!data.job_id) throw new Error(`No job_id returned for "${term}"`);
  console.log(`[submit] "${term}" mobile=${isMobile} → job=${data.job_id.slice(0,8)}`);
  return data.job_id;
}

async function pollJob(apiKey, jobId) {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  let attempt = 0;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
    attempt++;
    const res = await fetch(`${DATABLUE_BASE}/search/${jobId}`, {
      headers: { "Authorization": `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`Poll failed: ${res.status}`);
    const data = await res.json();
    console.log(`[poll] job=${jobId.slice(0,8)} attempt=${attempt} status=${data.status} total=${data.total_results} completed=${data.completed_results}`);
    const done = data.status === "completed" &&
                 data.total_results > 0 &&
                 data.completed_results >= data.total_results;
    if (done) return data.data ?? [];
  }
  throw new Error(`Tracking timed out after ${POLL_TIMEOUT_MS / 1000}s`);
}

function findPosition(results, domain) {
  const clean = d => d.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();
  const target = clean(domain);
  for (let i = 0; i < results.length; i++) {
    if (clean(results[i].url || "") === target)
      return { position: i + 1, url: results[i].url ?? null };
  }
  return { position: null, url: null };
}

router.post("/projects/:id/track", async (req, res) => {
  const id = Number(req.params.id);
  const { keywordIds } = req.body ?? {};

  const [acctRes, projRes, kwRes] = await Promise.all([
    query("SELECT serp_key, serp_depth, credit_cap, credit_per_request, credits_used, credits_reset_at FROM account_settings LIMIT 1"),
    query("SELECT * FROM projects WHERE id = $1", [id]),
    query("SELECT id, term FROM keywords WHERE project_id = $1", [id]),
  ]);

  let acct    = acctRes.rows[0];
  const project = projRes.rows[0];
  const allKws  = kwRes.rows;
  const kws     = Array.isArray(keywordIds) && keywordIds.length > 0
    ? allKws.filter(k => keywordIds.includes(k.id))
    : allKws;

  if (!acct?.serp_key)
    return res.status(400).json({ error: "No SERP API key set. Add one in Settings → Account." });
  if (!project)
    return res.status(404).json({ error: "Project not found" });
  if (!kws.length)
    return res.status(400).json({ error: "No keywords to track. Add some first." });

  // Monthly reset: if credits_reset_at is before the 1st of this month, reset counter
  const firstOfMonth = new Date(); firstOfMonth.setDate(1); firstOfMonth.setHours(0,0,0,0);
  if (new Date(acct.credits_reset_at) < firstOfMonth) {
    await query("UPDATE account_settings SET credits_used = 0, credits_reset_at = DATE_TRUNC('month', CURRENT_DATE) WHERE id = 1");
    acct = { ...acct, credits_used: 0 };
  }

  const depth    = parseInt((acct.serp_depth || "Top 20").replace("Top ", ""), 10);
  const devices  = project.device === "Both" ? ["Desktop", "Mobile"] : [project.device];
  const cpr = Number(acct.credit_per_request ?? 1);
  const creditsNeeded = kws.length * devices.length * cpr;

  // Check credit cap before running
  if (acct.credit_cap > 0 && (Number(acct.credits_used) + creditsNeeded) > Number(acct.credit_cap)) {
    const remaining = Math.max(0, Number(acct.credit_cap) - Number(acct.credits_used));
    return res.status(402).json({ error: `Credit limit reached. ${remaining} credits remaining of ${acct.credit_cap} this month.` });
  }
  console.log(`[track] depth=${depth} keywords=${kws.length} devices=${devices}`);

  // ── submit one search job per keyword per device (all in parallel) ────────
  // Each device gets its own job so mobile: true/false is passed correctly.
  let jobs;
  try {
    jobs = await Promise.all(
      kws.flatMap(kw =>
        devices.map(async device => {
          const jobId = await startSearch(acct.serp_key, kw.term, depth, device === "Mobile");
          return { kw, device, jobId };
        })
      )
    );
  } catch (err) {
    return res.status(502).json({ error: `Failed to submit searches: ${err.message}` });
  }

  // ── poll all jobs until complete ─────────────────────────────────────────
  let results;
  try {
    results = await Promise.all(
      jobs.map(async ({ kw, device, jobId }) => {
        const data = await pollJob(acct.serp_key, jobId);
        return { kw, device, data };
      })
    );
  } catch (err) {
    return res.status(502).json({ error: `Tracking timed out or failed: ${err.message}` });
  }

  // ── store positions ───────────────────────────────────────────────────────
  let found = 0;  // keywords where domain appeared in results
  let stored = 0; // total rows written

  for (const { kw, device, data } of results) {
    const { position, url } = findPosition(data, project.domain);
    console.log(`[track] "${kw.term}" ${device} → results=${data.length} position=${position ?? "not found"}`);
    if (position != null) found++;

    // store full SERP results for competitor analysis (replace previous run)
    await query("DELETE FROM serp_results WHERE keyword_id = $1 AND device = $2", [kw.id, device]);
    const cleanDomain = u => u.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();
    for (let i = 0; i < data.length; i++) {
      const u = data[i].url;
      if (!u) continue;
      await query(
        `INSERT INTO serp_results (keyword_id, device, position, url, domain, title) VALUES ($1,$2,$3,$4,$5,$6)`,
        [kw.id, device, i + 1, u, cleanDomain(u), data[i].title ?? null]
      );
    }

    const { rows: prev } = await query(
      "SELECT position FROM keyword_rankings WHERE keyword_id = $1 AND device = $2 ORDER BY ranked_at DESC LIMIT 1",
      [kw.id, device]
    );
    const prevPos = prev[0]?.position ?? null;

    await query(
      `INSERT INTO keyword_rankings (keyword_id, ranked_at, position, prev_position, device, url)
       VALUES ($1, NOW(), $2, $3, $4, $5)`,
      [kw.id, position, prevPos, device, url]
    );

    if (position != null) {
      await query(
        `UPDATE keywords SET best_position = LEAST(COALESCE(best_position, 9999), $1) WHERE id = $2`,
        [position, kw.id]
      );
    }
    stored++;
  }

  // Charge credits: credit_per_request × jobs actually executed
  const creditsCharged = results.length * cpr;
  await Promise.all([
    query("UPDATE projects SET updated_at = NOW() WHERE id = $1", [id]),
    query("UPDATE account_settings SET credits_used = credits_used + $1, pending_credits = GREATEST(0, pending_credits - $1) WHERE id = 1", [creditsCharged]),
  ]);
  const date = new Date().toISOString().slice(0, 10);
  res.json({ ok: true, tracked: kws.length, devices, stored, found, notFound: kws.length - found, date, creditsCharged });
});

// ── Overview dashboard ───────────────────────────────────────────────────────

router.get("/projects/:id/overview", async (req, res) => {
  const id = Number(req.params.id);

  const bestDelta = r => {
    const d = r.d_delta != null ? Number(r.d_delta) : null;
    const m = r.m_delta != null ? Number(r.m_delta) : null;
    if (d != null && m != null) return Math.abs(d) <= Math.abs(m) ? d : m;
    return d ?? m ?? null;
  };

  const [kwRes, trendRes, lastRes] = await Promise.all([
    query(`
      SELECT
        k.id, k.term, k.intent,
        d.position  AS d_pos,
        m.position  AS m_pos,
        LEAST(d.position, m.position) AS best_pos,
        (d.position - dp.position) AS d_delta,
        (m.position - mp.position) AS m_delta
      FROM keywords k
      LEFT JOIN LATERAL (
        SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop'
        ORDER BY ranked_at DESC LIMIT 1
      ) d ON true
      LEFT JOIN LATERAL (
        SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop'
          AND ranked_at::date < (SELECT MAX(ranked_at)::date FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop')
        ORDER BY ranked_at DESC LIMIT 1
      ) dp ON true
      LEFT JOIN LATERAL (
        SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile'
        ORDER BY ranked_at DESC LIMIT 1
      ) m ON true
      LEFT JOIN LATERAL (
        SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile'
          AND ranked_at::date < (SELECT MAX(ranked_at)::date FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile')
        ORDER BY ranked_at DESC LIMIT 1
      ) mp ON true
      WHERE k.project_id = $1
    `, [id]),

    query(`
      SELECT TO_CHAR(day, 'YYYY-MM-DD') AS day, ROUND(AVG(min_pos)::numeric, 1) AS avg_pos
      FROM (
        SELECT ranked_at::date AS day, keyword_id, MIN(position) AS min_pos
        FROM keyword_rankings
        WHERE keyword_id IN (SELECT id FROM keywords WHERE project_id = $1)
        GROUP BY ranked_at::date, keyword_id
      ) sub
      GROUP BY day
      ORDER BY day
      LIMIT 60
    `, [id]),

    query(`
      SELECT MAX(ranked_at) AS last_tracked
      FROM keyword_rankings
      WHERE keyword_id IN (SELECT id FROM keywords WHERE project_id = $1)
    `, [id]),
  ]);

  const kws = kwRes.rows;
  const trend = trendRes.rows;
  const lastTracked = lastRes.rows[0]?.last_tracked ?? null;

  const ranked = kws.filter(k => k.best_pos != null);

  const stats = {
    total:    kws.length,
    ranked:   ranked.length,
    top3:     ranked.filter(k => Number(k.best_pos) <= 3).length,
    top10:    ranked.filter(k => Number(k.best_pos) <= 10).length,
    avg_pos:  ranked.length
      ? Math.round(ranked.reduce((s, k) => s + Number(k.best_pos), 0) / ranked.length * 10) / 10
      : null,
    improved: kws.filter(k => { const d = bestDelta(k); return d != null && d < 0; }).length,
    declined: kws.filter(k => { const d = bestDelta(k); return d != null && d > 0; }).length,
    not_in_top10: ranked.filter(k => Number(k.best_pos) > 10).length,
  };

  const prevAvg = trend.length >= 2 ? Number(trend[trend.length - 2].avg_pos) : null;
  const curAvg  = trend.length >= 1 ? Number(trend[trend.length - 1].avg_pos) : null;
  stats.avg_delta = (prevAvg != null && curAvg != null) ? Math.round((curAvg - prevAvg) * 10) / 10 : null;

  const toRow = k => ({ id: k.id, term: k.term, intent: k.intent, best_pos: Number(k.best_pos), delta: bestDelta(k) });

  const movers = kws
    .filter(k => k.best_pos != null && bestDelta(k) != null && bestDelta(k) < 0)
    .sort((a, b) => bestDelta(a) - bestDelta(b))
    .slice(0, 6)
    .map(toRow);

  const quickwins = kws
    .filter(k => k.best_pos != null && Number(k.best_pos) >= 5 && Number(k.best_pos) <= 15)
    .sort((a, b) => Number(a.best_pos) - Number(b.best_pos))
    .slice(0, 6)
    .map(toRow);

  res.json({ stats, trend, movers, quickwins, last_tracked: lastTracked });
});

// ── Competitor analysis ───────────────────────────────────────────────────────

router.get("/projects/:id/serp-competitors", async (req, res) => {
  const id = Number(req.params.id);
  const { rows: [proj] } = await query("SELECT domain FROM projects WHERE id = $1", [id]);
  if (!proj) return res.status(404).json({ error: "Project not found" });

  const ownDomain = proj.domain.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();

  const { rows } = await query(`
    SELECT
      sr.domain,
      COUNT(DISTINCT sr.keyword_id)                                              AS shared_keywords,
      ROUND(COUNT(DISTINCT sr.keyword_id) * 100.0 / NULLIF(total.cnt, 0), 1)   AS overlap_pct,
      ROUND(AVG(sr.position), 1)                                                AS avg_position,
      MIN(sr.position)                                                           AS best_position,
      array_agg(DISTINCT k.term ORDER BY k.term)                               AS terms
    FROM serp_results sr
    JOIN keywords k ON k.id = sr.keyword_id
    CROSS JOIN (SELECT COUNT(DISTINCT id) FROM keywords WHERE project_id = $1) AS total(cnt)
    WHERE k.project_id = $1
      AND sr.domain != $2
      AND sr.domain != ''
    GROUP BY sr.domain, total.cnt
    ORDER BY shared_keywords DESC, avg_position ASC
    LIMIT 20
  `, [id, ownDomain]);

  res.json(rows);
});

router.get("/projects/:id/content-gaps", async (req, res) => {
  const id = Number(req.params.id);
  const { rows: [proj] } = await query("SELECT domain FROM projects WHERE id = $1", [id]);
  if (!proj) return res.status(404).json({ error: "Not found" });

  const ownDomain = proj.domain.replace(/^https?:\/\/(www\.)?/, "").split("/")[0].toLowerCase();

  const { rows } = await query(`
    SELECT
      k.id, k.term, k.intent, k.best_position,
      d.position AS desktop_pos,
      m.position AS mobile_pos,
      LEAST(d.position, m.position) AS best_pos,
      (
        SELECT json_agg(obj ORDER BY (obj->>'position')::int)
        FROM (
          SELECT json_build_object('domain', t.domain, 'position', t.position, 'url', t.url, 'title', t.title) AS obj
          FROM (
            SELECT DISTINCT ON (sr.domain) sr.domain, sr.position, sr.url, sr.title
            FROM serp_results sr
            WHERE sr.keyword_id = k.id AND sr.domain != $2
            ORDER BY sr.domain, sr.position ASC
          ) t
          ORDER BY t.position ASC
          LIMIT 5
        ) limited
      ) AS top_competitors
    FROM keywords k
    LEFT JOIN LATERAL (
      SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Desktop' ORDER BY ranked_at DESC LIMIT 1
    ) d ON true
    LEFT JOIN LATERAL (
      SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device = 'Mobile' ORDER BY ranked_at DESC LIMIT 1
    ) m ON true
    WHERE k.project_id = $1
    ORDER BY COALESCE(LEAST(d.position, m.position), 9999), k.term
  `, [id, ownDomain]);

  const categorize = r => {
    const p = r.best_pos != null ? Number(r.best_pos) : null;
    if (p == null)  return "not_covered";
    if (p <= 5)     return "winning";
    return "low_performance";
  };

  const result = { not_covered: [], low_performance: [], winning: [] };
  for (const r of rows) result[categorize(r)].push(r);
  res.json(result);
});

router.get("/projects/:id/competitor-matrix", async (req, res) => {
  const id = Number(req.params.id);
  const domains = (req.query.domains || "").split(",").filter(Boolean);
  if (!domains.length) return res.json([]);

  const [kwRes, posRes] = await Promise.all([
    query(`
      SELECT k.id, k.term,
        d.position AS desktop_pos,
        m.position AS mobile_pos
      FROM keywords k
      LEFT JOIN LATERAL (SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device='Desktop' ORDER BY ranked_at DESC LIMIT 1) d ON true
      LEFT JOIN LATERAL (SELECT position FROM keyword_rankings WHERE keyword_id = k.id AND device='Mobile'  ORDER BY ranked_at DESC LIMIT 1) m ON true
      WHERE k.project_id = $1 ORDER BY k.term
    `, [id]),
    query(`
      SELECT sr.keyword_id, sr.domain, MIN(sr.position) AS position
      FROM serp_results sr
      JOIN keywords k ON k.id = sr.keyword_id
      WHERE k.project_id = $1 AND sr.domain = ANY($2::text[])
      GROUP BY sr.keyword_id, sr.domain
    `, [id, domains]),
  ]);

  const posMap = {};
  for (const r of posRes.rows) {
    if (!posMap[r.keyword_id]) posMap[r.keyword_id] = {};
    posMap[r.keyword_id][r.domain] = Number(r.position);
  }

  res.json(kwRes.rows.map(k => ({
    id: k.id,
    term: k.term,
    our_position: k.desktop_pos ?? k.mobile_pos ?? null,
    competitors: posMap[k.id] ?? {},
  })));
});

export default router;
