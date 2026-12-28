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
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

export function IpPage() {
  const { t } = useLocale()
  return (
    <Lesson
      path="/ip"
      lead={t(
        "Una adreça IP codifica alhora un prefix de xarxa i un host dins seu. Els encaminadors reenvien els paquets mitjançant la coincidència del prefix més llarg, cosa que manté compactes les taules d'encaminament a tot Internet.",
        'Una dirección IP codifica a la vez un prefijo de red y un host dentro de ella. Los encaminadores reenvían los paquetes mediante la coincidencia del prefijo más largo, lo que mantiene compactas las tablas de encaminamiento en todo Internet.',
        'An IP address encodes both a network prefix and a host inside it. Routers forward packets by matching the longest prefix, keeping routing tables compact across the Internet.',
      )}
      sections={[
        {
          id: 'subnets',
          title: t(
            'Prefixos CIDR i subxarxes',
            'Prefijos CIDR y subredes',
            'CIDR prefixes and subnets',
          ),
          body: (
            <>
              <P>
                {t(
                  "La longitud de prefix `/n` indica quants bits inicials identifiquen la xarxa; els $32 - n$ bits restants identifiquen els hosts. Tots els bits de host a 0 donen l'adreça de xarxa i tots a 1 donen l'adreça de difusió (broadcast); cap de les dues es pot assignar a un host:",
                  'La longitud de prefijo `/n` indica cuántos bits iniciales identifican la red; los $32 - n$ bits restantes identifican los hosts. Todos los bits de host a 0 dan la dirección de red y todos a 1 dan la dirección de difusión (broadcast); ninguna de las dos puede asignarse a un host:',
                  'The prefix length `/n` specifies how many leading bits identify the network; the remaining $32 - n$ bits identify hosts. All host bits set to 0 give the network address and all host bits set to 1 give the broadcast address; neither can be assigned to a host:',
                )}
              </P>
              <Eq>{tex`\text{hosts} = 2^{32-n} - 2`}</Eq>
              <SubnetFigure />
              <P>
                {t(
                  "Per calcular una subxarxa a mà, troba l'octet que conté la frontera del prefix. La mida de bloc és 256 menys el valor de la màscara en aquell octet. Per a un `/26`, l'últim octet de la màscara és 192, així que els blocs avancen de $256 - 192 = 64$ en 64: l'adreça `.77` cau dins del bloc de `.64` a `.127`.",
                  'Para calcular una subred a mano, encuentra el octeto que contiene la frontera del prefijo. Su tamaño de bloque es 256 menos el valor de la máscara en ese octeto. Para un `/26`, el último octeto de la máscara es 192, así que los bloques avanzan de $256 - 192 = 64$ en 64: la dirección `.77` cae dentro del bloque de `.64` a `.127`.',
                  'To compute a subnet by hand, find the octet containing the prefix boundary. Its block size equals 256 minus the mask value in that octet. For a `/26`, the last octet of the mask is 192, so blocks step by $256 - 192 = 64$: address `.77` falls inside the block `.64` to `.127`.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'plan',
          title: t(
            'Assignació de blocs VLSM',
            'Asignación de bloques VLSM',
            'VLSM block allocation',
          ),
          body: (
            <>
              <P>
                {t(
                  'Cada mida de subxarxa és una potència de dos i ha de començar en un múltiple de la seva pròpia mida. Assigna primer la subxarxa més gran i continua en ordre decreixent perquè cada bloc següent quedi alineat automàticament i sense buits.',
                  'Cada tamaño de subred es una potencia de dos y debe empezar en un múltiplo de su propio tamaño. Asigna primero la subred más grande y sigue en orden decreciente para que cada bloque siguiente quede alineado automáticamente y sin huecos.',
                  'Every subnet size is a power of two and must start at a multiple of its own size. Allocate the largest subnet first, then work downward so every subsequent block aligns automatically without gaps.',
                )}
              </P>
              <PlanFigure />
            </>
          ),
        },
        {
          id: 'routes',
          title: t(
            'Reenviament pel prefix més llarg',
            'Reenvío por el prefijo más largo',
            'Longest-prefix forwarding',
          ),
          body: (
            <>
              <P>
                {t(
                  "Per a cada paquet, un encaminador cerca totes les entrades de ruta el prefix de les quals cobreix la destinació i selecciona el prefix coincident **més llarg**, independentment de l'ordre a la taula. La ruta per defecte `0.0.0.0/0` té longitud 0, de manera que coincideix amb qualsevol destinació quan no hi ha cap prefix més específic que coincideixi.",
                  'Para cada paquete, un encaminador busca todas las entradas de ruta cuyo prefijo cubre el destino y selecciona el prefijo coincidente **más largo**, con independencia del orden en la tabla. La ruta por defecto `0.0.0.0/0` tiene longitud 0, de modo que coincide con cualquier destino cuando no hay ningún prefijo más específico que coincida.',
                  'For each packet, a router finds every route entry whose prefix covers the destination and selects the **longest** matching prefix regardless of table order. The default route `0.0.0.0/0` has length 0, so it matches any destination when no more specific prefix applies.',
                )}
              </P>
              <Predict
                question={t(
                  "Una taula d'encaminament conté 172.16.0.0/16 via .2 i 172.16.8.0/24 via .3. Cap on va un paquet per a 172.16.9.1?",
                  'Una tabla de encaminamiento contiene 172.16.0.0/16 vía .2 y 172.16.8.0/24 vía .3. ¿Hacia dónde va un paquete para 172.16.9.1?',
                  'A routing table contains 172.16.0.0/16 via .2 and 172.16.8.0/24 via .3. Where does a packet for 172.16.9.1 go?',
                )}
                options={[
                  t('Cap a .2', 'Hacia .2', 'To .2'),
                  t('Cap a .3', 'Hacia .3', 'To .3'),
                  t(
                    'Alternant entre tots dos',
                    'Alternando entre ambos',
                    'Alternating between both',
                  ),
                ]}
                answer={0}
                why={t(
                  'Només 172.16.0.0/16 cobreix 172.16.9.1; la /24 acaba a 172.16.8.255.',
                  'Solo 172.16.0.0/16 cubre 172.16.9.1; la /24 termina en 172.16.8.255.',
                  'Only 172.16.0.0/16 covers 172.16.9.1; the /24 ends at 172.16.8.255.',
                )}
              />
              <RouteFigure />
              <Table
                caption={t(
                  "Ordres habituals d'encaminament a Linux",
                  'Órdenes habituales de encaminamiento en Linux',
                  'Common Linux routing commands',
                )}
                head={[
                  t('Ordre', 'Orden', 'Command'),
                  t('Efecte', 'Efecto', 'Effect'),
                ]}
                rows={[
                  [
                    '`ip route`',
                    t(
                      "Mostra la taula d'encaminament",
                      'Muestra la tabla de encaminamiento',
                      'Lists the forwarding table',
                    ),
                  ],
                  [
                    '`ip route get 8.8.8.8`',
                    t(
                      'Mostra la ruta seleccionada i la interfície de sortida',
                      'Muestra la ruta seleccionada y la interfaz de salida',
                      'Shows the selected route and egress interface',
                    ),
                  ],
                  [
                    '`ip route add 192.168.50.0/24 via 10.0.0.5`',
                    t(
                      "Afegeix una ruta estàtica a través d'un encaminador veí",
                      'Añade una ruta estática a través de un encaminador vecino',
                      'Adds a static route via a neighbouring router',
                    ),
                  ],
                  [
                    '`ip route add default via 10.0.0.1`',
                    t(
                      'Estableix la passarel·la per defecte',
                      'Establece la puerta de enlace por defecto',
                      'Sets the default gateway',
                    ),
                  ],
                  [
                    '`sysctl -w net.ipv4.ip_forward=1`',
                    t(
                      'Activa el reenviament de paquets IPv4 entre interfícies',
                      'Activa el reenvío de paquetes IPv4 entre interfaces',
                      'Enables IPv4 packet forwarding between interfaces',
                    ),
                  ],
                ]}
              />
              <P>
                {t(
                  "El salt següent ha de pertànyer a una subxarxa connectada directament, o bé Linux rebutja l'ordre. Instal·lar una ruta mai comprova si el salt següent és accessible; si no respon a ARP, la ruta continua instal·lada mentre els paquets no s'arriben a lliurar.",
                  'El siguiente salto debe pertenecer a una subred conectada directamente, o Linux rechaza la orden. Instalar una ruta nunca comprueba si el siguiente salto es alcanzable; si no responde a ARP, la ruta permanece instalada mientras los paquetes no llegan a entregarse.',
                  'The next hop must belong to a directly connected subnet, or Linux rejects the command. Installing a route never verifies that the next hop is reachable; if it fails to answer ARP, the route stays installed while packets fail to deliver.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'nat',
          title: t(
            'NAT i rutes de retorn',
            'NAT y rutas de retorno',
            'NAT and return routes',
          ),
          body: (
            <>
              <P>
                {t(
                  "Activar `ip_forward` converteix un host en un encaminador. Quan el primer ping que el travessa expira, la causa habitual és l'encaminament asimètric: la petició arriba al servidor, però el servidor no té ruta de tornada cap a la subxarxa del client.",
                  'Activar `ip_forward` convierte un host en un encaminador. Cuando el primer ping que lo atraviesa agota el tiempo de espera, la causa habitual es el encaminamiento asimétrico: la petición llega al servidor, pero el servidor no tiene ruta de vuelta hacia la subred del cliente.',
                  "Enabling `ip_forward` turns a host into a router. When the first ping across it times out, the usual cause is asymmetric routing: the request reaches the server, while the server has no route back to the client's subnet.",
                )}
              </P>
              <NatFigure />
              <P>
                {t(
                  "Afegir una ruta de retorn al servidor resol l'encaminament directament. La traducció d'adreces (NAT) d'origen evita la manca de rutes de retorn reescrivint l'adreça origen amb la IP exterior de la passarel·la, fet que també impedeix que hosts externs iniciïn connexions cap endins sense una regla explícita de reenviament de ports.",
                  'Añadir una ruta de retorno en el servidor resuelve el encaminamiento directamente. La traducción de direcciones (NAT) de origen sortea la falta de rutas de retorno reescribiendo la dirección origen con la IP exterior de la puerta de enlace, lo que también impide que hosts externos inicien conexiones hacia el interior sin una regla explícita de reenvío de puertos.',
                  "Adding a return route on the server solves routing directly. Source NAT works around missing return routes by rewriting the source address to the gateway's outside IP, which also prevents external hosts from initiating connections inward without an explicit port-forwarding rule.",
                )}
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
                {t(
                  "Les trames de difusió s'aturen a les fronteres dels encaminadors. Quan el servidor DHCP es troba en una altra subxarxa, un **relay DHCP** a l'encaminador reenvia les peticions en unicast i registra la subxarxa del client. Una adreça d'enllaç local `169.254.x.x` indica que el host no ha rebut cap resposta DHCP.",
                  'Las difusiones se detienen en las fronteras de los encaminadores. Cuando el servidor DHCP está en otra subred, un **relay DHCP** en el encaminador reenvía las peticiones en unicast y registra la subred del cliente. Una dirección de enlace local `169.254.x.x` indica que el host no ha recibido ninguna respuesta DHCP.',
                  "Broadcasts stop at router boundaries. When the DHCP server sits in another subnet, a **DHCP relay** on the router forwards requests as unicast and records the client's subnet. A `169.254.x.x` link-local address indicates that the host received zero DHCP responses.",
                )}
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
                caption={t(
                  'Tipus de registres DNS habituals',
                  'Tipos de registros DNS habituales',
                  'Common DNS record types',
                )}
                head={[
                  t('Registre', 'Registro', 'Record'),
                  t('Apunta a', 'Apunta a', 'Maps to'),
                ]}
                rows={[
                  [
                    'A',
                    t(
                      "Adreça IPv4 d'un nom de host",
                      'Dirección IPv4 de un nombre de host',
                      'IPv4 address of a hostname',
                    ),
                  ],
                  [
                    'AAAA',
                    t(
                      "Adreça IPv6 d'un nom de host",
                      'Dirección IPv6 de un nombre de host',
                      'IPv6 address of a hostname',
                    ),
                  ],
                  [
                    'CNAME',
                    t(
                      'Àlies que apunta a un altre nom de host',
                      'Alias que apunta a otro nombre de host',
                      'Alias pointing to another hostname',
                    ),
                  ],
                  [
                    'MX',
                    t(
                      "Servidor de correu d'un domini",
                      'Servidor de correo de un dominio',
                      'Mail exchanger for a domain',
                    ),
                  ],
                  [
                    'NS',
                    t(
                      "Servidors de noms autoritatius d'un domini",
                      'Servidores de nombres autoritativos de un dominio',
                      'Authoritative name servers for a domain',
                    ),
                  ],
                  [
                    'PTR',
                    t(
                      "Nom de host d'una adreça IP (DNS invers)",
                      'Nombre de host de una dirección IP (DNS inverso)',
                      'Hostname for an IP address (reverse DNS)',
                    ),
                  ],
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
                {t(
                  "Les adreces IPv6 tenen 128 bits escrits en vuit grups hexadecimals de 16 bits. Elimina els zeros a l'esquerra de cada grup i comprimeix la seqüència més llarga de grups consecutius de zeros a `::` com a màxim una vegada (en cas d'empat, comprimeix la primera). Les subxarxes LAN són gairebé sempre `/64`, cosa que deixa 64 bits per a l'identificador d'interfície.",
                  'Las direcciones IPv6 tienen 128 bits escritos en ocho grupos hexadecimales de 16 bits. Elimina los ceros a la izquierda de cada grupo y comprime la secuencia más larga de grupos consecutivos de ceros a `::` como máximo una vez (en caso de empate, comprime la primera). Las subredes LAN son casi siempre `/64`, lo que deja 64 bits para el identificador de interfaz.',
                  'IPv6 addresses are 128 bits written as eight 16-bit hexadecimal groups. Drop leading zeros in each group and compress the longest run of consecutive zero groups to `::` at most once (if two runs tie, compress the first). LAN subnets are almost always `/64`, leaving 64 bits for the interface identifier.',
                )}
              </P>
              <V6Figure />
              <List
                items={[
                  t(
                    "Cada interfície té automàticament una adreça **d'enllaç local** a `fe80::/10`, vàlida només al seu enllaç local.",
                    'Cada interfaz tiene automáticamente una dirección **de enlace local** en `fe80::/10`, válida solo en su enlace local.',
                    'Every interface automatically has a **link-local** address in `fe80::/10`, valid only on its local link.',
                  ),
                  t(
                    'IPv6 elimina la difusió (broadcast); **Neighbour Discovery** (ICMPv6 multicast) substitueix ARP.',
                    'IPv6 elimina la difusión (broadcast); **Neighbour Discovery** (ICMPv6 multicast) sustituye a ARP.',
                    'IPv6 removes broadcast; **Neighbour Discovery** (multicast ICMPv6) replaces ARP.',
                  ),
                  t(
                    'Els encaminadors anuncien prefixos perquè els hosts autoconfigurin adreces mitjançant **SLAAC**; DHCPv6 és opcional.',
                    'Los encaminadores anuncian prefijos para que los hosts autoconfiguren direcciones mediante **SLAAC**; DHCPv6 es opcional.',
                    'Routers advertise prefixes so hosts can self-configure addresses via **SLAAC**; DHCPv6 is optional.',
                  ),
                  t(
                    'Els encaminadors intermedis mai fragmenten paquets; el remitent executa Path MTU Discovery.',
                    'Los encaminadores intermedios nunca fragmentan paquetes; el emisor ejecuta Path MTU Discovery.',
                    'Intermediate routers never fragment packets; the sender runs Path MTU Discovery.',
                  ),
                  t(
                    'La capçalera IPv6 té una mida fixa de 40 bytes sense suma de comprovació de capçalera, i Hop Limit substitueix TTL.',
                    'La cabecera IPv6 tiene un tamaño fijo de 40 bytes sin suma de comprobación de cabecera, y Hop Limit sustituye a TTL.',
                    'The IPv6 header is a fixed 40 bytes with zero header checksum, and Hop Limit replaces TTL.',
                  ),
                ]}
              />
            </>
          ),
        },
        {
          id: 'by-heart',
          title: t(
            'Abans del laboratori',
            'Antes del laboratorio',
            'Before the lab',
          ),
          body: (
            <ByHeart
              items={[
                t(
                  'Rangs IPv4 privats: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.',
                  'Rangos IPv4 privados: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.',
                  'Private IPv4 ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.',
                ),
                t(
                  'DHCP fa servir els ports UDP 67 (servidor) i 68 (client). DNS fa servir el port 53.',
                  'DHCP usa los puertos UDP 67 (servidor) y 68 (cliente). DNS usa el puerto 53.',
                  'DHCP uses UDP port 67 (server) and 68 (client). DNS uses port 53.',
                ),
                t(
                  "La connectivitat extrem a extrem a través d'encaminadors requereix rutes en **tots dos** sentits.",
                  'La conectividad extremo a extremo a través de encaminadores requiere rutas en **ambos** sentidos.',
                  'End-to-end connectivity across routers requires routes in **both** directions.',
                ),
                t(
                  'Cada encaminador decrementa el TTL en 1. `traceroute` envia sondes amb TTL 1, 2, 3 i recull respostes ICMP Time Exceeded.',
                  'Cada encaminador decrementa el TTL en 1. `traceroute` envía sondas con TTL 1, 2, 3 y recoge respuestas ICMP Time Exceeded.',
                  'Each router decrements TTL by 1. `traceroute` sends probes with TTL 1, 2, 3 and collects ICMP Time Exceeded replies.',
                ),
              ]}
            />
          ),
        },
      ]}
    />
  )
}
