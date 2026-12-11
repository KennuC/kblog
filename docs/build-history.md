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
