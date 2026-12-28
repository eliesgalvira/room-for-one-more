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
import { useLocale } from '@/lib/locale-context.ts'
import type { Localized } from '@/lib/locale-context.ts'
import { linear } from '@/lib/scale.ts'

type Pon = 'GPON' | 'WPON' | 'WRPON'

const TX = 3
const FLOOR = -30
const GHZ = 50
const KM_LOSS = 0.4

/** Power falling along the path, then what survives above the noise. */
export function BudgetFigure() {
  const { t } = useLocale()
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
    { key: 'laser', name: t('Làser', 'Láser', 'Laser'), dbm: TX },
    {
      key: 'fibre',
      name: t('Fibra', 'Fibra', 'Fibre'),
      dbm: TX - km * KM_LOSS,
    },
    {
      key: 'split',
      name:
        kind === 'WRPON'
          ? t('Rúter', 'Rúter', 'Router')
          : t('Divisor', 'Divisor', 'Splitter'),
      dbm: TX - km * KM_LOSS - splitterLossDb(ways),
    },
    { key: 'joints', name: t('Unions', 'Uniones', 'Joints'), dbm: rx },
  ]
  return (
    <Figure
      title={t(
        'Balanç de potència òptica',
        'Balance de potencia óptica',
        'Optical power budget',
      )}
      note={t(
        `Làser ${String(TX)} dBm, fibra ${String(KM_LOSS)} dB/km, unions 2 dB, soroll ${fix(FLOOR, 0)} dBm, ${String(GHZ)} GHz per longitud d'ona.`,
        `Láser ${String(TX)} dBm, fibra ${String(KM_LOSS)} dB/km, uniones 2 dB, ruido ${fix(FLOOR, 0)} dBm, ${String(GHZ)} GHz por longitud de onda.`,
        `Laser ${String(TX)} dBm, fibre ${String(KM_LOSS)} dB/km, joints 2 dB, noise ${fix(FLOOR, 0)} dBm, ${String(GHZ)} GHz per wavelength.`,
      )}
    >
      <Segmented
        label={t('Xarxa', 'Red', 'Network')}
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
        label={t(
          `${kind}, ${String(users)} llars a ${String(km)} km: potència rebuda ${fix(rx)} dBm.`,
          `${kind}, ${String(users)} hogares a ${String(km)} km: potencia recibida ${fix(rx)} dBm.`,
          `${kind}, ${String(users)} homes at ${String(km)} km: received power ${fix(rx)} dBm.`,
        )}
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
                {t('soroll', 'ruido', 'noise')}
              </text>
              {stops.map((s, i) => {
                const before = stops[i - 1]?.dbm ?? s.dbm
                const x = 48 + i * step
                return (
                  <g key={s.key}>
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
          label={t('Llars', 'Hogares', 'Homes')}
          value={power}
          min={1}
          max={7}
          format={(v) => String(2 ** v)}
          onChange={setPower}
        />
        <Slider
          label={t('Longitud de fibra', 'Longitud de fibra', 'Fibre length')}
          value={km}
          min={1}
          max={30}
          format={(v) => `${String(v)} km`}
          onChange={setKm}
        />
      </Controls>
      <Readings
        items={[
          {
            label: t('Potència rebuda', 'Potencia recibida', 'Received power'),
            value: `${fix(rx)} dBm`,
          },
          {
            label: t(
              'Capacitat del canal',
              'Capacidad del canal',
              'Channel capacity',
            ),
            value: `${fix(total, 0)} Gbit/s`,
          },
          {
            label: t(
              'Capacitat per llar',
              'Capacidad por hogar',
              'Capacity per home',
            ),
            value: `${fix(each, each < 20 ? 2 : 0)} Gbit/s`,
          },
          {
            label: t(
              "Longituds d'ona descendents",
              'Longitudes de onda descendentes',
              'Downstream wavelengths',
            ),
            value: kind === 'GPON' ? '1' : String(users),
          },
        ]}
      />
    </Figure>
  )
}

/** A 125 µs downstream frame cut into 128 GEM fragments. */
export function GemFigure() {
  const { t } = useLocale()
  const [rate, setRate] = useState(50)
  const frame = 38400
  const gems = 128
  const plan = gemPlan(frame, gems, rate)
  const wasted = plan.gemPerUser * plan.granularityMbps - rate
  const colors = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)']
  return (
    <Figure
      title={t(
        'Assignació de fragments GEM',
        'Asignación de fragmentos GEM',
        'GEM fragment allocation',
      )}
      note={t(
        'Trama de 125 µs: 38 400 bytes de càrrega útil en 128 fragments de 300 bytes. Cada bloc de color és una llar.',
        'Trama de 125 µs: 38 400 bytes de carga útil en 128 fragmentos de 300 bytes. Cada bloque de color es un hogar.',
        '125 µs frame: 38 400 payload bytes split into 128 fragments of 300 bytes. Each colour block is one home.',
      )}
    >
      <Canvas
        height={(w) => {
          const cols = w < 520 ? 16 : 32
          return (128 / cols) * ((w + 2) / cols) + 4
        }}
        label={t(
          `${String(plan.users)} llars amb ${String(plan.gemPerUser)} fragments cadascuna.`,
          `${String(plan.users)} hogares con ${String(plan.gemPerUser)} fragmentos cada uno.`,
          `${String(plan.users)} homes with ${String(plan.gemPerUser)} fragments each.`,
        )}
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
        label={t(
          'Taxa contractada per llar',
          'Tasa contratada por hogar',
          'Contracted rate per home',
        )}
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
            label: t(
              'Taxa per fragment',
              'Tasa por fragmento',
              'Fragment rate',
            ),
            value: `${fix(plan.granularityMbps)} Mbit/s`,
          },
          {
            label: t(
              'Fragments / llar',
              'Fragmentos / hogar',
              'Fragments / home',
            ),
            value: String(plan.gemPerUser),
          },
          {
            label: t('Llars / port', 'Hogares / puerto', 'Homes / port'),
            value: String(plan.users),
          },
          {
            label: t('Sense ús / llar', 'Sin uso / hogar', 'Unused / home'),
            value: `${fix(wasted, 1)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

/** Bits per tone as the loop gets longer. */
export function ToneFigure() {
  const { t } = useLocale()
  const [km, setKm] = useState(1.5)
  const tones = Array.from({ length: 512 }, (_, i) => {
    const mhz = (i * TONE_KHZ) / 1000
    const snr = 62 - km * (6 + 17 * Math.sqrt(mhz))
    return { i, mhz, bits: i < 33 ? 0 : toneBits(snr) }
  })
  const rate = (limit: number) =>
    (tones
      .filter((tone) => tone.i < limit)
      .reduce((s, tone) => s + tone.bits, 0) *
      DMT_BAUD) /
    1e6
  return (
    <Figure
      title={t(
        'Càrrega de bits ADSL segons la longitud del bucle',
        'Carga de bits ADSL según la longitud del bucle',
        'ADSL bit loading by loop length',
      )}
      note={t(
        'Per sota de 138 kHz es reserva per a veu i sentit ascendent. Es mostren les sumes teòriques de tons; els estàndards limiten ADSL a 8 Mbit/s i ADSL2+ a 24 Mbit/s.',
        'Por debajo de 138 kHz se reserva para voz y sentido ascendente. Se muestran las sumas teóricas de tonos; los estándares limitan ADSL a 8 Mbit/s y ADSL2+ a 24 Mbit/s.',
        'Below 138 kHz is reserved for voice and upstream. Theoretical tone sums shown; standards cap ADSL at 8 Mbit/s and ADSL2+ at 24 Mbit/s.',
      )}
    >
      <Canvas
        height={210}
        label={t(
          `Càrrega de bits a ${trim(km)} km: ADSL ${fix(rate(256), 1)}, ADSL2+ ${fix(rate(512), 1)} Mbit/s.`,
          `Carga de bits a ${trim(km)} km: ADSL ${fix(rate(256), 1)}, ADSL2+ ${fix(rate(512), 1)} Mbit/s.`,
          `Bit loading at ${trim(km)} km: ADSL ${fix(rate(256), 1)}, ADSL2+ ${fix(rate(512), 1)} Mbit/s.`,
        )}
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
                    .map(
                      (tone) =>
                        `V${String(y(tone.bits))}H${String(x(tone.i + 1))}`,
                    )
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
                {t('freqüència, MHz', 'frecuencia, MHz', 'frequency, MHz')}
              </text>
              <text x={0} y={205} className="soft">
                {t('bits per to', 'bits por tono', 'bits per tone')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          {
            label: t('Tons ADSL', 'Tonos ADSL', 'ADSL tones'),
            color: 'var(--s1)',
          },
          {
            label: t(
              'Tons extra ADSL2+',
              'Tonos extra ADSL2+',
              'ADSL2+ extra tones',
            ),
            color: 'var(--s2)',
          },
        ]}
      />
      <Slider
        label={t('Longitud del bucle', 'Longitud del bucle', 'Loop length')}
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
            label: t('ADSL (teòric)', 'ADSL (teórico)', 'ADSL (theoretical)'),
            value: `${fix(rate(256), 1)} Mbit/s`,
          },
          {
            label: t(
              'ADSL2+ (teòric)',
              'ADSL2+ (teórico)',
              'ADSL2+ (theoretical)',
            ),
            value: `${fix(rate(512), 1)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

type Access = 'own' | 'direct' | 'indirect' | 'virtual'

const SEGMENTS: ReadonlyArray<{
  readonly key: string
  readonly label: Localized
}> = [
  { key: 'home', label: { ca: 'Llar', es: 'Hogar', en: 'Home' } },
  {
    key: 'loop',
    label: { ca: "Bucle d'abonat", es: 'Bucle de abonado', en: 'Last mile' },
  },
  {
    key: 'building',
    label: {
      ca: 'Edifici de central',
      es: 'Edificio de central',
      en: 'Exchange building',
    },
  },
  {
    key: 'equipment',
    label: {
      ca: 'Equipament de central',
      es: 'Equipamiento de central',
      en: 'Equipment in it',
    },
  },
  {
    key: 'regional',
    label: {
      ca: 'Xarxa regional',
      es: 'Red regional',
      en: 'Regional network',
    },
  },
  {
    key: 'service',
    label: {
      ca: "Servei d'Internet",
      es: 'Servicio de Internet',
      en: 'Internet service',
    },
  },
]

const OWNERS: Readonly<
  Record<Access, { newcomer: ReadonlyArray<number>; text: Localized }>
> = {
  own: {
    newcomer: [1, 2, 3, 4, 5],
    text: {
      ca: "L'operador alternatiu desplega el seu propi bucle d'abonat: control tècnic complet i inversió més alta.",
      es: 'El operador alternativo despliega su propio bucle de abonado: control técnico completo e inversión más alta.',
      en: 'The entrant builds its own last mile: full technical control, highest capital cost.',
    },
  },
  direct: {
    newcomer: [3, 4, 5],
    text: {
      ca: "L'operador alternatiu lloga la línia i instal·la el seu propi DSLAM/OLT a la central. Controla velocitat i qualitat, desplegant central a central.",
      es: 'El operador alternativo alquila la línea e instala su propio DSLAM/OLT en la central. Controla velocidad y calidad, desplegando central a central.',
      en: 'The entrant rents the line and installs its own DSLAM/OLT in the exchange. Controls speed and quality, rolling out exchange by exchange.',
    },
  },
  indirect: {
    newcomer: [5],
    text: {
      ca: "L'operador dominant porta el trànsit fins a un punt de lliurament regional. Cobertura estatal ràpida amb control limitat sobre la qualitat.",
      es: 'El operador dominante lleva el tráfico hasta un punto de entrega regional. Cobertura nacional rápida con control limitado sobre la calidad.',
      en: 'The incumbent carries traffic to a regional handover point. Fast nationwide reach with limited control over quality.',
    },
  },
  virtual: {
    newcomer: [],
    text: {
      ca: "L'operador virtual gestiona la facturació i l'atenció al client; la xarxa amfitriona transporta tot el trànsit.",
      es: 'El operador virtual gestiona la facturación y la atención al cliente; la red anfitriona transporta todo el tráfico.',
      en: 'The virtual operator handles billing and customer support; the host network carries all traffic.',
    },
  },
}

export function OwnerFigure() {
  const { locale, t } = useLocale()
  const [mode, setMode] = useState<Access>('direct')
  const { newcomer, text } = OWNERS[mode]
  return (
    <Figure
      title={t(
        "Models d'accés majorista",
        'Modelos de acceso mayorista',
        'Wholesale access models',
      )}
    >
      <Segmented
        label={t("Model d'accés", 'Modelo de acceso', 'Access model')}
        value={mode}
        options={[
          {
            value: 'own',
            label: t('Xarxa pròpia', 'Red propia', 'Own network'),
          },
          {
            value: 'direct',
            label: t('Accés directe', 'Acceso directo', 'Direct access'),
          },
          {
            value: 'indirect',
            label: t('Accés indirecte', 'Acceso indirecto', 'Indirect access'),
          },
          {
            value: 'virtual',
            label: t(
              'Operador virtual',
              'Operador virtual',
              'Virtual operator',
            ),
          },
        ]}
        onChange={setMode}
      />
      <ol className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
        {SEGMENTS.map((s, i) => {
          const role =
            i === 0
              ? 'customer'
              : newcomer.includes(i)
                ? 'entrant'
                : 'incumbent'
          const ownerLabel =
            role === 'customer'
              ? t('Client', 'Cliente', 'Customer')
              : role === 'entrant'
                ? t('Alternatiu', 'Alternativo', 'Entrant')
                : t('Dominant', 'Dominante', 'Incumbent')
          return (
            <li
              key={s.key}
              className={`flex justify-between gap-3 rounded-md px-3 py-2.5 leading-tight sm:block ${
                role === 'entrant'
                  ? 'bg-brand text-[#14181d]'
                  : role === 'incumbent'
                    ? 'bg-ink text-bg'
                    : 'border border-edge bg-raised'
              }`}
            >
              <span className="block font-semibold">{s.label[locale]}</span>
              <span className="block text-[0.95rem] sm:mt-1">{ownerLabel}</span>
            </li>
          )
        })}
      </ol>
      <p aria-live="polite">{text[locale]}</p>
    </Figure>
  )
}

/** Upstream bursts have to land one after another at the exchange. */
export function RangingFigure() {
  const { t } = useLocale()
  const [ranged, setRanged] = useState(false)
  const homes = [
    { id: 'A', name: t('Llar A', 'Hogar A', 'Home A'), km: 4, slot: 0 },
    { id: 'B', name: t('Llar B', 'Hogar B', 'Home B'), km: 17, slot: 1 },
    { id: 'C', name: t('Llar C', 'Hogar C', 'Home C'), km: 9, slot: 2 },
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
      title={t('Ranging ascendent', 'Ranging ascendente', 'Upstream ranging')}
      note={t(
        "La propagació és de 5 µs/km en cada sentit (10 µs/km d'anada i tornada).",
        'La propagación es de 5 µs/km en cada sentido (10 µs/km de ida y vuelta).',
        'Propagation is 5 µs/km each way (10 µs/km round trip).',
      )}
    >
      <Canvas
        height={196}
        label={
          overlap
            ? t(
                'Les ràfegues se solapen a la central.',
                'Las ráfagas se solapan en la central.',
                'Bursts overlap at the exchange.',
              )
            : t(
                "Les ràfegues arriben l'una darrere l'altra.",
                'Las ráfagas llegan una tras otra.',
                'Bursts arrive one after another.',
              )
        }
      >
        {(w) => {
          const x = linear([0, 310], [w < 520 ? 74 : 112, w - 4])
          return (
            <>
              {bursts.map((b, i) => (
                <g key={b.id}>
                  <text x={0} y={i * 40 + 22}>
                    {w < 520 ? b.id : b.name}, {b.km} km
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
                {t('Central', 'Central', 'Exchange')}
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
                  key={b.id}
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
                {t('temps', 'tiempo', 'time')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Segmented
        label={t('Ajust temporal', 'Ajuste temporal', 'Ranging')}
        value={ranged ? 'on' : 'off'}
        options={[
          { value: 'off', label: t('Desactivat', 'Desactivado', 'Off') },
          { value: 'on', label: t('Activat', 'Activado', 'On') },
        ]}
        onChange={(v) => {
          setRanged(v === 'on')
        }}
      />
      <Readings
        items={[
          {
            label: t("A l'OLT", 'En el OLT', 'At the OLT'),
            value: overlap
              ? t(
                  'Col·lisió de ràfegues',
                  'Colisión de ráfagas',
                  'Bursts collide',
                )
              : t('Alineades', 'Alineadas', 'Aligned'),
            tone: overlap ? 'bad' : 'ok',
          },
          {
            label: t(
              "Retard d'igualació (A)",
              'Retardo de igualación (A)',
              'Equalisation delay (A)',
            ),
            value: ranged ? `${String((far - 4) * 10)} µs` : '0 µs',
          },
        ]}
      />
    </Figure>
  )
}
