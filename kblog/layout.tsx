import { QuartzConfig } from "../quartz/cfg"
import { QuartzComponent, QuartzComponentProps } from "../quartz/components/types"
import { loadQuartzLayout } from "../quartz/plugins/loader/config-loader"
import { PageTypeDispatcher } from "../quartz/plugins/pageTypes/dispatcher"
import { concatenateResources } from "../quartz/util/resources"
import Hero from "./components/Hero"
import HomeWriteups from "./components/HomeWriteups"
import NavLinks from "./components/NavLinks"
import WriteupCard from "./components/WriteupCard"
import { WriteupList } from "./components/WriteupList"

/**
 * Site navigation and the writeup listing.
 *
 * - NavLinks goes into every left sidebar, after the search box and before the toolbar
 *   (theme and reader toggles), which is the last entry of `left`.
 * - WriteupCard goes last in every non-empty `beforeBody` (after the title and reading-time
 *   line, which `not-writeup` hides on writeups).
 * - Hero (beforeBody) and HomeWriteups (afterBody) render on the homepage only.
 * - The dispatcher built inside loadQuartzConfig() is replaced by one with that layout.
 * - FolderPage and TagPage keep generating their virtual pages; only their body changes.
 *   `writeups/` and tag pages show WriteupList, everything else keeps the original body.
 */
export async function applyKblogLayout(config: QuartzConfig): Promise<void> {
  const layout = await loadQuartzLayout()
  const nav = NavLinks()
  const card = WriteupCard()
  const hero = Hero()
  const home = HomeWriteups()
  for (const l of [layout.defaults, ...Object.values(layout.byPageType)]) {
    // the card renders only on writeups, so it can sit in every content layout
    if (l.beforeBody && l.beforeBody.length > 0) {
      // hero and home sections render on the homepage only
      l.beforeBody = [...l.beforeBody, hero, card]
      l.afterBody = [...(l.afterBody ?? []), home]
    }
    if (!l.left || l.left.length === 0) continue // 404 has no sidebar
    const i = Math.max(l.left.length - 1, 0)
    l.left = [...l.left.slice(0, i), nav, ...l.left.slice(i)]
  }

  const emitters = config.plugins.emitters
  const at = emitters.findIndex((e) => e.name === "PageTypeDispatcher")
  const dispatcher = PageTypeDispatcher({
    defaults: layout.defaults,
    byPageType: layout.byPageType,
  })
  if (at >= 0) emitters[at] = dispatcher
  else emitters.push(dispatcher)

  for (const pt of config.plugins.pageTypes ?? []) {
    if (pt.name === "FolderPage") pt.body = listBody(pt.body, "folder")
    if (pt.name === "TagPage") pt.body = listBody(pt.body, "tag")
  }
}

function listBody(
  original: (opts: undefined) => QuartzComponent,
  kind: "folder" | "tag",
): (opts: undefined) => QuartzComponent {
  let cached: QuartzComponent | undefined
  return (opts) => {
    if (cached) return cached
    const Original = original(opts)
    const Body: QuartzComponent = (props: QuartzComponentProps) => {
      const slug = props.fileData.slug ?? ""
      if (kind === "folder" && slug.toLowerCase() === "writeups/index") {
        return <WriteupList {...props} />
      }
      if (kind === "tag" && slug.startsWith("tags/") && slug !== "tags/index") {
        return <WriteupList {...props} tag={slug.slice("tags/".length)} />
      }
      return <Original {...props} />
    }
    Body.displayName = "KblogListBody"
    Body.css = concatenateResources(Original.css, WriteupList.css)
    Body.beforeDOMLoaded = Original.beforeDOMLoaded
    Body.afterDOMLoaded = concatenateResources(Original.afterDOMLoaded, WriteupList.afterDOMLoaded)
    cached = Body
    return Body
  }
}
