import { LineMap } from '@/components/Shell.tsx'
import { unitsFor } from '@/content/units.ts'
import { SeatFigure } from '@/figures/sdh.tsx'
import { useLocale } from '@/lib/locale-context.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useTitle } from '@/lib/use-title.ts'

export function HomePage() {
  const { locale, t } = useLocale()
  const units = unitsFor(locale)
  useTitle(
    t(
      'Infraestructures de xarxa',
      'Infraestructuras de red',
      'Network infrastructure',
    ),
  )
  const widest = Math.max(...units.map((u) => u.marks))
  return (
    <>
      <section className="bg-brand text-[#14181d]">
        <div className="mx-auto grid max-w-[1180px] items-center gap-x-12 gap-y-8 px-4 pt-10 pb-6 sm:px-6 sm:pt-14 sm:pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <h1 className="text-[clamp(3.4rem,13vw,8.2rem)] leading-[0.86] font-bold tracking-[-0.01em]">
              Room for
              <br />
              one more
            </h1>
            <p className="mt-6 max-w-[38rem] text-[1.3rem] leading-snug font-medium text-pretty sm:text-[1.5rem]">
              {t(
                "Lliçons interactives, problemes aleatoris i simulacres cronometrats sobre infraestructures de xarxa: policia de trànsit, xarxes d'accés, Wi-Fi, anells, SDH, Ethernet, IP i TCP.",
                'Lecciones interactivas, problemas aleatorios y simulacros cronometrados sobre infraestructuras de red: policía de tráfico, redes de acceso, Wi-Fi, anillos, SDH, Ethernet, IP y TCP.',
                'Interactive lessons, randomised drills, and timed mock finals on network infrastructure: traffic policing, access networks, Wi-Fi, rings, SDH, Ethernet, IP, and TCP.',
              )}
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link
                to="/policing"
                className="rounded-md bg-[#14181d] px-5 py-3 leading-none font-semibold text-white hover:bg-[#2b333b]"
              >
                {t(
                  'Comença per la lliçó 1',
                  'Empezar por la lección 1',
                  'Start with lesson 1',
                )}
              </Link>
              <Link
                to="/mock"
                className="rounded-md border-2 border-[#14181d] px-5 py-2.5 leading-none font-semibold hover:bg-[#14181d]/10"
              >
                {t(
                  'Fes un simulacre',
                  'Hacer un simulacro',
                  'Sit a mock final',
                )}
              </Link>
            </div>
          </div>
          <div className="text-ink [&>figure]:my-0">
            <SeatFigure
              small
              title={t(
                'Empaquetament de contenidors STM-1',
                'Empaquetado de contenedores STM-1',
                'STM-1 container packing',
              )}
              note={t(
                'Una trama STM-1 té 21 ranures TUG-2 en tres files de set. Cada ranura allotja un VC-2, tres VC-12 o quatre VC-11 sense barrejar. Un VC-3 ocupa una fila sencera.',
                'Una trama STM-1 tiene 21 ranuras TUG-2 en tres filas de siete. Cada ranura aloja un VC-2, tres VC-12 o cuatro VC-11 sin mezclar. Un VC-3 ocupa una fila entera.',
                'One STM-1 frame has 21 TUG-2 slots in three rows of seven. Each slot holds one VC-2, three VC-12, or four VC-11 without mixing. A VC-3 takes a full row.',
              )}
            />
          </div>
        </div>
      </section>
      <LineMap />
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <section className="mt-14">
          <h2 className="text-[2rem] sm:text-[2.4rem]">
            {t(
              "Nou lliçons, ordenades pel pes a l'examen",
              'Nueve lecciones, ordenadas por peso en el examen',
              'Nine lessons, ordered by exam weight',
            )}
          </h2>
          <p className="mt-3 max-w-[42rem]">
            {t(
              'La llargada de cada barra mostra la fracció de punts de cada tema en deu finals anteriors. Les lliçons 8 i 9 són material de laboratori.',
              'La longitud de cada barra muestra la proporción de puntos de cada tema en diez finales anteriores. Las lecciones 8 y 9 son material de laboratorio.',
              "Bar lengths show each topic's share of marks across ten past finals. Lessons 8 and 9 are lab material.",
            )}
          </p>
          <ol className="mt-6 border-t border-line">
            {units.map((u) => (
              <li key={u.path} className="border-b border-line">
                <Link
                  to={u.path}
                  className="group grid gap-x-8 gap-y-2 py-5 sm:grid-cols-[2.2rem_minmax(0,1fr)_12rem] sm:items-center"
                >
                  <span className="num hidden size-[34px] place-items-center rounded-full border-[3px] border-ink leading-none font-bold group-hover:bg-brand group-hover:text-[#14181d] sm:grid">
                    {u.n}
                  </span>
                  <span>
                    <span className="block font-sign text-[1.55rem] leading-tight font-semibold group-hover:underline">
                      {u.title}
                    </span>
                    <span className="mt-1 block text-[1rem] text-soft">
                      {u.topics}
                    </span>
                  </span>
                  <span className="num flex items-center gap-3 text-[1rem]">
                    {u.marks > 0 ? (
                      <span
                        aria-hidden
                        className="h-3 rounded-sm bg-brand"
                        style={{
                          width: `${String((u.marks / widest) * 6.5)}rem`,
                        }}
                      />
                    ) : null}
                    {u.marks > 0
                      ? `${String(u.marks)}%`
                      : t('només lab', 'solo lab', 'labs only')}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  )
}
