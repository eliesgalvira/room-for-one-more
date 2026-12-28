import { Link as LanguageLink, Outlet, useLocation } from 'react-router-dom'
import { unitsFor } from '@/content/units.ts'
import { LOCALES, localizedPath, useLocale } from '@/lib/locale-context.ts'
import {
  LocalizedLink as Link,
  LocalizedNavLink as NavLink,
} from '@/lib/locale.tsx'
import { toggleTheme, useTheme } from '@/lib/theme.ts'
import { Mark } from './Mark.tsx'

function Header() {
  const { locale, t } = useLocale()
  const theme = useTheme()
  const location = useLocation()
  const links = [
    { to: '/drills', label: t('Problemes', 'Problemas', 'Drills') },
    { to: '/mock', label: t('Simulacre', 'Simulacro', 'Mock final') },
    { to: '/reference', label: t('Referència', 'Referencia', 'Reference') },
  ]
  const themeLabel =
    theme === 'dark'
      ? t(
          'Canvia al tema clar',
          'Cambiar al tema claro',
          'Switch to light theme',
        )
      : t(
          'Canvia al tema fosc',
          'Cambiar al tema oscuro',
          'Switch to dark theme',
        )
  return (
    <header className="bg-sign text-white">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-3 px-3 sm:gap-x-6 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 py-3 font-sign text-[1.15rem] leading-none font-bold sm:gap-2.5 sm:text-[1.35rem]"
        >
          <Mark className="size-6 sm:size-7" />
          Room for One More
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:order-last sm:ml-0 sm:gap-2">
          <div
            className="flex shrink-0 overflow-hidden rounded-md border border-white/30 text-[0.8rem] leading-none font-semibold"
            role="group"
            aria-label={t('Idioma', 'Idioma', 'Language')}
          >
            {LOCALES.map((language) => (
              <LanguageLink
                key={language}
                to={localizedPath(location, language)}
                lang={language}
                aria-current={language === locale ? 'true' : undefined}
                className={`grid min-h-9 min-w-[30px] place-items-center px-2 transition-colors sm:min-w-9 ${
                  language === locale
                    ? 'bg-brand text-[#14181d]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                {language.toUpperCase()}
              </LanguageLink>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeLabel}
            className="grid size-9 place-items-center rounded-md hover:bg-white/10 sm:size-11"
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
        </div>
        <nav
          aria-label={t('Lloc web', 'Sitio', 'Site')}
          className="flex w-full gap-1 border-t border-white/15 sm:ml-auto sm:w-auto sm:border-0"
        >
          {links.map((l) => (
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
  const { locale, t } = useLocale()
  const { pathname } = useLocation()
  const units = unitsFor(locale)
  return (
    <nav
      aria-label={t('Lliçons', 'Lecciones', 'Lessons')}
      className="border-b border-line"
    >
      <ol className="mx-auto grid max-w-[1180px] grid-cols-9 px-2 pt-4 pb-3 sm:px-6">
        {units.map((u) => {
          const here = pathname === u.path
          return (
            <li key={u.path} className="relative">
              <span
                aria-hidden
                className={`absolute top-[13px] h-1 bg-ink ${
                  u.n === 1
                    ? 'right-0 left-1/2'
                    : u.n === units.length
                      ? 'right-1/2 left-0'
                      : 'inset-x-0'
                }`}
              />
              <Link
                to={u.path}
                aria-current={here ? 'page' : undefined}
                aria-label={`${t('Lliçó', 'Lección', 'Lesson')} ${String(u.n)}: ${u.title}`}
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
                  className={`hidden px-0.5 text-center text-[0.9rem] leading-tight md:block lg:text-[0.95rem] ${here ? 'font-semibold' : 'text-soft group-hover:text-ink'}`}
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
  const { t } = useLocale()
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:text-[#14181d]"
      >
        {t('Salta al contingut', 'Ir al contenido', 'Skip to content')}
      </a>
      <Header />
      <main id="main" className="flex-1 wrap-anywhere" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="mt-20 border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-6 text-[0.95rem] text-soft sm:px-6">
          <span>Room for One More</span>
          <span>
            {t("Fet per l'Elies", 'Hecho por Elies', 'Made by Elies')}
          </span>
        </div>
      </footer>
    </div>
  )
}
