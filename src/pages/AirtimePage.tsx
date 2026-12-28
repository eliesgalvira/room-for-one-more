import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import {
  TIMING,
  dataBytes,
  exchange,
  frameUs,
  meanBackoffUs,
  symbols,
  throughput,
  totalUs,
} from '@/domain/wifi.ts'
import type { Exchange } from '@/domain/wifi.ts'
import {
  AggregationFigure,
  DcfFigure,
  ExchangeFigure,
  MixedFigure,
} from '@/figures/airtime.tsx'
import { tn } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

const X: Exchange = {
  payload: 700,
  data: { kind: 'ofdm-g', mbps: 48 },
  ack: { kind: 'ofdm-g', mbps: 48 },
  control: { kind: 'ofdm-g', mbps: 6 },
  timing: TIMING['11g'],
}
const DATA = frameUs(dataBytes(X.payload), X.data)
const ACK = frameUs(14, X.ack)
const TOTAL = totalUs(exchange(X))

export function AirtimePage() {
  const { t } = useLocale()
  return (
    <Lesson
      path="/airtime"
      lead={t(
        "Enviar un sol paquet Wi-Fi consumeix molt més temps de canal que els bits de la càrrega útil. Sumar cada microsegon d'un intercanvi permet calcular el cabal efectiu, l'ocupació del canal i el repartiment entre estacions.",
        'Enviar un solo paquete Wi-Fi consume mucho más tiempo de canal que los bits de la carga útil. Sumar cada microsegundo de un intercambio permite calcular el caudal efectivo, la ocupación del canal y el reparto entre estaciones.',
        'Sending one Wi-Fi packet takes far more channel time than the payload bits alone. Add up every microsecond in a single exchange to compute throughput, channel occupancy, and multi-station sharing.',
      )}
      sections={[
        {
          id: 'exchange',
          title: t('Un intercanvi', 'Un intercambio', 'One exchange'),
          body: (
            <>
              <P>
                {t(
                  tex`Abans de transmetre, una estació espera un DIFS de silenci més un backoff aleatori de $k$ ranures (de mitjana $\text{CW}_{\min}/2$). Quan acaba la trama de dades, el receptor espera un SIFS i respon amb un ACK. En un intercanvi sense interrupcions, cap altra estació transmet mentre dura aquesta seqüència, de manera que la durada completa és el cost en temps d'aire d'un paquet:`,
                  tex`Antes de transmitir, una estación espera un DIFS de silencio más un backoff aleatorio de $k$ ranuras (de media $\text{CW}_{\min}/2$). Al terminar la trama de datos, el receptor espera un SIFS y responde con un ACK. En un intercambio sin interrupciones, ninguna otra estación transmite durante esta secuencia, por lo que la duración completa es el coste en tiempo en el aire de un paquete:`,
                  tex`Before transmitting, a station waits for a DIFS of silence plus a random backoff of $k$ slots (on average $\text{CW}_{\min}/2$). After the data frame finishes, the receiver waits one SIFS and replies with an ACK. In an uninterrupted exchange, no other station transmits while this sequence runs, so the full duration is the air-time cost of one packet:`,
                )}
              </P>
              <Eq>
                {t(
                  tex`T = \text{DIFS} + \tfrac{\text{CW}_{\min}}{2}\,t_{\text{ranura}} + T_{\text{dades}} + \text{SIFS} + T_{\text{ACK}}`,
                  tex`T = \text{DIFS} + \tfrac{\text{CW}_{\min}}{2}\,t_{\text{ranura}} + T_{\text{datos}} + \text{SIFS} + T_{\text{ACK}}`,
                  tex`T = \text{DIFS} + \tfrac{\text{CW}_{\min}}{2}\,t_{\text{slot}} + T_{\text{data}} + \text{SIFS} + T_{\text{ACK}}`,
                )}
              </Eq>
              <ExchangeFigure />
              <P>
                {t(
                  "Compareu 54 i 6 Mbit/s a la figura. Els intervals d'espera, els preàmbuls i l'ACK romanen pràcticament fixos mentre la transmissió de la càrrega útil s'escurça. A 54 Mbit/s, més del 40% del temps de canal es dedica a sobrecàrrega, així que multiplicar per nou la velocitat PHY dona molt menys que nou vegades el cabal efectiu.",
                  'Comparad 54 y 6 Mbit/s en la figura. Los intervalos de espera, los preámbulos y el ACK permanecen prácticamente fijos mientras se acorta la transmisión de la carga útil. A 54 Mbit/s, más del 40% del tiempo de canal se dedica a sobrecarga, así que multiplicar por nueve la velocidad PHY ofrece mucho menos de nueve veces el caudal efectivo.',
                  'Compare 54 and 6 Mbit/s above. Waiting intervals, preambles, and the ACK stay largely fixed while payload transmission takes less time. At 54 Mbit/s, more than 40% of channel time goes to overhead, so multiplying the PHY rate by nine delivers far less than nine times the throughput.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'frame-time',
          title: t(
            'Durada de la trama',
            'Duración de la trama',
            'Frame duration',
          ),
          sub: [
            {
              id: 'worked-exchange',
              title: t(
                '700 bytes a 48 Mbit/s',
                '700 bytes a 48 Mbit/s',
                '700 bytes at 48 Mbit/s',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  "Partiu de la mida del paquet IP i sumeu 8 bytes de LLC/SNAP i 28 bytes de capçalera MAC i FCS. A partir d'aquest nombre de bytes, les dues capes físiques calculen la durada de manera diferent.",
                  'Partid del tamaño del paquete IP y sumad 8 bytes de LLC/SNAP y 28 bytes de cabecera MAC y FCS. A partir de ese número de bytes, las dos capas físicas calculan la duración de forma distinta.',
                  'Start with the IP packet size, then add 8 bytes for LLC/SNAP and 28 bytes for the MAC header and FCS. From that byte count, the two physical layers compute duration differently.',
                )}
              </P>
              <P>
                {t(
                  '**802.11b** envia un preàmbul fix a baixa velocitat seguit dels bits de la trama a $R$ Mbit/s. Amb el preàmbul curt (96 µs):',
                  '**802.11b** envía un preámbulo fijo a baja velocidad seguido de los bits de la trama a $R$ Mbit/s. Con el preámbulo corto (96 µs):',
                  '**802.11b** sends a fixed preamble at a low rate, followed by the frame bits at $R$ Mbit/s. With the short preamble (96 µs):',
                )}
              </P>
              <Eq>{tex`T = 96 + \frac{8\cdot\text{bytes}}{R}\ \mu\text{s}`}</Eq>
              <P>
                {t(
                  "**802.11g** (OFDM) envia símbols sencers de 4 µs, cadascun amb $4R$ bits, més 22 bits de servei i de cua. La sobrecàrrega fixa és de 26 µs (16 µs de preàmbul, 4 µs de camp de senyal i 6 µs d'extensió de senyal):",
                  '**802.11g** (OFDM) envía símbolos enteros de 4 µs, cada uno con $4R$ bits, más 22 bits de servicio y de cola. La sobrecarga fija es de 26 µs (16 µs de preámbulo, 4 µs de campo de señal y 6 µs de extensión de señal):',
                  '**802.11g** (OFDM) sends whole 4 µs symbols, each carrying $4R$ bits, plus 22 service and tail bits. The fixed overhead is 26 µs (16 µs preamble, 4 µs signal field, and 6 µs signal extension):',
                )}
              </P>
              <Eq>
                {tex`T = 26 + 4\left\lceil\frac{22 + 8\cdot\text{bytes}}{4R}\right\rceil\ \mu\text{s}`}
              </Eq>
              <Table
                caption={t(
                  'Paràmetres temporals de DCF (µs)',
                  'Parámetros temporales de DCF (µs)',
                  'DCF timing parameters (µs)',
                )}
                head={[
                  t('Estàndard', 'Estándar', 'Standard'),
                  'DIFS',
                  'SIFS',
                  t('Ranura', 'Ranura', 'Slot'),
                  'CWmin',
                  t('Backoff mitjà', 'Backoff medio', 'Mean backoff'),
                ]}
                rows={(['11b', '11g', '11a'] as const).map((s) => {
                  const timing = TIMING[s]
                  return [
                    `802.${s}`,
                    String(timing.difs),
                    String(timing.sifs),
                    String(timing.slot),
                    String(timing.cwMin),
                    tn(meanBackoffUs(timing)),
                  ]
                })}
              />
              <Worked
                id="worked-exchange"
                title={t(
                  '700 bytes a 48 Mbit/s',
                  '700 bytes a 48 Mbit/s',
                  '700 bytes at 48 Mbit/s',
                )}
                problem={t(
                  "En una cel·la 802.11g pura, una estació envia paquets IP de 700 bytes a 48 Mbit/s amb els ACK també a 48 Mbit/s. Calculeu el temps mitjà d'intercanvi i el cabal efectiu màxim.",
                  'En una celda 802.11g pura, una estación envía paquetes IP de 700 bytes a 48 Mbit/s con los ACK también a 48 Mbit/s. Calculad el tiempo medio de intercambio y el caudal efectivo máximo.',
                  'In a pure 802.11g cell, a station sends 700-byte IP packets at 48 Mbit/s with ACKs also at 48 Mbit/s. Find the average exchange time and maximum throughput.',
                )}
                steps={[
                  {
                    do: t(
                      'Afegiu LLC/SNAP (8 B) i capçalera MAC + FCS (28 B).',
                      'Añadid LLC/SNAP (8 B) y cabecera MAC + FCS (28 B).',
                      'Add LLC/SNAP (8 B) and MAC header + FCS (28 B).',
                    ),
                    eq: tex`700 + 8 + 28 = ${String(dataBytes(700))}\text{ bytes}`,
                  },
                  {
                    do: t(
                      'A 48 Mbit/s, cada símbol de 4 µs transporta $4 \\times 48 = 192$ bits.',
                      'A 48 Mbit/s, cada símbolo de 4 µs transporta $4 \\times 48 = 192$ bits.',
                      'At 48 Mbit/s, each 4 µs symbol carries $4 \\times 48 = 192$ bits.',
                    ),
                    eq: t(
                      tex`T_{\text{dades}} = 26 + 4\left\lceil\tfrac{22 + 8\cdot ${String(dataBytes(700))}}{192}\right\rceil = 26 + 4\cdot ${String(symbols(dataBytes(700), 48))} = ${tn(DATA)}\ \mu\text{s}`,
                      tex`T_{\text{datos}} = 26 + 4\left\lceil\tfrac{22 + 8\cdot ${String(dataBytes(700))}}{192}\right\rceil = 26 + 4\cdot ${String(symbols(dataBytes(700), 48))} = ${tn(DATA)}\ \mu\text{s}`,
                      tex`T_{\text{data}} = 26 + 4\left\lceil\tfrac{22 + 8\cdot ${String(dataBytes(700))}}{192}\right\rceil = 26 + 4\cdot ${String(symbols(dataBytes(700), 48))} = ${tn(DATA)}\ \mu\text{s}`,
                    ),
                  },
                  {
                    do: t(
                      'Un ACK de 14 bytes (112 + 22 = 134 bits) cap en un sol símbol.',
                      'Un ACK de 14 bytes (112 + 22 = 134 bits) cabe en un solo símbolo.',
                      'A 14-byte ACK (112 + 22 = 134 bits) fits inside one symbol.',
                    ),
                    eq: tex`T_{\text{ACK}} = 26 + 4 = ${tn(ACK)}\ \mu\text{s}`,
                  },
                  {
                    do: t(
                      'Sumeu DIFS, backoff mitjà, trama de dades, SIFS i ACK.',
                      'Sumad DIFS, backoff medio, trama de datos, SIFS y ACK.',
                      'Sum DIFS, mean backoff, data frame, SIFS, and ACK.',
                    ),
                    eq: tex`T = 28 + 67.5 + ${tn(DATA)} + 10 + ${tn(ACK)} = ${tn(TOTAL)}\ \mu\text{s}`,
                  },
                  {
                    do: t(
                      "Dividiu els bits IP útils (700 × 8 = 5600) pel temps total d'intercanvi.",
                      'Dividid los bits IP útiles (700 × 8 = 5600) entre el tiempo total de intercambio.',
                      'Divide useful IP bits (700 × 8 = 5600) by total exchange time.',
                    ),
                    eq: tex`\frac{5600}{${tn(TOTAL)}} = ${tn(throughput(700, TOTAL))}\text{ Mbit/s}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'mixed',
          title: t(
            'Cel·les mixtes 802.11b/g i TXOP',
            'Celdas mixtas 802.11b/g y TXOP',
            'Mixed 802.11b/g cells and TXOP',
          ),
          body: (
            <>
              <P>
                {t(
                  tex`Com que un receptor 802.11b no pot descodificar OFDM, totes les estacions de la cel·la passen a la ranura de 802.11b (20 µs), DIFS (50 µs) i $\text{CW}_{\min}$ (31) sempre que hi hagi una estació 802.11b associada. L'espera mitjana prèvia a la trama salta de 95.5 µs a 360 µs.`,
                  tex`Como un receptor 802.11b no puede descodificar OFDM, todas las estaciones de la celda cambian a la ranura de 802.11b (20 µs), DIFS (50 µs) y $\text{CW}_{\min}$ (31) en cuanto hay una estación 802.11b asociada. La espera media previa a la trama sube de 95.5 µs a 360 µs.`,
                  tex`Because an 802.11b receiver cannot decode OFDM, every station in the cell switches to 802.11b slot time (20 µs), DIFS (50 µs), and $\text{CW}_{\min}$ (31) whenever an 802.11b station is associated. The average pre-frame wait jumps from 95.5 µs to 360 µs.`,
                )}
              </P>
              <Predict
                question={t(
                  'Una estació ràpida i una de lenta tenen sempre paquets de la mateixa mida per enviar. Quina aconsegueix un cabal efectiu més alt?',
                  'Una estación rápida y una lenta tienen siempre paquetes del mismo tamaño para enviar. ¿Cuál consigue un caudal efectivo más alto?',
                  'A fast station and a slow station both always have equal-sized packets to send. Which station achieves higher throughput?',
                )}
                options={[
                  t(
                    "L'estació ràpida, en proporció a la seva velocitat PHY",
                    'La estación rápida, en proporción a su velocidad PHY',
                    'The fast station, in proportion to its PHY rate',
                  ),
                  t(
                    'Totes dues aconsegueixen el mateix cabal efectiu',
                    'Ambas consiguen el mismo caudal efectivo',
                    'Both achieve the same throughput',
                  ),
                  t(
                    "L'estació lenta, perquè ocupa el canal més estona",
                    'La estación lenta, porque ocupa el canal más tiempo',
                    'The slow station, because it holds the channel longer',
                  ),
                ]}
                answer={1}
                why={t(
                  "DCF concedeix **oportunitats de transmissió (torns)** iguals, un paquet per torn. Al cap d'un període llarg totes dues envien el mateix nombre de paquets, així que obtenen idèntic cabal efectiu mentre l'estació lenta consumeix la major part del temps d'aire.",
                  'DCF concede **oportunidades de transmisión (turnos)** iguales, un paquete por turno. A largo plazo ambas envían el mismo número de paquetes, así que obtienen idéntico caudal efectivo mientras la estación lenta consume la mayor parte del tiempo en el aire.',
                  'DCF grants equal **transmission opportunities (turns)**, one packet per turn. Over any long run both send the same number of packets, so both get identical throughput while the slow station consumes most of the air time.',
                )}
              />
              <MixedFigure />
              <P>
                {t(
                  "Amb un paquet per torn, l'estació lenta arrossega el cabal efectiu de l'estació ràpida fins al seu propi nivell. Una **TXOP** (oportunitat de transmissió limitada en temps) trasllada l'equitat dels paquets al temps d'aire: cada guanyadora envia tants intercanvis dades-SIFS-ACK com càpiguen dins la durada de la TXOP, separats per SIFS:",
                  'Con un paquete por turno, la estación lenta arrastra el caudal efectivo de la estación rápida hasta su propio nivel. Una **TXOP** (oportunidad de transmisión limitada en tiempo) traslada la equidad de los paquetes al tiempo en el aire: cada ganadora envía tantos intercambios datos-SIFS-ACK como quepan dentro de la duración de la TXOP, separados por SIFS:',
                  "With one packet per turn, the slow station drags down the fast station's throughput to match its own. A **TXOP** (transmission opportunity limit) switches fairness from packets to air time: each winner sends as many data-SIFS-ACK exchanges as fit inside the TXOP duration, separated by SIFS:",
                )}
              </P>
              <Eq>
                {t(
                  tex`n = \max\!\left(1,\ \left\lfloor\frac{\text{TXOP} + \text{SIFS}}{T_{\text{dades}} + \text{SIFS} + T_{\text{ACK}} + \text{SIFS}}\right\rfloor\right)`,
                  tex`n = \max\!\left(1,\ \left\lfloor\frac{\text{TXOP} + \text{SIFS}}{T_{\text{datos}} + \text{SIFS} + T_{\text{ACK}} + \text{SIFS}}\right\rfloor\right)`,
                  tex`n = \max\!\left(1,\ \left\lfloor\frac{\text{TXOP} + \text{SIFS}}{T_{\text{data}} + \text{SIFS} + T_{\text{ACK}} + \text{SIFS}}\right\rfloor\right)`,
                )}
              </Eq>
              <P>
                {t(
                  'Una estació sempre té permís per enviar almenys una trama, fins i tot si aquell sol intercanvi supera el límit de la TXOP.',
                  'Una estación siempre puede enviar al menos una trama, incluso si ese único intercambio supera el límite de la TXOP.',
                  'A station is always allowed to send at least one frame, even if that single exchange exceeds the TXOP limit.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'aggregation',
          title: t(
            'Agregació de trames',
            'Agregación de tramas',
            'Frame aggregation',
          ),
          body: (
            <>
              <P>
                {t(
                  "Una TXOP elimina esperes addicionals de DIFS i backoff, però continua enviant un preàmbul, una capçalera MAC i un ACK per cada trama. **A-MSDU** agrupa diversos paquets IP dins una sola trama MAC amb un únic preàmbul i un únic ACK. Cada paquet porta una subcapçalera de 14 bytes i rep farciment fins a múltiple de 4 bytes, tret de l'últim paquet.",
                  'Una TXOP elimina esperas adicionales de DIFS y backoff, pero sigue enviando un preámbulo, una cabecera MAC y un ACK por cada trama. **A-MSDU** agrupa varios paquetes IP dentro de una sola trama MAC con un único preámbulo y un único ACK. Cada paquete lleva una subcabecera de 14 bytes y se rellena hasta múltiplo de 4 bytes, salvo el último paquete.',
                  'A TXOP eliminates extra DIFS and backoff waits while still sending a separate preamble, MAC header, and ACK for each frame. **A-MSDU** combines multiple IP packets inside a single MAC frame with one preamble and one ACK. Each packet gets a 14-byte subheader and is padded to a multiple of 4 bytes, except the last packet.',
                )}
              </P>
              <AggregationFigure />
              <P>
                {t(
                  "Seguint la convenció d'examen del curs, la figura compta la capçalera LLC/SNAP de 8 bytes un sol cop per lot A-MSDU. (L'estàndard IEEE 802.11 repeteix LLC/SNAP a cada subtrama, cosa que afegeix uns sis símbols OFDM per a vint paquets a 54 Mbit/s i pot fer que hi càpiga un paquet menys dins el límit de 7935 bytes.)",
                  'Siguiendo la convención de examen del curso, la figura cuenta la cabecera LLC/SNAP de 8 bytes una sola vez por lote A-MSDU. (El estándar IEEE 802.11 repite LLC/SNAP en cada subtrama, lo que añade unos seis símbolos OFDM para veinte paquetes a 54 Mbit/s y puede hacer que quepa un paquete menos bajo el límite de 7935 bytes.)',
                  "Following this course's exam convention, the figure counts the 8-byte LLC/SNAP header once per A-MSDU batch. (The IEEE 802.11 standard repeats LLC/SNAP for each subframe, which adds about six OFDM symbols for twenty packets at 54 Mbit/s and can fit one fewer packet under the 7935-byte limit.)",
                )}
              </P>
              <P>
                {t(
                  "Com que un únic FCS protegeix tot l'A-MSDU, un sol bit erroni descarta el lot sencer. **A-MPDU**, en canvi, concatena trames MAC completes, cadascuna amb el seu delimitador de 4 bytes i el seu FCS. Un Block ACK indica quines subtrames han arribat intactes per retransmetre només les corrompudes.",
                  'Como un único FCS protege todo el A-MSDU, un solo bit erróneo descarta el lote completo. **A-MPDU**, en cambio, concatena tramas MAC completas, cada una con su delimitador de 4 bytes y su FCS. Un Block ACK indica qué subtramas han llegado intactas para retransmitir solo las corruptas.',
                  'Because one FCS protects the entire A-MSDU, a single bit error discards the whole batch. **A-MPDU** instead concatenates complete MAC frames, each with its own 4-byte delimiter and FCS. A Block ACK reports which subframes arrived intact, so only the corrupted ones are retransmitted.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'dcf',
          title: t(
            'Traçar la contenció DCF',
            'Trazar la contención DCF',
            'Tracing DCF contention',
          ),
          body: (
            <>
              <List
                items={[
                  t(
                    'Una trama que troba el canal lliure durant un DIFS complet transmet immediatament.',
                    'Una trama que encuentra el canal libre durante un DIFS completo transmite inmediatamente.',
                    'A frame that finds the channel idle for a full DIFS transmits immediately.',
                  ),
                  t(
                    "Una trama que troba el canal ocupat tria un backoff aleatori. Una estació també tria un backoff abans d'enviar una segona trama consecutiva.",
                    'Una trama que encuentra el canal ocupado elige un backoff aleatorio. Una estación también elige un backoff antes de enviar una segunda trama consecutiva.',
                    'A frame that finds the channel busy draws a random backoff. A station also draws a backoff before sending a second consecutive frame.',
                  ),
                  t(
                    "Els comptadors de backoff només decrementen mentre el canal és lliure, després d'un DIFS complet de silenci.",
                    'Los contadores de backoff solo decrementan mientras el canal está libre, tras un DIFS completo de silencio.',
                    'Backoff counters decrement only while the channel is idle, after a full DIFS of silence.',
                  ),
                  t(
                    "Quan una altra estació comença a transmetre, cada estació en espera **congela** el seu comptador i el reprèn des d'aquell valor després del DIFS següent.",
                    'Cuando otra estación empieza a transmitir, cada estación en espera **congela** su contador y lo reanuda desde ese valor tras el siguiente DIFS.',
                    'Whenever another station starts transmitting, every waiting station **freezes** its counter and resumes from that value after the next DIFS.',
                  ),
                  t(
                    'Si dos comptadors arriben a zero simultàniament, les seves trames col·lideixen. Cap rep ACK, i totes dues dupliquen la finestra de contenció i trien un nou backoff.',
                    'Si dos contadores llegan a cero simultáneamente, sus tramas colisionan. Ninguna recibe ACK, y ambas duplican su ventana de contención y eligen un nuevo backoff.',
                    'If two counters reach zero simultaneously, their frames collide. Neither receives an ACK, and both double their contention window and draw a new backoff.',
                  ),
                ]}
              />
              <DcfFigure />
              <P>
                {t(
                  "Per traçar DCF a mà, dibuixeu una línia temporal horitzontal per estació i avanceu d'un període ocupat al següent. Al final de cada període ocupat, sumeu DIFS, identifiqueu el backoff restant més petit i resteu-lo a tots els altres comptadors actius.",
                  'Para trazar DCF a mano, dibujad una línea temporal horizontal por estación y avanzad de un periodo ocupado al siguiente. Al final de cada periodo ocupado, sumad DIFS, identificad el backoff restante más pequeño y restadlo a todos los demás contadores activos.',
                  'To trace DCF by hand, draw one horizontal timeline per station and step from one busy period to the next. At the end of each busy period, add DIFS, identify the smallest remaining backoff, and subtract it from all other active counters.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'by-heart',
          title: t("Abans de l'examen", 'Antes del examen', 'Before the exam'),
          body: (
            <ByHeart
              items={[
                t(
                  "Una trama entre dues estacions del mateix BSS travessa l'aire **dues vegades**: estació cap a l'AP i després AP cap a l'estació.",
                  'Una trama entre dos estaciones del mismo BSS cruza el aire **dos veces**: estación hacia el AP y después AP hacia la estación.',
                  'A frame between two stations in the same BSS crosses the air **twice**: station to AP, then AP to station.',
                ),
                t(
                  "Un **broadcast** des d'una estació també creua l'aire dues vegades: primer unicast cap amunt fins a l'AP (amb ACK), i després broadcast cap avall des de l'AP a velocitat bàsica sense RTS ni ACK.",
                  'Un **broadcast** desde una estación también cruza el aire dos veces: primero unicast hacia arriba hasta el AP (con ACK), y después broadcast hacia abajo desde el AP a velocidad básica sin RTS ni ACK.',
                  'A **broadcast** from a station also crosses twice: first unicast up to the AP (with an ACK), then broadcast down from the AP at a basic rate with zero RTS and zero ACK.',
                ),
                t(
                  'RTS ocupa 20 bytes; CTS i ACK, 14. RTS i CTS viatgen a una velocitat bàsica baixa perquè totes les estacions els puguin descodificar.',
                  'RTS ocupa 20 bytes; CTS y ACK ocupan 14. RTS y CTS viajan a una velocidad básica baja para que todas las estaciones puedan descodificarlos.',
                  'RTS is 20 bytes; CTS and ACK are 14 bytes. RTS and CTS travel at a basic low rate so all stations can decode them.',
                ),
                t(
                  'Un intercanvi RTS/CTS inclou **tres** intervals SIFS (RTS-SIFS-CTS-SIFS-DATA-SIFS-ACK).',
                  'Un intercambio RTS/CTS incluye **tres** intervalos SIFS (RTS-SIFS-CTS-SIFS-DATA-SIFS-ACK).',
                  'An RTS/CTS exchange includes **three** SIFS intervals (RTS-SIFS-CTS-SIFS-DATA-SIFS-ACK).',
                ),
                t(
                  "Una capçalera de retrocompatibilitat 802.11b eleva la sobrecàrrega fixa d'una trama 802.11g de 26 µs a 114 µs.",
                  'Una cabecera de retrocompatibilidad 802.11b eleva la sobrecarga fija de una trama 802.11g de 26 µs a 114 µs.',
                  'An 802.11b-compatible preamble raises the fixed overhead of an 802.11g frame from 26 µs to 114 µs.',
                ),
                t(
                  'Quan les trames fallen de manera independent amb probabilitat $p$, cada paquet lliurat requereix $p / (1 - p)$ intents fallits a més de la transmissió reeixida.',
                  'Cuando las tramas fallan de forma independiente con probabilidad $p$, cada paquete entregado requiere $p / (1 - p)$ intentos fallidos además de la transmisión correcta.',
                  'When frames fail independently with probability $p$, each delivered packet requires $p / (1 - p)$ failed attempts on top of the successful transmission.',
                ),
              ]}
            />
          ),
        },
      ]}
    />
  )
}
