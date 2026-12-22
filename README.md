# Planner

**A day planner that survives a bad week.** Calendar, tasks, habits, health, focus, money, reading and a journal in one place, on your phone and your laptop.

![A sample day: ticking a habit, starting a focus session, then closing the day](docs/day.gif)

Each day is drawn as a ring, like the rings in a tree trunk. What you do lands on the ring at the hour you did it. When you close the day, it joins all the days before it.

## The idea

Most habit trackers count a streak. Miss one day and you are back to zero, and it is easy to give up.

This one keeps a score next to the streak. A missed day costs a few points, not everything. Two missed days in any 30 count as rest, and doing a small version of a habit still counts as a kept day.

![Two missed days in two weeks: a plain streak counter falls to 2 days, while this planner keeps the streak and the score only dips](docs/skip.webp)

There are no points, badges or leaderboards, and a missed day is never shown in red.

## What it does

| | |
| --- | --- |
| ![Today: one next thing, the day on a ruler, and the habits due](public/shots/today-laptop.webp) | ![Habits: a month of squares, with the share done each day above](public/shots/habits-laptop.webp) |
| **Today** picks one next thing and shows the habits due now. | **Habits** is a grid. Tap a square, or swipe across several. Below it, a year of days shows how much you did. |
| ![Money: what is safe to spend today, and how it was worked out](public/shots/money-laptop.webp) | ![Insights: a year of days, and what tends to happen together](public/shots/insights-laptop.webp) |
| **Money** shows what you can spend today, with this month's bills taken off. | **Insights** has a year of days, and what tends to happen together. |

- **Calendar:** day, week, month and agenda. Drag a task onto a day or an hour.
- **Health:** weight, and gym sessions that wait in a queue, so a missed day never breaks the plan.
- **Focus:** 25 and 5, 50 and 10, or a stopwatch, plus guided breathing.
- **Reading:** when you will finish at this pace, and what to revise next.
- **Journal:** one question a day from 186, and room to write freely.
- **Quick add:** type "gym 4pm tomorrow" or "chai 20" and it knows what you mean.
- **Yours to change:** rename, move or hide any page or tile, and make your own habits and pages. Hiding never deletes.

The phone has its own layout.

<p>
  <img src="public/shots/today-phone.webp" width="32%" alt="Today on a phone">
  <img src="public/shots/calendar-phone.webp" width="32%" alt="Calendar on a phone">
  <img src="public/shots/journal-phone.webp" width="32%" alt="Journal on a phone">
</p>

Everything in these pictures is sample data.

## Run it

You need [Node.js](https://nodejs.org) 22.

```bash
git clone https://github.com/Aarya-Sutar/planner.git
cd planner
npm install
npm run build
npm run serve
```

Then open http://localhost:4173. It works straight away without an account: look around with sample data, or start your own planner, which is kept in that browser.

For accounts and syncing between devices, connect a free [Supabase](https://supabase.com) project. [SETUP.md](SETUP.md) has the steps.

## How it works

It is a static website with no server of its own. Supabase handles accounts and stores the data.

- **Saved on the device first.** Every change goes into the browser's own database, then syncs, so an open tab keeps working without a connection.
- **When two devices disagree,** the latest edit wins. The journal keeps both versions, so no writing is lost.
- **Each person sees only their own data.** The database enforces this on every table, and tests check it.
- **One 3D ring.** It is drawn with hand-written WebGL and moves between pages. A flat drawing takes its place where WebGL is missing.

Built with Next.js, React, TypeScript, Tailwind CSS, IndexedDB and Supabase.

| Folder | What is in it |
| --- | --- |
| `src/lib` | The rules: days, streaks, scores, money, sync |
| `src/areas` | One file for each page |
| `src/widgets` | The tiles, and arranging them |
| `src/living` | The ring |
| `supabase/migrations` | Tables and security rules |

## Tests

```bash
npm test             # rules, security and sync
npm run check:app    # the built app in Chrome: every page, keyboard, screen sizes, accessibility
npm run test:e2e     # two people and two devices, against a test server
```

There are 195 unit tests and 20 groups of browser checks. [QA_REPORT.md](QA_REPORT.md) has the results, including what falls short.

## Not ready yet

- Journal entries are private from other users, but they are not encrypted. Whoever runs the database could read them.
- It has not been tested on a real iPhone. The sample data was slow to open the first time in Safari's engine on Windows.
- Opening it from cold needs a connection.

[LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) lists what has to happen before it is open to everyone.

## More

[DECISIONS.md](DECISIONS.md) explains the choices behind it, and [design.md](design.md) the look.
