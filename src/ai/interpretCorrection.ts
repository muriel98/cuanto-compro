import type { CorrectionProposal, FactorKey, Product } from '../types'

const SIMULATED_LATENCY_MS = 600
const MIN_VALUE = 0.5
const MAX_VALUE = 2
const DEFAULT_CAMPAIGN_BOOST = 1.3
const DEFAULT_STEP = 0.1

const FACTOR_KEYWORDS: Record<FactorKey, string[]> = {
  campaign: ['campana', 'equipo', 'patrocin', 'promo', 'oferta', 'descuento', 'rebajas', 'influencer'],
  trend: ['tendencia', 'moda', 'redes', 'auge', 'crece', 'crecimiento', 'interes'],
  seasonality: ['temporada', 'estacion', 'primavera', 'calor', 'frio', 'lluvia', 'clima', 'tiempo'],
}

const DOWN_WORDS = ['baja', 'bajar', 'reduce', 'reducir', 'cae', 'menos', 'disminuye', 'no hay', 'sin campana', 'cancel']
const UP_WORDS = ['sube', 'subir', 'aumenta', 'aumentar', 'mas', 'crece', 'hay campana', 'auge', 'equipo', 'patrocin']
const RELATIVE_WORDS = ['sube', 'subir', 'baja', 'bajar', 'aumenta', 'aumentar', 'reduce', 'reducir', 'cae', 'disminuye']

const normalise = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

const includesAny = (text: string, words: string[]): boolean =>
  words.some((word) => new RegExp(`\\b${word}`).test(text))

const round2 = (value: number): number => Math.round(value * 100) / 100
const clamp = (value: number): number => Math.min(MAX_VALUE, Math.max(MIN_VALUE, value))

function detectFactor(text: string): FactorKey | null {
  const order: FactorKey[] = ['campaign', 'trend', 'seasonality']
  return order.find((key) => includesAny(text, FACTOR_KEYWORDS[key])) ?? null
}

function parsePercent(text: string): number | null {
  const match = /(\d+(?:[.,]\d+)?)\s*%/.exec(text)
  return match?.[1] ? Number(match[1].replace(',', '.')) / 100 : null
}

function proposeValue(text: string, factor: FactorKey, from: number): number {
  const percent = parsePercent(text)
  const goesDown = includesAny(text, DOWN_WORDS)
  const goesUp = includesAny(text, UP_WORDS) && !goesDown
  const relative = includesAny(text, RELATIVE_WORDS)

  if (percent !== null) {
    if (relative) return from * (goesDown ? 1 - percent : 1 + percent)
    return goesDown ? 1 - percent : 1 + percent
  }
  if (factor === 'campaign' && goesUp) return Math.max(DEFAULT_CAMPAIGN_BOOST, from)
  if (factor === 'campaign' && goesDown) return 1
  return from * (goesDown ? 1 - DEFAULT_STEP : 1 + DEFAULT_STEP)
}

// Temporary keyword rules; to be replaced by a language-model call with the same signature.
export async function interpretCorrection(text: string, product: Product): Promise<CorrectionProposal | null> {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_LATENCY_MS))

  const normalised = normalise(text)
  const factor = detectFactor(normalised)
  if (!factor) return null

  const from = product.factors[factor].value
  const to = round2(clamp(proposeValue(normalised, factor, from)))
  if (to === from) return null

  return { factor, from, to, reason: text.trim() }
}
