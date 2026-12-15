import { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { classNames } from "../../quartz/util/lang"
import { FullSlug, resolveRelative } from "../../quartz/util/path"
import style from "./styles/hero.scss"

type Fm = Record<string, unknown>
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "")

/**
 * Terminal hero for the homepage only. Everything comes from index.md frontmatter
 * (`role`, `focus`, `github`, `linkedin`); the intro paragraph is the page body.
 */
const Hero = (): QuartzComponent => {
  const Component: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
    if (fileData.slug !== "index") return null
    const fm = (fileData.frontmatter ?? {}) as Fm
    const from = fileData.slug as FullSlug
    const role = text(fm.role)
    const focus = text(fm.focus)
    const links: { label: string; href: string; external: boolean }[] = [
      { label: "Writeups", href: resolveRelative(from, "writeups/" as FullSlug), external: false },
      { label: "About", href: resolveRelative(from, "about" as FullSlug), external: false },
    ]
    if (text(fm.github)) links.push({ label: "GitHub", href: text(fm.github), external: true })
    if (text(fm.linkedin))
      links.push({ label: "LinkedIn", href: text(fm.linkedin), external: true })

    return (
      <section class={classNames(displayClass, "kb-hero")} aria-label="Introduction">
        <h1 class="kb-hero-name">
          {String(fm.title ?? "Kennu")
            .split("|")[0]
            .trim()}
        </h1>
        <div class="kb-term">
          <p>
            <span class="kb-prompt">kennu@kali</span>
            <span class="kb-sep">:</span>
            <span class="kb-path">~$</span> whoami
          </p>
          {role ? <p class="kb-out">{role}</p> : null}
          <p>
            <span class="kb-prompt">kennu@kali</span>
            <span class="kb-sep">:</span>
            <span class="kb-path">~$</span> cat focus.txt
          </p>
          {focus ? <p class="kb-out">{focus}</p> : null}
          <p aria-hidden="true">
            <span class="kb-prompt">kennu@kali</span>
            <span class="kb-sep">:</span>
            <span class="kb-path">~$</span> <span class="cursor blink">_</span>
          </p>
        </div>
        <ul class="kb-hero-links" aria-label="Quick links">
          {links.map((l) => (
            <li>
              <a
                href={l.href}
                class={l.external ? "external" : "internal"}
                {...(l.external ? { target: "_blank", rel: "noopener" } : {})}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    )
  }
  Component.displayName = "KblogHero"
  Component.css = style
  return Component
}

export default Hero
