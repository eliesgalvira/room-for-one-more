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
      lead="One exchange is arithmetic. Fifty stations are probability. This lesson is about what they waste between them, and whether they share what remains fairly."
      sections={[
        {
          id: 'saturation',
          title: 'Everybody has something to send',
          body: (
            <>
              <P>
                Suppose all $n$ stations always have a packet waiting. Seen from
                the channel, time is a sequence of slots of three kinds: idle,
                success or collision. If each station transmits in a slot with
                probability $\tau$, then
              </P>
              <Eq>
                {tex`P_{tr} = 1-(1-\tau)^n \qquad P_s = \frac{n\tau(1-\tau)^{n-1}}{P_{tr}}`}
              </Eq>
              <Eq>
                {tex`S = \frac{P_{tr}P_s\,E[\text{payload}]}{(1-P_{tr})\,\sigma + P_{tr}P_s\,T_s + P_{tr}(1-P_s)\,T_c}`}
              </Eq>
              <P>
                Read the fraction as **useful bits per average slot**. $T_s$ is
                a whole successful exchange and $T_c$ what a collision wastes.
                The model comes from Bianchi. The backoff rules give a second
                equation, linking $\tau$ to the collision probability, and the
                two are solved together.
              </P>
              <Predict
                question="The smallest window is 32 slots and there is no noise. Going from 5 to 50 stations, which scheme suffers more?"
                options={['Basic access', 'RTS/CTS', 'Both lose the same']}
                answer={0}
                why="Both collide more. In basic access each collision burns a whole data frame, with RTS/CTS only an RTS. The curve of RTS/CTS stays almost flat. With a window of 1024 slots both improve instead, because idle slots were the larger cost."
              />
              <SaturationFigure />
              <P>
                Noise enters the same formula. If a data frame is spoiled with
                probability $p_e$, a success needs a single sender **and** a
                clean frame. In basic access everything else that is sent costs
                as much as a collision:
              </P>
              <Eq>
                {tex`P_{\text{good}} = (1-p_e)\,P_{tr}P_s \qquad P_{\text{bad}} = P_{tr} - P_{\text{good}} \qquad S = \frac{P_{\text{good}}\,E[\text{payload}]}{(1-P_{tr})\,\sigma + P_{\text{good}}T_s + P_{\text{bad}}T_c}`}
              </Eq>
              <List
                items={[
                  '**Small window, many stations:** collisions dominate.',
                  '**Large window, few stations:** idle slots dominate.',
                  '**RTS/CTS** pays off with long frames, many stations or hidden ones. With short frames the reservation costs more than it saves.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'hidden',
          title: 'The station you cannot hear',
          body: (
            <>
              <P>
                Listening before talking only works if you can hear whoever is
                talking. Two stations on opposite sides of an access point may
                both reach it and never hear each other.
              </P>
              <HiddenFigure />
              <P>
                RTS and CTS announce how long the exchange will last. Whoever
                hears either one writes it down in its **NAV** and treats the
                channel as busy until then, without listening. Collisions can
                still happen, but on a 20-byte RTS.
              </P>
            </>
          ),
        },
        {
          id: 'jain',
          title: 'Measuring fairness',
          body: (
            <>
              <P>
                DCF is fair over an hour. Over a few packets it may not be,
                because after a collision the losers draw from a larger window
                while the winner starts again from the smallest. The Jain index
                puts a number on it:
              </P>
              <Eq>
                {tex`F = \frac{\left(\sum_i x_i\right)^2}{N\sum_i x_i^2}`}
              </Eq>
              <P>
                It is 1 when all $N$ hosts get the same and $1/N$ when one takes
                everything. For short-term fairness, slide a window of a few
                packets over the sequence of transmissions and average.
              </P>
              <P>
                The window is often given **normalised**, in packets per host. A
                normalised window of 2 with three hosts holds 6 packets.
              </P>
              <JainFigure />
              <Worked
                title="One window by hand"
                problem="In a window of 6 packets, host A sent 4, host B sent 1 and host C sent 1."
                steps={[
                  { do: 'Square of the sum.', eq: tex`(4+1+1)^2 = 36` },
                  {
                    do: 'Number of hosts times the sum of squares.',
                    eq: tex`3\,(16+1+1) = 54`,
                  },
                  {
                    do: 'Divide.',
                    eq: tex`F = 36/54 = ${tn(jain([4, 1, 1]), 3)}`,
                  },
                ]}
              />
              <P>
                The mean index climbs towards 1 as the window grows. The sooner
                a scheme reaches 0.95, the fairer it is in the short term. A
                fixed contention window does better than one that doubles.
              </P>
            </>
          ),
        },
        {
          id: 'priority',
          title: 'Priorities',
          body: (
            <>
              <P>
                The order of the waits is the order of the priorities. An ACK
                needs only a SIFS, so nobody can slip in before it. EDCA extends
                the idea to data with four classes of traffic.
              </P>
              <Table
                caption="How EDCA tells voice from background"
                head={['Knob', 'Voice', 'Background']}
                rows={[
                  ['AIFS', '2 slots after SIFS', '7 slots after SIFS'],
                  ['CWmin', 'small', 'large'],
                  ['TXOP', 'a limited time', 'one frame'],
                ]}
              />
              <Eq>
                {tex`\text{SIFS} < \text{PIFS} < \text{DIFS} \qquad \text{DIFS} = \text{SIFS} + 2\,t_{\text{slot}} \qquad \text{AIFS} = \text{SIFS} + \text{AIFSN}\cdot t_{\text{slot}}`}
              </Eq>
              <P>
                None of this is a guarantee. Voice has better odds in each
                contention, and enough voice stations still collide with each
                other.
              </P>
            </>
          ),
        },
        {
          id: 'addresses',
          title: 'Three addresses',
          body: (
            <>
              <P>
                An Ethernet frame names two machines. A Wi-Fi frame also has to
                name the access point in between. Two bits, To DS and From DS,
                say how to read the three.
              </P>
              <AddressFigure />
              <P>
                Address 1 is always whoever must receive **this** hop, and
                address 2 whoever transmits it. In a cell with an access point,
                a packet between two of its stations shows up twice in a capture
                on the air, going up and coming down. In ad hoc mode it crosses
                once.
              </P>
            </>
          ),
        },
        {
          id: 'channels',
          title: 'Choosing a channel',
          body: (
            <>
              <ChannelFigure />
              <P>
                Two networks on the **same** channel hear each other and take
                turns. Two on channels that overlap **in part** often do not
                recognise each other and simply interfere. The 5 GHz band has
                many more 20 MHz channels, none overlapping, with shorter reach.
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
                'BSS: one access point and its stations. ESS: several, joined by a distribution system, with one name (SSID).',
                'After a collision the window doubles, from CWmin to CWmax. After a success it returns to CWmin.',
                'Passive scanning listens for beacons. Active scanning sends probes.',
                'Joining: scan, authenticate, associate, then the key handshake.',
                'WEP is broken. WPA2 uses AES in CCMP. WPA3 protects the password against offline guessing.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
