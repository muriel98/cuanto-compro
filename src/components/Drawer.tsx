import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery'

export const DRAWER_WIDTH_CLASS = 'lg:pr-[480px]'

interface Props {
  label: string
  title: ReactNode
  subtitle?: ReactNode
  closeLabel: string
  onClose: () => void
  children: ReactNode
}

export function Drawer({ label, title, subtitle, closeLabel, onClose, children }: Props) {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    ref.current?.focus({ preventScroll: true })
    return () => previous?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const hidden = isDesktop ? { x: '100%' } : { y: '100%' }

  return (
    <motion.aside
      ref={ref}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      initial={hidden}
      animate={{ x: 0, y: 0 }}
      exit={hidden}
      transition={{ type: 'spring', stiffness: 380, damping: 42 }}
      className="fixed inset-0 z-30 flex flex-col bg-canvas outline-none lg:left-auto lg:w-[480px] lg:border-l lg:border-rule lg:shadow-lift"
    >
      <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-5">
        <div className="min-w-0">
          <h2 className="wide truncate text-xl font-semibold tracking-tight">{title}</h2>
          {subtitle && <p className="text-stone">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="-mr-2 rounded-ctl p-2 text-stone hover:text-graphite"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-6 pb-8">{children}</div>
    </motion.aside>
  )
}
