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
import { fix, list, percent, plural, trim } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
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

function legendItems(
  t: (ca: string, es: string, en: string) => string,
  includeRts: boolean,
) {
  return [
    {
      label: t('trama de dades', 'trama de datos', 'data frame'),
      color: COLOR.DATA,
    },
    { label: 'ACK', color: COLOR.ACK },
    ...(includeRts
      ? [
          {
            label: t('RTS i CTS', 'RTS y CTS', 'RTS and CTS'),
            color: COLOR.RTS,
          },
        ]
      : []),
    {
      label: t('DIFS i SIFS', 'DIFS y SIFS', 'DIFS and SIFS'),
      color: COLOR.DIFS,
    },
    {
      label: t('backoff mitjà', 'backoff medio', 'mean backoff'),
      color: COLOR.backoff,
    },
  ]
}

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
  const { t } = useLocale()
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
    <Figure
      title={t(
        "Desglossament temporal d'un intercanvi 802.11",
        'Desglose temporal de un intercambio 802.11',
        'Time breakdown of one 802.11 exchange',
      )}
    >
      <Controls>
        <Segmented
          label={t(
            'Velocitat PHY (Mbit/s)',
            'Velocidad PHY (Mbit/s)',
            'PHY rate (Mbit/s)',
          )}
          value={station}
          options={STATIONS.map((s) => ({ value: s.value, label: s.value }))}
          onChange={setStation}
        />
        <Slider
          label={t(
            'Mida del paquet IP',
            'Tamaño del paquete IP',
            'IP packet size',
          )}
          value={payload}
          min={60}
          max={1500}
          step={20}
          format={(v) => `${String(v)} bytes`}
          onChange={setPayload}
        />
        <Segmented
          label={t('802.11b present', '802.11b presente', '802.11b present')}
          value={mixed ? 'yes' : 'no'}
          options={[
            { value: 'no', label: 'No' },
            { value: 'yes', label: t('Sí', 'Sí', 'Yes') },
          ]}
          onChange={(v) => {
            setMixed(v === 'yes')
          }}
        />
        <Segmented
          label="RTS/CTS"
          value={rts ? 'on' : 'off'}
          options={[
            { value: 'off', label: t('Desactivat', 'Desactivado', 'Off') },
            { value: 'on', label: t('Activat', 'Activado', 'On') },
          ]}
          onChange={(v) => {
            setRts(v === 'on')
          }}
        />
      </Controls>
      <Canvas
        height={132}
        label={t(
          `L'intercanvi dura ${fix(total, 1)} microsegons.`,
          `El intercambio dura ${fix(total, 1)} microsegundos.`,
          `Exchange lasts ${fix(total, 1)} microseconds.`,
        )}
      >
        {(w) => {
          const x = linear([0, total], [0, w])
          return (
            <>
              <text x={0} y={14}>
                {t(
                  'Intercanvi complet',
                  'Intercambio completo',
                  'Full exchange',
                )}
              </text>
              <Strip pieces={pieces} x={x} y={22} height={40} />
              <text x={0} y={90}>
                {t(
                  `Només càrrega útil a ${String(phy.mbps)} Mbit/s`,
                  `Solo carga útil a ${String(phy.mbps)} Mbit/s`,
                  `Payload only at ${String(phy.mbps)} Mbit/s`,
                )}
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
      <Legend items={legendItems(t, true)} />
      <Readings
        items={[
          {
            label: t(
              'DIFS + espera aleatòria',
              'DIFS + espera aleatoria',
              'DIFS + backoff',
            ),
            value: `${fix(sum('DIFS', 'backoff'), 1)} µs`,
          },
          ...(rts
            ? [
                {
                  label: t('RTS i CTS', 'RTS y CTS', 'RTS and CTS'),
                  value: `${fix(sum('RTS', 'CTS'), 1)} µs`,
                },
              ]
            : []),
          {
            label: t('Trama de dades', 'Trama de datos', 'Data frame'),
            value: `${fix(sum('DATA'), 1)} µs`,
          },
          {
            label: t('Preàmbul', 'Preámbulo', 'Preamble'),
            value: `${String(preambleUs(phy.kind))} µs`,
          },
          { label: 'ACK', value: `${fix(sum('ACK'), 1)} µs` },
          {
            label: t('Intercanvi total', 'Intercambio total', 'Total exchange'),
            value: `${fix(total, 1)} µs`,
          },
          {
            label: t('Cabal efectiu', 'Caudal efectivo', 'Throughput'),
            value: `${fix(throughput(payload, total))} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

/** Equal turns, unequal time. */
export function MixedFigure() {
  const { t } = useLocale()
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
      title={t(
        'Estacions ràpida i lenta compartint cel·la',
        'Estaciones rápida y lenta compartiendo celda',
        'Fast and slow stations sharing a cell',
      )}
      note={t(
        "Totes dues estacions envien paquets IP de 1200 bytes contínuament; l'estació ràpida és 802.11g a 24 Mbit/s.",
        'Ambas estaciones envían paquetes IP de 1200 bytes continuamente; la estación rápida es 802.11g a 24 Mbit/s.',
        'Both stations send 1200-byte IP packets continuously; fast station is 802.11g at 24 Mbit/s.',
      )}
    >
      <Controls>
        <Segmented
          label={t('Velocitat 802.11b', 'Velocidad 802.11b', '802.11b rate')}
          value={slow}
          options={[2, 5.5, 11].map((v) => ({
            value: v,
            label: `${String(v)} Mbit/s`,
          }))}
          onChange={setSlow}
        />
        <Segmented
          label={t('Regla de torn', 'Regla de turno', 'Turn rule')}
          value={txop ? 'time' : 'packet'}
          options={[
            { value: 'packet', label: t('1 paquet', '1 paquete', '1 packet') },
            {
              value: 'time',
              label: t('TXOP de 6 ms', 'TXOP de 6 ms', '6 ms TXOP'),
            },
          ]}
          onChange={(v) => {
            setTxop(v === 'time')
          }}
        />
      </Controls>
      <Canvas
        height={118}
        label={t(
          `Un cicle dura ${fix(cycle, 0)} microsegons, un ${percent(ta / cycle, 0)} per a l'estació ràpida.`,
          `Un ciclo dura ${fix(cycle, 0)} microsegundos, un ${percent(ta / cycle, 0)} para la estación rápida.`,
          `One cycle lasts ${fix(cycle, 0)} microseconds, ${percent(ta / cycle, 0)} for the fast station.`,
        )}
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
                {t('ràpida', 'rápida', 'fast')}, {fix(ta, 0)} µs
              </text>
              <text x={w} y={16} textAnchor="end">
                {t('lenta', 'lenta', 'slow')}, {fix(tb, 0)} µs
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
                {plural(
                  frames.fast,
                  t('paquet', 'paquete', 'packet'),
                  t('paquets', 'paquetes', 'packets'),
                )}
              </text>
              <text x={w} y={98} textAnchor="end" className="soft">
                {plural(
                  frames.slow,
                  t('paquet', 'paquete', 'packet'),
                  t('paquets', 'paquetes', 'packets'),
                )}
              </text>
            </>
          )
        }}
      </Canvas>
      <Readings
        items={[
          {
            label: t('Estació ràpida', 'Estación rápida', 'Fast station'),
            value: `${fix(throughput(payload * frames.fast, cycle))} Mbit/s`,
          },
          {
            label: t('Estació lenta', 'Estación lenta', 'Slow station'),
            value: `${fix(throughput(payload * frames.slow, cycle))} Mbit/s`,
          },
          {
            label: t(
              'Estació ràpida sola',
              'Estación rápida sola',
              'Fast station alone',
            ),
            value: `${fix(throughput(payload * alone, totalUs(txopExchange(pure, alone))))} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

/** The same preamble paid once, once per frame, or once per batch. */
export function AggregationFigure() {
  const { t } = useLocale()
  const [payload, setPayload] = useState(400)
  const x = exchangeFor({ kind: 'ofdm-g', mbps: 54 }, payload, false, false)
  const limit = 3000
  const burst = txopFrames(x, limit)
  const batch = amsduCount(payload)
  const rows = [
    {
      name: t(
        'Una trama per torn',
        'Una trama por turno',
        'One frame per turn',
      ),
      count: 1,
      pieces: exchange(x),
    },
    {
      name: t(
        `TXOP de 3 ms, ${plural(burst, 'trama', 'trames')}`,
        `TXOP de 3 ms, ${plural(burst, 'trama', 'tramas')}`,
        `TXOP of 3 ms, ${plural(burst, 'frame', 'frames')}`,
      ),
      count: burst,
      pieces: txopExchange(x, burst),
    },
    {
      name: t(
        `A-MSDU, ${plural(batch, 'paquet', 'paquets')} en una trama`,
        `A-MSDU, ${plural(batch, 'paquete', 'paquetes')} en una trama`,
        `A-MSDU, ${plural(batch, 'packet', 'packets')} in one frame`,
      ),
      count: batch,
      pieces: amsduExchange(x, batch),
    },
  ].map((r) => {
    const us = totalUs(r.pieces)
    return { ...r, us, mbps: throughput(payload * r.count, us) }
  })
  const longest = Math.max(...rows.map((r) => r.us))
  return (
    <Figure
      title={t(
        'Trama única, TXOP i A-MSDU',
        'Trama única, TXOP y A-MSDU',
        'Single frame vs TXOP vs A-MSDU',
      )}
      note={t(
        'Cel·la 802.11g pura a 54 Mbit/s.',
        'Celda 802.11g pura a 54 Mbit/s.',
        'Pure 802.11g cell at 54 Mbit/s.',
      )}
    >
      <Slider
        label={t(
          'Mida del paquet IP',
          'Tamaño del paquete IP',
          'IP packet size',
        )}
        value={payload}
        min={60}
        max={1500}
        step={20}
        format={(v) => `${String(v)} bytes`}
        onChange={setPayload}
      />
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
      <Legend items={legendItems(t, false)} />
      <Readings
        items={[
          {
            label: t('Una trama', 'Una trama', 'One frame'),
            value: `${fix(rows[0]?.mbps ?? 0, 1)} Mbit/s`,
          },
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
  const { locale, t } = useLocale()
  const [setup, setSetup] = useState(COLLISION)
  const [shown, setShown] = useState(1)
  const names = [
    t('Estació 1', 'Estación 1', 'Station 1'),
    t('Estació 2', 'Estación 2', 'Station 2'),
    t('Estació 3', 'Estación 3', 'Station 3'),
  ]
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
        ? t(
            `A ${trim(last.from)} µs, ${list(last.stations, locale)} arriben a zero alhora. Les trames col·lideixen, no arriba cap ACK i cadascuna tria un nou backoff.`,
            `A ${trim(last.from)} µs, ${list(last.stations, locale)} llegan a cero a la vez. Las tramas colisionan, no llega ningún ACK y cada una elige un nuevo backoff.`,
            `At ${trim(last.from)} µs ${list(last.stations, locale)} reach zero together. The frames collide, no ACK comes, and each draws a new backoff.`,
          )
        : t(
            `${last.stations[0] ?? ''} envia a ${trim(last.from)} µs i rep el seu ACK a ${trim(last.to)} µs.${
              last.frozen.length === 0
                ? ''
                : ` ${last.frozen.map((f) => `${f.id} congela ${trim(f.left)} µs`).join(', ')}.`
            }`,
            `${last.stations[0] ?? ''} envía a ${trim(last.from)} µs y recibe su ACK a ${trim(last.to)} µs.${
              last.frozen.length === 0
                ? ''
                : ` ${last.frozen.map((f) => `${f.id} congela ${trim(f.left)} µs`).join(', ')}.`
            }`,
            `${last.stations[0] ?? ''} sends at ${trim(last.from)} µs and has its ACK by ${trim(last.to)} µs.${
              last.frozen.length === 0
                ? ''
                : ` ${last.frozen.map((f) => `${f.id} holds ${trim(f.left)} µs`).join(', ')}.`
            }`,
          )
  return (
    <Figure
      title={t(
        'Traça de backoff i col·lisions en DCF',
        'Traza de backoff y colisiones en DCF',
        'DCF backoff and collision trace',
      )}
      note={t(
        `DIFS ${String(DIFS)} µs, SIFS ${String(SIFS)} µs, dades ${String(DATA)} µs, ACK ${String(ACK)} µs.`,
        `DIFS ${String(DIFS)} µs, SIFS ${String(SIFS)} µs, datos ${String(DATA)} µs, ACK ${String(ACK)} µs.`,
        `DIFS ${String(DIFS)} µs, SIFS ${String(SIFS)} µs, data ${String(DATA)} µs, ACK ${String(ACK)} µs.`,
      )}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {setup.map((s, i) => {
          const change = (patch: Partial<Setup>) => {
            setSetup(setup.map((o, k) => (k === i ? { ...o, ...patch } : o)))
          }
          return (
            <fieldset
              key={names[i]}
              className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] items-end gap-x-3 gap-y-2 sm:grid-cols-1"
            >
              <legend className="font-semibold">{names[i]}</legend>
              <NumberField
                label={t(
                  'El paquet arriba a',
                  'El paquete llega en',
                  'Packet arrives at',
                )}
                unit="µs"
                max={2000}
                value={s.arrival}
                onChange={(arrival) => {
                  change({ arrival })
                }}
              />
              <NumberField
                label={t('Primer backoff', 'Primer backoff', 'First backoff')}
                unit="µs"
                max={2000}
                value={s.first}
                onChange={(first) => {
                  change({ first })
                }}
              />
              <NumberField
                label={t('Segon backoff', 'Segundo backoff', 'Second backoff')}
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
      <Canvas height={232} label={story}>
        {(w) => {
          const x = linear([0, run.end], [w < 520 ? 24 : 88, w - 6])
          return (
            <>
              {ticks(run.end, w < 520 ? 4 : 7).map((tick) => (
                <g key={tick}>
                  <line
                    x1={x(tick)}
                    x2={x(tick)}
                    y1={4}
                    y2={190}
                    stroke="var(--line)"
                  />
                  <text
                    x={x(tick)}
                    y={208}
                    textAnchor="middle"
                    className="soft"
                  >
                    {tick}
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
          { label: t('dades', 'datos', 'data'), color: 'var(--s1)' },
          { label: 'ACK', color: 'var(--s4)' },
          {
            label: t('col·lisió', 'colisión', 'collision'),
            color: 'var(--bad)',
          },
          {
            label: t('compte enrere', 'cuenta atrás', 'counting down'),
            color: 'var(--edge)',
          },
          {
            label: t(
              'arribada de paquet (triangle)',
              'llegada de paquete (triángulo)',
              'packet arrives (triangle)',
            ),
            color: 'var(--ink)',
          },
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
          {shown >= run.busy.length
            ? t('Torna a començar', 'Repetir', 'Replay')
            : t(
                'Següent transmissió',
                'Siguiente transmisión',
                'Next transmission',
              )}
        </Button>
        <Button
          onClick={() => {
            setSetup(COLLISION)
            setShown(1)
          }}
        >
          {t('Reinicia', 'Reiniciar', 'Reset')}
        </Button>
      </Actions>
    </Figure>
  )
}
