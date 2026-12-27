import { useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Legend, Readings } from '@/components/Figure.tsx'
import { Controls, Segmented, Slider } from '@/components/controls.tsx'
import {
  DMT_BAUD,
  TONE_KHZ,
  gemPlan,
  receivedDbm,
  shannonGbps,
  splitterLossDb,
  toneBits,
} from '@/domain/access.ts'
import { fix, trim } from '@/lib/format.ts'
import { linear } from '@/lib/scale.ts'

type Pon = 'GPON' | 'WPON' | 'WRPON'

const TX = 3
const FLOOR = -30
const GHZ = 50
const KM_LOSS = 0.4

/** Power falling along the path, then what survives above the noise. */
export function BudgetFigure() {
  const [kind, setKind] = useState<Pon>('GPON')
  const [power, setPower] = useState(5)
  const [km, setKm] = useState(12)
  const users = 2 ** power
  const ways = kind === 'WRPON' ? 1 : users
  const rx = receivedDbm({
    txDbm: TX,
    km,
    dbPerKm: KM_LOSS,
    ways,
    extraDb: 2,
  })
  const snr = rx - FLOOR
  const total = shannonGbps(GHZ, snr)
  const each = kind === 'GPON' ? total / users : total
  const stops = [
    { name: 'Laser', dbm: TX },
    { name: 'Fibre', dbm: TX - km * KM_LOSS },
    {
      name: kind === 'WRPON' ? 'Router' : 'Splitter',
      dbm: TX - km * KM_LOSS - splitterLossDb(ways),
    },
    { name: 'Joints', dbm: rx },
  ]
  return (
    <Figure
      title="Where the light goes"
      note={`Laser ${String(TX)} dBm, fibre ${String(KM_LOSS)} dB/km, joints 2 dB, noise ${fix(FLOOR, 0)} dBm, ${String(GHZ)} GHz per wavelength.`}
    >
      <Segmented
        label="Network"
        value={kind}
        options={[
          { value: 'GPON', label: 'GPON' },
          { value: 'WPON', label: 'WPON' },
          { value: 'WRPON', label: 'WRPON' },
        ]}
        onChange={setKind}
      />
      <Canvas
        height={262}
        label={`${kind}, ${String(users)} homes at ${String(km)} km: received power ${fix(rx)} dBm.`}
      >
        {(w) => {
          const y = linear([8, -36], [12, 226])
          const step = (w - 54) / 4
          return (
            <>
              {[0, -10, -20, -30].map((v) => (
                <g key={v}>
                  <line
                    x1={48}
                    x2={w}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="var(--line)"
                  />
                  <text x={40} y={y(v) + 5} textAnchor="end" className="soft">
                    {fix(v, 0)}
                  </text>
                </g>
              ))}
              <rect
                x={48}
                width={w - 48}
                y={y(FLOOR)}
                height={226 - y(FLOOR)}
                fill="var(--edge)"
                opacity="0.25"
              />
              <text x={56} y={y(FLOOR) + 19}>
                noise
              </text>
              {stops.map((s, i) => {
                const before = stops[i - 1]?.dbm ?? s.dbm
                const x = 48 + i * step
                return (
                  <g key={s.name}>
                    {i === 0 ? null : (
                      <rect
                        x={x + 6}
                        width={step - 12}
                        y={y(before)}
                        height={Math.max(2, y(s.dbm) - y(before))}
                        rx={2}
                        fill="var(--s2)"
                        className="ease"
                      />
                    )}
                    <line
                      x1={x + (i === 0 ? 6 : 0)}
                      x2={x + step}
                      y1={y(s.dbm)}
                      y2={y(s.dbm)}
                      stroke="var(--ink)"
                      strokeWidth="2.5"
                    />
                    <text
                      x={x + step / 2}
                      y={y(before) - 7}
                      textAnchor="middle"
                      className="halo"
                    >
                      {i === 0
                        ? `${fix(s.dbm, 0)} dBm`
                        : `−${fix(before - s.dbm, 1)} dB`}
                    </text>
                    <text
                      x={x + step / 2}
                      y={246}
                      textAnchor="middle"
                      className="soft"
                    >
                      {s.name}
                    </text>
                  </g>
                )
              })}
              <line
                x1={w - 8}
                x2={w - 8}
                y1={y(rx) + 4}
                y2={y(FLOOR) - 2}
                stroke="var(--ok)"
                strokeWidth="4"
              />
              <text
                x={w - 16}
                y={(y(rx) + y(FLOOR)) / 2 + 5}
                textAnchor="end"
                className="strong halo"
              >
                SNR {fix(snr, 1)} dB
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label="Homes on the fibre"
          value={power}
          min={1}
          max={7}
          format={(v) => String(2 ** v)}
          onChange={setPower}
        />
        <Slider
          label="Fibre length"
          value={km}
          min={1}
          max={30}
          format={(v) => `${String(v)} km`}
          onChange={setKm}
        />
      </Controls>
      <Readings
        items={[
          { label: 'Received power', value: `${fix(rx)} dBm` },
          {
            label: 'Shannon limit, one wavelength',
            value: `${fix(total, 0)} Gbit/s`,
          },
          {
            label: 'Limit per home',
            value: `${fix(each, each < 20 ? 2 : 0)} Gbit/s`,
          },
          {
            label: 'Wavelengths down',
            value: kind === 'GPON' ? '1' : String(users),
          },
        ]}
      />
    </Figure>
  )
}

/** A 125 µs downstream frame cut into 128 GEM fragments. */
export function GemFigure() {
  const [rate, setRate] = useState(50)
  const frame = 38400
  const gems = 128
  const plan = gemPlan(frame, gems, rate)
  const wasted = plan.gemPerUser * plan.granularityMbps - rate
  const colors = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)']
  return (
    <Figure
      title="128 fragments, handed out whole"
      note="Of the 38 880 bytes in a 125 µs frame, 38 400 go into fragments of 300 bytes. Each colour change is a new home."
    >
      <Canvas
        height={(w) => {
          const cols = w < 520 ? 16 : 32
          return (128 / cols) * ((w + 2) / cols) + 4
        }}
        label={`${String(plan.users)} homes with ${String(plan.gemPerUser)} fragments each.`}
      >
        {(w) => {
          const cols = w < 520 ? 16 : 32
          const size = (w + 2) / cols
          return Array.from({ length: gems }, (_, i) => {
            const user = Math.floor(i / plan.gemPerUser)
            return (
              <rect
                key={i}
                x={(i % cols) * size}
                y={Math.floor(i / cols) * size + 2}
                width={size - 2}
                height={size - 2}
                rx={3}
                fill={
                  user < plan.users ? (colors[user % 4] ?? '') : 'var(--raised)'
                }
                stroke={user < plan.users ? 'none' : 'var(--edge)'}
              />
            )
          })
        }}
      </Canvas>
      <Slider
        label="Rate sold to each home"
        value={rate}
        min={10}
        max={300}
        step={5}
        format={(v) => `${String(v)} Mbit/s`}
        onChange={setRate}
      />
      <Readings
        items={[
          {
            label: 'One fragment',
            value: `${fix(plan.granularityMbps)} Mbit/s`,
          },
          { label: 'Fragments per home', value: String(plan.gemPerUser) },
          { label: 'Homes per port', value: String(plan.users) },
          { label: 'Unused in each home', value: `${fix(wasted, 1)} Mbit/s` },
        ]}
      />
    </Figure>
  )
}

/** Bits per tone as the loop gets longer. */
export function ToneFigure() {
  const [km, setKm] = useState(1.5)
  const tones = Array.from({ length: 512 }, (_, i) => {
    const mhz = (i * TONE_KHZ) / 1000
    const snr = 62 - km * (6 + 17 * Math.sqrt(mhz))
    return { i, mhz, bits: i < 33 ? 0 : toneBits(snr) }
  })
  const rate = (limit: number) =>
    (tones.filter((t) => t.i < limit).reduce((s, t) => s + t.bits, 0) *
      DMT_BAUD) /
    1e6
  return (
    <Figure
      title="Copper drops its high tones first"
      note="A simplified loop: loss grows with length and with the square root of frequency. Below 138 kHz the band is left to voice and upstream. The rates are what the tones could carry in theory. The standards stop at 8 Mbit/s for ADSL and 24 for ADSL2+."
    >
      <Canvas
        height={210}
        label={`Bit loading at ${trim(km)} km: ADSL ${fix(rate(256), 1)}, ADSL2+ ${fix(rate(512), 1)} Mbit/s.`}
      >
        {(w) => {
          const x = linear([0, 512], [32, w - 4])
          const y = linear([0, 15], [166, 12])
          return (
            <>
              {[0, 5, 10, 15].map((v) => (
                <g key={v}>
                  <line
                    x1={32}
                    x2={w - 4}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="var(--line)"
                  />
                  <text x={24} y={y(v) + 5} textAnchor="end" className="soft">
                    {v}
                  </text>
                </g>
              ))}
              {[
                { from: 33, to: 256, fill: 'var(--s1)' },
                { from: 256, to: 512, fill: 'var(--s2)' },
              ].map((band) => (
                <path
                  key={band.from}
                  fill={band.fill}
                  d={`M${String(x(band.from))} ${String(y(0))}${tones
                    .slice(band.from, band.to)
                    .map((t) => `V${String(y(t.bits))}H${String(x(t.i + 1))}`)
                    .join('')}V${String(y(0))}Z`}
                />
              ))}
              {[0, 0.55, 1.1, 1.65, 2.2].map((mhz) => (
                <text
                  key={mhz}
                  x={x((mhz * 1000) / TONE_KHZ)}
                  y={186}
                  textAnchor={mhz === 2.2 ? 'end' : 'middle'}
                  className="soft"
                >
                  {mhz}
                </text>
              ))}
              <text x={w - 4} y={205} textAnchor="end" className="soft">
                frequency, MHz
              </text>
              <text x={0} y={205} className="soft">
                bits per tone
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          { label: 'tones of ADSL', color: 'var(--s1)' },
          { label: 'tones added by ADSL2+', color: 'var(--s2)' },
        ]}
      />
      <Slider
        label="Loop length"
        value={km}
        min={0.3}
        max={5}
        step={0.1}
        format={(v) => `${trim(v, 1)} km`}
        onChange={setKm}
      />
      <Readings
        items={[
          {
            label: 'ADSL tones, in theory',
            value: `${fix(rate(256), 1)} Mbit/s`,
          },
          {
            label: 'ADSL2+ tones, in theory',
            value: `${fix(rate(512), 1)} Mbit/s`,
          },
          { label: 'One bit on one tone', value: '4 kbit/s' },
        ]}
      />
    </Figure>
  )
}

type Access = 'own' | 'direct' | 'indirect' | 'virtual'

const SEGMENTS = [
  'Home',
  'Last mile',
  'Exchange building',
  'Equipment in it',
  'Regional network',
  'Internet service',
] as const

const OWNERS: Readonly<
  Record<Access, { newcomer: ReadonlyArray<number>; text: string }>
> = {
  own: {
    newcomer: [1, 2, 3, 4, 5],
    text: 'The entrant digs its own last mile. It controls everything and pays for everything.',
  },
  direct: {
    newcomer: [3, 4, 5],
    text: 'The entrant rents the line and a corner of the exchange, where it installs its own equipment. It chooses speed and quality, one exchange at a time.',
  },
  indirect: {
    newcomer: [5],
    text: 'The entrant collects its customers at a handover point deep in the network of the incumbent. National reach at once, with little control over quality.',
  },
  virtual: {
    newcomer: [],
    text: 'A virtual operator owns the customer and the bill. The host network carries everything.',
  },
}

export function OwnerFigure() {
  const [mode, setMode] = useState<Access>('direct')
  const { newcomer, text } = OWNERS[mode]
  return (
    <Figure title="Who runs which stretch">
      <Segmented
        label="How the entrant gets in"
        value={mode}
        options={[
          { value: 'own', label: 'Own network' },
          { value: 'direct', label: 'Direct access' },
          { value: 'indirect', label: 'Indirect access' },
          { value: 'virtual', label: 'Virtual operator' },
        ]}
        onChange={setMode}
      />
      <ol className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
        {SEGMENTS.map((s, i) => {
          const owner =
            i === 0
              ? 'Customer'
              : newcomer.includes(i)
                ? 'Entrant'
                : 'Incumbent'
          return (
            <li
              key={s}
              className={`flex justify-between gap-3 rounded-md px-3 py-2.5 leading-tight sm:block ${
                owner === 'Entrant'
                  ? 'bg-brand text-[#14181d]'
                  : owner === 'Incumbent'
                    ? 'bg-ink text-bg'
                    : 'border border-edge bg-raised'
              }`}
            >
              <span className="block font-semibold">{s}</span>
              <span className="block text-[0.95rem] sm:mt-1">{owner}</span>
            </li>
          )
        })}
      </ol>
      <p aria-live="polite">{text}</p>
    </Figure>
  )
}

/** Upstream bursts have to land one after another at the exchange. */
export function RangingFigure() {
  const [ranged, setRanged] = useState(false)
  const homes = [
    { name: 'Home A', km: 4, slot: 0 },
    { name: 'Home B', km: 17, slot: 1 },
    { name: 'Home C', km: 9, slot: 2 },
  ]
  const far = Math.max(...homes.map((h) => h.km))
  const burst = 40
  const bursts = homes.map((h, i) => {
    const flight = h.km * 10
    const wait = ranged ? (far - h.km) * 10 : 0
    return {
      ...h,
      sent: h.slot * (burst + 5) + wait,
      lands: h.slot * (burst + 5) + wait + flight,
      color: `var(--s${String(i + 1)})`,
    }
  })
  const overlap = bursts.some((a) =>
    bursts.some(
      (b) => a !== b && a.lands < b.lands + burst && b.lands < a.lands + burst,
    ),
  )
  return (
    <Figure
      title="Three homes, one receiver"
      note="Light needs 5 µs per kilometre and the grant had to travel down first, so every kilometre shifts a burst by 10 µs."
    >
      <Canvas
        height={196}
        label={
          overlap
            ? 'Bursts overlap at the exchange.'
            : 'Bursts arrive one after another.'
        }
      >
        {(w) => {
          const x = linear([0, 310], [w < 520 ? 74 : 104, w - 4])
          return (
            <>
              {bursts.map((b, i) => (
                <g key={b.name}>
                  <text x={0} y={i * 40 + 22}>
                    {w < 520 ? b.name.slice(-1) : b.name}, {b.km} km
                  </text>
                  <line
                    x1={x(0)}
                    x2={x(310)}
                    y1={i * 40 + 34}
                    y2={i * 40 + 34}
                    stroke="var(--line)"
                  />
                  <rect
                    x={x(b.sent)}
                    y={i * 40 + 8}
                    width={x(burst) - x(0)}
                    height={20}
                    rx={3}
                    fill={b.color}
                    className="ease"
                  />
                </g>
              ))}
              <text x={0} y={152} className="strong">
                Exchange
              </text>
              <line
                x1={x(0)}
                x2={x(310)}
                y1={170}
                y2={170}
                stroke="var(--ink)"
              />
              {bursts.map((b) => (
                <rect
                  key={b.name}
                  x={x(b.lands)}
                  y={136}
                  width={x(burst) - x(0)}
                  height={24}
                  rx={3}
                  fill={b.color}
                  opacity={overlap ? 0.65 : 1}
                  className="ease"
                />
              ))}
              <text x={w - 4} y={189} textAnchor="end" className="soft">
                time
              </text>
            </>
          )
        }}
      </Canvas>
      <Segmented
        label="Ranging"
        value={ranged ? 'on' : 'off'}
        options={[
          { value: 'off', label: 'Off' },
          { value: 'on', label: 'On' },
        ]}
        onChange={(v) => {
          setRanged(v === 'on')
        }}
      />
      <Readings
        items={[
          {
            label: 'At the exchange',
            value: overlap ? 'Bursts collide' : 'One at a time',
            tone: overlap ? 'bad' : 'ok',
          },
          {
            label: 'Extra wait at home A',
            value: ranged ? `${String((far - 4) * 10)} µs` : '0 µs',
          },
        ]}
      />
    </Figure>
  )
}
