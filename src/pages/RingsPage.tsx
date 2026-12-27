import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { FillFigure, RingFigure } from '@/figures/rings.tsx'

const tex = String.raw

export function RingsPage() {
  return (
    <Lesson
      path="/rings"
      lead="When several flows want the same link, somebody has to say what is fair. Max-min fairness is the usual answer, and a ring is where exams like to test it."
      sections={[
        {
          id: 'fair',
          title: 'What fair means',
          body: (
            <>
              <P>
                Equal shares sound fair until one flow cannot use its share
                because it is stuck on another link. The bits it leaves should
                go to somebody. A division is **max-min fair** when no flow can
                gain without taking from another that has the same or less.
              </P>
              <P>
                To find it, look for the link that offers the least per flow.
                Give its flows that much and forget about them. Then repeat with
                what is left.
              </P>
              <Eq>
                {tex`r = \frac{C - \sum\text{rates already settled}}{\text{flows still open}}`}
              </Eq>
              <Predict
                question="Flow 2 crosses three links. The middle one is the tightest. What does flow 2 get on the other two?"
                options={[
                  'An equal share of each link',
                  'The same as on the middle link',
                  'More, because those links have room',
                ]}
                answer={1}
                why="A flow has a single rate from end to end. Whatever its tightest link allows is all it can bring to the others, and that frees capacity there."
              />
              <FillFigure />
            </>
          ),
        },
        {
          id: 'weights',
          title: 'Weights and minimum rates',
          body: (
            <>
              <P>
                With weights, count units of weight instead of flows. A flow of
                weight 3 gets three shares of its bottleneck.
              </P>
              <Eq>
                {tex`r_i = w_i\cdot\frac{C - \sum\text{settled}}{\sum\text{open weights}}`}
              </Eq>
              <Table
                caption="Other rules on a link of capacity B, minima M₁ to Mₙ adding up to M"
                head={['Rule', 'Rate of flow i']}
                rows={[
                  ['Minimum plus an equal part of the rest', '$M_i + (B-M)/N$'],
                  ['Proportional to the minimum', '$B\\cdot M_i/M$'],
                  ['Weights chosen by the operator', '$B\\cdot w_i/\\sum w$'],
                ]}
              />
              <P>
                Constant-rate traffic is not up for discussion. Subtract it from
                the capacity before anything else.
              </P>
              <Worked
                title="A link shared four ways"
                problem="A 100 Mbit/s link carries a constant circuit of 20 Mbit/s and three elastic connections with minima of 10, 20 and 30 Mbit/s. Compare the first two rules."
                steps={[
                  {
                    do: 'Take the circuit out first.',
                    eq: tex`B = 100 - 20 = 80\text{ Mbit/s}`,
                  },
                  {
                    do: 'Minimum plus equal part. There are 20 to spare.',
                    eq: tex`10 + \tfrac{20}{3} = 16.67 \qquad 26.67 \qquad 36.67`,
                  },
                  {
                    do: 'Proportional to the minimum.',
                    eq: tex`80\cdot\tfrac{10}{60} = 13.33 \qquad 26.67 \qquad 40`,
                  },
                  {
                    do: 'Both add up to 80. The second favours whoever signed for more.',
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'time',
          title: 'Flows that come and go',
          body: (
            <>
              <P>
                Fair shares hold while the same flows are active. When one
                starts or ends, everything is worked out again. Cut the time
                line at every start and every end, and solve each stretch as a
                problem of its own.
              </P>
              <Worked
                title="Three transfers"
                problem="Link 1 has 80 Mbit/s and link 2, after it, 240. Flow 1 crosses both from 0 to 4 s. Flows 2 and 3 use link 2, from 1 to 3 s and from 2 to 5 s. How much does flow 2 transfer?"
                steps={[
                  {
                    do: '**0 to 1 s.** Flow 1 is alone and link 1 holds it at 80.',
                  },
                  {
                    do: '**1 to 2 s.** Link 2 would give 120 to each. Flow 1 can only bring 80, so flow 2 takes the rest.',
                    eq: tex`240 - 80 = 160\text{ Mbit/s}`,
                  },
                  {
                    do: '**2 to 3 s.** All three are active. Link 2 offers 80 to each, the same as link 1, and everybody gets it.',
                    eq: tex`240/3 = 80\text{ Mbit/s}`,
                  },
                  {
                    do: 'Rate times time, stretch by stretch.',
                    eq: tex`160\cdot 1 + 80\cdot 1 = 240\text{ Mbit}`,
                  },
                ]}
              />
              <P>
                Weights change the split of link 2 and nothing else. A flow held
                back by link 1 gains nothing from a higher weight.
              </P>
            </>
          ),
        },
        {
          id: 'ring',
          title: 'A ring that heals itself',
          body: (
            <>
              <P>
                A double ring has two fibres turning in opposite directions.
                Every span therefore has two directed links, and a flow only
                competes with those that share its **direction**.
              </P>
              <P>
                When a span is cut, the nodes on both sides join the two rings
                together. Traffic runs into the cut, turns round and comes back
                the long way. Nothing is lost for longer than about 50 ms, but
                everybody now shares fewer links.
              </P>
              <RingFigure />
              <P>
                Under **loop back at the cut**, a flow first travels to the
                break and then returns, passing its own source again. The
                alternative is to warn the source, which sends the other way
                from the start. That wastes less capacity and takes longer to
                react. Read which one the statement describes, and write every
                path down before you count flows per link.
              </P>
              <P>
                Sometimes the loads are given and the flows are asked. Look for
                a link that only one flow uses, since its load **is** that flow.
                Take it away from the other links and look again. With the rates
                in hand, put every flow back on its old path: the busiest link
                tells you what the ring needed before the cut.
              </P>
              <Worked
                title="From loads to flows"
                problem="After a cut, flow 1 follows B-C-D, flow 2 C-D-E and flow 3 B-C. The links carry 7 Gbit/s (B to C), 9 (C to D) and 5 (D to E)."
                steps={[
                  { do: 'Only flow 2 uses D to E, so it carries 5.' },
                  {
                    do: 'C to D has flows 1 and 2.',
                    eq: tex`9 - 5 = 4\text{ Gbit/s for flow 1}`,
                  },
                  {
                    do: 'B to C has flows 1 and 3.',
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
                  'One cut: every node still reaches every other. Two cuts: the ring splits into islands.',
                  'A frame is removed at its destination, so the rest of the ring is free for others.',
                  'Recovery in under 50 ms, the figure SDH set.',
                  'Check your answer: on each bottleneck, the rates must add up to the capacity.',
                ]}
              />
              <P>A quick order of work for the whole exercise:</P>
              <List
                items={[
                  'List the path of each flow, link by link, with its direction.',
                  'Count open flows per directed link and divide.',
                  'Settle the smallest result, subtract, repeat.',
                  'After the cut, start from the first line again. The paths have changed.',
                ]}
              />
            </>
          ),
        },
      ]}
    />
  )
}
