"use client";
import Link from "next/link";
import { useToday } from "@/components/board";
export function ReadingNow() {
  const b = useToday().books.filter(x => x.status === "now").sort((a, c) => a.position - c.position)[0];
  if (!b) return <><h2>Reading now</h2><p className="push">No book on the go.</p><Link className="btn solid self topgap" href="/app/reading/" prefetch={false}>Open your shelf</Link></>;
  const k = b.total ? Math.min(1, b.done / b.total) : 0;
  return <><h2>Reading now</h2><p className="wide booktitle push">{b.title}</p>{b.author && <p>{b.author}</p>}<div className="pagesbar" role="img" aria-label={`${b.unit} ${b.done} of ${b.total}`}><i style={{ transform: `scaleX(${k})` }} /></div><p className="num segtext">{b.unit === "percent" ? `${b.done}% through` : `${b.unit === "chapter" ? "Chapter" : "Page"} ${b.done} of ${b.total}`}</p></>;
}
