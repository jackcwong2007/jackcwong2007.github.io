import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './Lightbox.css'

const pad = (n) => String(n).padStart(2, '0')

export default function Lightbox({ images = [], index = 0, open, onClose, onIndexChange }) {
  const dialogRef = useRef(null)
  const thumbsRef = useRef(null)
  const touchRef = useRef(null)
  // Zoom belongs to one image: store which index is zoomed so it resets on change.
  const [zoomedIndex, setZoomedIndex] = useState(null)
  const [origin, setOrigin] = useState('50% 50%')

  const count = images.length
  const current = images[index]
  const zoomed = zoomedIndex === index

  const go = (i) => {
    if (!count) return
    onIndexChange?.((i + count) % count)
  }

  // Keep the latest handlers for the key listener without re-binding it.
  const handlersRef = useRef({})
  useEffect(() => {
    handlersRef.current = { go, index, onClose }
  })

  // Body scroll lock, focus in/out, keyboard.
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()

    const onKey = (e) => {
      const h = handlersRef.current
      if (e.key === 'Escape') {
        e.preventDefault()
        h.onClose?.()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        h.go(h.index + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        h.go(h.index - 1)
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      if (previous && typeof previous.focus === 'function') previous.focus()
    }
  }, [open])

  // Scroll the active thumbnail into view.
  useEffect(() => {
    if (!open) return
    const thumb = thumbsRef.current?.children[index]
    thumb?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [index, open])

  if (!open || !current) return null

  const onImageClick = (e) => {
    if (zoomed) {
      setZoomedIndex(null)
      return
    }
    setOrigin(originFromEvent(e))
    setZoomedIndex(index)
  }

  const onImageMove = (e) => {
    if (zoomed) setOrigin(originFromEvent(e))
  }

  const onTouchStart = (e) => {
    const t = e.touches[0]
    touchRef.current = { x: t.clientX, y: t.clientY }
  }

  const onTouchEnd = (e) => {
    const start = touchRef.current
    touchRef.current = null
    if (!start || zoomed) return
    const t = e.changedTouches[0]
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1))
  }

  // Trap Tab inside the dialog.
  const onDialogKeyDown = (e) => {
    if (e.key !== 'Tab') return
    const focusables = dialogRef.current?.querySelectorAll('button')
    if (!focusables?.length) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      className="lb-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        className="lb-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Photo viewer"
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose?.()
        }}
      >
        <div className="lb-topbar">
          <span className="lb-counter" aria-live="polite">
            <span className="lb-counter-current">{pad(index + 1)}</span>
            <span className="lb-counter-sep"> / </span>
            {pad(count)}
          </span>
          <button type="button" className="lb-close" onClick={onClose} aria-label="Close photo viewer">
            ✕
          </button>
        </div>

        <div
          className="lb-stage"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.()
          }}
        >
          {count > 1 && (
            <button
              type="button"
              className="lb-arrow lb-arrow-prev"
              onClick={() => go(index - 1)}
              aria-label="Previous photo"
            >
              ‹
            </button>
          )}

          <figure className="lb-figure" key={index}>
            <div className={`lb-image-wrap${zoomed ? ' is-zoomed' : ''}`}>
              <img
                className="lb-image"
                src={current.src}
                alt={current.alt ?? ''}
                draggable="false"
                onClick={onImageClick}
                onMouseMove={onImageMove}
                style={{ transformOrigin: origin }}
              />
            </div>
            {current.caption ? <figcaption className="lb-caption">{current.caption}</figcaption> : null}
          </figure>

          {count > 1 && (
            <button
              type="button"
              className="lb-arrow lb-arrow-next"
              onClick={() => go(index + 1)}
              aria-label="Next photo"
            >
              ›
            </button>
          )}
        </div>

        {count > 1 && (
          <div className="lb-thumbs" ref={thumbsRef}>
            {images.map((img, i) => (
              <button
                type="button"
                key={img.src + i}
                className={`lb-thumb${i === index ? ' is-active' : ''}`}
                onClick={() => go(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
              >
                <img src={img.src} alt="" draggable="false" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

function originFromEvent(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  const x = ((e.clientX - rect.left) / rect.width) * 100
  const y = ((e.clientY - rect.top) / rect.height) * 100
  const clamp = (v) => Math.max(0, Math.min(100, v))
  return `${clamp(x)}% ${clamp(y)}%`
}
