# Agent instructions: kblog

Kennu's Quartz v5 pentest blog and portfolio (https://kennuc.github.io/kblog/).
The plan is in `BUILD.md` (read the preamble and your session only); history is in `docs/build-history.md`.

## Content flow

The vault folder `C:\Users\Admin\Documents\OffSecDB\Blog` (WSL: `/mnt/c/Users/Admin/Documents/OffSecDB/Blog`)
is the source of truth. `npm run sync` (`scripts/sync-content.mjs`) generates `content/` from it:
never hand-edit `content/`, commit it after a sync, and never turn it back into a link or junction.
`npm run dev` previews with live sync; `npm run publish` commits `content/` and asks before pushing.

## Vault rules

- Read-only unless your session says otherwise.
- obsidian-livesync copies vault edits to other machines. Before writing, back up the files to
  `/home/wsl/kblog-vault-backup/<date>/` and get the user's OK.
- Never rename vault files (post URLs come from filenames). Never commit in the vault's git.

## Running Node

`node_modules` holds win32 binaries. From the repo root in WSL: `cmd.exe /c "<npm or npx command>"`.
Check everything with `cmd.exe /c "npm run verify"`.

## Customisation boundaries

Customise only through `quartz.config.yaml`, `quartz.ts`, `quartz/styles/custom.scss`,
`quartz/static/` and `kblog/`. Other Quartz core files follow upstream `9cf87ff`.
Site code goes in `kblog/`, wired by `applyKblog()` in `quartz.ts`; site-wide scripts/CSS ship as components listed in the `KblogResources` emitter (layout overrides in `quartz.ts` never reach the build; components that render markup get a slot in `kblog/layout.tsx`).
Colours live only in `theme.colors` (`quartz.config.yaml`) and the token block at the top of `quartz/styles/custom.scss`; every other style uses `var(--…)`, keeps text at 4.5:1 in both themes, and animates only under `prefers-reduced-motion: no-preference`.

## Git

- Work on branch `revamp`. `v5` auto-deploys: leave it alone.
- Stage explicit paths only (never `git add -A` or `git add .`). Never push without the user's go-ahead.

## Writeup policy

Paid-tier (non-Tier 0, unretired) HTB content: methodology only, no question answers or flags in text, answers blurred in screenshots (add a `-redacted` copy; never overwrite the original).

## Deploy

Pushing to `v5` runs `.github/workflows/deploy.yml` (`npm run check`, `npm run validate`, `quartz build`). Dependabot covers GitHub Actions only; Quartz updates come via `npx quartz upgrade`. `README.md` documents the workflow.
