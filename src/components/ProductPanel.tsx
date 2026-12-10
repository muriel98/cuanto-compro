import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { AiUsage } from '../ai/contract'
import { ORIGIN_NOT_CONFIGURED } from '../ai/client'
import { recommendQuantity } from '../engine/forecast'
import { useExplanation } from '../hooks/useExplanation'
import { formatEuroPrecise, formatSigned, formatUnits } from '../lib/format'
import type { Explanation, Overrides, Product } from '../types'
import { AnimatedNumber } from './AnimatedNumber'
import { DescribeChange } from './DescribeChange'
import { Drawer } from './Drawer'
import { ForecastTable } from './ForecastTable'

const DELTA_VISIBLE_MS = 2200

function describeSource(explanation: Explanation, pending: boolean): string {
  if (pending) return 'Origen: consultando al modelo…'
  if (explanation.source === 'llm') {
    const cost = explanation.costEur === undefined ? 'coste no disponible' : formatEuroPrecise(explanation.costEur)
    return `Origen: ${explanation.model ?? 'modelo de lenguaje'}, ${formatUnits(explanation.tokens ?? 0)} tokens, ${cost}`
  }
  return `Origen: ${explanation.fallbackReason ?? ORIGIN_NOT_CONFIGURED}, 0 tokens, ${formatEuroPrecise(0)}`
}

interface Props {
  product: Product
  serviceLevel: number
  overrides: Overrides
  onOverridesChange: (overrides: Overrides) => void
  onAiUsage: (usage: AiUsage) => void
  onClose: () => void
}

export function ProductPanel({ product, serviceLevel, overrides, onOverridesChange, onAiUsage, onClose }: Props) {
  const recommendation = useMemo(
    () => recommendQuantity(product, serviceLevel, overrides),
    [product, serviceLevel, overrides],
  )
  const { explanation, pending } = useExplanation(product, recommendation, overrides, onAiUsage)

  const { qty } = recommendation
  const forecast = Math.round(recommendation.mu)
  const previousQty = useRef(qty)
  const [delta, setDelta] = useState<{ value: number; id: number } | null>(null)

  useEffect(() => {
    if (previousQty.current === qty) return
    setDelta({ value: qty - previousQty.current, id: Date.now() })
    previousQty.current = qty
    const timer = setTimeout(() => setDelta(null), DELTA_VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [qty])

  return (
    <Drawer
      label={`Detalle de ${product.name}`}
      title={product.name}
      subtitle={product.category}
      closeLabel="Cerrar panel"
      onClose={onClose}
    >
      <section aria-label="Cantidad recomendada" className="mt-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-stone">Cantidad recomendada</p>
          <AnimatePresence>
            {delta && (
              <motion.p
                key={delta.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="text-sm font-medium tabular-nums text-stone"
              >
                {formatSigned(delta.value)} uds por el ajuste
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <p className="flex items-baseline gap-2 text-[40px] font-medium leading-tight tracking-tight tabular-nums">
          <span aria-hidden="true">
            <AnimatedNumber value={qty} format={formatUnits} />
          </span>
          <span className="sr-only" aria-live="polite">
            Cantidad recomendada: {formatUnits(qty)} unidades
          </span>
          <span className="text-base font-normal tracking-normal text-stone">uds</span>
        </p>
        <p className="text-sm text-stone">
          Previsión {formatUnits(forecast)} + colchón {formatUnits(qty - forecast)}
        </p>
      </section>

      <section aria-labelledby="why-title" className="mt-6">
        <h3 id="why-title" className="font-semibold">
          Por qué
        </h3>
        <p className={`mt-1 leading-relaxed ${pending ? 'opacity-60' : ''}`}>
          {explanation.text.replace(/ %/g, ' %')}
        </p>
        <p className="mt-2 text-sm text-stone">{describeSource(explanation, pending)}</p>
      </section>

      <div className="mt-6">
        <ForecastTable
          product={product}
          recommendation={recommendation}
          overrides={overrides}
          onChange={onOverridesChange}
        />
      </div>

      <div className="mt-6">
        <DescribeChange
          key={product.id}
          product={product}
          overrides={overrides}
          onChange={onOverridesChange}
          onAiUsage={onAiUsage}
        />
      </div>

      {product.lastSeasonNote && (
        <section aria-labelledby="history-title" className="mt-6">
          <h3 id="history-title" className="font-semibold">
            Histórico
          </h3>
          <p className="mt-1">{product.lastSeasonNote}</p>
        </section>
      )}
    </Drawer>
  )
}
