import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table } from '@/components/blocks.tsx'
import {
  NatFigure,
  PlanFigure,
  RouteFigure,
  SubnetFigure,
  TalkFigure,
  V6Figure,
} from '@/figures/ip.tsx'

const tex = String.raw

export function IpPage() {
  return (
    <Lesson
      path="/ip"
      lead="An IP address says two things at once: which network, and which host inside it. Routers read only the first part, and that is what makes the Internet possible."
      sections={[
        {
          id: 'subnets',
          title: 'Reading the slash',
          body: (
            <>
              <P>
                The prefix length says how many bits name the network. All the
                others are for hosts. With them at 0 you get the network
                address, with them at 1 the broadcast address, and neither can
                be given to a host.
              </P>
              <Eq>{tex`\text{hosts} = 2^{32-n} - 2`}</Eq>
              <SubnetFigure />
              <P>
                By hand, find the octet where the slash falls. Its block size is
                256 minus the mask in that octet. For a /26 the mask ends in 192
                and blocks go in steps of 64, so .77 belongs to the block that
                starts at .64.
              </P>
            </>
          ),
        },
        {
          id: 'plan',
          title: 'Dividing a block',
          body: (
            <>
              <P>
                Each subnet takes a power of two and must start at a multiple of
                its own size. Place the largest first and the rest always line
                up.
              </P>
              <PlanFigure />
            </>
          ),
        },
        {
          id: 'routes',
          title: 'The forwarding table',
          body: (
            <>
              <P>
                For every packet, the router keeps the lines whose prefix covers
                the destination and uses the **longest**. Order does not matter.
                The default route has length 0, so it matches everything and
                loses to anyone.
              </P>
              <Predict
                question="The table has 172.16.0.0/16 via .2 and 172.16.8.0/24 via .3. Where does a packet for 172.16.9.1 go?"
                options={['To .2', 'To .3', 'To both, taking turns']}
                answer={0}
                why="Only the /16 covers it. The /24 stops at 172.16.8.255."
              />
              <RouteFigure />
              <Table
                caption="Routes on a Linux machine"
                head={['Command', 'What it does']}
                rows={[
                  ['`ip route`', 'Shows the table'],
                  ['`ip route get 8.8.8.8`', 'Asks which line would be used'],
                  [
                    '`ip route add 192.168.50.0/24 via 10.0.0.5`',
                    'Sends that subnet to a neighbour router',
                  ],
                  [
                    '`ip route add default via 10.0.0.1`',
                    'Sets the gateway of last resort',
                  ],
                  [
                    '`sysctl -w net.ipv4.ip_forward=1`',
                    'Lets the machine forward packets that are not its own',
                  ],
                ]}
              />
              <P>
                The next hop has to lie in a subnet the machine is connected to,
                or the command is refused. Nobody checks that it is alive. If it
                never answers ARP, the route stays in the table and the packets
                go nowhere.
              </P>
            </>
          ),
        },
        {
          id: 'nat',
          title: 'NAT and the way back',
          body: (
            <>
              <P>
                Turning a computer into a router is one command. The first ping
                then fails, and the reason is nearly always the same: the packet
                arrived and the answer had nowhere to go.
              </P>
              <NatFigure />
              <P>
                NAT hides the problem by lending the address of the gateway. A
                return route solves it. NAT is also why a server behind it
                cannot be reached from outside, unless somebody writes a rule
                for that port.
              </P>
            </>
          ),
        },
        {
          id: 'dhcp',
          title: 'Getting an address',
          body: (
            <>
              <TalkFigure talk="dhcp" />
              <P>
                Broadcasts stop at routers. If the server is in another subnet,
                a **relay** in the router passes the request on and adds which
                subnet it came from. A host that gives itself a 169.254 address
                asked and got no answer.
              </P>
            </>
          ),
        },
        {
          id: 'dns',
          title: 'Getting a name',
          body: (
            <>
              <TalkFigure talk="dns" />
              <Table
                caption="Records worth knowing"
                head={['Record', 'Holds']}
                rows={[
                  ['A', 'IPv4 address of a name'],
                  ['AAAA', 'IPv6 address of a name'],
                  ['CNAME', 'Another name for the same thing'],
                  ['MX', 'Mail server of a domain'],
                  ['NS', 'Name servers of a domain'],
                  ['PTR', 'Name of an address'],
                ]}
              />
            </>
          ),
        },
        {
          id: 'v6',
          title: 'IPv6',
          body: (
            <>
              <P>
                128 bits, written as eight groups of hexadecimal digits. Leading
                zeros go away, and the longest run of zero groups becomes `::`,
                once. Subnets are nearly always a /64, which leaves 64 bits for
                the host to fill by itself.
              </P>
              <V6Figure />
              <List
                items={[
                  'Every interface has a **link-local** address, fe80::/10, which never leaves the link.',
                  'There is no broadcast. **Neighbour Discovery** does the job of ARP with multicast ICMPv6.',
                  'A router announces the prefix and hosts build their own address from it (SLAAC). DHCPv6 is optional.',
                  'Routers do not fragment. The source has to find the MTU of the path.',
                  'The header is a fixed 40 bytes, with no checksum. The hop limit replaces the TTL.',
                ]}
              />
            </>
          ),
        },
        {
          id: 'by-heart',
          title: 'Before the lab',
          body: (
            <ByHeart
              items={[
                'Private: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16.',
                'DHCP uses UDP 67 at the server and 68 at the client. DNS uses port 53.',
                'A ping between subnets needs a route in **both** directions.',
                'Each router lowers the TTL by one. `traceroute` sends packets with TTL 1, 2, 3 and reads who complains.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
