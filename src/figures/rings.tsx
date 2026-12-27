import { useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Legend, Readings } from '@/components/Figure.tsx'
import {
  Actions,
  Button,
  Controls,
  Segmented,
  Slider,
} from '@/components/controls.tsx'
import { maxMinFair, ringFairness } from '@/domain/fair.ts'
import type { Protection, RingFlow } from '@/domain/fair.ts'
import { inkOn } from '@/lib/color.ts'
import { trim } from '@/lib/format.ts'

const COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)'] as const

/** Three links in a row and the rounds that fill them. */
export function FillFigure() {
  const [round, setRound] = useState(0)
  const [weight, setWeight] = useState(1)
  const [middle, setMiddle] = useState(6)
  const links = [
    { id: 'A to B', capacity: 10 },
    { id: 'B to C', capacity: middle },
    { id: 'C to D', capacity: 12 },
  ]
  const flows = [
    { id: 'red', name: 'Flow 1', links: ['A to B'], weight: 1 },
    {
      id: 'long',
      name: 'Flow 2',
      links: ['A to B', 'B to C', 'C to D'],
      weight,
    },
    { id: 'mid', name: 'Flow 3', links: ['B to C'], weight: 1 },
    { id: 'end', name: 'Flow 4', links: ['C to D'], weight: 1 },
  ]
  const { rounds } = maxMinFair(links, flows)
  const at = Math.min(round, rounds.length)
  const fixed = new Map(
    rounds.slice(0, at).flatMap((r) => r.fixed.map((f) => [f.id, f.rate])),
  )
  const current = rounds[at - 1]
  return (
    <Figure title="Find the tightest link, fix it, repeat">
      <Canvas
        height={236}
        label={`Round ${String(at)} of ${String(rounds.length)}. ${flows
          .filter((f) => fixed.has(f.id))
          .map((f) => `${f.name} gets ${trim(fixed.get(f.id) ?? 0)} Gbit/s`)
          .join(', ')}`}
      >
        {(w) => {
          const span = (w - 30) / 3
          const scale = 150 / 14
          return links.map((l, i) => {
            const x = 15 + i * span
            const inside = flows.filter((f) => f.links.includes(l.id))
            let base = 190
            const share = rounds[at]?.shares.find((s) => s.link === l.id)
            return (
              <g key={l.id}>
                <rect
                  x={x + 8}
                  width={span - 16}
                  y={190 - l.capacity * scale}
                  height={l.capacity * scale}
                  fill="var(--raised)"
                  stroke={current?.link === l.id ? 'var(--ink)' : 'var(--edge)'}
                  strokeWidth={current?.link === l.id ? 3 : 1}
                  rx={3}
                />
                {inside.map((f) => {
                  const rate = fixed.get(f.id)
                  if (rate === undefined) {
                    return null
                  }
                  const h = rate * scale
                  base -= h
                  const index = flows.indexOf(f)
                  return (
                    <g key={f.id}>
                      <rect
                        x={x + 11}
                        width={span - 22}
                        y={base + 1}
                        height={Math.max(1, h - 2)}
                        rx={2}
                        fill={COLORS[index]}
                        className="ease"
                      />
                      {h > 18 ? (
                        <text
                          x={x + span / 2}
                          y={base + h / 2 + 5}
                          textAnchor="middle"
                          className="strong"
                          style={{ fill: inkOn(COLORS[index] ?? '') }}
                        >
                          {trim(rate)}
                        </text>
                      ) : null}
                    </g>
                  )
                })}
                <text
                  x={x + span / 2}
                  y={190 - l.capacity * scale - 7}
                  textAnchor="middle"
                >
                  {l.capacity}
                </text>
                <text
                  x={x + span / 2}
                  y={209}
                  textAnchor="middle"
                  className="strong"
                >
                  {l.id}
                </text>
                <text
                  x={x + span / 2}
                  y={229}
                  textAnchor="middle"
                  className="soft"
                >
                  {share === undefined
                    ? 'settled'
                    : `offers ${trim(share.share)}`}
                </text>
              </g>
            )
          })
        }}
      </Canvas>
      <Legend
        items={flows.map((f, i) => ({
          label: `${f.name}, ${f.links.length === 3 ? 'A to D' : (f.links[0] ?? '')}`,
          color: COLORS[i] ?? '',
        }))}
      />
      <Actions>
        <Button
          primary
          onClick={() => {
            setRound(at >= rounds.length ? 0 : at + 1)
          }}
        >
          {at >= rounds.length ? 'Start again' : 'Settle the tightest link'}
        </Button>
      </Actions>
      <Controls>
        <Slider
          label="Capacity of B to C"
          value={middle}
          min={2}
          max={14}
          format={(v) => `${String(v)} Gbit/s`}
          onChange={setMiddle}
        />
        <Slider
          label="Weight of flow 2"
          value={weight}
          min={1}
          max={4}
          format={String}
          onChange={setWeight}
        />
      </Controls>
      <Readings
        items={flows.map((f) => {
          const rate = fixed.get(f.id)
          return {
            label: f.name,
            value: rate === undefined ? 'open' : `${trim(rate)} Gbit/s`,
          }
        })}
      />
    </Figure>
  )
}

const NODES = ['A', 'B', 'C', 'D', 'E'] as const
const FLOWS: ReadonlyArray<RingFlow> = [
  { id: '1', from: 0, to: 2, direction: 'cw' },
  { id: '2', from: 1, to: 3, direction: 'cw' },
  { id: '3', from: 4, to: 1, direction: 'cw' },
  { id: '4', from: 3, to: 2, direction: 'ccw' },
]

/** Five nodes, two rings. Cut a span and watch the flows wrap. */
export function RingFigure() {
  const [cut, setCut] = useState(-1)
  const [mode, setMode] = useState<Protection>('wrap')
  const { paths, rates } = ringFairness(
    5,
    10,
    FLOWS,
    cut < 0 ? undefined : cut,
    mode,
  )
  const name = (i: number) => NODES[i] ?? ''
  return (
    <Figure title="Two rings, turning opposite ways">
      <Canvas
        height={(w) => Math.min(w, 430)}
        label={`Ring of five nodes${cut < 0 ? '' : `, cut between ${name(cut)} and ${name((cut + 1) % 5)}`}. ${FLOWS.map((f, i) => `Flow ${f.id} ${(paths[i] ?? []).map(name).join(' ')}`).join('. ')}`}
      >
        {(w) => {
          const size = Math.min(w, 430)
          const cx = w / 2
          const cy = size / 2
          const r = size / 2 - 54
          const angle = (i: number) => (i / 5) * 2 * Math.PI - Math.PI / 2
          const point = (i: number, radius: number) =>
            [
              cx + Math.cos(angle(i)) * radius,
              cy + Math.sin(angle(i)) * radius,
            ] as const
          // Clockwise traffic outside, the other ring inside.
          const lane = (dir: 1 | -1, k: number) =>
            dir === 1 ? r + 12 + k * 7 : r - 12 - k * 7
          const arc = (a: number, b: number, radius: number) => {
            const dir = (b - a + 5) % 5 === 1 ? 1 : -1
            const inset = 0.2
            const s = angle(a) + dir * inset
            const e = angle(b) - dir * inset
            const p = (t: number) =>
              `${String(cx + Math.cos(t) * radius)} ${String(cy + Math.sin(t) * radius)}`
            return `M${p(s)}A${String(radius)} ${String(radius)} 0 0 ${dir === 1 ? '1' : '0'} ${p(e)}`
          }
          return (
            <>
              {NODES.map((n, i) => {
                const gone = i === cut
                const mid = angle(i) + Math.PI / 5
                return (
                  <g key={n}>
                    <path
                      d={arc(i, (i + 1) % 5, r)}
                      fill="none"
                      stroke={gone ? 'none' : 'var(--line)'}
                      strokeWidth="6"
                    />
                    {gone ? (
                      <path
                        d="M-9-9 9 9M9-9-9 9"
                        transform={`translate(${String(cx + Math.cos(mid) * r)} ${String(cy + Math.sin(mid) * r)})`}
                        stroke="var(--bad)"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    ) : null}
                  </g>
                )
              })}
              {FLOWS.map((f, k) => {
                const path = paths[k] ?? []
                return path.slice(0, -1).map((a, i) => {
                  const b = path[i + 1] ?? a
                  const dir = (b - a + 5) % 5 === 1 ? 1 : -1
                  const last = i === path.length - 2
                  return (
                    <path
                      key={`${f.id}${String(i)}`}
                      d={arc(a, b, lane(dir, k))}
                      fill="none"
                      stroke={COLORS[k]}
                      strokeWidth="4"
                      markerEnd={last ? `url(#tip${String(k)})` : undefined}
                    />
                  )
                })
              })}
              <defs>
                {COLORS.map((c, k) => (
                  <marker
                    key={c}
                    id={`tip${String(k)}`}
                    viewBox="0 0 10 10"
                    refX="5"
                    refY="5"
                    markerWidth="3.4"
                    markerHeight="3.4"
                    orient="auto"
                  >
                    <path d="M0 0 10 5 0 10z" fill={c} />
                  </marker>
                ))}
              </defs>
              {NODES.map((n, i) => {
                const [x, y] = point(i, r)
                return (
                  <g key={n}>
                    <circle cx={x} cy={y} r={19} fill="var(--ink)" />
                    <text
                      x={x}
                      y={y + 6}
                      textAnchor="middle"
                      style={{ fill: 'var(--bg)', fontSize: 17 }}
                      className="strong"
                    >
                      {n}
                    </text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Segmented
          label="Cut a span"
          value={cut}
          options={[
            { value: -1, label: 'None' },
            ...NODES.map((n, i) => ({
              value: i,
              label: `${n}-${name((i + 1) % 5)}`,
            })),
          ]}
          onChange={setCut}
        />
        <Segmented
          label="After a cut"
          value={mode}
          options={[
            { value: 'wrap', label: 'Loop back at the cut' },
            { value: 'reroute', label: 'Reroute at the source' },
          ]}
          onChange={setMode}
        />
      </Controls>
      <div
        className="scroll-x"
        tabIndex={0}
        role="region"
        aria-label="Paths and fair rates"
      >
        <table className="num w-full border-collapse text-[1rem]">
          <thead>
            <tr className="text-left">
              {['Flow', 'Path', 'Fair rate'].map((h) => (
                <th
                  key={h}
                  className="border-b-2 border-ink py-1.5 pr-4 font-semibold"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FLOWS.map((f, k) => (
              <tr key={f.id}>
                <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
                  <span
                    aria-hidden
                    className="mr-2 inline-block size-3.5 rounded-[3px] align-[-2px]"
                    style={{ background: COLORS[k] }}
                  />
                  {name(f.from)} to {name(f.to)}
                </td>
                <td className="border-b border-line py-1.5 pr-4">
                  {(paths[k] ?? []).map(name).join('-')}
                </td>
                <td className="border-b border-line py-1.5 pr-4 font-semibold whitespace-nowrap">
                  {trim(rates.get(f.id) ?? 0)} Gbit/s
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[0.98rem] text-soft">
        Each ring carries 10 Gbit/s per span.
      </p>
    </Figure>
  )
}
