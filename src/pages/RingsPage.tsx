import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { FillFigure, RingFigure } from '@/figures/rings.tsx'

const tex = String.raw

export function RingsPage() {
  return (
    <Lesson
      path="/rings"
      lead="When multiple flows share links, max-min fairness allocates rates so no flow is starved while unused capacity is redistributed. Dual rings combine this with automatic cut recovery."
      sections={[
        {
          id: 'fair',
          title: 'Max-min fairness',
          body: (
            <>
              <P>
                Splitting every link equally wastes capacity whenever one flow
                is capped by a tighter link elsewhere. An allocation is
                **max-min fair** when you cannot raise any flow&apos;s rate
                without lowering another flow that already has the same or less.
              </P>
              <P>
                Think of raising every open flow&apos;s rate together until the
                tightest link fills up. Freeze the flows crossing that link at
                its per-flow share, subtract their rates from every link they
                cross, and repeat until every flow is settled:
              </P>
              <Eq>
                {tex`r = \frac{C - \sum\text{rates already settled}}{\text{flows still open}}`}
              </Eq>
              <Predict
                question="Flow 2 crosses three links, and the middle link is the tightest. What rate does flow 2 take on the first and third links?"
                options={[
                  'An equal share of each link independently',
                  'The same rate set by the middle link',
                  'A higher rate on the wider links',
                ]}
                answer={1}
                why="A single flow has one end-to-end rate. Its tightest link caps what it carries on every other link along its path, leaving the remaining capacity on those links for other flows."
              />
              <FillFigure />
            </>
          ),
        },
        {
          id: 'weights',
          title: 'Weights and minimum rates',
          sub: [{ id: 'worked-weights', title: 'Sharing one link' }],
          body: (
            <>
              <P>
                With weighted max-min fairness, replace the flow count in the
                denominator with the sum of open weights. A flow of weight 3
                receives three shares of its bottleneck link:
              </P>
              <Eq>
                {tex`r_i = w_i\cdot\frac{C - \sum\text{settled}}{\sum\text{open weights}}`}
              </Eq>
              <Table
                caption="Single-link sharing rules (capacity B, minima M₁ to Mₙ summing to M)"
                head={['Rule', 'Rate of flow i']}
                rows={[
                  ['Minimum plus equal share of surplus', '$M_i + (B-M)/N$'],
                  ['Proportional to minimum', '$B\\cdot M_i/M$'],
                  ['Operator-assigned weights', '$B\\cdot w_i/\\sum w$'],
                ]}
              />
              <P>
                Constant-rate circuits have fixed demand: subtract them from
                link capacity first, then share the remainder among elastic
                flows.
              </P>
              <Worked
                id="worked-weights"
                title="Sharing one link across four flows"
                problem="A 100 Mbit/s link carries a 20 Mbit/s constant-rate circuit and three elastic flows with minima of 10, 20, and 30 Mbit/s. Compare the first two sharing rules."
                steps={[
                  {
                    do: 'Subtract the constant-rate circuit first.',
                    eq: tex`B = 100 - 20 = 80\text{ Mbit/s}`,
                  },
                  {
                    do: 'Minimum plus equal surplus (20 Mbit/s left after 10 + 20 + 30 = 60).',
                    eq: tex`10 + \tfrac{20}{3} = 16.67 \qquad 26.67 \qquad 36.67`,
                  },
                  {
                    do: 'Proportional to the minima.',
                    eq: tex`80\cdot\tfrac{10}{60} = 13.33 \qquad 26.67 \qquad 40`,
                  },
                  {
                    do: 'Both allocations sum to 80 Mbit/s; the proportional rule gives more surplus to higher-minimum contracts.',
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'time',
          title: 'Flows starting and stopping',
          sub: [{ id: 'worked-timed', title: 'Three timed transfers' }],
          body: (
            <>
              <P>
                Fair shares stay constant only while the active set of flows is
                unchanged. Split the timeline at every start and finish event,
                solve max-min fairness on each interval separately, and sum rate
                times duration to get total volume.
              </P>
              <Worked
                id="worked-timed"
                title="Three timed transfers"
                problem="Link 1 has 80 Mbit/s and link 2 has 240 Mbit/s. Flow 1 crosses both from 0 to 4 s. Flow 2 uses link 2 from 1 to 3 s, and flow 3 uses link 2 from 2 to 5 s. How much data does flow 2 transfer?"
                steps={[
                  {
                    do: '**0 to 1 s.** Only flow 1 is active; link 1 caps it at 80 Mbit/s.',
                  },
                  {
                    do: '**1 to 2 s.** Link 2 offers 120 Mbit/s each, yet flow 1 is capped at 80 Mbit/s by link 1, so flow 2 takes the remaining 160 Mbit/s.',
                    eq: tex`240 - 80 = 160\text{ Mbit/s}`,
                  },
                  {
                    do: '**2 to 3 s.** All three flows are active. Link 2 offers 80 Mbit/s each, matching link 1.',
                    eq: tex`240/3 = 80\text{ Mbit/s}`,
                  },
                  {
                    do: 'Multiply rate by duration over each active interval for flow 2.',
                    eq: tex`160\cdot 1 + 80\cdot 1 = 240\text{ Mbit}`,
                  },
                ]}
              />
              <P>
                Giving flow 1 a higher weight changes only the split on link 2.
                It can never raise flow 1 above link 1&apos;s 80 Mbit/s ceiling.
              </P>
            </>
          ),
        },
        {
          id: 'ring',
          title: 'Dual rings and cut protection',
          sub: [{ id: 'worked-loads', title: 'Recovering flow rates' }],
          body: (
            <>
              <P>
                A dual ring has two fibres carrying traffic in opposite
                directions. Every span therefore consists of two directed links,
                and a flow competes only with flows travelling in the same
                **direction** on that span.
              </P>
              <P>
                When a span is cut, the two adjacent nodes bridge the two rings
                together. Traffic travels to the break, loops onto the opposite
                ring, and goes around the other way to its destination. Recovery
                takes under 50 ms, while flows now share longer paths across
                fewer spans.
              </P>
              <RingFigure />
              <P>
                With **loopback at the cut** (default in exam problems), an
                affected flow travels to the break, turns back onto the reverse
                ring, and passes its own source again. With **source
                rerouting**, the source is notified and sends directly onto the
                reverse ring, saving capacity at the cost of slower reaction.
                Check which mode the problem specifies and list every directed
                path before counting flows per span.
              </P>
              <P>
                Reverse problems give link loads after a cut and ask for the
                individual flow rates. Find a directed link used by only one
                flow: its load equals that flow&apos;s rate. Subtract that flow
                from every other link it crosses and repeat. Once all flow rates
                are known, place each flow back onto its shortest intact path to
                find the pre-cut capacity required on the busiest link.
              </P>
              <Worked
                id="worked-loads"
                title="Recovering flow rates from link loads"
                problem="After a cut, flow 1 follows B-C-D, flow 2 follows C-D-E, and flow 3 follows B-C. Measured link loads are 7 Gbit/s (B to C), 9 Gbit/s (C to D), and 5 Gbit/s (D to E)."
                steps={[
                  {
                    do: 'Only flow 2 crosses D to E, so flow 2 carries 5 Gbit/s.',
                  },
                  {
                    do: 'C to D carries flows 1 and 2.',
                    eq: tex`9 - 5 = 4\text{ Gbit/s for flow 1}`,
                  },
                  {
                    do: 'B to C carries flows 1 and 3.',
                    eq: tex`7 - 4 = 3\text{ Gbit/s for flow 3}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'by-heart',
          title: 'Before the exam',
          body: (
            <>
              <ByHeart
                items={[
                  'A single span cut leaves every node reachable. Two cuts split the ring into disconnected islands.',
                  'Destination stripping removes a frame at its destination, freeing downstream spans for other flows.',
                  'Ring protection recovers in under 50 ms (the SDH benchmark).',
                  'Sanity check: on every bottleneck link, the settled rates must sum exactly to link capacity.',
                ]}
              />
              <P>Solving ring problems:</P>
              <List
                items={[
                  'Write every flow path link by link, keeping direction explicit.',
                  'Count open flows on each directed link and divide residual capacity.',
                  'Settle the tightest link, subtract its flows from all crossed links, and repeat.',
                  'After a cut, recompute every affected path from scratch before running max-min again.',
                ]}
              />
            </>
          ),
        },
      ]}
    />
  )
}
