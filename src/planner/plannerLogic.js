// Pure planner logic (no React), shared by PlannerPage and the tests.
import { DEFAULT_YEARS, courseSeasons, scheduleCode } from './data/programs.js'

// One saved plan per program and per co-op mode; the CSE key predates both.
// A plan is kept per program, co-op mode and catalog year; the default year keeps the old key.
export const storageKey = (progId, coop, year = DEFAULT_YEARS[progId]) => {
  const base = progId === 'cse' && !coop ? 'cse-planner-v1' : `planner-v1-${progId}${coop ? '-coop' : ''}`
  return year === DEFAULT_YEARS[progId] ? base : `${base}-${year}`
}
export const PROGRAM_KEY = 'planner-program'
export const SEASONS = ['F', 'W', 'S']
export const SEASON_NAME = { F: 'Fall', W: 'Winter', S: 'Summer' }
export const YEAR_NAME = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH']

export const creditsOf = (c) => (c.credits ?? 0.5)
export const fmtCredits = (n) => (Math.round(n * 10) / 10).toFixed(1)

// ---------- term model ----------
export function buildTerms({ coop, pattern, extraYears }, prog) {
  const years = (coop ? 5 : 4) + extraYears
  const p = coop ? prog.coop[pattern] ?? prog.coop.A : null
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
export const mapSlots = (terms) => terms.filter((t) => !t.work && t.season !== 'S')

export function defaultColumns(terms, prog) {
  const cols = Object.fromEntries(terms.map((t) => [t.id, []]))
  const slots = mapSlots(terms)
  for (const c of prog.courses) {
    const slot = slots[c.col] ?? slots[slots.length - 1]
    cols[slot.id].push(c.id)
  }
  return cols
}

// Move courses from one term layout to another, keeping each course in the
// same "nth study term" so toggling co-op doesn't scramble the plan.
export function remapColumns(columns, oldTerms, newTerms) {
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

export function loadState(prog, coop) {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey(prog.id, coop, prog.year)))
    if (!s || !s.columns) return null
    s.coop = coop
    if (!prog.coop[s.pattern]) s.pattern = 'A'
    // Make sure every course is somewhere exactly once.
    const terms = buildTerms(s, prog)
    const seen = new Set()
    const cols = Object.fromEntries(terms.map((t) => [t.id, []]))
    for (const t of terms) {
      for (const id of s.columns[t.id] ?? []) {
        if (prog.byId[id] && !seen.has(id)) {
          cols[t.id].push(id)
          seen.add(id)
        }
      }
    }
    const fallback = defaultColumns(terms, prog)
    for (const { id } of prog.courses) {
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

export function initialState(prog, coop) {
  const saved = loadState(prog, coop)
  if (saved) return saved
  const base = { coop, pattern: 'A', extraYears: 0 }
  return { ...base, columns: defaultColumns(buildTerms(base, prog), prog), finished: [], expanded: [], picks: {}, arrows: true }
}

// ---------- checks ----------
export function offeredSeasons(c, picks) {
  const code = scheduleCode(c, picks)
  if (!code) return null
  return courseSeasons(code)
}

// The capstone starts in Fall and carries on into Winter, so it can only be placed in a Fall term.
export const canPlaceIn = (c, term) => !c.fallOnly || term.season === 'F'

export function placementProblem(c, term, picks) {
  if (!canPlaceIn(c, term)) return 'Must start in a Fall term (runs Fall + Winter)'
  if (c.offerExempt) return null
  const seasons = offeredSeasons(c, picks)
  if (seasons && !seasons.includes(term.season)) {
    return `Not offered in ${SEASON_NAME[term.season]} (offered: ${seasons.map((s) => SEASON_NAME[s]).join(', ')})`
  }
  return null
}

export function prereqProblems(c, idx, termIndexOf) {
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

// Move a course to `index` in `toTerm` (index counts the course itself if it is
// already in that term). Returns new columns; the input is not mutated.
export function moveInColumns(columns, id, toTerm, index, byId) {
  const cols = Object.fromEntries(Object.entries(columns).map(([k, v]) => [k, v.slice()]))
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
  for (const list of Object.values(cols)) list.sort((a, b) => !!byId[b].wide - !!byId[a].wide)
  return cols
}
