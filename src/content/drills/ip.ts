import {
  allocate,
  compressV6,
  contains,
  describe,
  eui64,
  formatIp,
  formatPrefix,
  lookup,
  parsePrefix,
} from '@/domain/ip.ts'
import type { Prefix, Route } from '@/domain/ip.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { list } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { choose, number, open, sample } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw
const NONE: Prefix = { network: 0, length: 0 }
const prefix = (text: string) => parsePrefix(text) ?? NONE

const theory = (rng: Rng, locale: Locale): Array<Part> => {
  const t = translator(locale)
  return [
    choose(
      rng,
      t(
        "Un PC darrere d'una passarel·la sense NAT arriba a un servidor, però no torna cap resposta. Què hi falta?",
        'Un PC detrás de una puerta de enlace sin NAT llega a un servidor, pero no vuelve ninguna respuesta. ¿Qué falta?',
        'A PC behind a gateway without NAT reaches a server, but no answer comes back. What is missing?',
      ),
      [
        t(
          'Una ruta al costat del servidor cap a la subxarxa del PC',
          'Una ruta en el lado del servidor hacia la subred del PC',
          'A route on the server side towards the subnet of the PC',
        ),
        t(
          'Un registre DNS per al PC',
          'Un registro DNS para el PC',
          'A DNS record for the PC',
        ),
        t(
          'Una entrada ARP per al servidor al PC',
          'Una entrada ARP para el servidor en el PC',
          'An ARP entry for the server on the PC',
        ),
        t(
          'Una ruta per defecte al PC',
          'Una ruta por defecto en el PC',
          'A default route on the PC',
        ),
      ],
      t(
        "La petició ha arribat, així que el camí d'anada funciona. El servidor envia la resposta a la seva pròpia passarel·la per defecte, que desconeix aquella subxarxa.",
        'La petición ha llegado, así que el camino de ida funciona. El servidor envía su respuesta a su propia puerta de enlace por defecto, que desconoce esa subred.',
        'The request arrived, so the way out works. The server sends its answer to its own default gateway, which knows nothing of that subnet.',
      ),
    ),
    choose(
      rng,
      t(
        'Un paquet travessa tres encaminadors sense NAT. Quines adreces canvien pel camí?',
        'Un paquete atraviesa tres encaminadores sin NAT. ¿Qué direcciones cambian por el camino?',
        'A packet crosses three routers without NAT. Which addresses change on the way?',
      ),
      [
        t(
          'Les adreces MAC, a cada salt',
          'Las direcciones MAC, en cada salto',
          'The MAC addresses, on every hop',
        ),
        t(
          'Les adreces IP, a cada salt',
          'Las direcciones IP, en cada salto',
          'The IP addresses, on every hop',
        ),
        t(
          'Totes dues, a cada salt',
          'Ambas, en cada salto',
          'Both, on every hop',
        ),
        t('Cap', 'Ninguna', 'None'),
      ],
      t(
        'Les adreces IP identifiquen els dos extrems. Les adreces MAC identifiquen els dos extrems de cada enllaç.',
        'Las direcciones IP identifican los dos extremos. Las direcciones MAC identifican los dos extremos de cada enlace.',
        'IP addresses name the two ends. MAC addresses name the two ends of each link.',
      ),
    ),
    choose(
      rng,
      t(
        "Per què el DHCP Request s'envia en difusió (broadcast) encara que el host ja conegui el servidor?",
        '¿Por qué el DHCP Request se envía en difusión (broadcast) aunque el host ya conozca al servidor?',
        'Why is the DHCP Request a broadcast even though the host already knows the server?',
      ),
      [
        t(
          'Els altres servidors que han fet una oferta han de saber que no ha estat triada',
          'Los demás servidores que hicieron una oferta deben saber que no fue elegida',
          'The other servers that made an offer must learn it was not taken',
        ),
        t(
          "El host ha oblidat l'adreça del servidor",
          'El host ha olvidado la dirección del servidor',
          'The host has forgotten the address of the server',
        ),
        t(
          'UDP no permet fer res més',
          'UDP no permite hacer otra cosa',
          'UDP does not allow anything else',
        ),
        t(
          "Perquè l'encaminador pugui registrar la concessió",
          'Para que el encaminador pueda registrar la concesión',
          'So the router can record the lease',
        ),
      ],
      t(
        'Diversos servidors poden haver fet una oferta. La difusió indica el servidor escollit i allibera la resta.',
        'Varios servidores pueden haber hecho una oferta. La difusión indica el servidor elegido y libera al resto.',
        'Several servers may have offered. The broadcast names the chosen one and frees the rest.',
      ),
    ),
    choose(
      rng,
      t(
        'Què substitueix ARP en IPv6?',
        '¿Qué sustituye a ARP en IPv6?',
        'What replaces ARP in IPv6?',
      ),
      [
        t(
          'Neighbour Discovery, amb ICMPv6 multicast',
          'Neighbour Discovery, con ICMPv6 multicast',
          'Neighbour Discovery, with multicast ICMPv6',
        ),
        'DHCPv6',
        t(
          'ARP per difusió amb adreces més llargues',
          'ARP por difusión con direcciones más largas',
          'Broadcast ARP with longer addresses',
        ),
        t(
          "Res: la MAC sempre és dins l'adreça",
          'Nada: la MAC siempre va dentro de la dirección',
          'Nothing: the MAC is always inside the address',
        ),
      ],
      t(
        "IPv6 no té difusió (broadcast). Un Neighbour Solicitation s'envia al grup multicast de node sol·licitat de la destinació.",
        'IPv6 no tiene difusión (broadcast). Un Neighbour Solicitation se envía al grupo multicast de nodo solicitado del destino.',
        'IPv6 has no broadcast. A Neighbour Solicitation goes to the solicited-node multicast group of the target.',
      ),
    ),
    choose(
      rng,
      t(
        'Un resolutor consulta el servidor arrel i rep una llista de servidors de .org. Quin tipus de consulta era?',
        'Un resolvedor consulta al servidor raíz y recibe una lista de servidores de .org. ¿Qué tipo de consulta era?',
        'A resolver asks the root server and gets a list of .org servers. What kind of query was it?',
      ),
      [
        t('Iterativa', 'Iterativa', 'Iterative'),
        t('Recursiva', 'Recursiva', 'Recursive'),
        t('Inversa', 'Inversa', 'Reverse'),
        t('Autoritativa', 'Autoritativa', 'Authoritative'),
      ],
      t(
        'El servidor ha respost amb una remissió i no ha fet més feina. El host ha consultat el seu resolutor de forma recursiva i el resolutor ha anat fent les consultes.',
        'El servidor ha respondido con una remisión y no ha hecho más trabajo. El host ha consultado a su resolvedor de forma recursiva y el resolvedor ha ido haciendo las consultas.',
        'The server answered with a referral and did no further work. The host asked its resolver recursively and the resolver did the rounds.',
      ),
    ),
    open(
      t(
        'Què modifica NAT en un paquet i què ha de recordar la passarel·la?',
        '¿Qué modifica NAT en un paquete y qué debe recordar la puerta de enlace?',
        'What does NAT change in a packet, and what does the gateway need to remember?',
      ),
      [
        t(
          "A la sortida, l'adreça origen i habitualment el port origen.",
          'A la salida, la dirección origen y habitualmente el puerto origen.',
          'On the way out, the source address and usually the source port.',
        ),
        t(
          'Recalcula les sumes de comprovació afectades.',
          'Recalcula las sumas de comprobación afectadas.',
          'It recalculates the affected checksums.',
        ),
        t(
          'Una taula: adreça i port interns, port extern, protocol i extrem remot.',
          'Una tabla: dirección y puerto internos, puerto externo, protocolo y extremo remoto.',
          'A table: inside address and port, outside port, protocol, and remote end.',
        ),
        t(
          "La resposta es fa coincidir amb la taula i es reescriu. Els paquets no sol·licitats de l'exterior no coincideixen amb cap entrada.",
          'La respuesta se compara con la tabla y se reescribe. Los paquetes no solicitados del exterior no coinciden con ninguna entrada.',
          'The answer is matched against it and rewritten. Unsolicited packets from outside match nothing.',
        ),
      ],
    ),
  ]
}

export const ipDrills: ReadonlyArray<Drill> = [
  {
    id: 'subnet-facts',
    unit: '/ip',
    title: {
      ca: 'Càlcul de subxarxes IPv4',
      es: 'Cálculo de subredes IPv4',
      en: 'IPv4 subnet calculation',
    },
    asks: {
      ca: 'Adreça de xarxa, adreça de difusió (broadcast) i hosts útils',
      es: 'Dirección de red, dirección de difusión (broadcast) y hosts útiles',
      en: 'Network address, broadcast address, usable hosts',
    },
    minutes: 5,
    make: (rng, locale) => {
      const t = translator(locale)
      const length = int(rng, 20, 29)
      const somewhere =
        10 * 2 ** 24 + int(rng, 1, 250) * 65536 + int(rng, 0, 65535)
      const p = prefix(`${formatIp(somewhere)}/${String(length)}`)
      const info = describe(p)
      const ip = int(rng, info.first, info.last)
      return {
        statement: [
          t(
            `Un host té l'adreça **${formatIp(ip)}/${String(length)}**.`,
            `Un host tiene la dirección **${formatIp(ip)}/${String(length)}**.`,
            `A host has the address **${formatIp(ip)}/${String(length)}**.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quina és la seva adreça de xarxa?',
              '¿Cuál es su dirección de red?',
              'What is its network address?',
            ),
            check: {
              kind: 'text',
              answer: formatIp(p.network),
              hint: t('com 10.0.0.0', 'como 10.0.0.0', 'like 10.0.0.0'),
            },
            solution: [
              {
                do: t(
                  `Els blocs d'un /${String(length)} tenen ${String(info.size)} adreces. La màscara és ${info.mask}. Posa a 0 els ${String(32 - length)} bits de host: ${formatIp(p.network)}.`,
                  `Los bloques de un /${String(length)} tienen ${String(info.size)} direcciones. La máscara es ${info.mask}. Pon a 0 los ${String(32 - length)} bits de host: ${formatIp(p.network)}.`,
                  `Blocks of a /${String(length)} have ${String(info.size)} addresses. The mask is ${info.mask}. Clear the ${String(32 - length)} host bits: ${formatIp(p.network)}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              'I la seva adreça de difusió (broadcast)?',
              '¿Y su dirección de difusión (broadcast)?',
              'And its broadcast address?',
            ),
            check: {
              kind: 'text',
              answer: formatIp(info.broadcast),
              hint: t('com 10.0.0.255', 'como 10.0.0.255', 'like 10.0.0.255'),
            },
            solution: [
              {
                do: t(
                  `Posa a 1 tots els bits de host: ${formatIp(info.broadcast)}.`,
                  `Pon a 1 todos los bits de host: ${formatIp(info.broadcast)}.`,
                  `Set all the host bits: ${formatIp(info.broadcast)}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              'Quants hosts pot allotjar la subxarxa?',
              '¿Cuántos hosts puede alojar la subred?',
              'How many hosts can the subnet hold?',
            ),
            check: number(info.hosts, 'hosts', 0),
            solution: [
              {
                do: t(
                  'Totes les combinacions excepte la de xarxa i la de difusió (broadcast).',
                  'Todas las combinaciones excepto la de red y la de difusión (broadcast).',
                  'All combinations but the network and the broadcast.',
                ),
                eq: tex`2^{${String(32 - length)}} - 2 = ${String(info.hosts)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'subnet-plan',
    unit: '/ip',
    title: {
      ca: 'Planificació de subxarxes VLSM',
      es: 'Planificación de subredes VLSM',
      en: 'VLSM subnet planning',
    },
    asks: {
      ca: 'Assignació de tres subxarxes de la més gran a la més petita',
      es: 'Asignación de tres subredes de la mayor a la menor',
      en: 'Allocating three subnets largest first',
    },
    minutes: 7,
    make: (rng, locale) => {
      const t = translator(locale)
      const base = prefix(`192.168.${String(int(rng, 1, 250))}.0/24`)
      const requests = [
        {
          name: t(
            "Bloc per a l'aula?",
            '¿Bloque para el aula?',
            'Block for the classroom?',
          ),
          hosts: int(rng, 65, 120),
        },
        {
          name: t(
            "Bloc per a l'oficina?",
            '¿Bloque para la oficina?',
            'Block for the office?',
          ),
          hosts: pick(rng, [int(rng, 31, 60), int(rng, 15, 29)]),
        },
        {
          name: t(
            "Bloc per a l'enllaç d'encaminadors?",
            '¿Bloque para el enlace entre encaminadores?',
            'Block for the router link?',
          ),
          hosts: 2,
        },
      ]
      const plan = allocate(base, requests)
      return {
        statement: [
          t(
            `Divideix ${formatPrefix(base)} en subxarxes per a una aula de ${String(requests[0]?.hosts ?? 0)} hosts, una oficina de ${String(requests[1]?.hosts ?? 0)} i un enllaç entre dos encaminadors. Assigna a cadascuna el bloc més petit que hi càpiga, començant per l'adreça més baixa amb la subxarxa més gran.`,
            `Divide ${formatPrefix(base)} en subredes para un aula de ${String(requests[0]?.hosts ?? 0)} hosts, una oficina de ${String(requests[1]?.hosts ?? 0)} y un enlace entre dos encaminadores. Asigna a cada una el bloque más pequeño en el que quepa, empezando por la dirección más baja con la subred más grande.`,
            `Split ${formatPrefix(base)} into subnets for a classroom of ${String(requests[0]?.hosts ?? 0)} hosts, an office of ${String(requests[1]?.hosts ?? 0)} and a link between two routers. Give each the smallest block that fits, starting from the lowest address with the largest subnet.`,
          ),
        ],
        parts: plan.map((r) => {
          const p = r.prefix ?? NONE
          return {
            ask: r.name,
            check: {
              kind: 'text' as const,
              answer: formatPrefix(p),
              hint: t(
                'com 192.168.1.0/26',
                'como 192.168.1.0/26',
                'like 192.168.1.0/26',
              ),
            },
            solution: [
              {
                do: t(
                  `${String(r.hosts)} hosts més xarxa i difusió (broadcast) necessiten ${String(r.hosts + 2)} adreces.`,
                  `${String(r.hosts)} hosts más red y difusión (broadcast) necesitan ${String(r.hosts + 2)} direcciones.`,
                  `${String(r.hosts)} hosts plus network and broadcast need ${String(r.hosts + 2)} addresses.`,
                ),
                eq: tex`2^{${String(32 - p.length)}} = ${String(2 ** (32 - p.length))} \ge ${String(r.hosts + 2)} \ \Rightarrow\ /${String(p.length)}`,
              },
              {
                do: t(
                  `El bloc lliure alineat següent és ${formatPrefix(p)}.`,
                  `El siguiente bloque libre alineado es ${formatPrefix(p)}.`,
                  `The next free aligned block is ${formatPrefix(p)}.`,
                ),
              },
            ],
          }
        }),
      }
    },
  },
  {
    id: 'forwarding-table',
    unit: '/ip',
    title: {
      ca: 'Cerca pel prefix més llarg',
      es: 'Búsqueda por el prefijo más largo',
      en: 'Longest-prefix lookup',
    },
    asks: {
      ca: 'Selecció del salt següent per a quatre destinacions',
      es: 'Selección del siguiente salto para cuatro destinos',
      en: 'Selecting the next hop for four destinations',
    },
    minutes: 6,
    make: (rng, locale) => {
      const t = translator(locale)
      const n = int(rng, 16, 30)
      const third = int(rng, 1, 15) * 16
      const base = `172.${String(n)}`
      const routes: ReadonlyArray<Route> = [
        { prefix: prefix(`${base}.0.0/16`), via: '10.0.0.2', dev: 'eth0' },
        {
          prefix: prefix(`${base}.${String(third)}.0/20`),
          via: '10.0.0.3',
          dev: 'eth0',
        },
        {
          prefix: prefix(`${base}.${String(third + 2)}.0/24`),
          via: '10.0.0.4',
          dev: 'eth0',
        },
        { prefix: NONE, via: '10.0.0.1', dev: 'eth0' },
      ]
      const hosts = [
        `${base}.${String(third + 2)}.${String(int(rng, 1, 254))}`,
        `${base}.${String(third + int(rng, 3, 15))}.${String(int(rng, 1, 254))}`,
        `${base}.${String((third + 16 + int(rng, 0, 30)) % 256)}.${String(int(rng, 1, 254))}`,
        `172.${String(n + 1)}.${String(third)}.${String(int(rng, 1, 254))}`,
      ]
      const hops = ['10.0.0.1', '10.0.0.2', '10.0.0.3', '10.0.0.4']
      const defaultLabel = t(
        'la ruta per defecte',
        'la ruta por defecto',
        'the default route',
      )
      return {
        statement: [
          t(
            "Un encaminador té aquesta taula d'encaminament.",
            'Un encaminador tiene esta tabla de encaminamiento.',
            'A router has this forwarding table.',
          ),
        ],
        table: {
          caption: t(
            "Taula d'encaminament",
            'Tabla de encaminamiento',
            'Forwarding table',
          ),
          head: [
            t('Destinació', 'Destino', 'Destination'),
            t('Salt següent', 'Siguiente salto', 'Next hop'),
          ],
          rows: routes.map((r) => [
            r.prefix.length === 0
              ? t('per defecte', 'por defecto', 'default')
              : formatPrefix(r.prefix),
            r.via ?? '',
          ]),
        },
        parts: hosts.map((h) => {
          const ip = prefix(`${h}/32`).network
          const best = lookup(routes, ip)
          const matches = routes.filter((r) => contains(r.prefix, ip))
          const matched = matches.map((r) =>
            r.prefix.length === 0 ? defaultLabel : formatPrefix(r.prefix),
          )
          return {
            ask: t(
              `Cap on va un paquet per a ${h}?`,
              `¿Hacia dónde va un paquete para ${h}?`,
              `Where does a packet for ${h} go?`,
            ),
            check: {
              kind: 'choice' as const,
              options: hops,
              correct: hops.indexOf(best?.via ?? ''),
            },
            solution: [
              {
                do: t(
                  `Coincideix amb ${list(matched, locale)}. Guanya el prefix més llarg, així que va a ${best?.via ?? ''}.`,
                  `Coincide con ${list(matched, locale)}. Gana el prefijo más largo, así que va a ${best?.via ?? ''}.`,
                  `It matches ${matched.join(', ')}. The longest prefix wins, so it goes to ${best?.via ?? ''}.`,
                ),
              },
            ],
          }
        }),
      }
    },
  },
  {
    id: 'ipv6-short',
    unit: '/ip',
    title: {
      ca: 'Compressió IPv6 i EUI-64',
      es: 'Compresión IPv6 y EUI-64',
      en: 'IPv6 compression and EUI-64',
    },
    asks: {
      ca: "Forma vàlida més curta i adreça d'enllaç local a partir d'una MAC",
      es: 'Forma válida más corta y dirección de enlace local a partir de una MAC',
      en: 'Shortest valid form and link-local address from a MAC',
    },
    minutes: 5,
    make: (rng, locale) => {
      const t = translator(locale)
      const g = () => int(rng, 1, 0xffff)
      const groups = pick(rng, [
        [0x2001, 0xdb8, 0, 0, g(), 0, 0, int(rng, 1, 255)],
        [0x2001, 0xdb8, int(rng, 1, 255), 0, 0, 0, 0, g()],
        [0x2001, 0xdb8, 0, int(rng, 1, 15), 0, 0, 0, int(rng, 1, 255)],
      ])
      const full = groups.map((x) => x.toString(16).padStart(4, '0')).join(':')
      const mac = [
        pick(rng, [0x00, 0x3c, 0x52, 0xa4]),
        ...Array.from({ length: 5 }, () => int(rng, 1, 255)),
      ]
        .map((x) => x.toString(16).padStart(2, '0'))
        .join(':')
      const id = eui64(mac) ?? []
      const local = compressV6([0xfe80, 0, 0, 0, ...id])
      const flipped = (Number.parseInt(mac.slice(0, 2), 16) ^ 2)
        .toString(16)
        .padStart(2, '0')
      return {
        statement: [
          t(
            'Treballa amb lletres minúscules i la forma vàlida més curta.',
            'Trabaja con letras minúsculas y la forma válida más corta.',
            'Work with lower-case letters and the shortest legal form.',
          ),
        ],
        parts: [
          {
            ask: t(`Escurça ${full}.`, `Acorta ${full}.`, `Shorten ${full}.`),
            check: {
              kind: 'text',
              answer: compressV6(groups),
              hint: t(
                'com 2001:db8::1',
                'como 2001:db8::1',
                'like 2001:db8::1',
              ),
            },
            solution: [
              {
                do: t(
                  `Elimina els zeros a l'esquerra de cada grup i substitueix la seqüència més llarga de grups de zeros per \`::\`, una sola vegada. En cas d'empat, escurça la primera. Resultat: ${compressV6(groups)}.`,
                  `Elimina los ceros a la izquierda de cada grupo y sustituye la secuencia más larga de grupos de ceros por \`::\`, una sola vez. En caso de empate, acorta la primera. Resultado: ${compressV6(groups)}.`,
                  `Drop leading zeros in each group and replace the longest run of zero groups with \`::\`, once. If two runs tie, shorten the first. Result: ${compressV6(groups)}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              `Quina adreça d'enllaç local genera la MAC ${mac} amb EUI-64?`,
              `¿Qué dirección de enlace local genera la MAC ${mac} con EUI-64?`,
              `Which link-local address does the MAC ${mac} give with EUI-64?`,
            ),
            check: {
              kind: 'text',
              answer: local,
              hint: t('com fe80::1', 'como fe80::1', 'like fe80::1'),
            },
            solution: [
              {
                do: t(
                  `Insereix ff:fe al mig i inverteix el segon bit menys significatiu del primer byte: ${mac.slice(0, 2)} passa a ser ${flipped}.`,
                  `Inserta ff:fe en el centro e invierte el segundo bit menos significativo del primer byte: ${mac.slice(0, 2)} pasa a ser ${flipped}.`,
                  `Insert ff:fe in the middle and flip the second lowest bit of the first byte: ${mac.slice(0, 2)} becomes ${flipped}.`,
                ),
              },
              {
                do: t(
                  `Després del prefix fe80::/64 això dona ${local}.`,
                  `Tras el prefijo fe80::/64 eso da ${local}.`,
                  `After the prefix fe80::/64 that gives ${local}.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ip-theory',
    unit: '/ip',
    title: {
      ca: "Conceptes d'IP",
      es: 'Conceptos de IP',
      en: 'IP concepts',
    },
    asks: {
      ca: 'Tres preguntes curtes triades entre sis',
      es: 'Tres preguntas cortas elegidas entre seis',
      en: 'Three short questions drawn from six',
    },
    minutes: 5,
    make: (rng, locale) => ({
      statement: [],
      parts: sample(rng, theory(rng, locale), 3),
    }),
  },
]
