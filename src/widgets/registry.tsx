"use client";
/* Every widget the app knows. Each says what it is called, which sizes it takes, what it can be set to and which rows it reads.
   Arrange mode and the gallery are built from this list, so a new widget is one new entry here. */
import { lazy } from "react";
import { clampBox, type Box, type Limits } from "@/lib/layout";
import { z, type ZodMiniType } from "@/lib/z";
import type { Row, Table } from "@/lib/schema";
import { Evening } from "./evening"; import { Habits } from "./habits"; import { MoneyToday } from "./money"; import { ReadingNow } from "./reading"; import { Three } from "./three"; import { TrackerView, VIEWS } from "./tracker";
export interface WidgetProps { widget: Row<"widgets">; settings: Record<string, unknown> }
export interface WidgetDef { name: string; about: string; laptop: Limits; phone: Limits; /** the size it arrives in */ start: { laptop: Box; phone: Box }; needs: Table[]; settings: ZodMiniType<Record<string, unknown>>; needsTracker?: boolean; tile: string; View: React.ComponentType<WidgetProps> }
const none = z.catch(z.object({}), {}), box = (w: number, h: number): Box => ({ w, h }), lim = (a: Box, b: Box): Limits => ({ min: a, max: b });
const extra = (k: "FocusStart" | "Agenda" | "Jars" | "Marks") => lazy(() => import("./more").then(m => ({ default: m[k] })));
export const WIDGETS: Record<string, WidgetDef> = {
  habits: { name: "Habits today", about: "One plank per habit. Tap to fill it.", laptop: lim(box(5, 3), box(12, 6)), phone: lim(box(2, 2), box(2, 8)), start: { laptop: box(7, 4), phone: box(2, 4) }, needs: ["trackers", "entries"], settings: none, tile: "bare", View: Habits },
  three: { name: "Top three", about: "The three things that matter today.", laptop: lim(box(3, 3), box(7, 6)), phone: lim(box(2, 2), box(2, 4)), start: { laptop: box(5, 4), phone: box(2, 3) }, needs: ["tasks"], settings: none, tile: "", View: Three },
  agenda: { name: "Coming up", about: "What is left on today's calendar.", laptop: lim(box(3, 2), box(7, 5)), phone: lim(box(2, 2), box(2, 4)), start: { laptop: box(5, 3), phone: box(2, 2) }, needs: ["events", "tasks"], settings: none, tile: "", View: extra("Agenda") },
  focus: { name: "Start focusing", about: "One tap to a quiet timer.", laptop: lim(box(3, 2), box(6, 4)), phone: lim(box(2, 2), box(2, 3)), start: { laptop: box(4, 3), phone: box(2, 2) }, needs: ["focus_sessions"], settings: none, tile: "", View: extra("FocusStart") },
  money: { name: "Safe to spend", about: "What you can spend today and still make the month.", laptop: lim(box(3, 3), box(6, 4)), phone: lim(box(2, 2), box(2, 3)), start: { laptop: box(4, 3), phone: box(2, 2) }, needs: ["transactions", "bills", "profiles"], settings: none, tile: "slabtile", View: MoneyToday },
  jars: { name: "Money put aside", about: "What is in your jars, and how close each one is.", laptop: lim(box(3, 2), box(6, 5)), phone: lim(box(2, 2), box(2, 4)), start: { laptop: box(4, 3), phone: box(2, 2) }, needs: ["jars", "transactions"], settings: none, tile: "", View: extra("Jars") },
  reading: { name: "Reading now", about: "The book you are in and how far.", laptop: lim(box(3, 3), box(5, 4)), phone: lim(box(1, 2), box(2, 3)), start: { laptop: box(3, 3), phone: box(2, 2) }, needs: ["reading_items"], settings: none, tile: "booktile", View: ReadingNow },
  marks: { name: "Latest marks", about: "How the last test went, subject by subject.", laptop: lim(box(3, 2), box(6, 5)), phone: lim(box(2, 2), box(2, 4)), start: { laptop: box(4, 3), phone: box(2, 2) }, needs: ["tests", "test_scores"], settings: none, tile: "", View: extra("Marks") },
  evening: { name: "End of the day", about: "How it went, and closing the day.", laptop: lim(box(4, 3), box(7, 4)), phone: lim(box(2, 2), box(2, 3)), start: { laptop: box(5, 3), phone: box(2, 2) }, needs: ["day_closes"], settings: none, tile: "", View: Evening },
  tracker: { name: "One tracker", about: "Any tracker as a tick, ring, bars, line, heatmap, number or two weeks.", laptop: lim(box(3, 2), box(12, 4)), phone: lim(box(1, 1), box(2, 4)), start: { laptop: box(5, 3), phone: box(2, 2) }, needs: ["trackers", "entries"], settings: z.catch(z.object({ view: z.catch(z.enum(VIEWS), "bars") }), { view: "bars" }), needsTracker: true, tile: "", View: TrackerView },
};
/** Keeps a saved size inside what the widget can draw. */
export const sizes = (d: WidgetDef, w: Row<"widgets">) => ({ laptop: clampBox(w.laptop, d.laptop), phone: clampBox(w.phone, d.phone) });
export type { Box };
