import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'
import { setAuthToken, setUnauthorizedHandler } from './client'
import { parseSse, postEventStream } from './stream'
import { ApiError } from './ApiError'

describe('parseSse', () => {
  it('splits complete events and keeps the unfinished tail', () => {
    const { events, rest } = parseSse(
      'event: activity\ndata: {"a":1}\n\n: keep-alive\n\nevent: reply\ndata: {"b"',
    )
    expect(events).toEqual([{ event: 'activity', data: '{"a":1}' }])
    expect(rest).toBe('event: reply\ndata: {"b"')
  })

  it('handles CRLF line endings and multi-line data', () => {
    const { events } = parseSse('event: x\r\ndata: one\r\ndata: two\r\n\r\n')
    expect(events).toEqual([{ event: 'x', data: 'one\ntwo' }])
  })
})

const server = setupServer()
beforeEach(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  server.resetHandlers()
  server.close()
  setAuthToken(null)
  setUnauthorizedHandler(null)
})

/** A text/event-stream response that arrives in the given chunks. */
function eventStream(chunks: string[]) {
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
  return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream' } })
}

const activity = (agent: string) =>
  `event: activity\ndata: ${JSON.stringify({ event: 'agent_started', agent, task: null, tool: null, step: null })}\n\n`

describe('postEventStream', () => {
  it('passes activity on and resolves with the result, across chunk boundaries', async () => {
    server.use(
      http.post('*/api/chat/messages/stream', () =>
        eventStream([
          activity('food').slice(0, 20),
          activity('food').slice(20),
          'event: reply\ndata: {"text":"hi"}\n\n',
        ]),
      ),
    )
    const seen: unknown[] = []
    const reply = await postEventStream<{ text: string }, unknown>(
      '/chat/messages/stream',
      { message: 'hi' },
      'reply',
      { onActivity: (item) => seen.push(item) },
    )
    expect(reply).toEqual({ text: 'hi' })
    expect(seen).toEqual([
      { event: 'agent_started', agent: 'food', task: null, tool: null, step: null },
    ])
  })

  it('turns an error event into an ApiError', async () => {
    server.use(
      http.post('*/api/briefing/stream', () =>
        eventStream([
          'event: error\ndata: {"code":"SERVER_ERROR","message":"Something went wrong on our side."}\n\n',
        ]),
      ),
    )
    await expect(postEventStream('/briefing/stream', {}, 'briefing')).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      message: 'Something went wrong on our side.',
    })
  })

  it('reads a JSON error envelope sent before the stream starts', async () => {
    server.use(
      http.post('*/api/briefing/stream', () =>
        HttpResponse.json(
          {
            success: false,
            data: null,
            meta: null,
            error: {
              code: 'RATE_LIMITED',
              message: 'Slow down.',
              details: { retryAfterSeconds: 60 },
            },
          },
          { status: 429 },
        ),
      ),
    )
    const error = await postEventStream('/briefing/stream', {}, 'briefing').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ code: 'RATE_LIMITED', status: 429 })
  })

  it('renews an expired session once and replays the request', async () => {
    setAuthToken('old')
    setUnauthorizedHandler(async () => {
      setAuthToken('new')
      return 'new'
    })
    server.use(
      http.post('*/api/briefing/stream', ({ request }) =>
        request.headers.get('authorization') === 'Bearer new'
          ? eventStream(['event: briefing\ndata: {"id":"brief_001"}\n\n'])
          : HttpResponse.json(
              {
                success: false,
                data: null,
                meta: null,
                error: { code: 'UNAUTHORIZED', message: 'Sign in again.', details: null },
              },
              { status: 401 },
            ),
      ),
    )
    await expect(postEventStream('/briefing/stream', {}, 'briefing')).resolves.toEqual({
      id: 'brief_001',
    })
  })

  it('fails when the stream ends without a result', async () => {
    server.use(http.post('*/api/briefing/stream', () => eventStream([activity('budget')])))
    await expect(postEventStream('/briefing/stream', {}, 'briefing')).rejects.toMatchObject({
      message: 'The answer was cut off. Please try again.',
    })
  })
})
