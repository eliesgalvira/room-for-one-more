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
      lead="An IP address encodes both a network prefix and a host inside it. Routers forward packets by matching the longest prefix, keeping routing tables compact across the Internet."
      sections={[
        {
          id: 'subnets',
          title: 'CIDR prefixes and subnets',
          body: (
            <>
              <P>
                The prefix length `/n` specifies how many leading bits identify
                the network; the remaining $32 - n$ bits identify hosts. All
                host bits set to 0 give the network address and all host bits
                set to 1 give the broadcast address; neither can be assigned to
                a host:
              </P>
              <Eq>{tex`\text{hosts} = 2^{32-n} - 2`}</Eq>
              <SubnetFigure />
              <P>
                To compute a subnet by hand, find the octet containing the
                prefix boundary. Its block size equals 256 minus the mask value
                in that octet. For a `/26`, the last octet of the mask is 192,
                so blocks step by $256 - 192 = 64$: address `.77` falls inside
                the block `.64` to `.127`.
              </P>
            </>
          ),
        },
        {
          id: 'plan',
          title: 'VLSM block allocation',
          body: (
            <>
              <P>
                Every subnet size is a power of two and must start at a multiple
                of its own size. Allocate the largest subnet first, then work
                downward so every subsequent block aligns automatically without
                gaps.
              </P>
              <PlanFigure />
            </>
          ),
        },
        {
          id: 'routes',
          title: 'Longest-prefix forwarding',
          body: (
            <>
              <P>
                For each packet, a router finds every route entry whose prefix
                covers the destination and selects the **longest** matching
                prefix regardless of table order. The default route `0.0.0.0/0`
                has length 0, so it matches any destination when no more
                specific prefix applies.
              </P>
              <Predict
                question="A routing table contains 172.16.0.0/16 via .2 and 172.16.8.0/24 via .3. Where does a packet for 172.16.9.1 go?"
                options={['To .2', 'To .3', 'Alternating between both']}
                answer={0}
                why="Only 172.16.0.0/16 covers 172.16.9.1; the /24 ends at 172.16.8.255."
              />
              <RouteFigure />
              <Table
                caption="Common Linux routing commands"
                head={['Command', 'Effect']}
                rows={[
                  ['`ip route`', 'Lists the forwarding table'],
                  [
                    '`ip route get 8.8.8.8`',
                    'Shows the selected route and egress interface',
                  ],
                  [
                    '`ip route add 192.168.50.0/24 via 10.0.0.5`',
                    'Adds a static route via a neighbouring router',
                  ],
                  [
                    '`ip route add default via 10.0.0.1`',
                    'Sets the default gateway',
                  ],
                  [
                    '`sysctl -w net.ipv4.ip_forward=1`',
                    'Enables IPv4 packet forwarding between interfaces',
                  ],
                ]}
              />
              <P>
                The next hop must belong to a directly connected subnet, or
                Linux rejects the command. Installing a route never verifies
                that the next hop is reachable; if it fails to answer ARP, the
                route stays installed while packets fail to deliver.
              </P>
            </>
          ),
        },
        {
          id: 'nat',
          title: 'NAT and return routes',
          body: (
            <>
              <P>
                Enabling `ip_forward` turns a host into a router. When the first
                ping across it times out, the usual cause is asymmetric routing:
                the request reaches the server, while the server has no route
                back to the client&apos;s subnet.
              </P>
              <NatFigure />
              <P>
                Adding a return route on the server solves routing directly.
                Source NAT works around missing return routes by rewriting the
                source address to the gateway&apos;s outside IP, which also
                prevents external hosts from initiating connections inward
                without an explicit port-forwarding rule.
              </P>
            </>
          ),
        },
        {
          id: 'dhcp',
          title: 'DHCP',
          body: (
            <>
              <TalkFigure talk="dhcp" />
              <P>
                Broadcasts stop at router boundaries. When the DHCP server sits
                in another subnet, a **DHCP relay** on the router forwards
                requests as unicast and records the client&apos;s subnet. A
                `169.254.x.x` link-local address indicates that the host
                received zero DHCP responses.
              </P>
            </>
          ),
        },
        {
          id: 'dns',
          title: 'DNS',
          body: (
            <>
              <TalkFigure talk="dns" />
              <Table
                caption="Common DNS record types"
                head={['Record', 'Maps to']}
                rows={[
                  ['A', 'IPv4 address of a hostname'],
                  ['AAAA', 'IPv6 address of a hostname'],
                  ['CNAME', 'Alias pointing to another hostname'],
                  ['MX', 'Mail exchanger for a domain'],
                  ['NS', 'Authoritative name servers for a domain'],
                  ['PTR', 'Hostname for an IP address (reverse DNS)'],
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
                IPv6 addresses are 128 bits written as eight 16-bit hexadecimal
                groups. Drop leading zeros in each group and compress the
                longest run of consecutive zero groups to `::` at most once (if
                two runs tie, compress the first). LAN subnets are almost always
                `/64`, leaving 64 bits for the interface identifier.
              </P>
              <V6Figure />
              <List
                items={[
                  'Every interface automatically has a **link-local** address in `fe80::/10`, valid only on its local link.',
                  'IPv6 removes broadcast; **Neighbour Discovery** (multicast ICMPv6) replaces ARP.',
                  'Routers advertise prefixes so hosts can self-configure addresses via **SLAAC**; DHCPv6 is optional.',
                  'Intermediate routers never fragment packets; the sender runs Path MTU Discovery.',
                  'The IPv6 header is a fixed 40 bytes with zero header checksum, and Hop Limit replaces TTL.',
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
                'Private IPv4 ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.',
                'DHCP uses UDP port 67 (server) and 68 (client). DNS uses port 53.',
                'End-to-end connectivity across routers requires routes in **both** directions.',
                'Each router decrements TTL by 1. `traceroute` sends probes with TTL 1, 2, 3 and collects ICMP Time Exceeded replies.',
              ]}
            />
          ),
        },
      ]}
    />
  )
}
