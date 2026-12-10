export type FactorKey = 'seasonality' | 'trend' | 'campaign'

export interface Factor {
  value: number
  label: string
}

export interface Product {
  id: string
  name: string
  category: string
  unitCost: number
  unitPrice: number
  baseDemand: number
  factors: Record<FactorKey, Factor>
  uncertainty: number
  lastSeasonNote?: string
}

export type Overrides = Partial<Record<FactorKey, number>>
export type OverridesById = Record<string, Overrides>

export interface FactorContribution {
  key: FactorKey
  label: string
  value: number
  units: number
  overridden: boolean
}

export interface DemandForecast {
  mu: number
  baseDemand: number
  breakdown: FactorContribution[]
}

export interface Recommendation extends DemandForecast {
  productId: string
  serviceLevel: number
  sigma: number
  z: number
  qty: number
  safetyStock: number
}

export interface PortfolioSummary {
  totalUnits: number
  totalInvestment: number
  stockoutRisk: number
  idleMoney: number
  lostSales: number
  totalCost: number
}

export type UncertaintyLevel = 'stable' | 'variable' | 'high'

export interface Override {
  productId: string
  productName: string
  factor: FactorKey
  from: number
  to: number
}

export interface CorrectionProposal {
  factor: FactorKey
  from: number
  to: number
  reason: string
}

export interface Explanation {
  text: string
  source: 'fallback' | 'llm'
  model?: string
  tokens?: number
  costEur?: number
  fallbackReason?: string
}

export interface DecisionRecord {
  id: string
  timestamp: string
  approvedBy: string
  note: string
  serviceLevel: number
  totalUnits: number
  totalInvestment: number
  stockoutRisk: number
  idleMoney: number
  lostSales: number
  totalCost: number
  adjustments: Override[]
  ai: { model: string; tokens: number; costEur: number }
}
