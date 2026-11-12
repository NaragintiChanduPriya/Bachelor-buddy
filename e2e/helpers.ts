import { expect, type APIRequestContext, type Page } from '@playwright/test'

/**
 * The specs run against the real backend on its TEST database: the synthetic catalog plus the
 * demo user, seeded at 15 Nov 2026 12:30 IST with the API clock pinned there (see
 * playwright.config.ts). The demo user's numbers below come from that dataset.
 */
export const DEMO_EMAIL = process.env.E2E_EMAIL ?? 'arjun@demo.com'

export function demoPassword(): string {
  const password = process.env.E2E_PASSWORD
  if (!password) {
    throw new Error(
      'Set E2E_PASSWORD (the backend DEMO_USER_PASSWORD), or keep ../bachelorbuddy-backend/.env next to this repo.',
    )
  }
  return password
}

/** Formats rupees the way the app does: ₹1,23,450. */
export const inr = (amount: number) => `₹${new Intl.NumberFormat('en-IN').format(amount)}`

const freshEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

/** Signs in through the real login page and waits for the dashboard. */
export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('left this month')).toBeVisible({ timeout: 30_000 })
}

export const signInAsDemo = (page: Page) => signIn(page, DEMO_EMAIL, demoPassword())

/**
 * A new, onboarded account made through the API, for specs that write data. The specs that
 * read the demo user's numbers run in parallel, so writes must never touch the demo user.
 */
export async function createOnboardedUser(request: APIRequestContext) {
  const email = freshEmail()
  const password = 'budget2026'
  const registered = await request.post('/api/auth/register', {
    data: { name: 'Test User', email, password, age: 25, occupation: 'QA Engineer' },
  })
  expect(registered.ok()).toBeTruthy()
  const body = (await registered.json()) as { data: { tokens: { accessToken: string } } }
  const token = body.data.tokens.accessToken

  const onboarded = await request.post('/api/onboarding', {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      salary: 40000,
      savingsGoal: 8000,
      homeAreaId: 'area_hsr',
      officeAreaId: 'area_bellandur',
      techParkId: 'park_orbit',
      foodPreference: 'veg',
      cards: [],
    },
  })
  expect(onboarded.ok()).toBeTruthy()
  return { email, password, token }
}

interface BudgetSnapshot {
  totalRemaining: number
  categories: { id: string; spent: number; percentUsed: number }[]
}

/** The current budget straight from the API, to compare the UI against. */
export async function fetchBudget(request: APIRequestContext, token: string) {
  const response = await request.get('/api/budget/current', {
    headers: { Authorization: `Bearer ${token}` },
  })
  expect(response.ok()).toBeTruthy()
  return ((await response.json()) as { data: BudgetSnapshot }).data
}

/** Creates a brand-new account through the sign-up page, leaving the browser on onboarding. */
export async function registerFreshUser(page: Page) {
  const email = freshEmail()
  await page.goto('/register')
  await page.getByLabel('Name').fill('Test User')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('budget2026')
  await page.getByLabel('Age').fill('25')
  await page.getByLabel('What do you do?').fill('QA Engineer')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30_000 })
  return email
}
