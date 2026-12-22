"use client";
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState } from "react";
import type { Day } from "@/lib/day";
import type { New, Row, Tracker } from "@/lib/schema";
export type Target = { t: "add"; text?: string } | { t: "task"; row?: Row<"tasks">; draft?: New<"tasks"> } | { t: "event"; row?: Row<"events">; day?: Day; draft?: New<"events"> } | { t: "habit"; row?: Tracker; draft?: New<"trackers"> } | { t: "log"; row: Tracker } | { t: "page"; row?: Row<"pages"> };
const Ctx = createContext<(x: Target) => void>(() => {}), Sheets = lazy(() => import("./sheets"));
/** Opens any edit sheet from anywhere. The sheets load the first time one is asked for. */
export const useEditor = () => useContext(Ctx);
export function EditorProvider({ children }: { children: React.ReactNode }) {
  const [x, set] = useState<{ target: Target; n: number } | null>(null), [open, show] = useState(false), go = useCallback((target: Target) => { set(o => ({ target, n: (o?.n ?? 0) + 1 })); show(true); }, []), shut = useCallback(() => show(false), []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k" && !document.querySelector(".scene.on,dialog[open]")) { e.preventDefault(); go({ t: "add" }); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [go]);
  return <Ctx value={go}>{children}{x && <Suspense><Sheets target={x.target} n={x.n} open={open} onClose={shut} /></Suspense>}</Ctx>;
}
