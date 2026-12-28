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
import {
  minimumFrameBits,
  spanningTree,
  switchFrame,
  wireBytes,
} from '@/domain/ethernet.ts'
import type { SwitchEntry, Trunk } from '@/domain/ethernet.ts'
import { inkOn } from '@/lib/color.ts'
import { fix, list, percent, plural, trim } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { linear } from '@/lib/scale.ts'

const HOSTS = ['A', 'B', 'C', 'D'] as const
type Host = (typeof HOSTS)[number]

interface SwitchOut {
  readonly from: number
  readonly ports: ReadonlyArray<number>
  readonly src: Host
  readonly dst: Host | 'broadcast'
  readonly kind: 'hub' | 'flood' | 'forward' | 'drop'
  readonly learned: boolean
  readonly forwardPort?: number
}

/** Send frames and watch the table fill. */
export function SwitchFigure() {
  const { locale, t } = useLocale()
  const [device, setDevice] = useState<'switch' | 'hub'>('switch')
  const [table, setTable] = useState<Array<SwitchEntry>>([])
  const [src, setSrc] = useState<Host>('A')
  const [dst, setDst] = useState<Host | 'broadcast'>('B')
  const [out, setOut] = useState<SwitchOut>()

  const send = () => {
    const port = HOSTS.indexOf(src) + 1
    const others = [1, 2, 3, 4].filter((p) => p !== port)
    if (device === 'hub') {
      setOut({
        from: port,
        ports: others,
        src,
        dst,
        kind: 'hub',
        learned: false,
      })
      return
    }
    const result = switchFrame(table, 4, { src, dst, port })
    setTable(result.table)
    const { action } = result
    if (action.kind === 'flood') {
      setOut({
        from: port,
        ports: action.ports,
        src,
        dst,
        kind: 'flood',
        learned: result.learned,
      })
    } else if (action.kind === 'forward') {
      setOut({
        from: port,
        ports: [action.port],
        src,
        dst,
        kind: 'forward',
        learned: result.learned,
        forwardPort: action.port,
      })
    } else {
      setOut({
        from: port,
        ports: [],
        src,
        dst,
        kind: 'drop',
        learned: result.learned,
      })
    }
  }

  const outText =
    out === undefined
      ? undefined
      : out.kind === 'hub'
        ? t(
            'Un concentrador (hub) repeteix cada bit per tots els altres ports. Tots quatre equips comparteixen un únic domini de col·lisió.',
            'Un concentrador (hub) repite cada bit por todos los demás puertos. Los cuatro equipos comparten un único dominio de colisión.',
            'A hub repeats every bit on every other port. All four hosts share one collision domain.',
          )
        : (() => {
            const learned = out.learned
              ? t(
                  `Aprèn que ${out.src} és al port ${String(out.from)}. `,
                  `Aprende que ${out.src} está en el puerto ${String(out.from)}. `,
                  `Learns that ${out.src} is on port ${String(out.from)}. `,
                )
              : ''
            if (out.kind === 'flood') {
              return out.dst === 'broadcast'
                ? t(
                    `${learned}Una difusió surt per tots els altres ports.`,
                    `${learned}Una difusión sale por todos los demás puertos.`,
                    `${learned}A broadcast goes out of every other port.`,
                  )
                : t(
                    `${learned}${out.dst} no és a la taula, així que la trama surt per tots els altres ports.`,
                    `${learned}${out.dst} no está en la tabla, así que la trama sale por todos los demás puertos.`,
                    `${learned}${out.dst} is not in the table, so the frame goes out of every other port.`,
                  )
            }
            if (out.kind === 'forward') {
              const p = String(out.forwardPort ?? '')
              return t(
                `${learned}${out.dst} és al port ${p}, així que només aquest port porta la trama.`,
                `${learned}${out.dst} está en el puerto ${p}, así que solo ese puerto lleva la trama.`,
                `${learned}${out.dst} is on port ${p}, so only that port carries the frame.`,
              )
            }
            return t(
              `${learned}La destinació és al mateix port d'entrada. La trama es descarta.`,
              `${learned}El destino está en el mismo puerto de entrada. La trama se descarta.`,
              `${learned}The destination is on the port the frame came from. It is dropped.`,
            )
          })()

  return (
    <Figure
      title={t(
        "Aprenentatge d'adreces MAC al commutador",
        'Aprendizaje de direcciones MAC en el conmutador',
        'Switch MAC learning',
      )}
    >
      <Canvas
        height={218}
        label={
          outText ??
          t(
            'Quatre equips en un mateix dispositiu.',
            'Cuatro equipos en un mismo dispositivo.',
            'Four hosts on one device.',
          )
        }
      >
        {(w) => {
          const cx = w / 2
          const half = Math.min(150, w * 0.3)
          const place = [
            [cx - half - 30, 34],
            [cx + half + 30, 34],
            [cx - half - 30, 184],
            [cx + half + 30, 184],
          ] as const
          return (
            <>
              {HOSTS.map((h, i) => {
                const [x, y] = place[i] ?? [0, 0]
                const port = i + 1
                const px = cx + (i % 2 === 0 ? -1 : 1) * 58
                const py = i < 2 ? 98 : 122
                const lit =
                  out !== undefined &&
                  (out.from === port || out.ports.includes(port))
                return (
                  <g key={h}>
                    <line
                      x1={x}
                      y1={y}
                      x2={px}
                      y2={py}
                      stroke={
                        lit
                          ? out.from === port
                            ? 'var(--s1)'
                            : 'var(--s2)'
                          : 'var(--line)'
                      }
                      strokeWidth={lit ? 5 : 3}
                    />
                    <circle cx={x} cy={y} r={21} fill="var(--ink)" />
                    <text
                      x={x}
                      y={y + 6}
                      textAnchor="middle"
                      className="strong"
                      style={{ fill: 'var(--bg)', fontSize: 17 }}
                    >
                      {h}
                    </text>
                  </g>
                )
              })}
              <rect
                x={cx - 76}
                y={78}
                width={152}
                height={64}
                rx={8}
                fill="var(--raised)"
                stroke="var(--ink)"
                strokeWidth="2.5"
              />
              <text
                x={cx}
                y={115}
                textAnchor="middle"
                className="strong"
                style={{ fontSize: locale === 'en' ? 17 : 15 }}
              >
                {device === 'switch'
                  ? t('commutador', 'conmutador', 'switch')
                  : t('concentrador', 'concentrador', 'hub')}
              </text>
              {HOSTS.map((h, i) => (
                <text
                  key={h}
                  x={cx + (i % 2 === 0 ? -1 : 1) * 60}
                  y={i < 2 ? 97 : 134}
                  textAnchor="middle"
                  className="soft"
                >
                  {i + 1}
                </text>
              ))}
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          {
            label: t('trama entrant', 'trama entrante', 'frame comes in'),
            color: 'var(--s1)',
          },
          {
            label: t('trama sortint', 'trama saliente', 'frame goes out'),
            color: 'var(--s2)',
          },
        ]}
      />
      <Controls>
        <Segmented
          label={t('Origen', 'Origen', 'From')}
          value={src}
          options={HOSTS.map((h) => ({ value: h, label: h }))}
          onChange={(h) => {
            setSrc(h)
            if (h === dst) {
              setDst(HOSTS.find((o) => o !== h) ?? 'broadcast')
            }
          }}
        />
        <Segmented
          label={t('Destinació', 'Destino', 'To')}
          value={dst}
          options={[
            ...HOSTS.filter((h) => h !== src).map((h) => ({
              value: h,
              label: h,
            })),
            {
              value: 'broadcast',
              label: t('Difusió', 'Difusión', 'Broadcast'),
            },
          ]}
          onChange={setDst}
        />
      </Controls>
      <Actions>
        <Button primary onClick={send}>
          {t('Envia trama', 'Enviar trama', 'Send frame')}
        </Button>
        <Button
          onClick={() => {
            setTable([])
            setOut(undefined)
          }}
        >
          {t('Buida la taula', 'Vaciar tabla', 'Clear table')}
        </Button>
        <Button
          onClick={() => {
            setDevice(device === 'hub' ? 'switch' : 'hub')
            setTable([])
            setOut(undefined)
          }}
        >
          {device === 'hub'
            ? t(
                'Canvia a commutador',
                'Cambiar a conmutador',
                'Switch to switch',
              )
            : t(
                'Canvia a concentrador',
                'Cambiar a concentrador',
                'Switch to hub',
              )}
        </Button>
      </Actions>
      <p aria-live="polite" className="min-h-[3.2em] sm:min-h-[1.6em]">
        {outText ??
          t(
            "Encara no s'ha enviat res.",
            'Todavía no se ha enviado nada.',
            'Nothing sent yet.',
          )}
      </p>
      <Readings
        items={
          device === 'hub'
            ? [
                {
                  label: t(
                    'Taula de commutació',
                    'Tabla de conmutación',
                    'Address table',
                  ),
                  value: t('cap', 'ninguna', 'none'),
                },
              ]
            : HOSTS.map((h) => {
                const entry = table.find((e) => e.mac === h)
                return {
                  label: t(`Adreça ${h}`, `Dirección ${h}`, `Address ${h}`),
                  value:
                    entry === undefined
                      ? t('desconeguda', 'desconocida', 'unknown')
                      : t(
                          `port ${String(entry.port)}`,
                          `puerto ${String(entry.port)}`,
                          `port ${String(entry.port)}`,
                        ),
                }
              })
        }
      />
    </Figure>
  )
}

const BRIDGES = [
  { id: 1, x: 0.24, y: 40 },
  { id: 2, x: 0.76, y: 40 },
  { id: 3, x: 0.24, y: 216 },
  { id: 4, x: 0.76, y: 216 },
] as const

const TRUNKS: ReadonlyArray<Trunk> = [
  { id: '1-2', ends: [1, 2], cost: 4 },
  { id: '1-3', ends: [1, 3], cost: 4 },
  { id: '2-4', ends: [2, 4], cost: 4 },
  { id: '3-4', ends: [3, 4], cost: 4 },
  { id: '2-3', ends: [2, 3], cost: 4 },
]

/** Break a link and the blocked port takes over. */
export function TreeFigure() {
  const { locale, t } = useLocale()
  const [root, setRoot] = useState(1)
  const [down, setDown] = useState<ReadonlyArray<string>>([])
  // The chosen root gets the lowest priority value; the rest keep their order.
  const rank = (b: number) => (b === root ? 0 : b)
  const alive = TRUNKS.filter((tr) => !down.includes(tr.id))
  const { roles, roots } = spanningTree(
    BRIDGES.map((b) => rank(b.id)),
    alive.map((tr) => ({
      ...tr,
      ends: [rank(tr.ends[0]), rank(tr.ends[1])],
    })),
  )
  const isRoot = (b: number) => roots.includes(rank(b))
  const blocked = alive.filter((tr) =>
    [...(roles.get(tr.id)?.values() ?? [])].includes('blocked'),
  )
  const rootIds = list(
    BRIDGES.filter((b) => isRoot(b.id)).map((b) => b.id),
    locale,
  )
  const blockedIds =
    blocked.length === 0
      ? t('cap', 'ninguno', 'none')
      : list(
          blocked.map((tr) => tr.id),
          locale,
        )
  return (
    <Figure
      title={t(
        'Rols de port de spanning tree',
        'Roles de puerto de spanning tree',
        'Spanning tree port roles',
      )}
    >
      <Canvas
        height={256}
        label={
          roots.length > 1
            ? t(
                `Els ponts arrel són els commutadors ${rootIds}. Enllaços bloquejats: ${blockedIds}.`,
                `Los puentes raíz son los conmutadores ${rootIds}. Enlaces bloqueados: ${blockedIds}.`,
                `Roots are switches ${rootIds}. Blocked links: ${blockedIds}.`,
              )
            : t(
                `El pont arrel és el commutador ${rootIds}. Enllaços bloquejats: ${blockedIds}.`,
                `El puente raíz es el conmutador ${rootIds}. Enlaces bloqueados: ${blockedIds}.`,
                `Root is switch ${rootIds}. Blocked links: ${blockedIds}.`,
              )
        }
      >
        {(w) => {
          const at = (id: number) => {
            const b = BRIDGES.find((o) => o.id === id)
            return [(b?.x ?? 0) * w, b?.y ?? 0] as const
          }
          return (
            <>
              {TRUNKS.map((tr) => {
                const [x1, y1] = at(tr.ends[0])
                const [x2, y2] = at(tr.ends[1])
                const dead = down.includes(tr.id)
                const role = roles.get(tr.id)
                const shut = blocked.includes(tr)
                return (
                  <g key={tr.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={
                        dead
                          ? 'var(--line)'
                          : shut
                            ? 'var(--edge)'
                            : 'var(--s1)'
                      }
                      strokeWidth={dead || shut ? 2.5 : 5}
                      strokeDasharray={dead ? '3 7' : undefined}
                    />
                    {dead
                      ? null
                      : tr.ends.map((end, i) => {
                          const portRole = role?.get(rank(end))
                          const [ax, ay] = i === 0 ? [x1, y1] : [x2, y2]
                          const [bx, by] = i === 0 ? [x2, y2] : [x1, y1]
                          const length = Math.hypot(bx - ax, by - ay)
                          const k = 46 / length
                          const x = ax + (bx - ax) * k
                          const y = ay + (by - ay) * k
                          return portRole === 'blocked' ? (
                            <path
                              key={end}
                              d="M-7-7 7 7M7-7-7 7"
                              transform={`translate(${String(x)} ${String(y)})`}
                              stroke="var(--bad)"
                              strokeWidth="4"
                              strokeLinecap="round"
                            />
                          ) : (
                            <text
                              key={end}
                              x={x}
                              y={y + 5}
                              textAnchor="middle"
                              className="halo strong"
                            >
                              {portRole === 'root' ? 'R' : 'D'}
                            </text>
                          )
                        })}
                  </g>
                )
              })}
              {BRIDGES.map((b) => (
                <g key={b.id}>
                  <rect
                    x={b.x * w - 25}
                    y={b.y - 22}
                    width={50}
                    height={44}
                    rx={7}
                    fill={isRoot(b.id) ? 'var(--brand)' : 'var(--ink)'}
                  />
                  <text
                    x={b.x * w}
                    y={b.y + 7}
                    textAnchor="middle"
                    className="strong"
                    style={{
                      fill: isRoot(b.id) ? '#14181d' : 'var(--bg)',
                      fontSize: 19,
                    }}
                  >
                    {b.id}
                  </text>
                </g>
              ))}
            </>
          )
        }}
      </Canvas>
      <p className="text-[0.98rem] text-soft">
        {roots.length > 1
          ? t(
              `La xarxa s'ha dividit en ${String(roots.length)} parts i cadascuna elegeix el seu propi pont arrel, en groc.`,
              `La red se ha dividido en ${String(roots.length)} partes y cada una elige su propio puente raíz, en amarillo.`,
              `The network has split into ${String(roots.length)} parts, and each elects its own root, in yellow.`,
            )
          : t(
              'El commutador groc és el pont arrel.',
              'El conmutador amarillo es el puente raíz.',
              'The yellow switch is the root.',
            )}{' '}
        {t(
          'R marca un port arrel, D un port designat i la creu vermella un de bloquejat.',
          'R marca un puerto raíz, D un puerto designado y la cruz roja uno bloqueado.',
          'R marks a root port, D a designated port and the red cross a blocked one.',
        )}
      </p>
      <Controls>
        <Segmented
          label={t(
            'Identificador de pont més baix',
            'Identificador de puente más bajo',
            'Lowest bridge ID',
          )}
          value={root}
          options={BRIDGES.map((b) => ({
            value: b.id,
            label: t(
              `Commutador ${String(b.id)}`,
              `Conmutador ${String(b.id)}`,
              `Switch ${String(b.id)}`,
            ),
          }))}
          onChange={setRoot}
        />
        <fieldset>
          <legend className="mb-1.5 text-[0.95rem]">
            {t(
              'Desconnecta un enllaç',
              'Desconectar un enlace',
              'Unplug a link',
            )}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {TRUNKS.map((tr) => (
              <button
                key={tr.id}
                type="button"
                aria-pressed={down.includes(tr.id)}
                onClick={() => {
                  setDown(
                    down.includes(tr.id)
                      ? down.filter((d) => d !== tr.id)
                      : [...down, tr.id],
                  )
                }}
                className="num min-h-10 rounded-md border border-edge bg-raised px-3 py-1 text-[0.95rem] font-medium hover:border-ink aria-pressed:border-bad aria-pressed:line-through"
              >
                {tr.id}
              </button>
            ))}
          </div>
        </fieldset>
      </Controls>
      <Readings
        items={[
          {
            label: t('Enllaços actius', 'Enlaces activos', 'Links up'),
            value: String(alive.length),
          },
          {
            label: t(
              'Enllaços bloquejats',
              'Enlaces bloqueados',
              'Links blocked',
            ),
            value: blockedIds,
          },
        ]}
      />
    </Figure>
  )
}

/** Every byte an Ethernet payload drags along. */
export function FrameFigure() {
  const { t } = useLocale()
  const [payload, setPayload] = useState(100)
  const [tagged, setTagged] = useState(false)
  const { padding, frame, wire } = wireBytes(payload, tagged)
  const fields = [
    {
      id: 'preamble',
      name: t('Preàmbul', 'Preámbulo', 'Preamble'),
      bytes: 8,
      color: 'var(--edge)',
    },
    {
      id: 'addresses',
      name: t('Adreces', 'Direcciones', 'Addresses'),
      bytes: 12,
      color: 'var(--s4)',
    },
    ...(tagged
      ? [
          {
            id: 'vlan',
            name: t('Etiqueta VLAN', 'Etiqueta VLAN', 'VLAN tag'),
            bytes: 4,
            color: 'var(--brand)',
          },
        ]
      : []),
    {
      id: 'type',
      name: t('Tipus', 'Tipo', 'Type'),
      bytes: 2,
      color: 'var(--s2)',
    },
    {
      id: 'payload',
      name: t('Càrrega útil', 'Carga útil', 'Payload'),
      bytes: payload,
      color: 'var(--s1)',
    },
    ...(padding > 0
      ? [
          {
            id: 'padding',
            name: t('Farciment', 'Relleno', 'Padding'),
            bytes: padding,
            color: 'var(--line)',
          },
        ]
      : []),
    { id: 'fcs', name: 'FCS', bytes: 4, color: 'var(--s3)' },
    {
      id: 'gap',
      name: t('Espai', 'Espacio', 'Gap'),
      bytes: 12,
      color: 'var(--edge)',
    },
  ]
  return (
    <Figure
      title={t(
        'Sobrecàrrega de la trama Ethernet',
        'Sobrecarga de la trama Ethernet',
        'Ethernet frame overhead',
      )}
    >
      <Canvas
        height={56}
        label={t(
          `${String(wire)} bytes a la línia.`,
          `${String(wire)} bytes en la línea.`,
          `${String(wire)} bytes on the wire.`,
        )}
      >
        {(w) => {
          let at = 0
          return fields.map((f) => {
            const from = at
            at += f.bytes
            return (
              <rect
                key={f.id}
                x={(from / wire) * w}
                y={6}
                width={Math.max(1, (f.bytes / wire) * w - 1.5)}
                height={44}
                rx={2}
                fill={f.color}
                className="ease"
              />
            )
          })
        }}
      </Canvas>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        {fields.map((f) => (
          <li key={f.id} className="num flex items-center gap-2">
            <span
              aria-hidden
              className="size-3.5 rounded-[3px]"
              style={{ background: f.color }}
            />
            {f.name}, {f.bytes} B
          </li>
        ))}
      </ul>
      <Controls>
        <Slider
          label={t('Càrrega útil', 'Carga útil', 'Payload')}
          value={payload}
          min={1}
          max={1500}
          format={(v) => `${String(v)} bytes`}
          onChange={setPayload}
        />
        <Segmented
          label={t('Etiqueta 802.1Q', 'Etiqueta 802.1Q', '802.1Q tag')}
          value={tagged ? 'yes' : 'no'}
          options={[
            {
              value: 'no',
              label: t('Sense etiqueta', 'Sin etiqueta', 'Untagged'),
            },
            {
              value: 'yes',
              label: t('Etiquetada', 'Etiquetada', 'Tagged'),
            },
          ]}
          onChange={(v) => {
            setTagged(v === 'yes')
          }}
        />
      </Controls>
      <Readings
        items={[
          {
            label: t('Mida de la trama', 'Tamaño de la trama', 'Frame size'),
            value: `${String(frame)} bytes`,
          },
          {
            label: t('Bytes a la línia', 'Bytes en la línea', 'Wire bytes'),
            value: `${String(wire)} bytes`,
          },
          {
            label: t('Eficiència', 'Eficiencia', 'Efficiency'),
            value: percent(payload / wire),
          },
          {
            label: t(
              'Velocitat efectiva (1 Gbit/s)',
              'Velocidad efectiva (1 Gbit/s)',
              'Effective rate (1 Gbit/s)',
            ),
            value: `${fix((1000 * payload) / wire, 0)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

/** Will the sender still be talking when the collision comes back? */
export function CollisionFigure() {
  const { t } = useLocale()
  const [metres, setMetres] = useState(500)
  const [mbps, setMbps] = useState(100)
  const [bytes, setBytes] = useState(64)
  const send = (bytes * 8) / mbps
  const back = (2 * metres) / 200
  const need = minimumFrameBits(mbps, metres) / 8
  const heard = send >= back
  const until = Math.max(send, back) * 1.12
  return (
    <Figure
      title={t(
        'Mida mínima de trama i detecció de col·lisions',
        'Tamaño mínimo de trama y detección de colisiones',
        'Minimum frame size and collision detection',
      )}
      note={t(
        "Velocitat de propagació de 200 m/µs. Cas pitjor: l'estació remota comença just abans que arribi la trama.",
        'Velocidad de propagación de 200 m/µs. Peor caso: la estación remota empieza justo antes de que llegue la trama.',
        'Propagation speed is 200 m/µs. Worst case: the far station starts just before the frame arrives.',
      )}
    >
      <Canvas
        height={226}
        label={t(
          `La transmissió dura ${fix(send)} microsegons i la col·lisió retorna al cap de ${fix(back)}.`,
          `La transmisión dura ${fix(send)} microsegundos y la colisión regresa al cabo de ${fix(back)}.`,
          `Sending lasts ${fix(send)} microseconds, the collision returns after ${fix(back)}.`,
        )}
      >
        {(w) => {
          const x = linear([0, 1], [70, w - 70])
          const y = linear([0, until], [30, 210])
          return (
            <>
              <text x={x(0)} y={16} textAnchor="middle" className="strong">
                {t('Emissor', 'Emisor', 'Sender')}
              </text>
              <text x={x(1)} y={16} textAnchor="middle" className="strong">
                {w < 340
                  ? t('Remota', 'Remota', 'Far')
                  : t('Estació remota', 'Estación remota', 'Far station')}
              </text>
              {[0, 1].map((p) => (
                <line
                  key={p}
                  x1={x(p)}
                  x2={x(p)}
                  y1={26}
                  y2={214}
                  stroke="var(--edge)"
                />
              ))}
              <rect
                x={x(0) - 10}
                y={y(0)}
                width={10}
                height={y(send) - y(0)}
                fill="var(--s1)"
                className="ease"
              />
              <line
                x1={x(0)}
                y1={y(0)}
                x2={x(1)}
                y2={y(back / 2)}
                stroke="var(--s1)"
                strokeWidth="2.5"
              />
              <line
                x1={x(1)}
                y1={y(back / 2)}
                x2={x(0)}
                y2={y(back)}
                stroke="var(--bad)"
                strokeWidth="2.5"
              />
              <text x={x(0) - 16} y={y(send) + 5} textAnchor="end">
                {fix(send)}
              </text>
              <text
                x={x(0) + 8}
                y={Math.min(212, Math.max(y(back) + 20, y(back * 0.6) + 38))}
                className="halo"
              >
                {t(
                  `torna a ${fix(back)} µs`,
                  `vuelve a ${fix(back)} µs`,
                  `back at ${fix(back)} µs`,
                )}
              </text>
              <text
                x={x(0.5)}
                y={Math.max(38, y(back / 4) - 8)}
                textAnchor="middle"
                className="soft halo"
              >
                {t('trama', 'trama', 'frame')}
              </text>
              <text
                x={x(0.78)}
                y={y(back * 0.6) + 20}
                textAnchor="middle"
                className="soft halo"
              >
                {t('col·lisió', 'colisión', 'collision')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label={t('Distància', 'Distancia', 'Distance')}
          value={metres}
          min={50}
          max={2500}
          step={50}
          format={(v) => `${String(v)} m`}
          onChange={setMetres}
        />
        <Slider
          label={t('Trama', 'Trama', 'Frame')}
          value={bytes}
          min={64}
          max={1518}
          step={2}
          format={(v) => `${String(v)} bytes`}
          onChange={setBytes}
        />
        <Segmented
          label={t('Velocitat de línia', 'Velocidad de línea', 'Line rate')}
          value={mbps}
          options={[10, 100, 1000].map((v) => ({
            value: v,
            label: `${String(v)} Mbit/s`,
          }))}
          onChange={setMbps}
        />
      </Controls>
      <Readings
        items={[
          {
            label: t(
              'Col·lisió detectada',
              'Colisión detectada',
              'Collision detected',
            ),
            value: heard
              ? t('Sí', 'Sí', 'Yes')
              : t('No (perduda)', 'No (perdida)', 'No (missed)'),
            tone: heard ? 'ok' : 'bad',
          },
          {
            label: t(
              'Trama mínima segura',
              'Trama mínima segura',
              'Minimum safe frame',
            ),
            value: `${trim(Math.ceil(need), 0)} bytes`,
          },
        ]}
      />
    </Figure>
  )
}

const VLAN = { office: 10, guests: 20 } as const
const MEMBERS: ReadonlyArray<{
  readonly name: string
  readonly sw: 1 | 2
  readonly vlan: 10 | 20
}> = [
  { name: 'P', sw: 1, vlan: 10 },
  { name: 'Q', sw: 1, vlan: 20 },
  { name: 'R', sw: 2, vlan: 10 },
  { name: 'S', sw: 2, vlan: 20 },
]

export function VlanFigure() {
  const { locale, t } = useLocale()
  const [from, setFrom] = useState('P')
  const [trunk, setTrunk] = useState(true)
  const source = MEMBERS.find((m) => m.name === from)
  const vlan = source?.vlan ?? VLAN.office
  const reaches = (m: (typeof MEMBERS)[number]) =>
    m.name !== from &&
    m.vlan === vlan &&
    (m.sw === source?.sw || trunk || vlan === VLAN.office)
  const crosses = trunk || vlan === VLAN.office
  const color = (v: number) => (v === VLAN.office ? 'var(--s1)' : 'var(--s2)')
  const heard = MEMBERS.filter(reaches).map((m) => m.name)
  const heardText =
    heard.length === 0 ? t('ningú', 'nadie', 'nobody') : list(heard, locale)
  return (
    <Figure
      title={t(
        'Aïllament de difusió per VLAN',
        'Aislamiento de difusión por VLAN',
        'VLAN broadcast isolation',
      )}
    >
      <Canvas
        height={204}
        label={t(
          `La difusió des de ${from} arriba a ${heardText}.`,
          `La difusión desde ${from} llega a ${heardText}.`,
          `Broadcast from ${from} reaches ${heardText}.`,
        )}
      >
        {(w) => {
          const sx = (sw: 1 | 2) => (sw === 1 ? w * 0.26 : w * 0.74)
          const boxW = Math.min(108, Math.max(88, w * 0.28))
          return (
            <>
              <line
                x1={sx(1)}
                x2={sx(2)}
                y1={62}
                y2={62}
                stroke={crosses ? color(vlan) : 'var(--line)'}
                strokeWidth={6}
              />
              <text x={w / 2} y={28} textAnchor="middle" className="halo">
                {!crosses
                  ? t(
                      'VLAN 20 no permesa',
                      'VLAN 20 no permitida',
                      'VLAN 20 not allowed',
                    )
                  : trunk
                    ? t(
                        `etiqueta ${String(vlan)}`,
                        `etiqueta ${String(vlan)}`,
                        `tag ${String(vlan)}`,
                      )
                    : t('sense etiqueta', 'sin etiqueta', 'no tag')}
              </text>
              {MEMBERS.map((m) => {
                const x =
                  sx(m.sw) + (m.vlan === 10 ? -1 : 1) * Math.min(48, w * 0.12)
                const lit = m.name === from || reaches(m)
                return (
                  <g key={m.name}>
                    <line
                      x1={sx(m.sw)}
                      y1={62}
                      x2={x}
                      y2={152}
                      stroke={lit ? color(m.vlan) : 'var(--line)'}
                      strokeWidth={lit ? 5 : 3}
                    />
                    <circle
                      cx={x}
                      cy={160}
                      r={20}
                      fill={color(m.vlan)}
                      opacity={lit ? 1 : 0.45}
                    />
                    <text
                      x={x}
                      y={166}
                      textAnchor="middle"
                      className="strong"
                      style={{ fontSize: 17, fill: inkOn(color(m.vlan)) }}
                    >
                      {m.name}
                    </text>
                    <text x={x} y={198} textAnchor="middle" className="soft">
                      {m.vlan}
                    </text>
                  </g>
                )
              })}
              {([1, 2] as const).map((s) => (
                <g key={s}>
                  <rect
                    x={sx(s) - boxW / 2}
                    y={40}
                    width={boxW}
                    height={44}
                    rx={7}
                    fill="var(--ink)"
                  />
                  <text
                    x={sx(s)}
                    y={67}
                    textAnchor="middle"
                    className="strong"
                    style={{
                      fill: 'var(--bg)',
                      fontSize: boxW < 100 && locale !== 'en' ? 12 : 14,
                    }}
                  >
                    {t(
                      `commutador ${String(s)}`,
                      `conmutador ${String(s)}`,
                      `switch ${String(s)}`,
                    )}
                  </text>
                </g>
              ))}
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Segmented
          label={t('Difusió des de', 'Difusión desde', 'Broadcast from')}
          value={from}
          options={MEMBERS.map((m) => ({
            value: m.name,
            label: `${m.name}, VLAN ${String(m.vlan)}`,
          }))}
          onChange={setFrom}
        />
        <Segmented
          label={t(
            'Enllaç entre commutadors',
            'Enlace entre conmutadores',
            'Link between switches',
          )}
          value={trunk ? 'trunk' : 'access'}
          options={[
            {
              value: 'trunk',
              label: t(
                'Troncal (trunk), etiquetat',
                'Troncal (trunk), etiquetado',
                'Trunk, tagged',
              ),
            },
            {
              value: 'access',
              label: t(
                "Port d'accés, VLAN 10",
                'Puerto de acceso, VLAN 10',
                'Access port, VLAN 10',
              ),
            },
          ]}
          onChange={(v) => {
            setTrunk(v === 'trunk')
          }}
        />
      </Controls>
      <Readings
        items={[
          {
            label: t(
              'Arriba per difusió a',
              'Alcanzado por difusión',
              'Reached by broadcast',
            ),
            value:
              heard.length === 0
                ? t('Cap', 'Ninguno', 'None')
                : list(heard, locale),
          },
        ]}
      />
    </Figure>
  )
}

/** MAC addresses change at every router, IP addresses do not. */
export function ArpFigure() {
  const { t } = useLocale()
  const [where, setWhere] = useState<'local' | 'remote'>('remote')
  const arp = {
    local: {
      label: t(
        '192.168.1.20, mateixa subxarxa',
        '192.168.1.20, misma subred',
        '192.168.1.20, same subnet',
      ),
      ask: t(
        'Qui té 192.168.1.20?',
        '¿Quién tiene 192.168.1.20?',
        'Who has 192.168.1.20?',
      ),
      hops: [
        {
          id: 'pc-server',
          name: t('PC a servidor', 'PC a servidor', 'PC to server'),
          ether: ['pc', t('servidor', 'servidor', 'server')],
          ip: ['192.168.1.10', '192.168.1.20'],
        },
      ],
    },
    remote: {
      label: t(
        '10.0.5.7, una altra subxarxa',
        '10.0.5.7, otra subred',
        '10.0.5.7, another subnet',
      ),
      ask: t(
        'Qui té 192.168.1.1, la passarel·la?',
        '¿Quién tiene 192.168.1.1, la puerta de enlace?',
        'Who has 192.168.1.1, the gateway?',
      ),
      hops: [
        {
          id: 'pc-router',
          name: t('PC a encaminador', 'PC a encaminador', 'PC to router'),
          ether: [
            'pc',
            t(
              "port 1 de l'encaminador",
              'puerto 1 del encaminador',
              'router port 1',
            ),
          ],
          ip: ['192.168.1.10', '10.0.5.7'],
        },
        {
          id: 'router-server',
          name: t(
            'Encaminador a servidor',
            'Encaminador a servidor',
            'Router to server',
          ),
          ether: [
            t(
              "port 2 de l'encaminador",
              'puerto 2 del encaminador',
              'router port 2',
            ),
            t('servidor', 'servidor', 'server'),
          ],
          ip: ['192.168.1.10', '10.0.5.7'],
        },
      ],
    },
  } as const
  const { ask, hops } = arp[where]
  return (
    <Figure
      title={t(
        'Objectiu ARP i adreces de capçalera',
        'Objetivo ARP y direcciones de cabecera',
        'ARP target and header addresses',
      )}
    >
      <Segmented
        label={t(
          'Destinació des de 192.168.1.10/24',
          'Destino desde 192.168.1.10/24',
          'Destination from 192.168.1.10/24',
        )}
        value={where}
        options={[
          { value: 'local', label: arp.local.label },
          { value: 'remote', label: arp.remote.label },
        ]}
        onChange={setWhere}
      />
      <div aria-live="polite" className="space-y-3">
        <p>
          {t('Difusió ARP:', 'Difusión ARP:', 'ARP broadcast:')}{' '}
          <strong className="font-semibold">{ask}</strong>
        </p>
        <div className="scroll-x">
          <table className="num w-full border-collapse text-[1rem]">
            <thead>
              <tr className="text-left">
                {[
                  t('Salt', 'Salto', 'Hop'),
                  t("MAC d'origen", 'MAC de origen', 'MAC source'),
                  t('MAC de destinació', 'MAC de destino', 'MAC destination'),
                  t("IP d'origen", 'IP de origen', 'IP source'),
                  t('IP de destinació', 'IP de destino', 'IP destination'),
                ].map((h) => (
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
              {hops.map((h) => (
                <tr key={h.id}>
                  {[h.name, ...h.ether, ...h.ip].map((c, i) => (
                    <td
                      key={`${String(i)}${c}`}
                      className="border-b border-line py-1.5 pr-4 whitespace-nowrap"
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Figure>
  )
}

const BUFFER_KB = 1000

/** Buffers, address table and fabric, with one output that cannot keep up. */
export function InsideFigure() {
  const { t } = useLocale()
  const [senders, setSenders] = useState(2)
  const [ms, setMs] = useState(4)
  const [pause, setPause] = useState(false)
  // Each sender brings 125 kB per millisecond and the output takes as much away.
  const excess = (senders - 1) * 125 * ms
  const ceiling = pause ? BUFFER_KB * 0.8 : BUFFER_KB
  const queued = Math.min(ceiling, excess)
  const lost = pause ? 0 : Math.max(0, excess - BUFFER_KB)
  const holding = pause && excess >= ceiling
  const row = (i: number) => 34 + i * 48
  return (
    <Figure
      title={t(
        'Congestió a la cua de sortida i PAUSE',
        'Congestión en la cola de salida y PAUSE',
        'Output queue congestion and PAUSE',
      )}
      note={t(
        'Tots els ports operen a 1 Gbit/s cap al port 4; la capacitat de la cua de sortida és de 1000 kB.',
        'Todos los puertos operan a 1 Gbit/s hacia el puerto 4; la capacidad de la cola de salida es de 1000 kB.',
        'All ports run at 1 Gbit/s towards port 4; output queue capacity is 1000 kB.',
      )}
    >
      <Canvas
        height={222}
        label={t(
          `${plural(senders, 'port', 'ports')} enviant al port 4. La cua reté ${trim(queued, 0)} de 1000 kilobytes i se n'han perdut ${trim(lost, 0)}.`,
          `${plural(senders, 'puerto', 'puertos')} enviando al puerto 4. La cola retiene ${trim(queued, 0)} de 1000 kilobytes y se han perdido ${trim(lost, 0)}.`,
          `${plural(senders, 'port')} sending to port 4. Its queue holds ${trim(queued, 0)} of 1000 kilobytes and ${trim(lost, 0)} have been lost.`,
        )}
      >
        {(w) => {
          const side = Math.min(120, w * 0.25)
          const left = w * 0.36
          const middle = w * 0.28
          const right = w - side
          return (
            <>
              <text x={0} y={16} className="soft">
                {t('Entrada', 'Entrada', 'In')}
              </text>
              <text x={right} y={16} className="soft">
                {t('Sortida', 'Salida', 'Out')}
              </text>
              {[0, 1, 2, 3].map((i) => {
                const sends = i < senders
                const target = i === 3
                const level = target ? queued / BUFFER_KB : 0
                return (
                  <g key={i}>
                    <rect
                      x={1}
                      y={row(i)}
                      width={side - 2}
                      height={34}
                      rx={4}
                      fill="var(--raised)"
                      stroke={sends ? 'var(--ink)' : 'var(--edge)'}
                      strokeWidth={sends ? 2 : 1}
                    />
                    <text
                      x={side / 2}
                      y={row(i) + 22}
                      textAnchor="middle"
                      className={sends ? 'strong' : 'soft'}
                    >
                      {t(
                        `port ${String(i + 1)}`,
                        `puerto ${String(i + 1)}`,
                        `port ${String(i + 1)}`,
                      )}
                    </text>
                    {sends ? (
                      <line
                        x1={side}
                        x2={left}
                        y1={row(i) + 17}
                        y2={row(i) + 17}
                        stroke={holding ? 'var(--edge)' : 'var(--s1)'}
                        strokeWidth={holding ? 2 : 5}
                        strokeDasharray={holding ? '6 5' : undefined}
                      />
                    ) : null}
                    {target ? (
                      <line
                        x1={left + middle}
                        x2={right}
                        y1={row(i) + 17}
                        y2={row(i) + 17}
                        stroke="var(--s1)"
                        strokeWidth="5"
                      />
                    ) : null}
                    <rect
                      x={right + 1}
                      y={row(i)}
                      width={side - 2}
                      height={34}
                      rx={4}
                      fill="var(--raised)"
                      stroke={target ? 'var(--ink)' : 'var(--edge)'}
                      strokeWidth={target ? 2 : 1}
                    />
                    <rect
                      x={right + 3}
                      y={row(i) + 2}
                      width={(side - 6) * level}
                      height={30}
                      rx={2}
                      fill={lost > 0 ? 'var(--bad)' : 'var(--s2)'}
                      opacity="0.45"
                      className="ease"
                    />
                    <text
                      x={right + side / 2}
                      y={row(i) + 22}
                      textAnchor="middle"
                      className={target ? 'strong' : 'soft'}
                    >
                      {t(
                        `cua ${String(i + 1)}`,
                        `cola ${String(i + 1)}`,
                        `queue ${String(i + 1)}`,
                      )}
                    </text>
                  </g>
                )
              })}
              <rect
                x={left}
                y={row(0)}
                width={middle}
                height={54}
                rx={5}
                fill="var(--brand)"
              />
              <text
                x={left + middle / 2}
                y={row(0) + 32}
                textAnchor="middle"
                className="strong"
                style={{ fill: '#14181d' }}
              >
                {t('Taula MAC', 'Tabla MAC', 'MAC table')}
              </text>
              <rect
                x={left}
                y={row(0) + 62}
                width={middle}
                height={row(3) + 34 - row(0) - 62}
                rx={5}
                fill="var(--ink)"
              />
              <text
                x={left + middle / 2}
                y={row(2) + 10}
                textAnchor="middle"
                className="strong"
                style={{ fill: 'var(--bg)' }}
              >
                {t('matriu', 'matriz', 'fabric')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Segmented
          label={t(
            'Emissors cap al port 4',
            'Emisores hacia el puerto 4',
            'Senders to port 4',
          )}
          value={senders}
          options={[1, 2, 3].map((v) => ({ value: v, label: String(v) }))}
          onChange={setSenders}
        />
        <Segmented
          label={t(
            'En arribar al 80% de la cua',
            'Al llegar al 80% de la cola',
            'At 80% queue',
          )}
          value={pause ? 'pause' : 'drop'}
          options={[
            {
              value: 'drop',
              label: t(
                'Descarta excedent',
                'Descartar exceso',
                'Drop overflow',
              ),
            },
            {
              value: 'pause',
              label: t('Envia PAUSE', 'Enviar PAUSE', 'Send PAUSE'),
            },
          ]}
          onChange={(v) => {
            setPause(v === 'pause')
          }}
        />
        <Slider
          label={t(
            'Durada de la ràfega',
            'Duración de la ráfaga',
            'Burst duration',
          )}
          value={ms}
          min={0}
          max={12}
          format={(v) => `${String(v)} ms`}
          onChange={setMs}
        />
      </Controls>
      <Readings
        items={[
          {
            label: t(
              'Entrada cap al port 4',
              'Entrada hacia el puerto 4',
              'Ingress to port 4',
            ),
            value: `${String(holding ? 1 : senders)} Gbit/s`,
          },
          {
            label: t(
              'Sortida pel port 4',
              'Salida por el puerto 4',
              'Egress on port 4',
            ),
            value: '1 Gbit/s',
          },
          {
            label: t('En cua', 'En cola', 'Queued'),
            value: `${trim(queued, 0)} kB`,
          },
          {
            label: t('Descartat', 'Descartado', 'Dropped'),
            value: `${trim(lost, 0)} kB`,
            tone: lost > 0 ? 'bad' : 'ok',
          },
        ]}
      />
    </Figure>
  )
}
