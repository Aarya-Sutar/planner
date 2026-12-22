"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { dayName } from "@/lib/day";
import { stableId } from "@/lib/id";
import { useSession } from "@/lib/session";
import { useToday } from "./board";
import { useLiving } from "./living";
export const closeId = (day: string) => stableId("close", day);
const Ctx = createContext<() => void>(() => {});
export const useClosing = () => useContext(Ctx);
/** Closing the day: bark closes over today's ring and it joins the rest. Saved before anything moves, and any tap skips to the end. */
export function ClosingProvider({ children }: { children: React.ReactNode }) {
  const { store } = useSession(), { stage } = useLiving(), t = useToday(), [step, set] = useState<"off" | "moving" | "done">("off"), btn = useRef<HTMLButtonElement>(null), name = dayName(t.day).weekday;
  const close = useCallback(async () => {
    set("moving"); await store.save("day_closes", { id: closeId(t.day), day: t.day, done: t.done, due: t.due, closed: true, acts: t.acts.map(a => [Math.round(a.start), Math.round(a.end), a.area]) });
    if (stage) stage.seal(() => set("done")); else set("done");
  }, [store, stage, t.day, t.done, t.due, t.acts]);
  const leave = () => { set("off"); stage?.leaveSeal(); };
  useEffect(() => { if (step === "done") btn.current?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => { if (step === "off") return; const k = (e: KeyboardEvent) => { if (e.key === "Escape" || (step === "moving" && (e.key === "Enter" || e.key === " "))) { e.preventDefault(); if (step === "moving") stage?.skip(); else leave(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  return <Ctx value={close}><div inert={step !== "off"} style={{ display: "contents" }}>{children}</div>
    <div className={`scene seal ${step !== "off" ? "on" : ""} ${step === "done" ? "shown" : ""}`} role="dialog" aria-modal="true" aria-label={`${name} is closed`} hidden={step === "off"} onClick={() => step === "moving" && stage?.skip()}>
      {step === "done" && <><h2 className="wide">{name} is closed</h2><p>{t.done ? `${t.done} of ${t.due} done. ` : "A quiet day still adds a ring. "}That makes {t.dayNumber} {t.dayNumber === 1 ? "day" : "days"} in your ring.</p><button ref={btn} className="btn act" onClick={leave}>Good night</button></>}
    </div></Ctx>;
}
