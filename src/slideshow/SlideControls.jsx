import './SlideControls.css'

/**
 * Story-style progress bar + play/pause + shuffle, laid over the bottom of a
 * slide. Place it inside a `position: relative` container that wraps the image.
 * Keyboard shortcuts (e.g. Space to toggle) are left to the parent.
 */
export default function SlideControls({
  total,
  index,
  progress = 0,
  playing,
  onToggle,
  onSelect,
  onShuffle,
}) {
  if (total < 2) return null

  return (
    <div className="sc-bar">
      <div className="sc-segments">
        {Array.from({ length: total }, (_, i) => {
          const fill = i < index ? 1 : i === index ? progress : 0
          return (
            <button
              type="button"
              key={i}
              className={`sc-segment${i === index ? ' is-active' : ''}`}
              onClick={() => onSelect?.(i)}
              aria-label={`Go to photo ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
            >
              <span
                className="sc-fill"
                style={{ transform: `scaleX(${fill})` }}
              />
            </button>
          )
        })}
      </div>

      <button
        type="button"
        className="sc-icon"
        onClick={onToggle}
        aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
        aria-pressed={playing}
      >
        {playing ? (
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <rect x="3.5" y="3" width="3" height="10" rx="0.5" />
            <rect x="9.5" y="3" width="3" height="10" rx="0.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4.5 2.8v10.4a.5.5 0 0 0 .76.43l8.3-5.2a.5.5 0 0 0 0-.86l-8.3-5.2a.5.5 0 0 0-.76.43z" />
          </svg>
        )}
      </button>

      <button
        type="button"
        className="sc-icon"
        onClick={onShuffle}
        aria-label="Random photo"
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 4h2.5c1.2 0 2.2.6 2.9 1.6l2.2 3.3c.7 1 1.7 1.6 2.9 1.6H14" />
          <path d="M2 11.5h2.5c1.2 0 2.2-.6 2.9-1.6" />
          <path d="M9.6 5.6c.7-1 1.7-1.6 2.9-1.6H14" />
          <path d="M12 2l2 2-2 2" />
          <path d="M12 9.5l2 2-2 2" />
        </svg>
      </button>
    </div>
  )
}
