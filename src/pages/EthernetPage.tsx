import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table } from '@/components/blocks.tsx'
import {
  ArpFigure,
  CollisionFigure,
  FrameFigure,
  InsideFigure,
  SwitchFigure,
  TreeFigure,
  VlanFigure,
} from '@/figures/ethernet.tsx'

const tex = String.raw

export function EthernetPage() {
  return (
    <Lesson
      path="/ethernet"
      lead="Ethernet began as one shared cable and became a mesh of switches. The frame never changed, and most of its odd rules are memories of the cable."
      sections={[
        {
          id: 'switch',
          title: 'From hub to switch',
          body: (
            <>
              <P>
                A hub repeats electrical signals. Everything plugged into it
                shares one cable, one capacity and one **collision domain**. A
                switch receives whole frames, looks at them and chooses a port.
              </P>
              <Predict
                question="A switch has just been turned on. A sends a frame to B, and then B answers. Where does the answer go?"
                options={[
                  'Out of every port, since the table is empty',
                  'Only to A',
                  'Nowhere until ARP has finished',
                ]}
                answer={1}
                why="The first frame taught the switch where A is. It learns from **source** addresses, so whoever speaks becomes known."
              />
              <SwitchFigure />
              <List
                items={[
                  '**Learn:** write the source address and its port, with an age. Entries that go unused for a few minutes are deleted.',
                  '**Decide:** a known destination goes to its port. An unknown one, or a broadcast, goes to every port but the one it came from.',
                  '**Store and forward** waits for the whole frame and checks it. **Cut-through** starts as soon as it has read the destination, and lets damaged frames through.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'inside',
          title: 'Inside the box',
          body: (
            <>
              <P>
                Four parts do the work. An **interface** per port receives the
                frame and checks it. **Buffers** hold it while it waits. The
                **address table** says which port it leaves by. The **fabric**
                (a bus, a shared memory or a crossbar) carries it there, many
                frames at a time.
              </P>
              <InsideFigure />
              <P>
                The fabric can be as fast as you like and still not help when
                several inputs want one output. The queue grows, the buffer
                fills and frames are lost. The switch can send **PAUSE** to its
                neighbours before that happens, and the wait moves to the
                senders. The lasting cure is a faster link, or an aggregated
                one, towards the busy host.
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
                Around each payload there are 14 bytes of header, 4 of checksum,
                8 of preamble and a silence worth 12. A capture shows neither
                the preamble nor the gap, and usually not the checksum either.
                The wire pays for all of them.
              </P>
              <FrameFigure />
              <P>
                The two bytes after the addresses mean one of two things. From
                0x0600 up they are a **type**, such as 0x0800 for IPv4. Below
                that they are a **length**, and the type comes later in 8 bytes
                of LLC/SNAP.
              </P>
            </>
          ),
        },
        {
          id: 'minimum',
          title: 'Why 64 bytes',
          body: (
            <>
              <P>
                On a shared cable the sender listens while it talks. If the
                frame ends before the news of a collision comes back, the sender
                believes all went well. So a frame has to last at least one
                round trip.
              </P>
              <Eq>{tex`L_{\min} = R\cdot 2\,t_{\text{prop}}`}</Eq>
              <CollisionFigure />
              <P>
                Ten times the rate means ten times less distance for the same
                frame. Switches with full-duplex links ended the problem: each
                direction has its own path and nothing collides. The 64 bytes
                stay for compatibility.
              </P>
              <P>
                After the $n$th collision in a row, a station waits a random
                number of slots from 0 to $2^k-1$, where $k$ is $n$ up to a
                maximum of 10. A slot lasts 512 bits, and after 16 attempts it
                gives up. Whoever wins starts the next round from a small window
                while the loser has a larger one, and tends to win again. That
                is the **capture effect**.
              </P>
            </>
          ),
        },
        {
          id: 'tree',
          title: 'Spanning tree',
          body: (
            <>
              <P>
                Spare links keep a network alive when one breaks. They also form
                loops, and a broadcast in a loop never dies: frames carry no
                counter to stop them. Spanning tree blocks just enough ports to
                leave a tree, and opens them again if a link fails.
              </P>
              <TreeFigure />
              <List
                items={[
                  'The lowest bridge ID becomes the **root**.',
                  'Every other switch keeps one **root port**, the one with the cheapest path to the root.',
                  'Every link keeps one **designated port**, at the end that is closer to the root.',
                  'Any port that is neither is blocked. It still listens for the control messages (BPDU).',
                ]}
              />
              <P>
                The tree is good for reaching the root and says nothing about
                other pairs. Switches 3 and 4 may be neighbours and still talk
                through switch 1.
              </P>
              <P>
                Two parallel cables are a loop as well, so one stays idle.
                **Link aggregation** (LACP) turns them into a single logical
                link. Both carry traffic, and if one breaks the other goes on.
                One conversation stays on one cable, to keep its frames in
                order.
              </P>
            </>
          ),
        },
        {
          id: 'vlan',
          title: 'VLAN',
          body: (
            <>
              <P>
                A VLAN is a broadcast domain drawn by configuration instead of
                cabling. Ports towards hosts belong to one VLAN and send plain
                frames. Links between switches carry several, so each frame gets
                a 4-byte **tag** that says which one it belongs to.
              </P>
              <VlanFigure />
              <P>
                Two VLANs are two IP subnets. To cross, a packet has to climb to
                a router, even if both hosts share a switch.
              </P>
            </>
          ),
        },
        {
          id: 'arp',
          title: 'ARP',
          body: (
            <>
              <P>
                An application gives an IP address. The frame needs a MAC
                address. ARP asks for it by broadcast, and the owner answers.
                The subtle point is **whose** address to ask for.
              </P>
              <ArpFigure />
              <P>
                The mask decides. If the destination is in your subnet, ask for
                it directly. Otherwise ask for the gateway and leave the IP
                destination alone.
              </P>
            </>
          ),
        },
        {
          id: 'by-heart',
          title: 'Before the exam',
          body: (
            <>
              <Table
                caption="Power over Ethernet"
                head={['Standard', 'At the switch', 'At the device']}
                rows={[
                  ['802.3af', '15.4 W', '12.95 W'],
                  ['802.3at', '30 W', '25.5 W'],
                  ['802.3bt', '60 or 90 W', '51 or 71 W'],
                ]}
              />
              <ByHeart
                items={[
                  'Payload from 46 to 1500 bytes. Frame from 64 to 1518, or 1522 with a tag.',
                  'PAUSE (802.3x) stops the whole link. Priority flow control (802.1Qbb) stops one class.',
                  'Fibre carries no power. A device at the end of a fibre needs its own supply, or a media converter with PoE next to it.',
                  'Autonegotiation picks the best mode both ends announce. If one end has it turned off, the other can only guess the speed and falls back to half duplex.',
                  'Same MAC on two ports in quick succession: suspect a loop.',
                ]}
              />
            </>
          ),
        },
      ]}
    />
  )
}
