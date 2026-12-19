import { useCallback, useEffect, useRef, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Autoplay timer for a slideshow.
 *
 * - Calls onAdvance(nextIndex) (wrapping) once `delay` ms of *unpaused* time
 *   have elapsed on the current slide.
 * - Any change to `index` (manual navigation included) restarts the timer.
 * - Paused while `paused` is true, the tab is hidden, or playing is false;
 *   elapsed time is kept across pauses, so it resumes where it left off.
 * - Off by default under prefers-reduced-motion; disabled when count < 2.
 *
 * Returns { playing, toggle, setPlaying, progress } where progress is 0..1.
 */
export default function useAutoplay({
  count,
  index,
  onAdvance,
  delay = 5000,
  paused = false,
}) {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [progress, setProgress] = useState(0)

  const enabled = count > 1
  const running = enabled && playing && !paused

  const onAdvanceRef = useRef(onAdvance)
  const stateRef = useRef({ index, count, delay, running })
  useEffect(() => {
    onAdvanceRef.current = onAdvance
    stateRef.current = { index, count, delay, running }
  })

  useEffect(() => {
    if (!enabled) return undefined

    let frame = 0
    let last = performance.now()
    let elapsed = 0
    let seenIndex = stateRef.current.index
    let fired = false

    const tick = (now) => {
      const s = stateRef.current
      const dt = now - last
      last = now

      if (s.index !== seenIndex) {
        seenIndex = s.index
        elapsed = 0
        fired = false
      }

      if (s.running && !document.hidden && !fired) {
        elapsed += dt
        if (elapsed >= s.delay) {
          elapsed = s.delay
          fired = true
          onAdvanceRef.current?.((s.index + 1) % s.count)
        }
      }

      setProgress(Math.min(1, elapsed / s.delay))
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [enabled])

  const toggle = useCallback(() => setPlaying((p) => !p), [])

  return {
    playing: enabled && playing,
    toggle,
    setPlaying,
    progress: enabled ? progress : 0,
  }
}
