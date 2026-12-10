import { formatEuro, formatTime, formatUnits } from '../lib/format'

interface Props {
  totalUnits: number
  totalInvestment: number
  approvedAt: string | null
  shifted: boolean
  onApprove: () => void
}

export function ApprovalBar({ totalUnits, totalInvestment, approvedAt, shifted, onApprove }: Props) {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-canvas transition-[right] duration-300 ${
        shifted ? 'lg:right-[480px]' : ''
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <dl className="flex gap-5 whitespace-nowrap sm:gap-8">
          <div>
            <dt className="text-stone">Total unidades</dt>
            <dd className="text-lg font-semibold tabular-nums">{formatUnits(totalUnits)}</dd>
          </div>
          <div>
            <dt className="text-stone">Inversión</dt>
            <dd className="text-lg font-semibold tabular-nums">{formatEuro(totalInvestment)}</dd>
          </div>
        </dl>
        <p className="hidden text-sm text-stone md:block">Simulación con datos ficticios</p>
        {approvedAt ? (
          <p role="status" className="font-medium">
            Pedido aprobado a las {formatTime(approvedAt)}
          </p>
        ) : (
          <button
            type="button"
            onClick={onApprove}
            className="rounded-ctl bg-graphite px-4 py-2.5 font-semibold whitespace-nowrap text-canvas hover:bg-black sm:px-5"
          >
            Aprobar pedido
          </button>
        )}
      </div>
    </div>
  )
}
