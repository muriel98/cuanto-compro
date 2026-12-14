import Anthropic from '@anthropic-ai/sdk'
import { createHash, timingSafeEqual } from 'node:crypto'
import {
  ACCESS_CODE_HEADER,
  AI_TIMEOUT_MS,
  FACTOR_KEYS,
  FACTOR_MAX,
  FACTOR_MIN,
  type AiFailureCode,
  type AiRequest,
  type AiResponse,
  type ExplainContext,
  type InterpretContext,
} from '../src/ai/contract.js'
import { validateCorrection } from '../src/ai/validate.js'
import { createRateLimiter, type RateLimiter } from './rateLimit.js'

export interface AiEnv {
  ANTHROPIC_API_KEY?: string
  ANTHROPIC_BASE_URL?: string
  DEMO_ACCESS_CODE?: string
  AI_MODEL?: string
  USD_EUR_RATE?: string
}

export interface AiDeps {
  fetch?: typeof fetch
  timeoutMs?: number
  limiter?: RateLimiter
  invalidAttemptsLimiter?: RateLimiter
}

const DEFAULT_MODEL = 'claude-opus-5-5'
const DEFAULT_USD_EUR_RATE = 0.92
const UPSTREAM_TIMEOUT_MS = AI_TIMEOUT_MS - 500
const MAX_TEXT_LENGTH = 400
const MAX_EXPLAIN_TOKENS = 2000
const MAX_INTERPRET_TOKENS = 1000
const REQUESTS_PER_CODE_PER_HOUR = 20
const INVALID_ATTEMPTS_PER_HOUR = 20
const HOUR_MS = 3_600_000

const requestLimiter = createRateLimiter({ limit: REQUESTS_PER_CODE_PER_HOUR, windowMs: HOUR_MS })
const invalidLimiter = createRateLimiter({ limit: INVALID_ATTEMPTS_PER_HOUR, windowMs: HOUR_MS })

// USD per million tokens, Anthropic first-party API list prices.
const PRICES_USD_PER_MTOK: Record<string, { input: number; output: number }> = {
  'claude-opus-5-5': { input: 4, output: 20 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'claude-fable-5-2': { input: 8, output: 40 },
}

const EXPLAIN_SYSTEM = `Eres analista de compras de una marca de ropa de ciclismo y redactas el motivo de una recomendación de compra.
Requisitos:
- Español de España, tono profesional e impersonal: sin primera persona ni segunda persona.
- De 2 a 3 frases cortas, 60 palabras como máximo.
- Aporta contexto y razonamiento: carácter estacional, tendencia, efecto de las campañas, variabilidad de la demanda y antecedentes de la temporada anterior.
- No cites multiplicadores, porcentajes de los factores ni la cantidad recomendada.
- Si un factor consta como ajustado manualmente, indícalo de forma impersonal.
- No inventes datos que no figuren en el contexto.
- Devuelve solo el texto, sin títulos, listas ni comillas.`

const INTERPRET_SYSTEM = `Conviertes una instrucción en español sobre la demanda de un producto en un cambio de un único factor.
Factores posibles: seasonality (temporada), trend (tendencia) y campaign (campaña). Cada factor es un multiplicador de la demanda.
Devuelve el valor nuevo y absoluto del multiplicador, entre ${FACTOR_MIN} y ${FACTOR_MAX}, partiendo del valor actual que consta en el contexto.
Si la instrucción no identifica un factor o no permite fijar un valor razonable, devuelve understood=false.`

const INTERPRET_SCHEMA = {
  type: 'object',
  properties: {
    understood: { type: 'boolean' },
    factor: { type: 'string', enum: FACTOR_KEYS },
    value: { type: 'number' },
  },
  required: ['understood', 'factor', 'value'],
  additionalProperties: false,
} as const

const json = (body: AiResponse, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const failure = (code: AiFailureCode, status: number): Response => json({ ok: false, code }, status)

const rateLimited = (retryAfterSeconds: number): Response =>
  new Response(JSON.stringify({ ok: false, code: 'rate_limited' } satisfies AiResponse), {
    status: 429,
    headers: { 'content-type': 'application/json', 'retry-after': String(retryAfterSeconds) },
  })

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isShortText = (value: unknown, max = MAX_TEXT_LENGTH): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max

const digest = (value: string): Buffer => createHash('sha256').update(value).digest()

function matchesAccessCode(provided: string, expected: string | undefined): boolean {
  if (!expected) return false
  return timingSafeEqual(digest(provided), digest(expected))
}

function parseRequest(body: unknown): AiRequest | null {
  if (isRecord(body) && body.task === 'check') return { task: 'check' }
  if (!isRecord(body) || !isRecord(body.context)) return null
  const { context } = body
  if (body.task === 'explain') {
    const valid =
      isShortText(context.productName) &&
      isShortText(context.category) &&
      Array.isArray(context.factors) &&
      context.factors.length <= FACTOR_KEYS.length &&
      ['baseDemand', 'forecast', 'safetyStock', 'serviceLevel', 'uncertainty'].every(
        (key) => typeof context[key] === 'number' && Number.isFinite(context[key]),
      )
    return valid ? { task: 'explain', context: context as unknown as ExplainContext } : null
  }
  if (body.task === 'interpret') {
    const valid = isShortText(context.text) && isShortText(context.productName) && Array.isArray(context.factors)
    return valid ? { task: 'interpret', context: context as unknown as InterpretContext } : null
  }
  return null
}

function costEur(model: string, inputTokens: number, outputTokens: number, env: AiEnv): number | undefined {
  const price = PRICES_USD_PER_MTOK[model]
  if (!price) return undefined
  const rate = Number(env.USD_EUR_RATE) || DEFAULT_USD_EUR_RATE
  return (((inputTokens * price.input + outputTokens * price.output) / 1_000_000) * rate)
}

function readText(message: Anthropic.Message): string {
  return message.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('')
    .trim()
}

export async function handleAiRequest(request: Request, env: AiEnv, deps: AiDeps = {}): Promise<Response> {
  if (request.method !== 'POST') return failure('bad_request', 405)

  const providedCode = request.headers.get(ACCESS_CODE_HEADER)
  if (!providedCode) return failure('demo_mode', 200)
  if (!matchesAccessCode(providedCode, env.DEMO_ACCESS_CODE)) {
    const attempt = (deps.invalidAttemptsLimiter ?? invalidLimiter).take('invalid')
    return attempt.allowed ? failure('demo_mode', 200) : rateLimited(attempt.retryAfterSeconds)
  }
  if (!env.ANTHROPIC_API_KEY) return failure('not_configured', 503)

  const parsed = parseRequest(await request.json().catch(() => null))
  if (!parsed) return failure('bad_request', 400)
  if (parsed.task === 'check') return json({ ok: true, task: 'check' })

  const usage = (deps.limiter ?? requestLimiter).take(digest(providedCode).toString('hex'))
  if (!usage.allowed) return rateLimited(usage.retryAfterSeconds)

  const model = env.AI_MODEL || DEFAULT_MODEL
  const client = new Anthropic({
    apiKey: env.ANTHROPIC_API_KEY,
    baseURL: env.ANTHROPIC_BASE_URL || undefined,
    fetch: deps.fetch,
    maxRetries: 0,
    timeout: deps.timeoutMs ?? UPSTREAM_TIMEOUT_MS,
  })

  try {
    const message =
      parsed.task === 'explain'
        ? await client.messages.create({
            model,
            max_tokens: MAX_EXPLAIN_TOKENS,
            output_config: { effort: 'low' },
            system: EXPLAIN_SYSTEM,
            messages: [{ role: 'user', content: JSON.stringify(parsed.context) }],
          })
        : await client.messages.create({
            model,
            max_tokens: MAX_INTERPRET_TOKENS,
            output_config: { effort: 'low', format: { type: 'json_schema', schema: INTERPRET_SCHEMA } },
            system: INTERPRET_SYSTEM,
            messages: [{ role: 'user', content: JSON.stringify(parsed.context) }],
          })

    const usage = {
      model: message.model,
      tokens: message.usage.input_tokens + message.usage.output_tokens,
      costEur: costEur(model, message.usage.input_tokens, message.usage.output_tokens, env),
    }
    const text = readText(message)

    if (parsed.task === 'explain') {
      return text ? json({ ok: true, task: 'explain', text, ...usage }) : failure('upstream_error', 502)
    }

    const raw: unknown = (() => {
      try {
        return JSON.parse(text)
      } catch {
        return null
      }
    })()
    const understood = isRecord(raw) && raw.understood === true
    const proposal = understood ? validateCorrection(raw) : null
    return json({ ok: true, task: 'interpret', proposal, ...usage })
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError) return failure('timeout', 504)
    return failure('upstream_error', 502)
  }
}
