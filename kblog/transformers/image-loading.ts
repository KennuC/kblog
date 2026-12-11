import type { Element, Root } from "hast"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../../quartz/plugins/types"

// Build-time image loading hints: the first image in a page loads eagerly with high
// priority (it may be the largest paint); the rest load lazily. Explicit attributes win.
export const rehypeImageLoading = () => (tree: Root) => {
  let first = true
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
  })
}

export const ImageLoading: QuartzTransformerPlugin = () => ({
  name: "KblogImageLoading",
  htmlPlugins() {
    return [rehypeImageLoading]
  },
})
