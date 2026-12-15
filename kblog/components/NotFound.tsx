import { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { concatenateResources } from "../../quartz/util/resources"
import style from "./styles/not-found.scss"

/**
 * Terminal-style 404. Wraps the core NotFound body (heading, message, home link and the
 * lower-case redirect script) in a prompt line, so it keeps working unchanged.
 */
export function wrapNotFound(
  original: (opts: undefined) => QuartzComponent,
): (opts: undefined) => QuartzComponent {
  let cached: QuartzComponent | undefined
  return (opts) => {
    if (cached) return cached
    const Original = original(opts)
    const Body: QuartzComponent = (props: QuartzComponentProps) => (
      <div class="kb-404">
        <p class="kb-404-cmd" aria-hidden="true">
          <span class="kb-404-prompt">kennu@kali</span>:<span class="kb-404-prompt">~$</span> cat
          ./this-page
        </p>
        {Original(props)}
        <p class="kb-404-cmd" aria-hidden="true">
          <span class="kb-404-prompt">kennu@kali</span>:<span class="kb-404-prompt">~$</span>{" "}
          <span class="cursor blink">_</span>
        </p>
      </div>
    )
    Body.displayName = "KblogNotFound"
    Body.css = concatenateResources(Original.css, style)
    Body.beforeDOMLoaded = Original.beforeDOMLoaded
    Body.afterDOMLoaded = Original.afterDOMLoaded
    cached = Body
    return Body
  }
}
