// Generates content/ from the vault: non-draft pages plus the images they embed (as WebP).
// The vault is only ever read. Deletions happen one file at a time, inside content/ only.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { parse as parseYaml } from "yaml"
import { validatePage } from "./validate-content.ts"

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
export const vaultPath = path.resolve(
  process.env.KBLOG_VAULT || "C:\\Users\\Admin\\Documents\\OffSecDB\\Blog",
)

// Never published: dot entries, plus the folders in quartz.config.yaml `ignorePatterns`.
export const isSkipped = (name) => name.startsWith(".") || /^(private|templates)$/i.test(name)

const CONVERT = new Set([".png", ".jpg", ".jpeg", ".gif", ".tif", ".tiff", ".bmp"])
const AS_IS = new Set([".webp", ".svg", ".avif"])
const UNSUPPORTED = /\.(pdf|mp4|webm|mov|mp3|wav|ogg|m4a|flac|jxl|canvas|base)$/i
// Lossless keeps terminal text pixel-exact, and is still far smaller than the PNGs.
const WEBP = { lossless: true, effort: 4 }

// Code, comments and escapes are matched first so that embeds inside them are left alone.
const TOKENS = new RegExp(
  [
    /^[ \t>]*(?<fence>`{3,}|~{3,})[^\n]*(?:\n[\s\S]*?(?:^[ \t>]*\k<fence>[`~]*[ \t]*$|(?![\s\S]))|(?![\s\S]))/,
    /<!--[\s\S]*?-->/,
    /%%[\s\S]*?%%/,
    /\\[\s\S]/,
    /(?<!`)(?<tick>`+)(?!`)(?:(?!\n[ \t]*\n)[\s\S])*?(?<!`)\k<tick>(?!`)/,
    /!\[\[(?<wiki>[^[\]\n|#\\]+)(?<wikiRest>[#|\\][^[\]\n]*)?\]\]/,
    /!\[(?<alt>[^\]\n]*)\]\(\s*(?<url><[^>\n]+>|(?:[^()\s]|\([^()\s]*\))+)(?<title>\s+"[^"\n]*")?\s*\)/,
    /<img\b[^>]*?\ssrc\s*=\s*["'](?<img>[^"']+)["'][^>]*>/,
  ]
    .map((r) => r.source)
    .join("|"),
  "gm",
)

const isExternal = (url) => /^([a-z][a-z0-9+.-]+:|\/\/)/i.test(url)

function isInside(child, parent) {
  const rel = path.relative(parent, child)
  return rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel)
}

// Returns the content/ path, or throws if writing or deleting there could reach anywhere else.
function safeContentDir(root, vault) {
  const content = path.join(fs.realpathSync.native(root), "content")
  const stat = fs.lstatSync(content, { throwIfNoEntry: false })
  if (stat?.isSymbolicLink()) {
    throw new Error(`${content} is a symlink or junction. Remove the link itself, then sync again.`)
  }
  if (stat && !stat.isDirectory()) throw new Error(`${content} is not a directory.`)
  if (stat && path.relative(content, fs.realpathSync.native(content)) !== "") {
    throw new Error(`${content} resolves somewhere else.`)
  }
  const realVault = fs.realpathSync.native(vault)
  if (isInside(realVault, content) || isInside(content, realVault)) {
    throw new Error(`The vault (${realVault}) and ${content} overlap.`)
  }
  return content
}

// Lists files and folders under dir without ever following a link.
function walk(dir, { skip, onLink }, rel = "", out = { files: [], dirs: [] }) {
  for (const entry of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (skip?.(entry.name)) continue
    const child = rel ? `${rel}/${entry.name}` : entry.name
    if (entry.isSymbolicLink()) onLink(child)
    else if (entry.isDirectory()) {
      walk(dir, { skip, onLink }, child, out)
      out.dirs.push(child) // deepest first
    } else out.files.push(child)
  }
  return out
}

function splitPage(raw, rel) {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
  if (!/^---[ \t]*\n/.test(text)) return { head: "", body: text, draft: false }
  const match = text.match(/^---[ \t]*\n(?:([\s\S]*?)\n)?---[ \t]*(?:\n|$)/)
  if (!match) throw new Error(`${rel}: frontmatter is never closed`)
  let data
  try {
    data = parseYaml(match[1] ?? "")
  } catch (err) {
    throw new Error(`${rel}: invalid frontmatter: ${err.message.split("\n")[0]}`)
  }
  // Anything other than an empty or false `draft` counts as a draft.
  const draft = Object.entries(data ?? {}).some(
    ([key, value]) =>
      key.toLowerCase() === "draft" && value != null && !/^false$/i.test(String(value)),
  )
  return { head: match[0], body: text.slice(match[0].length), draft }
}

function resolveEmbed(files, page, target, preferRelative) {
  const wanted = path.posix.normalize(target).replace(/^\//, "").toLowerCase()
  const relative = path.posix.join(path.posix.dirname(page), target).toLowerCase()
  for (const key of preferRelative ? [relative, wanted] : [wanted, relative]) {
    if (files.has(key)) return { file: files.get(key) }
  }
  const matches = [...files.keys()].filter((key) => key.endsWith(`/${wanted}`))
  if (matches.length === 1) return { file: files.get(matches[0]) }
  return { error: matches.length ? "ambiguous image" : "missing image" }
}

// Rewrites the embeds of one page and records which images it needs.
function rewritePage(body, page, files, images, errors, warnings) {
  const embed = (target, preferRelative) => {
    const ext = path.posix.extname(target).toLowerCase()
    if (UNSUPPORTED.test(target)) warnings.push(`${page}: attachment not copied: ${target}`)
    if (!CONVERT.has(ext) && !AS_IS.has(ext)) return false
    const { file, error } = resolveEmbed(files, page, target, preferRelative)
    if (error) {
      errors.push(`${page}: ${error}: ${target}`)
      return false
    }
    const out = CONVERT.has(ext) ? file.slice(0, -ext.length) + ".webp" : file
    const taken = images.get(out.toLowerCase())
    if (taken && taken.source !== file) {
      errors.push(`${page}: ${file} and ${taken.source} would both become ${out}`)
    }
    images.set(out.toLowerCase(), { source: file, out, convert: CONVERT.has(ext) })
    return CONVERT.has(ext)
  }
  const toWebp = (target) => target.replace(/\.[^./]+(\s*)$/, ".webp$1")

  return body.replace(TOKENS, (...args) => {
    const match = args[0]
    const g = args.at(-1)
    if (g.wiki !== undefined) {
      return embed(g.wiki.trim(), false) ? `![[${toWebp(g.wiki)}${g.wikiRest ?? ""}]]` : match
    }
    if (g.url !== undefined) {
      const angled = g.url.startsWith("<")
      const url = angled ? g.url.slice(1, -1) : g.url
      if (isExternal(url)) return match
      const [, file, suffix] = url.match(/^([^?#]*)(.*)$/)
      let decoded = file
      try {
        decoded = decodeURIComponent(file)
      } catch {
        // a literal % in a filename
      }
      if (!embed(decoded, true)) return match
      const next = toWebp(file) + suffix
      return `![${g.alt}](${angled ? `<${next}>` : next}${g.title ?? ""})`
    }
    if (g.img !== undefined && !isExternal(g.img)) {
      errors.push(`${page}: local <img> is not copied, use ![[...]] instead: ${g.img}`)
    }
    return match
  })
}

// `cache` lets watch mode skip re-encoding unchanged images.
export async function syncContent({ root = repoRoot, vault = vaultPath, cache = new Map() } = {}) {
  safeContentDir(root, vault)
  const errors = []
  const warnings = []

  const source = walk(vault, {
    skip: isSkipped,
    onLink: (rel) => warnings.push(`link in vault skipped: ${rel}`),
  })
  const files = new Map(source.files.map((f) => [f.toLowerCase(), f]))
  const planned = new Map() // path inside content/ -> bytes
  const images = new Map()

  for (const page of source.files.filter((f) => /\.md$/i.test(f))) {
    try {
      const raw = fs.readFileSync(path.join(vault, page), "utf8")
      const { head, body, draft } = splitPage(raw, page)
      if (draft) continue
      errors.push(...validatePage(raw, page))
      const rewritten = rewritePage(body, page, files, images, errors, warnings)
      planned.set(page, Buffer.from(head + rewritten))
    } catch (err) {
      errors.push(err.message)
    }
  }
  // Guards against a wrong KBLOG_VAULT or a half-synced vault emptying content/.
  if (!planned.has("index.md")) errors.push(`no publishable index.md in ${vault}`)

  await Promise.all(
    [...images.values()].map(async ({ source: file, out, convert }) => {
      try {
        const full = path.join(vault, file)
        const { mtimeMs, size } = fs.statSync(full)
        const key = `${full}|${mtimeMs}|${size}`
        let bytes = cache.get(key)
        if (!bytes) {
          const input = fs.readFileSync(full)
          bytes = convert ? await sharp(input, { animated: true }).webp(WEBP).toBuffer() : input
          cache.set(key, bytes)
        }
        planned.set(out, bytes)
      } catch (err) {
        errors.push(`${file}: cannot convert: ${err.message}`)
      }
    }),
  )

  // All or nothing: content/ is untouched if anything above failed.
  if (errors.length) throw new Error(`Sync aborted:\n  ${errors.sort().join("\n  ")}`)

  const content = safeContentDir(root, vault) // checked again right before changing anything
  fs.mkdirSync(content, { recursive: true })
  const existing = walk(content, {
    onLink: (rel) => {
      throw new Error(`content/${rel} is a symlink or junction. Remove the link itself first.`)
    },
  })
  const result = { added: [], updated: [], removed: [], warnings }

  // Stale files go first, so a case-only rename cannot delete the file just written.
  for (const rel of existing.files) {
    if (planned.has(rel)) continue
    fs.unlinkSync(path.join(content, rel))
    result.removed.push(rel)
  }
  for (const rel of existing.dirs) {
    const dir = path.join(content, rel)
    if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir)
  }
  const present = new Set(existing.files)
  for (const [rel, bytes] of [...planned].sort(([a], [b]) => a.localeCompare(b))) {
    const target = path.join(content, rel)
    if (present.has(rel) && fs.readFileSync(target).equals(bytes)) continue
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, bytes)
    result[present.has(rel) ? "updated" : "added"].push(rel)
  }
  return result
}

export function report({ added, updated, removed, warnings }) {
  for (const warning of warnings) console.warn(`warning: ${warning}`)
  for (const [label, list] of Object.entries({ added, updated, removed })) {
    for (const file of list) console.log(`${label.padEnd(8)}${file}`)
  }
  const total = added.length + updated.length + removed.length
  console.log(
    total
      ? `sync: ${added.length} added, ${updated.length} updated, ${removed.length} removed`
      : "sync: no changes",
  )
}

if (process.argv[1] && path.relative(process.argv[1], fileURLToPath(import.meta.url)) === "") {
  try {
    report(await syncContent())
  } catch (err) {
    console.error(err.message)
    process.exit(1)
  }
}
