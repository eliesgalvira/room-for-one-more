import { DrillLinks } from '@/components/Lesson.tsx'
import { DRILLS } from '@/content/drills/index.ts'
import { unitsFor } from '@/content/units.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { useTitle } from '@/lib/use-title.ts'

export function DrillsPage() {
  const { locale, t } = useLocale()
  const units = unitsFor(locale)
  const heading = t('Problemes', 'Problemas', 'Drills')
  useTitle(heading)
  return (
    <div className="mx-auto max-w-[860px] px-4 pt-10 sm:px-6 sm:pt-12">
      <h1 className="text-[2.6rem] sm:text-[3.6rem]">{heading}</h1>
      <p className="mt-4 text-[1.3rem] leading-snug text-pretty">
        {t(
          `${String(DRILLS.length)} problemes aleatoris. Resol-los en paper i comprova cada apartat.`,
          `${String(DRILLS.length)} problemas aleatorios. Resuélvelos en papel y comprueba cada apartado.`,
          `${String(DRILLS.length)} randomised problems. Work them out on paper, then check each part.`,
        )}
      </p>
      {units.map((u) => (
        <section key={u.path} className="mt-12">
          <h2 className="text-[1.7rem]">{u.title}</h2>
          <DrillLinks
            drills={DRILLS.filter((d) => d.unit === u.path).map((d) => ({
              id: d.id,
              title: d.title[locale],
              asks: d.asks[locale],
              minutes: d.minutes,
            }))}
          />
        </section>
      ))}
    </div>
  )
}
