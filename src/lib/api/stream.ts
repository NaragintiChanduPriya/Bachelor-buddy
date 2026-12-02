import type { ApiErrorCode, ApiErrorEnvelope } from '@/types/api'
import { ApiError } from './ApiError'
import { getAuthToken, renewAuthToken } from './client'
import { env } from '../env'

/**
 * Server-sent events over POST, for work the agent team does while the user watches
 * (`/chat/messages/stream`, `/briefing/stream`). EventSource only does GET, so this reads the
 * response body itself. A stream is a run of `activity` events, then one result event or an
 * `error` event. Errors found before the stream starts (validation, rate limit, sign-in) come
 * back as the usual JSON envelope.
 */

export interface SseEvent {
  event: string
  data: string
}

/** Splits a buffer into complete events; `rest` is the unfinished tail to keep. */
export function parseSse(buffer: string): { events: SseEvent[]; rest: string } {
  const frames = buffer.replace(/\r\n/g, '\n').split('\n\n')
  const rest = frames.pop() ?? ''
  const events: SseEvent[] = []
  for (const frame of frames) {
    let event = 'message'
    const data: string[] = []
    for (const line of frame.split('\n')) {
      if (!line || line.startsWith(':')) continue // blank, or a keep-alive comment
      const colon = line.indexOf(':')
      const field = colon === -1 ? line : line.slice(0, colon)
      const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '')
      if (field === 'event') event = value
      else if (field === 'data') data.push(value)
    }
    if (data.length > 0) events.push({ event, data: data.join('\n') })
  }
  return { events, rest }
}

const NETWORK_MESSAGE = 'Could not reach the server. Check your connection and try again.'

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const payload = (await response.json()) as Partial<ApiErrorEnvelope>
    if (payload.error) {
      const { code, message, details } = payload.error
      return new ApiError(code, message, response.status, details)
    }
  } catch {
    // Not JSON: fall through to a generic error.
  }
  return new ApiError('SERVER_ERROR', 'Something went wrong on our side.', response.status)
}

async function open(
  url: string,
  body: unknown,
  signal: AbortSignal | undefined,
  retried: boolean,
): Promise<Response> {
  const token = getAuthToken()
  // Relative to the page, like axios: `/api` in dev and preview, or an absolute API origin.
  const target = new URL(`${env.apiBaseUrl}${url}`, globalThis.location.origin)
  let response: Response
  try {
    response = await fetch(target, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body ?? {}),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('NETWORK_ERROR', NETWORK_MESSAGE, 0)
  }
  // Renew an expired session once, like the axios client does.
  if (response.status === 401 && !retried) {
    const renewed = await renewAuthToken()
    if (renewed) return open(url, body, signal, true)
  }
  const type = response.headers.get('content-type') ?? ''
  if (!response.ok || !type.includes('text/event-stream')) throw await toApiError(response)
  return response
}

export interface StreamOptions<A> {
  /** Each live step, as it happens. */
  onActivity?: (activity: A) => void
  signal?: AbortSignal
}

/** POST `body`, pass every `activity` event to `onActivity`, resolve with `resultEvent`'s data. */
export async function postEventStream<T, A>(
  url: string,
  body: unknown,
  resultEvent: string,
  options: StreamOptions<A> = {},
): Promise<T> {
  const response = await open(url, body, options.signal, false)
  const reader = response.body?.getReader()
  if (!reader) throw new ApiError('SERVER_ERROR', 'Something went wrong on our side.', 0)
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })
    const { events, rest } = parseSse(done ? `${buffer}\n\n` : buffer)
    buffer = rest
    for (const item of events) {
      if (item.event === 'activity') {
        options.onActivity?.(JSON.parse(item.data) as A)
      } else if (item.event === resultEvent) {
        void reader.cancel()
        return JSON.parse(item.data) as T
      } else if (item.event === 'error') {
        void reader.cancel()
        const error = JSON.parse(item.data) as { code: ApiErrorCode; message: string }
        throw new ApiError(error.code, error.message, response.status)
      }
    }
    if (done) break
  }
  throw new ApiError('SERVER_ERROR', 'The answer was cut off. Please try again.', 0)
}
