import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { jain } from '@/domain/contention.ts'
import {
  AddressFigure,
  ChannelFigure,
  HiddenFigure,
  JainFigure,
  SaturationFigure,
} from '@/figures/contention.tsx'
import { tn } from '@/lib/format.ts'

const tex = String.raw

export function ContentionPage() {
  return (
    <Lesson
      path="/contention"
      lead="When many saturated stations contend for the same Wi-Fi channel, collisions and idle backoff slots dominate performance. This lesson covers the Bianchi saturation model, hidden stations, short-term fairness, EDCA priorities, and frame addressing."
      sections={[
        {
          id: 'saturation',
          title: 'Saturation throughput',
          body: (
            <>
              <P>
                {tex`Suppose all $n$ stations always have a packet ready to send. Channel time breaks into a sequence of virtual slots of three types: idle, successful transmission, or collision. If each station transmits in a slot independently with probability $\tau$, then the probability $P_{tr}$ that at least one station transmits and the conditional probability $P_s$ that exactly one does are:`}
              </P>
              <Eq>
                {tex`P_{tr} = 1-(1-\tau)^n \qquad P_s = \frac{n\tau(1-\tau)^{n-1}}{P_{tr}}`}
              </Eq>
              <Eq>
                {tex`S = \frac{P_{tr}P_s\,E[\text{payload}]}{(1-P_{tr})\,\sigma + P_{tr}P_s\,T_s + P_{tr}(1-P_s)\,T_c}`}
              </Eq>
              <P>
                The fraction $S$ equals **useful payload bits per average
                slot**, where $\sigma$ is an idle slot, $T_s$ is a successful
                exchange, and $T_c$ is a collision. Bianchi&apos;s model pairs
                this throughput formula with a Markov chain linking $\tau$ to
                the collision probability and solves both equations together.
              </P>
              <Predict
                question="With CWmin = 32 slots and zero channel noise, increasing from 5 to 50 stations hurts which scheme more?"
                options={['Basic access', 'RTS/CTS', 'Both lose the same']}
                answer={0}
                why="Collisions increase in both schemes. Under basic access each collision wastes a full data frame, whereas under RTS/CTS it wastes only a short RTS, keeping throughput nearly flat. With CWmin = 1024, both curves rise first because idle slots were the main loss."
              />
              <SaturationFigure />
              <P>
                Channel errors enter the same denominator. If noise corrupts a
                non-colliding data frame with probability $p_e$, a success
                requires both a single transmitter **and** an error-free frame.
                Under basic access, a corrupted frame gets no ACK and occupies
                the channel for $T_c$, the same duration as a collision. Under
                RTS/CTS, the reservation handshake already succeeded before the
                data frame is corrupted, so a spoiled data frame wastes a full
                exchange $T_s$:
              </P>
              <Eq>
                {tex`P_{\text{good}} = (1-p_e)\,P_{tr}P_s \qquad P_{\text{bad}} = P_{tr} - P_{\text{good}} \qquad S = \frac{P_{\text{good}}\,E[\text{payload}]}{(1-P_{tr})\,\sigma + P_{\text{good}}T_s + P_{\text{bad}}T_c}`}
              </Eq>
              <List
                items={[
                  '**Small window, many stations:** collisions dominate.',
                  '**Large window, few stations:** idle backoff slots dominate.',
                  '**RTS/CTS** pays off with long frames, many contenders, or hidden stations. For short frames, the handshake overhead exceeds the collision savings.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'hidden',
          title: 'Hidden stations',
          body: (
            <>
              <P>
                Carrier sensing works only when competing transmitters can hear
                each other. Two stations on opposite sides of an access point
                may both reach the AP while sitting outside each other&apos;s
                radio range.
              </P>
              <HiddenFigure />
              <P>
                RTS and CTS carry a duration field covering the entire upcoming
                exchange. Any station that hears either frame updates its
                **NAV** (network allocation vector) and defers until the
                exchange finishes, even if it cannot sense the sender&apos;s
                radio signal. Collisions can still happen on the 20-byte RTS,
                leaving the data frame protected.
              </P>
            </>
          ),
        },
        {
          id: 'jain',
          title: 'Short-term fairness and Jain index',
          sub: [{ id: 'worked-jain', title: 'Jain index for one window' }],
          body: (
            <>
              <P>
                {tex`DCF is fair over long intervals. Over a handful of packets it can become skewed: after a collision, the losers double their contention window while the winner resets to $\text{CW}_{\min}$ and is likely to win again. The Jain index quantifies fairness across $N$ hosts:`}
              </P>
              <Eq>
                {tex`F = \frac{\left(\sum_i x_i\right)^2}{N\sum_i x_i^2}`}
              </Eq>
              <P>
                $F$ equals 1 when all $N$ hosts send equally and $1/N$ when one
                host takes every packet. To measure short-term fairness, slide a
                fixed window across the transmission trace and average $F$ over
                all windows.
              </P>
              <P>
                Window size is often given **normalised**, in packets per host.
                With three hosts, a normalised window of 2 spans $2 \times 3 =
                6$ packets.
              </P>
              <JainFigure />
              <Worked
                id="worked-jain"
                title="Jain index for one window"
                problem="In a window of 6 packets across three hosts, A sent 4, B sent 1, and C sent 1. Compute the Jain index."
                steps={[
                  { do: 'Square the sum of counts.', eq: tex`(4+1+1)^2 = 36` },
                  {
                    do: 'Multiply the number of hosts by the sum of squares.',
                    eq: tex`3\,(16+1+1) = 54`,
                  },
                  {
                    do: 'Divide numerator by denominator.',
                    eq: tex`F = 36/54 = ${tn(jain([4, 1, 1]), 3)}`,
                  },
                ]}
              />
              <P>
                As window size grows, mean $F$ approaches 1. The smaller the
                window needed to reach a threshold such as 0.95, the better the
                short-term fairness. A fixed contention window achieves better
                short-term fairness than binary exponential backoff.
              </P>
            </>
          ),
        },
        {
          id: 'priority',
          title: 'EDCA priorities',
          body: (
            <>
              <P>
                Shorter interframe spaces give higher channel priority: an ACK
                waits only one SIFS, so no data station can preempt it. EDCA
                extends this mechanism to four access categories by giving
                higher-priority traffic shorter waits and smaller contention
                windows.
              </P>
              <Table
                caption="EDCA parameter contrast: voice vs background"
                head={['Parameter', 'Voice', 'Background']}
                rows={[
                  ['AIFS', '2 slots after SIFS', '7 slots after SIFS'],
                  ['CWmin', 'Small', 'Large'],
                  ['TXOP', 'Bounded burst duration', 'Single frame'],
                ]}
              />
              <Eq>
                {tex`\text{SIFS} < \text{PIFS} < \text{DIFS} \qquad \text{DIFS} = \text{SIFS} + 2\,t_{\text{slot}} \qquad \text{AIFS} = \text{SIFS} + \text{AIFSN}\cdot t_{\text{slot}}`}
              </Eq>
              <P>
                EDCA provides statistical priority rather than hard guarantees.
                Voice wins contention more often, yet heavy voice traffic still
                collides with itself.
              </P>
            </>
          ),
        },
        {
          id: 'addresses',
          title: 'Three MAC addresses',
          body: (
            <>
              <P>
                An Ethernet frame carries two MAC addresses (source and
                destination). A Wi-Fi frame in an infrastructure BSS also names
                the access point, using three address fields whose roles are set
                by the To DS and From DS bits.
              </P>
              <AddressFigure />
              <P>
                Address 1 is always the immediate receiver on **this** wireless
                hop, and Address 2 is always the immediate transmitter. Between
                two stations in the same BSS, a wireless capture records the
                packet twice (station to AP, then AP to station). In ad hoc
                mode, it crosses once.
              </P>
            </>
          ),
        },
        {
          id: 'channels',
          title: 'Channel planning',
          body: (
            <>
              <ChannelFigure />
              <P>
                Two BSSs on the **same** channel decode each other&apos;s
                preambles and share turns cleanly through DCF. Two BSSs on
                **partially overlapping** channels fail to decode each other and
                cause raw interference. The 5 GHz band offers many
                non-overlapping 20 MHz channels at shorter radio range.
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
                'BSS: one access point and its associated stations. ESS: multiple BSSs linked by a distribution system under one SSID.',
                'After a collision, CW doubles up to CWmax. After a success, CW resets to CWmin.',
                'Passive scanning listens for periodic beacons; active scanning broadcasts probe requests.',
                'Association sequence: scan, authenticate, associate, then four-way key handshake.',
                'WEP is broken; WPA2 uses AES-CCMP; WPA3 adds SAE to block offline dictionary attacks.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
