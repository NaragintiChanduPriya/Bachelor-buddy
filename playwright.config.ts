import { existsSync, readFileSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

/**
 * The specs run against the real backend (../bachelorbuddy-backend) on its TEST database, never
 * the app database with real accounts. The test database holds the synthetic catalog plus the
 * demo user (arjun@demo.com), seeded at a fixed instant, and the API's clock is pinned to that
 * instant so the demo numbers never drift. globalSetup seeds it if needed; globalTeardown removes
 * what the run created. Uses the locally installed Chrome via `channel`.
 * Run with: npm run e2e
 */
const BACKEND_DIR = process.env.BACKEND_DIR ?? '../bachelorbuddy-backend'
const E2E_API_PORT = 8010
/** The instant the test database is seeded at (backend scripts/seed/anchors.py, TEST_NOW). */
const TEST_NOW = '2026-11-15T07:00:00Z'

/** Reads one value from a .env file without loading the whole file into process.env. */
function readEnv(file: string, name: string): string | undefined {
  if (!existsSync(file)) return undefined
  const line = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${name}=`))
  return line
    ?.slice(name.length + 1)
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
}

// This repo's .env (git-ignored) first, then the backend's demo password.
process.env.E2E_PASSWORD ??=
  readEnv('.env', 'E2E_PASSWORD') || readEnv(`${BACKEND_DIR}/.env`, 'DEMO_USER_PASSWORD')
// Handed to the e2e API only; never printed.
const testDatabaseUrl = readEnv(`${BACKEND_DIR}/.env`, 'TEST_DATABASE_URL')
if (!testDatabaseUrl) {
  throw new Error(
    `Set TEST_DATABASE_URL in ${BACKEND_DIR}/.env: e2e never runs on the app database.`,
  )
}

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'list' : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4290',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],
  webServer: [
    // Its own API on port 8010, so it never collides with a dev backend on 8000. Every spec
    // signs in, which would trip the normal 10/minute limit on the auth endpoints.
    {
      command: `uv run uvicorn app.main:app --port ${E2E_API_PORT}`,
      cwd: BACKEND_DIR,
      url: `http://localhost:${E2E_API_PORT}/health`,
      env: {
        DATABASE_URL: testDatabaseUrl,
        CLOCK_MODE: 'fixed',
        // The specs check exact replies, so chat and the briefing run the deterministic rules,
        // whatever AGENT_MODE the backend's .env sets.
        AGENT_MODE: 'rules',
        CLOCK_FIXED_AT: TEST_NOW,
        RATE_LIMIT_AUTH: '1000/minute',
        // Parallel specs can open the dashboard at once, each preparing the briefing.
        RATE_LIMIT_BRIEFING: '1000/hour',
      },
      // Always its own process: a server already on 8010 could be pointed at real data.
      reuseExistingServer: false,
      timeout: 120_000,
    },
    // The production build, so the specs exercise what actually ships. Preview proxies /api.
    {
      command: 'npm run build && npm run preview -- --port 4290 --strictPort',
      url: 'http://localhost:4290',
      env: { API_PROXY_TARGET: `http://localhost:${E2E_API_PORT}` },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
})
