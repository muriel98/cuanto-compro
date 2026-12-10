import { useId, type ReactNode } from 'react'

interface Props {
  text: string
  children: ReactNode
  align?: 'start' | 'center'
  className?: string
}

export function Tooltip({ text, children, align = 'start', className = '' }: Props) {
  const id = useId()
  const position = align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0'
  return (
    <span className={`group relative inline-flex ${className}`} tabIndex={0} aria-describedby={id}>
      {children}
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none absolute bottom-full z-20 mb-1 w-max max-w-64 rounded-ctl bg-graphite px-2 py-1 text-xs font-normal text-canvas opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 ${position}`}
      >
        {text}
      </span>
    </span>
  )
}
