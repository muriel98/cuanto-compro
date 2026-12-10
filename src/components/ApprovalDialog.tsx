import { motion } from 'framer-motion'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useDialogBehavior } from '../hooks/useDialogBehavior'
import { formatAdjustment, formatEuro, formatPercent, formatUnits } from '../lib/format'
import type { Override, PortfolioSummary } from '../types'

export const DEFAULT_APPROVER = 'Responsable de compras'

interface Props {
  serviceLevel: number
  summary: PortfolioSummary
  adjustments: Override[]
  onConfirm: (details: { approvedBy: string; note: string }) => void
  onCancel: () => void
}

export function ApprovalDialog({ serviceLevel, summary, adjustments, onConfirm, onCancel }: Props) {
  const [approvedBy, setApprovedBy] = useState(DEFAULT_APPROVER)
  const [note, setNote] = useState('')
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const { ref: dialogRef, onKeyDown } = useDialogBehavior<HTMLFormElement>(onCancel, firstFieldRef)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onConfirm({ approvedBy: approvedBy.trim() || DEFAULT_APPROVER, note: note.trim() })
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-graphite/35 sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => event.target === event.currentTarget && onCancel()}
    >
      <motion.form
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="approval-title"
        onSubmit={submit}
        onKeyDown={onKeyDown}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ type: 'spring', stiffness: 420, damping: 38 }}
        className="max-h-full w-full overflow-y-auto rounded-t-surface bg-canvas p-6 shadow-lift sm:max-w-lg sm:rounded-surface"
      >
        <h2 id="approval-title" className="wide text-xl font-semibold tracking-tight">
          Aprobar pedido
        </h2>
        <p className="text-stone">Resumen del pedido. La aprobación queda registrada.</p>

        <dl className="mt-4 border-t border-rule">
          <Line label="Nivel de servicio" value={formatPercent(serviceLevel)} />
          <Line label="Total unidades" value={formatUnits(summary.totalUnits)} />
          <Line label="Inversión" value={formatEuro(summary.totalInvestment)} />
          <Line label="Ventas perdidas esperadas" value={formatEuro(summary.lostSales)} tone="text-carmine" />
          <Line label="Dinero parado esperado" value={formatEuro(summary.idleMoney)} tone="text-petrol" />
          <Line label="Coste total de la decisión" value={formatEuro(summary.totalCost)} />
        </dl>

        <section className="mt-4" aria-labelledby="adjustments-title">
          <h3 id="adjustments-title" className="font-semibold">
            Ajustes manuales
          </h3>
          {adjustments.length === 0 ? (
            <p className="text-stone">Sin ajustes: se aprueban las recomendaciones tal cual.</p>
          ) : (
            <ul className="mt-1 space-y-0.5 tabular-nums">
              {adjustments.map((adjustment) => (
                <li key={`${adjustment.productId}-${adjustment.factor}`}>{formatAdjustment(adjustment)}</li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-4 space-y-3">
          <label className="block font-medium">
            Aprobado por
            <input
              ref={firstFieldRef}
              value={approvedBy}
              onChange={(event) => setApprovedBy(event.target.value)}
              className="mt-1 w-full rounded-ctl border border-rule bg-white px-3 py-2 font-normal"
            />
          </label>
          <label className="block font-medium">
            Nota <span className="font-normal text-stone">(opcional)</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              className="mt-1 w-full resize-none rounded-ctl border border-rule bg-white px-3 py-2 font-normal"
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-ctl px-4 py-2.5 font-medium underline underline-offset-4">
            Cancelar
          </button>
          <button type="submit" className="rounded-ctl bg-graphite px-5 py-2.5 font-semibold text-canvas hover:bg-black">
            Confirmar aprobación
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}

function Line({ label, value, tone = 'text-graphite' }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-rule py-2">
      <dt className="text-stone">{label}</dt>
      <dd className={`font-semibold tabular-nums ${tone}`}>{value}</dd>
    </div>
  )
}
