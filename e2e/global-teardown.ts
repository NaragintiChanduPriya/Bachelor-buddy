import { execFileSync } from 'node:child_process'

/**
 * Removes what the run created in the TEST database: the e2e-…@example.com accounts and the
 * demo user's chats and sign-in tokens, so the backend's pytest suite sees it as seeded.
 */
export default function globalTeardown() {
  execFileSync('uv', ['run', 'python', 'scripts/e2e_db.py', 'cleanup'], {
    cwd: process.env.BACKEND_DIR ?? '../bachelorbuddy-backend',
    stdio: 'inherit',
  })
}
