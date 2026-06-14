// data.js — mock project data for Rank Tracker AI
// Brand: Lumen Analytics (uselumen.com), a product-analytics SaaS.

// deterministic pseudo-random so sparklines are stable across renders
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// build a 12-week position history that lands on `end`
function history(end, volatility, seed) {
  const rnd = seeded(seed);
  const pts = [];
  let v = end + (rnd() * 18 - 6);
  for (let i = 0; i < 12; i++) {
    v += (rnd() - 0.5) * volatility;
    if (v < 1) v = 1 + rnd() * 2;
    if (v > 80) v = 80 - rnd() * 4;
    pts.push(Math.round(v));
  }
  pts[pts.length - 1] = end; // anchor latest
  return pts;
}

const COMPETITORS = ["amplitude.com", "mixpanel.com", "posthog.com", "heap.io", "june.so"];

// raw keyword rows -------------------------------------------------------
// [term, cluster, intent, position, prev, volume, clicks, impressions, page]
const RAW = [
  ["product analytics", "Product Analytics", "commercial", 6, 9, 18100, 1240, 31200, "/product-analytics"],
  ["product analytics tools", "Product Analytics", "commercial", 4, 4, 8200, 980, 14800, "/product-analytics"],
  ["what is product analytics", "Product Analytics", "informational", 3, 7, 5400, 1410, 22100, "/blog/product-analytics-guide"],
  ["self serve analytics", "Product Analytics", "informational", 11, 8, 1600, 210, 9400, "/blog/self-serve-analytics"],
  ["digital experience analytics", "Product Analytics", "commercial", 14, 19, 2900, 180, 11200, "/product-analytics"],

  ["session replay", "Session Replay", "commercial", 8, 12, 12100, 760, 28400, "/session-replay"],
  ["session replay tool", "Session Replay", "commercial", 5, 6, 4400, 540, 13900, "/session-replay"],
  ["best session replay software", "Session Replay", "commercial", 9, 5, 2100, 290, 10800, "/session-replay"],
  ["screen recording analytics", "Session Replay", "informational", 17, 16, 880, 70, 5200, "/blog/screen-recording"],

  ["funnel analysis", "Funnels & Conversion", "commercial", 7, 11, 6600, 620, 19300, "/funnels"],
  ["conversion funnel tool", "Funnels & Conversion", "commercial", 4, 8, 3300, 510, 12100, "/funnels"],
  ["user retention analysis", "Funnels & Conversion", "informational", 6, 6, 2400, 430, 14000, "/blog/retention"],
  ["drop off analysis", "Funnels & Conversion", "informational", 13, 9, 1100, 120, 7600, "/funnels"],
  ["cohort analysis tool", "Funnels & Conversion", "commercial", 10, 14, 1900, 230, 9100, "/funnels"],

  ["mixpanel alternative", "Comparisons", "commercial", 3, 6, 5800, 1120, 18700, "/compare/mixpanel-alternative"],
  ["amplitude alternative", "Comparisons", "commercial", 5, 9, 4900, 880, 16200, "/compare/amplitude-alternative"],
  ["heap vs amplitude", "Comparisons", "commercial", 12, 12, 2200, 190, 8900, "/blog/heap-vs-amplitude"],
  ["posthog alternative", "Comparisons", "commercial", 8, 15, 1700, 320, 7300, "/compare/posthog-alternative"],
  ["google analytics alternative", "Comparisons", "commercial", 18, 24, 9900, 410, 26100, "/compare/ga-alternative"],

  ["lumen analytics pricing", "Pricing", "transactional", 1, 1, 880, 740, 2100, "/pricing"],
  ["lumen pricing", "Pricing", "transactional", 2, 4, 1200, 690, 3400, "/pricing"],
  ["product analytics pricing", "Pricing", "commercial", 15, 11, 1400, 130, 8200, "/pricing"],
  ["analytics platform cost", "Pricing", "transactional", 22, 18, 720, 40, 5100, "/pricing"],
  ["free product analytics", "Pricing", "transactional", 9, 13, 3100, 360, 12400, "/pricing"],
];

const intentRank = { transactional: 0, commercial: 1, informational: 2 };

const KEYWORDS = RAW.map((r, i) => {
  const [term, cluster, intent, position, prev, volume, clicks, impressions, page] = r;
  const ctr = +(clicks / impressions * 100).toFixed(1);
  const hist = history(position, intent === "informational" ? 4 : 6, i * 97 + 13);
  // competitor positions for this keyword
  const crnd = seeded(i * 31 + 7);
  const comp = {};
  const strength = [0.92, 0.88, 0.82, 0.6, 0.4]; // per-competitor rank likelihood
  COMPETITORS.forEach((c, ci) => {
    crnd(); // advance to decorrelate the first draw per keyword
    const ranks = crnd() < strength[ci];
    comp[c] = ranks ? Math.max(1, Math.round(position + (crnd() * 22 - 11))) : null;
  });
  // device-specific positions: desktop tracks the headline position; mobile
  // sits a little differently (deterministic per keyword) with its own delta.
  const mrnd = seeded(i * 53 + 17);
  const mOff = Math.round(mrnd() * 6 - 2);       // mobile vs desktop offset
  const mobilePosition = Math.max(1, position + mOff);
  const mobilePrev = Math.max(1, prev + mOff + Math.round(mrnd() * 4 - 2));
  return {
    id: "kw" + i,
    term, cluster, intent,
    position, prevPosition: prev,
    delta: prev - position, // +ve = moved up (improved)
    desktopPosition: position, desktopDelta: prev - position,
    mobilePosition, mobileDelta: mobilePrev - mobilePosition,
    volume, clicks, impressions, ctr,
    page,
    history: hist,
    competitors: comp,
  };
});

const CLUSTERS = [...new Set(KEYWORDS.map(k => k.cluster))];

// headline stats ---------------------------------------------------------
const totalClicks = KEYWORDS.reduce((a, k) => a + k.clicks, 0);
const totalImpr = KEYWORDS.reduce((a, k) => a + k.impressions, 0);
const avgPos = +(KEYWORDS.reduce((a, k) => a + k.position, 0) / KEYWORDS.length).toFixed(1);
const prevAvgPos = +(KEYWORDS.reduce((a, k) => a + k.prevPosition, 0) / KEYWORDS.length).toFixed(1);

const STATS = [
  { id: "avgpos", label: "Avg. position", value: avgPos, prev: prevAvgPos, format: "pos", delta: +(prevAvgPos - avgPos).toFixed(1) },
  { id: "clicks", label: "Total clicks", value: totalClicks, prev: 11280, format: "int", delta: totalClicks - 11280 },
  { id: "impr", label: "Impressions", value: totalImpr, prev: 318400, format: "int", delta: totalImpr - 318400 },
  { id: "kw", label: "Tracked keywords", value: KEYWORDS.length, prev: 21, format: "int", delta: KEYWORDS.length - 21 },
];

// 12-week avg position trend (brand line) + one competitor for context
const TREND = (() => {
  const weeks = 12;
  const brand = history(avgPos, 3, 999).map(v => +(v).toFixed(1));
  brand[weeks - 1] = avgPos;
  const compLine = history(avgPos + 1.5, 2.5, 555).map(v => +(v).toFixed(1));
  return { weeks, brand, comp: compLine, labels: Array.from({ length: weeks }, (_, i) => "W" + (i + 1)) };
})();

// biggest movers (by absolute delta) ------------------------------------
const MOVERS = [...KEYWORDS].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 5);
// quick wins: ranking 5–15 with decent volume
const QUICKWINS = KEYWORDS.filter(k => k.position >= 5 && k.position <= 15)
  .sort((a, b) => b.volume - a.volume).slice(0, 5);

// competitor discovery ---------------------------------------------------
const COMP_DISCOVERY = [
  { domain: "amplitude.com", shared: 19, overlap: 0.79, avgPos: 4.2, finalized: true },
  { domain: "mixpanel.com", shared: 18, overlap: 0.75, avgPos: 5.1, finalized: true },
  { domain: "posthog.com", shared: 16, overlap: 0.67, avgPos: 6.8, finalized: true },
  { domain: "heap.io", shared: 14, overlap: 0.58, avgPos: 7.9, finalized: false },
  { domain: "june.so", shared: 9, overlap: 0.38, avgPos: 11.4, finalized: false },
  { domain: "pendo.io", shared: 7, overlap: 0.29, avgPos: 13.1, finalized: false },
  { domain: "fullstory.com", shared: 6, overlap: 0.25, avgPos: 9.6, finalized: false },
  { domain: "hotjar.com", shared: 5, overlap: 0.21, avgPos: 12.2, finalized: false },
];

// content gaps: keywords where competitors rank well & brand poorly/not -
const GAPS = [
  { id: "g1", term: "behavioral analytics", volume: 4800, intent: "commercial", brandPos: null,
    score: 92, winners: { "amplitude.com": 2, "mixpanel.com": 4, "posthog.com": 6 } },
  { id: "g2", term: "product led growth metrics", volume: 3200, intent: "informational", brandPos: null,
    score: 88, winners: { "amplitude.com": 1, "june.so": 5 } },
  { id: "g3", term: "feature adoption tracking", volume: 2100, intent: "commercial", brandPos: 28,
    score: 81, winners: { "amplitude.com": 3, "posthog.com": 7, "mixpanel.com": 9 } },
  { id: "g4", term: "north star metric framework", volume: 2700, intent: "informational", brandPos: null,
    score: 78, winners: { "amplitude.com": 2, "june.so": 4 } },
  { id: "g5", term: "saas dashboard examples", volume: 5600, intent: "informational", brandPos: 41,
    score: 74, winners: { "mixpanel.com": 6, "posthog.com": 8 } },
  { id: "g6", term: "event tracking plan", volume: 1900, intent: "informational", brandPos: null,
    score: 69, winners: { "amplitude.com": 3, "posthog.com": 5, "mixpanel.com": 11 } },
  { id: "g7", term: "user segmentation strategy", volume: 1500, intent: "commercial", brandPos: 33,
    score: 64, winners: { "amplitude.com": 4, "heap.io": 9 } },
];

// AI insights for the overview strip ------------------------------------
const INSIGHTS = [
  { id: "i1", kind: "drop", text: "3 keywords in the Pricing cluster slipped this week — “product analytics pricing” fell from #11 to #15.", related: ["product analytics pricing", "analytics platform cost"] },
  { id: "i2", kind: "win", text: "“mixpanel alternative” climbed to #3 (+3). It now drives 1,120 clicks/mo — your highest-converting comparison page.", related: ["mixpanel alternative"] },
  { id: "i3", kind: "opportunity", text: "12 keywords sit at positions 5–15 with high impressions — small gains here would add an est. 2,400 clicks/mo.", related: [] },
];

// project + account context --------------------------------------------
const PROJECT = {
  name: "Lumen Analytics",
  domain: "uselumen.com",
  country: "United States",
  language: "English",
  device: "Desktop",
  engine: "Google",
  frequency: "Daily",
  lastPull: "2 hours ago",
};
const PROJECTS = [
  { name: "Lumen Analytics", domain: "uselumen.com", keywords: 24 },
  { name: "Lumen Blog", domain: "blog.uselumen.com", keywords: 61 },
  { name: "Acme Docs", domain: "docs.acme.io", keywords: 38 },
];

const RTData = {
  COMPETITORS, KEYWORDS, CLUSTERS, STATS, TREND, MOVERS, QUICKWINS,
  COMP_DISCOVERY, GAPS, INSIGHTS, PROJECT, PROJECTS, intentRank,
  fmt: {
    int: n => n.toLocaleString("en-US"),
    compact: n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k" : "" + n,
    pct: n => n.toFixed(1) + "%",
  },
};

// RT() mirrors the prototype accessor so ported components read unchanged.
export const RT = () => RTData;
export default RTData;
