/** Nine seats, eight taken. */
export function Mark({ className }: { readonly className?: string }) {
  const at = (i: number) => 6 + i * 7.5
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="6" fill="#ffc900" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={at(i % 3)}
          y={at(Math.floor(i / 3))}
          width="5"
          height="5"
          rx="1"
          fill="#14181d"
        />
      ))}
      <rect
        x="21.75"
        y="21.75"
        width="3.5"
        height="3.5"
        rx=".6"
        fill="none"
        stroke="#14181d"
        strokeWidth="1.5"
      />
    </svg>
  )
}
