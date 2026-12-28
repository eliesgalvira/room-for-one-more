import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import {
  cumulativeAcks,
  renoTrace,
  serialisationMs,
  windowToFill,
  windowUtilisation,
} from '@/domain/transport.ts'
import { tn, trim } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { choose, number, open, sample } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng, locale: Locale): Array<Part> => {
  const t = translator(locale)
  return [
    choose(
      rng,
      t(
        "El receptor anuncia una finestra de zero. Què fa l'emissor?",
        'El receptor anuncia una ventana de cero. ¿Qué hace el emisor?',
        'The receiver advertises a window of zero. What does the sender do?',
      ),
      [
        t(
          "S'atura i envia sondes periòdiques fins que la finestra s'obre",
          'Se detiene y envía sondas periódicas hasta que la ventana se abre',
          'Stops, and probes from time to time until the window opens',
        ),
        t('Tanca la connexió', 'Cierra la conexión', 'Closes the connection'),
        t(
          'Redueix a la meitat la finestra de congestió',
          'Reduce a la mitad su ventana de congestión',
          'Halves its congestion window',
        ),
        t('Canvia a UDP', 'Cambia a UDP', 'Switches to UDP'),
      ],
      t(
        "És control de flux: protegeix el receptor. Calen sondes perquè l'actualització que torna a obrir la finestra es podria perdre.",
        'Es control de flujo: protege al receptor. Hacen falta sondas porque la actualización que vuelve a abrir la ventana podría perderse.',
        'This is flow control: it protects the receiver. Probes are needed because the update that reopens the window could be lost.',
      ),
    ),
    choose(
      rng,
      t(
        'Què limita quantes dades pot mantenir en vol un emissor TCP?',
        '¿Qué limita cuántos datos puede mantener en vuelo un emisor TCP?',
        'What limits how much a TCP sender may have in flight?',
      ),
      [
        t(
          'La menor entre la finestra de recepció i la finestra de congestió',
          'La menor entre la ventana de recepción y la ventana de congestión',
          'The smaller of the receiver window and the congestion window',
        ),
        t(
          'La major de les dues',
          'La mayor de las dos',
          'The larger of the two',
        ),
        t(
          'Només la finestra de recepció',
          'Solo la ventana de recepción',
          'Only the receiver window',
        ),
        t("L'MSS", 'El MSS', 'The MSS'),
      ],
      t(
        "L'una protegeix el receptor i l'altra la xarxa. Cal respectar totes dues.",
        'Una protege al receptor y la otra a la red. Deben respetarse ambas.',
        'One protects the receiver, the other the network. Both must be respected.',
      ),
    ),
    choose(
      rng,
      t(
        'Un flux UDP i una descàrrega TCP coincideixen en un enllaç saturat. Què passa?',
        'Un flujo UDP y una descarga TCP coinciden en un enlace saturado. ¿Qué ocurre?',
        'A UDP stream and a TCP download meet at a full link. What happens?',
      ),
      [
        t(
          'TCP frena i UDP manté la seva taxa',
          'TCP frena y UDP mantiene su tasa',
          'TCP backs off and UDP keeps its rate',
        ),
        t(
          'Se la reparteixen a parts iguals',
          'Se la reparten a partes iguales',
          'They share equally',
        ),
        t('UDP frena primer', 'UDP frena primero', 'UDP backs off first'),
        t("Tots dos s'aturen", 'Ambos se detienen', 'Both stop'),
      ],
      t(
        'UDP no té control de congestió propi. TCP interpreta les pèrdues com a congestió i redueix la velocitat.',
        'UDP no tiene control de congestión propio. TCP interpreta las pérdidas como congestión y reduce su velocidad.',
        'UDP has no congestion control of its own. TCP reads the losses as congestion and slows down.',
      ),
    ),
    choose(
      rng,
      t(
        'Per què un temporitzador vençut (timeout) redueix la finestra a un segment mentre que els ACK duplicats només la redueixen a la meitat?',
        '¿Por qué una expiración de temporizador (timeout) reduce la ventana a un segmento mientras que los ACK duplicados solo la reducen a la mitad?',
        'Why does a timeout cut the window to one segment while duplicate ACKs only halve it?',
      ),
      [
        t(
          'Els ACK duplicats demostren que encara arriben segments',
          'Los ACK duplicados demuestran que todavía llegan segmentos',
          'Duplicate ACKs prove that segments are still getting through',
        ),
        t(
          'Els timeouts són causats pel receptor',
          'Los timeouts los causa el receptor',
          'Timeouts are caused by the receiver',
        ),
        t(
          'Els ACK duplicats només passen en Wi-Fi',
          'Los ACK duplicados solo ocurren en Wi-Fi',
          'Duplicate ACKs only happen on Wi-Fi',
        ),
        t(
          'El temporitzador és menys precís',
          'El temporizador es menos preciso',
          'The timer is less precise',
        ),
      ],
      t(
        "Cada ACK duplicat l'ha disparat un segment que ha arribat. El silenci suggereix que no arriba res.",
        'Cada ACK duplicado lo ha disparado un segmento que ha llegado. El silencio sugiere que no llega nada.',
        'Each duplicate ACK was triggered by a segment that arrived. Silence suggests that nothing is arriving.',
      ),
    ),
    open(
      t('Compara UDP i TCP.', 'Compara UDP y TCP.', 'Compare UDP and TCP.'),
      [
        t(
          'TCP és orientat a connexió amb establiment en tres passos; UDP envia sense establir connexió.',
          'TCP es orientado a conexión con establecimiento en tres pasos; UDP envía sin establecer conexión.',
          'TCP is connection oriented with a three-way handshake; UDP sends without asking.',
        ),
        t(
          'TCP numera bytes, confirma recepció i retransmet; UDP no ho fa.',
          'TCP numera bytes, confirma recepción y retransmite; UDP no lo hace.',
          'TCP numbers bytes, acknowledges and retransmits; UDP does not.',
        ),
        t(
          "TCP té control de flux i de congestió; UDP ho deixa a l'aplicació.",
          'TCP tiene control de flujo y de congestión; UDP lo deja a la aplicación.',
          'TCP has flow and congestion control; UDP leaves that to the application.',
        ),
        t(
          'UDP conserva els límits dels datagrames i té una capçalera de 8 bytes; TCP és un flux de bytes amb 20 bytes o més.',
          'UDP conserva los límites de los datagramas y tiene una cabecera de 8 bytes; TCP es un flujo de bytes con 20 bytes o más.',
          'UDP keeps message boundaries and has an 8-byte header; TCP is a byte stream with 20 bytes or more.',
        ),
      ],
    ),
  ]
}

export const transportDrills: ReadonlyArray<Drill> = [
  {
    id: 'fill-the-pipe',
    unit: '/transport',
    title: {
      ca: 'Utilització amb finestra lliscant',
      es: 'Utilización con ventana deslizante',
      en: 'Sliding window utilisation',
    },
    asks: {
      ca: "Cabal d'aturada i espera, cabal amb finestra, finestra mínima per omplir l'enllaç",
      es: 'Caudal de parada y espera, caudal con ventana, ventana mínima para llenar el enlace',
      en: 'Stop-and-wait throughput, windowed throughput, minimum full-utilisation window',
    },
    minutes: 6,
    make: (rng, locale) => {
      const t = translator(locale)
      const mbps = pick(rng, [10, 20, 50, 100])
      const rtt = pick(rng, [10, 20, 40])
      const segment = pick(rng, [1000, 1250, 1500])
      const path = { mbps, rttMs: rtt, segmentBytes: segment }
      const one = serialisationMs(path)
      const w = int(rng, 4, 12)
      const need = windowToFill(path)
      const single = windowUtilisation(path, 1)
      return {
        statement: [
          t(
            `Un emissor utilitza segments de ${String(segment)} bytes en un enllaç de ${String(mbps)} Mbit/s. La propagació d'anada i tornada triga ${String(rtt)} ms. Els ACK són tan curts que el seu temps de transmissió és menyspreable.`,
            `Un emisor utiliza segmentos de ${String(segment)} bytes en un enlace de ${String(mbps)} Mbit/s. La propagación de ida y vuelta tarda ${String(rtt)} ms. Los ACK son tan cortos que su tiempo de transmisión es despreciable.`,
            `A sender uses segments of ${String(segment)} bytes on a ${String(mbps)} Mbit/s link. Propagation takes ${String(rtt)} ms there and back. ACKs are so short that their transmission time is negligible.`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Quin cabal efectiu assoleix l'aturada i espera (stop-and-wait)?",
              '¿Qué caudal efectivo alcanza parada y espera (stop-and-wait)?',
              'What throughput does stop-and-wait reach?',
            ),
            check: number(single * mbps, 'Mbit/s'),
            solution: [
              {
                do: t(
                  "Temps de transmissió d'un segment a l'enllaç.",
                  'Tiempo de transmisión de un segmento en el enlace.',
                  'Time to put a segment on the link.',
                ),
                eq: tex`T = \frac{8\cdot ${String(segment)}}{${String(mbps)}\cdot 10^6} = ${tn(one, 3)}\text{ ms}`,
              },
              {
                do: t(
                  'Un segment per cicle.',
                  'Un segmento por ciclo.',
                  'One segment per cycle.',
                ),
                eq: tex`\frac{${tn(one, 3)}}{${tn(one, 3)} + ${String(rtt)}}\cdot ${String(mbps)} = ${tn(single * mbps, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              `I amb una finestra de ${String(w)} segments?`,
              `¿Y con una ventana de ${String(w)} segmentos?`,
              `And a window of ${String(w)} segments?`,
            ),
            check: number(windowUtilisation(path, w) * mbps, 'Mbit/s'),
            solution: [
              {
                do: t(
                  `${String(w)} segments per cicle, mai per sobre de la velocitat de l'enllaç.`,
                  `${String(w)} segmentos por ciclo, nunca por encima de la velocidad del enlace.`,
                  `${String(w)} segments per cycle, never above the link rate.`,
                ),
                eq: tex`\min\!\left(${String(mbps)},\ ${String(w)}\cdot ${tn(single * mbps, 3)}\right) = ${tn(windowUtilisation(path, w) * mbps, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              "Quina és la finestra més petita que manté l'enllaç ocupat tot el temps?",
              '¿Cuál es la ventana más pequeña que mantiene el enlace ocupado todo el tiempo?',
              'What is the smallest window that keeps the link busy all the time?',
            ),
            check: number(need, t('segments', 'segmentos', 'segments'), 0),
            solution: [
              {
                do: t(
                  'Prou segments per cobrir el cicle.',
                  'Suficientes segmentos para cubrir el ciclo.',
                  'Enough segments to cover the cycle.',
                ),
                eq: tex`\left\lceil\frac{${tn(one, 3)} + ${String(rtt)}}{${tn(one, 3)}}\right\rceil = ${String(need)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'reno',
    unit: '/transport',
    title: {
      ca: 'Traça de finestra de congestió de TCP Reno',
      es: 'Traza de ventana de congestión de TCP Reno',
      en: 'TCP Reno congestion window trace',
    },
    asks: {
      ca: 'Mida de finestra, caiguda en recuperació ràpida, llindar després de temporitzador vençut',
      es: 'Tamaño de ventana, caída en recuperación rápida, umbral tras expiración de temporizador',
      en: 'Window size, fast recovery drop, timeout threshold',
    },
    minutes: 7,
    make: (rng, locale) => {
      const t = translator(locale)
      const threshold = pick(rng, [8, 16])
      const first = int(rng, 6, 8)
      const second = first + int(rng, 3, 5)
      const trace = renoTrace(
        second + 4,
        threshold,
        new Map([
          [first, 'duplicate ACKs'],
          [second, 'timeout'],
        ] as const),
      )
      const at = (r: number) => trace[r - 1]
      const segs = t('segments', 'segmentos', 'segments')
      const row = trace.map((p) =>
        t(
          `ronda ${String(p.round)}: ${String(p.cwnd)}`,
          `ronda ${String(p.round)}: ${String(p.cwnd)}`,
          `round ${String(p.round)}: ${String(p.cwnd)}`,
        ),
      )
      return {
        statement: [
          t(
            `Un emissor TCP Reno comença amb una finestra d'1 segment i un llindar de ${String(threshold)}. La finestra es duplica cada temps d'anada i tornada fins a assolir el llindar, i després creix en un segment per ronda.`,
            `Un emisor TCP Reno empieza con una ventana de 1 segmento y un umbral de ${String(threshold)}. La ventana se duplica cada tiempo de ida y vuelta hasta alcanzar el umbral, y después crece en un segmento por ronda.`,
            `A TCP Reno sender starts with a window of 1 segment and a threshold of ${String(threshold)}. The window doubles every round trip until it reaches the threshold, then grows by one segment per round trip.`,
          ),
          t(
            `A la ronda ${String(first)} rep tres ACK duplicats. A la ronda ${String(second)} venç el temporitzador (timeout). Ignora el creixement temporal de la recuperació ràpida.`,
            `En la ronda ${String(first)} recibe tres ACK duplicados. En la ronda ${String(second)} expira el temporizador (timeout). Ignora el crecimiento temporal de la recuperación rápida.`,
            `In round ${String(first)} it gets three duplicate ACKs. In round ${String(second)} the timer expires. Ignore the temporary growth of fast recovery.`,
          ),
        ],
        parts: [
          {
            ask: t(
              `Quina mida té la finestra a la ronda ${String(first)}?`,
              `¿Qué tamaño tiene la ventana en la ronda ${String(first)}?`,
              `How large is the window in round ${String(first)}?`,
            ),
            check: number(at(first)?.cwnd ?? 0, segs, 0),
            solution: [
              {
                do: t(
                  `Es duplica fins a ${String(threshold)} i després suma un per ronda: ${row.slice(0, first).join(', ')}.`,
                  `Se duplica hasta ${String(threshold)} y después suma uno por ronda: ${row.slice(0, first).join(', ')}.`,
                  `It doubles up to ${String(threshold)} and then adds one per round: ${row.slice(0, first).join(', ')}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              `I a la ronda ${String(first + 1)}?`,
              `¿Y en la ronda ${String(first + 1)}?`,
              `And in round ${String(first + 1)}?`,
            ),
            check: number(at(first + 1)?.cwnd ?? 0, segs, 0),
            solution: [
              {
                do: t(
                  'Els ACK duplicats redueixen la finestra a la meitat, arrodonint cap avall, i el creixement continua sent lineal.',
                  'Los ACK duplicados reducen la ventana a la mitad, redondeando hacia abajo, y el crecimiento sigue siendo lineal.',
                  'Duplicate ACKs halve the window, rounding down, and growth stays linear.',
                ),
                eq: tex`\left\lfloor ${String(at(first)?.cwnd ?? 0)}/2 \right\rfloor = ${String(at(first + 1)?.cwnd ?? 0)}`,
              },
            ],
          },
          {
            ask: t(
              `Quin és el llindar després del temporitzador vençut a la ronda ${String(second)}?`,
              `¿Cuál es el umbral tras la expiración de temporizador en la ronda ${String(second)}?`,
              `What is the threshold after the timeout in round ${String(second)}?`,
            ),
            check: number(at(second + 1)?.ssthresh ?? 0, segs, 0),
            solution: [
              {
                do: t(
                  `La meitat de la finestra en aquell moment, que era ${String(at(second)?.cwnd ?? 0)}, i mai per sota de 2.`,
                  `La mitad de la ventana en ese momento, que era ${String(at(second)?.cwnd ?? 0)}, y nunca por debajo de 2.`,
                  `Half of the window at that moment, which was ${String(at(second)?.cwnd ?? 0)}, and never below 2.`,
                ),
              },
            ],
          },
          {
            ask: t(
              `Quina mida té la finestra a la ronda ${String(second + 3)}?`,
              `¿Qué tamaño tiene la ventana en la ronda ${String(second + 3)}?`,
              `How large is the window in round ${String(second + 3)}?`,
            ),
            check: number(at(second + 3)?.cwnd ?? 0, segs, 0),
            solution: [
              {
                do: t(
                  `Després d'un timeout torna a començar des d'1: ${row.slice(second, second + 3).join(', ')}.`,
                  `Tras un timeout vuelve a empezar desde 1: ${row.slice(second, second + 3).join(', ')}.`,
                  `After a timeout it starts again from 1: ${row.slice(second, second + 3).join(', ')}.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'cumulative-acks',
    unit: '/transport',
    title: {
      ca: 'ACK acumulatius de TCP',
      es: 'ACK acumulativos de TCP',
      en: 'Cumulative TCP ACKs',
    },
    asks: {
      ca: "Números de seqüència i d'ACK en bytes al voltant d'un segment perdut",
      es: 'Números de secuencia y de ACK en bytes alrededor de un segmento perdido',
      en: 'Sequence and ACK byte numbers around a lost segment',
    },
    minutes: 5,
    make: (rng, locale) => {
      const t = translator(locale)
      const size = pick(rng, [500, 1000, 1460])
      const base = pick(rng, [1, 1001, 5001])
      const lost = int(rng, 2, 3)
      const order = [1, 2, 3, 4, 5, 6].filter((s) => s !== lost)
      const acks = cumulativeAcks([...order, lost])
      const byte = (segment: number) => base + (segment - 1) * size
      return {
        statement: [
          t(
            `Un emissor TCP transmet sis segments de ${String(size)} bytes. El primer porta el número de seqüència ${String(base)}. El segment ${String(lost)} es perd, els altres arriben en ordre i el receptor confirma cadascun.`,
            `Un emisor TCP transmite seis segmentos de ${String(size)} bytes. El primero lleva el número de secuencia ${String(base)}. El segmento ${String(lost)} se pierde, los demás llegan en orden y el receptor confirma cada uno.`,
            `A TCP sender transmits six segments of ${String(size)} bytes. The first carries sequence number ${String(base)}. Segment ${String(lost)} is lost, the others arrive in order, and the receiver acknowledges each one.`,
          ),
        ],
        parts: [
          {
            ask: t(
              `Quin número de seqüència porta el segment ${String(lost)}?`,
              `¿Qué número de secuencia lleva el segmento ${String(lost)}?`,
              `What sequence number does segment ${String(lost)} carry?`,
            ),
            check: number(byte(lost), '', 0),
            solution: [
              {
                do: t(
                  'Els números de seqüència compten bytes.',
                  'Los números de secuencia cuentan bytes.',
                  'Sequence numbers count bytes.',
                ),
                eq: tex`${String(base)} + ${String(lost - 1)}\cdot ${String(size)} = ${String(byte(lost))}`,
              },
            ],
          },
          {
            ask: t(
              "Quin número d'ACK respon al segment 6?",
              '¿Qué número de ACK responde al segmento 6?',
              'What ACK number answers segment 6?',
            ),
            check: number(byte(acks[4] ?? 1), '', 0),
            solution: [
              {
                do: t(
                  `L'ACK indica el proper byte que falta. Fins que no s'ompli el forat, és ${String(byte(lost))}.`,
                  `El ACK indica el siguiente byte que falta. Hasta que se llene el hueco, es ${String(byte(lost))}.`,
                  `The ACK names the next byte missing. Until the hole is filled, that is ${String(byte(lost))}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              `El segment ${String(lost)} arriba finalment. Què confirma el receptor?`,
              `El segmento ${String(lost)} llega por fin. ¿Qué confirma el receptor?`,
              `Segment ${String(lost)} arrives at last. What does the receiver acknowledge?`,
            ),
            check: number(byte(7), '', 0),
            solution: [
              {
                do: t(
                  `Tot el que tenia retingut: ${trim(6 * size)} bytes a partir de ${String(base)}.`,
                  `Todo lo que tenía retenido: ${trim(6 * size)} bytes a partir de ${String(base)}.`,
                  `Everything it was holding: ${trim(6 * size)} bytes from ${String(base)}.`,
                ),
                eq: tex`${String(base)} + 6\cdot ${String(size)} = ${String(byte(7))}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'transport-theory',
    unit: '/transport',
    title: {
      ca: 'Conceptes de transport',
      es: 'Conceptos de transporte',
      en: 'Transport concepts',
    },
    asks: {
      ca: "Tres preguntes curtes triades d'entre cinc",
      es: 'Tres preguntas cortas elegidas entre cinco',
      en: 'Three short questions drawn from five',
    },
    minutes: 5,
    make: (rng, locale) => ({
      statement: [],
      parts: sample(rng, theory(rng, locale), 3),
    }),
  },
]
