import { CustomOgImages, type SocialImageOptions } from "../.quartz/plugins"

type Theme = {
  colors: Record<"lightMode" | "darkMode", Record<string, string>>
  typography: { header: string | { name: string }; body: string | { name: string } }
}
const fontName = (f: string | { name: string }) => (typeof f === "string" ? f : f.name)

/**
 * Social card: terminal-style, always on the dark palette from `theme.colors`.
 * Shows the module (writeups) or site name, the title, the description and the site name.
 * Registered on import as an option override for the og-image plugin (quartz.config.yaml keeps it
 * enabled); quartz.ts imports ./kblog before it loads the config.
 */
function registerOgCard() {
  CustomOgImages({
    colorScheme: "darkMode",
    defaultDescription: "Offensive security writeups and portfolio.",
    imageStructure: (({ cfg, title, description, fileData }) => {
      const theme = cfg.theme as unknown as Theme
      const c = theme.colors.darkMode
      const mono = fontName(theme.typography.header)
      const body = fontName(theme.typography.body)
      const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
      const module = typeof fm.module === "string" ? fm.module : ""
      const tier = fm.tier !== undefined ? `Tier ${fm.tier}` : ""
      const difficulty = typeof fm.difficulty === "string" ? fm.difficulty : ""
      const meta = [module ? `HTB Academy / ${module}` : "", tier, difficulty]
        .filter(Boolean)
        .join("  ·  ")
      const site = (cfg.pageTitle ?? "Kennu").split("|")[0].trim()
      const small = title.length > 32
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            padding: "56px 64px",
            backgroundColor: c.light,
            borderLeft: `14px solid ${c.secondary}`,
            fontFamily: body,
          }}
        >
          <div style={{ display: "flex", fontFamily: mono, fontSize: 30, color: c.secondary }}>
            {`${site.toLowerCase()}@kali:~$ cat ${fileData.slug === "index" ? "README" : "writeup"}`}
          </div>
          {meta ? (
            <div
              style={{
                display: "flex",
                marginTop: 28,
                fontFamily: mono,
                fontSize: 28,
                color: c.gray,
              }}
            >
              {meta}
            </div>
          ) : null}
          <div style={{ display: "flex", marginTop: 24, flex: 1 }}>
            <div
              style={{
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 3,
                overflow: "hidden",
                fontFamily: mono,
                fontWeight: 700,
                fontSize: small ? 60 : 72,
                lineHeight: 1.2,
                color: c.dark,
              }}
            >
              {title}
            </div>
          </div>
          <div
            style={{
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 3,
              overflow: "hidden",
              fontSize: 32,
              lineHeight: 1.4,
              color: c.darkgray,
            }}
          >
            {description}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 32,
              paddingTop: 24,
              borderTop: `2px solid ${c.lightgray}`,
              fontFamily: mono,
              fontSize: 26,
              color: c.gray,
            }}
          >
            {cfg.pageTitle}
          </div>
        </div>
      )
    }) satisfies SocialImageOptions["imageStructure"],
  })
}

// Overrides must exist before loadQuartzConfig() builds the plugins, so register on import.
registerOgCard()
