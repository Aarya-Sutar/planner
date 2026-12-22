-- 0001: every table. Paste into the Supabase SQL editor and run once, then 0002, then 0003.
-- Each row belongs to one person. The key is (user_id, id), so a child row can only point at a parent with the same owner.
create domain public.short_text as text check (char_length(value) <= 500);
create domain public.long_text as text check (char_length(value) <= 200000);

create table public.profiles (id uuid not null, name public.short_text not null default '', timezone public.short_text not null default 'Asia/Kolkata', currency public.short_text not null default 'INR',
  locale public.short_text not null default 'en-IN', week_start int not null default 1 check (week_start between 1 and 7), day_start_min int not null default 240 check (day_start_min between 0 and 720),
  day_goal numeric not null default 0.7 check (day_goal > 0 and day_goal <= 1), budget_paise bigint check (budget_paise >= 0), settings jsonb not null default '{}');
create table public.pages (id uuid not null, slug public.short_text not null default '', title public.short_text not null, icon public.short_text not null default 'page',
  kind public.short_text not null default 'custom' check (kind in ('builtin', 'custom')), position numeric not null default 0, hidden boolean not null default false);
create table public.trackers (id uuid not null, name public.short_text not null, kind public.short_text not null default 'tick' check (kind in ('tick', 'ticks', 'count', 'duration', 'number', 'money', 'rating', 'choice', 'score')),
  schedule jsonb not null default '{"type":"daily"}', direction public.short_text not null default 'at_least' check (direction in ('at_least', 'at_most', 'record')), goal numeric, goal_label public.short_text not null default '',
  tiny_goal numeric, tiny_label public.short_text not null default '', unit public.short_text not null default '', icon public.short_text not null default '', accent public.short_text not null default '', area public.short_text not null default 'tasks',
  bands jsonb not null default '[]', parts jsonb not null default '[]', counts_streak boolean not null default true, cue public.short_text not null default '', minutes int, started_on date not null, position numeric not null default 0, hidden boolean not null default false);
create table public.jars (id uuid not null, name public.short_text not null, goal_paise bigint check (goal_paise >= 0), position numeric not null default 0);
create table public.bills (id uuid not null, name public.short_text not null, amount_paise bigint not null check (amount_paise >= 0), due_day date not null, repeat public.short_text not null default '', paid_day date, category public.short_text not null default '');
create table public.holdings (id uuid not null, name public.short_text not null, invested_paise bigint not null default 0, value_paise bigint not null default 0, as_of date not null);
create table public.routines (id uuid not null, name public.short_text not null, items jsonb not null default '[]', position numeric not null default 0);
create table public.exercises (id uuid not null, name public.short_text not null, muscle public.short_text not null default '', unit public.short_text not null default 'kg');
create table public.reading_items (id uuid not null, title public.short_text not null, author public.short_text not null default '', kind public.short_text not null default 'book', unit public.short_text not null default 'page',
  total numeric not null default 0, done numeric not null default 0, status public.short_text not null default 'later' check (status in ('now', 'later', 'finished')), finished_day date, position numeric not null default 0);
create table public.tests (id uuid not null, title public.short_text not null, day date not null);
create table public.tasks (id uuid not null, title public.short_text not null, notes public.long_text not null default '', area public.short_text not null default 'tasks', day date, start_min int, due_day date, due_min int, estimate_min int,
  parent_id uuid, repeat public.short_text not null default '', top_day date, done_day date, done_at timestamptz, position numeric not null default 0);
create table public.events (id uuid not null, title public.short_text not null, area public.short_text not null default 'tasks', day date not null, start_min int not null, end_min int not null, all_day boolean not null default false,
  repeat public.short_text not null default '', series_id uuid, skip_days jsonb not null default '[]', notes public.long_text not null default '', check (end_min >= start_min));
create table public.goals (id uuid not null, title public.short_text not null, area public.short_text not null default 'tasks', tracker_id uuid, target numeric, unit public.short_text not null default '', due_day date, done_day date);
create table public.widgets (id uuid not null, page_id uuid not null, tracker_id uuid, type public.short_text not null, settings jsonb not null default '{}', laptop jsonb not null default '{"w":4,"h":2}', phone jsonb not null default '{"w":2,"h":2}',
  position numeric not null default 0, phone_position numeric not null default 0, hidden boolean not null default false);
create table public.entries (id uuid not null, tracker_id uuid not null, day date not null, value numeric not null default 1, part public.short_text not null default '', tiny boolean not null default false, note public.long_text not null default '', minute int, minutes int);
create table public.workouts (id uuid not null, routine_id uuid, day date not null, kind public.short_text not null default 'gym', started_at timestamptz, ended_at timestamptz, minutes int, distance_m int, steps int);
create table public.sets (id uuid not null, workout_id uuid not null, exercise_id uuid not null, weight_g int not null default 0, reps int not null default 0, position numeric not null default 0);
create table public.focus_sessions (id uuid not null, day date not null, label public.short_text not null default '', kind public.short_text not null default 'focus', area public.short_text not null default 'focus', task_id uuid, tracker_id uuid, reading_item_id uuid,
  started_at timestamptz not null, ended_at timestamptz not null, start_min int not null, seconds int not null check (seconds >= 0), planned_min int);
create table public.reading_sessions (id uuid not null, reading_item_id uuid not null, day date not null, from_at numeric not null default 0, to_at numeric not null default 0, minutes int);
create table public.revisions (id uuid not null, reading_item_id uuid, title public.short_text not null default '', day date not null, step int not null default 0, done_day date);
create table public.notes (id uuid not null, title public.short_text not null default '', body public.long_text not null default '', tags jsonb not null default '[]', reading_item_id uuid);
create table public.journal_entries (id uuid not null, day date not null, prompt_id public.short_text not null default '', body public.long_text not null default '', good jsonb not null default '[]', tags jsonb not null default '[]', rev uuid not null, base_rev uuid, conflict_of uuid);
create table public.transactions (id uuid not null, day date not null, amount_paise bigint not null check (amount_paise >= 0), direction public.short_text not null default 'out' check (direction in ('out', 'in')), category public.short_text not null default '', note public.short_text not null default '', jar_id uuid, bill_id uuid);
create table public.test_scores (id uuid not null, test_id uuid not null, subject public.short_text not null default '', marks numeric not null default 0, out_of numeric not null default 100, fix_note public.long_text not null default '');
create table public.day_closes (id uuid not null, day date not null, mood int check (mood between 0 and 4), gratitude public.long_text not null default '', done int not null default 0, due int not null default 0, acts jsonb not null default '[]', closed boolean not null default true);

-- The columns every table shares, the key, and an index for "what changed since".
create function public.planner_tables() returns text[] language sql immutable set search_path = '' as $$
  select array['profiles','pages','trackers','jars','bills','holdings','routines','exercises','reading_items','tests','tasks','events','goals','widgets','entries','workouts','sets','focus_sessions','reading_sessions','revisions','notes','journal_entries','transactions','test_scores','day_closes']
$$;
do $$ declare t text; begin
  foreach t in array public.planner_tables() loop
    execute format('alter table public.%I add column user_id uuid not null default auth.uid() references auth.users (id) on delete cascade, add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now(), add column edited_at timestamptz not null default now(), add column deleted_at timestamptz, add primary key (user_id, id)', t);
    execute format('create index on public.%I (user_id, updated_at, id)', t);
  end loop;
end $$;
do $$ declare r record; begin
  for r in select * from (values
    ('widgets','page_id','pages',true), ('widgets','tracker_id','trackers',true), ('entries','tracker_id','trackers',true), ('sets','workout_id','workouts',true), ('sets','exercise_id','exercises',true),
    ('reading_sessions','reading_item_id','reading_items',true), ('test_scores','test_id','tests',true), ('tasks','parent_id','tasks',true),
    ('goals','tracker_id','trackers',false), ('workouts','routine_id','routines',false), ('focus_sessions','task_id','tasks',false), ('focus_sessions','tracker_id','trackers',false), ('focus_sessions','reading_item_id','reading_items',false),
    ('revisions','reading_item_id','reading_items',false), ('notes','reading_item_id','reading_items',false), ('transactions','jar_id','jars',false), ('transactions','bill_id','bills',false)) as v(child, col, parent, owned)
  loop
    execute format('alter table public.%I add foreign key (user_id, %I) references public.%I (user_id, id) on delete %s deferrable initially deferred', r.child, r.col, r.parent, case when r.owned then 'cascade' else format('set null (%I)', r.col) end);
    execute format('create index on public.%I (user_id, %I)', r.child, r.col);
  end loop;
end $$;
create index on public.entries (user_id, day);
