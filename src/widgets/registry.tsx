"use client";
/* Every widget the app knows. Each says what it is called, which sizes it takes, what it can be set to and which rows it reads.
   Arrange mode and the gallery (phase 5) are built from this list, so a new widget is one new entry here. */
import { z, type ZodMiniType } from "@/lib/z";
import type { Row, Table } from "@/lib/schema";
import { Evening } from "./evening"; import { Habits } from "./habits"; import { MoneyToday } from "./money"; import { ReadingNow } from "./reading"; import { Three } from "./three"; import { TrackerView, VIEWS } from "./tracker";
export interface Box { w: number; h: number }
export interface WidgetProps { widget: Row<"widgets">; settings: Record<string, unknown> }
export interface WidgetDef { name: string; about: string; laptop: { min: Box; max: Box }; phone: { min: Box; max: Box }; needs: Table[]; settings: ZodMiniType<Record<string, unknown>>; needsTracker?: boolean; tile: string; View: React.ComponentType<WidgetProps> }
const none = z.catch(z.object({}), {}), box = (w: number, h: number): Box => ({ w, h });
export const WIDGETS: Record<string, WidgetDef> = {
  habits: { name: "Habits today", about: "One plank per habit. Tap to fill it.", laptop: { min: box(5, 3), max: box(12, 6) }, phone: { min: box(2, 2), max: box(2, 8) }, needs: ["trackers", "entries"], settings: none, tile: "bare", View: Habits },
  three: { name: "Top three", about: "The three things that matter today.", laptop: { min: box(3, 3), max: box(7, 6) }, phone: { min: box(2, 2), max: box(2, 4) }, needs: ["tasks"], settings: none, tile: "", View: Three },
  money: { name: "Safe to spend", about: "What you can spend today and still make the month.", laptop: { min: box(3, 3), max: box(6, 4) }, phone: { min: box(2, 2), max: box(2, 3) }, needs: ["transactions", "bills", "profiles"], settings: none, tile: "slabtile", View: MoneyToday },
  reading: { name: "Reading now", about: "The book you are in and how far.", laptop: { min: box(3, 3), max: box(5, 4) }, phone: { min: box(1, 2), max: box(2, 3) }, needs: ["reading_items"], settings: none, tile: "booktile", View: ReadingNow },
  evening: { name: "End of the day", about: "How it went, and closing the day.", laptop: { min: box(4, 3), max: box(7, 4) }, phone: { min: box(2, 2), max: box(2, 3) }, needs: ["day_closes"], settings: none, tile: "", View: Evening },
  tracker: { name: "One tracker", about: "Any tracker as a tick, ring, bars, line, heatmap, number or grid row.", laptop: { min: box(3, 2), max: box(12, 4) }, phone: { min: box(1, 1), max: box(2, 4) }, needs: ["trackers", "entries"], settings: z.catch(z.object({ view: z.catch(z.enum(VIEWS), "bars") }), { view: "bars" }), needsTracker: true, tile: "", View: TrackerView },
};
const fit = (b: Box, r: { min: Box; max: Box }): Box => ({ w: Math.min(r.max.w, Math.max(r.min.w, b.w)), h: Math.min(r.max.h, Math.max(r.min.h, b.h)) });
/** Keeps a saved size inside what the widget can draw. */
export const sizes = (d: WidgetDef, w: Row<"widgets">) => ({ laptop: fit(w.laptop, d.laptop), phone: fit(w.phone, d.phone) });
