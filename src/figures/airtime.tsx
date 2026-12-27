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
import { NumberField } from '@/components/fields.tsx'
import { simulateDcf } from '@/domain/dcf.ts'
import {
  TIMING,
  amsduCount,
  amsduExchange,
  exchange,
  preambleUs,
  throughput,
  totalUs,
  txopExchange,
  txopFrames,
} from '@/domain/wifi.ts'
import type { Exchange, Phy, Piece } from '@/domain/wifi.ts'
import { inkOn } from '@/lib/color.ts'
import { fix, percent, trim } from '@/lib/format.ts'
import { linear, ticks } from '@/lib/scale.ts'

const COLOR: Readonly<Record<Piece['kind'], string>> = {
  DIFS: 'var(--edge)',
  SIFS: 'var(--edge)',
  backoff: 'var(--line)',
  RTS: 'var(--s3)',
  CTS: 'var(--s3)',
  DATA: 'var(--s1)',
  ACK: 'var(--s4)',
}

const LEGEND = [
  { label: 'data frame', color: COLOR.DATA },
  { label: 'ACK', color: COLOR.ACK },
  { label: 'RTS and CTS', color: COLOR.RTS },
  { label: 'DIFS and SIFS', color: COLOR.DIFS },
  { label: 'mean backoff', color: COLOR.backoff },
]

/** Pieces laid end to end on one time scale. */
function Strip({
  pieces,
  x,
  y,
  height,
}: {
  readonly pieces: ReadonlyArray<Piece>
  readonly x: (us: number) => number
  readonly y: number
  readonly height: number
}) {
  let at = 0
  return pieces.map((p, i) => {
    const from = at
    at += p.us
    const width = x(at) - x(from)
    const quiet = p.kind === 'DIFS' || p.kind === 'SIFS' || p.kind === 'backoff'
    const inset = quiet ? height * 0.3 : 0
    return (
      <g key={i}>
        <rect
          x={x(from)}
          y={y + inset}
          width={Math.max(0.75, width - 1)}
          height={height - 2 * inset}
          rx={quiet ? 0 : 2}
          fill={COLOR[p.kind]}
        />
        {width > 44 && !quiet ? (
          <text
            x={x(from) + width / 2}
            y={y + height / 2 + 5}
            textAnchor="middle"
            className="strong"
            style={{ fill: inkOn(COLOR[p.kind]) }}
          >
            {p.kind}
          </text>
        ) : null}
      </g>
    )
  })
}

const STATIONS: ReadonlyArray<{ readonly value: string; readonly phy: Phy }> = [
  { value: '802.11g, 54', phy: { kind: 'ofdm-g', mbps: 54 } },
  { value: '802.11g, 24', phy: { kind: 'ofdm-g', mbps: 24 } },
  { value: '802.11g, 6', phy: { kind: 'ofdm-g', mbps: 6 } },
  { value: '802.11b, 11', phy: { kind: 'dsss-short', mbps: 11 } },
  { value: '802.11b, 2', phy: { kind: 'dsss-short', mbps: 2 } },
]

function exchangeFor(
  phy: Phy,
  payload: number,
  mixed: boolean,
  rts: boolean,
): Exchange {
  const old = mixed || phy.kind === 'dsss-short'
  return {
    payload,
    data: phy,
    ack: phy,
    control: old
      ? { kind: 'dsss-short', mbps: 2 }
      : { kind: 'ofdm-g', mbps: 6 },
    timing: old ? TIMING['11b'] : TIMING['11g'],
    rts,
  }
}

export function ExchangeFigure() {
  const [station, setStation] = useState('802.11g, 54')
  const [payload, setPayload] = useState(1500)
  const [mixed, setMixed] = useState(false)
  const [rts, setRts] = useState(false)
  const phy = STATIONS.find((s) => s.value === station)?.phy ?? {
    kind: 'ofdm-g',
    mbps: 54,
  }
  const pieces = exchange(exchangeFor(phy, payload, mixed, rts))
  const total = totalUs(pieces)
  const ideal = (payload * 8) / phy.mbps
  const sum = (...kinds: ReadonlyArray<Piece['kind']>) =>
    totalUs(pieces.filter((p) => kinds.includes(p.kind)))
  return (
    <Figure title="One packet, everything it costs">
      <Canvas
        height={132}
        label={`Exchange lasts ${fix(total, 1)} microseconds.`}
      >
        {(w) => {
          const x = linear([0, total], [0, w])
          return (
            <>
              <text x={0} y={14}>
                On the air
              </text>
              <Strip pieces={pieces} x={x} y={22} height={40} />
              <text x={0} y={90}>
                The payload alone at {phy.mbps} Mbit/s
              </text>
              <rect
                x={0}
                y={98}
                width={x(ideal)}
                height={22}
                rx={2}
                fill="var(--s1)"
                opacity="0.45"
                className="ease"
              />
            </>
          )
        }}
      </Canvas>
      <Legend items={LEGEND} />
      <Controls>
        <Segmented
          label="Station, Mbit/s"
          value={station}
          options={STATIONS.map((s) => ({ value: s.value, label: s.value }))}
          onChange={setStation}
        />
        <Slider
          label="IP packet"
          value={payload}
          min={60}
          max={1500}
          step={20}
          format={(v) => `${String(v)} bytes`}
          onChange={setPayload}
        />
        <Segmented
          label="An 802.11b station in the cell"
          value={mixed ? 'yes' : 'no'}
          options={[
            { value: 'no', label: 'No' },
            { value: 'yes', label: 'Yes' },
          ]}
          onChange={(v) => {
            setMixed(v === 'yes')
          }}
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
            label: 'DIFS + backoff',
            value: `${fix(sum('DIFS', 'backoff'), 1)} µs`,
          },
          ...(rts
            ? [
                {
                  label: 'RTS and CTS',
                  value: `${fix(sum('RTS', 'CTS'), 1)} µs`,
                },
              ]
            : []),
          {
            label: 'Data frame',
            value: `${fix(sum('DATA'), 1)} µs`,
          },
          {
            label: 'Its preamble',
            value: `${String(preambleUs(phy.kind))} µs`,
          },
          { label: 'ACK', value: `${fix(sum('ACK'), 1)} µs` },
          { label: 'Whole exchange', value: `${fix(total, 1)} µs` },
          {
            label: 'Throughput',
            value: `${fix(throughput(payload, total))} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

/** Equal turns, unequal time. */
export function MixedFigure() {
  const [slow, setSlow] = useState(2)
  const [txop, setTxop] = useState(false)
  const payload = 1200
  const fast = exchangeFor({ kind: 'ofdm-g', mbps: 24 }, payload, true, false)
  const old = exchangeFor(
    { kind: 'dsss-short', mbps: slow },
    payload,
    true,
    false,
  )
  const limit = 6000
  const frames = txop
    ? { fast: txopFrames(fast, limit), slow: txopFrames(old, limit) }
    : { fast: 1, slow: 1 }
  const a = txopExchange(fast, frames.fast)
  const b = txopExchange(old, frames.slow)
  const ta = totalUs(a)
  const tb = totalUs(b)
  const cycle = ta + tb
  // Once the old station leaves, so do its long slots and DIFS.
  const pure = exchangeFor({ kind: 'ofdm-g', mbps: 24 }, payload, false, false)
  const alone = txop ? txopFrames(pure, limit) : 1
  return (
    <Figure
      title="A fast and a slow station take turns"
      note="Both always have 1200-byte packets to send. The fast one is 802.11g at 24 Mbit/s."
    >
      <Canvas
        height={118}
        label={`One cycle lasts ${fix(cycle, 0)} microseconds, ${percent(ta / cycle, 0)} for the fast station.`}
      >
        {(w) => {
          const x = linear([0, cycle], [0, w])
          return (
            <>
              <rect
                x={0}
                y={26}
                width={x(ta) - 2}
                height={46}
                fill="var(--s3)"
                rx={3}
                className="ease"
              />
              <rect
                x={x(ta)}
                y={26}
                width={w - x(ta)}
                height={46}
                fill="var(--s2)"
                rx={3}
                className="ease"
              />
              <text x={0} y={16}>
                fast, {fix(ta, 0)} µs
              </text>
              <text x={w} y={16} textAnchor="end">
                slow, {fix(tb, 0)} µs
              </text>
              {x(ta) > 60 ? (
                <text
                  x={x(ta) / 2}
                  y={54}
                  textAnchor="middle"
                  className="strong"
                  style={{ fill: inkOn('var(--s3)') }}
                >
                  {percent(ta / cycle, 0)}
                </text>
              ) : null}
              <text
                x={(x(ta) + w) / 2}
                y={54}
                textAnchor="middle"
                className="strong"
                style={{ fill: inkOn('var(--s2)') }}
              >
                {percent(tb / cycle, 0)}
              </text>
              <text x={0} y={98} className="soft">
                {frames.fast} {frames.fast === 1 ? 'packet' : 'packets'}
              </text>
              <text x={w} y={98} textAnchor="end" className="soft">
                {frames.slow} {frames.slow === 1 ? 'packet' : 'packets'}
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Segmented
          label="Rate of the slow 802.11b station"
          value={slow}
          options={[2, 5.5, 11].map((v) => ({
            value: v,
            label: `${String(v)} Mbit/s`,
          }))}
          onChange={setSlow}
        />
        <Segmented
          label="Each turn is worth"
          value={txop ? 'time' : 'packet'}
          options={[
            { value: 'packet', label: 'One packet' },
            { value: 'time', label: '6 ms of air (TXOP)' },
          ]}
          onChange={(v) => {
            setTxop(v === 'time')
          }}
        />
      </Controls>
      <Readings
        items={[
          {
            label: 'Fast station gets',
            value: `${fix(throughput(payload * frames.fast, cycle))} Mbit/s`,
          },
          {
            label: 'Slow station gets',
            value: `${fix(throughput(payload * frames.slow, cycle))} Mbit/s`,
          },
          {
            label: 'Fast station with the cell to itself',
            value: `${fix(throughput(payload * alone, totalUs(txopExchange(pure, alone))))} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

/** The same preamble paid once, once per frame, or once per batch. */
export function AggregationFigure() {
  const [payload, setPayload] = useState(400)
  const x = exchangeFor({ kind: 'ofdm-g', mbps: 54 }, payload, false, false)
  const limit = 3000
  const burst = txopFrames(x, limit)
  const batch = amsduCount(payload)
  const rows = [
    { name: 'One frame per turn', count: 1, pieces: exchange(x) },
    {
      name: `TXOP of 3 ms, ${String(burst)} frames`,
      count: burst,
      pieces: txopExchange(x, burst),
    },
    {
      name: `A-MSDU, ${String(batch)} packets in one frame`,
      count: batch,
      pieces: amsduExchange(x, batch),
    },
  ].map((r) => {
    const us = totalUs(r.pieces)
    return { ...r, us, mbps: throughput(payload * r.count, us) }
  })
  const longest = Math.max(...rows.map((r) => r.us))
  return (
    <Figure title="Pay the overhead once">
      <Canvas
        height={222}
        label={rows
          .map((r) => `${r.name}: ${fix(r.mbps, 1)} Mbit/s`)
          .join('. ')}
      >
        {(w) => {
          const scale = linear([0, longest], [0, w])
          return rows.map((r, i) => (
            <g key={i}>
              <text x={0} y={i * 74 + 15}>
                {r.name}
              </text>
              <Strip pieces={r.pieces} x={scale} y={i * 74 + 24} height={32} />
            </g>
          ))
        }}
      </Canvas>
      <Legend items={LEGEND.filter((l) => l.label !== 'RTS and CTS')} />
      <Slider
        label="IP packet, 802.11g at 54 Mbit/s"
        value={payload}
        min={60}
        max={1500}
        step={20}
        format={(v) => `${String(v)} bytes`}
        onChange={setPayload}
      />
      <Readings
        items={[
          { label: 'One frame', value: `${fix(rows[0]?.mbps ?? 0, 1)} Mbit/s` },
          { label: 'TXOP', value: `${fix(rows[1]?.mbps ?? 0, 1)} Mbit/s` },
          { label: 'A-MSDU', value: `${fix(rows[2]?.mbps ?? 0, 1)} Mbit/s` },
        ]}
      />
    </Figure>
  )
}

interface Setup {
  readonly arrival: number
  readonly first: number
  readonly second: number
}

const DIFS = 40
const SIFS = 10
const DATA = 200
const ACK = 40

const COLLISION: ReadonlyArray<Setup> = [
  { arrival: 0, first: 60, second: 60 },
  { arrival: 120, first: 80, second: 20 },
  { arrival: 260, first: 80, second: 100 },
]

/** Contention drawn station by station. */
export function DcfFigure() {
  const [setup, setSetup] = useState(COLLISION)
  const [shown, setShown] = useState(1)
  const names = ['Station 1', 'Station 2', 'Station 3']
  const run = simulateDcf(
    setup.map((s, i) => ({
      id: names[i] ?? '',
      arrivals: [s.arrival],
      backoffs: [s.first, s.second, 180 + i * 60, 400 + i * 60],
    })),
    { difs: DIFS, sifs: SIFS, data: DATA, ack: ACK },
  )
  const visible = run.busy.slice(0, shown)
  const last = visible.at(-1)
  const story =
    last === undefined
      ? ''
      : last.kind === 'collision'
        ? `At ${trim(last.from)} µs ${last.stations.join(' and ')} reach zero together. The frames collide, no ACK comes, and each draws a new backoff.`
        : `${last.stations[0] ?? ''} sends at ${trim(last.from)} µs and has its ACK by ${trim(last.to)} µs.${
            last.frozen.length === 0
              ? ''
              : ` ${last.frozen.map((f) => `${f.id} holds ${trim(f.left)} µs`).join(', ')}.`
          }`
  return (
    <Figure
      title="Count down, freeze, collide"
      note={`DIFS ${String(DIFS)}, SIFS ${String(SIFS)}, data ${String(DATA)} and ACK ${String(ACK)} µs.`}
    >
      <Canvas height={232} label={story}>
        {(w) => {
          const x = linear([0, run.end], [w < 520 ? 24 : 84, w - 6])
          return (
            <>
              {ticks(run.end, w < 520 ? 4 : 7).map((t) => (
                <g key={t}>
                  <line
                    x1={x(t)}
                    x2={x(t)}
                    y1={4}
                    y2={190}
                    stroke="var(--line)"
                  />
                  <text x={x(t)} y={208} textAnchor="middle" className="soft">
                    {t}
                  </text>
                </g>
              ))}
              <text x={w - 6} y={226} textAnchor="end" className="soft">
                µs
              </text>
              {names.map((n, i) => {
                const y = 16 + i * 62
                return (
                  <g key={n}>
                    <text x={0} y={y + 27}>
                      {w < 520 ? i + 1 : n}
                    </text>
                    <line
                      x1={x(0)}
                      x2={w - 6}
                      y1={y + 36}
                      y2={y + 36}
                      stroke="var(--edge)"
                    />
                    {visible.map((b, k) => {
                      const idle = visible[k - 1]?.to ?? 0
                      const arrival = setup[i]?.arrival ?? 0
                      const sends = b.stations.includes(n)
                      const waits = b.frozen.some((f) => f.id === n)
                      const start = Math.max(idle, arrival) + DIFS
                      return (
                        <g key={b.from}>
                          {(sends || waits) && b.from > start ? (
                            <rect
                              x={x(start)}
                              y={y + 24}
                              width={x(b.from) - x(start)}
                              height={12}
                              fill="var(--edge)"
                              opacity="0.55"
                            />
                          ) : null}
                          {sends ? (
                            <>
                              <rect
                                x={x(b.from)}
                                y={y + 6}
                                width={x(b.from + DATA) - x(b.from)}
                                height={30}
                                rx={2}
                                fill={
                                  b.kind === 'collision'
                                    ? 'var(--bad)'
                                    : 'var(--s1)'
                                }
                              />
                              {b.kind === 'success' ? (
                                <rect
                                  x={x(b.to - ACK)}
                                  y={y + 6}
                                  width={x(b.to) - x(b.to - ACK)}
                                  height={30}
                                  rx={2}
                                  fill="var(--s4)"
                                />
                              ) : null}
                            </>
                          ) : null}
                        </g>
                      )
                    })}
                    <path
                      d="M-5 0H5L0 8Z"
                      transform={`translate(${String(x(setup[i]?.arrival ?? 0))} ${String(y - 6)})`}
                      fill="var(--ink)"
                    />
                  </g>
                )
              })}
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          { label: 'data', color: 'var(--s1)' },
          { label: 'ACK', color: 'var(--s4)' },
          { label: 'collision', color: 'var(--bad)' },
          { label: 'counting down', color: 'var(--edge)' },
          { label: 'packet arrives (triangle)', color: 'var(--ink)' },
        ]}
      />
      <p aria-live="polite">{story}</p>
      <Actions>
        <Button
          primary
          onClick={() => {
            setShown(shown >= run.busy.length ? 1 : shown + 1)
          }}
        >
          {shown >= run.busy.length ? 'Replay' : 'Next transmission'}
        </Button>
        <Button
          onClick={() => {
            setSetup(COLLISION)
            setShown(1)
          }}
        >
          Reset the numbers
        </Button>
      </Actions>
      <div className="grid gap-4 sm:grid-cols-3">
        {setup.map((s, i) => {
          const change = (patch: Partial<Setup>) => {
            setSetup(setup.map((o, k) => (k === i ? { ...o, ...patch } : o)))
          }
          return (
            <fieldset key={names[i]} className="space-y-2">
              <legend className="font-semibold">{names[i]}</legend>
              <NumberField
                label="Packet arrives at"
                unit="µs"
                max={2000}
                value={s.arrival}
                onChange={(arrival) => {
                  change({ arrival })
                }}
              />
              <NumberField
                label="First backoff"
                unit="µs"
                max={2000}
                value={s.first}
                onChange={(first) => {
                  change({ first })
                }}
              />
              <NumberField
                label="Second backoff"
                unit="µs"
                max={2000}
                value={s.second}
                onChange={(second) => {
                  change({ second })
                }}
              />
            </fieldset>
          )
        })}
      </div>
    </Figure>
  )
}
