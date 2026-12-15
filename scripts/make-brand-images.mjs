// Regenerates quartz/static/icon.png and og-image.png (the default social card) from the
// dark palette in quartz.config.yaml. Run: node scripts/make-brand-images.mjs
import sharp from "sharp"
import { readFileSync } from "node:fs"

const cfg = readFileSync("quartz.config.yaml", "utf8")
const block = cfg.split("darkMode:")[1]
const pick = (k) => block.match(new RegExp(`\\n\\s+${k}: "(#[0-9a-fA-F]{6})"`))[1]
const bg = pick("light"),
  accent = pick("secondary"),
  fg = pick("dark"),
  muted = pick("gray")

const mark = (s, ox, oy) => `
  <polyline points="${ox + 0.2 * s},${oy + 0.3 * s} ${ox + 0.45 * s},${oy + 0.5 * s} ${ox + 0.2 * s},${oy + 0.7 * s}"
    fill="none" stroke="${accent}" stroke-width="${0.09 * s}" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="${ox + 0.54 * s}" y="${oy + 0.64 * s}" width="${0.26 * s}" height="${0.09 * s}" rx="${0.02 * s}" fill="${accent}"/>`

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="40" fill="${bg}"/>${mark(200, 0, 0)}</svg>`
await sharp(Buffer.from(icon)).png().toFile("quartz/static/icon.png")

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${bg}"/><rect width="14" height="630" fill="${accent}"/>
  ${mark(160, 72, 72)}
  <text x="72" y="360" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-weight="700" font-size="84" fill="${fg}">Kennu</text>
  <text x="72" y="440" font-family="Consolas, 'DejaVu Sans Mono', monospace" font-size="40" fill="${accent}">Offensive Security Portfolio</text>
  <text x="72" y="520" font-family="'Segoe UI', 'DejaVu Sans', sans-serif" font-size="32" fill="${muted}">HTB Academy methodology writeups</text>
</svg>`
await sharp(Buffer.from(og)).png().toFile("quartz/static/og-image.png")
