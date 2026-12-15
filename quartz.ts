import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { applyKblog } from "./kblog"

const config = await applyKblog(await loadQuartzConfig())
export default config
// Unused by the build (core imports it only as a fallback); kept so the types resolve.
export const layout = await loadQuartzLayout()
