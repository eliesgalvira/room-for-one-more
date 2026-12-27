import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import {
  TIMING,
  dataBytes,
  exchange,
  frameUs,
  meanBackoffUs,
  symbols,
  throughput,
  totalUs,
} from '@/domain/wifi.ts'
import type { Exchange } from '@/domain/wifi.ts'
import {
  AggregationFigure,
  DcfFigure,
  ExchangeFigure,
  MixedFigure,
} from '@/figures/airtime.tsx'
import { tn } from '@/lib/format.ts'

const tex = String.raw

const X: Exchange = {
  payload: 700,
  data: { kind: 'ofdm-g', mbps: 48 },
  ack: { kind: 'ofdm-g', mbps: 48 },
  control: { kind: 'ofdm-g', mbps: 6 },
  timing: TIMING['11g'],
}
const DATA = frameUs(dataBytes(X.payload), X.data)
const ACK = frameUs(14, X.ack)
const TOTAL = totalUs(exchange(X))

export function AirtimePage() {
  return (
    <Lesson
      path="/airtime"
      lead="A Wi-Fi frame is short. What surrounds it is not. Add up every microsecond of one exchange and you can answer almost any numeric Wi-Fi question."
      sections={[
        {
          id: 'exchange',
          title: 'One exchange',
          body: (
            <>
              <P>
                Before a station sends, it waits a DIFS of silence and then a
                random number of slots. After the frame, the receiver lets a
                SIFS go by and answers with an ACK. Nobody else can use the
                channel meanwhile, so all of it is the cost of one packet.
              </P>
              <Eq>
                {tex`T = \text{DIFS} + \tfrac{\text{CW}_{\min}}{2}\,t_{\text{slot}} + T_{\text{data}} + \text{SIFS} + T_{\text{ACK}}`}
              </Eq>
              <ExchangeFigure />
              <P>
                Switch between 54 and 6 Mbit/s. At the high rate more than 40%
                of the time goes to waiting, headers and the ACK. Nine times the
                nominal rate never gives nine times the throughput.
              </P>
            </>
          ),
        },
        {
          id: 'frame-time',
          title: 'How long is a frame?',
          body: (
            <>
              <P>
                Start from the IP packet. Add 8 bytes of LLC/SNAP and 28 of MAC
                header and FCS. Then the two families of physical layer count
                differently.
              </P>
              <P>
                **802.11b** sends a preamble at a low rate and then the bits.
                With the short preamble:
              </P>
              <Eq>{tex`T = 96 + \frac{8\cdot\text{bytes}}{R}\ \mu\text{s}`}</Eq>
              <P>
                **802.11g** sends whole symbols of 4 µs. Each carries $4R$ bits,
                and 22 bits of service and tail go along. The fixed part is 16
                of preamble, 4 of signal and 6 of silence at the end.
              </P>
              <Eq>
                {tex`T = 26 + 4\left\lceil\frac{22 + 8\cdot\text{bytes}}{4R}\right\rceil\ \mu\text{s}`}
              </Eq>
              <Table
                caption="Waiting times, µs"
                head={['', 'DIFS', 'SIFS', 'Slot', 'CWmin', 'Mean backoff']}
                rows={(['11b', '11g', '11a'] as const).map((s) => {
                  const t = TIMING[s]
                  return [
                    `802.${s}`,
                    String(t.difs),
                    String(t.sifs),
                    String(t.slot),
                    String(t.cwMin),
                    tn(meanBackoffUs(t)),
                  ]
                })}
              />
              <Worked
                title="700 bytes at 48 Mbit/s"
                problem="A cell with only 802.11g. The ACK goes at 48 Mbit/s too. How long is the exchange and what throughput does it allow?"
                steps={[
                  {
                    do: 'Bytes in the air.',
                    eq: tex`700 + 8 + 28 = ${String(dataBytes(700))}\text{ bytes}`,
                  },
                  {
                    do: 'At 48 Mbit/s a symbol carries 192 bits.',
                    eq: tex`T_{\text{data}} = 26 + 4\left\lceil\tfrac{22 + 8\cdot ${String(dataBytes(700))}}{192}\right\rceil = 26 + 4\cdot ${String(symbols(dataBytes(700), 48))} = ${tn(DATA)}\ \mu\text{s}`,
                  },
                  {
                    do: 'The ACK has 14 bytes and fits in one symbol.',
                    eq: tex`T_{\text{ACK}} = 26 + 4 = ${tn(ACK)}\ \mu\text{s}`,
                  },
                  {
                    do: 'Everything together.',
                    eq: tex`T = 28 + 67.5 + ${tn(DATA)} + 10 + ${tn(ACK)} = ${tn(TOTAL)}\ \mu\text{s}`,
                  },
                  {
                    do: 'Useful bits over total time.',
                    eq: tex`\frac{5600}{${tn(TOTAL)}} = ${tn(throughput(700, TOTAL))}\text{ Mbit/s}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'mixed',
          title: 'An old station joins',
          body: (
            <>
              <P>
                An 802.11b receiver cannot hear OFDM, so while one is associated
                **everybody** goes back to its slot, its DIFS and its contention
                window. The wait before each frame grows from 95.5 to 360 µs.
              </P>
              <Predict
                question="A fast and a slow station always have packets of the same size. Which one gets more throughput?"
                options={[
                  'The fast one, in proportion to its rate',
                  'Both the same',
                  'The slow one, because it holds the channel longer',
                ]}
                answer={1}
                why="DCF shares **turns**. Each wins the channel equally often and sends one packet, so both get the same bits per second. The slow one simply takes most of the time to do it."
              />
              <MixedFigure />
              <P>
                With one packet per turn, both are pulled down to the pace of
                the slow one. A **TXOP** changes the currency: each turn is
                worth an amount of time, and a station sends as many frames as
                fit in it, separated by SIFS.
              </P>
              <Eq>
                {tex`n = \max\!\left(1,\ \left\lfloor\frac{\text{TXOP} + \text{SIFS}}{T_{\text{data}} + \text{SIFS} + T_{\text{ACK}} + \text{SIFS}}\right\rfloor\right)`}
              </Eq>
              <P>
                A single frame longer than the TXOP still goes out, or the
                station would never speak.
              </P>
            </>
          ),
        },
        {
          id: 'aggregation',
          title: 'Aggregation',
          body: (
            <>
              <P>
                A TXOP saves the waits but keeps a preamble and an ACK for each
                frame. An **A-MSDU** goes further. It puts many packets inside
                one frame with one MAC header and one ACK. Each packet gets a
                14-byte subheader and is padded to a multiple of 4, except the
                last.
              </P>
              <AggregationFigure />
              <P>
                The figure counts the 8 bytes of LLC/SNAP once for the batch, as
                exam solutions do. The 802.11 standard repeats them for every
                packet. Twenty of them add about six symbols at 54 Mbit/s, and
                one packet fewer may fit under the limit.
              </P>
              <P>
                The price is that one checksum protects them all: a single error
                loses the batch. An **A-MPDU** glues complete frames together,
                each with its own FCS and a 4-byte delimiter. A block ACK says
                which ones arrived, and only those missing are sent again.
              </P>
            </>
          ),
        },
        {
          id: 'dcf',
          title: 'Taking turns without a referee',
          body: (
            <>
              <List
                items={[
                  'A frame that finds the channel idle for a DIFS goes straight out.',
                  'A frame that finds it busy draws a backoff. So does the next frame of a station that has just sent.',
                  'The backoff counts down only while the channel is idle, and only after a DIFS of silence.',
                  'When somebody else starts, the counter **freezes**. It goes on later from where it was.',
                  'Two counters that reach zero together collide. No ACK comes back, and both draw again from a window twice as large.',
                ]}
              />
              <DcfFigure />
              <P>
                On paper, draw one line per station and work from busy period to
                busy period. At each one write the end, add DIFS, and find the
                smallest counter left. Subtract it from the others.
              </P>
            </>
          ),
        },
        {
          id: 'by-heart',
          title: 'Before the exam',
          body: (
            <ByHeart
              items={[
                'A frame between two stations of the same cell crosses the air **twice**, through the access point.',
                'A **broadcast** from a station crosses twice as well. It goes up to the access point like any other frame, with its ACK. Then the access point sends it to everyone at a basic rate, with no RTS and no ACK.',
                'RTS has 20 bytes, CTS and ACK 14. RTS and CTS go at a low rate so that all stations can read them.',
                'With RTS/CTS there are three SIFS in the exchange, not one.',
                'A preamble that 802.11b stations can also read makes the fixed part of an 802.11g frame 114 µs instead of 26.',
                'If frames are lost with probability $p$, each packet costs $p/(1-p)$ failed attempts on top of the good one.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
