import assert from "node:assert"
import { test } from "node:test"
import type { Root, RootContent } from "hast"
import { fromHtml } from "hast-util-from-html"
import { rehypeFigureCaptions } from "./figure-captions"

// Minimal serializer: tag names, alt attributes and text, enough to compare structure.
function show(node: Root | RootContent): string {
  if (node.type === "text") return node.value
  if (node.type === "root") return node.children.map(show).join("")
  if (node.type !== "element") return ""
  const alt = node.properties.alt !== undefined ? ` alt="${node.properties.alt}"` : ""
  return `<${node.tagName}${alt}>${node.children.map(show).join("")}</${node.tagName}>`
}

function run(html: string): string {
  const tree = fromHtml(html, { fragment: true })
  rehypeFigureCaptions()(tree)
  return show(tree).replace(/<\/img>/g, "")
}

test("image and caption in one paragraph become a figure", () => {
  assert.equal(
    run('<p><img src="a.webp" alt="">\n<em>Nmap <code>-sV</code> output</em></p>'),
    '<figure><img alt="Nmap -sV output"><figcaption>Nmap <code>-sV</code> output</figcaption></figure>',
  )
})

test("caption after a blank line (next paragraph) is joined", () => {
  assert.equal(
    run('<p><img src="a.webp"></p>\n<p><em>Cap</em></p>'),
    '<figure><img alt="Cap"><figcaption>Cap</figcaption></figure>',
  )
})

test("text around the image is split into its own paragraphs", () => {
  assert.equal(
    run('<p>Before text\n<img src="a.webp">\n<em>Cap</em>\nAfter text</p>'),
    '<p>Before text</p><figure><img alt="Cap"><figcaption>Cap</figcaption></figure><p>After text</p>',
  )
})

test("several images followed by one caption share a figure", () => {
  assert.equal(
    run('<p><img src="a.webp">\n<img src="b.webp">\n<em>Cap</em></p>'),
    '<figure><img alt="Cap"><img alt="Cap"><figcaption>Cap</figcaption></figure>',
  )
})

test("a written alt is kept", () => {
  assert.equal(
    run('<p><img src="a.webp" alt="Mine">\n<em>Cap</em></p>'),
    '<figure><img alt="Mine"><figcaption>Cap</figcaption></figure>',
  )
})

test("italic that does not fill its line is not a caption", () => {
  const html = '<p><img src="a.webp">\n<em>Note:</em> more text</p>'
  assert.equal(run(html), "<p><img>\n<em>Note:</em> more text</p>")
})

test("images without a caption and plain italic text are untouched", () => {
  assert.equal(
    run('<p><img src="a.webp"></p><h2>Next</h2><p><em>just italic</em></p>'),
    "<p><img></p><h2>Next</h2><p><em>just italic</em></p>",
  )
})
