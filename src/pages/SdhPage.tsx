import { Lesson } from '@/components/Lesson.tsx'
import { Eq, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import {
  CONTAINERS,
  STM1_MBPS,
  carriedMbps,
  pack,
  utilisation,
} from '@/domain/sdh.ts'
import type { Load } from '@/domain/sdh.ts'
import { FrameMapFigure, SeatFigure } from '@/figures/sdh.tsx'
import { tn } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

const DEMAND: Load = { 'VC-11': 10, 'VC-12': 20, 'VC-2': 6, 'VC-3': 2 }
const PACK = pack(DEMAND)

export function SdhPage() {
  const { t } = useLocale()
  const workedTitle = t(
    "Demanda mixta d'un enllaç",
    'Demanda mixta de un enlace',
    'Mixed link demand',
  )
  return (
    <Lesson
      path="/sdh"
      lead={t(
        'SDH empaqueta circuits en contenidors virtuals fixos dins de trames de 125 µs. Dimensionar un enllaç consisteix a assignar cada circuit al seu contenidor, arrodonir per excés al llarg de la jerarquia de multiplexació i comprovar quant espai queda lliure.',
        'SDH empaqueta circuitos en contenedores virtuales fijos dentro de tramas de 125 µs. Dimensionar un enlace consiste en asignar cada circuito a su contenedor, redondear por exceso a lo largo de la jerarquía de multiplexación y comprobar cuánto espacio queda libre.',
        'SDH packs circuits into fixed virtual containers inside 125 µs frames. Dimensioning a link means mapping each circuit to its container, rounding up through the multiplexing hierarchy, and checking how much room remains.',
      )}
      sections={[
        {
          id: 'containers',
          title: t(
            'Contenidors virtuals i TUG-2',
            'Contenedores virtuales y TUG-2',
            'Virtual containers and TUG-2',
          ),
          body: (
            <>
              <P>
                {t(
                  'Cada circuit es col·loca en el **contenidor virtual més petit** la velocitat del qual el cobreix. Tot el contenidor queda reservat encara que el circuit utilitzi menys del seu límit.',
                  'Cada circuito se coloca en el **contenedor virtual más pequeño** cuya velocidad lo cubre. Todo el contenedor queda reservado aunque el circuito utilice menos de su límite.',
                  'Every circuit is placed into the **smallest virtual container** whose rate covers it. That full container stays reserved even when the circuit uses less than its ceiling.',
                )}
              </P>
              <Table
                caption={t(
                  'Contenidors virtuals SDH',
                  'Contenedores virtuales SDH',
                  'SDH virtual containers',
                )}
                head={[
                  t('Contenidor', 'Contenedor', 'Container'),
                  t(
                    'Velocitat (Mbit/s)',
                    'Velocidad (Mbit/s)',
                    'Rate (Mbit/s)',
                  ),
                  t('Empaquetament', 'Empaquetado', 'Packing'),
                  t('Per STM-1', 'Por STM-1', 'Per STM-1'),
                ]}
                rows={[
                  [
                    'VC-11',
                    '1.544',
                    t('4 per TUG-2', '4 por TUG-2', '4 per TUG-2'),
                    '84',
                  ],
                  [
                    'VC-12',
                    '2.048',
                    t('3 per TUG-2', '3 por TUG-2', '3 per TUG-2'),
                    '63',
                  ],
                  [
                    'VC-2',
                    '6.312',
                    t('1 per TUG-2', '1 por TUG-2', '1 per TUG-2'),
                    '21',
                  ],
                  [
                    'VC-3',
                    t('34.368 o 44.736', '34.368 o 44.736', '34.368 or 44.736'),
                    '7 TUG-2',
                    '3',
                  ],
                  ['VC-4', '139.264', '21 TUG-2', '1'],
                ]}
              />
              <P>
                {t(
                  "Una trama STM-1 conté 21 ranures TUG-2 agrupades en tres grups TUG-3 de set. Cada TUG-2 transporta contenidors petits d'**un sol tipus**, de manera que no es poden fusionar ranures TUG-2 parcialment ocupades de tipus diferents.",
                  'Una trama STM-1 contiene 21 ranuras TUG-2 dispuestas en tres grupos TUG-3 de siete. Cada TUG-2 transporta contenedores pequeños de **un solo tipo**, por lo que no se pueden combinar ranuras TUG-2 parcialmente ocupadas de tipos distintos.',
                  'One STM-1 frame holds 21 TUG-2 slots arranged in three TUG-3 groups of seven. Each TUG-2 carries small containers of **one type only**, so partially filled TUG-2 slots of different types cannot be merged.',
                )}
              </P>
              <Predict
                question={t(
                  'Un STM-1 té 20 ranures TUG-2 completament plenes i li queda 1 TUG-2 lliure. Cal afegir-hi un VC-11 i un VC-12. Hi caben tots dos?',
                  'Un STM-1 tiene 20 ranuras TUG-2 completamente llenas y le queda 1 TUG-2 libre. Hay que añadir un VC-11 y un VC-12. ¿Caben ambos?',
                  'An STM-1 has 20 completely full TUG-2 slots and 1 free TUG-2 left. You need to add one VC-11 and one VC-12. Do both fit?',
                )}
                options={[
                  t(
                    "Sí, perquè la seva velocitat combinada queda per sota d'un VC-2",
                    'Sí, porque su velocidad combinada queda por debajo de un VC-2',
                    'Yes, because their combined rate is below a VC-2',
                  ),
                  t(
                    'No, perquè un mateix TUG-2 no pot barrejar tipus de contenidors',
                    'No, porque un mismo TUG-2 no puede mezclar tipos de contenedores',
                    'No, because one TUG-2 cannot mix container types',
                  ),
                  t(
                    'Sí, si el VC-11 es col·loca primer',
                    'Sí, si el VC-11 se coloca primero',
                    'Yes, if the VC-11 is placed first',
                  ),
                ]}
                answer={1}
                why={t(
                  "Un sol TUG-2 es divideix en quatre VC-11 o en tres VC-12, mai en una barreja. Llevat que un TUG-2 existent d'aquell mateix tipus ja tingui una plaça lliure, cada tipus necessita el seu propi TUG-2.",
                  'Un solo TUG-2 se divide en cuatro VC-11 o en tres VC-12, nunca en una mezcla. Salvo que un TUG-2 existente de ese mismo tipo ya tenga una plaza libre, cada tipo requiere su propio TUG-2.',
                  'A single TUG-2 divides into either four VC-11 or three VC-12, never a mixture. Unless an existing TUG-2 of that type already has an open slot, each type requires its own TUG-2.',
                )}
              />
              <SeatFigure
                title={t(
                  'Empaquetament de contenidors STM-1',
                  'Empaquetado de contenedores STM-1',
                  'STM-1 container packing',
                )}
              />
            </>
          ),
        },
        {
          id: 'dimension',
          title: t(
            "Dimensionament d'un enllaç",
            'Dimensionado de un enlace',
            'Dimensioning a link',
          ),
          sub: [{ id: 'worked-sdh', title: workedTitle }],
          body: (
            <>
              <P>
                {t(
                  "Empaqueta els circuits en tres passos d'arrodoniment per excés. Primer, agrupa cada tipus de contenidor petit en ranures TUG-2 senceres. Segon, agrupa les ranures TUG-2 en blocs TUG-3 de set i suma-hi els contenidors VC-3. Tercer, agrupa els blocs TUG-3 en trames STM-1, tres per trama.",
                  'Empaqueta los circuitos en tres pasos de redondeo por exceso. Primero, agrupa cada tipo de contenedor pequeño en ranuras TUG-2 enteras. Segundo, agrupa las ranuras TUG-2 en bloques TUG-3 de siete y suma los contenedores VC-3. Tercero, agrupa los bloques TUG-3 en tramas STM-1, tres por trama.',
                  'Pack circuits in three ceiling steps. First, group each small container type into whole TUG-2 slots. Second, pack TUG-2 slots into TUG-3 groups of seven and add any VC-3 containers. Third, pack TUG-3 groups into STM-1 frames, three per frame.',
                )}
              </P>
              <Worked
                id="worked-sdh"
                title={workedTitle}
                problem={t(
                  "Un enllaç ha de transportar 10 circuits d'1.5 Mbit/s, 20 de 2 Mbit/s, 6 de 5 Mbit/s i 2 de 30 Mbit/s. Troba el nombre de trames STM-1 necessàries i l'ocupació de l'enllaç.",
                  'Un enlace debe transportar 10 circuitos de 1.5 Mbit/s, 20 de 2 Mbit/s, 6 de 5 Mbit/s y 2 de 30 Mbit/s. Halla el número de tramas STM-1 necesarias y la ocupación del enlace.',
                  'A link must carry 10 circuits of 1.5 Mbit/s, 20 of 2 Mbit/s, 6 of 5 Mbit/s, and 2 of 30 Mbit/s. Find the required number of STM-1 frames and the link utilisation.',
                )}
                steps={[
                  {
                    do: t(
                      'Assigna cada demanda al contenidor més petit que la cobreix: 10 VC-11, 20 VC-12, 6 VC-2 i 2 VC-3.',
                      'Asigna cada demanda al contenedor más pequeño que la cubre: 10 VC-11, 20 VC-12, 6 VC-2 y 2 VC-3.',
                      'Map each demand to its smallest fitting container: 10 VC-11, 20 VC-12, 6 VC-2, and 2 VC-3.',
                    ),
                  },
                  {
                    do: t(
                      'Compta les ranures TUG-2 dels contenidors petits, arrodonint per excés per a cada tipus.',
                      'Cuenta las ranuras TUG-2 de los contenedores pequeños, redondeando por exceso para cada tipo.',
                      'Count TUG-2 slots for the small containers, rounding up per type.',
                    ),
                    eq: tex`\lceil 10/4\rceil + \lceil 20/3\rceil + 6 = ${String(PACK.tug2['VC-11'])} + ${String(PACK.tug2['VC-12'])} + 6 = ${String(PACK.tug2Total)}`,
                  },
                  {
                    do: t(
                      'Agrupa els TUG-2 en blocs TUG-3 de set i afegeix-hi els contenidors VC-3.',
                      'Agrupa los TUG-2 en bloques TUG-3 de siete y añade los contenedores VC-3.',
                      'Group TUG-2 into TUG-3 blocks of seven and add the VC-3 containers.',
                    ),
                    eq: tex`\lceil ${String(PACK.tug2Total)}/7\rceil + 2 = ${String(PACK.vc3Slots)}`,
                  },
                  {
                    do: t(
                      'Empaqueta tres blocs TUG-3 dins de cada STM-1.',
                      'Empaqueta tres bloques TUG-3 dentro de cada STM-1.',
                      'Pack three TUG-3 blocks into each STM-1.',
                    ),
                    eq: tex`\lceil ${String(PACK.vc3Slots)}/3\rceil = ${String(PACK.stm1)}`,
                  },
                  {
                    do: t(
                      "Calcula l'ocupació amb les velocitats dels tributaris dels contenidors.",
                      'Calcula la ocupación con las velocidades de los tributarios de los contenedores.',
                      'Compute utilisation using container tributary rates.',
                    ),
                    eq: tex`\frac{${CONTAINERS.map((c) => tex`${String(DEMAND[c.id])}\cdot ${String(c.rate)}`).join(' + ')}}{${String(PACK.stm1)}\cdot 155.52} = \frac{${tn(carriedMbps(DEMAND), 3)}}{${tn(PACK.stm1 * STM1_MBPS)}} = ${tn(utilisation(DEMAND, PACK.stm1) * 100)}\%`,
                  },
                ]}
              />
              <P>
                {t(
                  "L'ocupació té **dues definicions habituals**. El càlcul anterior utilitza les velocitats nominals dels contenidors (2.048 Mbit/s per VC-12). L'alternativa utilitza les velocitats sol·licitades pel client (2 Mbit/s per al mateix circuit):",
                  'La ocupación tiene **dos definiciones habituales**. El cálculo anterior utiliza las velocidades nominales de los contenedores (2.048 Mbit/s por VC-12). La alternativa utiliza las velocidades solicitadas por el cliente (2 Mbit/s para el mismo circuito):',
                  'Utilisation has **two common definitions**. The calculation above uses nominal container rates (2.048 Mbit/s per VC-12). The alternative uses the customer-requested rates (2 Mbit/s for the same circuit):',
                )}
              </P>
              <Eq>
                {tex`\frac{10\cdot 1.5 + 20\cdot 2 + 6\cdot 5 + 2\cdot 30}{${String(PACK.stm1)}\cdot 155.52} = \frac{145}{${tn(PACK.stm1 * STM1_MBPS)}} = ${tn((145 / (PACK.stm1 * STM1_MBPS)) * 100)}\%`}
              </Eq>
              <P>
                {t(
                  "Si un enunciat d'examen inclou una taula amb les velocitats dels contenidors, utilitza aquelles. Si només indica les velocitats sol·licitades dels circuits, utilitza aquestes i indica explícitament quina definició has aplicat.",
                  'Si un enunciado de examen incluye una tabla con las velocidades de los contenedores, utiliza esas. Si solo indica las velocidades solicitadas de los circuitos, utiliza estas e indica explícitamente qué definición has aplicado.',
                  'If an exam statement prints a table of container rates, use those. If it lists only requested circuit rates, use those instead, and state explicitly which definition you applied.',
                )}
              </P>
              <P>
                {t(
                  "Quan es pregunti quants contenidors addicionals d'un tipus hi caben, compta tant les ranures TUG-2 buides **com** les places lliures dins de les ranures TUG-2 parcialment ocupades d'aquell mateix tipus. Per exemple, un TUG-2 que porta dos VC-12 encara té espai per a un VC-12 més.",
                  'Cuando se pregunte cuántos contenedores adicionales de un tipo caben, cuenta tanto las ranuras TUG-2 vacías **como** las plazas libres dentro de las ranuras TUG-2 parcialmente ocupadas de ese mismo tipo. Por ejemplo, un TUG-2 que lleva dos VC-12 todavía tiene espacio para un VC-12 más.',
                  'When asked how many more containers of a type fit, count both empty TUG-2 slots **and** unused spaces inside partially filled TUG-2 slots of that same type. For example, a TUG-2 holding two VC-12 still has room for one more VC-12.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'network',
          title: t(
            'Camins multienllaç i sentits',
            'Caminos multienlace y sentidos',
            'Multi-link paths and directions',
          ),
          body: (
            <>
              <P>
                {t(
                  "Un circuit extrem a extrem d'A a C passant per B ocupa un contenidor en **tots dos** enllaços. Compta quants circuits caben en cada enllaç per separat i pren el mínim.",
                  'Un circuito extremo a extremo de A a C pasando por B ocupa un contenedor en **ambos** enlaces. Cuenta cuántos circuitos caben en cada enlace por separado y toma el mínimo.',
                  'An end-to-end circuit from A to C through B occupies a container on **both** links. Count how many circuits fit on each link independently and take the minimum.',
                )}
              </P>
              <P>
                {t(
                  "Cada sentit circula per la seva pròpia fibra i es dimensiona per separat. Una demanda unidireccional d'A a C carrega els enllaços A a B i B a C sense afectar el sentit invers. Quan un problema estableix demandes **simètriques**, suma la demanda inversa simètrica a cada parell perquè ambdós sentits transportin el mateix total.",
                  'Cada sentido circula por su propia fibra y se dimensiona por separado. Una demanda unidireccional de A a C carga los enlaces A a B y B a C sin afectar al sentido inverso. Cuando un problema establece demandas **simétricas**, suma la demanda inversa reflejada a cada par para que ambos sentidos transporten el mismo total.',
                  'Each direction runs on its own fibre and is dimensioned separately. A one-way demand from A to C loads links A to B and B to C while leaving the reverse direction untouched. When a problem makes demands **symmetric**, add the mirrored reverse demand to every pair so both directions carry the same total.',
                )}
              </P>
              <Predict
                question={t(
                  "L'enllaç d'A a B té espai per a 12 VC-12 més i l'enllaç de B a C té espai per a 5. Quants circuits VC-12 nous poden anar d'A a C?",
                  'El enlace de A a B tiene espacio para 12 VC-12 más y el enlace de B a C tiene espacio para 5. ¿Cuántos circuitos VC-12 nuevos pueden ir de A a C?',
                  'Link A to B has room for 12 more VC-12 and link B to C has room for 5. How many new VC-12 circuits can run from A to C?',
                )}
                options={['5', '12', '17']}
                answer={0}
                why={t(
                  "Cada circuit d'A a C necessita capacitat en tots dos enllaços, de manera que l'enllaç més just limita el total a 5. Les 7 places restants d'A a B encara poden donar servei a circuits que acabin a B.",
                  'Cada circuito de A a C necesita capacidad en ambos enlaces, de modo que el enlace más justo limita el total a 5. Las 7 plazas restantes de A a B aún pueden dar servicio a circuitos que terminen en B.',
                  'Every A-to-C circuit needs capacity on both links, so the tighter link caps the total at 5. The remaining 7 slots on A to B can still serve circuits terminating at B.',
                )}
              />
            </>
          ),
        },
        {
          id: 'choice',
          title: t(
            'Triar circuits sota un límit',
            'Elegir circuitos bajo un límite',
            'Choosing circuits under a cap',
          ),
          body: (
            <>
              <P>
                {t(
                  'Quan la demanda supera un STM-1 i els ingressos creixen amb la velocitat transportada, compara quants megabits per segon aporta cada contenidor per ranura TUG-2:',
                  'Cuando la demanda supera un STM-1 y los ingresos crecen con la velocidad transportada, compara cuántos megabits por segundo aporta cada contenedor por ranura TUG-2:',
                  'When demand exceeds one STM-1 and revenue scales with carried rate, compare how many megabits per second each container yields per TUG-2 slot:',
                )}
              </P>
              <Table
                caption={t(
                  'Velocitat transportada per ranura TUG-2 plena',
                  'Velocidad transportada por ranura TUG-2 llena',
                  'Carried rate per full TUG-2 slot',
                )}
                head={[
                  t(
                    'Combinació de contenidors',
                    'Combinación de contenedores',
                    'Container mix',
                  ),
                  t('Mbit/s per TUG-2', 'Mbit/s por TUG-2', 'Mbit/s per TUG-2'),
                ]}
                rows={[
                  ['1 VC-2', '6.312'],
                  ['4 VC-11', '6.176'],
                  ['3 VC-12', '6.144'],
                  [
                    t("1/7 d'un VC-3", '1/7 de un VC-3', '1/7 of a VC-3'),
                    '4.910',
                  ],
                ]}
              />
              <P>
                {t(
                  "Un TUG-2 ple de contenidors petits rendeix més que un VC-3 (4.910 Mbit/s per ranura); per tant, descarta primer els circuits VC-3 sempre que els circuits petits puguin omplir les seves set ranures, i descarta els grups parcials abans que els plens. Comprova combinacions adjacents intercanviant una ranura per confirmar el màxim. Si s'utilitzen velocitats sol·licitades pel client, recalcula la taula de velocitat per TUG-2 perquè l'ordre pot canviar.",
                  'Un TUG-2 lleno de contenedores pequeños rinde más que un VC-3 (4.910 Mbit/s por ranura); por tanto, descarta primero los circuitos VC-3 siempre que los circuitos pequeños puedan llenar sus siete ranuras, y descarta los grupos parciales antes que los llenos. Comprueba combinaciones adyacentes intercambiando una ranura para confirmar el máximo. Al usar velocidades solicitadas por el cliente, recalcula la tabla de velocidad por TUG-2 porque el orden puede cambiar.',
                  'A full TUG-2 of small containers outperforms a VC-3 (4.910 Mbit/s per slot), so drop VC-3 circuits first whenever small circuits can fill their seven slots, and drop partial groups before full ones. Check adjacent combinations by swapping one slot to confirm the maximum. When using customer-requested rates, recompute the rate-per-TUG-2 table because the ranking can change.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'frame',
          title: t('La trama STM-1', 'La trama STM-1', 'The STM-1 frame'),
          body: (
            <>
              <P>
                {t(
                  tex`Una trama STM-1 és una matriu de 270 columnes per 9 files, transmesa fila per fila 8000 vegades per segon (una cada 125 µs). Un byte per trama equival a $8 \times 8000 = 64$ kbit/s, un canal digital de veu, i la velocitat completa de la trama en resulta directament:`,
                  tex`Una trama STM-1 es una matriz de 270 columnas por 9 filas, transmitida fila por fila 8000 veces por segundo (una cada 125 µs). Un byte por trama equivale a $8 \times 8000 = 64$ kbit/s, un canal digital de voz, y la velocidad completa de la trama se obtiene directamente:`,
                  tex`An STM-1 frame is a grid of 270 columns by 9 rows, transmitted row by row 8000 times per second (once every 125 µs). One byte per frame equals $8 \times 8000 = 64$ kbit/s, one digital voice channel, and the full frame rate follows directly:`,
                )}
              </P>
              <Eq>{tex`270\cdot 9\cdot 8\cdot 8000 = 155.52\text{ Mbit/s}`}</Eq>
              <FrameMapFigure />
              <P>
                {t(
                  "El **punter AU-4** registra el byte d'inici del contenidor virtual dins la zona de càrrega útil. Si el rellotge d'un tributari entrant deriva lleugerament ràpid o lent, el punter AU-4 s'ajusta en increments de tres bytes sense descartar trames. Com que la posició de cada tributari es coneix pel seu punter, un multiplexor d'inserció-extracció pot extreure un únic circuit de 2 Mbit/s directament sense demultiplexar tot el flux, a diferència del que exigien les jerarquies PDH antigues.",
                  'El **puntero AU-4** registra el byte de inicio del contenedor virtual dentro del área de carga útil. Si el reloj de un tributario entrante deriva ligeramente rápido o lento, el puntero AU-4 se ajusta en incrementos de tres bytes sin descartar tramas. Como la posición de cada tributario se conoce por su puntero, un multiplexor de inserción-extracción puede extraer un único circuito de 2 Mbit/s directamente sin demultiplexar todo el flujo, a diferencia de lo que exigían las jerarquías PDH antiguas.',
                  "The **AU-4 pointer** records the starting byte of the virtual container inside the payload area. If an incoming tributary clock drifts slightly fast or slow, the AU-4 pointer adjusts in three-byte increments rather than dropping frames. Because every tributary's position is known from its pointer, an add-drop multiplexer can extract a single 2 Mbit/s circuit directly without demultiplexing the entire stream, which older PDH hierarchies required.",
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
                  'Velocitats de línia: STM-1 155.52, STM-4 622.08, STM-16 2488.32, STM-64 9953.28 Mbit/s. La durada de la trama és sempre de 125 µs.',
                  'Velocidades de línea: STM-1 155.52, STM-4 622.08, STM-16 2488.32, STM-64 9953.28 Mbit/s. La duración de la trama es siempre de 125 µs.',
                  'Line rates: STM-1 155.52, STM-4 622.08, STM-16 2488.32, STM-64 9953.28 Mbit/s. Frame duration is always 125 µs.',
                ),
                t(
                  'E1 és de 2.048 Mbit/s (32 canals de 64 kbit/s, 30 de veu). T1 és de 1.544 Mbit/s.',
                  'E1 es de 2.048 Mbit/s (32 canales de 64 kbit/s, 30 de voz). T1 es de 1.544 Mbit/s.',
                  'E1 is 2.048 Mbit/s (32 channels of 64 kbit/s, 30 for voice). T1 is 1.544 Mbit/s.',
                ),
                t(
                  'Nivells PDH: E2 8.448, E3 34.368, E4 139.264 Mbit/s. PDH afegeix bits de justificació a cada etapa perquè els rellotges són plesiòcrons.',
                  'Niveles PDH: E2 8.448, E3 34.368, E4 139.264 Mbit/s. PDH añade bits de justificación en cada etapa porque los relojes son plesiócronos.',
                  'PDH levels: E2 8.448, E3 34.368, E4 139.264 Mbit/s. PDH adds justification bits at each stage because clocks are plesiochronous.',
                ),
                t(
                  'Àmbits de sobrecàrrega: RSOH acaba als regeneradors, MSOH als multiplexors i POH als extrems de trajecte.',
                  'Ámbitos de sobrecarga: RSOH termina en los regeneradores, MSOH en los multiplexores y POH en los extremos de trayecto.',
                  'Overhead scopes: RSOH terminates at regenerators, MSOH at multiplexers, and POH at path endpoints.',
                ),
                t(
                  "Elements de xarxa SDH: multiplexor terminal, multiplexor d'inserció-extracció (ADM), commutador digital de connexió creuada (DXC) i regenerador.",
                  'Elementos de red SDH: multiplexor terminal, multiplexor de inserción-extracción (ADM), conmutador digital de conexión cruzada (DXC) y regenerador.',
                  'SDH network elements: terminal multiplexer, add-drop multiplexer (ADM), digital cross-connect (DXC), and regenerator.',
                ),
                t(
                  'Els anells SDH protegits es recuperen en menys de 50 ms.',
                  'Los anillos SDH protegidos se recuperan en menos de 50 ms.',
                  'Protected SDH rings recover in under 50 ms.',
                ),
              ]}
            />
          ),
        },
      ]}
    />
  )
}
