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
import { linear } from '@/lib/scale.ts'

const HOSTS = ['A', 'B', 'C', 'D'] as const
type Host = (typeof HOSTS)[number]

/** Send frames and watch the table fill. */
export function SwitchFigure() {
  const [device, setDevice] = useState<'switch' | 'hub'>('switch')
  const [table, setTable] = useState<Array<SwitchEntry>>([])
  const [src, setSrc] = useState<Host>('A')
  const [dst, setDst] = useState<Host | 'broadcast'>('B')
  const [out, setOut] = useState<{
    from: number
    ports: ReadonlyArray<number>
    text: string
  }>()

  const send = () => {
    const port = HOSTS.indexOf(src) + 1
    const others = [1, 2, 3, 4].filter((p) => p !== port)
    if (device === 'hub') {
      setOut({
        from: port,
        ports: others,
        text: 'A hub repeats every bit on every other port. All four hosts share one collision domain.',
      })
      return
    }
    const result = switchFrame(table, 4, { src, dst, port })
    setTable(result.table)
    const learned = result.learned
      ? `Learns that ${src} is on port ${String(port)}. `
      : ''
    const { action } = result
    setOut(
      action.kind === 'flood'
        ? {
            from: port,
            ports: action.ports,
            text: `${learned}${dst === 'broadcast' ? 'A broadcast goes' : `${dst} is not in the table, so the frame goes`} out of every other port.`,
          }
        : {
            from: port,
            ports: action.kind === 'forward' ? [action.port] : [],
            text:
              action.kind === 'forward'
                ? `${learned}${dst} is on port ${String(action.port)}, so only that port carries the frame.`
                : `${learned}The destination is on the port the frame came from. It is dropped.`,
          },
    )
  }

  return (
    <Figure title="Send a frame, watch the table">
      <Canvas
        height={218}
        label={out === undefined ? 'Four hosts on one device.' : out.text}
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
                style={{ fontSize: 17 }}
              >
                {device}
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
          { label: 'frame comes in', color: 'var(--s1)' },
          { label: 'frame goes out', color: 'var(--s2)' },
        ]}
      />
      <Controls>
        <Segmented
          label="From"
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
          label="To"
          value={dst}
          options={[
            ...HOSTS.filter((h) => h !== src).map((h) => ({
              value: h,
              label: h,
            })),
            { value: 'broadcast', label: 'Broadcast' },
          ]}
          onChange={setDst}
        />
      </Controls>
      <Actions>
        <Button primary onClick={send}>
          Send the frame
        </Button>
        <Button
          onClick={() => {
            setTable([])
            setOut(undefined)
          }}
        >
          Clear the table
        </Button>
        <Button
          onClick={() => {
            setDevice(device === 'hub' ? 'switch' : 'hub')
            setTable([])
            setOut(undefined)
          }}
        >
          Swap for a {device === 'hub' ? 'switch' : 'hub'}
        </Button>
      </Actions>
      <p aria-live="polite" className="min-h-[3.2em] sm:min-h-[1.6em]">
        {out?.text ?? 'Nothing sent yet.'}
      </p>
      <Readings
        items={
          device === 'hub'
            ? [{ label: 'Address table', value: 'none' }]
            : HOSTS.map((h) => ({
                label: `Address ${h}`,
                value:
                  table.find((e) => e.mac === h) === undefined
                    ? 'unknown'
                    : `port ${String(table.find((e) => e.mac === h)?.port ?? '')}`,
              }))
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
  const [root, setRoot] = useState(1)
  const [down, setDown] = useState<ReadonlyArray<string>>([])
  // The chosen root gets the lowest priority value; the rest keep their order.
  const rank = (b: number) => (b === root ? 0 : b)
  const alive = TRUNKS.filter((t) => !down.includes(t.id))
  const { roles, roots } = spanningTree(
    BRIDGES.map((b) => rank(b.id)),
    alive.map((t) => ({ ...t, ends: [rank(t.ends[0]), rank(t.ends[1])] })),
  )
  const isRoot = (b: number) => roots.includes(rank(b))
  const blocked = alive.filter((t) =>
    [...(roles.get(t.id)?.values() ?? [])].includes('blocked'),
  )
  return (
    <Figure title="Five links, one tree">
      <Canvas
        height={256}
        label={`${roots.length > 1 ? 'Roots are switches' : 'Root is switch'} ${list(BRIDGES.filter((b) => isRoot(b.id)).map((b) => b.id))}. Blocked links: ${blocked.length === 0 ? 'none' : list(blocked.map((t) => t.id))}.`}
      >
        {(w) => {
          const at = (id: number) => {
            const b = BRIDGES.find((o) => o.id === id)
            return [(b?.x ?? 0) * w, b?.y ?? 0] as const
          }
          return (
            <>
              {TRUNKS.map((t) => {
                const [x1, y1] = at(t.ends[0])
                const [x2, y2] = at(t.ends[1])
                const dead = down.includes(t.id)
                const role = roles.get(t.id)
                const shut = blocked.includes(t)
                return (
                  <g key={t.id}>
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
                      : t.ends.map((end, i) => {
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
          ? `The network has split into ${String(roots.length)} parts, and each elects its own root, in yellow.`
          : 'The yellow switch is the root.'}{' '}
        R marks a root port, D a designated port and the red cross a blocked
        one.
      </p>
      <Controls>
        <Segmented
          label="Lowest bridge ID"
          value={root}
          options={BRIDGES.map((b) => ({
            value: b.id,
            label: `Switch ${String(b.id)}`,
          }))}
          onChange={setRoot}
        />
        <fieldset>
          <legend className="mb-1.5 text-[0.95rem]">Unplug a link</legend>
          <div className="flex flex-wrap gap-1.5">
            {TRUNKS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={down.includes(t.id)}
                onClick={() => {
                  setDown(
                    down.includes(t.id)
                      ? down.filter((d) => d !== t.id)
                      : [...down, t.id],
                  )
                }}
                className="num min-h-10 rounded-md border border-edge bg-raised px-3 py-1 text-[0.95rem] font-medium hover:border-ink aria-pressed:border-bad aria-pressed:line-through"
              >
                {t.id}
              </button>
            ))}
          </div>
        </fieldset>
      </Controls>
      <Readings
        items={[
          { label: 'Links up', value: String(alive.length) },
          {
            label: 'Links blocked',
            value:
              blocked.length === 0 ? 'none' : list(blocked.map((t) => t.id)),
          },
        ]}
      />
    </Figure>
  )
}

/** Every byte an Ethernet payload drags along. */
export function FrameFigure() {
  const [payload, setPayload] = useState(100)
  const [tagged, setTagged] = useState(false)
  const { padding, frame, wire } = wireBytes(payload, tagged)
  const fields = [
    { name: 'Preamble', bytes: 8, color: 'var(--edge)' },
    { name: 'Addresses', bytes: 12, color: 'var(--s4)' },
    ...(tagged ? [{ name: 'VLAN tag', bytes: 4, color: 'var(--brand)' }] : []),
    { name: 'Type', bytes: 2, color: 'var(--s2)' },
    { name: 'Payload', bytes: payload, color: 'var(--s1)' },
    ...(padding > 0
      ? [{ name: 'Padding', bytes: padding, color: 'var(--line)' }]
      : []),
    { name: 'FCS', bytes: 4, color: 'var(--s3)' },
    { name: 'Gap', bytes: 12, color: 'var(--edge)' },
  ]
  return (
    <Figure title="From payload to wire">
      <Canvas height={56} label={`${String(wire)} bytes on the wire.`}>
        {(w) => {
          let at = 0
          return fields.map((f) => {
            const from = at
            at += f.bytes
            return (
              <rect
                key={f.name}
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
          <li key={f.name} className="num flex items-center gap-2">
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
          label="Payload"
          value={payload}
          min={1}
          max={1500}
          format={(v) => `${String(v)} bytes`}
          onChange={setPayload}
        />
        <Segmented
          label="802.1Q tag"
          value={tagged ? 'yes' : 'no'}
          options={[
            { value: 'no', label: 'Untagged' },
            { value: 'yes', label: 'Tagged' },
          ]}
          onChange={(v) => {
            setTagged(v === 'yes')
          }}
        />
      </Controls>
      <Readings
        items={[
          { label: 'Frame, addresses to FCS', value: `${String(frame)} bytes` },
          { label: 'Time on the wire', value: `${String(wire)} byte times` },
          { label: 'Efficiency', value: percent(payload / wire) },
          {
            label: 'Payload rate at 1 Gbit/s',
            value: `${fix((1000 * payload) / wire, 0)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

/** Will the sender still be talking when the collision comes back? */
export function CollisionFigure() {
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
      title="Hear the collision or never know"
      note="Signals travel at 200 m/µs. The far station starts just before the frame reaches it, which is the worst case. Repeaters would add delay."
    >
      <Canvas
        height={226}
        label={`Sending lasts ${fix(send)} microseconds, the collision returns after ${fix(back)}.`}
      >
        {(w) => {
          const x = linear([0, 1], [70, w - 70])
          const y = linear([0, until], [30, 210])
          return (
            <>
              <text x={x(0)} y={16} textAnchor="middle" className="strong">
                Sender
              </text>
              <text x={x(1)} y={16} textAnchor="middle" className="strong">
                Far station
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
                back at {fix(back)} µs
              </text>
              <text
                x={x(0.5)}
                y={y(back / 4) - 8}
                textAnchor="middle"
                className="soft halo"
              >
                frame
              </text>
              <text
                x={x(0.78)}
                y={y(back * 0.6) + 20}
                textAnchor="middle"
                className="soft halo"
              >
                collision
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label="Distance"
          value={metres}
          min={50}
          max={2500}
          step={50}
          format={(v) => `${String(v)} m`}
          onChange={setMetres}
        />
        <Slider
          label="Frame"
          value={bytes}
          min={64}
          max={1518}
          step={2}
          format={(v) => `${String(v)} bytes`}
          onChange={setBytes}
        />
        <Segmented
          label="Line rate"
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
            label: 'The sender',
            value: heard ? 'hears the collision' : 'thinks all went well',
            tone: heard ? 'ok' : 'bad',
          },
          {
            label: 'Shortest safe frame here',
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
  return (
    <Figure title="One broadcast, two networks on the same cables">
      <Canvas
        height={204}
        label={`Broadcast from ${from} reaches ${heard.length === 0 ? 'nobody' : list(heard)}.`}
      >
        {(w) => {
          const sx = (sw: 1 | 2) => (sw === 1 ? w * 0.26 : w * 0.74)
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
              <text x={w / 2} y={46} textAnchor="middle" className="halo">
                {!crosses
                  ? 'VLAN 20 not allowed'
                  : trunk
                    ? `tag ${String(vlan)}`
                    : 'no tag'}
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
                    x={sx(s) - 44}
                    y={40}
                    width={88}
                    height={44}
                    rx={7}
                    fill="var(--ink)"
                  />
                  <text
                    x={sx(s)}
                    y={67}
                    textAnchor="middle"
                    className="strong"
                    style={{ fill: 'var(--bg)' }}
                  >
                    switch {s}
                  </text>
                </g>
              ))}
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Segmented
          label="Broadcast from"
          value={from}
          options={MEMBERS.map((m) => ({
            value: m.name,
            label: `${m.name}, VLAN ${String(m.vlan)}`,
          }))}
          onChange={setFrom}
        />
        <Segmented
          label="Link between switches"
          value={trunk ? 'trunk' : 'access'}
          options={[
            { value: 'trunk', label: 'Trunk, tagged' },
            { value: 'access', label: 'Access port, VLAN 10' },
          ]}
          onChange={(v) => {
            setTrunk(v === 'trunk')
          }}
        />
      </Controls>
      <Readings
        items={[
          {
            label: 'Who receives it',
            value: heard.length === 0 ? 'nobody' : list(heard),
          },
          {
            label: 'To reach the other VLAN',
            value: 'through a router',
          },
        ]}
      />
    </Figure>
  )
}

const ARP = {
  local: {
    label: '192.168.1.20, same subnet',
    ask: 'Who has 192.168.1.20?',
    hops: [
      {
        name: 'PC to server',
        ether: ['pc', 'server'],
        ip: ['192.168.1.10', '192.168.1.20'],
      },
    ],
  },
  remote: {
    label: '10.0.5.7, another subnet',
    ask: 'Who has 192.168.1.1, the gateway?',
    hops: [
      {
        name: 'PC to router',
        ether: ['pc', 'router port 1'],
        ip: ['192.168.1.10', '10.0.5.7'],
      },
      {
        name: 'Router to server',
        ether: ['router port 2', 'server'],
        ip: ['192.168.1.10', '10.0.5.7'],
      },
    ],
  },
} as const

/** MAC addresses change at every router, IP addresses do not. */
export function ArpFigure() {
  const [where, setWhere] = useState<keyof typeof ARP>('remote')
  const { ask, hops } = ARP[where]
  return (
    <Figure title="Which address does the PC ask for?">
      <Segmented
        label="192.168.1.10/24 sends a packet to"
        value={where}
        options={[
          { value: 'local', label: ARP.local.label },
          { value: 'remote', label: ARP.remote.label },
        ]}
        onChange={setWhere}
      />
      <div aria-live="polite" className="space-y-3">
        <p>
          ARP broadcast: <strong className="font-semibold">{ask}</strong>
        </p>
        <div className="scroll-x">
          <table className="num w-full border-collapse text-[1rem]">
            <thead>
              <tr className="text-left">
                {[
                  'Hop',
                  'MAC source',
                  'MAC destination',
                  'IP source',
                  'IP destination',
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
                <tr key={h.name}>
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
      title="Several inputs, one output"
      note="Every port runs at 1 Gbit/s and every sender wants port 4. Each output queue holds 1000 kB."
    >
      <Canvas
        height={222}
        label={`${plural(senders, 'port')} sending to port 4. Its queue holds ${trim(queued, 0)} of 1000 kilobytes and ${trim(lost, 0)} have been lost.`}
      >
        {(w) => {
          const side = Math.min(120, w * 0.25)
          const left = w * 0.36
          const middle = w * 0.28
          const right = w - side
          return (
            <>
              <text x={0} y={16} className="soft">
                In
              </text>
              <text x={right} y={16} className="soft">
                Out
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
                      port {i + 1}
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
                      queue {i + 1}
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
                MAC table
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
                fabric
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Segmented
          label="Hosts sending to port 4"
          value={senders}
          options={[1, 2, 3].map((v) => ({ value: v, label: String(v) }))}
          onChange={setSenders}
        />
        <Segmented
          label="When the queue is nearly full"
          value={pause ? 'pause' : 'drop'}
          options={[
            { value: 'drop', label: 'Keep receiving' },
            { value: 'pause', label: 'Send PAUSE' },
          ]}
          onChange={(v) => {
            setPause(v === 'pause')
          }}
        />
        <Slider
          label="Time since they started"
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
            label: 'Arrives for port 4',
            value: `${String(holding ? 1 : senders)} Gbit/s`,
          },
          { label: 'Leaves by port 4', value: '1 Gbit/s' },
          { label: 'Waiting in the queue', value: `${trim(queued, 0)} kB` },
          {
            label: 'Lost so far',
            value: `${trim(lost, 0)} kB`,
            tone: lost > 0 ? 'bad' : 'ok',
          },
        ]}
      />
    </Figure>
  )
}
