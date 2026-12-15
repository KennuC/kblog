import type { Element, ElementContent, Root, RootContent } from "hast"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../../quartz/plugins/types"

export const SEVERITIES = ["critical", "high", "medium", "low", "info"] as const
const HEADING = /^findings\s*(&|and)\s*remediation$/i

const textOf = (node: ElementContent | RootContent): string =>
  node.type === "text"
    ? node.value
    : node.type === "element"
      ? node.children.map(textOf).join("")
      : ""

/**
 * In tables under a "Findings & Remediation" heading, a cell that holds only a severity
 * word (Critical, High, Medium, Low, Info) becomes a badge span. The word stays as text,
 * so the badge never relies on colour alone.
 */
export const rehypeSeverity = () => (tree: Root) => {
  let inFindings = false
  for (const node of tree.children) {
    if (node.type !== "element") continue
    if (/^h[1-6]$/.test(node.tagName)) {
      inFindings = HEADING.test(textOf(node).trim())
      continue
    }
    if (!inFindings) continue
    visit(node, "element", (cell: Element) => {
      if (cell.tagName !== "td") return
      const word = textOf(cell).trim().toLowerCase()
      if (!(SEVERITIES as readonly string[]).includes(word)) return
      cell.children = [
        {
          type: "element",
          tagName: "span",
          properties: { className: ["severity", `severity-${word}`] },
          children: [{ type: "text", value: textOf(cell).trim() }],
        },
      ]
    })
  }
}

export const Severity: QuartzTransformerPlugin = () => ({
  name: "KblogSeverity",
  htmlPlugins() {
    return [rehypeSeverity]
  },
})
