import { Eq } from '@/components/Tex.tsx'
import { Table } from '@/components/blocks.tsx'
import { useTitle } from '@/lib/use-title.ts'

const tex = String.raw

const FORMULAS = [
  {
    title: 'Policing',
    path: '/policing',
    items: [
      { name: 'Increment', eq: tex`I = L_{\text{packet}} / r` },
      { name: 'Level found', eq: tex`X' = X - (t - \text{LCT})` },
      {
        name: 'Minimum tolerance to pass all packets',
        eq: tex`L = \max X', \ \text{accepting all}`,
      },
      {
        name: 'Shaper wait at head (k tokens available)',
        eq: tex`\max(0,\ n - k)/r`,
      },
      {
        name: 'Next accepted / regular arrival',
        eq: tex`t \ge \text{LCT} + X - L, \quad t > \text{LCT} + X`,
      },
      {
        name: 'Sustained tolerance for a burst of M packets',
        eq: tex`L_s = (M-1)(I_s - I_p)`,
      },
      {
        name: 'Multiplexing gain',
        eq: tex`G = \sum r_{\text{peak}} \big/ \sum r_{\text{mean}}`,
      },
      {
        name: 'Committed and excess bursts',
        eq: tex`B_c = \text{CIR}\cdot T_c, \quad B_e = \text{EIR}\cdot T_c`,
      },
    ],
  },
  {
    title: 'Access',
    path: '/access',
    items: [
      {
        name: 'Received power',
        eq: tex`P_{rx} = P_{tx} - 10\log_{10}N - \alpha d - L`,
      },
      {
        name: 'Shannon capacity',
        eq: tex`C = B\log_2(1 + 10^{\text{SNR}/10})`,
      },
      {
        name: 'Optical bandwidth in Hz',
        eq: tex`B = c/\lambda_{\min} - c/\lambda_{\max}`,
      },
      {
        name: 'Total fibre length (splitter at d)',
        eq: tex`F = d + N\,(D - d)`,
      },
      { name: 'Symbol rate', eq: tex`R/\log_2 M` },
      {
        name: 'Rate of one GEM fragment',
        eq: tex`8\cdot\text{bytes} / (125\ \mu\text{s}\cdot N_{\text{GEM}})`,
      },
    ],
  },
  {
    title: 'Wi-Fi',
    path: '/airtime',
    items: [
      {
        name: '802.11 exchange time',
        eq: tex`\text{DIFS} + \tfrac{\text{CW}}{2}t_s + T_d + \text{SIFS} + T_a`,
      },
      {
        name: '802.11b frame (short preamble, µs)',
        eq: tex`96 + 8\cdot\text{bytes}/R`,
      },
      {
        name: '802.11g frame (µs)',
        eq: tex`26 + 4\lceil (22 + 8\cdot\text{bytes})/4R \rceil`,
      },
      {
        name: 'Frames per TXOP',
        eq: tex`\max\left(1, \left\lfloor \tfrac{\text{TXOP} + \text{SIFS}}{T_d + T_a + 2\,\text{SIFS}} \right\rfloor\right)`,
      },
      {
        name: 'Jain fairness index',
        eq: tex`\left(\sum x\right)^2 \big/ \left(N\sum x^2\right)`,
      },
      {
        name: 'Busy slot and success probability',
        eq: tex`1-(1-\tau)^n, \quad \tfrac{n\tau(1-\tau)^{n-1}}{P_{tr}}`,
      },
    ],
  },
  {
    title: 'Sharing and SDH',
    path: '/rings',
    items: [
      {
        name: 'Fair share of a link',
        eq: tex`\left(C - \sum\text{settled}\right) \big/ N_{\text{open}}`,
      },
      {
        name: 'Required STM-1 frames',
        eq: tex`\left\lceil \tfrac{1}{3}\left(\left\lceil \tfrac{\text{TUG-2}}{7}\right\rceil + \text{VC-3}\right)\right\rceil`,
      },
    ],
  },
] as const

const GLOSSARY: ReadonlyArray<readonly [string, string, string]> = [
  ['access network', "xarxa d'accés", 'Links between the exchange and homes'],
  [
    'admission control',
    "control d'admissió (CAC)",
    'Deciding whether a new connection may enter',
  ],
  [
    'policing',
    'control de trànsit, policia',
    'Checking each packet against the contract',
  ],
  ['shaping', 'conformació de trànsit', 'Delaying packets to fit the contract'],
  [
    'leaky bucket',
    'galleda foradada, leaky bucket',
    'Policer with a level that drains at a constant rate',
  ],
  [
    'jumping window',
    'finestra saltant',
    'Policer with a fixed quota per time window',
  ],
  [
    'peak rate, mean rate',
    'velocitat de pic, velocitat mitjana',
    'Highest and average rate of a flow',
  ],
  ['tolerated zone', 'zona de tolerància', 'Early arrival still accepted'],
  [
    'multiplexing gain',
    'guany de multiplexatge',
    'Sum of peak rates over sum of mean rates',
  ],
  ['fair share', 'repartiment just', 'Max-min fair division of a link'],
  ['ring', 'anell', 'Topology with two paths between any two nodes'],
  ['cut', 'tall', 'Failed span between two ring nodes'],
  ['utilisation', 'ocupació, eficiència', 'Carried rate over line rate'],
  ['splitter', 'divisor òptic, splitter', 'Passive optical power divider'],
  [
    'optical budget',
    'balanç de potència',
    'Transmitted power minus all link losses',
  ],
  ['subscriber loop', "bucle d'abonat", 'Copper pair serving one home'],
  ['incumbent', 'operador dominant', 'Operator that owns the last mile'],
  ['throughput', 'velocitat efectiva, throughput', 'Useful bits per second'],
  ['collision', 'col·lisió', 'Two transmissions at once on a shared channel'],
  [
    'hidden station',
    'terminal ocult',
    'Station outside the sender sensing range',
  ],
  ['switch', 'commutador', 'Forwards frames by MAC address'],
  [
    'link aggregation',
    "agregació d'enllaços",
    'Parallel cables bundled as one logical link',
  ],
  ['forwarding table', "taula d'encaminament", 'Prefixes and next hops'],
  [
    'gateway',
    "passarel·la, porta d'enllaç",
    'Router leading out of the subnet',
  ],
  [
    'frame, packet, segment',
    'trama, paquet, segment',
    'Protocol units at layers 2, 3, and 4',
  ],
]

export function ReferencePage() {
  useTitle('Reference')
  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-10 sm:px-6 sm:pt-12">
      <h1 className="text-[2.6rem] sm:text-[3.6rem]">Reference</h1>
      <section className="mt-10">
        <h2 className="text-[1.9rem]">Formulas</h2>
        <div className="mt-5 grid gap-x-12 gap-y-9 md:grid-cols-2">
          {FORMULAS.map((group) => (
            <section key={group.title} className="min-w-0">
              <h3 className="text-[1.35rem]">{group.title}</h3>
              <dl className="mt-2">
                {group.items.map((item) => (
                  <div key={item.name} className="border-t border-line py-2">
                    <dt className="text-[1rem] text-soft">{item.name}</dt>
                    <dd>
                      <Eq>{item.eq}</Eq>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>
      <section className="mt-14 space-y-9">
        <h2 className="text-[1.9rem]">Numbers</h2>
        <Table
          caption="Wi-Fi rates, bits per 4 µs symbol"
          head={['Mbit/s', '6', '9', '12', '18', '24', '36', '48', '54']}
          rows={[['Bits', '24', '36', '48', '72', '96', '144', '192', '216']]}
        />
        <Table
          caption="Header and overhead sizes"
          head={['Element', 'Bytes']}
          rows={[
            ['Wi-Fi MAC header and FCS', '28'],
            ['LLC/SNAP', '8'],
            ['ACK or CTS', '14'],
            ['RTS', '20'],
            ['A-MSDU subheader', '14, then pad to 4 except the last'],
            ['Ethernet header and FCS', '18'],
            ['Ethernet preamble and gap', '20'],
            ['IPv4, IPv6, UDP, TCP headers', '20, 40, 8, 20'],
          ]}
        />
        <Table
          caption="SDH"
          head={['Container', 'Mbit/s', 'Per TUG-2', 'Per STM-1']}
          rows={[
            ['VC-11', '1.544', '4', '84'],
            ['VC-12', '2.048', '3', '63'],
            ['VC-2', '6.312', '1', '21'],
            ['VC-3', '34.368 or 44.736', '7 TUG-2 each', '3'],
            ['VC-4', '139.264', '', '1'],
          ]}
        />
      </section>
      <section className="mt-14">
        <h2 className="mb-4 text-[1.9rem]">Catalan exam vocabulary</h2>
        <Table
          caption="English-Catalan exam vocabulary"
          hideCaption
          head={['English', 'Catalan', 'Meaning']}
          rows={GLOSSARY}
        />
      </section>
    </div>
  )
}
