"use client";
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { dayName } from "@/lib/day";
import { stableId } from "@/lib/id";
import { useSession } from "@/lib/session";
import { useToday } from "./board";
import { useLiving } from "./living";
import { Sheet } from "./ui";
export const closeId = (day: string) => stableId("close", day);
const Evening = lazy(() => import("./dayends").then(m => ({ default: m.EveningForm }))), Morning = lazy(() => import("./dayends").then(m => ({ default: m.MorningForm })));
const Ctx = createContext<{ close: () => void; plan: () => void }>({ close() {}, plan() {} });
/** Opens the two short routines at either end of the day. */
export const useDayEnds = () => useContext(Ctx);
/** Closing the day: bark closes over today's ring and it joins the rest. Saved before anything moves, and any tap skips to the end. */
export function ClosingProvider({ children }: { children: React.ReactNode }) {
  const { store } = useSession(), { stage } = useLiving(), t = useToday(), fresh = useRef(t), [step, set] = useState<"off" | "moving" | "done">("off"), [sheet, open] = useState<"" | "close" | "plan">(""), btn = useRef<HTMLButtonElement>(null), name = dayName(t.day).weekday;
  useEffect(() => { fresh.current = t; });
  const seal = async () => {
    await new Promise(r => setTimeout(r, 60)); const t = fresh.current;      // what was just written down belongs to this day
    open(""); set("moving"); await store.save("day_closes", { id: closeId(t.day), day: t.day, done: t.done, due: t.due, closed: true, acts: t.acts.map(a => [Math.round(a.start), Math.round(a.end), a.area]) });
    if (stage) stage.seal(() => set("done")); else set("done");
  };
  const leave = () => { set("off"); stage?.leaveSeal(); }, shut = useCallback(() => open(""), []), value = useMemo(() => ({ close: () => open("close"), plan: () => open("plan") }), []);
  useEffect(() => { if (step === "done") btn.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => { if (step === "off") return; const k = (e: KeyboardEvent) => { if (e.key === "Escape" || (step === "moving" && (e.key === "Enter" || e.key === " "))) { e.preventDefault(); if (step === "moving") stage?.skip(); else leave(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  return <Ctx value={value}><div inert={step !== "off"} style={{ display: "contents" }}>{children}</div>
    <Sheet open={sheet === "close"} onClose={shut} title={`Close ${name}`} leave="Not yet"><Suspense fallback={<p className="soft">One moment</p>}><Evening onSeal={seal} /></Suspense></Sheet>
    <Sheet open={sheet === "plan"} onClose={shut} title="Pick three things" leave="Not now"><Suspense fallback={<p className="soft">One moment</p>}><Morning onDone={shut} /></Suspense></Sheet>
    <div className={`scene seal ${step !== "off" ? "on" : ""} ${step === "done" ? "shown" : ""}`} role="dialog" aria-modal="true" aria-label={`${name} is closed`} hidden={step === "off"} onClick={() => step === "moving" && stage?.skip()}>
      {step === "done" && <><h2 className="wide">{name} is closed</h2><p>{t.done ? `${t.done} of ${t.due} done. ` : "A quiet day still adds a ring. "}That makes {t.dayNumber} {t.dayNumber === 1 ? "day" : "days"} in your ring.</p><button ref={btn} className="btn act" onClick={leave}>Good night</button></>}
    </div></Ctx>;
}
