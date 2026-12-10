import type {
  DemandForecast,
  FactorKey,
  Overrides,
  OverridesById,
  PortfolioSummary,
  Product,
  Recommendation,
  UncertaintyLevel,
} from '../types'
import { normalCdf, normalInverse, normalPdf } from './stats'

const FACTOR_ORDER: FactorKey[] = ['seasonality', 'trend', 'campaign']

export function forecastDemand(product: Product, overrides: Overrides = {}): DemandForecast {
  let running = product.baseDemand
  const breakdown = FACTOR_ORDER.map((key) => {
    const override = overrides[key]
    const value = override ?? product.factors[key].value
    const next = running * value
    const units = next - running
    running = next
    return {
      key,
      label: product.factors[key].label,
      value,
      units,
      overridden: override !== undefined,
    }
  })
  return { mu: running, baseDemand: product.baseDemand, breakdown }
}

export function recommendQuantity(
  product: Product,
  serviceLevel: number,
  overrides: Overrides = {},
): Recommendation {
  const forecast = forecastDemand(product, overrides)
  const sigma = forecast.mu * product.uncertainty
  const z = normalInverse(serviceLevel)
  const qty = Math.ceil(forecast.mu + z * sigma)
  return {
    ...forecast,
    productId: product.id,
    serviceLevel,
    sigma,
    z,
    qty,
    safetyStock: qty - forecast.mu,
  }
}

export function expectedLeftover(qty: number, mu: number, sigma: number): number {
  if (sigma <= 0) return Math.max(qty - mu, 0)
  const z = (qty - mu) / sigma
  return (qty - mu) * normalCdf(z) + sigma * normalPdf(z)
}

export function expectedShortage(qty: number, mu: number, sigma: number): number {
  if (sigma <= 0) return Math.max(mu - qty, 0)
  const z = (qty - mu) / sigma
  return sigma * (normalPdf(z) - z * (1 - normalCdf(z)))
}

export function portfolioSummary(
  products: Product[],
  serviceLevel: number,
  overridesById: OverridesById = {},
): PortfolioSummary {
  let totalUnits = 0
  let totalInvestment = 0
  let idleMoney = 0
  let lostSales = 0
  let totalDemand = 0
  let weightedRisk = 0

  for (const product of products) {
    const rec = recommendQuantity(product, serviceLevel, overridesById[product.id])
    totalUnits += rec.qty
    totalInvestment += rec.qty * product.unitCost
    idleMoney += expectedLeftover(rec.qty, rec.mu, rec.sigma) * product.unitCost
    lostSales += expectedShortage(rec.qty, rec.mu, rec.sigma) * (product.unitPrice - product.unitCost)
    totalDemand += rec.mu
    weightedRisk += (1 - serviceLevel) * rec.mu
  }

  return {
    totalUnits,
    totalInvestment,
    stockoutRisk: totalDemand > 0 ? weightedRisk / totalDemand : 1 - serviceLevel,
    idleMoney,
    lostSales,
    totalCost: idleMoney + lostSales,
  }
}

const BREAK_EVEN_LEVELS = Array.from({ length: 50 }, (_, index) => (50 + index) / 100)

export function findBreakEven(products: Product[], overridesById: OverridesById = {}): number {
  let best = BREAK_EVEN_LEVELS[0] ?? 0.5
  let bestCost = Infinity
  for (const level of BREAK_EVEN_LEVELS) {
    const { totalCost } = portfolioSummary(products, level, overridesById)
    if (totalCost < bestCost) {
      best = level
      bestCost = totalCost
    }
  }
  return best
}

export function uncertaintyLevel(uncertainty: number): UncertaintyLevel {
  if (uncertainty < 0.22) return 'stable'
  if (uncertainty < 0.35) return 'variable'
  return 'high'
}
