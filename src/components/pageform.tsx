"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveUndo, undoAll } from "@/lib/actions";
import { newId } from "@/lib/id";
import { PAGES } from "@/lib/pages";
import type { Row } from "@/lib/schema";
import { useSession } from "@/lib/session";
import { useToday } from "./board";
import { IconPick } from "./builder";
import { Text, Toggle } from "./form";
import { useToast } from "./ui";
export function PageForm({ row, done }: { row?: Row<"pages">; done: () => void }) {
  const { store } = useSession(), t = useToday(), say = useToast(), router = useRouter(), [title, a] = useState(row?.title ?? ""), [icon, b] = useState(row?.icon ?? "page"), [hidden, c] = useState(row?.hidden ?? false), [error, fail] = useState(""), mine = row ? t.widgets.filter(w => w.page_id === row.id) : [], own = !row || row.kind === "custom";
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (!title.trim()) return fail("Give the page a name."); const id = row?.id ?? newId(), undo = await saveUndo(store, "pages", { id, title: title.trim(), icon, hidden, ...(row ? {} : { kind: "custom" as const, position: Math.max(0, ...t.pages.map(p => p.position)) + 1 }) }); done(); if (!row) router.push(`/app/page/?id=${id}`); say(row ? "Saved." : `${title.trim()} is ready. Add some tiles to it.`, row ? undo : undefined); };
  const remove = async () => { const w = await store.remove("widgets", ...mine.map(x => x.id)), p = await store.remove("pages", row!.id); done(); if (location.pathname.startsWith("/app/page")) router.push("/app/"); say(`${row!.title} removed. What you track is still here.`, undoAll(p, w)); }, plain = row && PAGES.find(p => p[0] === row.slug)?.[1];
  return <form className="gap" onSubmit={save}><Text label="Name" value={title} set={x => { a(x); fail(""); }} maxLength={40} autoFocus={!row} aria-invalid={!!error} />{error && <p role="alert">{error}</p>}{plain && title.trim() !== plain && <button type="button" className="textlink self tight" onClick={() => a(plain)}>Call it {plain} again</button>}
    <IconPick value={icon} set={b} />{row && row.slug !== "today" && <Toggle label="Show it in the menu" hint="Hiding a page keeps everything in it." on={!hidden} set={v => c(!v)} />}
    <button className="btn act">{row ? "Save" : "Make the page"}</button>{row && own && <details className="more"><summary>Remove this page</summary><p className="soft">This removes the page{mine.length ? ` and its ${mine.length === 1 ? "tile" : `${mine.length} tiles`}` : ""}. Your habits and entries stay.</p><button type="button" className="btn plain" onClick={remove}>Remove {row.title}</button></details>}</form>;
}
