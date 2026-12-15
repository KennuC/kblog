import { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { classNames } from "../../quartz/util/lang"
import { FullSlug, resolveRelative } from "../../quartz/util/path"
import { isWriteup } from "../schema"
import style from "./styles/writeup-card.scss"

type Fm = Record<string, unknown>

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String).filter((s) => s.trim() !== "") : []

/** YAML may hand us a Date or the raw text; the card shows YYYY-MM-DD either way. */
function dateOf(fm: Fm, fallback?: Date): string {
  const raw = fm.date
  if (raw instanceof Date) return raw.toISOString().slice(0, 10)
  if (typeof raw === "string" && raw) return raw.slice(0, 10)
  return fallback?.toISOString().slice(0, 10) ?? ""
}

/** About 200 words a minute, the same rate the reading-time package uses. */
const readingMinutes = (text: string) =>
  Math.max(1, Math.ceil(text.trim().split(/\s+/).filter(Boolean).length / 200))

/**
 * Info card for a writeup, built from its frontmatter: module, tier, difficulty, date,
 * reading time, skills (tag links) and tools. It renders nothing on other pages.
 */
const WriteupCard = (): QuartzComponent => {
  const Component: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
    const rel = fileData.relativePath
    if (!rel || !isWriteup(rel)) return null
    const fm = (fileData.frontmatter ?? {}) as Fm
    const date = dateOf(fm, fileData.dates?.created)
    const skills = strings(fm.tags)
    const tools = strings(fm.tools)
    const minutes = fileData.text ? readingMinutes(String(fileData.text)) : undefined
    const from = fileData.slug as FullSlug

    const rows: { label: string; value: preact.ComponentChildren }[] = []
    if (fm.module) rows.push({ label: "Module", value: String(fm.module) })
    if (fm.tier !== undefined && fm.tier !== "")
      rows.push({ label: "Tier", value: String(fm.tier) })
    if (fm.difficulty) {
      const d = String(fm.difficulty)
      rows.push({
        label: "Difficulty",
        value: <span class={`wc-difficulty wc-difficulty-${d.toLowerCase()}`}>{d}</span>,
      })
    }
    if (date) rows.push({ label: "Completed", value: <time datetime={date}>{date}</time> })
    if (minutes) rows.push({ label: "Reading time", value: `${minutes} min` })
    if (skills.length > 0)
      rows.push({
        label: "Skills",
        value: (
          <ul class="wc-list" aria-label="Skills">
            {skills.map((s) => (
              <li>
                <a class="internal tag-link" href={resolveRelative(from, `tags/${s}` as FullSlug)}>
                  {s}
                </a>
              </li>
            ))}
          </ul>
        ),
      })
    if (tools.length > 0)
      rows.push({
        label: "Tools",
        value: (
          <ul class="wc-list" aria-label="Tools">
            {tools.map((t) => (
              <li>
                <code>{t}</code>
              </li>
            ))}
          </ul>
        ),
      })

    return (
      <section class={classNames(displayClass, "writeup-card")} aria-label="Writeup details">
        <dl class="wc-grid">
          {rows.map((r) => (
            <div class="wc-row">
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    )
  }
  Component.displayName = "KblogWriteupCard"
  Component.css = style
  return Component
}

export default WriteupCard
