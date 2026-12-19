// Computer Systems Engineering program map (catalog year 202530, updated 13/03/2025).
// `col` is the program-map column (0 = 1st-year Fall … 7 = 4th-year Winter).
// `pre`  : required prerequisites, a list of groups; a group is satisfied by any one code in it.
// `co`   : prerequisites that may also be taken concurrently (same term is fine).
// `standing`: year standing shown above the box on the map (2nd / 3rd / 4th).
// Structured from the Undergraduate Calendar text in prerequisites.json; only
// courses that appear on this map are listed as prerequisites.

export const DEPTS = {
  MATH: { label: 'Mathematics', color: '#2f9e44' },
  SCI: { label: 'Science (CHEM / PHYS / elective)', color: '#f2e27a' },
  SYSC: { label: 'Systems & Computer Eng.', color: '#8e3bbf' },
  ELEC: { label: 'Electronics', color: '#f07a1a' },
  ECOR: { label: 'Engineering core / CCDP', color: '#111111' },
  CSE: { label: 'Complementary studies elective', color: '#7a1010' },
  ENG: { label: 'Engineering elective', color: '#a8a8a8' },
}

export const COURSES = [
  // ---- 1st year Fall
  { id: 'MATH 1004', title: 'Calculus for Eng. Students', dept: 'MATH', col: 0 },
  { id: 'CHEM 1101', title: 'Chemistry for Eng. Students', dept: 'SCI', col: 0 },
  { id: 'CS-ELEC-1', code: 'Elective', title: 'Complementary Studies Elective', dept: 'CSE', col: 0, elective: true },
  { id: 'ECOR 1031', title: 'Programming & Data Management', dept: 'ECOR', col: 0 },
  { id: 'ECOR 1032', title: 'Circuits & Mechatronics', dept: 'ECOR', col: 0 },
  { id: 'ECOR 1055', title: 'Introduction to Engineering Disciplines I', dept: 'ECOR', col: 0, credits: 0, dashed: true },
  { id: 'ECOR 1057', title: 'Engineering Profession', dept: 'ECOR', col: 0, credits: 0, dashed: true },

  // ---- 1st year Winter
  { id: 'MATH 1104', title: 'Linear Algebra for Eng. Students', dept: 'MATH', col: 1 },
  { id: 'PHYS 1004', title: 'Introductory Electromagnetism & Wave Motion', dept: 'SCI', col: 1, pre: [['MATH 1004']], co: [['ECOR 1033'], ['ECOR 1034']] },
  { id: 'SYSC 1006', title: 'Foundation of Imperative Programming', dept: 'SYSC', col: 1, pre: [['ECOR 1031']], note: 'C- or better required for degree progression' },
  { id: 'ECOR 1033', title: 'Statics', dept: 'ECOR', col: 1 },
  { id: 'ECOR 1034', title: 'Dynamics', dept: 'ECOR', col: 1 },
  { id: 'ECOR 1056', title: 'Introduction to Engineering Disciplines II', dept: 'ECOR', col: 1, credits: 0, dashed: true },

  // ---- 2nd year Fall
  { id: 'MATH 1005', title: 'Differential Equations & Infinite Series', dept: 'MATH', col: 2, pre: [['MATH 1004']], co: [['MATH 1104']] },
  { id: 'SYSC 2004', title: 'O.O. Software Development', dept: 'SYSC', col: 2, standing: 2, pre: [['SYSC 1006']] },
  { id: 'SYSC 2100', title: 'Algorithms & Data Structures', dept: 'SYSC', col: 2, standing: 2, pre: [['SYSC 1006']], note: 'Note (a): C- in SYSC 1006' },
  { id: 'SYSC 2310', title: 'Introduction to Digital Systems', dept: 'SYSC', col: 2, standing: 2, pre: [['ECOR 1031'], ['ECOR 1032'], ['MATH 1104'], ['PHYS 1004']] },
  { id: 'ELEC 2501', title: 'Circuits & Signals', dept: 'ELEC', col: 2, standing: 2, pre: [['PHYS 1004'], ['ECOR 1032']], co: [['MATH 1005']] },

  // ---- 2nd year Winter
  { id: 'MATH 2004', title: 'Multivariable Calculus for Eng. Students', dept: 'MATH', col: 3, pre: [['MATH 1005'], ['MATH 1104']] },
  { id: 'CCDP 2100', title: 'Communication Skills for Eng. Students', dept: 'ECOR', col: 3, standing: 2 },
  { id: 'SYSC 2510', title: 'Probability, Statistics & Random Processes', dept: 'SYSC', col: 3, standing: 2, pre: [['MATH 1004'], ['MATH 1104']] },
  { id: 'SYSC 2320', title: 'Computer Organization & Architecture', dept: 'SYSC', col: 3, standing: 2, pre: [['SYSC 2310']] },
  { id: 'ELEC 2507', title: 'Electronics I', dept: 'ELEC', col: 3, standing: 2, pre: [['ELEC 2501'], ['MATH 1005']] },
  { id: 'SCI-ELEC', code: 'Elective', title: 'Science Elective', dept: 'SCI', col: 3, elective: true, pick: 'SCI', note: 'Note (b): BIOL 1103/1104, CHEM 2302/2800, PHYS 1001/1003' },

  // ---- 3rd year Fall
  { id: 'SYSC 3020', title: 'Introduction to Software Engineering', dept: 'SYSC', col: 4, pre: [['SYSC 2004']] },
  { id: 'SYSC 3310', title: 'Introduction to Real-Time Systems', dept: 'SYSC', col: 4, pre: [['SYSC 1006'], ['SYSC 2320']], note: 'Note (a): C- in SYSC 1006' },
  { id: 'SYSC 3600', title: 'Systems & Simulation', dept: 'SYSC', col: 4, standing: 2, pre: [['ECOR 1031'], ['ECOR 1032'], ['ECOR 1033'], ['ECOR 1034'], ['MATH 1005']] },
  { id: 'SYSC 4001', title: 'Operating Systems', dept: 'SYSC', col: 4, pre: [['SYSC 1006'], ['SYSC 2320']], note: 'Note (a): C- in SYSC 1006' },
  { id: 'ECOR 2050', title: 'Design & Analysis of Engineering Experiments', dept: 'ECOR', col: 4, standing: 2, pre: [['MATH 1004']] },
  { id: 'CS-ELEC-2', code: 'Elective', title: 'Complementary Studies Elective', dept: 'CSE', col: 4, elective: true },

  // ---- 3rd year Winter
  { id: 'SYSC 3010', title: 'Computer Systems Development Project', dept: 'SYSC', col: 5, pre: [['SYSC 2100']], co: [['SYSC 3310']] },
  { id: 'SYSC 3313', title: 'Real-Time Embedded Systems', dept: 'SYSC', col: 5, standing: 3, pre: [['SYSC 2100'], ['SYSC 4001']] },
  { id: 'SYSC 3320', title: 'Computer Systems Design', dept: 'SYSC', col: 5, standing: 3, pre: [['SYSC 3310']] },
  { id: 'SYSC 3501', title: 'Communication Theory', dept: 'SYSC', col: 5, pre: [['SYSC 3600']] },
  { id: 'ECOR 3800', title: 'Engineering Economics', dept: 'ECOR', col: 5, standing: 3, pre: [['ECOR 1031'], ['ECOR 1032'], ['ECOR 1033'], ['ECOR 1034'], ['ECOR 1055'], ['ECOR 1056'], ['ECOR 1057']] },

  // ---- 4th year Fall
  { id: 'SYSC 4907', code: 'SYSC 4907 / ELEC 4907 / ECOR 4907', title: 'Engineering Project (Fall + Winter)', dept: 'SYSC', col: 6, standing: 4, credits: 1, wide: true, pre: [['ECOR 3800']], co: [['ECOR 4995']], note: 'Note (e): SYSC 4907 if supervisor is in SCE, ELEC 4907 if in DOE. Runs Fall through Winter.' },
  { id: 'SYSC 4310', title: 'Computer Systems Architecture', dept: 'SYSC', col: 6, pre: [['SYSC 3320']] },
  { id: 'SYSC 4602', title: 'Computer Communications', dept: 'SYSC', col: 6, standing: 3, co: [['ECOR 2050', 'SYSC 2510']] },
  { id: 'SYSC 4805', title: 'Computer Systems Design Lab', dept: 'SYSC', col: 6, pre: [['SYSC 3310']] },
  { id: 'SYSC 4810', title: 'Introduction to Network & Software Security', dept: 'SYSC', col: 6, standing: 4 },
  { id: 'ECOR 2995', title: 'Engineering Portfolio', dept: 'ECOR', col: 6, credits: 0, portfolio: true, note: 'Note (f): register once 4th-year status is achieved, before or with ECOR 4995' },

  // ---- 4th year Winter
  { id: 'ENG-ELEC-1', code: 'Elective', title: 'Engineering Elective', dept: 'ENG', col: 7, elective: true, pick: 'ENG', note: 'Note (c): 3000/4000-level ELEC or SYSC, or MECH 4503' },
  { id: 'ENG-ELEC-2', code: 'Elective', title: 'Engineering Elective', dept: 'ENG', col: 7, elective: true, pick: 'ENG', note: 'Note (c): 3000/4000-level ELEC or SYSC, or MECH 4503' },
  { id: 'ENG-ELEC-3', code: 'Elective', title: 'Engineering Elective', dept: 'ENG', col: 7, elective: true, pick: 'ENG', note: 'Note (c): 3000/4000-level ELEC or SYSC, or MECH 4503' },
  { id: 'ECOR 4995', title: 'Professional Practice', dept: 'ECOR', col: 7, standing: 4, co: [['ECOR 2995']], note: 'Note (d): may be taken in Winter if needed' },
]

export const COURSE_BY_ID = Object.fromEntries(COURSES.map((c) => [c.id, c]))

// The real course code for a slot: an elective uses whatever was picked for it.
export const scheduleCode = (c, picks = {}) => picks[c.id] ?? (c.elective ? null : c.id)

// Elective choices. ENG = note (c): 3000/4000-level ELEC or SYSC, or MECH 4503.
// SCI = note (b). Built from the calendar database, minus courses the map already requires.
const ELEC_4907_ALIASES = ['ELEC 4907', 'ECOR 4907']
export function electiveOptions(kind, calendar) {
  if (kind === 'SCI') {
    return ['BIOL 1103', 'BIOL 1104', 'CHEM 2302', 'CHEM 2800', 'PHYS 1001', 'PHYS 1003'].filter((c) => calendar[c])
  }
  const required = new Set([...COURSES.map((c) => c.id), ...ELEC_4907_ALIASES])
  const pool = Object.keys(calendar).filter(
    (code) => /^(SYSC|ELEC) [3-4]\d{3}$/.test(code) && !required.has(code)
  )
  return [...pool, 'MECH 4503'].filter((c) => calendar[c])
}

// Co-op work/study patterns for Computer Systems Engineering, from
// https://carleton.ca/co-op/co-op-work-study-patterns/faculty-of-engineering-and-design/
// Year 1 is all study (summer off). Keys are `${year}-${season}` for WORK terms.
export const COOP_PATTERNS = {
  A: {
    label: 'Admitted Fall of 2nd year',
    work: ['2-S', '3-W', '3-S', '4-F', '4-S'],
  },
  B: {
    label: 'Admitted Winter of 2nd year',
    work: ['3-W', '3-S', '4-F', '4-S'],
    study: ['2-S'],
  },
  C: {
    label: 'Admitted Fall of 3rd year',
    work: ['3-S', '4-F', '4-W', '4-S'],
  },
}
