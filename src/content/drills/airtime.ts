import { OutOfDraws, simulateDcf } from '@/domain/dcf.ts'
import { int, pick } from '@/domain/rng.ts'
import {
  ACK_BYTES,
  CTS_BYTES,
  RTS_BYTES,
  TIMING,
  amsduBytes,
  amsduCount,
  amsduExchange,
  bitsPerSymbol,
  dataBytes,
  exchange,
  frameUs,
  isOfdm,
  meanBackoffUs,
  preambleUs,
  symbols,
  throughput,
  totalUs,
  txopExchange,
  txopFrames,
} from '@/domain/wifi.ts'
import type { Exchange, Phy, Timing } from '@/domain/wifi.ts'
import { list, tn, trim } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { exact, number, until } from './types.ts'
import type { Drill, SolutionStep } from './types.ts'

const tex = String.raw
const g = (mbps: number): Phy => ({ kind: 'ofdm-g', mbps })
const b = (mbps: number): Phy => ({ kind: 'dsss-short', mbps })

function commonRule(locale: Locale): string {
  return translator(locale)(
    'La capçalera MAC i el FCS ocupen 28 bytes, LLC/SNAP 8, un ACK o CTS 14 i un RTS 20.',
    'La cabecera MAC y el FCS ocupan 28 bytes, LLC/SNAP 8, un ACK o CTS 14 y un RTS 20.',
    'MAC header and FCS take 28 bytes, LLC/SNAP 8, an ACK or CTS 14 and an RTS 20.',
  )
}

function gRule(locale: Locale): string {
  return translator(locale)(
    'Una trama 802.11g dura 26 µs més 4 µs per cada grup començat de $4R$ bits, comptant 22 bits addicionals.',
    'Una trama 802.11g dura 26 µs más 4 µs por cada grupo empezado de $4R$ bits, contando 22 bits adicionales.',
    'An 802.11g frame lasts 26 µs plus 4 µs for each started group of $4R$ bits, counting 22 extra bits.',
  )
}

function bRule(locale: Locale): string {
  return translator(locale)(
    'Una trama 802.11b té un preàmbul curt de 96 µs i després els seus bits a la velocitat de dades.',
    'Una trama 802.11b tiene un preámbulo corto de 96 µs y después sus bits a la velocidad de datos.',
    'An 802.11b frame has a short preamble of 96 µs and then its bits at the data rate.',
  )
}

function timing11g(locale: Locale): string {
  return translator(locale)(
    'DIFS és de 28 µs, SIFS de 10 µs, la ranura de 9 µs i CWmin és 15.',
    'DIFS es de 28 µs, SIFS de 10 µs, la ranura de 9 µs y CWmin es 15.',
    'DIFS is 28 µs, SIFS 10 µs, the slot 9 µs and CWmin 15.',
  )
}

function timing11b(locale: Locale): string {
  return translator(locale)(
    'DIFS és de 50 µs, SIFS de 10 µs, la ranura de 20 µs i CWmin és 31.',
    'DIFS es de 50 µs, SIFS de 10 µs, la ranura de 20 µs y CWmin es 31.',
    'DIFS is 50 µs, SIFS 10 µs, the slot 20 µs and CWmin 31.',
  )
}

const pure = (payload: number, mbps: number, rts = false): Exchange => ({
  payload,
  data: g(mbps),
  ack: g(mbps),
  control: g(6),
  timing: TIMING['11g'],
  rts,
})

const mixed = (payload: number, phy: Phy, rts = false): Exchange => ({
  payload,
  data: phy,
  ack: phy,
  control: b(2),
  timing: TIMING['11b'],
  rts,
})

function frameEq(name: string, bytes: number, phy: Phy): string {
  const total = tn(frameUs(bytes, phy))
  return isOfdm(phy)
    ? tex`T_{\text{${name}}} = ${String(preambleUs(phy.kind))} + \left\lceil\tfrac{22 + 8\cdot ${String(bytes)}}{${String(bitsPerSymbol(phy.mbps))}}\right\rceil\cdot 4 = ${String(preambleUs(phy.kind))} + ${String(symbols(bytes, phy.mbps))}\cdot 4 = ${total}\ \mu\text{s}`
    : tex`T_{\text{${name}}} = ${String(preambleUs(phy.kind))} + \tfrac{8\cdot ${String(bytes)}}{${String(phy.mbps)}} = ${total}\ \mu\text{s}`
}

function waitEq(timing: Timing): string {
  return tex`${String(timing.difs)} + \tfrac{${String(timing.cwMin)}}{2}\cdot ${String(timing.slot)} = ${tn(timing.difs + meanBackoffUs(timing))}\ \mu\text{s}`
}

function exchangeSteps(x: Exchange, locale: Locale): Array<SolutionStep> {
  const t = translator(locale)
  const wait = x.timing.difs + meanBackoffUs(x.timing)
  const data = frameUs(dataBytes(x.payload), x.data)
  const ack = frameUs(ACK_BYTES, x.ack)
  const reserve =
    x.rts === true
      ? frameUs(RTS_BYTES, x.control) +
        frameUs(CTS_BYTES, x.control) +
        2 * x.timing.sifs
      : 0
  return [
    {
      do: t(
        'DIFS més backoff mitjà.',
        'DIFS más backoff medio.',
        'DIFS plus mean backoff.',
      ),
      eq: waitEq(x.timing),
    },
    {
      do: t(
        `Càrrega útil de la trama de dades més capçaleres: ${String(x.payload)} + 28 + 8 bytes.`,
        `Carga útil de la trama de datos más cabeceras: ${String(x.payload)} + 28 + 8 bytes.`,
        `Data frame payload plus headers: ${String(x.payload)} + 28 + 8 bytes.`,
      ),
      eq: frameEq(t('dades', 'datos', 'data'), dataBytes(x.payload), x.data),
    },
    {
      do: t(
        "Durada de l'ACK (14 bytes).",
        'Duración del ACK (14 bytes).',
        'ACK duration (14 bytes).',
      ),
      eq: frameEq('ACK', ACK_BYTES, x.ack),
    },
    ...(x.rts === true
      ? [
          {
            do: t(
              'RTS (20 B) i CTS (14 B) a la velocitat de control, cadascun seguit de SIFS.',
              'RTS (20 B) y CTS (14 B) a la velocidad de control, cada uno seguido de SIFS.',
              'RTS (20 B) and CTS (14 B) at the control rate, each followed by SIFS.',
            ),
            eq: tex`\begin{aligned} T_{\text{RTS}} &= ${tn(frameUs(RTS_BYTES, x.control))} \\ T_{\text{CTS}} &= ${tn(frameUs(CTS_BYTES, x.control))} \end{aligned}`,
          },
        ]
      : []),
    {
      do: t(
        'Sumeu tots els components.',
        'Sumad todos los componentes.',
        'Sum all components.',
      ),
      eq: tex`${tn(wait)} + ${reserve > 0 ? tex`${tn(reserve)} + ` : ''}${tn(data)} + ${String(x.timing.sifs)} + ${tn(ack)} = ${tn(totalUs(exchange(x)))}\ \mu\text{s}`,
    },
  ]
}

export const airtimeDrills: ReadonlyArray<Drill> = [
  {
    id: 'one-exchange',
    unit: '/airtime',
    title: {
      ca: 'Un sol intercanvi 802.11g',
      es: 'Un solo intercambio 802.11g',
      en: 'Single 802.11g exchange',
    },
    asks: {
      ca: "Durada de trama, temps d'intercanvi, cabal efectiu i ocupació",
      es: 'Duración de trama, tiempo de intercambio, caudal efectivo y ocupación',
      en: 'Data frame duration, exchange time, throughput, occupancy',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const payload = pick(rng, [400, 600, 700, 1100, 1200, 1300, 1400])
      const mbps = pick(rng, [12, 18, 24, 36, 48, 54])
      const rate = pick(rng, [40, 50, 100, 200])
      const x = pure(payload, mbps)
      const total = totalUs(exchange(x))
      const data = frameUs(dataBytes(payload), x.data)
      return {
        statement: [
          t(
            `Una cel·la només té estacions 802.11g. Una d'elles envia paquets IP de ${String(payload)} bytes a ${String(mbps)} Mbit/s i rep els ACK a la mateixa velocitat. ${timing11g(locale)}`,
            `Una celda solo tiene estaciones 802.11g. Una de ellas envía paquetes IP de ${String(payload)} bytes a ${String(mbps)} Mbit/s y recibe los ACK a la misma velocidad. ${timing11g(locale)}`,
            `A cell has only 802.11g stations. One of them sends IP packets of ${String(payload)} bytes at ${String(mbps)} Mbit/s and gets ACKs at the same rate. ${timing11g(locale)}`,
          ),
          `${commonRule(locale)} ${gRule(locale)}`,
        ],
        parts: [
          {
            ask: t(
              'Quant dura la trama de dades?',
              '¿Cuánto dura la trama de datos?',
              'How long does the data frame last?',
            ),
            check: number(data, 'µs'),
            solution: [
              {
                do: t(
                  'Sumeu les capçaleres i arrodoniu per excés a símbols sencers.',
                  'Sumad las cabeceras y redondead por exceso a símbolos enteros.',
                  'Add the headers, then round up to whole symbols.',
                ),
                eq: frameEq(
                  t('dades', 'datos', 'data'),
                  dataBytes(payload),
                  x.data,
                ),
              },
            ],
          },
          {
            ask: t(
              "Quant dura l'intercanvi complet de mitjana?",
              '¿Cuánto dura el intercambio completo de media?',
              'How long does the whole exchange last on average?',
            ),
            check: number(total, 'µs'),
            solution: exchangeSteps(x, locale),
          },
          {
            ask: t(
              'Quin és el cabal efectiu màxim per sobre de LLC?',
              '¿Cuál es el caudal efectivo máximo por encima de LLC?',
              'What is the highest throughput above LLC?',
            ),
            check: number(throughput(payload, total), 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Només el paquet IP compta com a càrrega útil.',
                  'Solo el paquete IP cuenta como carga útil.',
                  'Only the IP packet counts as useful.',
                ),
                eq: tex`\frac{8\cdot ${String(payload)}}{${tn(total)}} = ${tn(throughput(payload, total))}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              `L'estació només necessita ${String(rate)} paquets per segon. Quin percentatge del temps ocupa el canal?`,
              `La estación solo necesita ${String(rate)} paquetes por segundo. ¿Qué porcentaje del tiempo ocupa el canal?`,
              `The station only needs ${String(rate)} packets per second. What share of the time does it occupy the channel?`,
            ),
            check: number((rate * total) / 1e4, '%'),
            solution: [
              {
                do: t(
                  'Paquets per segon multiplicat pel temps de cadascun.',
                  'Paquetes por segundo multiplicado por el tiempo de cada uno.',
                  'Packets per second times the time of each.',
                ),
                eq: tex`${String(rate)}\cdot ${tn(total)}\ \mu\text{s} = ${tn((rate * total) / 1e4)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'mixed-cell',
    unit: '/airtime',
    title: {
      ca: 'Cel·la mixta 802.11b/g',
      es: 'Celda mixta 802.11b/g',
      en: 'Mixed 802.11b/g cell',
    },
    asks: {
      ca: "Temps d'intercanvi, cabal efectiu igual i fracció de temps de canal",
      es: 'Tiempos de intercambio, caudal efectivo igual y fracción de tiempo de canal',
      en: 'Exchange times, equal throughput, channel time share',
    },
    minutes: 12,
    make: (rng, locale) => {
      const t = translator(locale)
      const payload = pick(rng, [600, 700, 1100, 1200, 1300, 1400])
      const fast = pick(rng, [12, 18, 24, 36, 54])
      const slow = pick(rng, [2, 5.5, 11])
      const xf = mixed(payload, g(fast))
      const xs = mixed(payload, b(slow))
      const tf = totalUs(exchange(xf))
      const ts = totalUs(exchange(xs))
      const each = throughput(payload, tf + ts)
      return {
        statement: [
          t(
            `L'estació G fa servir 802.11g a ${String(fast)} Mbit/s i l'estació B fa servir 802.11b a ${String(slow)} Mbit/s. Totes dues tenen sempre paquets IP de ${String(payload)} bytes per enviar i guanyen el canal amb la mateixa freqüència. Ignoreu les col·lisions.`,
            `La estación G usa 802.11g a ${String(fast)} Mbit/s y la estación B usa 802.11b a ${String(slow)} Mbit/s. Ambas tienen siempre paquetes IP de ${String(payload)} bytes para enviar y ganan el canal con la misma frecuencia. Ignorad las colisiones.`,
            `Station G uses 802.11g at ${String(fast)} Mbit/s and station B uses 802.11b at ${String(slow)} Mbit/s. Both always have IP packets of ${String(payload)} bytes to send and win the channel equally often. Ignore collisions.`,
          ),
          t(
            `Amb una estació 802.11b present, tothom adopta els seus temps. ${timing11b(locale)} Els ACK van a la velocitat de les dades. ${commonRule(locale)} ${gRule(locale)} ${bRule(locale)}`,
            `Con una estación 802.11b presente, todas adoptan sus tiempos. ${timing11b(locale)} Los ACK van a la velocidad de los datos. ${commonRule(locale)} ${gRule(locale)} ${bRule(locale)}`,
            `With an 802.11b station present, everyone uses its timing. ${timing11b(locale)} ACKs go at the rate of the data. ${commonRule(locale)} ${gRule(locale)} ${bRule(locale)}`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Quant dura un intercanvi de l'estació G?",
              '¿Cuánto dura un intercambio de la estación G?',
              'How long is one exchange of station G?',
            ),
            check: number(tf, 'µs'),
            solution: exchangeSteps(xf, locale),
          },
          {
            ask: t(
              "I un de l'estació B?",
              '¿Y uno de la estación B?',
              'And one of station B?',
            ),
            check: number(ts, 'µs'),
            solution: exchangeSteps(xs, locale),
          },
          {
            ask: t(
              'Quin cabal efectiu obté cada estació?',
              '¿Qué caudal efectivo obtiene cada estación?',
              'What throughput does each station get?',
            ),
            check: number(each, 'Mbit/s'),
            solution: [
              {
                do: t(
                  'En un cicle cadascuna envia un paquet, així que totes dues obtenen el mateix.',
                  'En un ciclo cada una envía un paquete, así que ambas obtienen lo mismo.',
                  'In one cycle each sends one packet, so both get the same.',
                ),
                eq: tex`\frac{8\cdot ${String(payload)}}{${tn(tf)} + ${tn(ts)}} = ${tn(each)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              "Quin percentatge del temps ocupa el canal l'estació B?",
              '¿Qué porcentaje del tiempo ocupa el canal la estación B?',
              'What share of the time does station B hold the channel?',
            ),
            check: number((100 * ts) / (tf + ts), '%'),
            solution: [
              {
                do: t(
                  'El seu intercanvi dividit pel cicle complet.',
                  'Su intercambio dividido entre el ciclo completo.',
                  'Its exchange over the cycle.',
                ),
                eq: tex`\frac{${tn(ts)}}{${tn(tf + ts)}} = ${tn((100 * ts) / (tf + ts))}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'reservation',
    unit: '/airtime',
    title: {
      ca: 'Sobrecàrrega de RTS/CTS',
      es: 'Sobrecarga de RTS/CTS',
      en: 'RTS/CTS overhead',
    },
    asks: {
      ca: "Durada de l'RTS, temps complet d'intercanvi i pèrdua de cabal efectiu",
      es: 'Duración del RTS, tiempo completo de intercambio y pérdida de caudal efectivo',
      en: 'RTS duration, full exchange time, throughput cost',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const payload = pick(rng, [300, 600, 700, 1100, 1400])
      const mbps = pick(rng, [18, 24, 48, 54])
      const plain = pure(payload, mbps)
      const safe = pure(payload, mbps, true)
      const tp = totalUs(exchange(plain))
      const ts = totalUs(exchange(safe))
      const rts = frameUs(RTS_BYTES, g(6))
      return {
        statement: [
          t(
            `Una estació 802.11g envia paquets IP de ${String(payload)} bytes a ${String(mbps)} Mbit/s, amb els ACK a aquesta mateixa velocitat. RTS i CTS viatgen a 6 Mbit/s perquè tothom els pugui llegir. ${timing11g(locale)}`,
            `Una estación 802.11g envía paquetes IP de ${String(payload)} bytes a ${String(mbps)} Mbit/s, con los ACK a esa misma velocidad. RTS y CTS viajan a 6 Mbit/s para que todas las estaciones puedan leerlos. ${timing11g(locale)}`,
            `An 802.11g station sends IP packets of ${String(payload)} bytes at ${String(mbps)} Mbit/s, with ACKs at that rate. RTS and CTS go at 6 Mbit/s so that everybody can read them. ${timing11g(locale)}`,
          ),
          `${commonRule(locale)} ${gRule(locale)}`,
        ],
        parts: [
          {
            ask: t(
              "Quant dura l'RTS?",
              '¿Cuánto dura el RTS?',
              'How long does the RTS last?',
            ),
            check: number(rts, 'µs'),
            solution: [
              {
                do: t(
                  '20 bytes a 6 Mbit/s.',
                  '20 bytes a 6 Mbit/s.',
                  '20 bytes at 6 Mbit/s.',
                ),
                eq: frameEq('RTS', RTS_BYTES, g(6)),
              },
            ],
          },
          {
            ask: t(
              "Quant dura l'intercanvi amb RTS/CTS?",
              '¿Cuánto dura el intercambio con RTS/CTS?',
              'How long is the exchange with RTS/CTS?',
            ),
            check: number(ts, 'µs'),
            solution: exchangeSteps(safe, locale),
          },
          {
            ask: t(
              'Quant cabal efectiu costa la reserva quan no hi ha col·lisions?',
              '¿Cuánto caudal efectivo cuesta la reserva cuando nadie colisiona?',
              'How much throughput does the reservation cost when nobody collides?',
            ),
            check: number(
              throughput(payload, tp) - throughput(payload, ts),
              'Mbit/s',
              0.02,
            ),
            solution: [
              {
                do: t(
                  `Sense reserva, l'intercanvi dura ${trim(tp)} µs.`,
                  `Sin reserva, el intercambio dura ${trim(tp)} µs.`,
                  `Without it the exchange lasts ${trim(tp)} µs.`,
                ),
                eq: tex`\frac{${String(payload * 8)}}{${tn(tp)}} - \frac{${String(payload * 8)}}{${tn(ts)}} = ${tn(throughput(payload, tp) - throughput(payload, ts))}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'txop',
    unit: '/airtime',
    title: {
      ca: "Repartiment del temps d'aire amb TXOP",
      es: 'Reparto del tiempo en el aire con TXOP',
      en: 'TXOP air-time sharing',
    },
    asks: {
      ca: 'Trames per TXOP i cabal efectiu per estació',
      es: 'Tramas por TXOP y caudal efectivo por estación',
      en: 'Frames per TXOP and station throughput',
    },
    minutes: 12,
    make: (rng, locale) => {
      const t = translator(locale)
      const limit = pick(rng, [3000, 5000, 6000])
      const payload = pick(rng, [600, 700, 1100])
      const fast = pick(rng, [24, 36, 54])
      const slow = pick(rng, [5.5, 11])
      const xf = mixed(payload, g(fast))
      const xs = mixed(payload, b(slow))
      const nf = txopFrames(xf, limit)
      const ns = txopFrames(xs, limit)
      const tf = totalUs(txopExchange(xf, nf))
      const ts = totalUs(txopExchange(xs, ns))
      const one = (x: Exchange) =>
        frameUs(dataBytes(payload), x.data) + 10 + frameUs(ACK_BYTES, x.ack)
      const fit = (x: Exchange, n: number): SolutionStep => ({
        do: t(
          `Una trama de dades, un SIFS i un ACK ocupen ${trim(one(x))} µs, i un SIFS separa cada parell del següent.`,
          `Una trama de datos, un SIFS y un ACK ocupan ${trim(one(x))} µs, y un SIFS separa cada par del siguiente.`,
          `One data frame, SIFS and ACK take ${trim(one(x))} µs, and a SIFS separates each pair from the next.`,
        ),
        eq: tex`n = \left\lfloor\frac{${String(limit)} + 10}{${tn(one(x))} + 10}\right\rfloor = ${String(n)}`,
      })
      return {
        statement: [
          t(
            `Cada estació pot retenir el canal fins a ${String(limit)} µs cada cop que el guanya. El límit compta des de la primera trama de dades fins a l'últim ACK i només s'admeten intercanvis complets.`,
            `Cada estación puede retener el canal hasta ${String(limit)} µs cada vez que lo gana. El límite cuenta desde la primera trama de datos hasta el último ACK y solo se admiten intercambios completos.`,
            `Every station may keep the channel for up to ${String(limit)} µs each time it wins it. The limit runs from the first data frame to the last ACK and only whole exchanges are allowed.`,
          ),
          t(
            `L'estació G envia en 802.11g a ${String(fast)} Mbit/s i l'estació B en 802.11b a ${String(slow)} Mbit/s. Totes dues tenen un flux continu de paquets IP de ${String(payload)} bytes i guanyen amb la mateixa freqüència. Els ACK van a la velocitat de les dades. ${timing11b(locale)} ${commonRule(locale)} ${gRule(locale)} ${bRule(locale)}`,
            `La estación G envía en 802.11g a ${String(fast)} Mbit/s y la estación B en 802.11b a ${String(slow)} Mbit/s. Ambas tienen un flujo continuo de paquetes IP de ${String(payload)} bytes y ganan con la misma frecuencia. Los ACK van a la velocidad de los datos. ${timing11b(locale)} ${commonRule(locale)} ${gRule(locale)} ${bRule(locale)}`,
            `Station G sends 802.11g at ${String(fast)} Mbit/s and station B 802.11b at ${String(slow)} Mbit/s. Both have endless IP packets of ${String(payload)} bytes and win equally often. ACKs go at the rate of the data. ${timing11b(locale)} ${commonRule(locale)} ${gRule(locale)} ${bRule(locale)}`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Quantes trames envia l'estació G en cada torn?",
              '¿Cuántas tramas envía la estación G en cada turno?',
              'How many frames does station G send per turn?',
            ),
            check: number(nf, t('trames', 'tramas', 'frames'), 0),
            solution: [fit(xf, nf)],
          },
          {
            ask: t("I l'estació B?", '¿Y la estación B?', 'And station B?'),
            check: number(ns, t('trames', 'tramas', 'frames'), 0),
            solution: [fit(xs, ns)],
          },
          {
            ask: t(
              "Quin cabal efectiu obté l'estació G?",
              '¿Qué caudal efectivo obtiene la estación G?',
              'What throughput does station G get?',
            ),
            check: number(throughput(payload * nf, tf + ts), 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Cada torn també paga DIFS i backoff una vegada.',
                  'Cada turno también paga DIFS y backoff una vez.',
                  'Each turn also pays DIFS and backoff once.',
                ),
                eq: tex`T_G = 360 + ${String(nf)}\cdot ${tn(one(xf))} + ${String(nf - 1)}\cdot 10 = ${tn(tf)} \qquad T_B = 360 + ${String(ns)}\cdot ${tn(one(xs))} + ${String(ns - 1)}\cdot 10 = ${tn(ts)}`,
              },
              {
                do: t(
                  'Els seus bits per cicle dividits per la durada del cicle.',
                  'Sus bits por ciclo divididos entre la duración del ciclo.',
                  'Its bits per cycle over the cycle.',
                ),
                eq: tex`\frac{${String(nf)}\cdot ${String(payload * 8)}}{${tn(tf + ts)}} = ${tn(throughput(payload * nf, tf + ts))}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'aggregation',
    unit: '/airtime',
    title: {
      ca: 'Agregació A-MSDU',
      es: 'Agregación A-MSDU',
      en: 'A-MSDU aggregation',
    },
    asks: {
      ca: 'Subtrames per lot, durada de la trama i cabal efectiu',
      es: 'Subtramas por lote, duración de la trama y caudal efectivo',
      en: 'Subframes per batch, frame duration, throughput',
    },
    minutes: 10,
    make: (rng, locale) => {
      const t = translator(locale)
      const payload = pick(rng, [300, 600, 700, 1100, 1300])
      const mbps = pick(rng, [24, 48, 54])
      const x = pure(payload, mbps)
      const n = amsduCount(payload)
      const body = amsduBytes(payload, n)
      const total = totalUs(amsduExchange(x, n))
      const single = totalUs(exchange(x))
      const sub = 14 + payload
      const padded = Math.ceil(sub / 4) * 4
      return {
        statement: [
          t(
            `Una estació 802.11 a ${String(mbps)} Mbit/s té una cua de paquets IP de ${String(payload)} bytes. N'agrupa tants com pot en un A-MSDU de 7935 bytes com a màxim. Cada paquet porta una subcapçalera de 14 bytes i tots tret de l'últim porten farciment fins a múltiple de 4 bytes.`,
            `Una estación 802.11 a ${String(mbps)} Mbit/s tiene una cola de paquetes IP de ${String(payload)} bytes. Agrupa tantos como puede en un A-MSDU de 7935 bytes como máximo. Cada paquete lleva una subcabecera de 14 bytes y todos salvo el último llevan relleno hasta múltiplo de 4 bytes.`,
            `An 802.11 station at ${String(mbps)} Mbit/s has a queue of IP packets of ${String(payload)} bytes. It packs as many as it can into an A-MSDU of at most 7935 bytes. Each one gets a 14-byte subheader, and all but the last are padded to a multiple of 4 bytes.`,
          ),
          t(
            `La capçalera MAC i el FCS ocupen 28 bytes i LLC/SNAP 8, comptats un sol cop per a tota la trama. Els ACK fan 14 bytes i van a la velocitat de dades. ${timing11g(locale)} ${gRule(locale)}`,
            `La cabecera MAC y el FCS ocupan 28 bytes y LLC/SNAP 8, contados una sola vez para toda la trama. Los ACK tienen 14 bytes y van a la velocidad de datos. ${timing11g(locale)} ${gRule(locale)}`,
            `The MAC header and FCS take 28 bytes and LLC/SNAP 8, counted once for the whole frame. ACKs have 14 bytes and go at the data rate. ${timing11g(locale)} ${gRule(locale)}`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quants paquets hi caben?',
              '¿Cuántos paquetes caben?',
              'How many packets fit?',
            ),
            check: number(n, t('paquets', 'paquetes', 'packets'), 0),
            solution: [
              {
                do: t(
                  `Cadascun necessita 14 + ${String(payload)} = ${String(sub)} bytes, ${String(padded)} amb farciment.`,
                  `Cada uno necesita 14 + ${String(payload)} = ${String(sub)} bytes, ${String(padded)} con relleno.`,
                  `Each needs 14 + ${String(payload)} = ${String(sub)} bytes, ${String(padded)} with padding.`,
                ),
                eq: tex`${String(n - 1)}\cdot ${String(padded)} + ${String(sub)} = ${String(body)} \le 7935`,
              },
            ],
          },
          {
            ask: t(
              'Quant dura la trama de dades agregada?',
              '¿Cuánto dura la trama de datos agregada?',
              'How long does the aggregated data frame last?',
            ),
            check: number(frameUs(dataBytes(body), g(mbps)), 'µs'),
            solution: [
              {
                do: t(
                  `Una capçalera MAC i una LLC per a tot el lot: ${String(body)} + 28 + 8 bytes.`,
                  `Una cabecera MAC y una LLC para todo el lote: ${String(body)} + 28 + 8 bytes.`,
                  `One MAC and one LLC header for the whole batch: ${String(body)} + 28 + 8 bytes.`,
                ),
                eq: frameEq(
                  t('dades', 'datos', 'data'),
                  dataBytes(body),
                  g(mbps),
                ),
              },
            ],
          },
          {
            ask: t(
              'Quin cabal efectiu proporciona?',
              '¿Qué caudal efectivo proporciona?',
              'What throughput does that give?',
            ),
            check: number(throughput(payload * n, total), 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Un sol DIFS, un backoff mitjà i un ACK.',
                  'Un solo DIFS, un backoff medio y un ACK.',
                  'One DIFS, one mean backoff, one ACK.',
                ),
                eq: tex`\frac{${String(n)}\cdot ${String(payload * 8)}}{${tn(total)}} = ${tn(throughput(payload * n, total))}\text{ Mbit/s}`,
              },
              {
                do: t(
                  `Enviats d'un en un, els mateixos paquets assoleixen ${trim(throughput(payload, single))} Mbit/s.`,
                  `Enviados de uno en uno, los mismos paquetes alcanzan ${trim(throughput(payload, single))} Mbit/s.`,
                  `Sent one by one, the same packets reach ${trim(throughput(payload, single))} Mbit/s.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'through-the-ap',
    unit: '/airtime',
    title: {
      ca: "Flux en dos salts a través de l'AP",
      es: 'Flujo en dos saltos a través del AP',
      en: 'Two-hop flow through the AP',
    },
    asks: {
      ca: "Taxa de paquets, temps d'aire en dos salts i ocupació del canal",
      es: 'Tasa de paquetes, tiempo en el aire en dos saltos y ocupación del canal',
      en: 'Packet rate, two-hop air time, channel occupancy',
    },
    minutes: 10,
    make: (rng, locale) => {
      const t = translator(locale)
      const payload = pick(rng, [600, 700, 1200, 1400])
      const up = pick(rng, [24, 36, 54])
      const down = pick(rng, [12, 18, 24])
      const video = pick(rng, [1, 2, 3])
      const a = totalUs(exchange(pure(payload, up)))
      const c = totalUs(exchange(pure(payload, down)))
      const pps = (video * 1e6) / (payload * 8)
      const share = (pps * (a + c)) / 1e6
      return {
        statement: [
          t(
            `L'estació 1 emet un vídeo de ${String(video)} Mbit/s cap a l'estació 2. Totes dues estan associades al mateix punt d'accés (AP) en una cel·la només amb 802.11g. L'estació 1 transmet a ${String(up)} Mbit/s i l'AP arriba a l'estació 2 a ${String(down)} Mbit/s. Els paquets IP són de ${String(payload)} bytes.`,
            `La estación 1 emite un vídeo de ${String(video)} Mbit/s hacia la estación 2. Ambas están asociadas al mismo punto de acceso (AP) en una celda solo con 802.11g. La estación 1 transmite a ${String(up)} Mbit/s y el AP llega a la estación 2 a ${String(down)} Mbit/s. Los paquetes IP son de ${String(payload)} bytes.`,
            `Station 1 streams a ${String(video)} Mbit/s video to station 2. Both belong to the same access point, in a cell with only 802.11g. Station 1 transmits at ${String(up)} Mbit/s. The access point reaches station 2 at ${String(down)} Mbit/s. IP packets have ${String(payload)} bytes.`,
          ),
          t(
            `${timing11g(locale)} Els ACK van a la velocitat de dades. ${commonRule(locale)} ${gRule(locale)}`,
            `${timing11g(locale)} Los ACK van a la velocidad de datos. ${commonRule(locale)} ${gRule(locale)}`,
            `${timing11g(locale)} ACKs go at the data rate. ${commonRule(locale)} ${gRule(locale)}`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quants paquets per segon genera el vídeo?',
              '¿Cuántos paquetes por segundo genera el vídeo?',
              'How many packets per second does the video produce?',
            ),
            check: number(pps, t('paquets/s', 'paquetes/s', 'packets/s')),
            solution: [
              {
                do: t(
                  'Velocitat dividida per la mida del paquet.',
                  'Velocidad dividida entre el tamaño del paquete.',
                  'Rate over packet size.',
                ),
                eq: tex`\frac{${String(video)}\cdot 10^6}{8\cdot ${String(payload)}} = ${tn(pps)}`,
              },
            ],
          },
          {
            ask: t(
              "Quant temps d'aire consumeix cada paquet en total?",
              '¿Cuánto tiempo en el aire consume cada paquete en total?',
              'How much air time does each packet use in all?',
            ),
            check: number(a + c, 'µs'),
            solution: [
              {
                do: t(
                  `Travessa l'aire dues vegades. De l'estació 1 a l'AP a ${String(up)} Mbit/s triga ${trim(a)} µs i el segon salt a ${String(down)} Mbit/s triga ${trim(c)} µs.`,
                  `Cruza el aire dos veces. De la estación 1 al AP a ${String(up)} Mbit/s tarda ${trim(a)} µs y el segundo salto a ${String(down)} Mbit/s tarda ${trim(c)} µs.`,
                  `It crosses the air twice. Station 1 to the access point at ${String(up)} Mbit/s takes ${trim(a)} µs and the second hop at ${String(down)} Mbit/s takes ${trim(c)} µs.`,
                ),
                eq: tex`${tn(a)} + ${tn(c)} = ${tn(a + c)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: t(
              'Quin percentatge del canal ocupa el vídeo?',
              '¿Qué porcentaje del canal ocupa el vídeo?',
              'What share of the channel does the video use?',
            ),
            check: number(share * 100, '%'),
            solution: [
              {
                do: t(
                  'Paquets per segon multiplicat pel temps per paquet.',
                  'Paquetes por segundo multiplicado por el tiempo por paquete.',
                  'Packets per second times time per packet.',
                ),
                eq: tex`${tn(pps)}\cdot ${tn(a + c)}\ \mu\text{s} = ${tn(share * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'dcf-sequence',
    unit: '/airtime',
    title: {
      ca: 'Traça de backoff i col·lisions en DCF',
      es: 'Traza de backoff y colisiones en DCF',
      en: 'DCF backoff and collision trace',
    },
    asks: {
      ca: 'Instant de col·lisió, ordre de transmissió i instant final',
      es: 'Instante de colisión, orden de transmisión e instante final',
      en: 'Collision time, transmission order, finishing time',
    },
    minutes: 12,
    make: (rng, locale) => {
      const t = translator(locale)
      const timing = {
        difs: pick(rng, [40, 50]),
        sifs: 10,
        data: pick(rng, [150, 200, 300]),
        ack: pick(rng, [30, 40, 50]),
      }
      const names = [
        t('Estació 1', 'Estación 1', 'Station 1'),
        t('Estació 2', 'Estación 2', 'Station 2'),
        t('Estació 3', 'Estación 3', 'Station 3'),
      ]
      const make = () => {
        const stations = names.map((id, i) => ({
          id,
          arrivals: [i === 0 ? 0 : int(rng, 6, 30) * 10],
          backoffs: Array.from({ length: 5 }, () => int(rng, 1, 8) * 20),
        }))
        return stations
      }
      const simulate = (stations: ReturnType<typeof make>) => {
        try {
          return simulateDcf(stations, timing)
        } catch (error) {
          if (error instanceof OutOfDraws) {
            return undefined
          }
          throw error
        }
      }
      const stations = until(make, (s) => {
        const r = simulate(s)
        return (
          r !== undefined &&
          r.busy.filter((x) => x.kind === 'collision').length === 1 &&
          r.draws.length >= 4
        )
      })
      const run = simulateDcf(stations, timing)
      const crash = run.busy.find((x) => x.kind === 'collision')
      const order = run.busy
        .filter((x) => x.kind === 'success')
        .map((x) => x.stations[0] ?? '')
      const used = (id: string) => run.draws.filter((d) => d.id === id)
      return {
        statement: [
          t(
            `Tres estacions comparteixen un canal amb accés bàsic. DIFS és de ${String(timing.difs)} µs, SIFS de ${String(timing.sifs)}, cada trama de dades dura ${String(timing.data)} i cada ACK ${String(timing.ack)} µs. La propagació és instantània.`,
            `Tres estaciones comparten un canal con acceso básico. DIFS es de ${String(timing.difs)} µs, SIFS de ${String(timing.sifs)}, cada trama de datos dura ${String(timing.data)} y cada ACK ${String(timing.ack)} µs. La propagación es instantánea.`,
            `Three stations share a channel with basic access. DIFS is ${String(timing.difs)} µs, SIFS ${String(timing.sifs)}, every data frame ${String(timing.data)} and every ACK ${String(timing.ack)} µs. Propagation is instantaneous.`,
          ),
          t(
            "Una trama que troba el canal lliure durant un DIFS surt de seguida. Qualsevol altra trama tria un backoff. Després d'una col·lisió no hi ha ACK, i les estacions implicades esperen DIFS i un nou backoff.",
            'Una trama que encuentra el canal libre durante un DIFS sale enseguida. Cualquier otra trama elige un backoff. Tras una colisión no hay ACK, y las estaciones implicadas esperan DIFS y un nuevo backoff.',
            'A frame that finds the channel idle for a DIFS goes straight out. Any other frame draws a backoff. After a collision there is no ACK, and the stations involved wait DIFS and a new backoff.',
          ),
        ],
        table: {
          caption: t(
            'Cada estació té una trama',
            'Cada estación tiene una trama',
            'Each station has one frame',
          ),
          head: [
            t('Estació', 'Estación', 'Station'),
            t(
              'Arribada de la trama, µs',
              'Llegada de la trama, µs',
              'Frame arrives, µs',
            ),
            t(
              'Backoffs triats, µs',
              'Backoffs elegidos, µs',
              'Backoffs drawn, µs',
            ),
          ],
          rows: stations.map((s) => [
            s.id,
            String(s.arrivals[0] ?? 0),
            used(s.id).length === 0
              ? t('no en cal cap', 'no hace falta', 'none needed')
              : used(s.id)
                  .map((d) => String(d.value))
                  .join(t(', després ', ', después ', ', then ')),
          ]),
        },
        parts: [
          {
            ask: t(
              'Quan comença la col·lisió?',
              '¿Cuándo empieza la colisión?',
              'When does the collision start?',
            ),
            check: exact(crash?.from ?? 0, 'µs'),
            solution: run.busy
              .slice(0, crash === undefined ? 0 : run.busy.indexOf(crash) + 1)
              .map((x) => ({
                do:
                  x.kind === 'collision'
                    ? t(
                        `**${trim(x.from)} µs.** ${list(x.stations, locale)} arriben a zero alhora i col·lideixen fins a ${trim(x.to)} µs.`,
                        `**${trim(x.from)} µs.** ${list(x.stations, locale)} llegan a cero a la vez y colisionan hasta ${trim(x.to)} µs.`,
                        `**${trim(x.from)} µs.** ${list(x.stations, locale)} reach zero together and collide until ${trim(x.to)} µs.`,
                      )
                    : t(
                        `**De ${trim(x.from)} a ${trim(x.to)} µs.** ${x.stations[0] ?? ''} envia i rep el seu ACK.${x.frozen.length === 0 ? '' : ` En espera: ${x.frozen.map((f) => `${f.id} amb ${trim(f.left)} µs pendents`).join(', ')}.`}`,
                        `**De ${trim(x.from)} a ${trim(x.to)} µs.** ${x.stations[0] ?? ''} envía y recibe su ACK.${x.frozen.length === 0 ? '' : ` En espera: ${x.frozen.map((f) => `${f.id} con ${trim(f.left)} µs pendientes`).join(', ')}.`}`,
                        `**${trim(x.from)} to ${trim(x.to)} µs.** ${x.stations[0] ?? ''} sends and gets its ACK.${x.frozen.length === 0 ? '' : ` Waiting: ${x.frozen.map((f) => `${f.id} with ${trim(f.left)} µs left`).join(', ')}.`}`,
                      ),
              })),
          },
          {
            ask: t(
              "Quina estació és l'última a transmetre amb èxit?",
              '¿Qué estación es la última en transmitir con éxito?',
              'Which station is the last to succeed?',
            ),
            check: {
              kind: 'choice',
              options: names,
              correct: names.indexOf(order.at(-1) ?? ''),
            },
            solution: [
              {
                do: t(
                  `Els èxits es produeixen en aquest ordre: ${list(order, locale)}.`,
                  `Los éxitos se producen en este orden: ${list(order, locale)}.`,
                  `Successes come in this order: ${list(order, locale)}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              "Quan acaba l'últim ACK?",
              '¿Cuándo termina el último ACK?',
              'When does the last ACK end?',
            ),
            check: exact(run.end, 'µs'),
            solution: run.busy
              .slice(crash === undefined ? 0 : run.busy.indexOf(crash) + 1)
              .map((x) => ({
                do: t(
                  `**De ${trim(x.from)} a ${trim(x.to)} µs.** ${x.stations[0] ?? ''} envia i rep el seu ACK.`,
                  `**De ${trim(x.from)} a ${trim(x.to)} µs.** ${x.stations[0] ?? ''} envía y recibe su ACK.`,
                  `**${trim(x.from)} to ${trim(x.to)} µs.** ${x.stations[0] ?? ''} sends and gets its ACK.`,
                ),
              })),
          },
        ],
      }
    },
  },
]
