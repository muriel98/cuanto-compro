import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { products } from '../data/products'
import { forecastDemand, recommendQuantity } from '../engine/forecast'
import { buildFallbackExplanation } from './explain'
import { interpretCorrection } from './interpretCorrection'

const maillot = products.find((p) => p.id === 'maillot')!
const gorra = products.find((p) => p.id === 'gorra')!

describe('buildFallbackExplanation', () => {
  const explain = (product: (typeof products)[number], level = 0.9, overrides = {}) =>
    buildFallbackExplanation(product, forecastDemand(product, overrides), recommendQuantity(product, level, overrides))

  it('describes character, variability and history in impersonal Spanish', () => {
    const { text, source } = explain(gorra)
    expect(source).toBe('fallback')
    expect(text).toContain('Producto de accesorios con estacionalidad moderada al alza y tendencia creciente.')
    expect(text).toContain('Con una demanda muy incierta y el antecedente de la temporada anterior (se agotó en abril de 2026)')
    expect(text).toMatch(/se aplica un colchón (reducido|moderado|amplio)\.$/)
  })

  it('mentions the active campaign without repeating multipliers or the quantity', () => {
    const calcetines = products.find((p) => p.id === 'calcetines')!
    const { text } = explain(calcetines)
    expect(text).toContain('La campaña prevista eleva la demanda esperada.')
    expect(text).not.toContain('Recomiendo')
  })

  it('uses neither first nor second person', () => {
    for (const product of products) {
      const { text } = explain(product, 0.9, { campaign: 1.3 })
      expect(text).not.toMatch(/(recomiendo|añado|has|tu|tus|usted)/i)
    }
  })

  it('describes manual overrides impersonally', () => {
    const { text } = explain(maillot, 0.9, { campaign: 1.3 })
    expect(text).toContain('El ajuste manual de la campaña eleva la previsión respecto al valor original.')
  })

  it('stays within three sentences', () => {
    for (const product of products) {
      expect(explain(product, 0.9, { campaign: 1.3 }).text.split('. ').length).toBeLessThanOrEqual(3)
    }
  })
})

describe('interpretCorrection', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const run = async (text: string, product = maillot) => {
    const result = interpretCorrection(text, product)
    await vi.advanceTimersByTimeAsync(600)
    return result
  }

  it('turns a pro-team campaign into a campaign boost', async () => {
    expect(await run('este año hay campaña con un equipo pro')).toMatchObject({ factor: 'campaign', from: 1, to: 1.3 })
  })

  it('applies an explicit percentage relative to the current value', async () => {
    expect(await run('la tendencia baja un 10 %')).toMatchObject({ factor: 'trend', to: 0.95 })
  })

  it('returns null when nothing is understood', async () => {
    expect(await run('hola qué tal')).toBeNull()
  })
})
