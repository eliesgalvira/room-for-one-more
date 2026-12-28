import { Link } from 'react-router-dom'
import { LineMap } from '@/components/Shell.tsx'
import { UNITS } from '@/content/units.ts'
import { SeatFigure } from '@/figures/sdh.tsx'
import { useTitle } from '@/lib/use-title.ts'

export function HomePage() {
  useTitle('Network infrastructure')
  const widest = Math.max(...UNITS.map((u) => u.marks))
  return (
    <>
      <section className="bg-brand text-[#14181d]">
        <div className="mx-auto max-w-[1180px] grid items-center gap-x-12 gap-y-8 px-4 pt-10 pb-6 sm:px-6 sm:pt-14 sm:pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <h1 className="text-[clamp(3.4rem,13vw,8.2rem)] leading-[0.86] font-bold tracking-[-0.01em]">
              Room for
              <br />
              one more
            </h1>
            <p className="mt-6 max-w-[38rem] text-[1.3rem] leading-snug font-medium text-pretty sm:text-[1.5rem]">
              Interactive lessons, randomised drills, and timed mock finals on
              network infrastructure: traffic policing, access networks, Wi-Fi,
              rings, SDH, Ethernet, IP, and TCP.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link
                to="/policing"
                className="rounded-md bg-[#14181d] px-5 py-3 leading-none font-semibold text-white hover:bg-[#2b333b]"
              >
                Start with lesson 1
              </Link>
              <Link
                to="/mock"
                className="rounded-md border-2 border-[#14181d] px-5 py-2.5 leading-none font-semibold hover:bg-[#14181d]/10"
              >
                Sit a mock final
              </Link>
            </div>
          </div>
          <div className="text-ink [&>figure]:my-0">
            <SeatFigure
              small
              title="STM-1 container packing"
              note="One STM-1 frame has 21 TUG-2 slots in three rows of seven. Each slot holds one VC-2, three VC-12, or four VC-11 without mixing. A VC-3 takes a full row."
            />
          </div>
        </div>
      </section>
      <LineMap />
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <section className="mt-14">
          <h2 className="text-[2rem] sm:text-[2.4rem]">
            Nine lessons, ordered by exam weight
          </h2>
          <p className="mt-3 max-w-[42rem]">
            Bar lengths show each topic&apos;s share of marks across ten past
            finals. Lessons 8 and 9 are lab material.
          </p>
          <ol className="mt-6 border-t border-line">
            {UNITS.map((u) => (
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
                    {u.marks > 0 ? `${String(u.marks)}%` : 'labs only'}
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
