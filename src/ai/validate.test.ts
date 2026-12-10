import { describe, expect, it } from 'vitest'
import { validateCorrection } from './validate'

describe('validateCorrection', () => {
  it('accepts an existing factor with a value inside ×0,5 to ×2', () => {
    expect(validateCorrection({ factor: 'campaign', value: 1.3 })).toEqual({ factor: 'campaign', value: 1.3 })
    expect(validateCorrection({ factor: 'trend', value: 0.5 })).toEqual({ factor: 'trend', value: 0.5 })
    expect(validateCorrection({ factor: 'seasonality', value: 2 })).toEqual({ factor: 'seasonality', value: 2 })
  })

  it('rounds to two decimals', () => {
    expect(validateCorrection({ factor: 'campaign', value: 1.2349 })?.value).toBe(1.23)
  })

  it('rejects unknown factors', () => {
    expect(validateCorrection({ factor: 'price', value: 1.2 })).toBeNull()
    expect(validateCorrection({ factor: 7, value: 1.2 })).toBeNull()
  })

  it('rejects values outside the allowed range or not finite', () => {
    expect(validateCorrection({ factor: 'campaign', value: 0.49 })).toBeNull()
    expect(validateCorrection({ factor: 'campaign', value: 2.01 })).toBeNull()
    expect(validateCorrection({ factor: 'campaign', value: Number.NaN })).toBeNull()
    expect(validateCorrection({ factor: 'campaign', value: '1.3' })).toBeNull()
  })

  it('rejects non-objects', () => {
    expect(validateCorrection(null)).toBeNull()
    expect(validateCorrection('campaign')).toBeNull()
  })
})
