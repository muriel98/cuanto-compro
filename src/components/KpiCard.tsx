import { useId } from 'react'
import { AnimatedNumber } from './AnimatedNumber'

export type KpiTone = 'risk' | 'money' | 'total'

interface Props {
  title: string
  legend: string
  tooltip?: string
  value: number
  format: (value: number) => string
  tone: KpiTone
}

const TONES: Record<KpiTone, { number: string; align: string }> = {
  risk: { number: 'kpi-number-side text-carmine', align: 'text-left sm:self-center' },
  total: { number: 'kpi-number text-graphite', align: 'order-first col-span-2 text-center sm:order-none sm:col-span-1' },
  money: { number: 'kpi-number-side text-petrol', align: 'text-right sm:self-center' },
}

export function KpiCard({ title, legend, tooltip, value, format, tone }: Props) {
  const styles = TONES[tone]
  const tooltipId = useId()
  const isMain = tone === 'total'

  return (
    <section
      className={`group relative ${styles.align}`}
      tabIndex={tooltip ? 0 : undefined}
      aria-describedby={tooltip ? tooltipId : undefined}
    >
      <h2
        className={`font-medium text-graphite ${tooltip ? 'underline decoration-stone/50 decoration-dotted underline-offset-4' : ''}`}
      >
        {title}
      </h2>
      <p className={`${styles.number} ${isMain ? 'mt-1' : 'mt-0.5'} tabular-nums`}>
        <AnimatedNumber value={value} from={0} format={format} />
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {title}: {format(value)}
        </span>
      </p>
      <p className="mt-1 text-stone">{legend}</p>
      {tooltip && (
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none absolute left-0 top-full z-10 mt-1 whitespace-nowrap rounded-ctl bg-graphite px-2 py-1 text-xs text-canvas opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {tooltip}
        </span>
      )}
    </section>
  )
}
