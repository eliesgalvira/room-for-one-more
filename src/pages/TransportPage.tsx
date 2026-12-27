import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table } from '@/components/blocks.tsx'
import {
  AckFigure,
  CwndFigure,
  WindowTimeFigure,
} from '@/figures/transport.tsx'

const tex = String.raw

export function TransportPage() {
  return (
    <Lesson
      path="/transport"
      lead="IP delivers packets when it can. TCP turns that into a reliable stream, using nothing but numbers, acknowledgements and patience."
      sections={[
        {
          id: 'two',
          title: 'UDP or TCP',
          body: (
            <>
              <Table
                caption="What each one adds to IP"
                head={['', 'UDP', 'TCP']}
                rows={[
                  ['Header', '8 bytes', '20 bytes or more'],
                  ['Before sending', 'nothing', 'three-way handshake'],
                  ['Lost data', 'stays lost', 'is sent again'],
                  ['Order', 'as it arrives', 'as it was sent'],
                  ['Unit', 'messages', 'a stream of bytes'],
                  ['Slows down for others', 'no', 'yes'],
                  ['Typical use', 'DNS, DHCP, voice', 'web, files, mail'],
                ]}
              />
              <Predict
                question="A 10 Mbit/s link carries a TCP download. A UDP stream of 8 Mbit/s starts. What does the download get?"
                options={['5 Mbit/s', 'About 2 Mbit/s', '10 Mbit/s']}
                answer={1}
                why="UDP keeps sending at the pace of its application. TCP sees losses, takes them for congestion and settles for what is left."
              />
            </>
          ),
        },
        {
          id: 'window',
          title: 'The sliding window',
          body: (
            <>
              <P>
                The simplest reliable sender transmits a segment and waits for
                its ACK. On a long link it spends its life waiting. Allowing $W$
                segments in flight fills the silence.
              </P>
              <Eq>
                {tex`U = \min\!\left(1,\ \frac{W\cdot T_{\text{seg}}}{\text{RTT} + T_{\text{seg}}}\right)`}
              </Eq>
              <P>{tex`Here RTT is the propagation there and back. The time to put the segment on the link, $T_{\text{seg}}$, is counted apart.`}</P>
              <WindowTimeFigure />
              <P>
                The link is full when the window lasts until the first ACK
                returns, that is, for RTT **plus** one segment. In the figure,
                10 ms of round trip and 1 ms of segment make 11 segments. When
                segments are short compared with the RTT, that is close to the
                usual rule: rate times delay. With a smaller window you get
                about window over RTT, whatever the link can do.
              </P>
            </>
          ),
        },
        {
          id: 'acks',
          title: 'Acknowledgements',
          body: (
            <>
              <P>
                TCP numbers **bytes**, not segments. An ACK carries the number
                of the next byte the receiver is missing, so it confirms
                everything before it. If one ACK is lost, the next one covers
                for it.
              </P>
              <AckFigure />
              <P>
                Three duplicate ACKs are taken as proof of a loss, and the
                segment is sent again at once. If too few arrive, a timer has to
                expire first. TCP sets it from the round trips it measures:
              </P>
              <Eq>
                {tex`\begin{aligned} \text{RTTVAR} &\leftarrow \tfrac{3}{4}\,\text{RTTVAR} + \tfrac{1}{4}\,|\text{SRTT} - R| \\ \text{SRTT} &\leftarrow \tfrac{7}{8}\,\text{SRTT} + \tfrac{1}{8}\,R \\ \text{RTO} &= \text{SRTT} + 4\,\text{RTTVAR} \end{aligned}`}
              </Eq>
              <P>
                The order matters: the variation uses the average from before
                this measurement. Segments that were sent twice are not
                measured, because nobody knows which copy the ACK answers.
              </P>
            </>
          ),
        },
        {
          id: 'control',
          title: 'Two limits',
          body: (
            <>
              <P>
                The sender respects two windows and uses the smaller. **Flow
                control** protects the receiver, which announces in every ACK
                how much buffer it has left. **Congestion control** protects the
                network, which announces nothing. TCP has to guess.
              </P>
              <Eq>
                {tex`\text{in flight} \le \min(\text{cwnd},\ \text{rwnd})`}
              </Eq>
              <CwndFigure />
              <List
                items={[
                  '**Slow start:** the window doubles every round trip until it reaches the threshold.',
                  '**Congestion avoidance:** one more segment per round trip.',
                  '**Three duplicate ACKs:** the threshold and the window drop to half, and growth goes on from there.',
                  '**Timeout:** the threshold drops to half and the window to 1. Slow start again.',
                ]}
              />
              <P>
                Halving on loss and adding one otherwise makes long-lived flows
                converge to equal shares, as long as their round trips are
                alike. The one with the shorter RTT grows faster.
              </P>
            </>
          ),
        },
        {
          id: 'by-heart',
          title: 'Before the lab',
          body: (
            <ByHeart
              items={[
                'Opening: SYN, SYN-ACK, ACK. A SYN and a FIN use up one sequence number each.',
                'Closing: each direction ends on its own, with FIN and ACK.',
                'MSS is the MTU minus 40: 1460 bytes over Ethernet with IPv4 and no options.',
                'A window of zero stops the sender, which keeps probing until it opens.',
                'The window field has 16 bits. Without window scaling, 65 535 bytes per round trip is the ceiling.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
