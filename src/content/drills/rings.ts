import {
  linkLoads,
  maxMinFair,
  minimumPlusEqual,
  proportionalToMinimum,
  ringFairness,
  ringPath,
} from '@/domain/fair.ts'
import type { FairRound, RingFlow } from '@/domain/fair.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { list, tn, trim } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { exact, number, until } from './types.ts'
import type { Drill, SolutionStep } from './types.ts'

const tex = String.raw
const NODES = ['A', 'B', 'C', 'D', 'E', 'F'] as const
const name = (i: number) => NODES[i] ?? ''
const spanName = (id: string, locale: Locale) =>
  id
    .split('>')
    .map((n) => name(Number(n)))
    .join(locale === 'en' ? ' to ' : ' a ')

function roundSteps(
  rounds: ReadonlyArray<FairRound>,
  label: (link: string) => string,
  flow: (id: string) => string,
  locale: Locale,
  weighted = false,
): Array<SolutionStep> {
  const t = translator(locale)
  return rounds.map((r) => {
    const fixedText = r.fixed
      .map((f) =>
        t(
          `${flow(f.id)} a ${trim(f.rate)}`,
          `${flow(f.id)} en ${trim(f.rate)}`,
          `${flow(f.id)} at ${trim(f.rate)}`,
        ),
      )
      .join(', ')
    return {
      do: t(
        `${label(r.link)} és el més restrictiu: queden ${trim(r.residual)} i ofereix ${trim(r.share)} per ${weighted ? 'unitat de pes' : 'flux'}. Això fixa ${fixedText}.`,
        `${label(r.link)} es el más restrictivo: quedan ${trim(r.residual)} y ofrece ${trim(r.share)} por ${weighted ? 'unidad de peso' : 'flujo'}. Esto fija ${fixedText}.`,
        `${label(r.link)} is the tightest: ${trim(r.residual)} left offers ${trim(r.share)} per ${weighted ? 'unit of weight' : 'flow'}. That settles ${fixedText}.`,
      ),
    }
  })
}

function randomFlows(rng: Rng): Array<RingFlow> {
  return Array.from({ length: 4 }, (_, i) => {
    const from = int(rng, 0, 4)
    return {
      id: String(i + 1),
      from,
      to: (from + int(rng, 1, 4)) % 5,
      direction: rng() < 0.7 ? ('cw' as const) : ('ccw' as const),
    }
  })
}

export const ringDrills: ReadonlyArray<Drill> = [
  {
    id: 'two-links',
    unit: '/rings',
    title: {
      ca: 'Repartiment max-min en tres enllaços',
      es: 'Reparto max-min en tres enlaces',
      en: 'Max-min shares over three links',
    },
    asks: {
      ca: 'Primer repartiment igualitari i després amb un pes',
      es: 'Primero reparto igualitario y después con un peso',
      en: 'Equal shares first, then with a weight',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const p = until(
        () => ({
          caps: [int(rng, 2, 9), int(rng, 2, 9), int(rng, 6, 15)].map(
            (v) => v * 60,
          ),
          weight: pick(rng, [2, 3]),
        }),
        ({ caps }) => new Set(caps).size === 3,
      )
      const links = p.caps.map((capacity, i) => ({
        id: `L${String(i + 1)}`,
        capacity,
      }))
      const flows = [
        { id: 'f1', links: ['L1'] },
        { id: 'f2', links: ['L1', 'L2', 'L3'] },
        { id: 'f3', links: ['L2', 'L3'] },
        { id: 'f4', links: ['L3'] },
      ]
      const equal = maxMinFair(links, flows)
      const heavy = maxMinFair(
        links,
        flows.map((f) => (f.id === 'f2' ? { ...f, weight: p.weight } : f)),
      )
      const label = (id: string) =>
        t(
          `L'enllaç ${id.slice(1)}`,
          `El enlace ${id.slice(1)}`,
          `Link ${id.slice(1)}`,
        )
      const flow = (id: string) =>
        t(
          `el flux ${id.slice(1)}`,
          `el flujo ${id.slice(1)}`,
          `flow ${id.slice(1)}`,
        )
      const rate = (id: string, from = equal) => from.rates.get(id) ?? 0
      return {
        statement: [
          t(
            `Tres enllaços en sèrie tenen ${list(p.caps, locale)} Mbit/s. El flux 1 fa servir l'enllaç 1. El flux 2 els fa servir tots tres. El flux 3 fa servir els enllaços 2 i 3. El flux 4 fa servir l'enllaç 3. Tots els fluxos tenen sempre dades per enviar.`,
            `Tres enlaces en serie tienen ${list(p.caps, locale)} Mbit/s. El flujo 1 usa el enlace 1. El flujo 2 usa los tres. El flujo 3 usa los enlaces 2 y 3. El flujo 4 usa el enlace 3. Todos los flujos tienen siempre datos para enviar.`,
            `Three links in a row have ${list(p.caps, locale)} Mbit/s. Flow 1 uses link 1. Flow 2 uses all three. Flow 3 uses links 2 and 3. Flow 4 uses link 3. Every flow always has data to send.`,
          ),
        ],
        parts: [
          ...flows.map((f) => {
            const n = f.id.slice(1)
            return {
              ask: t(
                `Cabal just max-min del flux ${n}?`,
                `¿Caudal justo max-min del flujo ${n}?`,
                `Max-min fair rate of flow ${n}?`,
              ),
              check: number(rate(f.id), 'Mbit/s'),
              solution:
                f.id === 'f1'
                  ? roundSteps(equal.rounds, label, flow, locale)
                  : [
                      {
                        do: t(
                          `A partir de les mateixes rondes, ${trim(rate(f.id))} Mbit/s.`,
                          `A partir de las mismas rondas, ${trim(rate(f.id))} Mbit/s.`,
                          `From the same rounds, ${trim(rate(f.id))} Mbit/s.`,
                        ),
                      },
                    ],
            }
          }),
          {
            ask: t(
              `El flux 2 ara té pes ${String(p.weight)} i els altres pes 1. Quin cabal obté el flux 2?`,
              `El flujo 2 ahora tiene peso ${String(p.weight)} y los demás peso 1. ¿Qué caudal obtiene el flujo 2?`,
              `Flow 2 now has weight ${String(p.weight)} and the others weight 1. What does flow 2 get?`,
            ),
            check: number(rate('f2', heavy), 'Mbit/s'),
            solution: roundSteps(heavy.rounds, label, flow, locale, true),
          },
        ],
      }
    },
  },
  {
    id: 'ring-cut',
    unit: '/rings',
    title: {
      ca: "Anell doble abans i després d'un tall",
      es: 'Anillo doble antes y después de un corte',
      en: 'Dual ring before and after a cut',
    },
    asks: {
      ca: 'Cabals intactes, camí de loopback i cabals després del tall',
      es: 'Caudales intactos, camino de loopback y caudales tras el corte',
      en: 'Intact rates, loopback path, post-cut rates',
    },
    minutes: 14,
    make: (rng, locale) => {
      const t = translator(locale)
      const capacity = pick(rng, [10, 12, 60, 100])
      const p = until(
        () => ({ flows: randomFlows(rng), cut: int(rng, 0, 4) }),
        ({ flows, cut }) => {
          const a = ringFairness(5, capacity, flows)
          const b = ringFairness(5, capacity, flows, cut)
          const wrapped = b.paths.filter(
            (path, i) => path.length > (a.paths[i]?.length ?? 0) + 1,
          )
          return (
            a.rounds.length > 1 &&
            wrapped.length >= 1 &&
            new Set(flows.map((f) => `${String(f.from)}${String(f.to)}`))
              .size === 4 &&
            b.rates.get('1') !== a.rates.get('1')
          )
        },
      )
      const before = ringFairness(5, capacity, p.flows)
      const after = ringFairness(5, capacity, p.flows, p.cut)
      const broken = p.flows.find(
        (f) => ringPath(f, 5, p.cut).join() !== ringPath(f, 5).join(),
      )
      const pathOf = (f: RingFlow, cut?: number) =>
        ringPath(f, 5, cut).map(name).join('-')
      const linkLabel = (id: string) =>
        t(
          `L'enllaç ${spanName(id, locale)}`,
          `El enlace ${spanName(id, locale)}`,
          spanName(id, locale),
        )
      const flow = (id: string) =>
        t(`el flux ${id}`, `el flujo ${id}`, `flow ${id}`)
      const least = Math.min(...before.rates.values())
      const cutName = `${name(p.cut)}-${name((p.cut + 1) % 5)}`
      const brokenPath = broken === undefined ? '' : pathOf(broken, p.cut)
      return {
        statement: [
          t(
            `Cinc nodes A, B, C, D i E formen un anell doble. Un anell gira en sentit horari (A, B, C, D, E, A) i l'altre en sentit antihorari. Cadascun transporta ${String(capacity)} Gbit/s en cada tram, i la capacitat es reparteix amb equitat max-min.`,
            `Cinco nodos A, B, C, D y E forman un anillo doble. Un anillo gira en sentido horario (A, B, C, D, E, A) y el otro en sentido antihorario. Cada uno transporta ${String(capacity)} Gbit/s en cada tramo, y la capacidad se reparte con equidad max-min.`,
            `Five nodes A, B, C, D and E form a double ring. One ring turns clockwise (A, B, C, D, E, A), the other the opposite way. Each carries ${String(capacity)} Gbit/s on every span, and capacity is shared max-min fairly.`,
          ),
          t(
            "Quan es talla un tram, els dos nodes adjacents retornen el trànsit per loopback cap a l'altre anell. Cada trama surt de l'anell en arribar al seu destí.",
            'Cuando se corta un tramo, los dos nodos adyacentes devuelven el tráfico por loopback hacia el otro anillo. Cada trama sale del anillo al llegar a su destino.',
            'When a span is cut, the two nodes beside it loop traffic back onto the other ring. A frame leaves the ring when it reaches its destination.',
          ),
        ],
        table: {
          caption: t('Fluxos', 'Flujos', 'Flows'),
          head: [
            t('Flux', 'Flujo', 'Flow'),
            t('Origen, destí', 'Origen, destino', 'From, to'),
            t('Camí', 'Camino', 'Path'),
          ],
          rows: p.flows.map((f) => [
            f.id,
            `${name(f.from)}, ${name(f.to)}`,
            pathOf(f),
          ]),
        },
        parts: [
          {
            ask: t(
              "Amb l'anell intacte, quin cabal obté el flux més lent?",
              'Con el anillo intacto, ¿qué caudal obtiene el flujo más lento?',
              'With the ring intact, what does the slowest flow get?',
            ),
            check: number(least, 'Gbit/s'),
            solution: roundSteps(before.rounds, linkLabel, flow, locale),
          },
          {
            ask: t('I el flux 1?', '¿Y el flujo 1?', 'And flow 1?'),
            check: number(before.rates.get('1') ?? 0, 'Gbit/s'),
            solution: [
              {
                do: t(
                  `A partir de les rondes anteriors, ${trim(before.rates.get('1') ?? 0)} Gbit/s.`,
                  `A partir de las rondas anteriores, ${trim(before.rates.get('1') ?? 0)} Gbit/s.`,
                  `From the rounds above, ${trim(before.rates.get('1') ?? 0)} Gbit/s.`,
                ),
              },
            ],
          },
          {
            ask: t(
              `Es talla el tram ${cutName}. Quin camí segueix ara el flux ${broken?.id ?? '1'}?`,
              `Se corta el tramo ${cutName}. ¿Qué camino sigue ahora el flujo ${broken?.id ?? '1'}?`,
              `The span ${cutName} is cut. What path does flow ${broken?.id ?? '1'} follow now?`,
            ),
            check: {
              kind: 'text',
              answer: brokenPath,
              hint: t('com A-B-A-E', 'como A-B-A-E', 'like A-B-A-E'),
            },
            solution: [
              {
                do: t(
                  `Viatja cap al tall, gira cua al node adjacent i fa la volta per l'altre anell: ${brokenPath}.`,
                  `Viaja hacia el corte, da la vuelta en el nodo adyacente y rodea por el otro anillo: ${brokenPath}.`,
                  `It travels towards the cut, turns back at the node beside it and goes round the other ring: ${brokenPath}.`,
                ),
              },
            ],
          },
          {
            ask: t(
              'Quin cabal obté el flux 1 després del tall?',
              '¿Qué caudal obtiene el flujo 1 tras el corte?',
              'What does flow 1 get after the cut?',
            ),
            check: number(after.rates.get('1') ?? 0, 'Gbit/s'),
            solution: [
              {
                do: t(
                  `Els camins són ara ${p.flows.map((f) => `${f.id}: ${pathOf(f, p.cut)}`).join('; ')}.`,
                  `Los caminos son ahora ${p.flows.map((f) => `${f.id}: ${pathOf(f, p.cut)}`).join('; ')}.`,
                  `The paths are now ${p.flows.map((f) => `${f.id}: ${pathOf(f, p.cut)}`).join('; ')}.`,
                ),
              },
              ...roundSteps(after.rounds, linkLabel, flow, locale),
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ring-recover',
    unit: '/rings',
    title: {
      ca: 'Recuperar cabals a partir de les càrregues dels enllaços',
      es: 'Recuperar caudales a partir de las cargas de los enlaces',
      en: 'Recovering flow rates from link loads',
    },
    asks: {
      ca: 'Cabals després del tall i càrrega màxima prèvia al tall',
      es: 'Caudales tras el corte y carga máxima previa al corte',
      en: 'Post-cut flow rates and pre-cut peak link load',
    },
    minutes: 10,
    make: (rng, locale) => {
      const t = translator(locale)
      const nodes = 6
      const solve = (
        paths: ReadonlyArray<ReadonlyArray<number>>,
        rates: ReadonlyArray<number>,
      ) => {
        // Peel the links: one with a single unknown flow gives its rate.
        const loads = linkLoads(paths, rates)
        const known = new Map<number, number>()
        const steps: Array<SolutionStep> = []
        let usedSubtraction = false
        const crossing = [...loads].map(([id, load]) => ({
          id,
          load,
          flows: paths.flatMap((path, i) =>
            path.some(
              (node, k) =>
                k > 0 && `${String(path[k - 1])}>${String(node)}` === id,
            )
              ? [i]
              : [],
          ),
        }))
        for (;;) {
          const next = crossing.find(
            (l) => l.flows.filter((f) => !known.has(f)).length === 1,
          )
          const flow = next?.flows.find((f) => !known.has(f))
          if (next === undefined || flow === undefined) {
            break
          }
          const settled = next.flows.filter((f) => f !== flow)
          const rate =
            next.load - settled.reduce((s, f) => s + (known.get(f) ?? 0), 0)
          known.set(flow, rate)
          if (settled.length > 0) {
            usedSubtraction = true
          }
          const settledList = list(
            settled.map((f) => f + 1),
            locale,
          )
          const link = spanName(next.id, locale)
          steps.push({
            do:
              settled.length === 0
                ? t(
                    `Només el flux ${String(flow + 1)} fa servir l'enllaç ${link}, de manera que transporta ${String(rate)} Gbit/s.`,
                    `Solo el flujo ${String(flow + 1)} usa el enlace ${link}, de modo que transporta ${String(rate)} Gbit/s.`,
                    `Only flow ${String(flow + 1)} uses ${link}, so it carries ${String(rate)} Gbit/s.`,
                  )
                : t(
                    `L'enllaç ${link} transporta ${String(next.load)} Gbit/s. En restar ${settled.length === 1 ? 'el flux' : 'els fluxos'} ${settledList} queden ${String(rate)} Gbit/s per al flux ${String(flow + 1)}.`,
                    `El enlace ${link} transporta ${String(next.load)} Gbit/s. Al restar ${settled.length === 1 ? 'el flujo' : 'los flujos'} ${settledList} quedan ${String(rate)} Gbit/s para el flujo ${String(flow + 1)}.`,
                    `${link} carries ${String(next.load)} Gbit/s. Subtracting ${settled.length === 1 ? 'flow' : 'flows'} ${settledList} leaves ${String(rate)} Gbit/s for flow ${String(flow + 1)}.`,
                  ),
          })
        }
        return { loads, known, steps, usedSubtraction }
      }
      const p = until(
        () => {
          const cut = int(rng, 0, nodes - 1)
          const flows = Array.from({ length: 3 }, (_, i): RingFlow => {
            const from = int(rng, 0, nodes - 1)
            const direction = rng() < 0.6 ? 'cw' : 'ccw'
            const hops = int(rng, 1, 2) * (direction === 'cw' ? 1 : -1)
            return {
              id: String(i + 1),
              from,
              to: (from + hops + nodes) % nodes,
              direction,
            }
          })
          return { cut, flows, rates: flows.map(() => int(rng, 1, 9)) }
        },
        ({ cut, flows, rates }) => {
          const now = flows.map((f) => ringPath(f, nodes, cut))
          const was = flows.map((f) => ringPath(f, nodes))
          const changed = now.filter((x, i) => x.join() !== was[i]?.join())
          const { known, usedSubtraction } = solve(now, rates)
          return (
            changed.length >= 1 &&
            changed.length < 3 &&
            known.size === 3 &&
            // At least one rate has to be found by subtraction.
            usedSubtraction &&
            new Set(now.map((x) => x.join())).size === 3 &&
            Math.max(...linkLoads(was, rates).values()) > Math.max(...rates)
          )
        },
      )
      const now = p.flows.map((f) => ringPath(f, nodes, p.cut))
      const was = p.flows.map((f) => ringPath(f, nodes))
      const { loads, steps } = solve(now, p.rates)
      const before = linkLoads(was, p.rates)
      const peak = Math.max(...before.values())
      const text = (path: ReadonlyArray<number>) => path.map(name).join('-')
      const cutSpan = `${name(p.cut)}-${name((p.cut + 1) % nodes)}`
      const loadSummary = [...loads]
        .map(([id, load]) => `${spanName(id, locale)} ${String(load)}`)
        .join(', ')
      const beforeSummary = [...before]
        .map(([id, load]) => `${spanName(id, locale)} ${String(load)}`)
        .join(', ')
      return {
        statement: [
          t(
            `Sis nodes formen un anell doble en l'ordre A, B, C, D, E, F i retorn a A. Tots els fluxos seguien el camí més curt. S'acaba de tallar el tram ${cutSpan} en tots dos sentits i els nodes adjacents retornen el trànsit per loopback. La taula mostra els camins que segueixen ara els fluxos.`,
            `Seis nodos forman un anillo doble en el orden A, B, C, D, E, F y vuelta a A. Todos los flujos seguían el camino más corto. Se acaba de cortar el tramo ${cutSpan} en ambos sentidos y los nodos adyacentes devuelven el tráfico por loopback. La tabla muestra los caminos que siguen ahora los flujos.`,
            `Six nodes form a double ring, in the order A, B, C, D, E, F and back to A. Every flow used to take the shortest way round. The span ${cutSpan} has just been cut in both directions, and the nodes beside it loop the traffic back. The table shows the paths the flows follow now.`,
          ),
          t(
            `Aquests enllaços transporten trànsit, en Gbit/s: ${loadSummary}.`,
            `Estos enlaces transportan tráfico, en Gbit/s: ${loadSummary}.`,
            `These links carry traffic, in Gbit/s: ${loadSummary}.`,
          ),
        ],
        table: {
          caption: t('Després del tall', 'Tras el corte', 'After the cut'),
          head: [t('Flux', 'Flujo', 'Flow'), t('Camí', 'Camino', 'Path')],
          rows: now.map((path, i) => [String(i + 1), text(path)]),
        },
        parts: [
          ...p.rates.map((rate, i) => ({
            ask: t(
              `Quin cabal envia el flux ${String(i + 1)}?`,
              `¿Qué caudal envía el flujo ${String(i + 1)}?`,
              `What does flow ${String(i + 1)} send?`,
            ),
            check: exact(rate, 'Gbit/s'),
            solution:
              i === 0
                ? steps
                : [
                    {
                      do: t(
                        `A partir dels mateixos passos, ${String(rate)} Gbit/s.`,
                        `A partir de los mismos pasos, ${String(rate)} Gbit/s.`,
                        `From the same steps, ${String(rate)} Gbit/s.`,
                      ),
                    },
                  ],
          })),
          {
            ask: t(
              "Abans del tall cada flux seguia el camí més curt. Quant transportava aleshores l'enllaç més carregat?",
              'Antes del corte cada flujo seguía el camino más corto. ¿Cuánto transportaba entonces el enlace más cargado?',
              'Before the cut every flow took the shortest way round. How much did the busiest link carry then?',
            ),
            check: exact(peak, 'Gbit/s'),
            solution: [
              {
                do: t(
                  `Els camins més curts eren ${was.map((path, i) => `${String(i + 1)}: ${text(path)}`).join('; ')}.`,
                  `Los caminos más cortos eran ${was.map((path, i) => `${String(i + 1)}: ${text(path)}`).join('; ')}.`,
                  `The shortest paths were ${was.map((path, i) => `${String(i + 1)}: ${text(path)}`).join('; ')}.`,
                ),
              },
              {
                do: t(
                  `Suma els fluxos a cada enllaç: ${beforeSummary}. L'anell necessitava ${String(peak)} Gbit/s.`,
                  `Suma los flujos en cada enlace: ${beforeSummary}. El anillo necesitaba ${String(peak)} Gbit/s.`,
                  `Add the flows on each link: ${beforeSummary}. The ring needed ${String(peak)} Gbit/s.`,
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'timed-transfers',
    unit: '/rings',
    title: {
      ca: 'Transferències temporitzades i pesos',
      es: 'Transferencias temporizadas y pesos',
      en: 'Timed transfers and weights',
    },
    asks: {
      ca: 'Cabals justos interval a interval, volum total i repartiment ponderat',
      es: 'Caudales justos intervalo a intervalo, volumen total y reparto ponderado',
      en: 'Interval-by-interval fair rates, total volume, weighted share',
    },
    minutes: 11,
    make: (rng, locale) => {
      const t = translator(locale)
      const label = (id: string) =>
        t(
          `L'enllaç ${id.slice(1)}`,
          `El enlace ${id.slice(1)}`,
          `Link ${id.slice(1)}`,
        )
      const flow = (id: string) =>
        t(`el flux ${id}`, `el flujo ${id}`, `flow ${id}`)
      const make = () => ({
        first: pick(rng, [60, 80, 120, 150, 180]),
        second: pick(rng, [200, 240, 270, 360]),
        times: [
          { start: 0, lasts: int(rng, 3, 5) },
          { start: int(rng, 1, 2), lasts: int(rng, 2, 3) },
          { start: int(rng, 2, 4), lasts: int(rng, 2, 4) },
        ],
        weight: pick(rng, [2, 3, 4]),
      })
      type Draw = ReturnType<typeof make>
      const ids = ['1', '2', '3']
      const active = (d: Draw, s: number) =>
        ids.filter((_, i) => {
          const slot = d.times[i]
          return (
            slot !== undefined && s >= slot.start && s < slot.start + slot.lasts
          )
        })
      const at = (d: Draw, s: number, weight = 1) =>
        maxMinFair(
          [
            { id: 'L1', capacity: d.first },
            { id: 'L2', capacity: d.second },
          ],
          active(d, s).map((id) => ({
            id,
            links: id === '1' ? ['L1', 'L2'] : ['L2'],
            weight: id === '1' ? weight : 1,
          })),
        )
      const endOf = (d: Draw) =>
        Math.max(...d.times.map((slot) => slot.start + slot.lasts))
      const seconds = (d: Draw) => Array.from({ length: endOf(d) }, (_, s) => s)
      const p = until(make, (d) => {
        const full = seconds(d).find((s) => active(d, s).length === 3)
        return (
          full !== undefined &&
          seconds(d).every((s) => active(d, s).length > 0) &&
          at(d, full).rates.get('1') !== at(d, full, d.weight).rates.get('1') &&
          new Set(seconds(d).map((s) => at(d, s).rates.get('2'))).size > 2
        )
      })
      const full = seconds(p).find((s) => active(p, s).length === 3) ?? 0
      const equal = at(p, full)
      const heavy = at(p, full, p.weight)
      const slices = seconds(p).filter((s) => active(p, s).includes('2'))
      const rates = slices.map((s) => at(p, s).rates.get('2') ?? 0)
      const volume = rates.reduce((a, b) => a + b, 0)
      const span = t(
        `${String(full)} a ${String(full + 1)}`,
        `${String(full)} a ${String(full + 1)}`,
        `${String(full)} to ${String(full + 1)}`,
      )
      return {
        statement: [
          t(
            `L'enllaç 1 té ${String(p.first)} Mbit/s i l'enllaç 2, tot seguit, en té ${String(p.second)}. El flux 1 travessa tots dos. Els fluxos 2 i 3 només fan servir l'enllaç 2. Cadascun envia tant com se li assigna durant un temps limitat.`,
            `El enlace 1 tiene ${String(p.first)} Mbit/s y el enlace 2, a continuación, tiene ${String(p.second)}. El flujo 1 atraviesa ambos. Los flujos 2 y 3 solo usan el enlace 2. Cada uno envía tanto como se le asigna durante un tiempo limitado.`,
            `Link 1 has ${String(p.first)} Mbit/s and link 2, right after it, ${String(p.second)}. Flow 1 crosses both. Flows 2 and 3 use only link 2. Each sends as much as it is given for a limited time.`,
          ),
        ],
        table: {
          caption: t(
            'Quan és actiu cada flux',
            'Cuándo está activo cada flujo',
            'When each flow is active',
          ),
          head: [
            t('Flux', 'Flujo', 'Flow'),
            t('Comença a, s', 'Empieza en, s', 'Starts at, s'),
            t('Dura, s', 'Dura, s', 'Lasts, s'),
          ],
          rows: p.times.map((slot, i) => [
            String(i + 1),
            String(slot.start),
            String(slot.lasts),
          ]),
        },
        parts: [
          {
            ask: t(
              `Cabal just max-min del flux 1 del segon ${span}?`,
              `¿Caudal justo max-min del flujo 1 del segundo ${span}?`,
              `Max-min fair rate of flow 1 from second ${span}?`,
            ),
            check: number(equal.rates.get('1') ?? 0, 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Els tres fluxos són actius.',
                  'Los tres flujos están activos.',
                  'All three flows are active.',
                ),
              },
              ...roundSteps(equal.rounds, label, flow, locale),
            ],
          },
          {
            ask: t(
              'Quants megabits transfereix el flux 2 en total?',
              '¿Cuántos megabits transfiere el flujo 2 en total?',
              'How many megabits does flow 2 transfer in all?',
            ),
            check: number(volume, 'Mbit'),
            solution: [
              ...slices.map((s, i) => {
                const activeFlows = active(p, s)
                const activeList = list(activeFlows.map(flow), locale)
                const r = trim(rates[i] ?? 0)
                return {
                  do: t(
                    `**${s === 1 ? "D'1" : `De ${String(s)}`} a ${String(s + 1)} s**, amb ${activeList} ${activeFlows.length === 1 ? 'actiu' : 'actius'}: el flux 2 obté ${r} Mbit/s.`,
                    `**De ${String(s)} a ${String(s + 1)} s**, con ${activeList} ${activeFlows.length === 1 ? 'activo' : 'activos'}: el flujo 2 obtiene ${r} Mbit/s.`,
                    `**${String(s)} to ${String(s + 1)} s**, with ${activeList} active: flow 2 gets ${r} Mbit/s.`,
                  ),
                }
              }),
              {
                do: t(
                  'Cada tram dura un segon, de manera que els cabals se sumen directament.',
                  'Cada tramo dura un segundo, de modo que los caudales se suman directamente.',
                  'Each stretch lasts one second, so the rates add up directly.',
                ),
                eq: tex`${rates.map((x) => tn(x)).join(' + ')} = ${tn(volume)}\text{ Mbit}`,
              },
            ],
          },
          {
            ask: t(
              `El flux 1 ara té pes ${String(p.weight)} i els altres pes 1. Quin cabal obté del segon ${span}?`,
              `El flujo 1 ahora tiene peso ${String(p.weight)} y los demás peso 1. ¿Qué caudal obtiene del segundo ${span}?`,
              `Flow 1 now has weight ${String(p.weight)} and the others weight 1. What does it get from second ${span}?`,
            ),
            check: number(heavy.rates.get('1') ?? 0, 'Mbit/s'),
            solution: [
              ...roundSteps(heavy.rounds, label, flow, locale, true),
              {
                do: t(
                  "Un pes només ajuda a l'enllaç compartit. No pot fer pujar un flux per sobre del seu propi coll d'ampolla.",
                  'Un peso solo ayuda en el enlace compartido. No puede elevar un flujo por encima de su propio cuello de botella.',
                  'A weight only helps on the shared link. It cannot lift a flow above its own bottleneck.',
                ),
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'minimum-rates',
    unit: '/rings',
    title: {
      ca: 'Regles de repartiment amb cabals mínims',
      es: 'Reglas de reparto con caudales mínimos',
      en: 'Minimum-rate sharing rules',
    },
    asks: {
      ca: 'Excedent a parts iguals, proporcional al mínim i trànsit de cabal constant',
      es: 'Excedente a partes iguales, proporcional al mínimo y tráfico de caudal constante',
      en: 'Equal surplus, proportional to minimum, constant-rate traffic',
    },
    minutes: 8,
    make: (rng, locale) => {
      const t = translator(locale)
      const minima = [int(rng, 1, 3), int(rng, 4, 6), int(rng, 7, 9)].map(
        (m) => m * 10,
      )
      const sum = minima.reduce((a, b) => a + b, 0)
      const capacity = sum + int(rng, 2, 8) * 15
      const fixed = pick(rng, [15, 30])
      const equal = minimumPlusEqual(capacity, minima)
      const prop = proportionalToMinimum(capacity, minima)
      const after = minimumPlusEqual(capacity - fixed, minima)
      const [m1 = 0, m2 = 0, m3 = 0] = minima
      return {
        statement: [
          t(
            `Tres connexions comparteixen un enllaç de ${String(capacity)} Mbit/s. Els seus contractes garanteixen ${list(minima, locale)} Mbit/s i totes tres poden aprofitar tant com se'ls assigni.`,
            `Tres conexiones comparten un enlace de ${String(capacity)} Mbit/s. Sus contratos garantizan ${list(minima, locale)} Mbit/s y las tres pueden aprovechar tanto como se les asigne.`,
            `Three connections share a ${String(capacity)} Mbit/s link. Their contracts guarantee ${list(minima, locale)} Mbit/s and all three can use as much as they are given.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Cadascuna rep el seu mínim més una part igual de la resta. Cabal de la primera?',
              'Cada una recibe su mínimo más una parte igual del resto. ¿Caudal de la primera?',
              'Each gets its minimum plus an equal part of the rest. Rate of the first?',
            ),
            check: number(equal[0] ?? 0, 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Assigna els mínims i reparteix allò que sobra.',
                  'Asigna los mínimos y reparte lo que sobra.',
                  'Grant the minima, then split what is left.',
                ),
                eq: tex`${String(m1)} + \frac{${String(capacity)} - ${String(sum)}}{3} = ${tn(equal[0] ?? 0)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              "En comptes d'això, l'enllaç es reparteix proporcionalment als mínims. Cabal de la tercera?",
              'En su lugar, el enlace se reparte proporcionalmente a los mínimos. ¿Caudal de la tercera?',
              'The link is shared in proportion to the minima instead. Rate of the third?',
            ),
            check: number(prop[2] ?? 0, 'Mbit/s'),
            solution: [
              {
                do: t(
                  "Els mínims actuen com a pesos sobre tot l'enllaç.",
                  'Los mínimos actúan como pesos sobre todo el enlace.',
                  'The minima act as weights on the whole link.',
                ),
                eq: tex`${String(capacity)}\cdot\frac{${String(m3)}}{${String(sum)}} = ${tn(prop[2] ?? 0)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              `S'afegeix un circuit de cabal constant de ${String(fixed)} Mbit/s i es torna a aplicar la primera regla. Cabal de la segona?`,
              `Se añade un circuito de caudal constante de ${String(fixed)} Mbit/s y se vuelve a aplicar la primera regla. ¿Caudal de la segunda?`,
              `A constant-rate circuit of ${String(fixed)} Mbit/s is added and the first rule applies again. Rate of the second?`,
            ),
            check: number(after[1] ?? 0, 'Mbit/s'),
            solution: [
              {
                do: t(
                  'El trànsit de cabal constant es descompta primer.',
                  'El tráfico de caudal constante se descuenta primero.',
                  'Constant-rate traffic comes off the top.',
                ),
                eq: tex`${String(m2)} + \frac{(${String(capacity)} - ${String(fixed)}) - ${String(sum)}}{3} = ${tn(after[1] ?? 0)}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
]
