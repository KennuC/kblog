# Agent instructions: kblog

Kennu's Quartz v5 pentest blog and portfolio (https://kennuc.github.io/kblog/).
The plan is in `BUILD.md` (read the preamble and your session only); history is in `docs/build-history.md`.

## Content flow

The vault folder `C:\Users\Admin\Documents\OffSecDB\Blog` (WSL: `/mnt/c/Users/Admin/Documents/OffSecDB/Blog`)
is the source of truth. `content/` holds what the site is built from. From Session 2, `npm run sync`
generates it from the vault, and it is never hand-edited.

## Danger: the `content` link

While `test -L content` succeeds, `content` points straight into the vault. Never delete, clean,
restore or check out anything through it. Git shows `content/` files as deleted: leave that alone.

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

## Git

- Work on branch `revamp`. `v5` auto-deploys: leave it alone.
- Stage explicit paths only (never `git add -A` or `git add .`). Never push without the user's go-ahead.
