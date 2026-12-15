import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import sharp from "sharp"
import { syncContent } from "./sync-content.mjs"

const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#000" } })
  .png()
  .toBuffer()

function write(root, files) {
  for (const [rel, data] of Object.entries(files)) {
    const file = path.join(root, rel)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, data)
  }
}

const list = (dir) =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).replaceAll("\\", "/"))
    .sort()

function setup(t, files) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "kblog-sync-"))
  t.after(() => fs.rmSync(base, { recursive: true, force: true }))
  const root = path.join(base, "repo")
  const vault = path.join(base, "vault")
  fs.mkdirSync(root)
  write(vault, { "index.md": "---\ntitle: Home\n---\nhome\n", ...files })
  return { root, vault, content: path.join(root, "content") }
}

test("publishes non-draft pages and embedded images only, idempotently", async (t) => {
  const body = [
    "![[a b.png|300]]",
    "![alt](../assets/c%20d.png)",
    "`![[nope.png]]`",
    "```",
    "![[nope.png]]",
    "```",
    "> ```sh",
    "> ![[nope.png]]",
    "> ```",
    "%% ![[nope.png]] %%",
    "![x](https://example.com/x.png)",
  ].join("\r\n")
  const { root, vault, content } = setup(t, {
    "posts/p.md": `---\r\ntitle: P\r\n---\r\n${body}`,
    "posts/draft.md": "---\ndraft: true\n---\n![[secret.png]]",
    "private/x.md": "x",
    "assets/a b.png": png,
    "assets/c d.png": png,
    "assets/secret.png": png,
    "assets/unused.png": png,
  })
  write(content, { "old/stale.md": "stale" })

  const first = await syncContent({ root, vault })
  assert.deepEqual(list(content), ["assets/a b.webp", "assets/c d.webp", "index.md", "posts/p.md"])
  assert.deepEqual(first.removed, ["old/stale.md"])
  assert.equal(fs.existsSync(path.join(content, "old")), false)
  const page = fs.readFileSync(path.join(content, "posts/p.md"), "utf8")
  assert.match(page, /!\[\[a b\.webp\|300\]\]\n!\[alt\]\(\.\.\/assets\/c%20d\.webp\)/)
  assert.equal(page.match(/!\[\[nope\.png\]\]/g).length, 4)
  assert.match(page, /example\.com\/x\.png/)

  const second = await syncContent({ root, vault })
  assert.deepEqual([second.added, second.updated, second.removed], [[], [], []])
})

test("a missing image fails without touching content/", async (t) => {
  const { root, vault, content } = setup(t, { "p.md": "![[gone.png]]" })
  write(content, { "keep.md": "keep" })
  await assert.rejects(syncContent({ root, vault }), /missing image: gone\.png/)
  assert.deepEqual(list(content), ["keep.md"])
})

test("a vault without index.md fails without touching content/", async (t) => {
  const { root, vault, content } = setup(t, {})
  fs.unlinkSync(path.join(vault, "index.md"))
  write(content, { "keep.md": "keep" })
  await assert.rejects(syncContent({ root, vault }), /index\.md/)
  assert.deepEqual(list(content), ["keep.md"])
})

test("refuses a content/ that is a link, or holds one", async (t) => {
  const { root, vault, content } = setup(t, { "p.md": "---\ntitle: P\n---\np" })
  fs.symlinkSync(vault, content, "junction")
  await assert.rejects(syncContent({ root, vault }), /symlink or junction/)

  fs.unlinkSync(content)
  fs.mkdirSync(content)
  fs.symlinkSync(vault, path.join(content, "nested"), "junction")
  await assert.rejects(syncContent({ root, vault }), /symlink or junction/)
  assert.deepEqual(list(vault), ["index.md", "p.md"])
})

test("refuses a vault that overlaps content/", async (t) => {
  const { root, content } = setup(t, {})
  write(content, { "index.md": "x" })
  await assert.rejects(syncContent({ root, vault: content }), /overlap/)
  await assert.rejects(syncContent({ root, vault: root }), /overlap/)
})

test("refuses to publish an invalid post, but ignores an invalid draft", async (t) => {
  const { root, vault, content } = setup(t, {
    "Writeups/draft.md": "---\ndraft: true\n---\nHTB{x}",
  })
  await syncContent({ root, vault })
  write(vault, { "Writeups/bad.md": "---\ntitle: Bad\n---\nHTB{x}" })
  await assert.rejects(syncContent({ root, vault }), /Writeups\/bad\.md:4: flag/)
  assert.deepEqual(list(content), ["index.md"])
})
