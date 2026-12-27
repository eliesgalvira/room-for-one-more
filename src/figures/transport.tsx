import { useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Legend, Readings } from '@/components/Figure.tsx'
import { Controls, Segmented, Slider } from '@/components/controls.tsx'
import {
  cumulativeAcks,
  renoTrace,
  serialisationMs,
  windowToFill,
  windowUtilisation,
} from '@/domain/transport.ts'
import type { LossKind } from '@/domain/transport.ts'
import { inkOn } from '@/lib/color.ts'
import { fix, list, percent } from '@/lib/format.ts'
import { linear } from '@/lib/scale.ts'

/** Segments crossing, acknowledgements returning, silence in between. */
export function WindowTimeFigure() {
  const [window, setWindow] = useState(1)
  const [rtt, setRtt] = useState(10)
  const path = { mbps: 10, rttMs: rtt, segmentBytes: 1250 }
  const one = serialisationMs(path)
  const cycle = rtt + one
  const span = Math.max(2 * cycle, 14)
  const sent = Array.from({ length: Math.ceil(span / cycle) }, (_, k) => k)
    .flatMap((k) =>
      Array.from(
        { length: Math.min(window, Math.ceil(cycle / one)) },
        (_, i) => k * cycle + i * one,
      ),
    )
    .filter((t) => t + one <= span + 1e-9)
  const use = windowUtilisation(path, window)
  return (
    <Figure
      title="The pipe is empty while you wait"
      note="Segments of 1250 bytes at 10 Mbit/s take 1 ms each. Time runs down the page."
    >
      <Canvas
        height={330}
        label={`Window of ${String(window)}: the link is busy ${percent(use, 0)} of the time.`}
      >
        {(w) => {
          const xl = 56
          const xr = w - 56
          const y = linear([0, span], [28, 322])
          return (
            <>
              <text x={xl} y={15} textAnchor="middle" className="strong">
                Sender
              </text>
              <text x={xr} y={15} textAnchor="middle" className="strong">
                Receiver
              </text>
              <clipPath id="time-window">
                <rect x={0} y={24} width={w} height={302} />
              </clipPath>
              <g clipPath="url(#time-window)">
                {sent.map((t) => (
                  <g key={t}>
                    <path
                      d={`M${String(xl)} ${String(y(t))}L${String(xr)} ${String(y(t + rtt / 2))}V${String(y(t + rtt / 2 + one) - 1.5)}L${String(xl)} ${String(y(t + one) - 1.5)}Z`}
                      fill="var(--s1)"
                      opacity="0.85"
                    />
                    <path
                      d={`M${String(xr)} ${String(y(t + rtt / 2 + one))}L${String(xl)} ${String(y(t + rtt + one))}`}
                      stroke="var(--s4)"
                      strokeWidth="2"
                    />
                  </g>
                ))}
              </g>
              {[xl, xr].map((x) => (
                <line
                  key={x}
                  x1={x}
                  x2={x}
                  y1={24}
                  y2={326}
                  stroke="var(--ink)"
                  strokeWidth="2"
                />
              ))}
              {[0, 1, 2]
                .map((k) => k * cycle)
                .filter((t) => t <= span)
                .map((t) => (
                  <text
                    key={t}
                    x={xl - 8}
                    y={Math.min(322, y(t) + 5)}
                    textAnchor="end"
                    className="soft"
                  >
                    {fix(t, 0)}
                  </text>
                ))}
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          { label: 'segment', color: 'var(--s1)' },
          { label: 'ACK', color: 'var(--s4)' },
        ]}
      />
      <Controls>
        <Slider
          label="Window"
          value={window}
          min={1}
          max={21}
          format={(v) => `${String(v)} ${v === 1 ? 'segment' : 'segments'}`}
          onChange={setWindow}
        />
        <Slider
          label="Propagation there and back"
          value={rtt}
          min={2}
          max={20}
          format={(v) => `${String(v)} ms`}
          onChange={setRtt}
        />
      </Controls>
      <Readings
        items={[
          { label: 'Link busy', value: percent(use, 0) },
          { label: 'Throughput', value: `${fix(use * 10, 2)} Mbit/s` },
          {
            label: 'Window that fills the link',
            value: `${String(windowToFill(path))} segments`,
          },
        ]}
      />
    </Figure>
  )
}

/** What the receiver says when one segment goes missing. */
export function AckFigure() {
  const [lost, setLost] = useState(3)
  const total = 8
  const arrivals = [
    ...Array.from({ length: total }, (_, i) => i + 1).filter((s) => s !== lost),
    lost,
  ]
  const acks = cumulativeAcks(arrivals)
  const duplicates = acks.filter((a, i) => i > 0 && a === acks[i - 1]).length
  return (
    <Figure title="The receiver keeps asking for the hole">
      <Canvas
        height={138}
        label={`Segment ${String(lost)} is lost. ACK numbers are ${acks.join(', ')}.`}
      >
        {(w) => {
          const left = w < 520 ? 0 : 92
          const top = w < 520 ? 20 : 0
          const cell = (w - left) / total
          return (
            <>
              <text x={0} y={w < 520 ? 14 : 32}>
                Arrives
              </text>
              <text x={0} y={w < 520 ? 84 : 98}>
                ACK says
              </text>
              {arrivals.map((s, i) => {
                const resent = i === total - 1
                const repeat = i > 0 && acks[i] === acks[i - 1]
                return (
                  <g key={i}>
                    <rect
                      x={left + i * cell}
                      y={top + 6}
                      width={cell - 5}
                      height={38}
                      rx={4}
                      fill={resent ? 'var(--s2)' : 'var(--s1)'}
                    />
                    <text
                      x={left + i * cell + (cell - 5) / 2}
                      y={top + 30}
                      textAnchor="middle"
                      className="strong"
                      style={{
                        fill: inkOn(resent ? 'var(--s2)' : 'var(--s1)'),
                      }}
                    >
                      {s}
                    </text>
                    <rect
                      x={left + i * cell}
                      y={top + 72}
                      width={cell - 5}
                      height={38}
                      rx={4}
                      fill="var(--raised)"
                      stroke={repeat ? 'var(--bad)' : 'var(--edge)'}
                      strokeWidth={repeat ? 2.5 : 1}
                    />
                    <text
                      x={left + i * cell + (cell - 5) / 2}
                      y={top + 96}
                      textAnchor="middle"
                      className="strong"
                    >
                      {acks[i]}
                    </text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          { label: 'segment', color: 'var(--s1)' },
          { label: 'sent again', color: 'var(--s2)' },
          { label: 'duplicate ACK (outlined)', color: 'var(--bad)' },
        ]}
      />
      <Slider
        label="Lost segment"
        value={lost}
        min={1}
        max={7}
        format={String}
        onChange={setLost}
      />
      <Readings
        items={[
          { label: 'Duplicate ACKs', value: String(duplicates) },
          {
            label: 'The sender learns by',
            value: duplicates >= 3 ? 'fast retransmit' : 'timeout',
          },
        ]}
      />
    </Figure>
  )
}

/** Tap a round to lose a segment in it. */
export function CwndFigure() {
  const [kind, setKind] = useState<LossKind>('duplicate ACKs')
  const [losses, setLosses] = useState<ReadonlyMap<number, LossKind>>(
    new Map([[8, 'duplicate ACKs']]),
  )
  const [rwnd, setRwnd] = useState(24)
  const rounds = 20
  // One round more than drawn, to know the state the last one leaves.
  const states = renoTrace(rounds + 1, 16, losses)
  const trace = states.slice(0, rounds)
  const top = Math.max(28, ...trace.map((p) => p.cwnd + 2))
  const limited = trace.filter((p) => p.cwnd > rwnd).map((p) => p.round)
  return (
    <Figure
      title="Probe, lose, back off"
      note="Reno, one bar per round trip, first threshold 16 segments. Press a bar to add or remove a loss."
    >
      <Canvas
        height={270}
        label={`Congestion window per round: ${trace.map((p) => String(p.cwnd)).join(', ')}.`}
      >
        {(w) => {
          const x = linear([0, rounds], [34, w])
          const y = linear([0, top], [224, 12])
          const cell = x(1) - x(0)
          return (
            <>
              {[0, 8, 16, 24].map((v) => (
                <g key={v}>
                  <line
                    x1={34}
                    x2={w}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="var(--line)"
                  />
                  <text x={26} y={y(v) + 5} textAnchor="end" className="soft">
                    {v}
                  </text>
                </g>
              ))}
              {trace.map((p, i) => (
                <g
                  key={p.round}
                  onClick={() => {
                    const next = new Map(losses)
                    if (!next.delete(p.round)) {
                      next.set(p.round, kind)
                    }
                    setLosses(next)
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={x(i)}
                    y={12}
                    width={cell}
                    height={212}
                    fill="transparent"
                  />
                  <rect
                    x={x(i) + 1}
                    width={cell - 2}
                    y={y(Math.min(p.cwnd, rwnd))}
                    height={y(0) - y(Math.min(p.cwnd, rwnd))}
                    rx={3}
                    fill={p.phase === 'slow start' ? 'var(--s3)' : 'var(--s1)'}
                    className="ease"
                  />
                  {p.cwnd > rwnd ? (
                    <rect
                      x={x(i) + 2}
                      width={cell - 4}
                      y={y(p.cwnd)}
                      height={y(rwnd) - y(p.cwnd)}
                      fill="none"
                      stroke="var(--edge)"
                      strokeDasharray="3 3"
                    />
                  ) : null}
                  {p.loss === undefined ? null : (
                    <path
                      d="M-5-5 5 5M5-5-5 5"
                      transform={`translate(${String(x(i) + cell / 2)} ${String(y(p.cwnd) - 11)})`}
                      stroke="var(--bad)"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  )}
                  <path
                    d={`M${String(x(i))} ${String(y(p.ssthresh))}H${String(x(i + 1))}`}
                    stroke="var(--ink)"
                    strokeWidth="2"
                  />
                  {p.round % (w < 520 ? 4 : 2) === 0 ? (
                    <text
                      x={i === trace.length - 1 ? x(i + 1) : x(i) + cell / 2}
                      y={243}
                      textAnchor={i === trace.length - 1 ? 'end' : 'middle'}
                      className="soft"
                    >
                      {p.round}
                    </text>
                  ) : null}
                </g>
              ))}
              <line
                x1={34}
                x2={w}
                y1={y(rwnd)}
                y2={y(rwnd)}
                stroke="var(--s2)"
                strokeWidth="2.5"
              />
              <text x={w} y={262} textAnchor="end" className="soft">
                round trip
              </text>
              <text x={0} y={262} className="soft">
                segments
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          { label: 'slow start', color: 'var(--s3)' },
          { label: 'congestion avoidance', color: 'var(--s1)' },
          { label: 'slow start threshold', color: 'var(--ink)' },
          { label: 'receiver window', color: 'var(--s2)' },
        ]}
      />
      <Controls>
        <Segmented
          label="Next loss is noticed by"
          value={kind}
          options={[
            { value: 'duplicate ACKs', label: 'Three duplicate ACKs' },
            { value: 'timeout', label: 'Timeout' },
          ]}
          onChange={setKind}
        />
        <Slider
          label="Receiver window"
          value={rwnd}
          min={4}
          max={28}
          format={(v) => `${String(v)} segments`}
          onChange={setRwnd}
        />
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-[0.95rem]">
            Lose a segment in round
          </legend>
          <div className="flex flex-wrap gap-1">
            {trace.map((p) => (
              <button
                key={p.round}
                type="button"
                aria-pressed={p.loss !== undefined}
                onClick={() => {
                  const next = new Map(losses)
                  if (!next.delete(p.round)) {
                    next.set(p.round, kind)
                  }
                  setLosses(next)
                }}
                className="num min-h-9 min-w-9 rounded border border-edge bg-raised text-[0.95rem] hover:border-ink aria-pressed:border-bad aria-pressed:font-bold aria-pressed:text-bad"
              >
                {p.round}
              </button>
            ))}
          </div>
        </fieldset>
      </Controls>
      <Readings
        items={[
          {
            label: 'Threshold after the last loss',
            value: `${String(states.at(-1)?.ssthresh ?? 0)} segments`,
          },
          {
            label: 'Rounds held back by the receiver',
            value: limited.length === 0 ? 'none' : list(limited),
          },
        ]}
      />
    </Figure>
  )
}
