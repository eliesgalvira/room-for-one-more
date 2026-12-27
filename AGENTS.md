# AGENTS

Read `PRODUCT.md` and `DESIGN.md` before changing anything a reader sees.

## Code

- `src/domain/`: the engines, pure functions. `domain.test.ts` checks them against known results.
- `src/figures/`: one file per lesson. Readouts come from the engine, never typed by hand.
- `src/content/drills/`: problem generators. The seed is in the URL, so a link gives the same numbers.
- `src/content/mock.ts`: which problems a mock final has and their marks.
- `src/pages/`: one file per route. `render-smoke.test.tsx` renders them all.

## Rules

- Never commit course material: slides, exam statements, marks or names. Write your own.
- No `as` casts, no `localStorage`. Local imports carry `.ts` or `.tsx`.
- LaTeX goes through `Eq`, `P` or `T`. In JSX, wrap text with braces in a `tex` template string.

## Checks

- `pnpm run check` and `pnpm run build`.
- With `pnpm preview` running: `pnpm run walk` visits every page at three widths in both themes and presses every control. `node scripts/flows.ts` sits a mock final.
