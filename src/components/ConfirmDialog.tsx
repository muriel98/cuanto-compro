import { motion } from 'framer-motion'
import { useId } from 'react'
import { useDialogBehavior } from '../hooks/useDialogBehavior'

interface Props {
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ title, description, confirmLabel, onConfirm, onCancel }: Props) {
  const titleId = useId()
  const { ref, onKeyDown } = useDialogBehavior<HTMLDivElement>(onCancel)

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-graphite/35 sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => event.target === event.currentTarget && onCancel()}
    >
      <motion.div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ type: 'spring', stiffness: 420, damping: 38 }}
        className="w-full rounded-t-surface bg-canvas p-6 shadow-lift sm:max-w-md sm:rounded-surface"
      >
        <h2 id={titleId} className="wide text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <p className="mt-2 text-stone">{description}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-ctl px-4 py-2.5 font-medium underline underline-offset-4">
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-ctl bg-graphite px-5 py-2.5 font-semibold text-canvas hover:bg-black"
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
