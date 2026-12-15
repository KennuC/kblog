import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { validatePage } from "./validate-content"

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures")
const check = (rel: string) => validatePage(fs.readFileSync(path.join(fixtures, rel), "utf8"), rel)

test("the valid fixture passes", () => {
  assert.deepEqual(check("Writeups/valid.md"), [])
})

test("the invalid fixture fails every rule, with file:line", () => {
  const at = check("Writeups/invalid.md").map((e) => e.match(/^Writeups\/invalid\.md:(\d+): (.*)/)!)
  assert.deepEqual(
    at.map(([, line, message]) => `${line} ${message.match(/`(\w+)`|flag|TODO|question/)![0]}`),
    [
      "1 `title`",
      "1 `module`",
      "2 `date`",
      "3 `description`",
      "4 `tier`",
      "5 `difficulty`",
      "6 `tags`",
      "7 `tools`",
      "8 `featured`",
      "11 question",
      "13 question",
      "15 flag",
      "17 TODO",
    ],
  )
})

test("pages outside Writeups/ need only a title", () => {
  assert.deepEqual(validatePage("---\ntitle: About\n---\nhi", "about.md"), [])
  assert.deepEqual(validatePage("hi", "about.md"), ["about.md:1: missing `title`"])
})
