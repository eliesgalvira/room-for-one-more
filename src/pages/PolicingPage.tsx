import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { leakyBucket } from '@/domain/policing.ts'
import {
  BucketFigure,
  BurstFigure,
  RateFigure,
  TokenFigure,
  WindowFigure,
} from '@/figures/policing.tsx'
import { list, tn, trim } from '@/lib/format.ts'

const tex = String.raw

const TIMES = [0, 4, 7, 9, 20]
const WORKED = leakyBucket(TIMES, 6, 5)
const workedSteps = WORKED.map((s, i) => {
  const before = WORKED[i - 1]
  const x = before?.level ?? 0
  const lct = before?.lct ?? 0
  return {
    do:
      s.verdict === 'discarded'
        ? `**${String(s.t)} ms.** $X' > 5$, so discard. $X = ${trim(s.level)}$ and LCT $= ${trim(s.lct)}$ stay unchanged.`
        : s.verdict === 'regular'
          ? `**${String(s.t)} ms.** $X' < 0$, so regular. Reset $X = 6$ and LCT $= ${trim(s.lct)}$.`
          : `**${String(s.t)} ms.** $0 \\le X' \\le 5$, so tolerated. Set $X = ${trim(s.level)}$ and LCT $= ${trim(s.lct)}$.`,
    eq: tex`X' = ${tn(x)} - (${String(s.t)} - ${tn(lct)}) = ${tn(s.found)}`,
  }
})

export function PolicingPage() {
  return (
    <Lesson
      path="/policing"
      lead="A traffic contract sets a rate, while a sender emits discrete packets. Policing checks each packet on arrival to verify that the flow stays within its contract."
      sections={[
        {
          id: 'rates',
          title: 'Peak and mean rate',
          body: (
            <>
              <P>
                Each packet has a size $L_i$ and an arrival time $t_i$. Its
                instantaneous rate is its bits divided by the time until the
                next packet starts. The highest of those interval rates is the
                **peak rate**, and the total bits over the total elapsed time is
                the **mean rate**.
              </P>
              <Eq>
                {tex`r_i = \frac{L_i}{t_{i+1}-t_i} \qquad r_{\text{peak}} = \max_i r_i \qquad r_{\text{mean}} = \frac{\sum_{i<n} L_i}{t_n - t_1}`}
              </Eq>
              <P>
                Because the last packet has no interval after it, its bits stay
                out of both formulas. Move the third packet below: shrinking a
                gap raises the peak rate, while the mean stays fixed because
                neither the total bits nor the total duration changes.
              </P>
              <RateFigure />
              <P>
                To guarantee zero queueing, a link must reserve every
                flow&apos;s peak rate. Bursty flows rarely peak at the same
                instant, so a multiplexer can admit more of them. **Multiplexing
                gain** measures that ratio: the sum of peak rates divided by the
                sum of mean rates.
              </P>
              <Eq>
                {tex`G = \frac{\sum_k r_{\text{peak},k}}{\sum_k r_{\text{mean},k}}`}
              </Eq>
              <Table
                caption="Connection admission rules"
                head={['Admission basis', 'Condition', 'Result']}
                rows={[
                  [
                    'Peak rate',
                    '$\\sum r_{\\text{peak}} \\le C$',
                    'Zero queues and zero loss, with an underused link most of the time',
                  ],
                  [
                    'Mean rate',
                    '$\\sum r_{\\text{mean}} \\le C$',
                    'More admitted flows, with queues and possible loss when bursts overlap',
                  ],
                ]}
              />
            </>
          ),
        },
        {
          id: 'bucket',
          title: 'Leaky bucket',
          sub: [{ id: 'worked-bucket', title: 'Five packets by hand' }],
          body: (
            <>
              <P>
                The bucket measures time. Each accepted packet adds $I$ ms, the
                duration one packet occupies at the contracted rate, and the
                level falls by 1 ms every millisecond. For example, a 1500-byte
                (12 000-bit) packet on a 2 Mbit/s contract adds $I = 6$ ms. When
                packets arrive every 6 ms, each finds $X&apos; = 0$.
              </P>
              <Eq>
                {tex`I = \frac{\text{packet size}}{\text{contracted rate}} \qquad X' = X - (t - \text{LCT})`}
              </Eq>
              <P>
                {tex`Here $X$ is the level left by the last accepted packet and LCT is its arrival time. When the next packet arrives at time $t$, the elapsed drain is $t - \text{LCT}$, leaving level $X'$. A positive $X'$ measures how many milliseconds early the packet arrived, and the tolerance $L$ sets the maximum earliness allowed.`}
              </P>
              <List
                items={[
                  "$X' < 0$: late (**regular**). The bucket already emptied, so the new level resets to $I$.",
                  "$0 \\le X' \\le L$: on time or early within tolerance (**tolerated**). The new level becomes $X' + I$.",
                  "$X' > L$: too early (**discarded**). Nothing enters the bucket, so $X$ and LCT stay unchanged.",
                ]}
              />
              <Predict
                question="Two packets arrive too early, one right after the other. The first is discarded. Does that make acceptance harder for the second?"
                options={[
                  'Yes, because the first packet raised the bucket level',
                  'No, because a discarded packet leaves the bucket unchanged',
                  'Only if the second packet is also discarded',
                ]}
                answer={1}
                why="A discarded packet adds nothing to $X$ and leaves LCT unchanged. The bucket keeps draining from the last **accepted** packet, so the second packet finds a lower $X'$ than the first did."
              />
              <BucketFigure />
              <P>
                On paper, trace the bucket in five columns: arrival time, $X'$,
                verdict, new $X$, and new LCT.
              </P>
              <Worked
                id="worked-bucket"
                title="Five packets by hand"
                problem={`Packets of 1500 bytes under a 2 Mbit/s contract with 5 ms tolerance arrive at ${list(TIMES)} ms.`}
                steps={[
                  {
                    do: 'Compute the increment $I$ at 2 Mbit/s.',
                    eq: tex`I = \frac{12\,000}{2\cdot 10^6} = 6\text{ ms}`,
                  },
                  ...workedSteps,
                ]}
              />
              <P>
                To find when the next packet can arrive safely, solve $X&apos; =
                L$ for the earliest accepted time. A packet is regular only when
                $X&apos; &lt; 0$, strictly after the bucket empties:
              </P>
              <Eq>
                {tex`t_{\text{accepted}} = \text{LCT} + X - L \qquad t_{\text{regular}} > \text{LCT} + X`}
              </Eq>
              <P>
                {tex`If $t_{\text{accepted}}$ falls before the last packet's arrival, the next packet is accepted immediately.`}
              </P>
              <P>
                To find the smallest tolerance $L$ that accepts every packet,
                trace the table accepting all packets unconditionally. The
                highest $X'$ encountered is the required $L$.
              </P>
            </>
          ),
        },
        {
          id: 'dual',
          title: 'Dual leaky bucket',
          body: (
            <>
              <P>
                One bucket limits long bursts while still permitting packets to
                arrive back to back. Pairing two buckets controls both: the peak
                bucket enforces the peak rate with a small tolerance $L_p$, and
                the sustained bucket enforces the average rate with a larger
                tolerance $L_s$. A packet passes when both buckets accept it.
              </P>
              <BucketFigure dual />
              <P>
                In this course, each bucket keeps its own state independently: a
                packet discarded by one bucket can still increment the other.
                Work out two separate tables and keep the packets accepted by
                both. (In ATM standards, a cell updates the buckets only if both
                accept it, which can alter later verdicts. If a problem leaves
                this unspecified, state which rule you use.)
              </P>
              <P>
                To allow a burst of $M$ packets at peak rate (spaced by $I_p$),
                each packet after the first adds $I_s - I_p$ to the sustained
                bucket. The sustained tolerance that passes all $M$ packets is:
              </P>
              <Eq>{tex`L_s = (M-1)\,(I_s - I_p)`}</Eq>
            </>
          ),
        },
        {
          id: 'window',
          title: 'Jumping window',
          body: (
            <>
              <P>
                A simpler policer counts bits inside fixed windows of length
                $T$. Each window has a quota of $r \cdot T$ bits. A tolerance
                lets a window exceed its quota, and the excess carries over as
                **debt** into the next window.
              </P>
              <WindowFigure />
              <P>
                Its main flaw is the window boundary. A burst split across the
                end of one window and the start of the next can use both quotas
                back to back, passing up to twice the quota in a short span.
                Discarded packets leave no debt.
              </P>
            </>
          ),
        },
        {
          id: 'token',
          title: 'Token bucket',
          body: (
            <>
              <P>
                A token bucket tracks permission to send directly. Tokens arrive
                at the contracted rate $r$ up to a maximum depth $b$. Each
                packet spends one token per byte, so $b$ caps the largest burst
                and no packet larger than $b$ can ever pass.
              </P>
              <P>
                When a packet arrives with too few tokens, the bucket can act in
                two ways. A **policer** discards the packet immediately. A
                **shaper** buffers it until enough tokens accumulate, delaying
                any packets behind it as well.
              </P>
              <TokenFigure />
              <P>
                A packet of $n$ bytes that reaches the head of a shaper queue
                with $k$ tokens available waits $\max(0, n - k) / r$ there. If
                it waits, it leaves the bucket empty so the next packet starts
                from zero tokens. Time spent waiting behind earlier packets adds
                on top.
              </P>
              <P>
                Over any interval of length $T$, at most $b + rT$ bytes can
                leave. For fixed-size packets, a token bucket behaves
                identically to a leaky bucket: a full token bucket corresponds
                to an empty leaky bucket.
              </P>
            </>
          ),
        },
        {
          id: 'burst',
          title: 'Committed and excess burst',
          body: (
            <>
              <P>
                Data services often specify two rates over a measurement
                interval $T_c$. Traffic up to the committed burst $B_c$ is
                guaranteed. Traffic between $B_c$ and $B_c + B_e$ is carried and
                **marked** discard-eligible during congestion. Any frame that
                would push the total above $B_c + B_e$ is dropped immediately.
              </P>
              <Eq>
                {tex`B_c = \text{CIR}\cdot T_c \qquad B_e = \text{EIR}\cdot T_c`}
              </Eq>
              <BurstFigure />
              <P>
                Because frames arrive at the faster access-line rate rather than
                at CIR, cumulative bits climb steeply and hit $B_c$ and $B_c +
                B_e$ before $T_c$ ends. Dropped frames are excluded from the
                cumulative count.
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
                "The first packet finds $X' = 0$ and counts as **tolerated**.",
                "$X' = L$ still passes as tolerated; only $X' > L$ is discarded.",
                'Policing **discards or marks** excess packets. Shaping **delays** them in a buffer with zero loss while space holds.',
                'Admission control acts once when a connection requests entry. Policing checks every packet.',
                'When asked for the earliest time a packet can be **sent**, check whether the access line is still transmitting the previous packet.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
