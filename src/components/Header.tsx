import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { BRAND, SEASON } from '../data/products'

export type AiMode = 'real' | 'demo'

interface Props {
  decisionCount: number
  aiMode: AiMode
  onOpenLog: () => void
  onActivateAi: () => void
  onDeactivateAi: () => void
  onResetDemo: () => void
}

const BUTTON =
  'rounded-ctl border border-rule px-2.5 py-1.5 font-medium whitespace-nowrap text-graphite hover:border-graphite sm:px-3'
const MENU_ITEM = 'block w-full px-3 py-2 text-left hover:bg-graphite/5'

export function Header({ decisionCount, aiMode, onOpenLog, onActivateAi, onDeactivateAi, onResetDemo }: Props) {
  const reduceMotion = useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [menuOpen])

  const choose = (action: () => void) => () => {
    setMenuOpen(false)
    action()
  }

  const real = aiMode === 'real'

  return (
    <header className="flex items-center justify-between gap-4">
      <h1 className="flex items-baseline gap-2 whitespace-nowrap sm:gap-3">
        <span className="wide text-lg font-semibold tracking-tight">{BRAND}</span>
        <span className="text-sm text-stone sm:text-base">{SEASON}</span>
      </h1>
      <div className="flex items-center gap-1.5 sm:gap-2">
        <p role="status" className="mr-1 flex items-center gap-1.5 text-sm text-stone">
          <motion.span
            key={aiMode}
            aria-hidden="true"
            className={`size-2 rounded-full ${real ? 'bg-petrol' : 'bg-stone/60'}`}
            initial={reduceMotion ? false : { scale: 0.3 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 14 }}
          />
          <motion.span
            key={`${aiMode}-label`}
            className="max-sm:sr-only"
            initial={reduceMotion ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {real ? 'IA real' : 'Modo demo'}
          </motion.span>
        </p>
        <button type="button" onClick={onOpenLog} className={BUTTON}>
          Registro ({decisionCount})
        </button>
        <div
          ref={menuRef}
          className="relative"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && menuOpen) {
              event.preventDefault()
              setMenuOpen(false)
            }
          }}
        >
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className={BUTTON}
          >
            Opciones
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-40 mt-1 w-48 rounded-ctl border border-rule bg-canvas py-1 shadow-lift"
            >
              <button
                type="button"
                role="menuitem"
                autoFocus
                onClick={choose(real ? onDeactivateAi : onActivateAi)}
                className={MENU_ITEM}
              >
                {real ? 'Desactivar IA real' : 'Activar IA real'}
              </button>
              <button type="button" role="menuitem" onClick={choose(onResetDemo)} className={MENU_ITEM}>
                Restablecer demo
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
