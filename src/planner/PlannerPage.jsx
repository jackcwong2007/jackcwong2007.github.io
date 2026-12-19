import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../App.css'
import './planner.css'
import offerings from './data/offerings.json'
import calendar from './data/prerequisites.json'
import { DEFAULT_PROGRAM, DEFAULT_YEARS, DEPTS, PROGRAMS, PROGRAM_YEARS, courseTitle, electiveHint, electiveOptions, programFor, scheduleCode } from './data/programs.js'
import {
  PROGRAM_KEY, SEASONS, SEASON_NAME, YEAR_NAME, buildTerms, creditsOf, defaultColumns, fmtCredits,
  canPlaceIn, initialState, moveInColumns, offeredSeasons, placementProblem, prereqProblems, remapColumns, storageKey,
} from './plannerLogic.js'


// ---------- course card ----------
function CourseCard({ course, picked, finished, problem, prereqIssues, dragging, highlight, spanning, onPointerDown, onHover, onPick }) {
  const dept = DEPTS[course.dept]
  const classes = ['pl-card']
  if (course.dashed) classes.push('is-dashed')
  if (course.portfolio) classes.push('is-portfolio')
  if (course.wide) classes.push('is-wide')
  if (course.gradient) classes.push('is-gradient')
  if (spanning) classes.push('is-spanning')
  if (finished) classes.push('is-finished')
  if (problem) classes.push('is-unavailable')
  if (dragging) classes.push('is-dragging')
  if (highlight) classes.push('is-highlight')
  const code = picked ?? course.code ?? course.id
  const title = picked ? courseTitle(picked) : course.title
  const noteRef = course.note?.match(/^Note \((\w)\)/)
  return (
    <div
      className={classes.join(' ')}
      style={{ '--dept': dept.color }}
      data-card={course.id}
      onPointerDown={(e) => onPointerDown(e, course.id)}
      onPointerEnter={() => onHover(course.id)}
      onPointerLeave={() => onHover(null)}
      role="button"
      tabIndex={0}
      aria-pressed={finished}
      aria-label={`${code} ${title}${finished ? ', finished' : ''}${problem ? `, ${problem}` : ''}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onPointerDown(e, course.id, true)
        }
      }}
      title={[problem, ...prereqIssues].filter(Boolean).join('\n') || undefined}
    >
      {course.standing ? <span className="pl-standing">{['', '', '2nd', '3rd', '4th'][course.standing]}</span> : null}
      {prereqIssues.length ? <span className="pl-warn" aria-hidden="true">!</span> : null}
      {finished ? <span className="pl-check" aria-hidden="true">✓</span> : null}
      <div className="pl-card-code">{code}</div>
      <div className="pl-card-title">{title}</div>
      {course.credits !== undefined && course.credits !== 0.5 ? (
        <div className="pl-card-credit">({fmtCredits(course.credits)} credit)</div>
      ) : null}
      {course.pick ? (
        <button
          type="button"
          className="pl-pick"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onPick?.(course.id, e.currentTarget.closest('[data-card]'))
          }}
          aria-label={`${picked ? 'Change' : 'Choose'} ${course.title}`}
        >
          {picked ? (course.pick === 'ENG' ? 'Eng. elective' : 'Sci. elective') : 'Choose'} ▾
        </button>
      ) : noteRef ? (
        <div className="pl-card-note">(note {noteRef[1]})</div>
      ) : null}
    </div>
  )
}

// ---------- elective picker ----------
function ElectivePicker({ prog, slot, x, y, current, taken, onChoose, onClose }) {
  const [query, setQuery] = useState('')
  const ref = useRef(null)
  const options = useMemo(() => electiveOptions(slot.pick, prog), [slot.pick, prog])

  useEffect(() => {
    const away = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', esc)
    }
  }, [onClose])

  const q = query.trim().toLowerCase()
  const shown = options.filter((o) => !q || `${o.code} ${o.title}`.toLowerCase().includes(q))

  return (
    <div className="pl-picker" ref={ref} style={{ left: x, top: y }} role="dialog" aria-label={`Choose ${slot.title}`}>
      <div className="pl-picker-head">
        <strong>{slot.title}</strong>
        <span>{electiveHint(slot.pick)}</span>
      </div>
      {options.length > 8 ? (
        <input
          className="pl-picker-search"
          type="search"
          placeholder="Search code or title"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      ) : null}
      <ul className="pl-picker-list">
        {shown.map(({ code, title, seasons }) => {
          const used = taken.has(code)
          return (
            <li key={code}>
              <button
                type="button"
                className={code === current ? 'is-current' : ''}
                disabled={used}
                onClick={() => onChoose(code)}
                title={used ? 'Already chosen for another elective' : calendar[code]?.prerequisites || undefined}
              >
                <span className="pl-picker-code">{code}</span>
                <span className="pl-picker-title">{title}</span>
                <span className="pl-picker-seasons">
                  {seasons ? seasons.join(' ') : '—'}
                </span>
              </button>
            </li>
          )
        })}
        {!shown.length ? <li className="pl-picker-empty">No matches</li> : null}
      </ul>
      {current ? (
        <button type="button" className="pl-picker-clear" onClick={() => onChoose(null)}>
          Clear choice
        </button>
      ) : null}
    </div>
  )
}

// ---------- page ----------
function Planner({ prog, coopOn, onCoopChange, onProgramChange, onYearChange }) {
  const [state, setState] = useState(() => initialState(prog, coopOn))
  const [hover, setHover] = useState(null)
  const [drag, setDrag] = useState(null) // { id, x, y, ox, oy, w }
  const [dropAt, setDropAt] = useState(null) // { term, index }
  const [edges, setEdges] = useState([])
  const [boardSize, setBoardSize] = useState({ w: 0, h: 0 })
  const boardRef = useRef(null)
  const dragRef = useRef(null)
  const dropRef = useRef(null) // last drop target shown to the user

  const { coop, pattern, extraYears, columns, arrows } = state
  const picks = state.picks
  const finished = useMemo(() => new Set(state.finished), [state.finished])
  const expanded = useMemo(() => new Set(state.expanded), [state.expanded])
  const terms = useMemo(() => buildTerms({ coop, pattern, extraYears }, prog), [coop, pattern, extraYears, prog])
  const termById = useMemo(() => Object.fromEntries(terms.map((t) => [t.id, t])), [terms])

  useEffect(() => {
    localStorage.setItem(storageKey(prog.id, state.coop, prog.year), JSON.stringify(state))
  }, [state, prog.id, prog.year])

  const termIndexOf = useMemo(() => {
    const m = {}
    terms.forEach((t, i) => (columns[t.id] ?? []).forEach((id) => (m[id] = i)))
    return m
  }, [terms, columns])

  const status = useMemo(() => {
    const s = {}
    for (const t of terms) {
      for (const id of columns[t.id] ?? []) {
        const c = prog.byId[id]
        s[id] = { problem: placementProblem(c, t, picks), prereq: prereqProblems(c, termIndexOf[id], termIndexOf) }
      }
    }
    return s
  }, [terms, columns, termIndexOf, picks, prog.byId])

  // ---- mutations
  const update = (fn) => setState((s) => ({ ...s, ...fn(s) }))

  const [picker, setPicker] = useState(null) // { slot, x, y }

  const openPicker = (slot, el) => {
    const r = el?.getBoundingClientRect()
    if (!r) return
    const width = 320
    const x = Math.min(Math.max(8, r.left), window.innerWidth - width - 8)
    const below = window.innerHeight - r.bottom
    setPicker({ slot, x, y: below > 340 ? r.bottom + 6 : Math.max(8, r.top - 346) })
  }

  const setPick = (slot, code) =>
    update((s) => {
      const next = { ...s.picks }
      if (code) next[slot] = code
      else delete next[slot]
      return { picks: next }
    })

  const toggleFinished = (id) =>
    update((s) => ({
      finished: s.finished.includes(id) ? s.finished.filter((x) => x !== id) : [...s.finished, id],
    }))

  const toggleSummer = (id) =>
    update((s) => ({
      expanded: s.expanded.includes(id) ? s.expanded.filter((x) => x !== id) : [...s.expanded, id],
    }))

  const moveCourse = useCallback((id, toTerm, index) => {
    setState((s) => ({ ...s, columns: moveInColumns(s.columns, id, toTerm, index, prog.byId) }))
  }, [prog.byId])

  // Switching co-op on/off loads a separate saved plan (see PlannerPage); changing the
  // admission sequence within co-op keeps courses in the same nth study term.
  const setPattern = (pat) =>
    update((s) => {
      const next = { coop: s.coop, pattern: pat, extraYears: s.extraYears }
      const oldTerms = buildTerms(s, prog)
      const newTerms = buildTerms(next, prog)
      return { ...next, columns: remapColumns(s.columns, oldTerms, newTerms) }
    })

  const lastYear = terms[terms.length - 1].year
  const lastYearEmpty = terms.filter((t) => t.year === lastYear).every((t) => !(columns[t.id] ?? []).length)

  const addYear = () =>
    update((s) => {
      const next = { ...s, extraYears: s.extraYears + 1 }
      const cols = { ...s.columns }
      for (const t of buildTerms(next, prog)) cols[t.id] ??= []
      return { extraYears: next.extraYears, columns: cols }
    })

  const removeYear = () =>
    update((s) => {
      if (s.extraYears <= 0) return {}
      const cols = { ...s.columns }
      for (const sea of SEASONS) delete cols[`${lastYear}-${sea}`]
      return { extraYears: s.extraYears - 1, columns: cols }
    })

  const reset = () => {
    if (!window.confirm('Reset the planner to the default program map? Finished marks and elective choices will be cleared.')) return
    const base = { coop, pattern, extraYears: 0 }
    setState({ ...base, columns: defaultColumns(buildTerms(base, prog), prog), finished: [], expanded: [], picks: {}, arrows })
  }

  // ---- drag & drop (pointer events: works with mouse, pen and touch)
  // `dragId` is passed in (not read from dragRef) because pointerup clears dragRef first.
  const computeDrop = useCallback(
    (x, y, dragId) => {
      const el = document.elementFromPoint(x, y)
      if (!el) return null
      // A closed summer is not a drop target: open it with ▼ first.
      if (el.closest('[data-summer-gap]')) return null
      const col = el.closest('[data-term]')
      if (!col) return null
      const termId = col.dataset.term
      // The capstone only goes in a Fall term.
      if (!canPlaceIn(prog.byId[dragId], termById[termId])) return null
      const cards = [...col.querySelectorAll('[data-card]')].filter((n) => n.dataset.card !== dragId)
      let index = cards.length
      for (let i = 0; i < cards.length; i++) {
        const r = cards[i].getBoundingClientRect()
        if (y < r.top + r.height / 2) {
          index = i
          break
        }
      }
      // index among the non-dragged cards -> index in the real column
      const list = columns[termId] ?? []
      const others = list.filter((id) => id !== dragId)
      const beforeId = others[index]
      const real = beforeId === undefined ? list.length : list.indexOf(beforeId)
      return { term: termId, index: real, visual: index }
    },
    [columns, prog, termById]
  )

  const onCardPointerDown = (e, id, keyboard = false) => {
    if (keyboard) {
      toggleFinished(id)
      return
    }
    if (e.button !== 0) return
    const r = e.currentTarget.getBoundingClientRect()
    dragRef.current = { id, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, active: false }
  }

  useEffect(() => {
    const move = (e) => {
      const d = dragRef.current
      if (!d) return
      if (!d.active) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return
        d.active = true
        document.body.classList.add('pl-no-select')
      }
      e.preventDefault()
      setDrag({ id: d.id, x: e.clientX - d.ox, y: e.clientY - d.oy, w: d.w })
      dropRef.current = computeDrop(e.clientX, e.clientY, d.id)
      setDropAt(dropRef.current)
      // edge auto-scroll for the horizontal board
      const b = boardRef.current
      if (b) {
        const r = b.getBoundingClientRect()
        if (e.clientX > r.right - 60) b.scrollLeft += 14
        else if (e.clientX < r.left + 60) b.scrollLeft -= 14
      }
    }
    const up = () => {
      const d = dragRef.current
      dragRef.current = null
      document.body.classList.remove('pl-no-select')
      if (!d) return
      if (!d.active) {
        if (prog.byId[d.id].pick && !picks[d.id]) openPicker(d.id, document.querySelector(`[data-card="${d.id}"]`))
        else toggleFinished(d.id)
        return
      }
      // Land exactly where the drop line was showing: recomputing here would measure a
      // layout already shifted by the drop line and can be off by one near a card's middle.
      const target = dropRef.current
      dropRef.current = null
      if (target) moveCourse(d.id, target.term, target.index)
      setDrag(null)
      setDropAt(null)
    }
    const cancel = () => {
      dragRef.current = null
      dropRef.current = null
      document.body.classList.remove('pl-no-select')
      setDrag(null)
      setDropAt(null)
    }
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
    }
  })

  // ---- prerequisite arrows
  const recomputeEdges = useCallback(() => {
    const board = boardRef.current
    if (!board) return
    const inner = board.querySelector('.pl-board-inner')
    const base = inner.getBoundingClientRect()
    const rect = {}
    inner.querySelectorAll('[data-card]').forEach((n) => {
      const r = n.getBoundingClientRect()
      rect[n.dataset.card] = { l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, w: r.width, h: r.height }
    })
    const out = []
    for (const c of prog.courses) {
      const to = rect[c.id]
      if (!to) continue
      const add = (groups, concurrent) => {
        for (const g of groups ?? []) {
          for (const src of g) {
            const from = rect[src]
            if (!from) continue
            out.push({ from: src, to: c.id, concurrent, a: from, b: to })
          }
        }
      }
      add(c.pre, false)
      add(c.co, true)
    }
    setEdges(out)
    setBoardSize({ w: inner.scrollWidth, h: inner.scrollHeight })
  }, [prog.courses])

  useLayoutEffect(() => {
    recomputeEdges()
  }, [recomputeEdges, columns, expanded, terms, arrows])

  // Always open on first year, at the far left of the map.
  useLayoutEffect(() => {
    if (boardRef.current) boardRef.current.scrollLeft = 0
  }, [])

  useEffect(() => {
    const ro = new ResizeObserver(() => recomputeEdges())
    if (boardRef.current) ro.observe(boardRef.current)
    return () => ro.disconnect()
  }, [recomputeEdges])

  const related = useMemo(() => {
    if (!hover || drag) return null
    const set = new Set([hover])
    for (const e of edges) {
      if (e.from === hover) set.add(e.to)
      if (e.to === hover) set.add(e.from)
    }
    return set
  }, [hover, edges, drag])

  const edgePath = ({ a, b }) => {
    const sameCol = Math.abs(a.l - b.l) < 4
    if (sameCol) {
      // concurrent prerequisite in the same term: loop out to the left
      const x = a.l
      const y1 = a.t + a.h / 2
      const y2 = b.t + b.h / 2
      return `M ${x} ${y1} C ${x - 26} ${y1}, ${x - 26} ${y2}, ${x - 2} ${y2}`
    }
    const forward = b.l > a.r
    const x1 = forward ? a.r : a.l
    const y1 = a.t + a.h / 2
    const x2 = forward ? b.l - 2 : b.r + 2
    const y2 = b.t + b.h / 2
    const dx = Math.max(24, Math.abs(x2 - x1) / 2)
    return forward
      ? `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
      : `M ${x1} ${y1} C ${x1 - dx} ${y1}, ${x2 + dx} ${y2}, ${x2} ${y2}`
  }

  // ---- totals
  const totalCredits = prog.courses.reduce((n, c) => n + creditsOf(c), 0)
  const doneCredits = prog.courses.filter((c) => finished.has(c.id)).reduce((n, c) => n + creditsOf(c), 0)
  const unavailableCount = Object.values(status).filter((s) => s.problem).length
  const prereqCount = Object.values(status).filter((s) => s.prereq.length).length

  // ---- render helpers
  const years = []
  for (const t of terms) {
    if (!years[t.year - 1]) years[t.year - 1] = []
    years[t.year - 1].push(t)
  }

  const isOpen = (t) => t && (t.season !== 'S' || expanded.has(t.id))

  const renderColumn = (t) => {
    const ids = columns[t.id] ?? []
    const ti = terms.indexOf(t)
    const next = terms[ti + 1]
    const prev = terms[ti - 1]
    const spansNext = isOpen(next)
    const prevWide =
      isOpen(prev) && (columns[prev.id] ?? []).some((id) => prog.byId[id].wide && !(drag && drag.id === id))
    const credits = ids.reduce((n, id) => n + creditsOf(prog.byId[id]), 0)
    const isSummer = t.season === 'S'
    const showDrop = dropAt && dropAt.term === t.id
    const visible = ids.filter((id) => !(drag && drag.id === id))
    const nodes = visible.map((id) => {
      const c = prog.byId[id]
      return (
        <CourseCard
          key={id}
          course={c}
          finished={finished.has(id)}
          problem={status[id]?.problem}
          prereqIssues={status[id]?.prereq ?? []}
          dragging={false}
          spanning={c.wide && spansNext}
          highlight={related?.has(id)}
          picked={picks[id]}
          onPointerDown={onCardPointerDown}
          onHover={setHover}
          onPick={openPicker}
        />
      )
    })
    if (showDrop) nodes.splice(dropAt.visual ?? nodes.length, 0, <div key="__drop" className="pl-drop-line" />)
    return (
      <div
        key={t.id}
        className={`pl-col ${isSummer ? 'is-summer' : ''} ${showDrop ? 'is-over' : ''}`}
        data-term={t.id}
      >
        <div className="pl-col-head">
          <span>{SEASON_NAME[t.season].toUpperCase()}</span>
          {isSummer ? (
            <button type="button" className="pl-collapse" onClick={() => toggleSummer(t.id)} aria-label="Collapse summer term">
              ▲
            </button>
          ) : null}
        </div>
        <div className="pl-col-body">
          {prevWide ? <div className="pl-span-spacer" aria-hidden="true" /> : null}
          {nodes}
        </div>
        <div className="pl-col-foot">{fmtCredits(credits)} cr</div>
      </div>
    )
  }

  const renderSummerGap = (t) => {
    const count = (columns[t.id] ?? []).length
    return (
      <div key={t.id} className="pl-gap" data-summer-gap={t.id}>
        {count ? <span className="pl-gap-count" title={`${count} course(s) in ${SEASON_NAME[t.season]}`}>{count}</span> : null}
        <button
          type="button"
          className="pl-expand"
          onClick={() => toggleSummer(t.id)}
          aria-label={`Open summer term, year ${t.year}`}
          title="Open summer term"
        >
          ▼
        </button>
      </div>
    )
  }

  const hovered = hover ? prog.byId[hover] : null
  const hoveredInfo = hovered && {
    seasons: offeredSeasons(hovered, picks),
    cal: calendar[scheduleCode(hovered, picks) ?? hovered.id],
    st: status[hovered.id],
  }

  const dragCourse = drag ? prog.byId[drag.id] : null
  const scrapedTerms = Object.values(offerings.terms)

  return (
    <div className="app planner-page">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-mark">
            <span>Jack Wong</span>
          </Link>
          <div className="resume-actions">
            <Link to="/" className="btn btn-ghost">
              Back to home
            </Link>
          </div>
        </div>
      </header>

      <main className="pl-main">
        <div className="pl-wrap">
          <div className="pl-titlebar">
            <div>
              <p className="pl-eyebrow">Carleton University · Catalog year {prog.catalog.slice(0, 4)}-{+prog.catalog.slice(2, 4) + 1}</p>
              <h1>Engineering Course Planner</h1>
              <label className="pl-program">
                <span>Program</span>
                <select value={prog.id} onChange={(e) => onProgramChange(e.target.value)}>
                  {Object.values(PROGRAMS).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="pl-year-field">
                <span>Year</span>
                <select value={prog.year} onChange={(e) => onYearChange(e.target.value)}>
                  {PROGRAM_YEARS[prog.id].map((y) => (
                    <option key={y} value={y}>
                      {y.slice(0, 4)}-{+y.slice(2, 4) + 1}
                    </option>
                  ))}
                </select>
              </label>
              <p className="pl-sub">
                Click a course to mark it finished. Drag to move it between terms. A red box means the course isn't
                offered that term. Open a summer with the ▼ in the gap after each Winter.
              </p>
              <p className="pl-saved">Your plan is saved locally in your browser.
              </p>
            </div>
            <div className="pl-progress" aria-label="Progress">
              <div className="pl-progress-num">
                {fmtCredits(doneCredits)} <span>/ {fmtCredits(totalCredits)} credits</span>
              </div>
              <div className="pl-progress-bar">
                <div style={{ width: `${(doneCredits / totalCredits) * 100}%` }} />
              </div>
              <div className="pl-progress-meta">
                {finished.size} of {prog.courses.length} finished
                {unavailableCount ? <span className="pl-bad"> · {unavailableCount} not offered</span> : null}
                {prereqCount ? <span className="pl-warnc"> · {prereqCount} prereq issues</span> : null}
              </div>
            </div>
          </div>

          <div className="pl-toolbar">
            <label className="pl-switch">
              <input type="checkbox" checked={coop} onChange={(e) => onCoopChange(e.target.checked)} />
              <span className="pl-switch-track" aria-hidden="true" />
              Co-op
            </label>
            {coop ? (
              <label className="pl-select">
                Sequence
                <select value={pattern} onChange={(e) => setPattern(e.target.value)}>
                  {Object.entries(prog.coop).map(([k, p]) => (
                    <option key={k} value={k}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="pl-check-label">
              <input type="checkbox" checked={arrows} onChange={(e) => update(() => ({ arrows: e.target.checked }))} />
              Prerequisite arrows
            </label>
            <div className="pl-toolbar-spacer" />
            <button type="button" className="pl-btn" onClick={addYear}>
              + Add year
            </button>
            {extraYears > 0 ? (
              <button
                type="button"
                className="pl-btn"
                onClick={removeYear}
                disabled={!lastYearEmpty}
                title={lastYearEmpty ? 'Remove the last year' : 'Move courses out of the last year first'}
              >
                − Remove year
              </button>
            ) : null}
            <button type="button" className="pl-btn pl-btn-ghost" onClick={reset}>
              Reset
            </button>
          </div>

          <div className="pl-board" ref={boardRef}>
            <div className="pl-board-inner">
              {arrows || hover ? (
                <svg className="pl-arrows" width={boardSize.w} height={boardSize.h} aria-hidden="true">
                  <defs>
                    <marker id="pl-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
                    </marker>
                  </defs>
                  {edges.map((e) => {
                    const on = !!related && (e.from === hover || e.to === hover)
                    if (!arrows && !on) return null
                    const toEnd = termIndexOf[e.to] + (prog.byId[e.to].wide && e.concurrent ? 1 : 0)
                    const bad = termIndexOf[e.from] > toEnd || (!e.concurrent && termIndexOf[e.from] === termIndexOf[e.to])
                    return (
                      <path
                        key={`${e.from}>${e.to}`}
                        d={edgePath(e)}
                        className={`pl-edge ${e.concurrent ? 'is-co' : ''} ${on ? 'is-on' : ''} ${bad ? 'is-bad' : ''}`}
                        markerEnd="url(#pl-head)"
                      />
                    )
                  })}
                </svg>
              ) : null}
              {years.map((ts, yi) => (
                <section className="pl-year" key={yi}>
                  <div className="pl-year-head">{YEAR_NAME[yi] ? `${YEAR_NAME[yi]} YEAR` : `YEAR ${yi + 1}`}</div>
                  <div className="pl-year-cols">
                    {ts.map((t) => (t.season === 'S' && !expanded.has(t.id) ? renderSummerGap(t) : renderColumn(t)))}
                  </div>
                </section>
              ))}
            </div>
          </div>

          <div className="pl-bottom">
            <div className="pl-info" aria-live="polite">
              {hovered ? (
                <>
                  <div className="pl-info-head">
                    <span className="pl-info-swatch" style={{ background: DEPTS[hovered.dept].color }} />
                    <strong>{picks[hovered.id] ?? hovered.code ?? hovered.id}</strong>
                    <span>{hoveredInfo.cal?.title ?? hovered.title}</span>
                    <span className="pl-info-cr">{fmtCredits(creditsOf(hovered))} credit</span>
                  </div>
                  <dl>
                    <dt>Offered</dt>
                    <dd>
                      {hovered.elective && !picks[hovered.id]
                        ? 'Depends on the elective you choose'
                        : hoveredInfo.seasons
                          ? hoveredInfo.seasons.map((s) => SEASON_NAME[s]).join(', ')
                          : 'Not in the scraped schedule'}
                    </dd>
                    <dt>Prerequisites</dt>
                    <dd>{hoveredInfo.cal?.prerequisites || (hovered.standing ? `${['', '', 'Second', 'Third', 'Fourth'][hovered.standing]}-year standing` : 'None listed')}</dd>
                    {hovered.note ? (
                      <>
                        <dt>Note</dt>
                        <dd>{hovered.note}</dd>
                      </>
                    ) : null}
                    {hoveredInfo.st?.problem || hoveredInfo.st?.prereq.length ? (
                      <>
                        <dt>Issues</dt>
                        <dd className="pl-bad">{[hoveredInfo.st.problem, ...hoveredInfo.st.prereq].filter(Boolean).join(' · ')}</dd>
                      </>
                    ) : null}
                  </dl>
                </>
              ) : (
                <p className="pl-info-empty">Hover a course to see its prerequisites, the terms it runs and any planning issues.</p>
              )}
            </div>
              <p className="pl-source">
                Offerings scraped from Carleton's{' '}
                <a href={offerings.source} target="_blank" rel="noopener noreferrer">
                  public class schedule
                </a>{' '}
                ({scrapedTerms.map((t) => t.label.replace(/ \(.*\)/, '')).join(', ')}). Prerequisites from the{' '}
                <a href="https://calendar.carleton.ca/undergrad/courses/" target="_blank" rel="noopener noreferrer">
                  Undergraduate Calendar
                </a>
                . Co-op sequence from{' '}
                <a href="https://carleton.ca/co-op/co-op-work-study-patterns/faculty-of-engineering-and-design/" target="_blank" rel="noopener noreferrer">
                  Carleton Co-op
                </a>
                . Always confirm with your audit and advisor.
              </p>
          </div>
        </div>
      </main>

      {picker ? (
        <ElectivePicker
          prog={prog}
          slot={prog.byId[picker.slot]}
          x={picker.x}
          y={picker.y}
          current={picks[picker.slot]}
          taken={new Set(Object.entries(picks).filter(([k]) => k !== picker.slot).map(([, v]) => v))}
          onChoose={(code) => {
            setPick(picker.slot, code)
            setPicker(null)
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}

      {dragCourse ? (
        <div className="pl-ghost" style={{ left: drag.x, top: drag.y, width: drag.w }}>
          <CourseCard
            course={dragCourse}
            finished={finished.has(dragCourse.id)}
            problem={dropAt ? placementProblem(dragCourse, termById[dropAt.term], picks) : null}
            picked={picks[dragCourse.id]}
            prereqIssues={[]}
            dragging
            onPointerDown={() => {}}
            onHover={() => {}}
          />
        </div>
      ) : null}
    </div>
  )
}

// One-time: the old Mechatronics plan was saved under the key that now belongs to the 2025-26 tree.
// Clear it once so both Mechatronics years start from the default layout.
const MECT_RESET_FLAG = 'planner-reset-mect-2025'
if (typeof localStorage !== 'undefined' && !localStorage.getItem(MECT_RESET_FLAG)) {
  localStorage.removeItem('planner-v1-mect')
  localStorage.removeItem('planner-v1-mect-coop')
  localStorage.setItem(MECT_RESET_FLAG, '1')
}

export default function PlannerPage() {
  const [progId, setProgId] = useState(() => {
    const saved = localStorage.getItem(PROGRAM_KEY)
    return PROGRAMS[saved] ? saved : DEFAULT_PROGRAM
  })
  const [coop, setCoop] = useState(() => localStorage.getItem(`${PROGRAM_KEY}-coop`) === '1')

  useEffect(() => {
    localStorage.setItem(PROGRAM_KEY, progId)
    localStorage.setItem(`${PROGRAM_KEY}-coop`, coop ? '1' : '0')
  }, [progId, coop])

  const [years, setYears] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`${PROGRAM_KEY}-years`)) ?? {}
    } catch {
      return {}
    }
  })
  const year = PROGRAM_YEARS[progId].includes(years[progId]) ? years[progId] : DEFAULT_YEARS[progId]

  useEffect(() => {
    localStorage.setItem(`${PROGRAM_KEY}-years`, JSON.stringify({ ...years, [progId]: year }))
  }, [years, progId, year])

  // Each program + year + co-op mode is its own plan: remount so it loads its own saved state.
  return (
    <Planner
      key={`${progId}-${year}-${coop}`}
      prog={programFor(progId, year)}
      coopOn={coop}
      onCoopChange={setCoop}
      onProgramChange={setProgId}
      onYearChange={(y) => setYears((v) => ({ ...v, [progId]: y }))}
    />
  )
}
