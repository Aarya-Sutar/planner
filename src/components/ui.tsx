"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
const ToastCtx = createContext<(text: string, undo?: () => unknown) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function Toasts({ children }: { children: React.ReactNode }) {
  const [t, set] = useState<{ text: string; undo?: () => unknown } | null>(null), [on, show] = useState(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = useCallback((text: string, undo?: () => unknown) => { set({ text, undo }); show(true); clearTimeout(timer.current); timer.current = setTimeout(() => show(false), undo ? 7000 : 3500); }, []);
  useEffect(() => { const f = (e: PromiseRejectionEvent) => { console.error(e.reason); say("That did not save. Try once more."); }; addEventListener("unhandledrejection", f); return () => removeEventListener("unhandledrejection", f); }, [say]);      // no failed save goes by in silence
  return <ToastCtx value={say}>{children}<div className={`toast ${on ? "on" : ""}`} role="status">{on && t && <><span>{t.text}</span>{t.undo && <button onClick={() => { t.undo!(); show(false); }}>Undo</button>}</>}</div></ToastCtx>;
}
/** A sheet from the bottom on a phone and from the side on a laptop. The browser keeps focus inside it and returns it after. */
export function Sheet({ open, onClose, title, children, className = "", bare = false, leave = "Close" }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; className?: string; bare?: boolean; leave?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); else if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} className={`sheet ${className}`} aria-label={title} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose(); }}>{!bare && <div className="sheethead"><h2 className="wide" tabIndex={-1} autoFocus>{title}</h2><button className="btn plain" onClick={onClose}>{leave}</button></div>}{open && children}</dialog>;
}
