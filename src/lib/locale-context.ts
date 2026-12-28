import { createContext, useContext } from 'react'
import { createPath, parsePath } from 'react-router-dom'
import type { To } from 'react-router-dom'

export type Locale = 'ca' | 'es' | 'en'

export const LOCALES: ReadonlyArray<Locale> = ['ca', 'es', 'en']

export type Localized<T = string> = Readonly<Record<Locale, T>>

export const LocaleContext = createContext<Locale>('ca')

export function parseLocale(value: string | null): Locale {
  return value === 'es' || value === 'en' ? value : 'ca'
}

export function translator(locale: Locale) {
  return (ca: string, es: string, en: string): string =>
    locale === 'ca' ? ca : locale === 'es' ? es : en
}

export function pickLocale<T>(locale: Locale, map: Localized<T>): T {
  return map[locale]
}

export function useLocale() {
  const locale = useContext(LocaleContext)
  return { locale, t: translator(locale) }
}

export function localizedPath(to: To, locale: Locale): string {
  const { pathname, search, hash } = typeof to === 'string' ? parsePath(to) : to
  const params = new URLSearchParams(search)
  if (locale === 'ca') {
    params.delete('lang')
  } else {
    params.set('lang', locale)
  }
  return createPath({
    pathname: pathname ?? '',
    search: params.toString(),
    hash: hash ?? '',
  })
}
