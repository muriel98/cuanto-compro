import type { FactorKey } from '../types'
import { FACTOR_KEYS, FACTOR_MAX, FACTOR_MIN } from './contract.js'

export interface ValidCorrection {
  factor: FactorKey
  value: number
}

const round2 = (value: number): number => Math.round(value * 100) / 100

export function validateCorrection(raw: unknown): ValidCorrection | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { factor, value } = raw as Record<string, unknown>
  if (typeof factor !== 'string' || !FACTOR_KEYS.includes(factor as FactorKey)) return null
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  if (value < FACTOR_MIN || value > FACTOR_MAX) return null
  return { factor: factor as FactorKey, value: round2(value) }
}
