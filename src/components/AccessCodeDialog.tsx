import { motion } from 'framer-motion'
import { useId, useRef, useState, type FormEvent } from 'react'
import { activateAccessCode, type CodeCheck } from '../ai/client'
import { useDialogBehavior } from '../hooks/useDialogBehavior'

const ERRORS: Record<Exclude<CodeCheck, 'ok'>, string> = {
  invalid: 'Código no válido.',
  rate_limited: 'Demasiados intentos. Probar de nuevo más tarde.',
  not_configured: 'La IA real no está configurada en el servidor.',
  unreachable: 'No se ha podido comprobar el código. Probar de nuevo.',
}

interface Props {
  onClose: () => void
}

export function AccessCodeDialog({ onClose }: Props) {
  const titleId = useId()
  const errorId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const { ref, onKeyDown } = useDialogBehavior<HTMLFormElement>(onClose, inputRef)
  const [code, setCode] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!code.trim() || checking) return
    setChecking(true)
    setError(null)
    const result = await activateAccessCode(code)
    setChecking(false)
    if (result === 'ok') onClose()
    else setError(ERRORS[result])
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-graphite/35 sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <motion.form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={submit}
        onKeyDown={onKeyDown}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ type: 'spring', stiffness: 420, damping: 38 }}
        className="w-full rounded-t-surface bg-canvas p-6 shadow-lift sm:max-w-md sm:rounded-surface"
      >
        <h2 id={titleId} className="wide text-xl font-semibold tracking-tight">
          Activar IA real
        </h2>
        <p className="mt-2 text-stone">
          Con el código, las explicaciones y la interpretación de cambios usan el modelo real. Sin él, la demo funciona
          con textos de respaldo.
        </p>

        <label className="mt-4 block font-medium">
          Código de acceso
          <input
            ref={inputRef}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            aria-invalid={error !== null}
            aria-describedby={error ? errorId : undefined}
            className="mt-1 w-full rounded-ctl border border-rule bg-white px-3 py-2 font-normal"
          />
        </label>
        <p id={errorId} role="alert" className="mt-2 min-h-5 text-sm text-carmine">
          {error}
        </p>

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-ctl px-4 py-2.5 font-medium underline underline-offset-4">
            Cancelar
          </button>
          <button
            type="submit"
            aria-busy={checking}
            disabled={!code.trim() || checking}
            className="rounded-ctl bg-graphite px-5 py-2.5 font-semibold text-canvas hover:bg-black disabled:bg-stone/50"
          >
            {checking ? 'Comprobando…' : 'Activar'}
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
