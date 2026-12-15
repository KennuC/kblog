import assert from "node:assert"
import { test } from "node:test"
import type { Root, RootContent } from "hast"
import { fromHtml } from "hast-util-from-html"
import { rehypeSeverity } from "./severity"

// Minimal serializer: tags, class names and text.
function toHtml(node: Root | RootContent): string {
  if (node.type === "text") return node.value
  if (node.type === "root") return node.children.map(toHtml).join("")
  if (node.type !== "element") return ""
  const cls = node.properties.className
    ? ` class="${(node.properties.className as string[]).join(" ")}"`
    : ""
  return `<${node.tagName}${cls}>${node.children.map(toHtml).join("")}</${node.tagName}>`
}

const run = (html: string) => {
  const tree = fromHtml(html, { fragment: true })
  rehypeSeverity()(tree)
  return toHtml(tree)
}

const table = "<table><tbody><tr><td>High</td><td>High availability</td></tr></tbody></table>"

test("severity cells under Findings & Remediation become badges", () => {
  const out = run(`<h2>Findings &#x26; Remediation</h2>${table}`)
  assert.match(out, /<td><span class="severity severity-high">High<\/span><\/td>/)
  assert.match(out, /<td>High availability<\/td>/)
})

test("tables under other headings are left alone", () => {
  assert.equal(run(`<h2>Scope</h2>${table}`), `<h2>Scope</h2>${table}`)
})

test("a later heading ends the findings section", () => {
  const out = run(`<h2>Findings &#x26; Remediation</h2><h2>Issues</h2>${table}`)
  assert.doesNotMatch(out, /severity/)
})
