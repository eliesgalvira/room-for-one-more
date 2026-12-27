import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { UNITS } from '@/content/units.ts'
import { toggleTheme, useTheme } from '@/lib/theme.ts'
import { Mark } from './Mark.tsx'

const LINKS = [
  { to: '/drills', label: 'Drills' },
  { to: '/mock', label: 'Mock final' },
  { to: '/reference', label: 'Reference' },
]

function Header() {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <header className="bg-sign text-white">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-6 px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 py-3 font-sign text-[1.35rem] leading-none font-bold"
        >
          <Mark className="size-7" />
          Room for One More
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${next} theme`}
          className="ml-auto grid size-11 place-items-center rounded-md hover:bg-white/10 sm:order-last sm:ml-0"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
            <circle
              cx="12"
              cy="12"
              r="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
          </svg>
        </button>
        <nav
          aria-label="Site"
          className="flex w-full gap-1 border-t border-white/15 sm:ml-auto sm:w-auto sm:border-0"
        >
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className="border-b-[3px] border-transparent px-3 py-3 text-[1rem] leading-none font-medium first:pl-0 hover:border-white/50 aria-[current=page]:border-brand sm:py-5 sm:first:pl-3"
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}

/** The nine lessons as stops on one line. */
export function LineMap() {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Lessons" className="border-b border-line">
      <ol className="mx-auto grid max-w-[1180px] grid-cols-9 px-2 pt-4 pb-3 sm:px-6">
        {UNITS.map((u) => {
          const here = pathname === u.path
          return (
            <li key={u.path} className="relative">
              <span
                aria-hidden
                className={`absolute top-[13px] h-1 bg-ink ${
                  u.n === 1
                    ? 'right-0 left-1/2'
                    : u.n === UNITS.length
                      ? 'right-1/2 left-0'
                      : 'inset-x-0'
                }`}
              />
              <Link
                to={u.path}
                aria-current={here ? 'page' : undefined}
                aria-label={`Lesson ${String(u.n)}: ${u.title}`}
                className="group relative flex flex-col items-center gap-1.5"
              >
                <span
                  className={`num grid size-[30px] place-items-center rounded-full border-[3px] border-ink text-[0.95rem] leading-none font-bold ${
                    here
                      ? 'bg-brand text-[#14181d]'
                      : 'bg-bg group-hover:bg-panel'
                  }`}
                >
                  {u.n}
                </span>
                <span
                  className={`hidden text-[0.95rem] leading-tight md:block ${here ? 'font-semibold' : 'text-soft group-hover:text-ink'}`}
                >
                  {u.short}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function Shell() {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:text-[#14181d]"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1 wrap-anywhere" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-6 text-[0.95rem] text-soft sm:px-6">
          <span>Share the link. Keep the promise.</span>
          <span>Made by Elies</span>
        </div>
      </footer>
    </div>
  )
}
