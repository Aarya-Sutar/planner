/* Every table, once. The browser checks rows against these, and a test checks them against the SQL. */
import { z, type core, type Infer, type ZodMiniType } from "./z";
const id = z.string(), day = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)), at = z.string(), int = z.int(), paise = int, json = <T extends ZodMiniType>(t: T) => t;
const base = { id, user_id: id, created_at: at, updated_at: at, edited_at: at, deleted_at: z.nullable(at) };
const t = <S extends core.$ZodShape>(s: S) => z.object({ ...base, ...s });

export const AREA_KEYS = ["health", "focus", "reading", "journal", "money", "tasks"] as const;
export const Area = z.enum(AREA_KEYS);
export const Schedule = z.discriminatedUnion("type", [
  z.object({ type: z.literal("daily") }),
  z.object({ type: z.literal("weekdays"), days: z.array(int.check(z.minimum(1), z.maximum(7))).check(z.minLength(1)) }),
  z.object({ type: z.literal("perWeek"), n: int.check(z.minimum(1), z.maximum(7)) }),
  z.object({ type: z.literal("week") }),
  z.object({ type: z.literal("any") }),
]);
export const Kind = z.enum(["tick", "ticks", "count", "duration", "number", "money", "rating", "choice", "score"]);
export const Band = z.object({ from: z.number(), color: z.string(), label: z.string() });
export const Box = z.object({ w: int, h: int });

export const schemas = {
  profiles: t({ name: z.string(), timezone: z.string(), currency: z.string(), locale: z.string(), week_start: int, day_start_min: int, day_goal: z.number(), budget_paise: z.nullable(paise), settings: json(z.record(z.string(), z.unknown())) }),
  pages: t({ slug: z.string(), title: z.string(), icon: z.string(), kind: z.enum(["builtin", "custom"]), position: z.number(), hidden: z.boolean() }),
  trackers: t({ name: z.string(), kind: Kind, schedule: json(Schedule), direction: z.enum(["at_least", "at_most", "record"]), goal: z.nullable(z.number()), goal_label: z.string(), tiny_goal: z.nullable(z.number()), tiny_label: z.string(), unit: z.string(), icon: z.string(), accent: z.string(), area: Area, bands: json(z.array(Band)), parts: json(z.array(z.string())), counts_streak: z.boolean(), cue: z.string(), minutes: z.nullable(int), started_on: day, position: z.number(), hidden: z.boolean() }),
  jars: t({ name: z.string(), goal_paise: z.nullable(paise), position: z.number() }),
  bills: t({ name: z.string(), amount_paise: paise, due_day: day, repeat: z.string(), paid_day: z.nullable(day), category: z.string() }),
  holdings: t({ name: z.string(), invested_paise: paise, value_paise: paise, as_of: day }),
  routines: t({ name: z.string(), items: json(z.array(z.object({ exercise_id: id, sets: int, reps: int }))), position: z.number() }),
  exercises: t({ name: z.string(), muscle: z.string(), unit: z.string() }),
  reading_items: t({ title: z.string(), author: z.string(), kind: z.string(), unit: z.string(), total: z.number(), done: z.number(), status: z.enum(["now", "later", "finished"]), finished_day: z.nullable(day), position: z.number() }),
  tests: t({ title: z.string(), day }),
  tasks: t({ title: z.string(), notes: z.string(), area: Area, day: z.nullable(day), start_min: z.nullable(int), due_day: z.nullable(day), due_min: z.nullable(int), estimate_min: z.nullable(int), parent_id: z.nullable(id), repeat: z.string(), top_day: z.nullable(day), done_day: z.nullable(day), done_at: z.nullable(at), position: z.number() }),
  events: t({ title: z.string(), area: Area, day, start_min: int, end_min: int, all_day: z.boolean(), repeat: z.string(), series_id: z.nullable(id), skip_days: json(z.array(day)), notes: z.string() }),
  goals: t({ title: z.string(), area: Area, tracker_id: z.nullable(id), target: z.nullable(z.number()), unit: z.string(), due_day: z.nullable(day), done_day: z.nullable(day) }),
  widgets: t({ page_id: id, tracker_id: z.nullable(id), type: z.string(), settings: json(z.record(z.string(), z.unknown())), laptop: json(Box), phone: json(Box), position: z.number(), phone_position: z.number(), hidden: z.boolean() }),
  entries: t({ tracker_id: id, day, value: z.number(), part: z.string(), tiny: z.boolean(), note: z.string(), minute: z.nullable(int), minutes: z.nullable(int) }),
  workouts: t({ routine_id: z.nullable(id), day, kind: z.string(), started_at: z.nullable(at), ended_at: z.nullable(at), minutes: z.nullable(int), distance_m: z.nullable(int), steps: z.nullable(int) }),
  sets: t({ workout_id: id, exercise_id: id, weight_g: int, reps: int, position: z.number() }),
  focus_sessions: t({ day, label: z.string(), kind: z.string(), area: Area, task_id: z.nullable(id), tracker_id: z.nullable(id), reading_item_id: z.nullable(id), started_at: at, ended_at: at, start_min: int, seconds: int, planned_min: z.nullable(int) }),
  reading_sessions: t({ reading_item_id: id, day, from_at: z.number(), to_at: z.number(), minutes: z.nullable(int) }),
  revisions: t({ reading_item_id: z.nullable(id), title: z.string(), day, step: int, done_day: z.nullable(day) }),
  notes: t({ title: z.string(), body: z.string(), tags: json(z.array(z.string())), reading_item_id: z.nullable(id) }),
  journal_entries: t({ day, prompt_id: z.string(), body: z.string(), good: json(z.array(z.string())), tags: json(z.array(z.string())), rev: id, base_rev: z.nullable(id), conflict_of: z.nullable(id) }),
  transactions: t({ day, amount_paise: paise, direction: z.enum(["out", "in"]), category: z.string(), note: z.string(), jar_id: z.nullable(id), bill_id: z.nullable(id) }),
  test_scores: t({ test_id: id, subject: z.string(), marks: z.number(), out_of: z.number(), fix_note: z.string() }),
  day_closes: t({ day, mood: z.nullable(int), gratitude: z.string(), done: int, due: int, acts: json(z.array(z.tuple([z.number(), z.number(), z.string()]))), closed: z.boolean() }),
} as const;
export type Table = keyof typeof schemas;
/** Parents come before children, so a push never points at a row the server has not seen. */
export const TABLES = Object.keys(schemas) as Table[];
export type Row<T extends Table> = Infer<(typeof schemas)[T]>;
export type New<T extends Table> = Partial<Row<T>>;
export type Tracker = Row<"trackers">; export type Entry = Row<"entries">; export type AreaName = Infer<typeof Area>;

const blank: { [T in Table]: Partial<Row<T>> } = {
  profiles: { name: "", timezone: "Asia/Kolkata", currency: "INR", locale: "en-IN", week_start: 1, day_start_min: 240, day_goal: 0.7, budget_paise: null, settings: {} },
  pages: { slug: "", title: "", icon: "page", kind: "custom", position: 0, hidden: false },
  trackers: { name: "", kind: "tick", schedule: { type: "daily" }, direction: "at_least", goal: 1, goal_label: "", tiny_goal: null, tiny_label: "", unit: "", icon: "", accent: "", area: "tasks", bands: [], parts: [], counts_streak: true, cue: "", minutes: null, position: 0, hidden: false },
  jars: { name: "", goal_paise: null, position: 0 },
  bills: { name: "", amount_paise: 0, repeat: "", paid_day: null, category: "" },
  holdings: { name: "", invested_paise: 0, value_paise: 0 },
  routines: { name: "", items: [], position: 0 },
  exercises: { name: "", muscle: "", unit: "kg" },
  reading_items: { title: "", author: "", kind: "book", unit: "page", total: 0, done: 0, status: "later", finished_day: null, position: 0 },
  tests: { title: "" },
  tasks: { title: "", notes: "", area: "tasks", day: null, start_min: null, due_day: null, due_min: null, estimate_min: null, parent_id: null, repeat: "", top_day: null, done_day: null, done_at: null, position: 0 },
  events: { title: "", area: "tasks", all_day: false, repeat: "", series_id: null, skip_days: [], notes: "" },
  goals: { title: "", area: "tasks", tracker_id: null, target: null, unit: "", due_day: null, done_day: null },
  widgets: { tracker_id: null, settings: {}, laptop: { w: 4, h: 2 }, phone: { w: 2, h: 2 }, position: 0, phone_position: 0, hidden: false },
  entries: { value: 1, part: "", tiny: false, note: "", minute: null, minutes: null },
  workouts: { routine_id: null, kind: "gym", started_at: null, ended_at: null, minutes: null, distance_m: null, steps: null },
  sets: { weight_g: 0, reps: 0, position: 0 },
  focus_sessions: { label: "", kind: "focus", area: "focus", task_id: null, tracker_id: null, reading_item_id: null, planned_min: null },
  reading_sessions: { from_at: 0, to_at: 0, minutes: null },
  revisions: { reading_item_id: null, title: "", step: 0, done_day: null },
  notes: { title: "", body: "", tags: [], reading_item_id: null },
  journal_entries: { prompt_id: "", body: "", good: [], tags: [], base_rev: null, conflict_of: null },
  transactions: { direction: "out", category: "", note: "", jar_id: null, bill_id: null },
  test_scores: { subject: "", marks: 0, out_of: 100, fix_note: "" },
  day_closes: { mood: null, gratitude: "", done: 0, due: 0, acts: [], closed: true },
};
export const defaults = <T extends Table>(t: T): Partial<Row<T>> => structuredClone(blank[t]);
