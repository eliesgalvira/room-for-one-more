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
  readonly title: string
  readonly note?: string
  /** One frame only, without the rates. */
  readonly small?: boolean
}) {
  const [load, setLoad] = useState<Load>(FIRST)
  const [stm, setStm] = useState(1)
  const seats = seatPlan(load, stm)
  const change = (kind: Container, by: number) => {
    setLoad({ ...load, [kind]: load[kind] + by })
  }
  return (
    <Figure title={title} {...(note === undefined ? {} : { note })}>
      <Canvas
        height={(w) => {
          const size = Math.min(58, (w - 60) / 7 - 6)
          return stm * (3 * (size + 6) + 14)
        }}
        label={`${String(stm)} STM-1 frame plan carrying ${CONTAINERS.map((c) => `${String(load[c.id])} ${c.id}`).join(', ')}.`}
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
                  <span className="sr-only">Remove one {c.id}</span>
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
                  <span className="sr-only">Add one {c.id}</span>
                </Button>
              </div>
              <span className="num ml-auto text-right text-[1rem] leading-tight">
                {room === 0
                  ? 'full'
                  : `${String(room)} more fit${room === 1 ? 's' : ''}`}
              </span>
            </div>
          )
        })}
      </div>
      <Actions>
        {small ? null : (
          <Segmented
            label="Frames"
            value={stm}
            options={[1, 2, 3].map((v) => ({
              value: v,
              label: v === 1 ? '1 STM-1' : `${String(v)} STM-1`,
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
            Clear frame
          </Button>
        </div>
      </Actions>
      {small ? null : (
        <Readings
          items={[
            { label: 'Carried', value: `${fix(carriedMbps(load), 1)} Mbit/s` },
            {
              label: 'Line',
              value: `${fix(stm * 155.52, 1)} Mbit/s`,
            },
            { label: 'Utilisation', value: percent(utilisation(load, stm)) },
          ]}
        />
      )}
    </Figure>
  )
}

const ROWS = 9
const AREAS = {
  rsoh: { name: 'Regenerator section overhead', columns: 9, rows: 3 },
  pointer: { name: 'AU pointer', columns: 9, rows: 1 },
  msoh: { name: 'Multiplex section overhead', columns: 9, rows: 5 },
  poh: { name: 'VC-4 path overhead', columns: 1, rows: 9 },
  load: { name: 'C-4 payload', columns: 260, rows: 9 },
} as const

type Area = keyof typeof AREAS

/** 270 columns by 9 rows, sent every 125 µs. */
export function FrameMapFigure() {
  const [area, setArea] = useState<Area>('load')
  const a = AREAS[area]
  const bytes = a.columns * a.rows
  return (
    <Figure
      title="STM-1 frame structure (125 µs)"
      note="Overhead columns are enlarged for readability; an actual frame has 9 overhead columns beside 261 payload columns."
    >
      <Canvas
        height={222}
        label={`STM-1 frame map with ${a.name} selected, ${String(bytes)} bytes.`}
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
              label: 'Pointer',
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
              label: 'Payload',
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
                9 columns
              </text>
              <text x={w} y={204} textAnchor="end" className="soft">
                261 columns
              </text>
            </>
          )
        }}
      </Canvas>
      <Segmented
        label="Region"
        value={area}
        options={[
          { value: 'rsoh', label: 'RSOH' },
          { value: 'pointer', label: 'Pointer' },
          { value: 'msoh', label: 'MSOH' },
          { value: 'poh', label: 'POH' },
          { value: 'load', label: 'Payload' },
        ]}
        onChange={setArea}
      />
      <Readings
        items={[
          { label: 'Region', value: a.name },
          { label: 'Bytes / frame', value: String(bytes) },
          {
            label: 'Bit rate',
            value: `${fix((bytes * 8) / 125, 2)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}
