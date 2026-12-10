import { uncertaintyLevel } from '../engine/forecast'
import { formatPercent } from '../lib/format'
import type { UncertaintyLevel } from '../types'

const LEVEL_LABELS: Record<UncertaintyLevel, string> = {
  stable: 'estable',
  variable: 'variable',
  high: 'muy incierto',
}

export function VariabilityRange({ uncertainty }: { uncertainty: number }) {
  return (
    <span className="whitespace-nowrap tabular-nums text-stone">
      ±{formatPercent(uncertainty)}
      <span className="sr-only"> {LEVEL_LABELS[uncertaintyLevel(uncertainty)]}</span>
    </span>
  )
}
