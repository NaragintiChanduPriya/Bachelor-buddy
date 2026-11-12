import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { apiGet, getAuthToken, setAuthToken } from './client'
import { restoreSession } from './session'
import { useSessionStore } from '@/store/sessionStore'

const server = setupServer()

const unauthorized = () =>
  HttpResponse.json(
    {
      success: false,
      data: null,
      meta: null,
      error: { code: 'UNAUTHORIZED', message: 'Please sign in again.', details: null },
    },
    { status: 401 },
  )

const tokens = (n: number) => ({
  success: true,
  data: {
    accessToken: `access-${n}`,
    refreshToken: `refresh-${n}`,
    tokenType: 'bearer',
    expiresIn: 900,
    refreshExpiresIn: 604800,
  },
  meta: null,
  error: null,
})

beforeEach(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  server.close()
  setAuthToken(null)
  useSessionStore.getState().clear()
})

describe('session', () => {
  it('restores a stored session before the first render', async () => {
    useSessionStore.getState().setSession('refresh-0')
    useSessionStore.setState({ signedIn: false })
    server.use(http.post('*/auth/refresh', () => HttpResponse.json(tokens(1))))

    await restoreSession()

    expect(getAuthToken()).toBe('access-1')
    expect(useSessionStore.getState()).toMatchObject({ signedIn: true, refreshToken: 'refresh-1' })
  })

  it('renews an expired access token once and replays the request', async () => {
    await restoreSession() // registers the 401 handler
    useSessionStore.getState().setSession('refresh-0')
    setAuthToken('expired')
    let refreshes = 0
    server.use(
      http.post('*/auth/refresh', () => {
        refreshes += 1
        return HttpResponse.json(tokens(refreshes))
      }),
      http.get('*/budget/current', ({ request }) =>
        request.headers.get('authorization') === 'Bearer access-1'
          ? HttpResponse.json({
              success: true,
              data: { month: '2026-11' },
              meta: null,
              error: null,
            })
          : unauthorized(),
      ),
    )

    // Two requests fail together; they share one refresh (refresh tokens rotate).
    const [first, second] = await Promise.all([
      apiGet<{ month: string }>('/budget/current'),
      apiGet<{ month: string }>('/budget/current'),
    ])

    expect(first.month).toBe('2026-11')
    expect(second.month).toBe('2026-11')
    expect(refreshes).toBe(1)
    expect(useSessionStore.getState().refreshToken).toBe('refresh-1')
  })

  it('signs out when the session cannot be renewed', async () => {
    await restoreSession()
    useSessionStore.getState().setSession('revoked')
    setAuthToken('expired')
    server.use(
      http.post('*/auth/refresh', unauthorized),
      http.post('*/auth/logout', () =>
        HttpResponse.json({ success: true, data: { loggedOut: true }, meta: null, error: null }),
      ),
      http.get('*/me', unauthorized),
    )

    await expect(apiGet('/me')).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
    expect(getAuthToken()).toBeNull()
    expect(useSessionStore.getState()).toMatchObject({ signedIn: false, refreshToken: null })
  })
})
