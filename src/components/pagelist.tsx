"use client";
/* The pages in the menu: their order, their names, which ones show, and new ones of your own. */
import { saveUndo } from "@/lib/actions";
import { useSession } from "@/lib/session";
import { useToday } from "./board";
import { useEditor } from "./editor";
import { Icon } from "./icons";
import { useToast } from "./ui";
export function PageList() {
  const { store } = useSession(), t = useToday(), edit = useEditor(), say = useToast(), list = [...t.pages].sort((a, b) => a.position - b.position), shown = list.filter(p => !p.hidden);
  const shift = async (i: number, by: number) => { const next = [...list], [p] = next.splice(i, 1); next.splice(i + by, 0, p); await saveUndo(store, "pages", ...next.flatMap((q, k) => (q.position === k ? [] : [{ id: q.id, position: k }]))); };
  const flip = async (id: string, title: string, hidden: boolean) => say(hidden ? `${title} is off the menu. Everything in it stays.` : `${title} is back in the menu.`, await saveUndo(store, "pages", { id, hidden }));
  return <><p className="soft">The first four sit at the bottom of the screen on a phone.</p><ol className="pagelist">{list.map((p, i) => { const at = shown.indexOf(p); return <li key={p.id} className={p.hidden ? "off" : ""}><Icon name={p.icon} /><span className="tname">{p.title}<span className="soft">{p.hidden ? "Hidden" : at < 4 ? "Phone bar" : "Under More"}</span></span>
    <button className="iconbtn" aria-label={`Move ${p.title} up`} disabled={!i} onClick={() => shift(i, -1)}><Icon name="up" /></button><button className="iconbtn" aria-label={`Move ${p.title} down`} disabled={i === list.length - 1} onClick={() => shift(i, 1)}><Icon name="down" /></button>
    {p.slug === "today" && p.kind === "builtin" ? <span className="iconbtn" /> : <button className="iconbtn" aria-label={p.hidden ? `Show ${p.title} in the menu` : `Hide ${p.title} from the menu`} onClick={() => flip(p.id, p.title, !p.hidden)}><Icon name={p.hidden ? "hide" : "show"} /></button>}
    <button className="iconbtn" aria-label={`Rename ${p.title} or change its icon`} onClick={() => edit({ t: "page", row: p })}><Icon name="journal" /></button></li>; })}</ol>
    <button className="btn solid self" onClick={() => edit({ t: "page" })}><Icon name="plus" size={18} />Make a page</button></>;
}
