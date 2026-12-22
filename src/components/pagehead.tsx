"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { APP_NAME } from "@/lib/config";
import { pageName } from "@/lib/pages";
import { useToday } from "./board";
import { RingSlot } from "./living";
export function PageHead({ title: plain, tab: own, note, foot, children, className = "" }: { title: string; tab?: string; note?: React.ReactNode; foot?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  const t = useToday(), slug = usePathname().split("/")[2] ?? "", title = plain.toLowerCase() === slug ? (pageName(t.pages, slug) ?? plain) : plain, tab = own ?? title; useEffect(() => { document.title = `${tab} | ${APP_NAME}`; }, [tab]);
  return <section className={`room page-room ${foot ? "footed" : ""} ${className}`} data-room><div className="headbody" data-depth=".4"><h1 className="wide">{title}</h1>{note && <p className="soft">{note}</p>}{children}</div><RingSlot className="docked" acts={t.acts} history={t.history} label={`Today's ring: ${t.done} of ${t.due} done.`} />{foot && <div className="headfoot" data-depth=".4">{foot}</div>}</section>;
}
