import { useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Readings } from '@/components/Figure.tsx'
import {
  Actions,
  Button,
  Controls,
  Segmented,
  Slider,
} from '@/components/controls.tsx'
import { TextField } from '@/components/fields.tsx'
import {
  allocate,
  compressV6,
  contains,
  describe,
  eui64,
  expandV6,
  formatIp,
  formatPrefix,
  lookup,
  parseIp,
  parsePrefix,
} from '@/domain/ip.ts'
import type { Prefix, Route } from '@/domain/ip.ts'
import { useLocale } from '@/lib/locale-context.ts'
import type { Localized } from '@/lib/locale-context.ts'

const DEFAULT: Prefix = { network: 0, length: 0 }
const prefix = (text: string) => parsePrefix(text) ?? DEFAULT

/** Network and host bits, with everything that follows from the slash. */
export function SubnetFigure() {
  const { t } = useLocale()
  const [text, setText] = useState('192.168.10.77')
  const [length, setLength] = useState(26)
  const ip = parseIp(text)
  const shown = ip ?? parseIp('192.168.10.77') ?? 0
  const p = prefix(`${formatIp(shown)}/${String(length)}`)
  const info = describe(p)
  const bits = Array.from({ length: 32 }, (_, i) => (shown >>> (31 - i)) & 1)
  const needsAddress = t(
    'cal una adreça',
    'falta una dirección',
    'needs an address',
  )
  return (
    <Figure
      title={t(
        'Bits de prefix i de host en IPv4',
        'Bits de prefijo y de host en IPv4',
        'IPv4 prefix and host bits',
      )}
    >
      <Controls>
        <TextField
          label={t('Adreça', 'Dirección', 'Address')}
          value={text}
          invalid={ip === undefined}
          onChange={setText}
        />
        <Slider
          label={t(
            'Longitud de prefix',
            'Longitud de prefijo',
            'Prefix length',
          )}
          value={length}
          min={8}
          max={30}
          format={(v) => `/${String(v)}`}
          onChange={setLength}
        />
      </Controls>
      <Canvas
        height={(w) => (w < 560 ? 104 : 48)}
        label={
          ip === undefined
            ? t(
                'Encara no hi ha cap adreça vàlida.',
                'Todavía no hay ninguna dirección válida.',
                'No valid address yet.',
              )
            : t(
                `${formatIp(shown)} amb ${String(length)} bits de xarxa.`,
                `${formatIp(shown)} con ${String(length)} bits de red.`,
                `${formatIp(shown)} with ${String(length)} network bits.`,
              )
        }
      >
        {(w) => {
          const rows = w < 560 ? 2 : 1
          const per = 32 / rows
          const cell = (w - (rows === 1 ? 24 : 8)) / per
          return bits.map((b, i) => {
            const c = i % per
            const x = c * cell + Math.floor(c / 8) * 8
            const y = Math.floor(i / per) * 56 + 6
            const net = i < length
            return (
              <g key={i}>
                <rect
                  x={x}
                  y={y}
                  width={cell - 2}
                  height={36}
                  rx={3}
                  fill={net ? 'var(--ink)' : 'var(--brand)'}
                  className="ease"
                />
                <text
                  x={x + cell / 2 - 1}
                  y={y + 23}
                  textAnchor="middle"
                  className="strong"
                  style={{ fill: net ? 'var(--bg)' : '#14181d' }}
                >
                  {ip === undefined ? '' : b}
                </text>
              </g>
            )
          })
        }}
      </Canvas>
      <p className="text-[0.98rem] text-soft">
        {t(
          'Els bits grocs identifiquen el host. La resta identifiquen la xarxa.',
          'Los bits amarillos identifican el host. El resto identifican la red.',
          'Yellow bits name the host. The rest name the network.',
        )}
      </p>
      <Readings
        items={[
          {
            label: t('Xarxa', 'Red', 'Network'),
            value: ip === undefined ? needsAddress : formatPrefix(p),
          },
          { label: t('Màscara', 'Máscara', 'Mask'), value: info.mask },
          {
            label: t('Primer host', 'Primer host', 'First host'),
            value: ip === undefined ? needsAddress : formatIp(info.first),
          },
          {
            label: t('Últim host', 'Último host', 'Last host'),
            value: ip === undefined ? needsAddress : formatIp(info.last),
          },
          {
            label: t(
              'Difusió (broadcast)',
              'Difusión (broadcast)',
              'Broadcast',
            ),
            value: ip === undefined ? needsAddress : formatIp(info.broadcast),
          },
          {
            label: t('Hosts útils', 'Hosts útiles', 'Usable hosts'),
            value: String(info.hosts),
          },
        ]}
      />
    </Figure>
  )
}

/** Blocks of a /24, largest request first. */
export function PlanFigure() {
  const { t } = useLocale()
  const [lab, setLab] = useState(50)
  const [office, setOffice] = useState(25)
  const base = prefix('10.20.30.0/24')
  const plan = allocate(base, [
    { name: t('Laboratori', 'Laboratorio', 'Lab'), hosts: lab },
    { name: t('Oficina', 'Oficina', 'Office'), hosts: office },
    { name: t('Càmeres', 'Cámaras', 'Cameras'), hosts: 10 },
    {
      name: t(
        "Enllaç d'encaminadors",
        'Enlace de encaminadores',
        'Router link',
      ),
      hosts: 2,
    },
  ])
  const colors = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)']
  const fitsAll = plan.every((r) => r.prefix !== undefined)
  return (
    <Figure
      title={t(
        'Assignació VLSM dins de 10.20.30.0/24',
        'Asignación VLSM dentro de 10.20.30.0/24',
        'VLSM allocation inside 10.20.30.0/24',
      )}
    >
      <Controls>
        <Slider
          label={t(
            'Hosts al laboratori',
            'Hosts en el laboratorio',
            'Lab hosts',
          )}
          value={lab}
          min={5}
          max={126}
          format={String}
          onChange={setLab}
        />
        <Slider
          label={t("Hosts a l'oficina", 'Hosts en la oficina', 'Office hosts')}
          value={office}
          min={5}
          max={126}
          format={String}
          onChange={setOffice}
        />
      </Controls>
      <Canvas
        height={64}
        label={t(
          "Espai d'adreces de .0 a .255.",
          'Espacio de direcciones de .0 a .255.',
          'Address space from .0 to .255.',
        )}
      >
        {(w) => (
          <>
            <rect
              x={0.5}
              y={4.5}
              width={w - 1}
              height={34}
              rx={3}
              fill="var(--raised)"
              stroke="var(--edge)"
            />
            {plan.map((r, i) =>
              r.prefix === undefined ? null : (
                <rect
                  key={r.name}
                  x={((r.prefix.network - base.network) / 256) * w + 1}
                  y={5}
                  width={Math.max(
                    2,
                    (2 ** (32 - r.prefix.length) / 256) * w - 2,
                  )}
                  height={33}
                  rx={3}
                  fill={colors[i]}
                  className="ease"
                />
              ),
            )}
            {[0, 64, 128, 192, 255].map((v) => (
              <text
                key={v}
                x={(v / 256) * w}
                y={58}
                textAnchor={v === 0 ? 'start' : v === 255 ? 'end' : 'middle'}
                className="soft"
              >
                .{v}
              </text>
            ))}
          </>
        )}
      </Canvas>
      <div className="scroll-x">
        <table className="num w-full border-collapse text-[1rem]">
          <thead>
            <tr className="text-left">
              {[
                t('Subxarxa', 'Subred', 'Subnet'),
                t('Hosts', 'Hosts', 'Hosts'),
                t('Bloc', 'Bloque', 'Block'),
                t('Útils', 'Útiles', 'Usable'),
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
            {plan.map((r, i) => (
              <tr key={r.name}>
                <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
                  <span
                    aria-hidden
                    className="mr-2 inline-block size-3.5 rounded-[3px] align-[-2px]"
                    style={{ background: colors[i] }}
                  />
                  {r.name}
                </td>
                <td className="border-b border-line py-1.5 pr-4">{r.hosts}</td>
                <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
                  {r.prefix === undefined
                    ? t('no hi cap', 'no cabe', 'no room')
                    : formatPrefix(r.prefix)}
                </td>
                <td className="border-b border-line py-1.5 pr-4">
                  {r.prefix === undefined ? '' : describe(r.prefix).hosts}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {fitsAll ? null : (
        <p>
          {t(
            "Els blocs ja no caben dins d'un /24. Cadascun s'arrodoneix cap amunt a una potència de dos.",
            'Los bloques ya no caben dentro de un /24. Cada uno se redondea hacia arriba a una potencia de dos.',
            'The blocks no longer fit in a /24. Each one rounds up to a power of two.',
          )}
        </p>
      )}
    </Figure>
  )
}

const ROUTES: ReadonlyArray<Route & { readonly id: string }> = [
  {
    id: 'default',
    prefix: prefix('0.0.0.0/0'),
    via: '10.0.0.1',
    dev: 'eth0',
  },
  {
    id: 'net16',
    prefix: prefix('172.16.0.0/16'),
    via: '10.0.0.2',
    dev: 'eth0',
  },
  {
    id: 'net24',
    prefix: prefix('172.16.8.0/24'),
    via: '10.0.0.3',
    dev: 'eth0',
  },
  { id: 'lan', prefix: prefix('10.0.0.0/24'), via: undefined, dev: 'eth0' },
]

export function RouteFigure() {
  const { t } = useLocale()
  const [text, setText] = useState('172.16.8.25')
  const [off, setOff] = useState<ReadonlyArray<string>>([])
  const ip = parseIp(text)
  const table = ROUTES.filter((r) => !off.includes(r.id))
  const best = ip === undefined ? undefined : lookup(table, ip)
  return (
    <Figure
      title={t(
        'Cerca de ruta pel prefix més llarg',
        'Búsqueda de ruta por el prefijo más largo',
        'Longest-prefix route lookup',
      )}
    >
      <Controls>
        <TextField
          label={t(
            'Adreça de destinació',
            'Dirección de destino',
            'Destination address',
          )}
          value={text}
          invalid={ip === undefined}
          onChange={setText}
        />
        <Segmented
          label={t('O prova', 'O prueba', 'Or try')}
          value={text}
          options={['172.16.8.25', '172.16.9.25', '10.0.0.40', '8.8.8.8'].map(
            (v) => ({ value: v, label: v }),
          )}
          onChange={setText}
        />
      </Controls>
      <div className="scroll-x">
        <table className="num w-full border-collapse text-[1rem]">
          <thead>
            <tr className="text-left">
              {[
                t('Instal·lada', 'Instalada', 'Installed'),
                t('Destinació', 'Destino', 'Destination'),
                t('Salt següent', 'Siguiente salto', 'Next hop'),
                t('Cobreix', 'Cubre', 'Covers'),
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
            {ROUTES.map((r) => {
              const on = !off.includes(r.id)
              const covers = ip !== undefined && contains(r.prefix, ip)
              const wins = best !== undefined && r.prefix === best.prefix
              return (
                <tr
                  key={r.id}
                  className={
                    wins ? 'bg-brand text-[#14181d]' : on ? '' : 'opacity-50'
                  }
                >
                  <td className="border-b border-line py-1.5 pr-4 pl-2">
                    <input
                      type="checkbox"
                      checked={on}
                      aria-label={t(
                        `Ruta ${formatPrefix(r.prefix)}`,
                        `Ruta ${formatPrefix(r.prefix)}`,
                        `Route ${formatPrefix(r.prefix)}`,
                      )}
                      className={`block size-5 ${wins ? 'accent-[#14181d]' : 'accent-ink'}`}
                      onChange={() => {
                        setOff(
                          on ? [...off, r.id] : off.filter((o) => o !== r.id),
                        )
                      }}
                    />
                  </td>
                  <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
                    {r.prefix.length === 0
                      ? t('per defecte', 'por defecto', 'default')
                      : formatPrefix(r.prefix)}
                  </td>
                  <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
                    {r.via ??
                      t(
                        'directa a eth0',
                        'directa en eth0',
                        'directly on eth0',
                      )}
                  </td>
                  <td className="border-b border-line py-1.5 pr-4">
                    {wins
                      ? t('sí, triada', 'sí, elegida', 'yes, used')
                      : covers
                        ? t('sí', 'sí', 'yes')
                        : t('no', 'no', 'no')}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Readings
        items={[
          {
            label: t('Salt següent', 'Siguiente salto', 'Next hop'),
            value:
              ip === undefined
                ? t(
                    'Introdueix una adreça IPv4 vàlida',
                    'Introduce una dirección IPv4 válida',
                    'Enter a valid IPv4 address',
                  )
                : best === undefined
                  ? t(
                      'Xarxa inaccessible',
                      'Red inalcanzable',
                      'Network unreachable',
                    )
                  : (best.via ??
                    t(
                      'Directa a eth0 (ARP)',
                      'Directa en eth0 (ARP)',
                      'Direct on eth0 (ARP)',
                    )),
          },
        ]}
      />
    </Figure>
  )
}

type Gateway = 'nat' | 'plain' | 'return'

const WALK: Readonly<
  Record<
    Gateway,
    {
      readonly wan: readonly [string, string]
      readonly back: readonly [string, string] | undefined
      readonly text: Localized
      readonly command: string
    }
  >
> = {
  nat: {
    wan: ['10.0.0.5:40001', '10.0.0.80:80'],
    back: ['10.0.0.80:80', '10.0.0.5:40001'],
    text: {
      ca: 'La passarel·la posa la seva pròpia adreça a la sortida i recorda el port. El servidor respon a un veí al qual pot arribar.',
      es: 'La puerta de enlace pone su propia dirección a la salida y recuerda el puerto. El servidor responde a un vecino al que puede llegar.',
      en: 'The gateway puts its own address on the way out and remembers the port. The server answers a neighbour it can reach.',
    },
    command: 'iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE',
  },
  plain: {
    wan: ['192.168.50.20:5000', '10.0.0.80:80'],
    back: undefined,
    text: {
      ca: 'La petició arriba. El servidor no té cap ruta cap a 192.168.50.0/24, així que la resposta surt per la seva passarel·la per defecte i es perd.',
      es: 'La petición llega. El servidor no tiene ninguna ruta hacia 192.168.50.0/24, así que la respuesta sale por su puerta de enlace por defecto y se pierde.',
      en: 'The request arrives. The server has no route to 192.168.50.0/24, so the answer leaves through its default gateway and is lost.',
    },
    command: 'sysctl -w net.ipv4.ip_forward=1',
  },
  return: {
    wan: ['192.168.50.20:5000', '10.0.0.80:80'],
    back: ['10.0.0.80:80', '192.168.50.20:5000'],
    text: {
      ca: 'Una sola ruta al servidor resol el camí de tornada. No es reescriu cap adreça.',
      es: 'Una sola ruta en el servidor resuelve el camino de vuelta. No se reescribe ninguna dirección.',
      en: 'One route on the server fixes the way back. No address is rewritten.',
    },
    command: 'ip route add 192.168.50.0/24 via 10.0.0.5',
  },
}

/** A request and its answer, with and without address translation. */
export function NatFigure() {
  const { locale, t } = useLocale()
  const [mode, setMode] = useState<Gateway>('plain')
  const { wan, back, text, command } = WALK[mode]
  const lan = ['192.168.50.20:5000', '10.0.0.80:80'] as const
  const row = (
    name: string,
    pair: readonly [string, string] | undefined,
    ok: boolean,
  ) => (
    <tr key={name}>
      <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
        {name}
      </td>
      <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
        {pair?.[0] ?? t('no arriba mai', 'nunca llega', 'never arrives')}
      </td>
      <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
        {pair?.[1] ?? ''}
      </td>
      <td className="border-b border-line py-1.5">
        {ok ? t('sí', 'sí', 'yes') : t('no', 'no', 'no')}
      </td>
    </tr>
  )
  return (
    <Figure
      title={t(
        'Reenviament, NAT i rutes de retorn',
        'Reenvío, NAT y rutas de retorno',
        'Forwarding, NAT, and return routes',
      )}
      note={t(
        'Client 192.168.50.20 darrere la passarel·la 10.0.0.5 parlant amb el servidor 10.0.0.80.',
        'Cliente 192.168.50.20 detrás de la puerta de enlace 10.0.0.5 hablando con el servidor 10.0.0.80.',
        'Client 192.168.50.20 behind gateway 10.0.0.5 talking to server 10.0.0.80.',
      )}
    >
      <Segmented
        label={t(
          'Mode de la passarel·la',
          'Modo de la puerta de enlace',
          'Gateway mode',
        )}
        value={mode}
        options={[
          {
            value: 'plain',
            label: t('Només reenviament', 'Solo reenvío', 'Forward only'),
          },
          {
            value: 'nat',
            label: t('Reenviament + NAT', 'Reenvío + NAT', 'Forward + NAT'),
          },
          {
            value: 'return',
            label: t(
              'Reenviament + ruta de retorn',
              'Reenvío + ruta de retorno',
              'Forward + return route',
            ),
          },
        ]}
        onChange={setMode}
      />
      <div className="scroll-x">
        <table className="num w-full border-collapse text-[1rem]">
          <thead>
            <tr className="text-left">
              {[
                t('Tram', 'Tramo', 'Leg'),
                t('Origen', 'Origen', 'Source'),
                t('Destinació', 'Destino', 'Destination'),
                t('Lliurat', 'Entregado', 'Delivered'),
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
            {row(
              t('PC a passarel·la', 'PC a puerta de enlace', 'PC to gateway'),
              lan,
              true,
            )}
            {row(
              t(
                'Passarel·la a servidor',
                'Puerta de enlace a servidor',
                'Gateway to server',
              ),
              wan,
              true,
            )}
            {row(
              t(
                'Servidor a passarel·la',
                'Servidor a puerta de enlace',
                'Server to gateway',
              ),
              back,
              back !== undefined,
            )}
            {row(
              t('Passarel·la a PC', 'Puerta de enlace a PC', 'Gateway to PC'),
              back === undefined ? undefined : [lan[1], lan[0]],
              back !== undefined,
            )}
          </tbody>
        </table>
      </div>
      <div aria-live="polite" className="space-y-2">
        <p>{text[locale]}</p>
        <pre className="scroll-x rounded bg-raised px-3 py-2 font-mono text-[0.9rem]">
          {command}
        </pre>
      </div>
    </Figure>
  )
}

interface Message {
  readonly from: number
  readonly to: number
  readonly name: Localized
  readonly text: Localized
}

const TALKS: Readonly<
  Record<
    'dhcp' | 'dns',
    {
      readonly label: Localized
      readonly actors: Localized<ReadonlyArray<string>>
      readonly shortLast?: Localized
      readonly messages: ReadonlyArray<Message>
    }
  >
> = {
  dhcp: {
    label: {
      ca: 'Concessió DHCP',
      es: 'Concesión DHCP',
      en: 'DHCP lease',
    },
    actors: {
      ca: ['Host nou', 'Servidor DHCP'],
      es: ['Host nuevo', 'Servidor DHCP'],
      en: ['New host', 'DHCP server'],
    },
    messages: [
      {
        from: 0,
        to: 1,
        name: { ca: 'Discover', es: 'Discover', en: 'Discover' },
        text: {
          ca: 'De 0.0.0.0 a 255.255.255.255, UDP 68 a 67. El host no té adreça i no coneix ningú.',
          es: 'De 0.0.0.0 a 255.255.255.255, UDP 68 a 67. El host no tiene dirección y no conoce a nadie.',
          en: 'From 0.0.0.0 to 255.255.255.255, UDP 68 to 67. The host has no address and knows nobody.',
        },
      },
      {
        from: 1,
        to: 0,
        name: { ca: 'Offer', es: 'Offer', en: 'Offer' },
        text: {
          ca: 'El servidor proposa una adreça, amb màscara, passarel·la, servidors DNS i temps de concessió.',
          es: 'El servidor propone una dirección, con máscara, puerta de enlace, servidores DNS y tiempo de concesión.',
          en: 'The server proposes an address, with mask, gateway, DNS servers and lease time.',
        },
      },
      {
        from: 0,
        to: 1,
        name: { ca: 'Request', es: 'Request', en: 'Request' },
        text: {
          ca: 'Torna a ser difusió, perquè qualsevol altre servidor que hagi fet una oferta sàpiga que no ha estat escollit.',
          es: 'Vuelve a ser difusión, para que cualquier otro servidor que haya hecho una oferta sepa que no ha sido elegido.',
          en: 'Broadcast again, so any other server that made an offer learns it was not chosen.',
        },
      },
      {
        from: 1,
        to: 0,
        name: { ca: 'Ack', es: 'Ack', en: 'Ack' },
        text: {
          ca: 'La concessió comença ara. El host intentarà renovar-la a la meitat de la seva durada.',
          es: 'La concesión empieza ahora. El host intentará renovarla a la mitad de su duración.',
          en: 'The lease starts now. The host tries to renew it at half its duration.',
        },
      },
    ],
  },
  dns: {
    label: {
      ca: 'Resolució DNS',
      es: 'Resolución DNS',
      en: 'DNS lookup',
    },
    actors: {
      ca: ['Host', 'Resolutor', 'Arrel', '.org', 'example.org'],
      es: ['Host', 'Resolvedor', 'Raíz', '.org', 'example.org'],
      en: ['Host', 'Resolver', 'Root', '.org', 'example.org'],
    },
    shortLast: {
      ca: 'propi',
      es: 'propio',
      en: 'its own',
    },
    messages: [
      {
        from: 0,
        to: 1,
        name: {
          ca: 'www.example.org?',
          es: 'www.example.org?',
          en: 'www.example.org?',
        },
        text: {
          ca: 'Una consulta recursiva: el host vol la resposta final. Port UDP 53.',
          es: 'Una consulta recursiva: el host quiere la respuesta final. Puerto UDP 53.',
          en: 'A recursive question: the host wants the final answer. UDP port 53.',
        },
      },
      {
        from: 1,
        to: 2,
        name: {
          ca: 'consulta arrel',
          es: 'consulta raíz',
          en: 'ask root',
        },
        text: {
          ca: 'El resolutor comença per dalt de tot. Les seves pròpies consultes són iteratives.',
          es: 'El resolvedor empieza por arriba. Sus propias consultas son iterativas.',
          en: 'The resolver starts at the top. Its own questions are iterative.',
        },
      },
      {
        from: 2,
        to: 1,
        name: { ca: 'prova .org', es: 'prueba .org', en: 'try .org' },
        text: {
          ca: "L'arrel no coneix el host. Remet el resolutor als servidors de .org.",
          es: 'La raíz no conoce el host. Remite el resolvedor a los servidores de .org.',
          en: 'The root does not know the host. It refers the resolver to the .org servers.',
        },
      },
      {
        from: 1,
        to: 3,
        name: { ca: 'consulta .org', es: 'consulta .org', en: 'ask .org' },
        text: {
          ca: 'La mateixa consulta, un nivell més avall.',
          es: 'La misma consulta, un nivel más abajo.',
          en: 'Same question, one level down.',
        },
      },
      {
        from: 3,
        to: 1,
        name: {
          ca: 'prova el seu',
          es: 'prueba el suyo',
          en: 'try its server',
        },
        text: {
          ca: 'Una altra remissió, als servidors de noms de example.org.',
          es: 'Otra remisión, a los servidores de nombres de example.org.',
          en: 'Another referral, to the name servers of example.org.',
        },
      },
      {
        from: 1,
        to: 4,
        name: { ca: 'consulta-li', es: 'consúltale', en: 'ask it' },
        text: {
          ca: 'Aquest servidor és autoritatiu per a aquest nom.',
          es: 'Este servidor es autoritativo para ese nombre.',
          en: 'This server is authoritative for the name.',
        },
      },
      {
        from: 4,
        to: 1,
        name: { ca: 'registre A', es: 'registro A', en: 'A record' },
        text: {
          ca: "L'adreça i un TTL que indica quant de temps es pot desar en memòria cau.",
          es: 'La dirección y un TTL que indica cuánto tiempo puede guardarse en caché.',
          en: 'The address, and a TTL that says how long it may be cached.',
        },
      },
      {
        from: 1,
        to: 0,
        name: { ca: 'resposta', es: 'respuesta', en: 'answer' },
        text: {
          ca: "El resolutor desa el registre en memòria cau i respon. La consulta següent es respon a l'instant.",
          es: 'El resolvedor guarda el registro en caché y responde. La siguiente consulta se responde al instante.',
          en: 'The resolver caches the record and replies. The next question is answered at once.',
        },
      },
    ],
  },
}

/** Whether the last actor has to go by a shorter name. */
const narrowEnd = (actors: ReadonlyArray<string>, w: number) =>
  w < 560 && actors.length > 2

export function TalkFigure({ talk }: { readonly talk: 'dhcp' | 'dns' }) {
  const { locale, t } = useLocale()
  const entry = TALKS[talk]
  const label = entry.label[locale]
  const actors = entry.actors[locale]
  const shortLast = entry.shortLast?.[locale]
  const messages = entry.messages
  const [shown, setShown] = useState(1)
  const last = messages[shown - 1]
  return (
    <Figure title={label}>
      <Canvas
        height={messages.length * 36 + 46}
        label={messages
          .slice(0, shown)
          .map((m) => m.name[locale])
          .join(', ')}
      >
        {(w) => {
          const compact = w < 420 && actors.length > 2
          const half = (text: string) => text.length * (compact ? 3.6 : 4.2)
          const msgHalf = (text: string) => text.length * 4.6 + 4
          const narrow = narrowEnd(actors, w)
          const lastLabel =
            narrow && shortLast !== undefined
              ? shortLast
              : (actors.at(-1) ?? '')
          const inset = Math.max(
            Math.min(70, w * 0.12),
            half(actors[0] ?? ''),
            half(lastLabel),
          )
          const x = (i: number) =>
            inset + (i / (actors.length - 1)) * (w - 2 * inset)
          return (
            <>
              {actors.map((a, i) => (
                <g key={a}>
                  <text
                    x={x(i)}
                    y={15}
                    textAnchor="middle"
                    className="strong"
                    style={compact ? { fontSize: '12px' } : undefined}
                  >
                    {narrow &&
                    i === actors.length - 1 &&
                    shortLast !== undefined
                      ? shortLast
                      : a}
                  </text>
                  <line
                    x1={x(i)}
                    x2={x(i)}
                    y1={24}
                    y2={messages.length * 36 + 40}
                    stroke="var(--edge)"
                  />
                </g>
              ))}
              {messages.slice(0, shown).map((m, i) => {
                const y = 56 + i * 36
                const dir = m.to > m.from ? 1 : -1
                const now = i === shown - 1
                const text = m.name[locale]
                return (
                  <g key={i}>
                    <path
                      d={`M${String(x(m.from))} ${String(y)}H${String(x(m.to) - dir * 8)}`}
                      stroke={now ? 'var(--s1)' : 'var(--ink)'}
                      strokeWidth="2.5"
                    />
                    <path
                      d="M-9-6 0 0-9 6Z"
                      transform={`translate(${String(x(m.to))} ${String(y)})${dir < 0 ? ' scale(-1 1)' : ''}`}
                      fill={now ? 'var(--s1)' : 'var(--ink)'}
                    />
                    <text
                      x={Math.max(
                        msgHalf(text),
                        Math.min(w - msgHalf(text), (x(m.from) + x(m.to)) / 2),
                      )}
                      y={y - 7}
                      textAnchor="middle"
                      className={now ? 'strong halo' : 'halo'}
                    >
                      {text}
                    </text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Canvas>
      <p aria-live="polite" className="min-h-[4.8em] sm:min-h-[3.2em]">
        {last?.text[locale]}
      </p>
      <Actions>
        <Button
          primary
          onClick={() => {
            setShown(shown >= messages.length ? 1 : shown + 1)
          }}
        >
          {shown >= messages.length
            ? t('Torna a començar', 'Volver a empezar', 'Start again')
            : t('Missatge següent', 'Mensaje siguiente', 'Next message')}
        </Button>
      </Actions>
    </Figure>
  )
}

function scopeOf(
  groups: ReadonlyArray<number>,
  t: (ca: string, es: string, en: string) => string,
): string {
  const first = groups[0] ?? 0
  if (groups.every((g) => g === 0)) {
    return t('sense especificar', 'sin especificar', 'unspecified')
  }
  if (groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1) {
    return t('bucle local (loopback)', 'bucle local (loopback)', 'loopback')
  }
  if ((first & 0xffc0) === 0xfe80) {
    return t("d'enllaç local", 'de enlace local', 'link-local')
  }
  if ((first & 0xfe00) === 0xfc00) {
    return t('local única', 'local única', 'unique local')
  }
  if ((first & 0xff00) === 0xff00) {
    return t('multicast', 'multicast', 'multicast')
  }
  if ((first & 0xe000) === 0x2000) {
    return t('unicast global', 'unicast global', 'global unicast')
  }
  return t(
    'reservada o especial',
    'reservada o especial',
    'reserved or special',
  )
}

export function V6Figure() {
  const { t } = useLocale()
  const [text, setText] = useState('2001:0db8:0000:0000:0a00:0000:0000:0042')
  const [mac, setMac] = useState('02:1a:4b:00:9c:07')
  const groups = expandV6(text)
  const id = eui64(mac)
  const link =
    id === undefined ? undefined : compressV6([0xfe80, 0, 0, 0, ...id])
  return (
    <Figure
      title={t(
        'Compressió IPv6 i EUI-64',
        'Compresión IPv6 y EUI-64',
        'IPv6 compression and EUI-64',
      )}
    >
      <Controls>
        <TextField
          label={t('Adreça IPv6', 'Dirección IPv6', 'IPv6 address')}
          value={text}
          invalid={groups === undefined}
          onChange={setText}
        />
        <TextField
          label={t('Adreça MAC', 'Dirección MAC', 'MAC address')}
          value={mac}
          invalid={id === undefined}
          onChange={setMac}
        />
      </Controls>
      <dl className="grid gap-x-8 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
        {[
          {
            k: t('Forma més curta', 'Forma más corta', 'Shortest form'),
            v:
              groups === undefined
                ? t(
                    'no és una adreça IPv6',
                    'no es una dirección IPv6',
                    'not an IPv6 address',
                  )
                : compressV6(groups),
          },
          {
            k: t(
              "Adreça d'enllaç local EUI-64",
              'Dirección de enlace local EUI-64',
              'EUI-64 link-local address',
            ),
            v:
              link ??
              t(
                'no és una adreça MAC',
                'no es una dirección MAC',
                'not a MAC address',
              ),
          },
          {
            k: t('Abast', 'Alcance', 'Scope'),
            v:
              groups === undefined
                ? t('desconegut', 'desconocido', 'unknown')
                : scopeOf(groups, t),
          },
          {
            k: t('Forma completa', 'Forma completa', 'Full form'),
            v:
              groups === undefined
                ? t('desconeguda', 'desconocida', 'unknown')
                : groups.map((g) => g.toString(16).padStart(4, '0')).join(':'),
          },
        ].map((r) => (
          <div key={r.k} className="min-w-0">
            <dt className="text-[0.92rem] text-soft">{r.k}</dt>
            <dd className="num text-[1.15rem] font-semibold break-words">
              {r.v}
            </dd>
          </div>
        ))}
      </dl>
    </Figure>
  )
}
