# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this repo is

The public documentation site for **Atlas**, the desktop app whose source lives in the GitHub repo `tryatlas/atlas`. This repo contains no product code, only docs content and the Fumadocs site that renders it.

Atlas is positioned as **source control for coding agents**: agents run against your codebase, every commit becomes a checkpoint linked back to the session that produced it, and the timeline is the per-project record of both.

## Commands

Bun is the runtime and the package manager (`bun.lock` is the lockfile). Do not use npm, pnpm, or yarn.

```bash
bun install
bun dev              # next dev, http://localhost:3000
bun run build        # next build
bun start            # serve the production build
bun run types:check  # next typegen && tsc --noEmit
bun run lint         # oxlint
bun run test         # bun test; run `bun run build` first (the sentinel reads it)
```

`types:check`, `lint`, `build` and `test` are the full verification pass, in that order (`bun run build && bun run test`). `types:check` must run `next typegen` first because route types under `.next/types` are generated. `bun run test` runs four suites in `tests/`, each guarding something that fails with every other gate green:

- `design-system-ratchet`: `@tryatlas/design/ratchet`'s built-in rules plus `strictRules`, held over `src/app`, `src/components`, `src/lib` and `src/styles` (`.ts`, `.tsx`, `.css`): no hex, `rgb()` or `hsl()` literals, raised shadows, `dark:` variants, stock Tailwind palettes or arbitrary sizes. It does not see `oklch()` or `color-mix()`. Escape a line with `ratchet-allow: <reason>` only when the token layer genuinely cannot express it.
- `package-roles`: every `var(--name)` the docs read is declared by the package, Tailwind or the docs' CSS, and is not a name the package renamed. An unknown variable renders transparent.
- `package-sentinel`: the last build compiled the package's classes (its `@source`) and its Geist `@font-face`. Reads `.next/static`.
- `singletons`: one copy each of `react`, `react-dom`, `@base-ui/react`, `@tryatlas/design` and `motion` in `node_modules`. After a lockfile change leaves a nested duplicate, dedupe it rather than relaxing the test.

Content changes are validated by the build, not the linter: MDX frontmatter is checked against `pageSchema` when `bun run build` (or `bun dev`) compiles the collection.

## Architecture

Next.js 16 App Router + Fumadocs. Source lives under `src/`, content under `content/`, and the `@/*` path alias maps to `./src/*`.

**`src/lib/source.ts` is the hub.** It declares the MDX collection with `defineDocs({ dir: 'content/docs' })` and wraps it in Fumadocs' `loader()`. Every route reads from the exported `source`. It also owns icon resolution: a page's frontmatter `icon` is looked up first in the local agent icon map (`ClaudeCode`, `Codex`, `Cursor`, `KiloCode`, `OpenCode`, `Atlas`, from `src/lib/agent-icons.tsx`), then falls back to a `lucide-react` name. An unknown icon string silently renders nothing.

**`src/lib/shared.ts` holds the constants that wire routes together.** `docsRoute`, `docsImageRoute`, and `docsContentRoute` are consumed by `src/proxy.ts`, the OG route, and the markdown route alike. Change a URL prefix there, not in the routes.

**The site serves each page in three representations**, all generated from the same `source`:

- HTML at `/docs/[[...slug]]`
- Markdown at `/llms.mdx/docs/[[...slug]]/content.md`, plus `/llms.txt` and `/llms-full.txt`
- An OG image at `/og/docs/[...slug]/image.png`

`src/proxy.ts` (Next.js proxy, the file formerly called middleware) rewrites `/docs/...` to the markdown representation when the request either ends in `.md` or sends an `Accept` header preferring markdown, and sets `Vary: Accept`. So a `/docs/*` URL is content-negotiated, not one fixed response. It must sit in `src/`, beside `app/`: at the repo root Next.js builds it but never registers it, and every `.md` URL 404s.

**Search** is Fumadocs' built-in static index at `src/app/api/search/route.ts`, derived from `source` with no external service.

**Layout chrome** (nav brand, GitHub URL, social links) lives once in `src/lib/layout.shared.tsx` and is spread into the docs layout. There is no home page: `/` redirects to `/docs/getting-started` in `next.config.mjs`.

## Design system

The site wears **`@tryatlas/design`** (repo `tryatlas/design`; a read-only checkout usually sits at `../standards` for reading its README and Storybook stories), the design package shared by desktop, the web app and the docs. It is pinned to an exact git tag in `package.json` (`github:tryatlas/design#vX.Y.Z`); bump the tag to take a new version. Fumadocs keeps the behaviour; the package decides the look.

- `src/app/global.css` imports `@tryatlas/design/styles.css` after Tailwind and Fumadocs: Geist and Geist Mono, the tokens, every built-in theme (generated CSS) and the Tailwind bridge. Theme variables are unprefixed (`--element-hover`, written `bg-element-hover`). The type and control scales are px, desktop's; the docs' content components are a step up from the chrome for reading.
- `src/styles/docs.css` is the only bridge. It maps every Fumadocs `--color-fd-*` onto a design role, holds the base layer the package leaves to each app (border colour, focus ring, selection, hidden scrollbars, reduced motion), sets the reading scale (prose at 16px via `--tw-prose-size`) and draws the frame. `src/styles/mdx.css` holds the content components' CSS.
- `<html>` carries `data-theme="atlas"` (static, in `src/app/layout.tsx`) and next-themes writes the appearance to **both** `class` and `data-appearance`: the package's themes key off the `data-theme` + `data-appearance` pair, Fumadocs' Shiki and `dark:` off `.dark`.
- The shell is Fumadocs' `DocsLayout` with package components in its **slots** (`src/components/shell/`): `DocsFrame` (container; owns the full-bleed grid template, with the text column and TOC centred together in the page panel), `DocsHeader` (the brand bar below md, the sticky top bar with breadcrumb and page actions from md; a page fills the actions with `<TopBarActions>`), `DocsSidebar` (built from `fumadocs-ui/components/sidebar/base` parts, so tree, collapse, drawer and auto-scroll stay Fumadocs'), and `PageFooter`. Restyle through a slot before reaching for `@fumadocs/cli` to eject.
- Primitives (button, icon button, icon, badge, kbd, popover, tooltip, scroll fade, the interface-scale control) come from `@tryatlas/design`. Use them rather than Fumadocs' own `buttonVariants`. Its components are client modules, which has two consequences in a server component: call `buttonVariants()` and friends only from a client module, and import a package component through `src/components/design-client.ts` rather than the package root, or the whole barrel ships to every page.
- The interface scale is CSS `zoom` on `<html>` (`src/lib/ui-scale.tsx`), since the package's scales are px.
- The window stays the scroll container (unlike the app shell's fixed panels) so anchors, TOC scroll-spy and find-in-page work.

## Content

`content/docs/` is the published tree. `title` is the only required frontmatter field, but write a `description` on every page too: it renders as the page subtitle and feeds the OG image. `icon` is optional.

**`status` marks a page whose feature is not in Atlas yet**: `status: in-progress` or `status: roadmapped` (the schema in `src/lib/source.ts` also accepts `shipped`, the default, which is never written). A non-shipped page gets a badge beside its title, a callout above its body pointing at the roadmap, a quieter sidebar row, and a status line in its markdown representation; all of it comes from `src/lib/status.ts`. When the feature ships, delete the line. `community/roadmap.mdx` is the public list of shipped, in-progress and roadmapped work, and `community/changelog.mdx` gets a section per release.

`content/private/roadmap.mdx` predates the public roadmap. It is outside `content/docs/`, so it is never built or served, and it is stale (it calls the team timeline unbuilt). Treat `community/roadmap.mdx` as the source of truth.

A stub awaiting its content carries an MDX comment `{/* TODO(phase-2): … */}` saying what belongs there. `rg 'TODO\(phase-2\)' content` lists them.

**Sidebar order is driven by `meta.json`, and `pages` is an allowlist.** Fumadocs sorts a folder alphabetically by default, but once a `meta.json` defines `pages`, only the listed items render. A page you add and forget to list simply will not appear.

The root `content/docs/meta.json` uses the full syntax: `---Section Name---` inserts a separator label and `...folder` splices in that folder's own ordered pages. Every section is a folder with its own `meta.json`, in this order: Get Started (`getting-started/`), Team (`team/`), Projects (`projects/`), Agents, Source Control, Context, Product, CLI, Themes, Contributing, Community. `[Discord](https://...)` adds an external link (see `community/meta.json`). Two escape hatches this repo does not use yet: a bare `...` appends everything not explicitly listed, and `!name` excludes an item.

**Moving or renaming a page needs a redirect** in `next.config.mjs`, or its old URL 404s for everyone who linked it. Cover the `.md` form too (see the team-era rules there): `src/proxy.ts` rewrites `/docs/x.md` to the markdown route, which only exists at the new path. Then rewrite internal links: `rg '/docs/<old-path>' content src`.

Available MDX components come from `src/components/mdx.tsx`: Fumadocs' default set with the design-package-styled overrides layered on top, plus these site components:

- `<Screenshot src srcDark? alt caption? width? height? />`: an app screenshot in a raised frame. Leave `src` out for a dashed placeholder until the shot exists.
- `<Video youtube? src? poster? title caption? />`: a YouTube id (loads the player only on click, via youtube-nocookie) or an MP4; with neither, a "Video coming soon" placeholder.
- `<InstallButtons platforms? compact? />`: download buttons for macOS, Windows and Linux. The release tag and file names live in `src/lib/downloads.ts`, the one place to bump when a release ships (the landing page and credits site hard-code the same release).
- `<RoadmapList status>` holding `<RoadmapItem title href? status? meta?>description</RoadmapItem>`: the roadmap page's grouped lists. Keep the group heading a markdown `##` so it reaches the TOC.
- `<StatusBadge status />`: the status chip, for inline use.

Internal links are written as absolute site paths such as `/docs/getting-started/concepts#session`; `createRelativeLink` also allows relative file paths.

### Screenshots

Screenshots live in `public/screenshots/`, one folder per section, named `<page>-<what it shows>.webp`: `public/screenshots/team/web-app-timeline.webp`, referenced as `src="/screenshots/team/web-app-timeline.webp"`. New shots are WebP: convert a capture with the `sharp` already in `node_modules` (`sharp(in).webp({ quality: 80, effort: 6 })`); older PNGs stay until retaken. Take them from the real app (or `bun run dev` in the atlas repo, its browser mock), at 2x, cropped to the part of the window the text is about. When the shot differs by appearance, save both with `-light` and `-dark` suffixes and pass them as `src` and `srcDark`. Always write `alt` for a reader who cannot see the image.

## Writing conventions

These are house rules for docs prose, and they have been corrected before:

- **No em dashes.** Use a period, colon, comma, parentheses, or a conjunction.
- **No walls of text.** Most paragraphs are one or two sentences.
- **Domain terms stay lowercase in prose**: checkpoint, session, timeline, project. Capitalize only in a heading or a link whose text mirrors one.
- **Every page describes what Atlas does today, unless its `status` says otherwise.** Unshipped work lives on a page marked `status: roadmapped` or `in-progress` and on `community/roadmap.mdx`, never as a sentence inside a shipped page. No dates for unshipped work.
- **Strategy stays out of the docs.** No competitor names, no positioning arguments, no funding. The product vision (the agentic software factory) is public and belongs on the roadmap page only.

Verify product claims against the actual Atlas app source at `~/Developer/work/atlas-work/atlas` (Tauri: `src-tauri/` and `crates/` are Rust, `src/features/*` is the frontend). Do not trust that repo's `ARCHITECTURE.md`, it is stale.

## Agent skills

### Issue tracker

Issues are tracked in the Atlas Linear workspace through the `linear-atlas` MCP. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the default five-label vocabulary. See `docs/agents/triage-labels.md`.

### Domain docs

This repo uses a single-context domain-doc layout. See `docs/agents/domain.md`.
