# BachelorBuddy

An AI-powered app that helps bachelors in Indian cities manage a monthly budget and find the
cheapest good option for food, groceries, housing, clothes and accessories — in one place.

**Core promise:** spend less on everything, without thinking about it.
**Launch city:** Bangalore.

This repo is the web app. It talks to the BachelorBuddy API in
[`../bachelorbuddy-backend`](../bachelorbuddy-backend) (FastAPI, PostgreSQL, Groq agents), which
serves a synthetic catalog across 15 Bangalore areas: 165 food places, 160 grocery items at 8
stores, 216 products with price history, 45 offers and 127 homes (see the backend's `DATA.md`).
Accounts are real: people sign up, onboard, and their own budget, expenses and alerts build up
from there.

---

## Quick start

1. **Start the backend** (one-time setup is in its README):

   ```bash
   cd ../bachelorbuddy-backend
   uv run uvicorn app.main:app --reload --port 8000
   ```

2. **Start the app:**

   ```bash
   npm install
   npm run dev
   ```

3. Open <http://localhost:5173>, create an account (or sign in) and go through onboarding.

Vite proxies `/api` to the backend, so the browser sees a single origin and no CORS setup is
needed. Point the proxy elsewhere with `API_PROXY_TARGET=http://host:port npm run dev`.

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on 5173, `/api` proxied to the backend |
| `npm run build` | Typecheck, then production build to `dist/` |
| `npm run preview` | Serve the production build locally (also proxies `/api`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run format` | Prettier over the repo |
| `npm run test` | Vitest unit and component tests (HTTP stubbed with `msw/node`) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run e2e` | Playwright against the production build and the real backend |

---

## Environment variables

There is one env file: `.env` in the repo root. It is git-ignored and optional, because every
default below is also built into the code. Variables set in the shell override it.

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL for every API call. Keep `/api` to use the proxy |
| `VITE_QUERY_DEVTOOLS` | `false` | `true` shows the TanStack Query Devtools launcher in development only |
| `API_PROXY_TARGET` | `http://localhost:8000` | Where the dev and preview servers send `/api` (read by `vite.config.ts`, not bundled) |
| `E2E_PASSWORD` | backend's `DEMO_USER_PASSWORD` | The demo user's password for `npm run e2e` (read by `playwright.config.ts`, not bundled) |

`VITE_*` values are bundled into the browser code, so never put secrets in them.

For a hosted build that calls the API directly, set `VITE_API_BASE_URL` to the API's full URL
(for example `https://api.example.com/api`) and add the app's origin to the backend's
`CORS_ORIGINS`.

---

## Signing in

`/login` and `/register` are the only public pages; everything else sits behind a guard that
sends signed-out visitors to `/login` and back afterwards. A new account goes straight to
onboarding, where the server generates the first monthly budget.

- The **access token** (15 minutes) is held in memory only.
- The **refresh token** is persisted in `localStorage` (`bb-session`) and rotated by the server
  on every use. On startup the app swaps it for a fresh pair before the first render.
- When a request gets a 401, the client renews the access token once — parallel requests share
  that one renewal — and replays the request. If renewal fails, the user is signed out.
- **Sign out** (sidebar) revokes the refresh token on the server and clears all cached data.

The code lives in `src/lib/api/session.ts`, `src/lib/api/client.ts` and `src/features/auth/`.

---

## What's in the app

| Route | What it does |
|---|---|
| `/login`, `/register` | Email and password sign-in; sign-up with name, age and occupation |
| `/onboarding` | Four steps: welcome, salary and goal, home and office areas, food and cards |
| `/` | Money left this month, the categories closest to their limit, savings, alerts, a cheap lunch nearby |
| `/chat` | Ask Buddy — answers about you and your money with live data, logs expenses you mention, and keeps every conversation (history icon, top right). Full width; the page scrolls, the message box stays at the bottom |
| `/food`, `/food/:id` | Cheap meals near home or office; delivery-vs-eating-there fee breakdown |
| `/groceries` | Editable monthly list priced at four store types, with the bulk-order saving |
| `/shop`, `/shop/:id` | Prices across three platforms, 90-day history, buy-now-or-wait verdict, price alerts |
| `/deals` | Card offers, coupons and cashback the user can use, each with the true final price |
| `/homes`, `/homes/:id` | PGs, co-living and shared flats against the area average, with commute times |
| `/savings` | This month against the goal, by category and by recommendation, a six-month trend, PNG export |
| `/expenses`, `/budget` | Paginated expense list with add and delete; category limits |
| `/notifications`, `/settings` | Agent alerts grouped by day; profile, places, food, cards and theme |

Every list is paginated server-side and keeps the previous page on screen while the next loads;
every data view has a skeleton, an empty state and an error state with retry; every route is
lazy-loaded behind its own error boundary.

---

## Design rules

1. **No hard-coded data.** Data reaches the UI only through `services/* → TanStack Query hooks`,
   including dropdown options like Bangalore areas (`GET /meta/areas`).
2. **Money math lives in the backend.** Budget remaining, percent used, delivery-vs-dine-in
   differences, final price after an offer and "below area average" all arrive computed. The
   frontend formats numbers; it does not derive them.
3. **Money is integer rupees** and is formatted only through `formatINR`.
4. **The server's clock is "now".** Dates and "today" come from the API (IST), never the
   device clock.
5. **Invented brand names.** All delivery apps, quick-commerce services, e-commerce platforms,
   restaurants and PGs are invented (FeastDrop, ZipCart, ShopNest…). Real bank names are used
   only for card offers. No real logos — visuals are icons, initials and gradient thumbnails.

The API is specified in [`API_CONTRACT.md`](./API_CONTRACT.md) (synced from the backend's copy)
and mirrored by the DTOs in `src/types/`.

---

## Tests

- **Unit and component tests** (`npm run test`) stub HTTP per test file with `msw/node`. msw is
  a dev dependency only; nothing in the app bundle uses it.
- **End-to-end tests** (`npm run e2e`) never touch real accounts. They seed and use the
  backend's **test** database (the catalog plus a demo user, Arjun, at 15 Nov 2026 12:30 IST),
  start their own API on port 8010 against it with the clock pinned to that instant, build the
  app and serve it on port 4290. They sign in as Arjun with `E2E_PASSWORD` from `.env`, falling
  back to `DEMO_USER_PASSWORD` in `../bachelorbuddy-backend/.env` (set `BACKEND_DIR` if the
  backend lives elsewhere). `TEST_DATABASE_URL` must be set there.
- Specs that write data register their own `e2e-…@example.com` account (the read-only specs run
  in parallel), and the global teardown deletes those accounts and the run's chats afterwards.
  Don't run the backend's pytest suite at the same time: both use the test database.

---

## Tech stack

React 19 · TypeScript 5.9 (strict) · Vite 7 · Tailwind CSS 4 · TanStack Query 5 ·
React Router 7 (data router) · Zustand 5 · Axios · react-hook-form + zod ·
Recharts · lucide-react · framer-motion · react-helmet-async ·
Vitest + Testing Library + msw/node · Playwright · ESLint + Prettier.

---

## Folder structure

```
src/
├─ components/        Shared UI. MoneyText, EmptyState, ErrorState, PageHeader…
│  ├─ ui/             shadcn-style primitives (Button, Card, Badge, Skeleton)
│  └─ theme/          Theme provider (light / dark / system)
├─ features/<domain>/ Feature code: components, hooks, utils per domain (auth, budget, food…)
├─ hooks/             Cross-cutting hooks
├─ layouts/           AppLayout (sidebar + header + bottom nav), nav definitions
├─ lib/api/
│  ├─ client.ts       Axios instance, auth header, 401 renewal, envelope unwrapping
│  ├─ session.ts      Sign in, sign out, restore and renew the session
│  ├─ ApiError.ts     Normalized error type
│  ├─ queryClient.ts  TanStack Query defaults
│  ├─ queryKeys.ts    One key factory per domain
│  └─ services/       One typed service per domain
├─ routes/            Router, route pages, auth guard, error and 404 elements
├─ store/             Zustand client state
├─ types/             DTOs — the contract, mirrored in API_CONTRACT.md
└─ utils/             Currency, dates (IST), distance, cn
```

---

## Accessibility

Semantic landmarks, a skip link, full keyboard navigation with visible focus rings, ARIA labels
on icon-only controls, WCAG AA contrast in both themes, and text summaries alongside charts.
Animation is subtle and respects `prefers-reduced-motion`.

---

## Build progress

See the Progress section of [`CLAUDE.md`](./CLAUDE.md).
