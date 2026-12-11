// Each code block gets one control: a button showing the language, which copies the code.
// The syntax-highlighting plugin's own copy button is turned off (clipboard: false).
// Set up on every Quartz "nav" and "render" event, so it also works after SPA navigation.

const LANG_LABELS: Record<string, string> = {
  bash: "Shell",
  sh: "Shell",
  shell: "Shell",
  zsh: "Zsh",
  powershell: "PowerShell",
  pwsh: "PowerShell",
  ps1: "PowerShell",
  cmd: "CMD",
  bat: "Batch",
  python: "Python",
  py: "Python",
  javascript: "JavaScript",
  js: "JavaScript",
  typescript: "TypeScript",
  ts: "TypeScript",
  json: "JSON",
  yaml: "YAML",
  yml: "YAML",
  toml: "TOML",
  xml: "XML",
  html: "HTML",
  css: "CSS",
  sql: "SQL",
  c: "C",
  cpp: "C++",
  csharp: "C#",
  cs: "C#",
  go: "Go",
  rust: "Rust",
  java: "Java",
  ruby: "Ruby",
  php: "PHP",
  perl: "Perl",
  lua: "Lua",
  markdown: "Markdown",
  md: "Markdown",
  text: "Text",
  txt: "Text",
  plaintext: "Text",
  http: "HTTP",
  diff: "Diff",
  log: "Log",
  ini: "INI",
  conf: "Config",
  dockerfile: "Dockerfile",
  nginx: "Nginx",
  apache: "Apache",
  regex: "Regex",
  graphql: "GraphQL",
  ftp: "FTP",
  smb: "SMB",
  mysql: "MySQL",
  psql: "PostgreSQL",
  nmap: "Nmap",
  curl: "curl",
  hashcat: "Hashcat",
  john: "John the Ripper",
  sqlmap: "SQLMap",
  msfconsole: "Metasploit",
}

function prettyLabel(lang: string): string {
  const key = lang.toLowerCase()
  if (LANG_LABELS[key]) return LANG_LABELS[key]
  if (!key) return "Code"
  return key.charAt(0).toUpperCase() + key.slice(1)
}

function codeSource(code: HTMLElement): string {
  const raw = code.dataset.clipboard
  if (raw) {
    try {
      return JSON.parse(raw) as string
    } catch {}
  }
  return code.textContent ?? ""
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {}
  }
  const ta = document.createElement("textarea")
  ta.value = text
  ta.setAttribute("readonly", "")
  ta.style.position = "fixed"
  ta.style.opacity = "0"
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand("copy")
  } catch {}
  ta.remove()
  return ok
}

function labelCodeBlocks(): void {
  for (const pre of document.querySelectorAll<HTMLPreElement>("pre")) {
    const code = pre.querySelector<HTMLElement>(":scope > code")
    if (!code || code.classList.contains("mermaid")) continue
    // One control per block: never add a second one.
    if (pre.querySelector(":scope > .code-lang-label")) continue

    const label = prettyLabel(pre.dataset.language ?? code.dataset.language ?? "")
    const button = document.createElement("button")
    button.type = "button"
    button.className = "code-lang-label"
    button.textContent = label
    const idleLabel = `Copy ${label} code`
    button.setAttribute("aria-label", idleLabel)
    button.title = "Copy code"

    let timer: number | undefined
    const onClick = async () => {
      const ok = await copyText(codeSource(code))
      const state = ok ? "Copied" : "Copy failed"
      button.textContent = state
      button.setAttribute("aria-label", state)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        button.textContent = label
        button.setAttribute("aria-label", idleLabel)
      }, 1500)
    }
    button.addEventListener("click", onClick)
    window.addCleanup(() => {
      button.removeEventListener("click", onClick)
      window.clearTimeout(timer)
    })
    pre.appendChild(button)
  }
}

document.addEventListener("nav", labelCodeBlocks)
document.addEventListener("render", labelCodeBlocks)
