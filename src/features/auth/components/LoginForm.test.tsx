import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { renderWithProviders } from '@/test/renderWithProviders'
import { getAuthToken, setAuthToken } from '@/lib/api/client'
import { useSessionStore } from '@/store/sessionStore'
import { LoginForm } from './LoginForm'

const server = setupServer()

beforeEach(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  server.close()
  setAuthToken(null)
  useSessionStore.getState().clear()
})

const user = {
  id: 'user_001',
  name: 'Arjun',
  email: 'arjun@demo.com',
  age: 24,
  occupation: 'Software Engineer',
  avatarInitials: 'A',
  onboarded: true,
  joinedAt: '2026-05-01T04:30:00.000Z',
  preferences: {
    salary: 40000,
    savingsGoal: 8000,
    homeAreaId: 'area_hsr',
    homeAreaName: 'HSR Layout',
    officeAreaId: 'area_bellandur',
    officeAreaName: 'Bellandur',
    techParkId: 'park_orbit',
    techParkName: 'Orbit Tech Campus',
    foodPreference: 'veg',
    cards: [],
  },
}

describe('LoginForm', () => {
  it('signs in and keeps the session', async () => {
    let received: unknown = null
    server.use(
      http.post('*/auth/login', async ({ request }) => {
        received = await request.json()
        return HttpResponse.json({
          success: true,
          data: {
            user,
            tokens: {
              accessToken: 'access-1',
              refreshToken: 'refresh-1',
              tokenType: 'bearer',
              expiresIn: 900,
              refreshExpiresIn: 604800,
            },
          },
          meta: null,
          error: null,
        })
      }),
    )
    const onSuccess = vi.fn()
    renderWithProviders(<LoginForm onSuccess={onSuccess} />)

    await userEvent.type(screen.getByLabelText('Email'), ' arjun@demo.com ')
    await userEvent.type(screen.getByLabelText('Password'), 'budget2026')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(user))
    expect(received).toEqual({ email: 'arjun@demo.com', password: 'budget2026' })
    expect(getAuthToken()).toBe('access-1')
    expect(useSessionStore.getState()).toMatchObject({
      signedIn: true,
      refreshToken: 'refresh-1',
      onboarded: true,
    })
  })

  it('validates before calling the server', async () => {
    const onSuccess = vi.fn()
    renderWithProviders(<LoginForm onSuccess={onSuccess} />)

    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it("shows the server's message for wrong credentials", async () => {
    server.use(
      http.post('*/auth/login', () =>
        HttpResponse.json(
          {
            success: false,
            data: null,
            meta: null,
            error: {
              code: 'UNAUTHORIZED',
              message: 'Email or password is incorrect.',
              details: null,
            },
          },
          { status: 401 },
        ),
      ),
    )
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />)

    await userEvent.type(screen.getByLabelText('Email'), 'arjun@demo.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass1')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.')
    expect(useSessionStore.getState().signedIn).toBe(false)
  })
})
