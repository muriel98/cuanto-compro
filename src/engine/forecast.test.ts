import { describe, expect, it } from 'vitest'
import { products } from '../data/products'
import {
  expectedLeftover,
  expectedShortage,
  findBreakEven,
  forecastDemand,
  portfolioSummary,
  recommendQuantity,
} from './forecast'
import { normalCdf, normalInverse } from './stats'

const sample = products[0]!
const campaignProduct = products.find((p) => p.id === 'calcetines')!

describe('stats', () => {
  it('inverts the normal CDF', () => {
    expect(normalInverse(0.5)).toBeCloseTo(0, 6)
    expect(normalInverse(0.95)).toBeCloseTo(1.6449, 3)
    expect(normalInverse(0.99)).toBeCloseTo(2.3263, 3)
    expect(normalInverse(0.01)).toBeCloseTo(-2.3263, 3)
    expect(normalCdf(normalInverse(0.8))).toBeCloseTo(0.8, 5)
  })
})

describe('recommendQuantity', () => {
  it('grows with service level', () => {
    const levels = [0.5, 0.8, 0.9, 0.95, 0.99]
    const qtys = levels.map((l) => recommendQuantity(sample, l).qty)
    for (let i = 1; i < qtys.length; i++) expect(qtys[i]!).toBeGreaterThan(qtys[i - 1]!)
  })

  it('is approximately mu at 50 % service level', () => {
    for (const p of products) {
      const rec = recommendQuantity(p, 0.5)
      expect(Math.abs(rec.qty - rec.mu)).toBeLessThan(1)
    }
  })

  it('splits qty into mu plus safety stock', () => {
    const rec = recommendQuantity(sample, 0.95)
    expect(rec.mu + rec.safetyStock).toBeCloseTo(rec.qty, 9)
  })
})

describe('forecastDemand', () => {
  it('breakdown adds up to mu', () => {
    const f = forecastDemand(sample)
    const sum = f.breakdown.reduce((acc, b) => acc + b.units, f.baseDemand)
    expect(sum).toBeCloseTo(f.mu, 9)
  })

  it('a campaign override changes the forecast', () => {
    const base = forecastDemand(campaignProduct)
    const lower = forecastDemand(campaignProduct, { campaign: 1.3 })
    expect(lower.mu).not.toBeCloseTo(base.mu, 3)
    expect(lower.mu).toBeCloseTo(base.mu * (1.3 / 1.35), 6)
    expect(lower.breakdown.find((b) => b.key === 'campaign')?.overridden).toBe(true)
  })
})

describe('portfolioSummary', () => {
  it('idle money grows with service level', () => {
    const low = portfolioSummary(products, 0.8, {})
    const high = portfolioSummary(products, 0.95, {})
    expect(high.idleMoney).toBeGreaterThan(low.idleMoney)
    expect(high.totalInvestment).toBeGreaterThan(low.totalInvestment)
    expect(high.stockoutRisk).toBeLessThan(low.stockoutRisk)
  })

  it('expected leftover is positive and ~0.4 sigma at q = mu', () => {
    expect(expectedLeftover(100, 100, 20)).toBeCloseTo(20 / Math.sqrt(2 * Math.PI), 9)
  })
})

describe('expected shortage and total cost', () => {
  it('satisfies leftover - shortage = q - mu', () => {
    const [q, mu, sigma] = [1300, 1200, 250]
    expect(expectedLeftover(q, mu, sigma) - expectedShortage(q, mu, sigma)).toBeCloseTo(q - mu, 4)
  })

  it('shortage shrinks as quantity grows', () => {
    expect(expectedShortage(1400, 1200, 250)).toBeLessThan(expectedShortage(1200, 1200, 250))
  })

  it('lost sales fall and total cost equals idle money plus lost sales', () => {
    const low = portfolioSummary(products, 0.6, {})
    const high = portfolioSummary(products, 0.95, {})
    expect(high.lostSales).toBeLessThan(low.lostSales)
    expect(high.totalCost).toBeCloseTo(high.idleMoney + high.lostSales, 6)
  })

  it('finds the service level that minimises total cost', () => {
    const best = findBreakEven(products, {})
    const costAt = (level: number) => portfolioSummary(products, level, {}).totalCost
    expect(best).toBeGreaterThan(0.5)
    expect(best).toBeLessThan(0.99)
    expect(costAt(best)).toBeLessThanOrEqual(costAt(best - 0.01))
    expect(costAt(best)).toBeLessThanOrEqual(costAt(best + 0.01))
  })
})
