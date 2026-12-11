# BUILD.md — kblog revamp plan

Revamp Kennu's Quartz v5 pentest blog (https://kennuc.github.io/kblog/) into a portfolio-first site: refined terminal look, HTB Academy methodology writeups, safe vault-to-repo publishing. Decisions come from the user's answers on 2026-12-11; audit, research and answers are in `docs/build-history.md`.
Done: 1. (run-session adds session numbers here; finished write-ups move to docs/build-history.md)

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

### Session 2: Sync pipeline replaces the vault link
- **Goal:** Replace the `content` link with a generated folder. A sync script copies only published pages and the images they embed (as WebP), and the user gets one-command `dev` and `publish` flows.
- **Inputs:** `publish.bat`, `serve.bat`, `package.json`, `.gitignore`, `.prettierignore`, `quartz.config.yaml` (`ignorePatterns`), vault `/mnt/c/Users/Admin/Documents/OffSecDB/Blog/`
- **Tasks:**
  - [ ] Write `scripts/sync-content.mjs` for Windows Node (`sharp` and `chokidar` are already dependencies):
    - Read the vault path from `KBLOG_VAULT`, defaulting to `C:\Users\Admin\Documents\OffSecDB\Blog`.
    - Copy every `.md` without `draft: true`.
    - Copy only the images those pages embed (`![[x]]`, `![](x)`), converted to WebP, and rewrite the embeds to match.
    - Remove stale files inside `content/` only.
    - Print added, updated and removed files; fail on missing images.
  - [ ] Guards: abort if `content` is a symlink or junction, or resolves outside the repo; never write to the vault. Pick a WebP quality that keeps terminal text crisp.
  - [ ] Remove the link itself (`unlink content` in WSL; never `rm -r`), then run the sync. Prove the vault is unchanged by comparing its file list and mtimes before and after.
  - [ ] Add npm scripts:
    - `sync`;
    - `dev`: sync in watch mode plus `quartz build --serve`;
    - `publish`: sync → verify → commit with a message listing changed posts → push the current branch after a y/N prompt.

    Make `serve.bat` and `publish.bat` one-line wrappers around these, and add `content` to `.prettierignore`.
- **Acceptance:**
  - A second `cmd.exe /c "npm run sync"` reports no changes.
  - `content/` has no drafts (no `Shells-&-Payloads`) and no `.png`.
  - After a build, every `<img src>` in `public/**/*.html` exists.
  - The vault is unchanged and `npm run verify` passes.
- **Difficulty:** medium — plain file I/O, but deletion logic next to the user's vault must be airtight.
- **Model:** sonnet · **Effort:** high · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 3: Custom-code architecture: `kblog/` loaded from `quartz.ts`
- **Goal:** Move every customisation out of Quartz core into an in-repo `kblog/` folder loaded from `quartz.ts`, and fix the caption and script hacks along the way.
- **Inputs:** `quartz.ts`, `quartz/plugins/loader/config-loader.ts` (`loadQuartzConfig`, `loadQuartzLayout`), `quartz/plugins/emitters/componentResources.ts`, `quartz/components/scripts/lightbox.inline.ts`, `quartz/components/scripts/code-language.inline.ts`, `quartz/components/scripts/popover.inline.ts`, `quartz/styles/custom.scss`, `tsconfig.json`, `docs/layout.md`, `docs/advanced/creating components.md`
- **Tasks:**
  - [ ] Spike: add an invisible `kblog/components/SiteScripts.tsx` through `loadQuartzLayout` overrides and confirm its `css` and `afterDOMLoaded` ship in the build.
    - If they don't, fall back to a local plugin (`npx quartz plugin add ./kblog`). `quartz.lock.json` then stores an absolute path, so note the CI link step Session 11 will need.
    - Log the choice in Decisions.
  - [ ] Port the lightbox and the code label/copy into `kblog/`:
    - run them on Quartz's `nav` event instead of body-wide MutationObservers;
    - make the lightbox keyboard-accessible (focusable trigger, Esc closes, focus returns);
    - keep one copy control per code block.
  - [ ] Add `kblog/transformers/figure-captions.ts`, a rehype transformer appended to `config.plugins.transformers` in `quartz.ts`. An image followed by an italic-only line becomes `<figure>` + `<figcaption>`, and the caption fills an empty `alt`. Delete the global `em { display: block }` rule.
  - [ ] Restore core with `git checkout 9cf87ff -- quartz/plugins/emitters/componentResources.ts quartz/components/scripts/popover.inline.ts`, and delete the two added scripts. Sidebar links get `data-no-popover="true"` in Session 7.
  - [ ] Add `kblog/**` to `tsconfig.json`.
- **Acceptance:**
  - `npm run verify` passes.
  - `git diff 9cf87ff -- quartz ':!quartz/styles/custom.scss'` is empty.
  - Built writeup HTML has `<figcaption>` for captioned screenshots.
  - Lightbox and copy still work after SPA navigation (check in a browser, or ask the user).
- **Difficulty:** hard — Quartz v5's loader internals are new and thinly documented, and the fallback changes CI.
- **Model:** opus · **Effort:** high · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 4: Content schema, validator and post template
- **Goal:** Define writeup frontmatter once, enforce it and the HTB methodology rules both at sync time and in `verify`, and give the user a matching Obsidian template.
- **Inputs:** `kblog/` (from Session 3), `scripts/sync-content.mjs`, `package.json`, vault `/mnt/c/Users/Admin/Documents/OffSecDB/Blog/Writeups/*.md`, vault `/mnt/c/Users/Admin/Documents/OffSecDB/98 Templates/2 Blog.md`
- **Tasks:**
  - [ ] Create `kblog/schema.ts` with these fields and export their TS types (pages outside `Writeups/` need only `title`):
    - `title`, `date`;
    - `description`: one line, for cards and SEO;
    - `module`, `tier` (0–IV), `difficulty` (Easy/Medium/Hard);
    - `tags`: skills, in kebab-case;
    - `tools`, `featured`, `draft`.
  - [ ] Create `scripts/validate-content.ts`, run with `tsx`:
    - schema errors;
    - policy errors for `HTB{`, for headings or bold lines matching `Question \d+`, and for leftover `TODO(` markers;
    - every error reported as file:line.

    Sync refuses to publish invalid posts, and `verify` also validates `content/`.
  - [ ] Template: show the user first, then write `2 Blog.md` once they agree. It contains:
    - frontmatter;
    - a placeholder callout ($RHOST/$LHOST);
    - sections: TL;DR, Scope & objective, Attack chain (Mermaid flowchart), Walkthrough by phase, Findings & Remediation table (Severity | Finding | Impact | Recommendation), Issues & How I Solved Them.
  - [ ] Vault edit (back up first, get the user's OK): add frontmatter to the 4 posts. Set Footprinting, Vulnerability Assessment and Web Information Gathering to `draft: true` until Session 5 rewrites them, then re-run the sync.
  - [ ] Put fixtures in `scripts/fixtures/`: one valid post, and one that breaks each rule.
- **Acceptance:**
  - The validator passes the valid fixture and fails the bad one, with file:line for each rule.
  - `npm run verify` passes.
  - The backups exist and the template is in the vault.
- **Difficulty:** medium — the rules are clear; the care goes into vault edits and keeping the validator strict but not noisy.
- **Model:** sonnet · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 5: Rewrite existing posts as methodology writeups
- **Goal:** Turn Footprinting, Vulnerability Assessment and Web Information Gathering into portfolio-grade methodology writeups that the user approves, and move Getting Started onto the new template.
- **Inputs:** vault `/mnt/c/Users/Admin/Documents/OffSecDB/Blog/Writeups/` (`HTB-Academy-Footprinting.md`, `HTB-Academy-Vulnerability-Assessment.md`, `HTB-Academy-Web-Information-Gathering.md`, `HTB-Academy-Getting-Started.md`), vault `/mnt/c/Users/Admin/Documents/OffSecDB/98 Templates/2 Blog.md`, `kblog/schema.ts`, `scripts/validate-content.ts`, backups in `/home/wsl/kblog-vault-backup/`
- **Tasks:**
  - [ ] For each of the 3 posts:
    - drop question answers, flags and copied HTB scenario text, and sum up the objective in a line or two instead;
    - restructure the post into the template sections;
    - keep the user's commands, screenshots and captions;
    - draft the Findings & Remediation table only from what the post shows.
  - [ ] Attack chains: write them in Mermaid where a post has no Canvas diagram. Where one exists (Footprinting, Getting Started), keep the PNG unless the user prefers Mermaid.
  - [ ] Keep the user's voice and spelling, and don't invent steps or results. Mark gaps as `TODO(kennu)`; the validator blocks publishing until they are resolved.
  - [ ] Show each rewrite as a diff against its backup. Write it to the vault only after the user approves, then set `draft: false`.
  - [ ] Getting Started (Tier 0): apply the template headings and add a findings table; keep the content.
  - [ ] Run the sync and the validator.
- **Acceptance:** the validator passes all 4 posts; `grep -rn "HTB{" content/` returns nothing; the user has approved every rewrite; `npm run verify` passes.
- **Difficulty:** medium — this is writing and policy judgement (what counts as an answer, keeping the voice) more than code.
- **Model:** opus · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 6: Design system: refined terminal theme with light mode
- **Goal:** Rebuild the theme from scratch as token-based refined-terminal styling with a real light theme and a toggle, comfortable for long technical posts.
- **Inputs:** `quartz/styles/custom.scss`, `quartz/styles/variables.scss`, `quartz/styles/base.scss`, `quartz.config.yaml` (`theme`, `darkmode`, `syntax-highlighting`), `docs/features/darkmode.md`, `docs/configuration.md` (fonts), built pages in `public/`
- **Tasks:**
  - [ ] Palette in `quartz.config.yaml`:
    - distinct `lightMode` and `darkMode` palettes;
    - one calm green-family accent instead of neon `#39ff14`;
    - semantic info/warn/danger/success colours as CSS custom properties;
    - every text/background pair at least 4.5:1, with the ratios listed in Decisions.
  - [ ] Enable the `darkmode` plugin, with the toggle in the sidebar toolbar. Pick a light/dark syntax-highlighting pair instead of dracula for both. Check Mermaid in both themes.
  - [ ] Rewrite `custom.scss` around the tokens, with no hex values outside the token block. Cover: type scale, ~70ch line length, headings, links, inline and fenced code, callouts, tables, figures, blockquotes, search and footer. `strong` stops being neon.
  - [ ] Keep the terminal identity small: a prompt-style site title, monospace labels and at most one subtle effect. Remove the grid background, scanlines and title cursor, and gate any animation behind `prefers-reduced-motion: no-preference`.
  - [ ] Delete dead selectors (`.terminal-window*`, `.writeup-grid`, `.writeup-type`, `.writeup-desc`, `.hr-ascii`). Self-host fonts via `theme.fontOrigin`. The old homepage may look rough until Session 9.
- **Acceptance:**
  - `npm run verify` passes.
  - Hex colours appear only in the token block.
  - Home, a writeup, a tag page and search look right in both themes (screenshots, or the user checks).
  - Nothing animates with reduced motion on.
- **Difficulty:** medium — open-ended visual design where contrast and token discipline need care.
- **Model:** opus · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 7: Navigation sidebar and `/writeups` listing
- **Goal:** Replace the folder-tree sidebar with portfolio navigation, and add a writeups index that can be filtered.
- **Inputs:** `quartz.config.yaml` (explorer, recent-notes, search, page-title, darkmode, reader-mode, breadcrumbs, backlinks, folder-page, tag-page, `layout`), `quartz.ts`, `kblog/components/`, `kblog/schema.ts`, `quartz/styles/custom.scss`, `docs/layout.md`
- **Tasks:**
  - [ ] Create `kblog/components/NavLinks.tsx` with Home, Writeups, About and RSS (`index.xml`), an active state, and `data-no-popover="true"` on each link.
    - Left sidebar order: title, search, nav, theme and reader toggles.
    - Disable `explorer` and `recent-notes`, and remove their `quartz.ts` overrides.
  - [ ] Create `kblog/components/WriteupList.tsx` to replace the default listing on the `writeups` folder page:
    - one card per published writeup (title, date, module, difficulty, description, skills), newest first;
    - client-side skill and tool filter chips that re-initialise on Quartz's `nav` event;
    - without JS, all cards show.
  - [ ] Reuse the same card on tag pages, and simplify breadcrumbs to `Home / Writeups / <post>`. The right sidebar shows the TOC only; drop backlinks, which would mostly read "No backlinks found".
  - [ ] On mobile, the sidebar collapses to a menu with the same links.
- **Acceptance:**
  - `npm run verify` passes.
  - `/writeups` lists every published post.
  - Filtering by a skill shows only matching cards, including after navigating away and back.
  - There is no folder tree anywhere, and keyboard-only navigation works.
- **Difficulty:** medium — standard components, but Quartz layout overrides and the SPA lifecycle need care.
- **Model:** sonnet · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

### Session 8: Writeup page: info card, findings table, Mermaid
- **Goal:** Make each writeup read like a professional mini-report: an info card built from frontmatter, a styled Findings & Remediation table, and themed Mermaid attack chains.
- **Inputs:** `kblog/schema.ts`, `kblog/components/`, `quartz.ts`, `quartz.config.yaml` (article-title, content-meta, note-properties, tag-list, table-of-contents), `quartz/styles/custom.scss`, `.quartz/plugins/obsidian-flavored-markdown/src/scripts/mermaid.inline.ts`
- **Tasks:**
  - [ ] Create `kblog/components/WriteupCard.tsx` (beforeBody, writeups only) showing module, tier, difficulty, completion date, reading time, skills as tag links, and tools. It replaces `note-properties` and `content-meta` on writeups.
  - [ ] Create `kblog/transformers/severity.ts` (rehype): in tables under a "Findings & Remediation" heading, wrap Critical/High/Medium/Low/Info cells in badge spans. Style it as a report table that scrolls on mobile.
  - [ ] Mermaid: map the design tokens onto diagrams in both themes, via CSS overrides or the plugin's theme variables if it exposes them. Attack-chain flowcharts must stay legible on mobile (scroll rather than squash).
  - [ ] Hide the TOC on posts with fewer than 3 headings.
- **Acceptance:**
  - `npm run verify` passes.
  - Every published writeup shows a complete card, and severity badges render in each findings table.
  - Mermaid is readable in both themes.
  - axe finds no serious issues on a writeup (or Lighthouse accessibility scores ≥ 95).
- **Difficulty:** medium — components and CSS built on the patterns from Sessions 3 and 7.
- **Model:** sonnet · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [ ]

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
