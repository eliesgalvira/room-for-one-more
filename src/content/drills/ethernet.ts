import {
  spanningTree,
  switchFrame,
  minimumFrameBits,
} from '@/domain/ethernet.ts'
import type { SwitchEntry, Trunk } from '@/domain/ethernet.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { list, tn } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { choose, exact, open, sample, until } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng, locale: Locale): Array<Part> => {
  const t = translator(locale)
  return [
    choose(
      rng,
      t(
        "Els dos bytes posteriors a l'adreça d'origen valen 0x0800. Què indiquen?",
        'Los dos bytes posteriores a la dirección de origen valen 0x0800. ¿Qué indican?',
        'The two bytes after the source address read 0x0800. What are they?',
      ),
      [
        t(
          'Un tipus: la càrrega útil és IPv4',
          'Un tipo: la carga útil es IPv4',
          'A type: the payload is IPv4',
        ),
        t(
          'Una longitud: 2048 bytes',
          'Una longitud: 2048 bytes',
          'A length: 2048 bytes',
        ),
        t(
          'Un identificador de VLAN',
          'Un identificador de VLAN',
          'A VLAN identifier',
        ),
        t(
          "L'inici de la suma de comprovació",
          'El inicio de la suma de comprobación',
          'The start of the checksum',
        ),
      ],
      t(
        "Els valors iguals o superiors a 0x0600 indiquen un tipus. Els valors menors indiquen una longitud 802.3, seguida d'una capçalera LLC.",
        'Los valores iguales o superiores a 0x0600 indican un tipo. Los valores menores indican una longitud 802.3, seguida de una cabecera LLC.',
        'Values from 0x0600 up are a type. Smaller ones are an 802.3 length, and an LLC header follows.',
      ),
    ),
    choose(
      rng,
      t(
        'Dos commutadors estan units per dos cables de 1 Gbit/s. Quina és la capacitat útil només amb spanning tree?',
        'Dos conmutadores están unidos por dos cables de 1 Gbit/s. ¿Cuál es la capacidad útil solo con spanning tree?',
        'Two switches are joined by two 1 Gbit/s cables. What is the usable capacity with spanning tree alone?',
      ),
      [
        '1 Gbit/s',
        '2 Gbit/s',
        t(
          'Zero, els ports es tanquen',
          'Cero, los puertos se apagan',
          'Zero, the ports shut down',
        ),
        '500 Mbit/s',
      ],
      t(
        "Els dos cables formen un bucle, així que un queda bloquejat. L'agregació d'enllaços (LACP) els converteix en un únic enllaç lògic perquè tots dos transportin trànsit.",
        'Los dos cables forman un bucle, así que uno queda bloqueado. La agregación de enlaces (LACP) los convierte en un único enlace lógico para que ambos transporten tráfico.',
        'The two cables form a loop, so one is blocked. Link aggregation (LACP) makes them a single logical link and both carry traffic.',
      ),
    ),
    choose(
      rng,
      t(
        'Què no garanteix spanning tree?',
        '¿Qué no garantiza spanning tree?',
        'What does spanning tree not promise?',
      ),
      [
        t(
          'El camí més curt entre cada parell de commutadors',
          'El camino más corto entre cada par de conmutadores',
          'The shortest path between every pair of switches',
        ),
        t(
          'Una xarxa sense bucles',
          'Una red sin bucles',
          'A network without loops',
        ),
        t(
          'Recuperació quan falla un enllaç',
          'Recuperación cuando falla un enlace',
          'Recovery when a link fails',
        ),
        t(
          'Que cada commutador continuï sent accessible',
          'Que cada conmutador siga siendo alcanzable',
          'That every switch stays reachable',
        ),
      ],
      t(
        "Troba el millor camí cap al pont arrel. Dues fulles poden ser veïnes a través d'un enllaç bloquejat i comunicar-se igualment a través de l'arrel.",
        'Encuentra el mejor camino hacia el puente raíz. Dos hojas pueden ser vecinas a través de un enlace bloqueado y comunicarse igualmente a través de la raíz.',
        'It finds the best path to the root. Two leaves may be neighbours over a blocked link and still talk through the root.',
      ),
    ),
    choose(
      rng,
      t(
        "Dos equips de la VLAN 10 i la VLAN 20 comparteixen commutador. Com arriba un paquet de l'un a l'altre?",
        'Dos equipos de la VLAN 10 y la VLAN 20 comparten conmutador. ¿Cómo llega un paquete de uno al otro?',
        'Hosts in VLAN 10 and VLAN 20 share a switch. How does a packet get from one to the other?',
      ),
      [
        t(
          "A través d'un encaminador (router) o d'un commutador de capa 3",
          'A través de un encaminador (router) o de un conmutador de capa 3',
          'Through a router or a layer 3 switch',
        ),
        t(
          "El commutador canvia l'etiqueta",
          'El conmutador cambia la etiqueta',
          'The switch changes the tag',
        ),
        t(
          "A través d'un port troncal (trunk)",
          'A través de un puerto troncal (trunk)',
          'Through a trunk port',
        ),
        t(
          'Enviant una consulta ARP per difusió (broadcast)',
          'Enviando una consulta ARP por difusión (broadcast)',
          'By broadcasting an ARP request',
        ),
      ],
      t(
        'Cada VLAN és el seu propi domini de difusió i subxarxa IP. Passar entre subxarxes requereix encaminament.',
        'Cada VLAN es su propio dominio de difusión y subred IP. Pasar entre subredes requiere encaminamiento.',
        'Each VLAN is its own broadcast domain and IP subnet. Crossing between subnets takes routing.',
      ),
    ),
    choose(
      rng,
      t(
        "Un punt d'accés consumeix 22 W. Quin és l'estàndard mínim que el pot alimentar?",
        'Un punto de acceso consume 22 W. ¿Cuál es el estándar mínimo que puede alimentarlo?',
        'An access point draws 22 W. Which standard is the least that can feed it?',
      ),
      ['802.3at', '802.3af', '802.3bt', '802.1Q'],
      t(
        '802.3af lliura uns 13 W al dispositiu des dels 15.4 W del commutador. 802.3at lliura 25.5 W.',
        '802.3af entrega unos 13 W en el dispositivo desde los 15.4 W del conmutador. 802.3at entrega 25.5 W.',
        '802.3af delivers about 13 W at the device from 15.4 W at the switch. 802.3at delivers 25.5 W.',
      ),
    ),
    choose(
      rng,
      t(
        "Què guanya un commutador d'emmagatzematge i reenviament (store-and-forward) respecte d'un de pas directe (cut-through)?",
        '¿Qué gana un conmutador de almacenamiento y reenvío (store-and-forward) frente a uno de paso directo (cut-through)?',
        'What does a store-and-forward switch gain over a cut-through one?',
      ),
      [
        t(
          "Comprova l'FCS i mai reenvia una trama malmesa",
          'Comprueba el FCS y nunca reenvía una trama dañada',
          'It checks the FCS and never forwards a damaged frame',
        ),
        t('Menor latència', 'Menor latencia', 'Lower latency'),
        t(
          'Una taula de commutació més gran',
          'Una tabla de conmutación más grande',
          'A larger address table',
        ),
        t('Menys col·lisions', 'Menos colisiones', 'Fewer collisions'),
      ],
      t(
        "Espera la trama sencera, cosa que costa un temps de trama de retard. El pas directe (cut-through) comença a enviar tan bon punt llegeix l'adreça de destinació.",
        'Espera la trama entera, lo que cuesta un tiempo de trama de retardo. El paso directo (cut-through) empieza a enviar en cuanto lee la dirección de destino.',
        'It waits for the whole frame, which costs one frame time of delay. Cut-through starts sending as soon as it has read the destination.',
      ),
    ),
    open(
      t(
        'Què fa un commutador des que entra una trama fins que surt?',
        '¿Qué hace un conmutador desde que entra una trama hasta que sale?',
        'What does a switch do from the moment a frame enters to the moment it leaves?',
      ),
      [
        t(
          "Desa la trama a la memòria intermèdia d'entrada i en comprova l'FCS.",
          'Guarda la trama en el búfer de entrada y comprueba su FCS.',
          'Stores the frame in the input buffer and checks its FCS.',
        ),
        t(
          "Aprèn: registra l'adreça d'origen i el port d'entrada a la taula de commutació, amb un temporitzador d'envelliment.",
          'Aprende: registra la dirección de origen y el puerto de entrada en la tabla de conmutación, con un temporizador de envejecimiento.',
          'Learns: source address and input port go into the table, with an age.',
        ),
        t(
          "Cerca la destinació: si és coneguda va a un sol port; si és desconeguda o de difusió (broadcast), s'inunda per tots els altres.",
          'Busca el destino: si es conocido va a un solo puerto; si es desconocido o de difusión (broadcast), se inunda por todos los demás.',
          'Looks up the destination: known goes to one port, unknown or broadcast to all the others.',
        ),
        t(
          'La posa en cua al port de sortida fins que la línia queda lliure.',
          'La pone en cola en el puerto de salida hasta que la línea queda libre.',
          'Queues it at the output port until the line is free.',
        ),
      ],
    ),
    open(
      t(
        'Per què Ethernet té una trama mínima de 64 bytes, i la necessita una xarxa commutada?',
        '¿Por qué Ethernet tiene una trama mínima de 64 bytes, y la necesita una red conmutada?',
        'Why does Ethernet have a minimum frame of 64 bytes, and does a switched network need it?',
      ),
      [
        t(
          "Amb CSMA/CD l'emissor encara ha d'estar transmetent quan retorna una col·lisió des de l'extrem remot.",
          'Con CSMA/CD el emisor aún debe estar transmitiendo cuando regresa una colisión desde el extremo remoto.',
          'With CSMA/CD the sender must still be transmitting when a collision returns from the far end.',
        ),
        t(
          "Per tant, el temps de transmissió ha de superar el temps d'anada i tornada.",
          'Por tanto, el tiempo de transmisión debe superar el tiempo de ida y vuelta.',
          'So the transmission time must exceed the round trip.',
        ),
        t(
          'Els enllaços commutats en dúplex complet no tenen col·lisions, així que allà res no ho exigeix.',
          'Los enlaces conmutados en dúplex completo no tienen colisiones, así que allí nada lo exige.',
          'Full-duplex switched links have no collisions, so nothing requires it there.',
        ),
        t(
          'Es manté per compatibilitat.',
          'Se mantiene por compatibilidad.',
          'It is kept for compatibility.',
        ),
      ],
    ),
    open(
      t(
        "Dibuixa els blocs interns d'un commutador i explica què fa cadascun.",
        'Dibuja los bloques internos de un conmutador y explica qué hace cada uno.',
        'Draw the parts inside a switch and say what each one does.',
      ),
      [
        t(
          'Una interfície física i MAC per port, que rep les trames i les comprova.',
          'Una interfaz física y MAC por puerto, que recibe las tramas y las comprueba.',
          'A physical and MAC interface per port, which receives frames and checks them.',
        ),
        t(
          "Memòries intermèdies (buffers) a l'entrada, a la sortida o compartides, on esperen les trames.",
          'Búferes en la entrada, en la salida o compartidos, donde esperan las tramas.',
          'Buffers at the input, the output or shared, where frames wait.',
        ),
        t(
          'Una taula de commutació amb adreces MAC, port i antiguitat, i la lògica que la consulta.',
          'Una tabla de conmutación con direcciones MAC, puerto y antigüedad, y la lógica que la consulta.',
          'A table of MAC addresses with port and age, and the logic that searches it.',
        ),
        t(
          'Una matriu de commutació (bus, memòria compartida o matriu creuada) que connecta qualsevol entrada amb qualsevol sortida.',
          'Una matriz de conmutación (bus, memoria compartida o matriz cruzada) que conecta cualquier entrada con cualquier salida.',
          'A switching fabric (bus, shared memory or crossbar) that joins any input to any output.',
        ),
      ],
    ),
    open(
      t(
        'Tres equips envien sense pausa a un quart al mateix commutador, tots a la mateixa velocitat. Què passa i com es pot resoldre?',
        'Tres equipos envían sin pausa a un cuarto en el mismo conmutador, todos a la misma velocidad. ¿Qué ocurre y cómo se puede resolver?',
        'Three hosts send without pause to a fourth on the same switch, all at the same rate. What goes wrong and what can be done?',
      ),
      [
        t(
          'Arriba tres vegades més trànsit per a aquella sortida del que pot transmetre.',
          'Llega tres veces más tráfico para esa salida del que puede transmitir.',
          'Three times more arrives for that output than it can send.',
        ),
        t(
          "La seva cua creix fins que s'omple el buffer i llavors es perden trames.",
          'Su cola crece hasta que se llena el búfer y entonces se pierden tramas.',
          'Its queue grows until the buffer is full, and then frames are lost.',
        ),
        t(
          'Control de flux: el commutador envia trames PAUSE abans i els emissors esperen.',
          'Control de flujo: el conmutador envía tramas PAUSE antes y los emisores esperan.',
          'Flow control: the switch sends PAUSE before that and the senders wait.',
        ),
        t(
          "O bé un enllaç més ràpid o un d'agregat cap a l'equip congestionat.",
          'O bien un enlace más rápido o uno agregado hacia el equipo congestionado.',
          'Or a faster link or an aggregated one towards the busy host.',
        ),
      ],
    ),
    open(
      t(
        "Com frenen els commutadors Ethernet un emissor quan s'omplen les memòries intermèdies?",
        '¿Cómo frenan los conmutadores Ethernet a un emisor cuando se llenan los búferes?',
        'How do Ethernet switches slow down a sender when buffers fill?',
      ),
      [
        t(
          'Les trames PAUSE (802.3x) aturen el veí durant un temps determinat.',
          'Las tramas PAUSE (802.3x) detienen al vecino durante un tiempo determinado.',
          'PAUSE frames (802.3x) stop the neighbour for a given time.',
        ),
        t(
          "Aturen tot el trànsit de l'enllaç, inclosos els fluxos no congestionats.",
          'Detienen todo el tráfico del enlace, incluidos los flujos no congestionados.',
          'They halt all traffic on the link, including uncongested flows.',
        ),
        t(
          'El control de flux per prioritat (802.1Qbb) pausa una sola classe de prioritat cada vegada.',
          'El control de flujo por prioridad (802.1Qbb) pausa una sola clase de prioridad cada vez.',
          'Priority flow control (802.1Qbb) pauses one priority class at a time.',
        ),
        t(
          'En semidúplex, un commutador podia forçar col·lisions en lloc de fer-ho així.',
          'En semidúplex, un conmutador podía forzar colisiones en su lugar.',
          'In half duplex, a switch could force collisions instead.',
        ),
      ],
    ),
  ]
}

const TRUNK_ENDS = [
  ['1-2', 1, 2],
  ['1-3', 1, 3],
  ['2-4', 2, 4],
  ['3-4', 3, 4],
  ['2-3', 2, 3],
] as const

export const ethernetDrills: ReadonlyArray<Drill> = [
  {
    id: 'address-table',
    unit: '/ethernet',
    title: {
      ca: "Aprenentatge d'adreces MAC al commutador",
      es: 'Aprendizaje de direcciones MAC en el conmutador',
      en: 'Switch MAC learning',
    },
    asks: {
      ca: 'Ports de sortida per a tres trames consecutives',
      es: 'Puertos de salida para tres tramas consecutivas',
      en: 'Output ports for three consecutive frames',
    },
    minutes: 5,
    make: (rng, locale) => {
      const t = translator(locale)
      const hosts = ['A', 'B', 'C', 'D'] as const
      const [a = 'A', b = 'B', c = 'C'] = sample(rng, hosts, 4)
      const frames = [
        { src: a, dst: b },
        { src: b, dst: a },
        pick(rng, [
          { src: c, dst: b },
          { src: c, dst: a },
          { src: b, dst: c },
        ]),
      ]
      const port = (h: string) => hosts.findIndex((x) => x === h) + 1
      let table: Array<SwitchEntry> = []
      const parts = frames.map((f): Part => {
        const known = table.some((e) => e.mac === f.dst)
        const r = switchFrame(table, 4, { ...f, port: port(f.src) })
        table = r.table
        const out =
          r.action.kind === 'flood'
            ? r.action.ports
            : r.action.kind === 'forward'
              ? [r.action.port]
              : []
        const dstPort = String(port(f.dst))
        const srcPort = String(port(f.src))
        return {
          ask: t(
            `${f.src} envia una trama a ${f.dst}. Per quins ports surt?`,
            `${f.src} envía una trama a ${f.dst}. ¿Por qué puertos sale?`,
            `${f.src} sends a frame to ${f.dst}. Out of which ports does it go?`,
          ),
          check: {
            kind: 'multi',
            options: [1, 2, 3, 4].map((p) =>
              t(
                `Port ${String(p)}`,
                `Puerto ${String(p)}`,
                `Port ${String(p)}`,
              ),
            ),
            correct: out.map((p) => p - 1),
          },
          solution: [
            {
              do: known
                ? t(
                    `${f.dst} és a la taula, al port ${dstPort}, així que la trama només surt per aquest port. El commutador també registra que ${f.src} és al port ${srcPort}.`,
                    `${f.dst} está en la tabla, en el puerto ${dstPort}, así que la trama solo sale por ese puerto. El conmutador también registra que ${f.src} está en el puerto ${srcPort}.`,
                    `${f.dst} is in the table, on port ${dstPort}, so the frame goes only there. The switch also records that ${f.src} is on port ${srcPort}.`,
                  )
                : t(
                    `${f.dst} no és a la taula, així que la trama surt per tots els ports excepte el d'entrada. El commutador també registra que ${f.src} és al port ${srcPort}.`,
                    `${f.dst} no está en la tabla, así que la trama sale por todos los puertos salvo el de entrada. El conmutador también registra que ${f.src} está en el puerto ${srcPort}.`,
                    `${f.dst} is not in the table, so the frame goes out of every port but the one it came from. The switch also records that ${f.src} is on port ${srcPort}.`,
                  ),
            },
          ],
        }
      })
      return {
        statement: [
          t(
            "Un commutador s'acaba d'encendre. Els equips A, B, C i D són als ports 1, 2, 3 i 4. Les trames següents arriben una darrere l'altra.",
            'Un conmutador se acaba de encender. Los equipos A, B, C y D están en los puertos 1, 2, 3 y 4. Las tramas siguientes llegan una tras otra.',
            'A switch has just been turned on. Hosts A, B, C and D are on ports 1, 2, 3 and 4. The frames below arrive one after another.',
          ),
        ],
        parts,
      }
    },
  },
  {
    id: 'spanning-tree',
    unit: '/ethernet',
    title: {
      ca: 'Selecció de ports en spanning tree',
      es: 'Selección de puertos en spanning tree',
      en: 'Spanning tree port selection',
    },
    asks: {
      ca: "Pont arrel, enllaços bloquejats i recàlcul després d'una fallada",
      es: 'Puente raíz, enlaces bloqueados y recálculo tras un fallo',
      en: 'Root bridge, blocked links, recalculation after a failure',
    },
    minutes: 8,
    make: (rng, locale) => {
      const t = translator(locale)
      const bridges = [1, 2, 3, 4]
      const make = () => ({
        trunks: TRUNK_ENDS.map(
          ([id, x, y]): Trunk => ({
            id,
            ends: [x, y],
            cost: pick(rng, [4, 4, 19]),
          }),
        ),
        ids: sample(rng, [10, 20, 30, 40], 4),
      })
      const solve = (
        ids: ReadonlyArray<number>,
        trunks: ReadonlyArray<Trunk>,
      ) => {
        const id = (b: number) => ids[b - 1] ?? 0
        const tree = spanningTree(
          bridges.map(id),
          trunks.map((tr) => ({
            ...tr,
            ends: [id(tr.ends[0]), id(tr.ends[1])],
          })),
        )
        const blocked = trunks
          .filter((tr) =>
            [...(tree.roles.get(tr.id)?.values() ?? [])].includes('blocked'),
          )
          .map((tr) => tr.id)
        return {
          root: bridges.find((b) => id(b) === tree.roots[0]) ?? 1,
          blocked,
        }
      }
      const p = until(make, ({ ids, trunks }) => {
        const s = solve(ids, trunks)
        return trunks.some(
          (tr) =>
            !s.blocked.includes(tr.id) &&
            solve(
              ids,
              trunks.filter((o) => o !== tr),
            ).blocked.length === 1,
        )
      })
      const before = solve(p.ids, p.trunks)
      const broken = p.trunks.find((tr) => !before.blocked.includes(tr.id))
      const after = solve(
        p.ids,
        p.trunks.filter((tr) => tr !== broken),
      )
      const names = p.trunks.map((tr) => tr.id)
      const id0 = String(p.ids[0] ?? 0)
      const id1 = String(p.ids[1] ?? 0)
      const id2 = String(p.ids[2] ?? 0)
      const id3 = String(p.ids[3] ?? 0)
      const beforeList = list(before.blocked, locale)
      const afterList = list(after.blocked, locale)
      return {
        statement: [
          t(
            `Quatre commutadors executen spanning tree. El commutador 1 té identificador de pont ${id0}, el commutador 2 té ${id1}, el commutador 3 té ${id2} i el commutador 4 té ${id3}. Els empats entre camins iguals es resolen a favor del veí amb l'identificador de pont més baix.`,
            `Cuatro conmutadores ejecutan spanning tree. El conmutador 1 tiene identificador de puente ${id0}, el conmutador 2 tiene ${id1}, el conmutador 3 tiene ${id2} y el conmutador 4 tiene ${id3}. Los empates entre caminos iguales se resuelven a favor del vecino con el identificador de puente más bajo.`,
            `Four switches run spanning tree. Switch 1 has bridge ID ${id0}, switch 2 has ${id1}, switch 3 has ${id2} and switch 4 has ${id3}. Ties between equal paths go to the neighbour with the lower bridge ID.`,
          ),
        ],
        table: {
          caption: t('Enllaços', 'Enlaces', 'Links'),
          head: [t('Entre', 'Entre', 'Between'), t('Cost', 'Coste', 'Cost')],
          rows: p.trunks.map((tr) => [tr.id, String(tr.cost)]),
        },
        parts: [
          {
            ask: t(
              'Quin commutador es converteix en el pont arrel?',
              '¿Qué conmutador se convierte en el puente raíz?',
              'Which switch becomes the root?',
            ),
            check: {
              kind: 'choice',
              options: bridges.map((b) =>
                t(
                  `Commutador ${String(b)}`,
                  `Conmutador ${String(b)}`,
                  `Switch ${String(b)}`,
                ),
              ),
              correct: before.root - 1,
            },
            solution: [
              {
                do: t(
                  "Guanya l'identificador de pont més baix.",
                  'Gana el identificador de puente más bajo.',
                  'The lowest bridge ID wins.',
                ),
              },
            ],
          },
          {
            ask: t(
              'Quins enllaços queden bloquejats?',
              '¿Qué enlaces quedan bloqueados?',
              'Which links end up blocked?',
            ),
            check: {
              kind: 'multi',
              options: names,
              correct: before.blocked.map((b) => names.indexOf(b)),
            },
            solution: [
              {
                do: t(
                  "Cada altre commutador conserva el port del seu camí més barat cap a l'arrel. Cada enllaç conserva el port de l'extrem més barat fins a l'arrel. La resta queda bloquejada.",
                  'Cada otro conmutador conserva el puerto de su camino más barato hacia la raíz. Cada enlace conserva el puerto del extremo más barato hasta la raíz. El resto queda bloqueado.',
                  'Each other switch keeps the port on its cheapest path to the root. Each link keeps the port of the end that is cheaper to the root. What is left is blocked.',
                ),
              },
              {
                do: t(
                  `Quatre commutadors necessiten tres enllaços, així que dos dels cinc queden bloquejats: ${beforeList}.`,
                  `Cuatro conmutadores necesitan tres enlaces, así que dos de los cinco quedan bloqueados: ${beforeList}.`,
                  `Four switches need three links, so two of the five are blocked: ${beforeList}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              `Falla l'enllaç ${broken?.id ?? ''}. Quins enllaços queden bloquejats ara?`,
              `Falla el enlace ${broken?.id ?? ''}. ¿Qué enlaces quedan bloqueados ahora?`,
              `The link ${broken?.id ?? ''} fails. Which links are blocked now?`,
            ),
            check: {
              kind: 'multi',
              options: names.filter((x) => x !== broken?.id),
              correct: after.blocked.map((b) =>
                names.filter((x) => x !== broken?.id).indexOf(b),
              ),
            },
            solution: [
              {
                do: t(
                  `Aplica les mateixes regles sense aquest enllaç. Queden quatre enllaços, se'n necessiten tres i queda bloquejat ${afterList}.`,
                  `Aplica las mismas reglas sin ese enlace. Quedan cuatro enlaces, se necesitan tres y queda bloqueado ${afterList}.`,
                  `Run the same rules without that link. Four links remain, three are needed, and ${afterList} is blocked.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'shortest-frame',
    unit: '/ethernet',
    title: {
      ca: 'Mida mínima de trama amb CSMA/CD',
      es: 'Tamaño mínimo de trama con CSMA/CD',
      en: 'CSMA/CD minimum frame size',
    },
    asks: {
      ca: 'Detecció de col·lisions segons la longitud del cable i el retard del repetidor',
      es: 'Detección de colisiones según la longitud del cable y el retardo del repetidor',
      en: 'Collision detection over cable length and repeater delay',
    },
    minutes: 5,
    make: (rng, locale) => {
      const t = translator(locale)
      const mbps = pick(rng, [10, 100])
      const metres = int(rng, 2, 20) * 100
      const trip = (2 * metres) / 200
      const delay = pick(rng, [1, 2, 3])
      const bits = minimumFrameBits(mbps, metres)
      const slower = bits + mbps * 2 * delay
      const enough = Math.ceil(slower / 8) <= 64
      const options = [t('Sí', 'Sí', 'Yes'), t('No', 'No', 'No')]
      const minBytes = String(Math.ceil(slower / 8))
      return {
        statement: [
          t(
            `Un segment semidúplex CSMA/CD opera a ${String(mbps)} Mbit/s sobre ${String(metres)} m de cable. Els senyals viatgen a 200 000 km/s. Oblida per un moment que l'estàndard fixa un mínim propi.`,
            `Un segmento semidúplex CSMA/CD opera a ${String(mbps)} Mbit/s sobre ${String(metres)} m de cable. Las señales viajan a 200 000 km/s. Olvida por un momento que el estándar fija un mínimo propio.`,
            `A half-duplex CSMA/CD segment runs at ${String(mbps)} Mbit/s over ${String(metres)} m of cable. Signals travel at 200 000 km/s. Forget for a moment that the standard sets a minimum of its own.`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Quants bytes sencers ha de tenir una trama perquè l'emissor detecti qualsevol col·lisió?",
              '¿Cuántos bytes enteros debe tener una trama para que el emisor detecte cualquier colisión?',
              'How many whole bytes must a frame have for its sender to notice any collision?',
            ),
            check: exact(Math.ceil(bits / 8), 'bytes'),
            solution: [
              {
                do: t(
                  "L'emissor encara ha d'estar transmetent quan la col·lisió retorna des de l'extrem remot.",
                  'El emisor aún debe estar transmitiendo cuando la colisión regresa desde el extremo remoto.',
                  'The sender must still be transmitting when the collision returns from the far end.',
                ),
                eq: tex`2\cdot\frac{${String(metres)}\text{ m}}{200\text{ m}/\mu\text{s}} = ${tn(trip)}\ \mu\text{s}`,
              },
              {
                do: t(
                  'Bits enviats en aquest temps, arrodonits per excés a bytes sencers.',
                  'Bits enviados en ese tiempo, redondeados por exceso a bytes enteros.',
                  'Bits sent in that time, rounded up to whole bytes.',
                ),
                eq: tex`${String(mbps)}\cdot ${tn(trip)} = ${tn(bits)}\text{ bits} \qquad \left\lceil ${tn(bits)}/8 \right\rceil = ${String(Math.ceil(bits / 8))}\text{ bytes}`,
              },
            ],
          },
          {
            ask: t(
              `Un repetidor al punt mitjà afegeix ${String(delay)} µs en cada sentit. I ara?`,
              `Un repetidor en el punto medio añade ${String(delay)} µs en cada sentido. ¿Y ahora?`,
              `A repeater in the middle adds ${String(delay)} µs each way. And now?`,
            ),
            check: exact(Math.ceil(slower / 8), 'bytes'),
            solution: [
              {
                do: t(
                  'El retard també compta dues vegades.',
                  'El retardo también cuenta dos veces.',
                  'The delay counts twice as well.',
                ),
                eq: tex`\left\lceil\frac{${String(mbps)}\,(${tn(trip)} + 2\cdot ${String(delay)})}{8}\right\rceil = ${minBytes}\text{ bytes}`,
              },
            ],
          },
          {
            ask: t(
              "Amb el repetidor, n'hi ha prou amb el mínim de 64 bytes d'Ethernet per detectar totes les col·lisions?",
              'Con el repetidor, ¿basta el mínimo de 64 bytes de Ethernet para detectar todas las colisiones?',
              'With the repeater, is the 64-byte minimum of Ethernet enough to detect every collision here?',
            ),
            check: { kind: 'choice', options, correct: enough ? 0 : 1 },
            solution: [
              {
                do: enough
                  ? t(
                      `Sí. Amb ${minBytes} bytes n'hi hauria prou, i cap trama és més curta de 64 bytes.`,
                      `Sí. Con ${minBytes} bytes bastaría, y ninguna trama es más corta de 64 bytes.`,
                      `Yes. ${minBytes} bytes would do, and no frame is shorter than 64.`,
                    )
                  : t(
                      `No. Una trama de 64 bytes s'acaba abans que retorni el senyal. El segment ha de ser més curt, o la trama d'almenys ${minBytes} bytes.`,
                      `No. Una trama de 64 bytes termina antes de que regrese la señal. El segmento debe ser más corto, o la trama de al menos ${minBytes} bytes.`,
                      `No. A frame of 64 bytes ends before the news comes back. The segment has to be shorter, or the frame at least ${minBytes} bytes.`,
                    ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ethernet-theory',
    unit: '/ethernet',
    title: {
      ca: "Conceptes d'Ethernet",
      es: 'Conceptos de Ethernet',
      en: 'Ethernet concepts',
    },
    asks: {
      ca: "Quatre preguntes curtes triades d'entre onze",
      es: 'Cuatro preguntas cortas elegidas entre once',
      en: 'Four short questions drawn from eleven',
    },
    minutes: 8,
    make: (rng, locale) => ({
      statement: [],
      parts: sample(rng, theory(rng, locale), 4),
    }),
  },
]
