import {
  burstClasses,
  dualBucket,
  jumpingWindow,
  leakyBucket,
  nextArrival,
  shape,
  tokenBucket,
  toleranceForAll,
} from '@/domain/policing.ts'
import type { Verdict } from '@/domain/policing.ts'
import { meanRate, peakRate } from '@/domain/rates.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { list, tn, trim } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { exact, number, until } from './types.ts'
import type { Drill, SolutionStep } from './types.ts'

const tex = String.raw

function arrivals(rng: Rng, count: number, longest: number): Array<number> {
  const times = [0]
  while (times.length < count) {
    times.push((times.at(-1) ?? 0) + int(rng, 1, longest))
  }
  return times
}

const labels = (times: ReadonlyArray<number>) =>
  times.map((t) => `${trim(t)} ms`)

const discardedAt = (steps: ReadonlyArray<{ verdict: string }>) =>
  steps.flatMap((s, i) => (s.verdict === 'discarded' ? [i] : []))

function verdictWord(verdict: Verdict, locale: Locale): string {
  const t = translator(locale)
  return verdict === 'regular'
    ? t('regular', 'regular', 'regular')
    : verdict === 'tolerated'
      ? t('tolerat', 'tolerado', 'tolerated')
      : t('descartat', 'descartado', 'discarded')
}

function bucketTrace(
  times: ReadonlyArray<number>,
  increment: number,
  limit: number,
  locale: Locale,
): Array<SolutionStep> {
  const t = translator(locale)
  let lct = times[0] ?? 0
  let level = 0
  return leakyBucket(times, increment, limit).map((s) => {
    const eq = tex`X' = ${tn(level)} - (${tn(s.t)} - ${tn(lct)}) = ${tn(s.found)}`
    const verdict =
      s.verdict === 'regular'
        ? t(
            `$X' < 0$, regular. Es reinicia $X = I = ${tn(increment)}$, LCT $= ${tn(s.lct)}$.`,
            `$X' < 0$, regular. Se reinicia $X = I = ${tn(increment)}$, LCT $= ${tn(s.lct)}$.`,
            `$X' < 0$, regular. Reset $X = I = ${tn(increment)}$, LCT $= ${tn(s.lct)}$.`,
          )
        : s.verdict === 'tolerated'
          ? t(
              tex`$0 \le X' \le L = ${tn(limit)}$, tolerat. S'actualitza $X = ${tn(s.level)}$, LCT $= ${tn(s.lct)}$.`,
              tex`$0 \le X' \le L = ${tn(limit)}$, tolerado. Se actualiza $X = ${tn(s.level)}$, LCT $= ${tn(s.lct)}$.`,
              tex`$0 \le X' \le L = ${tn(limit)}$, tolerated. Set $X = ${tn(s.level)}$, LCT $= ${tn(s.lct)}$.`,
            )
          : t(
              tex`$X' > L = ${tn(limit)}$, descartat. $X$ i LCT no canvien.`,
              tex`$X' > L = ${tn(limit)}$, descartado. $X$ y LCT no cambian.`,
              tex`$X' > L = ${tn(limit)}$, discarded. $X$ and LCT stay unchanged.`,
            )
    lct = s.lct
    level = s.level
    return { do: `**${trim(s.t)} ms.** ${verdict}`, eq }
  })
}

export const policingDrills: ReadonlyArray<Drill> = [
  {
    id: 'one-bucket',
    unit: '/policing',
    title: {
      ca: 'Leaky bucket simple',
      es: 'Leaky bucket simple',
      en: 'Single leaky bucket',
    },
    asks: {
      ca: 'Increment, paquets descartats, següent instant acceptat i regular',
      es: 'Incremento, paquetes descartados, siguiente instante aceptado y regular',
      en: 'Increment, discarded packets, next accepted and regular times',
    },
    minutes: 10,
    make: (rng, locale) => {
      const t = translator(locale)
      const bytes = pick(rng, [500, 1000, 1500])
      const { increment, limit, times } = until(
        () => ({
          // Only rates that print without rounding.
          increment: pick(rng, bytes === 1500 ? [4, 5, 6, 8] : [4, 5, 8]),
          limit: int(rng, 1, 9),
          times: arrivals(rng, 7, 6),
        }),
        (p) => {
          const steps = leakyBucket(p.times, p.increment, p.limit)
          const verdicts = steps.map((s) => s.verdict)
          const next = nextArrival(steps, p.limit)
          return (
            verdicts.includes('discarded') &&
            verdicts.includes('regular') &&
            verdicts.filter((v) => v === 'tolerated').length > 1 &&
            next.toleratedFrom > (p.times.at(-1) ?? 0)
          )
        },
      )
      const rate = (bytes * 8) / 1000 / increment
      const steps = leakyBucket(times, increment, limit)
      const next = nextArrival(steps, limit)
      const last = steps.at(-1)
      return {
        statement: [
          t(
            `Un client contracta ${trim(rate, 3)} Mbit/s i envia paquets de ${String(bytes)} bytes. El node d'accés els aplica una funció de policia amb un leaky bucket de ${String(limit)} ms de tolerància.`,
            `Un cliente contrata ${trim(rate, 3)} Mbit/s y envía paquetes de ${String(bytes)} bytes. El nodo de acceso les aplica una función de policía con un leaky bucket de ${String(limit)} ms de tolerancia.`,
            `A customer contracts ${trim(rate, 3)} Mbit/s and sends packets of ${String(bytes)} bytes. The access node polices them with a leaky bucket whose tolerance is ${String(limit)} ms.`,
          ),
          t(
            `Els paquets arriben a ${list(times, locale)} ms.`,
            `Los paquetes llegan en ${list(times, locale)} ms.`,
            `Packets arrive at ${list(times, locale)} ms.`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Quin és l'increment $I$?",
              '¿Cuál es el incremento $I$?',
              'What is the increment $I$?',
            ),
            check: exact(increment, 'ms'),
            solution: [
              {
                do: t(
                  'Divideix la mida del paquet en bits per la velocitat contractada.',
                  'Divide el tamaño del paquete en bits por la velocidad contratada.',
                  'Divide packet size in bits by the contracted rate.',
                ),
                eq: tex`I = \frac{${String(bytes)}\cdot 8}{${tn(rate, 3)}\cdot 10^6} = ${tn(increment)}\text{ ms}`,
              },
            ],
          },
          {
            ask: t(
              'Quins paquets es descarten?',
              '¿Qué paquetes se descartan?',
              'Which packets are discarded?',
            ),
            check: {
              kind: 'multi',
              options: labels(times),
              correct: discardedAt(steps),
            },
            solution: bucketTrace(times, increment, limit, locale),
          },
          {
            ask: t(
              "Quin és l'instant més aviat en què s'acceptaria el paquet següent?",
              '¿Cuál es el instante más temprano en que se aceptaría el siguiente paquete?',
              'What is the earliest time the next packet would be accepted?',
            ),
            check: exact(next.toleratedFrom, 'ms'),
            solution: [
              {
                do: t(
                  "Resol $X' = L$ fent servir l'últim paquet acceptat.",
                  "Resuelve $X' = L$ usando el último paquete aceptado.",
                  "Solve $X' = L$ using the last accepted packet.",
                ),
                eq: tex`t = \text{LCT} + X - L = ${tn(last?.lct ?? 0)} + ${tn(last?.level ?? 0)} - ${tn(limit)} = ${tn(next.toleratedFrom)}\text{ ms}`,
              },
            ],
          },
          {
            ask: t(
              'A partir de quin instant seria regular el paquet següent?',
              '¿A partir de qué instante sería regular el siguiente paquete?',
              'After what time would the next packet be regular?',
            ),
            check: exact(next.regularAfter, 'ms'),
            solution: [
              {
                do: t(
                  "Un paquet és regular només quan $X' < 0$, estrictament després que la galleda es buidi.",
                  "Un paquete es regular solo cuando $X' < 0$, estrictamente después de que la cubeta se vacíe.",
                  "A packet is regular only when $X' < 0$, strictly after the bucket empties.",
                ),
                eq: tex`t > \text{LCT} + X = ${tn(next.regularAfter)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'enough-tolerance',
    unit: '/policing',
    title: {
      ca: 'Tolerància mínima per acceptar tots els paquets',
      es: 'Tolerancia mínima para aceptar todos los paquetes',
      en: 'Minimum tolerance to pass all packets',
    },
    asks: {
      ca: 'Velocitat de pic i mitjana, policia estricta, tolerància mínima L',
      es: 'Velocidad de pico y media, policía estricta, tolerancia mínima L',
      en: 'Peak and mean rate, strict policing, minimum tolerance L',
    },
    minutes: 10,
    make: (rng, locale) => {
      const t = translator(locale)
      const { increment, times } = until(
        () => ({
          increment: pick(rng, [4, 5, 8]),
          times: arrivals(rng, 7, 7),
        }),
        (p) => {
          const strict = leakyBucket(p.times, p.increment, 0)
          const open = leakyBucket(p.times, p.increment, 1e6)
          const need = toleranceForAll(p.times, p.increment)
          return (
            strict.filter((s) => s.verdict === 'discarded').length > 1 &&
            strict.filter((s) => s.verdict === 'discarded').length < 5 &&
            // The worst packet is not simply the last one.
            open.at(-1)?.found !== need
          )
        },
      )
      const bits = 8000
      const packets = times.map((at) => ({ t: at, size: bits }))
      const strict = leakyBucket(times, increment, 0)
      const open = leakyBucket(times, increment, 1e6)
      const need = toleranceForAll(times, increment)
      const worst = open.find((s) => s.found === need)
      const gap = bits / peakRate(packets)
      const total = times.at(-1) ?? 1
      return {
        statement: [
          t(
            `Un client contracta una velocitat constant de ${trim(bits / 1000 / increment)} Mbit/s i envia paquets de 1000 bytes, que arriben a ${list(times, locale)} ms.`,
            `Un cliente contrata una velocidad constante de ${trim(bits / 1000 / increment)} Mbit/s y envía paquetes de 1000 bytes, que llegan en ${list(times, locale)} ms.`,
            `A customer contracts a constant ${trim(bits / 1000 / increment)} Mbit/s and sends packets of 1000 bytes, which arrive at ${list(times, locale)} ms.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quina és la velocitat de pic del flux?',
              '¿Cuál es la velocidad de pico del flujo?',
              'What is the peak rate of the flow?',
            ),
            check: number(peakRate(packets) / 1000, 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Divideix un paquet per la separació més curta entre arribades.',
                  'Divide un paquete por la separación más corta entre llegadas.',
                  'Divide one packet by the shortest inter-arrival gap.',
                ),
                eq: tex`\frac{8\text{ kbit}}{${tn(gap)}\text{ ms}} = ${tn(peakRate(packets) / 1000)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              'Quina és la velocitat mitjana?',
              '¿Cuál es la velocidad media?',
              'What is the mean rate?',
            ),
            check: number(meanRate(packets) / 1000, 'Mbit/s'),
            solution: [
              {
                do: t(
                  "Exclou l'últim paquet i divideix per la durada total.",
                  'Excluye el último paquete y divide por la duración total.',
                  'Exclude the last packet and divide by the total duration.',
                ),
                eq: tex`\frac{6\cdot 8}{${String(total)}} = ${tn(meanRate(packets) / 1000)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              'Amb tolerància nul·la ($L = 0$), quins paquets es descarten?',
              'Con tolerancia nula ($L = 0$), ¿qué paquetes se descartan?',
              'With zero tolerance ($L = 0$), which packets are discarded?',
            ),
            check: {
              kind: 'multi',
              options: labels(times),
              correct: discardedAt(strict),
            },
            solution: [
              {
                do: t(
                  "Calcula l'increment $I$.",
                  'Calcula el incremento $I$.',
                  'Compute the increment $I$.',
                ),
                eq: tex`I = \frac{8}{${tn(bits / 1000 / increment)}} = ${String(increment)}\text{ ms}`,
              },
              ...bucketTrace(times, increment, 0, locale),
            ],
          },
          {
            ask: t(
              'Quina és la tolerància mínima $L$ que accepta tots els paquets?',
              '¿Cuál es la tolerancia mínima $L$ que acepta todos los paquetes?',
              'What is the smallest tolerance $L$ that accepts every packet?',
            ),
            check: exact(need, 'ms'),
            solution: [
              {
                do: t(
                  `Traça la galleda acceptant tots els paquets sense condicions. Els valors d'$X'$ són ${list(
                    open.map((s) => trim(s.found)),
                    locale,
                  )}.`,
                  `Traza la cubeta aceptando todos los paquetes sin condiciones. Los valores de $X'$ son ${list(
                    open.map((s) => trim(s.found)),
                    locale,
                  )}.`,
                  `Trace the bucket accepting all packets unconditionally. The $X'$ values are ${list(
                    open.map((s) => trim(s.found)),
                    locale,
                  )}.`,
                ),
              },
              {
                do: t(
                  `Pren el màxim d'$X'$, assolit pel paquet de ${String(worst?.t ?? 0)} ms.`,
                  `Toma el máximo de $X'$, alcanzado por el paquete de ${String(worst?.t ?? 0)} ms.`,
                  `Take the maximum $X'$, reached by the packet at ${String(worst?.t ?? 0)} ms.`,
                ),
                eq: tex`L = \max X' = ${tn(need)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'two-buckets',
    unit: '/policing',
    title: {
      ca: 'Doble leaky bucket (pic i sostingut)',
      es: 'Doble leaky bucket (pico y sostenido)',
      en: 'Dual leaky bucket (peak and sustained)',
    },
    asks: {
      ca: 'Dos increments, veredictes combinats, següent arribada acceptada',
      es: 'Dos incrementos, veredictos combinados, siguiente llegada aceptada',
      en: 'Two increments, combined verdicts, next accepted arrival',
    },
    minutes: 15,
    make: (rng, locale) => {
      const t = translator(locale)
      const kbit = 12
      const p = until(
        () => {
          const a = pick(rng, [2, 3, 4])
          return {
            a,
            la: pick(rng, [0, 0.5, 1, 2]),
            b: a + pick(rng, [2, 3, 4]),
            lb: int(rng, 6, 14),
            times: arrivals(rng, 8, 5),
          }
        },
        ({ a, la, b, lb, times }) => {
          // 12/7 does not print exactly, and the rounding could turn a verdict.
          if (b === 7) {
            return false
          }
          const x = leakyBucket(times, a, la)
          const y = leakyBucket(times, b, lb)
          const onlyX = x.some(
            (s, i) =>
              s.verdict === 'discarded' && y[i]?.verdict !== 'discarded',
          )
          const onlyY = y.some(
            (s, i) =>
              s.verdict === 'discarded' && x[i]?.verdict !== 'discarded',
          )
          return onlyX && onlyY
        },
      )
      const peak = leakyBucket(p.times, p.a, p.la)
      const slow = leakyBucket(p.times, p.b, p.lb)
      const both = dualBucket(
        p.times,
        { increment: p.a, limit: p.la },
        { increment: p.b, limit: p.lb },
      )
      const nx = nextArrival(peak, p.la)
      const ny = nextArrival(slow, p.lb)
      const from = Math.max(nx.toleratedFrom, ny.toleratedFrom)
      return {
        statement: [
          t(
            `Un contracte fixa una velocitat de pic de ${trim(kbit / p.a)} Mbit/s amb ${trim(p.la)} ms de tolerància, i una velocitat sostinguda de ${trim(kbit / p.b)} Mbit/s amb ${String(p.lb)} ms de tolerància. Els paquets fan 1500 bytes.`,
            `Un contrato fija una velocidad de pico de ${trim(kbit / p.a)} Mbit/s con ${trim(p.la)} ms de tolerancia, y una velocidad sostenida de ${trim(kbit / p.b)} Mbit/s con ${String(p.lb)} ms de tolerancia. Los paquetes tienen 1500 bytes.`,
            `A contract sets a peak rate of ${trim(kbit / p.a)} Mbit/s with ${trim(p.la)} ms of tolerance, and a sustained rate of ${trim(kbit / p.b)} Mbit/s with ${String(p.lb)} ms of tolerance. Packets have 1500 bytes.`,
          ),
          t(
            `Dos leaky buckets treballen en paral·lel, cadascun amb la seva memòria. Un paquet ha de passar tots dos. Arribades: ${list(p.times, locale)} ms.`,
            `Dos leaky buckets trabajan en paralelo, cada uno con su propia memoria. Un paquete debe pasar ambos. Llegadas: ${list(p.times, locale)} ms.`,
            `Two leaky buckets work side by side, each with its own memory. A packet has to pass both. Arrivals: ${list(p.times, locale)} ms.`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Quin és l'increment de la galleda de pic $I_p$?",
              '¿Cuál es el incremento de la cubeta de pico $I_p$?',
              'What is the peak-bucket increment $I_p$?',
            ),
            check: exact(p.a, 'ms'),
            solution: [
              {
                do: t(
                  'Divideix 12 000 bits per la velocitat de pic.',
                  'Divide 12 000 bits por la velocidad de pico.',
                  'Divide 12 000 bits by the peak rate.',
                ),
                eq: tex`I_p = \frac{12\,000}{${tn(kbit / p.a)}\cdot10^6} = ${tn(p.a)}\text{ ms}`,
              },
            ],
          },
          {
            ask: t(
              "Quin és l'increment de la galleda sostinguda $I_s$?",
              '¿Cuál es el incremento de la cubeta sostenida $I_s$?',
              'What is the sustained-bucket increment $I_s$?',
            ),
            check: exact(p.b, 'ms'),
            solution: [
              {
                do: t(
                  'Divideix 12 000 bits per la velocitat sostinguda.',
                  'Divide 12 000 bits por la velocidad sostenida.',
                  'Divide 12 000 bits by the sustained rate.',
                ),
                eq: tex`I_s = \frac{12\,000}{${tn(kbit / p.b)}\cdot10^6} = ${tn(p.b)}\text{ ms}`,
              },
            ],
          },
          {
            ask: t(
              'Quins paquets es descarten?',
              '¿Qué paquetes se descartan?',
              'Which packets are discarded?',
            ),
            check: {
              kind: 'multi',
              options: labels(p.times),
              correct: both.flatMap((s, i) => (s.pass ? [] : [i])),
            },
            solution: [
              {
                do: t(
                  'Traça la galleda de **velocitat de pic** de manera independent.',
                  'Traza la cubeta de **velocidad de pico** de manera independiente.',
                  'Trace the **peak-rate** bucket independently.',
                ),
              },
              ...bucketTrace(p.times, p.a, p.la, locale),
              {
                do: t(
                  'Traça la galleda de **velocitat sostinguda** de manera independent.',
                  'Traza la cubeta de **velocidad sostenida** de manera independiente.',
                  'Trace the **sustained-rate** bucket independently.',
                ),
              },
              ...bucketTrace(p.times, p.b, p.lb, locale),
              {
                do: t(
                  `Paquets acceptats per totes dues galledes: ${list(
                    both.filter((s) => s.pass).map((s) => s.t),
                    locale,
                  )} ms.`,
                  `Paquetes aceptados por ambas cubetas: ${list(
                    both.filter((s) => s.pass).map((s) => s.t),
                    locale,
                  )} ms.`,
                  `Packets accepted by both buckets: ${list(
                    both.filter((s) => s.pass).map((s) => s.t),
                    locale,
                  )} ms.`,
                ),
              },
            ],
          },
          {
            ask: t(
              "Quin és l'instant més aviat en què s'acceptaria el paquet següent?",
              '¿Cuál es el instante más temprano en que se aceptaría el siguiente paquete?',
              'What is the earliest time the next packet would be accepted?',
            ),
            check: exact(from, 'ms'),
            solution: [
              {
                do: t(
                  `La galleda de pic accepta a partir de ${trim(nx.toleratedFrom)} ms i la sostinguda a partir de ${trim(ny.toleratedFrom)} ms. Totes dues l'han d'acceptar, així que pren l'instant més tardà.`,
                  `La cubeta de pico acepta desde ${trim(nx.toleratedFrom)} ms y la sostenida desde ${trim(ny.toleratedFrom)} ms. Ambas deben aceptarlo, así que toma el instante más tardío.`,
                  `The peak bucket accepts from ${trim(nx.toleratedFrom)} ms and the sustained bucket from ${trim(ny.toleratedFrom)} ms. Both must accept, so take the later time.`,
                ),
                eq: tex`t = \max(${tn(nx.toleratedFrom)},\ ${tn(ny.toleratedFrom)}) = ${tn(from)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'jumping-window',
    unit: '/policing',
    title: {
      ca: 'Finestra saltant amb deute',
      es: 'Ventana saltante con deuda',
      en: 'Jumping window with debt',
    },
    asks: {
      ca: 'Velocitat contractada, veredictes, deute arrossegat',
      es: 'Velocidad contratada, veredictos, deuda arrastrada',
      en: 'Contracted rate, verdicts, debt carried forward',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const make = () => {
        const times = arrivals(rng, 6, 12)
        return {
          length: pick(rng, [10, 20]),
          quota: pick(rng, [300, 400, 500]),
          tolerance: pick(rng, [100, 200]),
          packets: times.map((at) => ({ t: at, size: int(rng, 1, 4) * 100 })),
        }
      }
      const p = until(make, ({ length, quota, tolerance, packets }) => {
        const v = jumpingWindow(packets, length, quota, tolerance)
        return (
          v.some((s) => s.verdict === 'discarded') &&
          v.some((s) => s.verdict === 'tolerated') &&
          v.some((s) => s.debt > 0)
        )
      })
      const steps = jumpingWindow(p.packets, p.length, p.quota, p.tolerance)
      const indebted = steps.find((s) => s.debt > 0)
      const k = indebted?.window ?? 1
      return {
        statement: [
          t(
            `Una finestra saltant de ${String(p.length)} ms comença a 0. Cada finestra té una quota de ${String(p.quota)} bits i una tolerància de ${String(p.tolerance)} bits. Els bits acceptats per sobre de la quota s'arrosseguen com a deute a la finestra següent. Els paquets descartats no afegeixen deute.`,
            `Una ventana saltante de ${String(p.length)} ms empieza en 0. Cada ventana tiene una cuota de ${String(p.quota)} bits y una tolerancia de ${String(p.tolerance)} bits. Los bits aceptados por encima de la cuota se arrastran como deuda a la ventana siguiente. Los paquetes descartados no añaden deuda.`,
            `A jumping window of ${String(p.length)} ms starts at 0. Each window has a quota of ${String(p.quota)} bits and a tolerance of ${String(p.tolerance)} bits. Accepted bits above the quota carry over as debt to the next window. Discarded packets add no debt.`,
          ),
        ],
        table: {
          caption: t('Arribades', 'Llegadas', 'Arrivals'),
          head: [
            t('Temps, ms', 'Tiempo, ms', 'Time, ms'),
            t('Mida, bits', 'Tamaño, bits', 'Size, bits'),
          ],
          rows: p.packets.map((x) => [String(x.t), String(x.size)]),
        },
        parts: [
          {
            ask: t(
              'Quina velocitat mitjana permet el contracte?',
              '¿Qué velocidad media permite el contrato?',
              'What average rate does the contract allow?',
            ),
            check: exact(p.quota / p.length, 'kbit/s'),
            solution: [
              {
                do: t(
                  'Divideix la quota per la durada de la finestra.',
                  'Divide la cuota por la duración de la ventana.',
                  'Divide the quota by the window length.',
                ),
                eq: tex`r = \frac{${String(p.quota)}}{${String(p.length)}\text{ ms}} = ${tn(p.quota / p.length)}\text{ kbit/s}`,
              },
            ],
          },
          {
            ask: t(
              'Quins paquets es descarten?',
              '¿Qué paquetes se descartan?',
              'Which packets are discarded?',
            ),
            check: {
              kind: 'multi',
              options: labels(p.packets.map((x) => x.t)),
              correct: discardedAt(steps),
            },
            solution: steps.map((s) => ({
              do: t(
                `**${String(s.t)} ms**, finestra ${String(s.window + 1)}${s.debt > 0 ? `, que començava amb ${String(s.debt)} bits de deute` : ''}: ${verdictWord(s.verdict, locale)}.`,
                `**${String(s.t)} ms**, ventana ${String(s.window + 1)}${s.debt > 0 ? `, que empezaba con ${String(s.debt)} bits de deuda` : ''}: ${verdictWord(s.verdict, locale)}.`,
                `**${String(s.t)} ms**, window ${String(s.window + 1)}${s.debt > 0 ? `, which began with ${String(s.debt)} bits of debt` : ''}: ${verdictWord(s.verdict, locale)}.`,
              ),
              eq: tex`${String(s.used)} + ${String(s.size)} = ${String(s.used + s.size)}\ ${
                s.verdict === 'regular'
                  ? tex`\le ${String(p.quota)}`
                  : s.verdict === 'tolerated'
                    ? tex`\le ${String(p.quota + p.tolerance)}`
                    : tex`> ${String(p.quota + p.tolerance)}`
              }`,
            })),
          },
          {
            ask: t(
              `Amb quin deute comença la finestra de ${String(k * p.length)} a ${String((k + 1) * p.length)} ms?`,
              `¿Con cuánta deuda empieza la ventana de ${String(k * p.length)} a ${String((k + 1) * p.length)} ms?`,
              `How much debt does the window from ${String(k * p.length)} to ${String((k + 1) * p.length)} ms start with?`,
            ),
            check: exact(indebted?.debt ?? 0, 'bits'),
            solution: [
              {
                do: t(
                  'Resta la quota als bits acceptats en la finestra anterior.',
                  'Resta la cuota a los bits aceptados en la ventana anterior.',
                  'Subtract the quota from the bits accepted in the previous window.',
                ),
                eq: tex`${String((indebted?.debt ?? 0) + p.quota)} - ${String(p.quota)} = ${String(indebted?.debt ?? 0)}\text{ bits}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'token-bucket',
    unit: '/policing',
    title: {
      ca: 'Policia amb token bucket',
      es: 'Policía con token bucket',
      en: 'Token bucket policer',
    },
    asks: {
      ca: 'Paquets descartats i fitxes restants',
      es: 'Paquetes descartados y fichas restantes',
      en: 'Discarded packets and remaining tokens',
    },
    minutes: 7,
    make: (rng, locale) => {
      const t = translator(locale)
      const p = until(
        () => ({
          rate: pick(rng, [100, 200, 250]),
          depth: pick(rng, [1500, 2000, 3000]),
          packets: arrivals(rng, 6, 5).map((at) => ({
            t: at,
            size: pick(rng, [500, 1000, 1500]),
          })),
        }),
        ({ rate, depth, packets }) => {
          const drops = tokenBucket(packets, rate, depth).filter((s) => !s.pass)
          return drops.length > 0 && drops.length < 4
        },
      )
      const steps = tokenBucket(p.packets, p.rate, p.depth)
      const last = steps.at(-1)
      return {
        statement: [
          t(
            `Un token bucket té capacitat per a ${String(p.depth)} bytes i comença ple. Les fitxes arriben a ${trim((p.rate * 8) / 1000)} Mbit/s, és a dir, ${String(p.rate)} bytes per mil·lisegon. Un paquet només passa si la galleda conté tants bytes com el paquet.`,
            `Un token bucket tiene capacidad para ${String(p.depth)} bytes y empieza lleno. Las fichas llegan a ${trim((p.rate * 8) / 1000)} Mbit/s, es decir, ${String(p.rate)} bytes por milisegundo. Un paquete solo pasa si la cubeta contiene tantos bytes como el paquete.`,
            `A token bucket holds up to ${String(p.depth)} bytes and starts full. Tokens arrive at ${trim((p.rate * 8) / 1000)} Mbit/s, which is ${String(p.rate)} bytes per millisecond. A packet passes only if the bucket holds as many bytes as the packet.`,
          ),
        ],
        table: {
          caption: t('Arribades', 'Llegadas', 'Arrivals'),
          head: [
            t('Temps, ms', 'Tiempo, ms', 'Time, ms'),
            t('Mida, bytes', 'Tamaño, bytes', 'Size, bytes'),
          ],
          rows: p.packets.map((x) => [String(x.t), String(x.size)]),
        },
        parts: [
          {
            ask: t(
              'Quins paquets es descarten?',
              '¿Qué paquetes se descartan?',
              'Which packets are discarded?',
            ),
            check: {
              kind: 'multi',
              options: labels(p.packets.map((x) => x.t)),
              correct: steps.flatMap((s, i) => (s.pass ? [] : [i])),
            },
            solution: steps.map((s) => ({
              do: t(
                `**${String(s.t)} ms.** La galleda té ${trim(s.tokens)} bytes i el paquet en necessita ${String(s.size)}. ${s.pass ? `Passa i en deixa ${trim(s.left)}.` : 'Es descarta i no gasta res.'}`,
                `**${String(s.t)} ms.** La cubeta tiene ${trim(s.tokens)} bytes y el paquete necesita ${String(s.size)}. ${s.pass ? `Pasa y deja ${trim(s.left)}.` : 'Se descarta y no consume nada.'}`,
                `**${String(s.t)} ms.** The bucket holds ${trim(s.tokens)} bytes and the packet needs ${String(s.size)}. ${s.pass ? `It passes and leaves ${trim(s.left)}.` : 'It is discarded and takes nothing.'}`,
              ),
            })),
          },
          {
            ask: t(
              "Quants bytes de fitxes queden just després de l'últim paquet?",
              '¿Cuántos bytes de fichas quedan justo después del último paquete?',
              'How many bytes of tokens remain right after the last packet?',
            ),
            check: exact(last?.left ?? 0, 'bytes'),
            solution: [
              {
                do: t(
                  `L'última línia anterior acaba amb ${trim(last?.left ?? 0)} bytes.`,
                  `La última línea anterior termina con ${trim(last?.left ?? 0)} bytes.`,
                  `The last line above ends with ${trim(last?.left ?? 0)} bytes.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'shaping',
    unit: '/policing',
    title: {
      ca: 'Conformador amb token bucket',
      es: 'Conformador con token bucket',
      en: 'Token bucket shaper',
    },
    asks: {
      ca: 'Instants de sortida, retard màxim, mida màxima de paquet',
      es: 'Instantes de salida, retardo máximo, tamaño máximo de paquete',
      en: 'Departure times, maximum delay, maximum packet size',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const p = until(
        () => ({
          rate: pick(rng, [125, 250, 500]),
          depth: pick(rng, [1500, 2000]),
          packets: arrivals(rng, 5, 5).map((at) => ({
            t: at,
            size: pick(rng, [500, 1000, 1500]),
          })),
        }),
        ({ rate, depth, packets }) => {
          const steps = shape(packets, rate, depth) ?? []
          const late = steps.filter((s) => s.leaves > s.t)
          return (
            late.length > 1 &&
            late.length < 5 &&
            steps.some((s, i) => i > 0 && s.t < (steps[i - 1]?.leaves ?? 0))
          )
        },
      )
      const steps = shape(p.packets, p.rate, p.depth) ?? []
      const last = steps.at(-1)
      const longest = Math.max(...steps.map((s) => s.leaves - s.t))
      const slowest = steps.find((s) => s.leaves - s.t === longest)
      return {
        statement: [
          t(
            `Un encaminador conforma el seu trànsit a ${trim((p.rate * 8) / 1000)} Mbit/s amb un token bucket de ${String(p.depth)} bytes que comença ple. Les fitxes arriben a ${String(p.rate)} bytes per mil·lisegon.`,
            `Un encaminador conforma su tráfico a ${trim((p.rate * 8) / 1000)} Mbit/s con un token bucket de ${String(p.depth)} bytes que empieza lleno. Las fichas llegan a ${String(p.rate)} bytes por milisegundo.`,
            `A router shapes its traffic to ${trim((p.rate * 8) / 1000)} Mbit/s with a token bucket of ${String(p.depth)} bytes that starts full. Tokens arrive at ${String(p.rate)} bytes per millisecond.`,
          ),
          t(
            "Un paquet que troba massa poques fitxes les espera, i els que venen al darrere l'esperen a ell. Menysprea el temps de transmissió a la línia.",
            'Un paquete que encuentra demasiado pocas fichas las espera, y los que vienen detrás lo esperan a él. Desprecia el tiempo de transmisión en la línea.',
            'A packet that finds too few tokens waits for them, and those behind wait for it. Ignore the time a packet takes on the line.',
          ),
        ],
        table: {
          caption: t('Arribades', 'Llegadas', 'Arrivals'),
          head: [
            t('Temps, ms', 'Tiempo, ms', 'Time, ms'),
            t('Mida, bytes', 'Tamaño, bytes', 'Size, bytes'),
          ],
          rows: p.packets.map((x) => [String(x.t), String(x.size)]),
        },
        parts: [
          {
            ask: t(
              "Quan surt l'últim paquet?",
              '¿Cuándo sale el último paquete?',
              'When does the last packet leave?',
            ),
            check: exact(last?.leaves ?? 0, 'ms'),
            solution: steps.map((s, i) => {
              const before = steps[i - 1]
              const head = Math.max(s.t, before?.leaves ?? 0)
              const ready =
                before === undefined
                  ? p.depth
                  : Math.min(
                      p.depth,
                      before.left + p.rate * (head - before.leaves),
                    )
              const queue =
                head > s.t
                  ? t(
                      `Espera darrere l'anterior fins a ${trim(head)} ms. `,
                      `Espera detrás del anterior hasta ${trim(head)} ms. `,
                      `It waits behind the previous one until ${trim(head)} ms. `,
                    )
                  : ''
              return {
                do: t(
                  `**${String(s.t)} ms.** ${queue}Hi ha ${trim(ready)} fitxes per a ${String(s.size)} bytes. ${s.leaves > head ? `En falten ${trim(s.size - ready)}, cosa que pren ${trim(s.leaves - head)} ms més. Surt a ${trim(s.leaves)} ms amb la galleda buida.` : `Surt a ${trim(s.leaves)} ms i en queden ${trim(s.left)}.`}`,
                  `**${String(s.t)} ms.** ${queue}Hay ${trim(ready)} fichas para ${String(s.size)} bytes. ${s.leaves > head ? `Faltan ${trim(s.size - ready)}, lo que lleva ${trim(s.leaves - head)} ms más. Sale en ${trim(s.leaves)} ms con la cubeta vacía.` : `Sale en ${trim(s.leaves)} ms y quedan ${trim(s.left)}.`}`,
                  `**${String(s.t)} ms.** ${queue}There are ${trim(ready)} tokens for ${String(s.size)} bytes. ${s.leaves > head ? `${trim(s.size - ready)} are missing, which takes ${trim(s.leaves - head)} ms more. It leaves at ${trim(s.leaves)} ms with the bucket empty.` : `It leaves at ${trim(s.leaves)} ms and ${trim(s.left)} remain.`}`,
                ),
              }
            }),
          },
          {
            ask: t(
              'Quin és el retard màxim de cua?',
              '¿Cuál es el retardo máximo de cola?',
              'What is the maximum queueing delay?',
            ),
            check: exact(longest, 'ms'),
            solution: [
              {
                do: t(
                  'Pren la diferència més gran entre sortida i arribada.',
                  'Toma la mayor diferencia entre salida y llegada.',
                  'Take the largest difference between departure and arrival.',
                ),
                eq: tex`${tn(slowest?.leaves ?? 0)} - ${tn(slowest?.t ?? 0)} = ${tn(longest)}\text{ ms}`,
              },
            ],
          },
          {
            ask: t(
              'Quin és el paquet més gran que pot enviar aquest conformador?',
              '¿Cuál es el paquete más grande que puede enviar este conformador?',
              'What is the largest packet this shaper can send?',
            ),
            check: exact(p.depth, 'bytes'),
            solution: [
              {
                do: t(
                  'La galleda no conté mai més que la seva profunditat $b$, així que cap paquet més gran pot acumular mai prou fitxes.',
                  'La cubeta nunca contiene más que su profundidad $b$, así que ningún paquete mayor puede acumular nunca suficientes fichas.',
                  'The bucket never holds more than its depth $b$, so any larger packet can never accumulate enough tokens.',
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'committed-burst',
    unit: '/policing',
    title: {
      ca: "Ràfega compromesa i ràfega d'excés",
      es: 'Ráfaga comprometida y ráfaga de exceso',
      en: 'Committed and excess burst',
    },
    asks: {
      ca: 'Bc, Be, trames compromeses, marcades i descartades',
      es: 'Bc, Be, tramas comprometidas, marcadas y descartadas',
      en: 'Bc, Be, committed, marked, and dropped frames',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const p = until(
        () => ({
          cir: pick(rng, [2, 3, 4, 5]),
          eir: pick(rng, [1, 2, 3]),
          tc: pick(rng, [10, 20]),
          line: pick(rng, [10, 20]),
          bytes: pick(rng, [500, 1000, 1500]),
        }),
        ({ cir, eir, tc, line, bytes }) =>
          line > cir + eir + (bytes * 8) / 1000 / tc,
      )
      const kbit = (p.bytes * 8) / 1000
      const bc = p.cir * p.tc
      const be = p.eir * p.tc
      const total = Math.floor((p.line * p.tc) / kbit)
      const classes = burstClasses(
        Array.from({ length: total }, () => kbit),
        bc,
        be,
      )
      const n = (r: string) => classes.filter((c) => c.result === r).length
      const committed = n('committed')
      const marked = n('marked')
      return {
        statement: [
          t(
            `Un servei ofereix CIR ${String(p.cir)} Mbit/s i EIR ${String(p.eir)} Mbit/s, mesurats sobre intervals de ${String(p.tc)} ms. La línia d'accés funciona a ${String(p.line)} Mbit/s.`,
            `Un servicio ofrece CIR ${String(p.cir)} Mbit/s y EIR ${String(p.eir)} Mbit/s, medidos sobre intervalos de ${String(p.tc)} ms. La línea de acceso funciona a ${String(p.line)} Mbit/s.`,
            `A service offers CIR ${String(p.cir)} Mbit/s and EIR ${String(p.eir)} Mbit/s, measured over intervals of ${String(p.tc)} ms. The access line runs at ${String(p.line)} Mbit/s.`,
          ),
          t(
            `El client envia trames de ${String(p.bytes)} bytes seguides durant un interval sencer. Una trama que faria superar un límit al total no hi cap.`,
            `El cliente envía tramas de ${String(p.bytes)} bytes seguidas durante un intervalo completo. Una trama que haría superar un límite al total no cabe en él.`,
            `The customer sends frames of ${String(p.bytes)} bytes back to back for one whole interval. A frame that would take the total above a limit does not fit under it.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quina és la ràfega compromesa $B_c$?',
              '¿Cuál es la ráfaga comprometida $B_c$?',
              'What is the committed burst $B_c$?',
            ),
            check: exact(bc, 'kbit'),
            solution: [
              {
                do: t(
                  'Multiplica CIR per $T_c$.',
                  'Multiplica CIR por $T_c$.',
                  'Multiply CIR by $T_c$.',
                ),
                eq: tex`B_c = ${String(p.cir)}\cdot ${String(p.tc)} = ${String(bc)}\text{ kbit}`,
              },
            ],
          },
          {
            ask: t(
              "Quina és la ràfega d'excés $B_e$?",
              '¿Cuál es la ráfaga de exceso $B_e$?',
              'What is the excess burst $B_e$?',
            ),
            check: exact(be, 'kbit'),
            solution: [
              {
                do: t(
                  'Multiplica EIR per $T_c$.',
                  'Multiplica EIR por $T_c$.',
                  'Multiply EIR by $T_c$.',
                ),
                eq: tex`B_e = ${String(p.eir)}\cdot ${String(p.tc)} = ${String(be)}\text{ kbit}`,
              },
            ],
          },
          {
            ask: t(
              'Quantes trames caben dins la ràfega compromesa?',
              '¿Cuántas tramas caben dentro de la ráfaga comprometida?',
              'How many frames fit inside the committed burst?',
            ),
            check: number(committed, t('trames', 'tramas', 'frames'), 0),
            solution: [
              {
                do: t(
                  'Compta trames senceres fins a $B_c$.',
                  'Cuenta tramas enteras hasta $B_c$.',
                  'Count whole frames up to $B_c$.',
                ),
                eq: tex`\left\lfloor \frac{${String(bc)}}{${tn(kbit)}} \right\rfloor = ${String(committed)}`,
              },
            ],
          },
          {
            ask: t(
              'Quantes trames es marquen com a descartables?',
              '¿Cuántas tramas se marcan como descartables?',
              'How many frames are marked discard-eligible?',
            ),
            check: number(marked, t('trames', 'tramas', 'frames'), 0),
            solution: [
              {
                do: t(
                  'Compta trames senceres fins a $B_c + B_e$ i resta les compromeses.',
                  'Cuenta tramas enteras hasta $B_c + B_e$ y resta las comprometidas.',
                  'Count whole frames up to $B_c + B_e$ and subtract the committed ones.',
                ),
                eq: tex`\left\lfloor \frac{${String(bc + be)}}{${tn(kbit)}} \right\rfloor - ${String(committed)} = ${String(marked)}`,
              },
            ],
          },
          {
            ask: t(
              'Quan comença la primera trama descartada?',
              '¿Cuándo empieza la primera trama descartada?',
              'When does the first dropped frame start?',
            ),
            check: number(((committed + marked) * kbit) / p.line, 'ms'),
            solution: [
              {
                do: t(
                  `La precedeixen ${String(committed + marked)} trames, cadascuna de ${trim(kbit / p.line, 3)} ms a la velocitat de la línia d'accés.`,
                  `La preceden ${String(committed + marked)} tramas, cada una de ${trim(kbit / p.line, 3)} ms a la velocidad de la línea de acceso.`,
                  `${String(committed + marked)} frames precede it, each taking ${trim(kbit / p.line, 3)} ms at the access-line rate.`,
                ),
                eq: tex`${String(committed + marked)}\cdot\frac{${tn(kbit)}}{${String(p.line)}} = ${tn(((committed + marked) * kbit) / p.line, 3)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'admission',
    unit: '/policing',
    title: {
      ca: "Guany de multiplexatge i control d'admissió",
      es: 'Ganancia de multiplexación y control de admisión',
      en: 'Multiplexing gain and admission control',
    },
    asks: {
      ca: 'Velocitat de pic, velocitat mitjana, guany de multiplexatge, límits de CAC',
      es: 'Velocidad de pico, velocidad media, ganancia de multiplexación, límites de CAC',
      en: 'Peak rate, mean rate, multiplexing gain, CAC limits',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const link = pick(rng, [155, 622, 1000])
      const burst = int(rng, 2, 5) * 100
      const on = pick(rng, [20, 25, 40, 50])
      const period = on * pick(rng, [3, 4, 5])
      const peak = burst / on
      const mean = burst / period
      const other = { peak: pick(rng, [8, 10, 12]), mean: pick(rng, [2, 3, 4]) }
      const count = pick(rng, [5, 10])
      const gain = (count * (peak + other.peak)) / (count * (mean + other.mean))
      const byPeak = Math.floor(link / peak + 1e-9)
      const byMean = Math.floor(link / mean + 1e-9)
      return {
        statement: [
          t(
            `Una càmera envia una imatge de ${String(burst)} kbit cada ${String(period)} ms. Els seus paquets surten repartits uniformement durant els primers ${String(on)} ms i després resta en silenci.`,
            `Una cámara envía una imagen de ${String(burst)} kbit cada ${String(period)} ms. Sus paquetes salen repartidos uniformemente durante los primeros ${String(on)} ms y luego permanece en silencio.`,
            `A camera sends a picture of ${String(burst)} kbit every ${String(period)} ms. Its packets leave evenly spread over the first ${String(on)} ms and then it is silent.`,
          ),
          t(
            `Comparteix un enllaç de ${String(link)} Mbit/s amb passarel·les de veu que tenen un pic de ${String(other.peak)} Mbit/s i una mitjana de ${String(other.mean)} Mbit/s.`,
            `Comparte un enlace de ${String(link)} Mbit/s con pasarelas de voz que tienen un pico de ${String(other.peak)} Mbit/s y una media de ${String(other.mean)} Mbit/s.`,
            `It shares a ${String(link)} Mbit/s link with voice gateways that peak at ${String(other.peak)} Mbit/s and average ${String(other.mean)} Mbit/s.`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Quina és la velocitat de pic d'una càmera?",
              '¿Cuál es la velocidad de pico de una cámara?',
              'What is the peak rate of one camera?',
            ),
            check: number(peak, 'Mbit/s'),
            solution: [
              {
                do: t(
                  "Divideix la mida de la imatge per l'interval actiu d'enviament.",
                  'Divide el tamaño de la imagen por el intervalo activo de envío.',
                  'Divide the frame size by the active sending interval.',
                ),
                eq: tex`\frac{${String(burst)}}{${String(on)}} = ${tn(peak)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              "Quina és la velocitat mitjana d'una càmera?",
              '¿Cuál es la velocidad media de una cámara?',
              'What is the mean rate of one camera?',
            ),
            check: number(mean, 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Divideix la mida de la imatge pel període sencer.',
                  'Divide el tamaño de la imagen por el periodo completo.',
                  'Divide the frame size by the full period.',
                ),
                eq: tex`\frac{${String(burst)}}{${String(period)}} = ${tn(mean, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              `Quin és el guany de multiplexatge per a ${String(count)} càmeres i ${String(count)} passarel·les?`,
              `¿Cuál es la ganancia de multiplexación para ${String(count)} cámaras y ${String(count)} pasarelas?`,
              `What is the multiplexing gain for ${String(count)} cameras and ${String(count)} gateways?`,
            ),
            check: number(gain, ''),
            solution: [
              {
                do: t(
                  'Divideix la suma de les velocitats de pic per la suma de les velocitats mitjanes.',
                  'Divide la suma de las velocidades de pico por la suma de las velocidades medias.',
                  'Divide the sum of peak rates by the sum of mean rates.',
                ),
                eq: tex`G = \frac{${String(count)}(${tn(peak)} + ${String(other.peak)})}{${String(count)}(${tn(mean, 3)} + ${String(other.mean)})} = ${tn(gain)}`,
              },
            ],
          },
          {
            ask: t(
              'Quantes càmeres hi caben soles amb admissió per velocitat de pic?',
              '¿Cuántas cámaras caben solas con admisión por velocidad de pico?',
              'How many cameras fit alone under peak-rate admission?',
            ),
            check: number(byPeak, t('càmeres', 'cámaras', 'cameras'), 0),
            solution: [
              {
                do: t(
                  "Divideix la capacitat de l'enllaç per la velocitat de pic i arrodoneix a la baixa. No hi pot haver pèrdues.",
                  'Divide la capacidad del enlace por la velocidad de pico y redondea a la baja. No puede haber pérdidas.',
                  'Divide link capacity by the peak rate and round down. No loss can occur.',
                ),
                eq: tex`\left\lfloor \frac{${String(link)}\cdot ${String(on)}}{${String(burst)}} \right\rfloor = ${String(byPeak)}`,
              },
            ],
          },
          {
            ask: t(
              'Quantes hi caben amb admissió per velocitat mitjana?',
              '¿Cuántas caben con admisión por velocidad media?',
              'How many fit under mean-rate admission?',
            ),
            check: number(byMean, t('càmeres', 'cámaras', 'cameras'), 0),
            solution: [
              {
                do: t(
                  "Conserva la fracció exacta fins al final perquè l'arrodoniment no alteri el recompte enter. Hi caben més càmeres, amb cues i possibles pèrdues quan les ràfegues se solapen.",
                  'Conserva la fracción exacta hasta el final para que el redondeo no altere el recuento entero. Caben más cámaras, con colas y posibles pérdidas cuando las ráfagas se solapan.',
                  'Keep the exact fraction until the end so rounding does not shift the integer count. More cameras fit, with queues and possible loss when bursts overlap.',
                ),
                eq: tex`\left\lfloor \frac{${String(link)}\cdot ${String(period)}}{${String(burst)}} \right\rfloor = ${String(byMean)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
