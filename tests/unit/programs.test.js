import { describe, expect, it } from 'vitest'
import calendar from '../../src/planner/data/prerequisites.json'
import offerings from '../../src/planner/data/offerings.json'
import lists from '../../src/planner/data/elective-lists.json'
import { ALL_PROGRAMS, DEFAULT_PROGRAM, DEPTS, PROGRAMS, courseSeasons, electiveOptions, isCapstone, scheduleCode } from '../../src/planner/data/programs.js'

describe('program data integrity', () => {
  it('has a valid default program', () => {
    expect(PROGRAMS[DEFAULT_PROGRAM]).toBeDefined()
  })

  for (const prog of ALL_PROGRAMS) {
    describe(`${prog.id} ${prog.year}`, () => {
      it('has 8 map columns and unique course ids', () => {
        expect(prog.columns).toHaveLength(8)
        const ids = prog.courses.map((c) => c.id)
        expect(new Set(ids).size).toBe(ids.length)
      })

      it('has one Fall + Winter capstone, 1.0 credit, coloured by its department, in 4th-year Fall', () => {
        const caps = prog.courses.filter((c) => c.fallOnly)
        expect(caps.map((c) => c.id)).toHaveLength(1)
        const [cap] = caps
        expect(isCapstone(cap.id)).toBe(true)
        expect(cap).toMatchObject({ title: 'Engineering Design Project (Fall + Winter)', credits: 1, wide: true, standing: 4, col: 6 })
        const prefix = cap.id.split(' ')[0]
        const dept = { MAAE: 'MAE', AERO: 'MAE', MECH: 'MAE' }[prefix] ?? prefix
        expect(cap.dept).toBe(dept)
        expect(prog.courses.filter((c) => isCapstone(c.id)).map((c) => c.id)).toEqual([cap.id])
        // The box shows the cross-listing printed on the PDF, starting with its own code.
        const box = prog.columns[6].find((e) => e.code === cap.id)
        expect(cap.code ?? cap.id).toBe(box.label ?? box.code)
        expect((cap.code ?? cap.id).startsWith(cap.id)).toBe(true)
        if (box.note) expect(cap.note).toBe(box.note)
      })

      it('every course has a known department colour and a title', () => {
        for (const c of prog.courses) {
          expect(DEPTS[c.dept], c.id).toBeDefined()
          expect(c.title, c.id).toBeTruthy()
        }
      })

      it('every prerequisite/corequisite group is a non-empty list of codes', () => {
        for (const c of prog.courses) {
          for (const g of [...(c.pre ?? []), ...(c.co ?? [])]) {
            expect(Array.isArray(g) && g.length > 0, c.id).toBe(true)
            for (const code of g) expect(code).toMatch(/^[A-Z]{4} \d{4}$/)
          }
        }
      })

      it('totals about 20 credits (architecture 22.5, Communications 23.5)', () => {
        // Catches gross extraction errors. CIVE 202630 currently draws 19 credits; see the note in the summary.
        const total = prog.courses.reduce((n, c) => n + (c.credits ?? 0.5), 0)
        expect(total).toBeGreaterThanOrEqual(18.5)
        expect(total).toBeLessThanOrEqual(24)
      })

      it('has co-op patterns with work terms in valid term ids', () => {
        for (const p of Object.values(prog.coop)) {
          expect(p.label).toBeTruthy()
          for (const w of p.work) expect(w).toMatch(/^[1-5]-[FWS]$/)
        }
      })

      it('every non-elective course is in the scraped schedule', () => {
        // New MECT courses (2026-27 catalog) have no sections scheduled yet; the UI shows
        // "Not in the scraped schedule" for them. Anything else missing is a scrape gap.
        // Courses the PDF maps show that are not in the current terms' schedule (no sections in
        // 202620/202630/202710). The 2023/2024 catalogs are historical, so they are not checked.
        const notYetScheduled = /^MECT \d{4}$/
        const notInCurrentTerms = new Set([
          'AERO 3303', 'AERO 3504', 'ARCC 2202', 'ARCH 1000', 'ARCH 3221', 'ARCH 3331', 'CIVE 3307',
          'ENVE 2100', 'ENVE 2300', 'ENVE 3100', 'ENVE 3104', 'ENVE 3105', 'MECH 2600', 'SREE 2100',
          'SREE 3100', 'SREE 3200', 'SREE 3300', 'SREE 4100', 'SYSC 2006', 'SYSC 3512', 'SYSC 3522', 'SYSC 4511',
        ])
        const missing = prog.courses
          .filter((c) => !c.elective && !courseSeasons(c.id) && !notYetScheduled.test(c.id) && !notInCurrentTerms.has(c.id))
          .filter(() => +prog.year >= 202530)
          .map((c) => c.id)
        expect(missing).toEqual([])
      })

      it('every pickable elective slot has options, none of them required courses', () => {
        for (const c of prog.courses.filter((x) => x.pick)) {
          const opts = electiveOptions(c.pick, prog)
          expect(opts.length, c.id).toBeGreaterThan(0)
          for (const o of opts) {
            expect(prog.required.has(o.code), `${c.id} offers required ${o.code}`).toBe(false)
            expect(o.title).toBeTruthy()
          }
          expect(new Set(opts.map((o) => o.code)).size).toBe(opts.length)
        }
      })
    })
  }
})

describe('scheduleCode', () => {
  const cse = PROGRAMS.cse
  it('uses the course id for regular courses and the pick for electives', () => {
    const slot = cse.courses.find((c) => c.elective)
    expect(scheduleCode(cse.byId['MATH 1004'])).toBe('MATH 1004')
    expect(scheduleCode(slot, {})).toBeNull()
    expect(scheduleCode(slot, { [slot.id]: 'SYSC 4001' })).toBe('SYSC 4001')
  })
})

describe('scraped data files', () => {
  it('offerings: every season list only contains F/W/S', () => {
    for (const [code, c] of Object.entries(offerings.courses)) {
      expect(c.seasons.length, code).toBeGreaterThan(0)
      for (const s of c.seasons) expect(['F', 'W', 'S']).toContain(s)
    }
  })
  it('calendar entries have a title and string prerequisites', () => {
    for (const [code, c] of Object.entries(calendar)) {
      expect(c.title, code).toBeTruthy()
      expect(typeof c.prerequisites, code).toBe('string')
    }
  })
  it('elective lists are well-formed', () => {
    for (const [key, l] of Object.entries(lists)) {
      expect(l.courses.length, key).toBeGreaterThan(0)
      for (const c of l.courses) expect(c.code).toMatch(/^[A-Z]{4} \d{4}$/)
    }
  })
})
