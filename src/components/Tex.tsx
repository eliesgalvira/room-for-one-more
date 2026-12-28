import katex from 'katex'
import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { LocalizedLink as Link } from '@/lib/locale.tsx'

const cache = new Map<string, string>()

function render(latex: string, displayMode: boolean): string {
  const key = (displayMode ? 'D' : 'I') + latex
  const hit = cache.get(key)
  if (hit !== undefined) {
    return hit
  }
  const html = katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
  })
  cache.set(key, html)
  return html
}

/** Display formulas. Those separated by \qquad wrap; a long one scrolls. */
export function Eq({ children }: { readonly children: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-10">
      {children.split('\\qquad').map((part) => (
        <div
          key={part}
          className="scroll-x max-w-full py-2 pr-1"
          tabIndex={0}
          role="math"
          dangerouslySetInnerHTML={{ __html: render(part, true) }}
        />
      ))}
    </div>
  )
}

const TOKEN = /(\$[^$]+\$|\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g

/** Inline text with $math$, **strong**, `code` and [links](/path). */
export function T({ children }: { readonly children: string }) {
  return children.split(TOKEN).map((part, i): ReactNode => {
    if (part.startsWith('$') && part.length > 1) {
      return (
        <span
          key={i}
          dangerouslySetInnerHTML={{ __html: render(part.slice(1, -1), false) }}
        />
      )
    }
    if (part.startsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          <T>{part.slice(2, -2)}</T>
        </strong>
      )
    }
    if (part.startsWith('`') && part.length > 1) {
      return (
        <code
          key={i}
          className="rounded bg-panel px-1 py-0.5 font-mono text-[0.86em] break-words"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    if (link !== null) {
      const [, label = '', href = ''] = link
      return (
        <Link key={i} to={href} className="prose-link">
          {label}
        </Link>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

export function P({ children }: { readonly children: string }) {
  return (
    <p className="text-pretty">
      <T>{children}</T>
    </p>
  )
}

export function List({ items }: { readonly items: ReadonlyArray<string> }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-edge">
      {items.map((item) => (
        <li key={item}>
          <T>{item}</T>
        </li>
      ))}
    </ul>
  )
}
