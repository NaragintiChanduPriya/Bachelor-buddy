import { expect, test } from '@playwright/test'
import { signInAsDemo } from './helpers'

test.describe('food', () => {
  test('lists places and filters through the URL', async ({ page }) => {
    await signInAsDemo(page)
    await page.goto('/food')

    await expect(page.getByRole('heading', { name: 'Food', level: 1 })).toBeVisible()
    await expect(page.getByText(/places near your home/)).toBeVisible({ timeout: 30_000 })

    await page.getByRole('tab', { name: 'Mess' }).click()
    await expect(page).toHaveURL(/type=mess/)

    await page.getByLabel('Near').click()
    await page.getByRole('option', { name: 'Near my office' }).click()
    await expect(page).toHaveURL(/near=office/)
    await expect(page.getByText(/places near your office/)).toBeVisible({ timeout: 30_000 })
  })

  test('shows the full delivery fee breakdown and what it saves', async ({ page }) => {
    await signInAsDemo(page)
    // A mess in HSR Layout that delivers (synthetic data, seed 42), so the comparison applies.
    await page.goto('/food/food_002')

    await expect(page.getByRole('heading', { name: 'Udupi Sringeri Home Mess' })).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByText('Delivery vs eating here')).toBeVisible()

    // Every fee is itemised, not just a total.
    for (const row of [
      'Item price on the app',
      'Delivery fee',
      'Platform fee',
      'Packaging fee',
      'Taxes',
    ]) {
      await expect(page.getByRole('row', { name: new RegExp(row) })).toBeVisible()
    }
    await expect(page.getByText(/Eating here saves/)).toBeVisible()
  })

  test('explains when a place does not deliver', async ({ page }) => {
    await signInAsDemo(page)
    // A darshini that does not deliver (synthetic data, seed 42).
    await page.goto('/food/food_001')

    await expect(page.getByText(/does not deliver/)).toBeVisible({ timeout: 30_000 })
  })
})

test.describe('ask buddy', () => {
  test('answers a food question with cards and agent badges', async ({ page }) => {
    await signInAsDemo(page)
    await page.goto('/chat')

    await page.getByRole('button', { name: 'Show places to eat near me, cheapest first' }).click()

    await expect(page.getByText('Agents used:')).toBeVisible({ timeout: 30_000 })

    // Scope to the transcript: "Food" also appears in the sidebar nav.
    const conversation = page.locator('ul[aria-label="Conversation"]')
    await expect(conversation.getByText('Concierge')).toBeVisible()
    await expect(conversation.getByText('Food', { exact: true })).toBeVisible()
    await expect(conversation.locator('article').first()).toBeVisible()
  })

  test('quotes the same food spend the budget page shows', async ({ page }) => {
    await signInAsDemo(page)
    await page.goto('/chat')

    await page.locator('#chat-input').fill('How much did I spend on food this month?')
    await page.locator('#chat-input').press('Enter')

    // The demo user's month: 5,250 of 7,500 spent, 2,250 left.
    await expect(page.getByText(/You have spent ₹5,250 on food this month/)).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.getByRole('progressbar', { name: 'Food: 70% of budget used' })).toBeVisible()
  })

  test('lists places to eat ("hotels") in the order asked', async ({ page }) => {
    await signInAsDemo(page)
    await page.goto('/chat')

    await page
      .locator('#chat-input')
      .fill('give me hotels list nearby me in the order of lowest to highest prices')
    await page.locator('#chat-input').press('Enter')

    // "Near me" is home or the office depending on the demo clock's weekday and hour.
    const reply = page.getByText(
      /places to eat within walking distance of your (home|office) in [\w ]+, cheapest first:\s+1\. /,
    )
    await expect(reply).toBeVisible({ timeout: 30_000 })
    await expect(reply).toContainText('2. ')
    await expect(page.getByText(/Cheapest way to buy groceries|item list costs/)).toHaveCount(0)
  })

  test('falls back helpfully on an unrecognised question', async ({ page }) => {
    await signInAsDemo(page)
    await page.goto('/chat')

    await page.locator('#chat-input').fill('what is the weather today')
    await page.locator('#chat-input').press('Enter')

    await expect(page.getByText(/Sorry, I can't help with that one/)).toBeVisible({
      timeout: 30_000,
    })
  })

  test('answers questions about the user from their profile', async ({ page }) => {
    await signInAsDemo(page)
    await page.goto('/chat')

    await page.locator('#chat-input').fill('what is my selected location')
    await page.locator('#chat-input').press('Enter')

    // Arjun lives in HSR Layout and works in Bellandur (synthetic data, seed 42).
    await expect(page.getByText(/You live in HSR Layout and work in Bellandur/)).toBeVisible({
      timeout: 30_000,
    })
  })

  test('keeps past conversations behind one icon and reopens them', async ({ page }) => {
    // Seven server round trips (sign in, send, list, new chat, reopen, reload): under the
    // parallel run the default 30 s budget is too tight for them all.
    test.slow()
    await signInAsDemo(page)
    await page.goto('/chat')
    const reply = page
      .locator('ul[aria-label="Conversation"]')
      .getByText(/You live in HSR Layout and work in Bellandur/)

    await page.locator('#chat-input').fill('what is my selected location')
    await page.locator('#chat-input').press('Enter')
    await expect(reply).toBeVisible({ timeout: 30_000 })

    // Start a new chat from the history panel.
    await page.getByRole('button', { name: 'Chat history' }).click()
    const history = page.getByRole('dialog', { name: 'Chat history' })
    const saved = history.getByRole('button', { name: /^what is my selected location/ }).first()
    await expect(saved).toBeVisible({ timeout: 30_000 })
    await history.getByRole('button', { name: 'New chat' }).click()
    await expect(page.getByText('Try asking')).toBeVisible()
    await expect(reply).toHaveCount(0)

    // Reopen it: the whole conversation comes back from the server.
    await page.getByRole('button', { name: 'Chat history' }).click()
    await history
      .getByRole('button', { name: /^what is my selected location/ })
      .first()
      .click()
    await expect(reply).toBeVisible({ timeout: 30_000 })

    // And it is still open after a reload.
    await page.reload()
    await expect(reply).toBeVisible({ timeout: 30_000 })
  })

  test('uses the page scroll and the full width, with no scroll box inside', async ({ page }) => {
    await signInAsDemo(page)
    await page.goto('/chat')
    await page
      .locator('#chat-input')
      .fill('give me hotels list nearby me in the order of lowest to highest prices')
    await page.locator('#chat-input').press('Enter')
    await expect(page.getByText(/cheapest first:/)).toBeVisible({ timeout: 30_000 })

    const layout = await page.evaluate(() => {
      const main = document.querySelector('main')!
      const nestedScrollers = [...main.querySelectorAll<HTMLElement>('*')].filter((el) => {
        if (el.tagName === 'TEXTAREA') return false
        const { overflowY } = getComputedStyle(el)
        return /(auto|scroll)/.test(overflowY) && el.scrollHeight > el.clientHeight + 1
      }).length
      const conversation = document.querySelector('ul[aria-label="Conversation"]')!
      return {
        nestedScrollers,
        pageScrolls: document.documentElement.scrollHeight > window.innerHeight,
        widthShare: conversation.getBoundingClientRect().width / main.clientWidth,
      }
    })
    expect(layout.nestedScrollers).toBe(0)
    expect(layout.pageScrolls).toBe(true)
    expect(layout.widthShare).toBeGreaterThan(0.85)

    // Scrolled to the top, the composer still sits on screen; at the bottom, the history icon does.
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(page.locator('#chat-input')).toBeInViewport()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.getByRole('button', { name: 'Chat history' })).toBeInViewport()
  })

  test('reaches Ask Buddy from the sidebar, straight to the conversation', async ({ page }) => {
    await signInAsDemo(page)

    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Ask Buddy' })
      .click()
    await expect(page).toHaveURL(/\/chat$/)
    // No page header: the conversation starts at the top. The h1 is for screen readers.
    await expect(page.locator('#chat-input')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Ask Buddy', level: 1 })).toHaveClass(/sr-only/)
    await expect(page.getByText('Your agents know your budget')).toHaveCount(0)
  })
})
