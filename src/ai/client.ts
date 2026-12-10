import { buildFallbackExplanation } from './explain'
import { ACCESS_CODE_HEADER, AI_TIMEOUT_MS, type AiRequest, type AiResponse, type AiUsage, type ExplainContext, type InterpretContext } from './contract'
import { clearAccessCode, captureCodeFromUrl, getAccessCode, markAccessActive, setAccessCode } from './access'
import { interpretCorrection } from './interpretCorrection'
import { validateCorrection } from './validate'
import type { CorrectionProposal, DemandForecast, Explanation, Overrides, Product, Recommendation } from '../types'

const ENDPOINT = '/api/ai'

export const ORIGIN_DEMO = 'Modo demo (sin IA)'
export const ORIGIN_NOT_CONFIGURED = 'Textos de respaldo (sin modelo configurado)'

const FAILURE_REASONS: Record<string, string> = {
  not_configured: ORIGIN_NOT_CONFIGURED,
  demo_mode: ORIGIN_DEMO,
  rate_limited: 'Límite alcanzado',
  timeout: 'Textos de respaldo (el modelo tardó más de 6 s)',
  upstream_error: 'Textos de respaldo (error del modelo)',
  bad_request: 'Textos de respaldo (solicitud no válida)',
  network: 'Textos de respaldo (sin conexión con el servicio de IA)',
}

let serviceNotConfigured = false

export const isAiUnavailable = (): boolean => serviceNotConfigured

type CallResult = { ok: true; data: Extract<AiResponse, { ok: true }> } | { ok: false; reason: string }

async function callAi(request: AiRequest, signal?: AbortSignal): Promise<CallResult> {
  const code = getAccessCode()
  if (!code) return { ok: false, reason: ORIGIN_DEMO }
  if (serviceNotConfigured) return { ok: false, reason: ORIGIN_NOT_CONFIGURED }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort('timeout'), AI_TIMEOUT_MS)
  const onAbort = () => controller.abort('cancelled')
  signal?.addEventListener('abort', onAbort)

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', [ACCESS_CODE_HEADER]: code },
      body: JSON.stringify(request),
      signal: controller.signal,
    })
    const body = (await response.json().catch(() => null)) as AiResponse | null
    if (body?.ok) {
      if (getAccessCode() === code) markAccessActive()
      return { ok: true, data: body }
    }
    const failure = body && !body.ok ? body.code : 'upstream_error'
    if (failure === 'demo_mode' && getAccessCode() === code) clearAccessCode()
    if (failure === 'not_configured') serviceNotConfigured = true
    return { ok: false, reason: FAILURE_REASONS[failure] ?? FAILURE_REASONS.upstream_error! }
  } catch {
    return {
      ok: false,
      reason: controller.signal.reason === 'timeout' ? FAILURE_REASONS.timeout! : FAILURE_REASONS.network!,
    }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

export type CodeCheck = 'ok' | 'invalid' | 'rate_limited' | 'not_configured' | 'unreachable'

async function checkAccessCode(code: string): Promise<CodeCheck> {
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', [ACCESS_CODE_HEADER]: code },
      body: JSON.stringify({ task: 'check' } satisfies AiRequest),
    })
    const body = (await response.json().catch(() => null)) as AiResponse | null
    if (body?.ok) return 'ok'
    if (!body) return 'unreachable'
    if (body.code === 'demo_mode') return 'invalid'
    if (body.code === 'rate_limited') return 'rate_limited'
    if (body.code === 'not_configured') return 'not_configured'
    return 'unreachable'
  } catch {
    return 'unreachable'
  }
}

export async function activateAccessCode(code: string): Promise<CodeCheck> {
  const result = await checkAccessCode(code)
  if (result === 'ok') setAccessCode(code.trim(), 'active')
  return result
}

export async function bootstrapAccess(): Promise<void> {
  captureCodeFromUrl()
  const code = getAccessCode()
  if (!code) return
  const result = await checkAccessCode(code)
  if (getAccessCode() !== code) return
  if (result === 'ok') markAccessActive()
  else if (result === 'invalid' || result === 'not_configured') clearAccessCode()
}

export function buildExplainContext(
  product: Product,
  forecast: DemandForecast,
  recommendation: Recommendation,
): ExplainContext {
  return {
    productName: product.name,
    category: product.category,
    baseDemand: product.baseDemand,
    forecast: Math.round(forecast.mu),
    safetyStock: Math.round(recommendation.safetyStock),
    serviceLevel: recommendation.serviceLevel,
    uncertainty: product.uncertainty,
    factors: forecast.breakdown.map((factor) => ({
      key: factor.key,
      label: product.factors[factor.key].label,
      value: factor.value,
      originalValue: product.factors[factor.key].value,
      overridden: factor.overridden,
    })),
    lastSeasonNote: product.lastSeasonNote,
  }
}

export async function explainWithAi(
  product: Product,
  forecast: DemandForecast,
  recommendation: Recommendation,
  signal?: AbortSignal,
): Promise<Explanation> {
  const result = await callAi({ task: 'explain', context: buildExplainContext(product, forecast, recommendation) }, signal)
  if (result.ok && result.data.task === 'explain') {
    const { text, model, tokens, costEur } = result.data
    return { text, source: 'llm', model, tokens, costEur }
  }
  return {
    ...buildFallbackExplanation(product, forecast, recommendation),
    fallbackReason: result.ok ? FAILURE_REASONS.upstream_error : result.reason,
  }
}

export interface Interpretation {
  proposal: CorrectionProposal | null
  source: 'llm' | 'rules'
  usage?: AiUsage
  fallbackReason?: string
}

export async function interpretWithAi(text: string, product: Product, overrides: Overrides): Promise<Interpretation> {
  const context: InterpretContext = {
    text,
    productName: product.name,
    factors: (['seasonality', 'trend', 'campaign'] as const).map((key) => ({
      key,
      label: product.factors[key].label,
      value: overrides[key] ?? product.factors[key].value,
    })),
  }
  const result = await callAi({ task: 'interpret', context })

  if (result.ok && result.data.task === 'interpret') {
    const { proposal, model, tokens, costEur } = result.data
    const checked = validateCorrection(proposal)
    return {
      source: 'llm',
      usage: { model, tokens, costEur },
      proposal: checked
        ? {
            factor: checked.factor,
            from: product.factors[checked.factor].value,
            to: checked.value,
            reason: text.trim(),
          }
        : null,
    }
  }

  return {
    source: 'rules',
    proposal: await interpretCorrection(text, product),
    fallbackReason: result.ok ? FAILURE_REASONS.upstream_error : result.reason,
  }
}
