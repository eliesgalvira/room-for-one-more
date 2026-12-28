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
      lead="Sending one Wi-Fi packet takes far more channel time than the payload bits alone. Add up every microsecond in a single exchange to compute throughput, channel occupancy, and multi-station sharing."
      sections={[
        {
          id: 'exchange',
          title: 'One exchange',
          body: (
            <>
              <P>
                {tex`Before transmitting, a station waits for a DIFS of silence plus a random backoff of $k$ slots (on average $\text{CW}_{\min}/2$). After the data frame finishes, the receiver waits one SIFS and replies with an ACK. In an uninterrupted exchange, no other station transmits while this sequence runs, so the full duration is the air-time cost of one packet:`}
              </P>
              <Eq>
                {tex`T = \text{DIFS} + \tfrac{\text{CW}_{\min}}{2}\,t_{\text{slot}} + T_{\text{data}} + \text{SIFS} + T_{\text{ACK}}`}
              </Eq>
              <ExchangeFigure />
              <P>
                Compare 54 and 6 Mbit/s above. Waiting intervals, preambles, and
                the ACK stay largely fixed while payload transmission takes less
                time. At 54 Mbit/s, more than 40% of channel time goes to
                overhead, so multiplying the PHY rate by nine delivers far less
                than nine times the throughput.
              </P>
            </>
          ),
        },
        {
          id: 'frame-time',
          title: 'Frame duration',
          sub: [{ id: 'worked-exchange', title: '700 bytes at 48 Mbit/s' }],
          body: (
            <>
              <P>
                Start with the IP packet size, then add 8 bytes for LLC/SNAP and
                28 bytes for the MAC header and FCS. From that byte count, the
                two physical layers compute duration differently.
              </P>
              <P>
                **802.11b** sends a fixed preamble at a low rate, followed by
                the frame bits at $R$ Mbit/s. With the short preamble (96 µs):
              </P>
              <Eq>{tex`T = 96 + \frac{8\cdot\text{bytes}}{R}\ \mu\text{s}`}</Eq>
              <P>
                **802.11g** (OFDM) sends whole 4 µs symbols, each carrying $4R$
                bits, plus 22 service and tail bits. The fixed overhead is 26 µs
                (16 µs preamble, 4 µs signal field, and 6 µs signal extension):
              </P>
              <Eq>
                {tex`T = 26 + 4\left\lceil\frac{22 + 8\cdot\text{bytes}}{4R}\right\rceil\ \mu\text{s}`}
              </Eq>
              <Table
                caption="DCF timing parameters (µs)"
                head={[
                  'Standard',
                  'DIFS',
                  'SIFS',
                  'Slot',
                  'CWmin',
                  'Mean backoff',
                ]}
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
                id="worked-exchange"
                title="700 bytes at 48 Mbit/s"
                problem="In a pure 802.11g cell, a station sends 700-byte IP packets at 48 Mbit/s with ACKs also at 48 Mbit/s. Find the average exchange time and maximum throughput."
                steps={[
                  {
                    do: 'Add LLC/SNAP (8 B) and MAC header + FCS (28 B).',
                    eq: tex`700 + 8 + 28 = ${String(dataBytes(700))}\text{ bytes}`,
                  },
                  {
                    do: 'At 48 Mbit/s, each 4 µs symbol carries $4 \\times 48 = 192$ bits.',
                    eq: tex`T_{\text{data}} = 26 + 4\left\lceil\tfrac{22 + 8\cdot ${String(dataBytes(700))}}{192}\right\rceil = 26 + 4\cdot ${String(symbols(dataBytes(700), 48))} = ${tn(DATA)}\ \mu\text{s}`,
                  },
                  {
                    do: 'A 14-byte ACK (112 + 22 = 134 bits) fits inside one symbol.',
                    eq: tex`T_{\text{ACK}} = 26 + 4 = ${tn(ACK)}\ \mu\text{s}`,
                  },
                  {
                    do: 'Sum DIFS, mean backoff, data frame, SIFS, and ACK.',
                    eq: tex`T = 28 + 67.5 + ${tn(DATA)} + 10 + ${tn(ACK)} = ${tn(TOTAL)}\ \mu\text{s}`,
                  },
                  {
                    do: 'Divide useful IP bits (700 × 8 = 5600) by total exchange time.',
                    eq: tex`\frac{5600}{${tn(TOTAL)}} = ${tn(throughput(700, TOTAL))}\text{ Mbit/s}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'mixed',
          title: 'Mixed 802.11b/g cells and TXOP',
          body: (
            <>
              <P>
                {tex`Because an 802.11b receiver cannot decode OFDM, every station in the cell switches to 802.11b slot time (20 µs), DIFS (50 µs), and $\text{CW}_{\min}$ (31) whenever an 802.11b station is associated. The average pre-frame wait jumps from 95.5 µs to 360 µs.`}
              </P>
              <Predict
                question="A fast station and a slow station both always have equal-sized packets to send. Which station achieves higher throughput?"
                options={[
                  'The fast station, in proportion to its PHY rate',
                  'Both achieve the same throughput',
                  'The slow station, because it holds the channel longer',
                ]}
                answer={1}
                why="DCF grants equal **transmission opportunities (turns)**, one packet per turn. Over any long run both send the same number of packets, so both get identical throughput while the slow station consumes most of the air time."
              />
              <MixedFigure />
              <P>
                With one packet per turn, the slow station drags down the fast
                station&apos;s throughput to match its own. A **TXOP**
                (transmission opportunity limit) switches fairness from packets
                to air time: each winner sends as many data-SIFS-ACK exchanges
                as fit inside the TXOP duration, separated by SIFS:
              </P>
              <Eq>
                {tex`n = \max\!\left(1,\ \left\lfloor\frac{\text{TXOP} + \text{SIFS}}{T_{\text{data}} + \text{SIFS} + T_{\text{ACK}} + \text{SIFS}}\right\rfloor\right)`}
              </Eq>
              <P>
                A station is always allowed to send at least one frame, even if
                that single exchange exceeds the TXOP limit.
              </P>
            </>
          ),
        },
        {
          id: 'aggregation',
          title: 'Frame aggregation',
          body: (
            <>
              <P>
                A TXOP eliminates extra DIFS and backoff waits while still
                sending a separate preamble, MAC header, and ACK for each frame.
                **A-MSDU** combines multiple IP packets inside a single MAC
                frame with one preamble and one ACK. Each packet gets a 14-byte
                subheader and is padded to a multiple of 4 bytes, except the
                last packet.
              </P>
              <AggregationFigure />
              <P>
                Following this course&apos;s exam convention, the figure counts
                the 8-byte LLC/SNAP header once per A-MSDU batch. (The IEEE
                802.11 standard repeats LLC/SNAP for each subframe, which adds
                about six OFDM symbols for twenty packets at 54 Mbit/s and can
                fit one fewer packet under the 7935-byte limit.)
              </P>
              <P>
                Because one FCS protects the entire A-MSDU, a single bit error
                discards the whole batch. **A-MPDU** instead concatenates
                complete MAC frames, each with its own 4-byte delimiter and FCS.
                A Block ACK reports which subframes arrived intact, so only the
                corrupted ones are retransmitted.
              </P>
            </>
          ),
        },
        {
          id: 'dcf',
          title: 'Tracing DCF contention',
          body: (
            <>
              <List
                items={[
                  'A frame that finds the channel idle for a full DIFS transmits immediately.',
                  'A frame that finds the channel busy draws a random backoff. A station also draws a backoff before sending a second consecutive frame.',
                  'Backoff counters decrement only while the channel is idle, after a full DIFS of silence.',
                  'Whenever another station starts transmitting, every waiting station **freezes** its counter and resumes from that value after the next DIFS.',
                  'If two counters reach zero simultaneously, their frames collide. Neither receives an ACK, and both double their contention window and draw a new backoff.',
                ]}
              />
              <DcfFigure />
              <P>
                To trace DCF by hand, draw one horizontal timeline per station
                and step from one busy period to the next. At the end of each
                busy period, add DIFS, identify the smallest remaining backoff,
                and subtract it from all other active counters.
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
                'A frame between two stations in the same BSS crosses the air **twice**: station to AP, then AP to station.',
                'A **broadcast** from a station also crosses twice: first unicast up to the AP (with an ACK), then broadcast down from the AP at a basic rate with zero RTS and zero ACK.',
                'RTS is 20 bytes; CTS and ACK are 14 bytes. RTS and CTS travel at a basic low rate so all stations can decode them.',
                'An RTS/CTS exchange includes **three** SIFS intervals (RTS-SIFS-CTS-SIFS-DATA-SIFS-ACK).',
                'An 802.11b-compatible preamble raises the fixed overhead of an 802.11g frame from 26 µs to 114 µs.',
                'When frames fail independently with probability $p$, each delivered packet requires $p / (1 - p)$ failed attempts on top of the successful transmission.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
