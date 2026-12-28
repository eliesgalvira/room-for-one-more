import { Lesson } from '@/components/Lesson.tsx'
import { Eq, List, P } from '@/components/Tex.tsx'
import { ByHeart, Predict, Table, Worked } from '@/components/blocks.tsx'
import { leakyBucket } from '@/domain/policing.ts'
import {
  BucketFigure,
  BurstFigure,
  RateFigure,
  TokenFigure,
  WindowFigure,
} from '@/figures/policing.tsx'
import { list, tn, trim } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'

const tex = String.raw

const TIMES = [0, 4, 7, 9, 20]
const WORKED = leakyBucket(TIMES, 6, 5)

export function PolicingPage() {
  const { locale, t } = useLocale()
  const workedSteps = WORKED.map((s, i) => {
    const before = WORKED[i - 1]
    const x = before?.level ?? 0
    const lct = before?.lct ?? 0
    return {
      do:
        s.verdict === 'discarded'
          ? t(
              `**${String(s.t)} ms.** $X' > 5$, es descarta. $X = ${trim(s.level)}$ i LCT $= ${trim(s.lct)}$ no canvien.`,
              `**${String(s.t)} ms.** $X' > 5$, se descarta. $X = ${trim(s.level)}$ y LCT $= ${trim(s.lct)}$ no cambian.`,
              `**${String(s.t)} ms.** $X' > 5$, so discard. $X = ${trim(s.level)}$ and LCT $= ${trim(s.lct)}$ stay unchanged.`,
            )
          : s.verdict === 'regular'
            ? t(
                `**${String(s.t)} ms.** $X' < 0$, és regular. Es reinicia $X = 6$ i LCT $= ${trim(s.lct)}$.`,
                `**${String(s.t)} ms.** $X' < 0$, es regular. Se reinicia $X = 6$ y LCT $= ${trim(s.lct)}$.`,
                `**${String(s.t)} ms.** $X' < 0$, so regular. Reset $X = 6$ and LCT $= ${trim(s.lct)}$.`,
              )
            : t(
                `**${String(s.t)} ms.** $0 \\le X' \\le 5$, és tolerat. S'actualitza $X = ${trim(s.level)}$ i LCT $= ${trim(s.lct)}$.`,
                `**${String(s.t)} ms.** $0 \\le X' \\le 5$, es tolerado. Se actualiza $X = ${trim(s.level)}$ y LCT $= ${trim(s.lct)}$.`,
                `**${String(s.t)} ms.** $0 \\le X' \\le 5$, so tolerated. Set $X = ${trim(s.level)}$ and LCT $= ${trim(s.lct)}$.`,
              ),
      eq: tex`X' = ${tn(x)} - (${String(s.t)} - ${tn(lct)}) = ${tn(s.found)}`,
    }
  })

  return (
    <Lesson
      path="/policing"
      lead={t(
        "Un contracte de trànsit fixa una velocitat, mentre que l'emissor envia paquets discrets. La policia de trànsit comprova cada paquet en arribar per verificar que el flux respecta el contracte.",
        'Un contrato de tráfico fija una velocidad, mientras que el emisor envía paquetes discretos. La policía de tráfico comprueba cada paquete al llegar para verificar que el flujo cumple el contrato.',
        'A traffic contract sets a rate, while a sender emits discrete packets. Policing checks each packet on arrival to verify that the flow stays within its contract.',
      )}
      sections={[
        {
          id: 'rates',
          title: t(
            'Velocitat de pic i velocitat mitjana',
            'Velocidad de pico y velocidad media',
            'Peak and mean rate',
          ),
          body: (
            <>
              <P>
                {t(
                  "Cada paquet té una mida $L_i$ i un instant d'arribada $t_i$. La seva velocitat instantània és el nombre de bits dividit pel temps fins que comença el paquet següent. La més alta d'aquestes velocitats d'interval és la **velocitat de pic**, i el total de bits dividit pel temps total transcorregut és la **velocitat mitjana**.",
                  'Cada paquete tiene un tamaño $L_i$ y un instante de llegada $t_i$. Su velocidad instantánea es el número de bits dividido por el tiempo hasta que empieza el paquete siguiente. La más alta de estas velocidades de intervalo es la **velocidad de pico**, y el total de bits dividido por el tiempo total transcurrido es la **velocidad media**.',
                  'Each packet has a size $L_i$ and an arrival time $t_i$. Its instantaneous rate is its bits divided by the time until the next packet starts. The highest of those interval rates is the **peak rate**, and the total bits over the total elapsed time is the **mean rate**.',
                )}
              </P>
              <Eq>
                {t(
                  tex`r_i = \frac{L_i}{t_{i+1}-t_i} \qquad r_{\text{pic}} = \max_i r_i \qquad r_{\text{mitjana}} = \frac{\sum_{i<n} L_i}{t_n - t_1}`,
                  tex`r_i = \frac{L_i}{t_{i+1}-t_i} \qquad r_{\text{pico}} = \max_i r_i \qquad r_{\text{media}} = \frac{\sum_{i<n} L_i}{t_n - t_1}`,
                  tex`r_i = \frac{L_i}{t_{i+1}-t_i} \qquad r_{\text{peak}} = \max_i r_i \qquad r_{\text{mean}} = \frac{\sum_{i<n} L_i}{t_n - t_1}`,
                )}
              </Eq>
              <P>
                {t(
                  "Com que l'últim paquet no té cap interval al darrere, els seus bits queden fora de totes dues fórmules. Canvia l'instant d'arribada del tercer paquet: escurçar una separació fa pujar la velocitat de pic, mentre que la mitjana es manté fixa perquè ni el total de bits ni la durada total canvien.",
                  'Como el último paquete no tiene ningún intervalo detrás, sus bits quedan fuera de ambas fórmulas. Cambia el instante de llegada del tercer paquete: acortar una separación sube la velocidad de pico, mientras que la media permanece fija porque ni el total de bits ni la duración total cambian.',
                  'Because the last packet has no interval after it, its bits stay out of both formulas. Move the third packet below: shrinking a gap raises the peak rate, while the mean stays fixed because neither the total bits nor the total duration changes.',
                )}
              </P>
              <RateFigure />
              <P>
                {t(
                  'Per garantir zero cues, un enllaç ha de reservar la velocitat de pic de cada flux. Els fluxos a ràfegues rarament arriben al pic al mateix instant, així que un multiplexador en pot admetre més. El **guany de multiplexatge** mesura aquesta relació: la suma de les velocitats de pic dividida per la suma de les velocitats mitjanes.',
                  'Para garantizar cero colas, un enlace debe reservar la velocidad de pico de cada flujo. Los flujos a ráfagas raramente alcanzan el pico al mismo instante, así que un multiplexor puede admitir más. La **ganancia de multiplexación** mide esa relación: la suma de las velocidades de pico dividida por la suma de las velocidades medias.',
                  "To guarantee zero queueing, a link must reserve every flow's peak rate. Bursty flows rarely peak at the same instant, so a multiplexer can admit more of them. **Multiplexing gain** measures that ratio: the sum of peak rates divided by the sum of mean rates.",
                )}
              </P>
              <Eq>
                {t(
                  tex`G = \frac{\sum_k r_{\text{pic},k}}{\sum_k r_{\text{mitjana},k}}`,
                  tex`G = \frac{\sum_k r_{\text{pico},k}}{\sum_k r_{\text{media},k}}`,
                  tex`G = \frac{\sum_k r_{\text{peak},k}}{\sum_k r_{\text{mean},k}}`,
                )}
              </Eq>
              <Table
                caption={t(
                  "Regles de control d'admissió de connexions (CAC)",
                  'Reglas de control de admisión de conexiones (CAC)',
                  'Connection admission rules',
                )}
                head={[
                  t(
                    "Criteri d'admissió",
                    'Criterio de admisión',
                    'Admission basis',
                  ),
                  t('Condició', 'Condición', 'Condition'),
                  t('Resultat', 'Resultado', 'Result'),
                ]}
                rows={[
                  [
                    t('Velocitat de pic', 'Velocidad de pico', 'Peak rate'),
                    t(
                      '$\\sum r_{\\text{pic}} \\le C$',
                      '$\\sum r_{\\text{pico}} \\le C$',
                      '$\\sum r_{\\text{peak}} \\le C$',
                    ),
                    t(
                      "Zero cues i zero pèrdues, amb l'enllaç infrautilitzat la major part del temps",
                      'Cero colas y cero pérdidas, con el enlace infrautilizado la mayor parte del tiempo',
                      'Zero queues and zero loss, with an underused link most of the time',
                    ),
                  ],
                  [
                    t('Velocitat mitjana', 'Velocidad media', 'Mean rate'),
                    t(
                      '$\\sum r_{\\text{mitjana}} \\le C$',
                      '$\\sum r_{\\text{media}} \\le C$',
                      '$\\sum r_{\\text{mean}} \\le C$',
                    ),
                    t(
                      'Més fluxos admesos, amb cues i possibles pèrdues quan les ràfegues se solapen',
                      'Más flujos admitidos, con colas y posibles pérdidas cuando las ráfagas se solapan',
                      'More admitted flows, with queues and possible loss when bursts overlap',
                    ),
                  ],
                ]}
              />
            </>
          ),
        },
        {
          id: 'bucket',
          title: t('Galleda foradada', 'Cubeta con fuga', 'Leaky bucket'),
          sub: [
            {
              id: 'worked-bucket',
              title: t(
                'Cinc paquets a mà',
                'Cinco paquetes a mano',
                'Five packets by hand',
              ),
            },
          ],
          body: (
            <>
              <P>
                {t(
                  "El leaky bucket (galleda foradada) mesura temps. Cada paquet acceptat afegeix $I$ ms, la durada que ocupa un paquet a la velocitat contractada, i el nivell baixa 1 ms cada mil·lisegon. Per exemple, un paquet de 1500 bytes (12 000 bits) en un contracte de 2 Mbit/s afegeix $I = 6$ ms. Quan els paquets arriben cada 6 ms, cadascun troba $X' = 0$.",
                  "El leaky bucket (cubeta con fuga) mide tiempo. Cada paquete aceptado añade $I$ ms, la duración que ocupa un paquete a la velocidad contratada, y el nivel baja 1 ms cada milisegundo. Por ejemplo, un paquete de 1500 bytes (12 000 bits) en un contrato de 2 Mbit/s añade $I = 6$ ms. Cuando los paquetes llegan cada 6 ms, cada uno encuentra $X' = 0$.",
                  "The bucket measures time. Each accepted packet adds $I$ ms, the duration one packet occupies at the contracted rate, and the level falls by 1 ms every millisecond. For example, a 1500-byte (12 000-bit) packet on a 2 Mbit/s contract adds $I = 6$ ms. When packets arrive every 6 ms, each finds $X' = 0$.",
                )}
              </P>
              <Eq>
                {t(
                  tex`I = \frac{\text{mida del paquet}}{\text{velocitat contractada}} \qquad X' = X - (t - \text{LCT})`,
                  tex`I = \frac{\text{tamaño del paquete}}{\text{velocidad contratada}} \qquad X' = X - (t - \text{LCT})`,
                  tex`I = \frac{\text{packet size}}{\text{contracted rate}} \qquad X' = X - (t - \text{LCT})`,
                )}
              </Eq>
              <P>
                {t(
                  tex`Aquí $X$ és el nivell deixat per l'últim paquet acceptat i LCT n'és l'instant d'arribada. Quan arriba el paquet següent a l'instant $t$, el buidatge transcorregut és $t - \text{LCT}$, i deixa el nivell $X'$. Un valor positiu d'$X'$ mesura quants mil·lisegons abans d'hora ha arribat el paquet, i la tolerància $L$ fixa l'avançament màxim permès.`,
                  tex`Aquí $X$ es el nivel dejado por el último paquete aceptado y LCT es su instante de llegada. Cuando llega el siguiente paquete en el instante $t$, el vaciado transcurrido es $t - \text{LCT}$, dejando el nivel $X'$. Un $X'$ positivo mide cuántos milisegundos antes de tiempo ha llegado el paquete, y la tolerancia $L$ fija el adelanto máximo permitido.`,
                  tex`Here $X$ is the level left by the last accepted packet and LCT is its arrival time. When the next packet arrives at time $t$, the elapsed drain is $t - \text{LCT}$, leaving level $X'$. A positive $X'$ measures how many milliseconds early the packet arrived, and the tolerance $L$ sets the maximum earliness allowed.`,
                )}
              </P>
              <List
                items={[
                  t(
                    "$X' < 0$: tard (**regular**). La galleda ja s'havia buidat, així que el nou nivell es reinicia a $I$.",
                    "$X' < 0$: tarde (**regular**). La cubeta ya se había vaciado, así que el nuevo nivel se reinicia a $I$.",
                    "$X' < 0$: late (**regular**). The bucket already emptied, so the new level resets to $I$.",
                  ),
                  t(
                    "$0 \\le X' \\le L$: a l'hora o avançat dins la tolerància (**tolerat**). El nou nivell passa a ser $X' + I$.",
                    "$0 \\le X' \\le L$: puntual o adelantado dentro de la tolerancia (**tolerado**). El nuevo nivel pasa a ser $X' + I$.",
                    "$0 \\le X' \\le L$: on time or early within tolerance (**tolerated**). The new level becomes $X' + I$.",
                  ),
                  t(
                    "$X' > L$: massa aviat (**descartat**). No entra res a la galleda, així que $X$ i LCT no canvien.",
                    "$X' > L$: demasiado pronto (**descartado**). No entra nada en la cubeta, así que $X$ y LCT no cambian.",
                    "$X' > L$: too early (**discarded**). Nothing enters the bucket, so $X$ and LCT stay unchanged.",
                  ),
                ]}
              />
              <Predict
                question={t(
                  "Dos paquets arriben massa aviat, un just darrere l'altre. El primer es descarta. Això fa més difícil que s'accepti el segon?",
                  'Dos paquetes llegan demasiado pronto, uno justo detrás del otro. El primero se descarta. ¿Eso hace más difícil que se acepte el segundo?',
                  'Two packets arrive too early, one right after the other. The first is discarded. Does that make acceptance harder for the second?',
                )}
                options={[
                  t(
                    'Sí, perquè el primer paquet ha fet pujar el nivell de la galleda',
                    'Sí, porque el primer paquete ha subido el nivel de la cubeta',
                    'Yes, because the first packet raised the bucket level',
                  ),
                  t(
                    'No, perquè un paquet descartat deixa la galleda intacta',
                    'No, porque un paquete descartado deja la cubeta intacta',
                    'No, because a discarded packet leaves the bucket unchanged',
                  ),
                  t(
                    'Només si el segon paquet també es descarta',
                    'Solo si el segundo paquete también se descarta',
                    'Only if the second packet is also discarded',
                  ),
                ]}
                answer={1}
                why={t(
                  "Un paquet descartat no afegeix res a $X$ i deixa LCT sense canvis. La galleda continua buidant-se des de l'últim paquet **acceptat**, així que el segon paquet troba una $X'$ més baixa que el primer.",
                  "Un paquete descartado no añade nada a $X$ y deja LCT sin cambios. La cubeta sigue vaciándose desde el último paquete **aceptado**, así que el segundo paquete encuentra una $X'$ más baja que el primero.",
                  "A discarded packet adds nothing to $X$ and leaves LCT unchanged. The bucket keeps draining from the last **accepted** packet, so the second packet finds a lower $X'$ than the first did.",
                )}
              />
              <BucketFigure />
              <P>
                {t(
                  "Sobre paper, traça la galleda en cinc columnes: instant d'arribada, $X'$, veredicte, nou $X$ i nou LCT.",
                  "En papel, traza la cubeta en cinco columnas: instante de llegada, $X'$, veredicto, nuevo $X$ y nuevo LCT.",
                  "On paper, trace the bucket in five columns: arrival time, $X'$, verdict, new $X$, and new LCT.",
                )}
              </P>
              <Worked
                id="worked-bucket"
                title={t(
                  'Cinc paquets a mà',
                  'Cinco paquetes a mano',
                  'Five packets by hand',
                )}
                problem={t(
                  `Paquets de 1500 bytes sota un contracte de 2 Mbit/s amb 5 ms de tolerància arriben a ${list(TIMES, locale)} ms.`,
                  `Paquetes de 1500 bytes bajo un contrato de 2 Mbit/s con 5 ms de tolerancia llegan en ${list(TIMES, locale)} ms.`,
                  `Packets of 1500 bytes under a 2 Mbit/s contract with 5 ms tolerance arrive at ${list(TIMES, locale)} ms.`,
                )}
                steps={[
                  {
                    do: t(
                      "Calcula l'increment $I$ a 2 Mbit/s.",
                      'Calcula el incremento $I$ a 2 Mbit/s.',
                      'Compute the increment $I$ at 2 Mbit/s.',
                    ),
                    eq: tex`I = \frac{12\,000}{2\cdot 10^6} = 6\text{ ms}`,
                  },
                  ...workedSteps,
                ]}
              />
              <P>
                {t(
                  "Per trobar quan pot arribar el paquet següent sense ser descartat, resol $X' = L$ per obtenir l'instant mínim d'acceptació. Un paquet és regular només quan $X' < 0$, estrictament després que la galleda es buidi:",
                  "Para hallar cuándo puede llegar el siguiente paquete sin ser descartado, resuelve $X' = L$ para obtener el instante mínimo de aceptación. Un paquete es regular solo cuando $X' < 0$, estrictamente después de que la cubeta se vacíe:",
                  "To find when the next packet can arrive safely, solve $X' = L$ for the earliest accepted time. A packet is regular only when $X' < 0$, strictly after the bucket empties:",
                )}
              </P>
              <Eq>
                {t(
                  tex`t_{\text{acceptat}} = \text{LCT} + X - L \qquad t_{\text{regular}} > \text{LCT} + X`,
                  tex`t_{\text{aceptado}} = \text{LCT} + X - L \qquad t_{\text{regular}} > \text{LCT} + X`,
                  tex`t_{\text{accepted}} = \text{LCT} + X - L \qquad t_{\text{regular}} > \text{LCT} + X`,
                )}
              </Eq>
              <P>
                {t(
                  tex`Si $t_{\text{acceptat}}$ cau abans de l'arribada de l'últim paquet, el paquet següent s'accepta immediatament.`,
                  tex`Si $t_{\text{aceptado}}$ cae antes de la llegada del último paquete, el paquete siguiente se acepta de inmediato.`,
                  tex`If $t_{\text{accepted}}$ falls before the last packet's arrival, the next packet is accepted immediately.`,
                )}
              </P>
              <P>
                {t(
                  "Per trobar la tolerància mínima $L$ que accepta tots els paquets, traça la taula acceptant tots els paquets sense condicions. El valor més alt d'$X'$ que aparegui és la $L$ necessària.",
                  "Para hallar la tolerancia mínima $L$ que acepta todos los paquetes, traza la tabla aceptando todos los paquetes sin condiciones. El valor más alto de $X'$ que aparezca es la $L$ necesaria.",
                  "To find the smallest tolerance $L$ that accepts every packet, trace the table accepting all packets unconditionally. The highest $X'$ encountered is the required $L$.",
                )}
              </P>
            </>
          ),
        },
        {
          id: 'dual',
          title: t(
            'Doble leaky bucket',
            'Doble leaky bucket',
            'Dual leaky bucket',
          ),
          body: (
            <>
              <P>
                {t(
                  "Una sola galleda limita les ràfegues llargues tot permetent que arribin paquets enganxats. Combinar dues galledes controla totes dues coses: la galleda de pic imposa la velocitat de pic amb una tolerància petita $L_p$, i la galleda sostinguda imposa la velocitat mitjana amb una tolerància més gran $L_s$. Un paquet passa quan totes dues galledes l'accepten.",
                  'Una sola cubeta limita las ráfagas largas permitiendo aún que lleguen paquetes seguidos. Combinar dos cubetas controla ambas cosas: la cubeta de pico impone la velocidad de pico con una tolerancia pequeña $L_p$, y la cubeta sostenida impone la velocidad media con una tolerancia mayor $L_s$. Un paquete pasa cuando ambas cubetas lo aceptan.',
                  'One bucket limits long bursts while still permitting packets to arrive back to back. Pairing two buckets controls both: the peak bucket enforces the peak rate with a small tolerance $L_p$, and the sustained bucket enforces the average rate with a larger tolerance $L_s$. A packet passes when both buckets accept it.',
                )}
              </P>
              <BucketFigure dual />
              <P>
                {t(
                  "Aquí cada galleda manté el seu estat de manera independent: un paquet descartat per una galleda encara pot incrementar l'altra. Resol dues taules separades i queda't amb els paquets acceptats per totes dues. (En els estàndards ATM, una cel·la només actualitza les galledes si totes dues l'accepten, fet que pot canviar veredictes posteriors. Si un enunciat no ho especifica, indica quina regla fas servir.)",
                  'Aquí cada cubeta mantiene su estado de manera independiente: un paquete descartado por una cubeta aún puede incrementar la otra. Resuelve dos tablas separadas y quédate con los paquetes aceptados por ambas. (En los estándares ATM, una celda solo actualiza las cubetas si ambas la aceptan, lo que puede cambiar veredictos posteriores. Si un enunciado no lo especifica, indica qué regla aplicas.)',
                  'In this course, each bucket keeps its own state independently: a packet discarded by one bucket can still increment the other. Work out two separate tables and keep the packets accepted by both. (In ATM standards, a cell updates the buckets only if both accept it, which can alter later verdicts. If a problem leaves this unspecified, state which rule you use.)',
                )}
              </P>
              <P>
                {t(
                  'Per permetre una ràfega de $M$ paquets a velocitat de pic (separats per $I_p$), cada paquet a partir del segon afegeix $I_s - I_p$ a la galleda sostinguda. La tolerància sostinguda que deixa passar els $M$ paquets és:',
                  'Para permitir una ráfaga de $M$ paquetes a velocidad de pico (separados por $I_p$), cada paquete a partir del segundo añade $I_s - I_p$ a la cubeta sostenida. La tolerancia sostenida que deja pasar los $M$ paquetes es:',
                  'To allow a burst of $M$ packets at peak rate (spaced by $I_p$), each packet after the first adds $I_s - I_p$ to the sustained bucket. The sustained tolerance that passes all $M$ packets is:',
                )}
              </P>
              <Eq>{tex`L_s = (M-1)\,(I_s - I_p)`}</Eq>
            </>
          ),
        },
        {
          id: 'window',
          title: t('Finestra saltant', 'Ventana saltante', 'Jumping window'),
          body: (
            <>
              <P>
                {t(
                  "Una funció de policia més senzilla compta bits dins de finestres fixes de durada $T$. Cada finestra té una quota de $r \\cdot T$ bits. Una tolerància permet que una finestra superi la quota, i l'excés s'arrossega com a **deute** a la finestra següent.",
                  'Una función de policía más sencilla cuenta bits dentro de ventanas fijas de duración $T$. Cada ventana tiene una cuota de $r \\cdot T$ bits. Una tolerancia permite que una ventana supere su cuota, y el exceso se arrastra como **deuda** a la ventana siguiente.',
                  'A simpler policer counts bits inside fixed windows of length $T$. Each window has a quota of $r \\cdot T$ bits. A tolerance lets a window exceed its quota, and the excess carries over as **debt** into the next window.',
                )}
              </P>
              <WindowFigure />
              <P>
                {t(
                  "El seu defecte principal és la frontera entre finestres. Una ràfega repartida entre el final d'una finestra i l'inici de la següent pot consumir totes dues quotes seguides i deixar passar fins al doble de la quota en un interval curt. Els paquets descartats no deixen deute.",
                  'Su defecto principal es la frontera entre ventanas. Una ráfaga repartida entre el final de una ventana y el inicio de la siguiente puede consumir ambas cuotas seguidas y dejar pasar hasta el doble de la cuota en un intervalo corto. Los paquetes descartados no generan deuda.',
                  'Its main flaw is the window boundary. A burst split across the end of one window and the start of the next can use both quotas back to back, passing up to twice the quota in a short span. Discarded packets leave no debt.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'token',
          title: t('Galleda de fitxes', 'Cubeta de fichas', 'Token bucket'),
          body: (
            <>
              <P>
                {t(
                  "Un token bucket (galleda de fitxes) controla directament el permís d'enviar. Les fitxes arriben a la velocitat contractada $r$ fins a una profunditat màxima $b$. Cada paquet gasta una fitxa per byte, així que $b$ limita la ràfega màxima i cap paquet més gran que $b$ pot passar mai.",
                  'Un token bucket (cubeta de fichas) controla directamente el permiso para enviar. Las fichas llegan a la velocidad contratada $r$ hasta una profundidad máxima $b$. Cada paquete consume una ficha por byte, así que $b$ limita la ráfaga máxima y ningún paquete mayor que $b$ puede pasar nunca.',
                  'A token bucket tracks permission to send directly. Tokens arrive at the contracted rate $r$ up to a maximum depth $b$. Each packet spends one token per byte, so $b$ caps the largest burst and no packet larger than $b$ can ever pass.',
                )}
              </P>
              <P>
                {t(
                  "Quan arriba un paquet i no hi ha prou fitxes, la galleda pot actuar de dues maneres. Una **funció de policia** descarta el paquet immediatament. Un **conformador** el guarda en cua fins que s'acumulen prou fitxes, i retarda també els paquets que venen al darrere.",
                  'Cuando llega un paquete y no hay suficientes fichas, la cubeta puede actuar de dos maneras. Una **función de policía** descarta el paquete de inmediato. Un **conformador** lo almacena en cola hasta que se acumulan suficientes fichas, retrasando también los paquetes que vienen detrás.',
                  'When a packet arrives with too few tokens, the bucket can act in two ways. A **policer** discards the packet immediately. A **shaper** buffers it until enough tokens accumulate, delaying any packets behind it as well.',
                )}
              </P>
              <TokenFigure />
              <P>
                {t(
                  "Un paquet de $n$ bytes que arriba al capdavant de la cua d'un conformador amb $k$ fitxes disponibles hi espera $\\max(0, n - k) / r$. Si ha d'esperar, deixa la galleda buida i el paquet següent comença des de zero fitxes. El temps d'espera darrere de paquets anteriors s'hi suma.",
                  'Un paquete de $n$ bytes que llega a la cabecera de la cola de un conformador con $k$ fichas disponibles espera allí $\\max(0, n - k) / r$. Si tiene que esperar, deja la cubeta vacía y el paquete siguiente empieza desde cero fichas. El tiempo de espera detrás de paquetes anteriores se suma aparte.',
                  'A packet of $n$ bytes that reaches the head of a shaper queue with $k$ tokens available waits $\\max(0, n - k) / r$ there. If it waits, it leaves the bucket empty so the next packet starts from zero tokens. Time spent waiting behind earlier packets adds on top.',
                )}
              </P>
              <P>
                {t(
                  'En qualsevol interval de durada $T$, en poden sortir com a màxim $b + rT$ bytes. Per a paquets de mida fixa, un token bucket es comporta de manera idèntica a un leaky bucket: un token bucket ple correspon a un leaky bucket buit.',
                  'En cualquier intervalo de duración $T$, pueden salir como máximo $b + rT$ bytes. Para paquetes de tamaño fijo, un token bucket se comporta de forma idéntica a un leaky bucket: un token bucket lleno corresponde a un leaky bucket vacío.',
                  'Over any interval of length $T$, at most $b + rT$ bytes can leave. For fixed-size packets, a token bucket behaves identically to a leaky bucket: a full token bucket corresponds to an empty leaky bucket.',
                )}
              </P>
            </>
          ),
        },
        {
          id: 'burst',
          title: t(
            "Ràfega compromesa i ràfega d'excés",
            'Ráfaga comprometida y ráfaga de exceso',
            'Committed and excess burst',
          ),
          body: (
            <>
              <P>
                {t(
                  'Els serveis de dades sovint especifiquen dues velocitats sobre un interval de mesura $T_c$. El trànsit fins a la ràfega compromesa $B_c$ està garantit. El trànsit entre $B_c$ i $B_c + B_e$ es transporta i es **marca** com a descartable en cas de congestió. Qualsevol trama que faria superar $B_c + B_e$ al total es descarta immediatament.',
                  'Los servicios de datos suelen especificar dos velocidades sobre un intervalo de medida $T_c$. El tráfico hasta la ráfaga comprometida $B_c$ está garantizado. El tráfico entre $B_c$ y $B_c + B_e$ se transporta y se **marca** como descartable en caso de congestión. Cualquier trama que haga superar $B_c + B_e$ al total se descarta de inmediato.',
                  'Data services often specify two rates over a measurement interval $T_c$. Traffic up to the committed burst $B_c$ is guaranteed. Traffic between $B_c$ and $B_c + B_e$ is carried and **marked** discard-eligible during congestion. Any frame that would push the total above $B_c + B_e$ is dropped immediately.',
                )}
              </P>
              <Eq>
                {tex`B_c = \text{CIR}\cdot T_c \qquad B_e = \text{EIR}\cdot T_c`}
              </Eq>
              <BurstFigure />
              <P>
                {t(
                  "Com que les trames arriben a la velocitat de la línia d'accés, més alta que la CIR, els bits acumulats pugen ràpidament i assoleixen $B_c$ i $B_c + B_e$ abans que acabi $T_c$. Les trames descartades queden fora del recompte acumulat.",
                  'Como las tramas llegan a la velocidad de la línea de acceso, superior a la CIR, los bits acumulados suben rápidamente y alcanzan $B_c$ y $B_c + B_e$ antes de que termine $T_c$. Las tramas descartadas quedan fuera del recuento acumulado.',
                  'Because frames arrive at the faster access-line rate rather than at CIR, cumulative bits climb steeply and hit $B_c$ and $B_c + B_e$ before $T_c$ ends. Dropped frames are excluded from the cumulative count.',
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
                  "El primer paquet troba $X' = 0$ i compta com a **tolerat**.",
                  "El primer paquete encuentra $X' = 0$ y cuenta como **tolerado**.",
                  "The first packet finds $X' = 0$ and counts as **tolerated**.",
                ),
                t(
                  "$X' = L$ encara passa com a tolerat; només es descarta quan $X' > L$.",
                  "$X' = L$ todavía pasa como tolerado; solo se descarta cuando $X' > L$.",
                  "$X' = L$ still passes as tolerated; only $X' > L$ is discarded.",
                ),
                t(
                  'La policia de trànsit **descarta o marca** els paquets sobrants. La conformació de trànsit els **retarda** en una cua sense pèrdues mentre hi hagi espai.',
                  'La policía de tráfico **descarta o marca** los paquetes sobrantes. La conformación de tráfico los **retrasa** en una cola sin pérdidas mientras haya espacio.',
                  'Policing **discards or marks** excess packets. Shaping **delays** them in a buffer with zero loss while space holds.',
                ),
                t(
                  "El control d'admissió de connexions (CAC) actua un sol cop quan una connexió demana entrada. La policia comprova cada paquet.",
                  'El control de admisión de conexiones (CAC) actúa una sola vez cuando una conexión solicita entrada. La policía comprueba cada paquete.',
                  'Admission control acts once when a connection requests entry. Policing checks every packet.',
                ),
                t(
                  "Quan es demana l'instant més aviat en què es pot **enviar** un paquet, comprova si la línia d'accés encara està transmetent el paquet anterior.",
                  'Cuando se pide el instante más temprano en que se puede **enviar** un paquete, comprueba si la línea de acceso aún está transmitiendo el paquete anterior.',
                  'When asked for the earliest time a packet can be **sent**, check whether the access line is still transmitting the previous packet.',
                ),
              ]}
            />
          ),
        },
      ]}
    />
  )
}
