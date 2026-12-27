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
        ? `**${String(s.t)} ms.** Above 5, discarded. Level and clock stay at ${trim(s.level)} and ${trim(s.lct)}.`
        : s.verdict === 'regular'
          ? `**${String(s.t)} ms.** Below 0, regular. The bucket restarts at 6.`
          : `**${String(s.t)} ms.** Between 0 and 5, tolerated. The level becomes ${trim(s.level)}.`,
    eq: tex`X' = ${tn(x)} - (${String(s.t)} - ${tn(lct)}) = ${tn(s.found)}`,
  }
})

export function PolicingPage() {
  return (
    <Lesson
      path="/policing"
      lead="A customer signs for a rate and then sends packets, which are not a rate. Policing is the rule that decides, packet by packet, whether the promise was kept."
      sections={[
        {
          id: 'rates',
          title: 'Peak and mean',
          body: (
            <>
              <P>
                A packet has a size and a moment. To speak of a rate, spread its
                bits over the gap until the next packet starts. The highest of
                those rates is the **peak**. The whole volume over the whole
                time is the **mean**.
              </P>
              <Eq>
                {tex`r_i = \frac{L_i}{t_{i+1}-t_i} \qquad r_{\text{peak}} = \max_i r_i \qquad r_{\text{mean}} = \frac{\sum_{i<n} L_i}{t_n - t_1}`}
              </Eq>
              <P>
                The last packet has no gap after it, so its bits stay out of
                both sums. Move the third packet below. The mean stays where it
                was, since neither the total nor the ends changed.
              </P>
              <RateFigure />
              <P>
                The line must run at least at the peak rate, or packets would
                pile up. Several flows rarely peak together, and that is what a
                multiplexer sells: the **multiplexing gain** is the sum of peaks
                over the sum of means.
              </P>
              <Eq>
                {tex`G = \frac{\sum_k r_{\text{peak},k}}{\sum_k r_{\text{mean},k}}`}
              </Eq>
              <Table
                caption="Two ways to say yes to a new connection"
                head={['Admission by', 'Condition', 'What you get']}
                rows={[
                  [
                    'Peak rate',
                    '$\\sum r_{\\text{peak}} \\le C$',
                    'No queues, no loss, an idle link most of the time',
                  ],
                  [
                    'Mean rate',
                    '$\\sum r_{\\text{mean}} \\le C$',
                    'More customers, with queues and loss when bursts meet',
                  ],
                ]}
              />
            </>
          ),
        },
        {
          id: 'bucket',
          title: 'The leaky bucket',
          body: (
            <>
              <P>
                Imagine a bucket that drains one millisecond of water per
                millisecond. Each accepted packet pours in $I$ milliseconds,
                which is the time it deserves at the contracted rate. If packets
                come exactly on schedule, each finds the bucket just empty.
              </P>
              <Eq>
                {tex`I = \frac{\text{packet size}}{\text{contracted rate}} \qquad X' = X - (t - \text{LCT})`}
              </Eq>
              <P>
                $X$ is the level left by the last accepted packet and LCT the
                time it arrived. So $X'$ is what the new packet finds. It reads
                as **how early the packet is**, in milliseconds, and the
                tolerance $L$ is how early it may be.
              </P>
              <List
                items={[
                  "$X' < 0$: late. **Regular**. The bucket was empty, so the new level is $I$.",
                  "$0 \\le X' \\le L$: on time or early, within tolerance. **Tolerated**. The new level is $X' + I$.",
                  "$X' > L$: too early. **Discarded**. Nothing is poured in, so $X$ and LCT stay as they were.",
                ]}
              />
              <Predict
                question="Two packets arrive too early, one right after the other. The first is discarded. Does that make life harder for the second?"
                options={[
                  'Yes, the first one raised the level',
                  'No, a discarded packet leaves no trace',
                  'Only if the second is also discarded',
                ]}
                answer={1}
                why="A discarded packet pours nothing in. The bucket keeps draining from the last **accepted** packet, so the second one finds a lower level than the first did."
              />
              <BucketFigure />
              <P>
                The table is the answer you write on paper. Copy its columns
                before you start: arrival, $X'$, verdict, new $X$, new LCT.
              </P>
              <Worked
                title="Five packets by hand"
                problem={`Packets of 1500 bytes under a 2 Mbit/s contract with 5 ms of tolerance arrive at ${list(TIMES)} ms.`}
                steps={[
                  {
                    do: 'The increment first.',
                    eq: tex`I = \frac{12\,000}{2\cdot 10^6} = 6\text{ ms}`,
                  },
                  ...workedSteps,
                ]}
              />
              <P>
                The question that usually closes the exercise is when one more
                packet would be safe. Solve $X' = L$ for the time, and then $X'
                = 0$.
              </P>
              <Eq>
                {tex`t_{\text{accepted}} = \text{LCT} + X - L \qquad t_{\text{regular}} > \text{LCT} + X`}
              </Eq>
              <P>
                If the first of the two falls before the last arrival, the
                answer is simply any time from now on.
              </P>
              <P>
                The question also comes backwards: which tolerance would let
                **every** packet through? Run the table accepting all of them.
                The highest $X'$ you meet is the answer.
              </P>
            </>
          ),
        },
        {
          id: 'dual',
          title: 'Two rates, two buckets',
          body: (
            <>
              <P>
                One bucket already lets a short burst through and stops a long
                one, but it says nothing about how fast the burst may come. A
                second bucket limits that on its own. The first watches the peak
                rate with a small tolerance, the second the sustained rate with
                a large one. A packet has to pass both.
              </P>
              <BucketFigure dual />
              <P>
                Here each bucket keeps its own memory: a packet stopped by one
                may still raise the level of the other. Work them out as two
                separate tables and cross them at the end. In the ATM standards
                a cell updates the buckets only if both accept it, which can
                change later verdicts. If a statement does not say, write down
                which rule you are using.
              </P>
              <P>
                The size of the sustained tolerance follows from the longest
                burst you want to allow at peak rate. For $M$ packets:
              </P>
              <Eq>{tex`L_s = (M-1)\,(I_s - I_p)`}</Eq>
            </>
          ),
        },
        {
          id: 'window',
          title: 'The jumping window',
          body: (
            <>
              <P>
                A cheaper rule counts bits in fixed windows. The quota is rate
                times window length. A tolerance lets a window go over, and the
                excess is **charged to the next window**, which begins with that
                debt.
              </P>
              <WindowFigure />
              <P>
                Its weakness is the edge. A burst that straddles two windows can
                use both quotas at once, so twice the quota may pass in a
                moment. A discarded packet leaves no debt behind.
              </P>
            </>
          ),
        },
        {
          id: 'token',
          title: 'The token bucket',
          body: (
            <>
              <P>
                Turn the bucket upside down. Tokens drip in at the contracted
                rate $r$ and the bucket holds at most $b$. A packet takes as
                many tokens as it has bytes. The depth is the largest burst, and
                no packet larger than $b$ can ever pass.
              </P>
              <P>
                If there are not enough tokens, the same bucket can do two jobs.
                A **policer** discards the packet. A **shaper** makes it wait
                until enough have dripped in, and the packets behind it wait
                too.
              </P>
              <TokenFigure />
              <P>
                A packet of $n$ bytes that reaches the head of the queue and
                finds $k$ tokens waits $\max(0, n-k)/r$ there. If it had to
                wait, it leaves the bucket empty and the next one starts from
                nothing. Any time spent behind other packets comes on top.
              </P>
              <P>
                In any interval of length $T$ at most $b + rT$ bytes get
                through. When the packet size is fixed, this is the leaky bucket
                again: a full token bucket is an empty leaky one.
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
                Data services often sell two rates. What stays under the
                committed rate is guaranteed. The excess rate comes on top of
                it: traffic between CIR and CIR + EIR is carried but **marked**
                as the first to go if there is congestion. The rest is dropped
                at the door.
              </P>
              <Eq>
                {tex`B_c = \text{CIR}\cdot T_c \qquad B_e = \text{EIR}\cdot T_c`}
              </Eq>
              <BurstFigure />
              <P>
                The burst climbs at the speed of the access line, not at the
                committed rate, and that is why it runs into the limits. A
                dropped frame does not count towards the total.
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
                "First packet: $X' = 0$. It counts as tolerated, not regular.",
                "$X' = L$ still passes. Only $X' > L$ is discarded.",
                'Policing **discards or marks**. Shaping **delays** in a buffer and loses nothing while there is room.',
                'Admission control acts once, when a connection asks to enter. Policing acts on every packet.',
                'If a question asks when a packet can be **sent**, check whether the line is still busy with the previous one.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
