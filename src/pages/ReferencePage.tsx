import { Eq } from '@/components/Tex.tsx'
import { Table } from '@/components/blocks.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import type { Locale, Localized } from '@/lib/locale-context.ts'
import { useTitle } from '@/lib/use-title.ts'

const tex = String.raw

interface FormulaItem {
  readonly name: Localized
  readonly eq: string | Localized
}

interface FormulaGroup {
  readonly title: Localized
  readonly path: string
  readonly items: ReadonlyArray<FormulaItem>
}

const FORMULAS: ReadonlyArray<FormulaGroup> = [
  {
    title: { ca: 'Policia', es: 'Policía', en: 'Policing' },
    path: '/policing',
    items: [
      {
        name: { ca: 'Increment', es: 'Incremento', en: 'Increment' },
        eq: {
          ca: tex`I = L_{\text{paquet}} / r`,
          es: tex`I = L_{\text{paquete}} / r`,
          en: tex`I = L_{\text{packet}} / r`,
        },
      },
      {
        name: {
          ca: 'Nivell trobat',
          es: 'Nivel encontrado',
          en: 'Level found',
        },
        eq: tex`X' = X - (t - \text{LCT})`,
      },
      {
        name: {
          ca: 'Tolerància mínima per acceptar tots els paquets',
          es: 'Tolerancia mínima para aceptar todos los paquetes',
          en: 'Minimum tolerance to pass all packets',
        },
        eq: {
          ca: tex`L = \max X', \ \text{acceptant tots}`,
          es: tex`L = \max X', \ \text{aceptando todos}`,
          en: tex`L = \max X', \ \text{accepting all}`,
        },
      },
      {
        name: {
          ca: 'Espera al capdavant del conformador (k fitxes disponibles)',
          es: 'Espera en cabeza del conformador (k fichas disponibles)',
          en: 'Shaper wait at head (k tokens available)',
        },
        eq: tex`\max(0,\ n - k)/r`,
      },
      {
        name: {
          ca: 'Propera arribada acceptada / regular',
          es: 'Próxima llegada aceptada / regular',
          en: 'Next accepted / regular arrival',
        },
        eq: tex`t \ge \text{LCT} + X - L, \quad t > \text{LCT} + X`,
      },
      {
        name: {
          ca: 'Tolerància sostinguda per a una ràfega de M paquets',
          es: 'Tolerancia sostenida para una ráfaga de M paquetes',
          en: 'Sustained tolerance for a burst of M packets',
        },
        eq: tex`L_s = (M-1)(I_s - I_p)`,
      },
      {
        name: {
          ca: 'Guany de multiplexatge',
          es: 'Ganancia de multiplexación',
          en: 'Multiplexing gain',
        },
        eq: {
          ca: tex`G = \sum r_{\text{pic}} \big/ \sum r_{\text{mitjana}}`,
          es: tex`G = \sum r_{\text{pico}} \big/ \sum r_{\text{media}}`,
          en: tex`G = \sum r_{\text{peak}} \big/ \sum r_{\text{mean}}`,
        },
      },
      {
        name: {
          ca: "Ràfegues compromesa i d'excés",
          es: 'Ráfagas comprometida y de exceso',
          en: 'Committed and excess bursts',
        },
        eq: tex`B_c = \text{CIR}\cdot T_c, \quad B_e = \text{EIR}\cdot T_c`,
      },
    ],
  },
  {
    title: { ca: 'Accés', es: 'Acceso', en: 'Access' },
    path: '/access',
    items: [
      {
        name: {
          ca: 'Potència rebuda',
          es: 'Potencia recibida',
          en: 'Received power',
        },
        eq: tex`P_{rx} = P_{tx} - 10\log_{10}N - \alpha d - L`,
      },
      {
        name: {
          ca: 'Capacitat de Shannon',
          es: 'Capacidad de Shannon',
          en: 'Shannon capacity',
        },
        eq: tex`C = B\log_2(1 + 10^{\text{SNR}/10})`,
      },
      {
        name: {
          ca: 'Amplada de banda òptica en Hz',
          es: 'Ancho de banda óptico en Hz',
          en: 'Optical bandwidth in Hz',
        },
        eq: tex`B = c/\lambda_{\min} - c/\lambda_{\max}`,
      },
      {
        name: {
          ca: 'Longitud total de fibra (splitter a distància d)',
          es: 'Longitud total de fibra (splitter a distancia d)',
          en: 'Total fibre length (splitter at d)',
        },
        eq: tex`F = d + N\,(D - d)`,
      },
      {
        name: {
          ca: 'Velocitat de símbol',
          es: 'Velocidad de símbolo',
          en: 'Symbol rate',
        },
        eq: tex`R/\log_2 M`,
      },
      {
        name: {
          ca: "Cabal d'un fragment GEM",
          es: 'Caudal de un fragmento GEM',
          en: 'Rate of one GEM fragment',
        },
        eq: tex`8\cdot\text{bytes} / (125\ \mu\text{s}\cdot N_{\text{GEM}})`,
      },
    ],
  },
  {
    title: { ca: 'Wi-Fi', es: 'Wi-Fi', en: 'Wi-Fi' },
    path: '/airtime',
    items: [
      {
        name: {
          ca: "Temps d'intercanvi 802.11",
          es: 'Tiempo de intercambio 802.11',
          en: '802.11 exchange time',
        },
        eq: tex`\text{DIFS} + \tfrac{\text{CW}}{2}t_s + T_d + \text{SIFS} + T_a`,
      },
      {
        name: {
          ca: 'Trama 802.11b (preàmbul curt, µs)',
          es: 'Trama 802.11b (preámbulo corto, µs)',
          en: '802.11b frame (short preamble, µs)',
        },
        eq: tex`96 + 8\cdot\text{bytes}/R`,
      },
      {
        name: {
          ca: 'Trama 802.11g (µs)',
          es: 'Trama 802.11g (µs)',
          en: '802.11g frame (µs)',
        },
        eq: tex`26 + 4\lceil (22 + 8\cdot\text{bytes})/4R \rceil`,
      },
      {
        name: {
          ca: 'Trames per TXOP',
          es: 'Tramas por TXOP',
          en: 'Frames per TXOP',
        },
        eq: tex`\max\left(1, \left\lfloor \tfrac{\text{TXOP} + \text{SIFS}}{T_d + T_a + 2\,\text{SIFS}} \right\rfloor\right)`,
      },
      {
        name: {
          ca: "Índex d'equitat de Jain",
          es: 'Índice de equidad de Jain',
          en: 'Jain fairness index',
        },
        eq: tex`\left(\sum x\right)^2 \big/ \left(N\sum x^2\right)`,
      },
      {
        name: {
          ca: "Ranura ocupada i probabilitat d'èxit",
          es: 'Ranura ocupada y probabilidad de éxito',
          en: 'Busy slot and success probability',
        },
        eq: tex`1-(1-\tau)^n, \quad \tfrac{n\tau(1-\tau)^{n-1}}{P_{tr}}`,
      },
    ],
  },
  {
    title: {
      ca: 'Repartiment i SDH',
      es: 'Reparto y SDH',
      en: 'Sharing and SDH',
    },
    path: '/rings',
    items: [
      {
        name: {
          ca: "Repartiment just d'un enllaç",
          es: 'Reparto justo de un enlace',
          en: 'Fair share of a link',
        },
        eq: {
          ca: tex`\left(C - \sum\text{fixats}\right) \big/ N_{\text{oberts}}`,
          es: tex`\left(C - \sum\text{fijados}\right) \big/ N_{\text{abiertos}}`,
          en: tex`\left(C - \sum\text{settled}\right) \big/ N_{\text{open}}`,
        },
      },
      {
        name: {
          ca: 'Trames STM-1 necessàries',
          es: 'Tramas STM-1 necesarias',
          en: 'Required STM-1 frames',
        },
        eq: tex`\left\lceil \tfrac{1}{3}\left(\left\lceil \tfrac{\text{TUG-2}}{7}\right\rceil + \text{VC-3}\right)\right\rceil`,
      },
    ],
  },
]

interface GlossaryRow {
  readonly ca: string
  readonly es: string
  readonly en: string
  readonly meaning: Localized
}

const GLOSSARY: ReadonlyArray<GlossaryRow> = [
  {
    ca: "xarxa d'accés",
    es: 'red de acceso',
    en: 'access network',
    meaning: {
      ca: 'Enllaços entre la central i les llars',
      es: 'Enlaces entre la central y los hogares',
      en: 'Links between the exchange and homes',
    },
  },
  {
    ca: "control d'admissió (CAC)",
    es: 'control de admisión (CAC)',
    en: 'admission control',
    meaning: {
      ca: 'Decidir si una nova connexió pot entrar a la xarxa',
      es: 'Decidir si una nueva conexión puede entrar en la red',
      en: 'Deciding whether a new connection may enter',
    },
  },
  {
    ca: 'control de policia, policia de trànsit',
    es: 'control de policía, policía de tráfico',
    en: 'policing',
    meaning: {
      ca: 'Comprovar cada paquet respecte al contracte',
      es: 'Comprobar cada paquete frente al contrato',
      en: 'Checking each packet against the contract',
    },
  },
  {
    ca: 'conformació de trànsit',
    es: 'conformación de tráfico',
    en: 'shaping',
    meaning: {
      ca: 'Retardar paquets perquè encaixin en el contracte',
      es: 'Retardar paquetes para que encajen en el contrato',
      en: 'Delaying packets to fit the contract',
    },
  },
  {
    ca: 'galleda foradada, leaky bucket',
    es: 'cubeta con fuga, leaky bucket',
    en: 'leaky bucket',
    meaning: {
      ca: 'Funció de policia amb un nivell que baixa a velocitat constant',
      es: 'Función de policía con un nivel que baja a velocidad constante',
      en: 'Policer with a level that drains at a constant rate',
    },
  },
  {
    ca: 'finestra saltant',
    es: 'ventana saltante',
    en: 'jumping window',
    meaning: {
      ca: 'Funció de policia amb una quota fixa per finestra temporal',
      es: 'Función de policía con una cuota fija por ventana temporal',
      en: 'Policer with a fixed quota per time window',
    },
  },
  {
    ca: 'velocitat de pic, velocitat mitjana',
    es: 'velocidad de pico, velocidad media',
    en: 'peak rate, mean rate',
    meaning: {
      ca: "Cabal màxim i cabal mitjà d'un flux",
      es: 'Caudal máximo y caudal medio de un flujo',
      en: 'Highest and average rate of a flow',
    },
  },
  {
    ca: 'zona de tolerància',
    es: 'zona de tolerancia',
    en: 'tolerated zone',
    meaning: {
      ca: 'Arribada avançada que encara és acceptada',
      es: 'Llegada adelantada que todavía se acepta',
      en: 'Early arrival still accepted',
    },
  },
  {
    ca: 'guany de multiplexatge',
    es: 'ganancia de multiplexación',
    en: 'multiplexing gain',
    meaning: {
      ca: 'Suma de velocitats de pic dividida per la suma de mitjanes',
      es: 'Suma de velocidades de pico dividida por la suma de medias',
      en: 'Sum of peak rates over sum of mean rates',
    },
  },
  {
    ca: 'repartiment just',
    es: 'reparto justo',
    en: 'fair share',
    meaning: {
      ca: "Divisió equitativa max-min d'un enllaç",
      es: 'División equitativa max-min de un enlace',
      en: 'Max-min fair division of a link',
    },
  },
  {
    ca: 'anell',
    es: 'anillo',
    en: 'ring',
    meaning: {
      ca: 'Topologia amb dos camins entre qualsevol parell de nodes',
      es: 'Topología con dos caminos entre cualquier par de nodos',
      en: 'Topology with two paths between any two nodes',
    },
  },
  {
    ca: 'trencament, tall',
    es: 'corte, rotura',
    en: 'cut',
    meaning: {
      ca: "Tram caigut entre dos nodes d'un anell",
      es: 'Tramo caído entre dos nodos de un anillo',
      en: 'Failed span between two ring nodes',
    },
  },
  {
    ca: 'ocupació, eficiència',
    es: 'ocupación, eficiencia',
    en: 'utilisation',
    meaning: {
      ca: 'Cabal cursat dividit per la velocitat de línia',
      es: 'Caudal cursado dividido por la velocidad de línea',
      en: 'Carried rate over line rate',
    },
  },
  {
    ca: 'divisor òptic, splitter',
    es: 'divisor óptico, splitter',
    en: 'splitter',
    meaning: {
      ca: 'Divisor passiu de potència òptica',
      es: 'Divisor pasivo de potencia óptica',
      en: 'Passive optical power divider',
    },
  },
  {
    ca: 'balanç de potència',
    es: 'balance de potencia',
    en: 'optical budget',
    meaning: {
      ca: "Potència transmesa menys totes les pèrdues de l'enllaç",
      es: 'Potencia transmitida menos todas las pérdidas del enlace',
      en: 'Transmitted power minus all link losses',
    },
  },
  {
    ca: "bucle d'abonat",
    es: 'bucle de abonado',
    en: 'subscriber loop',
    meaning: {
      ca: 'Parell de coure que dona servei a una llar',
      es: 'Par de cobre que da servicio a un hogar',
      en: 'Copper pair serving one home',
    },
  },
  {
    ca: 'operador dominant',
    es: 'operador dominante',
    en: 'incumbent',
    meaning: {
      ca: "Operador propietari de l'últim tram fins a l'abonat",
      es: 'Operador propietario del último tramo hasta el abonado',
      en: 'Operator that owns the last mile',
    },
  },
  {
    ca: 'cabal efectiu, throughput',
    es: 'caudal efectivo, throughput',
    en: 'throughput',
    meaning: {
      ca: 'Bits útils per segon',
      es: 'Bits útiles por segundo',
      en: 'Useful bits per second',
    },
  },
  {
    ca: 'col·lisió',
    es: 'colisión',
    en: 'collision',
    meaning: {
      ca: 'Dues transmissions simultànies en un canal compartit',
      es: 'Dos transmisiones simultáneas en un canal compartido',
      en: 'Two transmissions at once on a shared channel',
    },
  },
  {
    ca: 'terminal ocult',
    es: 'terminal oculto',
    en: 'hidden station',
    meaning: {
      ca: "Estació fora de l'abast de detecció de l'emissor",
      es: 'Estación fuera del alcance de detección del emisor',
      en: 'Station outside the sender sensing range',
    },
  },
  {
    ca: 'commutador',
    es: 'conmutador',
    en: 'switch',
    meaning: {
      ca: 'Reenvia trames segons la seva adreça MAC',
      es: 'Reenvía tramas según su dirección MAC',
      en: 'Forwards frames by MAC address',
    },
  },
  {
    ca: "agregació d'enllaços",
    es: 'agregación de enlaces',
    en: 'link aggregation',
    meaning: {
      ca: 'Cables en paral·lel agrupats com un sol enllaç lògic',
      es: 'Cables en paralelo agrupados como un solo enlace lógico',
      en: 'Parallel cables bundled as one logical link',
    },
  },
  {
    ca: "taula d'encaminament",
    es: 'tabla de encaminamiento',
    en: 'forwarding table',
    meaning: {
      ca: 'Prefixos i salts següents',
      es: 'Prefijos y siguientes saltos',
      en: 'Prefixes and next hops',
    },
  },
  {
    ca: "passarel·la, porta d'enllaç",
    es: 'puerta de enlace',
    en: 'gateway',
    meaning: {
      ca: 'Encaminador de sortida de la subxarxa',
      es: 'Encaminador de salida de la subred',
      en: 'Router leading out of the subnet',
    },
  },
  {
    ca: 'trama, paquet, segment',
    es: 'trama, paquete, segmento',
    en: 'frame, packet, segment',
    meaning: {
      ca: 'Unitats de protocol a les capes 2, 3 i 4',
      es: 'Unidades de protocolo en las capas 2, 3 y 4',
      en: 'Protocol units at layers 2, 3, and 4',
    },
  },
]

function formulaEq(eq: string | Localized, locale: Locale): string {
  return typeof eq === 'string' ? eq : eq[locale]
}

export function ReferencePage() {
  const { locale, t } = useLocale()
  const title = t('Referència', 'Referencia', 'Reference')
  useTitle(title)
  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-10 sm:px-6 sm:pt-12">
      <h1 className="text-[2.6rem] sm:text-[3.6rem]">{title}</h1>
      <section className="mt-10">
        <h2 className="text-[1.9rem]">
          {t('Fórmules', 'Fórmulas', 'Formulas')}
        </h2>
        <div className="mt-5 grid gap-x-12 gap-y-9 md:grid-cols-2">
          {FORMULAS.map((group) => (
            <section key={group.path} className="min-w-0">
              <h3 className="text-[1.35rem]">{group.title[locale]}</h3>
              <dl className="mt-2">
                {group.items.map((item) => (
                  <div key={item.name.en} className="border-t border-line py-2">
                    <dt className="text-[1rem] text-soft">
                      {item.name[locale]}
                    </dt>
                    <dd>
                      <Eq>{formulaEq(item.eq, locale)}</Eq>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>
      <section className="mt-14 space-y-9">
        <h2 className="text-[1.9rem]">
          {t('Valors de referència', 'Valores de referencia', 'Numbers')}
        </h2>
        <Table
          caption={t(
            'Velocitats Wi-Fi, bits per símbol de 4 µs',
            'Velocidades Wi-Fi, bits por símbolo de 4 µs',
            'Wi-Fi rates, bits per 4 µs symbol',
          )}
          head={['Mbit/s', '6', '9', '12', '18', '24', '36', '48', '54']}
          rows={[['Bits', '24', '36', '48', '72', '96', '144', '192', '216']]}
        />
        <Table
          caption={t(
            'Mides de capçaleres i sobrecàrrega',
            'Tamaños de cabeceras y sobrecarga',
            'Header and overhead sizes',
          )}
          head={[t('Element', 'Elemento', 'Element'), 'Bytes']}
          rows={[
            [
              t(
                'Capçalera MAC Wi-Fi i FCS',
                'Cabecera MAC Wi-Fi y FCS',
                'Wi-Fi MAC header and FCS',
              ),
              '28',
            ],
            ['LLC/SNAP', '8'],
            [t('ACK o CTS', 'ACK o CTS', 'ACK or CTS'), '14'],
            ['RTS', '20'],
            [
              t(
                'Subcapçalera A-MSDU',
                'Subcabecera A-MSDU',
                'A-MSDU subheader',
              ),
              t(
                "14, més farciment fins a múltiple de 4 excepte l'últim",
                '14, más relleno hasta múltiplo de 4 salvo el último',
                '14, then pad to 4 except the last',
              ),
            ],
            [
              t(
                'Capçalera Ethernet i FCS',
                'Cabecera Ethernet y FCS',
                'Ethernet header and FCS',
              ),
              '18',
            ],
            [
              t(
                'Preàmbul Ethernet i separació entre trames',
                'Preámbulo Ethernet y separación entre tramas',
                'Ethernet preamble and gap',
              ),
              '20',
            ],
            [
              t(
                'Capçaleres IPv4, IPv6, UDP, TCP',
                'Cabeceras IPv4, IPv6, UDP, TCP',
                'IPv4, IPv6, UDP, TCP headers',
              ),
              '20, 40, 8, 20',
            ],
          ]}
        />
        <Table
          caption="SDH"
          head={[
            t('Contenidor', 'Contenedor', 'Container'),
            'Mbit/s',
            t('Per TUG-2', 'Por TUG-2', 'Per TUG-2'),
            t('Per STM-1', 'Por STM-1', 'Per STM-1'),
          ]}
          rows={[
            ['VC-11', '1.544', '4', '84'],
            ['VC-12', '2.048', '3', '63'],
            ['VC-2', '6.312', '1', '21'],
            [
              'VC-3',
              t('34.368 o 44.736', '34.368 o 44.736', '34.368 or 44.736'),
              t('7 TUG-2 cadascun', '7 TUG-2 cada uno', '7 TUG-2 each'),
              '3',
            ],
            ['VC-4', '139.264', '', '1'],
          ]}
        />
      </section>
      <section className="mt-14">
        <h2 className="mb-4 text-[1.9rem]">
          {t(
            'Vocabulari trilingüe',
            'Vocabulario trilingüe',
            'Exam vocabulary',
          )}
        </h2>
        <Table
          caption={t(
            'Vocabulari en català, castellà i anglès',
            'Vocabulario en catalán, castellano e inglés',
            'Catalan, Spanish, and English exam vocabulary',
          )}
          hideCaption
          head={[
            t('Català', 'Catalán', 'Catalan'),
            t('Castellà', 'Castellano', 'Spanish'),
            t('Anglès', 'Inglés', 'English'),
            t('Significat', 'Significado', 'Meaning'),
          ]}
          rows={GLOSSARY.map((row) => [
            row.ca,
            row.es,
            row.en,
            row.meaning[locale],
          ])}
        />
      </section>
    </div>
  )
}
