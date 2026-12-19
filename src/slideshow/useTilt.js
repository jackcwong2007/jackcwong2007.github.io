import { useEffect } from 'react'

// Pointer-driven 3D tilt. Writes CSS custom properties on the element
// (--tilt-x, --tilt-y in deg; --glare-x, --glare-y in %) via rAF — no re-renders.
// Pair with the .fx-tilt / .fx-glare classes from effects.css.
export default function useTilt(ref, { max = 6 } = {}) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    let pending = null

    const apply = () => {
      frame = 0
      if (!pending) return
      const { x, y } = pending
      el.style.setProperty('--tilt-x', `${((0.5 - y) * 2 * max).toFixed(2)}deg`)
      el.style.setProperty('--tilt-y', `${((x - 0.5) * 2 * max).toFixed(2)}deg`)
      el.style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`)
      el.style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`)
    }

    const onMove = (e) => {
      if (e.pointerType === 'touch') return
      const rect = el.getBoundingClientRect()
      pending = {
        x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
        y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
      }
      el.classList.add('is-tilting')
      if (!frame) frame = requestAnimationFrame(apply)
    }

    const onLeave = () => {
      pending = null
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      el.classList.remove('is-tilting')
      el.style.setProperty('--tilt-x', '0deg')
      el.style.setProperty('--tilt-y', '0deg')
      el.style.setProperty('--glare-x', '50%')
      el.style.setProperty('--glare-y', '50%')
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ref, max])
}
