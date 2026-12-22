# Progress

Read this file, `DECISIONS.md` and `design.md`.

## Where things stand

Phases 2, 3 and 4 are built and committed locally: the foundation, the daily loop and every tab. Nothing is pushed or deployed. It runs with sample data now. Real accounts wait for the owner to do `SETUP.md`.

## What exists

| Part | Where |
| --- | --- |
| Days, streaks, scores, money, timer, next thing | `src/lib/` (`day`, `trackers`, `money`, `timer`, `next`, `board`) |
| Every table, once | `src/lib/schema.ts`, matched to `supabase/migrations/` by a test |
| Offline store and sync | `src/lib/store.ts`, `remote.ts`, `session.tsx` |
| The ring | `src/living/stage.ts`, placed by `RingSlot` in `src/components/living.tsx` |
| Today, focus, closing the day, shell, accounts | `src/components/` |
| One file per tab, with their shared CSS | `src/areas/` |
| The sums behind Insights | `src/areas/measures.ts` |
| Adding and editing sheets, quick add, search | `src/components/sheets.tsx`, `editor.tsx`, `add.tsx` |
| Graphs | `src/components/charts.tsx` |
| Widgets | `src/widgets/registry.tsx` |
| Presets and sample data | `src/presets/` |

## Run it

    npm install
    npm run build
    npm run serve          then open http://localhost:4173

`npm run dev` works too. In the sample, `?now=2026-12-22T17:35` on the address sets the clock.

## Check it

    npm test               rules, security rules, sync (about 10 to 30 s)
    npm run check:app      build first. Access, keyboard, sizes, no WebGL, reduced motion, speed, and the main flow of each tab. Name groups to run a few: `node scripts/check-app.mjs journal money`
    npm run test:e2e       two people and two devices in Chrome (about 40 s). Removes out/, so build again after

Run them one at a time. Together they starve this laptop and time out.

## Proved in Phases 3 and 4

- 165 unit tests, including repeats with "all following", back-filling, the daily question over 400 days, bills on the 31st, and the sums behind each graph.
- In Chrome: journal text survives a reload straight after a keystroke and leaving the page; a gym set survives a reload; hidden amounts stay hidden on Money, Insights and Today; undo works for spending, quick add and a dragged task; one tap changes a habit.
- axe finds nothing on any tab, the closing sheet, the weekly review or a gym session. No sideways scroll or cut text from 320 to 1920 px on any tab.
- Slow phone, two years of data: habits usable in 2.37 s with nothing else running. The same build measures up to 3.2 s when the laptop is busy, so measure it alone. Side by side with the Phase 2 build it is no slower.

## Proved in Phase 2

- For all 25 tables: the owner reads a row; a second person and a visitor cannot read, change, delete, forge or adopt it, or hang a child row from it.
- A tick made offline on a phone-sized browser reached a laptop-sized one after reconnecting, and a second account never saw it.
- Latest edit wins, the journal keeps both versions, the same tick on two offline devices is one row, and one refused row does not block the rest.
- axe finds nothing on Today, focus, the closed day and every page. No sideways scroll or cut text from 320 to 1920 px.
- Two years of data on a throttled phone profile: habits usable in about 2.3 s (middle of five runs, some up to 2.8 s), a tick in about 40 to 100 ms.

## Not proved

- The real Supabase, its email, and password reset end to end.
- A real phone, Safari, Firefox, a screen reader by ear, and how the focus sounds sound.
- A quick tap in the middle of a habit row on a phone lands on "Just 10 min". Watch for this in real use.

## Next

1. The owner does `SETUP.md`. Then run the two-person check by hand on the real project.
2. Phase 5: arrange mode, the full tracker builder, custom pages, first-run setup, export and import.
3. Phase 6: the landing page and final polish.

## Traps already hit

- Never let two animation loops run, and clamp a frame's time step at zero. See `loop` in `stage.ts`.
- React's strict mode mounts twice in development. The canvas is made inside the effect, because a disposed one cannot be used again.
- `npm run test:e2e` builds a copy that points at the test database. It deletes `out/` so that copy can never be published.
- Phase 1 studies live in `studies/`, with their own tools in `.tools/`.
- Never link `node_modules` into another folder. `git worktree remove` follows the link and empties the real one. If it happens, `npm ci` puts it back.
- Import checks from `src/lib/z.ts`, not `zod`, in anything the first screen loads.
- Run the browser check groups one after another. Several at once time out or crash the test browser, and mean nothing.
