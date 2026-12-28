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
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

export function EthernetPage() {
  const { t } = useLocale()
  return (
    <Lesson
      path="/ethernet"
      lead={t(
        "Ethernet ha evolucionat d'un bus coaxial compartit a enllaços commutats en dúplex complet mantenint el mateix format de trama. Aquesta lliçó tracta el reenviament en commutadors, la sobrecàrrega de la trama, la mida mínima de trama amb CSMA/CD, spanning tree, les VLAN i ARP.",
        'Ethernet evolucionó de un bus coaxial compartido a enlaces conmutados en dúplex completo manteniendo el mismo formato de trama. Esta lección cubre el reenvío en conmutadores, la sobrecarga de la trama, el tamaño mínimo de trama con CSMA/CD, spanning tree, las VLAN y ARP.',
        'Ethernet evolved from a shared coaxial bus into switched full-duplex links while keeping the same frame format. This lesson covers switch forwarding, frame overhead, CSMA/CD minimum frame size, spanning tree, VLANs, and ARP.',
      )}
      sections={[
        {
          id: 'switch',
          title: t(
            'Concentradors i commutadors',
            'Concentradores y conmutadores',
            'Hubs and switches',
          ),
          body: (
            <>
              <P>
                {t(
                  'Un concentrador (hub) repeteix cada senyal elèctric per tots els altres ports, de manera que tots els equips connectats comparteixen el mateix ample de banda i un únic **domini de col·lisió**. Un commutador emmagatzema trames completes, en llegeix les capçaleres MAC i reenvia cada trama només pel port corresponent.',
                  'Un concentrador (hub) repite cada señal eléctrica por todos los demás puertos, de modo que todos los equipos conectados comparten el mismo ancho de banda y un único **dominio de colisión**. Un conmutador almacena tramas completas, lee sus cabeceras MAC y reenvía cada trama solo por el puerto correspondiente.',
                  'A hub repeats every electrical signal to every other port, so all connected hosts share one bandwidth pool and one **collision domain**. A switch buffers complete frames, reads their MAC headers, and forwards each frame only to the relevant port.',
                )}
              </P>
              <Predict
                question={t(
                  "Un commutador s'acaba d'encendre amb la taula de commutació buida. L'equip A envia una trama a l'equip B, i l'equip B respon a l'equip A. Cap on va la resposta de B?",
                  'Un conmutador se acaba de encender con la tabla de conmutación vacía. El equipo A envía una trama al equipo B, y el equipo B responde al equipo A. ¿Hacia dónde va la respuesta de B?',
                  "A switch has just powered on with an empty MAC table. Host A sends a frame to host B, and host B replies to host A. Where does B's reply go?",
                )}
                options={[
                  t(
                    "S'inunda per tots els ports, perquè la taula ha començat buida",
                    'Se inunda por todos los puertos, porque la tabla empezó vacía',
                    'Flooded out of every port, because the table started empty',
                  ),
                  t(
                    "Només cap a l'equip A",
                    'Solo hacia el equipo A',
                    'Only to host A',
                  ),
                  t(
                    'Es descarta fins que ARP acabi',
                    'Se descarta hasta que ARP termine',
                    'Dropped until ARP completes',
                  ),
                ]}
                answer={1}
                why={t(
                  "El commutador aprèn a partir de les adreces d'**origen**. En rebre la primera trama d'A registra el port d'A, de manera que la resposta de B es reenvia directament cap a A.",
                  'El conmutador aprende a partir de las direcciones de **origen**. Al recibir la primera trama de A registra el puerto de A, por lo que la respuesta de B se reenvía directamente hacia A.',
                  "The switch learns from **source** addresses. Receiving A's first frame records A's port, so B's reply is forwarded directly to A.",
                )}
              />
              <SwitchFigure />
              <List
                items={[
                  t(
                    "**Aprenentatge d'adreces:** registra la MAC d'origen i el port d'entrada de cada trama rebuda amb un temporitzador d'envelliment; les entrades sense ús caduquen al cap d'uns minuts.",
                    '**Aprendizaje de direcciones:** registra la MAC de origen y el puerto de entrada de cada trama recibida con un temporizador de envejecimiento; las entradas sin uso caducan al cabo de unos minutos.',
                    '**Learn:** record each incoming frame source MAC and ingress port with an ageing timer; unused entries expire after a few minutes.',
                  ),
                  t(
                    "**Reenviament:** envia una destinació d'unidifusió coneguda pel seu port registrat; fa inundació per tots els altres ports quan la destinació d'unidifusió és desconeguda o és de difusió (broadcast).",
                    '**Reenvío:** envía un destino de unidifusión conocido por su puerto registrado; inunda por todos los demás puertos cuando el destino de unidifusión es desconocido o es de difusión (broadcast).',
                    '**Forward:** send a known unicast destination to its recorded port; flood an unknown unicast or broadcast out of all other ports.',
                  ),
                  t(
                    "L'**emmagatzematge i reenviament (store-and-forward)** desa la trama sencera i en verifica l'FCS abans d'enviar-la. El **pas directe (cut-through)** comença a reenviar tan bon punt llegeix la MAC de destinació, fet que redueix la latència però deixa passar trames corruptes.",
                    'El **almacenamiento y reenvío (store-and-forward)** guarda la trama entera y verifica su FCS antes de enviarla. El **paso directo (cut-through)** empieza a reenviar en cuanto lee la MAC de destino, lo que reduce la latencia pero deja pasar tramas corruptas.',
                    '**Store-and-forward** buffers the entire frame and verifies its FCS before sending. **Cut-through** starts forwarding as soon as it reads the destination MAC, reducing latency while passing corrupted frames.',
                  ),
                ]}
              />
            </>
          ),
        },
        {
          id: 'inside',
          title: t(
            'Arquitectura del commutador',
            'Arquitectura del conmutador',
            'Switch architecture',
          ),
          body: (
            <>
              <P>
                {t(
                  "Un commutador té quatre subsistemes principals. Cada port disposa d'una **interfície** física i MAC que rep i comprova les trames. Les **memòries intermèdies (buffers)** retenen les trames que esperen un enllaç de sortida. La **taula de commutació** associa adreces MAC de destinació amb ports. La **matriu de commutació** (un bus, memòria compartida o matriu creuada) transfereix diverses trames entre ports simultàniament.",
                  'Un conmutador tiene cuatro subsistemas principales. Cada puerto dispone de una **interfaz** física y MAC que recibe y comprueba las tramas. Los **búferes** retienen las tramas que esperan un enlace de salida. La **tabla de conmutación** asocia direcciones MAC de destino con puertos. La **matriz de conmutación** (un bus, memoria compartida o matriz cruzada) transfiere varias tramas entre puertos de forma simultánea.',
                  'A switch has four main subsystems. Each port has a physical and MAC **interface** that receives and checks frames. **Buffers** hold frames waiting for an output link. The **MAC address table** maps destinations to ports. The **switching fabric** (a bus, shared memory, or crossbar) transfers multiple frames across ports concurrently.',
                )}
              </P>
              <InsideFigure />
              <P>
                {t(
                  "Fins i tot una matriu sense bloqueig es desborda quan diversos ports d'entrada transmeten contínuament cap a un únic port de sortida. La cua de sortida s'omple i descarta trames. Enviar trames **PAUSE** (802.3x) frena temporalment els veïns aigües amunt; un enllaç de més velocitat o agregat cap a l'equip congestionat resol el coll d'ampolla de manera permanent.",
                  'Incluso una matriz sin bloqueo se desborda cuando varios puertos de entrada transmiten continuamente hacia un único puerto de salida. La cola de salida se llena y descarta tramas. Enviar tramas **PAUSE** (802.3x) frena temporalmente a los vecinos aguas arriba; un enlace de mayor velocidad o agregado hacia el equipo congestionado resuelve el cuello de botella de forma permanente.',
                  'Even a non-blocking fabric overflows when multiple input ports transmit continuously to one output port. The output queue fills and drops frames. Sending **PAUSE** frames (802.3x) slows upstream neighbours temporarily; a higher-rate or aggregated link towards the busy host fixes the bottleneck permanently.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'frame',
          title: t(
            'Estructura de la trama i sobrecàrrega a la línia',
            'Estructura de la trama y sobrecarga en la línea',
            'Frame structure and wire overhead',
          ),
          body: (
            <>
              <P>
                {t(
                  "Cada càrrega útil Ethernet arrossega 14 bytes de capçalera MAC, 4 bytes de suma de comprovació FCS, un preàmbul/SFD de 8 bytes i un espai entre trames de 12 bytes. Les captures de paquets amaguen el preàmbul, l'espai entre trames i habitualment l'FCS, però tots 38 bytes consumeixen temps de transmissió a la línia.",
                  'Cada carga útil Ethernet arrastra 14 bytes de cabecera MAC, 4 bytes de suma de comprobación FCS, un preámbulo/SFD de 8 bytes y un espacio entre tramas de 12 bytes. Las capturas de paquetes ocultan el preámbulo, el espacio entre tramas y habitualmente el FCS, pero los 38 bytes consumen tiempo de transmisión en la línea.',
                  'Every Ethernet payload carries 14 bytes of MAC header, 4 bytes of FCS checksum, an 8-byte preamble/SFD, and a 12-byte inter-frame gap. Packet captures hide the preamble, gap, and usually the FCS, yet all 38 bytes consume transmission time on the wire.',
                )}
              </P>
              <FrameFigure />
              <P>
                {t(
                  "Els dos bytes que segueixen la MAC d'origen tenen dues funcions. Els valors iguals o superiors a 0x0600 (1536) indiquen un **EtherType** (com 0x0800 per a IPv4). Els valors fins a 1500 donen la **longitud** de la càrrega útil 802.3, seguida d'una capçalera LLC/SNAP de 8 bytes amb el tipus de protocol (els valors de 1501 a 1535 queden sense especificar).",
                  'Los dos bytes que siguen a la MAC de origen tienen dos funciones. Los valores iguales o superiores a 0x0600 (1536) indican un **EtherType** (como 0x0800 para IPv4). Los valores hasta 1500 dan la **longitud** de la carga útil 802.3, seguida de una cabecera LLC/SNAP de 8 bytes con el tipo de protocolo (los valores de 1501 a 1535 quedan sin especificar).',
                  'The two bytes following the source MAC serve two roles. Values of 0x0600 (1536) and above specify an **EtherType** (such as 0x0800 for IPv4). Values up to 1500 give an 802.3 payload **length**, followed by an 8-byte LLC/SNAP header carrying the protocol type (1501 to 1535 are unspecified).',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'minimum',
          title: t(
            'Trama mínima de 64 bytes',
            'Trama mínima de 64 bytes',
            'Minimum 64-byte frame',
          ),
          body: (
            <>
              <P>
                {t(
                  "En semidúplex amb CSMA/CD, l'emissor vigila el cable mentre transmet. Si la trama acaba abans que retorni el senyal de col·lisió des de l'extrem remot, l'emissor no detecta la col·lisió. Per tant, tota trama ha de durar com a mínim un temps complet d'anada i tornada de propagació:",
                  'En semidúplex con CSMA/CD, el emisor vigila el cable mientras transmite. Si la trama termina antes de que regrese la señal de colisión desde el extremo remoto, el emisor no detecta la colisión. Por tanto, toda trama debe durar al menos un tiempo completo de propagación de ida y vuelta:',
                  'Under half-duplex CSMA/CD, a transmitter monitors the cable while sending. If its frame finishes before a collision signal returns from the far end, the sender misses the collision. Every frame must therefore last at least one full round-trip propagation time:',
                )}
              </P>
              <Eq>{tex`L_{\min} = R\cdot 2\,t_{\text{prop}}`}</Eq>
              <CollisionFigure />
              <P>
                {t(
                  "Multiplicar per deu la velocitat de l'enllaç divideix per deu l'abast màxim del cable per a la mateixa mida mínima de trama. Els enllaços commutats moderns en dúplex complet eliminen completament les col·lisions perquè els camins de transmissió i recepció són separats; el mínim de 64 bytes es manté per compatibilitat.",
                  'Multiplicar por diez la velocidad del enlace divide por diez el alcance máximo del cable para el mismo tamaño mínimo de trama. Los enlaces conmutados modernos en dúplex completo eliminan por completo las colisiones porque los caminos de transmisión y recepción son independientes; el mínimo de 64 bytes se mantiene por compatibilidad.',
                  'Multiplying link speed by ten cuts maximum cable reach by ten for the same minimum frame size. Modern full-duplex switched links eliminate collisions entirely because transmit and receive paths are separate; the 64-byte minimum remains for backwards compatibility.',
                )}
              </P>
              <P>
                {t(
                  'Després de la col·lisió consecutiva número $n$, una estació espera un nombre enter aleatori de temps de ranura de 512 bits entre $0$ i $2^k - 1$, on $k = \\min(n, 10)$, i desisteix al cap de 16 intents. Com que la guanyadora reinicia la seva finestra mentre la perdedora la duplica, la guanyadora tendeix a encadenar trames seguides (**efecte de captura**).',
                  'Tras la colisión consecutiva número $n$, una estación espera un número entero aleatorio de tiempos de ranura de 512 bits entre $0$ y $2^k - 1$, donde $k = \\min(n, 10)$, y desiste tras 16 intentos. Como la ganadora reinicia su ventana mientras la perdedora la duplica, la ganadora tiende a encadenar tramas seguidas (**efecto de captura**).',
                  'After the $n$th consecutive collision, a station waits a random integer number of 512-bit slot times from $0$ to $2^k - 1$, where $k = \\min(n, 10)$, giving up after 16 attempts. Because the winner resets its window while the loser doubles it, the winner tends to keep winning consecutive frames (the **capture effect**).',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'tree',
          title: t(
            "Spanning tree i agregació d'enllaços",
            'Spanning tree y agregación de enlaces',
            'Spanning tree and link aggregation',
          ),
          body: (
            <>
              <P>
                {t(
                  'Els enllaços redundants protegeixen contra fallades de cable, però les trames Ethernet no tenen límit de salts, així que qualsevol bucle físic deixa les trames de difusió (broadcast) circulant indefinidament. El protocol spanning tree (STP) bloqueja certs ports per formar un arbre sense bucles i els desbloqueja automàticament si falla un enllaç actiu.',
                  'Los enlaces redundantes protegen frente a fallos de cable, pero las tramas Ethernet carecen de límite de saltos, así que cualquier bucle físico deja las tramas de difusión (broadcast) circulando indefinidamente. El protocolo spanning tree (STP) bloquea ciertos puertos para formar un árbol sin bucles y los desbloquea automáticamente si falla un enlace activo.',
                  'Redundant links protect against cable failures, yet Ethernet frames have no hop limit, so any physical loop lets broadcasts circulate indefinitely. Spanning Tree Protocol (STP) blocks selected ports to form a loop-free tree and unblocks them automatically if an active link fails.',
                )}
              </P>
              <TreeFigure />
              <List
                items={[
                  t(
                    "El commutador amb l'identificador de pont més baix es converteix en el **pont arrel**.",
                    'El conmutador con el identificador de puente más bajo se convierte en el **puente raíz**.',
                    'The switch with the lowest bridge ID becomes the **root bridge**.',
                  ),
                  t(
                    "Cada commutador que no és l'arrel tria un **port arrel** (R) amb el cost de camí més baix fins a l'arrel.",
                    'Cada conmutador que no es la raíz elige un **puerto raíz** (R) con el coste de camino más bajo hasta la raíz.',
                    'Every non-root switch selects one **root port** (R) with the lowest path cost to the root.',
                  ),
                  t(
                    "Cada enllaç actiu tria un **port designat** (D) al commutador més proper a l'arrel.",
                    'Cada enlace activo elige un **puerto designado** (D) en el conmutador más cercano a la raíz.',
                    'Every active link selects one **designated port** (D) at the switch closer to the root.',
                  ),
                  t(
                    "Tots els ports restants passen a l'estat de **port bloquejat**, on descarten trames de dades però continuen rebent BPDUs.",
                    'Todos los puertos restantes pasan al estado de **puerto bloqueado**, donde descartan tramas de datos pero siguen recibiendo BPDUs.',
                    'All remaining ports enter the **blocked** state, dropping data frames while still receiving BPDUs.',
                  ),
                ]}
              />
              <P>
                {t(
                  'STP optimitza els camins cap al pont arrel en lloc dels camins entre parells arbitraris, de manera que els commutadors adjacents 3 i 4 poden acabar intercanviant trànsit a través del commutador 1.',
                  'STP optimiza los caminos hacia el puente raíz en lugar de los caminos entre pares arbitrarios, de modo que los conmutadores adyacentes 3 y 4 pueden acabar intercambiando tráfico a través del conmutador 1.',
                  'STP optimises paths to the root bridge rather than between arbitrary pairs, so adjacent switches 3 and 4 may still exchange traffic via switch 1.',
                )}
              </P>
              <P>
                {t(
                  "Dos cables paral·lels entre commutadors també formen un bucle, de manera que STP en bloqueja un. L'**agregació d'enllaços (LACP)** agrupa cables paral·lels en un sol enllaç lògic perquè tots dos transportin trànsit i resisteixin la fallada d'un cable. Una funció de resum (hash) manté totes les trames d'una mateixa conversa pel mateix cable per preservar l'ordre de les trames.",
                  'Dos cables paralelos entre conmutadores también forman un bucle, por lo que STP bloquea uno. La **agregación de enlaces (LACP)** agrupa cables paralelos en un solo enlace lógico para que ambos transporten tráfico y resistan el fallo de un cable. Una función hash mantiene todas las tramas de una misma conversación por el mismo cable para preservar el orden de las tramas.',
                  'Two parallel cables between switches also form a loop, so STP blocks one. **Link aggregation** (LACP) bundles parallel cables into one logical link so both carry traffic and survive a single cable failure. Hashing keeps all frames of a given conversation on one cable to preserve frame order.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'vlan',
          title: t('VLAN', 'VLAN', 'VLANs'),
          body: (
            <>
              <P>
                {t(
                  "Una VLAN defineix un domini de difusió lògic mitjançant la configuració del commutador en lloc del cablejat físic. Els ports d'accés cap als equips finals transporten trames sense etiqueta d'una sola VLAN; els enllaços troncals (trunks) entre commutadors transporten diverses VLAN inserint una **etiqueta** 802.1Q de 4 bytes que identifica la VLAN de cada trama.",
                  'Una VLAN define un dominio de difusión lógico mediante la configuración del conmutador en lugar del cableado físico. Los puertos de acceso hacia los equipos finales transportan tramas sin etiqueta de una sola VLAN; los enlaces troncales (trunks) entre conmutadores transportan varias VLAN insertando una **etiqueta** 802.1Q de 4 bytes que identifica la VLAN de cada trama.',
                  "A VLAN defines a logical broadcast domain by switch configuration rather than physical wiring. Access ports towards end hosts carry untagged frames for a single VLAN; trunk links between switches carry multiple VLANs by inserting a 4-byte 802.1Q **tag** identifying each frame's VLAN.",
                )}
              </P>
              <VlanFigure />
              <P>
                {t(
                  'Les VLAN separades corresponen a subxarxes IP separades. El trànsit entre dues VLAN ha de passar per un encaminador (router) o un commutador de capa 3, encara que tots dos equips estiguin connectats al mateix commutador físic.',
                  'Las VLAN separadas corresponden a subredes IP separadas. El tráfico entre dos VLAN debe pasar por un encaminador (router) o un conmutador de capa 3, aunque ambos equipos estén conectados al mismo conmutador físico.',
                  'Separate VLANs map to separate IP subnets. Traffic between two VLANs must pass through a router or layer-3 switch, even when both hosts plug into the same physical switch.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'arp',
          title: t('ARP', 'ARP', 'ARP'),
          body: (
            <>
              <P>
                {t(
                  "Enviar un paquet IP sobre Ethernet requereix una adreça MAC de destinació. ARP envia una consulta per difusió (broadcast) a la subxarxa local, i l'equip corresponent respon amb la seva adreça MAC.",
                  'Enviar un paquete IP sobre Ethernet requiere una dirección MAC de destino. ARP envía una consulta por difusión (broadcast) en la subred local, y el equipo correspondiente responde con su dirección MAC.',
                  'Sending an IP packet over Ethernet requires a destination MAC address. ARP broadcasts a query on the local subnet, and the matching host replies with its MAC address.',
                )}
              </P>
              <ArpFigure />
              <P>
                {t(
                  "La màscara de subxarxa determina quina adreça IP consulta ARP. Si la destinació pertany a la subxarxa local, ARP resol directament l'equip de destinació. Altrament, ARP resol l'adreça MAC de la passarel·la per defecte mantenint intacta la capçalera IP.",
                  'La máscara de subred determina qué dirección IP consulta ARP. Si el destino pertenece a la subred local, ARP resuelve directamente el equipo de destino. De lo contrario, ARP resuelve la dirección MAC de la puerta de enlace predeterminada manteniendo intacta la cabecera IP.',
                  "The subnet mask determines which IP address ARP queries. If the destination lies in the local subnet, ARP resolves the destination host directly. Otherwise ARP resolves the default gateway's MAC address while leaving the IP header unchanged.",
                )}
              </P>
            </>
          ),
        },
        {
          id: 'by-heart',
          title: t("Abans de l'examen", 'Antes del examen', 'Before the exam'),
          body: (
            <>
              <Table
                caption={t(
                  "Estàndards d'alimentació per Ethernet (PoE)",
                  'Estándares de alimentación por Ethernet (PoE)',
                  'Power over Ethernet standards',
                )}
                head={[
                  t('Estàndard', 'Estándar', 'Standard'),
                  t('Al commutador', 'En el conmutador', 'At the switch'),
                  t(
                    'Al dispositiu alimentat',
                    'En el dispositivo alimentado',
                    'At the powered device',
                  ),
                ]}
                rows={[
                  ['802.3af', '15.4 W', '12.95 W'],
                  ['802.3at', '30 W', '25.5 W'],
                  [
                    '802.3bt',
                    t('60 o 90 W', '60 o 90 W', '60 or 90 W'),
                    t('51 o 71 W', '51 o 71 W', '51 or 71 W'),
                  ],
                ]}
              />
              <ByHeart
                items={[
                  t(
                    'La càrrega útil Ethernet va de 46 a 1500 bytes; la trama completa va de 64 a 1518 bytes (1522 bytes amb etiqueta 802.1Q).',
                    'La carga útil Ethernet va de 46 a 1500 bytes; la trama completa va de 64 a 1518 bytes (1522 bytes con etiqueta 802.1Q).',
                    'Ethernet payload spans 46 to 1500 bytes; full frame spans 64 to 1518 bytes (1522 bytes with an 802.1Q tag).',
                  ),
                  t(
                    "PAUSE (802.3x) atura tot l'enllaç; el control de flux per prioritat (802.1Qbb) pausa una sola classe de trànsit.",
                    'PAUSE (802.3x) detiene todo el enlace; el control de flujo por prioridad (802.1Qbb) pausa una sola clase de tráfico.',
                    'PAUSE (802.3x) halts the entire link; Priority Flow Control (802.1Qbb) pauses one traffic class.',
                  ),
                  t(
                    'La fibra òptica no transporta energia elèctrica; els dispositius remots per fibra necessiten alimentació local o un conversor de medi PoE.',
                    'La fibra óptica no transporta energía eléctrica; los dispositivos remotos por fibra necesitan alimentación local o un conversor de medio PoE.',
                    'Optical fibre carries zero electrical power; remote devices over fibre need local power or a PoE media converter.',
                  ),
                  t(
                    "L'autonegociació tria la velocitat i el mode dúplex comuns més alts. Si un extrem la desactiva, l'altre detecta la velocitat i recula a semidúplex (provocant un desajust de dúplex).",
                    'La autonegociación elige la velocidad y el modo dúplex comunes más altos. Si un extremo la desactiva, el otro detecta la velocidad y pasa a semidúplex (provocando un desajuste de dúplex).',
                    'Autonegotiation picks the highest shared speed and duplex mode. If one end disables it, the other detects speed and falls back to half duplex (causing a duplex mismatch).',
                  ),
                  t(
                    "Veure la mateixa MAC d'origen saltant ràpidament entre dos ports indica un bucle de capa 2.",
                    'Ver la misma MAC de origen saltando rápidamente entre dos puertos indica un bucle de capa 2.',
                    'Seeing the same source MAC flap rapidly across two ports indicates a layer-2 loop.',
                  ),
                ]}
              />
            </>
          ),
        },
      ]}
    />
  )
}
