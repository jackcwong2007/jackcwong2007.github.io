import { useEffect, useRef, useState } from 'react'
import images from 'virtual:slideshow'

const altFromFilename = (file) =>
  file
    .replace(/\.[^.]+$/, '')
    .replace(/^\d+[-_ ]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim()

export default function Slideshow({ label = 'Photo slideshow', onIndexChange }) {
  const trackRef = useRef(null)
  const [index, setIndex] = useState(0)
  const base = import.meta.env.BASE_URL

  useEffect(() => {
    onIndexChange?.(index)
  }, [index, onIndexChange])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const onScroll = () => {
      const i = Math.round(track.scrollLeft / track.clientWidth)
      setIndex(Math.max(0, Math.min(images.length - 1, i)))
    }
    track.addEventListener('scroll', onScroll, { passive: true })
    return () => track.removeEventListener('scroll', onScroll)
  }, [])

  const goTo = (i) => {
    const track = trackRef.current
    if (!track) return
    const next = (i + images.length) % images.length
    track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' })
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      goTo(index + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goTo(index - 1)
    }
  }

  if (images.length === 0) return null

  return (
    <div className="slideshow" role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        className="slideshow-track"
        ref={trackRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        {images.map((file, i) => (
          <div
            className="slideshow-slide"
            key={file}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${images.length}`}
          >
            <img
              src={`${base}slideshow/${file}`}
              alt={altFromFilename(file)}
              loading={i === 0 ? 'eager' : 'lazy'}
              draggable="false"
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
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
          <div className="slideshow-dots">
            {images.map((file, i) => (
              <button
                type="button"
                key={file}
                className={`slideshow-dot${i === index ? ' is-active' : ''}`}
                onClick={() => goTo(i)}
                aria-label={`Go to photo ${i + 1}`}
                aria-current={i === index}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
