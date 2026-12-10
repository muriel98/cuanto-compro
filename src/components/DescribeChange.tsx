import { useState, type FormEvent } from 'react'
import { interpretWithAi } from '../ai/client'
import type { AiUsage } from '../ai/contract'
import { setFactorOverride } from '../engine/adjustments'
import { FACTOR_NAMES, formatMultiplier } from '../lib/format'
import type { Overrides, Product } from '../types'

type Feedback = { tone: 'ok' | 'neutral'; message: string } | null

interface Props {
  product: Product
  overrides: Overrides
  onChange: (overrides: Overrides) => void
  onAiUsage?: (usage: AiUsage) => void
}

export function DescribeChange({ product, overrides, onChange, onAiUsage }: Props) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<Feedback>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim() || loading) return
    setLoading(true)
    setFeedback(null)
    const result = await interpretWithAi(text, product, overrides)
    setLoading(false)

    if (result.usage) onAiUsage?.(result.usage)
    const origin = result.source === 'llm' ? `modelo ${result.usage?.model ?? ''}`.trim() : result.fallbackReason

    const { proposal } = result
    if (!proposal) {
      setFeedback({
        tone: 'neutral',
        message: 'No se ha podido identificar un cambio válido. Indicar un factor (campaña, tendencia o temporada).',
      })
      return
    }

    const current = overrides[proposal.factor] ?? product.factors[proposal.factor].value
    if (proposal.to === current) {
      setFeedback({ tone: 'neutral', message: `${FACTOR_NAMES[proposal.factor]} ya está en ${formatMultiplier(current)}.` })
      return
    }

    onChange(setFactorOverride(overrides, product, proposal.factor, proposal.to))
    setText('')
    setFeedback({
      tone: 'ok',
      message: `Aplicado: ${FACTOR_NAMES[proposal.factor]} ${formatMultiplier(current)} → ${formatMultiplier(proposal.to)}. Origen: ${origin}.`,
    })
  }

  return (
    <section aria-labelledby="describe-title">
      <h3 id="describe-title" className="font-semibold">
        Describir un cambio
      </h3>
      <form onSubmit={submit} className="mt-2 flex gap-2">
        <input
          aria-labelledby="describe-title"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Ej.: este año hay campaña con un equipo pro"
          className="min-w-0 flex-1 rounded-ctl border border-rule bg-white px-3 py-2 placeholder:text-stone/70"
        />
        <button
          type="submit"
          aria-busy={loading}
          disabled={!text.trim() || loading}
          className="min-w-24 rounded-ctl bg-graphite px-4 py-2 font-medium text-canvas hover:bg-black disabled:bg-stone/50"
        >
          {loading ? 'Aplicando…' : 'Aplicar'}
        </button>
      </form>
      <p aria-live="polite" className={`mt-2 min-h-5 text-sm ${feedback?.tone === 'ok' ? 'text-graphite' : 'text-stone'}`}>
        {feedback?.message}
      </p>
    </section>
  )
}
