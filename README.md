# kblog

Kennu's pentest blog and portfolio, built with [Quartz v5](https://quartz.jzhao.xyz) and published at <https://kennuc.github.io/kblog/>. It holds HTB Academy methodology writeups (skills, tools, findings and remediation, no answers or flags), an About page and a terminal-style homepage.

## How content flows

The Obsidian vault folder `C:\Users\Admin\Documents\OffSecDB\Blog` is the source of truth. `npm run sync` generates `content/` from it (non-draft pages, plus the images they embed converted to WebP). `content/` is generated: never hand-edit it, and never replace it with a link.

| Command           | What it does                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`     | Previews at <http://localhost:8080> with live sync from the vault (`serve.bat` does this) |
| `npm run sync`    | Regenerates `content/` and validates every page                                           |
| `npm run publish` | Syncs, runs `verify`, commits `content/`, then asks before pushing (`publish.bat`)        |
| `npm run verify`  | Type check, prettier, content validation and a full build (what CI runs, plus the build)  |
| `npm test`        | Unit tests for the schema, validator, sync and severity badges                            |

Node comes from `.node-version`. `node_modules` holds Windows binaries, so from WSL run npm through `cmd.exe /c "npm run verify"`.

## Writing a post

1. In Obsidian, create the note in `Blog/Writeups/` from the template `98 Templates/2 Blog.md`. Keep the file name: it becomes the URL (`/writeups/<file-name>`), so never rename a published post.
2. Fill in the frontmatter (defined once in `kblog/schema.ts`; the validator rejects anything missing):

   | Field         | Value                                                      |
   | ------------- | ---------------------------------------------------------- |
   | `title`       | `"HTB Academy: <module>"`                                  |
   | `date`        | `YYYY-MM-DD`                                               |
   | `description` | One line, used on cards and in search results              |
   | `module`      | HTB Academy module name                                    |
   | `tier`        | `0`, `I`, `II`, `III` or `IV`                              |
   | `difficulty`  | `Fundamental`, `Easy`, `Medium` or `Hard`                  |
   | `tags`        | Skills, kebab-case                                         |
   | `tools`       | Tools used                                                 |
   | `featured`    | `true` to show it in the homepage Featured section (max 3) |
   | `draft`       | `true` keeps it out of the site; set `false` to publish    |

3. Follow the template sections: TL;DR, Scope & objective, Attack chain (Mermaid), Walkthrough, Findings & Remediation (severities Critical, High, Medium, Low, Info), Issues & How I Solved Them.
4. Run `npm run dev` to preview, then `npm run publish`.

### HTB rules

HTB allows full solutions only for Tier 0 and retired content. For everything else:

- methodology only: no question answers, no flags, no scenario text copied word for word;
- no `Question N` headings and no `HTB{`: the validator fails the build on both;
- blur answers in screenshots and embed a `-redacted` copy (never overwrite the original).

## Deploying

Pushing to `v5` runs `.github/workflows/deploy.yml`: install, `npm run check`, `npm run validate`, `quartz build`, then GitHub Pages. Day-to-day work happens on a branch and is merged into `v5` when ready. CI needs network access for Quartz plugins and the social-card fonts.

## Customising

Only these places differ from upstream Quartz: `quartz.config.yaml`, `quartz.ts`, `quartz/styles/custom.scss`, `quartz/static/` and `kblog/` (components, transformers and emitters, wired by `applyKblog()` in `quartz.ts`). Colours live only in `theme.colors` and the token block at the top of `custom.scss`.

## Upgrading Quartz

```sh
git checkout -b upgrade-quartz
npx quartz upgrade
npm run verify
```

Because the core files match upstream, the upgrade should apply cleanly. If a script in `package.json` (`sync`, `dev`, `publish`, `verify`, `validate`) disappears, restore it. Merge into `v5` only after `verify` passes.
