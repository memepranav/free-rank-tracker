# Rank Tracker AI

> An AI-first SEO rank tracker with editorial-calm design — *"precision instrument, editorial calm."*

[![License: MIT](https://img.shields.io/badge/License-MIT-1C1A17.svg)](./LICENSE)
[![CI](https://github.com/DataBlue/rank-tracker-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/DataBlue/rank-tracker-ai/actions/workflows/ci.yml)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-1D9E75.svg)](./CONTRIBUTING.md)
[![Made with React](https://img.shields.io/badge/React-18-3B30D9.svg)](https://react.dev)
[![Built with Vite](https://img.shields.io/badge/Vite-6-646CFF.svg)](https://vite.dev)

Track how a site ranks on Google for a set of keywords, see the performance data around those rankings, discover and track competitors, find content gaps, and generate content to close them — all in one tool, with an AI analyst threaded throughout.

The whole identity is one art direction: warm-paper surfaces, **ink as the only accent**, green/red reserved *exclusively* for rank movement, and every number set in a monospace face so columns align like a financial report. No rainbow charts, no data dumps — editorial calm over data density.

---

## Table of contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [The AI surfaces](#the-ai-surfaces)
- [Configuration](#configuration)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [License](#license)

## Screenshots

### Overview
![Overview](screenshots/overview.png)

### Keywords
![Keywords](screenshots/keywords.png)

### Competitors
![Competitors](screenshots/competitors.png)

### Content Gaps
![Content Gaps](screenshots/content-gap.png)

### Settings
![Settings](screenshots/settings.png)

### Dark Mode
![Dark Mode](screenshots/dark-mode.png)

## Features

- **Overview** — headline stats with directional deltas, a single position-trend chart (brand line in accent), the "What the analyst noticed" insight strip, and biggest-movers / quick-wins tables. Plays an async skeleton→fill on first load.
- **Keywords** — the full instrument: frozen first column, sortable/filterable by cluster and intent, intent tags, per-row sparklines, hover actions, and **device-specific positions** (Desktop / Mobile).
- **Competitors** — discovery (overlap bars + finalize) and a brand-vs-competitor tracking matrix (green = you lead).
- **Content** — a prioritized content-gap list → a doc + chat workspace where drafts stream in.
- **Settings** — Account (masked keys with test buttons, Google connection cards, cost caps) and Project (lockable targeting defaults, tracked competitors, content voice).
- **New-project flow** — a focused multi-step modal: site + name → targeting → keywords (with `.txt` / `.csv` upload, drag-drop, dedupe).
- **Copilot** — a slide-in analyst, available everywhere, that renders answers *inline* (small tables, sparklines, deltas).
- **Tweaks panel** — live accent color, light ↔ dark "command center," table density, and number font, persisted to `localStorage`.

## Tech stack

| | |
|---|---|
| Framework | [React 18](https://react.dev) |
| Build tool | [Vite 6](https://vite.dev) |
| Styling | Plain CSS with design tokens (CSS custom properties) — no CSS framework |
| Fonts | Newsreader (display), Hanken Grotesk (UI), Geist Mono / JetBrains Mono / DM Mono / IBM Plex Mono (data) |
| State | React hooks only — no external state library |
| Data | Local mock dataset (a fictional product-analytics SaaS) |

## Quick start

**Prerequisites:** [Node.js](https://nodejs.org) 20 or newer.

```bash
# clone
git clone https://github.com/DataBlue/rank-tracker-ai.git
cd rank-tracker-ai

# install
npm install

# run the dev server (http://localhost:5173)
npm run dev

# production build → dist/
npm run build

# preview the production build
npm run preview
```

## Project structure

```
src/
  data.js              mock project data + RT() accessor
  lib/ai.js            shared AI layer (live LLM + scripted fallback + streaming)
  components/kit.jsx    reusable kit: Icon, Delta, PositionCell, IntentTag,
                        StatusChip, Sparkline, StatCard, OverlapBar, InsightStrip…
  screens/             Overview, Keywords, Competitors, Content, Settings
  Copilot.jsx          slide-in analyst panel with inline data blocks
  NewProjectModal.jsx   multi-step "track a new site" flow
  Tweaks.jsx            preferences panel + useTweaks hook
  App.jsx              shell: sidebar, topbar, routing, theme/accent/density
  styles/              tokens.css (design tokens) + app.css (interaction styles)
```

## The AI surfaces

Both the Copilot and the content editor run through [`src/lib/ai.js`](./src/lib/ai.js). When a live LLM bridge (`window.claude`) is present it answers over the real project numbers; otherwise it degrades gracefully to a grounded scripted analyst (the panel shows a `DEMO` badge instead of `LIVE`). This mirrors a bring-your-own-key model — nothing AI-related hard-fails when a key is absent.

## Configuration

This is a front-end prototype: it ships with a local mock dataset (**Lumen Analytics**, `uselumen.com`) and no backend. To wire it to real data you'd replace `src/data.js` with live SERP / Search Console / Analytics sources and point `src/lib/ai.js` at your LLM provider. The Settings screen models the bring-your-own-key surfaces (SERP scraping key + LLM key) that such an integration would need.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for development setup, coding conventions, and the PR process, and note our [Code of Conduct](./CODE_OF_CONDUCT.md).

## Roadmap

Ideas on the table (PRs welcome):

- First-run onboarding flow (key gate → create project → connect Google → keyword clustering)
- Real backend integration (SERP API, Google Search Console, GA4)
- Copilot actions ("add these 10 keywords", "track this competitor", "generate briefs for every gap")
- Per-project datasets so each tracked site has its own numbers
- Persisted projects and settings

## License

[MIT](./LICENSE) © DataBlue
