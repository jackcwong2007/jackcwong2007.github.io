import { expect, test } from '@playwright/test'
import { card, column, drag, idsIn, openPlanner, progressMeta, progressText } from './helpers.js'

let errors
test.beforeEach(async ({ page }) => {
  errors = await openPlanner(page)
})
test.afterEach(() => {
  expect(errors, 'no console or page errors').toEqual([])
})

test.describe('initial load', () => {
  test('renders the CSE map with nothing finished and no issues', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Engineering Course Planner' })).toBeVisible()
    await expect(page.locator('.pl-program select')).toHaveValue('cse')
    expect(await idsIn(page, '1-F')).toContain('MATH 1004')
    await expect(progressText(page)).toContainText('0.0')
    await expect(progressMeta(page)).toHaveText(/^0 of \d+ finished$/)
    await expect(page.locator('.pl-card.is-unavailable')).toHaveCount(0)
    await expect(page.locator('.pl-warn')).toHaveCount(0)
    // 4 years, summers collapsed into gaps
    await expect(page.locator('.pl-year')).toHaveCount(4)
    await expect(page.locator('[data-summer-gap]')).toHaveCount(4)
  })

  test('recovers from corrupt saved data', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('cse-planner-v1', '{oops'))
    await page.reload()
    await expect(card(page, 'MATH 1004')).toBeVisible()
  })
})

test.describe('finishing courses', () => {
  test('click toggles finished and updates progress', async ({ page }) => {
    const c = card(page, 'MATH 1004')
    await c.click()
    await expect(c).toHaveAttribute('aria-pressed', 'true')
    await expect(c).toHaveClass(/is-finished/)
    await expect(c.locator('.pl-check')).toBeVisible()
    await expect(progressText(page)).toContainText('0.5')
    await expect(progressMeta(page)).toContainText('1 of')
    await c.click()
    await expect(c).toHaveAttribute('aria-pressed', 'false')
    await expect(progressText(page)).toContainText('0.0')
  })

  test('zero-credit courses count as finished but add no credits', async ({ page }) => {
    await card(page, 'ECOR 1055').click()
    await expect(progressMeta(page)).toContainText('1 of')
    await expect(progressText(page)).toContainText('0.0')
  })

  test('keyboard: Enter and Space toggle finished', async ({ page }) => {
    const c = card(page, 'CHEM 1101')
    await c.focus()
    await page.keyboard.press('Enter')
    await expect(c).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press(' ')
    await expect(c).toHaveAttribute('aria-pressed', 'false')
  })

  test('right-click does not toggle', async ({ page }) => {
    await card(page, 'MATH 1004').click({ button: 'right' })
    await expect(card(page, 'MATH 1004')).toHaveAttribute('aria-pressed', 'false')
  })

  test('finished marks persist across reloads', async ({ page }) => {
    await card(page, 'MATH 1004').click()
    await page.reload()
    await expect(card(page, 'MATH 1004')).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('elective picker', () => {
  const sci = (page) => card(page, 'CSE_SCI-1')
  const dialog = (page) => page.getByRole('dialog')

  test('clicking an unpicked elective opens the picker; choosing sets the course', async ({ page }) => {
    await sci(page).click()
    await expect(dialog(page)).toBeVisible()
    const first = dialog(page).locator('.pl-picker-list button').first()
    const code = await first.locator('.pl-picker-code').textContent()
    await first.click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(sci(page).locator('.pl-card-code')).toHaveText(code)
    // a click on a picked elective toggles finished instead of reopening
    await sci(page).click()
    await expect(sci(page)).toHaveAttribute('aria-pressed', 'true')
    await expect(dialog(page)).toHaveCount(0)
  })

  test('the ▾ button reopens the picker, and Clear choice resets the slot', async ({ page }) => {
    await sci(page).getByRole('button', { name: /Choose/ }).click()
    await dialog(page).locator('.pl-picker-list button').first().click()
    await sci(page).getByRole('button', { name: /Change/ }).click()
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page).locator('.is-current')).toHaveCount(1)
    await dialog(page).getByRole('button', { name: 'Clear choice' }).click()
    await expect(sci(page).locator('.pl-card-code')).toHaveText('Elective')
  })

  test('the ▾ button does not start a drag or toggle finished', async ({ page }) => {
    await sci(page).getByRole('button', { name: /Choose/ }).click()
    await expect(sci(page)).toHaveAttribute('aria-pressed', 'false')
  })

  test('search filters options and shows "No matches"', async ({ page }) => {
    await card(page, 'CSE_ENG-1').getByRole('button', { name: /Choose/ }).click()
    const search = dialog(page).getByPlaceholder('Search code or title')
    await expect(search).toBeFocused()
    await search.fill('SYSC 4')
    const codes = await dialog(page).locator('.pl-picker-code').allTextContents()
    expect(codes.length).toBeGreaterThan(0)
    for (const c of codes) expect(c).toMatch(/^SYSC 4/)
    await search.fill('zzzz-nothing')
    await expect(dialog(page).getByText('No matches')).toBeVisible()
  })

  test('a course chosen in one slot is disabled in another', async ({ page }) => {
    await card(page, 'CSE_ENG-1').getByRole('button', { name: /Choose/ }).click()
    const first = dialog(page).locator('.pl-picker-list button').first()
    const code = await first.locator('.pl-picker-code').textContent()
    await first.click()
    await card(page, 'CSE_ENG-2').getByRole('button', { name: /Choose/ }).click()
    await expect(dialog(page).locator('.pl-picker-list button', { hasText: code })).toBeDisabled()
  })

  test('Escape and outside clicks close the picker', async ({ page }) => {
    await sci(page).click()
    await expect(dialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await sci(page).click()
    await page.locator('.pl-titlebar h1').click()
    await expect(dialog(page)).toHaveCount(0)
  })

  test('a picked elective is checked against its offered terms', async ({ page }) => {
    await card(page, 'CSE_ENG-1').getByRole('button', { name: /Choose/ }).click()
    await dialog(page).getByPlaceholder('Search code or title').fill('SYSC 3010')
    // SYSC 3010 is required for CSE, so it must not be offered as an elective
    await expect(dialog(page).getByText('No matches')).toBeVisible()
  })

  test('picks persist across reloads', async ({ page }) => {
    await sci(page).click()
    const code = await dialog(page).locator('.pl-picker-code').first().textContent()
    await dialog(page).locator('.pl-picker-list button').first().click()
    await page.reload()
    await expect(sci(page).locator('.pl-card-code')).toHaveText(code)
  })
})

test.describe('summer terms', () => {
  test('open and collapse', async ({ page }) => {
    await page.getByRole('button', { name: 'Open summer term, year 2' }).click()
    await expect(column(page, '2-S')).toBeVisible()
    await expect(page.locator('[data-summer-gap="2-S"]')).toHaveCount(0)
    await column(page, '2-S').getByRole('button', { name: 'Collapse summer term' }).click()
    await expect(column(page, '2-S')).toHaveCount(0)
    await expect(page.locator('[data-summer-gap="2-S"]')).toBeVisible()
  })
})

test.describe('years', () => {
  test('add a year, then remove it', async ({ page }) => {
    await expect(page.getByRole('button', { name: '− Remove year' })).toHaveCount(0)
    await page.getByRole('button', { name: '+ Add year' }).click()
    await expect(page.locator('.pl-year')).toHaveCount(5)
    await expect(page.locator('.pl-year-head').last()).toHaveText('FIFTH YEAR')
    await page.getByRole('button', { name: '− Remove year' }).click()
    await expect(page.locator('.pl-year')).toHaveCount(4)
  })

  test('cannot remove a year that still has courses in it', async ({ page }) => {
    await page.getByRole('button', { name: '+ Add year' }).click()
    await drag(page, card(page, 'SYSC 4810'), column(page, '5-F').locator('.pl-col-foot'))
    await expect(page.getByRole('button', { name: '− Remove year' })).toBeDisabled()
    await drag(page, card(page, 'SYSC 4810'), column(page, '4-F').locator('.pl-col-foot'))
    await expect(page.getByRole('button', { name: '− Remove year' })).toBeEnabled()
  })
})

test.describe('co-op', () => {
  const coopToggle = (page) => page.locator('.pl-switch input')

  test('turning co-op on adds a fifth year and work terms, as a separate plan', async ({ page }) => {
    await card(page, 'MATH 1004').click() // finished in the non-co-op plan
    await coopToggle(page).check({ force: true })
    await expect(page.locator('.pl-year')).toHaveCount(5)
    await expect(page.getByLabel('Sequence')).toBeVisible()
    await expect(card(page, 'MATH 1004')).toHaveAttribute('aria-pressed', 'false')
    // no study courses sit in work terms by default
    const sel = await page.getByLabel('Sequence').inputValue()
    expect(sel).toBe('A')

    await coopToggle(page).uncheck({ force: true })
    await expect(page.locator('.pl-year')).toHaveCount(4)
    await expect(card(page, 'MATH 1004')).toHaveAttribute('aria-pressed', 'true')
  })

  test('changing the admission sequence keeps every course', async ({ page }) => {
    await coopToggle(page).check({ force: true })
    const count = await page.locator('.pl-board [data-card]').count()
    for (const v of ['B', 'C', 'A']) {
      await page.getByLabel('Sequence').selectOption(v)
      await expect(page.locator('.pl-board [data-card]')).toHaveCount(count)
    }
  })

  test('co-op choice persists across reloads', async ({ page }) => {
    await coopToggle(page).check({ force: true })
    await page.reload()
    await expect(coopToggle(page)).toBeChecked()
    await expect(page.locator('.pl-year')).toHaveCount(5)
  })
})

test.describe('programs', () => {
  const programs = ['cse', 'soft', 'mech', 'aero-a', 'aero-b', 'aero-c', 'aero-d', 'mect', 'acse', 'bio-elec', 'bio-mech', 'cive', 'comm', 'elec', 'eng-phys', 'enve', 'sree-a', 'sree-b']

  for (const id of programs) {
    test(`${id}: renders without errors and the default map has no prereq issues`, async ({ page }) => {
      await page.locator('.pl-program select').selectOption(id)
      await expect(page.locator('.pl-program select')).toHaveValue(id)
      await expect(page.locator('.pl-board [data-card]').first()).toBeVisible()
      await expect(page.locator('.pl-warn')).toHaveCount(0)
      await expect(progressMeta(page)).not.toContainText('prereq issues')
    })
  }

  test('the year dropdown switches the map, keeps a separate plan per year, and persists', async ({ page }) => {
    const year = page.locator('.pl-year-field select')
    await expect(year).toHaveValue('202530')
    await expect(year.locator('option')).toHaveText(['2026-27', '2025-26', '2024-25', '2023-24'])
    expect(await idsIn(page, '1-F')).toContain('CHEM 1101')
    await year.selectOption('202630')
    await expect(page.locator('.pl-eyebrow')).toContainText('2026-27')
    expect(await idsIn(page, '1-F')).toContain('MATH 1104')
    expect(await idsIn(page, '1-F')).not.toContain('CHEM 1101')
    expect(await idsIn(page, '1-W')).toContain('CHEM 1101')
    await page.reload()
    await expect(page.locator('.pl-year-field select')).toHaveValue('202630')
    await page.locator('.pl-year-field select').selectOption('202530')
    expect(await idsIn(page, '1-F')).toContain('CHEM 1101')
  })

  test('each program keeps its own plan, and the choice persists', async ({ page }) => {
    await card(page, 'MATH 1004').click()
    await page.locator('.pl-program select').selectOption('mech')
    await expect(card(page, 'MATH 1004')).toHaveAttribute('aria-pressed', 'false')
    await expect(card(page, 'MAAE 2101')).toBeVisible()
    await page.reload()
    await expect(page.locator('.pl-program select')).toHaveValue('mech')
    await page.locator('.pl-program select').selectOption('cse')
    await expect(card(page, 'MATH 1004')).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('reset', () => {
  test('confirming restores the default map and clears marks', async ({ page }) => {
    const start = await idsIn(page, '1-F')
    await card(page, 'MATH 1104').click()
    await drag(page, card(page, 'CHEM 1101'), column(page, '1-W').locator('.pl-col-foot'))
    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Reset' }).click()
    expect(await idsIn(page, '1-F')).toEqual(start)
    await expect(card(page, 'MATH 1104')).toHaveAttribute('aria-pressed', 'false')
  })

  test('cancelling keeps the plan', async ({ page }) => {
    await drag(page, card(page, 'CHEM 1101'), column(page, '1-W').locator('.pl-col-foot'))
    page.once('dialog', (d) => d.dismiss())
    await page.getByRole('button', { name: 'Reset' }).click()
    expect(await idsIn(page, '1-W')).toContain('CHEM 1101')
  })
})

test.describe('prerequisite arrows and hover info', () => {
  test('arrows can be turned off and on', async ({ page }) => {
    const toggle = page.getByLabel('Prerequisite arrows')
    await expect(page.locator('.pl-edge').first()).toBeAttached()
    await toggle.uncheck()
    await page.mouse.move(5, 5)
    await expect(page.locator('.pl-edge')).toHaveCount(0)
    await toggle.check()
    await expect(page.locator('.pl-edge').first()).toBeAttached()
  })

  test('hovering a course highlights it and its neighbours and fills the info panel', async ({ page }) => {
    await card(page, 'SYSC 1006').hover()
    await expect(page.locator('.pl-info-head')).toContainText('SYSC 1006')
    await expect(page.locator('.pl-info')).toContainText('Prerequisites')
    await expect(card(page, 'SYSC 1006')).toHaveClass(/is-highlight/)
    await expect(card(page, 'ECOR 1031')).toHaveClass(/is-highlight/)
    await expect(page.locator('.pl-edge.is-on').first()).toBeAttached()
    await page.mouse.move(5, 5)
    await expect(page.locator('.pl-info-empty')).toBeVisible()
  })

  test('with arrows off, hovering still shows that course\'s arrows', async ({ page }) => {
    await page.getByLabel('Prerequisite arrows').uncheck()
    await card(page, 'SYSC 1006').hover()
    await expect(page.locator('.pl-edge.is-on').first()).toBeAttached()
  })
})
