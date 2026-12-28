import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import {
  CONTAINERS,
  STM1_MBPS,
  carriedMbps,
  pack,
  utilisation,
} from '@/domain/sdh.ts'
import type { Load } from '@/domain/sdh.ts'
import { FrameMapFigure, SeatFigure } from '@/figures/sdh.tsx'
import { tn } from '@/lib/format.ts'

const tex = String.raw

const DEMAND: Load = { 'VC-11': 10, 'VC-12': 20, 'VC-2': 6, 'VC-3': 2 }
const PACK = pack(DEMAND)

export function SdhPage() {
  return (
    <Lesson
      path="/sdh"
      lead="SDH packs circuits into fixed virtual containers inside 125 µs frames. Dimensioning a link means mapping each circuit to its container, rounding up through the multiplexing hierarchy, and checking how much room remains."
      sections={[
        {
          id: 'containers',
          title: 'Virtual containers and TUG-2',
          body: (
            <>
              <P>
                Every circuit is placed into the **smallest virtual container**
                whose rate covers it. That full container stays reserved even
                when the circuit uses less than its ceiling.
              </P>
              <Table
                caption="SDH virtual containers"
                head={['Container', 'Rate (Mbit/s)', 'Packing', 'Per STM-1']}
                rows={[
                  ['VC-11', '1.544', '4 per TUG-2', '84'],
                  ['VC-12', '2.048', '3 per TUG-2', '63'],
                  ['VC-2', '6.312', '1 per TUG-2', '21'],
                  ['VC-3', '34.368 or 44.736', '7 TUG-2', '3'],
                  ['VC-4', '139.264', '21 TUG-2', '1'],
                ]}
              />
              <P>
                One STM-1 frame holds 21 TUG-2 slots arranged in three TUG-3
                groups of seven. Each TUG-2 carries small containers of **one
                type only**, so partially filled TUG-2 slots of different types
                cannot be merged.
              </P>
              <Predict
                question="An STM-1 has 20 completely full TUG-2 slots and 1 free TUG-2 left. You need to add one VC-11 and one VC-12. Do both fit?"
                options={[
                  'Yes, because their combined rate is below a VC-2',
                  'No, because one TUG-2 cannot mix container types',
                  'Yes, if the VC-11 is placed first',
                ]}
                answer={1}
                why="A single TUG-2 divides into either four VC-11 or three VC-12, never a mixture. Unless an existing TUG-2 of that type already has an open slot, each type requires its own TUG-2."
              />
              <SeatFigure title="STM-1 container packing" />
            </>
          ),
        },
        {
          id: 'dimension',
          title: 'Dimensioning a link',
          sub: [{ id: 'worked-sdh', title: 'Mixed link demand' }],
          body: (
            <>
              <P>
                Pack circuits in three ceiling steps. First, group each small
                container type into whole TUG-2 slots. Second, pack TUG-2 slots
                into TUG-3 groups of seven and add any VC-3 containers. Third,
                pack TUG-3 groups into STM-1 frames, three per frame.
              </P>
              <Worked
                id="worked-sdh"
                title="Mixed link demand"
                problem="A link must carry 10 circuits of 1.5 Mbit/s, 20 of 2 Mbit/s, 6 of 5 Mbit/s, and 2 of 30 Mbit/s. Find the required number of STM-1 frames and the link utilisation."
                steps={[
                  {
                    do: 'Map each demand to its smallest fitting container: 10 VC-11, 20 VC-12, 6 VC-2, and 2 VC-3.',
                  },
                  {
                    do: 'Count TUG-2 slots for the small containers, rounding up per type.',
                    eq: tex`\lceil 10/4\rceil + \lceil 20/3\rceil + 6 = ${String(PACK.tug2['VC-11'])} + ${String(PACK.tug2['VC-12'])} + 6 = ${String(PACK.tug2Total)}`,
                  },
                  {
                    do: 'Group TUG-2 into TUG-3 blocks of seven and add the VC-3 containers.',
                    eq: tex`\lceil ${String(PACK.tug2Total)}/7\rceil + 2 = ${String(PACK.vc3Slots)}`,
                  },
                  {
                    do: 'Pack three TUG-3 blocks into each STM-1.',
                    eq: tex`\lceil ${String(PACK.vc3Slots)}/3\rceil = ${String(PACK.stm1)}`,
                  },
                  {
                    do: 'Compute utilisation using container tributary rates.',
                    eq: tex`\frac{${CONTAINERS.map((c) => tex`${String(DEMAND[c.id])}\cdot ${String(c.rate)}`).join(' + ')}}{${String(PACK.stm1)}\cdot 155.52} = \frac{${tn(carriedMbps(DEMAND), 3)}}{${tn(PACK.stm1 * STM1_MBPS)}} = ${tn(utilisation(DEMAND, PACK.stm1) * 100)}\%`,
                  },
                ]}
              />
              <P>
                Utilisation has **two common definitions**. The calculation
                above uses nominal container rates (2.048 Mbit/s per VC-12). The
                alternative uses the customer-requested rates (2 Mbit/s for the
                same circuit):
              </P>
              <Eq>
                {tex`\frac{10\cdot 1.5 + 20\cdot 2 + 6\cdot 5 + 2\cdot 30}{${String(PACK.stm1)}\cdot 155.52} = \frac{145}{${tn(PACK.stm1 * STM1_MBPS)}} = ${tn((145 / (PACK.stm1 * STM1_MBPS)) * 100)}\%`}
              </Eq>
              <P>
                If an exam statement prints a table of container rates, use
                those. If it lists only requested circuit rates, use those
                instead, and state explicitly which definition you applied.
              </P>
              <P>
                When asked how many more containers of a type fit, count both
                empty TUG-2 slots **and** unused spaces inside partially filled
                TUG-2 slots of that same type. For example, a TUG-2 holding two
                VC-12 still has room for one more VC-12.
              </P>
            </>
          ),
        },
        {
          id: 'network',
          title: 'Multi-link paths and directions',
          body: (
            <>
              <P>
                An end-to-end circuit from A to C through B occupies a container
                on **both** links. Count how many circuits fit on each link
                independently and take the minimum.
              </P>
              <P>
                Each direction runs on its own fibre and is dimensioned
                separately. A one-way demand from A to C loads links A to B and
                B to C while leaving the reverse direction untouched. When a
                problem makes demands **symmetric**, add the mirrored reverse
                demand to every pair so both directions carry the same total.
              </P>
              <Predict
                question="Link A to B has room for 12 more VC-12 and link B to C has room for 5. How many new VC-12 circuits can run from A to C?"
                options={['5', '12', '17']}
                answer={0}
                why="Every A-to-C circuit needs capacity on both links, so the tighter link caps the total at 5. The remaining 7 slots on A to B can still serve circuits terminating at B."
              />
            </>
          ),
        },
        {
          id: 'choice',
          title: 'Choosing circuits under a cap',
          body: (
            <>
              <P>
                When demand exceeds one STM-1 and revenue scales with carried
                rate, compare how many megabits per second each container yields
                per TUG-2 slot:
              </P>
              <Table
                caption="Carried rate per full TUG-2 slot"
                head={['Container mix', 'Mbit/s per TUG-2']}
                rows={[
                  ['1 VC-2', '6.312'],
                  ['4 VC-11', '6.176'],
                  ['3 VC-12', '6.144'],
                  ['1/7 of a VC-3', '4.910'],
                ]}
              />
              <P>
                A full TUG-2 of small containers outperforms a VC-3 (4.910
                Mbit/s per slot), so drop VC-3 circuits first whenever small
                circuits can fill their seven slots, and drop partial groups
                before full ones. Check adjacent combinations by swapping one
                slot to confirm the maximum. When using customer-requested
                rates, recompute the rate-per-TUG-2 table because the ranking
                can change.
              </P>
            </>
          ),
        },
        {
          id: 'frame',
          title: 'The STM-1 frame',
          body: (
            <>
              <P>
                An STM-1 frame is a grid of 270 columns by 9 rows, transmitted
                row by row 8000 times per second (once every 125 µs). One byte
                per frame equals $8 \times 8000 = 64$ kbit/s, one digital voice
                channel, and the full frame rate follows directly:
              </P>
              <Eq>{tex`270\cdot 9\cdot 8\cdot 8000 = 155.52\text{ Mbit/s}`}</Eq>
              <FrameMapFigure />
              <P>
                The **AU-4 pointer** records the starting byte of the virtual
                container inside the payload area. If an incoming tributary
                clock drifts slightly fast or slow, the AU-4 pointer adjusts in
                three-byte increments rather than dropping frames. Because every
                tributary&apos;s position is known from its pointer, an add-drop
                multiplexer can extract a single 2 Mbit/s circuit directly
                without demultiplexing the entire stream, which older PDH
                hierarchies required.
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
                'Line rates: STM-1 155.52, STM-4 622.08, STM-16 2488.32, STM-64 9953.28 Mbit/s. Frame duration is always 125 µs.',
                'E1 is 2.048 Mbit/s (32 channels of 64 kbit/s, 30 for voice). T1 is 1.544 Mbit/s.',
                'PDH levels: E2 8.448, E3 34.368, E4 139.264 Mbit/s. PDH adds justification bits at each stage because clocks are plesiochronous.',
                'Overhead scopes: RSOH terminates at regenerators, MSOH at multiplexers, and POH at path endpoints.',
                'SDH network elements: terminal multiplexer, add-drop multiplexer (ADM), digital cross-connect (DXC), and regenerator.',
                'Protected SDH rings recover in under 50 ms.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
