import type { FactorKey } from '../types'

export const FACTOR_KEYS: FactorKey[] = ['seasonality', 'trend', 'campaign']
export const FACTOR_MIN = 0.5
export const FACTOR_MAX = 2
export const AI_TIMEOUT_MS = 6000

export interface ExplainFactor {
  key: FactorKey
  label: string
  value: number
  originalValue: number
  overridden: boolean
}

export interface ExplainContext {
  productName: string
  category: string
  baseDemand: number
  forecast: number
  safetyStock: number
  serviceLevel: number
  uncertainty: number
  factors: ExplainFactor[]
  lastSeasonNote?: string
}

export interface InterpretContext {
  text: string
  productName: string
  factors: { key: FactorKey; label: string; value: number }[]
}

export type AiRequest =
  | { task: 'check' }
  | { task: 'explain'; context: ExplainContext }
  | { task: 'interpret'; context: InterpretContext }

export interface AiUsage {
  model: string
  tokens: number
  costEur?: number
}

export type AiFailureCode =
  | 'not_configured'
  | 'demo_mode'
  | 'rate_limited'
  | 'timeout'
  | 'upstream_error'
  | 'bad_request'

export const ACCESS_CODE_HEADER = 'x-demo-code'

export type AiResponse =
  | { ok: true; task: 'check' }
  | ({ ok: true; task: 'explain'; text: string } & AiUsage)
  | ({ ok: true; task: 'interpret'; proposal: { factor: FactorKey; value: number } | null } & AiUsage)
  | { ok: false; code: AiFailureCode }
