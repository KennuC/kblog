import { QuartzComponent } from "../../quartz/components/types"
// @ts-ignore: esbuild bundles *.inline.ts files to a string
import lightboxScript from "./scripts/lightbox.inline"
// @ts-ignore: esbuild bundles *.inline.ts files to a string
import codeLabelScript from "./scripts/code-label.inline"
import style from "./styles/site-scripts.scss"

/**
 * Renders nothing. It exists to ship site-wide CSS and client scripts (lightbox, code
 * label/copy). It reaches the build through the KblogResources emitter, not the layout.
 */
const SiteScripts = (): QuartzComponent => {
  const Component: QuartzComponent = () => null
  Component.displayName = "KblogSiteScripts"
  Component.css = style
  Component.afterDOMLoaded = [lightboxScript, codeLabelScript]
  return Component
}

export default SiteScripts
