import { expect, test } from '@playwright/test'
import { board, card, center, column, drag, dragToPoint, idsIn, openPlanner, progressMeta } from './helpers.js'

test.describe('dragging courses', () => {
  let errors
  test.beforeEach(async ({ page }) => {
    errors = await openPlanner(page)
  })
  test.afterEach(() => {
    expect(errors, 'no console or page errors').toEqual([])
  })

  test('moves a course to another term', async ({ page }) => {
    const before = await idsIn(page, '1-W')
    await drag(page, card(page, 'CHEM 1101'), column(page, '1-W').locator('.pl-col-foot'))
    expect(await idsIn(page, '1-F')).not.toContain('CHEM 1101')
    expect(await idsIn(page, '1-W')).toEqual([...before, 'CHEM 1101'])
  })

  test('drops before the card it is released above', async ({ page }) => {
    await drag(page, card(page, 'CHEM 1101'), card(page, 'PHYS 1004'), { where: 'above' })
    const w = await idsIn(page, '1-W')
    expect(w.indexOf('CHEM 1101')).toBe(w.indexOf('PHYS 1004') - 1)
  })

  test('drops after the card it is released below', async ({ page }) => {
    await drag(page, card(page, 'CHEM 1101'), card(page, 'PHYS 1004'), { where: 'below' })
    const w = await idsIn(page, '1-W')
    expect(w.indexOf('CHEM 1101')).toBe(w.indexOf('PHYS 1004') + 1)
  })

  test('reorders within a term, both down and up', async ({ page }) => {
    const start = await idsIn(page, '1-F')
    const [first, second, third] = start
    // first card dropped below the third -> after it
    await drag(page, card(page, first), card(page, third), { where: 'below' })
    expect((await idsIn(page, '1-F')).slice(0, 3)).toEqual([second, third, first])
    // and back to the very top
    await drag(page, card(page, first), card(page, second), { where: 'above' })
    expect(await idsIn(page, '1-F')).toEqual(start)
  })

  test('dropping a card back into its own slot changes nothing', async ({ page }) => {
    const start = await idsIn(page, '1-F')
    await drag(page, card(page, start[2]), card(page, start[3]), { where: 'above' })
    expect(await idsIn(page, '1-F')).toEqual(start)
  })

  test('the course lands exactly where the drop line was showing', async ({ page }) => {
    for (const where of ['above', 'center', 'below']) {
      const release = await drag(page, card(page, 'CHEM 1101'), card(page, 'ECOR 1032'), { where, hold: true })
      const shown = await column(page, '1-F').locator('.pl-col-body > *').evaluateAll((els) =>
        els.map((e) => (e.classList.contains('pl-drop-line') ? 'CHEM 1101' : e.dataset.card)).filter(Boolean))
      await release()
      expect(await idsIn(page, '1-F'), `released ${where}`).toEqual(shown)
    }
  })

  test('a drag does not toggle finished; a click does', async ({ page }) => {
    await drag(page, card(page, 'CHEM 1101'), column(page, '1-W').locator('.pl-col-foot'))
    await expect(card(page, 'CHEM 1101')).toHaveAttribute('aria-pressed', 'false')
    await card(page, 'CHEM 1101').click()
    await expect(card(page, 'CHEM 1101')).toHaveAttribute('aria-pressed', 'true')
  })

  test('a tiny wobble (< 6px) still counts as a click, not a drag', async ({ page }) => {
    const c = card(page, 'MATH 1004')
    const { box: b } = await center(c)
    await page.mouse.move(b.x + 40, b.y + 40)
    await page.mouse.down()
    await page.mouse.move(b.x + 43, b.y + 42)
    await page.mouse.up()
    await expect(c).toHaveAttribute('aria-pressed', 'true')
    expect(await idsIn(page, '1-F')).toContain('MATH 1004')
  })

  test('shows a ghost and a drop line while dragging, and cleans up after', async ({ page }) => {
    const release = await drag(page, card(page, 'CHEM 1101'), card(page, 'PHYS 1004'), { where: 'above', hold: true })
    await expect(page.locator('.pl-ghost')).toBeVisible()
    await expect(column(page, '1-W')).toHaveClass(/is-over/)
    await expect(column(page, '1-W').locator('.pl-drop-line')).toHaveCount(1)
    // the original card is hidden from its column during the drag
    expect(await idsIn(page, '1-F')).not.toContain('CHEM 1101')
    await expect(page.locator('body')).toHaveClass(/pl-no-select/)
    await release()
    await expect(page.locator('.pl-ghost')).toHaveCount(0)
    await expect(page.locator('.pl-drop-line')).toHaveCount(0)
    await expect(page.locator('.pl-col.is-over')).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveClass(/pl-no-select/)
  })

  test('ghost turns red over a term the course is not offered in', async ({ page }) => {
    // SYSC 3010 only runs in Winter; hover it over a Fall term
    const release = await drag(page, card(page, 'SYSC 3010'), column(page, '3-F').locator('.pl-col-foot'), { hold: true })
    await expect(page.locator('.pl-ghost .pl-card')).toHaveClass(/is-unavailable/)
    await release()
  })

  test('dropping outside the board leaves the course where it was', async ({ page }) => {
    const start = await idsIn(page, '1-F')
    await dragToPoint(page, card(page, 'CHEM 1101'), 700, 60) // the site header
    expect(await idsIn(page, '1-F')).toEqual(start)
    await expect(page.locator('.pl-ghost')).toHaveCount(0)
  })

  test('a closed summer is not a drop target; an open one is', async ({ page }) => {
    const start = await idsIn(page, '1-W')
    await drag(page, card(page, 'MATH 1104'), page.locator('[data-summer-gap="1-S"]'))
    expect(await idsIn(page, '1-W')).toEqual(start)

    await page.getByRole('button', { name: 'Open summer term, year 1' }).click()
    await expect(column(page, '1-S')).toBeVisible()
    await drag(page, card(page, 'MATH 1104'), column(page, '1-S').locator('.pl-col-body'))
    expect(await idsIn(page, '1-S')).toEqual(['MATH 1104'])

    // collapsing keeps the course and shows a count badge in the gap
    await column(page, '1-S').getByRole('button', { name: 'Collapse summer term' }).click()
    await expect(page.locator('[data-summer-gap="1-S"] .pl-gap-count')).toHaveText('1')
  })

  test('flags a course moved to a term it is not offered in', async ({ page }) => {
    await page.getByRole('button', { name: 'Open summer term, year 1' }).click()
    await drag(page, card(page, 'MATH 1004'), column(page, '1-S').locator('.pl-col-body'))
    await expect(card(page, 'MATH 1004')).toHaveClass(/is-unavailable/)
    await expect(progressMeta(page)).toContainText('1 not offered')
    // and moving it back clears the flag
    await drag(page, card(page, 'MATH 1004'), card(page, 'CHEM 1101'), { where: 'above' })
    await expect(card(page, 'MATH 1004')).not.toHaveClass(/is-unavailable/)
    await expect(progressMeta(page)).not.toContainText('not offered')
  })

  test('flags prerequisite problems after a move and clears them when fixed', async ({ page }) => {
    // ECOR 1031 is a prerequisite of SYSC 1006 (1-W). Push it to 1-W too.
    await drag(page, card(page, 'ECOR 1031'), column(page, '1-W').locator('.pl-col-foot'))
    await expect(card(page, 'SYSC 1006').locator('.pl-warn')).toBeVisible()
    await expect(card(page, 'SYSC 1006')).toHaveAttribute('title', /ECOR 1031 must be taken before this/)
    await expect(progressMeta(page)).toContainText('prereq issues')
    await expect(page.locator('.pl-edge.is-bad').first()).toBeAttached()

    await drag(page, card(page, 'ECOR 1031'), column(page, '1-F').locator('.pl-col-foot'))
    await expect(card(page, 'SYSC 1006').locator('.pl-warn')).toHaveCount(0)
    await expect(progressMeta(page)).not.toContainText('prereq issues')
  })

  test('the two-term capstone stays at the top of whatever term it lands in', async ({ page }) => {
    await drag(page, card(page, 'SYSC 4907'), column(page, '3-F').locator('.pl-col-foot'))
    expect((await idsIn(page, '3-F'))[0]).toBe('SYSC 4907')
    // a course dropped above it still ends up below it
    await drag(page, card(page, 'SYSC 3600'), card(page, 'SYSC 4907'), { where: 'above' })
    const ids = await idsIn(page, '3-F')
    expect(ids[0]).toBe('SYSC 4907')
    expect(ids).toContain('SYSC 3600')
  })

  test('the capstone can only be dropped into a Fall term', async ({ page }) => {
    for (const term of ['3-W', '4-W', '2-W']) {
      await drag(page, card(page, 'SYSC 4907'), column(page, term).locator('.pl-col-foot'))
      expect(await idsIn(page, '4-F'), `dropped on ${term}`).toContain('SYSC 4907')
      expect(await idsIn(page, term)).not.toContain('SYSC 4907')
    }
    await drag(page, card(page, 'SYSC 4907'), column(page, '2-F').locator('.pl-col-foot'))
    expect((await idsIn(page, '2-F'))[0]).toBe('SYSC 4907')
  })

  test('every course is still on the board exactly once after many drags', async ({ page }) => {
    const all0 = await page.locator('.pl-board [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card).sort())
    const moves = [
      ['MATH 1004', '1-W'], ['SYSC 2004', '1-F'], ['PHYS 1004', '2-W'], ['MATH 1004', '2-F'],
      ['ECOR 1057', '2-W'], ['SYSC 2004', '2-F'], ['CHEM 1101', '1-W'],
    ]
    for (const [id, term] of moves) await drag(page, card(page, id), column(page, term).locator('.pl-col-foot'))
    const all1 = await page.locator('.pl-board [data-card]').evaluateAll((els) => els.map((e) => e.dataset.card).sort())
    expect(all1).toEqual(all0)
  })

  test('term credit totals follow the moved course', async ({ page }) => {
    const foot = (t) => column(page, t).locator('.pl-col-foot')
    const f0 = parseFloat(await foot('1-F').textContent())
    const w0 = parseFloat(await foot('1-W').textContent())
    await drag(page, card(page, 'MATH 1004'), foot('1-W'))
    await expect(foot('1-F')).toHaveText(`${(f0 - 0.5).toFixed(1)} cr`)
    await expect(foot('1-W')).toHaveText(`${(w0 + 0.5).toFixed(1)} cr`)
  })

  test('a moved plan survives a reload', async ({ page }) => {
    await drag(page, card(page, 'CHEM 1101'), card(page, 'PHYS 1004'), { where: 'above' })
    const w = await idsIn(page, '1-W')
    await page.reload()
    await expect(card(page, 'CHEM 1101')).toBeVisible()
    expect(await idsIn(page, '1-W')).toEqual(w)
  })
})

test.describe('dragging on a narrow screen', () => {
  test.use({ viewport: { width: 900, height: 950 } })
  test.beforeEach(async ({ page }) => {
    await openPlanner(page)
  })

  test('auto-scrolls the board when dragging near its right edge', async ({ page }) => {
    const scroll0 = await board(page).evaluate((el) => el.scrollLeft)
    expect(await board(page).evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    const { box: cb } = await center(card(page, 'MATH 1004'))
    const b = await board(page).boundingBox()
    await page.mouse.move(cb.x + 30, cb.y + 30)
    await page.mouse.down()
    for (let i = 0; i < 15; i++) await page.mouse.move(b.x + b.width - 20 - (i % 2), cb.y + 30)
    await page.mouse.up()
    expect(await board(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(scroll0)
  })
})
