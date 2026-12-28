import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, Navigate, useLocation } from 'react-router-dom'
import type { LinkProps, NavLinkProps } from 'react-router-dom'
import {
  LocaleContext,
  localizedPath,
  parseLocale,
  useLocale,
} from './locale-context.ts'
import type { Localized } from './locale-context.ts'

const DESCRIPTIONS: Localized = {
  ca: "Lliçons interactives, problemes aleatoris i simulacres cronometrats sobre infraestructures de xarxa: policia de trànsit, xarxes d'accés, Wi-Fi, anells, SDH, Ethernet, IP i TCP.",
  es: 'Lecciones interactivas, problemas aleatorios y simulacros cronometrados sobre infraestructuras de red: policía de tráfico, redes de acceso, Wi-Fi, anillos, SDH, Ethernet, IP y TCP.',
  en: 'Interactive lessons, randomised drills, and timed mock finals on network infrastructure: traffic policing, access networks, Wi-Fi, rings, SDH, Ethernet, IP, and TCP.',
}

export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const location = useLocation()
  const lang = new URLSearchParams(location.search).get('lang')
  const locale = parseLocale(lang)
  useEffect(() => {
    document.documentElement.lang = locale
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', DESCRIPTIONS[locale])
  }, [locale])
  return (
    <LocaleContext value={locale}>
      {lang !== null && lang !== 'es' && lang !== 'en' ? (
        <Navigate replace to={localizedPath(location, locale)} />
      ) : (
        children
      )}
    </LocaleContext>
  )
}

export function LocalizedLink({ to, ...props }: LinkProps) {
  const { locale } = useLocale()
  return <Link {...props} to={localizedPath(to, locale)} />
}

export function LocalizedNavLink({ to, ...props }: NavLinkProps) {
  const { locale } = useLocale()
  return <NavLink {...props} to={localizedPath(to, locale)} />
}
