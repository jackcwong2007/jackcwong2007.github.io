import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../App.css'
import './planner.css'
import offerings from './data/offerings.json'
import calendar from './data/prerequisites.json'
import { COURSES, COURSE_BY_ID, COOP_PATTERNS, DEPTS, electiveOptions, scheduleCode } from './data/program.js'

const STORAGE_KEY = 'cse-planner-v1'
const SEASONS = ['F', 'W', 'S']
const SEASON_NAME = { F: 'Fall', W: 'Winter', S: 'Summer' }
const YEAR_NAME = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH']
const ALL_IDS = COURSES.map((c) => c.id)

const creditsOf = (c) => (c.credits ?? 0.5)
const fmtCredits = (n) => (Math.round(n * 10) / 10).toFixed(1)

// ---------- term model ----------
function buildTerms({ coop, pattern, extraYears }) {
  const years = (coop ? 5 : 4) + extraYears
  const p = coop ? COOP_PATTERNS[pattern] : null
  const terms = []
  for (let y = 1; y <= years; y++) {
    for (const s of SEASONS) {
      const id = `${y}-${s}`
      terms.push({
        id,
        year: y,
        season: s,
        work: !!p && p.work.includes(id),
      })
    }
  }
  return terms
}

// Non-summer study terms, in order: these are where the 8 program-map columns go.
const mapSlots = (terms) => terms.filter((t) => !t.work && t.season !== 'S')

function defaultColumns(terms) {
  const cols = Object.fromEntries(terms.map((t) => [t.id, []]))
  const slots = mapSlots(terms)
  for (const c of COURSES) {
    const slot = slots[c.col] ?? slots[slots.length - 1]
    cols[slot.id].push(c.id)
  }
  return cols
}

// Move courses from one term layout to another, keeping each course in the
// same "nth study term" so toggling co-op doesn't scramble the plan.
function remapColumns(columns, oldTerms, newTerms) {
  const oldSlots = mapSlots(oldTerms).map((t) => t.id)
  const newSlots = mapSlots(newTerms).map((t) => t.id)
  const newIds = new Set(newTerms.map((t) => t.id))
  const last = newTerms[newTerms.length - 1].id
  const out = Object.fromEntries(newTerms.map((t) => [t.id, []]))
  for (const t of oldTerms) {
    const ids = columns[t.id] ?? []
    const k = oldSlots.indexOf(t.id)
    const target = k >= 0 && newSlots[k] ? newSlots[k] : newIds.has(t.id) ? t.id : last
    out[target].push(...ids)
  }
  return out
}

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!s || !s.columns) return null
    // Make sure every course is somewhere exactly once.
    const terms = buildTerms(s)
    const seen = new Set()
    const cols = Object.fromEntries(terms.map((t) => [t.id, []]))
    for (const t of terms) {
      for (const id of s.columns[t.id] ?? []) {
        if (COURSE_BY_ID[id] && !seen.has(id)) {
          cols[t.id].push(id)
          seen.add(id)
        }
      }
    }
    const fallback = defaultColumns(terms)
    for (const id of ALL_IDS) {
      if (!seen.has(id)) {
        const home = Object.keys(fallback).find((k) => fallback[k].includes(id))
        cols[home].push(id)
      }
    }
    return { ...s, columns: cols, finished: s.finished ?? [], expanded: s.expanded ?? [], picks: s.picks ?? {} }
  } catch {
    return null
  }
}

function initialState() {
  const saved = loadState()
  if (saved) return saved
  const base = { coop: false, pattern: 'A', extraYears: 0 }
  return { ...base, columns: defaultColumns(buildTerms(base)), finished: [], expanded: [], picks: {}, arrows: true }
}

// ---------- checks ----------
function offeredSeasons(c, picks) {
  const code = scheduleCode(c, picks)
  if (!code) return null
  return offerings.courses[code]?.seasons ?? null
}

function placementProblem(c, term, picks) {
  const seasons = offeredSeasons(c, picks)
  if (seasons && !seasons.includes(term.season)) {
    return `Not offered in ${SEASON_NAME[term.season]} (offered: ${seasons.map((s) => SEASON_NAME[s]).join(', ')})`
  }
  return null
}

function prereqProblems(c, idx, termIndexOf) {
  const out = []
  const check = (groups, concurrent) => {
    for (const group of groups ?? []) {
      const present = group.filter((g) => termIndexOf[g] !== undefined)
      if (!present.length) continue
      // A Fall+Winter course (the capstone) also counts as concurrent with the next term.
      const end = c.wide ? idx + 1 : idx
      const ok = present.some((g) => (concurrent ? termIndexOf[g] <= end : termIndexOf[g] < idx))
      if (!ok) out.push(`${present.join(' or ')} must be ${concurrent ? 'taken before or with' : 'taken before'} this`)
    }
  }
  check(c.pre, false)
  check(c.co, true)
  return out
}

// ---------- course card ----------
function CourseCard({ course, picked, finished, problem, prereqIssues, dragging, highlight, spanning, onPointerDown, onHover, onPick }) {
  const dept = DEPTS[course.dept]
  const classes = ['pl-card']
  if (course.dashed) classes.push('is-dashed')
  if (course.portfolio) classes.push('is-portfolio')
  if (course.wide) classes.push('is-wide')
  if (spanning) classes.push('is-spanning')
  if (finished) classes.push('is-finished')
  if (problem) classes.push('is-unavailable')
  if (dragging) classes.push('is-dragging')
  if (highlight) classes.push('is-highlight')
  const code = picked ?? course.code ?? course.id
  const title = picked ? calendar[picked]?.title ?? course.title : course.title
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
function ElectivePicker({ slot, x, y, current, taken, onChoose, onClose }) {
  const [query, setQuery] = useState('')
  const ref = useRef(null)
  const options = useMemo(() => electiveOptions(slot.pick, calendar), [slot.pick])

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
  const shown = options.filter((code) => !q || `${code} ${calendar[code].title}`.toLowerCase().includes(q))

  return (
    <div className="pl-picker" ref={ref} style={{ left: x, top: y }} role="dialog" aria-label={`Choose ${slot.title}`}>
      <div className="pl-picker-head">
        <strong>{slot.title}</strong>
        <span>{slot.pick === 'ENG' ? 'SYSC / ELEC 3000+ or MECH 4503' : 'Note (b) options'}</span>
      </div>
      {slot.pick === 'ENG' ? (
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
        {shown.map((code) => {
          const seasons = offerings.courses[code]?.seasons
          const used = taken.has(code)
          return (
            <li key={code}>
              <button
                type="button"
                className={code === current ? 'is-current' : ''}
                disabled={used}
                onClick={() => onChoose(code)}
                title={used ? 'Already chosen for another elective' : calendar[code].prerequisites || undefined}
              >
                <span className="pl-picker-code">{code}</span>
                <span className="pl-picker-title">{calendar[code].title}</span>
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
export default function PlannerPage() {
  const [state, setState] = useState(initialState)
  const [hover, setHover] = useState(null)
  const [drag, setDrag] = useState(null) // { id, x, y, ox, oy, w }
  const [dropAt, setDropAt] = useState(null) // { term, index }
  const [edges, setEdges] = useState([])
  const [boardSize, setBoardSize] = useState({ w: 0, h: 0 })
  const boardRef = useRef(null)
  const dragRef = useRef(null)

  const { coop, pattern, extraYears, columns, arrows } = state
  const picks = state.picks
  const finished = useMemo(() => new Set(state.finished), [state.finished])
  const expanded = useMemo(() => new Set(state.expanded), [state.expanded])
  const terms = useMemo(() => buildTerms({ coop, pattern, extraYears }), [coop, pattern, extraYears])
  const termById = useMemo(() => Object.fromEntries(terms.map((t) => [t.id, t])), [terms])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const termIndexOf = useMemo(() => {
    const m = {}
    terms.forEach((t, i) => (columns[t.id] ?? []).forEach((id) => (m[id] = i)))
    return m
  }, [terms, columns])

  const status = useMemo(() => {
    const s = {}
    for (const t of terms) {
      for (const id of columns[t.id] ?? []) {
        const c = COURSE_BY_ID[id]
        s[id] = { problem: placementProblem(c, t, picks), prereq: prereqProblems(c, termIndexOf[id], termIndexOf) }
      }
    }
    return s
  }, [terms, columns, termIndexOf, picks])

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
    setState((s) => {
      const cols = Object.fromEntries(Object.entries(s.columns).map(([k, v]) => [k, v.slice()]))
      let from = null
      let fromIdx = -1
      for (const [k, v] of Object.entries(cols)) {
        const i = v.indexOf(id)
        if (i >= 0) {
          from = k
          fromIdx = i
          v.splice(i, 1)
        }
      }
      let at = index
      if (from === toTerm && fromIdx < index) at -= 1
      cols[toTerm].splice(Math.max(0, Math.min(at, cols[toTerm].length)), 0, id)
      // A two-term course (the capstone) always sits at the top so it can span into the next lane.
      for (const list of Object.values(cols)) list.sort((a, b) => !!COURSE_BY_ID[b].wide - !!COURSE_BY_ID[a].wide)
      return { ...s, columns: cols }
    })
  }, [])

  const setCoop = (on, pat = pattern) =>
    update((s) => {
      const next = { coop: on, pattern: pat, extraYears: s.extraYears }
      const oldTerms = buildTerms(s)
      const newTerms = buildTerms(next)
      return { ...next, columns: remapColumns(s.columns, oldTerms, newTerms) }
    })

  const lastYear = terms[terms.length - 1].year
  const lastYearEmpty = terms.filter((t) => t.year === lastYear).every((t) => !(columns[t.id] ?? []).length)

  const addYear = () =>
    update((s) => {
      const next = { ...s, extraYears: s.extraYears + 1 }
      const cols = { ...s.columns }
      for (const t of buildTerms(next)) cols[t.id] ??= []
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
    setState({ ...base, columns: defaultColumns(buildTerms(base)), finished: [], expanded: [], picks: {}, arrows })
  }

  // ---- drag & drop (pointer events: works with mouse, pen and touch)
  const computeDrop = useCallback(
    (x, y) => {
      const el = document.elementFromPoint(x, y)
      if (!el) return null
      // A closed summer is not a drop target: open it with ▼ first.
      if (el.closest('[data-summer-gap]')) return null
      const col = el.closest('[data-term]')
      if (!col) return null
      const termId = col.dataset.term
      const cards = [...col.querySelectorAll('[data-card]')].filter((n) => n.dataset.card !== dragRef.current?.id)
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
      const others = list.filter((id) => id !== dragRef.current?.id)
      const beforeId = others[index]
      const real = beforeId === undefined ? list.length : list.indexOf(beforeId)
      return { term: termId, index: real, visual: index }
    },
    [columns]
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
      setDropAt(computeDrop(e.clientX, e.clientY))
      // edge auto-scroll for the horizontal board
      const b = boardRef.current
      if (b) {
        const r = b.getBoundingClientRect()
        if (e.clientX > r.right - 60) b.scrollLeft += 14
        else if (e.clientX < r.left + 60) b.scrollLeft -= 14
      }
    }
    const up = (e) => {
      const d = dragRef.current
      dragRef.current = null
      document.body.classList.remove('pl-no-select')
      if (!d) return
      if (!d.active) {
        if (COURSE_BY_ID[d.id].pick && !picks[d.id]) openPicker(d.id, document.querySelector(`[data-card="${d.id}"]`))
        else toggleFinished(d.id)
        return
      }
      const target = computeDrop(e.clientX, e.clientY)
      if (target) moveCourse(d.id, target.term, target.index)
      setDrag(null)
      setDropAt(null)
    }
    const cancel = () => {
      dragRef.current = null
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
    for (const c of COURSES) {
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
  }, [])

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
  const totalCredits = COURSES.reduce((n, c) => n + creditsOf(c), 0)
  const doneCredits = COURSES.filter((c) => finished.has(c.id)).reduce((n, c) => n + creditsOf(c), 0)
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
      isOpen(prev) && (columns[prev.id] ?? []).some((id) => COURSE_BY_ID[id].wide && !(drag && drag.id === id))
    const credits = ids.reduce((n, id) => n + creditsOf(COURSE_BY_ID[id]), 0)
    const isSummer = t.season === 'S'
    const showDrop = dropAt && dropAt.term === t.id
    const visible = ids.filter((id) => !(drag && drag.id === id))
    const nodes = visible.map((id) => {
      const c = COURSE_BY_ID[id]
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

  const hovered = hover ? COURSE_BY_ID[hover] : null
  const hoveredInfo = hovered && {
    seasons: offeredSeasons(hovered, picks),
    cal: calendar[scheduleCode(hovered, picks) ?? hovered.id],
    st: status[hovered.id],
  }

  const dragCourse = drag ? COURSE_BY_ID[drag.id] : null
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
              <p className="pl-eyebrow">Carleton University · Catalog year 2025-26</p>
              <h1>Computer Systems Engineering Degree Planner</h1>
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
                {finished.size} of {COURSES.length} finished
                {unavailableCount ? <span className="pl-bad"> · {unavailableCount} not offered</span> : null}
                {prereqCount ? <span className="pl-warnc"> · {prereqCount} prereq issues</span> : null}
              </div>
            </div>
          </div>

          <div className="pl-toolbar">
            <label className="pl-switch">
              <input type="checkbox" checked={coop} onChange={(e) => setCoop(e.target.checked)} />
              <span className="pl-switch-track" aria-hidden="true" />
              Co-op
            </label>
            {coop ? (
              <label className="pl-select">
                Sequence
                <select value={pattern} onChange={(e) => setCoop(true, e.target.value)}>
                  {Object.entries(COOP_PATTERNS).map(([k, p]) => (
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
                    const toEnd = termIndexOf[e.to] + (COURSE_BY_ID[e.to].wide && e.concurrent ? 1 : 0)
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
          slot={COURSE_BY_ID[picker.slot]}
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
