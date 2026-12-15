// Checks frontmatter against kblog/schema.ts and the HTB methodology rules.
// Usage: tsx scripts/validate-content.ts [folder]   (default: content/)
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { LineCounter, isMap, isScalar, parseDocument } from "yaml"
import { isWriteup, pageFields, writeupFields } from "../kblog/schema"

const QUESTION = /\bquestion\s*#?\s*\d+/i
const HEADING = /^[ \t>]*#{1,6}[ \t]/
const BOLD_LINE = /^[ \t>]*(?:[-*+][ \t]+|\d+\.[ \t]+)?(\*\*|__).+\1[ \t]*:?[ \t]*$/
const FENCE = /^[ \t>]*(`{3,}|~{3,})/

function checkFrontmatter(lines: string[], rel: string): [number, string][] {
  const end = lines.findIndex((line, i) => i > 0 && /^---[ \t]*$/.test(line))
  const hasHead = /^---[ \t]*$/.test(lines[0])
  if (hasHead && end < 0) return [[1, "frontmatter is never closed"]]

  const counter = new LineCounter()
  const doc = parseDocument(hasHead ? lines.slice(1, end).join("\n") : "", { lineCounter: counter })
  // +1 for the opening `---`.
  const lineAt = (offset: number) => counter.linePos(offset).line + 1
  if (doc.errors.length) {
    const [error] = doc.errors
    return [[lineAt(error.pos[0]), `invalid frontmatter: ${error.message.split("\n")[0]}`]]
  }
  if (doc.contents && !isMap(doc.contents)) return [[2, "frontmatter must be key: value pairs"]]

  const data: Record<string, unknown> = doc.toJS() ?? {}
  const keyLines = new Map<string, number>()
  for (const pair of isMap(doc.contents) ? doc.contents.items : []) {
    if (isScalar(pair.key) && pair.key.range) {
      keyLines.set(String(pair.key.value), lineAt(pair.key.range[0]))
    }
  }

  const errors: [number, string][] = []
  for (const [key, field] of Object.entries(isWriteup(rel) ? writeupFields : pageFields)) {
    const value = data[key]
    const line = keyLines.get(key) ?? 1
    if (value === undefined || value === null) {
      if (field.required) errors.push([line, `missing \`${key}\``])
      continue
    }
    const problem = field.check(value)
    if (problem) errors.push([line, `\`${key}\` ${problem}`])
  }
  return errors
}

/** Errors for one non-draft page, each as `file:line: message`. */
export function validatePage(raw: string, rel: string): string[] {
  const lines = raw.replace(/^﻿/, "").split(/\r\n?|\n/)
  const errors = checkFrontmatter(lines, rel)

  let fence = ""
  lines.forEach((line, i) => {
    // Flags and TODOs count everywhere, including code blocks and frontmatter.
    if (/HTB\{/i.test(line)) errors.push([i + 1, "flag (HTB{...}) must not be published"])
    if (line.includes("TODO(")) errors.push([i + 1, "leftover TODO( marker"])

    const marker = line.match(FENCE)?.[1]
    if (fence) {
      if (marker?.startsWith(fence)) fence = ""
    } else if (marker) {
      fence = marker
    } else if (QUESTION.test(line) && (HEADING.test(line) || BOLD_LINE.test(line))) {
      errors.push([i + 1, "question-by-question heading: write up the methodology instead"])
    }
  })

  return errors.sort(([a], [b]) => a - b).map(([line, message]) => `${rel}:${line}: ${message}`)
}

/** Validates every page under dir. Everything in content/ is published, so none is skipped. */
export function validateDir(dir: string): { pages: number; errors: string[] } {
  const pages = fs
    .readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /\.md$/i.test(file))
    .sort()
  const errors = pages.flatMap((rel) =>
    validatePage(fs.readFileSync(path.join(dir, rel), "utf8"), rel),
  )
  return { pages: pages.length, errors }
}

if (process.argv[1] && path.relative(process.argv[1], fileURLToPath(import.meta.url)) === "") {
  const dir = path.resolve(process.argv[2] ?? "content")
  const { pages, errors } = validateDir(dir)
  for (const error of errors) console.error(error)
  if (!pages) console.error(`no pages found in ${dir}`)
  console.log(`validate: ${pages} pages, ${errors.length} errors`)
  if (!pages || errors.length) process.exit(1)
}
