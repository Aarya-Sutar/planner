"use client";
import { useEffect } from "react";
import { APP_NAME } from "@/lib/config";
import { useToday } from "./board";
import { RingSlot } from "./living";
export function PageHead({ title, tab = title, note, children, className = "" }: { title: string; tab?: string; note?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  const t = useToday(); useEffect(() => { document.title = `${tab} | ${APP_NAME}`; }, [tab]);
  return <section className={`room page-room ${className}`} data-room><div className="headbody" data-depth=".4"><h1 className="wide">{title}</h1>{note && <p className="soft">{note}</p>}{children}</div><RingSlot className="docked" acts={t.acts} history={t.history} label={`Today's ring: ${t.done} of ${t.due} done.`} /></section>;
}
