import {
  gemPlan,
  reachKm,
  receivedDbm,
  shannonGbps,
  spectrumGhz,
  splitterLossDb,
} from '@/domain/access.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { fix, tn, trim } from '@/lib/format.ts'
import { translator } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { choose, exact, number, open, sample, until } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng, locale: Locale): Array<Part> => {
  const t = translator(locale)
  return [
    choose(
      rng,
      t(
        'Per què el trànsit ascendent en una GPON necessita TDMA mentre que el descendent no?',
        '¿Por qué el tráfico ascendente en una GPON necesita TDMA mientras que el descendente no?',
        'Why does upstream traffic in a GPON need TDMA when downstream does not?',
      ),
      [
        t(
          "Totes les llars comparteixen una longitud d'ona cap a un únic receptor, així que les seves ràfegues no s'hi poden solapar",
          'Todos los hogares comparten una longitud de onda hacia un único receptor, así que sus ráfagas no pueden solaparse allí',
          'All homes share one wavelength towards one receiver, so their bursts must not overlap there',
        ),
        t(
          "L'splitter només funciona en un sentit",
          'El splitter solo funciona en un sentido',
          'The splitter only works in one direction',
        ),
        t(
          'Els làsers ascendents són massa febles per fer-se servir alhora',
          'Los láseres ascendentes son demasiado débiles para usarse a la vez',
          'Upstream lasers are too weak to use at the same time',
        ),
        t(
          "El trànsit descendent utilitza una longitud d'ona per llar",
          'El tráfico descendente utiliza una longitud de onda por hogar',
          'Downstream traffic uses one wavelength per home',
        ),
      ],
      t(
        "En sentit descendent hi ha un únic transmissor, que ja ordena les seves trames. En sentit ascendent n'hi ha molts, i l'splitter combina la seva llum sobre un únic receptor.",
        'En sentido descendente hay un único transmisor, que ya ordena sus tramas. En sentido ascendente hay muchos, y el splitter combina su luz sobre un único receptor.',
        'Downstream there is a single transmitter, which already puts its frames in order. Upstream there are many, and the splitter merges their light onto one receiver.',
      ),
    ),
    choose(
      rng,
      t(
        'Què corregeix el ranging?',
        '¿Qué corrige el ranging?',
        'What does ranging fix?',
      ),
      [
        t(
          'Els diferents temps de propagació de llars situades a distàncies diferents',
          'Los distintos tiempos de propagación de hogares situados a distancias diferentes',
          'The different flight times of homes at different distances',
        ),
        t(
          'La diferent potència òptica rebuda de cada llar',
          'La distinta potencia óptica recibida de cada hogar',
          'The different optical power received from each home',
        ),
        t(
          'La congestió quan totes les llars transmeten alhora',
          'La congestión cuando todos los hogares transmiten a la vez',
          'Congestion when all homes send at once',
        ),
        t(
          'La dispersió en fibres llargues',
          'La dispersión en fibras largas',
          'Dispersion in long fibres',
        ),
      ],
      t(
        "Cada llar rep un retard addicional perquè totes semblin igual de lluny. Així, les ranures temporals concedides per la central arriben l'una darrere l'altra.",
        'Cada hogar recibe un retardo adicional para que todos parezcan igual de lejos. Así, las ranuras temporales concedidas por la central llegan una tras otra.',
        'Each home gets an extra delay so that all appear equally far away. Then the time slots granted by the exchange arrive one after another.',
      ),
    ),
    choose(
      rng,
      t(
        "Quina xarxa lliura tota la llum d'una longitud d'ona a una sola llar, sense pèrdua per divisió?",
        '¿Qué red entrega toda la luz de una longitud de onda a un solo hogar, sin pérdida por división?',
        'Which network delivers all the light of a wavelength to one home, with no splitting loss?',
      ),
      ['WRPON', 'GPON', 'WPON', t('Totes tres', 'Las tres', 'All three')],
      t(
        "Una WRPON encamina cada longitud d'ona amb un AWG (arrayed waveguide grating). Tant GPON com WPON fan servir un divisor de potència, que costa $10\\log_{10}N$ dB.",
        'Una WRPON encamina cada longitud de onda con un AWG (arrayed waveguide grating). Tanto GPON como WPON usan un divisor de potencia, que cuesta $10\\log_{10}N$ dB.',
        'A WRPON routes each wavelength with an arrayed waveguide grating. GPON and WPON both use a power splitter, which costs $10\\log_{10}N$ dB.',
      ),
    ),
    choose(
      rng,
      t(
        'Quina tecnologia ofereix taxes descendents i ascendents molt diferents per disseny?',
        '¿Qué tecnología ofrece tasas descendentes y ascendentes muy distintas por diseño?',
        'Which of these gives very different downstream and upstream rates by design?',
      ),
      [
        'ADSL2+',
        'WPON',
        'WRPON',
        t('Fibra punt a punt', 'Fibra punto a punto', 'Point-to-point fibre'),
      ],
      t(
        'ADSL2+ reserva una banda baixa estreta per al sentit ascendent i tota la resta per al descendent.',
        'ADSL2+ reserva una banda baja estrecha para el sentido ascendente y todo el resto para el descendente.',
        'ADSL2+ reserves a narrow low band for upstream and everything above it for downstream.',
      ),
    ),
    choose(
      rng,
      t(
        'Què limita VDSL2 i G.fast a bucles curts?',
        '¿Qué limita a VDSL2 y G.fast a bucles cortos?',
        'What limits VDSL2 and G.fast to short loops?',
      ),
      [
        t(
          "L'atenuació i la diafonia a les altes freqüències que utilitzen",
          'La atenuación y la diafonía a las altas frecuencias que utilizan',
          'Attenuation and crosstalk at the high frequencies they use',
        ),
        t(
          'El nombre de tons que pot numerar un mòdem',
          'El número de tonos que puede numerar un módem',
          'The number of tones a modem can number',
        ),
        t(
          'El canal de veu de 4 kHz',
          'El canal de voz de 4 kHz',
          'The 4 kHz voice channel',
        ),
        t(
          'La velocitat de la llum en el coure',
          'La velocidad de la luz en el cobre',
          'The speed of light in copper',
        ),
      ],
      t(
        'Les pèrdues en el coure creixen amb la freqüència. Els megahertz addicionals només aporten capacitat en els darrers centenars de metres.',
        'Las pérdidas en el cobre crecen con la frecuencia. Los megahercios adicionales solo aportan capacidad en los últimos cientos de metros.',
        'Loss in copper grows with frequency. The extra megahertz only help over the last few hundred metres.',
      ),
    ),
    choose(
      rng,
      t(
        "Un operador alternatiu instal·la el seu propi OLT o DSLAM dins la central de l'operador dominant. Què està contractant?",
        'Un operador alternativo instala su propio OLT o DSLAM dentro de la central del operador dominante. ¿Qué está contratando?',
        'An entrant installs its own OLT or DSLAM inside the incumbent exchange. What is it buying?',
      ),
      [
        t(
          "Accés directe al bucle d'abonat",
          'Acceso directo al bucle de abonado',
          'Direct access to the subscriber line',
        ),
        t(
          'Accés indirecte en un punt de lliurament regional',
          'Acceso indirecto en un punto de entrega regional',
          'Indirect access at a regional handover point',
        ),
        t(
          "Un contracte d'operador virtual",
          'Un contrato de operador virtual',
          'A virtual operator contract',
        ),
        'Peering',
      ],
      t(
        "Amb accés directe l'operador alternatiu lloga només la línia i opera el seu propi equipament. Amb accés indirecte l'equipament de l'operador dominant porta el trànsit fins a un punt de lliurament.",
        'Con acceso directo el operador alternativo alquila solo la línea y opera su propio equipamiento. Con acceso indirecto el equipamiento del operador dominante lleva el tráfico hasta un punto de entrega.',
        'With direct access the entrant rents only the line and runs its own equipment. With indirect access the incumbent equipment carries the traffic to a handover point.',
      ),
    ),
    choose(
      rng,
      t(
        'Quin ordre va de la tecnologia més lenta a la més ràpida per a una sola llar?',
        '¿Qué orden va de la tecnología más lenta a la más rápida para un solo hogar?',
        'Which order goes from the slowest to the fastest for a single home?',
      ),
      [
        'ADSL, ADSL2+, VDSL2, GPON, WRPON',
        'ADSL, VDSL2, ADSL2+, WRPON, GPON',
        'GPON, ADSL, ADSL2+, VDSL2, WRPON',
        'ADSL2+, ADSL, GPON, VDSL2, WRPON',
      ],
      t(
        "Fins a 8, 24 i 200 Mbit/s sobre coure, després una fracció de 2.5 Gbit/s, i finalment una longitud d'ona pròpia.",
        'Hasta 8, 24 y 200 Mbit/s sobre cobre, luego una fracción de 2.5 Gbit/s, y finalmente una longitud de onda propia.',
        'Up to 8, 24 and 200 Mbit/s on copper, then a share of 2.5 Gbit/s, then a wavelength of your own.',
      ),
    ),
    choose(
      rng,
      t(
        'Un operador vol vendre la mateixa taxa en sentit ascendent i descendent. Quina parella no ho permet?',
        'Un operador quiere vender la misma tasa en sentido ascendente y descendente. ¿Qué pareja no lo permite?',
        'An operator wants to sell the same rate up and down. Which pair cannot do it?',
      ),
      [
        t('ADSL i ADSL2+', 'ADSL y ADSL2+', 'ADSL and ADSL2+'),
        t('VDSL2 i GPON', 'VDSL2 y GPON', 'VDSL2 and GPON'),
        t('WPON i WRPON', 'WPON y WRPON', 'WPON and WRPON'),
        t(
          'GPON i fibra punt a punt',
          'GPON y fibra punto a punto',
          'GPON and point-to-point fibre',
        ),
      ],
      t(
        "ADSL fixa una banda ascendent estreta. Les altres es poden configurar d'una manera o altra: VDSL2 amb el seu pla de bandes, GPON concedint prou ranures ascendents, WDM amb longituds d'ona iguals.",
        'ADSL fija una banda ascendente estrecha. Las demás pueden configurarse de una forma u otra: VDSL2 con su plan de bandas, GPON concediendo suficientes ranuras ascendentes, WDM con longitudes de onda iguales.',
        'ADSL fixes a narrow upstream band. The others can be configured either way: VDSL2 with its band plan, GPON by granting enough upstream slots, WDM with equal wavelengths.',
      ),
    ),
    open(
      t(
        "Compara l'accés directe i l'accés indirecte per a un operador que entra al mercat.",
        'Compara el acceso directo y el acceso indirecto para un operador que entra en el mercado.',
        'Compare direct and indirect access for an operator entering the market.',
      ),
      [
        t(
          'Directe: lloga la línia i instal·la el seu propi equipament a cada central.',
          'Directo: alquila la línea e instala su propio equipamiento en cada central.',
          'Direct: rents the line, installs its own equipment in each exchange.',
        ),
        t(
          'Directe: controla velocitat i qualitat, invertint central a central.',
          'Directo: controla velocidad y calidad, invirtiendo central a central.',
          'Direct: controls speed and quality, invests exchange by exchange.',
        ),
        t(
          "Indirecte: utilitza l'equipament i la xarxa de l'operador dominant fins a un punt de lliurament.",
          'Indirecto: utiliza el equipamiento y la red del operador dominante hasta un punto de entrega.',
          'Indirect: uses the incumbent equipment and network up to a handover point.',
        ),
        t(
          'Indirecte: cobertura àmplia i ràpida, poca inversió i poc control sobre el producte.',
          'Indirecto: cobertura amplia y rápida, poca inversión y poco control sobre el producto.',
          'Indirect: quick wide coverage, small investment, little control over the product.',
        ),
      ],
    ),
    open(
      t(
        'Explica com decideix una GPON qui pot transmetre en sentit ascendent.',
        'Explica cómo decide una GPON quién puede transmitir en sentido ascendente.',
        'Explain how a GPON decides who may transmit upstream.',
      ),
      [
        t(
          'La central concedeix ranures temporals; la resta del temps les llars romanen en silenci.',
          'La central concede ranuras temporales; el resto del tiempo los hogares permanecen en silencio.',
          'The exchange grants time slots; homes stay silent otherwise.',
        ),
        t(
          'Les llars informen de quantes dades tenen en cua (o la central ho dedueix a partir de ranures buides).',
          'Los hogares informan de cuántos datos tienen en cola (o la central lo deduce a partir de ranuras vacías).',
          'Homes report how much they have queued (or the exchange infers it from idle slots).',
        ),
        t(
          "L'assignació dinàmica d'amplada de banda reparteix les ranures segons el contracte i la demanda.",
          'La asignación dinámica de ancho de banda reparte las ranuras según el contrato y la demanda.',
          'Dynamic bandwidth allocation shares slots by contract and demand.',
        ),
        t(
          'El ranging iguala les distàncies perquè les ràfegues concedides no se solapin.',
          'El ranging iguala las distancias para que las ráfagas concedidas no se solapen.',
          'Ranging equalises distances so that granted bursts do not overlap.',
        ),
      ],
    ),
    open(
      t(
        'Què canvia de GPON a WPON, i de WPON a WRPON?',
        '¿Qué cambia de GPON a WPON, y de WPON a WRPON?',
        'What changes from GPON to WPON, and from WPON to WRPON?',
      ),
      [
        t(
          "GPON: una longitud d'ona per sentit compartida en el temps per totes les llars.",
          'GPON: una longitud de onda por sentido compartida en el tiempo por todos los hogares.',
          'GPON: one wavelength per direction shared in time by all homes.',
        ),
        t(
          "WPON: una longitud d'ona per llar, sense compartició temporal, però encara amb splitter i la seva pèrdua.",
          'WPON: una longitud de onda por hogar, sin compartición temporal, pero todavía con splitter y su pérdida.',
          'WPON: one wavelength per home, so no sharing in time, but still a splitter and its loss.',
        ),
        t(
          "WRPON: un encaminador de longitud d'ona en lloc de l'splitter, sense pèrdua per divisió i sense que cap veí rebi el teu trànsit.",
          'WRPON: un encaminador de longitud de onda en lugar del splitter, sin pérdida por división y sin que ningún vecino reciba tu tráfico.',
          'WRPON: a wavelength router instead of the splitter, so no splitting loss and no neighbour hears your traffic.',
        ),
        t(
          "Totes dues opcions WDM requereixen més làsers i queden limitades pel nombre de longituds d'ona per fibra.",
          'Ambas opciones WDM requieren más láseres y quedan limitadas por el número de longitudes de onda por fibra.',
          'Both WDM options need more lasers and are limited by the wavelengths per fibre.',
        ),
      ],
    ),
  ]
}

export const accessDrills: ReadonlyArray<Drill> = [
  {
    id: 'optical-budget',
    unit: '/access',
    title: {
      ca: 'Balanç de potència òptica i capacitat de Shannon',
      es: 'Balance de potencia óptica y capacidad de Shannon',
      en: 'Optical power budget and Shannon capacity',
    },
    asks: {
      ca: 'Potència rebuda, SNR, capacitat de Shannon, GPON vs WRPON',
      es: 'Potencia recibida, SNR, capacidad de Shannon, GPON vs WRPON',
      en: 'Received power, SNR, Shannon capacity, GPON vs WRPON',
    },
    minutes: 12,
    make: (rng, locale) => {
      const t = translator(locale)
      const users = pick(rng, [32, 48, 64, 96])
      const km = int(rng, 6, 18)
      const loss = pick(rng, [0.25, 0.3, 0.35])
      const tx = int(rng, 1, 6)
      const extra = pick(rng, [1, 2, 3])
      const noise = -int(rng, 30, 34)
      const ghz = pick(rng, [40, 60, 75])
      const path = { txDbm: tx, km, dbPerKm: loss, ways: users, extraDb: extra }
      const rx = receivedDbm(path)
      const snr = rx - noise
      const total = shannonGbps(ghz, snr)
      const direct = receivedDbm({ ...path, ways: 1 }) - noise
      const routed = shannonGbps(ghz, direct)
      return {
        statement: [
          t(
            `Una GPON dona servei a ${String(users)} llars, totes a ${String(km)} km de la central. El làser emet ${String(tx)} dBm, la fibra perd ${trim(loss)} dB/km i els connectors ${String(extra)} dB en total. El soroll del receptor és de ${fix(noise, 0)} dBm en un canal de ${String(ghz)} GHz.`,
            `Una GPON da servicio a ${String(users)} hogares, todos a ${String(km)} km de la central. El láser emite ${String(tx)} dBm, la fibra pierde ${trim(loss)} dB/km y los conectores ${String(extra)} dB en total. El ruido del receptor es de ${fix(noise, 0)} dBm en un canal de ${String(ghz)} GHz.`,
            `A GPON serves ${String(users)} homes, all ${String(km)} km from the exchange. The laser emits ${String(tx)} dBm, the fibre loses ${trim(loss)} dB/km and the connectors ${String(extra)} dB in total. The receiver noise is ${fix(noise, 0)} dBm in a channel of ${String(ghz)} GHz.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quina potència arriba a cada llar?',
              '¿Qué potencia llega a cada hogar?',
              'What power reaches each home?',
            ),
            check: number(rx, 'dBm'),
            solution: [
              {
                do: t(
                  'Un divisor ideal reparteix la potència a parts iguals.',
                  'Un divisor ideal reparte la potencia a partes iguales.',
                  'An ideal splitter divides the power equally.',
                ),
                eq: tex`10\log_{10} ${String(users)} = ${tn(splitterLossDb(users))}\text{ dB}`,
              },
              {
                do: t(
                  'Resta totes les pèrdues a la potència transmesa.',
                  'Resta todas las pérdidas a la potencia transmitida.',
                  'Subtract every loss from the transmitted power.',
                ),
                eq: tex`P_{rx} = ${String(tx)} - ${tn(splitterLossDb(users))} - ${String(km)}\cdot ${tn(loss)} - ${String(extra)} = ${tn(rx)}\text{ dBm}`,
              },
            ],
          },
          {
            ask: t(
              'Quina és la relació senyal-soroll?',
              '¿Cuál es la relación señal-ruido?',
              'What is the signal-to-noise ratio?',
            ),
            check: number(snr, 'dB'),
            solution: [
              {
                do: t(
                  'Resta el nivell de soroll en dB.',
                  'Resta el suelo de ruido en dB.',
                  'Subtract the noise floor in dB.',
                ),
                eq: tex`\text{SNR} = ${tn(rx)} - (${String(noise)}) = ${tn(snr)}\text{ dB}`,
              },
            ],
          },
          {
            ask: t(
              'Quina és la capacitat màxima de Shannon del canal?',
              '¿Cuál es la capacidad máxima de Shannon del canal?',
              'What is the maximum Shannon capacity of the channel?',
            ),
            check: number(total, 'Gbit/s'),
            solution: [
              {
                do: t(
                  'Converteix la SNR a relació lineal i aplica Shannon.',
                  'Convierte la SNR a relación lineal y aplica Shannon.',
                  'Convert SNR to a linear ratio and apply Shannon.',
                ),
                eq: tex`C = ${String(ghz)}\log_2\!\left(1 + 10^{${tn(snr / 10, 3)}}\right) = ${tn(total)}\text{ Gbit/s}`,
              },
            ],
          },
          {
            ask: t(
              'Quina és la capacitat per llar en GPON?',
              '¿Cuál es la capacidad por hogar en GPON?',
              'What is the capacity per home in GPON?',
            ),
            check: number(total / users, 'Gbit/s'),
            solution: [
              {
                do: t(
                  "Totes les llars comparteixen una única longitud d'ona en GPON.",
                  'Todos los hogares comparten una única longitud de onda en GPON.',
                  'All homes share one wavelength in GPON.',
                ),
                eq: tex`\frac{${tn(total)}}{${String(users)}} = ${tn(total / users)}\text{ Gbit/s}`,
              },
            ],
          },
          {
            ask: t(
              'Quina és la capacitat per llar en una WRPON amb el mateix làser, fibra i canal?',
              '¿Cuál es la capacidad por hogar en una WRPON con el mismo láser, fibra y canal?',
              'What is the capacity per home in a WRPON with the same laser, fibre, and channel?',
            ),
            check: number(routed, 'Gbit/s'),
            solution: [
              {
                do: t(
                  "Un encaminador de longitud d'ona elimina la pèrdua per divisió.",
                  'Un encaminador de longitud de onda elimina la pérdida por división.',
                  'A wavelength router removes splitting loss.',
                ),
                eq: tex`\text{SNR} = ${tn(snr)} + ${tn(splitterLossDb(users))} = ${tn(direct)}\text{ dB}`,
              },
              {
                do: t(
                  'Cada llar disposa del canal complet.',
                  'Cada hogar dispone del canal completo.',
                  'Each home gets the full channel.',
                ),
                eq: tex`C = ${String(ghz)}\log_2\!\left(1 + 10^{${tn(direct / 10, 3)}}\right) = ${tn(routed)}\text{ Gbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'optical-reach',
    unit: '/access',
    title: {
      ca: 'Splitters en cascada, abast i espaiat WDM',
      es: 'Splitters en cascada, alcance y espaciado WDM',
      en: 'Cascaded splitters, reach, and WDM spacing',
    },
    asks: {
      ca: 'Dues etapes de divisió, abast màxim, amplada de canal WDM',
      es: 'Dos etapas de división, alcance máximo, ancho de canal WDM',
      en: 'Two splitting stages, maximum reach, WDM channel width',
    },
    minutes: 9,
    make: (rng, locale) => {
      const t = translator(locale)
      const first = pick(rng, [2, 4, 8])
      const second = pick(rng, [8, 16])
      const tx = int(rng, 2, 6)
      const floor = -int(rng, 25, 29)
      const loss = pick(rng, [0.25, 0.3, 0.35])
      const extra = pick(rng, [1, 2, 3])
      const [low, high] = pick(rng, [
        [1530, 1565],
        [1470, 1610],
        [1260, 1360],
      ])
      const colours = pick(rng, [48, 80, 96])
      const ways = first * second
      const km = reachKm(
        { txDbm: tx, ways, dbPerKm: loss, extraDb: extra },
        floor,
      )
      const width = spectrumGhz(low, high) / colours
      return {
        statement: [
          t(
            `Una xarxa passiva divideix 1:${String(first)} al carrer i després 1:${String(second)} a cada edifici. El làser emet ${String(tx)} dBm i el receptor necessita ${fix(floor, 0)} dBm. La fibra perd ${trim(loss)} dB/km i els connectors ${String(extra)} dB en total.`,
            `Una red pasiva divide 1:${String(first)} en la calle y después 1:${String(second)} en cada edificio. El láser emite ${String(tx)} dBm y el receptor necesita ${fix(floor, 0)} dBm. La fibra pierde ${trim(loss)} dB/km y los conectores ${String(extra)} dB en total.`,
            `A passive network splits 1:${String(first)} in the street and then 1:${String(second)} in each building. The laser emits ${String(tx)} dBm and the receiver needs ${fix(floor, 0)} dBm. Fibre loses ${trim(loss)} dB/km and connectors ${String(extra)} dB in total.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'Quina pèrdua introdueixen els dos splitters junts?',
              '¿Qué pérdida introducen los dos splitters juntos?',
              'What do the two splitters lose together?',
            ),
            check: number(splitterLossDb(ways), 'dB'),
            solution: [
              {
                do: t(
                  'Les relacions en cascada es multipliquen, de manera que les seves pèrdues en decibels se sumen.',
                  'Las relaciones en cascada se multiplican, por lo que sus pérdidas en decibelios se suman.',
                  'Cascaded ratios multiply, so their losses in decibels add.',
                ),
                eq: tex`10\log_{10}(${String(first)}\cdot ${String(second)}) = ${tn(splitterLossDb(ways))}\text{ dB}`,
              },
            ],
          },
          {
            ask: t(
              "Quin és l'abast màxim de la fibra?",
              '¿Cuál es el alcance máximo de la fibra?',
              'What is the maximum fibre reach?',
            ),
            check: number(km, 'km'),
            solution: [
              {
                do: t(
                  "Divideix el marge d'enllaç restant per l'atenuació per quilòmetre.",
                  'Divide el margen de enlace restante por la atenuación por kilómetro.',
                  'Divide the remaining link margin by the attenuation per kilometre.',
                ),
                eq: tex`d = \frac{${String(tx)} - (${String(floor)}) - ${tn(splitterLossDb(ways))} - ${String(extra)}}{${tn(loss)}} = ${tn(km)}\text{ km}`,
              },
            ],
          },
          {
            ask: t(
              `La xarxa s'actualitza a WDM amb ${String(colours)} longituds d'ona entre ${String(low)} i ${String(high)} nm. Quina amplada té cada canal? Pren $c = 3\\cdot10^8$ m/s.`,
              `La red se actualiza a WDM con ${String(colours)} longitudes de onda entre ${String(low)} y ${String(high)} nm. ¿Qué ancho tiene cada canal? Toma $c = 3\\cdot10^8$ m/s.`,
              `The network upgrades to WDM with ${String(colours)} wavelengths between ${String(low)} and ${String(high)} nm. How wide is each channel? Take $c = 3\\cdot10^8$ m/s.`,
            ),
            check: number(width, 'GHz'),
            solution: [
              {
                do: t(
                  'Converteix tots dos extrems de banda a freqüències i resta.',
                  'Convierte ambos extremos de banda a frecuencias y resta.',
                  'Convert both band edges to frequencies and subtract.',
                ),
                eq: tex`B = \frac{c}{${String(low)}\text{ nm}} - \frac{c}{${String(high)}\text{ nm}} = ${tn(spectrumGhz(low, high) / 1000, 3)}\text{ THz}`,
              },
              {
                do: t(
                  'Divideix a parts iguals entre els canals.',
                  'Divide a partes iguales entre los canales.',
                  'Divide equally across the channels.',
                ),
                eq: tex`\frac{${tn(spectrumGhz(low, high), 0)}}{${String(colours)}} = ${tn(width)}\text{ GHz}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'splitter-place',
    unit: '/access',
    title: {
      ca: "Ubicació de l'splitter i velocitat de símbol",
      es: 'Ubicación del splitter y velocidad de símbolo',
      en: 'Splitter placement and symbol rate',
    },
    asks: {
      ca: 'Relació de divisió màxima, longitud mínima de fibra troncal, velocitat de símbol',
      es: 'Relación de división máxima, longitud mínima de fibra troncal, velocidad de símbolo',
      en: 'Maximum split ratio, minimum feeder length, symbol rate',
    },
    minutes: 11,
    make: (rng, locale) => {
      const t = translator(locale)
      const p = until(
        () => ({
          km: int(rng, 7, 14),
          tx: int(rng, 0, 4),
          floor: -int(rng, 21, 26),
          loss: pick(rng, [0.25, 0.3, 0.35]),
          extra: pick(rng, [1, 2, 4]),
          share: pick(rng, [0.3, 0.4, 0.5]),
        }),
        (d) => {
          const left = d.tx - d.floor - d.extra - d.km * d.loss
          const most = Math.floor(10 ** (left / 10))
          return most > 20 && most < 125 && Math.log2(most) % 1 > 0.1
        },
      )
      const left = p.tx - p.floor - p.extra - p.km * p.loss
      const most = Math.floor(10 ** (left / 10))
      const ways = 2 ** Math.floor(Math.log2(most))
      const cable = Math.round((ways * p.km * p.share) / 10) * 10
      const feeder = (ways * p.km - cable) / (ways - 1)
      const bits = pick(rng, [4, 6, 8])
      const gbps = pick(rng, [10, 25, 40, 50])
      return {
        statement: [
          t(
            `Una WPON té un únic splitter entre la central i les seves llars, totes a ${String(p.km)} km de distància. El làser emet ${String(p.tx)} dBm, el receptor necessita ${fix(p.floor, 0)} dBm, la fibra perd ${trim(p.loss)} dB/km i els connectors ${String(p.extra)} dB en total.`,
            `Una WPON tiene un único splitter entre la central y sus hogares, todos a ${String(p.km)} km de distancia. El láser emite ${String(p.tx)} dBm, el receptor necesita ${fix(p.floor, 0)} dBm, la fibra pierde ${trim(p.loss)} dB/km y los conectores ${String(p.extra)} dB en total.`,
            `A WPON has a single splitter between the exchange and its homes, all ${String(p.km)} km away. The laser emits ${String(p.tx)} dBm, the receiver needs ${fix(p.floor, 0)} dBm, fibre loses ${trim(p.loss)} dB/km and connectors ${String(p.extra)} dB in total.`,
          ),
        ],
        parts: [
          {
            ask: t(
              "Només per potència, a quantes llars pot donar servei l'splitter com a màxim?",
              'Solo por potencia, ¿a cuántos hogares puede dar servicio el splitter como máximo?',
              'By power alone, how many homes can the splitter feed at most?',
            ),
            check: exact(most, t('llars', 'hogares', 'homes')),
            solution: [
              {
                do: t(
                  'Troba el marge de potència disponible per a la divisió.',
                  'Halla el margen de potencia disponible para la división.',
                  'Find the power margin left for splitting.',
                ),
                eq: tex`10\log_{10}N \le ${String(p.tx)} - (${String(p.floor)}) - ${String(p.extra)} - ${String(p.km)}\cdot ${tn(p.loss)} = ${tn(left)}\text{ dB}`,
              },
              {
                do: t(
                  'Inverteix el logaritme i arrodoneix per defecte.',
                  'Invierte el logaritmo y redondea por defecto.',
                  'Invert the logarithm and round down.',
                ),
                eq: tex`N = \left\lfloor 10^{${tn(left / 10, 3)}} \right\rfloor = ${String(most)}`,
              },
            ],
          },
          {
            ask: t(
              'Els splitters es comercialitzen amb 2, 4, 8, 16, 32, 64 o 128 sortides. Quin hi encaixa?',
              'Los splitters se comercializan con 2, 4, 8, 16, 32, 64 o 128 salidas. ¿Cuál encaja?',
              'Splitters are sold with 2, 4, 8, 16, 32, 64 or 128 outputs. Which one fits?',
            ),
            check: exact(ways, t('sortides', 'salidas', 'outputs')),
            solution: [
              {
                do: t(
                  'El més gran que no superi el límit.',
                  'El mayor que no supere el límite.',
                  'The largest that does not exceed the limit.',
                ),
              },
            ],
          },
          {
            ask: t(
              `S'utilitzen totes les ${String(ways)} sortides. Una fibra troncal arriba fins a l'splitter i a partir d'allà cada llar té la seva fibra d'escomesa. L'operador disposa de ${String(cable)} km de fibra. A quina distància mínima de la central ha d'estar l'splitter?`,
              `Se utilizan todas las ${String(ways)} salidas. Una fibra troncal llega hasta el splitter y a partir de ahí cada hogar tiene su propia fibra de acometida. El operador dispone de ${String(cable)} km de fibra. ¿A qué distancia mínima de la central debe situarse el splitter?`,
              `All ${String(ways)} outputs are used. One fibre reaches the splitter and each home has its own from there. The company has ${String(cable)} km of fibre. How far from the exchange must the splitter be, at least?`,
            ),
            check: number(feeder, 'km'),
            solution: [
              {
                do: t(
                  `Anomena $d$ el tram comú. Cada llar necessita els $${String(p.km)} - d$ restants per a ella sola.`,
                  `Llama $d$ al tramo común. Cada hogar necesita los $${String(p.km)} - d$ restantes para sí mismo.`,
                  `Call $d$ the common stretch. Every home needs the remaining $${String(p.km)} - d$ for itself.`,
                ),
                eq: tex`d + ${String(ways)}\,(${String(p.km)} - d) \le ${String(cable)}`,
              },
              {
                do: t(
                  "Aïlla $d$. Com més a prop de les llars estigui l'splitter, menys fibra cal.",
                  'Despeja $d$. Cuanto más cerca de los hogares esté el splitter, menos fibra se necesita.',
                  'Solve for $d$. The nearer the splitter is to the homes, the less fibre it takes.',
                ),
                eq: tex`d \ge \frac{${String(ways)}\cdot ${String(p.km)} - ${String(cable)}}{${String(ways - 1)}} = ${tn(feeder)}\text{ km}`,
              },
            ],
          },
          {
            ask: t(
              `Cada longitud d'ona transporta ${String(gbps)} Gbit/s amb modulació ${String(2 ** bits)}-QAM. Quina és la velocitat de símbol?`,
              `Cada longitud de onda transporta ${String(gbps)} Gbit/s con modulación ${String(2 ** bits)}-QAM. ¿Cuál es la velocidad de símbolo?`,
              `Each wavelength carries ${String(gbps)} Gbit/s with ${String(2 ** bits)}-QAM. What is the symbol rate?`,
            ),
            check: number(gbps / bits, 'Gbaud'),
            solution: [
              {
                do: t(
                  `Cadascun dels ${String(2 ** bits)} símbols representa ${String(bits)} bits.`,
                  `Cada uno de los ${String(2 ** bits)} símbolos representa ${String(bits)} bits.`,
                  `Each of the ${String(2 ** bits)} symbols stands for ${String(bits)} bits.`,
                ),
                eq: tex`\frac{${String(gbps)}}{\log_2 ${String(2 ** bits)}} = \frac{${String(gbps)}}{${String(bits)}} = ${tn(gbps / bits)}\text{ Gbaud}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'gem-ports',
    unit: '/access',
    title: {
      ca: 'Dimensionament de fragments GEM',
      es: 'Dimensionado de fragmentos GEM',
      en: 'GEM fragment dimensioning',
    },
    asks: {
      ca: 'Taxa de fragment, fragments per llar, ports OLT',
      es: 'Tasa de fragmento, fragmentos por hogar, puertos OLT',
      en: 'Fragment rate, fragments per home, OLT ports',
    },
    minutes: 8,
    make: (rng, locale) => {
      const t = translator(locale)
      const frame = pick(rng, [38144, 38400, 38656])
      const gems = pick(rng, [128, 256])
      const rate = pick(rng, [35, 45, 60, 80, 120])
      const homes = int(rng, 6, 20) * 20
      const plan = gemPlan(frame, gems, rate)
      const ports = Math.ceil(homes / plan.users)
      return {
        statement: [
          t(
            `Una trama GPON descendent té cabuda per a ${String(frame)} bytes de dades cada 125 µs, dividits en ${String(gems)} fragments GEM iguals. Una llar rep sempre fragments sencers. L'operador ven ${String(rate)} Mbit/s a ${String(homes)} llars.`,
            `Una trama GPON descendente tiene cabida para ${String(frame)} bytes de datos cada 125 µs, divididos en ${String(gems)} fragmentos GEM iguales. Un hogar recibe siempre fragmentos enteros. El operador vende ${String(rate)} Mbit/s a ${String(homes)} hogares.`,
            `A downstream GPON frame has room for ${String(frame)} bytes of data every 125 µs, divided into ${String(gems)} equal GEM fragments. A home always gets whole fragments. The operator sells ${String(rate)} Mbit/s to ${String(homes)} homes.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'A quina taxa equival un fragment per trama?',
              '¿A qué tasa equivale un fragmento por trama?',
              'What rate is one fragment per frame worth?',
            ),
            check: number(plan.granularityMbps, 'Mbit/s'),
            solution: [
              {
                do: t(
                  "Bits d'un fragment, 8000 vegades per segon.",
                  'Bits de un fragmento, 8000 veces por segundo.',
                  'Bits in a fragment, 8000 times a second.',
                ),
                eq: tex`\frac{${String(frame)}\cdot 8}{125\ \mu\text{s}\cdot ${String(gems)}} = ${tn(plan.granularityMbps, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: t(
              'Quants fragments necessita cada llar?',
              '¿Cuántos fragmentos necesita cada hogar?',
              'How many fragments does each home need?',
            ),
            check: number(
              plan.gemPerUser,
              t('fragments', 'fragmentos', 'fragments'),
              0,
            ),
            solution: [
              {
                do: t(
                  'Arrodoneix sempre per excés.',
                  'Redondea siempre por exceso.',
                  'Always round up.',
                ),
                eq: tex`\left\lceil \frac{${String(rate)}}{${tn(plan.granularityMbps, 3)}} \right\rceil = ${String(plan.gemPerUser)}`,
              },
            ],
          },
          {
            ask: t(
              'Quantes llars caben en un port de la central?',
              '¿Cuántos hogares caben en un puerto de la central?',
              'How many homes fit on one port of the exchange?',
            ),
            check: number(plan.users, t('llars', 'hogares', 'homes'), 0),
            solution: [
              {
                do: t(
                  'Arrodoneix sempre per defecte.',
                  'Redondea siempre por defecto.',
                  'Always round down.',
                ),
                eq: tex`\left\lfloor \frac{${String(gems)}}{${String(plan.gemPerUser)}} \right\rfloor = ${String(plan.users)}`,
              },
            ],
          },
          {
            ask: t(
              "Quants ports necessita l'operador?",
              '¿Cuántos puertos necesita el operador?',
              'How many ports does the operator need?',
            ),
            check: number(ports, t('ports', 'puertos', 'ports'), 0),
            solution: [
              {
                do: t(
                  'Torna a arrodonir per excés.',
                  'Vuelve a redondear por exceso.',
                  'Round up again.',
                ),
                eq: tex`\left\lceil \frac{${String(homes)}}{${String(plan.users)}} \right\rceil = ${String(ports)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'wavelength-plan',
    unit: '/access',
    title: {
      ca: "Dimensionament de longituds d'ona WPON",
      es: 'Dimensionado de longitudes de onda WPON',
      en: 'WPON wavelength dimensioning',
    },
    asks: {
      ca: 'Llars per fibra, fibres necessàries, guany de potència òptica',
      es: 'Hogares por fibra, fibras necesarias, ganancia de potencia óptica',
      en: 'Homes per fibre, required fibres, optical power gain',
    },
    minutes: 8,
    make: (rng, locale) => {
      const t = translator(locale)
      const colours = pick(rng, [32, 64, 80, 96])
      const perFibre = colours / 2
      const homes = int(rng, 3, 7) * perFibre - pick(rng, [0, 3, 6])
      const fibres = Math.ceil(homes / perFibre)
      const gain = splitterLossDb(homes) - splitterLossDb(perFibre)
      return {
        statement: [
          t(
            `Un operador substitueix una fibra GPON que donava servei a ${String(homes)} llars per una WPON. Cada llar rep una longitud d'ona en cada sentit, i una fibra transporta ${String(colours)} longituds d'ona.`,
            `Un operador sustituye una fibra GPON que daba servicio a ${String(homes)} hogares por una WPON. Cada hogar recibe una longitud de onda en cada sentido, y una fibra transporta ${String(colours)} longitudes de onda.`,
            `An operator replaces one GPON fibre that served ${String(homes)} homes with a WPON. Every home gets one wavelength in each direction, and a fibre carries ${String(colours)} wavelengths.`,
          ),
        ],
        parts: [
          {
            ask: t(
              'A quantes llars pot donar servei una fibra?',
              '¿A cuántos hogares puede dar servicio una fibra?',
              'How many homes can one fibre serve?',
            ),
            check: number(perFibre, t('llars', 'hogares', 'homes'), 0),
            solution: [
              {
                do: t(
                  "Dues longituds d'ona per llar.",
                  'Dos longitudes de onda por hogar.',
                  'Two wavelengths per home.',
                ),
                eq: tex`${String(colours)} / 2 = ${String(perFibre)}`,
              },
            ],
          },
          {
            ask: t(
              'Quantes fibres calen?',
              '¿Cuántas fibras se necesitan?',
              'How many fibres are needed?',
            ),
            check: number(fibres, t('fibres', 'fibras', 'fibres'), 0),
            solution: [
              {
                do: t(
                  'Arrodoneix per excés.',
                  'Redondea por exceso.',
                  'Round up.',
                ),
                eq: tex`\lceil ${String(homes)} / ${String(perFibre)} \rceil = ${String(fibres)}`,
              },
            ],
          },
          {
            ask: t(
              `Cada fibra nova té un splitter 1:${String(perFibre)}. Quanta potència més arriba a una llar respecte de l'antic splitter 1:${String(homes)}?`,
              `Cada fibra nueva tiene un splitter 1:${String(perFibre)}. ¿Cuánta potencia más llega a un hogar respecto al antiguo splitter 1:${String(homes)}?`,
              `Each new fibre has a 1:${String(perFibre)} splitter. How much more power reaches a home than with the old 1:${String(homes)} splitter?`,
            ),
            check: number(gain, 'dB'),
            solution: [
              {
                do: t(
                  'Menys llars per splitter, menys pèrdua.',
                  'Menos hogares por splitter, menos pérdida.',
                  'Fewer homes per splitter, less loss.',
                ),
                eq: tex`10\log_{10}\frac{${String(homes)}}{${String(perFibre)}} = ${tn(gain)}\text{ dB}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'access-theory',
    unit: '/access',
    title: {
      ca: "Conceptes de xarxes d'accés",
      es: 'Conceptos de redes de acceso',
      en: 'Access networks concepts',
    },
    asks: {
      ca: "Quatre preguntes breus triades d'entre onze",
      es: 'Cuatro preguntas breves elegidas de entre once',
      en: 'Four short questions drawn from eleven',
    },
    minutes: 8,
    make: (rng, locale) => ({
      statement: [],
      parts: sample(rng, theory(rng, locale), 4),
    }),
  },
]
