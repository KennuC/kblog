import { registerCondition } from "../quartz/plugins/loader/conditions"
import { isWriteup } from "./schema"

// Registered when kblog is imported, before loadQuartzConfig() resolves `condition:` names.
// `not-writeup` hides the generic reading-time line on writeups: the WriteupCard shows it.
registerCondition("not-writeup", (props) => {
  const rel = props.fileData.relativePath
  return !(rel && isWriteup(rel))
})

// The homepage has its own hero, so it drops the article title and the reading-time line.
registerCondition("not-writeup-or-home", (props) => {
  const rel = props.fileData.relativePath
  return props.fileData.slug !== "index" && !(rel && isWriteup(rel))
})
