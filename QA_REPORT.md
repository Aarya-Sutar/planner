# Test report, Phase 6

Measured on this laptop on 22 December 2026, on the built site with sample data.

## Results

| Check | Result |
| --- | --- |
| Unit tests, including the security rules | 195 pass |
| Two people and two devices in Chrome | Pass, against a test server, not the real Supabase |
| Browser checks, 20 groups | All pass |
| axe accessibility check | Finds nothing on the front page or the planner |
| Screen sizes | Front page at 10 sizes, planner from 320 to 1920 px. No sideways scroll |
| Front page words | 578 words, 5/5 (4/5 for the first draft) |
| Setup, front page to a useful Today | 1.9 to 2.3 s by script. No person has been timed |
| Slow phone, two years of data | Habits usable in 2.4 s, a tick shows in 44 to 65 ms, 226 KB of script |
| 21st design check | No findings on the front page parts sent to it |

## Lighthouse, front page on a phone

| | Last four runs | Goal |
| --- | --- | --- |
| Performance | 83 to 100 (99, 83, 100, 83) | 95 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 69 | 95 |
| Largest paint | 1.1 s | |
| Layout shift | 0 | |

- **Performance misses the goal in some runs.** Those runs have one pause of about 0.9 s that Lighthouse cannot tie to any script. An earlier batch of six ran from 77 to 100, five of them 95 or more. The pause also appeared with the 3D ring turned off.
- **SEO is low on purpose.** The only failing item is that the site asks not to be listed. It goes away with `LISTED`.

## Design linters

Hallmark: 80 failures in the first count, 7 left. All are accepted:

| Left | Why |
| --- | --- |
| No Hallmark stamp on 3 style files | They belong to the app. The stamp is on the front page's file |
| Two sticky bars in one file | They are on different pages and never meet |
| Contrast on "Read" and "20 pages" (2) | False alarm. It compared the word with its own hidden copy. The real text is dark on near-white |
| 100 words on one screen | The list of nine pages. See `DECISIONS.md` |

Unslop, one polish pass: no emoji, glows, gradient washes, capitals, hype words or looping motion. It would use lighter headings. They stay, because the look was approved.

Motion: `review/MOTION_REVIEW.md`.

## Contrast

Text needs 4.5.

| Pair | Ratio |
| --- | --- |
| Text on the page, light and dark | 14.9 and 16.7 |
| Quiet text on the page, light | 6.2 |
| Quiet text on tiles, dark | 7.8 |
| White, and quiet text, on the blue wall | 8.5 and 5.6 |
| Coral button | 7.4 |
| Text on area colours | Money 5.0, health 5.5, focus 5.8, journal 6.5, tasks 9.3, reading 9.7 |

## Fixed in this phase

- Early-loading files were missing in builds made on Windows.
- The ring crossed the questions while travelling on the front page.
- On a phone, the ring ran off the edge of Insights.
- Undo said it was done before it was saved. Loading a page straight after lost it in 5 of 18 tries. The message now waits, and 60 tries lost none.
- The first draft promised a streak never ends. It can, so the line was rewritten.

## Known problem

**The sample is slow to open the first time in Safari's engine: 19.6 s here,** then 0.3 s after that. Your own planner opens in about 2 s. Storage on the Windows version of that engine is slow, and I can't tell from here whether an iPhone is the same.

## Not tested

- A real phone, real Safari, or Firefox (the copy installed here will not start).
- A screen reader by ear, and the sounds.
- The real Supabase, sign-up on it, and the password reset email.
- Deploying to Cloudflare.
- Setup timed with a person.
