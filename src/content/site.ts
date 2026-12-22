/* Every word on the front page. Change a line here and nothing else needs touching.
   After a change run: npm run copy:lint. A number may only appear in the copy if it is listed under facts, with where it comes from. */
import { hasBackend } from "@/lib/config";

export const facts: Record<string, string> = {
  "14": "days shown in the missed-day example",
  "30": "REST_WINDOW in src/lib/trackers.ts",
  "25": "focus lengths in src/areas/focus.tsx",
  "5": "focus lengths in src/areas/focus.tsx",
  "50": "focus lengths in src/areas/focus.tsx",
  "10": "focus lengths in src/areas/focus.tsx",
  "6": "part of the sample task's name, not a claim",
  "186": "questions in src/lib/prompts.ts, counted by a test",
};

export const site = {
  title: "A day planner that survives a bad week",
  description: "Plan the day, tick off habits, time your study, track money and keep a journal. Miss a day and you keep your progress.",
  hero: {
    title: "A planner that survives a bad week",
    lead: "Your whole day in one place. Miss a day and you keep your progress.",
    try: "Tap what you did today",
    note: "A sample day. Nothing here is saved.",
  },
  actions: {
    main: hasBackend ? "Create an account" : "Start my own planner",
    look: "Look around with sample data",
    open: "Open my planner",
    signIn: "Sign in",
  },
  skip: {
    title: "Skip a day and see what it costs",
    lead: "Here are the last 14 days of a daily habit. Tap any day to miss it.",
    plain: "A plain streak counter",
    ours: "This planner",
    why: "Two missed days in any 30 count as rest and keep your streak. Miss more and the streak starts again, but the score only dips.",
  },
  focus: {
    title: "Press start and everything else leaves",
    lead: "Only the task, the time and the ring stay. The ring fills as you work, and your time is saved for you.",
    action: "Try a 25 minute session",
    task: "Finish problem set 6",
  },
  pages: {
    title: "What each page does",
    list: [
      { slug: "today", area: "", name: "Today", line: "One next thing, the day on a ruler, and the habits due now." },
      { slug: "calendar", area: "tasks", name: "Calendar", line: "Drag a task onto a day, or onto an hour." },
      { slug: "habits", area: "health", name: "Habits", line: "Habits down the side, days across the top. Tap a square." },
      { slug: "health", area: "health", name: "Health", line: "Push, pull and legs wait in a queue, so a missed day never breaks the plan." },
      { slug: "focus", area: "focus", name: "Focus", line: "25 and 5, 50 and 10, or a stopwatch. Guided breathing too." },
      { slug: "money", area: "money", name: "Money", line: "What you can spend today, with this month's bills already taken off." },
      { slug: "reading", area: "reading", name: "Reading", line: "When you will finish at this pace, and what to revise next." },
      { slug: "journal", area: "journal", name: "Journal", line: "One question a day from 186, and room to write freely." },
      { slug: "insights", area: "focus", name: "Insights", line: "Every graph in one place, and what tends to happen together." },
    ],
  },
  yours: {
    title: "Start with a set, then change all of it",
    lead: "Pick one to see the habits it brings.",
    after: "Rename, move or hide anything, or make your own habits and pages. Hiding never deletes.",
    blank: { name: "Blank", about: "Empty pages. Add your first habit in three steps." },
  },
  know: {
    title: "Before you start",
    list: [
      { q: "Where is my data kept?", a: hasBackend ? "In your account, with a copy on each device you use." : "Only in this browser for now. Save a copy from Settings before clearing it." },
      { q: "Who can read my journal?", a: hasBackend ? "No other user. Whoever runs the database could, as entries are not encrypted yet." : "Anyone who can open this browser. Entries are not encrypted yet." },
      { q: "Does it work on a phone?", a: "Yes, with its own layout." },
      { q: "Will it nag me?", a: "No points, badges or leaderboards, and a missed day is never red." },
      { q: "Can I take my data out?", a: "Yes, all of it as one file, or one habit as a spreadsheet." },
    ],
  },
  night: {
    title: "Close the day and it becomes a ring",
    lead: "A full day is a wide ring. A hard day is a thin one, never a gap.",
    action: "Close this day",
    reopen: "Open it again",
    spans: [
      { key: "week", label: "Week", days: 7, says: "The last seven days. Each colour sits at the hour you did it." },
      { key: "month", label: "Month", days: 30, says: "A month. The thin rings near the middle were a hard week." },
      { key: "season", label: "Season", days: 90, says: "Three months. One hard week takes up very little room." },
      { key: "year", label: "Year", days: 365, says: "A year of days, and none of them missing." },
    ],
  },
  ask: { title: "Start with one habit", lead: "Setting up is one short page. You can change any of it later." },
};
