import { execFileSync } from 'node:child_process'

/** Seeds the backend's TEST database if it is not seeded yet (fast when it already is). */
export default function globalSetup() {
  execFileSync('uv', ['run', 'python', 'scripts/e2e_db.py', 'prepare'], {
    cwd: process.env.BACKEND_DIR ?? '../bachelorbuddy-backend',
    stdio: 'inherit',
  })
}
