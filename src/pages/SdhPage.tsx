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
      lead="SDH carries circuits in boxes of a few standard sizes. Dimensioning it is packing: choose the box, fill the frame, count what is left."
      sections={[
        {
          id: 'containers',
          title: 'Four box sizes',
          body: (
            <>
              <P>
                Each circuit goes into the **smallest virtual container** that
                covers its rate. The container is reserved whether the circuit
                fills it or not.
              </P>
              <Table
                caption="Containers and what holds them"
                head={['Container', 'Rate, Mbit/s', 'Fits in', 'Per STM-1']}
                rows={[
                  ['VC-11', '1.544', '4 per TUG-2', '84'],
                  ['VC-12', '2.048', '3 per TUG-2', '63'],
                  ['VC-2', '6.312', '1 per TUG-2', '21'],
                  ['VC-3', '34.368 or 44.736', '7 TUG-2', '3'],
                  ['VC-4', '139.264', '21 TUG-2', '1'],
                ]}
              />
              <P>
                The STM-1 has 21 places called TUG-2, in three groups of seven.
                A place holds small containers of **one kind only**. That single
                rule is what makes the counting interesting.
              </P>
              <Predict
                question="An STM-1 has room for exactly one more TUG-2. You need one VC-11 and one VC-12. Do they fit?"
                options={[
                  'Yes, together they carry less than a VC-2',
                  'No, a TUG-2 cannot mix them',
                  'Yes, if the VC-11 goes first',
                ]}
                answer={1}
                why="A TUG-2 is divided into three or into four, never both. Each kind needs its own place, unless a group of that kind already has a gap."
              />
              <SeatFigure title="Is there room for one more?" />
            </>
          ),
        },
        {
          id: 'dimension',
          title: 'Dimensioning a link',
          body: (
            <>
              <P>
                Round up three times. Small containers into TUG-2, kind by kind.
                TUG-2 into groups of seven, which take the room of a VC-3.
                Groups into STM-1, three at a time.
              </P>
              <Worked
                title="A mixed demand"
                problem="10 circuits of 1.5 Mbit/s, 20 of 2, 6 of 5 and 2 of 30. How many STM-1, and how full are they?"
                steps={[
                  {
                    do: 'Containers: 10 VC-11, 20 VC-12, 6 VC-2 and 2 VC-3.',
                  },
                  {
                    do: 'TUG-2 for the small ones.',
                    eq: tex`\lceil 10/4\rceil + \lceil 20/3\rceil + 6 = ${String(PACK.tug2['VC-11'])} + ${String(PACK.tug2['VC-12'])} + 6 = ${String(PACK.tug2Total)}`,
                  },
                  {
                    do: 'Groups of seven, plus the VC-3.',
                    eq: tex`\lceil ${String(PACK.tug2Total)}/7\rceil + 2 = ${String(PACK.vc3Slots)}`,
                  },
                  {
                    do: 'Three per STM-1.',
                    eq: tex`\lceil ${String(PACK.vc3Slots)}/3\rceil = ${String(PACK.stm1)}`,
                  },
                  {
                    do: 'Utilisation, from the rate each container is made for.',
                    eq: tex`\frac{${CONTAINERS.map((c) => tex`${String(DEMAND[c.id])}\cdot ${String(c.rate)}`).join(' + ')}}{${String(PACK.stm1)}\cdot 155.52} = \frac{${tn(carriedMbps(DEMAND), 3)}}{${tn(PACK.stm1 * STM1_MBPS)}} = ${tn(utilisation(DEMAND, PACK.stm1) * 100)}\%`,
                  },
                ]}
              />
              <P>
                Utilisation has **two readings**. The one above counts the rate
                of each container, 2.048 for a VC-12. The other counts what the
                customers asked for, 2 Mbit/s for the same circuit:
              </P>
              <Eq>
                {tex`\frac{10\cdot 1.5 + 20\cdot 2 + 6\cdot 5 + 2\cdot 30}{${String(PACK.stm1)}\cdot 155.52} = \frac{145}{${tn(PACK.stm1 * STM1_MBPS)}} = ${tn((145 / (PACK.stm1 * STM1_MBPS)) * 100)}\%`}
              </Eq>
              <P>
                If the statement prints a table of container rates, use it. If
                it only gives the rates of the circuits, use those. Write down
                which one you chose.
              </P>
              <P>
                To say what still fits, count free places **and** the gaps in
                half-full ones. A TUG-2 with two VC-12 has room for a third.
              </P>
            </>
          ),
        },
        {
          id: 'network',
          title: 'Several links, both directions',
          body: (
            <>
              <P>
                A circuit from A to C through B needs a place on **both** links.
                Count what fits on each one alone. The smaller number is the
                answer, however empty the other link is.
              </P>
              <P>
                Each direction has its own fibre and its own count. A demand
                from A to C loads A to B and B to C and leaves the way back
                untouched. If the statement asks for symmetric demands, add to
                each direction the mirror image of the other. Both then carry
                the same.
              </P>
              <Predict
                question="A to B has room for 12 more VC-12 and B to C for 5. How many can you sell from A to C?"
                options={['5', '12', '17']}
                answer={0}
                why="Every circuit takes a place on both links, so the fuller one decides. The 7 places left between A and B can still be sold as circuits that end in B."
              />
            </>
          ),
        },
        {
          id: 'choice',
          title: 'When not everything fits',
          body: (
            <>
              <P>
                If income follows the rate carried, compare what one TUG-2 place
                earns with each container.
              </P>
              <Table
                caption="One place, filled to the last gap"
                head={['Filled with', 'Mbit/s']}
                rows={[
                  ['1 VC-2', '6.312'],
                  ['4 VC-11', '6.176'],
                  ['3 VC-12', '6.144'],
                  ['1/7 of a VC-3', '4.910'],
                ]}
              />
              <P>
                So a VC-3 is the first to go when small circuits can fill its
                seven places, and the last circuits of a group that is not full
                go before a full group. Check the neighbours of your answer:
                swap one place and see whether the total rises. With the rates
                the customers asked for, the order can change, so do the table
                again.
              </P>
            </>
          ),
        },
        {
          id: 'frame',
          title: 'The frame',
          body: (
            <>
              <P>
                An STM-1 is a table of 270 columns and 9 rows, read row by row,
                8000 times a second. One byte per frame is 64 kbit/s, exactly
                one telephone channel, and the whole scheme grows from there.
              </P>
              <Eq>{tex`270\cdot 9\cdot 8\cdot 8000 = 155.52\text{ Mbit/s}`}</Eq>
              <FrameMapFigure />
              <P>
                The **pointer** is the clever part. It says where the container
                starts, so a payload whose clock runs slightly fast or slow can
                slide inside the frame. It also lets a node lift out one 2
                Mbit/s circuit without taking apart the rest, which the older
                PDH could not do.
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
                'STM-1 155.52, STM-4 622.08, STM-16 2488.32, STM-64 9953.28 Mbit/s. Always 125 µs per frame.',
                'E1 is 2.048 Mbit/s: 32 channels of 64 kbit/s, 30 for voice. T1 is 1.544.',
                'E2 8.448, E3 34.368, E4 139.264 Mbit/s. PDH adds stuffing bits at every level because its clocks are not aligned.',
                'RSOH is read by regenerators, MSOH by multiplexers, POH where the container begins and ends.',
                'Equipment: terminal multiplexer, add-drop multiplexer, cross-connect, regenerator.',
                'A protected ring recovers in under 50 ms.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
