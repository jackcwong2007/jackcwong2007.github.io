import { useCallback, useEffect, useRef, useState } from 'react'
import images from 'virtual:slideshow'
import Lightbox from './slideshow/Lightbox.jsx'
import HudOverlay from './slideshow/HudOverlay.jsx'
import SlideControls from './slideshow/SlideControls.jsx'
import useAutoplay from './slideshow/useAutoplay.js'
import useTilt from './slideshow/useTilt.js'

const altFromFilename = (file) =>
  file
    .replace(/\.[^.]+$/, '')
    .replace(/^\d+[-_ ]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim()

export default function Slideshow({
  label = 'Photo slideshow',
  hudLabel = 'CARLETON U',
  captions = [],
  onIndexChange,
}) {
  const rootRef = useRef(null)
  const trackRef = useRef(null)
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [hasNavigated, setHasNavigated] = useState(false)
  const base = import.meta.env.BASE_URL
  const count = images.length

  useTilt(rootRef, { max: 5 })

  useEffect(() => {
    onIndexChange?.(index)
  }, [index, onIndexChange])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const onScroll = () => {
      const i = Math.round(track.scrollLeft / track.clientWidth)
      setIndex((prev) => {
        const next = Math.max(0, Math.min(count - 1, i))
        if (next !== prev) setHasNavigated(true)
        return next
      })
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    return () => track.removeEventListener('scroll', onScroll)
  }, [count])

  const goTo = useCallback(
    (i, { smooth = true } = {}) => {
      const track = trackRef.current
      if (!track || count === 0) return
      const next = (i + count) % count
      track.scrollTo({
        left: next * track.clientWidth,
        behavior: smooth ? 'smooth' : 'instant',
      })
    },
    [count],
  )

  const { playing, toggle, progress } = useAutoplay({
    count,
    index,
    onAdvance: goTo,
    delay: 5000,
    paused: hovered || focused || lightboxOpen,
  })

  const shuffle = () => {
    if (count < 2) return
    let next = index
    while (next === index) next = Math.floor(Math.random() * count)
    goTo(next)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goTo(index + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goTo(index - 1)
    } else if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault()
      toggle()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      setLightboxOpen(true)
    }
  }

  // Keep the track aligned with the lightbox's selection when it closes.
  const onLightboxIndex = (i) => {
    setIndex(i)
    goTo(i, { smooth: false })
  }

  const closeLightbox = () => {
    setLightboxOpen(false)
    // Return focus-pause state cleanly; pointer may be elsewhere now.
    setHovered(false)
  }

  if (count === 0) return null

  const lightboxImages = images.map((file, i) => ({
    src: `${base}slideshow/${file}`,
    alt: altFromFilename(file),
    caption: captions[i] ?? '',
  }))

  return (
    <div
      ref={rootRef}
      className="slideshow fx-tilt"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false)
      }}
    >
      <div
        className="slideshow-track"
        ref={trackRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-describedby="slideshow-help"
      >
        {images.map((file, i) => (
          <div
            className={`slideshow-slide${i === index ? ' is-active' : ''}`}
            key={file}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
          >
            <img
              className="fx-kenburns"
              src={`${base}slideshow/${file}`}
              alt={altFromFilename(file)}
              loading={i === 0 ? 'eager' : 'lazy'}
              draggable="false"
              onClick={() => setLightboxOpen(true)}
            />
          </div>
        ))}
      </div>
      <span id="slideshow-help" className="visually-hidden">
        Arrow keys to browse, Space to play or pause, Enter to open fullscreen.
      </span>

      <HudOverlay index={index} total={count} label={hudLabel} />
      <div className="fx-glare" />
      {hasNavigated && <div className="fx-glitch is-glitching" key={index} />}

      <button
        type="button"
        className="slideshow-expand"
        onClick={() => setLightboxOpen(true)}
        aria-label="Open photo fullscreen"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      </button>

      {count > 1 && (
        <>
          <button
            type="button"
            className="slideshow-arrow slideshow-arrow-prev"
            onClick={() => goTo(index - 1)}
            aria-label="Previous photo"
          >
            ‹
          </button>
          <button
            type="button"
            className="slideshow-arrow slideshow-arrow-next"
            onClick={() => goTo(index + 1)}
            aria-label="Next photo"
          >
            ›
          </button>
          <SlideControls
            total={count}
            index={index}
            progress={progress}
            playing={playing}
            onToggle={toggle}
            onSelect={goTo}
            onShuffle={shuffle}
          />
        </>
      )}

      <Lightbox
        images={lightboxImages}
        index={index}
        open={lightboxOpen}
        onClose={closeLightbox}
        onIndexChange={onLightboxIndex}
      />
    </div>
  )
}
