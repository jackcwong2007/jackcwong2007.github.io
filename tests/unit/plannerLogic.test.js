import { beforeEach, describe, expect, it } from 'vitest'
import { ALL_PROGRAMS, PROGRAMS } from '../../src/planner/data/programs.js'
import {
  buildTerms,
  canPlaceIn,
  creditsOf,
  defaultColumns,
  fmtCredits,
  initialState,
  loadState,
  mapSlots,
  moveInColumns,
  placementProblem,
  prereqProblems,
  remapColumns,
  storageKey,
} from '../../src/planner/plannerLogic.js'

const cse = PROGRAMS.cse
const base = { coop: false, pattern: 'A', extraYears: 0 }

// Minimal in-memory localStorage for loadState/initialState.
class MemoryStorage {
  constructor() { this.m = new Map() }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null }
  setItem(k, v) { this.m.set(k, String(v)) }
  removeItem(k) { this.m.delete(k) }
  clear() { this.m.clear() }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage() })

const allIds = (cols) => Object.values(cols).flat()
const termIndex = (terms, cols) => {
  const m = {}
  terms.forEach((t, i) => (cols[t.id] ?? []).forEach((id) => (m[id] = i)))
  return m
}

describe('storageKey', () => {
  it('keeps the legacy key for non-co-op CSE', () => {
    expect(storageKey('cse', false)).toBe('cse-planner-v1')
  })
  it('separates programs and co-op modes', () => {
    expect(storageKey('cse', true)).toBe('planner-v1-cse-coop')
    expect(storageKey('soft', false)).toBe('planner-v1-soft')
    expect(storageKey('soft', true)).toBe('planner-v1-soft-coop')
  })
  it('gives each catalog year its own plan, and the default year keeps the old key', () => {
    expect(storageKey('cse', false, '202530')).toBe('cse-planner-v1')
    expect(storageKey('cse', false, '202630')).toBe('cse-planner-v1-202630')
    expect(storageKey('soft', true, '202630')).toBe('planner-v1-soft-coop-202630')
  })
})

describe('credits', () => {
  it('defaults to 0.5 and respects explicit credits including 0', () => {
    expect(creditsOf({})).toBe(0.5)
    expect(creditsOf({ credits: 0 })).toBe(0)
    expect(creditsOf({ credits: 1 })).toBe(1)
  })
  it('formats with one decimal and no float noise', () => {
    expect(fmtCredits(0.1 + 0.2)).toBe('0.3')
    expect(fmtCredits(20)).toBe('20.0')
  })
})

describe('buildTerms', () => {
  it('makes 4 years x 3 seasons without co-op', () => {
    const terms = buildTerms(base, cse)
    expect(terms).toHaveLength(12)
    expect(terms.map((t) => t.id).slice(0, 3)).toEqual(['1-F', '1-W', '1-S'])
    expect(terms.every((t) => !t.work)).toBe(true)
  })
  it('makes 5 years with co-op and marks work terms from the pattern', () => {
    const terms = buildTerms({ ...base, coop: true }, cse)
    expect(terms).toHaveLength(15)
    const work = terms.filter((t) => t.work).map((t) => t.id)
    expect(work).toEqual(cse.coop.A.work)
  })
  it('falls back to pattern A for an unknown pattern', () => {
    const terms = buildTerms({ ...base, coop: true, pattern: 'Z' }, cse)
    expect(terms.filter((t) => t.work).map((t) => t.id)).toEqual(cse.coop.A.work)
  })
  it('adds extra years', () => {
    expect(buildTerms({ ...base, extraYears: 2 }, cse)).toHaveLength(18)
  })
})

describe('defaultColumns', () => {
  for (const prog of ALL_PROGRAMS) {
    for (const coop of [false, true]) {
      for (const pattern of Object.keys(prog.coop)) {
        if (!coop && pattern !== 'A') continue
        it(`${prog.id}${coop ? ` co-op ${pattern}` : ''}: every course placed exactly once, never in summer or work terms`, () => {
          const terms = buildTerms({ coop, pattern, extraYears: 0 }, prog)
          const cols = defaultColumns(terms, prog)
          const ids = allIds(cols)
          expect(ids.sort()).toEqual(prog.courses.map((c) => c.id).sort())
          for (const t of terms) {
            if (t.season === 'S' || t.work) expect(cols[t.id]).toEqual([])
          }
        })
      }
    }
  }

  it('puts map column n into the nth non-summer study term', () => {
    const terms = buildTerms(base, cse)
    const cols = defaultColumns(terms, cse)
    const slots = mapSlots(terms)
    expect(cols[slots[0].id]).toContain('MATH 1004')
    expect(cols[slots[7].id]).toContain('ECOR 4995')
  })
})

describe('remapColumns', () => {
  it('keeps each course in the same nth study term when switching co-op patterns', () => {
    const a = buildTerms({ coop: true, pattern: 'A', extraYears: 0 }, cse)
    const c = buildTerms({ coop: true, pattern: 'C', extraYears: 0 }, cse)
    const colsA = defaultColumns(a, cse)
    const colsC = remapColumns(colsA, a, c)
    expect(allIds(colsC).sort()).toEqual(allIds(colsA).sort())
    expect(colsC).toEqual(defaultColumns(c, cse))
  })
  it('moves summer courses into a surviving term rather than dropping them', () => {
    const a = buildTerms({ coop: true, pattern: 'A', extraYears: 0 }, cse)
    const c = buildTerms({ coop: true, pattern: 'C', extraYears: 0 }, cse)
    const cols = defaultColumns(a, cse)
    cols['1-S'].push(cols['1-F'].shift())
    const out = remapColumns(cols, a, c)
    expect(allIds(out)).toHaveLength(cse.courses.length)
  })
})

describe('moveInColumns', () => {
  const terms = buildTerms(base, cse)
  const start = () => defaultColumns(terms, cse)

  it('moves a course to another term at the given index', () => {
    const cols = start()
    const out = moveInColumns(cols, 'MATH 1004', '1-W', 0, cse.byId)
    expect(out['1-W'][0]).toBe('MATH 1004')
    expect(out['1-F']).not.toContain('MATH 1004')
    expect(allIds(out)).toHaveLength(cse.courses.length)
  })
  it('does not mutate the input', () => {
    const cols = start()
    const snapshot = JSON.stringify(cols)
    moveInColumns(cols, 'MATH 1004', '1-W', 0, cse.byId)
    expect(JSON.stringify(cols)).toBe(snapshot)
  })
  it('reorders within the same term (moving down accounts for the removed slot)', () => {
    const cols = start()
    const list = cols['1-F']
    // Drop the first card "before" the third card -> it lands second.
    const out = moveInColumns(cols, list[0], '1-F', 2, cse.byId)
    expect(out['1-F']).toEqual([list[1], list[0], list[2], ...list.slice(3)])
  })
  it('reorders within the same term (moving up)', () => {
    const cols = start()
    const list = cols['1-F']
    const out = moveInColumns(cols, list[3], '1-F', 0, cse.byId)
    expect(out['1-F'][0]).toBe(list[3])
    expect(out['1-F']).toHaveLength(list.length)
  })
  it('dropping onto its own position is a no-op', () => {
    const cols = start()
    const list = cols['1-F']
    expect(moveInColumns(cols, list[2], '1-F', 2, cse.byId)['1-F']).toEqual(list)
    expect(moveInColumns(cols, list[2], '1-F', 3, cse.byId)['1-F']).toEqual(list)
  })
  it('clamps out-of-range indexes to the end / start', () => {
    const cols = start()
    expect(moveInColumns(cols, 'MATH 1004', '1-W', 999, cse.byId)['1-W'].at(-1)).toBe('MATH 1004')
    expect(moveInColumns(cols, 'MATH 1004', '1-W', -5, cse.byId)['1-W'][0]).toBe('MATH 1004')
  })
  it('moves into an empty summer term', () => {
    const out = moveInColumns(start(), 'MATH 1104', '1-S', 0, cse.byId)
    expect(out['1-S']).toEqual(['MATH 1104'])
  })
  it('keeps the two-term capstone at the top of its term', () => {
    const cols = start()
    const cap = Object.keys(cols).find((k) => cols[k].includes('SYSC 4907'))
    const out = moveInColumns(cols, 'SYSC 4810', cap, 0, cse.byId)
    expect(out[cap][0]).toBe('SYSC 4907')
    const moved = moveInColumns(cols, 'SYSC 4907', '3-F', 3, cse.byId)
    expect(moved['3-F'][0]).toBe('SYSC 4907')
  })
  it('survives a long random sequence of moves without losing or duplicating courses', () => {
    let cols = start()
    const ids = cse.courses.map((c) => c.id)
    const termIds = terms.map((t) => t.id)
    let seed = 42
    const rand = (n) => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) % n)
    for (let i = 0; i < 500; i++) {
      const to = termIds[rand(termIds.length)]
      cols = moveInColumns(cols, ids[rand(ids.length)], to, rand(cols[to].length + 2), cse.byId)
    }
    expect(allIds(cols).sort()).toEqual([...ids].sort())
  })
})

describe('placementProblem', () => {
  const fall = { season: 'F' }
  const summer = { season: 'S' }
  it('flags a course placed in a season it is not offered', () => {
    expect(placementProblem(cse.byId['MATH 1004'], summer, {})).toMatch(/Not offered in Summer/)
    expect(placementProblem(cse.byId['SYSC 3010'], fall, {})).toMatch(/Not offered in Fall.*Winter/)
  })
  it('is null when offered', () => {
    expect(placementProblem(cse.byId['MATH 1004'], fall, {})).toBeNull()
  })
  it('is null for an unpicked elective and uses the picked code otherwise', () => {
    const slot = cse.courses.find((c) => c.pick === 'CSE_ENG')
    expect(placementProblem(slot, summer, {})).toBeNull()
    expect(placementProblem(slot, fall, { [slot.id]: 'SYSC 3010' })).toMatch(/Not offered in Fall/)
  })
  it('only lets a capstone sit in a Fall term, in every program and year', () => {
    for (const prog of ALL_PROGRAMS) {
      const cap = prog.courses.find((c) => c.fallOnly)
      expect(canPlaceIn(cap, fall), prog.id).toBe(true)
      expect(canPlaceIn(cap, { season: 'W' }), prog.id).toBe(false)
      expect(canPlaceIn(cap, summer), prog.id).toBe(false)
      expect(placementProblem(cap, { season: 'W' }, {}), prog.id).toMatch(/Fall term/)
      expect(placementProblem(cap, fall, {}), prog.id).toBeNull()
    }
    expect(canPlaceIn(cse.byId['MATH 1004'], { season: 'W' })).toBe(true)
  })
  it('capstone boxes carry the cross-listing and note from their PDF', () => {
    const at = (id, year) => ALL_PROGRAMS.find((p) => p.id === id && p.year === year)
    const cap = (id, year) => at(id, year).courses.find((c) => c.fallOnly)
    expect(cap('cse', '202530').code).toBe('SYSC 4907 / ELEC 4907 / ECOR 4907')
    expect(cap('cse', '202530').note).toMatch(/Register in SYSC 4907 .* SCE; register in ELEC 4907 .* DOE/)
    expect(cap('soft', '202530').code).toBe('SYSC 4907 / ECOR 4907')
    expect(cap('comm', '202630').code).toBe('SYSC 4907 / ECOR 4907 / ELEC 4907')
    expect(cap('elec', '202530').code).toBe('ELEC 4907 / SYSC 4907 / ECOR 4907')
    expect(cap('cive', '202530').code).toBe('CIVE 4918 / ECOR 4907')
    expect(cap('cive', '202530').note).toMatch(/3\.5 credits of third year courses/)
    expect(cap('eng-phys', '202630').code).toBe('ELEC 4908 / ECOR 4907')
    expect(cap('mect', '202630').code).toBeUndefined()
    // ACSE 2026-27 points its box at a note about CIVE electives: that note is not attached.
    expect(cap('acse', '202630').note).toBeUndefined()
  })
  it('every default layout puts the capstone in a Fall term', () => {
    for (const prog of ALL_PROGRAMS) {
      for (const coop of [false, true]) {
        for (const pattern of Object.keys(prog.coop)) {
          const terms = buildTerms({ coop, pattern, extraYears: 0 }, prog)
          const cols = defaultColumns(terms, prog)
          const cap = prog.courses.find((c) => c.fallOnly).id
          const term = terms.find((t) => cols[t.id].includes(cap))
          expect(term.season, `${prog.id} ${prog.year} ${coop} ${pattern}`).toBe('F')
        }
      }
    }
  })
})

describe('prereqProblems', () => {
  const terms = buildTerms(base, cse)

  it('the default CSE map has no prerequisite problems', () => {
    const cols = defaultColumns(terms, cse)
    const idx = termIndex(terms, cols)
    for (const c of cse.courses) expect(prereqProblems(c, idx[c.id], idx), c.id).toEqual([])
  })

  for (const prog of ALL_PROGRAMS) {
    it(`${prog.id}: the default map has no prerequisite problems`, () => {
      const t = buildTerms(base, prog)
      const idx = termIndex(t, defaultColumns(t, prog))
      const issues = prog.courses.flatMap((c) => prereqProblems(c, idx[c.id], idx).map((p) => `${c.id}: ${p}`))
      expect(issues).toEqual([])
    })
  }

  it('flags a course placed in the same term as its prerequisite', () => {
    const cols = moveInColumns(defaultColumns(terms, cse), 'SYSC 1006', '1-F', 0, cse.byId)
    const idx = termIndex(terms, cols)
    expect(prereqProblems(cse.byId['SYSC 1006'], idx['SYSC 1006'], idx)).toEqual(['ECOR 1031 must be taken before this'])
  })
  it('flags a course placed before its prerequisite', () => {
    const cols = moveInColumns(defaultColumns(terms, cse), 'MATH 1004', '2-F', 0, cse.byId)
    const idx = termIndex(terms, cols)
    expect(prereqProblems(cse.byId['MATH 1005'], idx['MATH 1005'], idx).join()).toMatch(/MATH 1004 must be taken before/)
  })
  it('allows a corequisite in the same term but not after', () => {
    const c = cse.byId['PHYS 1004'] // co: ECOR 1033, ECOR 1034 (both in 1-W)
    let idx = termIndex(terms, defaultColumns(terms, cse))
    expect(prereqProblems(c, idx[c.id], idx)).toEqual([])
    idx = termIndex(terms, moveInColumns(defaultColumns(terms, cse), 'ECOR 1033', '2-F', 0, cse.byId))
    expect(prereqProblems(c, idx[c.id], idx)).toEqual(['ECOR 1033 must be taken before or with this'])
  })
  it('a wide (Fall+Winter) course accepts a corequisite in the following term', () => {
    const cols = defaultColumns(terms, cse)
    const cap = Object.keys(cols).find((k) => cols[k].includes('SYSC 4907'))
    const ci = terms.findIndex((t) => t.id === cap)
    const idx = { ...termIndex(terms, cols), 'ECOR 4995': ci + 1 }
    expect(prereqProblems(cse.byId['SYSC 4907'], ci, idx)).toEqual([])
    idx['ECOR 4995'] = ci + 2
    expect(prereqProblems(cse.byId['SYSC 4907'], ci, idx)).toHaveLength(1)
  })
  it('ignores prerequisites that are not on the map', () => {
    const c = { pre: [['NOPE 9999']], co: [] }
    expect(prereqProblems(c, 0, {})).toEqual([])
  })
  it('an "or" group is satisfied by any member', () => {
    const c = { pre: [['A', 'B']] }
    expect(prereqProblems(c, 3, { A: 5, B: 1 })).toEqual([])
    expect(prereqProblems(c, 3, { A: 5, B: 4 })).toEqual(['A or B must be taken before this'])
  })
})

describe('loadState / initialState', () => {
  it('returns defaults when nothing is saved', () => {
    const s = initialState(cse, false)
    expect(s).toMatchObject({ coop: false, pattern: 'A', extraYears: 0, finished: [], picks: {}, arrows: true })
    expect(allIds(s.columns)).toHaveLength(cse.courses.length)
  })
  it('returns null for missing or corrupt storage', () => {
    expect(loadState(cse, false)).toBeNull()
    localStorage.setItem(storageKey('cse', false), '{not json')
    expect(loadState(cse, false)).toBeNull()
    localStorage.setItem(storageKey('cse', false), JSON.stringify({ foo: 1 }))
    expect(loadState(cse, false)).toBeNull()
  })
  it('round-trips a saved plan', () => {
    const s = initialState(cse, false)
    s.columns = moveInColumns(s.columns, 'MATH 1004', '1-S', 0, cse.byId)
    s.finished = ['MATH 1004']
    localStorage.setItem(storageKey('cse', false), JSON.stringify(s))
    const back = loadState(cse, false)
    expect(back.columns['1-S']).toEqual(['MATH 1004'])
    expect(back.finished).toEqual(['MATH 1004'])
  })
  it('repairs saved plans: drops unknown/duplicate ids and restores missing courses', () => {
    const s = initialState(cse, false)
    s.columns['1-F'].push('FAKE 1234', 'MATH 1104') // unknown + duplicate
    s.columns['2-W'] = s.columns['2-W'].filter((id) => id !== 'MATH 2004') // missing
    localStorage.setItem(storageKey('cse', false), JSON.stringify(s))
    const back = loadState(cse, false)
    const ids = allIds(back.columns)
    expect(ids).not.toContain('FAKE 1234')
    expect(ids.filter((id) => id === 'MATH 1104')).toHaveLength(1)
    expect(ids.sort()).toEqual(cse.courses.map((c) => c.id).sort())
  })
  it('resets an invalid co-op pattern to A', () => {
    const s = { ...initialState(cse, true), pattern: 'Q' }
    localStorage.setItem(storageKey('cse', true), JSON.stringify(s))
    expect(loadState(cse, true).pattern).toBe('A')
  })
  it('fills in fields missing from older saves', () => {
    const s = initialState(cse, false)
    delete s.finished
    delete s.picks
    delete s.expanded
    localStorage.setItem(storageKey('cse', false), JSON.stringify(s))
    expect(loadState(cse, false)).toMatchObject({ finished: [], picks: {}, expanded: [] })
  })
})
