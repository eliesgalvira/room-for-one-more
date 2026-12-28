import { useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Readings } from '@/components/Figure.tsx'
import { Actions, Button, Segmented } from '@/components/controls.tsx'
import {
  CONTAINERS,
  EMPTY_LOAD,
  carriedMbps,
  fits,
  roomFor,
  seatPlan,
  utilisation,
} from '@/domain/sdh.ts'
import type { Container, Load, Seat } from '@/domain/sdh.ts'
import { fix, percent } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

const COLOR: Readonly<Record<Container, string>> = {
  'VC-11': 'var(--s4)',
  'VC-12': 'var(--s1)',
  'VC-2': 'var(--s3)',
  'VC-3': 'var(--s2)',
}

/** Quarter, third or whole: how a TUG-2 is divided. */
function SeatBox({
  seat,
  x,
  y,
  size,
}: {
  readonly seat: Seat
  readonly x: number
  readonly y: number
  readonly size: number
}) {
  const gap = 2
  const part = (size - gap * (seat.size - 1)) / seat.size
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={size}
        height={size}
        rx={5}
        fill={seat.kind === undefined ? 'var(--raised)' : 'none'}
        stroke="var(--line)"
        strokeWidth="1.5"
      />
      {Array.from({ length: seat.filled }, (_, i) => (
        <rect
          key={i}
          x={x}
          y={y + size - (i + 1) * part - i * gap}
          width={size}
          height={part}
          rx={Math.min(4, part / 2)}
          fill={seat.kind === undefined ? 'none' : COLOR[seat.kind]}
        />
      ))}
    </g>
  )
}

const FIRST: Load = { 'VC-11': 6, 'VC-12': 8, 'VC-2': 3, 'VC-3': 1 }

/** The STM-1 as a coach: 21 seats, three rows of seven. */
export function SeatFigure({
  title,
  note,
  small = false,
}: {
  readonly title?: string
  readonly note?: string
  /** One frame only, without the rates. */
  readonly small?: boolean
}) {
  const { t } = useLocale()
  const [load, setLoad] = useState<Load>(FIRST)
  const [stm, setStm] = useState(1)
  const seats = seatPlan(load, stm)
  const change = (kind: Container, by: number) => {
    setLoad({ ...load, [kind]: load[kind] + by })
  }
  const heading =
    title ??
    t(
      'Empaquetament de contenidors STM-1',
      'Empaquetado de contenedores STM-1',
      'STM-1 container packing',
    )
  const loadSummary = CONTAINERS.map(
    (c) => `${String(load[c.id])} ${c.id}`,
  ).join(', ')
  return (
    <Figure title={heading} {...(note === undefined ? {} : { note })}>
      <Canvas
        height={(w) => {
          const size = Math.min(58, (w - 60) / 7 - 6)
          return stm * (3 * (size + 6) + 14)
        }}
        label={t(
          `Plànol de ${String(stm)} STM-1 amb ${loadSummary}.`,
          `Plano de ${String(stm)} STM-1 con ${loadSummary}.`,
          `${String(stm)} STM-1 frame plan carrying ${loadSummary}.`,
        )}
      >
        {(w) => {
          const size = Math.min(58, (w - 60) / 7 - 6)
          return seats.map((seat, i) => {
            const row = Math.floor(i / 7)
            const block = Math.floor(row / 3)
            const y = row * (size + 6) + block * 14 + 4
            return (
              <g key={i}>
                {i % 7 === 0 ? (
                  <text x={0} y={y + size / 2 + 5} className="soft">
                    TUG-3
                  </text>
                ) : null}
                <SeatBox
                  seat={seat}
                  x={56 + (i % 7) * (size + 6)}
                  y={y}
                  size={size}
                />
              </g>
            )
          })
        }}
      </Canvas>
      <div className={`grid gap-x-8 ${small ? '' : 'sm:grid-cols-2'}`}>
        {CONTAINERS.map((c) => {
          const room = roomFor(c.id, load, stm)
          return (
            <div
              key={c.id}
              className="flex items-center gap-2 border-t border-line py-1.5"
            >
              <span
                aria-hidden
                className="size-3.5 shrink-0 rounded-[3px]"
                style={{ background: COLOR[c.id] }}
              />
              <span className="w-14 font-semibold whitespace-nowrap">
                {c.id}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  disabled={load[c.id] === 0}
                  onClick={() => {
                    change(c.id, -1)
                  }}
                >
                  <span aria-hidden>−</span>
                  <span className="sr-only">
                    {t(
                      `Treu un ${c.id}`,
                      `Quitar un ${c.id}`,
                      `Remove one ${c.id}`,
                    )}
                  </span>
                </Button>
                <span className="num w-8 text-center font-semibold">
                  {load[c.id]}
                </span>
                <Button
                  disabled={room === 0}
                  onClick={() => {
                    change(c.id, 1)
                  }}
                >
                  <span aria-hidden>+</span>
                  <span className="sr-only">
                    {t(
                      `Afegeix un ${c.id}`,
                      `Añadir un ${c.id}`,
                      `Add one ${c.id}`,
                    )}
                  </span>
                </Button>
              </div>
              <span className="num ml-auto text-right text-[1rem] leading-tight">
                {room === 0
                  ? t('ple', 'lleno', 'full')
                  : room === 1
                    ? t('cap 1 més', 'cabe 1 más', '1 more fits')
                    : t(
                        `caben ${String(room)} més`,
                        `caben ${String(room)} más`,
                        `${String(room)} more fit`,
                      )}
              </span>
            </div>
          )
        })}
      </div>
      <Actions>
        {small ? null : (
          <Segmented
            label={t('Trames', 'Tramas', 'Frames')}
            value={stm}
            options={[1, 2, 3].map((v) => ({
              value: v,
              label: `${String(v)} STM-1`,
            }))}
            onChange={(v) => {
              setStm(v)
              if (!fits(load, v)) {
                setLoad(FIRST)
              }
            }}
          />
        )}
        <div className="self-end">
          <Button
            onClick={() => {
              setLoad(EMPTY_LOAD)
            }}
          >
            {t('Buida la trama', 'Vaciar trama', 'Clear frame')}
          </Button>
        </div>
      </Actions>
      {small ? null : (
        <Readings
          items={[
            {
              label: t('Transportat', 'Transportado', 'Carried'),
              value: `${fix(carriedMbps(load), 1)} Mbit/s`,
            },
            {
              label: t('Línia', 'Línea', 'Line'),
              value: `${fix(stm * 155.52, 1)} Mbit/s`,
            },
            {
              label: t('Ocupació', 'Ocupación', 'Utilisation'),
              value: percent(utilisation(load, stm)),
            },
          ]}
        />
      )}
    </Figure>
  )
}

const ROWS = 9
const AREA_DIMS = {
  rsoh: { columns: 9, rows: 3 },
  pointer: { columns: 9, rows: 1 },
  msoh: { columns: 9, rows: 5 },
  poh: { columns: 1, rows: 9 },
  load: { columns: 260, rows: 9 },
} as const

type Area = keyof typeof AREA_DIMS

/** 270 columns by 9 rows, sent every 125 µs. */
export function FrameMapFigure() {
  const { t } = useLocale()
  const [area, setArea] = useState<Area>('load')
  const areaNames: Readonly<Record<Area, string>> = {
    rsoh: t(
      'Sobrecàrrega de secció de regenerador',
      'Sobrecarga de sección de regeneración',
      'Regenerator section overhead',
    ),
    pointer: t('Punter AU', 'Puntero AU', 'AU pointer'),
    msoh: t(
      'Sobrecàrrega de secció de multiplexació',
      'Sobrecarga de sección de multiplexación',
      'Multiplex section overhead',
    ),
    poh: t(
      'Sobrecàrrega de trajecte VC-4',
      'Sobrecarga de trayecto VC-4',
      'VC-4 path overhead',
    ),
    load: t('Càrrega útil C-4', 'Carga útil C-4', 'C-4 payload'),
  }
  const dims = AREA_DIMS[area]
  const areaName = areaNames[area]
  const bytes = dims.columns * dims.rows
  const pointerLabel = t('Punter', 'Puntero', 'Pointer')
  const payloadLabel = t('Càrrega útil', 'Carga útil', 'Payload')
  return (
    <Figure
      title={t(
        'Estructura de la trama STM-1 (125 µs)',
        'Estructura de la trama STM-1 (125 µs)',
        'STM-1 frame structure (125 µs)',
      )}
      note={t(
        'Les columnes de sobrecàrrega estan ampliades per facilitar la lectura; una trama real té 9 columnes de sobrecàrrega al costat de 261 columnes de càrrega útil.',
        'Las columnas de sobrecarga están ampliadas para facilitar la lectura; una trama real tiene 9 columnas de sobrecarga junto a 261 columnas de carga útil.',
        'Overhead columns are enlarged for readability; an actual frame has 9 overhead columns beside 261 payload columns.',
      )}
    >
      <Canvas
        height={222}
        label={t(
          `Mapa de la trama STM-1 amb ${areaName} seleccionat, ${String(bytes)} bytes.`,
          `Mapa de la trama STM-1 con ${areaName} seleccionado, ${String(bytes)} bytes.`,
          `STM-1 frame map with ${areaName} selected, ${String(bytes)} bytes.`,
        )}
      >
        {(w) => {
          const left = 26
          const soh = Math.max(70, w * 0.16)
          const poh = 42
          const unit = 20
          const x1 = left + soh + 4
          const x2 = x1 + poh + 4
          const boxes: ReadonlyArray<{
            id: Area
            label: string
            x: number
            y: number
            w: number
            h: number
          }> = [
            {
              id: 'rsoh',
              label: 'RSOH',
              x: left,
              y: 0,
              w: soh,
              h: unit * 3 - 3,
            },
            {
              id: 'pointer',
              label: pointerLabel,
              x: left,
              y: unit * 3,
              w: soh,
              h: unit - 3,
            },
            {
              id: 'msoh',
              label: 'MSOH',
              x: left,
              y: unit * 4,
              w: soh,
              h: unit * 5,
            },
            { id: 'poh', label: 'POH', x: x1, y: 0, w: poh, h: unit * 9 },
            {
              id: 'load',
              label: payloadLabel,
              x: x2,
              y: 0,
              w: w - x2,
              h: unit * 9,
            },
          ]
          return (
            <>
              {Array.from({ length: ROWS }, (_, i) => (
                <text
                  key={i}
                  x={16}
                  y={i * unit + 17}
                  textAnchor="end"
                  className="soft"
                >
                  {i + 1}
                </text>
              ))}
              {boxes.map((b) => (
                <rect
                  key={b.id}
                  x={b.x}
                  y={b.y + 2}
                  width={b.w}
                  height={b.h}
                  rx={4}
                  fill={b.id === area ? 'var(--brand)' : 'var(--raised)'}
                  stroke="var(--edge)"
                  onClick={() => {
                    setArea(b.id)
                  }}
                  style={{ cursor: 'pointer' }}
                />
              ))}
              {boxes.map((b) => (
                <text
                  key={b.id}
                  x={b.x + b.w / 2}
                  y={b.y + b.h / 2 + 7}
                  textAnchor="middle"
                  style={{
                    fill: b.id === area ? '#14181d' : 'var(--ink)',
                    pointerEvents: 'none',
                  }}
                >
                  {b.label}
                </text>
              ))}
              <text x={left} y={204} className="soft">
                {t('9 columnes', '9 columnas', '9 columns')}
              </text>
              <text x={w} y={204} textAnchor="end" className="soft">
                {t('261 columnes', '261 columnas', '261 columns')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Segmented
        label={t('Regió', 'Región', 'Region')}
        value={area}
        options={[
          { value: 'rsoh', label: 'RSOH' },
          { value: 'pointer', label: pointerLabel },
          { value: 'msoh', label: 'MSOH' },
          { value: 'poh', label: 'POH' },
          { value: 'load', label: payloadLabel },
        ]}
        onChange={setArea}
      />
      <Readings
        items={[
          { label: t('Regió', 'Región', 'Region'), value: areaName },
          {
            label: t('Bytes / trama', 'Bytes / trama', 'Bytes / frame'),
            value: String(bytes),
          },
          {
            label: t('Velocitat binària', 'Velocidad binaria', 'Bit rate'),
            value: `${fix((bytes * 8) / 125, 2)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}
