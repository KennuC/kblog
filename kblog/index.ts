import { QuartzConfig } from "../quartz/cfg"
import SiteScripts from "./components/SiteScripts"
import { KblogResources } from "./emitters/site-resources"
import { FigureCaptions } from "./transformers/figure-captions"
import { ImageLoading } from "./transformers/image-loading"

/**
 * Adds kblog's own plugins to the config that quartz.ts loads. All site customisation in
 * code lives under kblog/; Quartz core files stay at upstream.
 *
 * - Transformers run after every plugin from quartz.config.yaml (images already exist).
 * - Components listed in KblogResources ship their CSS and scripts on every page.
 */
export function applyKblog(config: QuartzConfig): QuartzConfig {
  config.plugins.transformers.push(FigureCaptions(), ImageLoading())
  config.plugins.emitters.push(KblogResources({ components: [SiteScripts()] }))
  return config
}
