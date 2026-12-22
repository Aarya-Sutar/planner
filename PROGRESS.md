# Progress

Read this file, `DECISIONS.md` and `design.md`.

## Where things stand

All six phases are built: the foundation, the daily loop, every tab, making it yours, and the front page. A Supabase project is connected and the first real account works. The site is not online yet. Without a database it runs with sample data, or "Start my own" gives a real planner kept in that browser only.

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
| Widgets | `src/widgets/registry.tsx`, less used ones in `more.tsx` |
| Arranging a page, adding a tile | `src/widgets/arrange.tsx`, `gallery.tsx`, the sums in `src/lib/layout.ts` |
| Making a habit, writing down any amount | `src/components/builder.tsx`, `log.tsx`, `howmuch.tsx` |
| The day calendar and its shades | `src/areas/daycal.tsx`, `src/lib/shade.ts` |
| Pages: names, order, new ones | `src/components/pagelist.tsx`, `pageform.tsx`, `src/lib/pages.ts` |
| First setup | `src/components/start.tsx` |
| Copies out and in | `src/components/data.tsx`, `src/lib/backup.ts` |
| Front page, and its words | `src/components/landing/`, `src/content/site.ts` |
| Front page pictures and films | `npm run pictures`, `npm run record` |
| Presets and sample data | `src/presets/`. Private ones go in `presets/personal/`, kept out of git |

## Run it

    npm install
    npm run build
    npm run serve          then open http://localhost:4173

`npm run dev` works too. In the sample, `?now=2026-12-22T17:35` on the address sets the clock.

## Check it

    npm test               rules, security rules, sync (about 10 to 30 s)
    npm run check:app      build first. Access, keyboard, sizes, no WebGL, reduced motion, speed, and the main flow of each tab. Name groups to run a few: `node scripts/check-app.mjs journal money`
                           Once .env.local is filled in, build a copy without accounts and set CHECK_DIR to its folder, so the checks never reach the real database
    npm run test:e2e       two people and two devices, and leaving the tab during setup, in Chrome (about 40 s). Removes out/, so build again after

    npm run copy:lint      the front page's words. `npm run copy:review` rebuilds the page that shows them

Run them one at a time. Together they starve this laptop and time out.

## Proved in Phase 6

The whole report is `QA_REPORT.md`.

- 195 unit tests, the two-device test and all 20 browser groups pass on the final build.
- Found by the owner on the first real account: leaving the tab during setup started the questions again. Coming back begins a sync, and the setup screen only showed while the status was "synced". Now one finished sync is enough. The earlier tests never left the tab at that point; one does now.
- The planner works in Safari's engine on Windows: ticking, focus, closing the day and every tab. The first opening of the sample is slow there.

## Proved in Phase 5

- 190 unit tests, including a copy going out and back unchanged, a damaged or foreign file being refused, and tiles never overlapping.
- In Chrome, from the front page to a useful Today in 1.7 s by script, with one habit dropped and one task typed. A person needs three taps and one line, but nobody has been timed.
- A whole exam-prep list, made by hand from Blank with no code: study with three colour steps, workout with choices, skincare in two parts, hairwash on set days, weight, junk food at most 3 a week, energy 1 to 5. Test marks and money put aside have their own tiles.
- Tiles move by mouse, finger, buttons and keys, resize by the corner or Shift and an arrow, and one Undo puts a whole session back. Phone and laptop keep separate layouts.
- A copy brought into an emptied browser gives back the pages, the habits and what was done.
- axe finds nothing in arrange mode, the gallery, the builder, setup, the import sheet, or any wall colour in light (laptop) and dark (phone). Compact keeps every target at 44 px.
- Slow phone, two years of data: habits usable in 2.32 s, a tick in 76 ms, 225 KB of script (220 before).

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
- Setup timed with a real person.
- A quick tap in the middle of a habit row on a phone lands on "Just 10 min". Watch for this in real use.

## Next

1. Put it online (`SETUP.md`, section 7). Then run the two-person check by hand on the real project.

## Traps already hit

- Never let two animation loops run, and clamp a frame's time step at zero. See `loop` in `stage.ts`.
- React's strict mode mounts twice in development. The canvas is made inside the effect, because a disposed one cannot be used again.
- `npm run test:e2e` builds a copy that points at the test database. It deletes `out/` so that copy can never be published.
- Phase 1 studies live in `studies/`, with their own tools in `.tools/`.
- Never link `node_modules` into another folder. `git worktree remove` follows the link and empties the real one. If it happens, `npm ci` puts it back.
- In a browser check, wait for scrolling to stop before measuring where a tile is, and wait for a tick to show before leaving the page.
- Import checks from `src/lib/z.ts`, not `zod`, in anything the first screen loads.
- Run the browser check groups one after another. Several at once time out or crash the test browser, and mean nothing.
