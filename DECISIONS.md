# Decisions

## Phase 6, the front page and polish

- **The front page is the product, not a picture of it.** You can tick, miss a day, start a session and close a day on it, with a made-up day that is never saved.
- **One ring moves down the page** instead of a new picture per section. It travels only between two places both on screen, so it never covers words.
- **"Sign up" depends on the database.** Until Supabase is connected the main button is "Start my own planner". After that it is "Create an account".
- **Hidden from search engines for now.** `LISTED` is false in `src/lib/config.ts`, because sign-up is not ready for strangers. See `LAUNCH_CHECKLIST.md`.
- **The words live in one file,** `src/content/site.ts`. A number may appear only if its source is listed there.
- **Ticks fill in 200 ms,** down from 420, as the brief asks. Other small motion is under 300 ms. See `review/MOTION_REVIEW.md`.
- **Saves go to the browser's storage together,** not one row at a time. All of a batch is kept, or none.
- **Early-loading files are renamed after a build on Windows.** Next names them wrongly there, so the browser could not find them.

Where this leaves the playbook:

- No benchmark or reference phase, as the brief says.
- No separate `DEVIATIONS.md`. This list does that job.
- "What each page does" shows about 100 words on one screen, against a guide of 80. It lists nine pages and replaces nine sections.
- Four font weights on the front page, against a guide of three. It is one variable file, so a weight costs nothing to load, and the look was already approved.

## Phase 5, make it yours

- **"Start my own" works without accounts.** The data stays in that browser, in its own database, and the menu says so. Without it nobody could use the planner for real until Supabase is set up. To move to an account later: save a copy, then bring it in.
- **Our own arranging** instead of a grid library. It shares its maths with the tiles already on the page, and works with keys and buttons as well as dragging.
- **Tiles flow in order;** a person sets order and size, never an exact cell. Nothing can overlap or leave the screen.
- **Phone and laptop layouts are separate,** as the brief asks. The bar says which one is being changed.
- **Every move is saved at once.** Done offers one Undo for the whole session.
- **Blank still has three tiles:** habits, top three and the end of the day. An empty Today gave a new habit nowhere to show.
- **A copy is one JSON file with every row,** checked row by row before anything is written. The sheet shows what would change first. "Add to mine" keeps the newer of two versions; "Replace mine" says what goes. Either can be undone.
- **No bringing a copy into the sample,** because the sample is made fresh every day.
- **Spreadsheet cells that start like a formula** are written as text, so a file cannot run anything in Excel.
- **Four wall colours,** blue by default. The coral button and the six area colours do not change with them.
- **A habit may take another area's colour** if its owner picks it. Until then it has its area's.

## Phases 3 and 4, every tab

- **The owner, 22 December 2026:** the look is good; fill in the other tabs. Phases 3 and 4 were built in one go for that reason.
- **Our own repeat rules** (`src/lib/repeat.ts`) instead of rrule. Daily, weekly, monthly and yearly with an end date are all the forms offer. An imported event that repeats in a way we cannot follow is added once, and the page says so.
- **Our own dragging on the calendar** instead of dnd-kit. Dropping on a time needs pixel to minute maths either way. Everything that can be dragged can also be opened and given a day.
- **A monthly thing on the 31st** falls on the last day of a short month, then goes back to the 31st.
- **Areas find their habit** (sleep, water, weight, reading) by a setting, or by the best fit in kind and name. `src/lib/links.ts`.
- **Moving money into a jar is not spending.** It shows in the jar and its chart, and does not count in spending graphs.
- **Hide amounts** covers every page, Insights and Today too. Hiding body numbers does the same for weight.
- **One journal row a day.** Each keystroke is also written to the device at once, so a crash between saves loses nothing.
- **186 questions, shuffled once per round,** so none comes back within 90 days.
- **Patterns** need 21 days that hold both things, always give the count, and never claim a cause. A weekly habit is left out, because it has no single day.
- **"Habits kept" leaves today out** until the day is over, so an unfinished day never looks like a bad one.
- **Weekly reviews are notes** with the tag `review` and the week's first day. No new table. The journal's note list and search leave them out.
- **The small build of the checking library** (`zod/mini`) on the first screen. It accepted and refused the same rows as the full one for every table.
- **Habits on a phone** put the name above seven squares of about 46 px, so one thumb can hit them.
- **Sound is made in the browser** (rain, brown noise, a bell). No audio files to download.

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

## After launch

- **Amounts get greens, light to strong,** as the owner asked: time at 1, 2 and 4 hours. This replaces the red to green steps for study in the exam preset. Other goals step at a quarter, a half and all of the goal; with no goal for a day, at what a full day has looked like. Anyone can pick other steps in the builder. The rules are in `src/lib/shade.ts`.
- **In the dark theme the strongest green is the brightest,** so more always stands out more. The amount is always written too.
- **A limit, such as junk food, uses the habit's own colour,** never green. More of it is not praise.
- **Time counted in hours is never filled by one tap.** A goal of an hour or more asks how long, because a tap used to claim the whole goal and spoil the graph.
- **The end of the day asks for one total per habit.** Timer minutes are already in the box, and only the difference is saved. An empty box changes nothing.
- **With one habit, the line above the squares shows its real amount** and the goal. With several it shows the share kept.

## Open

1. TODO: the product's name. `APP_NAME` is "Planner" until then.
2. TODO: confirm the six area colours in `design.md`.
3. Opening the app from cold with no connection needs a service worker, which the brief does not ask for. An open tab works offline today.
4. TODO: the real web address, `SITE_URL` in `src/lib/config.ts`. The sharing picture needs it.
5. TODO: the Cloudflare project name in `wrangler.jsonc`.
