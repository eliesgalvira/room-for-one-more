import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useLocale } from '@/lib/locale-context.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { buildSteppedPath } from './toc-rail.ts'
import type { RailBox } from './toc-rail.ts'

export interface TocItem {
  readonly id: string
  readonly title: string
  readonly depth?: 1 | 2
}

interface RailGeometry {
  readonly width: number
  readonly height: number
  readonly d: string
  readonly bounds: ReadonlyMap<
    string,
    { readonly top: number; readonly bottom: number }
  >
}

function measureRail(
  list: HTMLOListElement,
  items: ReadonlyArray<TocItem>,
): RailGeometry | undefined {
  const listRect = list.getBoundingClientRect()
  if (listRect.height <= 0) return undefined

  const boxes: Array<RailBox> = []
  const bounds = new Map<
    string,
    { readonly top: number; readonly bottom: number }
  >()

  for (const item of items) {
    const anchor = list.querySelector<HTMLAnchorElement>(
      `a[data-toc-id="${item.id}"]`,
    )
    if (anchor === null) continue

    const rect = anchor.getBoundingClientRect()
    const styles = window.getComputedStyle(anchor)
    const padTop = Number.parseFloat(styles.paddingTop) || 0
    const padBottom = Number.parseFloat(styles.paddingBottom) || 0
    const top = Math.max(0, rect.top - listRect.top + padTop)
    const bottom = Math.max(top + 1, rect.bottom - listRect.top - padBottom)
    const depth = item.depth ?? 1

    boxes.push({ top, bottom, depth })
    bounds.set(item.id, { top, bottom })
  }

  const path = buildSteppedPath(boxes)
  if (path === undefined) return undefined
  return {
    width: path.width,
    height: listRect.height,
    d: path.d,
    bounds,
  }
}

function useActiveToc(items: ReadonlyArray<TocItem>) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '')

  useEffect(() => {
    let frame = 0

    const readActiveId = () => {
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24
      if (atBottom && items.length > 0) {
        return items[items.length - 1]?.id ?? ''
      }

      const offset = 128
      const scrollPosition = window.scrollY + offset
      let next = items[0]?.id ?? ''

      for (const item of items) {
        const element = document.getElementById(item.id)
        if (element === null) continue

        const top = element.getBoundingClientRect().top + window.scrollY
        if (top <= scrollPosition) {
          next = item.id
        } else {
          break
        }
      }

      return next
    }

    const updateActive = () => {
      frame = 0
      const next = readActiveId()
      setActiveId((current) => (current === next ? current : next))
    }

    const scheduleUpdate = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(updateActive)
    }

    scheduleUpdate()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('hashchange', scheduleUpdate)

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
      }
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('hashchange', scheduleUpdate)
    }
  }, [items])

  return activeId
}

function ProgressCircle({
  value,
  total,
}: {
  readonly value: number
  readonly total: number
}) {
  const size = 18
  const strokeWidth = 1.75
  const radius = size / 2 - strokeWidth
  const circumference = 2 * Math.PI * radius
  const progress = (Math.max(0, value) / Math.max(1, total)) * circumference

  return (
    <svg
      role="progressbar"
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={total}
      className="size-[18px] shrink-0 text-[var(--brand-ink)]"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        stroke="currentColor"
        opacity="0.25"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        stroke="currentColor"
        strokeDasharray={circumference}
        strokeDashoffset={circumference - progress}
        strokeLinecap="round"
        transform={`rotate(-90 ${String(size / 2)} ${String(size / 2)})`}
        className="transition-all"
      />
    </svg>
  )
}

function TocList({
  items,
  activeId,
  onNavigate,
}: {
  readonly items: ReadonlyArray<TocItem>
  readonly activeId: string
  readonly onNavigate?: () => void
}) {
  const location = useLocation()
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const [rail, setRail] = useState<RailGeometry>()

  useEffect(() => {
    const list = listRef.current
    if (list === null) return

    let frame = 0
    const measure = () => {
      frame = 0
      const next = measureRail(list, items)
      if (next !== undefined) {
        setRail(next)
      }
    }

    const scheduleMeasure = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(measure)
    }

    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(list)
    scheduleMeasure()
    window.addEventListener('resize', scheduleMeasure)

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
      }
      observer.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [items])

  useEffect(() => {
    const container = containerRef.current
    const list = listRef.current
    if (container === null || list === null) return

    const active = list.querySelector<HTMLAnchorElement>(
      `a[data-toc-id="${activeId}"]`,
    )
    if (active === null) return

    const activeRect = active.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()
    const activeTop = activeRect.top - containerRect.top + container.scrollTop
    const activeBottom = activeTop + activeRect.height
    const visibleTop = container.scrollTop
    const visibleBottom = visibleTop + container.clientHeight
    const scrollMargin = 28
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (
      activeTop < visibleTop + scrollMargin ||
      activeBottom > visibleBottom - scrollMargin
    ) {
      container.scrollTo({
        top: Math.max(
          0,
          activeTop - container.clientHeight / 2 + active.offsetHeight / 2,
        ),
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    }
  }, [activeId, rail])

  const activeBox = rail?.bounds.get(activeId)

  return (
    <div
      ref={containerRef}
      data-toc-container="true"
      className="relative max-h-[50vh] overflow-y-auto py-2 [scrollbar-width:none] lg:max-h-[calc(100svh-8rem)]"
    >
      {rail === undefined ? null : (
        <>
          <svg
            aria-hidden="true"
            width={rail.width}
            height={rail.height}
            viewBox={`0 0 ${String(rail.width)} ${String(rail.height)}`}
            className="pointer-events-none absolute top-2 left-0"
          >
            <path
              d={rail.d}
              fill="none"
              stroke="var(--line)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {activeBox === undefined ? null : (
            <svg
              data-toc-track="true"
              aria-hidden="true"
              width={rail.width}
              height={rail.height}
              viewBox={`0 0 ${String(rail.width)} ${String(rail.height)}`}
              className="pointer-events-none absolute top-2 left-0 z-10 transition-[clip-path] duration-200 ease-out"
              style={{
                clipPath: `polygon(0 ${String(activeBox.top)}px, 100% ${String(activeBox.top)}px, 100% ${String(activeBox.bottom)}px, 0 ${String(activeBox.bottom)}px)`,
              }}
            >
              <path
                d={rail.d}
                fill="none"
                stroke="var(--brand-rail)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </>
      )}
      <ol ref={listRef} className="relative flex flex-col">
        {items.map((item) => {
          const active = item.id === activeId
          const depth = item.depth ?? 1
          return (
            <li key={item.id} className="relative">
              <Link
                to={{
                  pathname: location.pathname,
                  search: location.search,
                  hash: `#${item.id}`,
                }}
                data-toc-id={item.id}
                aria-current={active ? 'location' : undefined}
                onClick={() => {
                  document.getElementById(item.id)?.scrollIntoView()
                  onNavigate?.()
                }}
                className={`block py-1.5 pr-2 text-[0.95rem] leading-snug transition-colors ${
                  depth === 2 ? 'pl-7' : 'pl-4'
                } ${
                  active
                    ? 'font-medium text-[var(--brand-ink)]'
                    : 'text-soft hover:text-ink'
                }`}
              >
                {item.title}
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function LessonToc({
  items,
  variant,
}: {
  readonly items: ReadonlyArray<TocItem>
  readonly variant: 'desktop' | 'mobile'
}) {
  const { t } = useLocale()
  const onThisPage = t('En aquesta pàgina', 'En esta página', 'On this page')
  const activeId = useActiveToc(items)
  const [open, setOpen] = useState(false)
  const mobileRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId),
  )
  const activeTitle = items[activeIndex]?.title ?? onThisPage

  useEffect(() => {
    if (!open || variant !== 'mobile') return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (
        target instanceof Node &&
        mobileRef.current !== null &&
        !mobileRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, variant])

  if (variant === 'mobile') {
    return (
      <div
        ref={mobileRef}
        className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur lg:hidden"
      >
        <button
          ref={triggerRef}
          type="button"
          className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left text-[0.95rem] leading-snug text-soft sm:px-6"
          aria-expanded={open}
          aria-controls="lesson-toc-popover"
          onClick={() => {
            setOpen((current) => !current)
          }}
        >
          <ProgressCircle value={activeIndex + 1} total={items.length} />
          <span className="num shrink-0 font-mono text-[0.82rem]">
            {activeIndex + 1}/{items.length}
          </span>
          {/* Every title shares one cell, so the bar is always as tall as the
              longest. If it grew with the current title, it would push the page,
              change the current section and shrink back, forever. */}
          <span className="grid min-w-0 flex-1 items-center text-ink">
            {items.map((item) => (
              <span key={item.id} className="invisible col-start-1 row-start-1">
                {item.title}
              </span>
            ))}
            <span className="col-start-1 row-start-1">
              {open ? onThisPage : activeTitle}
            </span>
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-4 shrink-0 transition-transform ${
              open ? 'rotate-180 text-[var(--brand-ink)]' : ''
            }`}
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {open ? (
          <div
            id="lesson-toc-popover"
            className="border-t border-line px-4 sm:px-6"
          >
            <TocList
              items={items}
              activeId={activeId}
              onNavigate={() => {
                setOpen(false)
              }}
            />
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <nav
      aria-label={onThisPage}
      className="sticky top-6 hidden h-[calc(100svh-3rem)] flex-col pt-10 lg:flex"
    >
      <div className="mb-3 flex items-center gap-2.5 text-soft">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 shrink-0"
          aria-hidden="true"
        >
          <path d="M15 12H3" />
          <path d="M17 18H3" />
          <path d="M21 6H3" />
        </svg>
        <p className="text-[0.95rem] font-medium">{onThisPage}</p>
      </div>
      <TocList items={items} activeId={activeId} />
    </nav>
  )
}
