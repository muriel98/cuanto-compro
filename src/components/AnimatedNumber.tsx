import { animate, useMotionValue, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'

const LOAD_DURATION = 0.9
const UPDATE_DURATION = 0.4

interface Props {
  value: number
  format: (value: number) => string
  from?: number
  className?: string
}

export function AnimatedNumber({ value, format, from, className }: Props) {
  const reduceMotion = useReducedMotion()
  const motionValue = useMotionValue(reduceMotion ? value : (from ?? value))
  const ref = useRef<HTMLSpanElement>(null)
  const formatRef = useRef(format)
  const isFirstRun = useRef(true)
  formatRef.current = format

  useEffect(() => {
    const render = (latest: number) => {
      if (ref.current) ref.current.textContent = formatRef.current(latest)
    }
    const unsubscribe = motionValue.on('change', render)
    if (reduceMotion) {
      motionValue.set(value)
      render(value)
      return unsubscribe
    }
    const duration = isFirstRun.current ? LOAD_DURATION : UPDATE_DURATION
    isFirstRun.current = false
    const controls = animate(motionValue, value, { duration, ease: 'easeOut' })
    return () => {
      controls.stop()
      unsubscribe()
    }
  }, [value, reduceMotion, motionValue])

  return (
    <span ref={ref} aria-hidden="true" className={className}>
      {format(reduceMotion ? value : (from ?? value))}
    </span>
  )
}
