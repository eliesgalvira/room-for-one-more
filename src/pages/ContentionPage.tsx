import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { jain } from '@/domain/contention.ts'
import {
  AddressFigure,
  ChannelFigure,
  HiddenFigure,
  JainFigure,
  SaturationFigure,
} from '@/figures/contention.tsx'
import { tn } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

export function ContentionPage() {
  const { t } = useLocale()
  return (
    <Lesson
      path="/contention"
      lead={t(
        "Quan moltes estacions saturades competeixen pel mateix canal Wi-Fi, les col·lisions i les ranures buides dominen el rendiment. Aquesta lliçó tracta el model de saturació de Bianchi, els terminals ocults, l'equitat a curt termini, les prioritats EDCA i l'adreçament de trames.",
        'Cuando muchas estaciones saturadas compiten por el mismo canal Wi-Fi, las colisiones y las ranuras libres dominan el rendimiento. Esta lección trata el modelo de saturación de Bianchi, los terminales ocultos, la equidad a corto plazo, las prioridades EDCA y el direccionamiento de tramas.',
        'When many saturated stations contend for the same Wi-Fi channel, collisions and idle backoff slots dominate performance. This lesson covers the Bianchi saturation model, hidden stations, short-term fairness, EDCA priorities, and frame addressing.',
      )}
      sections={[
        {
          id: 'saturation',
          title: t(
            'Cabal efectiu en saturació',
            'Caudal efectivo en saturación',
            'Saturation throughput',
          ),
          body: (
            <>
              <P>
                {t(
                  tex`Suposem que totes les $n$ estacions sempre tenen un paquet a punt per enviar. El temps del canal es divideix en una seqüència de ranures virtuals de tres tipus: ranura buida, transmissió amb èxit o col·lisió. Si cada estació transmet en una ranura de manera independent amb probabilitat $\tau$, la probabilitat $P_{tr}$ que almenys una estació transmeti i la probabilitat condicionada $P_s$ que ho faci exactament una són:`,
                  tex`Supongamos que las $n$ estaciones siempre tienen un paquete listo para enviar. El tiempo del canal se divide en una secuencia de ranuras virtuales de tres tipos: ranura libre, transmisión con éxito o colisión. Si cada estación transmite en una ranura de forma independiente con probabilidad $\tau$, la probabilidad $P_{tr}$ de que al menos una estación transmita y la probabilidad condicionada $P_s$ de que lo haga exactamente una son:`,
                  tex`Suppose all $n$ stations always have a packet ready to send. Channel time breaks into a sequence of virtual slots of three types: idle, successful transmission, or collision. If each station transmits in a slot independently with probability $\tau$, then the probability $P_{tr}$ that at least one station transmits and the conditional probability $P_s$ that exactly one does are:`,
                )}
              </P>
              <Eq>
                {tex`P_{tr} = 1-(1-\tau)^n \qquad P_s = \frac{n\tau(1-\tau)^{n-1}}{P_{tr}}`}
              </Eq>
              <Eq>
                {t(
                  tex`S = \frac{P_{tr}P_s\,E[\text{càrrega}]}{(1-P_{tr})\,\sigma + P_{tr}P_s\,T_s + P_{tr}(1-P_s)\,T_c}`,
                  tex`S = \frac{P_{tr}P_s\,E[\text{carga}]}{(1-P_{tr})\,\sigma + P_{tr}P_s\,T_s + P_{tr}(1-P_s)\,T_c}`,
                  tex`S = \frac{P_{tr}P_s\,E[\text{payload}]}{(1-P_{tr})\,\sigma + P_{tr}P_s\,T_s + P_{tr}(1-P_s)\,T_c}`,
                )}
              </Eq>
              <P>
                {t(
                  tex`La fracció $S$ equival als **bits de càrrega útil per ranura mitjana**, on $\sigma$ és una ranura buida, $T_s$ és un intercanvi amb èxit i $T_c$ és una col·lisió. El model de Bianchi combina aquesta expressió del cabal efectiu amb una cadena de Màrkov que relaciona $\tau$ amb la probabilitat de col·lisió i resol ambdues equacions conjuntament.`,
                  tex`La fracción $S$ equivale a los **bits de carga útil por ranura media**, donde $\sigma$ es una ranura libre, $T_s$ es un intercambio con éxito y $T_c$ es una colisión. El modelo de Bianchi combina esta expresión del caudal efectivo con una cadena de Márkov que relaciona $\tau$ con la probabilidad de colisión y resuelve ambas ecuaciones conjuntamente.`,
                  tex`The fraction $S$ equals **useful payload bits per average slot**, where $\sigma$ is an idle slot, $T_s$ is a successful exchange, and $T_c$ is a collision. Bianchi's model pairs this throughput formula with a Markov chain linking $\tau$ to the collision probability and solves both equations together.`,
                )}
              </P>
              <Predict
                question={t(
                  'Amb CWmin = 32 ranures i sense soroll al canal, quin esquema es veu més perjudicat en passar de 5 a 50 estacions?',
                  'Con CWmin = 32 ranuras y sin ruido en el canal, ¿qué esquema se ve más perjudicado al pasar de 5 a 50 estaciones?',
                  'With CWmin = 32 slots and zero channel noise, increasing from 5 to 50 stations hurts which scheme more?',
                )}
                options={[
                  t('Mode bàsic', 'Modo básico', 'Basic access'),
                  'RTS/CTS',
                  t(
                    'Tots dos perden igual',
                    'Ambos pierden lo mismo',
                    'Both lose the same',
                  ),
                ]}
                answer={0}
                why={t(
                  'Les col·lisions augmenten en tots dos esquemes. En mode bàsic cada col·lisió malgasta una trama de dades sencera, mentre que amb RTS/CTS només malgasta un RTS curt i manté el cabal quasi pla. Amb CWmin = 1024, totes dues corbes pugen al principi perquè les ranures buides eren la pèrdua principal.',
                  'Las colisiones aumentan en ambos esquemas. En modo básico cada colisión desperdicia una trama de datos entera, mientras que con RTS/CTS solo desperdicia un RTS corto y mantiene el caudal casi plano. Con CWmin = 1024, ambas curvas suben al principio porque las ranuras libres eran la pérdida principal.',
                  'Collisions increase in both schemes. Under basic access each collision wastes a full data frame, whereas under RTS/CTS it wastes only a short RTS, keeping throughput nearly flat. With CWmin = 1024, both curves rise first because idle slots were the main loss.',
                )}
              />
              <SaturationFigure />
              <P>
                {t(
                  tex`Els errors de transmissió entren al mateix denominador. Si el soroll corromp una trama de dades sense col·lisió amb probabilitat $p_e$, un èxit exigeix alhora un únic transmissor **i** una trama sense errors. En mode bàsic, una trama corrompuda no rep ACK i ocupa el canal durant $T_e = T_c$, la mateixa durada que una col·lisió. Amb RTS/CTS, la reserva ja s'ha completat abans que la trama de dades es corrompi, de manera que una trama malmesa malgasta un intercanvi sencer $T_e = T_s$:`,
                  tex`Los errores de transmisión entran en el mismo denominador. Si el ruido corrompe una trama de datos sin colisión con probabilidad $p_e$, un éxito exige a la vez un único transmisor **y** una trama sin errores. En modo básico, una trama corrupta no recibe ACK y ocupa el canal durante $T_e = T_c$, la misma duración que una colisión. Con RTS/CTS, la reserva ya ha tenido éxito antes de que la trama de datos se corrompa, de modo que una trama dañada desperdicia un intercambio entero $T_e = T_s$:`,
                  tex`Channel errors enter the same denominator. If noise corrupts a non-colliding data frame with probability $p_e$, a success requires both a single transmitter **and** an error-free frame. Under basic access, a corrupted frame gets no ACK and occupies the channel for $T_e = T_c$, the same duration as a collision. Under RTS/CTS, the reservation handshake already succeeded before the data frame is corrupted, so a spoiled data frame wastes a full exchange $T_e = T_s$:`,
                )}
              </P>
              <Eq>
                {t(
                  tex`P_1 = P_{tr}P_s(1-p_e) \qquad P_e = P_{tr}P_s p_e \qquad P_c = P_{tr}(1-P_s) \qquad S = \frac{P_1\,E[\text{càrrega}]}{(1-P_{tr})\,\sigma + P_1 T_s + P_e T_e + P_c T_c}`,
                  tex`P_1 = P_{tr}P_s(1-p_e) \qquad P_e = P_{tr}P_s p_e \qquad P_c = P_{tr}(1-P_s) \qquad S = \frac{P_1\,E[\text{carga}]}{(1-P_{tr})\,\sigma + P_1 T_s + P_e T_e + P_c T_c}`,
                  tex`P_1 = P_{tr}P_s(1-p_e) \qquad P_e = P_{tr}P_s p_e \qquad P_c = P_{tr}(1-P_s) \qquad S = \frac{P_1\,E[\text{payload}]}{(1-P_{tr})\,\sigma + P_1 T_s + P_e T_e + P_c T_c}`,
                )}
              </Eq>
              <List
                items={[
                  t(
                    '**Finestra petita, moltes estacions:** dominen les col·lisions.',
                    '**Ventana pequeña, muchas estaciones:** dominan las colisiones.',
                    '**Small window, many stations:** collisions dominate.',
                  ),
                  t(
                    '**Finestra gran, poques estacions:** dominen les ranures buides de backoff.',
                    '**Ventana grande, pocas estaciones:** dominan las ranuras libres de backoff.',
                    '**Large window, few stations:** idle backoff slots dominate.',
                  ),
                  t(
                    "**RTS/CTS** compensa amb trames llargues, moltes estacions en contenció o terminals ocults. Amb trames curtes, la sobrecàrrega de la reserva supera l'estalvi en col·lisions.",
                    '**RTS/CTS** compensa con tramas largas, muchas estaciones en contención o terminales ocultos. Con tramas cortas, la sobrecarga de la reserva supera el ahorro en colisiones.',
                    '**RTS/CTS** pays off with long frames, many contenders, or hidden stations. For short frames, the handshake overhead exceeds the collision savings.',
                  ),
                ]}
              />
            </>
          ),
        },
        {
          id: 'hidden',
          title: t('Terminals ocults', 'Terminales ocultos', 'Hidden stations'),
          body: (
            <>
              <P>
                {t(
                  "La detecció de portadora només funciona quan els transmissors en contenció es poden escoltar mútuament. Dues estacions situades a banda i banda d'un punt d'accés poden arribar totes dues a l'AP tot quedant fora de l'abast ràdio l'una de l'altra.",
                  'La detección de portadora solo funciona cuando los transmisores en contención pueden escucharse entre sí. Dos estaciones situadas a ambos lados de un punto de acceso pueden alcanzar ambas al AP quedando fuera del alcance radio una de la otra.',
                  "Carrier sensing works only when competing transmitters can hear each other. Two stations on opposite sides of an access point may both reach the AP while sitting outside each other's radio range.",
                )}
              </P>
              <HiddenFigure />
              <P>
                {t(
                  "Les trames RTS i CTS porten un camp de durada que cobreix tot l'intercanvi imminent. Qualsevol estació que rebi qualsevol de les dues actualitza el seu **NAV** (network allocation vector) i difereix fins que acabi l'intercanvi, encara que no detecti el senyal ràdio del transmissor. Les col·lisions encara poden passar sobre l'RTS de 20 bytes, mentre la trama de dades queda protegida.",
                  'Las tramas RTS y CTS llevan un campo de duración que cubre todo el intercambio inminente. Cualquier estación que reciba una u otra actualiza su **NAV** (network allocation vector) y difiere hasta que acabe el intercambio, aunque no detecte la señal radio del transmisor. Las colisiones aún pueden producirse sobre el RTS de 20 bytes, dejando protegida la trama de datos.',
                  "RTS and CTS carry a duration field covering the entire upcoming exchange. Any station that hears either frame updates its **NAV** (network allocation vector) and defers until the exchange finishes, even if it cannot sense the sender's radio signal. Collisions can still happen on the 20-byte RTS, leaving the data frame protected.",
                )}
              </P>
            </>
          ),
        },
        {
          id: 'jain',
          title: t(
            'Equitat a curt termini i índex de Jain',
            'Equidad a corto plazo e índice de Jain',
            'Short-term fairness and Jain index',
          ),
          sub: [
            {
              id: 'worked-jain',
              title: t(
                "Índex d'equitat de Jain en una finestra",
                'Índice de equidad de Jain en una ventana',
                'Jain index for one window',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  tex`DCF és equitatiu en intervals llargs. En un grapat de paquets pot descompensar-se: després d'una col·lisió, les estacions que perden dupliquen la finestra de contenció, mentre que la guanyadora la reinicia a $\text{CW}_{\min}$ i té més probabilitat de tornar a guanyar. L'índex d'equitat de Jain quantifica l'equitat entre $N$ estacions:`,
                  tex`DCF es equitativo en intervalos largos. En un puñado de paquetes puede desequilibrarse: tras una colisión, las estaciones que pierden duplican su ventana de contención, mientras que la ganadora la reinicia a $\text{CW}_{\min}$ y tiende a ganar de nuevo. El índice de equidad de Jain cuantifica la equidad entre $N$ estaciones:`,
                  tex`DCF is fair over long intervals. Over a handful of packets it can become skewed: after a collision, the losers double their contention window while the winner resets to $\text{CW}_{\min}$ and is likely to win again. The Jain index quantifies fairness across $N$ hosts:`,
                )}
              </P>
              <Eq>
                {tex`F = \frac{\left(\sum_i x_i\right)^2}{N\sum_i x_i^2}`}
              </Eq>
              <P>
                {t(
                  tex`$F$ val 1 quan totes $N$ estacions envien el mateix nombre de paquets i $1/N$ quan una sola se'ls queda tots. Per mesurar l'equitat a curt termini, fem lliscar una finestra fixa sobre la traça de transmissions i calculem la mitjana de $F$ sobre totes les finestres.`,
                  tex`$F$ vale 1 cuando las $N$ estaciones envían el mismo número de paquetes y $1/N$ cuando una sola se queda todos. Para medir la equidad a corto plazo, deslizamos una ventana fija sobre la traza de transmisiones y promediamos $F$ sobre todas las ventanas.`,
                  tex`$F$ equals 1 when all $N$ hosts send equally and $1/N$ when one host takes every packet. To measure short-term fairness, slide a fixed window across the transmission trace and average $F$ over all windows.`,
                )}
              </P>
              <P>
                {t(
                  tex`La mida de la finestra sovint es dona **normalitzada**, en paquets per estació. Amb tres estacions, una finestra normalitzada de 2 abasta $2 \times 3 = 6$ paquets.`,
                  tex`El tamaño de la ventana suele darse **normalizado**, en paquetes por estación. Con tres estaciones, una ventana normalizada de 2 abarca $2 \times 3 = 6$ paquetes.`,
                  tex`Window size is often given **normalised**, in packets per host. With three hosts, a normalised window of 2 spans $2 \times 3 = 6$ packets.`,
                )}
              </P>
              <JainFigure />
              <Worked
                id="worked-jain"
                title={t(
                  "Índex d'equitat de Jain en una finestra",
                  'Índice de equidad de Jain en una ventana',
                  'Jain index for one window',
                )}
                problem={t(
                  "En una finestra de 6 paquets entre tres estacions, A n'ha enviat 4, B n'ha enviat 1 i C n'ha enviat 1. Calcula l'índex d'equitat de Jain.",
                  'En una ventana de 6 paquetes entre tres estaciones, A ha enviado 4, B ha enviado 1 y C ha enviado 1. Calcula el índice de equidad de Jain.',
                  'In a window of 6 packets across three hosts, A sent 4, B sent 1, and C sent 1. Compute the Jain index.',
                )}
                steps={[
                  {
                    do: t(
                      'Eleva al quadrat la suma dels recomptes.',
                      'Eleva al cuadrado la suma de los recuentos.',
                      'Square the sum of counts.',
                    ),
                    eq: tex`(4+1+1)^2 = 36`,
                  },
                  {
                    do: t(
                      "Multiplica el nombre d'estacions per la suma de quadrats.",
                      'Multiplica el número de estaciones por la suma de cuadrados.',
                      'Multiply the number of hosts by the sum of squares.',
                    ),
                    eq: tex`3\,(16+1+1) = 54`,
                  },
                  {
                    do: t(
                      'Divideix el numerador pel denominador.',
                      'Divide el numerador por el denominador.',
                      'Divide numerator by denominator.',
                    ),
                    eq: tex`F = 36/54 = ${tn(jain([4, 1, 1]), 3)}`,
                  },
                ]}
              />
              <P>
                {t(
                  tex`A mesura que creix la mida de la finestra, la mitjana de $F$ tendeix a 1. Com més petita és la finestra necessària per assolir un llindar com 0.95, millor és l'equitat a curt termini. Una finestra de contenció fixa aconsegueix millor equitat a curt termini que el backoff exponencial binari.`,
                  tex`A medida que crece el tamaño de la ventana, la media de $F$ tiende a 1. Cuanto menor es la ventana necesaria para alcanzar un umbral como 0.95, mejor es la equidad a corto plazo. Una ventana de contención fija logra mejor equidad a corto plazo que el backoff exponencial binario.`,
                  tex`As window size grows, mean $F$ approaches 1. The smaller the window needed to reach a threshold such as 0.95, the better the short-term fairness. A fixed contention window achieves better short-term fairness than binary exponential backoff.`,
                )}
              </P>
            </>
          ),
        },
        {
          id: 'priority',
          title: t('Prioritats EDCA', 'Prioridades EDCA', 'EDCA priorities'),
          body: (
            <>
              <P>
                {t(
                  "Els espais entre trames més curts atorguen més prioritat d'accés al canal: un ACK només espera un SIFS, de manera que cap estació de dades li pot prendre el torn. EDCA estén aquest mecanisme a quatre categories d'accés assignant esperes més curtes i finestres de contenció més petites al trànsit prioritari.",
                  'Los espacios entre tramas más cortos otorgan mayor prioridad de acceso al canal: un ACK solo espera un SIFS, de modo que ninguna estación de datos puede adelantársele. EDCA extiende este mecanismo a cuatro categorías de acceso asignando esperas más cortas y ventanas de contención más pequeñas al tráfico prioritario.',
                  'Shorter interframe spaces give higher channel priority: an ACK waits only one SIFS, so no data station can preempt it. EDCA extends this mechanism to four access categories by giving higher-priority traffic shorter waits and smaller contention windows.',
                )}
              </P>
              <Table
                caption={t(
                  'Comparativa de paràmetres EDCA: veu vs segon pla',
                  'Comparativa de parámetros EDCA: voz frente a segundo plano',
                  'EDCA parameter contrast: voice vs background',
                )}
                head={[
                  t('Paràmetre', 'Parámetro', 'Parameter'),
                  t('Veu', 'Voz', 'Voice'),
                  t('Segon pla', 'Segundo plano', 'Background'),
                ]}
                rows={[
                  [
                    'AIFS',
                    t(
                      '2 ranures després de SIFS',
                      '2 ranuras tras SIFS',
                      '2 slots after SIFS',
                    ),
                    t(
                      '7 ranures després de SIFS',
                      '7 ranuras tras SIFS',
                      '7 slots after SIFS',
                    ),
                  ],
                  [
                    'CWmin',
                    t('Petita', 'Pequeña', 'Small'),
                    t('Gran', 'Grande', 'Large'),
                  ],
                  [
                    'TXOP',
                    t(
                      'Ràfega de durada fitada',
                      'Ráfaga de duración acotada',
                      'Bounded burst duration',
                    ),
                    t('Trama única', 'Trama única', 'Single frame'),
                  ],
                ]}
              />
              <Eq>
                {tex`\text{SIFS} < \text{PIFS} < \text{DIFS} \qquad \text{DIFS} = \text{SIFS} + 2\,t_{\text{slot}} \qquad \text{AIFS} = \text{SIFS} + \text{AIFSN}\cdot t_{\text{slot}}`}
              </Eq>
              <P>
                {t(
                  'EDCA proporciona prioritat estadística, sense garanties estrictes. La veu guanya la contenció més sovint, tot i que un trànsit intens de veu continua col·lidint amb si mateix.',
                  'EDCA proporciona prioridad estadística, sin garantías estrictas. La voz gana la contención con más frecuencia, aunque un tráfico intenso de voz sigue colisionando consigo mismo.',
                  'EDCA provides statistical priority rather than hard guarantees. Voice wins contention more often, yet heavy voice traffic still collides with itself.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'addresses',
          title: t(
            'Tres adreces MAC',
            'Tres direcciones MAC',
            'Three MAC addresses',
          ),
          body: (
            <>
              <P>
                {t(
                  "Una trama Ethernet porta dues adreces MAC (origen i destí). Una trama Wi-Fi en un BSS d'infraestructura també identifica el punt d'accés, fent servir tres camps d'adreça els papers dels quals venen fixats pels bits To DS i From DS.",
                  'Una trama Ethernet lleva dos direcciones MAC (origen y destino). Una trama Wi-Fi en un BSS de infraestructura también identifica el punto de acceso, usando tres campos de dirección cuyos papeles quedan fijados por los bits To DS y From DS.',
                  'An Ethernet frame carries two MAC addresses (source and destination). A Wi-Fi frame in an infrastructure BSS also names the access point, using three address fields whose roles are set by the To DS and From DS bits.',
                )}
              </P>
              <AddressFigure />
              <P>
                {t(
                  "L'adreça 1 és sempre el receptor immediat en **aquest** salt sense fil, i l'adreça 2 és sempre el transmissor immediat. Entre dues estacions del mateix BSS, una captura sense fil registra el paquet dues vegades (enllaç ascendent d'estació a AP i enllaç descendent d'AP a estació). En mode ad hoc, el creua una sola vegada.",
                  'La dirección 1 es siempre el receptor inmediato en **este** salto inalámbrico, y la dirección 2 es siempre el transmisor inmediato. Entre dos estaciones del mismo BSS, una captura inalámbrica registra el paquete dos veces (enlace ascendente de estación a AP y enlace descendente de AP a estación). En modo ad hoc, lo cruza una sola vez.',
                  'Address 1 is always the immediate receiver on **this** wireless hop, and Address 2 is always the immediate transmitter. Between two stations in the same BSS, a wireless capture records the packet twice (station to AP, then AP to station). In ad hoc mode, it crosses once.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'channels',
          title: t(
            'Planificació de canals',
            'Planificación de canales',
            'Channel planning',
          ),
          body: (
            <>
              <ChannelFigure />
              <P>
                {t(
                  'Dos BSS al **mateix** canal es descodifiquen els preàmbuls mútuament i comparteixen torns de manera ordenada mitjançant DCF. Dos BSS en canals **parcialment solapats** no es poden descodificar i provoquen interferència directa. La banda de 5 GHz ofereix molts canals no solapats de 20 MHz amb un abast ràdio més reduït.',
                  'Dos BSS en el **mismo** canal descodifican sus preámbulos mutuamente y comparten turnos de forma ordenada mediante DCF. Dos BSS en canales **parcialmente solapados** no pueden descodificarse y generan interferencia directa. La banda de 5 GHz ofrece muchos canales no solapados de 20 MHz con un alcance radio más reducido.',
                  "Two BSSs on the **same** channel decode each other's preambles and share turns cleanly through DCF. Two BSSs on **partially overlapping** channels fail to decode each other and cause raw interference. The 5 GHz band offers many non-overlapping 20 MHz channels at shorter radio range.",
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
                  "BSS: un punt d'accés i les seves estacions associades. ESS: diversos BSS enllaçats per un sistema de distribució sota un únic SSID.",
                  'BSS: un punto de acceso y sus estaciones asociadas. ESS: varios BSS enlazados por un sistema de distribución bajo un único SSID.',
                  'BSS: one access point and its associated stations. ESS: multiple BSSs linked by a distribution system under one SSID.',
                ),
                t(
                  "Després d'una col·lisió, CW es duplica fins a CWmax. Després d'un èxit, CW torna a CWmin.",
                  'Tras una colisión, CW se duplica hasta CWmax. Tras un éxito, CW vuelve a CWmin.',
                  'After a collision, CW doubles up to CWmax. After a success, CW resets to CWmin.',
                ),
                t(
                  "L'escaneig passiu escolta balises (beacons) periòdiques; l'escaneig actiu difon peticions de sonda (probe requests).",
                  'El escaneo pasivo escucha balizas (beacons) periódicas; el escaneo activo difunde peticiones de sonda (probe requests).',
                  'Passive scanning listens for periodic beacons; active scanning broadcasts probe requests.',
                ),
                t(
                  "Seqüència d'associació: escaneig, autenticació, associació i intercanvi de claus en quatre passos.",
                  'Secuencia de asociación: escaneo, autenticación, asociación e intercambio de claves en cuatro pasos.',
                  'Association sequence: scan, authenticate, associate, then four-way key handshake.',
                ),
                t(
                  'WEP està trencat; WPA2 utilitza AES-CCMP; WPA3 afegeix SAE per impedir atacs de diccionari fora de línia.',
                  'WEP está roto; WPA2 utiliza AES-CCMP; WPA3 añade SAE para impedir ataques de diccionario fuera de línea.',
                  'WEP is broken; WPA2 uses AES-CCMP; WPA3 adds SAE to block offline dictionary attacks.',
                ),
              ]}
            />
          ),
        },
      ]}
    />
  )
}
