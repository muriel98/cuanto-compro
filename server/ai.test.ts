import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ExplainContext, InterpretContext } from '../src/ai/contract'
import { handleAiRequest, type AiDeps, type AiEnv } from './ai'
import { createRateLimiter } from './rateLimit'

const CODE = 'unit-test-code-9f3a'
const env: AiEnv = { ANTHROPIC_API_KEY: 'test-key', DEMO_ACCESS_CODE: CODE, USD_EUR_RATE: '1' }

const explainContext: ExplainContext = {
  productName: 'Maillot Aero Pro',
  category: 'Ropa técnica',
  baseDemand: 1200,
  forecast: 1764,
  safetyStock: 407,
  serviceLevel: 0.9,
  uncertainty: 0.18,
  factors: [{ key: 'campaign', label: 'Sin campaña prevista', value: 1, originalValue: 1, overridden: false }],
}

const interpretContext: InterpretContext = {
  text: 'este año hay campaña con un equipo pro',
  productName: 'Maillot Aero Pro',
  factors: [{ key: 'campaign', label: 'Sin campaña prevista', value: 1 }],
}

const post = (body: unknown, code: string | null = CODE): Request =>
  new Request('http://localhost/api/ai', {
    method: 'POST',
    headers: code === null ? {} : { 'x-demo-code': code },
    body: JSON.stringify(body),
  })

const explainRequest = (code: string | null = CODE) => post({ task: 'explain', context: explainContext }, code)

const message = (text: string) =>
  new Response(
    JSON.stringify({
      id: 'msg_test',
      type: 'message',
      role: 'assistant',
      model: 'claude-opus-5-5',
      content: [{ type: 'text', text }],
      stop_reason: 'end_turn',
      stop_sequence: null,
      usage: { input_tokens: 100, output_tokens: 50 },
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  )

const upstream = (text: string) => vi.fn(async () => message(text)) as unknown as typeof fetch

const freshDeps = (overrides: AiDeps = {}): AiDeps => ({
  limiter: createRateLimiter({ limit: 20, windowMs: 3_600_000 }),
  invalidAttemptsLimiter: createRateLimiter({ limit: 20, windowMs: 3_600_000 }),
  ...overrides,
})

afterEach(() => vi.restoreAllMocks())

describe('access code', () => {
  it('serves demo mode without calling the model when the header is missing', async () => {
    const fetchSpy = upstream('x')
    const response = await handleAiRequest(explainRequest(null), env, freshDeps({ fetch: fetchSpy }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: false, code: 'demo_mode' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('serves demo mode when the code is wrong', async () => {
    const fetchSpy = upstream('x')
    const response = await handleAiRequest(explainRequest('wrong-code'), env, freshDeps({ fetch: fetchSpy }))
    expect(await response.json()).toEqual({ ok: false, code: 'demo_mode' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('never accepts any code when DEMO_ACCESS_CODE is not set', async () => {
    const fetchSpy = upstream('x')
    const unset = { ...env, DEMO_ACCESS_CODE: undefined }
    for (const code of ['', 'anything', 'undefined']) {
      const response = await handleAiRequest(explainRequest(code), unset, freshDeps({ fetch: fetchSpy }))
      expect(await response.json()).toEqual({ ok: false, code: 'demo_mode' })
    }
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('requires an exact match', async () => {
    for (const code of [CODE.toUpperCase(), `${CODE}x`, CODE.slice(0, -1)]) {
      const response = await handleAiRequest(explainRequest(code), env, freshDeps({ fetch: upstream('x') }))
      expect(await response.json()).toEqual({ ok: false, code: 'demo_mode' })
    }
  })

  it('calls the model with the right code', async () => {
    const fetchSpy = upstream('Producto estable con demanda recurrente.')
    const response = await handleAiRequest(explainRequest(), env, freshDeps({ fetch: fetchSpy }))
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(await response.json()).toEqual({
      ok: true,
      task: 'explain',
      text: 'Producto estable con demanda recurrente.',
      model: 'claude-opus-5-5',
      tokens: 150,
      costEur: (100 * 4 + 50 * 20) / 1_000_000,
    })
  })

  it('checks a code without calling the model or using the quota', async () => {
    const fetchSpy = upstream('x')
    const limiter = createRateLimiter({ limit: 1, windowMs: 3_600_000 })
    for (let i = 0; i < 3; i++) {
      const response = await handleAiRequest(post({ task: 'check' }), env, freshDeps({ fetch: fetchSpy, limiter }))
      expect(await response.json()).toEqual({ ok: true, task: 'check' })
    }
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('reports not_configured only for a valid code without API key', async () => {
    const response = await handleAiRequest(explainRequest(), { ...env, ANTHROPIC_API_KEY: undefined }, freshDeps())
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ ok: false, code: 'not_configured' })
  })

  it('never echoes the code, nor logs anything', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) => vi.spyOn(console, name))
    const bodies: string[] = []
    for (const code of [null, 'wrong-code', CODE]) {
      const response = await handleAiRequest(explainRequest(code), env, freshDeps({ fetch: upstream('texto') }))
      bodies.push(await response.text(), JSON.stringify([...response.headers.entries()]))
    }
    expect(bodies.join('')).not.toContain(CODE)
    spies.forEach((spy) => expect(spy).not.toHaveBeenCalled())
  })
})

describe('rate limit', () => {
  it('allows 20 requests per code and hour and then reports the limit', async () => {
    const fetchSpy = upstream('texto')
    const deps = freshDeps({ fetch: fetchSpy })
    for (let i = 0; i < 20; i++) {
      expect((await handleAiRequest(explainRequest(), env, deps)).status).toBe(200)
    }
    const blocked = await handleAiRequest(explainRequest(), env, deps)
    expect(blocked.status).toBe(429)
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(await blocked.json()).toEqual({ ok: false, code: 'rate_limited' })
    expect(fetchSpy).toHaveBeenCalledTimes(20)
  })

  it('starts a new window after an hour', async () => {
    let time = 0
    const deps = freshDeps({
      fetch: upstream('texto'),
      limiter: createRateLimiter({ limit: 20, windowMs: 3_600_000, now: () => time }),
    })
    for (let i = 0; i < 20; i++) await handleAiRequest(explainRequest(), env, deps)
    expect((await handleAiRequest(explainRequest(), env, deps)).status).toBe(429)
    time = 3_600_000
    expect((await handleAiRequest(explainRequest(), env, deps)).status).toBe(200)
  })

  it('does not count malformed requests', async () => {
    const deps = freshDeps({
      fetch: upstream('texto'),
      limiter: createRateLimiter({ limit: 1, windowMs: 3_600_000 }),
    })
    const malformed = post({ task: 'explain', context: { productName: 'x' } })
    expect((await handleAiRequest(malformed, env, deps)).status).toBe(400)
    expect((await handleAiRequest(explainRequest(), env, deps)).status).toBe(200)
  })

  it('limits repeated wrong codes', async () => {
    const deps = freshDeps({ fetch: upstream('texto') })
    for (let i = 0; i < 20; i++) {
      expect((await handleAiRequest(explainRequest(`guess-${i}`), env, deps)).status).toBe(200)
    }
    expect((await handleAiRequest(explainRequest('guess-21'), env, deps)).status).toBe(429)
  })

  it('does not count requests without any code as wrong attempts', async () => {
    const deps = freshDeps({ fetch: upstream('texto') })
    for (let i = 0; i < 30; i++) await handleAiRequest(explainRequest(null), env, deps)
    expect((await handleAiRequest(explainRequest('guess'), env, deps)).status).toBe(200)
  })
})

describe('model calls', () => {
  it('rejects malformed requests', async () => {
    const malformed = post({ task: 'explain', context: { productName: 'x' } })
    expect((await handleAiRequest(malformed, env, freshDeps())).status).toBe(400)
  })

  it('returns a validated proposal for corrections', async () => {
    const response = await handleAiRequest(
      post({ task: 'interpret', context: interpretContext }),
      env,
      freshDeps({ fetch: upstream(JSON.stringify({ understood: true, factor: 'campaign', value: 1.3 })) }),
    )
    expect(await response.json()).toMatchObject({ ok: true, task: 'interpret', proposal: { factor: 'campaign', value: 1.3 } })
  })

  it('discards proposals with out-of-range values or unknown factors', async () => {
    for (const payload of [
      { understood: true, factor: 'campaign', value: 3 },
      { understood: true, factor: 'price', value: 1.2 },
      { understood: false, factor: 'campaign', value: 1.2 },
    ]) {
      const response = await handleAiRequest(
        post({ task: 'interpret', context: interpretContext }),
        env,
        freshDeps({ fetch: upstream(JSON.stringify(payload)) }),
      )
      expect(await response.json()).toMatchObject({ ok: true, proposal: null })
    }
  })

  it('maps a slow upstream to a timeout', async () => {
    const slowFetch = ((_url: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      })) as typeof fetch
    const response = await handleAiRequest(explainRequest(), env, freshDeps({ fetch: slowFetch, timeoutMs: 50 }))
    expect(response.status).toBe(504)
    expect(await response.json()).toEqual({ ok: false, code: 'timeout' })
  })

  it('maps upstream errors to upstream_error', async () => {
    const failing = (async () =>
      new Response('{"type":"error","error":{"type":"api_error","message":"x"}}', { status: 500 })) as typeof fetch
    const response = await handleAiRequest(explainRequest(), env, freshDeps({ fetch: failing }))
    expect(response.status).toBe(502)
  })
})
