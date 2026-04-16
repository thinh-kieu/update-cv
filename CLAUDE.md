# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Astro 6 static site that generates professional CVs from YAML data, with PDF export via Paged.js. Each `.yaml` file in `src/content/cv/` auto-creates a route at `/cv/{filename}/`. Only `sample.yaml` is committed; real CVs contain personal data and are gitignored.

## Commands

| Task | Command |
|------|---------|
| Dev server (port 4321) | `npm run dev` |
| Build static HTML → `dist/` | `npm run build` |
| Preview built site | `npm run preview` |
| PDF export | `npm run pdf -- <id>` (e.g. `npm run pdf -- sample`) |

No linter or test suite configured.

## Architecture

**Two-column print layout** rendered by Paged.js (CSS Paged Media):

- **Sidebar** (`<aside>`, 60mm float-left): orange background with `sidebar.png` (photo→logo), white text cards (Details → Skills → Legend → Hobbies). Fragments across pages via Paged.js.
- **Main content** (`<main>`, remaining width): white background. Sections: Name block → Summary → Recent Work → Additional Work (table) → Courses.

**Paged.js integration**:
- Dev: polyfill loaded in browser (`paged.polyfill.js`) — paginates HTML live.
- Prod: `scripts/build-pdf.mjs` builds Astro, serves `dist/` on a random port, runs `pagedjs-cli` against it, outputs `dist/pdf/<id>.pdf`.
- Custom handler `pagedjs-sidebar-handler.js` tags each page as `.page-has-sidebar` or `.page-no-sidebar` and adjusts margins/padding accordingly.

**Content pipeline**: YAML → Zod validation (`content.config.ts`) → Astro components → Paged.js pagination → PDF.

## Key Files

- `src/content.config.ts` — Zod schema defining all CV fields (skills use 1-3 tier levels)
- `src/layouts/cv-layout.astro` — Top-level template, loads styles + Paged.js (dev only)
- `src/pages/cv/[id].astro` — Dynamic route per YAML file
- `src/styles/tokens.css` — Design tokens (copy from `docs/sioux-brand-spec.md`)
- `src/styles/print.css` — `@page` rules for Paged.js A4 pagination
- `public/pagedjs-sidebar-handler.js` — Custom Paged.js handler for per-page sidebar styling
- `docs/sioux-brand-spec.md` — **Locked** single source of truth for all design decisions

## Design Constraints

- Brand orange `#F15D03` — all accent colors derive from this
- A4 page (210×297mm), 25mm margins, sidebar 60mm, main ~100mm
- Font stack: Helvetica/Arial (metric-compatible cross-platform)
- Skill levels: 1–3 gear icons (`skill-level-icon.png` repeated N times)
- `print-color-adjust: exact` required to preserve orange fills in print/PDF
- Paged.js 0.4.3 needs both `page-break-inside: avoid` AND `break-inside: avoid` (known bug)

## Gotchas

- Astro config uses `trailingSlash: 'always'` + `format: 'directory'` — URLs must end with `/` for pagedjs-cli HTTP resolution.
- Paged.js polyfill is ~921KB — only loaded in dev mode (`import.meta.env.DEV`).
- The sidebar handler runs *after* Paged.js layout — it cannot prevent fragmentation, only react to it (tagging pages, resetting margins on no-sidebar pages).
- `sidebar.png` is a pre-rendered composite (photo + logo). Don't try to generate it programmatically — it's a user-provided asset.
