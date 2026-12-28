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
      lead="Ethernet evolved from a shared coaxial bus into switched full-duplex links while keeping the same frame format. This lesson covers switch forwarding, frame overhead, CSMA/CD minimum frame size, spanning tree, VLANs, and ARP."
      sections={[
        {
          id: 'switch',
          title: 'Hubs and switches',
          body: (
            <>
              <P>
                A hub repeats every electrical signal to every other port, so
                all connected hosts share one bandwidth pool and one **collision
                domain**. A switch buffers complete frames, reads their MAC
                headers, and forwards each frame only to the relevant port.
              </P>
              <Predict
                question="A switch has just powered on with an empty MAC table. Host A sends a frame to host B, and host B replies to host A. Where does B's reply go?"
                options={[
                  'Flooded out of every port, because the table started empty',
                  'Only to host A',
                  'Dropped until ARP completes',
                ]}
                answer={1}
                why="The switch learns from **source** addresses. Receiving A's first frame records A's port, so B's reply is forwarded directly to A."
              />
              <SwitchFigure />
              <List
                items={[
                  '**Learn:** record each incoming frame source MAC and ingress port with an ageing timer; unused entries expire after a few minutes.',
                  '**Forward:** send a known unicast destination to its recorded port; flood an unknown unicast or broadcast out of all other ports.',
                  '**Store-and-forward** buffers the entire frame and verifies its FCS before sending. **Cut-through** starts forwarding as soon as it reads the destination MAC, reducing latency while passing corrupted frames.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'inside',
          title: 'Switch architecture',
          body: (
            <>
              <P>
                A switch has four main subsystems. Each port has a physical and
                MAC **interface** that receives and checks frames. **Buffers**
                hold frames waiting for an output link. The **MAC address
                table** maps destinations to ports. The **switching fabric** (a
                bus, shared memory, or crossbar) transfers multiple frames
                across ports concurrently.
              </P>
              <InsideFigure />
              <P>
                Even a non-blocking fabric overflows when multiple input ports
                transmit continuously to one output port. The output queue fills
                and drops frames. Sending **PAUSE** frames (802.3x) slows
                upstream neighbours temporarily; a higher-rate or aggregated
                link towards the busy host fixes the bottleneck permanently.
              </P>
            </>
          ),
        },
        {
          id: 'frame',
          title: 'Frame structure and wire overhead',
          body: (
            <>
              <P>
                Every Ethernet payload carries 14 bytes of MAC header, 4 bytes
                of FCS checksum, an 8-byte preamble/SFD, and a 12-byte
                inter-frame gap. Packet captures hide the preamble, gap, and
                usually the FCS, yet all 38 bytes consume transmission time on
                the wire.
              </P>
              <FrameFigure />
              <P>
                The two bytes following the source MAC serve two roles. Values
                of 0x0600 (1536) and above specify an **EtherType** (such as
                0x0800 for IPv4). Values up to 1500 give an 802.3 payload
                **length**, followed by an 8-byte LLC/SNAP header carrying the
                protocol type (1501 to 1535 are unspecified).
              </P>
            </>
          ),
        },
        {
          id: 'minimum',
          title: 'Minimum 64-byte frame',
          body: (
            <>
              <P>
                Under half-duplex CSMA/CD, a transmitter monitors the cable
                while sending. If its frame finishes before a collision signal
                returns from the far end, the sender misses the collision. Every
                frame must therefore last at least one full round-trip
                propagation time:
              </P>
              <Eq>{tex`L_{\min} = R\cdot 2\,t_{\text{prop}}`}</Eq>
              <CollisionFigure />
              <P>
                Multiplying link speed by ten cuts maximum cable reach by ten
                for the same minimum frame size. Modern full-duplex switched
                links eliminate collisions entirely because transmit and receive
                paths are separate; the 64-byte minimum remains for backwards
                compatibility.
              </P>
              <P>
                After the $n$th consecutive collision, a station waits a random
                integer number of 512-bit slot times from $0$ to $2^k - 1$,
                where $k = \min(n, 10)$, giving up after 16 attempts. Because
                the winner resets its window while the loser doubles it, the
                winner tends to keep winning consecutive frames (the **capture
                effect**).
              </P>
            </>
          ),
        },
        {
          id: 'tree',
          title: 'Spanning tree and link aggregation',
          body: (
            <>
              <P>
                Redundant links protect against cable failures, yet Ethernet
                frames have no hop limit, so any physical loop lets broadcasts
                circulate indefinitely. Spanning Tree Protocol (STP) blocks
                selected ports to form a loop-free tree and unblocks them
                automatically if an active link fails.
              </P>
              <TreeFigure />
              <List
                items={[
                  'The switch with the lowest bridge ID becomes the **root bridge**.',
                  'Every non-root switch selects one **root port** (R) with the lowest path cost to the root.',
                  'Every active link selects one **designated port** (D) at the switch closer to the root.',
                  'All remaining ports enter the **blocked** state, dropping data frames while still receiving BPDUs.',
                ]}
              />
              <P>
                STP optimises paths to the root bridge rather than between
                arbitrary pairs, so adjacent switches 3 and 4 may still exchange
                traffic via switch 1.
              </P>
              <P>
                Two parallel cables between switches also form a loop, so STP
                blocks one. **Link aggregation** (LACP) bundles parallel cables
                into one logical link so both carry traffic and survive a single
                cable failure. Hashing keeps all frames of a given conversation
                on one cable to preserve frame order.
              </P>
            </>
          ),
        },
        {
          id: 'vlan',
          title: 'VLANs',
          body: (
            <>
              <P>
                A VLAN defines a logical broadcast domain by switch
                configuration rather than physical wiring. Access ports towards
                end hosts carry untagged frames for a single VLAN; trunk links
                between switches carry multiple VLANs by inserting a 4-byte
                802.1Q **tag** identifying each frame&apos;s VLAN.
              </P>
              <VlanFigure />
              <P>
                Separate VLANs map to separate IP subnets. Traffic between two
                VLANs must pass through a router or layer-3 switch, even when
                both hosts plug into the same physical switch.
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
                Sending an IP packet over Ethernet requires a destination MAC
                address. ARP broadcasts a query on the local subnet, and the
                matching host replies with its MAC address.
              </P>
              <ArpFigure />
              <P>
                The subnet mask determines which IP address ARP queries. If the
                destination lies in the local subnet, ARP resolves the
                destination host directly. Otherwise ARP resolves the default
                gateway&apos;s MAC address while leaving the IP header
                unchanged.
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
                caption="Power over Ethernet standards"
                head={['Standard', 'At the switch', 'At the powered device']}
                rows={[
                  ['802.3af', '15.4 W', '12.95 W'],
                  ['802.3at', '30 W', '25.5 W'],
                  ['802.3bt', '60 or 90 W', '51 or 71 W'],
                ]}
              />
              <ByHeart
                items={[
                  'Ethernet payload spans 46 to 1500 bytes; full frame spans 64 to 1518 bytes (1522 bytes with an 802.1Q tag).',
                  'PAUSE (802.3x) halts the entire link; Priority Flow Control (802.1Qbb) pauses one traffic class.',
                  'Optical fibre carries zero electrical power; remote devices over fibre need local power or a PoE media converter.',
                  'Autonegotiation picks the highest shared speed and duplex mode. If one end disables it, the other detects speed and falls back to half duplex (causing a duplex mismatch).',
                  'Seeing the same source MAC flap rapidly across two ports indicates a layer-2 loop.',
                ]}
              />
            </>
          ),
        },
      ]}
    />
  )
}
