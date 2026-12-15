import type { Element, Root } from "hast"
import { readdirSync } from "node:fs"
import path from "node:path"
import sharp from "sharp"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../../quartz/plugins/types"
import { FilePath, slugifyFilePath } from "../../quartz/util/path"

// Build-time image hints:
// - the first image in a page loads eagerly with high priority (it may be the largest
//   paint); the rest load lazily. Explicit attributes win.
// - every local image gets its real width and height, so the page does not shift as images
//   arrive (Quartz writes width/height "auto" when the markdown gives no size).
const IMAGE = /\.(webp|png|jpe?g|gif|avif)$/i

// slugified file name -> path on disk, one scan of the content folder per build
const indexes = new Map<string, Map<string, string>>()
function imageIndex(dir: string): Map<string, string> {
  let index = indexes.get(dir)
  if (index) return index
  index = new Map()
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name)
      if (e.isDirectory()) walk(full)
      else if (IMAGE.test(e.name)) {
        const rel = path.relative(dir, full).split(path.sep).join("/")
        index!.set(path.posix.basename(slugifyFilePath(rel as FilePath)), full)
      }
    }
  }
  walk(dir)
  indexes.set(dir, index)
  return index
}

const dimensions = new Map<string, Promise<{ width: number; height: number } | null>>()
function measure(file: string) {
  let p = dimensions.get(file)
  if (!p) {
    p = sharp(file)
      .metadata()
      .then((m) => (m.width && m.height ? { width: m.width, height: m.height } : null))
      .catch(() => null)
    dimensions.set(file, p)
  }
  return p
}

export const rehypeImageLoading = (contentDir?: string) => async (tree: Root) => {
  let first = true
  const sized: Promise<void>[] = []
  visit(tree, "element", (node: Element) => {
    if (node.tagName !== "img") return
    const props = node.properties
    props.decoding ??= "async"
    if (first) {
      props.fetchPriority ??= "high"
      first = false
    } else {
      props.loading ??= "lazy"
    }
    const src = typeof props.src === "string" ? props.src : ""
    if (!contentDir || !src || /^(https?:)?\/\//.test(src)) return
    const isAuto = (v: unknown) => v === undefined || v === "auto"
    if (!isAuto(props.width) && !isAuto(props.height)) return
    const base = decodeURIComponent(src.split(/[?#]/)[0]).split("/").pop() ?? ""
    const file = imageIndex(contentDir).get(base.toLowerCase())
    if (!file) return
    sized.push(
      measure(file).then((d) => {
        if (!d) return
        props.width = d.width
        props.height = d.height
      }),
    )
  })
  await Promise.all(sized)
}

export const ImageLoading: QuartzTransformerPlugin = () => ({
  name: "KblogImageLoading",
  htmlPlugins(ctx) {
    return [() => rehypeImageLoading(ctx.argv.directory)]
  },
})
