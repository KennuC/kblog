import { QuartzEmitterPlugin } from "../../quartz/plugins/types"
import { QuartzComponent } from "../../quartz/components/types"

/**
 * Writes no files. Quartz's ComponentResources emitter collects CSS and scripts from every
 * emitter's getQuartzComponents(), so listing components here ships their resources on
 * every page without placing them in a layout slot.
 *
 * (Overrides passed to loadQuartzLayout() in quartz.ts do not reach the build: the page
 * dispatcher is created inside loadQuartzConfig() from its own loadQuartzLayout() call.)
 */
export const KblogResources: QuartzEmitterPlugin<{ components: QuartzComponent[] }> = (opts) => {
  const components = opts?.components ?? []
  return {
    name: "KblogResources",
    getQuartzComponents() {
      return components
    },
    async emit() {
      return []
    },
  }
}
