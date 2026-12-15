// Skill and tool filter chips for the writeup list. A card shows when it has every selected
// chip. Set up on every Quartz "nav" event, so the filters work after navigating away and back.

function setupWriteupFilter() {
  for (const list of document.querySelectorAll<HTMLElement>(".writeup-list")) {
    const filters = list.querySelector<HTMLElement>(".wl-filters")
    if (!filters) continue
    filters.hidden = false

    const chips = [...filters.querySelectorAll<HTMLButtonElement>(".wl-chip")]
    const cards = [...list.querySelectorAll<HTMLElement>(".wl-card")]
    const count = filters.querySelector<HTMLElement>(".wl-count")
    const clear = filters.querySelector<HTMLButtonElement>(".wl-clear")
    const empty = list.querySelector<HTMLElement>(".wl-empty")

    const split = (v: string | undefined) => (v ? v.split("|") : [])
    const selected = (kind: string) =>
      chips
        .filter((c) => c.dataset.kind === kind && c.getAttribute("aria-pressed") === "true")
        .map((c) => c.dataset.value ?? "")

    const apply = () => {
      const skills = selected("skill")
      const tools = selected("tool")
      let shown = 0
      for (const card of cards) {
        const has = split(card.dataset.skills)
        const used = split(card.dataset.tools)
        const match = skills.every((s) => has.includes(s)) && tools.every((t) => used.includes(t))
        card.hidden = !match
        if (match) shown++
      }
      if (count) count.textContent = `${shown} of ${cards.length} writeups`
      if (clear) clear.hidden = skills.length + tools.length === 0
      if (empty) empty.hidden = shown !== 0
    }

    const onChip = (e: Event) => {
      const chip = e.currentTarget as HTMLButtonElement
      chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true"))
      apply()
    }
    const onClear = () => {
      for (const c of chips) c.setAttribute("aria-pressed", "false")
      apply()
      chips[0]?.focus()
    }

    for (const c of chips) {
      c.setAttribute("aria-pressed", "false")
      c.addEventListener("click", onChip)
    }
    clear?.addEventListener("click", onClear)
    window.addCleanup(() => {
      for (const c of chips) c.removeEventListener("click", onChip)
      clear?.removeEventListener("click", onClear)
    })
    apply()
  }
}

document.addEventListener("nav", setupWriteupFilter)
