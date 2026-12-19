// Carleton B.Eng. program maps (catalog year 202530; Mechatronics 202630).
//
// CATALOG holds every course that appears on a supported map. Prerequisites are
// structured from the Undergraduate Calendar text in prerequisites.json and the
// arrows on the program-map PDFs:
//   pre      required prerequisites: a list of groups, any one code in a group satisfies it
//   co       prerequisites that may also be taken in the same term
//   standing year standing shown above the box (2nd / 3rd / 4th)
// Codes that are not on the selected program's map are ignored when checking.
//
// Each program's `columns` lists the 8 map columns (1st-year Fall … 4th-year Winter).
// An entry is a course id, [id, overrides], or an elective token from E.* below.

import calendar from './prerequisites.json'
import offerings from './offerings.json'
import lists from './elective-lists.json'

export const DEPTS = {
  MATH: { color: '#2f9e44' },
  SCI: { color: '#f2e27a' },
  SYSC: { color: '#8e3bbf' },
  ELEC: { color: '#f07a1a' },
  ECOR: { color: '#111111' },
  MAE: { color: '#e8262b' },
  MECT: { color: '#3fd43f' },
  CSE: { color: '#7a1010' },
  ENG: { color: '#a8a8a8' },
}

const ECOR_FIRST_YEAR = [['ECOR 1031'], ['ECOR 1032'], ['ECOR 1033'], ['ECOR 1034'], ['ECOR 1055'], ['ECOR 1056'], ['ECOR 1057']]
const ECOR_CORE = [['ECOR 1031'], ['ECOR 1032'], ['ECOR 1033'], ['ECOR 1034']]

const CATALOG = {
  // ---- first year (common)
  'MATH 1004': { title: 'Calculus for Eng. Students', dept: 'MATH' },
  'MATH 1104': { title: 'Linear Algebra for Eng. Students', dept: 'MATH' },
  'CHEM 1101': { title: 'Chemistry for Eng. Students', dept: 'SCI' },
  'PHYS 1004': { title: 'Introductory Electromagnetism & Wave Motion', dept: 'SCI', pre: [['MATH 1004']], co: [['ECOR 1033'], ['ECOR 1034']] },
  'ECOR 1031': { title: 'Programming & Data Management', dept: 'ECOR' },
  'ECOR 1032': { title: 'Circuits & Mechatronics', dept: 'ECOR' },
  'ECOR 1033': { title: 'Statics', dept: 'ECOR' },
  'ECOR 1034': { title: 'Dynamics', dept: 'ECOR' },
  'ECOR 1055': { title: 'Introduction to Engineering Disciplines I', dept: 'ECOR', credits: 0, dashed: true },
  'ECOR 1056': { title: 'Introduction to Engineering Disciplines II', dept: 'ECOR', credits: 0, dashed: true },
  'ECOR 1057': { title: 'Engineering Profession', dept: 'ECOR', credits: 0, dashed: true },

  // ---- math
  'MATH 1005': { title: 'Differential Equations & Infinite Series', dept: 'MATH', pre: [['MATH 1004']], co: [['MATH 1104']] },
  'MATH 2004': { title: 'Multivariable Calculus for Eng. Students', dept: 'MATH', pre: [['MATH 1005'], ['MATH 1104']] },
  'MATH 3705': { title: 'Mathematical Methods I', dept: 'MATH', pre: [['MATH 1005'], ['MATH 2004']] },

  // ---- engineering core
  'CCDP 2100': { title: 'Communication Skills for Eng. Students', dept: 'ECOR', standing: 2 },
  'ECOR 2050': { title: 'Design & Analysis of Engineering Experiments', dept: 'ECOR', standing: 2, pre: [['MATH 1004']] },
  'ECOR 3800': { title: 'Engineering Economics', dept: 'ECOR', standing: 3, pre: ECOR_FIRST_YEAR },
  'ECOR 2995': { title: 'Engineering Portfolio', dept: 'ECOR', credits: 0, portfolio: true, note: 'Register once 4th-year status is achieved, before or with ECOR 4995' },
  'ECOR 4995': { title: 'Professional Practice', dept: 'ECOR', standing: 4, co: [['ECOR 2995']] },

  // ---- SYSC
  'SYSC 1006': { title: 'Foundation of Imperative Programming', dept: 'SYSC', pre: [['ECOR 1031']], note: 'C- or better required for degree progression' },
  'SYSC 2004': { title: 'O.O. Software Development', dept: 'SYSC', standing: 2, pre: [['SYSC 1006']] },
  'SYSC 2100': { title: 'Algorithms & Data Structures', dept: 'SYSC', standing: 2, pre: [['SYSC 1006']] },
  'SYSC 2310': { title: 'Introduction to Digital Systems', dept: 'SYSC', standing: 2, pre: [['ECOR 1031'], ['ECOR 1032'], ['MATH 1104'], ['PHYS 1004']] },
  'SYSC 2320': { title: 'Computer Organization & Architecture', dept: 'SYSC', standing: 2, pre: [['SYSC 2310']] },
  'SYSC 2510': { title: 'Probability, Statistics & Random Processes', dept: 'SYSC', standing: 2, pre: [['MATH 1004'], ['MATH 1104']] },
  'SYSC 3010': { title: 'Computer Systems Development Project', dept: 'SYSC', pre: [['SYSC 2100']], co: [['SYSC 3310']] },
  'SYSC 3020': { title: 'Introduction to Software Engineering', dept: 'SYSC', pre: [['SYSC 2004']] },
  'SYSC 3101': { title: 'Programming Languages', dept: 'SYSC', pre: [['SYSC 2004']] },
  'SYSC 3110': { title: 'Software Design Project', dept: 'SYSC', pre: [['SYSC 2004'], ['SYSC 2100']] },
  'SYSC 3120': { title: 'Software Requirements Engineering', dept: 'SYSC', pre: [['SYSC 2004']] },
  'SYSC 3303': { title: 'Real-Time Concurrent Systems', dept: 'SYSC', pre: [['SYSC 2100'], ['SYSC 4001']] },
  'SYSC 3310': { title: 'Introduction to Real-Time Systems', dept: 'SYSC', pre: [['SYSC 1006'], ['SYSC 2320']] },
  'SYSC 3313': { title: 'Real-Time Embedded Systems', dept: 'SYSC', standing: 3, pre: [['SYSC 2100'], ['SYSC 4001']] },
  'SYSC 3320': { title: 'Computer Systems Design', dept: 'SYSC', standing: 3, pre: [['SYSC 3310']] },
  'SYSC 3501': { title: 'Communication Theory', dept: 'SYSC', pre: [['SYSC 3600']] },
  'SYSC 3600': { title: 'Systems & Simulation', dept: 'SYSC', standing: 2, pre: [...ECOR_CORE, ['MATH 1005']] },
  'SYSC 4001': { title: 'Operating Systems', dept: 'SYSC', pre: [['SYSC 1006'], ['SYSC 2320']] },
  'SYSC 4101': { title: 'Software Validation', dept: 'SYSC', pre: [['SYSC 3120', 'SYSC 3020']] },
  'SYSC 4106': { title: 'The Software Economy & Project Management', dept: 'SYSC', standing: 3, pre: ECOR_FIRST_YEAR, co: [['SYSC 3120']] },
  'SYSC 4120': { title: 'Software Architecture & Design', dept: 'SYSC', pre: [['SYSC 3120']] },
  'SYSC 4130': { title: 'Human Computer Interaction', dept: 'SYSC', pre: [['SYSC 3020', 'SYSC 3120']] },
  'SYSC 4310': { title: 'Computer Systems Architecture', dept: 'SYSC', pre: [['SYSC 3320']] },
  'SYSC 4602': { title: 'Computer Communications', dept: 'SYSC', standing: 3, co: [['ECOR 2050', 'SYSC 2510']] },
  'SYSC 4805': { title: 'Computer Systems Design Lab', dept: 'SYSC', pre: [['SYSC 3310']] },
  'SYSC 4806': { title: 'Software Engineering Lab', dept: 'SYSC', pre: [['COMP 3005'], ['SYSC 3110']] },
  'SYSC 4810': { title: 'Introduction to Network & Software Security', dept: 'SYSC', standing: 4 },
  'SYSC 4907': {
    code: 'SYSC 4907 / ELEC 4907 / ECOR 4907', title: 'Engineering Project (Fall + Winter)', dept: 'SYSC',
    standing: 4, credits: 1, wide: true, pre: [['ECOR 3800', 'SYSC 4106']], co: [['ECOR 4995']],
  },

  // ---- COMP (yellow on the Software map)
  'COMP 1805': { title: 'Discrete Structures I', dept: 'SCI', note: 'C- or better required for degree progression' },
  'COMP 2804': { title: 'Discrete Structures II', dept: 'SCI', pre: [['COMP 1805']], note: 'Note (b): C- in COMP 1805' },
  'COMP 3005': { title: 'Database Management Systems', dept: 'SCI', pre: [['COMP 1805'], ['SYSC 2004'], ['SYSC 2100']] },

  // ---- ELEC
  'ELEC 2501': { title: 'Circuits & Signals', dept: 'ELEC', standing: 2, pre: [['PHYS 1004'], ['ECOR 1032']], co: [['MATH 1005']] },
  'ELEC 2507': { title: 'Electronics I', dept: 'ELEC', standing: 2, pre: [['ELEC 2501'], ['MATH 1005']] },
  'ELEC 2602': { title: 'Electric Machines & Power', dept: 'ELEC', pre: [['ELEC 2501'], ['PHYS 1004']] },
  'ELEC 3508': { title: 'Power Electronics', dept: 'ELEC', pre: [['ELEC 2507'], ['ELEC 2602']] },
  'ELEC 3605': { title: 'Electrical Engineering', dept: 'ELEC', standing: 2, pre: [['ECOR 1032'], ['MATH 1005'], ['PHYS 1004']] },
  'ELEC 3909': { title: 'Electromagnetic Waves', dept: 'ELEC' },
  'ELEC 4509': { title: 'Communications Links', dept: 'ELEC', standing: 4 },

  // ---- MAAE / AERO / MECH (red on the map)
  'MAAE 2001': { title: 'Engineering Graphical Design', dept: 'MAE', standing: 2 },
  'AERO 2001': { title: 'Aerospace Engineering Graphical Design', dept: 'MAE', standing: 2 },
  'MAAE 2101': { title: 'Engineering Dynamics', dept: 'MAE', standing: 2, pre: [['ECOR 1034']] },
  'MAAE 2202': { title: 'Mechanics of Solids I', dept: 'MAE', standing: 2, pre: [['ECOR 1033']] },
  'MAAE 2300': { title: 'Fluid Mechanics I', dept: 'MAE', standing: 2, pre: [['ECOR 1033'], ['ECOR 1034']] },
  'MAAE 2400': { title: 'Thermodynamics & Heat Transfer', dept: 'MAE', standing: 2, pre: [['PHYS 1004']] },
  'MAAE 2700': { title: 'Engineering Materials', dept: 'MAE', standing: 2, pre: [['CHEM 1101']] },
  'MAAE 3004': { title: 'Dynamics of Machinery', dept: 'MAE', pre: [['MAAE 2101'], ['MATH 1005']] },
  'MAAE 3202': { title: 'Mechanics of Solids II', dept: 'MAE', pre: [['MAAE 2202']], co: [['MATH 1005']] },
  'MAAE 3300': { title: 'Fluid Mechanics II', dept: 'MAE', pre: [['MATH 2004'], ['MAAE 2300']] },
  'MAAE 3400': { title: 'Applied Thermodynamics', dept: 'MAE', pre: [['MATH 1005'], ['MAAE 2400']] },
  'MAAE 3500': { title: 'Feedback Control Systems', dept: 'MAE', pre: [['MATH 3705'], ['SYSC 3600']] },
  'MAAE 4102': { title: 'Materials: Strength & Fracture', dept: 'MAE', standing: 4, pre: [['MAAE 2202'], ['MAAE 2700'], ['MATH 3705']] },
  'MAAE 4907': {
    code: 'MAAE 4907 / ECOR 4907', title: 'Engineering Design Project (Fall + Winter)', dept: 'MAE',
    standing: 4, credits: 1, wide: true, pre: [['ECOR 3800'], ['MATH 3705']], co: [['AERO 4003', 'AERO 4842', 'MECH 4003']],
    note: 'Requires all 1st/2nd-year courses and 3.5 credits of 3rd-year courses',
  },
  'AERO 3002': { title: 'Aerospace Design & Practice', dept: 'MAE', standing: 3, pre: [['AERO 2001']] },
  'AERO 3240': { title: 'Orbital Mechanics', dept: 'MAE', pre: [['MAAE 2101']] },
  'AERO 3700': { title: 'Aerospace Materials', dept: 'MAE', pre: [['MAAE 2700']] },
  'AERO 3841': { title: 'Spacecraft Design I', dept: 'MAE', pre: [['AERO 3240'], ['ECOR 1032']] },
  'AERO 4003': { title: 'Aerospace Systems Design', dept: 'MAE', standing: 4, pre: [['AERO 3002'], ['MATH 3705']] },
  'AERO 4302': { title: 'Aerodynamics & Heat Transfer', dept: 'MAE', pre: [['MAAE 3300']] },
  'AERO 4306': { title: 'Aerospace Vehicle Performance', dept: 'MAE', standing: 4, pre: [['MAAE 3300'], ['MATH 3705']] },
  'AERO 4308': { title: 'Aircraft Stability & Control', dept: 'MAE', standing: 4, pre: [['MATH 3705']] },
  'AERO 4442': { title: 'Transatmospheric Spacecraft Propulsion', dept: 'MAE', standing: 4, pre: [['MAAE 2400'], ['MAAE 3300'], ['MATH 3705']] },
  'AERO 4446': { title: 'Heat Transfer for Aerospace Applications', dept: 'MAE', standing: 4, pre: [['MAAE 2400'], ['MAAE 3300'], ['MATH 3705']] },
  'AERO 4540': { title: 'Spacecraft Attitude Dynamics & Control', dept: 'MAE', standing: 4, pre: [['AERO 3240'], ['MAAE 3500'], ['MATH 3705']] },
  'AERO 4842': { title: 'Spacecraft Design II', dept: 'MAE', standing: 4, pre: [['AERO 3841'], ['MATH 3705']] },
  'MECH 3002': { title: 'Machine Design & Practice', dept: 'MAE', pre: [['MAAE 2001'], ['MAAE 3202']] },
  'MECH 3700': { title: 'Principles of Manufacturing', dept: 'MAE', pre: [['MAAE 2700']] },
  'MECH 4003': { title: 'Mechanical Systems Design', dept: 'MAE', standing: 4, pre: [['MATH 3705'], ['MECH 3002']] },
  'MECH 4406': { title: 'Heat Transfer', dept: 'MAE', standing: 4, pre: [['MAAE 2400'], ['MAAE 3300'], ['MATH 3705']] },

  // ---- MECT (bright green on the Mechatronics map)
  'MECT 3200': { title: 'Sensors & Actuator Hardware Control', dept: 'MECT', pre: [['ELEC 2507'], ['SYSC 2320']] },
  'MECT 3201': { title: 'Solid Mechanics', dept: 'MECT', pre: [['ECOR 1033'], ['MATH 1004']] },
  'MECT 3300': { title: 'Signal Processing', dept: 'MECT', pre: [['MATH 3705']] },
  'MECT 3500': { title: 'System Dynamics & Control', dept: 'MECT', pre: [['MATH 3705']] },
  'MECT 3510': { title: 'Mechatronics Design I', dept: 'MECT', pre: [['ELEC 3508'], ['MECT 3200'], ['SYSC 3310']] },
  'MECT 4400': { title: 'Thermo-Fluid', dept: 'MECT', pre: [['CHEM 1101'], ['MATH 1005']] },
  'MECT 4500': { title: 'Robotics', dept: 'MECT', pre: [['MECT 3500']] },
  'MECT 4510': { title: 'Mechatronics Design II', dept: 'MECT', pre: [['MECT 3510'], ['MECT 3500']] },
  'MECT 4907': { title: 'Engineering Design Project (Fall + Winter)', dept: 'MECT', standing: 4, credits: 1, wide: true, pre: [['ECOR 3800']] },
}

// ---- elective rules
// subjects + level range from the calendar database, plus/only explicit lists.
const ELECTIVE_RULES = {
  CS: null, // complementary studies: placeholder only
  CSE_SCI: { title: 'Science Elective', list: 'CSE_SCI', hint: 'Science electives for Computer Systems' },
  BSE: { title: 'Basic Science Elective', list: 'BSE', hint: lists.BSE.label },
  CSE_ENG: { title: 'Engineering Elective', subjects: ['SYSC', 'ELEC'], min: 3000, extra: ['MECH 4503'], hint: 'SYSC / ELEC 3000+ or MECH 4503' },
  SOFT_C: { title: 'Engineering Elective', subjects: ['SYSC', 'ELEC'], min: 3000, hint: 'SYSC / ELEC 3000+' },
  SOFT_D: { title: 'Engineering Elective', subjects: ['SYSC', 'ELEC'], min: 3000, list: 'COMP_SE', hint: 'SYSC / ELEC 3000+ or COMP electives for SE' },
  MAE4: { title: 'Engineering Elective', subjects: ['MAAE', 'AERO', 'MECH'], min: 4000, hint: 'MAAE / AERO / MECH 4000-level' },
  AERO_A_REQ: { title: 'Engineering Elective', only: ['AERO 4402', 'AERO 4442', 'AERO 4607'], hint: 'One of AERO 4402, 4442 or 4607' },
  AERO_D: {
    title: 'Engineering Elective', subjects: ['MAAE', 'AERO', 'MECH'], min: 4000,
    extra: ['AERO 3101', 'AERO 3700', 'ELEC 4503', 'ELEC 4600', 'ELEC 4709'], hint: 'MAAE / AERO / MECH 4000-level, or listed courses',
  },
  MECT_ENG: { title: 'Engineering Elective', subjects: ['MECH', 'SYSC', 'ELEC'], min: 3000, hint: 'MECH / SYSC / ELEC 3000-4000 level' },
}

const listInfo = Object.fromEntries(
  Object.values(lists).flatMap((l) => l.courses.map((c) => [c.code, c]))
)

export const courseTitle = (code) => calendar[code]?.title ?? listInfo[code]?.title ?? code
export const courseSeasons = (code) => offerings.courses[code]?.seasons ?? listInfo[code]?.seasons ?? null

// Elective tokens used in the layouts below.
const E = {
  CS: { el: 'CS' },
  BSE: { el: 'BSE' },
  CSE_SCI: { el: 'CSE_SCI', note: 'Note (b): science elective list' },
  CSE_ENG: { el: 'CSE_ENG', note: 'Note (c): 3000/4000-level ELEC or SYSC, or MECH 4503' },
  SOFT_C: { el: 'SOFT_C', note: 'Note (c): SYSC / ELEC 3000-level or above' },
  SOFT_D: { el: 'SOFT_D', note: 'Note (d): note (c) list, COMP electives for SE, or SYSC 5000-level' },
  MAE4: { el: 'MAE4', note: 'Note (a): MAAE / AERO / MECH 4000-level' },
  AERO_A_REQ: { el: 'AERO_A_REQ', note: 'Note (a): AERO 4402, AERO 4442 or AERO 4607' },
  AERO_D: { el: 'AERO_D', note: 'Note (a): MAAE/AERO/MECH 4000-level, AERO 3101/3700, ELEC 4503/4600/4709' },
  MECT_ENG: { el: 'MECT_ENG', note: 'Note (d): MECH, SYSC or ELEC 3000/4000-level' },
}

// Fall-2nd-year co-op admission differs between departments; Fall-3rd-year is the same.
const COOP_SCE = {
  A: { label: 'Admitted Fall of 2nd year', work: ['2-S', '3-W', '3-S', '4-F', '4-S'] },
  B: { label: 'Admitted Winter of 2nd year', work: ['3-W', '3-S', '4-F', '4-S'] },
  C: { label: 'Admitted Fall of 3rd year', work: ['3-S', '4-F', '4-W', '4-S'] },
}
const COOP_MAE = {
  A: { label: 'Admitted Fall of 2nd year', work: ['2-S', '3-S', '4-F', '4-W', '4-S'] },
  C: { label: 'Admitted Fall of 3rd year', work: ['3-S', '4-F', '4-W', '4-S'] },
}

const note = (n) => ({ note: n })
const NOTE_A_C = note('Note (a): C- in SYSC 1006')

const PROGRAM_DEFS = [
  {
    id: 'cse',
    name: 'Computer Systems Engineering',
    catalog: '202530',
    coop: COOP_SCE,
    columns: [
      ['MATH 1004', 'CHEM 1101', E.CS, 'ECOR 1031', 'ECOR 1032', 'ECOR 1055', 'ECOR 1057'],
      ['MATH 1104', 'PHYS 1004', 'SYSC 1006', 'ECOR 1033', 'ECOR 1034', 'ECOR 1056'],
      ['MATH 1005', 'SYSC 2004', ['SYSC 2100', NOTE_A_C], 'SYSC 2310', 'ELEC 2501'],
      ['MATH 2004', 'CCDP 2100', 'SYSC 2510', 'SYSC 2320', 'ELEC 2507', E.CSE_SCI],
      ['SYSC 3020', ['SYSC 3310', NOTE_A_C], 'SYSC 3600', ['SYSC 4001', NOTE_A_C], 'ECOR 2050', E.CS],
      ['SYSC 3010', 'SYSC 3313', 'SYSC 3320', 'SYSC 3501', 'ECOR 3800'],
      [['SYSC 4907', { pre: [['ECOR 3800']], gradient: true, note: 'Note (e): SYSC 4907 if supervisor is in SCE, ELEC 4907 if in DOE' }], 'SYSC 4310', 'SYSC 4602', 'SYSC 4805', 'SYSC 4810', 'ECOR 2995'],
      [E.CSE_ENG, E.CSE_ENG, E.CSE_ENG, ['ECOR 4995', note('Note (d): may be taken in Winter if needed')]],
    ],
  },
  {
    id: 'soft',
    name: 'Software Engineering',
    catalog: '202530',
    coop: COOP_SCE,
    columns: [
      ['MATH 1004', 'CHEM 1101', E.CS, 'ECOR 1031', 'ECOR 1032', 'ECOR 1055', 'ECOR 1057'],
      ['MATH 1104', 'PHYS 1004', 'SYSC 1006', 'ECOR 1033', 'ECOR 1034', 'ECOR 1056'],
      ['MATH 1005', 'SYSC 2004', 'SYSC 2310', ['SYSC 2100', NOTE_A_C], 'COMP 1805'],
      ['ECOR 2050', 'SYSC 3110', 'SYSC 2320', 'COMP 2804', 'CCDP 2100', E.BSE],
      ['SYSC 3101', 'SYSC 3120', ['SYSC 3310', NOTE_A_C], ['SYSC 4001', NOTE_A_C], E.BSE, 'COMP 3005'],
      ['SYSC 4120', 'SYSC 3303', 'SYSC 4106', 'SYSC 4130', 'SYSC 4806'],
      [['SYSC 4907', { code: 'SYSC 4907 / ECOR 4907' }], 'SYSC 4101', 'SYSC 4810', E.SOFT_C, ['ECOR 4995', note('Note (e): may be taken in Winter if needed')], 'ECOR 2995'],
      [E.CS, E.SOFT_C, E.SOFT_D, E.SOFT_D],
    ],
  },
  {
    id: 'mech',
    name: 'Mechanical Engineering',
    catalog: '202530',
    coop: COOP_MAE,
    columns: [
      ['MATH 1004', 'MATH 1104', E.BSE, 'ECOR 1031', 'ECOR 1032', 'ECOR 1055', 'ECOR 1057'],
      [E.CS, 'CHEM 1101', 'PHYS 1004', 'ECOR 1033', 'ECOR 1034', 'ECOR 1056'],
      ['MATH 1005', 'MAAE 2101', 'MAAE 2400', 'MAAE 2700', 'ECOR 2050'],
      ['MATH 2004', 'MAAE 2001', 'MAAE 2202', 'MAAE 2300', 'ELEC 3605'],
      ['MATH 3705', 'MAAE 3202', 'MAAE 3300', 'SYSC 3600', 'ECOR 3800', 'CCDP 2100'],
      ['MECH 3002', 'MAAE 3004', 'MAAE 3500', 'MECH 3700', 'MAAE 3400'],
      ['MAAE 4907', 'MECH 4003', 'MECH 4406', 'MAAE 4102', E.MAE4, 'ECOR 2995'],
      [E.CS, E.MAE4, E.MAE4, E.MAE4, ['ECOR 4995', note('Note (c): may be taken in Fall if needed')]],
    ],
  },
  {
    id: 'aero-a',
    name: 'Aerospace Eng.: Aerodynamics, Propulsion & Vehicle Performance',
    catalog: '202530',
    coop: COOP_MAE,
    columns: [
      ['MATH 1004', 'MATH 1104', E.BSE, 'ECOR 1033', 'ECOR 1034', 'ECOR 1055', 'ECOR 1057'],
      [E.CS, 'CHEM 1101', 'PHYS 1004', 'ECOR 1031', 'ECOR 1032', 'ECOR 1056'],
      ['MATH 1005', 'AERO 2001', 'MAAE 2202', 'MAAE 2300', 'ECOR 2050'],
      ['MATH 2004', 'MAAE 2101', 'MAAE 2400', 'MAAE 2700', 'ELEC 3605'],
      ['MATH 3705', 'MAAE 3004', 'MAAE 3300', 'AERO 3700', 'SYSC 3600', 'ECOR 3800'],
      ['AERO 3002', 'MAAE 3202', 'MAAE 3400', 'MAAE 3500', 'CCDP 2100'],
      ['MAAE 4907', 'AERO 4003', 'AERO 4302', 'AERO 4306', E.AERO_A_REQ, ['ECOR 4995', note('Note (c): may be taken in Winter if needed')], 'ECOR 2995'],
      ['AERO 4308', E.CS, E.MAE4, E.MAE4],
    ],
  },
  {
    id: 'aero-d',
    name: 'Aerospace Eng.: Space Systems Design',
    catalog: '202530',
    coop: COOP_MAE,
    columns: [
      ['MATH 1004', 'MATH 1104', E.BSE, 'ECOR 1033', 'ECOR 1034', 'ECOR 1055', 'ECOR 1057'],
      [E.CS, 'CHEM 1101', 'PHYS 1004', 'ECOR 1031', 'ECOR 1032', 'ECOR 1056'],
      ['MATH 1005', 'MAAE 2202', 'MAAE 2300', 'ECOR 2050', E.CS],
      ['MATH 2004', 'AERO 2001', 'MAAE 2101', 'MAAE 2400', 'SYSC 3600'],
      ['MATH 3705', 'AERO 3240', 'MAAE 3004', 'ELEC 3909', 'MAAE 2700', 'ECOR 3800'],
      ['AERO 3002', 'AERO 3841', 'MAAE 3300', 'MAAE 3500', 'CCDP 2100'],
      ['MAAE 4907', 'AERO 4842', 'AERO 4446', 'AERO 4540', E.AERO_D, ['ECOR 4995', note('Note (c): may be taken in Winter if needed')], 'ECOR 2995'],
      ['ELEC 4509', 'AERO 4442', E.AERO_D, E.AERO_D],
    ],
  },
  {
    id: 'mect',
    name: 'Mechatronics Engineering',
    catalog: '202630',
    coop: COOP_MAE,
    columns: [
      ['MATH 1004', 'MATH 1104', E.BSE, 'ECOR 1033', 'ECOR 1034', 'ECOR 1055', 'ECOR 1057'],
      ['CHEM 1101', 'PHYS 1004', E.CS, ['ECOR 1031', note('Note (a): C- or better required')], 'ECOR 1032', 'ECOR 1056'],
      ['MATH 1005', ['MATH 2004', { pre: [['MATH 1104']], co: [['MATH 1005']] }], ['ELEC 2501', { standing: 0 }], ['SYSC 2310', { standing: 0 }], 'SYSC 1006', ['MAAE 2001', { standing: 0 }]],
      ['MATH 3705', ['ELEC 2507', { standing: 0 }], 'ELEC 2602', ['SYSC 2320', { standing: 0 }], ['MAAE 2101', { standing: 0 }], 'CCDP 2100'],
      ['MECT 3300', 'MECT 3201', 'MECT 3200', 'ELEC 3508', ['SYSC 3310', note('Note (b): C- in SYSC 1006')], ['ECOR 2050', { standing: 0 }]],
      ['MECT 3510', 'MECT 3500', 'MECH 3002', 'MAAE 3004', ['ECOR 3800', note('Note (c): requires all first-year ECOR courses')]],
      ['MECT 4907', 'MECT 4510', 'MECT 4500', 'MECT 4400', E.MECT_ENG, 'ECOR 2995'],
      [E.CS, ['ECOR 4995', note('Note (e): may be taken in Fall or Winter')], E.MECT_ENG],
    ],
  },
]

function buildProgram(def) {
  const courses = []
  const counts = {}
  def.columns.forEach((col, ci) => {
    for (const entry of col) {
      if (entry.el) {
        counts[entry.el] = (counts[entry.el] ?? 0) + 1
        const rule = ELECTIVE_RULES[entry.el]
        const dept = entry.el === 'CS' ? 'CSE' : entry.el === 'BSE' || entry.el === 'CSE_SCI' ? 'SCI' : 'ENG'
        courses.push({
          id: `${entry.el}-${counts[entry.el]}`,
          code: 'Elective',
          title: rule?.title ?? 'Complementary Studies Elective',
          dept,
          col: ci,
          elective: true,
          pick: rule ? entry.el : undefined,
          note: entry.note,
        })
        continue
      }
      const [id, over] = Array.isArray(entry) ? entry : [entry, {}]
      const base = CATALOG[id]
      if (!base) throw new Error(`Unknown course ${id} in ${def.id}`)
      courses.push({ id, ...base, ...over, col: ci })
    }
  })
  const byId = Object.fromEntries(courses.map((c) => [c.id, c]))
  const required = new Set(courses.map((c) => c.id))
  if (byId['SYSC 4907'] || byId['MAAE 4907'] || byId['MECT 4907']) ['ELEC 4907', 'ECOR 4907'].forEach((c) => required.add(c))
  return { ...def, courses, byId, required }
}

export const PROGRAMS = Object.fromEntries(PROGRAM_DEFS.map((d) => [d.id, buildProgram(d)]))
export const DEFAULT_PROGRAM = 'cse'

// The real course code for a slot: an elective uses whatever was picked for it.
export const scheduleCode = (c, picks = {}) => picks[c.id] ?? (c.elective ? null : c.id)

// Options for an elective slot, as { code, title, seasons }.
export function electiveOptions(ruleKey, prog) {
  const rule = ELECTIVE_RULES[ruleKey]
  if (!rule) return []
  const codes = []
  if (rule.only) codes.push(...rule.only)
  if (rule.subjects) {
    const subj = new RegExp(`^(${rule.subjects.join('|')}) (\\d{4})$`)
    for (const code of Object.keys(calendar)) {
      const m = code.match(subj)
      if (m && +m[2] >= rule.min && +m[2] < 5000) codes.push(code)
    }
  }
  if (rule.extra) codes.push(...rule.extra)
  if (rule.list) codes.push(...lists[rule.list].courses.map((c) => c.code))
  const seen = new Set()
  return codes
    .filter((code) => !prog.required.has(code) && !seen.has(code) && seen.add(code))
    .filter((code) => calendar[code] || listInfo[code])
    .map((code) => ({ code, title: courseTitle(code), seasons: courseSeasons(code) }))
}

export const electiveHint = (ruleKey) => ELECTIVE_RULES[ruleKey]?.hint ?? ''
