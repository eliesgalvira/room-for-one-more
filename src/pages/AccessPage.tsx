import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { gemPlan, receivedDbm, shannonGbps } from '@/domain/access.ts'
import {
  BudgetFigure,
  GemFigure,
  OwnerFigure,
  RangingFigure,
  ToneFigure,
} from '@/figures/access.tsx'
import { tn } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

const RX = receivedDbm({
  txDbm: 2,
  km: 8,
  dbPerKm: 0.35,
  ways: 32,
  extraDb: 1.5,
})
const SNR = RX + 32
const TOTAL = shannonGbps(80, SNR)
const PLAN = gemPlan(38400, 128, 75)

export function AccessPage() {
  const { t } = useLocale()
  return (
    <Lesson
      path="/access"
      lead={t(
        "Els darrers quilòmetres fins a cada llar són la part més costosa de qualsevol xarxa. Les tecnologies d'accés difereixen en com aprofiten el cablejat existent i quanta part d'aquesta infraestructura comparteixen.",
        'Los últimos kilómetros hasta cada hogar son la parte más costosa de cualquier red. Las tecnologías de acceso difieren en cómo aprovechan el cableado existente y cuánta parte de esa infraestructura comparten.',
        'The last few kilometres to each home are the costliest part of any network. Access technologies differ in how they use existing cables and how much of that infrastructure they share.',
      )}
      sections={[
        {
          id: 'copper',
          title: t('Coure i cable', 'Cobre y cable', 'Copper and cable'),
          body: (
            <>
              <P>
                {t(
                  "Un parell telefònic es va construir per a 4 kHz de veu. L'ADSL utilitza les freqüències superiors, dividides en tons de 4.3125 kHz d'amplada. Cada to transporta entre 0 i 15 bits per símbol segons la seva relació senyal-soroll, a 4000 símbols de dades per segon. Cada bit addicional carregat en un to afegeix, per tant, 4000 bit/s (4 kbit/s).",
                  'Un par telefónico se construyó para 4 kHz de voz. ADSL utiliza las frecuencias superiores, divididas en tonos de 4.3125 kHz de ancho. Cada tono transporta entre 0 y 15 bits por símbolo según su relación señal-ruido, a 4000 símbolos de datos por segundo. Cada bit adicional cargado en un tono añade, por tanto, 4000 bit/s (4 kbit/s).',
                  'A telephone pair was built for 4 kHz of voice. ADSL uses the frequencies above that, divided into tones 4.3125 kHz wide. Each tone carries between 0 and 15 bits per symbol depending on its signal-to-noise ratio, at 4000 data symbols per second. Every additional bit loaded onto one tone therefore adds 4000 bit/s (4 kbit/s).',
                )}
              </P>
              <Eq>
                {t(
                  tex`R = 4000 \cdot \sum_{\text{tons}} b_i`,
                  tex`R = 4000 \cdot \sum_{\text{tonos}} b_i`,
                  tex`R = 4000 \cdot \sum_{\text{tones}} b_i`,
                )}
              </Eq>
              <ToneFigure />
              <P>
                {t(
                  "L'atenuació en el coure augmenta tant amb la freqüència com amb la longitud del bucle. Duplicar l'espectre en ADSL2+ (d'1.1 a 2.2 MHz) triplica el cabal de pic a prop de la central, però a diversos quilòmetres no aporta res perquè aquests tons alts cauen per sota del nivell de soroll. VDSL2 i G.fast arriben a desenes o centenars de megahertz, de manera que requereixen portar fibra primer fins a l'armari de carrer o l'edifici.",
                  'La atenuación en el cobre aumenta tanto con la frecuencia como con la longitud del bucle. Duplicar el espectro en ADSL2+ (de 1.1 a 2.2 MHz) triplica el caudal de pico cerca de la central, pero a varios kilómetros no aporta nada porque esos tonos altos caen por debajo del suelo de ruido. VDSL2 y G.fast llegan a decenas o cientos de megahercios, por lo que requieren llevar fibra primero hasta el armario de calle o el edificio.',
                  'Attenuation in copper increases with both frequency and loop length. Doubling the spectrum in ADSL2+ (from 1.1 to 2.2 MHz) triples peak throughput close to the exchange, while adding nothing several kilometres out because those high tones fade below the noise floor. VDSL2 and G.fast push to tens or hundreds of megahertz, so they require fibre running to the street cabinet or building first.',
                )}
              </P>
              <Table
                caption={t(
                  'Tecnologies de coure i cable',
                  'Tecnologías de cobre y cable',
                  'Copper and cable technologies',
                )}
                head={[
                  t('Tecnologia', 'Tecnología', 'Technology'),
                  t('Banda', 'Banda', 'Band'),
                  t('Pic descendent', 'Pico descendente', 'Peak downstream'),
                  t('Desplegament', 'Despliegue', 'Deployment'),
                ]}
                rows={[
                  [
                    'ADSL',
                    '1.1 MHz',
                    '8 Mbit/s',
                    t(
                      'Des de la central, fins a 5 km',
                      'Desde la central, hasta 5 km',
                      'From exchange, up to 5 km',
                    ),
                  ],
                  [
                    'ADSL2+',
                    '2.2 MHz',
                    '24 Mbit/s',
                    t(
                      'Des de la central, menys de 2 km',
                      'Desde la central, menos de 2 km',
                      'From exchange, under 2 km',
                    ),
                  ],
                  [
                    'VDSL2',
                    '30 MHz',
                    t(
                      '200 Mbit/s combinats',
                      '200 Mbit/s combinados',
                      '200 Mbit/s combined',
                    ),
                    t(
                      'Armari de carrer, centenars de metres',
                      'Armario de calle, cientos de metros',
                      'Street cabinet, hundreds of metres',
                    ),
                  ],
                  [
                    'G.fast',
                    t('106 o 212 MHz', '106 o 212 MHz', '106 or 212 MHz'),
                    t(
                      '1 Gbit/s combinat',
                      '1 Gbit/s combinado',
                      '1 Gbit/s combined',
                    ),
                    t(
                      'Edifici, menys de 250 m',
                      'Edificio, menos de 250 m',
                      'Building, under 250 m',
                    ),
                  ],
                  [
                    'DOCSIS 3.0',
                    t('108 a 1002 MHz', '108 a 1002 MHz', '108 to 1002 MHz'),
                    t(
                      "Prop d'1 Gbit/s, compartit",
                      'Cerca de 1 Gbit/s, compartido',
                      'About 1 Gbit/s, shared',
                    ),
                    t(
                      'Arbre coaxial de barri',
                      'Árbol coaxial de barrio',
                      'Coaxial neighbourhood tree',
                    ),
                  ],
                  [
                    'DOCSIS 3.1',
                    t('fins a 1.2 GHz', 'hasta 1.2 GHz', 'up to 1.2 GHz'),
                    t(
                      '10 Gbit/s, compartits',
                      '10 Gbit/s, compartidos',
                      '10 Gbit/s, shared',
                    ),
                    t(
                      'Arbre coaxial, 1 Gbit/s ascendent',
                      'Árbol coaxial, 1 Gbit/s ascendente',
                      'Coaxial tree, 1 Gbit/s upstream',
                    ),
                  ],
                  [
                    'DOCSIS 4.0',
                    t('fins a 1.8 GHz', 'hasta 1.8 GHz', 'up to 1.8 GHz'),
                    t(
                      '10 Gbit/s, compartits',
                      '10 Gbit/s, compartidos',
                      '10 Gbit/s, shared',
                    ),
                    t(
                      'Arbre coaxial, 6 Gbit/s ascendent',
                      'Árbol coaxial, 6 Gbit/s ascendente',
                      'Coaxial tree, 6 Gbit/s upstream',
                    ),
                  ],
                ]}
              />
              <P>
                {t(
                  "En les xarxes de cable híbrid fibra-coaxial (HFC), tot un barri comparteix un únic arbre coaxial. Els canals en sentit ascendent se situen a les freqüències més baixes, on se suma el soroll d'ingrés procedent de totes les llars connectades.",
                  'En las redes de cable híbrido fibra-coaxial (HFC), todo un barrio comparte un único árbol coaxial. Los canales en sentido ascendente se sitúan en las frecuencias más bajas, donde se suma el ruido de ingreso procedente de todos los hogares conectados.',
                  'In hybrid fibre-coax (HFC) cable networks, an entire neighbourhood shares one coaxial tree. Upstream channels sit at the lowest frequencies, where ingress noise from every connected home adds together.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'pon',
          title: t(
            'Xarxes òptiques passives',
            'Redes ópticas pasivas',
            'Passive optical networks',
          ),
          sub: [
            {
              id: 'worked-budget',
              title: t(
                "Balanç òptic d'extrem a extrem",
                'Balance óptico de extremo a extremo',
                'Optical budget end to end',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  tex`Una fibra troncal surt de la central (OLT), un divisor òptic (splitter) passiu reparteix la llum sense alimentació elèctrica, i les fibres d'escomesa arriben a cada llar (ONT). La divisió domina el balanç de potència òptica: repartir la llum entre $N$ sortides costa $10\log_{10}N$ dB, aproximadament 3 dB cada vegada que $N$ es duplica.`,
                  tex`Una fibra troncal sale de la central (OLT), un divisor óptico (splitter) pasivo reparte la luz sin alimentación eléctrica, y las fibras de acometida llegan a cada hogar (ONT). La división domina el balance de potencia óptica: repartir la luz entre $N$ salidas cuesta $10\log_{10}N$ dB, aproximadamente 3 dB cada vez que $N$ se duplica.`,
                  tex`One feeder fibre leaves the exchange (OLT), a passive optical splitter divides the light with zero power supply, and drop fibres reach each home (ONT). Splitting dominates the power budget: dividing light across $N$ outputs costs $10\log_{10}N$ dB, roughly 3 dB every time $N$ doubles.`,
                )}
              </P>
              <Eq>
                {t(
                  tex`P_{rx} = P_{tx} - 10\log_{10}N - \alpha d - L_{\text{unions}} \qquad C = B\log_2\!\left(1 + 10^{\text{SNR}/10}\right)`,
                  tex`P_{rx} = P_{tx} - 10\log_{10}N - \alpha d - L_{\text{uniones}} \qquad C = B\log_2\!\left(1 + 10^{\text{SNR}/10}\right)`,
                  tex`P_{rx} = P_{tx} - 10\log_{10}N - \alpha d - L_{\text{joints}} \qquad C = B\log_2\!\left(1 + 10^{\text{SNR}/10}\right)`,
                )}
              </Eq>
              <Predict
                question={t(
                  'Una GPON passa de 32 a 64 llars. Quin efecte redueix més la capacitat de cada llar?',
                  'Una GPON pasa de 32 a 64 hogares. ¿Qué efecto reduce más la capacidad de cada hogar?',
                  "A GPON doubles from 32 to 64 homes. Which effect reduces each home's capacity more?",
                )}
                options={[
                  t(
                    'Els 3 dB addicionals de pèrdua per divisió',
                    'Los 3 dB adicionales de pérdida por división',
                    'The extra 3 dB of splitting loss',
                  ),
                  t(
                    "Compartir la longitud d'ona entre el doble de llars",
                    'Compartir la longitud de onda entre el doble de hogares',
                    'Sharing the wavelength with twice as many homes',
                  ),
                  t(
                    'Tots dos redueixen la capacitat pel mateix factor',
                    'Ambos reducen la capacidad por el mismo factor',
                    'Both reduce capacity by the same factor',
                  ),
                ]}
                answer={1}
                why={t(
                  "Amb una SNR alta, perdre 3 dB resta aproximadament 1 bit/s per Hz d'entre 6 i 8. Compartir la longitud d'ona entre el doble de llars redueix a la meitat la fracció de cada llar.",
                  'Con una SNR alta, perder 3 dB resta aproximadamente 1 bit/s por Hz de entre 6 y 8. Compartir la longitud de onda entre el doble de hogares reduce a la mitad la parte de cada hogar.',
                  "At high SNR, losing 3 dB removes roughly 1 bit/s per Hz out of 6 to 8. Sharing the wavelength among twice as many homes cuts each home's share in half.",
                )}
              />
              <BudgetFigure />
              <Table
                caption={t(
                  "Arquitectures d'accés òptic",
                  'Arquitecturas de acceso óptico',
                  'Optical access architectures',
                )}
                head={['', 'GPON', 'WPON', 'WRPON']}
                rows={[
                  [
                    t("Longituds d'ona", 'Longitudes de onda', 'Wavelengths'),
                    t(
                      '1 desc., 1 asc. (compartides)',
                      '1 desc., 1 asc. (compartidas)',
                      '1 down, 1 up (shared)',
                    ),
                    t(
                      '1 per llar i sentit',
                      '1 por hogar y sentido',
                      '1 per home per direction',
                    ),
                    t(
                      '1 per llar i sentit',
                      '1 por hogar y sentido',
                      '1 per home per direction',
                    ),
                  ],
                  [
                    t(
                      'Dispositiu al carrer',
                      'Dispositivo en calle',
                      'Street device',
                    ),
                    t(
                      'Divisor de potència',
                      'Divisor de potencia',
                      'Power splitter',
                    ),
                    t(
                      'Divisor de potència',
                      'Divisor de potencia',
                      'Power splitter',
                    ),
                    t(
                      "Encaminador de longitud d'ona (AWG)",
                      'Encaminador de longitud de onda (AWG)',
                      'Wavelength router (AWG)',
                    ),
                  ],
                  [
                    t(
                      'Pèrdua per divisió',
                      'Pérdida por división',
                      'Splitting loss',
                    ),
                    '$10\\log_{10}N$',
                    '$10\\log_{10}N$',
                    t('Cap', 'Ninguna', 'None'),
                  ],
                  [
                    t('Taxa per llar', 'Tasa por hogar', 'Rate per home'),
                    '$C/N$',
                    '$C$',
                    t(
                      '$C$ (SNR més alta)',
                      '$C$ (SNR más alta)',
                      '$C$ (higher SNR)',
                    ),
                  ],
                  [
                    t('Límit principal', 'Límite principal', 'Main limit'),
                    t(
                      'Compartició en el temps',
                      'Compartición en el tiempo',
                      'Time sharing',
                    ),
                    t(
                      "Longituds d'ona per fibra",
                      'Longitudes de onda por fibra',
                      'Wavelengths per fibre',
                    ),
                    t(
                      "Longituds d'ona per fibra",
                      'Longitudes de onda por fibra',
                      'Wavelengths per fibre',
                    ),
                  ],
                ]}
              />
              <Worked
                id="worked-budget"
                title={t(
                  "Balanç òptic d'extrem a extrem",
                  'Balance óptico de extremo a extremo',
                  'Optical budget end to end',
                )}
                problem={t(
                  '32 llars es troben a 8 km de la central. La potència del làser és de 2 dBm, la pèrdua de la fibra és de 0.35 dB/km, els entroncaments i connectors perden 1.5 dB i el soroll del receptor és de −32 dBm en 80 GHz. Calcula la taxa màxima de Shannon per llar en una GPON.',
                  '32 hogares se encuentran a 8 km de la central. La potencia del láser es de 2 dBm, la pérdida de la fibra es de 0.35 dB/km, los empalmes y conectores pierden 1.5 dB y el ruido del receptor es de −32 dBm en 80 GHz. Calcula la tasa máxima de Shannon por hogar en una GPON.',
                  '32 homes sit 8 km from the exchange. Laser power is 2 dBm, fibre loss is 0.35 dB/km, joints lose 1.5 dB, and receiver noise is −32 dBm over 80 GHz. Find the maximum Shannon rate per home in a GPON.',
                )}
                steps={[
                  {
                    do: t(
                      'Resta les pèrdues de divisió, fibra i unions a la potència del làser.',
                      'Resta las pérdidas de división, fibra y uniones a la potencia del láser.',
                      'Subtract splitting, fibre, and joint losses from the laser power.',
                    ),
                    eq: tex`P_{rx} = 2 - 10\log_{10}32 - 8\cdot 0.35 - 1.5 = ${tn(RX)}\text{ dBm}`,
                  },
                  {
                    do: t(
                      'Calcula la SNR en dB restant el nivell de soroll.',
                      'Calcula la SNR en dB restando el suelo de ruido.',
                      'Compute SNR in dB by subtracting the noise floor.',
                    ),
                    eq: tex`\text{SNR} = ${tn(RX)} - (-32) = ${tn(SNR)}\text{ dB}`,
                  },
                  {
                    do: t(
                      'Converteix la SNR a relació lineal i aplica la capacitat de Shannon.',
                      'Convierte la SNR a relación lineal y aplica la capacidad de Shannon.',
                      'Convert SNR to a linear ratio and apply Shannon capacity.',
                    ),
                    eq: tex`C = 80\log_2(1 + 10^{${tn(SNR / 10, 3)}}) = ${tn(TOTAL)}\text{ Gbit/s}`,
                  },
                  {
                    do: t(
                      "Divideix per 32 perquè totes les llars comparteixen una única longitud d'ona.",
                      'Divide por 32 porque todos los hogares comparten una única longitud de onda.',
                      'Divide by 32 because all homes share one wavelength.',
                    ),
                    eq: tex`${tn(TOTAL)}/32 = ${tn(TOTAL / 32)}\text{ Gbit/s}`,
                  },
                ]}
              />
              <P>
                {t(
                  "També es pot aïllar $N$ en el balanç per a una distància fixa $D$ i trobar la relació de divisió màxima. Un cop fixat $N$, situar l'splitter a una distància $d$ de la central requereix una fibra troncal compartida de longitud $d$ més $N$ fibres d'escomesa individuals de longitud $D - d$:",
                  'También se puede despejar $N$ en el balance para una distancia fija $D$ y hallar la relación de división máxima. Una vez fijado $N$, situar el splitter a una distancia $d$ de la central requiere una fibra troncal compartida de longitud $d$ más $N$ fibras de acometida individuales de longitud $D - d$:',
                  'You can also solve the budget for $N$ at a fixed distance $D$ to find the maximum split ratio. Once $N$ is fixed, placing the splitter at distance $d$ from the exchange requires one shared feeder of length $d$ plus $N$ individual drops of length $D - d$:',
                )}
              </P>
              <Eq>{tex`F = d + N\,(D - d)`}</Eq>
              <P>
                {t(
                  "Col·locar l'splitter a prop de les llars redueix la longitud de cable gairebé per un factor $N$, i per això els splitters s'instal·len en armaris de carrer a prop dels abonats.",
                  'Colocar el splitter cerca de los hogares reduce la longitud de cable casi en un factor $N$, por lo que los splitters se instalan en armarios de calle cerca de los abonados.',
                  'Putting the splitter close to the homes cuts cable length by nearly a factor of $N$, which is why splitters sit in street cabinets near subscribers.',
                )}
              </P>
              <P>
                {t(
                  'Quan un modulador utilitza $M$ símbols diferents, cada símbol codifica $\\log_2 M$ bits. Transmetre a una taxa de bit $R$ requereix, per tant, $R / \\log_2 M$ canvis de símbol per segon, anomenats **velocitat de símbol** (en bauds).',
                  'Cuando un modulador utiliza $M$ símbolos distintos, cada símbolo codifica $\\log_2 M$ bits. Transmitir a una tasa de bit $R$ requiere, por tanto, $R / \\log_2 M$ cambios de símbolo por segundo, denominados **velocidad de símbolo** (en baudios).',
                  'When a modulator uses $M$ distinct symbols, each symbol encodes $\\log_2 M$ bits. Transmitting at bit rate $R$ therefore requires $R / \\log_2 M$ symbol changes per second, called the **symbol rate** (in baud).',
                )}
              </P>
              <P>
                {t(
                  tex`En WDM, una banda òptica donada en longituds d'ona $[\lambda_{\min}, \lambda_{\max}]$ té una amplada de banda en hertz igual a la diferència de les seves freqüències extremes:`,
                  tex`En WDM, una banda óptica dada en longitudes de onda $[\lambda_{\min}, \lambda_{\max}]$ tiene un ancho de banda en hercios igual a la diferencia de sus frecuencias extremas:`,
                  tex`In WDM, an optical band given in wavelengths $[\lambda_{\min}, \lambda_{\max}]$ has bandwidth in hertz equal to the difference of its boundary frequencies:`,
                )}
              </P>
              <Eq>
                {tex`B_{\text{total}} = \frac{c}{\lambda_{\min}} - \frac{c}{\lambda_{\max}}`}
              </Eq>
            </>
          ),
        },
        {
          id: 'gem',
          title: t(
            'Compartició temporal amb GEM',
            'Compartición temporal con GEM',
            'GEM time sharing',
          ),
          sub: [
            {
              id: 'worked-gem',
              title: t(
                'Ports OLT per a 200 llars',
                'Puertos OLT para 200 hogares',
                'OLT ports for 200 homes',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  "En sentit descendent, l'OLT difon una trama de 125 µs (8000 trames per segon) que arriba a totes les llars. La seva càrrega útil es divideix en fragments GEM iguals etiquetats amb l'identificador del destinatari. Cada ONT conserva només els seus fragments, i el trànsit descendent viatja xifrat perquè els veïns no puguin llegir les trames dels altres.",
                  'En sentido descendente, el OLT difunde una trama de 125 µs (8000 tramas por segundo) que llega a todos los hogares. Su carga útil se divide en fragmentos GEM iguales etiquetados con el identificador del destinatario. Cada ONT conserva solo sus fragmentos, y el tráfico descendente viaja cifrado para que los vecinos no puedan leer las tramas ajenas.',
                  "Downstream, the OLT broadcasts one 125 µs frame (8000 frames per second) that reaches every home. Its payload is divided into equal GEM fragments tagged with their owner's ID. Each ONT keeps only its own fragments, and downstream traffic is encrypted so neighbours cannot read each other's frames.",
                )}
              </P>
              <P>
                {t(
                  "El dimensionament segueix tres arrodoniments enters per ordre: calcula la taxa d'un fragment, arrodoneix **per excés** per obtenir fragments sencers per llar, arrodoneix **per defecte** per obtenir llars senceres per port OLT, i arrodoneix **per excés** per obtenir el nombre de ports OLT.",
                  'El dimensionado sigue tres redondeos enteros en orden: calcula la tasa de un fragmento, redondea **por exceso** para obtener fragmentos enteros por hogar, redondea **por defecto** para obtener hogares enteros por puerto OLT, y redondea **por exceso** para obtener el número de puertos OLT.',
                  "Dimensioning follows three integer roundings in order: compute one fragment's rate, round **up** to get whole fragments per home, round **down** to get whole homes per OLT port, and round **up** to get the number of OLT ports.",
                )}
              </P>
              <GemFigure />
              <Worked
                id="worked-gem"
                title={t(
                  'Ports OLT per a 200 llars',
                  'Puertos OLT para 200 hogares',
                  'OLT ports for 200 homes',
                )}
                problem={t(
                  'Una trama de 125 µs transporta 38 400 bytes de càrrega útil en 128 fragments GEM. Cadascuna de les 200 llars contracta 75 Mbit/s. Quants ports OLT calen?',
                  'Una trama de 125 µs transporta 38 400 bytes de carga útil en 128 fragmentos GEM. Cada uno de los 200 hogares contrata 75 Mbit/s. ¿Cuántos puertos OLT se necesitan?',
                  'A 125 µs frame carries 38 400 payload bytes in 128 GEM fragments. Each of 200 homes contracts 75 Mbit/s. How many OLT ports are required?',
                )}
                steps={[
                  {
                    do: t(
                      "Calcula la taxa de bit d'un fragment GEM.",
                      'Calcula la tasa de bit de un fragmento GEM.',
                      'Compute the bit rate of one GEM fragment.',
                    ),
                    eq: tex`\frac{38\,400\cdot 8}{125\ \mu\text{s}\cdot 128} = ${tn(PLAN.granularityMbps)}\text{ Mbit/s}`,
                  },
                  {
                    do: t(
                      'Fragments per llar (arrodoneix per excés).',
                      'Fragmentos por hogar (redondea por exceso).',
                      'Fragments per home (round up).',
                    ),
                    eq: tex`\lceil 75/${tn(PLAN.granularityMbps)}\rceil = ${String(PLAN.gemPerUser)}`,
                  },
                  {
                    do: t(
                      'Llars per port OLT (arrodoneix per defecte).',
                      'Hogares por puerto OLT (redondea por defecto).',
                      'Homes per OLT port (round down).',
                    ),
                    eq: tex`\lfloor 128/${String(PLAN.gemPerUser)}\rfloor = ${String(PLAN.users)}`,
                  },
                  {
                    do: t(
                      'Ports OLT necessaris (arrodoneix per excés).',
                      'Puertos OLT necesarios (redondea por exceso).',
                      'Required OLT ports (round up).',
                    ),
                    eq: tex`\lceil 200/${String(PLAN.users)}\rceil = ${String(Math.ceil(200 / PLAN.users))}`,
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'upstream',
          title: t(
            'TDMA ascendent i ranging',
            'TDMA ascendente y ranging',
            'Upstream TDMA and ranging',
          ),
          body: (
            <>
              <P>
                {t(
                  "En sentit ascendent, totes les ONT transmeten a la mateixa longitud d'ona cap a un únic receptor OLT, de manera que les seves ràfegues han d'arribar en ranures temporals separades (TDMA). Com que les llars són a distàncies diferents, la llum triga temps diferents a arribar. Durant el **ranging**, l'OLT mesura el retard d'anada i tornada de cada llar i assigna un retard d'igualació perquè totes les llars semblin igual de lluny.",
                  'En sentido ascendente, todas las ONT transmiten en la misma longitud de onda hacia un único receptor OLT, de modo que sus ráfagas deben llegar en ranuras temporales separadas (TDMA). Como los hogares están a distintas distancias, la luz tarda tiempos distintos en llegar. Durante el **ranging**, el OLT mide el retardo de ida y vuelta de cada hogar y asigna un retardo de igualación para que todos los hogares parezcan igual de lejos.',
                  "Upstream, all ONTs transmit on the same wavelength towards a single OLT receiver, so their bursts must arrive in separate time slots (TDMA). Because homes sit at different distances, light takes different times to arrive. During **ranging**, the OLT measures each home's round-trip delay and assigns an equalisation delay so every home appears equally distant.",
                )}
              </P>
              <RangingFigure />
              <P>
                {t(
                  "Les ranures fixes quedarien ocioses sempre que una llar estigués en silenci, així que l'OLT aplica **assignació dinàmica d'amplada de banda** (DBA). Les llars informen explícitament de la longitud de les seves cues o bé l'OLT detecta les llars inactives a partir de ranures buides i reassigna la capacitat sobre la marxa.",
                  'Las ranuras fijas quedarían ociosas siempre que un hogar estuviera en silencio, así que el OLT aplica **asignación dinámica de ancho de banda** (DBA). Los hogares informan explícitamente de la longitud de sus colas o el OLT detecta los hogares inactivos a partir de ranuras vacías y reasigna la capacidad sobre la marcha.',
                  'Fixed slots would sit idle whenever a home is quiet, so the OLT uses **dynamic bandwidth allocation** (DBA). Homes either report their queue lengths explicitly or the OLT infers idle homes from empty slots and reassigns capacity on the fly.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'operators',
          title: t(
            "Models d'accés majorista",
            'Modelos de acceso mayorista',
            'Wholesale access models',
          ),
          body: (
            <>
              <P>
                {t(
                  "Com que duplicar el bucle d'abonat és car, la regulació obliga l'operador dominant a llogar l'accés als competidors. Els models es diferencien pel punt on l'operador alternatiu rep el trànsit.",
                  'Como duplicar el bucle de abonado es caro, la regulación obliga al operador dominante a alquilar el acceso a los competidores. Los modelos se diferencian por el punto en que el operador alternativo recibe el tráfico.',
                  'Because duplicating the last mile is expensive, regulation requires the incumbent operator to rent access to competitors. The models differ in where the entrant takes over the traffic.',
                )}
              </P>
              <OwnerFigure />
              <P>
                {t(
                  "En una resposta d'examen, concreta tres dades: qui és propietari del bucle d'abonat, qui és propietari de l'equipament de central (DSLAM/OLT) i on es lliura el trànsit. L'adreça IP de l'abonat prové de qui gestiona el DHCP, habitualment l'operador comercial o la xarxa amfitriona en un acord d'operador virtual.",
                  'En una respuesta de examen, concreta tres datos: quién es propietario del bucle de abonado, quién es propietario del equipamiento de central (DSLAM/OLT) y dónde se entrega el tráfico. La dirección IP del abonado proviene de quien gestiona el DHCP, habitualmente el operador comercial o la red anfitriona en un acuerdo de operador virtual.',
                  "In an exam answer, specify three facts: who owns the subscriber line, who owns the exchange equipment (DSLAM/OLT), and where traffic is handed over. The subscriber's IP address comes from whoever runs DHCP, usually the retail operator or the host network under a virtual-operator agreement.",
                )}
              </P>
            </>
          ),
        },
        {
          id: 'choose',
          title: t(
            'Comparació de tecnologies',
            'Comparación de tecnologías',
            'Comparing technologies',
          ),
          body: (
            <>
              <Table
                caption={t(
                  "Tecnologies d'accés i taxes de canal compartit",
                  'Tecnologías de acceso y tasas de canal compartido',
                  'Access technologies and shared channel rates',
                )}
                head={[
                  t('Tecnologia', 'Tecnología', 'Technology'),
                  t(
                    'Taxa de canal o per llar',
                    'Tasa de canal o por hogar',
                    'Channel or per-home rate',
                  ),
                  t('Simetria', 'Simetría', 'Symmetry'),
                ]}
                rows={[
                  [
                    'ADSL',
                    '8 Mbit/s',
                    t(
                      'Sempre asimètrica',
                      'Siempre asimétrica',
                      'Always asymmetric',
                    ),
                  ],
                  [
                    'ADSL2+',
                    '24 Mbit/s',
                    t(
                      'Sempre asimètrica',
                      'Siempre asimétrica',
                      'Always asymmetric',
                    ),
                  ],
                  [
                    'VDSL2',
                    t(
                      '200 Mbit/s combinats',
                      '200 Mbit/s combinados',
                      '200 Mbit/s combined',
                    ),
                    t('Configurable', 'Configurable', 'Configurable'),
                  ],
                  [
                    'DOCSIS 3.0',
                    t(
                      'Fracció de ~1 Gbit/s',
                      'Fracción de ~1 Gbit/s',
                      'Share of ~1 Gbit/s',
                    ),
                    t(
                      'Configurable (habitualment asimètrica)',
                      'Configurable (habitualmente asimétrica)',
                      'Configurable (usually asymmetric)',
                    ),
                  ],
                  [
                    'GPON',
                    t(
                      'Fracció de 2.5 Gbit/s',
                      'Fracción de 2.5 Gbit/s',
                      'Share of 2.5 Gbit/s',
                    ),
                    t(
                      'Configurable mitjançant ranures ascendents',
                      'Configurable mediante ranuras ascendentes',
                      'Configurable via upstream slots',
                    ),
                  ],
                  [
                    'DOCSIS 4.0',
                    t(
                      'Fracció de 10 Gbit/s',
                      'Fracción de 10 Gbit/s',
                      'Share of 10 Gbit/s',
                    ),
                    t('Configurable', 'Configurable', 'Configurable'),
                  ],
                  [
                    'WPON',
                    t(
                      "Longitud d'ona completa",
                      'Longitud de onda completa',
                      'Full wavelength',
                    ),
                    t('Configurable', 'Configurable', 'Configurable'),
                  ],
                  [
                    'WRPON',
                    t(
                      "Longitud d'ona completa (SNR més alta)",
                      'Longitud de onda completa (SNR más alta)',
                      'Full wavelength (higher SNR)',
                    ),
                    t('Configurable', 'Configurable', 'Configurable'),
                  ],
                ]}
              />
              <P>
                {t(
                  "Com que DOCSIS i GPON comparteixen la capacitat entre abonats, l'ordenació exacta depèn de la relació de divisió que s'assumeixi. Indica sempre les teves hipòtesis i compara una llar contra una llar.",
                  'Como DOCSIS y GPON comparten la capacidad entre abonados, el orden exacto depende de la relación de división que se asuma. Indica siempre tus hipótesis y compara un hogar frente a un hogar.',
                  'Because DOCSIS and GPON share capacity across subscribers, the exact ranking depends on the split ratio you assume. Always state your assumptions and compare one home against one home.',
                )}
              </P>
              <P>
                {t(
                  "Tingues present una convenció de correcció d'examen sobre GPON respecte de DOCSIS 3.0. Per capacitat compartida del canal, GPON (2.5 Gbit/s) supera DOCSIS 3.0 (prop d'1 Gbit/s), tal com figura a la taula. Tanmateix, una pauta oficial d'examen anterior que ordena taxes de pic per usuari les situa en ordre invers: ADSL, ADSL2+, VDSL, **GPON, DOCSIS 3.0**, DOCSIS 4.0, WPON, WRPON. A l'examen, indica aquest ordre juntament amb les hipòtesis numèriques que el sostenen.",
                  'Ten presente una convención de corrección de examen sobre GPON frente a DOCSIS 3.0. Por capacidad compartida del canal, GPON (2.5 Gbit/s) supera a DOCSIS 3.0 (cerca de 1 Gbit/s), tal como figura en la tabla. Sin embargo, una pauta oficial de examen anterior que ordena tasas de pico por usuario las sitúa en orden inverso: ADSL, ADSL2+, VDSL, **GPON, DOCSIS 3.0**, DOCSIS 4.0, WPON, WRPON. En el examen, indica ese orden junto con las hipótesis numéricas que lo sustentan.',
                  'Note one exam-key convention for GPON versus DOCSIS 3.0. By shared channel capacity, GPON (2.5 Gbit/s) exceeds DOCSIS 3.0 (about 1 Gbit/s), as listed in the table. However, an official past-exam key ordering single-user peak rates places them in the reverse order: ADSL, ADSL2+, VDSL, **GPON, DOCSIS 3.0**, DOCSIS 4.0, WPON, WRPON. On an exam, state that order together with the numerical assumptions behind it.',
                )}
              </P>
              <List
                items={[
                  t(
                    "**Nucli històric amb coure existent i restriccions d'obra civil:** FTTC amb VDSL2 sobre el tram final de coure.",
                    '**Casco histórico con cobre existente y restricciones de obra civil:** FTTC con VDSL2 sobre el tramo final de cobre.',
                    '**Historic centre with existing copper and civil-works restrictions:** FTTC plus VDSL2 over the final copper stretch.',
                  ),
                  t(
                    "**Edificis residencials nous:** GPON amb una fibra troncal, un splitter al carrer i fibres d'escomesa individuals.",
                    '**Edificios residenciales nuevos:** GPON con una fibra troncal, un splitter en la calle y fibras de acometida individuales.',
                    '**New residential buildings:** GPON with one feeder fibre, a street splitter, and individual building drops.',
                  ),
                  t(
                    "**Empresa que requereix gigabits simètrics garantits:** fibra punt a punt dedicada o una longitud d'ona WDM dedicada.",
                    '**Empresa que requiere gigabits simétricos garantizados:** fibra punto a punto dedicada o una longitud de onda WDM dedicada.',
                    '**Enterprise requiring guaranteed symmetric gigabits:** dedicated point-to-point fibre or a dedicated WDM wavelength.',
                  ),
                  t(
                    '**Operador de televisió per cable amb planta coaxial existent:** actualitzar a DOCSIS 3.1/4.0 i acostar els nodes de fibra a les llars.',
                    '**Operador de televisión por cable con planta coaxial existente:** actualizar a DOCSIS 3.1/4.0 y acercar los nodos de fibra a los hogares.',
                    '**Cable TV operator with an existing coaxial plant:** upgrade to DOCSIS 3.1/4.0 and push fibre nodes closer to homes.',
                  ),
                ]}
              />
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
                  'GPON: 2.488 Gbit/s en sentit descendent a 1490 nm, 1.244 Gbit/s en sentit ascendent a 1310 nm, TV en difusió opcional a 1550 nm.',
                  'GPON: 2.488 Gbit/s en sentido descendente a 1490 nm, 1.244 Gbit/s en sentido ascendente a 1310 nm, TV en difusión opcional a 1550 nm.',
                  'GPON: 2.488 Gbit/s downstream at 1490 nm, 1.244 Gbit/s upstream at 1310 nm, optional broadcast TV at 1550 nm.',
                ),
                t(
                  'Evolució de PON: XG-PON (10 / 2.5 Gbit/s), XGS-PON (10 / 10 Gbit/s), NG-PON2 (4 × 10 Gbit/s), 50G-PON.',
                  'Evolución de PON: XG-PON (10 / 2.5 Gbit/s), XGS-PON (10 / 10 Gbit/s), NG-PON2 (4 × 10 Gbit/s), 50G-PON.',
                  'PON evolution: XG-PON (10 / 2.5 Gbit/s), XGS-PON (10 / 10 Gbit/s), NG-PON2 (4 × 10 Gbit/s), 50G-PON.',
                ),
                t(
                  'Finestres òptiques: 850 nm (multimode curt), 1310 nm (dispersió mínima), 1550 nm (atenuació mínima).',
                  'Ventanas ópticas: 850 nm (multimodo corto), 1310 nm (dispersión mínima), 1550 nm (atenuación mínima).',
                  'Optical windows: 850 nm (short multimode), 1310 nm (minimum dispersion), 1550 nm (minimum attenuation).',
                ),
                t(
                  'ADSL i ADSL2+ són asimètriques per disseny; la fibra activa punt a punt és simètrica.',
                  'ADSL y ADSL2+ son asimétricas por diseño; la fibra activa punto a punto es simétrica.',
                  'ADSL and ADSL2+ are asymmetric by design; active point-to-point fibre is symmetric.',
                ),
                t(
                  "GEM és el mètode d'encapsulació de GPON; T-CONT és el contenidor ascendent assignat a una ONT (tipus des de fix fins a millor esforç).",
                  'GEM es el método de encapsulación de GPON; T-CONT es el contenedor ascendente asignado a una ONT (tipos desde fijo hasta mejor esfuerzo).',
                  'GEM is the GPON encapsulation method; T-CONT is the upstream container allocated to an ONT (types from fixed to best effort).',
                ),
                t(
                  "Passiva significa que no hi ha cap equipament amb alimentació elèctrica entre l'OLT i les ONT.",
                  'Pasiva significa que no hay ningún equipamiento con alimentación eléctrica entre el OLT y las ONT.',
                  'Passive means zero electrically powered equipment sits between the OLT and the ONTs.',
                ),
              ]}
            />
          ),
        },
      ]}
    />
  )
}
