import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { formatUnits } from '../lib/format'
import type { Product, Recommendation } from '../types'
import { VariabilityRange } from './VariabilityRange'

export const ROW_GRID =
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 sm:grid-cols-[minmax(0,1fr)_4rem_9rem_5.5rem] sm:@4xl:grid-cols-[minmax(0,1fr)_5rem_16rem_5.5rem]'

const LAYOUT_SPRING = { type: 'spring', stiffness: 420, damping: 38 } as const
const BAR_SPRING = { type: 'spring', stiffness: 300, damping: 34 } as const
const STAGGER_S = 0.035

interface Props {
  index: number
  product: Product
  recommendation: Recommendation
  adjusted: boolean
  selected: boolean
  barScale: number
  onSelect: () => void
}

export function ProductRow({ index, product, recommendation, adjusted, selected, barScale, onSelect }: Props) {
  const reduceMotion = useReducedMotion()
  const [delay] = useState(index * STAGGER_S)
  const forecastShare = (recommendation.mu / barScale) * 100
  const bufferShare = (recommendation.safetyStock / barScale) * 100

  return (
    <motion.li
      layout="position"
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ layout: LAYOUT_SPRING, default: { duration: 0.35, delay } }}
      className="border-b border-rule/60 last:border-b-0"
    >
      <button
        type="button"
        onClick={onSelect}
        aria-haspopup="dialog"
        data-product-id={product.id}
        className={`${ROW_GRID} h-[42px] w-full px-1 text-left hover:bg-graphite/4 focus-visible:-outline-offset-2 ${
          selected ? 'bg-graphite/6' : ''
        }`}
      >
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="truncate font-medium">{product.name}</span>
          {adjusted && (
            <span className="shrink-0 rounded-ctl border border-graphite px-1.5 text-xs font-medium">Ajustado</span>
          )}
        </span>
        <span className="hidden text-right tabular-nums text-stone sm:block">{formatUnits(recommendation.mu)}</span>
        <span className="flex items-center justify-end gap-3 sm:justify-start">
          <span className="w-12 text-right text-base font-semibold tabular-nums">{formatUnits(recommendation.qty)}</span>
          <span aria-hidden="true" className="hidden h-1.5 flex-1 sm:flex">
            <motion.span
              className="h-full bg-graphite/30"
              initial={reduceMotion ? false : { width: 0 }}
              animate={{ width: `${forecastShare}%` }}
              transition={reduceMotion ? { duration: 0 } : { ...BAR_SPRING, delay }}
            />
            <motion.span
              className="h-full bg-petrol"
              initial={reduceMotion ? false : { width: 0 }}
              animate={{ width: `${bufferShare}%` }}
              transition={reduceMotion ? { duration: 0 } : { ...BAR_SPRING, delay }}
            />
          </span>
          <span className="sr-only">
            {product.category}, incluye {formatUnits(Math.round(recommendation.safetyStock))} de colchón
          </span>
        </span>
        <span className="hidden sm:block">
          <VariabilityRange uncertainty={product.uncertainty} />
        </span>
      </button>
    </motion.li>
  )
}
