import { useEffect, useMemo, useRef, useState } from 'react'
import { buildFallbackExplanation } from '../ai/explain'
import { useAccessState } from '../ai/access'
import { ORIGIN_DEMO, ORIGIN_NOT_CONFIGURED, explainWithAi, isAiUnavailable } from '../ai/client'
import type { AiUsage } from '../ai/contract'
import { forecastDemand } from '../engine/forecast'
import type { Explanation, Overrides, Product, Recommendation } from '../types'

const DEBOUNCE_MS = 600
const cache = new Map<string, Explanation>()

interface Result {
  explanation: Explanation
  pending: boolean
}

export function useExplanation(
  product: Product,
  recommendation: Recommendation,
  overrides: Overrides,
  onUsage?: (usage: AiUsage) => void,
): Result {
  const hasCode = useAccessState().code !== null
  const key = `${hasCode}|${product.id}|${recommendation.serviceLevel}|${JSON.stringify(overrides)}`
  const forecast = useMemo(() => forecastDemand(product, overrides), [product, overrides])
  const fallback = useMemo(
    () => buildFallbackExplanation(product, forecast, recommendation),
    [product, forecast, recommendation],
  )

  const latest = useRef({ product, forecast, recommendation, onUsage })
  latest.current = { product, forecast, recommendation, onUsage }

  const [remote, setRemote] = useState<{ key: string; explanation: Explanation } | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const cached = cache.get(key)
    if (cached) {
      setRemote({ key, explanation: cached })
      setPending(false)
      return
    }
    if (!hasCode || isAiUnavailable()) {
      setPending(false)
      return
    }

    const controller = new AbortController()
    setPending(true)
    const timer = setTimeout(async () => {
      const current = latest.current
      const explanation = await explainWithAi(current.product, current.forecast, current.recommendation, controller.signal)
      if (controller.signal.aborted) return
      cache.set(key, explanation)
      setRemote({ key, explanation })
      setPending(false)
      if (explanation.source === 'llm' && explanation.model) {
        current.onUsage?.({ model: explanation.model, tokens: explanation.tokens ?? 0, costEur: explanation.costEur })
      }
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key])

  if (remote?.key === key) return { explanation: remote.explanation, pending: false }
  const unavailableReason = !hasCode ? ORIGIN_DEMO : isAiUnavailable() ? ORIGIN_NOT_CONFIGURED : undefined
  return {
    explanation: unavailableReason ? { ...fallback, fallbackReason: unavailableReason } : fallback,
    pending,
  }
}
