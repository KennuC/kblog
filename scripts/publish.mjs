// sync -> verify -> commit content/ -> push the current branch (after a y/N prompt).
import { execFileSync, execSync } from "node:child_process"
import { createInterface } from "node:readline/promises"
import { repoRoot, report, syncContent } from "./sync-content.mjs"

const git = (args, options = {}) =>
  execFileSync("git", args, { cwd: repoRoot, encoding: "utf8", ...options })

async function main() {
  const branch = git(["branch", "--show-current"]).trim()
  if (!branch) throw new Error("Not on a branch (detached HEAD).")

  report(await syncContent())
  execSync("npm run verify", { cwd: repoRoot, stdio: "inherit" })

  git(["add", "--", "content"])
  const fields = git(["diff", "--cached", "--name-status", "--no-renames", "-z", "--", "content"])
    .split("\0")
    .filter(Boolean)
  const changes = []
  for (let i = 0; i < fields.length; i += 2)
    changes.push({ status: fields[i], file: fields[i + 1] })

  if (changes.length) {
    const verbs = { A: "added", D: "removed" }
    const pages = changes.filter((c) => c.file.endsWith(".md"))
    const names = pages.map((c) => c.file.slice("content/".length, -".md".length))
    const subject = !pages.length
      ? "publish: update images"
      : `publish: ${names.length > 3 ? `${names.length} pages` : names.join(", ")}`
    const body = pages.map((c, i) => `- ${verbs[c.status] ?? "updated"}: ${names[i]}`).join("\n")
    git(["commit", "-F", "-", "--", "content"], {
      input: `${subject}\n\n${body}\n`,
      stdio: ["pipe", "inherit", "inherit"],
    })
  } else {
    console.log("No content changes to commit.")
  }

  const other = git(["status", "--porcelain"]).trimEnd()
  if (other) console.log(`\nUncommitted files that will NOT be published:\n${other}`)

  const unpushed = git(["log", "--oneline", "HEAD", "--not", "--remotes=origin"]).trimEnd()
  if (!unpushed) return console.log("\nNothing to push.")
  console.log(`\nCommits to push:\n${unpushed}`)

  const live =
    branch === "v5" ? " (this deploys the live site)" : " (the live site deploys from v5)"
  let answer = ""
  if (process.stdin.isTTY) {
    const prompt = createInterface({ input: process.stdin, output: process.stdout })
    answer = await prompt.question(`\nPush ${branch} to origin${live}? [y/N] `)
    prompt.close()
  }
  if (!/^y(es)?$/i.test(answer.trim())) return console.log("Not pushed.")
  git(["push", "-u", "origin", branch], { stdio: "inherit" })
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
