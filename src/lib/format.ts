import type { FactorKey, Override } from '../types'

const integer = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: true })
const euro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
  useGrouping: true,
})
const multiplier = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dateTime = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short' })
const time = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

const euroPrecise = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 4,
})

export const formatEuroPrecise = (value: number): string => euroPrecise.format(value)
export const formatUnits = (value: number): string => integer.format(value)
export const formatEuro = (value: number): string => euro.format(value)
export const formatPercent = (fraction: number): string => `${integer.format(fraction * 100)} %`
export const formatMultiplier = (value: number): string => `×${multiplier.format(value)}`
export const formatSigned = (value: number): string =>
  `${value < 0 ? '−' : '+'}${integer.format(Math.abs(value))}`
export const formatDateTime = (iso: string): string => dateTime.format(new Date(iso))
export const formatTime = (iso: string): string => time.format(new Date(iso))

export const FACTOR_NAMES: Record<FactorKey, string> = {
  seasonality: 'Temporada',
  trend: 'Tendencia',
  campaign: 'Campaña',
}

export const formatAdjustment = (adjustment: Override): string =>
  `${adjustment.productName}: ${FACTOR_NAMES[adjustment.factor].toLowerCase()} ${formatMultiplier(adjustment.from)} → ${formatMultiplier(adjustment.to)}`
