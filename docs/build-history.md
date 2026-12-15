# Build history — kblog revamp

Background for `BUILD.md`. Finished session write-ups are appended below by run-session.

## Planning (2026-12-11)

### Starting point

- Quartz v5.0.0 repo carrying full upstream history (remote `upstream` = jackyzha0/quartz). User commits start 2026-06-25; last upstream commit before them is `9cf87ff`. Branch `v5` auto-deploys to GitHub Pages via `.github/workflows/deploy.yml` → https://kennuc.github.io/kblog/. The repo is public.
- `content` is a link (junction, shown in WSL as a symlink) to the vault folder `C:\Users\Admin\Documents\OffSecDB\Blog`. Windows git (`core.symlinks=false`) commits the files through it. WSL git sees a symlink, so it reports every `content/` file as deleted plus `?? content`: a `git add .` from WSL would remove the site's content from the repo.
- Content: 4 published HTB Academy posts (Getting Started, Footprinting, Vulnerability Assessment, Web Information Gathering), 1 draft (Shells & Payloads), `index.md` homepage, ~100 PNG screenshots (~8 MB; several byte-identical duplicates under different names).
- `publish.bat` = `git add . && git commit -m "update blog" && git push origin v5`. Every commit has the same message, and drafts reach the public repo (the `remove-draft` plugin only hides them from the site). `serve.bat` = `npx quartz build --serve`.
- Node: `node_modules` was installed on Windows (win32 binaries for esbuild, sharp, lightningcss, simple-git). Windows Node v26.3.0 builds fine when called from WSL as `cmd.exe /c "npx quartz build"` (6 files parsed, 164 emitted, ~13 s). WSL Node v22.22.1 cannot load those binaries. The build warns `couldn't find git repository for content` because content lives in the vault's git, not this repo's.

### Audit of the custom layer (built earlier with lower-tier models)

- `npm run check` fails: TS7006 ×2 in `quartz.ts` (untyped override callbacks) and TS2339 ×2 in `quartz/components/scripts/lightbox.inline.ts` (`loading` on `Element`). Prettier flags `deploy.yml`, `quartz.ts`, `custom.scss`, `README.md`.
- Quartz core is modified: `quartz/plugins/emitters/componentResources.ts` injects two new scripts (`lightbox.inline.ts`, `code-language.inline.ts`), and `popover.inline.ts` skips sidebar links. This makes `npx quartz upgrade` conflict-prone.
- Both scripts use body-wide `MutationObserver`s that re-scan the DOM on every mutation. The code-language script deletes Quartz's copy button and turns the language label into the copy control. Lightbox triggers aren't keyboard-accessible.
- `quartz/styles/custom.scss` (876 lines):
  - `em { display: block; text-align: center }` is a caption hack that turns every italic phrase into a centred block.
  - `strong` is neon `#00ff00`, and hex colours are hard-coded throughout.
  - Light and dark palettes are identical, and the darkmode plugin is disabled.
  - The blinking title cursor has no reduced-motion guard.
  - Dead selectors: `.terminal-window*`, `.writeup-grid`, `.writeup-type`, `.writeup-desc`, `.hr-ascii`.
- The homepage is hand-written HTML with inline styles. Its badges, featured posts and "CPTS Progress: 25%" are hard-coded, while the vault's AGENTS.md says the current focus is BSCP.
- Posts have no tags and, except one, no description. Recent Notes `showTags` therefore shows nothing.
- `quartz.ts` overrides (`ExternalPlugin.Explorer/RecentNotes({...})`) are the documented v5 mechanism, not dead code. They only fail typecheck.
- The `cname` plugin writes `public/CNAME` = `kennuc.github.io`. This is meaningless on github.io and harmless with Actions deploys.
- Upstream workflows (`ci.yaml`, `build-preview`, `deploy-preview`, `docker-build-push`) are guarded by `github.repository == 'jackyzha0/quartz'`. `dependabot.yml` is upstream's and has opened branches on this repo.
- `README.md` is empty, and the repo has no agent instructions file.

### Research

- HTB Platform Rules (https://help.hackthebox.com/en/articles/12325897-hack-the-box-platform-rules, dated 2026-06-22): "You are permitted to upload, stream videos, and publish solutions only for HTB Free Academy Courses or specific retired Hack The Box content."
  - Allowed: retired Machines, Sherlocks and Challenges; Starting Point; Tier 0 Academy Modules; five named Mini Pro Labs.
  - "Streaming or publishing solutions for unauthorized Hack The Box content is considered a violation of our ToS."
  - Skills assessments and section questions aren't mentioned separately.
  - Getting Started is Tier 0. The other three posts appear to be paid-tier CPTS modules (not verified module by module). Vulnerability Assessment and Web Information Gathering are built around "Question N" answers, and Footprinting quotes HTB's scenario text word for word.
- Quartz v5 customisation:
  - `quartz.ts` TS overrides are the documented way to pass callback options; recorded options are merged over YAML.
  - `loadQuartzLayout({ defaults, byPageType })` accepts component overrides, and the component-resources emitter collects `css`, `beforeDOMLoaded` and `afterDOMLoaded` from every layout component.
  - `loadQuartzConfig(overrides)` only overrides `configuration`, but transformers can be appended to the returned `config.plugins.transformers`.
- Local plugins (`npx quartz plugin add ./path`) are symlinked into `.quartz/plugins/`, but `quartz.lock.json` stores `resolved` via `path.resolve` (an absolute path), so a clean CI install cannot restore them without an extra step. Hence the plan tries in-repo `kblog/` + `quartz.ts` first.
- The core popover script already honours `data-no-popover="true"`, so the core edit to `popover.inline.ts` is unnecessary.
- The OFM plugin's Mermaid script chooses the `dark` or `base` theme from the `saved-theme` attribute and re-renders on `themechange`.
- Prettier checks everything except `public`, `node_modules` and `.quartz-cache`. Once `content/` is a real folder it must be ignored (user-authored markdown).

### User decisions (2026-12-11)

- Framework: keep Quartz v5.
- Purpose: portfolio first (recruiters, hiring managers, colleagues).
- Look: refined terminal: keep the identity, use a calmer accent, better contrast and fewer effects.
- First-class content: HTB Academy modules.
- HTB rules: methodology posts, with no question answers, flags or verbatim scenario text. Add a template and a validator.
- Publishing: a sync script copies non-draft posts and their embedded images (WebP) into the repo. Drafts never leave the PC, and live preview works via watch mode.
- Writeup page: info card header, Findings & Remediation table, Mermaid attack chains. Attack chains are currently drawn in Obsidian Canvas; Mermaid is fine wherever Claude writes or automates them.
- Homepage: terminal hero, auto-listed writeups, About/CV page. No CPTS progress tracker.
- Existing posts: Claude drafts the rewrites and the user reviews each diff.
- Launch: all work on a `revamp` branch, launched once.
- Navigation: simple nav links instead of the folder tree.
- Extras: light-mode toggle only. No comments, analytics or custom domain.

### Session 1: Baseline: branch, AGENTS.md, green checks
- **Goal:** Start branch `revamp` with passing checks, a single `npm run verify` command, and an `AGENTS.md` that keeps every later session safe.
- **Inputs:** `package.json`, `quartz.ts`, `quartz/components/scripts/lightbox.inline.ts`, `.prettierignore`, `.github/workflows/deploy.yml`, `quartz/styles/custom.scss`, `README.md`, `docs/build-history.md`
- **Tasks:**
  - [x] Run `git switch -c revamp` from `v5`. In WSL, `content` shows as deleted plus untracked because it is a link: leave it alone.
  - [x] Fix the 4 `tsc` errors: type the override callbacks in `quartz.ts`, and use `HTMLImageElement` in `lightbox.inline.ts`.
  - [x] Add `BUILD.md` and `docs/build-history.md` to `.prettierignore`, then run Prettier on the 4 flagged files.
  - [x] Add `"verify": "npm run check && npx quartz build"` to `package.json`.
  - [x] Write `AGENTS.md` (under 40 lines), covering:
    - what the site is, and the content flow (vault → `content/`);
    - running Node via `cmd.exe /c`;
    - the danger of the `content` link;
    - vault rules: read-only, livesync, back up first;
    - customisation boundaries and explicit staging.

    Point to `BUILD.md` and `docs/build-history.md` rather than copying them.
  - [x] Commit `BUILD.md`, `docs/build-history.md` and the files above.
- **Acceptance:** `cmd.exe /c "npm run verify"` passes; `git show --stat HEAD` lists only the intended files, with nothing under `content/`.
- **Difficulty:** easy — small mechanical fixes and a fact-based instructions file.
- **Model:** sonnet · **Effort:** low · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [x]

### Session 2: Sync pipeline replaces the vault link
- **Goal:** Replace the `content` link with a generated folder. A sync script copies only published pages and the images they embed (as WebP), and the user gets one-command `dev` and `publish` flows.
- **Inputs:** `publish.bat`, `serve.bat`, `package.json`, `.gitignore`, `.prettierignore`, `quartz.config.yaml` (`ignorePatterns`), vault `/mnt/c/Users/Admin/Documents/OffSecDB/Blog/`
- **Tasks:**
  - [x] Write `scripts/sync-content.mjs` for Windows Node (`sharp` and `chokidar` are already dependencies):
    - Read the vault path from `KBLOG_VAULT`, defaulting to `C:\Users\Admin\Documents\OffSecDB\Blog`.
    - Copy every `.md` without `draft: true`.
    - Copy only the images those pages embed (`![[x]]`, `![](x)`), converted to WebP, and rewrite the embeds to match.
    - Remove stale files inside `content/` only.
    - Print added, updated and removed files; fail on missing images.
  - [x] Guards: abort if `content` is a symlink or junction, or resolves outside the repo; never write to the vault. Pick a WebP quality that keeps terminal text crisp.
  - [x] Remove the link itself (`unlink content` in WSL; never `rm -r`), then run the sync. Prove the vault is unchanged by comparing its file list and mtimes before and after.
  - [x] Add npm scripts:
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
- **Status:** [x]

### Session 3: Custom-code architecture: `kblog/` loaded from `quartz.ts`
- **Goal:** Move every customisation out of Quartz core into an in-repo `kblog/` folder loaded from `quartz.ts`, and fix the caption and script hacks along the way.
- **Inputs:** `quartz.ts`, `quartz/plugins/loader/config-loader.ts` (`loadQuartzConfig`, `loadQuartzLayout`), `quartz/plugins/emitters/componentResources.ts`, `quartz/components/scripts/lightbox.inline.ts`, `quartz/components/scripts/code-language.inline.ts`, `quartz/components/scripts/popover.inline.ts`, `quartz/styles/custom.scss`, `tsconfig.json`, `docs/layout.md`, `docs/advanced/creating components.md`
- **Tasks:**
  - [x] Spike: add an invisible `kblog/components/SiteScripts.tsx` through `loadQuartzLayout` overrides and confirm its `css` and `afterDOMLoaded` ship in the build.
    - If they don't, fall back to a local plugin (`npx quartz plugin add ./kblog`). `quartz.lock.json` then stores an absolute path, so note the CI link step Session 11 will need.
    - Log the choice in Decisions.
  - [x] Port the lightbox and the code label/copy into `kblog/`:
    - run them on Quartz's `nav` event instead of body-wide MutationObservers;
    - make the lightbox keyboard-accessible (focusable trigger, Esc closes, focus returns);
    - keep one copy control per code block.
  - [x] Add `kblog/transformers/figure-captions.ts`, a rehype transformer appended to `config.plugins.transformers` in `quartz.ts`. An image followed by an italic-only line becomes `<figure>` + `<figcaption>`, and the caption fills an empty `alt`. Delete the global `em { display: block }` rule.
  - [x] Restore core with `git checkout 9cf87ff -- quartz/plugins/emitters/componentResources.ts quartz/components/scripts/popover.inline.ts`, and delete the two added scripts. Sidebar links get `data-no-popover="true"` in Session 7.
  - [x] Add `kblog/**` to `tsconfig.json`.
- **Acceptance:**
  - `npm run verify` passes.
  - `git diff 9cf87ff -- quartz ':!quartz/styles/custom.scss'` is empty.
  - Built writeup HTML has `<figcaption>` for captioned screenshots.
  - Lightbox and copy still work after SPA navigation (check in a browser, or ask the user).
- **Difficulty:** hard — Quartz v5's loader internals are new and thinly documented, and the fallback changes CI.
- **Model:** opus · **Effort:** high · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [x]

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
- **Status:** [x]

### Session 5: Rewrite existing posts as methodology writeups
- **Goal:** Turn Footprinting, Vulnerability Assessment and Web Information Gathering into portfolio-grade methodology writeups that the user approves, and move Getting Started onto the new template.
- **Inputs:** vault `/mnt/c/Users/Admin/Documents/OffSecDB/Blog/Writeups/` (`HTB-Academy-Footprinting.md`, `HTB-Academy-Vulnerability-Assessment.md`, `HTB-Academy-Web-Information-Gathering.md`, `HTB-Academy-Getting-Started.md`), vault `/mnt/c/Users/Admin/Documents/OffSecDB/98 Templates/2 Blog.md`, `kblog/schema.ts`, `scripts/validate-content.ts`, backups in `/home/wsl/kblog-vault-backup/`
- **Tasks:**
  - [x] For each of the 3 posts:
    - drop question answers, flags and copied HTB scenario text, and sum up the objective in a line or two instead;
    - restructure the post into the template sections;
    - keep the user's commands, screenshots and captions;
    - draft the Findings & Remediation table only from what the post shows.
  - [x] Attack chains: write them in Mermaid where a post has no Canvas diagram. Where one exists (Footprinting, Getting Started), keep the PNG unless the user prefers Mermaid.
  - [x] Keep the user's voice and spelling, and don't invent steps or results. Mark gaps as `TODO(kennu)`; the validator blocks publishing until they are resolved.
  - [x] Show each rewrite as a diff against its backup. Write it to the vault only after the user approves, then set `draft: false`.
  - [x] Getting Started (Tier 0): apply the template headings and add a findings table; keep the content.
  - [x] Run the sync and the validator.
- **Acceptance:** the validator passes all 4 posts; `grep -rn "HTB{" content/` returns nothing; the user has approved every rewrite; `npm run verify` passes.
- **Difficulty:** medium — this is writing and policy judgement (what counts as an answer, keeping the voice) more than code.
- **Model:** opus · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [x]

### Session 6: Design system: refined terminal theme with light mode
- **Goal:** Rebuild the theme from scratch as token-based refined-terminal styling with a real light theme and a toggle, comfortable for long technical posts.
- **Inputs:** `quartz/styles/custom.scss`, `quartz/styles/variables.scss`, `quartz/styles/base.scss`, `quartz.config.yaml` (`theme`, `darkmode`, `syntax-highlighting`), `docs/features/darkmode.md`, `docs/configuration.md` (fonts), built pages in `public/`
- **Tasks:**
  - [x] Palette in `quartz.config.yaml`:
    - distinct `lightMode` and `darkMode` palettes;
    - one calm green-family accent instead of neon `#39ff14`;
    - semantic info/warn/danger/success colours as CSS custom properties;
    - every text/background pair at least 4.5:1, with the ratios listed in Decisions.
  - [x] Enable the `darkmode` plugin, with the toggle in the sidebar toolbar. Pick a light/dark syntax-highlighting pair instead of dracula for both. Check Mermaid in both themes.
  - [x] Rewrite `custom.scss` around the tokens, with no hex values outside the token block. Cover: type scale, ~70ch line length, headings, links, inline and fenced code, callouts, tables, figures, blockquotes, search and footer. `strong` stops being neon.
  - [x] Keep the terminal identity small: a prompt-style site title, monospace labels and at most one subtle effect. Remove the grid background, scanlines and title cursor, and gate any animation behind `prefers-reduced-motion: no-preference`.
  - [x] Delete dead selectors (`.terminal-window*`, `.writeup-grid`, `.writeup-type`, `.writeup-desc`, `.hr-ascii`). Self-host fonts via `theme.fontOrigin`. The old homepage may look rough until Session 9.
- **Acceptance:**
  - `npm run verify` passes.
  - Hex colours appear only in the token block.
  - Home, a writeup, a tag page and search look right in both themes (screenshots, or the user checks).
  - Nothing animates with reduced motion on.
- **Difficulty:** medium — open-ended visual design where contrast and token discipline need care.
- **Model:** opus · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [x]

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
- **Status:** [x]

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
- **Status:** [x]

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
- **Status:** [x]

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
- **Status:** [x]


## Decisions archived from BUILD.md (sessions 1-3)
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

### Session 11: CI, docs and launch
- **Goal:** Harden the deploy workflow, document the new workflow, and launch `revamp` to the live site once the user says go.
- **Inputs:** `.github/workflows/deploy.yml`, `.github/workflows/ci.yaml`, `.github/dependabot.yml`, `.node-version`, `package.json`, `README.md`, `AGENTS.md`, `publish.bat`, `serve.bat`, `quartz.lock.json`
- **Tasks:**
  - [x] Update `deploy.yml`:
    - take the Node version from `.node-version`;
    - cache npm and `.quartz/plugins`, as upstream `ci.yaml` does;
    - run `npm run check` and the validator before `quartz build`;
    - add the local-plugin link step if Session 3 used that fallback.
  - [x] Ask the user whether to keep Dependabot, limited to GitHub Actions (Quartz updates come via `npx quartz upgrade`), or remove it. Leave the guarded upstream workflows alone.
  - [x] Write `README.md`: what the site is, `npm run dev`, `npm run publish`, how to write a post (template, frontmatter, HTB rules), and how to upgrade Quartz. Bring `AGENTS.md` up to date.
  - [x] CI rehearsal: clean clone → `npm ci` → `npx quartz plugin install` → `npm run verify`.
  - [x] Launch, only after the user says go: merge `revamp` into `v5`, push, and watch the Pages deploy. Then check home, `/writeups`, a post, About, RSS, 404 and both themes on the live site.
- **Acceptance:**
  - The clean-clone build passes.
  - After launch, the deploy is green and https://kennuc.github.io/kblog/ serves the new site.
  - Old post URLs (`/writeups/htb-academy-…`) still resolve.
- **Difficulty:** medium — routine CI work; the launch is outward-facing and needs the user's go-ahead.
- **Model:** sonnet · **Effort:** medium · **Escalation:** if it fails twice, rerun one tier up.
- **Status:** [x]
