// Syncs the vault, keeps syncing on every change, and serves the site with Quartz.
import { spawn } from "node:child_process"
import path from "node:path"
import chokidar from "chokidar"
import { isSkipped, repoRoot, report, syncContent, vaultPath } from "./sync-content.mjs"

const cache = new Map()
const sync = async () => report(await syncContent({ cache }))
let queue = Promise.resolve()
let timer

const watcher = chokidar.watch(vaultPath, {
  ignoreInitial: true,
  followSymlinks: false,
  ignored: (file) => path.relative(vaultPath, file).split(path.sep).some(isSkipped),
  awaitWriteFinish: { stabilityThreshold: 300, pollInterval: 100 },
})
watcher.on("all", () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    // A failed sync (say, an image not pasted yet) leaves content/ as it was.
    queue = queue.then(sync).catch((err) => console.error(err.message))
  }, 500)
})

try {
  await (queue = queue.then(sync))
} catch (err) {
  console.error(err.message)
  process.exit(1)
}

const quartz = spawn(
  process.execPath,
  [
    path.join(repoRoot, "quartz", "bootstrap-cli.mjs"),
    "build",
    "--serve",
    ...process.argv.slice(2),
  ],
  { cwd: repoRoot, stdio: "inherit" },
)
quartz.on("exit", (code) => process.exit(code ?? 1))
