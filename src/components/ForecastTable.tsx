import { useEffect, useRef, useState } from 'react'
import { setFactorOverride } from '../engine/adjustments'
import { FACTOR_NAMES, formatMultiplier, formatPercent, formatSigned, formatUnits } from '../lib/format'
import type { FactorKey, Overrides, Product, Recommendation } from '../types'
import { AnimatedNumber } from './AnimatedNumber'
import { Tooltip } from './Tooltip'

const FACTOR_KEYS: FactorKey[] = ['seasonality', 'trend', 'campaign']
const FLASH_MS = 1000
const ROW_GRID = 'grid grid-cols-[5.5rem_minmax(0,1fr)_4.75rem_4rem] items-center gap-x-3'

const formatSignedUnits = (value: number): string => formatSigned(Math.round(value))

interface Props {
  product: Product
  recommendation: Recommendation
  overrides: Overrides
  onChange: (overrides: Overrides) => void
}

export function ForecastTable({ product, recommendation, overrides, onChange }: Props) {
  const { breakdown, baseDemand, qty, mu } = recommendation
  const forecast = Math.round(mu)
  const buffer = qty - forecast
  const hasOverrides = Object.keys(overrides).length > 0

  const snapshot: Record<string, number> = {
    seasonality: Math.round(breakdown.find((f) => f.key === 'seasonality')?.units ?? 0),
    trend: Math.round(breakdown.find((f) => f.key === 'trend')?.units ?? 0),
    campaign: Math.round(breakdown.find((f) => f.key === 'campaign')?.units ?? 0),
    forecast,
    buffer,
    total: qty,
  }
  const snapshotKey = JSON.stringify(snapshot)
  const previous = useRef(snapshot)
  const [flashing, setFlashing] = useState<string[]>([])

  useEffect(() => {
    const changed = Object.keys(snapshot).filter((row) => snapshot[row] !== previous.current[row])
    previous.current = snapshot
    if (changed.length === 0) return
    setFlashing(changed)
    const timer = setTimeout(() => setFlashing([]), FLASH_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshotKey])

  const rowClass = (id: string, extra = '') =>
    `${ROW_GRID} border-b border-rule/60 px-1 py-2 transition-colors duration-700 ${
      flashing.includes(id) ? 'bg-graphite/10' : 'bg-transparent'
    } ${extra}`

  return (
    <section aria-labelledby="forecast-title">
      <div className="flex items-baseline justify-between">
        <h3 id="forecast-title" className="font-semibold">
          Previsión
        </h3>
        <button
          type="button"
          onClick={() => onChange({})}
          disabled={!hasOverrides}
          className="rounded-ctl px-2 py-1 font-medium underline underline-offset-4 disabled:text-stone disabled:no-underline disabled:opacity-60"
        >
          Restablecer
        </button>
      </div>

      <div className="mt-1 border-t border-stone/40">
        <div aria-hidden="true" className={`${ROW_GRID} px-1 py-1 text-xs text-stone`}>
          <span>Concepto</span>
          <span />
          <span className="text-right">Multiplicador</span>
          <span className="text-right">Unidades</span>
        </div>

        <div className={rowClass('base')}>
          <span className="col-span-3 font-medium">Ventas base</span>
          <span className="text-right tabular-nums">{formatUnits(baseDemand)}</span>
        </div>

        {FACTOR_KEYS.map((key) => {
          const entry = breakdown.find((factor) => factor.key === key)
          if (!entry) return null
          const original = product.factors[key].value
          const changed = entry.overridden
          return (
            <div key={key} className={rowClass(key)}>
              <Tooltip text={product.factors[key].label}>
                <label htmlFor={`factor-${key}`} className="font-medium">
                  {FACTOR_NAMES[key]}
                </label>
              </Tooltip>
              <input
                id={`factor-${key}`}
                type="range"
                min={0.5}
                max={2}
                step={0.05}
                value={entry.value}
                aria-valuetext={`${FACTOR_NAMES[key]} ${formatMultiplier(entry.value)}`}
                onChange={(event) => onChange(setFactorOverride(overrides, product, key, Number(event.target.value)))}
                className="h-4 w-full cursor-pointer accent-graphite"
              />
              <span className="text-right tabular-nums">
                <span className={changed ? 'font-semibold' : ''}>{formatMultiplier(entry.value)}</span>
                {changed && <span className="block text-xs text-stone">original {formatMultiplier(original)}</span>}
              </span>
              <AnimatedNumber
                className="text-right tabular-nums"
                value={Math.round(entry.units)}
                format={formatSignedUnits}
              />
            </div>
          )
        })}

        <div className={rowClass('forecast', 'border-t border-t-stone/40 font-semibold')}>
          <span className="col-span-3">Previsión</span>
          <AnimatedNumber className="text-right tabular-nums" value={forecast} format={formatUnits} />
        </div>

        <div className={rowClass('buffer')}>
          <span className="col-span-3">
            <Tooltip
              text={`Depende del nivel de servicio y de la variabilidad del producto (±${formatPercent(product.uncertainty)})`}
            >
              <span className="font-medium underline decoration-stone/50 decoration-dotted underline-offset-4">
                Colchón de seguridad
              </span>
            </Tooltip>
          </span>
          <AnimatedNumber className="text-right tabular-nums" value={buffer} format={formatSignedUnits} />
        </div>

        <div className={rowClass('total', 'font-semibold')}>
          <span className="col-span-3">Cantidad recomendada</span>
          <AnimatedNumber className="text-right tabular-nums" value={qty} format={formatUnits} />
        </div>
      </div>
    </section>
  )
}
