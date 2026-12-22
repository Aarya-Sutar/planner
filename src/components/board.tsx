"use client";
import { createContext, lazy, Suspense, useContext, useEffect, useMemo } from "react";
import { buildBoard, type Board } from "@/lib/board";
import type { Clock, Day } from "@/lib/day";
import type { Row } from "@/lib/schema";
import { useClock, useProfile, useRows, useSession, useSyncStatus } from "@/lib/session";
import { useLiving } from "./living";
const Start = lazy(() => import("./start").then(m => ({ default: m.Start })));
export interface Today extends Board { day: Day; min: number; clock: Clock; profile: Row<"profiles">; trackers: Row<"trackers">[]; entries: Row<"entries">[]; pages: Row<"pages">[]; widgets: Row<"widgets">[]; books: Row<"reading_items">[]; closes: Row<"day_closes">[] }
const Ctx = createContext<Today | null>(null);
export const useToday = () => { const t = useContext(Ctx); if (!t) throw Error("no board"); return t; };

/** Reads the rows once, works out the day once, and tells the ring. Every page and widget uses this. */
export function BoardProvider({ children, waiting }: { children: React.ReactNode; waiting: (note?: string) => React.ReactNode }) {
  const { profile, ready, isNew } = useProfile(), { day, min, clock } = useClock(), { mode, store } = useSession(), sync = useSyncStatus(), { stage } = useLiving();
  const trackers = useRows("trackers"), entries = useRows("entries"), tasks = useRows("tasks"), events = useRows("events"), focus_sessions = useRows("focus_sessions"), transactions = useRows("transactions"), bills = useRows("bills"), day_closes = useRows("day_closes"), pages = useRows("pages"), widgets = useRows("widgets"), books = useRows("reading_items");
  const board = useMemo(() => trackers && entries && tasks && events && focus_sessions && transactions && bills && day_closes ? buildBoard({ trackers, entries, tasks, events, focus_sessions, transactions, bills, day_closes }, day, min, clock, profile) : null, [trackers, entries, tasks, events, focus_sessions, transactions, bills, day_closes, day, min, clock, profile]);
  useEffect(() => { if (stage && board) { stage.setHistory(board.history); stage.setDay(board.acts, min, board.due ? board.done / board.due : 0, !!board.closed); } }, [stage, board, min]);
  if (!ready || !board || !pages || !widgets || !books) return waiting();
  // Only a finished sync proves that someone is new; before that they may simply be on a new device.
  // One is enough: asking for "synced" right now would take the questions away each time a later sync starts.
  if (isNew && mode !== "demo") return mode === "own" || store.caughtUp ? <Suspense fallback={waiting()}><Start day={day} /></Suspense> : waiting(sync.state === "syncing" ? undefined : "This device needs a connection the first time, to fetch your planner.");
  return <Ctx value={{ ...board, day, min, clock, profile, trackers: trackers!, entries: entries!, pages, widgets, books, closes: day_closes! }}>{children}</Ctx>;
}
