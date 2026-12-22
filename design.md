# Design

The planner's look, in one place. The values live in `src/app/tokens.css`; this file says what they are for. If the two ever disagree, the CSS is right and this file needs fixing.

## Idea

Each day adds a ring to a tree trunk. The app is the bench around it: chalk-line blue, pencil-lead ink, a coral carpenter's pencil, and strong dyes that take on wood. The day itself leads the page. The ring is small.

## Colour

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--room` | `#2438c8` | `#2235bd` | The blue wall the ring hangs on. One per page |
| `--room-deep` | `#121a66` | same | The room while focusing or closing the day |
| `--page` | `#e6e9f3` | `#0d0f22` | Behind the tiles |
| `--tile` | `#fbfcff` | `#181b38` | Tiles |
| `--ink`, `--muted` | `#11142e`, `#4d5371` | `#eef0ff`, `#a9afd2` | Text |
| `--act` | `#ff7a59` | same | The one next action, and "now" on the ruler. Nothing else |
| `--slab` | `#11142e` | `#262b57` | The solid dark tile and quiet strong buttons |

Areas: health `#08775a`, focus `#2a5fd0`, reading `#f3b32b`, journal `#a82a75`, tasks `#3f4569`, money `#c4441f`. Solid, never tinted down to pastel. An area's colour means that area everywhere: plank, chart, ring. A person may give one habit another of the six. `TODO`: confirm these six.

The wall comes in four colours, set by `data-accent` in `tokens.css`: blue (default), pine, plum, ink. Only the room and links change.

Colour never carries meaning alone. A missed day is a low grey mark, never red.

## Type

Mona Sans, one file, open licence (`scripts/font.py` trims it).

- `.wide`: width 125, weight 800, tracking -0.035em. The next thing, page titles, big amounts.
- Everything else at normal width: 400 for text, 550 to 700 for names. Body 16 px, smallest 13 px and only for ruler hours and tab names.

## Shape and space

Radii 10 (controls), 18 (tiles), 28 (the room and sheets). No shadows on tiles; the ring is the only thing that casts one. Tiles differ in size, colour and form on purpose. Grid: 12 columns on a laptop, 2 on a phone, with separate saved layouts. Compact tightens gaps and padding only; type and 44 px targets stay.

## Pieces

- **Room**: the next thing, why, one coral button, the ring, the ruler. On a phone it docks to an 80 px bar with the ruler and ring.
- **Ruler**: 6 am to 1 am. Blocks are fixed events, white marks are things done, the dashed coral box is the next thing at its real length.
- **Plank**: a habit. Tapping floods it with its colour; the small version fills half. The bars are its last twelve times.
- **Tiles**: from `src/widgets/registry.tsx`. A new widget is one entry there.
- **Mood**: one to five rings. Never a face.

- **Graphs**: columns for amounts, a line only for things you measure (weight, marks). One axis, one hue per area, a readout above that follows the finger or arrow keys. An empty week is a gap, never a zero in red.
- **Year grid**: one square a day, 53 weeks on a laptop and 26 on a phone.
- **Day calendar**, on Habits: a year of squares for one habit or all together, in four greens (`--g1` to `--g4`) by how much was done, with the amounts written in the key. It is about how much, not which area, so it is the one place where the area colour gives way. The last 30 days stand below as columns with their scale.
- **Reading pile**: books as spines, thicker when longer.
- **Arranging**: every tile gets a dashed edge, the picked one a solid room-coloured edge with a corner to pull. A copy follows the pointer and the hole moves. One bar holds everything a drag can do.
- **Builder**: three steps, What, How, When, with the habit drawn at the top as it will look.
- **Weekly review**: three full-screen steps on the blue room.

## Motion

| Moment | Time | Rule |
| --- | --- | --- |
| Tick | Colour starts at once, 200 ms to fill; the flight lands behind it | Saving never waits |
| Bars and graph lines | 240 to 280 ms | They are opened to be read |
| Button press | 120 ms | Scale to 0.97 |
| Page change | About 500 ms, spring | The ring travels, it never fades |
| Focus in and out | About 600 ms | Nearest layer leaves first, the room grows to fill the screen |
| Closing the day | 3.2 s | Any tap or key skips it |

Calm, Off and the system's reduced motion drop all travel and keep every feature. The canvas draws only on change and sleeps when hidden.

## Words

Plain and short. No guilt. No dashes as punctuation, middle dots, arrows, capitals for effect or labels above headings. Errors say what happened and what to do.

## Deliberate

These look like rule breaks and are not:

- The living object: one WebGL canvas fixed over the page (`src/living/stage.ts`). Its text equal is the label on its slot, and a drawing replaces it without WebGL.
- Material flying from a tick into the ring.
- The interface peeling away for focus.
- The closing of the day at 3.2 s.
- Solid yellow, black and blue tiles side by side.
