import {
  gemPlan,
  reachKm,
  receivedDbm,
  shannonGbps,
  spectrumGhz,
  splitterLossDb,
} from '@/domain/access.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { fix, tn, trim } from '@/lib/format.ts'
import { choose, exact, number, open, sample, until } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng): Array<Part> => [
  choose(
    rng,
    'Why does upstream traffic in a GPON need TDMA when downstream does not?',
    [
      'All homes share one wavelength towards one receiver, so their bursts must not overlap there',
      'The splitter only works in one direction',
      'Upstream lasers are too weak to use at the same time',
      'Downstream traffic uses one wavelength per home',
    ],
    'Downstream there is a single transmitter, which already puts its frames in order. Upstream there are many, and the splitter merges their light onto one receiver.',
  ),
  choose(
    rng,
    'What does ranging fix?',
    [
      'The different flight times of homes at different distances',
      'The different optical power received from each home',
      'Congestion when all homes send at once',
      'Dispersion in long fibres',
    ],
    'Each home gets an extra delay so that all appear equally far away. Then the time slots granted by the exchange arrive one after another.',
  ),
  choose(
    rng,
    'Which network delivers all the light of a wavelength to one home, with no splitting loss?',
    ['WRPON', 'GPON', 'WPON', 'All three'],
    'A WRPON routes each wavelength with an arrayed waveguide grating. GPON and WPON both use a power splitter, which costs $10\\log_{10}N$ dB.',
  ),
  choose(
    rng,
    'Which of these gives very different downstream and upstream rates by design?',
    ['ADSL2+', 'WPON', 'WRPON', 'Point-to-point fibre'],
    'ADSL2+ reserves a narrow low band for upstream and everything above it for downstream.',
  ),
  choose(
    rng,
    'What limits VDSL2 and G.fast to short loops?',
    [
      'Attenuation and crosstalk at the high frequencies they use',
      'The number of tones a modem can number',
      'The 4 kHz voice channel',
      'The speed of light in copper',
    ],
    'Loss in copper grows with frequency. The extra megahertz only help over the last few hundred metres.',
  ),
  choose(
    rng,
    'An entrant installs its own OLT or DSLAM inside the incumbent exchange. What is it buying?',
    [
      'Direct access to the subscriber line',
      'Indirect access at a regional handover point',
      'A virtual operator contract',
      'Peering',
    ],
    'With direct access the entrant rents only the line and runs its own equipment. With indirect access the incumbent equipment carries the traffic to a handover point.',
  ),
  choose(
    rng,
    'Which order goes from the slowest to the fastest for a single home?',
    [
      'ADSL, ADSL2+, VDSL2, GPON, WRPON',
      'ADSL, VDSL2, ADSL2+, WRPON, GPON',
      'GPON, ADSL, ADSL2+, VDSL2, WRPON',
      'ADSL2+, ADSL, GPON, VDSL2, WRPON',
    ],
    'Up to 8, 24 and 200 Mbit/s on copper, then a share of 2.5 Gbit/s, then a wavelength of your own.',
  ),
  choose(
    rng,
    'An operator wants to sell the same rate up and down. Which pair cannot do it?',
    [
      'ADSL and ADSL2+',
      'VDSL2 and GPON',
      'WPON and WRPON',
      'GPON and point-to-point fibre',
    ],
    'ADSL fixes a narrow upstream band. The others can be configured either way: VDSL2 with its band plan, GPON by granting enough upstream slots, WDM with equal wavelengths.',
  ),
  open(
    'Compare direct and indirect access for an operator entering the market.',
    [
      'Direct: rents the line, installs its own equipment in each exchange.',
      'Direct: controls speed and quality, invests exchange by exchange.',
      'Indirect: uses the incumbent equipment and network up to a handover point.',
      'Indirect: quick wide coverage, small investment, little control over the product.',
    ],
  ),
  open('Explain how a GPON decides who may transmit upstream.', [
    'The exchange grants time slots; homes stay silent otherwise.',
    'Homes report how much they have queued (or the exchange infers it from idle slots).',
    'Dynamic bandwidth allocation shares slots by contract and demand.',
    'Ranging equalises distances so that granted bursts do not overlap.',
  ]),
  open('What changes from GPON to WPON, and from WPON to WRPON?', [
    'GPON: one wavelength per direction shared in time by all homes.',
    'WPON: one wavelength per home, so no sharing in time, but still a splitter and its loss.',
    'WRPON: a wavelength router instead of the splitter, so no splitting loss and no neighbour hears your traffic.',
    'Both WDM options need more lasers and are limited by the wavelengths per fibre.',
  ]),
]

export const accessDrills: ReadonlyArray<Drill> = [
  {
    id: 'optical-budget',
    unit: '/access',
    title: 'Optical power budget and Shannon capacity',
    asks: 'Received power, SNR, Shannon capacity, GPON vs WRPON',
    minutes: 12,
    make: (rng) => {
      const users = pick(rng, [32, 48, 64, 96])
      const km = int(rng, 6, 18)
      const loss = pick(rng, [0.25, 0.3, 0.35])
      const tx = int(rng, 1, 6)
      const extra = pick(rng, [1, 2, 3])
      const noise = -int(rng, 30, 34)
      const ghz = pick(rng, [40, 60, 75])
      const path = { txDbm: tx, km, dbPerKm: loss, ways: users, extraDb: extra }
      const rx = receivedDbm(path)
      const snr = rx - noise
      const total = shannonGbps(ghz, snr)
      const direct = receivedDbm({ ...path, ways: 1 }) - noise
      const routed = shannonGbps(ghz, direct)
      return {
        statement: [
          `A GPON serves ${String(users)} homes, all ${String(km)} km from the exchange. The laser emits ${String(tx)} dBm, the fibre loses ${trim(loss)} dB/km and the connectors ${String(extra)} dB in total. The receiver noise is ${fix(noise, 0)} dBm in a channel of ${String(ghz)} GHz.`,
        ],
        parts: [
          {
            ask: 'What power reaches each home?',
            check: number(rx, 'dBm'),
            solution: [
              {
                do: 'An ideal splitter divides the power equally.',
                eq: tex`10\log_{10} ${String(users)} = ${tn(splitterLossDb(users))}\text{ dB}`,
              },
              {
                do: 'Subtract every loss from the transmitted power.',
                eq: tex`P_{rx} = ${String(tx)} - ${tn(splitterLossDb(users))} - ${String(km)}\cdot ${tn(loss)} - ${String(extra)} = ${tn(rx)}\text{ dBm}`,
              },
            ],
          },
          {
            ask: 'What is the signal-to-noise ratio?',
            check: number(snr, 'dB'),
            solution: [
              {
                do: 'Subtract the noise floor in dB.',
                eq: tex`\text{SNR} = ${tn(rx)} - (${String(noise)}) = ${tn(snr)}\text{ dB}`,
              },
            ],
          },
          {
            ask: 'What is the maximum Shannon capacity of the channel?',
            check: number(total, 'Gbit/s'),
            solution: [
              {
                do: 'Convert SNR to a linear ratio and apply Shannon.',
                eq: tex`C = ${String(ghz)}\log_2\!\left(1 + 10^{${tn(snr / 10, 3)}}\right) = ${tn(total)}\text{ Gbit/s}`,
              },
            ],
          },
          {
            ask: 'What is the capacity per home in GPON?',
            check: number(total / users, 'Gbit/s'),
            solution: [
              {
                do: 'All homes share one wavelength in GPON.',
                eq: tex`\frac{${tn(total)}}{${String(users)}} = ${tn(total / users)}\text{ Gbit/s}`,
              },
            ],
          },
          {
            ask: 'What is the capacity per home in a WRPON with the same laser, fibre, and channel?',
            check: number(routed, 'Gbit/s'),
            solution: [
              {
                do: 'A wavelength router removes splitting loss.',
                eq: tex`\text{SNR} = ${tn(snr)} + ${tn(splitterLossDb(users))} = ${tn(direct)}\text{ dB}`,
              },
              {
                do: 'Each home gets the full channel.',
                eq: tex`C = ${String(ghz)}\log_2\!\left(1 + 10^{${tn(direct / 10, 3)}}\right) = ${tn(routed)}\text{ Gbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'optical-reach',
    unit: '/access',
    title: 'Cascaded splitters, reach, and WDM spacing',
    asks: 'Two splitting stages, maximum reach, WDM channel width',
    minutes: 9,
    make: (rng) => {
      const first = pick(rng, [2, 4, 8])
      const second = pick(rng, [8, 16])
      const tx = int(rng, 2, 6)
      const floor = -int(rng, 25, 29)
      const loss = pick(rng, [0.25, 0.3, 0.35])
      const extra = pick(rng, [1, 2, 3])
      const [low, high] = pick(rng, [
        [1530, 1565],
        [1470, 1610],
        [1260, 1360],
      ])
      const colours = pick(rng, [48, 80, 96])
      const ways = first * second
      const km = reachKm(
        { txDbm: tx, ways, dbPerKm: loss, extraDb: extra },
        floor,
      )
      const width = spectrumGhz(low, high) / colours
      return {
        statement: [
          `A passive network splits 1:${String(first)} in the street and then 1:${String(second)} in each building. The laser emits ${String(tx)} dBm and the receiver needs ${fix(floor, 0)} dBm. Fibre loses ${trim(loss)} dB/km and connectors ${String(extra)} dB in total.`,
        ],
        parts: [
          {
            ask: 'What do the two splitters lose together?',
            check: number(splitterLossDb(ways), 'dB'),
            solution: [
              {
                do: 'Cascaded ratios multiply, so their losses in decibels add.',
                eq: tex`10\log_{10}(${String(first)}\cdot ${String(second)}) = ${tn(splitterLossDb(ways))}\text{ dB}`,
              },
            ],
          },
          {
            ask: 'What is the maximum fibre reach?',
            check: number(km, 'km'),
            solution: [
              {
                do: 'Divide the remaining link margin by the attenuation per kilometre.',
                eq: tex`d = \frac{${String(tx)} - (${String(floor)}) - ${tn(splitterLossDb(ways))} - ${String(extra)}}{${tn(loss)}} = ${tn(km)}\text{ km}`,
              },
            ],
          },
          {
            ask: `The network upgrades to WDM with ${String(colours)} wavelengths between ${String(low)} and ${String(high)} nm. How wide is each channel? Take $c = 3\\cdot10^8$ m/s.`,
            check: number(width, 'GHz'),
            solution: [
              {
                do: 'Convert both band edges to frequencies and subtract.',
                eq: tex`B = \frac{c}{${String(low)}\text{ nm}} - \frac{c}{${String(high)}\text{ nm}} = ${tn(spectrumGhz(low, high) / 1000, 3)}\text{ THz}`,
              },
              {
                do: 'Divide equally across the channels.',
                eq: tex`\frac{${tn(spectrumGhz(low, high), 0)}}{${String(colours)}} = ${tn(width)}\text{ GHz}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'splitter-place',
    unit: '/access',
    title: 'Splitter placement and symbol rate',
    asks: 'Maximum split ratio, minimum feeder length, symbol rate',
    minutes: 11,
    make: (rng) => {
      const p = until(
        () => ({
          km: int(rng, 7, 14),
          tx: int(rng, 0, 4),
          floor: -int(rng, 21, 26),
          loss: pick(rng, [0.25, 0.3, 0.35]),
          extra: pick(rng, [1, 2, 4]),
          share: pick(rng, [0.3, 0.4, 0.5]),
        }),
        (d) => {
          const left = d.tx - d.floor - d.extra - d.km * d.loss
          const most = Math.floor(10 ** (left / 10))
          return most > 20 && most < 125 && Math.log2(most) % 1 > 0.1
        },
      )
      const left = p.tx - p.floor - p.extra - p.km * p.loss
      const most = Math.floor(10 ** (left / 10))
      const ways = 2 ** Math.floor(Math.log2(most))
      const cable = Math.round((ways * p.km * p.share) / 10) * 10
      const feeder = (ways * p.km - cable) / (ways - 1)
      const bits = pick(rng, [4, 6, 8])
      const gbps = pick(rng, [10, 25, 40, 50])
      return {
        statement: [
          `A WPON has a single splitter between the exchange and its homes, all ${String(p.km)} km away. The laser emits ${String(p.tx)} dBm, the receiver needs ${fix(p.floor, 0)} dBm, fibre loses ${trim(p.loss)} dB/km and connectors ${String(p.extra)} dB in total.`,
        ],
        parts: [
          {
            ask: 'By power alone, how many homes can the splitter feed at most?',
            check: exact(most, 'homes'),
            solution: [
              {
                do: 'Find the power margin left for splitting.',
                eq: tex`10\log_{10}N \le ${String(p.tx)} - (${String(p.floor)}) - ${String(p.extra)} - ${String(p.km)}\cdot ${tn(p.loss)} = ${tn(left)}\text{ dB}`,
              },
              {
                do: 'Invert the logarithm and round down.',
                eq: tex`N = \left\lfloor 10^{${tn(left / 10, 3)}} \right\rfloor = ${String(most)}`,
              },
            ],
          },
          {
            ask: 'Splitters are sold with 2, 4, 8, 16, 32, 64 or 128 outputs. Which one fits?',
            check: exact(ways, 'outputs'),
            solution: [{ do: 'The largest that does not exceed the limit.' }],
          },
          {
            ask: `All ${String(ways)} outputs are used. One fibre reaches the splitter and each home has its own from there. The company has ${String(cable)} km of fibre. How far from the exchange must the splitter be, at least?`,
            check: number(feeder, 'km'),
            solution: [
              {
                do: `Call $d$ the common stretch. Every home needs the remaining $${String(p.km)} - d$ for itself.`,
                eq: tex`d + ${String(ways)}\,(${String(p.km)} - d) \le ${String(cable)}`,
              },
              {
                do: 'Solve for $d$. The nearer the splitter is to the homes, the less fibre it takes.',
                eq: tex`d \ge \frac{${String(ways)}\cdot ${String(p.km)} - ${String(cable)}}{${String(ways - 1)}} = ${tn(feeder)}\text{ km}`,
              },
            ],
          },
          {
            ask: `Each wavelength carries ${String(gbps)} Gbit/s with ${String(2 ** bits)}-QAM. What is the symbol rate?`,
            check: number(gbps / bits, 'Gbaud'),
            solution: [
              {
                do: `Each of the ${String(2 ** bits)} symbols stands for ${String(bits)} bits.`,
                eq: tex`\frac{${String(gbps)}}{\log_2 ${String(2 ** bits)}} = \frac{${String(gbps)}}{${String(bits)}} = ${tn(gbps / bits)}\text{ Gbaud}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'gem-ports',
    unit: '/access',
    title: 'GEM fragment dimensioning',
    asks: 'Fragment rate, fragments per home, OLT ports',
    minutes: 8,
    make: (rng) => {
      const frame = pick(rng, [38144, 38400, 38656])
      const gems = pick(rng, [128, 256])
      const rate = pick(rng, [35, 45, 60, 80, 120])
      const homes = int(rng, 6, 20) * 20
      const plan = gemPlan(frame, gems, rate)
      const ports = Math.ceil(homes / plan.users)
      return {
        statement: [
          `A downstream GPON frame has room for ${String(frame)} bytes of data every 125 µs, divided into ${String(gems)} equal GEM fragments. A home always gets whole fragments. The operator sells ${String(rate)} Mbit/s to ${String(homes)} homes.`,
        ],
        parts: [
          {
            ask: 'What rate is one fragment per frame worth?',
            check: number(plan.granularityMbps, 'Mbit/s'),
            solution: [
              {
                do: 'Bits in a fragment, 8000 times a second.',
                eq: tex`\frac{${String(frame)}\cdot 8}{125\ \mu\text{s}\cdot ${String(gems)}} = ${tn(plan.granularityMbps, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: 'How many fragments does each home need?',
            check: number(plan.gemPerUser, 'fragments', 0),
            solution: [
              {
                do: 'Always round up.',
                eq: tex`\left\lceil \frac{${String(rate)}}{${tn(plan.granularityMbps, 3)}} \right\rceil = ${String(plan.gemPerUser)}`,
              },
            ],
          },
          {
            ask: 'How many homes fit on one port of the exchange?',
            check: number(plan.users, 'homes', 0),
            solution: [
              {
                do: 'Always round down.',
                eq: tex`\left\lfloor \frac{${String(gems)}}{${String(plan.gemPerUser)}} \right\rfloor = ${String(plan.users)}`,
              },
            ],
          },
          {
            ask: 'How many ports does the operator need?',
            check: number(ports, 'ports', 0),
            solution: [
              {
                do: 'Round up again.',
                eq: tex`\left\lceil \frac{${String(homes)}}{${String(plan.users)}} \right\rceil = ${String(ports)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'wavelength-plan',
    unit: '/access',
    title: 'WPON wavelength dimensioning',
    asks: 'Homes per fibre, required fibres, optical power gain',
    minutes: 8,
    make: (rng) => {
      const colours = pick(rng, [32, 64, 80, 96])
      const perFibre = colours / 2
      const homes = int(rng, 3, 7) * perFibre - pick(rng, [0, 3, 6])
      const fibres = Math.ceil(homes / perFibre)
      const gain = splitterLossDb(homes) - splitterLossDb(perFibre)
      return {
        statement: [
          `An operator replaces one GPON fibre that served ${String(homes)} homes with a WPON. Every home gets one wavelength in each direction, and a fibre carries ${String(colours)} wavelengths.`,
        ],
        parts: [
          {
            ask: 'How many homes can one fibre serve?',
            check: number(perFibre, 'homes', 0),
            solution: [
              {
                do: 'Two wavelengths per home.',
                eq: tex`${String(colours)} / 2 = ${String(perFibre)}`,
              },
            ],
          },
          {
            ask: 'How many fibres are needed?',
            check: number(fibres, 'fibres', 0),
            solution: [
              {
                do: 'Round up.',
                eq: tex`\lceil ${String(homes)} / ${String(perFibre)} \rceil = ${String(fibres)}`,
              },
            ],
          },
          {
            ask: `Each new fibre has a 1:${String(perFibre)} splitter. How much more power reaches a home than with the old 1:${String(homes)} splitter?`,
            check: number(gain, 'dB'),
            solution: [
              {
                do: 'Fewer homes per splitter, less loss.',
                eq: tex`10\log_{10}\frac{${String(homes)}}{${String(perFibre)}} = ${tn(gain)}\text{ dB}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'access-theory',
    unit: '/access',
    title: 'Access networks concepts',
    asks: 'Four short questions drawn from eleven',
    minutes: 8,
    make: (rng) => ({
      statement: [],
      parts: sample(rng, theory(rng), 4),
    }),
  },
]
