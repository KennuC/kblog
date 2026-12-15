import {
  QuartzComponent,
  QuartzComponentConstructor,
  QuartzComponentProps,
} from "../../quartz/components/types"
import { classNames } from "../../quartz/util/lang"
import { FullSlug, pathToRoot, joinSegments } from "../../quartz/util/path"
// @ts-ignore: esbuild bundles *.inline.ts files to a string
import script from "./scripts/nav-links.inline"
import style from "./styles/nav-links.scss"

interface NavItem {
  label: string
  /** Path from the site root. */
  path: string
  /** True when the page with this (lowercase) slug belongs to the item. */
  active: (slug: string) => boolean
  /** Not a page: skip the SPA router. */
  feed?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", path: "", active: (slug) => slug === "index" },
  {
    label: "Writeups",
    path: "writeups/",
    active: (slug) => slug.startsWith("writeups/") || slug.startsWith("tags/"),
  },
  { label: "About", path: "about", active: (slug) => slug === "about" },
  { label: "RSS", path: "index.xml", active: () => false, feed: true },
]

/** Sidebar navigation: Home, Writeups, About and RSS. On narrow screens it collapses behind a button. */
const NavLinks = (): QuartzComponent => {
  const Component: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
    const slug = (fileData.slug ?? "index") as FullSlug
    const lower = slug.toLowerCase()
    const root = pathToRoot(slug)
    return (
      <nav class={classNames(displayClass, "kb-nav")} aria-label="Site">
        <button
          type="button"
          class="kb-nav-toggle"
          aria-expanded="false"
          aria-controls="kb-nav-list"
        >
          <span class="kb-nav-toggle-label">Menu</span>
        </button>
        <ul id="kb-nav-list" class="kb-nav-list">
          {NAV_ITEMS.map((item) => {
            const current = item.active(lower)
            return (
              <li>
                <a
                  href={item.path === "" ? root : joinSegments(root, item.path)}
                  class={current ? "kb-nav-link active" : "kb-nav-link"}
                  aria-current={current ? "page" : undefined}
                  data-no-popover="true"
                  data-router-ignore={item.feed ? "true" : undefined}
                >
                  {item.label}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>
    )
  }
  Component.displayName = "KblogNavLinks"
  Component.css = style
  Component.afterDOMLoaded = script
  return Component
}

export default (() => NavLinks()) satisfies QuartzComponentConstructor
