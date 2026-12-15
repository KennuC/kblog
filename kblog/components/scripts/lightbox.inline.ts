// Click or press Enter/Space on an article image to view it full size.
// Esc, the close button or a click on the backdrop closes it, and focus goes back to the image.
// Set up on every Quartz "nav" event, so it also works after SPA navigation.

const TRIGGER_SELECTOR = "article img:not(a img)"

let overlay: HTMLElement | null = null
let returnFocus: HTMLElement | null = null

function captionFor(img: HTMLImageElement): string {
  const figcaption = img.closest("figure")?.querySelector("figcaption")
  return (figcaption?.textContent ?? img.alt ?? "").trim()
}

function closeLightbox(): void {
  if (!overlay) return
  overlay.remove()
  overlay = null
  document.removeEventListener("keydown", onOverlayKeydown, true)
  document.body.classList.remove("lightbox-open")
  returnFocus?.focus()
  returnFocus = null
}

function onOverlayKeydown(e: KeyboardEvent): void {
  if (!overlay) return
  if (e.key === "Escape") {
    e.preventDefault()
    e.stopPropagation()
    closeLightbox()
  } else if (e.key === "Tab") {
    // The close button is the only control: keep focus inside the dialog.
    e.preventDefault()
    overlay.querySelector<HTMLElement>(".lightbox-close")?.focus()
  }
}

function openLightbox(img: HTMLImageElement): void {
  closeLightbox()
  returnFocus = img

  const caption = captionFor(img)
  const dialog = document.createElement("div")
  dialog.className = "lightbox-overlay"
  dialog.setAttribute("role", "dialog")
  dialog.setAttribute("aria-modal", "true")
  dialog.setAttribute("aria-label", caption ? `Image: ${caption}` : "Image")

  const close = document.createElement("button")
  close.type = "button"
  close.className = "lightbox-close"
  close.setAttribute("aria-label", "Close image")
  close.textContent = "×"

  const frame = document.createElement("figure")
  frame.className = "lightbox-frame"

  const big = document.createElement("img")
  big.className = "lightbox-image"
  big.src = img.currentSrc || img.src
  big.alt = img.alt
  frame.appendChild(big)

  if (caption) {
    const figcaption = document.createElement("figcaption")
    figcaption.textContent = caption
    frame.appendChild(figcaption)
  }

  dialog.append(close, frame)
  // Any click closes: the backdrop, the image or the button.
  dialog.addEventListener("click", closeLightbox)

  document.body.appendChild(dialog)
  document.body.classList.add("lightbox-open")
  document.addEventListener("keydown", onOverlayKeydown, true)
  overlay = dialog
  close.focus()
}

function setupLightbox(): void {
  const images = document.querySelectorAll<HTMLImageElement>(TRIGGER_SELECTOR)
  for (const img of images) {
    if (img.closest(".popover")) continue
    img.tabIndex = 0
    img.setAttribute("role", "button")
    img.setAttribute("aria-haspopup", "dialog")
    const label = captionFor(img)
    img.setAttribute("aria-label", label ? `Enlarge image: ${label}` : "Enlarge image")

    const onClick = () => openLightbox(img)
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        openLightbox(img)
      }
    }
    img.addEventListener("click", onClick)
    img.addEventListener("keydown", onKeydown)
    window.addCleanup(() => {
      img.removeEventListener("click", onClick)
      img.removeEventListener("keydown", onKeydown)
    })
  }
}

document.addEventListener("nav", setupLightbox)
// Leaving the page (SPA navigation) closes an open lightbox without moving focus.
document.addEventListener("prenav", () => {
  returnFocus = null
  closeLightbox()
})
