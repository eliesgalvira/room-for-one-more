import { Link } from 'react-router-dom'
import { useTitle } from '@/lib/use-title.ts'

export function NotFoundPage() {
  useTitle('Page not found')
  return (
    <div className="mx-auto max-w-[860px] px-4 pt-16 sm:px-6">
      <h1 className="text-[2.6rem] sm:text-[3.6rem]">
        No stop at this address
      </h1>
      <p className="mt-4">
        <Link to="/" className="prose-link">
          Go to the lessons
        </Link>
      </p>
    </div>
  )
}
