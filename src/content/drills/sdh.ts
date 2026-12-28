import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import {
  CONTAINERS,
  STM1_MBPS,
  addLoads,
  bestLoad,
  carriedMbps,
  fits,
  pack,
  roomFor,
  utilisation,
} from '@/domain/sdh.ts'
import type { Load } from '@/domain/sdh.ts'
import { list, tn } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { choose, exact, number, sample, until } from './types.ts'
import type { Drill, Part, SolutionStep } from './types.ts'

const tex = String.raw

const sum = (load: Load) =>
  CONTAINERS.filter((c) => load[c.id] > 0)
    .map((c) => tex`${String(load[c.id])}\cdot ${String(c.rate)}`)
    .join(' + ')

const theory = (rng: Rng, locale: Locale): Array<Part> => {
  const t = translator(locale)
  return [
    choose(
      rng,
      t(
        'Per què un STM-1 té exactament 155.52 Mbit/s?',
        '¿Por qué un STM-1 tiene exactamente 155.52 Mbit/s?',
        'Why is an STM-1 exactly 155.52 Mbit/s?',
      ),
      [
        t(
          '270 columnes de 9 bytes, enviades 8000 vegades per segon',
          '270 columnas de 9 bytes, enviadas 8000 veces por segundo',
          '270 columns of 9 bytes, sent 8000 times a second',
        ),
        t(
          '63 circuits de 2.048 Mbit/s més senyalització',
          '63 circuitos de 2.048 Mbit/s más señalización',
          '63 circuits of 2.048 Mbit/s plus signalling',
        ),
        t('Quatre senyals E4', 'Cuatro señales E4', 'Four E4 signals'),
        t(
          '260 columnes de 9 bytes, enviades 8000 vegades per segon',
          '260 columnas de 9 bytes, enviadas 8000 veces por segundo',
          '260 columns of 9 bytes, sent 8000 times a second',
        ),
      ],
      t(
        tex`$270\cdot 9\cdot 8$ bits cada 125 µs. Les 260 columnes corresponen només a la càrrega útil, 149.76 Mbit/s.`,
        tex`$270\cdot 9\cdot 8$ bits cada 125 µs. Las 260 columnas corresponden solo a la carga útil, 149.76 Mbit/s.`,
        tex`$270\cdot 9\cdot 8$ bits every 125 µs. The 260 columns are the payload alone, 149.76 Mbit/s.`,
      ),
    ),
    choose(
      rng,
      t(
        "Què permet el punter d'un STM-1?",
        '¿Qué permite el puntero de un STM-1?',
        'What does the pointer in an STM-1 allow?',
      ),
      [
        t(
          'El contenidor virtual pot començar en qualsevol posició i lliscar respecte a la trama',
          'El contenedor virtual puede empezar en cualquier posición y deslizarse respecto a la trama',
          'The virtual container can start anywhere and slip against the frame',
        ),
        t(
          'El receptor pot corregir errors de bit',
          'El receptor puede corregir errores de bit',
          'The receiver can correct bit errors',
        ),
        t(
          'El multiplexor pot xifrar la càrrega útil',
          'El multiplexor puede cifrar la carga útil',
          'The multiplexer can encrypt the payload',
        ),
        t(
          'Dos anells es poden protegir mútuament',
          'Dos anillos pueden protegerse mutuamente',
          'Two rings can protect each other',
        ),
      ],
      t(
        'Els rellotges difereixen lleugerament entre xarxes. El punter indica on comença el contenidor, de manera que pot derivar sense emmagatzemar trames senceres.',
        'Los relojes difieren ligeramente entre redes. El puntero indica dónde empieza el contenedor, de modo que puede derivar sin almacenar tramas enteras.',
        'Clocks differ slightly between networks. The pointer says where the container begins, so it can drift without buffering whole frames.',
      ),
    ),
    choose(
      rng,
      t(
        'Què permet fer SDH que PDH no permetia?',
        '¿Qué permite hacer SDH que PDH no permitía?',
        'What could SDH do that PDH could not?',
      ),
      [
        t(
          'Extreure un únic circuit de 2 Mbit/s sense desmuntar tot el senyal',
          'Extraer un único circuito de 2 Mbit/s sin desmontar toda la señal',
          'Extract one 2 Mbit/s circuit without taking the whole signal apart',
        ),
        t(
          'Transportar senyals digitals per fibra',
          'Transportar señales digitales por fibra',
          'Carry digital signals over fibre',
        ),
        t(
          'Multiplexar circuits en el temps',
          'Multiplexar circuitos en el tiempo',
          'Multiplex circuits in time',
        ),
        t(
          'Transportar trucades telefòniques',
          'Transportar llamadas telefónicas',
          'Carry telephone calls',
        ),
      ],
      t(
        'En PDH cada nivell afegeix els seus propis bits de justificació, de manera que accedir a un tributari exigeix demultiplexar tots els nivells. En SDH els punters porten directament al tributari.',
        'En PDH cada nivel añade sus propios bits de justificación, por lo que acceder a un tributario exige demultiplexar todos los niveles. En SDH los punteros llevan directamente al tributario.',
        'In PDH each level adds its own stuffing bits, so reaching one tributary means demultiplexing every level. In SDH the pointers lead straight to it.',
      ),
    ),
    choose(
      rng,
      t(
        'Quants TUG-2 necessiten tres VC-12 i un VC-11?',
        '¿Cuántos TUG-2 necesitan tres VC-12 y un VC-11?',
        'Three VC-12 and one VC-11 need how many TUG-2?',
      ),
      [
        t('Dos', 'Dos', 'Two'),
        t('Un', 'Uno', 'One'),
        t('Quatre', 'Cuatro', 'Four'),
        t('Tres', 'Tres', 'Three'),
      ],
      t(
        'Un TUG-2 allotja tres VC-12 o quatre VC-11, mai una barreja.',
        'Un TUG-2 aloja tres VC-12 o cuatro VC-11, nunca una mezcla.',
        'One TUG-2 holds three VC-12 or four VC-11, never a mixture.',
      ),
    ),
    choose(
      rng,
      t(
        'Quina sobrecàrrega llegeix un regenerador?',
        '¿Qué sobrecarga lee un regenerador?',
        'Which overhead does a regenerator read?',
      ),
      ['RSOH', 'MSOH', 'POH', t('Cap', 'Ninguna', 'None')],
      t(
        'Les tres primeres files de la sobrecàrrega de secció pertanyen a la secció de regenerador. MSOH es llegeix on es multiplexen senyals STM, i POH on el contenidor es munta i es desmunta.',
        'Las tres primeras filas de la sobrecarga de sección pertenecen a la sección de regeneración. MSOH se lee donde se multiplexan señales STM, y POH donde el contenedor se ensambla y se desensambla.',
        'The first three rows of the section overhead belong to the regenerator section. MSOH is read where STM signals are multiplexed, and POH where the container is assembled and taken apart.',
      ),
    ),
    choose(
      rng,
      t(
        'Quant dura una trama STM-16?',
        '¿Cuánto dura una trama STM-16?',
        'How long does one STM-16 frame last?',
      ),
      ['125 µs', '7.8 µs', '2 ms', '16 ms'],
      t(
        'Tota trama STM-N es repeteix 8000 vegades per segon. Un N més gran posa més bytes dins els mateixos 125 µs.',
        'Toda trama STM-N se repite 8000 veces por segundo. Un N mayor mete más bytes en los mismos 125 µs.',
        'Every STM-N repeats 8000 times a second. A higher N puts more bytes in the same 125 µs.',
      ),
    ),
  ]
}

export const sdhDrills: ReadonlyArray<Drill> = [
  {
    id: 'free-places',
    unit: '/sdh',
    title: {
      ca: 'Capacitat disponible en un STM-1',
      es: 'Capacidad disponible en un STM-1',
      en: 'Remaining capacity in an STM-1',
    },
    asks: {
      ca: 'Ranures TUG-2 ocupades, places lliures de VC-12 i ocupació',
      es: 'Ranuras TUG-2 ocupadas, plazas libres de VC-12 y ocupación',
      en: 'Used TUG-2 slots, free VC-12 capacity, utilisation',
    },
    minutes: 7,
    make: (rng, locale) => {
      const t = translator(locale)
      const load = until(
        (): Load => ({
          'VC-11': int(rng, 0, 11),
          'VC-12': int(rng, 1, 14),
          'VC-2': int(rng, 1, 9),
          'VC-3': int(rng, 0, 1),
        }),
        (l) => fits(l, 1) && roomFor('VC-12', l, 1) > 3 && l['VC-12'] % 3 !== 0,
      )
      const packing = pack(load)
      const used = packing.tug2Total + 7 * load['VC-3']
      const free = 21 - used
      const partial = packing.tug2['VC-12'] * 3 - load['VC-12']
      const room = roomFor('VC-12', load, 1)
      const names = CONTAINERS.filter((c) => load[c.id] > 0).map(
        (c) => `${String(load[c.id])} ${c.id}`,
      )
      const listed = list(names, locale)
      return {
        statement: [
          t(
            `Un STM-1 transporta ${listed}. Un TUG-2 allotja quatre VC-11, tres VC-12 o un VC-2, sense barrejar-los.`,
            `Un STM-1 transporta ${listed}. Un TUG-2 aloja cuatro VC-11, tres VC-12 o un VC-2, sin mezclarlos.`,
            `An STM-1 carries ${listed}. A TUG-2 holds four VC-11, three VC-12 or one VC-2, never mixed.`,
          ),
        ],
        table: {
          caption: t(
            'Velocitats dels tributaris',
            'Velocidades de los tributarios',
            'Tributary rates',
          ),
          head: [t('Contenidor', 'Contenedor', 'Container'), 'Mbit/s'],
          rows: CONTAINERS.map((c) => [c.id, String(c.rate)]),
        },
        parts: [
          {
            ask: t(
              'Quantes de les 21 ranures TUG-2 estan en ús?',
              '¿Cuántas de las 21 ranuras TUG-2 están en uso?',
              'How many of the 21 TUG-2 are in use?',
            ),
            check: number(used, 'TUG-2', 0),
            solution: [
              {
                do: t(
                  'Arrodoneix per excés dins de cada tipus. Un VC-3 en pren set.',
                  'Redondea por exceso dentro de cada tipo. Un VC-3 ocupa siete.',
                  'Round up inside each kind. A VC-3 takes seven.',
                ),
                eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} + 7\cdot ${String(load['VC-3'])} = ${String(used)}`,
              },
            ],
          },
          {
            ask: t(
              'Quants VC-12 més hi caben?',
              '¿Cuántos VC-12 más caben?',
              'How many more VC-12 fit?',
            ),
            check: number(room, 'VC-12', 0),
            solution: [
              {
                do: t(
                  free === 1
                    ? `Tres en l'única ranura TUG-2 lliure, més ${String(partial)} en el grup de VC-12 incomplet.`
                    : `Tres en cadascuna de les ${String(free)} ranures TUG-2 lliures, més ${String(partial)} en el grup de VC-12 incomplet.`,
                  free === 1
                    ? `Tres en la única ranura TUG-2 libre, más ${String(partial)} en el grupo de VC-12 incompleto.`
                    : `Tres en cada una de las ${String(free)} ranuras TUG-2 libres, más ${String(partial)} en el grupo de VC-12 incompleto.`,
                  `Three in each of the ${String(free)} free TUG-2, plus ${String(partial)} in the VC-12 group that is not full.`,
                ),
                eq: tex`3\cdot ${String(free)} + ${String(partial)} = ${String(room)}`,
              },
            ],
          },
          {
            ask: t(
              "Quina és l'ocupació actual utilitzant les velocitats dels contenidors de la taula?",
              '¿Cuál es la ocupación actual usando las velocidades de los contenedores de la tabla?',
              'What is the current utilisation using the container rates in the table?',
            ),
            check: number(utilisation(load, 1) * 100, '%'),
            solution: [
              {
                do: t(
                  'Suma les velocitats dels tributaris dels contenidors.',
                  'Suma las velocidades de los tributarios de los contenedores.',
                  'Sum the container tributary rates.',
                ),
                eq: tex`${sum(load)} = ${tn(carriedMbps(load), 3)}\text{ Mbit/s}`,
              },
              {
                do: t(
                  'Divideix per la velocitat de línia STM-1.',
                  'Divide por la velocidad de línea STM-1.',
                  'Divide by the STM-1 line rate.',
                ),
                eq: tex`\frac{${tn(carriedMbps(load), 3)}}{155.52} = ${tn(utilisation(load, 1) * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'dimension-link',
    unit: '/sdh',
    title: {
      ca: "Dimensionament d'un enllaç SDH",
      es: 'Dimensionado de un enlace SDH',
      en: 'Dimensioning an SDH link',
    },
    asks: {
      ca: "Assignació de contenidors, nombre d'STM-1 i ambdues definicions d'ocupació",
      es: 'Asignación de contenedores, número de STM-1 y ambas definiciones de ocupación',
      en: 'Container mapping, STM-1 count, both utilisation readings',
    },
    minutes: 10,
    make: (rng, locale) => {
      const t = translator(locale)
      const load = until(
        (): Load => ({
          'VC-11': int(rng, 3, 20),
          'VC-12': int(rng, 4, 25),
          'VC-2': int(rng, 2, 12),
          'VC-3': int(rng, 1, 5),
        }),
        (l) => pack(l).stm1 >= 2,
      )
      const p = pack(load)
      const vc3 = p.vc3Slots - load['VC-3']
      const user = {
        a: pick(rng, [1, 1.2, 1.5]),
        b: pick(rng, [1.8, 2]),
        c: pick(rng, [4, 5, 6]),
        d: pick(rng, [20, 25, 34]),
      }
      const asked =
        load['VC-11'] * user.a +
        load['VC-12'] * user.b +
        load['VC-2'] * user.c +
        load['VC-3'] * user.d
      return {
        statement: [
          t(
            'Un enllaç ha de transportar els circuits següents. Cadascun viatja en el contenidor virtual més petit que cobreix la seva velocitat. Pren 34.368 Mbit/s per al VC-3.',
            'Un enlace debe transportar los siguientes circuitos. Cada uno viaja en el contenedor virtual más pequeño que cubre su velocidad. Toma 34.368 Mbit/s para el VC-3.',
            'A link must carry the circuits below. Each one travels in the smallest virtual container that covers its rate. Count VC-3 at 34.368 Mbit/s.',
          ),
        ],
        table: {
          caption: t('Demanda', 'Demanda', 'Demand'),
          head: [
            t('Circuits', 'Circuitos', 'Circuits'),
            t('Velocitat, Mbit/s', 'Velocidad, Mbit/s', 'Rate, Mbit/s'),
          ],
          rows: [
            [String(load['VC-11']), String(user.a)],
            [String(load['VC-12']), String(user.b)],
            [String(load['VC-2']), String(user.c)],
            [String(load['VC-3']), String(user.d)],
          ],
        },
        parts: [
          choose(
            rng,
            t(
              `Quin contenidor transporta un circuit de ${String(user.c)} Mbit/s?`,
              `¿Qué contenedor transporta un circuito de ${String(user.c)} Mbit/s?`,
              `Which container carries a circuit of ${String(user.c)} Mbit/s?`,
            ),
            ['VC-2', 'VC-12', 'VC-11', 'VC-3'],
            t(
              'El VC-12 arriba fins a 2.048 Mbit/s. El VC-2 cobreix fins a 6.312 Mbit/s.',
              'El VC-12 llega hasta 2.048 Mbit/s. El VC-2 cubre hasta 6.312 Mbit/s.',
              'VC-12 stops at 2.048 Mbit/s. VC-2 covers up to 6.312.',
            ),
          ),
          {
            ask: t(
              'Quants TUG-2 necessiten els tres tipus més petits?',
              '¿Cuántos TUG-2 necesitan los tres tipos más pequeños?',
              'How many TUG-2 do the three smaller kinds need?',
            ),
            check: number(p.tug2Total, 'TUG-2', 0),
            solution: [
              {
                do: t(
                  "Omple ranures TUG-2 senceres d'un sol tipus cada vegada.",
                  'Llena ranuras TUG-2 enteras de un solo tipo cada vez.',
                  'Fill whole TUG-2 of one kind at a time.',
                ),
                eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} = ${String(p.tug2Total)}`,
              },
            ],
          },
          {
            ask: t(
              "Quants STM-1 necessita l'enllaç?",
              '¿Cuántos STM-1 necesita el enlace?',
              'How many STM-1 does the link need?',
            ),
            check: number(p.stm1, 'STM-1', 0),
            solution: [
              {
                do: t(
                  `Set TUG-2 ocupen l'espai d'un VC-3, de manera que els circuits petits en necessiten ${String(vc3)}.`,
                  `Siete TUG-2 ocupan el espacio de un VC-3, de modo que los circuitos pequeños necesitan ${String(vc3)}.`,
                  `Seven TUG-2 take the room of one VC-3, so the small circuits need ${String(vc3)}.`,
                ),
                eq: tex`\left\lceil\tfrac{${String(p.tug2Total)}}{7}\right\rceil + ${String(load['VC-3'])} = ${String(p.vc3Slots)}`,
              },
              {
                do: t(
                  'Tres blocs per cada STM-1.',
                  'Tres bloques por cada STM-1.',
                  'Three of those per STM-1.',
                ),
                eq: tex`\left\lceil\tfrac{${String(p.vc3Slots)}}{3}\right\rceil = ${String(p.stm1)}`,
              },
            ],
          },
          {
            ask: t(
              "Quina és l'ocupació de l'enllaç comptant la velocitat nominal de cada contenidor?",
              '¿Cuál es la ocupación del enlace contando la velocidad nominal de cada contenedor?',
              'What is the utilisation of the link, counting the rate each container is made for?',
            ),
            check: number(utilisation(load, p.stm1) * 100, '%'),
            solution: [
              {
                do: t(
                  'Suma les velocitats dels tributaris.',
                  'Suma las velocidades de los tributarios.',
                  'Add up the tributary rates.',
                ),
                eq: tex`${sum(load)} = ${tn(carriedMbps(load), 3)}\text{ Mbit/s}`,
              },
              {
                do: t(
                  'Divideix per la velocitat de línia.',
                  'Divide por la velocidad de línea.',
                  'Divide by the line rate.',
                ),
                eq: tex`\frac{${tn(carriedMbps(load), 3)}}{${tn(p.stm1 * STM1_MBPS)}} = ${tn(utilisation(load, p.stm1) * 100)}\%`,
              },
            ],
          },
          {
            ask: t(
              "Quina és l'ocupació utilitzant només les velocitats sol·licitades pel client?",
              '¿Cuál es la ocupación usando solo las velocidades solicitadas por el cliente?',
              'What is the utilisation using only the requested customer rates?',
            ),
            check: number((asked / (p.stm1 * STM1_MBPS)) * 100, '%'),
            solution: [
              {
                do: t(
                  'Utilitza les velocitats sol·licitades de la taula de demanda.',
                  'Usa las velocidades solicitadas de la tabla de demanda.',
                  'Use the requested circuit rates from the demand table.',
                ),
                eq: tex`${String(load['VC-11'])}\cdot ${String(user.a)} + ${String(load['VC-12'])}\cdot ${String(user.b)} + ${String(load['VC-2'])}\cdot ${String(user.c)} + ${String(load['VC-3'])}\cdot ${String(user.d)} = ${tn(asked)}\text{ Mbit/s}`,
              },
              {
                do: t(
                  'Divideix per la velocitat de línia.',
                  'Divide por la velocidad de línea.',
                  'Divide by the line rate.',
                ),
                eq: tex`\frac{${tn(asked)}}{${tn(p.stm1 * STM1_MBPS)}} = ${tn((asked / (p.stm1 * STM1_MBPS)) * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'end-to-end',
    unit: '/sdh',
    title: {
      ca: 'Capacitat extrem a extrem en dos enllaços',
      es: 'Capacidad extremo a extremo en dos enlaces',
      en: 'End-to-end capacity across two links',
    },
    asks: {
      ca: 'VC-12 lliures a cada enllaç i límit extrem a extrem',
      es: 'VC-12 libres en cada enlace y límite extremo a extremo',
      en: 'Free VC-12 on each link and end-to-end limit',
    },
    minutes: 8,
    make: (rng, locale) => {
      const t = translator(locale)
      const p = until(
        () => ({
          ab: {
            'VC-11': int(rng, 1, 11),
            'VC-12': int(rng, 0, 9),
            'VC-2': int(rng, 4, 12),
            'VC-3': int(rng, 0, 1),
          } satisfies Load,
          bc: {
            'VC-11': int(rng, 0, 9),
            'VC-12': int(rng, 5, 20),
            'VC-2': int(rng, 0, 6),
            'VC-3': int(rng, 2, 4),
          } satisfies Load,
        }),
        ({ ab, bc }) => {
          if (!fits(ab, 1) || !fits(bc, 2)) {
            return false
          }
          const a = roomFor('VC-12', ab, 1)
          const b = roomFor('VC-12', bc, 2)
          return a > 2 && b > 2 && a !== b && a < 40 && b < 40
        },
      )
      const free = (load: Load, stm: number): Array<SolutionStep> => {
        const packing = pack(load)
        const used = packing.tug2Total + 7 * load['VC-3']
        const gaps = packing.tug2['VC-12'] * 3 - load['VC-12']
        return [
          {
            do: t(
              `TUG-2 en ús, d'un total de ${String(21 * stm)}.`,
              `TUG-2 en uso, de un total de ${String(21 * stm)}.`,
              `TUG-2 in use, out of ${String(21 * stm)}.`,
            ),
            eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} + 7\cdot ${String(load['VC-3'])} = ${String(used)}`,
          },
          {
            do: t(
              `Tres VC-12 a cada TUG-2 lliure, més ${String(gaps)} en un grup incomplet.`,
              `Tres VC-12 en cada TUG-2 libre, más ${String(gaps)} en un grupo incompleto.`,
              `Three VC-12 in each free TUG-2, plus ${String(gaps)} in a group that is not full.`,
            ),
            eq: tex`3\cdot ${String(21 * stm - used)} + ${String(gaps)} = ${String(roomFor('VC-12', load, stm))}`,
          },
        ]
      }
      const a = roomFor('VC-12', p.ab, 1)
      const b = roomFor('VC-12', p.bc, 2)
      return {
        statement: [
          t(
            "El node B està situat entre A i C. L'enllaç d'A a B és un STM-1 i l'enllaç de B a C en són dos. La taula mostra el que ja transporten.",
            'El nodo B está situado entre A y C. El enlace de A a B es un STM-1 y el enlace de B a C son dos. La tabla muestra lo que ya transportan.',
            'Node B stands between A and C. The link from A to B is one STM-1 and the link from B to C two. The table shows what they carry already.',
          ),
        ],
        table: {
          caption: t(
            'Contenidors en ús',
            'Contenedores en uso',
            'Containers in use',
          ),
          head: [
            t('Contenidor', 'Contenedor', 'Container'),
            t('A a B', 'A a B', 'A to B'),
            t('B a C', 'B a C', 'B to C'),
          ],
          rows: CONTAINERS.map((c) => [
            c.id,
            String(p.ab[c.id]),
            String(p.bc[c.id]),
          ]),
        },
        parts: [
          {
            ask: t(
              "Quants VC-12 més caben d'A a B?",
              '¿Cuántos VC-12 más caben de A a B?',
              'How many more VC-12 fit from A to B?',
            ),
            check: exact(a, 'VC-12'),
            solution: free(p.ab, 1),
          },
          {
            ask: t('I de B a C?', '¿Y de B a C?', 'And from B to C?'),
            check: exact(b, 'VC-12'),
            solution: free(p.bc, 2),
          },
          {
            ask: t(
              "Quants VC-12 nous poden anar d'extrem a extrem d'A a C?",
              '¿Cuántos VC-12 nuevos pueden ir de extremo a extremo de A a C?',
              'How many new VC-12 can go all the way from A to C?',
            ),
            check: exact(Math.min(a, b), 'VC-12'),
            solution: [
              {
                do: t(
                  "Cada circuit necessita una plaça a cada enllaç que travessa, de manera que l'enllaç més ocupat decideix.",
                  'Cada circuito necesita una plaza en cada enlace que atraviesa, por lo que el enlace más ocupado decide.',
                  'A circuit needs a place on every link it crosses, so the fuller link decides.',
                ),
                eq: tex`\min(${String(a)},\ ${String(b)}) = ${String(Math.min(a, b))}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'both-directions',
    unit: '/sdh',
    title: {
      ca: 'Demandes SDH direccionals i simètriques',
      es: 'Demandas SDH direccionales y simétricas',
      en: 'Directional and symmetric SDH demands',
    },
    asks: {
      ca: 'STM-1 per sentit de fibra i després amb demandes simètriques',
      es: 'STM-1 por sentido de fibra y después con demandas simétricas',
      en: 'STM-1 per fibre direction, then with mirrored demands',
    },
    minutes: 11,
    make: (rng, locale) => {
      const t = translator(locale)
      const demand = (): Load => ({
        'VC-11': int(rng, 0, 14),
        'VC-12': int(rng, 1, 16),
        'VC-2': int(rng, 0, 7),
        'VC-3': int(rng, 0, 3),
      })
      const p = until(
        () => ({ ab: demand(), ac: demand(), ca: demand() }),
        ({ ab, ac, ca }) => {
          const one = pack(addLoads(ab, ac)).stm1
          const both = pack(addLoads(ab, ac, ca)).stm1
          return one >= 2 && both > one && both < 6
        },
      )
      const count = (loads: ReadonlyArray<Load>): Array<SolutionStep> => {
        const load = addLoads(...loads)
        const packing = pack(load)
        const summary = CONTAINERS.filter((c) => load[c.id] > 0)
          .map((c) => `${String(load[c.id])} ${c.id}`)
          .join(', ')
        return [
          {
            do: t(
              `En conjunt: ${summary}.`,
              `En conjunto: ${summary}.`,
              `Together: ${summary}.`,
            ),
            eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} = ${String(packing.tug2Total)}\text{ TUG-2}`,
          },
          {
            do: t(
              'Grups de set, més els VC-3, tres per STM-1.',
              'Grupos de siete, más los VC-3, tres por STM-1.',
              'Groups of seven, plus the VC-3, three per STM-1.',
            ),
            eq: tex`\left\lceil\tfrac{${String(packing.tug2Total)}}{7}\right\rceil + ${String(load['VC-3'])} = ${String(packing.vc3Slots)} \qquad \left\lceil\tfrac{${String(packing.vc3Slots)}}{3}\right\rceil = ${String(packing.stm1)}`,
          },
        ]
      }
      const forth = addLoads(p.ab, p.ac)
      const all = addLoads(p.ab, p.ac, p.ca)
      const share = utilisation(forth, pack(forth).stm1)
      return {
        statement: [
          t(
            "El trànsit d'A a C passa per B, on es poden extreure i inserir circuits. Cada enllaç té una fibra separada per a cada sentit. Les demandes següents són unidireccionals.",
            'El tráfico de A a C pasa por B, donde se pueden extraer e insertar circuitos. Cada enlace tiene una fibra separada para cada sentido. Las demandas siguientes son unidireccionales.',
            'Traffic from A to C passes through B, where circuits can be taken out and put in. Every link has a separate fibre for each direction. The demands below go one way only.',
          ),
        ],
        table: {
          caption: t(
            'Demandes, en contenidors',
            'Demandas, en contenedores',
            'Demands, in containers',
          ),
          head: [
            t('Contenidor', 'Contenedor', 'Container'),
            t('A a B', 'A a B', 'A to B'),
            t('A a C', 'A a C', 'A to C'),
            t('C a A', 'C a A', 'C to A'),
          ],
          rows: CONTAINERS.map((c) => [
            `${c.id}, ${String(c.rate)} Mbit/s`,
            String(p.ab[c.id]),
            String(p.ac[c.id]),
            String(p.ca[c.id]),
          ]),
        },
        parts: [
          {
            ask: t(
              "Quants STM-1 necessita la fibra d'A a B?",
              '¿Cuántos STM-1 necesita la fibra de A a B?',
              'How many STM-1 does the fibre from A to B need?',
            ),
            check: exact(pack(forth).stm1, 'STM-1'),
            solution: [
              {
                do: t(
                  'Transporta el que va a B i el que continua cap a C.',
                  'Transporta lo que va a B y lo que continúa hacia C.',
                  'It carries what goes to B and what goes on to C.',
                ),
              },
              ...count([p.ab, p.ac]),
            ],
          },
          {
            ask: t(
              'Quina és la seva ocupació segons les velocitats de la taula?',
              '¿Cuál es su ocupación según las velocidades de la tabla?',
              'What is its utilisation, by the rates in the table?',
            ),
            check: number(share * 100, '%'),
            solution: [
              {
                do: t(
                  'Suma les velocitats transportades.',
                  'Suma las velocidades transportadas.',
                  'Add up the rates carried.',
                ),
                eq: tex`${sum(forth)} = ${tn(carriedMbps(forth), 3)}\text{ Mbit/s}`,
              },
              {
                do: t(
                  'Divideix per la velocitat de línia.',
                  'Divide por la velocidad de línea.',
                  'Divide by the line rate.',
                ),
                eq: tex`\frac{${tn(carriedMbps(forth), 3)}}{${String(pack(forth).stm1)}\cdot 155.52} = ${tn(share * 100)}\%`,
              },
            ],
          },
          {
            ask: t(
              'I la fibra de B a A?',
              '¿Y la fibra de B a A?',
              'And the fibre from B to A?',
            ),
            check: exact(pack(p.ca).stm1, 'STM-1'),
            solution: [
              {
                do: t(
                  'Només la demanda de C a A circula en aquest sentit.',
                  'Solo la demanda de C a A circula en ese sentido.',
                  'Only the demand from C to A runs that way.',
                ),
              },
              ...count([p.ca]),
            ],
          },
          {
            ask: t(
              "Ara cada demanda es necessita en ambdós sentits. Quants STM-1 necessita la fibra d'A a B?",
              'Ahora cada demanda se necesita en ambos sentidos. ¿Cuántos STM-1 necesita la fibra de A a B?',
              'Now every demand is needed in both directions. How many STM-1 does the fibre from A to B need?',
            ),
            check: exact(pack(all).stm1, 'STM-1'),
            solution: [
              {
                do: t(
                  "Cada demanda adquireix la seva simètrica, de manera que la fibra d'A a B també transporta la de C a A. Ambdós sentits queden iguals.",
                  'Cada demanda adquiere su simétrica, de modo que la fibra de A a B también transporta la de C a A. Ambos sentidos quedan iguales.',
                  'Each demand gets a mirror image, so the fibre from A to B also carries that of C to A. Both directions end up equal.',
                ),
              },
              ...count([p.ab, p.ac, p.ca]),
            ],
          },
        ],
      }
    },
  },
  {
    id: 'best-mix',
    unit: '/sdh',
    title: {
      ca: 'Combinació òptima de circuits en un STM-1',
      es: 'Combinación óptima de circuitos en un STM-1',
      en: 'Optimal circuit mix in one STM-1',
    },
    asks: {
      ca: 'Selecció de circuits per maximitzar la velocitat transportada',
      es: 'Selección de circuitos para maximizar la velocidad transportada',
      en: 'Selecting circuits to maximise carried rate',
    },
    minutes: 11,
    make: (rng, locale) => {
      const t = translator(locale)
      const demand = until(
        (): Load => ({
          'VC-11': int(rng, 5, 30),
          'VC-12': int(rng, 5, 30),
          'VC-2': int(rng, 2, 10),
          'VC-3': int(rng, 1, 2),
        }),
        (d) => {
          const { load, unique } = bestLoad(d, 1)
          return (
            unique &&
            pack(d).stm1 === 2 &&
            load['VC-3'] < d['VC-3'] &&
            load['VC-11'] > 0 &&
            load['VC-12'] > 0 &&
            CONTAINERS.filter((c) => load[c.id] < d[c.id]).length > 1
          )
        },
      )
      const { load } = bestLoad(demand, 1)
      const packing = pack(load)
      const used = packing.tug2Total + 7 * load['VC-3']
      const kept: Array<Part> = CONTAINERS.map((c, i) => ({
        ask: t(
          `Quants ${c.id} conserva l'operador?`,
          `¿Cuántos ${c.id} conserva el operador?`,
          `How many ${c.id} does the operator keep?`,
        ),
        check: exact(load[c.id], c.id),
        solution:
          i === 0
            ? [
                {
                  do: t(
                    'Velocitat que aporta una ranura TUG-2 plena amb cada contenidor, en Mbit/s.',
                    'Velocidad que aporta una ranura TUG-2 llena con cada contenedor, en Mbit/s.',
                    'What one full TUG-2 place earns with each container, in Mbit/s.',
                  ),
                  eq: tex`\begin{aligned} \text{VC-2} &: 6.312 \\ \text{VC-11} &: 4\cdot 1.544 = 6.176 \\ \text{VC-12} &: 3\cdot 2.048 = 6.144 \\ \text{VC-3} &: 34.368/7 = 4.91 \end{aligned}`,
                },
                {
                  do: t(
                    'Per tant, omple primer ranures amb VC-2 i després amb grups plens de VC-11 i VC-12. Un grup incomplet aporta menys, i un VC-3 només compensa les seves set ranures si els circuits petits no les poden omplir millor.',
                    'Por tanto, llena primero ranuras con VC-2 y después con grupos llenos de VC-11 y VC-12. Un grupo incompleto aporta menos, y un VC-3 solo compensa sus siete ranuras si los circuitos pequeños no pueden llenarlas mejor.',
                    'So fill places with VC-2 first, then with full groups of VC-11 and VC-12. A group that is not full earns less, and a VC-3 is worth its seven places only if small circuits cannot fill them better.',
                  ),
                },
                {
                  do: t(
                    "Prova cada nombre de VC-3, omple les altres ranures d'aquesta manera i compara la velocitat transportada, en Mbit/s.",
                    'Prueba cada número de VC-3, llena las demás ranuras de ese modo y compara la velocidad transportada, en Mbit/s.',
                    'Try each number of VC-3, fill the other places that way and compare what is carried, in Mbit/s.',
                  ),
                  eq: tex`\begin{aligned} ${Array.from({ length: demand['VC-3'] + 1 }, (_, v) => tex`${String(v)}\text{ VC-3} &: ${tn(carriedMbps(bestLoad(demand, 1, v).load), 3)}`).join(tex` \\ `)} \end{aligned}`,
                },
                {
                  do: t(
                    `La millor combinació utilitza ${String(used)} de les 21 ranures.`,
                    `La mejor combinación utiliza ${String(used)} de las 21 ranuras.`,
                    `The best mix uses ${String(used)} of the 21 places.`,
                  ),
                  eq: tex`${String(packing.tug2['VC-11'])} + ${String(packing.tug2['VC-12'])} + ${String(load['VC-2'])} + 7\cdot ${String(load['VC-3'])} = ${String(used)}`,
                },
              ]
            : [
                {
                  do: t(
                    `Amb el mateix raonament, ${String(load[c.id])} de ${String(demand[c.id])}.`,
                    `Con el mismo razonamiento, ${String(load[c.id])} de ${String(demand[c.id])}.`,
                    `From the same reasoning, ${String(load[c.id])} of ${String(demand[c.id])}.`,
                  ),
                },
              ],
      }))
      return {
        statement: [
          t(
            "Un STM-1 ha d'atendre la demanda següent, que no hi cap sencera. Els ingressos creixen amb la velocitat transportada, de manera que l'operador conserva la combinació que millor omple la trama. Qualsevol circuit es pot rebutjar individualment.",
            'Un STM-1 debe atender la siguiente demanda, que no cabe entera. Los ingresos crecen con la velocidad transportada, por lo que el operador conserva la combinación que mejor llena la trama. Cualquier circuito puede rechazarse individualmente.',
            'One STM-1 has to serve the demand below, and it does not all fit. Income grows with the rate carried, so the operator keeps whatever mix fills the frame best. Any circuit may be refused on its own.',
          ),
        ],
        table: {
          caption: t('Demanda', 'Demanda', 'Demand'),
          head: [
            t('Contenidor', 'Contenedor', 'Container'),
            t('Mbit/s cadascun', 'Mbit/s cada uno', 'Mbit/s each'),
            t('Circuits', 'Circuitos', 'Circuits'),
          ],
          rows: CONTAINERS.map((c) => [
            c.id,
            String(c.rate),
            String(demand[c.id]),
          ]),
        },
        parts: [
          ...kept,
          {
            ask: t(
              'Quina ocupació assoleix aquesta combinació?',
              '¿Qué ocupación alcanza esta combinación?',
              'What utilisation does that reach?',
            ),
            check: number(utilisation(load, 1) * 100, '%'),
            solution: [
              {
                do: t(
                  'Suma les velocitats transportades.',
                  'Suma las velocidades transportadas.',
                  'Add up the rates carried.',
                ),
                eq: tex`${sum(load)} = ${tn(carriedMbps(load), 3)}\text{ Mbit/s}`,
              },
              {
                do: t(
                  'Divideix per la velocitat de línia.',
                  'Divide por la velocidad de línea.',
                  'Divide by the line rate.',
                ),
                eq: tex`\frac{${tn(carriedMbps(load), 3)}}{155.52} = ${tn(utilisation(load, 1) * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sdh-theory',
    unit: '/sdh',
    title: {
      ca: 'Conceptes SDH',
      es: 'Conceptos SDH',
      en: 'SDH concepts',
    },
    asks: {
      ca: 'Quatre preguntes breus escollides entre sis',
      es: 'Cuatro preguntas breves elegidas entre seis',
      en: 'Four short questions drawn from six',
    },
    minutes: 5,
    make: (rng, locale) => ({
      statement: [],
      parts: sample(rng, theory(rng, locale), 4),
    }),
  },
]
