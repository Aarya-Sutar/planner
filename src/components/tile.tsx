"use client";
import { useSyncExternalStore } from "react";
import type { AreaName } from "@/lib/schema";
const q = "(max-width: 899px)", watch = (f: () => void) => { const m = matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
export const usePhone = () => useSyncExternalStore(watch, () => matchMedia(q).matches, () => false);
/** One surface on an area page. `w` is out of 12 on a laptop. */
export const Tile = ({ w = 12, h = 1, pw = 2, depth = 0.25, area, className = "", children, ...p }: { w?: number; h?: number; pw?: number; depth?: number; area?: AreaName } & React.HTMLAttributes<HTMLElement>) => <section className={`tile ${className}`} data-depth={depth} data-area={area} style={{ "--lw": w, "--lh": h, "--pw": pw } as React.CSSProperties} {...p}>{children}</section>;
export const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => <div className="tilehead"><h2>{title}</h2>{children}</div>;
