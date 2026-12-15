import type { Element, ElementContent, Parent, Root, RootContent, Text } from "hast"
import { QuartzTransformerPlugin } from "../../quartz/plugins/types"

// An image followed by an italic-only line becomes a captioned figure:
//
//   ![[shot.webp]]                <figure>
//   *Nmap output*         ->        <img src="shot.webp" alt="Nmap output">
//                                   <figcaption>Nmap output</figcaption>
//                                 </figure>
//
// - The caption may sit on the next line (same paragraph) or after a blank line (next
//   paragraph). Text around them in the same paragraph is split into paragraphs of its own.
// - Several images in a row followed by one caption share a figure.
// - The italic must fill its line: `*Note:* more text` after an image is left alone.
// - An empty alt is filled from the caption text; a written alt is kept.

type Child = RootContent | ElementContent

const isElement = (node: Child | undefined, tag?: string): node is Element =>
  node?.type === "element" && (tag === undefined || node.tagName === tag)

// Whitespace text and <br> separate an image from its caption; anything else is content.
const isFiller = (node: Child | undefined): boolean =>
  node !== undefined &&
  ((node.type === "text" && node.value.trim() === "") || isElement(node, "br"))

const significant = (nodes: Child[]): Child[] => nodes.filter((n) => !isFiller(n))

function textOf(node: Child): string {
  if (node.type === "text") return node.value
  if (node.type === "element") return node.children.map(textOf).join("")
  return ""
}

function figure(images: Element[], caption: Element): Element {
  const text = textOf(caption).trim()
  for (const img of images) {
    const alt = img.properties.alt
    if (text && (alt === undefined || alt === null || String(alt).trim() === "")) {
      img.properties.alt = text
    }
  }
  return {
    type: "element",
    tagName: "figure",
    properties: {},
    children: [
      ...images,
      { type: "element", tagName: "figcaption", properties: {}, children: caption.children },
    ],
  }
}

// Drops edge filler and trims edge whitespace; returns null when nothing is left.
function paragraph(children: ElementContent[]): Element | null {
  const nodes = [...children]
  while (nodes.length && isFiller(nodes[0])) nodes.shift()
  while (nodes.length && isFiller(nodes[nodes.length - 1])) nodes.pop()
  if (nodes.length === 0) return null
  const first = nodes[0]
  if (first.type === "text") nodes[0] = { ...first, value: first.value.trimStart() } as Text
  const last = nodes[nodes.length - 1]
  if (last.type === "text") nodes[nodes.length - 1] = { ...last, value: last.value.trimEnd() }
  return { type: "element", tagName: "p", properties: {}, children: nodes }
}

// True when nothing but a line break or the end of the paragraph follows index i.
function endsLine(nodes: ElementContent[], i: number): boolean {
  const next = nodes[i + 1]
  return (
    next === undefined ||
    isElement(next, "br") ||
    (next.type === "text" && /^[ \t]*\n/.test(next.value))
  )
}

// Splits a paragraph around every run of images that a caption line follows.
// Returns null when the paragraph has no captioned image.
function splitParagraph(p: Element): Element[] | null {
  const nodes = p.children
  const out: Element[] = []
  let current: ElementContent[] = []
  let found = false

  for (let i = 0; i < nodes.length; i++) {
    if (!isElement(nodes[i], "img")) {
      current.push(nodes[i])
      continue
    }
    // Collect the run of images, then look for a caption right after it.
    const images: Element[] = []
    let j = i
    while (j < nodes.length && (isElement(nodes[j], "img") || isFiller(nodes[j]))) {
      if (isElement(nodes[j], "img")) images.push(nodes[j] as Element)
      j++
    }
    const caption = nodes[j]
    if (isElement(caption, "em") && endsLine(nodes, j)) {
      const before = paragraph(current)
      if (before) out.push(before)
      out.push(figure(images, caption))
      current = []
      found = true
      i = j
    } else {
      current.push(nodes[i])
    }
  }
  if (!found) return null
  const after = paragraph(current)
  if (after) out.push(after)
  return out
}

// The images of a paragraph that holds nothing else, or null.
function imagesOnly(node: Child | undefined): Element[] | null {
  if (!isElement(node, "p")) return null
  const items = significant(node.children)
  return items.length > 0 && items.every((n) => isElement(n, "img")) ? (items as Element[]) : null
}

function emOnly(node: Child | undefined): Element | null {
  if (!isElement(node, "p")) return null
  const items = significant(node.children)
  return items.length === 1 && isElement(items[0], "em") ? items[0] : null
}

function transformChildren(parent: Parent): void {
  const children = parent.children as Child[]
  const out: Child[] = []
  for (let i = 0; i < children.length; i++) {
    const node = children[i]

    if (isElement(node, "p")) {
      // Image paragraph, then (after whitespace) a paragraph holding only an <em>.
      const images = imagesOnly(node)
      if (images) {
        let j = i + 1
        while (j < children.length && isFiller(children[j])) j++
        const caption = emOnly(children[j])
        if (caption) {
          out.push(figure(images, caption))
          i = j
          continue
        }
      }

      const split = splitParagraph(node)
      if (split) {
        out.push(...split)
        continue
      }
    }

    if (node.type === "element") transformChildren(node)
    out.push(node)
  }
  parent.children = out as Parent["children"]
}

export const rehypeFigureCaptions = () => (tree: Root) => {
  transformChildren(tree)
}

export const FigureCaptions: QuartzTransformerPlugin = () => ({
  name: "KblogFigureCaptions",
  htmlPlugins() {
    return [rehypeFigureCaptions]
  },
})
