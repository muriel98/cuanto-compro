import { uncertaintyLevel } from '../engine/forecast'
import type { DemandForecast, Explanation, FactorKey, Product, Recommendation, UncertaintyLevel } from '../types'

const FACTOR_WITH_ARTICLE: Record<FactorKey, string> = {
  seasonality: 'la temporada',
  trend: 'la tendencia',
  campaign: 'la campaña',
}

const DEMAND_BEHAVIOUR: Record<UncertaintyLevel, string> = {
  stable: 'una demanda estable',
  variable: 'una demanda variable',
  high: 'una demanda muy incierta',
}

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)
const upperFirst = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
const stripEnd = (text: string): string => text.replace(/[.\s]+$/, '')

function joinNatural(parts: string[]): string {
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`
}

function seasonalityPhrase(value: number): string {
  if (value >= 1.25) return 'marcada estacionalidad al alza'
  if (value >= 1.08) return 'estacionalidad moderada al alza'
  if (value < 0.92) return 'demanda estacional a la baja'
  return 'baja estacionalidad'
}

function trendPhrase(value: number): string | null {
  if (value >= 1.05) return 'tendencia creciente'
  if (value <= 0.95) return 'tendencia decreciente'
  return null
}

function bufferSize(ratio: number): string {
  if (ratio < 0.12) return 'reducido'
  if (ratio < 0.25) return 'moderado'
  return 'amplio'
}

export function buildFallbackExplanation(
  product: Product,
  forecast: DemandForecast,
  recommendation: Recommendation,
): Explanation {
  const factor = (key: FactorKey) => forecast.breakdown.find((entry) => entry.key === key)
  const character = [seasonalityPhrase(factor('seasonality')?.value ?? 1), trendPhrase(factor('trend')?.value ?? 1)].filter(
    (phrase): phrase is string => phrase !== null,
  )

  const effects: string[] = []
  const campaign = factor('campaign')
  if (campaign && !campaign.overridden) {
    if (campaign.value >= 1.05) effects.push('La campaña prevista eleva la demanda esperada')
    else if (campaign.value <= 0.95) effects.push('La campaña prevista reduce la demanda esperada')
  }
  for (const entry of forecast.breakdown.filter((item) => item.overridden)) {
    const original = product.factors[entry.key].value
    effects.push(
      `El ajuste manual de ${FACTOR_WITH_ARTICLE[entry.key]} ${entry.value > original ? 'eleva' : 'reduce'} la previsión respecto al valor original`,
    )
  }

  const history = product.lastSeasonNote
    ? ` y el antecedente de la temporada anterior (${lowerFirst(stripEnd(product.lastSeasonNote))})`
    : ''
  const ratio = forecast.mu > 0 ? recommendation.safetyStock / forecast.mu : 0

  const sentences = [
    `Producto de ${product.category.toLowerCase()} con ${joinNatural(character)}.`,
    ...(effects.length > 0 ? [`${upperFirst(effects.join('; '))}.`] : []),
    `Con ${DEMAND_BEHAVIOUR[uncertaintyLevel(product.uncertainty)]}${history}, se aplica un colchón ${bufferSize(ratio)}.`,
  ]

  return { text: sentences.join(' '), source: 'fallback' }
}
