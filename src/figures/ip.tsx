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

const DEFAULT: Prefix = { network: 0, length: 0 }
const prefix = (text: string) => parsePrefix(text) ?? DEFAULT

/** Network and host bits, with everything that follows from the slash. */
export function SubnetFigure() {
  const [text, setText] = useState('192.168.10.77')
  const [length, setLength] = useState(26)
  const ip = parseIp(text)
  const shown = ip ?? parseIp('192.168.10.77') ?? 0
  const p = prefix(`${formatIp(shown)}/${String(length)}`)
  const info = describe(p)
  const bits = Array.from({ length: 32 }, (_, i) => (shown >>> (31 - i)) & 1)
  return (
    <Figure title="Move the slash">
      <Canvas
        height={(w) => (w < 560 ? 104 : 48)}
        label={
          ip === undefined
            ? 'No valid address yet.'
            : `${formatIp(shown)} with ${String(length)} network bits.`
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
        Yellow bits name the host. The rest name the network.
      </p>
      <Controls>
        <TextField
          label="Address"
          value={text}
          invalid={ip === undefined}
          onChange={setText}
        />
        <Slider
          label="Prefix length"
          value={length}
          min={8}
          max={30}
          format={(v) => `/${String(v)}`}
          onChange={setLength}
        />
      </Controls>
      <Readings
        items={[
          { label: 'Network', value: formatPrefix(p) },
          { label: 'Mask', value: info.mask },
          { label: 'First host', value: formatIp(info.first) },
          { label: 'Last host', value: formatIp(info.last) },
          { label: 'Broadcast', value: formatIp(info.broadcast) },
          { label: 'Usable hosts', value: String(info.hosts) },
        ].map((item) =>
          ip === undefined &&
          item.label !== 'Mask' &&
          item.label !== 'Usable hosts'
            ? { ...item, value: 'needs an address' }
            : item,
        )}
      />
    </Figure>
  )
}

/** Blocks of a /24, largest request first. */
export function PlanFigure() {
  const [lab, setLab] = useState(50)
  const [office, setOffice] = useState(25)
  const base = prefix('10.20.30.0/24')
  const plan = allocate(base, [
    { name: 'Lab', hosts: lab },
    { name: 'Office', hosts: office },
    { name: 'Cameras', hosts: 10 },
    { name: 'Router link', hosts: 2 },
  ])
  const colors = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)']
  const fitsAll = plan.every((r) => r.prefix !== undefined)
  return (
    <Figure title="Cutting up 10.20.30.0/24">
      <Canvas height={64} label="Address space from .0 to .255.">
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
              {['Subnet', 'Hosts', 'Block', 'Usable'].map((h) => (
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
                  {r.prefix === undefined ? 'no room' : formatPrefix(r.prefix)}
                </td>
                <td className="border-b border-line py-1.5 pr-4">
                  {r.prefix === undefined ? '' : describe(r.prefix).hosts}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Controls>
        <Slider
          label="Lab hosts"
          value={lab}
          min={5}
          max={126}
          format={String}
          onChange={setLab}
        />
        <Slider
          label="Office hosts"
          value={office}
          min={5}
          max={126}
          format={String}
          onChange={setOffice}
        />
      </Controls>
      {fitsAll ? null : (
        <p>
          The blocks no longer fit in a /24. Each one rounds up to a power of
          two.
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
  const [text, setText] = useState('172.16.8.25')
  const [off, setOff] = useState<ReadonlyArray<string>>([])
  const ip = parseIp(text)
  const table = ROUTES.filter((r) => !off.includes(r.id))
  const best = ip === undefined ? undefined : lookup(table, ip)
  return (
    <Figure title="The longest match wins">
      <div className="scroll-x">
        <table className="num w-full border-collapse text-[1rem]">
          <thead>
            <tr className="text-left">
              {['Installed', 'Destination', 'Next hop', 'Covers'].map((h) => (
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
                      aria-label={`Route ${formatPrefix(r.prefix)}`}
                      className={`block size-5 ${wins ? 'accent-[#14181d]' : 'accent-ink'}`}
                      onChange={() => {
                        setOff(
                          on ? [...off, r.id] : off.filter((o) => o !== r.id),
                        )
                      }}
                    />
                  </td>
                  <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
                    {r.prefix.length === 0 ? 'default' : formatPrefix(r.prefix)}
                  </td>
                  <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
                    {r.via ?? 'directly on eth0'}
                  </td>
                  <td className="border-b border-line py-1.5 pr-4">
                    {wins ? 'yes, used' : covers ? 'yes' : 'no'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Controls>
        <TextField
          label="Destination address"
          value={text}
          invalid={ip === undefined}
          onChange={setText}
        />
        <Segmented
          label="Or try"
          value={text}
          options={['172.16.8.25', '172.16.9.25', '10.0.0.40', '8.8.8.8'].map(
            (v) => ({ value: v, label: v }),
          )}
          onChange={setText}
        />
      </Controls>
      <Readings
        items={[
          {
            label: 'The packet goes to',
            value:
              ip === undefined
                ? 'type an address'
                : best === undefined
                  ? 'nowhere, network unreachable'
                  : (best.via ?? 'the host itself, by ARP'),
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
      readonly text: string
      readonly command: string
    }
  >
> = {
  nat: {
    wan: ['10.0.0.5:40001', '10.0.0.80:80'],
    back: ['10.0.0.80:80', '10.0.0.5:40001'],
    text: 'The gateway puts its own address on the way out and remembers the port. The server answers a neighbour it can reach.',
    command: 'iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE',
  },
  plain: {
    wan: ['192.168.50.20:5000', '10.0.0.80:80'],
    back: undefined,
    text: 'The request arrives. The server has no route to 192.168.50.0/24, so the answer leaves through its default gateway and is lost.',
    command: 'sysctl -w net.ipv4.ip_forward=1',
  },
  return: {
    wan: ['192.168.50.20:5000', '10.0.0.80:80'],
    back: ['10.0.0.80:80', '192.168.50.20:5000'],
    text: 'One route on the server fixes the way back. No address is rewritten.',
    command: 'ip route add 192.168.50.0/24 via 10.0.0.5',
  },
}

/** A request and its answer, with and without address translation. */
export function NatFigure() {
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
        {pair?.[0] ?? 'never arrives'}
      </td>
      <td className="border-b border-line py-1.5 pr-4 whitespace-nowrap">
        {pair?.[1] ?? ''}
      </td>
      <td className="border-b border-line py-1.5">{ok ? 'yes' : 'no'}</td>
    </tr>
  )
  return (
    <Figure
      title="Out is easy. Back needs a route."
      note="PC 192.168.50.20 sits behind a gateway whose outside address is 10.0.0.5. The web server is 10.0.0.80."
    >
      <Segmented
        label="Gateway"
        value={mode}
        options={[
          { value: 'plain', label: 'Only forwards' },
          { value: 'nat', label: 'Forwards with NAT' },
          { value: 'return', label: 'Forwards, server has a return route' },
        ]}
        onChange={setMode}
      />
      <div className="scroll-x">
        <table className="num w-full border-collapse text-[1rem]">
          <thead>
            <tr className="text-left">
              {['Leg', 'Source', 'Destination', 'Delivered'].map((h) => (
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
            {row('PC to gateway', lan, true)}
            {row('Gateway to server', wan, true)}
            {row('Server to gateway', back, back !== undefined)}
            {row(
              'Gateway to PC',
              back === undefined ? undefined : [lan[1], lan[0]],
              back !== undefined,
            )}
          </tbody>
        </table>
      </div>
      <div aria-live="polite" className="space-y-2">
        <p>{text}</p>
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
  readonly name: string
  readonly text: string
}

const TALKS: Readonly<
  Record<
    'dhcp' | 'dns',
    {
      readonly label: string
      readonly actors: ReadonlyArray<string>
      readonly messages: ReadonlyArray<Message>
    }
  >
> = {
  dhcp: {
    label: 'DHCP lease',
    actors: ['New host', 'DHCP server'],
    messages: [
      {
        from: 0,
        to: 1,
        name: 'Discover',
        text: 'From 0.0.0.0 to 255.255.255.255, UDP 68 to 67. The host has no address and knows nobody.',
      },
      {
        from: 1,
        to: 0,
        name: 'Offer',
        text: 'The server proposes an address, with mask, gateway, DNS servers and lease time.',
      },
      {
        from: 0,
        to: 1,
        name: 'Request',
        text: 'Broadcast again, so any other server that made an offer learns it was not chosen.',
      },
      {
        from: 1,
        to: 0,
        name: 'Ack',
        text: 'The lease starts now. The host tries to renew it at half its duration.',
      },
    ],
  },
  dns: {
    label: 'DNS lookup',
    actors: ['Host', 'Resolver', 'Root', '.org', 'example.org'],
    messages: [
      {
        from: 0,
        to: 1,
        name: 'www.example.org?',
        text: 'A recursive question: the host wants the final answer. UDP port 53.',
      },
      {
        from: 1,
        to: 2,
        name: 'ask root',
        text: 'The resolver starts at the top. Its own questions are iterative.',
      },
      {
        from: 2,
        to: 1,
        name: 'try .org',
        text: 'The root does not know the host. It refers the resolver to the .org servers.',
      },
      {
        from: 1,
        to: 3,
        name: 'ask .org',
        text: 'Same question, one level down.',
      },
      {
        from: 3,
        to: 1,
        name: 'try its server',
        text: 'Another referral, to the name servers of example.org.',
      },
      {
        from: 1,
        to: 4,
        name: 'ask it',
        text: 'This server is authoritative for the name.',
      },
      {
        from: 4,
        to: 1,
        name: 'A record',
        text: 'The address, and a TTL that says how long it may be cached.',
      },
      {
        from: 1,
        to: 0,
        name: 'answer',
        text: 'The resolver caches the record and replies. The next question is answered at once.',
      },
    ],
  },
}

/** Whether the last actor has to go by a shorter name. */
const narrowEnd = (actors: ReadonlyArray<string>, w: number) =>
  w < 560 && actors.length > 2

export function TalkFigure({ talk }: { readonly talk: 'dhcp' | 'dns' }) {
  const { label, actors, messages } = TALKS[talk]
  const [shown, setShown] = useState(1)
  const last = messages[shown - 1]
  return (
    <Figure title={label}>
      <Canvas
        height={messages.length * 36 + 46}
        label={messages
          .slice(0, shown)
          .map((m) => m.name)
          .join(', ')}
      >
        {(w) => {
          const half = (text: string) => text.length * 4.2
          const inset = Math.max(
            Math.min(70, w * 0.12),
            half(actors[0] ?? ''),
            narrowEnd(actors, w) ? 0 : half(actors.at(-1) ?? ''),
          )
          const x = (i: number) =>
            inset + (i / (actors.length - 1)) * (w - 2 * inset)
          const narrow = narrowEnd(actors, w)
          return (
            <>
              {actors.map((a, i) => (
                <g key={a}>
                  <text x={x(i)} y={15} textAnchor="middle" className="strong">
                    {narrow && a === 'example.org' ? 'its own' : a}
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
                        half(m.name),
                        Math.min(w - half(m.name), (x(m.from) + x(m.to)) / 2),
                      )}
                      y={y - 7}
                      textAnchor="middle"
                      className={now ? 'strong halo' : 'halo'}
                    >
                      {m.name}
                    </text>
                  </g>
                )
              })}
            </>
          )
        }}
      </Canvas>
      <p aria-live="polite" className="min-h-[4.8em] sm:min-h-[3.2em]">
        {last?.text}
      </p>
      <Actions>
        <Button
          primary
          onClick={() => {
            setShown(shown >= messages.length ? 1 : shown + 1)
          }}
        >
          {shown >= messages.length ? 'Start again' : 'Next message'}
        </Button>
      </Actions>
    </Figure>
  )
}

function scopeOf(groups: ReadonlyArray<number>): string {
  const first = groups[0] ?? 0
  if (groups.every((g) => g === 0)) return 'unspecified'
  if (groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1) {
    return 'loopback'
  }
  if ((first & 0xffc0) === 0xfe80) return 'link-local'
  if ((first & 0xfe00) === 0xfc00) return 'unique local'
  if ((first & 0xff00) === 0xff00) return 'multicast'
  if ((first & 0xe000) === 0x2000) return 'global unicast'
  return 'reserved or special'
}

export function V6Figure() {
  const [text, setText] = useState('2001:0db8:0000:0000:0a00:0000:0000:0042')
  const [mac, setMac] = useState('02:1a:4b:00:9c:07')
  const groups = expandV6(text)
  const id = eui64(mac)
  const link =
    id === undefined ? undefined : compressV6([0xfe80, 0, 0, 0, ...id])
  return (
    <Figure title="Write it short, read what it is">
      <Controls>
        <TextField
          label="IPv6 address"
          value={text}
          invalid={groups === undefined}
          onChange={setText}
        />
        <TextField
          label="MAC address"
          value={mac}
          invalid={id === undefined}
          onChange={setMac}
        />
      </Controls>
      <dl className="grid gap-x-8 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
        {[
          {
            k: 'Shortest form',
            v:
              groups === undefined ? 'not an IPv6 address' : compressV6(groups),
          },
          {
            k: 'EUI-64 link-local address',
            v: link ?? 'not a MAC address',
          },
          { k: 'Scope', v: groups === undefined ? 'unknown' : scopeOf(groups) },
          {
            k: 'Full form',
            v:
              groups === undefined
                ? 'unknown'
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
