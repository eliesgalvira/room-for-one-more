import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { FillFigure, RingFigure } from '@/figures/rings.tsx'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

export function RingsPage() {
  const { t } = useLocale()
  return (
    <Lesson
      path="/rings"
      lead={t(
        "Quan diversos fluxos comparteixen enllaços, l'equitat max-min assigna cabals de manera que cap flux queda desatès i la capacitat sobrant es redistribueix. Els anells dobles combinen aquest repartiment amb recuperació automàtica davant de talls.",
        'Cuando varios flujos comparten enlaces, la equidad max-min asigna caudales de modo que ningún flujo queda desatendido y la capacidad sobrante se redistribuye. Los anillos dobles combinan este reparto con recuperación automática ante cortes.',
        'When multiple flows share links, max-min fairness allocates rates so no flow is starved while unused capacity is redistributed. Dual rings combine this with automatic cut recovery.',
      )}
      sections={[
        {
          id: 'fair',
          title: t('Equitat max-min', 'Equidad max-min', 'Max-min fairness'),
          body: (
            <>
              <P>
                {t(
                  "Repartir cada enllaç a parts iguals desaprofita capacitat quan algun flux queda limitat per un enllaç més restrictiu en un altre punt. Una assignació compleix l'**equitat max-min** quan no es pot augmentar el cabal de cap flux sense reduir el d'un altre flux que ja té el mateix cabal o menys.",
                  'Repartir cada enlace a partes iguales desaprovecha capacidad cuando algún flujo queda limitado por un enlace más restrictivo en otro punto. Una asignación cumple la **equidad max-min** cuando no se puede aumentar el caudal de ningún flujo sin reducir el de otro flujo que ya tiene el mismo caudal o menos.',
                  "Splitting every link equally wastes capacity whenever one flow is capped by a tighter link elsewhere. An allocation is **max-min fair** when you cannot raise any flow's rate without lowering another flow that already has the same or less.",
                )}
              </P>
              <P>
                {t(
                  "Imagina que puges alhora el cabal de tots els fluxos oberts fins que s'omple l'enllaç més restrictiu. Fixa els fluxos que travessen aquest enllaç al seu repartiment per flux, resta els seus cabals de tots els enllaços que creuen i repeteix el procés fins a fixar tots els fluxos:",
                  'Imagina que subes a la vez el caudal de todos los flujos abiertos hasta que se llena el enlace más restrictivo. Fija los flujos que atraviesan ese enlace en su reparto por flujo, resta sus caudales de todos los enlaces que cruzan y repite el proceso hasta fijar todos los flujos:',
                  "Think of raising every open flow's rate together until the tightest link fills up. Freeze the flows crossing that link at its per-flow share, subtract their rates from every link they cross, and repeat until every flow is settled:",
                )}
              </P>
              <Eq>
                {t(
                  tex`r = \frac{C - \sum\text{cabals ja fixats}}{\text{fluxos encara oberts}}`,
                  tex`r = \frac{C - \sum\text{caudales ya fijados}}{\text{flujos aún abiertos}}`,
                  tex`r = \frac{C - \sum\text{rates already settled}}{\text{flows still open}}`,
                )}
              </Eq>
              <Predict
                question={t(
                  "El flux 2 travessa tres enllaços i l'enllaç central és el més restrictiu. Quin cabal pren el flux 2 al primer i al tercer enllaç?",
                  'El flujo 2 atraviesa tres enlaces y el enlace central es el más restrictivo. ¿Qué caudal toma el flujo 2 en el primero y en el tercero?',
                  'Flow 2 crosses three links, and the middle link is the tightest. What rate does flow 2 take on the first and third links?',
                )}
                options={[
                  t(
                    'Una part igual de cada enllaç de manera independent',
                    'Una parte igual de cada enlace de forma independiente',
                    'An equal share of each link independently',
                  ),
                  t(
                    "El mateix cabal fixat per l'enllaç central",
                    'El mismo caudal fijado por el enlace central',
                    'The same rate set by the middle link',
                  ),
                  t(
                    'Un cabal més alt als enllaços més amples',
                    'Un caudal mayor en los enlaces más anchos',
                    'A higher rate on the wider links',
                  ),
                ]}
                answer={1}
                why={t(
                  "Un mateix flux té un únic cabal d'extrem a extrem. El seu enllaç coll d'ampolla limita allò que transporta a tots els altres enllaços del seu camí i deixa la capacitat restant d'aquests enllaços per a la resta de fluxos.",
                  'Un mismo flujo tiene un único caudal extremo a extremo. Su enlace cuello de botella limita lo que transporta en el resto de enlaces de su camino y deja la capacidad restante de esos enlaces para los demás flujos.',
                  'A single flow has one end-to-end rate. Its tightest link caps what it carries on every other link along its path, leaving the remaining capacity on those links for other flows.',
                )}
              />
              <FillFigure />
            </>
          ),
        },
        {
          id: 'weights',
          title: t(
            'Pesos i cabals mínims',
            'Pesos y caudales mínimos',
            'Weights and minimum rates',
          ),
          sub: [
            {
              id: 'worked-weights',
              title: t(
                'Repartir un enllaç',
                'Repartir un enlace',
                'Sharing one link',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  "En l'equitat max-min ponderada, se substitueix el nombre de fluxos del denominador per la suma dels pesos oberts. Un flux de pes 3 rep tres parts del seu enllaç coll d'ampolla:",
                  'En la equidad max-min ponderada, se sustituye el número de flujos del denominador por la suma de los pesos abiertos. Un flujo de peso 3 recibe tres partes de su enlace cuello de botella:',
                  'With weighted max-min fairness, replace the flow count in the denominator with the sum of open weights. A flow of weight 3 receives three shares of its bottleneck link:',
                )}
              </P>
              <Eq>
                {t(
                  tex`r_i = w_i\cdot\frac{C - \sum\text{fixats}}{\sum\text{pesos oberts}}`,
                  tex`r_i = w_i\cdot\frac{C - \sum\text{fijados}}{\sum\text{pesos abiertos}}`,
                  tex`r_i = w_i\cdot\frac{C - \sum\text{settled}}{\sum\text{open weights}}`,
                )}
              </Eq>
              <Table
                caption={t(
                  'Regles de repartiment en un sol enllaç (capacitat B, mínims M₁ a Mₙ que sumen M)',
                  'Reglas de reparto en un solo enlace (capacidad B, mínimos M₁ a Mₙ que suman M)',
                  'Single-link sharing rules (capacity B, minima M₁ to Mₙ summing to M)',
                )}
                head={[
                  t('Regla', 'Regla', 'Rule'),
                  t('Cabal del flux i', 'Caudal del flujo i', 'Rate of flow i'),
                ]}
                rows={[
                  [
                    t(
                      "Mínim més repartiment igual de l'excedent",
                      'Mínimo más reparto igual del excedente',
                      'Minimum plus equal share of surplus',
                    ),
                    '$M_i + (B-M)/N$',
                  ],
                  [
                    t(
                      'Proporcional al mínim',
                      'Proporcional al mínimo',
                      'Proportional to minimum',
                    ),
                    '$B\\cdot M_i/M$',
                  ],
                  [
                    t(
                      "Pesos assignats per l'operador",
                      'Pesos asignados por el operador',
                      'Operator-assigned weights',
                    ),
                    '$B\\cdot w_i/\\sum w$',
                  ],
                ]}
              />
              <P>
                {t(
                  "Els circuits de cabal constant tenen una demanda fixa: primer es resten de la capacitat de l'enllaç i després es reparteix la resta entre els fluxos elàstics.",
                  'Los circuitos de caudal constante tienen una demanda fija: primero se restan de la capacidad del enlace y después se reparte el resto entre los flujos elásticos.',
                  'Constant-rate circuits have fixed demand: subtract them from link capacity first, then share the remainder among elastic flows.',
                )}
              </P>
              <Worked
                id="worked-weights"
                title={t(
                  'Repartir un enllaç entre quatre fluxos',
                  'Repartir un enlace entre cuatro flujos',
                  'Sharing one link across four flows',
                )}
                problem={t(
                  'Un enllaç de 100 Mbit/s transporta un circuit de cabal constant de 20 Mbit/s i tres fluxos elàstics amb mínims de 10, 20 i 30 Mbit/s. Compara les dues primeres regles de repartiment.',
                  'Un enlace de 100 Mbit/s transporta un circuito de caudal constante de 20 Mbit/s y tres flujos elásticos con mínimos de 10, 20 y 30 Mbit/s. Compara las dos primeras reglas de reparto.',
                  'A 100 Mbit/s link carries a 20 Mbit/s constant-rate circuit and three elastic flows with minima of 10, 20, and 30 Mbit/s. Compare the first two sharing rules.',
                )}
                steps={[
                  {
                    do: t(
                      'Resta primer el circuit de cabal constant.',
                      'Resta primero el circuito de caudal constante.',
                      'Subtract the constant-rate circuit first.',
                    ),
                    eq: tex`B = 100 - 20 = 80\text{ Mbit/s}`,
                  },
                  {
                    do: t(
                      'Mínim més excedent a parts iguals (queden 20 Mbit/s després de 10 + 20 + 30 = 60).',
                      'Mínimo más excedente a partes iguales (quedan 20 Mbit/s tras 10 + 20 + 30 = 60).',
                      'Minimum plus equal surplus (20 Mbit/s left after 10 + 20 + 30 = 60).',
                    ),
                    eq: tex`10 + \tfrac{20}{3} = 16.67 \qquad 26.67 \qquad 36.67`,
                  },
                  {
                    do: t(
                      'Proporcional als mínims.',
                      'Proporcional a los mínimos.',
                      'Proportional to the minima.',
                    ),
                    eq: tex`80\cdot\tfrac{10}{60} = 13.33 \qquad 26.67 \qquad 40`,
                  },
                  {
                    do: t(
                      'Totes dues assignacions sumen 80 Mbit/s; la regla proporcional dona més excedent als contractes amb un mínim més alt.',
                      'Ambas asignaciones suman 80 Mbit/s; la regla proporcional da más excedente a los contratos con un mínimo más alto.',
                      'Both allocations sum to 80 Mbit/s; the proportional rule gives more surplus to higher-minimum contracts.',
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'time',
          title: t(
            'Fluxos que comencen i acaben',
            'Flujos que empiezan y terminan',
            'Flows starting and stopping',
          ),
          sub: [
            {
              id: 'worked-timed',
              title: t(
                'Tres transferències temporitzades',
                'Tres transferencias temporizadas',
                'Three timed transfers',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  "Els repartiments justos només es mantenen constants mentre el conjunt de fluxos actius no canvia. Divideix la línia temporal a cada instant d'inici i de final, resol l'equitat max-min en cada interval per separat i suma cabal per durada per obtenir el volum total.",
                  'Los repartos justos solo se mantienen constantes mientras el conjunto de flujos activos no cambia. Divide la línea temporal en cada instante de inicio y fin, resuelve la equidad max-min en cada intervalo por separado y suma caudal por duración para obtener el volumen total.',
                  'Fair shares stay constant only while the active set of flows is unchanged. Split the timeline at every start and finish event, solve max-min fairness on each interval separately, and sum rate times duration to get total volume.',
                )}
              </P>
              <Worked
                id="worked-timed"
                title={t(
                  'Tres transferències temporitzades',
                  'Tres transferencias temporizadas',
                  'Three timed transfers',
                )}
                problem={t(
                  "L'enllaç 1 té 80 Mbit/s i l'enllaç 2 té 240 Mbit/s. El flux 1 travessa tots dos de 0 a 4 s. El flux 2 fa servir l'enllaç 2 d'1 a 3 s, i el flux 3 fa servir l'enllaç 2 de 2 a 5 s. Quantes dades transfereix el flux 2?",
                  'El enlace 1 tiene 80 Mbit/s y el enlace 2 tiene 240 Mbit/s. El flujo 1 atraviesa ambos de 0 a 4 s. El flujo 2 usa el enlace 2 de 1 a 3 s, y el flujo 3 usa el enlace 2 de 2 a 5 s. ¿Cuántos datos transfiere el flujo 2?',
                  'Link 1 has 80 Mbit/s and link 2 has 240 Mbit/s. Flow 1 crosses both from 0 to 4 s. Flow 2 uses link 2 from 1 to 3 s, and flow 3 uses link 2 from 2 to 5 s. How much data does flow 2 transfer?',
                )}
                steps={[
                  {
                    do: t(
                      "**De 0 a 1 s.** Només el flux 1 és actiu; l'enllaç 1 el limita a 80 Mbit/s.",
                      '**De 0 a 1 s.** Solo el flujo 1 está activo; el enlace 1 lo limita a 80 Mbit/s.',
                      '**0 to 1 s.** Only flow 1 is active; link 1 caps it at 80 Mbit/s.',
                    ),
                  },
                  {
                    do: t(
                      "**D'1 a 2 s.** L'enllaç 2 ofereix 120 Mbit/s a cadascun, però el flux 1 queda limitat a 80 Mbit/s per l'enllaç 1, així que el flux 2 pren els 160 Mbit/s restants.",
                      '**De 1 a 2 s.** El enlace 2 ofrece 120 Mbit/s a cada uno, pero el flujo 1 queda limitado a 80 Mbit/s por el enlace 1, así que el flujo 2 toma los 160 Mbit/s restantes.',
                      '**1 to 2 s.** Link 2 offers 120 Mbit/s each, yet flow 1 is capped at 80 Mbit/s by link 1, so flow 2 takes the remaining 160 Mbit/s.',
                    ),
                    eq: tex`240 - 80 = 160\text{ Mbit/s}`,
                  },
                  {
                    do: t(
                      "**De 2 a 3 s.** Els tres fluxos són actius. L'enllaç 2 ofereix 80 Mbit/s a cadascun, igual que l'enllaç 1.",
                      '**De 2 a 3 s.** Los tres flujos están activos. El enlace 2 ofrece 80 Mbit/s a cada uno, igual que el enlace 1.',
                      '**2 to 3 s.** All three flows are active. Link 2 offers 80 Mbit/s each, matching link 1.',
                    ),
                    eq: tex`240/3 = 80\text{ Mbit/s}`,
                  },
                  {
                    do: t(
                      'Multiplica cabal per durada en cada interval actiu del flux 2.',
                      'Multiplica caudal por duración en cada intervalo activo del flujo 2.',
                      'Multiply rate by duration over each active interval for flow 2.',
                    ),
                    eq: tex`160\cdot 1 + 80\cdot 1 = 240\text{ Mbit}`,
                  },
                ]}
              />
              <P>
                {t(
                  "Donar més pes al flux 1 només canvia el repartiment a l'enllaç 2. Mai no pot fer pujar el flux 1 per sobre del sostre de 80 Mbit/s de l'enllaç 1.",
                  'Dar más peso al flujo 1 solo cambia el reparto en el enlace 2. Nunca puede elevar el flujo 1 por encima del techo de 80 Mbit/s del enlace 1.',
                  "Giving flow 1 a higher weight changes only the split on link 2. It can never raise flow 1 above link 1's 80 Mbit/s ceiling.",
                )}
              </P>
            </>
          ),
        },
        {
          id: 'ring',
          title: t(
            'Anells dobles i protecció davant de talls',
            'Anillos dobles y protección ante cortes',
            'Dual rings and cut protection',
          ),
          sub: [
            {
              id: 'worked-loads',
              title: t(
                'Recuperar els cabals dels fluxos',
                'Recuperar los caudales de los flujos',
                'Recovering flow rates',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  'Un anell doble té dues fibres que transporten trànsit en sentits oposats. Cada tram consta, per tant, de dos enllaços dirigits, i un flux només competeix amb els fluxos que viatgen en el mateix **sentit** per aquell tram.',
                  'Un anillo doble tiene dos fibras que transportan tráfico en sentidos opuestos. Cada tramo consta, por tanto, de dos enlaces dirigidos, y un flujo solo compite con los flujos que viajan en el mismo **sentido** por ese tramo.',
                  'A dual ring has two fibres carrying traffic in opposite directions. Every span therefore consists of two directed links, and a flow competes only with flows travelling in the same **direction** on that span.',
                )}
              </P>
              <P>
                {t(
                  "Quan es talla un tram, els dos nodes adjacents connecten els dos anells entre si. El trànsit viatja fins al tall, fa loopback cap a l'anell oposat i recorre l'altre cantó fins al destí. La recuperació triga menys de 50 ms, mentre els fluxos passen a compartir camins més llargs sobre menys trams.",
                  'Cuando se corta un tramo, los dos nodos adyacentes conectan ambos anillos entre sí. El tráfico viaja hasta el corte, hace loopback hacia el anillo opuesto y rodea por el otro lado hasta su destino. La recuperación tarda menos de 50 ms, mientras los flujos pasan a compartir caminos más largos sobre menos tramos.',
                  'When a span is cut, the two adjacent nodes bridge the two rings together. Traffic travels to the break, loops onto the opposite ring, and goes around the other way to its destination. Recovery takes under 50 ms, while flows now share longer paths across fewer spans.',
                )}
              </P>
              <RingFigure />
              <P>
                {t(
                  "Amb **protecció per loopback al tall** (per defecte als problemes d'examen), un flux afectat viatja fins al tall, gira cua cap a l'anell invers i torna a passar pel seu propi origen. Amb **reencaminament des de l'origen**, s'avisa la font i envia directament per l'anell invers, estalviant capacitat a canvi d'una reacció més lenta. Comprova quin mode especifica l'enunciat i escriu cada camí dirigit abans de comptar fluxos per tram.",
                  'Con **protección por loopback en el corte** (por defecto en los problemas de examen), un flujo afectado viaja hasta el corte, da la vuelta hacia el anillo inverso y vuelve a pasar por su propio origen. Con **reencaminamiento desde el origen**, se avisa a la fuente y envía directamente por el anillo inverso, ahorrando capacidad a cambio de una reacción más lenta. Comprueba qué modo especifica el enunciado y escribe cada camino dirigido antes de contar flujos por tramo.',
                  'With **loopback at the cut** (default in exam problems), an affected flow travels to the break, turns back onto the reverse ring, and passes its own source again. With **source rerouting**, the source is notified and sends directly onto the reverse ring, saving capacity at the cost of slower reaction. Check which mode the problem specifies and list every directed path before counting flows per span.',
                )}
              </P>
              <P>
                {t(
                  "Els problemes inversos donen les càrregues dels enllaços després d'un tall i demanen els cabals individuals de cada flux. Busca un enllaç dirigit que només faci servir un flux: la seva càrrega és el cabal d'aquell flux. Resta aquest flux de tots els altres enllaços que travessa i repeteix. Un cop coneguts tots els cabals, torna a col·locar cada flux al seu camí més curt intacte per trobar la capacitat prèvia al tall necessària a l'enllaç més carregat.",
                  'Los problemas inversos dan las cargas de los enlaces tras un corte y piden los caudales individuales de cada flujo. Busca un enlace dirigido que solo use un flujo: su carga es el caudal de ese flujo. Resta ese flujo de todos los demás enlaces que atraviesa y repite. Una vez conocidos todos los caudales, vuelve a situar cada flujo en su camino más corto intacto para hallar la capacidad previa al corte necesaria en el enlace más cargado.',
                  "Reverse problems give link loads after a cut and ask for the individual flow rates. Find a directed link used by only one flow: its load equals that flow's rate. Subtract that flow from every other link it crosses and repeat. Once all flow rates are known, place each flow back onto its shortest intact path to find the pre-cut capacity required on the busiest link.",
                )}
              </P>
              <Worked
                id="worked-loads"
                title={t(
                  'Recuperar els cabals a partir de les càrregues dels enllaços',
                  'Recuperar los caudales a partir de las cargas de los enlaces',
                  'Recovering flow rates from link loads',
                )}
                problem={t(
                  "Després d'un tall, el flux 1 segueix B-C-D, el flux 2 segueix C-D-E i el flux 3 segueix B-C. Les càrregues mesurades als enllaços són 7 Gbit/s (de B a C), 9 Gbit/s (de C a D) i 5 Gbit/s (de D a E).",
                  'Tras un corte, el flujo 1 sigue B-C-D, el flujo 2 sigue C-D-E y el flujo 3 sigue B-C. Las cargas medidas en los enlaces son 7 Gbit/s (de B a C), 9 Gbit/s (de C a D) y 5 Gbit/s (de D a E).',
                  'After a cut, flow 1 follows B-C-D, flow 2 follows C-D-E, and flow 3 follows B-C. Measured link loads are 7 Gbit/s (B to C), 9 Gbit/s (C to D), and 5 Gbit/s (D to E).',
                )}
                steps={[
                  {
                    do: t(
                      'Només el flux 2 travessa de D a E, de manera que el flux 2 transporta 5 Gbit/s.',
                      'Solo el flujo 2 atraviesa de D a E, de modo que el flujo 2 transporta 5 Gbit/s.',
                      'Only flow 2 crosses D to E, so flow 2 carries 5 Gbit/s.',
                    ),
                  },
                  {
                    do: t(
                      'De C a D passen els fluxos 1 i 2.',
                      'De C a D pasan los flujos 1 y 2.',
                      'C to D carries flows 1 and 2.',
                    ),
                    eq: t(
                      tex`9 - 5 = 4\text{ Gbit/s per al flux 1}`,
                      tex`9 - 5 = 4\text{ Gbit/s para el flujo 1}`,
                      tex`9 - 5 = 4\text{ Gbit/s for flow 1}`,
                    ),
                  },
                  {
                    do: t(
                      'De B a C passen els fluxos 1 i 3.',
                      'De B a C pasan los flujos 1 y 3.',
                      'B to C carries flows 1 and 3.',
                    ),
                    eq: t(
                      tex`7 - 4 = 3\text{ Gbit/s per al flux 3}`,
                      tex`7 - 4 = 3\text{ Gbit/s para el flujo 3}`,
                      tex`7 - 4 = 3\text{ Gbit/s for flow 3}`,
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'by-heart',
          title: t("Abans de l'examen", 'Antes del examen', 'Before the exam'),
          body: (
            <>
              <ByHeart
                items={[
                  t(
                    "Un sol tall en un tram deixa tots els nodes accessibles. Dos talls parteixen l'anell en illes inconnexes.",
                    'Un solo corte en un tramo deja todos los nodos accesibles. Dos cortes parten el anillo en islas inconexas.',
                    'A single span cut leaves every node reachable. Two cuts split the ring into disconnected islands.',
                  ),
                  t(
                    "L'extracció en destí retira cada trama en arribar al destí i allibera els trams posteriors per a altres fluxos.",
                    'La extracción en destino retira cada trama al llegar a su destino y libera los tramos posteriores para otros flujos.',
                    'Destination stripping removes a frame at its destination, freeing downstream spans for other flows.',
                  ),
                  t(
                    "La protecció d'anell es recupera en menys de 50 ms (la referència SDH).",
                    'La protección de anillo se recupera en menos de 50 ms (la referencia SDH).',
                    'Ring protection recovers in under 50 ms (the SDH benchmark).',
                  ),
                  t(
                    "Comprovació ràpida: en cada enllaç coll d'ampolla, els cabals fixats han de sumar exactament la capacitat de l'enllaç.",
                    'Comprobación rápida: en cada enlace cuello de botella, los caudales fijados deben sumar exactamente la capacidad del enlace.',
                    'Sanity check: on every bottleneck link, the settled rates must sum exactly to link capacity.',
                  ),
                ]}
              />
              <P>
                {t(
                  "Resolució de problemes d'anells:",
                  'Resolución de problemas de anillos:',
                  'Solving ring problems:',
                )}
              </P>
              <List
                items={[
                  t(
                    'Escriu el camí de cada flux enllaç per enllaç, mantenint el sentit explícit.',
                    'Escribe el camino de cada flujo enlace por enlace, manteniendo el sentido explícito.',
                    'Write every flow path link by link, keeping direction explicit.',
                  ),
                  t(
                    'Compta els fluxos oberts en cada enllaç dirigit i divideix la capacitat residual.',
                    'Cuenta los flujos abiertos en cada enlace dirigido y divide la capacidad residual.',
                    'Count open flows on each directed link and divide residual capacity.',
                  ),
                  t(
                    "Fixa l'enllaç més restrictiu, resta els seus fluxos de tots els enllaços que creuen i repeteix.",
                    'Fija el enlace más restrictivo, resta sus flujos de todos los enlaces que cruzan y repite.',
                    'Settle the tightest link, subtract its flows from all crossed links, and repeat.',
                  ),
                  t(
                    "Després d'un tall, recalcula de zero cada camí afectat abans de tornar a aplicar l'equitat max-min.",
                    'Tras un corte, recalcula desde cero cada camino afectado antes de volver a aplicar la equidad max-min.',
                    'After a cut, recompute every affected path from scratch before running max-min again.',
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
