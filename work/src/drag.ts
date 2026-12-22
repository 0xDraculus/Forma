import type { PointerEvent as ReactPointerEvent } from 'react'

// Keep ordinary taps, keyboard activation and scroll gestures independent from dragging.
export function dragTo(
  target: 'date' | 'day' | 'entry',
  title: string,
  commit: (destination: string) => void,
) {
  return (event: ReactPointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    const source = event.currentTarget
    const { clientX: x, clientY: y, pointerId } = event
    let hover: HTMLElement | null = null
    let badge: HTMLElement | null = null
    const cancel = new AbortController()
    const options = { signal: cancel.signal }
    const find = (e: PointerEvent) =>
      document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-drop="' + target + '"]') ?? null
    function cleanup() {
      cancel.abort()
      hover?.classList.remove('drop')
      source.classList.remove('moving')
      badge?.remove()
    }
    function move(e: PointerEvent) {
      if (e.pointerId !== pointerId) return
      if (!badge) {
        if (Math.hypot(e.clientX - x, e.clientY - y) < 7) return
        badge = document.createElement('div')
        badge.className = 'dragBadge'
        badge.textContent = title
        badge.setAttribute('aria-hidden', 'true')
        document.body.append(badge)
        source.classList.add('moving')
      }
      badge.style.transform = 'translate(' + (e.clientX + 8) + 'px,' + (e.clientY + 8) + 'px)'
      const node = find(e)
      if (node !== hover) {
        hover?.classList.remove('drop')
        node?.classList.add('drop')
        hover = node
      }
      if (e.clientY < 42) window.scrollBy(0, -20)
      else if (e.clientY > innerHeight - 42) window.scrollBy(0, 20)
    }
    function end(e: PointerEvent) {
      if (e.pointerId !== pointerId) return
      const value = find(e)?.dataset.destination
      cleanup()
      if (!badge) return
      const suppress = (click: MouseEvent) => {
        click.stopPropagation()
        click.preventDefault()
      }
      window.addEventListener('click', suppress, { once: true, capture: true })
      window.setTimeout(() => window.removeEventListener('click', suppress, true), 120)
      if (value) commit(value)
    }
    window.addEventListener('pointermove', move, options)
    window.addEventListener('pointerup', end, options)
    window.addEventListener('pointercancel', cleanup, options)
    window.addEventListener('blur', cleanup, options)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') cleanup()
      },
      options,
    )
  }
}
