import { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { QuartzPluginData } from "../../quartz/plugins/vfile"
import { FullSlug, resolveRelative } from "../../quartz/util/path"
import { concatenateResources } from "../../quartz/util/resources"
import { isWriteup } from "../schema"
// @ts-ignore: esbuild bundles *.inline.ts files to a string
import filterScript from "./scripts/writeup-filter.inline"
import style from "./styles/writeup-list.scss"

type Fm = Record<string, unknown>

const fm = (page: QuartzPluginData): Fm => (page.frontmatter ?? {}) as Fm
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String).filter((s) => s.trim() !== "") : []

/** YAML may hand us a Date or the raw text; cards show YYYY-MM-DD either way. */
function dateOf(page: QuartzPluginData): string {
  const raw = fm(page).date
  if (raw instanceof Date) return raw.toISOString().slice(0, 10)
  if (typeof raw === "string" && raw) return raw.slice(0, 10)
  return page.dates?.created?.toISOString().slice(0, 10) ?? ""
}

/** Published writeups, newest first. */
export function writeupsFrom(allFiles: QuartzPluginData[]): QuartzPluginData[] {
  return allFiles
    .filter((p) => p.relativePath && isWriteup(p.relativePath) && !(p as Fm).unlisted)
    .sort(
      (a, b) =>
        dateOf(b).localeCompare(dateOf(a)) ||
        String(fm(a).title).localeCompare(String(fm(b).title)),
    )
}

const sortedUnique = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))

function Chip({ kind, value }: { kind: "skill" | "tool"; value: string }) {
  return (
    <button type="button" class="wl-chip" data-kind={kind} data-value={value} aria-pressed="false">
      {value}
    </button>
  )
}

export function Card({
  page,
  from,
  level = 3,
}: {
  page: QuartzPluginData
  from: FullSlug
  level?: 2 | 3
}) {
  const Heading = `h${level}` as "h2" | "h3"
  const f = fm(page)
  const skills = strings(f.tags)
  const tools = strings(f.tools)
  return (
    <li class="wl-card" data-skills={skills.join("|")} data-tools={tools.join("|")}>
      <p class="wl-meta">
        <time datetime={dateOf(page)}>{dateOf(page)}</time>
        {f.module ? <span class="wl-module">{String(f.module)}</span> : null}
        {f.difficulty ? (
          <span class={`wl-difficulty wl-difficulty-${String(f.difficulty).toLowerCase()}`}>
            {String(f.difficulty)}
          </span>
        ) : null}
      </p>
      <Heading class="wl-title">
        <a href={resolveRelative(from, page.slug!)} class="internal">
          {String(f.title)}
        </a>
      </Heading>
      {f.description ? <p class="wl-desc">{String(f.description)}</p> : null}
      <ul class="wl-skills" aria-label="Skills">
        {skills.map((s) => (
          <li>
            <a class="internal tag-link" href={resolveRelative(from, `tags/${s}` as FullSlug)}>
              {s}
            </a>
          </li>
        ))}
      </ul>
    </li>
  )
}

/**
 * The writeup list: one card per published writeup, newest first, with skill and tool filter
 * chips. Pass `tag` to list only the writeups with that skill (tag pages). Without JS every
 * card shows and the chips stay hidden.
 */
export const WriteupList: QuartzComponent = ({ fileData, allFiles, tag }: QuartzComponentProps) => {
  const from = fileData.slug as FullSlug
  let pages = writeupsFrom(allFiles)
  if (typeof tag === "string" && tag) {
    pages = pages.filter((p) =>
      strings(fm(p).tags).some((t) => t === tag || t.startsWith(`${tag}/`)),
    )
  }
  const skills = sortedUnique(pages.flatMap((p) => strings(fm(p).tags)))
  const tools = sortedUnique(pages.flatMap((p) => strings(fm(p).tools)))

  return (
    <div class="writeup-list" role="main">
      {pages.length > 1 && (skills.length > 0 || tools.length > 0) ? (
        <div class="wl-filters" hidden>
          {skills.length > 0 ? (
            <fieldset class="wl-group">
              <legend>Skills</legend>
              {skills.map((s) => (
                <Chip kind="skill" value={s} />
              ))}
            </fieldset>
          ) : null}
          {tools.length > 0 ? (
            <fieldset class="wl-group">
              <legend>Tools</legend>
              {tools.map((t) => (
                <Chip kind="tool" value={t} />
              ))}
            </fieldset>
          ) : null}
          <p class="wl-status">
            <span class="wl-count" role="status" aria-live="polite"></span>
            <button type="button" class="wl-clear" hidden>
              Clear filters
            </button>
          </p>
        </div>
      ) : null}
      {pages.length === 0 ? (
        <p>No writeups yet.</p>
      ) : (
        <ul class="wl-cards">
          {pages.map((p) => (
            <Card page={p} from={from} level={2} />
          ))}
        </ul>
      )}
      <p class="wl-empty" hidden>
        No writeup matches every selected filter.
      </p>
    </div>
  )
}
WriteupList.displayName = "KblogWriteupList"
WriteupList.css = concatenateResources(style)
WriteupList.afterDOMLoaded = filterScript
