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
import { fix, list, percent, plural } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { linear } from '@/lib/scale.ts'

/** Segments crossing, acknowledgements returning, silence in between. */
export function WindowTimeFigure() {
  const { t } = useLocale()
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
    .filter((time) => time + one <= span + 1e-9)
  const use = windowUtilisation(path, window)
  const seg = t('segment', 'segmento', 'segment')
  const segs = t('segments', 'segmentos', 'segments')
  return (
    <Figure
      title={t(
        "Finestra lliscant i utilització de l'enllaç",
        'Ventana deslizante y utilización del enlace',
        'Sliding window and link utilisation',
      )}
      note={t(
        'Segments de 1250 bytes en un enllaç de 10 Mbit/s (1 ms de transmissió cadascun). El temps avança cap avall.',
        'Segmentos de 1250 bytes en un enlace de 10 Mbit/s (1 ms de transmisión cada uno). El tiempo avanza hacia abajo.',
        '1250-byte segments on a 10 Mbit/s link (1 ms serialisation each). Time runs downward.',
      )}
    >
      <Controls>
        <Slider
          label={t('Finestra', 'Ventana', 'Window')}
          value={window}
          min={1}
          max={21}
          format={(v) => plural(v, seg, segs)}
          onChange={setWindow}
        />
        <Slider
          label={t(
            'RTT de propagació',
            'RTT de propagación',
            'Propagation RTT',
          )}
          value={rtt}
          min={2}
          max={20}
          format={(v) => `${String(v)} ms`}
          onChange={setRtt}
        />
      </Controls>
      <Canvas
        height={330}
        label={t(
          `Finestra de ${String(window)}: l'enllaç està ocupat el ${percent(use, 0)} del temps.`,
          `Ventana de ${String(window)}: el enlace está ocupado el ${percent(use, 0)} del tiempo.`,
          `Window of ${String(window)}: the link is busy ${percent(use, 0)} of the time.`,
        )}
      >
        {(w) => {
          const xl = 56
          const xr = w - 56
          const y = linear([0, span], [28, 322])
          return (
            <>
              <text x={xl} y={15} textAnchor="middle" className="strong">
                {t('Emissor', 'Emisor', 'Sender')}
              </text>
              <text x={xr} y={15} textAnchor="middle" className="strong">
                {t('Receptor', 'Receptor', 'Receiver')}
              </text>
              <clipPath id="time-window">
                <rect x={0} y={24} width={w} height={302} />
              </clipPath>
              <g clipPath="url(#time-window)">
                {sent.map((time) => (
                  <g key={time}>
                    <path
                      d={`M${String(xl)} ${String(y(time))}L${String(xr)} ${String(y(time + rtt / 2))}V${String(y(time + rtt / 2 + one) - 1.5)}L${String(xl)} ${String(y(time + one) - 1.5)}Z`}
                      fill="var(--s1)"
                      opacity="0.85"
                    />
                    <path
                      d={`M${String(xr)} ${String(y(time + rtt / 2 + one))}L${String(xl)} ${String(y(time + rtt + one))}`}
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
                .filter((time) => time <= span)
                .map((time) => (
                  <text
                    key={time}
                    x={xl - 8}
                    y={Math.min(322, y(time) + 5)}
                    textAnchor="end"
                    className="soft"
                  >
                    {fix(time, 0)}
                  </text>
                ))}
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          { label: seg, color: 'var(--s1)' },
          { label: 'ACK', color: 'var(--s4)' },
        ]}
      />
      <Readings
        items={[
          {
            label: t('Utilització', 'Utilización', 'Utilisation'),
            value: percent(use, 0),
          },
          {
            label: t('Cabal efectiu', 'Caudal efectivo', 'Throughput'),
            value: `${fix(use * 10, 2)} Mbit/s`,
          },
          {
            label: t(
              "Finestra per omplir l'enllaç",
              'Ventana para llenar el enlace',
              'Window to fill link',
            ),
            value: plural(windowToFill(path), seg, segs),
          },
        ]}
      />
    </Figure>
  )
}

/** What the receiver says when one segment goes missing. */
export function AckFigure() {
  const { t } = useLocale()
  const [lost, setLost] = useState(3)
  const total = 8
  const arrivals = [
    ...Array.from({ length: total }, (_, i) => i + 1).filter((s) => s !== lost),
    lost,
  ]
  const acks = cumulativeAcks(arrivals)
  const duplicates = acks.filter((a, i) => i > 0 && a === acks[i - 1]).length
  return (
    <Figure
      title={t(
        "ACK acumulatius després d'un segment perdut",
        'ACK acumulativos tras un segmento perdido',
        'Cumulative ACKs after a lost segment',
      )}
    >
      <Slider
        label={t('Segment perdut', 'Segmento perdido', 'Lost segment')}
        value={lost}
        min={1}
        max={7}
        format={String}
        onChange={setLost}
      />
      <Canvas
        height={138}
        label={t(
          `Es perd el segment ${String(lost)}. Els números d'ACK són ${acks.join(', ')}.`,
          `Se pierde el segmento ${String(lost)}. Los números de ACK son ${acks.join(', ')}.`,
          `Segment ${String(lost)} is lost. ACK numbers are ${acks.join(', ')}.`,
        )}
      >
        {(w) => {
          const left = w < 520 ? 0 : 92
          const top = w < 520 ? 20 : 0
          const cell = (w - left) / total
          return (
            <>
              <text x={0} y={w < 520 ? 14 : 32}>
                {t('Arriba', 'Llega', 'Arrives')}
              </text>
              <text x={0} y={w < 520 ? 84 : 98}>
                {t('ACK diu', 'ACK dice', 'ACK says')}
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
          { label: t('segment', 'segmento', 'segment'), color: 'var(--s1)' },
          {
            label: t('retransmès', 'retransmitido', 'sent again'),
            color: 'var(--s2)',
          },
          {
            label: t(
              'ACK duplicat (ressaltat)',
              'ACK duplicado (resaltado)',
              'duplicate ACK (outlined)',
            ),
            color: 'var(--bad)',
          },
        ]}
      />
      <Readings
        items={[
          {
            label: t('ACK duplicats', 'ACK duplicados', 'Duplicate ACKs'),
            value: String(duplicates),
          },
          {
            label: t(
              'Pèrdua detectada per',
              'Pérdida detectada por',
              'Loss detected by',
            ),
            value:
              duplicates >= 3
                ? t(
                    'Retransmissió ràpida',
                    'Retransmisión rápida',
                    'Fast retransmit',
                  )
                : t(
                    'Temporitzador vençut (timeout)',
                    'Expiración de temporizador (timeout)',
                    'Timeout',
                  ),
          },
        ]}
      />
    </Figure>
  )
}

/** Tap a round to lose a segment in it. */
export function CwndFigure() {
  const { locale, t } = useLocale()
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
  const seg = t('segment', 'segmento', 'segment')
  const segs = t('segments', 'segmentos', 'segments')
  return (
    <Figure
      title={t(
        'Finestra de congestió de TCP Reno',
        'Ventana de congestión de TCP Reno',
        'TCP Reno congestion window',
      )}
      note={t(
        'ssthresh inicial = 16 segments. Fes clic en qualsevol barra o número de ronda per commutar una pèrdua.',
        'ssthresh inicial = 16 segmentos. Haz clic en cualquier barra o número de ronda para alternar una pérdida.',
        'Initial ssthresh = 16 segments. Click any round bar or number to toggle a loss.',
      )}
    >
      <Controls>
        <Segmented
          label={t(
            'Tipus de pèrdua a commutar',
            'Tipo de pérdida a alternar',
            'Loss type to toggle',
          )}
          value={kind}
          options={[
            {
              value: 'duplicate ACKs',
              label: t(
                '3 ACK duplicats',
                '3 ACK duplicados',
                '3 duplicate ACKs',
              ),
            },
            {
              value: 'timeout',
              label: t(
                'Temporitzador (timeout)',
                'Temporizador (timeout)',
                'Timeout',
              ),
            },
          ]}
          onChange={setKind}
        />
        <Slider
          label={t(
            'Finestra de recepció (rwnd)',
            'Ventana de recepción (rwnd)',
            'Receiver window (rwnd)',
          )}
          value={rwnd}
          min={4}
          max={28}
          format={(v) => plural(v, seg, segs)}
          onChange={setRwnd}
        />
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-[0.95rem]">
            {t(
              'Commuta pèrdua a la ronda',
              'Alternar pérdida en la ronda',
              'Toggle loss in round',
            )}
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
      <Canvas
        height={270}
        label={t(
          `Finestra de congestió per ronda: ${trace.map((p) => String(p.cwnd)).join(', ')}.`,
          `Ventana de congestión por ronda: ${trace.map((p) => String(p.cwnd)).join(', ')}.`,
          `Congestion window per round: ${trace.map((p) => String(p.cwnd)).join(', ')}.`,
        )}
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
                {t('ronda (RTT)', 'ronda (RTT)', 'round trip')}
              </text>
              <text x={0} y={262} className="soft">
                {segs}
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          {
            label: t(
              'arrencada lenta (slow start)',
              'arranque lento (slow start)',
              'slow start',
            ),
            color: 'var(--s3)',
          },
          {
            label: t(
              'evitació de congestió',
              'evitación de congestión',
              'congestion avoidance',
            ),
            color: 'var(--s1)',
          },
          {
            label: t(
              "llindar d'arrencada lenta",
              'umbral de arranque lento',
              'slow start threshold',
            ),
            color: 'var(--ink)',
          },
          {
            label: t(
              'finestra de recepció',
              'ventana de recepción',
              'receiver window',
            ),
            color: 'var(--s2)',
          },
        ]}
      />
      <Readings
        items={[
          {
            label: t('ssthresh final', 'ssthresh final', 'Final ssthresh'),
            value: plural(states.at(-1)?.ssthresh ?? 0, seg, segs),
          },
          {
            label: t(
              'Rondes limitades pel receptor',
              'Rondas limitadas por el receptor',
              'Receiver-limited rounds',
            ),
            value:
              limited.length === 0
                ? t('Cap', 'Ninguna', 'None')
                : list(limited, locale),
          },
        ]}
      />
    </Figure>
  )
}
