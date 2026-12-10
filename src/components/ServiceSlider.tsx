import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { formatPercent } from '../lib/format'
import { Tooltip } from './Tooltip'

const MIN_LEVEL = 50
const MAX_LEVEL = 99
const READOUT_HALF_WIDTH = '9rem'
const THUMB_PX = 22
const MARKER_HOVER_PX = 10
const ZONE_POINTS = 1

// The slider reads left to right as "maximum availability" to "minimum inventory", so its
// position mirrors the service level: leftmost = 99 %, rightmost = 50 %.
const toPosition = (level: number): number => MIN_LEVEL + MAX_LEVEL - level
const toLevel = (position: number): number => MIN_LEVEL + MAX_LEVEL - position
const toFraction = (level: number): number => (toPosition(level) - MIN_LEVEL) / (MAX_LEVEL - MIN_LEVEL)
const thumbCenter = (fraction: number): string =>
  `calc(${THUMB_PX / 2}px + (100% - ${THUMB_PX}px) * ${fraction})`

interface Props {
  serviceLevel: number
  breakEven: number
  onChange: (serviceLevel: number) => void
}

export function ServiceSlider({ serviceLevel, breakEven, onChange }: Props) {
  const reduceMotion = useReducedMotion()
  const level = Math.round(serviceLevel * 100)
  const breakEvenLevel = Math.round(breakEven * 100)
  const fraction = toFraction(level)
  const inZone = Math.abs(level - breakEvenLevel) <= ZONE_POINTS

  const wasInZone = useRef(inZone)
  const [entries, setEntries] = useState(0)
  useEffect(() => {
    if (inZone && !wasInZone.current) setEntries((count) => count + 1)
    wasInZone.current = inZone
  }, [inZone])

  const trackRef = useRef<HTMLDivElement>(null)
  const [markerHovered, setMarkerHovered] = useState(false)
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect) return
    const markerX = THUMB_PX / 2 + (rect.width - THUMB_PX) * toFraction(breakEvenLevel)
    setMarkerHovered(Math.abs(event.clientX - rect.left - markerX) <= MARKER_HOVER_PX)
  }

  return (
    <section>
      <div className="flex items-end justify-between gap-4 font-medium">
        <label htmlFor="service-level" className="text-carmine">
          Máxima disponibilidad
        </label>
        <span className="text-right text-petrol">Mínimo inventario</span>
      </div>

      <div
        ref={trackRef}
        className="relative mt-1"
        onPointerMove={onPointerMove}
        onPointerLeave={() => setMarkerHovered(false)}
      >
        <input
          id="service-level"
          type="range"
          className="service-range"
          min={MIN_LEVEL}
          max={MAX_LEVEL}
          step={1}
          value={toPosition(level)}
          style={{ '--frac': fraction } as CSSProperties}
          aria-valuetext={`Nivel de servicio ${formatPercent(level / 100)}`}
          onChange={(event) => onChange(toLevel(Number(event.target.value)) / 100)}
        />
        <motion.span
          key={entries}
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 h-4 -translate-x-1/2 -translate-y-1/2 ${
            inZone ? 'w-[3px] bg-graphite' : 'w-0.5 bg-stone'
          }`}
          style={{ left: thumbCenter(toFraction(breakEvenLevel)) }}
          animate={entries > 0 && !reduceMotion ? { scaleY: [1, 1.7, 1] } : undefined}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-full mb-1 -translate-x-1/2 whitespace-nowrap rounded-ctl bg-graphite px-2 py-1 text-xs text-canvas ${
            markerHovered ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ left: thumbCenter(toFraction(breakEvenLevel)) }}
        >
          Punto de menor coste
        </span>
        <span className="sr-only">
          Punto de menor coste total: nivel de servicio {formatPercent(breakEvenLevel / 100)}
          {inZone ? ', el valor actual está en ese punto' : ''}
        </span>
      </div>

      <div className="relative h-5">
        <div
          className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-center text-stone"
          style={{
            left: `clamp(${READOUT_HALF_WIDTH}, ${thumbCenter(fraction)}, calc(100% - ${READOUT_HALF_WIDTH}))`,
          }}
        >
          <Tooltip text="Probabilidad de no agotar el producto" align="center">
            <span>
              Nivel de servicio:{' '}
              <strong className="font-semibold tabular-nums text-graphite">{formatPercent(level / 100)}</strong>
            </span>
          </Tooltip>
        </div>
      </div>
    </section>
  )
}
