# Contributing to Rank Tracker AI

First off — thanks for taking the time to contribute! 🎯

This document explains how to set up the project, the conventions we follow, and how to get a change merged.

## Code of Conduct

This project and everyone participating in it is governed by our [Code of Conduct](./CODE_OF_CONDUCT.md). By participating, you are expected to uphold it. Please report unacceptable behavior to **a.arunonline@gmail.com**.

## Ways to contribute

- 🐛 **Report bugs** — open an issue using the bug report template.
- 💡 **Suggest features** — open an issue using the feature request template.
- 📖 **Improve docs** — typos, clarifications, and examples are all welcome.
- 🧑‍💻 **Submit code** — fix a bug or build a feature from the [roadmap](./README.md#roadmap).

If you're planning a large change, please open an issue to discuss it first so we don't duplicate effort.

## Development setup

**Prerequisites:** [Node.js](https://nodejs.org) 20 or newer.

```bash
# fork & clone, then:
npm install
npm run dev      # http://localhost:5173
```

Verify your changes build before pushing:

```bash
npm run build
```

## Project structure

See [the structure section in the README](./README.md#project-structure). In short:

- `src/data.js` — the mock dataset and the `RT()` accessor.
- `src/components/kit.jsx` — reusable presentational components (the "atoms").
- `src/screens/` — one file per top-level section.
- `src/styles/tokens.css` — **design tokens** (colors, type, spacing, density). Change visuals here first.

## Coding conventions

The codebase is intentionally dependency-light and reads as plain, idiomatic React. Please match the surrounding style:

- **React** function components and hooks only — no class components, no external state library.
- **Styling** via the design tokens in `tokens.css`. Use the CSS custom properties (`var(--ink)`, `var(--accent)`, `var(--up)`, …) rather than hard-coded hex values, so theming and dark mode keep working.
- **The art direction is the spine.** Color carries meaning, never decoration: one accent for interactive/brand, and `--up` / `--down` *only* for rank movement. All metrics use the monospace face (`.mono`). Keep it calm.
- **Numbers** are rendered in the mono/tabular style so columns align — reuse `PositionCell`, `Delta`, `Sparkline`, and friends from `components/kit.jsx` instead of re-rolling them.
- **Accessibility** — keep interactive elements as real `<button>`/`<input>` elements, preserve focus states, and respect `prefers-reduced-motion` (see `styles/app.css`).
- **Indentation** is two spaces (see `.editorconfig`).

## Commit messages

We loosely follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add device-specific positions to the keywords table
fix: dedupe keywords on csv import
docs: clarify the bring-your-own-key model
refactor: extract Select into the shared kit
```

Keep commits focused and the subject line under ~72 characters.

## Pull request process

1. **Fork** the repo and create a branch from `main`: `git checkout -b feat/my-change`.
2. Make your change. Keep the diff focused on a single concern.
3. Run `npm run build` and make sure it passes (CI runs the same check).
4. Update docs (README / comments) if your change affects usage.
5. Open a PR against `main`, fill in the template, and link any related issue.
6. A maintainer will review. Address feedback by pushing more commits to the same branch.

By contributing, you agree that your contributions will be licensed under the project's [MIT License](./LICENSE).

Thanks again! 💚
