import { describe, expect, it } from 'vitest'
import { products } from '../data/products'
import { listAdjustments, setFactorOverride } from './adjustments'
import { uncertaintyLevel } from './forecast'

const maillot = products[0]!

describe('setFactorOverride', () => {
  it('stores a differing value', () => {
    expect(setFactorOverride({}, maillot, 'campaign', 1.3)).toEqual({ campaign: 1.3 })
  })

  it('drops the override when it equals the original value', () => {
    expect(setFactorOverride({ campaign: 1.3 }, maillot, 'campaign', 1)).toEqual({})
  })

  it('keeps other factors untouched', () => {
    expect(setFactorOverride({ trend: 1.2 }, maillot, 'campaign', 1.3)).toEqual({ trend: 1.2, campaign: 1.3 })
  })
})

describe('listAdjustments', () => {
  it('lists overrides with original and adjusted values', () => {
    const result = listAdjustments(products, { maillot: { campaign: 1.3 } })
    expect(result).toEqual([
      { productId: 'maillot', productName: maillot.name, factor: 'campaign', from: 1, to: 1.3 },
    ])
  })

  it('is empty without overrides', () => {
    expect(listAdjustments(products, {})).toEqual([])
  })
})

describe('uncertaintyLevel', () => {
  it('classifies the coefficient of variation in three levels', () => {
    expect(uncertaintyLevel(0.15)).toBe('stable')
    expect(uncertaintyLevel(0.3)).toBe('variable')
    expect(uncertaintyLevel(0.4)).toBe('high')
  })
})
