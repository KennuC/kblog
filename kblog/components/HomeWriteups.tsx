import { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { classNames } from "../../quartz/util/lang"
import { FullSlug, resolveRelative } from "../../quartz/util/path"
import { concatenateResources } from "../../quartz/util/resources"
import { Card, WriteupList, writeupsFrom } from "./WriteupList"
import style from "./styles/home-writeups.scss"

const FEATURED_MAX = 3
const LATEST_MAX = 5

/**
 * Homepage sections, both read from writeup frontmatter: "Featured" (`featured: true`, up to
 * 3, newest first) and "Latest" (the newest 5 writeups not already featured). Nothing is
 * hard-coded; renders only on the homepage.
 */
const HomeWriteups = (): QuartzComponent => {
  const Component: QuartzComponent = ({
    fileData,
    allFiles,
    displayClass,
  }: QuartzComponentProps) => {
    if (fileData.slug !== "index") return null
    const from = fileData.slug as FullSlug
    const all = writeupsFrom(allFiles)
    const featured = all.filter((p) => p.frontmatter?.featured === true).slice(0, FEATURED_MAX)
    const latest = all.filter((p) => !featured.includes(p)).slice(0, LATEST_MAX)
    const section = (id: string, heading: string, pages: typeof all) =>
      pages.length === 0 ? null : (
        <section class="kb-home-section" aria-labelledby={id}>
          <h2 id={id}>{heading}</h2>
          <ul class="wl-cards">
            {pages.map((p) => (
              <Card page={p} from={from} />
            ))}
          </ul>
        </section>
      )
    return (
      <div class={classNames(displayClass, "writeup-list", "kb-home")}>
        {section("kb-featured", "Featured", featured)}
        {section("kb-latest", "Latest", latest)}
        <p class="kb-home-more">
          <a href={resolveRelative(from, "writeups/" as FullSlug)} class="internal">
            All writeups
          </a>
        </p>
      </div>
    )
  }
  Component.displayName = "KblogHomeWriteups"
  Component.css = concatenateResources(WriteupList.css, style)
  return Component
}

export default HomeWriteups
