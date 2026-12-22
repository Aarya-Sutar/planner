# Decisions

## Phase 2

- **The owner's answer to the second pass (22 December 2026).** Go ahead, with a new colour theme and a richer design. The green is gone.
- **Theme, my choice.** Chalk-line blue room, cool pale page, coral only for the next action and now, solid colours for the areas. Light and dark. One typeface, Mona Sans. See `design.md`.
- **Habits are planks** that flood with colour when tapped, with the last twelve times as bars. The small version fills half.
- **The small version keeps the day in full** for the score and streak. It only looks smaller.
- **Weekly habits do not use rest days.** The week already has slack.
- **A rest day protects the streak, but the score still dips.** The score stays honest.
- **Syncing is our own small engine** (`src/lib/store.ts`). TanStack Query reads from it. Its own offline cache cannot queue changes in parent-first order or keep both versions of a journal entry.
- **Dialogs use the browser's own `<dialog>`**, which already traps and returns focus, instead of Radix or Base UI.
- **dnd-kit, rrule and d3 are not installed yet.** Nothing uses them until phases 3 to 5.
- **Tested against real Postgres inside the test run** (PGlite) with a small stand-in for Supabase's web addresses. The SQL is the same files. It is not the real Supabase.
- **The security policy is written into each page** by `scripts/headers.mjs`, because the host's file cannot hold a different list per page. The host's file carries the rest.
- **A new account picks from four presets** on one plain screen. The full onboarding is Phase 5.
- **Pages not built yet** show what the foundation records and say what is still to come.

## Phase 1

- **The owner's answer to the first three studies (22 December 2026).** None as they were. Growth rings is the direction. The ring clock is good but must not be big, and the page design had to improve. Instrument and Terrain are dropped.
- **Second pass, my choices.** Dark green panel, near-white page, one honey accent only for the next action and for now. One typeface, Schibsted Grotesk, open licence and embedded. The ring is about 210 px on a laptop and 125 px on a phone. The day runs along a straight strip, so the ring no longer has to explain the hours.

- **Sample data.** Generic and the same in all three studies: Tuesday 22 December, 3 of 8 done, 142 earlier days. Nothing about a real person.
- **Sample clock.** Starts at 5:35 pm and moves on by a thing's length when it is ticked, so each tick lands in a new place.
- **Study tool.** "Run 60 times faster" in focus is for reviewing only and must not reach the product.
- **One colour mode each.** A and B are light, C is dark. The chosen direction gets both in Phase 2.
- **Type.** A: Piazzolla and Alegreya Sans. B: B612 and B612 Mono. C: Georama. All open licence and embedded.
- **Terrain on phones** shows one month, not two, so the hills stay readable at 390 px.
- **Two extra lines of copy** use "stamped" and "part of the range". A light day gets a kind sentence and never red.

## Open

1. TODO: the product's name. `APP_NAME` is "Planner" until then.
2. TODO: confirm the six area colours in `design.md`.
3. TODO: pick the colour for a study day under 4 hours. It is neutral grey now.
4. Opening the app from cold with no connection needs a service worker, which the brief does not ask for. An open tab works offline today. Worth adding in Phase 3?
