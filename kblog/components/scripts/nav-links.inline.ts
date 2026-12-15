// Mobile menu for the sidebar navigation. Without JS the links stay visible (the CSS only
// collapses the list once this script has added `.js` to the nav).
// Runs on every Quartz "nav" event, so it also works after SPA navigation.

function setupNavLinks() {
  for (const nav of document.querySelectorAll<HTMLElement>(".kb-nav")) {
    const button = nav.querySelector<HTMLButtonElement>(".kb-nav-toggle")
    if (!button) continue
    nav.classList.add("js")

    const setOpen = (open: boolean) => {
      nav.classList.toggle("open", open)
      button.setAttribute("aria-expanded", String(open))
    }
    setOpen(false)

    const onClick = () => setOpen(button.getAttribute("aria-expanded") !== "true")
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setOpen(false)
        button.focus()
      }
    }
    const onOutside = (e: MouseEvent) => {
      if (e.target instanceof Node && !nav.contains(e.target)) setOpen(false)
    }

    button.addEventListener("click", onClick)
    nav.addEventListener("keydown", onKey)
    document.addEventListener("click", onOutside)
    window.addCleanup(() => {
      button.removeEventListener("click", onClick)
      nav.removeEventListener("keydown", onKey)
      document.removeEventListener("click", onOutside)
    })
  }
}

document.addEventListener("nav", setupNavLinks)
