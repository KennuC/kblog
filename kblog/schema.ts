// The one definition of writeup frontmatter. The validator, info card and listings read it.

export const TIERS = ["0", "I", "II", "III", "IV"] as const
// HTB Academy's own four labels.
export const DIFFICULTIES = ["Fundamental", "Easy", "Medium", "Hard"] as const

export type Tier = (typeof TIERS)[number]
export type Difficulty = (typeof DIFFICULTIES)[number]

/** Every page needs a title; pages outside Writeups/ need nothing else. */
export interface PageFrontmatter {
  title: string
  draft?: boolean
  // homepage hero (index.md only; ignored elsewhere)
  role?: string
  focus?: string
  github?: string
  linkedin?: string
}

export interface WriteupFrontmatter extends PageFrontmatter {
  date: string // YYYY-MM-DD
  description: string // one line, for cards and SEO
  module: string // HTB Academy module name
  tier: Tier | 0 // YAML reads a bare 0 as a number
  difficulty: Difficulty
  tags: string[] // skills, kebab-case
  tools: string[]
  featured?: boolean
}

/** Returns what is wrong with a value, or undefined if it is fine. */
type Check = (value: unknown) => string | undefined
interface Field {
  required: boolean
  check: Check
}

const isText = (v: unknown): v is string => typeof v === "string" && v.trim() !== ""

const text: Check = (v) => (isText(v) ? undefined : "must be non-empty text")
const oneLine: Check = (v) =>
  isText(v) && !v.trim().includes("\n") ? undefined : "must be one line of text"
const flag: Check = (v) => (typeof v === "boolean" ? undefined : "must be true or false")
const isoDate: Check = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().startsWith(v)
    ? undefined
    : "must be a date written YYYY-MM-DD"
const url: Check = (v) =>
  typeof v === "string" && /^https:\/\/\S+$/.test(v) ? undefined : "must be an https:// link"
const oneOf =
  (allowed: readonly string[]): Check =>
  (v) =>
    (typeof v === "string" || typeof v === "number") && allowed.includes(String(v))
      ? undefined
      : `must be one of ${allowed.join(", ")}`
const list =
  (item: (v: string) => boolean, what: string): Check =>
  (v) =>
    Array.isArray(v) && v.length > 0 && v.every((x) => isText(x) && item(x))
      ? undefined
      : `must be a non-empty list of ${what}`

export const pageFields: Record<keyof PageFrontmatter, Field> = {
  title: { required: true, check: text },
  draft: { required: false, check: flag },
  role: { required: false, check: oneLine },
  focus: { required: false, check: oneLine },
  github: { required: false, check: url },
  linkedin: { required: false, check: url },
}

export const writeupFields: Record<keyof WriteupFrontmatter, Field> = {
  ...pageFields,
  date: { required: true, check: isoDate },
  description: { required: true, check: oneLine },
  module: { required: true, check: text },
  tier: { required: true, check: oneOf(TIERS) },
  difficulty: { required: true, check: oneOf(DIFFICULTIES) },
  tags: {
    required: true,
    check: list((t) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(t), "kebab-case skills"),
  },
  tools: { required: true, check: list(() => true, "tool names") },
  featured: { required: false, check: flag },
}

/** `rel` is the page's path inside the vault or content/, with forward slashes. */
export const isWriteup = (rel: string) => /^writeups\//i.test(rel) && !/(^|\/)index\.md$/i.test(rel)
