import { DrillLinks } from '@/components/Lesson.tsx'
import { DRILLS } from '@/content/drills/index.ts'
import { UNITS } from '@/content/units.ts'
import { useTitle } from '@/lib/use-title.ts'

export function DrillsPage() {
  useTitle('Drills')
  return (
    <div className="mx-auto max-w-[860px] px-4 pt-10 sm:px-6 sm:pt-12">
      <h1 className="text-[2.6rem] sm:text-[3.6rem]">Drills</h1>
      <p className="mt-4 text-[1.3rem] leading-snug text-pretty">
        {DRILLS.length} problems that change numbers every time. Solve them on
        paper, then check each part.
      </p>
      {UNITS.map((u) => (
        <section key={u.path} className="mt-12">
          <h2 className="text-[1.7rem]">{u.title}</h2>
          <DrillLinks drills={DRILLS.filter((d) => d.unit === u.path)} />
        </section>
      ))}
    </div>
  )
}
