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
      lead="The last few kilometres to each home are the costliest part of any network. Access technologies differ in how they use existing cables and how much of that infrastructure they share."
      sections={[
        {
          id: 'copper',
          title: 'Copper and cable',
          body: (
            <>
              <P>
                A telephone pair was built for 4 kHz of voice. ADSL uses the
                frequencies above that, divided into tones 4.3125 kHz wide. Each
                tone carries between 0 and 15 bits per symbol depending on its
                signal-to-noise ratio, at 4000 data symbols per second. Every
                additional bit loaded onto one tone therefore adds 4000 bit/s (4
                kbit/s).
              </P>
              <Eq>{tex`R = 4000 \cdot \sum_{\text{tones}} b_i`}</Eq>
              <ToneFigure />
              <P>
                Attenuation in copper increases with both frequency and loop
                length. Doubling the spectrum in ADSL2+ (from 1.1 to 2.2 MHz)
                triples peak throughput close to the exchange, while adding
                nothing several kilometres out because those high tones fade
                below the noise floor. VDSL2 and G.fast push to tens or hundreds
                of megahertz, so they require fibre running to the street
                cabinet or building first.
              </P>
              <Table
                caption="Copper and cable technologies"
                head={['Technology', 'Band', 'Peak downstream', 'Deployment']}
                rows={[
                  ['ADSL', '1.1 MHz', '8 Mbit/s', 'From exchange, up to 5 km'],
                  [
                    'ADSL2+',
                    '2.2 MHz',
                    '24 Mbit/s',
                    'From exchange, under 2 km',
                  ],
                  [
                    'VDSL2',
                    '30 MHz',
                    '200 Mbit/s combined',
                    'Street cabinet, hundreds of metres',
                  ],
                  [
                    'G.fast',
                    '106 or 212 MHz',
                    '1 Gbit/s combined',
                    'Building, under 250 m',
                  ],
                  [
                    'DOCSIS 3.0',
                    '108 to 1002 MHz',
                    'About 1 Gbit/s, shared',
                    'Coaxial neighbourhood tree',
                  ],
                  [
                    'DOCSIS 3.1',
                    'up to 1.2 GHz',
                    '10 Gbit/s, shared',
                    'Coaxial tree, 1 Gbit/s upstream',
                  ],
                  [
                    'DOCSIS 4.0',
                    'up to 1.8 GHz',
                    '10 Gbit/s, shared',
                    'Coaxial tree, 6 Gbit/s upstream',
                  ],
                ]}
              />
              <P>
                In hybrid fibre-coax (HFC) cable networks, an entire
                neighbourhood shares one coaxial tree. Upstream channels sit at
                the lowest frequencies, where ingress noise from every connected
                home adds together.
              </P>
            </>
          ),
        },
        {
          id: 'pon',
          title: 'Passive optical networks',
          sub: [{ id: 'worked-budget', title: 'Optical budget end to end' }],
          body: (
            <>
              <P>
                {tex`One feeder fibre leaves the exchange (OLT), a passive optical splitter divides the light with zero power supply, and drop fibres reach each home (ONT). Splitting dominates the power budget: dividing light across $N$ outputs costs $10\log_{10}N$ dB, roughly 3 dB every time $N$ doubles.`}
              </P>
              <Eq>
                {tex`P_{rx} = P_{tx} - 10\log_{10}N - \alpha d - L_{\text{joints}} \qquad C = B\log_2\!\left(1 + 10^{\text{SNR}/10}\right)`}
              </Eq>
              <Predict
                question="A GPON doubles from 32 to 64 homes. Which effect reduces each home's capacity more?"
                options={[
                  'The extra 3 dB of splitting loss',
                  'Sharing the wavelength with twice as many homes',
                  'Both reduce capacity by the same factor',
                ]}
                answer={1}
                why="At high SNR, losing 3 dB removes roughly 1 bit/s per Hz out of 6 to 8. Sharing the wavelength among twice as many homes cuts each home's share in half."
              />
              <BudgetFigure />
              <Table
                caption="Optical access architectures"
                head={['', 'GPON', 'WPON', 'WRPON']}
                rows={[
                  [
                    'Wavelengths',
                    '1 down, 1 up (shared)',
                    '1 per home per direction',
                    '1 per home per direction',
                  ],
                  [
                    'Street device',
                    'Power splitter',
                    'Power splitter',
                    'Wavelength router (AWG)',
                  ],
                  [
                    'Splitting loss',
                    '$10\\log_{10}N$',
                    '$10\\log_{10}N$',
                    'None',
                  ],
                  ['Rate per home', '$C/N$', '$C$', '$C$ (higher SNR)'],
                  [
                    'Main limit',
                    'Time sharing',
                    'Wavelengths per fibre',
                    'Wavelengths per fibre',
                  ],
                ]}
              />
              <Worked
                id="worked-budget"
                title="Optical budget end to end"
                problem="32 homes sit 8 km from the exchange. Laser power is 2 dBm, fibre loss is 0.35 dB/km, joints lose 1.5 dB, and receiver noise is −32 dBm over 80 GHz. Find the maximum Shannon rate per home in a GPON."
                steps={[
                  {
                    do: 'Subtract splitting, fibre, and joint losses from the laser power.',
                    eq: tex`P_{rx} = 2 - 10\log_{10}32 - 8\cdot 0.35 - 1.5 = ${tn(RX)}\text{ dBm}`,
                  },
                  {
                    do: 'Compute SNR in dB by subtracting the noise floor.',
                    eq: tex`\text{SNR} = ${tn(RX)} - (-32) = ${tn(SNR)}\text{ dB}`,
                  },
                  {
                    do: 'Convert SNR to a linear ratio and apply Shannon capacity.',
                    eq: tex`C = 80\log_2(1 + 10^{${tn(SNR / 10, 3)}}) = ${tn(TOTAL)}\text{ Gbit/s}`,
                  },
                  {
                    do: 'Divide by 32 because all homes share one wavelength.',
                    eq: tex`${tn(TOTAL)}/32 = ${tn(TOTAL / 32)}\text{ Gbit/s}`,
                  },
                ]}
              />
              <P>
                You can also solve the budget for $N$ at a fixed distance $D$ to
                find the maximum split ratio. Once $N$ is fixed, placing the
                splitter at distance $d$ from the exchange requires one shared
                feeder of length $d$ plus $N$ individual drops of length $D -
                d$:
              </P>
              <Eq>{tex`F = d + N\,(D - d)`}</Eq>
              <P>
                Putting the splitter close to the homes cuts cable length by
                nearly a factor of $N$, which is why splitters sit in street
                cabinets near subscribers.
              </P>
              <P>
                When a modulator uses $M$ distinct symbols, each symbol encodes
                $\log_2 M$ bits. Transmitting at bit rate $R$ therefore requires
                $R / \log_2 M$ symbol changes per second, called the **symbol
                rate** (in baud).
              </P>
              <P>
                {tex`In WDM, an optical band given in wavelengths $[\lambda_{\min}, \lambda_{\max}]$ has bandwidth in hertz equal to the difference of its boundary frequencies:`}
              </P>
              <Eq>
                {tex`B_{\text{total}} = \frac{c}{\lambda_{\min}} - \frac{c}{\lambda_{\max}}`}
              </Eq>
            </>
          ),
        },
        {
          id: 'gem',
          title: 'GEM time sharing',
          sub: [{ id: 'worked-gem', title: 'OLT ports for 200 homes' }],
          body: (
            <>
              <P>
                Downstream, the OLT broadcasts one 125 µs frame (8000 frames per
                second) that reaches every home. Its payload is divided into
                equal GEM fragments tagged with their owner&apos;s ID. Each ONT
                keeps only its own fragments, and downstream traffic is
                encrypted so neighbours cannot read each other&apos;s frames.
              </P>
              <P>
                Dimensioning follows three integer roundings in order: compute
                one fragment&apos;s rate, round **up** to get whole fragments
                per home, round **down** to get whole homes per OLT port, and
                round **up** to get the number of OLT ports.
              </P>
              <GemFigure />
              <Worked
                id="worked-gem"
                title="OLT ports for 200 homes"
                problem="A 125 µs frame carries 38 400 payload bytes in 128 GEM fragments. Each of 200 homes contracts 75 Mbit/s. How many OLT ports are required?"
                steps={[
                  {
                    do: 'Compute the bit rate of one GEM fragment.',
                    eq: tex`\frac{38\,400\cdot 8}{125\ \mu\text{s}\cdot 128} = ${tn(PLAN.granularityMbps)}\text{ Mbit/s}`,
                  },
                  {
                    do: 'Fragments per home (round up).',
                    eq: tex`\lceil 75/${tn(PLAN.granularityMbps)}\rceil = ${String(PLAN.gemPerUser)}`,
                  },
                  {
                    do: 'Homes per OLT port (round down).',
                    eq: tex`\lfloor 128/${String(PLAN.gemPerUser)}\rfloor = ${String(PLAN.users)}`,
                  },
                  {
                    do: 'Required OLT ports (round up).',
                    eq: tex`\lceil 200/${String(PLAN.users)}\rceil = ${String(Math.ceil(200 / PLAN.users))}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'upstream',
          title: 'Upstream TDMA and ranging',
          body: (
            <>
              <P>
                Upstream, all ONTs transmit on the same wavelength towards a
                single OLT receiver, so their bursts must arrive in separate
                time slots (TDMA). Because homes sit at different distances,
                light takes different times to arrive. During **ranging**, the
                OLT measures each home&apos;s round-trip delay and assigns an
                equalisation delay so every home appears equally distant.
              </P>
              <RangingFigure />
              <P>
                Fixed slots would sit idle whenever a home is quiet, so the OLT
                uses **dynamic bandwidth allocation** (DBA). Homes either report
                their queue lengths explicitly or the OLT infers idle homes from
                empty slots and reassigns capacity on the fly.
              </P>
            </>
          ),
        },
        {
          id: 'operators',
          title: 'Wholesale access models',
          body: (
            <>
              <P>
                Because duplicating the last mile is expensive, regulation
                requires the incumbent operator to rent access to competitors.
                The models differ in where the entrant takes over the traffic.
              </P>
              <OwnerFigure />
              <P>
                In an exam answer, specify three facts: who owns the subscriber
                line, who owns the exchange equipment (DSLAM/OLT), and where
                traffic is handed over. The subscriber&apos;s IP address comes
                from whoever runs DHCP, usually the retail operator or the host
                network under a virtual-operator agreement.
              </P>
            </>
          ),
        },
        {
          id: 'choose',
          title: 'Comparing technologies',
          body: (
            <>
              <Table
                caption="Access technologies and shared channel rates"
                head={['Technology', 'Channel or per-home rate', 'Symmetry']}
                rows={[
                  ['ADSL', '8 Mbit/s', 'Always asymmetric'],
                  ['ADSL2+', '24 Mbit/s', 'Always asymmetric'],
                  ['VDSL2', '200 Mbit/s combined', 'Configurable'],
                  [
                    'DOCSIS 3.0',
                    'Share of ~1 Gbit/s',
                    'Configurable (usually asymmetric)',
                  ],
                  [
                    'GPON',
                    'Share of 2.5 Gbit/s',
                    'Configurable via upstream slots',
                  ],
                  ['DOCSIS 4.0', 'Share of 10 Gbit/s', 'Configurable'],
                  ['WPON', 'Full wavelength', 'Configurable'],
                  ['WRPON', 'Full wavelength (higher SNR)', 'Configurable'],
                ]}
              />
              <P>
                Because DOCSIS and GPON share capacity across subscribers, the
                exact ranking depends on the split ratio you assume. Always
                state your assumptions and compare one home against one home.
              </P>
              <P>
                Note one exam-key convention for GPON versus DOCSIS 3.0. By
                shared channel capacity, GPON (2.5 Gbit/s) exceeds DOCSIS 3.0
                (about 1 Gbit/s), as listed in the table. However, an official
                past-exam key ordering single-user peak rates places them in the
                reverse order: ADSL, ADSL2+, VDSL, **GPON, DOCSIS 3.0**, DOCSIS
                4.0, WPON, WRPON. On an exam, state that order together with the
                numerical assumptions behind it.
              </P>
              <List
                items={[
                  '**Historic centre with existing copper and civil-works restrictions:** FTTC plus VDSL2 over the final copper stretch.',
                  '**New residential buildings:** GPON with one feeder fibre, a street splitter, and individual building drops.',
                  '**Enterprise requiring guaranteed symmetric gigabits:** dedicated point-to-point fibre or a dedicated WDM wavelength.',
                  '**Cable TV operator with an existing coaxial plant:** upgrade to DOCSIS 3.1/4.0 and push fibre nodes closer to homes.',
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
                'GPON: 2.488 Gbit/s downstream at 1490 nm, 1.244 Gbit/s upstream at 1310 nm, optional broadcast TV at 1550 nm.',
                'PON evolution: XG-PON (10 / 2.5 Gbit/s), XGS-PON (10 / 10 Gbit/s), NG-PON2 (4 × 10 Gbit/s), 50G-PON.',
                'Optical windows: 850 nm (short multimode), 1310 nm (minimum dispersion), 1550 nm (minimum attenuation).',
                'ADSL and ADSL2+ are asymmetric by design; active point-to-point fibre is symmetric.',
                'GEM is the GPON encapsulation method; T-CONT is the upstream container allocated to an ONT (types from fixed to best effort).',
                'Passive means zero electrically powered equipment sits between the OLT and the ONTs.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
