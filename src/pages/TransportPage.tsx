import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table } from '@/components/blocks.tsx'
import {
  AckFigure,
  CwndFigure,
  WindowTimeFigure,
} from '@/figures/transport.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

export function TransportPage() {
  const { t } = useLocale()
  return (
    <Lesson
      path="/transport"
      lead={t(
        'IP ofereix lliurament de paquets al millor esforç. UDP hi afegeix multiplexatge per ports amb una sobrecàrrega mínima, mentre que TCP construeix un flux ordenat i fiable de bytes amb finestra lliscant, ACK acumulatius, control de flux i control de congestió.',
        'IP ofrece entrega de paquetes al mejor esfuerzo. UDP añade multiplexación por puertos con una sobrecarga mínima, mientras que TCP construye un flujo ordenado y fiable de bytes con ventana deslizante, ACK acumulativos, control de flujo y control de congestión.',
        'IP provides best-effort packet delivery. UDP adds port multiplexing with minimal overhead, while TCP builds an ordered, reliable byte stream with sliding windows, cumulative ACKs, flow control, and congestion control.',
      )}
      sections={[
        {
          id: 'two',
          title: t('UDP enfront de TCP', 'UDP frente a TCP', 'UDP vs TCP'),
          body: (
            <>
              <Table
                caption={t(
                  'Comparació de la capa de transport',
                  'Comparación de la capa de transporte',
                  'Transport layer comparison',
                )}
                head={[
                  t('Característica', 'Característica', 'Feature'),
                  'UDP',
                  'TCP',
                ]}
                rows={[
                  [
                    t('Mida de capçalera', 'Tamaño de cabecera', 'Header size'),
                    '8 bytes',
                    t(
                      '20 bytes com a mínim',
                      '20 bytes como mínimo',
                      '20 bytes minimum',
                    ),
                  ],
                  [
                    t(
                      'Establiment de connexió',
                      'Establecimiento de conexión',
                      'Connection setup',
                    ),
                    t('Cap', 'Ninguno', 'None'),
                    t(
                      'Establiment en tres passos',
                      'Establecimiento en tres pasos',
                      'Three-way handshake',
                    ),
                  ],
                  [
                    t('Dades perdudes', 'Datos perdidos', 'Lost data'),
                    t('Descartades', 'Descartados', 'Dropped'),
                    t('Retransmeses', 'Retransmitidos', 'Retransmitted'),
                  ],
                  [
                    t('Ordre', 'Orden', 'Ordering'),
                    t("Ordre d'arribada", 'Orden de llegada', 'Arrival order'),
                    t(
                      'Ordre original de bytes',
                      'Orden original de bytes',
                      'Original byte order',
                    ),
                  ],
                  [
                    t('Abstracció', 'Abstracción', 'Abstraction'),
                    t(
                      'Datagrames discrets',
                      'Datagramas discretos',
                      'Discrete datagrams',
                    ),
                    t('Flux de bytes', 'Flujo de bytes', 'Byte stream'),
                  ],
                  [
                    t(
                      'Control de congestió',
                      'Control de congestión',
                      'Congestion control',
                    ),
                    'No',
                    t('Sí', 'Sí', 'Yes'),
                  ],
                  [
                    t('Usos habituals', 'Usos habituales', 'Typical uses'),
                    t('DNS, DHCP, veu', 'DNS, DHCP, voz', 'DNS, DHCP, voice'),
                    t(
                      'Web, transferència de fitxers, correu',
                      'Web, transferencia de ficheros, correo',
                      'Web, file transfer, mail',
                    ),
                  ],
                ]}
              />
              <Predict
                question={t(
                  'Un enllaç de 10 Mbit/s porta una descàrrega TCP saturada quan comença un flux UDP a velocitat constant de 8 Mbit/s. Quin cabal efectiu obté TCP?',
                  'Un enlace de 10 Mbit/s lleva una descarga TCP saturada cuando empieza un flujo UDP a velocidad constante de 8 Mbit/s. ¿Qué caudal efectivo obtiene TCP?',
                  'A 10 Mbit/s link carries a saturated TCP download when an 8 Mbit/s constant-rate UDP stream starts. What throughput does TCP get?',
                )}
                options={[
                  '5 Mbit/s',
                  t('Uns 2 Mbit/s', 'Unos 2 Mbit/s', 'About 2 Mbit/s'),
                  '10 Mbit/s',
                ]}
                answer={1}
                why={t(
                  'UDP continua transmetent a 8 Mbit/s sense reduir la taxa. TCP interpreta les pèrdues de paquets com a congestió i redueix la seva finestra fins a ocupar els ~2 Mbit/s restants.',
                  'UDP sigue transmitiendo a 8 Mbit/s sin reducir su tasa. TCP interpreta las pérdidas de paquetes como congestión y reduce su ventana hasta ocupar los ~2 Mbit/s restantes.',
                  'UDP keeps transmitting at 8 Mbit/s without backing off. TCP interprets packet drops as congestion and shrinks its window until it fills the remaining ~2 Mbit/s.',
                )}
              />
            </>
          ),
        },
        {
          id: 'window',
          title: t(
            'Finestra lliscant i utilització',
            'Ventana deslizante y utilización',
            'Sliding window and utilisation',
          ),
          body: (
            <>
              <P>
                {t(
                  "Un emissor d'aturada i espera (stop-and-wait) transmet un segment i resta inactiu fins que torna el seu ACK. Permetre $W$ segments sense confirmar en vol manté l'enllaç ocupat durant el retard de propagació:",
                  'Un emisor de parada y espera (stop-and-wait) transmite un segmento y permanece inactivo hasta que regresa su ACK. Permitir $W$ segmentos sin confirmar en vuelo mantiene el enlace ocupado durante el retardo de propagación:',
                  'A stop-and-wait sender transmits one segment and stays idle until its ACK returns. Allowing $W$ unacknowledged segments in flight keeps the link busy during propagation delay:',
                )}
              </P>
              <Eq>
                {tex`U = \min\!\left(1,\ \frac{W\cdot T_{\text{seg}}}{\text{RTT} + T_{\text{seg}}}\right)`}
              </Eq>
              <P>
                {t(
                  tex`Aquí RTT és el retard de propagació d'anada i tornada, i $T_{\text{seg}}$ és el temps de transmissió d'un segment.`,
                  tex`Aquí RTT es el retardo de propagación de ida y vuelta, y $T_{\text{seg}}$ es el tiempo de transmisión de un segmento.`,
                  tex`Here RTT is the two-way propagation delay, and $T_{\text{seg}}$ is the serialisation time of one segment.`,
                )}
              </P>
              <WindowTimeFigure />
              <P>
                {t(
                  tex`L'enllaç arriba al 100% d'utilització quan $W \cdot T_{\text{seg}} \ge \text{RTT} + T_{\text{seg}}$, és a dir, quan l'emissor transmet sense pauses fins que arriba el primer ACK. A la figura, 10 ms de RTT més 1 ms per segment requereixen 11 segments.`,
                  tex`El enlace alcanza el 100% de utilización cuando $W \cdot T_{\text{seg}} \ge \text{RTT} + T_{\text{seg}}$, es decir, cuando el emisor transmite sin pausas hasta que llega el primer ACK. En la figura, 10 ms de RTT más 1 ms por segmento requieren 11 segmentos.`,
                  tex`The link reaches 100% utilisation once $W \cdot T_{\text{seg}} \ge \text{RTT} + T_{\text{seg}}$, meaning the sender keeps transmitting until the first ACK arrives back. In the figure, 10 ms RTT plus 1 ms per segment requires 11 segments.`,
                )}
              </P>
              <P>
                {t(
                  tex`Quan $T_{\text{seg}} \ll \text{RTT}$, la finestra que omple l'enllaç s'aproxima al producte amplada de banda per retard $R \cdot \text{RTT}$. Per sota d'aquesta finestra, el cabal efectiu queda limitat aproximadament a $W \cdot L_{\text{seg}} / \text{RTT}$ (en bit/s, amb $W$ en segments i $L_{\text{seg}}$ en bits).`,
                  tex`Cuando $T_{\text{seg}} \ll \text{RTT}$, la ventana que llena el enlace se aproxima al producto ancho de banda por retardo $R \cdot \text{RTT}$. Por debajo de esa ventana, el caudal efectivo queda limitado aproximadamente a $W \cdot L_{\text{seg}} / \text{RTT}$ (en bit/s, con $W$ en segmentos y $L_{\text{seg}}$ en bits).`,
                  tex`When $T_{\text{seg}} \ll \text{RTT}$, the filling window approaches the bandwidth-delay product $R \cdot \text{RTT}$. Below that window, throughput is capped at roughly $W \cdot L_{\text{seg}} / \text{RTT}$ (in bit/s, with $W$ in segments and $L_{\text{seg}}$ in bits).`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'acks',
          title: t(
            'ACK acumulatius i RTO',
            'ACK acumulativos y RTO',
            'Cumulative ACKs and RTO',
          ),
          body: (
            <>
              <P>
                {t(
                  'Els números de seqüència de TCP compten **bytes**. Cada ACK indica el proper byte esperat pel receptor i confirma de manera acumulativa tots els bytes anteriors. Si un ACK es perd, un ACK posterior el substitueix.',
                  'Los números de secuencia de TCP cuentan **bytes**. Cada ACK indica el siguiente byte esperado por el receptor y confirma de forma acumulativa todos los bytes anteriores. Si un ACK se pierde, un ACK posterior lo sustituye.',
                  'TCP sequence numbers count **bytes**. Every ACK carries the next byte expected by the receiver, cumulatively confirming all earlier bytes. If one ACK is lost, a later ACK supersedes it.',
                )}
              </P>
              <AckFigure />
              <P>
                {t(
                  "Rebre tres ACK duplicats indica un segment perdut i dispara immediatament la **retransmissió ràpida**. Si arriben menys de tres duplicats, l'emissor espera el venciment del temporitzador de retransmissió (RTO), actualitzat a partir de mostres mesurades del temps d'anada i tornada $R$:",
                  'Recibir tres ACK duplicados señala un segmento perdido y dispara de inmediato la **retransmisión rápida**. Si llegan menos de tres duplicados, el emisor espera la expiración del temporizador de retransmisión (RTO), actualizado a partir de muestras medidas del tiempo de ida y vuelta $R$:',
                  'Receiving three duplicate ACKs signals a missing segment and triggers **fast retransmit** immediately. If fewer than three duplicates arrive, the sender waits for its retransmission timer (RTO), updated from measured round-trip samples $R$:',
                )}
              </P>
              <Eq>
                {tex`\begin{aligned} \text{RTTVAR} &\leftarrow \tfrac{3}{4}\,\text{RTTVAR} + \tfrac{1}{4}\,|\text{SRTT} - R| \\ \text{SRTT} &\leftarrow \tfrac{7}{8}\,\text{SRTT} + \tfrac{1}{8}\,R \\ \text{RTO} &= \text{SRTT} + 4\,\text{RTTVAR} \end{aligned}`}
              </Eq>
              <P>
                {t(
                  "Actualitza primer RTTVAR fent servir l'SRTT anterior i després actualitza SRTT. Els segments retransmesos queden exclosos del mostreig de RTT perquè l'emissor no pot distingir si l'ACK correspon a la primera còpia o a la retransmissió (algorisme de Karn).",
                  'Actualiza primero RTTVAR usando el SRTT anterior y después actualiza SRTT. Los segmentos retransmitidos quedan excluidos del muestreo de RTT porque el emisor no puede distinguir si el ACK corresponde a la primera copia o a la retransmisión (algoritmo de Karn).',
                  "Update RTTVAR first using the previous SRTT, then update SRTT. Retransmitted segments are excluded from RTT sampling because the sender cannot tell whether the ACK matches the first copy or the retransmission (Karn's algorithm).",
                )}
              </P>
            </>
          ),
        },
        {
          id: 'control',
          title: t(
            'Control de flux i de congestió',
            'Control de flujo y de congestión',
            'Flow and congestion control',
          ),
          body: (
            <>
              <P>
                {t(
                  "Un emissor TCP obeeix dos límits de finestra i limita els bytes en vol al menor dels dos. El **control de flux** (`rwnd`) protegeix la memòria intermèdia del receptor i s'anuncia a la capçalera de cada ACK. El **control de congestió** (`cwnd`) protegeix els enllaços compartits de la xarxa sondejant la capacitat i frenant davant de pèrdues de paquets.",
                  'Un emisor TCP obedece dos límites de ventana y limita los bytes en vuelo al menor de ambos. El **control de flujo** (`rwnd`) protege el búfer del receptor y se anuncia en la cabecera de cada ACK. El **control de congestión** (`cwnd`) protege los enlaces compartidos de la red sondeando la capacidad y reduciendo la tasa ante pérdidas de paquetes.',
                  'A TCP sender obeys two window limits and caps bytes in flight at the smaller of the two. **Flow control** (`rwnd`) protects the receiver buffer, advertised in every ACK header. **Congestion control** (`cwnd`) protects shared network links by probing capacity and backing off on packet loss.',
                )}
              </P>
              <Eq>
                {t(
                  tex`\text{en vol} \le \min(\text{cwnd},\ \text{rwnd})`,
                  tex`\text{en vuelo} \le \min(\text{cwnd},\ \text{rwnd})`,
                  tex`\text{in flight} \le \min(\text{cwnd},\ \text{rwnd})`,
                )}
              </Eq>
              <CwndFigure />
              <List
                items={[
                  t(
                    '**Arrencada lenta:** `cwnd` es duplica cada RTT fins a assolir `ssthresh`.',
                    '**Arranque lento:** `cwnd` se duplica cada RTT hasta alcanzar `ssthresh`.',
                    '**Slow start:** `cwnd` doubles every RTT until it reaches `ssthresh`.',
                  ),
                  t(
                    '**Evitació de congestió:** `cwnd` augmenta en 1 MSS per RTT.',
                    '**Evitación de congestión:** `cwnd` aumenta en 1 MSS por RTT.',
                    '**Congestion avoidance:** `cwnd` increases by 1 MSS per RTT.',
                  ),
                  t(
                    '**Tres ACK duplicats:** `ssthresh` i `cwnd` cauen a la meitat de `cwnd` i continua en evitació de congestió.',
                    '**Tres ACK duplicados:** `ssthresh` y `cwnd` caen a la mitad de `cwnd` y continúa en evitación de congestión.',
                    '**Three duplicate ACKs:** `ssthresh` and `cwnd` drop to half of `cwnd`, continuing in congestion avoidance.',
                  ),
                  t(
                    "**Temporitzador vençut (timeout):** `ssthresh` cau a la meitat de `cwnd` i `cwnd` es reinicia a 1 MSS, reprenent l'arrencada lenta.",
                    '**Expiración de temporizador (timeout):** `ssthresh` cae a la mitad de `cwnd` y `cwnd` se reinicia a 1 MSS, retomando el arranque lento.',
                    '**Timeout:** `ssthresh` drops to half of `cwnd` and `cwnd` resets to 1 MSS, restarting slow start.',
                  ),
                ]}
              />
              <P>
                {t(
                  "L'increment additiu amb decrement multiplicatiu (AIMD) fa que fluxos TCP llargs en competència amb RTT similars convergeixin a quotes iguals. Els fluxos amb RTT més curt completen més cicles per segon i creixen més de pressa.",
                  'El incremento aditivo con decremento multiplicativo (AIMD) hace que flujos TCP largos en competencia con RTT similares converjan a cuotas iguales. Los flujos con RTT más corto completan más ciclos por segundo y crecen más deprisa.',
                  'Additive increase with multiplicative decrease (AIMD) causes competing long-lived TCP flows with similar RTTs to converge to equal shares. Shorter-RTT flows complete more cycles per second and grow faster.',
                )}
              </P>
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
                  'Establiment de connexió: SYN, SYN-ACK, ACK. SYN i FIN consumeixen un número de seqüència cadascun.',
                  'Establecimiento de conexión: SYN, SYN-ACK, ACK. SYN y FIN consumen un número de secuencia cada uno.',
                  'Connection setup: SYN, SYN-ACK, ACK. SYN and FIN each consume one sequence number.',
                ),
                t(
                  'Tancament: cada sentit es tanca de manera independent amb FIN i ACK.',
                  'Cierre: cada sentido se cierra de forma independiente con FIN y ACK.',
                  'Teardown: each direction closes independently with FIN and ACK.',
                ),
                t(
                  'MSS estàndard en Ethernet sobre IPv4 (sense opcions): 1500 − 20 (IP) − 20 (TCP) = 1460 bytes.',
                  'MSS estándar en Ethernet sobre IPv4 (sin opciones): 1500 − 20 (IP) − 20 (TCP) = 1460 bytes.',
                  'Standard Ethernet MSS over IPv4 (zero options): 1500 − 20 (IP) − 20 (TCP) = 1460 bytes.',
                ),
                t(
                  "Quan `rwnd = 0`, l'emissor atura la transmissió de dades i envia sondes periòdiques de finestra zero fins que es torna a obrir espai a la memòria intermèdia.",
                  'Cuando `rwnd = 0`, el emisor detiene la transmisión de datos y envía sondas periódicas de ventana cero hasta que vuelve a abrirse espacio en el búfer.',
                  'When `rwnd = 0`, the sender stops data transmission and sends periodic zero-window probes until buffer space reopens.',
                ),
                t(
                  'El camp de finestra de la capçalera TCP té 16 bits, cosa que limita les finestres sense escalat a 65 535 bytes per RTT.',
                  'El campo de ventana de la cabecera TCP tiene 16 bits, lo que limita las ventanas sin escalado a 65 535 bytes por RTT.',
                  'The TCP window header field is 16 bits, capping unscaled windows at 65 535 bytes per RTT.',
                ),
              ]}
            />
          ),
        },
      ]}
    />
  )
}
