"use client";
import { useEffect } from "react";
import { APP_NAME } from "@/lib/config";
import { useToday } from "./board";
import { RingSlot } from "./living";
export function PageHead({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
  const t = useToday(); useEffect(() => { document.title = `${title} | ${APP_NAME}`; }, [title]);
  return <section className="room page-room" data-room><div data-depth=".4"><h1 className="wide">{title}</h1>{note && <p className="soft">{note}</p>}{children}</div><RingSlot className="docked" acts={t.acts} history={t.history} label={`Today's ring: ${t.done} of ${t.due} done.`} /></section>;
}
