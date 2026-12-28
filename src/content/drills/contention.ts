import { jain, slidingJain } from '@/domain/contention.ts'
import { int, pick } from '@/domain/rng.ts'
import { ACK_BYTES, TIMING, dataBytes, frameUs } from '@/domain/wifi.ts'
import type { Rng } from '@/domain/rng.ts'
import { tn, trim } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { choose, exact, number, open, sample } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng, locale: Locale): Array<Part> => {
  const t = translator(locale)
  return [
    choose(
      rng,
      t(
        "Amb mode bàsic i una finestra mínima de 32 ranures, què passa amb el cabal efectiu en saturació quan s'hi afegeixen més d'unes poques estacions?",
        'Con modo básico y una ventana mínima de 32 ranuras, ¿qué ocurre con el caudal efectivo en saturación al añadirse más de unas pocas estaciones?',
        'With basic access and a minimum window of 32 slots, what happens to saturation throughput as more than a few stations join?',
      ),
      [
        t(
          'Baixa, perquè es perd més temps en col·lisions',
          'Baja, porque se pierde más tiempo en colisiones',
          'It falls, because more time is lost in collisions',
        ),
        t(
          'Puja, perquè hi ha menys temps en ranures buides',
          'Sube, porque hay menos tiempo en ranuras libres',
          'It rises, because there is less idle time',
        ),
        t('Es manté constant', 'Se mantiene constante', 'It stays constant'),
        t(
          'Cau a zero a partir de deu estacions',
          'Cae a cero a partir de diez estaciones',
          'It falls to zero after ten stations',
        ),
      ],
      t(
        'Més estacions en contenció implica una probabilitat de col·lisió més alta, i cada col·lisió malgasta una trama de dades sencera. Amb una finestra de 1024 ranures pujaria primer, perquè les ranures buides hi són la pèrdua dominant.',
        'Más estaciones en contención implica mayor probabilidad de colisión, y cada colisión desperdicia una trama de datos entera. Con una ventana de 1024 ranuras subiría primero, porque ahí las ranuras libres son la pérdida dominante.',
        'More contenders means a higher collision probability, and each collision wastes a whole data frame. With a window of 1024 slots it would rise first, because idle slots are the larger waste there.',
      ),
    ),
    choose(
      rng,
      t(
        "Per què RTS/CTS manté el cabal quasi pla a mesura que s'hi afegeixen estacions?",
        '¿Por qué RTS/CTS mantiene el caudal casi plano a medida que se añaden estaciones?',
        'Why does RTS/CTS keep throughput nearly flat as stations join?',
      ),
      [
        t(
          'Una col·lisió només malgasta un RTS curt de 20 bytes',
          'Una colisión solo desperdicia un RTS corto de 20 bytes',
          'A collision wastes only a short 20-byte RTS',
        ),
        t(
          'Elimina completament les col·lisions',
          'Elimina por completo las colisiones',
          'It removes collisions altogether',
        ),
        t(
          'Fa més gran la finestra de contenció',
          'Hace mayor la ventana de contención',
          'It makes the contention window larger',
        ),
        t(
          'Les trames de dades viatgen a una velocitat més alta',
          'Las tramas de datos viajan a una velocidad mayor',
          'Data frames travel at a higher rate',
        ),
      ],
      t(
        "Les col·lisions continuen produint-se sobre l'RTS. Com que són molt curtes, tenir-ne més gairebé no penalitza el cabal.",
        'Las colisiones siguen produciéndose sobre el RTS. Como son muy cortas, tener más apenas penaliza el caudal.',
        'Collisions still happen, on the RTS. They are cheap, so having more of them hardly matters.',
      ),
    ),
    choose(
      rng,
      t(
        'Quan surt malament fer servir RTS/CTS?',
        '¿Cuándo sale mal usar RTS/CTS?',
        'When is RTS/CTS a bad deal?',
      ),
      [
        t(
          'Trames curtes i poques estacions',
          'Tramas cortas y pocas estaciones',
          'Short frames and few stations',
        ),
        t(
          'Trames llargues i moltes estacions',
          'Tramas largas y muchas estaciones',
          'Long frames and many stations',
        ),
        t('Terminals ocults', 'Terminales ocultos', 'Hidden stations'),
        t(
          'Velocitats de transmissió baixes',
          'Velocidades de transmisión bajas',
          'Low data rates',
        ),
      ],
      t(
        'La reserva es paga en cada trama. Amb trames curtes costa més temps que les col·lisions que evita.',
        'La reserva se paga en cada trama. Con tramas cortas cuesta más tiempo que las colisiones que evita.',
        'The reservation is paid on every frame. With short frames it costs more than the collisions it avoids.',
      ),
    ),
    choose(
      rng,
      t(
        'Una finestra mínima molt gran amb només tres estacions dona un cabal efectiu baix. Per què?',
        'Una ventana mínima muy grande con solo tres estaciones da un caudal efectivo bajo. ¿Por qué?',
        'A very large minimum window with only three stations gives low throughput. Why?',
      ),
      [
        t(
          'El canal resta buit mentre tothom fa el compte enrere',
          'El canal permanece libre mientras todos hacen la cuenta atrás',
          'The channel sits idle while everyone counts down',
        ),
        t(
          'Les col·lisions es multipliquen',
          'Las colisiones se multiplican',
          'Collisions multiply',
        ),
        t('Es perden els ACK', 'Se pierden los ACK', 'ACKs are lost'),
        t(
          "El punt d'accés es queda sense memòria",
          'El punto de acceso se queda sin memoria',
          'The access point runs out of memory',
        ),
      ],
      t(
        "Hi ha una finestra òptima per a cada nombre d'estacions. Per sota dominen les col·lisions; per sobre, les ranures buides.",
        'Existe una ventana óptima para cada número de estaciones. Por debajo dominan las colisiones; por encima, las ranuras libres.',
        'There is a best window for each number of stations. Below it collisions dominate, above it idle slots do.',
      ),
    ),
    choose(
      rng,
      t(
        "Per què el backoff exponencial binari perjudica l'equitat (fairness) a curt termini?",
        '¿Por qué el backoff exponencial binario perjudica la equidad (fairness) a corto plazo?',
        'Why does binary exponential backoff hurt short-term fairness?',
      ),
      [
        t(
          "L'estació que acaba de col·lidir espera més, així que la que acaba de guanyar tendeix a tornar a guanyar",
          'La estación que acaba de colisionar espera más, así que la que acaba de ganar tiende a ganar de nuevo',
          'The station that just collided waits longer, so the one that just won tends to win again',
        ),
        t(
          'Afavoreix les estacions amb trames curtes',
          'Favorece a las estaciones con tramas cortas',
          'It favours stations with short frames',
        ),
        t(
          "Dona prioritat al punt d'accés",
          'Da prioridad al punto de acceso',
          'It gives the access point priority',
        ),
        t(
          'Fa servir el mateix nombre aleatori a totes les estacions',
          'Usa el mismo número aleatorio en todas las estaciones',
          'It uses the same random number in all stations',
        ),
      ],
      t(
        "Un èxit reinicia la finestra al mínim i una col·lisió la duplica. En períodes llargs tothom s'iguala, però en períodes curts es produeixen ratxes desiguals.",
        'Un éxito reinicia la ventana al mínimo y una colisión la duplica. En periodos largos todos se igualan, pero en periodos cortos se producen rachas desiguales.',
        'A success resets the window to its minimum and a collision doubles it. Over long periods everybody evens out, over short ones they do not.',
      ),
    ),
    choose(
      rng,
      t(
        "En una trama d'una estació cap al seu punt d'accés, què és l'adreça 1?",
        'En una trama de una estación hacia su punto de acceso, ¿qué es la dirección 1?',
        'In a frame from a station to its access point, what is address 1?',
      ),
      [
        t('El BSSID', 'El BSSID', 'The BSSID'),
        t('El destí final', 'El destino final', 'The final destination'),
        t('La pròpia estació', 'La propia estación', 'The station itself'),
        t(
          'La passarel·la per defecte',
          'La puerta de enlace predeterminada',
          'The default gateway',
        ),
      ],
      t(
        "L'adreça 1 és sempre el receptor en aquest salt. En l'enllaç ascendent cap al punt d'accés és el BSSID, i l'adreça 3 porta el destí final.",
        'La dirección 1 es siempre el receptor en este salto. En el enlace ascendente hacia el punto de acceso es el BSSID, y la dirección 3 lleva el destino final.',
        'Address 1 is always the receiver on this hop. Going up to the access point that is the BSSID, and address 3 carries the final destination.',
      ),
    ),
    choose(
      rng,
      t(
        'Quins tres canals de 2.4 GHz poden coexistir sense solapament?',
        '¿Qué tres canales de 2.4 GHz pueden coexistir sin solapamiento?',
        'Which three 2.4 GHz channels can coexist without overlap?',
      ),
      [
        t('1, 6 i 11', '1, 6 y 11', '1, 6 and 11'),
        t('1, 4 i 7', '1, 4 y 7', '1, 4 and 7'),
        t('1, 2 i 3', '1, 2 y 3', '1, 2 and 3'),
        t('3, 6 i 9', '3, 6 y 9', '3, 6 and 9'),
      ],
      t(
        "Els canals tenen 22 MHz d'amplada i els seus centres només estan separats 5 MHz, així que calen almenys cinc números de separació.",
        'Los canales tienen 22 MHz de ancho y sus centros solo están separados 5 MHz, así que deben separarse al menos cinco números.',
        'Channels are 22 MHz wide and their centres only 5 MHz apart, so at least five numbers must separate them.',
      ),
    ),
    choose(
      rng,
      t(
        "Quina espera permet que un ACK s'avanci a qualsevol trama de dades al canal?",
        '¿Qué espera permite que un ACK se adelante a cualquier trama de datos en el canal?',
        'Which wait lets an ACK beat every data frame to the channel?',
      ),
      ['SIFS', 'DIFS', 'PIFS', 'EIFS'],
      t(
        "SIFS és l'espera més curta. Cap altra estació pot completar un DIFS abans que l'ACK hagi començat.",
        'SIFS es la espera más corta. Ninguna otra estación puede completar un DIFS antes de que el ACK haya comenzado.',
        'SIFS is the shortest. No other station can count a DIFS before the ACK has started.',
      ),
    ),
    open(
      t(
        'Explica el problema del terminal ocult i com ajuda RTS/CTS.',
        'Explica el problema del terminal oculto y cómo ayuda RTS/CTS.',
        'Explain the hidden station problem and how RTS/CTS helps.',
      ),
      [
        t(
          "Dues estacions arriben al punt d'accés però no s'escolten entre elles.",
          'Dos estaciones alcanzan el punto de acceso pero no se escuchan entre sí.',
          'Two stations reach the access point but do not hear each other.',
        ),
        t(
          "Cadascuna detecta el canal lliure mentre l'altra transmet, i col·lideixen al punt d'accés.",
          'Cada una detecta el canal libre mientras la otra transmite, y colisionan en el punto de acceso.',
          'Each senses the channel idle while the other is sending, and they collide at the access point.',
        ),
        t(
          "El punt d'accés respon a un RTS amb un CTS que totes dues poden escoltar.",
          'El punto de acceso responde a un RTS con un CTS que ambas pueden escuchar.',
          'The access point answers an RTS with a CTS that both can hear.',
        ),
        t(
          "El CTS porta una durada. La resta d'estacions fixen el seu NAV i es mantenen en silenci durant aquell temps.",
          'El CTS lleva una duración. El resto de estaciones fijan su NAV y permanecen en silencio durante ese tiempo.',
          'The CTS carries a duration. Other stations set their NAV and stay quiet that long.',
        ),
      ],
    ),
    open(
      t(
        "Què mesura l'índex d'equitat de Jain i com se n'interpreta la corba en funció de la mida de finestra?",
        '¿Qué mide el índice de equidad de Jain y cómo se interpreta su curva frente al tamaño de ventana?',
        'What does the Jain index measure and how do you read its curve against window size?',
      ),
      [
        t(
          "Compara la proporció que obté cada estació: 1 quan és igual per a totes, $1/N$ quan una sola s'ho queda tot.",
          'Compara la proporción que obtiene cada estación: 1 cuando es igual para todas, $1/N$ cuando una sola se queda todo.',
          'It compares the shares each host gets: 1 when equal, $1/N$ when one host takes everything.',
        ),
        t(
          "Una finestra de $k$ paquets llisca sobre la seqüència i es fa la mitjana de l'índex.",
          'Una ventana de $k$ paquetes se desliza sobre la secuencia y se promedia el índice.',
          'A window of $k$ packets slides over the sequence and the index is averaged.',
        ),
        t(
          "Les finestres llargues tendeixen a 1, ja que l'accés és equitatiu a llarg termini.",
          'Las ventanas largas tienden a 1, ya que el acceso es equitativo a largo plazo.',
          'Long windows tend to 1, since access is fair in the long run.',
        ),
        t(
          "Com més curta és la finestra que assoleix un objectiu com 0.95, millor és l'equitat a curt termini.",
          'Cuanto más corta es la ventana que alcanza un objetivo como 0.95, mejor es la equidad a corto plazo.',
          'The shorter the window that reaches a target such as 0.95, the better the short-term fairness.',
        ),
      ],
    ),
    open(
      t(
        'Com dona EDCA prioritat a la veu respecte del trànsit de segon pla?',
        '¿Cómo da EDCA prioridad a la voz frente al tráfico de segundo plano?',
        'How does EDCA give voice priority over background traffic?',
      ),
      [
        t(
          "Quatre categories d'accés, cadascuna amb la seva cua i el seu backoff.",
          'Cuatro categorías de acceso, cada una con su propia cola y su backoff.',
          'Four access categories, each with its own queue and backoff.',
        ),
        t(
          'La veu espera un AIFS més curt que el trànsit de segon pla.',
          'La voz espera un AIFS más corto que el tráfico de segundo plano.',
          'Voice waits a shorter AIFS than background.',
        ),
        t(
          'La veu fa servir valors de CWmin i CWmax més petits.',
          'La voz usa valores de CWmin y CWmax más pequeños.',
          'Voice uses smaller CWmin and CWmax.',
        ),
        t(
          'Un límit de TXOP controla quant temps pot retenir el canal cada categoria.',
          'Un límite de TXOP controla cuánto tiempo puede retener el canal cada categoría.',
          'A TXOP limit controls how long each category may hold the channel.',
        ),
      ],
    ),
  ]
}

export const contentionDrills: ReadonlyArray<Drill> = [
  {
    id: 'slot-by-slot',
    unit: '/contention',
    title: {
      ca: 'Cabal per ranures de Bianchi',
      es: 'Caudal por ranuras de Bianchi',
      en: 'Bianchi slot throughput',
    },
    asks: {
      ca: "Probabilitat de transmissió, probabilitat d'èxit, cabal efectiu, pèrdua per soroll",
      es: 'Probabilidad de transmisión, probabilidad de éxito, caudal efectivo, pérdida por ruido',
      en: 'Transmission probability, success probability, throughput, noise loss',
    },
    minutes: 13,
    make: (rng, locale) => {
      const t = translator(locale)
      const n = pick(rng, [4, 5, 8, 10, 15])
      const tau = pick(rng, [0.02, 0.03, 0.04, 0.05])
      const payload = pick(rng, [700, 1100, 1300])
      const mbps = pick(rng, [12, 24, 54])
      const errors = pick(rng, [0.1, 0.2, 0.25])
      const phy = { kind: 'ofdm-g', mbps } as const
      const { sifs, difs, slot } = TIMING['11g']
      const data = frameUs(dataBytes(payload), phy)
      const ack = frameUs(ACK_BYTES, phy)
      const success = data + sifs + ack + difs
      const collision = data + difs
      const busy = 1 - (1 - tau) ** n
      const one = n * tau * (1 - tau) ** (n - 1)
      const ps = one / busy
      const idle = (1 - busy) * slot
      const mean = idle + one * success + busy * (1 - ps) * collision
      const s = (one * payload * 8) / mean
      const noisyMean =
        idle +
        one * (1 - errors) * success +
        (one * errors + busy * (1 - ps)) * collision
      const noisy = (one * (1 - errors) * payload * 8) / noisyMean
      return {
        statement: [
          t(
            `${String(n)} estacions saturades usen 802.11g a ${String(mbps)} Mbit/s en mode bàsic. Cadascuna transmet en una ranura amb probabilitat ${String(tau)}. Els paquets porten ${String(payload)} bytes de càrrega, que amb les capçaleres duren ${tn(data)} µs a l'aire. Un ACK dura ${tn(ack)} µs.`,
            `${String(n)} estaciones saturadas usan 802.11g a ${String(mbps)} Mbit/s en modo básico. Cada una transmite en una ranura con probabilidad ${String(tau)}. Los paquetes llevan ${String(payload)} bytes de carga, que con sus cabeceras duran ${tn(data)} µs en el aire. Un ACK dura ${tn(ack)} µs.`,
            `${String(n)} saturated stations use 802.11g at ${String(mbps)} Mbit/s with basic access. Each transmits in a slot with probability ${String(tau)}. Packets carry ${String(payload)} bytes, which with their headers last ${tn(data)} µs on the air. An ACK lasts ${tn(ack)} µs.`,
          ),
          t(
            `Una ranura buida dura ${String(slot)} µs. Un èxit ocupa el canal durant la trama de dades, SIFS (${String(sifs)} µs), l'ACK i DIFS (${String(difs)} µs). Una col·lisió l'ocupa durant la trama de dades i DIFS.`,
            `Una ranura libre dura ${String(slot)} µs. Un éxito ocupa el canal durante la trama de datos, SIFS (${String(sifs)} µs), el ACK y DIFS (${String(difs)} µs). Una colisión lo ocupa durante la trama de datos y DIFS.`,
            `An idle slot lasts ${String(slot)} µs. A success holds the channel for the data frame, SIFS (${String(sifs)} µs), the ACK and DIFS (${String(difs)} µs). A collision holds it for the data frame and DIFS.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quina és la probabilitat que almenys una estació transmeti en una ranura?',
              '¿Cuál es la probabilidad de que al menos una estación transmita en una ranura?',
              'What is the probability that at least one station transmits in a slot?',
            ),
            check: number(busy, ''),
            solution: [
              {
                do: t(
                  'U menys la probabilitat que totes restin en silenci.',
                  'Uno menos la probabilidad de que todas queden en silencio.',
                  'One minus everybody silent.',
                ),
                eq: tex`P_{tr} = 1 - (1 - ${String(tau)})^{${String(n)}} = ${tn(busy, 4)}`,
              },
            ],
          },
          {
            ask: t(
              'Donat que hi ha una transmissió, quina és la probabilitat que no transmeti ningú més?',
              'Dado que hay una transmisión, ¿cuál es la probabilidad de que no transmita nadie más?',
              'Given a transmission, what is the probability that nobody else transmits?',
            ),
            check: number(ps, ''),
            solution: [
              {
                do: t(
                  'Exactament una estació transmetent, dividit per almenys una.',
                  'Exactamente una estación transmitiendo, dividido por al menos una.',
                  'Exactly one transmitting, divided by at least one.',
                ),
                eq: tex`P_s = \frac{${String(n)}\cdot ${String(tau)}\,(1 - ${String(tau)})^{${String(n - 1)}}}{${tn(busy, 4)}} = ${tn(ps, 4)}`,
              },
            ],
          },
          {
            ask: t(
              'Quin és el cabal efectiu total?',
              '¿Cuál es el caudal efectivo total?',
              'What is the total throughput?',
            ),
            check: number(s, 'Mbit/s'),
            solution: [
              {
                do: t(
                  "Durada d'un èxit i d'una col·lisió.",
                  'Duración de un éxito y de una colisión.',
                  'How long a success and a collision take.',
                ),
                eq: tex`T_s = ${tn(data)} + ${String(sifs)} + ${tn(ack)} + ${String(difs)} = ${tn(success)} \qquad T_c = ${tn(data)} + ${String(difs)} = ${tn(collision)}\ \mu\text{s}`,
              },
              {
                do: t(
                  'Durada mitjana de ranura, ponderant els tres casos possibles.',
                  'Duración media de ranura, ponderando los tres casos posibles.',
                  'The mean slot, weighting the three things that can fill it.',
                ),
                eq: tex`\begin{aligned} E[T] &= ${tn(1 - busy, 4)}\cdot ${String(slot)} + ${tn(one, 4)}\cdot ${tn(success)} \\ &\quad + ${tn(busy - one, 4)}\cdot ${tn(collision)} = ${tn(mean)}\ \mu\text{s} \end{aligned}`,
              },
              {
                do: t(
                  'Càrrega útil mitjana per ranura dividida per la ranura mitjana.',
                  'Carga útil media por ranura dividida por la ranura media.',
                  'Mean payload per slot over mean slot.',
                ),
                eq: tex`S = \frac{${tn(one, 4)}\cdot ${String(payload * 8)}}{${tn(mean)}} = ${tn(s)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              `Ara el soroll malmet un ${tn(errors * 100)}% de les trames de dades sense col·lisió. No reben ACK i costen el mateix que una col·lisió. Quin cabal efectiu queda?`,
              `Ahora el ruido daña un ${tn(errors * 100)}% de las tramas de datos sin colisión. No reciben ACK y cuestan lo mismo que una colisión. ¿Qué caudal efectivo queda?`,
              `Noise now spoils ${tn(errors * 100)}% of the data frames that did not collide. They get no ACK and cost as much as a collision. What throughput remains?`,
            ),
            check: number(noisy, 'Mbit/s'),
            solution: [
              {
                do: t(
                  'Separa les ranures amb un únic transmissor en bones i malmeses.',
                  'Separa las ranuras con un único transmisor en buenas y dañadas.',
                  'Split the slots with a single sender into good ones and spoiled ones.',
                ),
                eq: tex`${tn(one, 4)}\cdot ${tn(1 - errors)} = ${tn(one * (1 - errors), 4)} \qquad ${tn(one, 4)}\cdot ${tn(errors)} = ${tn(one * errors, 4)}`,
              },
              {
                do: t(
                  'Les trames malmeses passen de $T_s$ a $T_c$.',
                  'Las tramas dañadas pasan de $T_s$ a $T_c$.',
                  'The spoiled ones move from $T_s$ to $T_c$.',
                ),
                eq: tex`\begin{aligned} E[T] &= ${tn(idle, 3)} + ${tn(one * (1 - errors), 4)}\cdot ${tn(success)} \\ &\quad + (${tn(one * errors, 4)} + ${tn(busy - one, 4)})\cdot ${tn(collision)} = ${tn(noisyMean)}\ \mu\text{s} \end{aligned}`,
              },
              {
                do: t(
                  'Només les trames bones entreguen bits.',
                  'Solo las tramas buenas entregan bits.',
                  'Only good frames deliver bits.',
                ),
                eq: tex`S = \frac{${tn(one * (1 - errors), 4)}\cdot ${String(payload * 8)}}{${tn(noisyMean)}} = ${tn(noisy)}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'jain-window',
    unit: '/contention',
    title: {
      ca: "Índex d'equitat de Jain amb finestra lliscant",
      es: 'Índice de equidad de Jain con ventana deslizante',
      en: 'Sliding-window Jain index',
    },
    asks: {
      ca: 'Mida de finestra normalitzada, valors per finestra, índex mitjà',
      es: 'Tamaño de ventana normalizado, valores por ventana, índice medio',
      en: 'Normalised window size, per-window values, mean index',
    },
    minutes: 8,
    make: (rng, locale) => {
      const t = translator(locale)
      const hosts = ['A', 'B', 'C']
      const normalised = pick(rng, [1, 2])
      const size = normalised * hosts.length
      const sequence = Array.from(
        { length: size + 3 },
        () => hosts[int(rng, 0, 2)] ?? 'A',
      ).join('')
      const rows = slidingJain(sequence, hosts, size)
      const first = rows[0]
      const last = rows.at(-1)
      const mean = rows.reduce((s, r) => s + r.index, 0) / rows.length
      const eq = (counts: ReadonlyArray<number>) =>
        tex`\frac{(${counts.join(' + ')})^2}{3\,(${counts.map((c) => `${String(c)}^2`).join(' + ')})} = ${tn(jain(counts), 3)}`
      return {
        statement: [
          t(
            `Tres estacions, A, B i C, transmeten en aquest ordre: **${sequence}**. Calcula l'índex d'equitat de Jain amb una finestra lliscant de mida normalitzada ${String(normalised)}.`,
            `Tres estaciones, A, B y C, transmiten en este orden: **${sequence}**. Calcula el índice de equidad de Jain con una ventana deslizante de tamaño normalizado ${String(normalised)}.`,
            `Three hosts, A, B and C, transmit in this order: **${sequence}**. Use the Jain index over a sliding window of normalised size ${String(normalised)}.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quants paquets conté la finestra?',
              '¿Cuántos paquetes contiene la ventana?',
              'How many packets does the window hold?',
            ),
            check: exact(size, t('paquets', 'paquetes', 'packets')),
            solution: [
              {
                do: t(
                  'La mida normalitzada indica paquets per estació.',
                  'El tamaño normalizado indica paquetes por estación.',
                  'The normalised size counts packets per host.',
                ),
                eq: tex`${String(normalised)}\cdot 3 = ${String(size)}`,
              },
            ],
          },
          {
            ask: t(
              'Índex de la primera finestra?',
              '¿Índice de la primera ventana?',
              'Index of the first window?',
            ),
            check: number(first?.index ?? 0, ''),
            solution: [
              {
                do: t(
                  `La finestra ${first?.window ?? ''} té ${(first?.counts ?? []).join(', ')} paquets d'A, B i C.`,
                  `La ventana ${first?.window ?? ''} tiene ${(first?.counts ?? []).join(', ')} paquetes de A, B y C.`,
                  `The window ${first?.window ?? ''} has ${(first?.counts ?? []).join(', ')} packets from A, B and C.`,
                ),
                eq: eq(first?.counts ?? []),
              },
            ],
          },
          {
            ask: t(
              "Índex de l'última finestra?",
              '¿Índice de la última ventana?',
              'Index of the last window?',
            ),
            check: number(last?.index ?? 0, ''),
            solution: [
              {
                do: t(
                  `La finestra ${last?.window ?? ''} té ${(last?.counts ?? []).join(', ')}.`,
                  `La ventana ${last?.window ?? ''} tiene ${(last?.counts ?? []).join(', ')}.`,
                  `The window ${last?.window ?? ''} has ${(last?.counts ?? []).join(', ')}.`,
                ),
                eq: eq(last?.counts ?? []),
              },
            ],
          },
          {
            ask: t(
              'Mitjana sobre totes les finestres?',
              '¿Media sobre todas las ventanas?',
              'Average over all the windows?',
            ),
            check: number(mean, ''),
            solution: [
              {
                do: t(
                  `Hi ha ${String(rows.length)} finestres: ${rows.map((r) => trim(r.index, 3)).join(', ')}.`,
                  `Hay ${String(rows.length)} ventanas: ${rows.map((r) => trim(r.index, 3)).join(', ')}.`,
                  `There are ${String(rows.length)} windows: ${rows.map((r) => trim(r.index, 3)).join(', ')}.`,
                ),
                eq: tex`\bar F = ${tn(mean, 3)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'wifi-theory',
    unit: '/contention',
    title: {
      ca: 'Conceptes de contenció Wi-Fi',
      es: 'Conceptos de contención Wi-Fi',
      en: 'Wi-Fi contention concepts',
    },
    asks: {
      ca: "Quatre preguntes curtes extretes d'onze",
      es: 'Cuatro preguntas cortas extraídas de once',
      en: 'Four short questions drawn from eleven',
    },
    minutes: 8,
    make: (rng, locale) => ({
      statement: [],
      parts: sample(rng, theory(rng, locale), 4),
    }),
  },
]
