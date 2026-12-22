"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { APP_NAME } from "@/lib/config";
import { applyDevice } from "@/lib/device";
import { leave, SessionProvider, useSession, useSyncStatus } from "@/lib/session";
import { BoardProvider, useToday } from "./board";
import { ClosingProvider } from "./closing";
import { EditorProvider, useEditor } from "./editor";
import { FocusProvider } from "./focus";
import { Icon } from "./icons";
import { Living } from "./living";
import { Sheet, Toasts } from "./ui";

export const Waiting = ({ note }: { note?: string }) => <div className="app" aria-busy={!note}><div className="nav" aria-hidden="true" /><main id="main"><section className="room today waiting"><p className="soft" role="status">{note ?? "Opening your day"}</p></section></main></div>;
export function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter(), away = useCallback(() => router.replace("/"), [router]);
  useEffect(() => { applyDevice(); }, []);
  return <SessionProvider waiting={<Waiting />} away={away}><Toasts><Living><BoardProvider waiting={n => <Waiting note={n} />}><FocusProvider><ClosingProvider><EditorProvider><Frame>{children}</Frame></EditorProvider></ClosingProvider></FocusProvider></BoardProvider></Living></Toasts></SessionProvider>;
}
export const hrefOf = (p: { slug: string; id: string; kind: string }) => (p.kind === "custom" ? `/app/page/?id=${p.id}` : p.slug === "today" ? "/app/" : `/app/${p.slug}/`);
export function syncText(s: { state: string; waiting: number; refused: number }, mode: string) {
  if (mode === "demo") return "Sample data, kept on this device."; if (mode === "own") return "Kept in this browser only."; const n = s.waiting === 1 ? "1 change" : `${s.waiting} changes`;
  if (s.refused) return s.refused === 1 ? "1 change was not accepted. See settings." : `${s.refused} changes were not accepted. See settings.`;
  if (s.state === "signin") return "Sign in again to sync."; if (s.state === "offline") return s.waiting ? `No connection. ${n} kept here.` : "No connection. Nothing is waiting."; return s.waiting || s.state === "syncing" ? "Saving" : "Saved on all your devices.";
}
function Links({ onGo, className, from = 0, phone = false }: { onGo?: () => void; className?: string; from?: number; phone?: boolean }) {
  const { pages } = useToday(), path = usePathname(), id = useSearchParams().get("id"), list = pages.filter(p => !p.hidden).sort((a, b) => a.position - b.position);
  const here = (p: (typeof list)[number]) => (p.kind === "custom" ? path.startsWith("/app/page") && id === p.id : path === hrefOf(p));
  return <>{list.map((p, i) => i < from ? null : <li key={p.id} className={!phone && i > 3 ? "lap" : className}><Link href={hrefOf(p)} prefetch={false} aria-current={here(p) ? "page" : undefined} onClick={onGo}><Icon name={p.icon} />{p.title}</Link></li>)}</>;
}
function Frame({ children }: { children: React.ReactNode }) {
  const { mode, store } = useSession(), status = useSyncStatus(), path = usePathname(), [more, open] = useState(false), edit = useEditor(), demo = mode === "demo", text = syncText(status, mode), id = "main";
  const shut = useCallback(() => open(false), []);
  return <><a className="skip" href="#main">Skip to the page</a><div className="app">
    <nav className="nav" aria-label="Pages" data-depth="1"><p className="railfoot brand wide">{APP_NAME}</p>
      <button className="railfoot addbtn" onClick={() => edit({ t: "add" })} title="Ctrl K" aria-keyshortcuts="Control+K Meta+K"><Icon name="plus" size={20} />Add or find</button>
      <ul><Suspense><Links /></Suspense><li className="pho"><button onClick={() => open(true)} aria-haspopup="dialog"><Icon name="more" />More</button></li></ul>
      <div className="railfoot foot"><Link href="/app/settings/" prefetch={false} aria-current={path === "/app/settings/" ? "page" : undefined}><Icon name="settings" />Settings</Link><p role="status">{text}</p>{demo && <button className="textlink" onClick={() => leave(store, "demo")}>Remove sample data</button>}</div></nav>
    <main id={id} tabIndex={-1}>{children}{demo && <p className="foot phonefoot" data-depth=".9">{text} <button className="textlink" onClick={() => leave(store, "demo")}>Remove sample data</button></p>}{!demo && <p className="foot phonefoot" data-depth=".9">{text}</p>}</main></div>
    <button className="fab" data-depth="1" onClick={() => edit({ t: "add" })} aria-label="Add or find"><Icon name="plus" size={26} /></button>
    <Sheet open={more} onClose={shut} title="More"><ul className="morelist"><Suspense><Links onGo={shut} from={4} phone /></Suspense><li><Link href="/app/settings/" prefetch={false} onClick={shut}><Icon name="settings" />Settings</Link></li></ul><Link className="textlink topgap" href="/app/settings/#pages" prefetch={false} onClick={shut}>Change the pages and their order</Link></Sheet></>;
}
/** The blue header on every page but Today, with the ring docked small in the corner. */
export { PageHead } from "./pagehead";
