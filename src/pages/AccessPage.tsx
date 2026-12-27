import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { gemPlan, receivedDbm, shannonGbps } from '@/domain/access.ts'
import {
  BudgetFigure,
  GemFigure,
  OwnerFigure,
  RangingFigure,
  ToneFigure,
} from '@/figures/access.tsx'
import { tn } from '@/lib/format.ts'

const tex = String.raw

const RX = receivedDbm({
  txDbm: 2,
  km: 8,
  dbPerKm: 0.35,
  ways: 32,
  extraDb: 1.5,
})
const SNR = RX + 32
const TOTAL = shannonGbps(80, SNR)
const PLAN = gemPlan(38400, 128, 75)

export function AccessPage() {
  return (
    <Lesson
      path="/access"
      lead="The last few kilometres are the most expensive part of any network, because every home needs its own. The whole subject is about how much of them can be shared."
      sections={[
        {
          id: 'copper',
          title: 'Copper: many slow channels',
          body: (
            <>
              <P>
                A telephone pair was built for 4 kHz of voice. ADSL uses the
                frequencies above, cut into tones 4.3125 kHz wide. Each tone
                carries from 0 to 15 bits per symbol, as many as its own noise
                allows, and there are 4000 data symbols per second. One more bit
                on one tone is worth 4 kbit/s.
              </P>
              <Eq>{tex`R = 4000 \cdot \sum_{\text{tones}} b_i`}</Eq>
              <ToneFigure />
              <P>
                Loss in copper grows with frequency and with length. That is why
                ADSL2+, which doubles the band, doubles the rate next to the
                exchange and gains nothing a few kilometres away. VDSL2 and
                G.fast go much higher in frequency and only work if fibre
                already comes close to the building.
              </P>
              <Table
                caption="Copper and cable"
                head={['Technology', 'Band', 'Best downstream rate', 'Where']}
                rows={[
                  ['ADSL', '1.1 MHz', '8 Mbit/s', 'Exchange, up to about 5 km'],
                  ['ADSL2+', '2.2 MHz', '24 Mbit/s', 'Exchange, under 2 km'],
                  [
                    'VDSL2',
                    '30 MHz',
                    '200 Mbit/s, both ways together',
                    'Street cabinet, hundreds of metres',
                  ],
                  [
                    'G.fast',
                    '106 or 212 MHz',
                    '1 Gbit/s, both ways together',
                    'Building, under 250 m',
                  ],
                  [
                    'DOCSIS 3.0',
                    '108 to 1002 MHz',
                    'About 1 Gbit/s, shared',
                    'Coaxial tree of the TV operator',
                  ],
                  [
                    'DOCSIS 3.1',
                    'up to 1.2 GHz',
                    '10 Gbit/s, shared',
                    'Same tree, upstream 1 Gbit/s',
                  ],
                  [
                    'DOCSIS 4.0',
                    'up to 1.8 GHz',
                    '10 Gbit/s, shared',
                    'Same tree, upstream 6 Gbit/s',
                  ],
                ]}
              />
              <P>
                In a cable network the coaxial tree is shared by a whole
                neighbourhood. The upstream band sits at the bottom of the
                spectrum, where noise from every home adds up.
              </P>
            </>
          ),
        },
        {
          id: 'pon',
          title: 'Passive optical networks',
          body: (
            <>
              <P>
                {tex`One fibre leaves the exchange (OLT), a piece of glass with no power supply splits the light, and each home (ONT) gets its share. Splitting is where the power goes: dividing by $N$ costs $10\log_{10}N$ decibels, about 3 dB for each doubling.`}
              </P>
              <Eq>
                {tex`P_{rx} = P_{tx} - 10\log_{10}N - \alpha d - L_{\text{joints}} \qquad C = B\log_2\!\left(1 + 10^{\text{SNR}/10}\right)`}
              </Eq>
              <Predict
                question="A GPON doubles its homes from 32 to 64. What hurts each home more?"
                options={[
                  'The 3 dB lost in the larger splitter',
                  'Having to share the wavelength with twice as many',
                  'Both hurt the same',
                ]}
                answer={1}
                why="At a good SNR, 3 dB take away about 1 bit/s per hertz out of 6 or 8. Sharing with twice as many cuts the rate of each home in half. Try it below."
              />
              <BudgetFigure />
              <Table
                caption="Three ways to use the same fibre"
                head={['', 'GPON', 'WPON', 'WRPON']}
                rows={[
                  [
                    'Wavelengths',
                    'one down, one up, for all',
                    'one per home and direction',
                    'one per home and direction',
                  ],
                  [
                    'In the street',
                    'splitter',
                    'splitter',
                    'wavelength router',
                  ],
                  [
                    'Splitting loss',
                    '$10\\log_{10}N$',
                    '$10\\log_{10}N$',
                    'none',
                  ],
                  ['Rate per home', '$C/N$', '$C$', '$C$, with better SNR'],
                  [
                    'Limited by',
                    'sharing in time',
                    'wavelengths per fibre',
                    'wavelengths per fibre',
                  ],
                ]}
              />
              <Worked
                title="A budget from end to end"
                problem="32 homes, 8 km from the exchange. Laser 2 dBm, fibre 0.35 dB/km, joints 1.5 dB, noise −32 dBm in 80 GHz. What can a GPON give each home at best?"
                steps={[
                  {
                    do: 'Power that arrives.',
                    eq: tex`P_{rx} = 2 - 10\log_{10}32 - 8\cdot 0.35 - 1.5 = ${tn(RX)}\text{ dBm}`,
                  },
                  {
                    do: 'Signal over noise, still in decibels.',
                    eq: tex`\text{SNR} = ${tn(RX)} + 32 = ${tn(SNR)}\text{ dB}`,
                  },
                  {
                    do: 'Shannon wants it in linear units.',
                    eq: tex`C = 80\log_2(1 + 10^{${tn(SNR / 10, 3)}}) = ${tn(TOTAL)}\text{ Gbit/s}`,
                  },
                  {
                    do: 'All homes share the wavelength.',
                    eq: tex`${tn(TOTAL)}/32 = ${tn(TOTAL / 32)}\text{ Gbit/s}`,
                  },
                ]}
              />
              <P>
                The budget also reads the other way. Fix the distance, and what
                is left over says how many homes the splitter may feed. Then
                there is where to put it. With one shared fibre of length $d$
                and $N$ homes at a distance $D$, the cable to lay is
              </P>
              <Eq>{tex`F = d + N\,(D - d)`}</Eq>
              <P>
                A splitter close to the homes saves almost all of it. That is
                why it hangs in the street and not in the exchange.
              </P>
              <P>
                The bit rate is not the speed at which light changes. A
                modulation with $M$ symbols says $\log_2 M$ bits with each one,
                so the laser only has to change $R/\log_2 M$ times per second.
                That number is the **symbol rate**, in baud.
              </P>
              <P>
                With WDM the band is cut into channels. The width of a band
                given in nanometres is a difference of **frequencies**:
              </P>
              <Eq>
                {tex`B_{\text{total}} = \frac{c}{\lambda_{\min}} - \frac{c}{\lambda_{\max}}`}
              </Eq>
            </>
          ),
        },
        {
          id: 'gem',
          title: 'Sharing a GPON in time',
          body: (
            <>
              <P>
                Downstream, the exchange sends one frame every 125 µs and every
                home hears all of it. The payload travels in GEM fragments that
                carry the number of their owner. Each home keeps its own and
                ignores the rest, so the traffic is encrypted.
              </P>
              <P>
                Dimensioning is a chain of roundings. A fragment is worth a
                fixed rate. A home gets whole fragments, **rounded up**. A port
                serves whole homes, **rounded down**. Ports are **rounded up**.
              </P>
              <GemFigure />
              <Worked
                title="How many ports for 200 homes?"
                problem="Frames of 38 400 bytes, 128 fragments, 75 Mbit/s for each of 200 homes."
                steps={[
                  {
                    do: 'Rate of one fragment.',
                    eq: tex`\frac{38\,400\cdot 8}{125\ \mu\text{s}\cdot 128} = ${tn(PLAN.granularityMbps)}\text{ Mbit/s}`,
                  },
                  {
                    do: 'Fragments per home, up.',
                    eq: tex`\lceil 75/${tn(PLAN.granularityMbps)}\rceil = ${String(PLAN.gemPerUser)}`,
                  },
                  {
                    do: 'Homes per port, down.',
                    eq: tex`\lfloor 128/${String(PLAN.gemPerUser)}\rfloor = ${String(PLAN.users)}`,
                  },
                  {
                    do: 'Ports, up.',
                    eq: tex`\lceil 200/${String(PLAN.users)}\rceil = ${String(Math.ceil(200 / PLAN.users))}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'upstream',
          title: 'Coming back up',
          body: (
            <>
              <P>
                Upstream, many lasers aim at one receiver. The exchange hands
                out time slots, and since homes sit at different distances it
                first measures the round trip of each one. This **ranging**
                tells every home how long to wait so that all seem equally far.
              </P>
              <RangingFigure />
              <P>
                Slots would be wasted on silent homes, so they are assigned
                dynamically. In **dynamic bandwidth allocation** a home reports
                how much it has queued, or the exchange deduces it from the
                slots that come back empty.
              </P>
            </>
          ),
        },
        {
          id: 'operators',
          title: 'One line, several operators',
          body: (
            <>
              <P>
                Nobody digs a second last mile without a good reason. Regulators
                make the incumbent rent its own, and the question is where the
                entrant takes over.
              </P>
              <OwnerFigure />
              <P>
                In an exam answer, name who owns the line, who owns the
                equipment in the exchange, and where the traffic changes hands.
                The IP address comes from whoever runs the DHCP server: the
                operator that sells the service, or the host if the virtual
                operator has agreed to it.
              </P>
            </>
          ),
        },
        {
          id: 'choose',
          title: 'Choosing a technology',
          body: (
            <>
              <Table
                caption="From slowest to fastest"
                head={[
                  'Technology',
                  'One home gets at best',
                  'Symmetric or not?',
                ]}
                rows={[
                  ['ADSL', '8 Mbit/s', 'Always asymmetric'],
                  ['ADSL2+', '24 Mbit/s', 'Always asymmetric'],
                  [
                    'VDSL2',
                    '200 Mbit/s, both ways together',
                    'Either, by configuration',
                  ],
                  [
                    'DOCSIS 3.0',
                    'a share of about 1 Gbit/s',
                    'Either, usually asymmetric',
                  ],
                  [
                    'GPON',
                    'a share of 2.5 Gbit/s',
                    'Either, by upstream slots',
                  ],
                  ['DOCSIS 4.0', 'a share of 10 Gbit/s', 'Either'],
                  ['WPON', 'a whole wavelength', 'Either'],
                  ['WRPON', 'a whole wavelength, with better SNR', 'Either'],
                ]}
              />
              <P>
                The order moves with the number of homes that share. Say what
                you assume and compare one home with one home.
              </P>
              <P>
                One pair is disputed. By the capacity they share, GPON beats
                DOCSIS 3.0, as in the table. The solution to a past question on
                the most a single user can get puts them the other way round:
                ADSL, ADSL2+, VDSL, **GPON, DOCSIS 3.0**, DOCSIS 4.0, WPON,
                WRPON. In an exam give that order, with the figures you assume.
              </P>
              <List
                items={[
                  '**Old town, copper in place, no permission to dig:** fibre to the cabinet and VDSL2 for the last stretch.',
                  '**New buildings:** passive fibre. One feeder, one splitter in the street, one per building.',
                  '**A company that needs guaranteed symmetric gigabits:** its own fibre or its own wavelength.',
                  '**Television operator with coaxial cable:** a newer DOCSIS over the same tree, with fibre nodes closer to homes.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'by-heart',
          title: 'Before the exam',
          body: (
            <ByHeart
              items={[
                'GPON: 2.488 Gbit/s down at 1490 nm, 1.244 Gbit/s up at 1310 nm. Broadcast television at 1550 nm.',
                'XG-PON 10 down and 2.5 up. XGS-PON 10 and 10. NG-PON2 four wavelengths of 10. 50G-PON comes next.',
                'Fibre windows: 850 nm for short multimode links, 1310 nm with least dispersion, 1550 nm with least loss.',
                'ADSL and ADSL2+ are asymmetric by design. Active point-to-point fibre is symmetric.',
                'GEM is the GPON encapsulation. T-CONT is the container a home fills upstream, with types that go from fixed to best effort.',
                'Passive means that nothing between exchange and home needs electricity.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
