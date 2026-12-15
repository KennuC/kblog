import { QuartzConfig } from "../quartz/cfg"
import SiteScripts from "./components/SiteScripts"
import { KblogResources } from "./emitters/site-resources"
import { FigureCaptions } from "./transformers/figure-captions"
import { ImageLoading } from "./transformers/image-loading"
import { applyKblogLayout } from "./layout"

/**
 * Adds kblog's own plugins to the config that quartz.ts loads. All site customisation in
 * code lives under kblog/; Quartz core files stay at upstream.
 *
 * - Transformers run after every plugin from quartz.config.yaml (images already exist).
 * - Components listed in KblogResources ship their CSS and scripts on every page.
 * - applyKblogLayout adds the sidebar navigation and the writeup list (kblog/layout.tsx).
 */
export async function applyKblog(config: QuartzConfig): Promise<QuartzConfig> {
  config.plugins.transformers.push(FigureCaptions(), ImageLoading())
  config.plugins.emitters.push(KblogResources({ components: [SiteScripts()] }))
  await applyKblogLayout(config)
  return config
}
