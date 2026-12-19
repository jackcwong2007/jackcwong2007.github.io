import { expect } from '@playwright/test'

export const card = (page, id) => page.locator(`[data-card="${id}"]`).first()
export const column = (page, term) => page.locator(`[data-term="${term}"]`)
export const board = (page) => page.locator('.pl-board')

/** Course ids in a term, top to bottom, as rendered. */
export const idsIn = (page, term) =>
  column(page, term).locator('[data-card]').evaluateAll((els) => els.map((e) => e.dataset.card))

/** Open the planner with a clean slate (or seeded localStorage) and wait for the board. */
export async function openPlanner(page, storage = {}) {
  await page.addInitScript((s) => {
    // Only seed on the very first load so reload() tests see what the app saved.
    if (sessionStorage.getItem('__seeded')) return
    sessionStorage.setItem('__seeded', '1')
    localStorage.clear()
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
  }, storage)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto('/#/planner')
  await expect(page.locator('.pl-board [data-card]').first()).toBeVisible()
  // Smooth scrolling makes element positions move under the mouse; tests want them still.
  await page.addStyleTag({ content: 'html, body, * { scroll-behavior: auto !important; }' })
  // Web fonts swapping in after first paint would shift every card.
  await page.evaluate(() => document.fonts.ready)
  return errors
}

export async function center(locator, scroll = true) {
  // Centre it vertically so the sticky site header can't cover it.
  if (scroll) await locator.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }))
  const b = await locator.boundingBox()
  if (!b) throw new Error('element has no box')
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, box: b }
}

/**
 * Drag with real pointer events. `to` is a locator plus where on it to drop:
 * 'above' (top quarter: lands before it), 'below' (bottom quarter: lands after it) or 'center'.
 * Pass { hold: true } to stop before releasing (returns a release fn).
 */
export async function drag(page, from, to, { where = 'center', steps = 12, hold = false } = {}) {
  const a = await center(from)
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  // nudge past the 6px drag threshold first
  await page.mouse.move(a.x + 8, a.y + 8, { steps: 2 })
  // The dragged card leaves its column once the drag starts, so measure the target after that.
  await page.locator('.pl-ghost').waitFor()
  const { box } = await center(to)
  const x = box.x + box.width / 2
  const y = where === 'above' ? box.y + box.height * 0.2 : where === 'below' ? box.y + box.height * 0.8 : box.y + box.height / 2
  await page.mouse.move(x, y, { steps })
  if (hold) return () => page.mouse.up()
  await page.mouse.up()
}

/** Drag to raw viewport coordinates. */
export async function dragToPoint(page, from, x, y, { steps = 12 } = {}) {
  const a = await center(from)
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(a.x + 8, a.y + 8, { steps: 2 })
  await page.mouse.move(x, y, { steps })
  await page.mouse.up()
}

export const progressText = (page) => page.locator('.pl-progress-num')
export const progressMeta = (page) => page.locator('.pl-progress-meta')
