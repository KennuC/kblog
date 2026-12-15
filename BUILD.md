# BUILD.md — kblog revamp plan

Revamp Kennu's Quartz v5 pentest blog (https://kennuc.github.io/kblog/) into a portfolio-first site: refined terminal look, HTB Academy methodology writeups, safe vault-to-repo publishing. Decisions come from the user's answers on 2026-12-11; audit, research and answers are in `docs/build-history.md`.
Done: 1, 2, 3, 4, 5, 6, 7, 8. (run-session adds session numbers here; finished write-ups move to docs/build-history.md)

## Key decisions
- **Framework and boundaries:** stay on Quartz v5. Customise only through `quartz.config.yaml`, `quartz.ts`, `quartz/styles/custom.scss`, `quartz/static/` and a new in-repo `kblog/` folder loaded from `quartz.ts`. Every other Quartz core file goes back to upstream `9cf87ff`, so `npx quartz upgrade` stays clean.
- **Audience and look:** portfolio first (recruiters and colleagues). The look is a refined terminal: one calm accent, WCAG AA contrast, monospace accents, and motion only under `prefers-reduced-motion: no-preference`. Dark is the main theme, with a light theme and a toggle.
- **Content source:** the vault folder `C:\Users\Admin\Documents\OffSecDB\Blog` (WSL: `/mnt/c/Users/Admin/Documents/OffSecDB/Blog`) is the source of truth. `npm run sync` copies non-draft pages, plus the images they embed converted to WebP, into a real `content/` folder. That folder is generated and never hand-edited.
- **Writeup policy:** writeups are HTB Academy methodology posts with no question answers, no flags and no HTB scenario text copied word for word. HTB's rules allow full solutions only for Tier 0 and retired content. The validator enforces what a regex can catch.
- **Frontmatter:** writeup frontmatter is defined once in `kblog/schema.ts`; the validator, info card and listings all read it.
- **Navigation and homepage:** the sidebar holds the site title, search, Home/Writeups/About/RSS links and the theme and reader toggles; there is no folder tree. `/writeups` lists posts with skill and tool filters. The homepage has a terminal hero, featured and latest cards, and an About link, but no cert progress bar.
- **Writeup pages:** each has an info card, a Findings & Remediation table with severity badges, real figure captions, a lightbox, and a code label with copy. Claude-written attack chains use Mermaid; existing Canvas PNGs stay unless the user swaps them.
- **Out of scope** (the user declined): comments, analytics, a custom domain, series navigation.
- **Branching:** all work happens on branch `revamp`. `v5` auto-deploys and stays untouched until Session 11 merges into it with the user's go-ahead.

## Constraints (every session)
- Read the agent instructions file (`AGENTS.md`, created in Session 1), then this file's preamble and your session. Do only your session.
- Stay on branch `revamp`. Stage explicit paths only (never `git add -A` or `git add .`). Commit at the end with a descriptive message. Never push; only Session 11 pushes, after the user says go.
- Run Node through Windows: from the repo root in WSL, use `cmd.exe /c "<npm or npx command>"` (`node_modules` holds win32 binaries).
- While `content` is still a link (`test -L content`), never delete, clean or restore through it: it points into the vault.
- The vault is read-only unless your session says otherwise.
  - Before writing to it, back up the files to `/home/wsl/kblog-vault-backup/<date>/` and get the user's OK (obsidian-livesync copies vault edits to their other machines).
  - Never rename vault files (post URLs come from filenames) and never commit in the vault's git.
- Before ticking, `cmd.exe /c "npm run verify"` must pass, plus your session's Acceptance. `verify` is check + build from Session 1; Session 4 adds content validation.

| # | Session | Model | Effort |
|---|---|---|---|
| 1 | Baseline: branch, AGENTS.md, green checks | sonnet | low |
| 2 | Sync pipeline replaces the vault link | sonnet | high |
| 3 | Custom-code architecture: `kblog/` loaded from `quartz.ts` | opus | high |
| 4 | Content schema, validator and post template | sonnet | medium |
| 5 | Rewrite existing posts as methodology writeups | opus | medium |
| 6 | Design system: refined terminal theme with light mode | opus | medium |
| 7 | Navigation sidebar and `/writeups` listing | sonnet | medium |
| 8 | Writeup page: info card, findings table, Mermaid | sonnet | medium |
| 9 | Homepage hero, writeup cards and About/CV page | sonnet | medium |
| 10 | Polish: SEO, social cards, accessibility, performance | sonnet | medium |
| 11 | CI, docs and launch | sonnet | medium |

---

### Session 9: Homepage hero, writeup cards and About/CV page
- **Goal:** Replace the hand-written homepage with one driven by data (terminal hero, featured and latest writeups), and add an About/CV page.
- **Inputs:** vault `/mnt/c/Users/Admin/Documents/OffSecDB/Blog/index.md`, `quartz.config.yaml` (`pageTitle`, footer links), `kblog/components/` (including the card from Session 7), `kblog/schema.ts`, `quartz/styles/custom.scss`
- **Tasks:**
  - [ ] Ask the user to confirm the site title, role line and current focus: the homepage says CPTS, but the vault notes say BSCP.
  - [ ] Create `kblog/components/Hero.tsx` (index only): a `whoami`-style terminal block built from `index.md` frontmatter (`role`, `focus`), a one-line intro, and links to Writeups, About, GitHub and LinkedIn.
  - [ ] Show featured (`featured: true`, up to 3) and latest (5) writeups using the Session 7 card, with no hard-coded links.
  - [ ] Vault edits (back up first, get the user's OK):
    - shrink `index.md` to frontmatter and an intro paragraph;
    - draft `about.md` from the user's answers: background, role, certs, skills, contact, and an optional CV PDF in `Blog/assets/`.
  - [ ] Hide breadcrumbs, the TOC and the duplicate article title on the homepage.
- **Acceptance:**
  - `npm run verify` passes.
  - A temporary post in `content/Writeups/` shows under "Latest" with no homepage edit (delete it afterwards).
  - The homepage HTML has no inline `style=`.
  - About renders and is linked from both the nav and the hero.
- **Difficulty:** medium — reuses existing components; needs a little copywriting with the user.
- **Model:** sonnet · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 10: Polish: SEO, social cards, accessibility, performance
- **Goal:** Make the site look credible when shared, and fast and accessible for every visitor.
- **Inputs:** `quartz.config.yaml` (og-image, content-index, favicon, cname), `quartz/static/icon.png`, `quartz/static/og-image.png`, `kblog/`, `quartz/styles/custom.scss`, `public/` after a build
- **Tasks:**
  - [ ] Theme the `og-image` social cards (title, module, description, site name). Check the `og:` and `twitter:` meta on a writeup and on the homepage.
  - [ ] Take meta descriptions from `description`. The sitemap and RSS should contain only published pages (`public/sitemap.xml`, `public/index.xml`).
  - [ ] Redo the favicon and default OG image in the new accent, and add a terminal-style 404 page.
  - [ ] Disable the `cname` plugin: it writes `kennuc.github.io`, which is meaningless on github.io.
  - [ ] Run axe or Lighthouse on home, `/writeups`, a writeup and About in both themes, and fix serious issues (focus rings, landmarks, alt text). Add explicit image `width`/`height` to prevent layout shift, and make sure no font requests block rendering.
  - [ ] Record the Lighthouse scores in Decisions.
- **Acceptance:**
  - `npm run verify` passes.
  - Mobile Lighthouse scores ≥ 95 for performance, accessibility, best practices and SEO on the home page and a writeup.
  - A writeup has its own OG image, and there is no `public/CNAME`.
- **Difficulty:** medium — many small checks; running Lighthouse from WSL may need Windows Chrome.
- **Model:** sonnet · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 11: CI, docs and launch
- **Goal:** Harden the deploy workflow, document the new workflow, and launch `revamp` to the live site once the user says go.
- **Inputs:** `.github/workflows/deploy.yml`, `.github/workflows/ci.yaml`, `.github/dependabot.yml`, `.node-version`, `package.json`, `README.md`, `AGENTS.md`, `publish.bat`, `serve.bat`, `quartz.lock.json`
- **Tasks:**
  - [ ] Update `deploy.yml`:
    - take the Node version from `.node-version`;
    - cache npm and `.quartz/plugins`, as upstream `ci.yaml` does;
    - run `npm run check` and the validator before `quartz build`;
    - add the local-plugin link step if Session 3 used that fallback.
  - [ ] Ask the user whether to keep Dependabot, limited to GitHub Actions (Quartz updates come via `npx quartz upgrade`), or remove it. Leave the guarded upstream workflows alone.
  - [ ] Write `README.md`: what the site is, `npm run dev`, `npm run publish`, how to write a post (template, frontmatter, HTB rules), and how to upgrade Quartz. Bring `AGENTS.md` up to date.
  - [ ] CI rehearsal: clean clone → `npm ci` → `npx quartz plugin install` → `npm run verify`.
  - [ ] Launch, only after the user says go: merge `revamp` into `v5`, push, and watch the Pages deploy. Then check home, `/writeups`, a post, About, RSS, 404 and both themes on the live site.
- **Acceptance:**
  - The clean-clone build passes.
  - After launch, the deploy is green and https://kennuc.github.io/kblog/ serves the new site.
  - Old post URLs (`/writeups/htb-academy-…`) still resolve.
- **Difficulty:** medium — routine CI work; the launch is outward-facing and needs the user's go-ahead.
- **Model:** sonnet · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

## Decisions and changes
- **Session 1 (2026-12-11):** branch `revamp`; added `AGENTS.md` and `npm run verify`; typed the callbacks in `quartz.ts` and the images in `lightbox.inline.ts`; Prettier-formatted `deploy.yml`, `quartz.ts`, `custom.scss`, `README.md`. `verify` passes (6 content files).
- **Session 2 (2026-12-11):** `content/` is now a real folder generated by `scripts/sync-content.mjs` (exports `syncContent({root, vault, cache})`; vault from `KBLOG_VAULT`); also `scripts/dev.mjs`, `scripts/publish.mjs`, tests in `scripts/sync-content.test.mjs`. The `sync`/`dev`/`publish` scripts in `package.json` must survive Session 3's upstream restore.
  - Sync skips dot entries, `private/`, `templates/` and links; any `draft` value other than false/empty is a draft; it writes nothing on any error; images become lossless WebP; pages are written with LF.
  - Only body embeds (`![[x]]`, `![](x)`) are copied. Frontmatter image fields (cover, socialImage) are not: a session that adds one must extend the sync. Local `<img>` tags fail the sync.
  - `publish` commits only `content/`. The live site gets no new posts until Session 11 merges into `v5` (`v5` no longer has a vault link on this machine).
  - Local builds warn "couldn't find git repository" (repo folder ownership), so local modified dates come from the filesystem.
- **Session 3 (2026-12-11):** custom code lives in `kblog/`, wired by `applyKblog(config)` (`kblog/index.ts`) from `quartz.ts`. Core is back at upstream (`git diff 9cf87ff -- quartz ':!quartz/styles/custom.scss'` is empty).
  - Spike result: overrides passed to `loadQuartzLayout()` in `quartz.ts` never reach the build (the page dispatcher is built inside `loadQuartzConfig()` from its own layout call; the `layout` export is unused). No local plugin either, so Session 11 needs no CI link step. Instead `KblogResources` (`kblog/emitters/site-resources.ts`) is an emitter that writes nothing and lists components in `getQuartzComponents()`; their `css`/`afterDOMLoaded` ship on every page. Add future site-wide scripts there; a component that renders visible markup still needs a layout slot.
  - `kblog/components/SiteScripts.tsx` ships `scripts/lightbox.inline.ts` and `scripts/code-label.inline.ts` (both run on Quartz `nav`; code label also on `render`) and `styles/site-scripts.scss`. Component CSS sits in `@layer quartz-base`, so `custom.scss` overrides it.
  - Lightbox: article images not inside links get `role="button"`, `tabindex=0`; dialog with a close button, Esc/click close, Tab trapped, focus returns, closes on `prenav`. Code label is a `<button class="code-lang-label">` that copies; the syntax-highlighting plugin's button is off (`clipboard: false` in `quartz.config.yaml`); mermaid blocks are skipped.
  - Transformers appended after the yaml plugins: `FigureCaptions` (image(s) + italic-only line, same or next paragraph, splits surrounding text into its own `<p>`; fills empty alt; tests in `kblog/transformers/figure-captions.test.ts`, run by `npm run test`) and `ImageLoading` (first image `fetchpriority=high`, rest `loading=lazy`, all `decoding=async`). Global `em { display: block }` is gone.
  - Popover sidebar filter is gone with the core restore: sidebar links show popovers again until Session 7 adds `data-no-popover="true"`. Uncaptioned images (post banners, a few screenshots) still have empty alt: Session 5 content.
- **Session 4 (2026-12-15):** `kblog/schema.ts` is the one frontmatter definition (`pageFields`, `writeupFields`, `isWriteup(rel)`, types `WriteupFrontmatter`/`PageFrontmatter`); pages under `Writeups/` (not its `index.md`) need all writeup fields, others only `title`. `scripts/validate-content.ts` (`validatePage`, `validateDir`; `npm run validate [dir]`, default `content/`) also checks `HTB{`, `TODO(`, and `Question N` headings or whole-bold lines (outside code fences). It reports `file:line: message`; `verify` runs it between check and build; `syncContent` runs it on every non-draft page and aborts on any error.
  - `difficulty` allows `Fundamental` as well as Easy/Medium/Hard, because HTB labels Getting Started that way. `tier` is `0`, `I`, `II`, `III` or `IV` (a bare YAML `0` is accepted). Unknown frontmatter keys are ignored.
  - `sync`, `dev` and `publish` now run under `tsx` (they import the `.ts` validator); `tsconfig.json` includes `scripts/**/*.ts`. Tests: `scripts/validate-content.test.ts`, fixtures in `scripts/fixtures/Writeups/`.
  - Vault edits (backups in `/home/wsl/kblog-vault-backup/2026-12-11/`): new `98 Templates/2 Blog.md`; frontmatter on the 4 posts. Footprinting, Vulnerability Assessment and Web Information Gathering are `draft: true` until Session 5, so `content/` holds only `index.md` and Getting Started. `index.md` still links to the Footprinting writeup, which is dead on `revamp` until then. Shells & Payloads was already a draft stub.
- **Session 5 (2026-12-15):** the 4 writeups are rewritten to the template and published (`draft: false`); the vault backup from before the rewrite is in `/home/wsl/kblog-vault-backup/2026-12-15/`. `content/` now holds 5 pages, the validator passes, and no page contains `HTB{`. The `index.md` link to Footprinting works again.
  - Policy applied: no Q&A structure and no copied scenario text; for paid-tier modules, answers are dropped from the text and blurred in screenshots. Web Information Gathering uses new pixelated copies `assets/Pasted image <n>-redacted.png` (the originals stay in the vault but are no longer embedded). Vulnerability Assessment is Tier 0 (the user confirmed), so its scanner findings stay unredacted. Footprinting keeps intermediate credentials, but its final answers are blurred.
  - Attack chains: Mermaid for Vulnerability Assessment and Web Information Gathering; Canvas PNGs, now captioned, for Footprinting (3) and Getting Started. Findings tables use the severities Critical/High/Medium/Low/Info; Session 8's badges must cover these 5.
  - Heading depth: Walkthrough is H2, phases are H3, and steps are H4 (Getting Started goes down to H6). Vulnerability Assessment and Web Information Gathering have no Issues section (the user wrote none). Footprinting adds a `## Key Learnings` section after Issues.
- **Session 6 (2026-12-15):** palette rebuilt in `quartz.config.yaml` (distinct light/dark; accent `secondary` dark `#5ccf9b` / light `#1d7550`). Extra tokens live in the token block at the top of `quartz/styles/custom.scss` (`--kb-surface`, `--kb-surface-2`, `--kb-info|warn|danger|success`, `--kb-shadow`, `--kb-overlay`, `--kb-selection`, type scale `--kb-h1…`, `--kb-measure: 70ch`); no colour literal appears below it or in `kblog/components/styles/`. New styles must use these vars, and Session 8's severity badges should map Critical/High→`--kb-danger`, Medium→`--kb-warn`, Low→`--kb-info`, Info→`--gray`.
  - Contrast (text on `light` / on `--kb-surface`): dark: body 13.2/12.2, headings 16.6/15.3, muted `gray` 6.9/6.4, accent 9.7/9.0, hover 12.8/11.8, info 8.8/8.1, warn 9.7/8.9, danger 7.5/6.9, success 9.8/9.0. Light: body 13.1/12.2, headings 17.5/16.3, muted 5.8/5.4, accent 5.5/5.1, hover 8.5/7.9, info 5.6/5.2, warn 5.7/5.3, danger 5.7/5.3, success 4.9/4.6.
  - `darkmode` plugin on (toolbar, left); it defaults to dark unless the OS prefers light. Syntax highlighting is `github-light-default`/`github-dark-default`. Mermaid reads the palette vars and re-renders on theme change: checked in both themes.
  - Fonts self-hosted: `theme.fontOrigin: local`, woff2 (latin, variable) + OFL licences in `quartz/static/fonts/`, `@font-face` in `custom.scss` (JetBrains Mono for headings/code, Source Sans 3 for body). The `fonts` plugin is disabled: it loaded a second Google Fonts sheet and forced Schibsted Grotesk headings. No request goes to Google Fonts now.
  - The one effect is the homepage `.cursor.blink`, only under `prefers-reduced-motion: no-preference`; a global reduced-motion rule zeroes animations and transitions. Homepage remnants (`.terminal-intro`, `.badge`, `.progress-track`, `a.featured-writeup`) are restyled minimally and an `article span[style*="color"]` override fixes index.md's inline `#8a8a8a` (fails AA on light): Session 9 should drop both when it rewrites the homepage.
  - Sidebar links lose the internal-link tint and TOC links lose Quartz's opacity dimming (contrast). Screenshot tooling: a CDP script (Windows `node`, Chrome headless, emulated colour scheme/motion) was used; pages land mid-scroll on load in headless Chrome, also on the pre-session build (not caused by this theme).
- **Session 7 (2026-12-15):** `applyKblog` is now async (`quartz.ts` awaits it) and calls `applyKblogLayout` (`kblog/layout.tsx`): it builds a second layout with `loadQuartzLayout()`, inserts `NavLinks` into every non-empty `left` just before the toolbar group, and swaps the `PageTypeDispatcher` in `config.plugins.emitters` for one using that layout. Add future layout slots there. `quartz.ts` keeps `export const layout` only because core's config-loader fallback imports it.
  - Virtual pages (`writeups/index`, `tags/*`) render with the body of the plugin that generated them, so `FolderPage`/`TagPage` bodies are wrapped (`listBody`): `writeups/index` and tag pages show `WriteupList`; `tags/index` keeps the original body. Slugs are lowercase (`writeups/…`, `about`): compare lowercase.
  - Config: `explorer`, `recent-notes` and `backlinks` disabled; search is out of the toolbar group (toolbar is now theme + reader toggles); breadcrumb root is "Home" (`Home / Writeups / <post>`). The mobile-only `spacer` stays. Right sidebar is TOC only.
  - `NavLinks` (Home, Writeups, About, RSS; `data-no-popover`, RSS also `data-router-ignore`, `aria-current` on the active item) collapses behind a Menu button below 800px only once its script ran (no-JS keeps the links visible). The About link is dead until Session 9 creates `About.md` (slug `about`).
  - `WriteupList` cards come from `schema.isWriteup(relativePath)`, newest `date` first; skill and tool chips are buttons (`aria-pressed`, AND across selected, count + clear + empty message), hidden until JS runs; they rebind on `nav`. Tag pages hide chips when only one writeup matches. Component CSS is layered, so link colours for `.kb-nav` and `.writeup-list` live in `custom.scss` (the unlayered global `a` rule wins otherwise). Inline scripts share one global scope under `tsc`: give each top-level function a unique name.
  - Checked in headless Chrome: 4 cards; filter by skill, plus tool (0 and empty message), clear; filtering still works after SPA away and back with one toggle per click; mobile menu opens; tag page lists its writeup.
- **Session 8 (2026-12-15):** `kblog/components/WriteupCard.tsx` (info card: module, tier, difficulty, completed date, reading time, skills as tag links, tools; renders only when `isWriteup(relativePath)`) is appended to every non-empty `beforeBody` in `applyKblogLayout`; its CSS is `styles/writeup-card.scss`. Reading time is words/200, computed in the card.
  - `kblog/conditions.ts` registers the `not-writeup` condition at import (before `loadQuartzConfig()`); `content-meta` in `quartz.config.yaml` uses it, so writeups lose the generic date/reading line. `note-properties` now has `hidePropertiesView: true` (its Properties block rendered inside the body; the card replaces it; no other page showed it). TOC has `minEntries: 2` (shown from 3 headings up; all 4 writeups still show it).
  - `kblog/transformers/severity.ts` (`Severity`, test `severity.test.ts`): td cells that hold only Critical/High/Medium/Low/Info under a "Findings & Remediation" heading become `<span class="severity severity-<level>">`. Badge CSS is in `custom.scss`: text is always `--dark` on `--kb-surface-2`; the level shows as a dot and border (Critical/High `--kb-danger`, Medium `--kb-warn`, Low `--kb-info`, Info `--gray`; Critical has a 2px uppercase border), so contrast does not depend on the tokens.
  - Tables: `.table-container` already scrolls; `custom.scss` adds `min-width: 40rem` for tables under 800px and nowrap on the first column. Mermaid: `pre:has(> code.mermaid)` scrolls and its svg has `min-width: 34rem`; the plugin's own theme mapping from Session 6 is unchanged. Card skill chips override the global `.tag-link` tint (it fell under 4.5:1 in light).
  - Checked: `verify` and `test` pass (128 tests); all 4 writeups have a 7-row card, no content-meta, no Properties block, and badges in every findings table (8, 4, 5, 6); headless Chrome screenshots in dark and light looked right (card, badges, Mermaid). axe/Lighthouse were not run (not installed here); contrast follows the Session 6 token numbers.
