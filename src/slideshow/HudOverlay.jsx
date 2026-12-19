import { useEffect, useState } from 'react'
import './effects.css'

const clockFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const pad = (n) => String(n).padStart(2, '0')

function OttawaClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return <span className="hud-clock">{clockFormat.format(now)}</span>
}

// Decorative HUD drawn over the slideshow image. Purely visual (aria-hidden,
// pointer-events: none). Leaves bottom-center and the left/right middle clear
// for dots, progress and arrows.
export default function HudOverlay({ index = 0, total = 1, label = 'CARLETON U' }) {
  return (
    <div className="hud" aria-hidden="true">
      <span className="hud-corner hud-corner-tl" />
      <span className="hud-corner hud-corner-tr" />
      <span className="hud-corner hud-corner-bl" />
      <span className="hud-corner hud-corner-br" />

      <div className="hud-scanlines" />

      <div className="hud-tag hud-tl">
        <span className="hud-accent">IMG</span> {pad(index + 1)}/{pad(total)}
        {label && <span className="hud-label">{label}</span>}
      </div>

      <div className="hud-tag hud-tr">
        <span className="hud-live">
          <span className="hud-live-dot">●</span> LIVE
        </span>
        <OttawaClock />
      </div>

      <div className="hud-tag hud-bl">45.3876° N&nbsp;&nbsp;75.6960° W</div>
    </div>
  )
}
