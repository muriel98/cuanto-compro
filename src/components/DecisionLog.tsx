import { AnimatePresence, motion } from 'framer-motion'
import { formatAdjustment, formatDateTime, formatEuro, formatPercent, formatUnits } from '../lib/format'
import type { DecisionRecord } from '../types'
import { Drawer } from './Drawer'

interface Props {
  records: DecisionRecord[]
  onClose: () => void
}

export function DecisionLog({ records, onClose }: Props) {
  return (
    <Drawer
      label="Registro de decisiones"
      title="Registro de decisiones"
      subtitle="Solo lectura, la más reciente primero"
      closeLabel="Cerrar registro"
      onClose={onClose}
    >
      {records.length === 0 ? (
        <p className="mt-2 text-stone">Todavía no hay pedidos aprobados.</p>
      ) : (
        <ul className="border-t border-graphite">
          <AnimatePresence initial={false}>
            {records.map((record) => (
              <motion.li
                key={record.id}
                layout
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 36 }}
                className="border-b border-rule py-4"
              >
                <RecordEntry record={record} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Drawer>
  )
}

function RecordEntry({ record }: { record: DecisionRecord }) {
  return (
    <article>
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
        <h3 className="font-semibold tabular-nums">{record.id}</h3>
        <time dateTime={record.timestamp} className="tabular-nums text-stone">
          {formatDateTime(record.timestamp)}
        </time>
        <span className="text-stone">{record.approvedBy}</span>
      </header>

      <dl className="mt-2 grid grid-cols-[8rem_1fr] gap-y-0.5">
        <Field label="Nivel de servicio" value={formatPercent(record.serviceLevel)} />
        <Field label="Unidades" value={formatUnits(record.totalUnits)} />
        <Field label="Inversión" value={formatEuro(record.totalInvestment)} />
        <Field label="Ventas perdidas" value={formatEuro(record.lostSales)} tone="text-carmine" />
        <Field label="Dinero parado" value={formatEuro(record.idleMoney)} tone="text-petrol" />
        <Field label="Coste total" value={formatEuro(record.totalCost)} />
        <dt className="text-stone">Ajustes</dt>
        <dd>
          {record.adjustments.length === 0 ? (
            'Ninguno'
          ) : (
            <ul className="tabular-nums">
              {record.adjustments.map((adjustment) => (
                <li key={`${adjustment.productId}-${adjustment.factor}`}>{formatAdjustment(adjustment)}</li>
              ))}
            </ul>
          )}
        </dd>
        {record.note && (
          <>
            <dt className="text-stone">Nota</dt>
            <dd>{record.note}</dd>
          </>
        )}
        <dt className="text-stone">IA</dt>
        <dd className="tabular-nums">
          {record.ai.model}, {formatUnits(record.ai.tokens)} tokens, {formatEuro(record.ai.costEur)}
        </dd>
      </dl>
    </article>
  )
}

function Field({ label, value, tone = 'text-graphite' }: { label: string; value: string; tone?: string }) {
  return (
    <>
      <dt className="text-stone">{label}</dt>
      <dd className={`font-medium tabular-nums ${tone}`}>{value}</dd>
    </>
  )
}
