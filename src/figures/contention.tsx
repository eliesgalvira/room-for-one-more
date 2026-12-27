import { useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Legend, Readings } from '@/components/Figure.tsx'
import { Controls, Segmented, Slider } from '@/components/controls.tsx'
import { TextField } from '@/components/fields.tsx'
import { bianchi, slidingJain } from '@/domain/contention.ts'
import { inkOn } from '@/lib/color.ts'
import { fix, percent, trim } from '@/lib/format.ts'
import { linear } from '@/lib/scale.ts'

const STAGES = 3

export function SaturationFigure() {
  const [n, setN] = useState(10)
  const [w0, setW0] = useState(32)
  const [errors, setErrors] = useState(0)
  const counts = Array.from({ length: 49 }, (_, i) => i + 2)
  const run = (stations: number, rts: boolean) =>
    bianchi(stations, w0, STAGES, rts, errors)
  const curves = [
    { name: 'basic access', rts: false, color: 'var(--s2)' },
    { name: 'RTS/CTS', rts: true, color: 'var(--s1)' },
  ].map((c) => ({
    ...c,
    points: counts.map((k) => run(k, c.rts).throughput),
    now: run(n, c.rts),
  }))
  const floor =
    Math.floor(Math.min(...curves.flatMap((c) => c.points), 0.5) * 10 + 1e-9) /
    10
  return (
    <Figure
      title="Throughput when everyone always has a packet"
      note="Saturation model with 8184-bit packets at 1 Mbit/s and three doublings of the window."
    >
      <Canvas
        height={270}
        label={curves
          .map(
            (c) =>
              `${c.name} with ${String(n)} stations: ${fix(c.now.throughput)}`,
          )
          .join('. ')}
      >
        {(w) => {
          const x = linear([2, 50], [42, w - 10])
          const y = linear([floor, 0.9], [220, 12])
          return (
            <>
              {Array.from(
                { length: Math.round((0.9 - floor) * 10) + 1 },
                (_, i) => Math.round(floor * 10 + i) / 10,
              ).map((v) => (
                <g key={v}>
                  <line
                    x1={42}
                    x2={w - 10}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="var(--line)"
                  />
                  <text x={34} y={y(v) + 5} textAnchor="end" className="soft">
                    {v}
                  </text>
                </g>
              ))}
              <line x1={x(n)} x2={x(n)} y1={12} y2={220} stroke="var(--edge)" />
              {curves.map((c) => (
                <g key={c.name}>
                  <path
                    d={c.points
                      .map(
                        (v, i) =>
                          `${i === 0 ? 'M' : 'L'}${String(x(i + 2))} ${String(y(v))}`,
                      )
                      .join('')}
                    fill="none"
                    stroke={c.color}
                    strokeWidth="2.5"
                  />
                  <circle
                    cx={x(n)}
                    cy={y(c.now.throughput)}
                    r={6}
                    fill={c.color}
                    stroke="var(--panel)"
                    strokeWidth="2"
                  />
                </g>
              ))}
              {[2, 10, 20, 30, 40, 50].map((v) => (
                <text
                  key={v}
                  x={x(v)}
                  y={240}
                  textAnchor={v === 50 ? 'end' : 'middle'}
                  className="soft"
                >
                  {v}
                </text>
              ))}
              <text x={w - 10} y={262} textAnchor="end" className="soft">
                stations
              </text>
              <text x={0} y={262} className="soft">
                share of time carrying payload
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend items={curves.map((c) => ({ label: c.name, color: c.color }))} />
      <Controls>
        <Slider
          label="Stations"
          value={n}
          min={2}
          max={50}
          format={String}
          onChange={setN}
        />
        <Segmented
          label="Smallest contention window"
          value={w0}
          options={[8, 32, 128, 1024].map((v) => ({
            value: v,
            label: `${String(v)} slots`,
          }))}
          onChange={setW0}
        />
        <Slider
          label="Data frames spoiled by noise"
          value={errors}
          min={0}
          max={0.3}
          step={0.05}
          format={(v) => percent(v, 0)}
          onChange={setErrors}
        />
      </Controls>
      <Readings
        items={curves.flatMap((c) => [
          { label: `Throughput, ${c.name}`, value: fix(c.now.throughput, 3) },
          {
            label:
              errors > 0
                ? 'Time lost to collisions and noise'
                : 'Time lost to collisions',
            value: percent(c.now.collisionShare),
          },
        ])}
      />
    </Figure>
  )
}

const RUNS = {
  taking: { label: 'Taking turns', text: 'ABCABCABCABCABC' },
  random: { label: 'Random access', text: 'ABAACCBABBCACBB' },
  capture: { label: 'One host insists', text: 'AAAAABAACAAABAC' },
} as const

export function JainFigure() {
  const [text, setText] = useState<string>(RUNS.random.text)
  const [size, setSize] = useState(6)
  const [chosen, setChosen] = useState(1)
  const clean = text.toUpperCase().replace(/[^ABC]/g, '')
  const rows = slidingJain(clean, ['A', 'B', 'C'], size)
  const at = Math.min(chosen, rows.length)
  const row = rows[at - 1]
  const mean = rows.reduce((s, r) => s + r.index, 0) / Math.max(1, rows.length)
  const missing = `needs ${String(size)} packets`
  const colors = { A: 'var(--s1)', B: 'var(--s2)', C: 'var(--s4)' } as const
  const colorOf = (l: string) =>
    l === 'A' ? colors.A : l === 'B' ? colors.B : colors.C
  return (
    <Figure title="Fairness, one window at a time">
      <Canvas
        height={246}
        label={
          rows.length === 0
            ? `${String(clean.length)} packets are too few for a window of ${String(size)}.`
            : `Mean Jain index ${fix(mean)} over ${String(rows.length)} windows of ${String(size)}.`
        }
      >
        {(w) => {
          const count = Math.max(1, clean.length)
          const x = linear([0, count], [38, w - 4])
          const y = linear([0, 1], [240, 78])
          const cell = x(1) - x(0)
          return (
            <>
              {[...clean].map((l, i) => (
                <g key={i}>
                  <rect
                    x={x(i)}
                    y={4}
                    width={cell - 2}
                    height={28}
                    rx={3}
                    fill={colorOf(l)}
                  />
                  {cell > 13 ? (
                    <text
                      x={x(i) + cell / 2 - 1}
                      y={23}
                      textAnchor="middle"
                      className="strong"
                      style={{ fill: inkOn(colorOf(l)) }}
                    >
                      {l}
                    </text>
                  ) : null}
                </g>
              ))}
              {[0, 0.33, 1].map((v) => (
                <g key={v}>
                  <line
                    x1={38}
                    x2={w - 4}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="var(--line)"
                  />
                  <text x={30} y={y(v) + 5} textAnchor="end" className="soft">
                    {v}
                  </text>
                </g>
              ))}
              <path
                d={rows
                  .map(
                    (r, i) =>
                      `${i === 0 ? 'M' : 'L'}${String(x(i + size / 2))} ${String(y(r.index))}`,
                  )
                  .join('')}
                fill="none"
                stroke="var(--ink)"
                strokeWidth="2"
              />
              {rows.map((r, i) => (
                <circle
                  key={i}
                  cx={x(i + size / 2)}
                  cy={y(r.index)}
                  r={i === at - 1 ? 8 : 5}
                  fill={i === at - 1 ? 'var(--brand)' : 'var(--ink)'}
                  stroke={i === at - 1 ? 'var(--ink)' : 'var(--panel)'}
                  strokeWidth="2"
                />
              ))}
              {row === undefined ? null : (
                <path
                  d={`M${String(x(at - 1) + 1)} 36v5H${String(x(at - 1 + size) - 3)}v-5`}
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth="2"
                />
              )}
              <text x={38} y={62} className="soft">
                Jain index, centred on the window
              </text>
            </>
          )
        }}
      </Canvas>
      <div className="flex flex-wrap gap-1.5">
        <Segmented
          label="Who transmitted"
          value={text}
          options={Object.values(RUNS).map((r) => ({
            value: r.text,
            label: r.label,
          }))}
          onChange={setText}
        />
      </div>
      <Controls>
        <TextField
          label="Or type an order with A, B and C"
          value={text}
          onChange={(v) => {
            setText(v.slice(0, 40))
          }}
        />
        <Slider
          label="Window"
          value={size}
          min={3}
          max={12}
          format={(v) => `${String(v)} packets, ${trim(v / 3)} per host`}
          onChange={setSize}
        />
        {rows.length < 2 ? null : (
          <Slider
            label="Look at window"
            value={at}
            min={1}
            max={rows.length}
            format={(v) => `${String(v)} of ${String(rows.length)}`}
            onChange={setChosen}
          />
        )}
      </Controls>
      <Readings
        items={[
          {
            label:
              row === undefined
                ? 'This window'
                : `${row.window} has ${row.counts.join(', ')}`,
            value: row === undefined ? missing : fix(row.index, 3),
          },
          {
            label: 'Mean index',
            value: row === undefined ? missing : fix(mean, 3),
          },
          {
            label: 'Worst window',
            value:
              row === undefined
                ? missing
                : fix(Math.min(...rows.map((r) => r.index)), 3),
          },
          { label: 'Lowest possible', value: '0.333' },
        ]}
      />
    </Figure>
  )
}

/** Two stations and an access point on a line. */
export function HiddenFigure() {
  const [far, setFar] = useState(70)
  const [rts, setRts] = useState(false)
  const range = 80
  const apart = 50 + far
  const hidden = apart > range
  return (
    <Figure
      title="Everyone hears the access point"
      note="Each circle is the 80 m a station can be heard. Station A sits 50 m to the left of the access point."
    >
      <Canvas
        height={(w) => 160 * Math.min(w / 290, 1.7) + 8}
        label={`Stations are ${String(apart)} metres apart and ${hidden ? 'cannot' : 'can'} hear each other.`}
      >
        {(w) => {
          const metre = Math.min(w / 290, 1.7)
          const x = (m: number) => w / 2 + (m - 10) * metre
          const r = range * metre
          const cy = r + 4
          const nodes = [
            { name: 'A', at: -50, color: 'var(--s1)' },
            { name: 'B', at: far, color: 'var(--s2)' },
          ]
          return (
            <>
              {nodes.map((n) => (
                <circle
                  key={n.name}
                  cx={x(n.at)}
                  cy={cy}
                  r={r}
                  fill={n.color}
                  fillOpacity="0.12"
                  stroke={n.color}
                  strokeWidth="2"
                />
              ))}
              <rect
                x={x(0) - 16}
                y={cy - 14}
                width={32}
                height={28}
                rx={5}
                fill="var(--ink)"
              />
              <text
                x={x(0)}
                y={cy + 5}
                textAnchor="middle"
                className="strong"
                style={{ fill: 'var(--bg)' }}
              >
                AP
              </text>
              {nodes.map((n) => (
                <g key={n.name}>
                  <circle cx={x(n.at)} cy={cy} r={14} fill={n.color} />
                  <text
                    x={x(n.at)}
                    y={cy + 5}
                    textAnchor="middle"
                    className="strong"
                    style={{ fill: inkOn(n.color) }}
                  >
                    {n.name}
                  </text>
                </g>
              ))}
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label="Station B from the access point"
          value={far}
          min={20}
          max={75}
          format={(v) => `${String(v)} m`}
          onChange={setFar}
        />
        <Segmented
          label="RTS/CTS"
          value={rts ? 'on' : 'off'}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'on', label: 'On' },
          ]}
          onChange={(v) => {
            setRts(v === 'on')
          }}
        />
      </Controls>
      <Readings
        items={[
          {
            label: 'A and B are',
            value: `${String(apart)} m apart`,
          },
          {
            label: 'B learns that A is sending from',
            value: !hidden ? 'the signal of A' : rts ? 'the CTS' : 'nothing',
            tone: hidden && !rts ? 'bad' : 'ok',
          },
          {
            label: 'A clash can destroy',
            value: rts ? 'one RTS' : 'a whole data frame',
          },
        ]}
      />
    </Figure>
  )
}

export function ChannelFigure() {
  const [other, setOther] = useState(3)
  const channels = Array.from({ length: 13 }, (_, i) => i + 1)
  const overlap = Math.max(0, 22 - Math.abs(other - 1) * 5)
  return (
    <Figure title="Thirteen numbers, three channels">
      <Canvas
        height={176}
        label={`Channel 1 and channel ${String(other)} overlap by ${String(overlap)} megahertz.`}
      >
        {(w) => {
          const x = linear([2399, 2485], [6, w - 6])
          const centre = (c: number) => 2407 + 5 * c
          const hump = (c: number) => {
            const l = x(centre(c) - 11)
            const r = x(centre(c) + 11)
            return `M${String(l)} 140C${String(l + (r - l) * 0.12)} 20 ${String(r - (r - l) * 0.12)} 20 ${String(r)} 140Z`
          }
          return (
            <>
              {[1, 6, 11].map((c) => (
                <path key={c} d={hump(c)} fill="none" stroke="var(--line)" />
              ))}
              <path
                d={hump(1)}
                fill="var(--s1)"
                fillOpacity="0.3"
                stroke="var(--s1)"
                strokeWidth="2"
              />
              <path
                d={hump(other)}
                fill="var(--s2)"
                fillOpacity="0.3"
                stroke="var(--s2)"
                strokeWidth="2"
              />
              <line x1={0} x2={w} y1={140} y2={140} stroke="var(--edge)" />
              {channels.map((c) => (
                <text
                  key={c}
                  x={x(centre(c))}
                  y={160}
                  textAnchor="middle"
                  className={c === 1 || c === other ? 'strong' : 'soft'}
                >
                  {c}
                </text>
              ))}
            </>
          )
        }}
      </Canvas>
      <Slider
        label="Channel of the second access point"
        value={other}
        min={1}
        max={13}
        format={String}
        onChange={setOther}
      />
      <Readings
        items={[
          { label: 'Centres apart', value: `${String((other - 1) * 5)} MHz` },
          {
            label: 'Shared spectrum',
            value: `${String(overlap)} of 22 MHz`,
            tone: overlap === 0 ? 'ok' : 'bad',
          },
        ]}
      />
    </Figure>
  )
}

const HOPS = {
  up: {
    label: 'Station to AP',
    bits: '1, 0',
    rows: [
      ['Address 1, receiver', 'BSSID of the AP'],
      ['Address 2, transmitter', 'station A'],
      ['Address 3, final destination', 'station B'],
    ],
  },
  down: {
    label: 'AP to station',
    bits: '0, 1',
    rows: [
      ['Address 1, receiver', 'station B'],
      ['Address 2, transmitter', 'BSSID of the AP'],
      ['Address 3, original source', 'station A'],
    ],
  },
  direct: {
    label: 'Ad hoc',
    bits: '0, 0',
    rows: [
      ['Address 1, receiver', 'station B'],
      ['Address 2, transmitter', 'station A'],
      ['Address 3', 'BSSID of the cell'],
    ],
  },
} as const

export function AddressFigure() {
  const [hop, setHop] = useState<keyof typeof HOPS>('up')
  const { bits, rows } = HOPS[hop]
  return (
    <Figure title="A sends to B">
      <Segmented
        label="Hop on the air"
        value={hop}
        options={[
          { value: 'up', label: HOPS.up.label },
          { value: 'down', label: HOPS.down.label },
          { value: 'direct', label: HOPS.direct.label },
        ]}
        onChange={setHop}
      />
      <dl aria-live="polite" className="grid gap-1.5 sm:grid-cols-4">
        <div className="rounded-md bg-brand px-3 py-2.5 text-[#14181d]">
          <dt className="text-[0.95rem]">To DS, From DS</dt>
          <dd className="num text-[1.15rem] font-semibold">{bits}</dd>
        </div>
        {rows.map(([name, value]) => (
          <div
            key={name}
            className="rounded-md border border-edge bg-raised px-3 py-2.5"
          >
            <dt className="text-[0.95rem] text-soft">{name}</dt>
            <dd className="text-[1.15rem] leading-tight font-semibold">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Figure>
  )
}
