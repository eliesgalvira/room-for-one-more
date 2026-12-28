import { useLocale } from '@/lib/locale-context.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useTitle } from '@/lib/use-title.ts'

export function NotFoundPage() {
  const { t } = useLocale()
  const title = t('Pàgina no trobada', 'Página no encontrada', 'Page not found')
  useTitle(title)
  return (
    <div className="mx-auto max-w-[860px] px-4 pt-16 sm:px-6">
      <h1 className="text-[2.6rem] sm:text-[3.6rem]">{title}</h1>
      <p className="mt-4">
        <Link to="/" className="prose-link">
          {t(
            'Torna a les lliçons',
            'Volver a las lecciones',
            'Back to lessons',
          )}
        </Link>
      </p>
    </div>
  )
}
