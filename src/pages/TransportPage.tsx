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
      lead="IP provides best-effort packet delivery. UDP adds port multiplexing with minimal overhead, while TCP builds an ordered, reliable byte stream with sliding windows, cumulative ACKs, flow control, and congestion control."
      sections={[
        {
          id: 'two',
          title: 'UDP vs TCP',
          body: (
            <>
              <Table
                caption="Transport layer comparison"
                head={['Feature', 'UDP', 'TCP']}
                rows={[
                  ['Header size', '8 bytes', '20 bytes minimum'],
                  ['Connection setup', 'None', 'Three-way handshake'],
                  ['Lost data', 'Dropped', 'Retransmitted'],
                  ['Ordering', 'Arrival order', 'Original byte order'],
                  ['Abstraction', 'Discrete datagrams', 'Byte stream'],
                  ['Congestion control', 'No', 'Yes'],
                  [
                    'Typical uses',
                    'DNS, DHCP, voice',
                    'Web, file transfer, mail',
                  ],
                ]}
              />
              <Predict
                question="A 10 Mbit/s link carries a saturated TCP download when an 8 Mbit/s constant-rate UDP stream starts. What throughput does TCP get?"
                options={['5 Mbit/s', 'About 2 Mbit/s', '10 Mbit/s']}
                answer={1}
                why="UDP keeps transmitting at 8 Mbit/s without backing off. TCP interprets packet drops as congestion and shrinks its window until it fills the remaining ~2 Mbit/s."
              />
            </>
          ),
        },
        {
          id: 'window',
          title: 'Sliding window and utilisation',
          body: (
            <>
              <P>
                A stop-and-wait sender transmits one segment and stays idle
                until its ACK returns. Allowing $W$ unacknowledged segments in
                flight keeps the link busy during propagation delay:
              </P>
              <Eq>
                {tex`U = \min\!\left(1,\ \frac{W\cdot T_{\text{seg}}}{\text{RTT} + T_{\text{seg}}}\right)`}
              </Eq>
              <P>{tex`Here RTT is the two-way propagation delay, and $T_{\text{seg}}$ is the serialisation time of one segment.`}</P>
              <WindowTimeFigure />
              <P>
                {tex`The link reaches 100% utilisation once $W \cdot T_{\text{seg}} \ge \text{RTT} + T_{\text{seg}}$, meaning the sender keeps transmitting until the first ACK arrives back. In the figure, 10 ms RTT plus 1 ms per segment requires 11 segments.`}
              </P>
              <P>
                {tex`When $T_{\text{seg}} \ll \text{RTT}$, the filling window approaches the bandwidth-delay product $R \cdot \text{RTT}$. Below that window, throughput is capped at roughly $W \cdot L_{\text{seg}} / \text{RTT}$ (in bit/s, with $W$ in segments and $L_{\text{seg}}$ in bits).`}
              </P>
            </>
          ),
        },
        {
          id: 'acks',
          title: 'Cumulative ACKs and RTO',
          body: (
            <>
              <P>
                TCP sequence numbers count **bytes**. Every ACK carries the next
                byte expected by the receiver, cumulatively confirming all
                earlier bytes. If one ACK is lost, a later ACK supersedes it.
              </P>
              <AckFigure />
              <P>
                Receiving three duplicate ACKs signals a missing segment and
                triggers **fast retransmit** immediately. If fewer than three
                duplicates arrive, the sender waits for its retransmission timer
                (RTO), updated from measured round-trip samples $R$:
              </P>
              <Eq>
                {tex`\begin{aligned} \text{RTTVAR} &\leftarrow \tfrac{3}{4}\,\text{RTTVAR} + \tfrac{1}{4}\,|\text{SRTT} - R| \\ \text{SRTT} &\leftarrow \tfrac{7}{8}\,\text{SRTT} + \tfrac{1}{8}\,R \\ \text{RTO} &= \text{SRTT} + 4\,\text{RTTVAR} \end{aligned}`}
              </Eq>
              <P>
                Update RTTVAR first using the previous SRTT, then update SRTT.
                Retransmitted segments are excluded from RTT sampling because
                the sender cannot tell whether the ACK matches the first copy or
                the retransmission (Karn&apos;s algorithm).
              </P>
            </>
          ),
        },
        {
          id: 'control',
          title: 'Flow and congestion control',
          body: (
            <>
              <P>
                A TCP sender obeys two window limits and caps bytes in flight at
                the smaller of the two. **Flow control** (`rwnd`) protects the
                receiver buffer, advertised in every ACK header. **Congestion
                control** (`cwnd`) protects shared network links by probing
                capacity and backing off on packet loss.
              </P>
              <Eq>
                {tex`\text{in flight} \le \min(\text{cwnd},\ \text{rwnd})`}
              </Eq>
              <CwndFigure />
              <List
                items={[
                  '**Slow start:** `cwnd` doubles every RTT until it reaches `ssthresh`.',
                  '**Congestion avoidance:** `cwnd` increases by 1 MSS per RTT.',
                  '**Three duplicate ACKs:** `ssthresh` and `cwnd` drop to half of `cwnd`, continuing in congestion avoidance.',
                  '**Timeout:** `ssthresh` drops to half of `cwnd` and `cwnd` resets to 1 MSS, restarting slow start.',
                ]}
              />
              <P>
                Additive increase with multiplicative decrease (AIMD) causes
                competing long-lived TCP flows with similar RTTs to converge to
                equal shares. Shorter-RTT flows complete more cycles per second
                and grow faster.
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
                'Connection setup: SYN, SYN-ACK, ACK. SYN and FIN each consume one sequence number.',
                'Teardown: each direction closes independently with FIN and ACK.',
                'Standard Ethernet MSS over IPv4 (zero options): 1500 − 20 (IP) − 20 (TCP) = 1460 bytes.',
                'When `rwnd = 0`, the sender stops data transmission and sends periodic zero-window probes until buffer space reopens.',
                'The TCP window header field is 16 bits, capping unscaled windows at 65 535 bytes per RTT.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
