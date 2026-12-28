import type { Locale } from '@/lib/locale-context.ts'

export interface Unit {
  readonly n: number
  readonly path: string
  readonly short: string
  readonly title: string
  readonly question: string
  readonly topics: string
  /** Marks out of 100 collected by this topic in ten past papers. */
  readonly marks: number
}

interface RawUnit {
  readonly n: number
  readonly path: string
  readonly marks: number
  readonly copy: Readonly<
    Record<
      Locale,
      {
        readonly short: string
        readonly title: string
        readonly question: string
        readonly topics: string
      }
    >
  >
}

/** Ordered by how much of the final each topic is worth. */
const RAW_UNITS: ReadonlyArray<RawUnit> = [
  {
    n: 1,
    path: '/policing',
    marks: 22,
    copy: {
      ca: {
        short: 'Policia',
        title: 'Contractes de trànsit i policia',
        question: 'Aquest paquet ha arribat massa aviat?',
        topics:
          'Velocitat de pic i mitjana, galleda foradada, finestra saltant, galleda de fitxes',
      },
      es: {
        short: 'Policía',
        title: 'Contratos de tráfico y policía',
        question: '¿Ha llegado este paquete demasiado pronto?',
        topics:
          'Velocidad de pico y media, cubeta con fuga, ventana saltante, cubeta de fichas',
      },
      en: {
        short: 'Policing',
        title: 'Traffic contracts and policing',
        question: 'Did this packet arrive too early?',
        topics:
          'Peak and mean rate, leaky bucket, jumping window, token bucket',
      },
    },
  },
  {
    n: 2,
    path: '/access',
    marks: 19,
    copy: {
      ca: {
        short: 'Accés',
        title: "Xarxes d'accés",
        question: 'Quantes llars caben en una fibra?',
        topics: 'Coure, cable, balanç òptic, ranures GEM, accés majorista',
      },
      es: {
        short: 'Acceso',
        title: 'Redes de acceso',
        question: '¿Cuántos hogares caben en una fibra?',
        topics: 'Cobre, cable, balance óptico, ranuras GEM, acceso mayorista',
      },
      en: {
        short: 'Access',
        title: 'Access networks',
        question: 'How many homes fit on one fibre?',
        topics: 'Copper, cable, optical budget, GEM slots, wholesale access',
      },
    },
  },
  {
    n: 3,
    path: '/airtime',
    marks: 18,
    copy: {
      ca: {
        short: "Temps d'aire",
        title: "Temps d'aire en Wi-Fi",
        question: 'On van a parar els 54 Mbit/s?',
        topics:
          'Intercanvis de trames, cel·les mixtes, RTS/CTS, TXOP, agregació, DCF',
      },
      es: {
        short: 'Tiempo aire',
        title: 'Tiempo en el aire en Wi-Fi',
        question: '¿Adónde van los 54 Mbit/s?',
        topics:
          'Intercambios de tramas, celdas mixtas, RTS/CTS, TXOP, agregación, DCF',
      },
      en: {
        short: 'Air time',
        title: 'Wi-Fi air time',
        question: 'Where does 54 Mbit/s go?',
        topics: 'Frame exchanges, mixed cells, RTS/CTS, TXOP, aggregation, DCF',
      },
    },
  },
  {
    n: 4,
    path: '/rings',
    marks: 14,
    copy: {
      ca: {
        short: 'Anells',
        title: 'Repartiment just i anells',
        question: "Com canvien els cabals després d'un tall?",
        topics: 'Equitat max-min, pesos, anells dobles, protecció per loopback',
      },
      es: {
        short: 'Anillos',
        title: 'Reparto justo y anillos',
        question: '¿Cómo cambian los caudales tras un corte?',
        topics:
          'Equidad max-min, pesos, anillos dobles, protección por loopback',
      },
      en: {
        short: 'Rings',
        title: 'Fair shares and rings',
        question: 'How do rates shift after a cut?',
        topics: 'Max-min fairness, weights, dual rings, loopback protection',
      },
    },
  },
  {
    n: 5,
    path: '/sdh',
    marks: 13,
    copy: {
      ca: {
        short: 'SDH',
        title: 'Dimensionament SDH',
        question: 'Quants circuits caben en un STM-1?',
        topics: 'Contenidors virtuals, TUG-2, STM-N, ocupació',
      },
      es: {
        short: 'SDH',
        title: 'Dimensionado SDH',
        question: '¿Cuántos circuitos caben en un STM-1?',
        topics: 'Contenedores virtuales, TUG-2, STM-N, ocupación',
      },
      en: {
        short: 'SDH',
        title: 'SDH dimensioning',
        question: 'How many circuits fit in one STM-1?',
        topics: 'Virtual containers, TUG-2, STM-N, utilisation',
      },
    },
  },
  {
    n: 6,
    path: '/contention',
    marks: 8,
    copy: {
      ca: {
        short: 'Contenció',
        title: 'Contenció i equitat en Wi-Fi',
        question: 'Què passa quan cinquanta estacions competeixen?',
        topics: 'Cabal en saturació, terminals ocults, índex de Jain, adreces',
      },
      es: {
        short: 'Contención',
        title: 'Contención y equidad en Wi-Fi',
        question: '¿Qué pasa cuando cincuenta estaciones compiten?',
        topics:
          'Caudal en saturación, terminales ocultos, índice de Jain, direcciones',
      },
      en: {
        short: 'Contention',
        title: 'Contention and fairness in Wi-Fi',
        question: 'What happens when fifty stations contend?',
        topics: 'Saturation throughput, hidden stations, Jain index, addresses',
      },
    },
  },
  {
    n: 7,
    path: '/ethernet',
    marks: 6,
    copy: {
      ca: {
        short: 'Ethernet',
        title: 'Ethernet i commutació',
        question: 'Com aprenen adreces els commutadors i poden bucles?',
        topics:
          "Aprenentatge d'adreces, ARP, arbre generador (STP), VLAN, LACP, PoE",
      },
      es: {
        short: 'Ethernet',
        title: 'Ethernet y conmutación',
        question: '¿Cómo aprenden direcciones los conmutadores y podan bucles?',
        topics:
          'Aprendizaje de direcciones, ARP, árbol generador (STP), VLAN, LACP, PoE',
      },
      en: {
        short: 'Ethernet',
        title: 'Ethernet and switching',
        question: 'How do switches learn and prune loops?',
        topics: 'Address learning, ARP, spanning tree, VLAN, LACP, PoE',
      },
    },
  },
  {
    n: 8,
    path: '/ip',
    marks: 0,
    copy: {
      ca: {
        short: 'IP',
        title: 'Adreçament i encaminament IP',
        question: 'Quina entrada de la taula encaixa?',
        topics: 'Subxarxes, encaminament, NAT, DHCP, DNS, IPv6',
      },
      es: {
        short: 'IP',
        title: 'Direccionamiento y encaminamiento IP',
        question: '¿Qué entrada de la tabla coincide?',
        topics: 'Subredes, encaminamiento, NAT, DHCP, DNS, IPv6',
      },
      en: {
        short: 'IP',
        title: 'IP addressing and routing',
        question: 'Which route entry matches?',
        topics: 'Subnets, forwarding, NAT, DHCP, DNS, IPv6',
      },
    },
  },
  {
    n: 9,
    path: '/transport',
    marks: 0,
    copy: {
      ca: {
        short: 'Transport',
        title: 'UDP i TCP',
        question: 'Quantes dades poden restar en vol?',
        topics:
          'Finestra lliscant, ACK acumulatius, control de flux i de congestió',
      },
      es: {
        short: 'Transporte',
        title: 'UDP y TCP',
        question: '¿Cuántos datos pueden quedar en vuelo?',
        topics:
          'Ventana deslizante, ACK acumulativos, control de flujo y congestión',
      },
      en: {
        short: 'Transport',
        title: 'UDP and TCP',
        question: 'How much data can stay in flight?',
        topics: 'Sliding window, cumulative ACKs, flow and congestion control',
      },
    },
  },
]

export function unitsFor(locale: Locale): ReadonlyArray<Unit> {
  return RAW_UNITS.map((u) => ({
    n: u.n,
    path: u.path,
    marks: u.marks,
    ...u.copy[locale],
  }))
}

export const UNITS: ReadonlyArray<Unit> = unitsFor('ca')
