# Motion review, Phase 6

Every transition in the app against the `review-animations` rules in emil-skills. Fixed items first.

| Before | After | Why |
| --- | --- | --- |
| Habit tick fill 420 ms, `globals.css` `.plank .fillup` | 200 ms | Used many times a day. The brief asks for 100 to 200 ms |
| `.plan` animating `left` and `width` over 420 ms | No animation | Layout properties, and the marker is not something you follow |
| Bars in Money, Reading and Health, 420 ms | 240 ms | Interface motion stays under 300 ms |
| Graph line `draw` 700 ms, bars `rise` 420 ms | 280 ms and 240 ms | A graph is opened to be read, not watched |
| Habit graph line 420 ms | 240 ms | Same |
| Weekly review step 340 ms, its facts 420 ms | 280 ms | Same |
| Painting a habit square, 260 ms | 180 ms | Used often |
| `.ghost:hover` on touch screens | Only where there is a real pointer | A tap left the hover colour stuck |
| Front page ring flying between any two places | Only between two places both on screen | It crossed the questions and covered the text |

## Verdict

**Kept on purpose, over 300 ms**

- Focus opening and closing, about 600 ms, and closing the day, 3.2 s. A few times a day at most, any tap skips the second, and both are the point of the product. Listed under "Deliberate" in `design.md`.
- Sheets, 320 ms on a drawer curve. Within the 200 to 500 ms given for drawers.

**Performance**

- `.gline path` animates its `d`, which is not a compositor property. It is one small line, moving only when a person changes a habit or the range.

**Accessibility**

- Reduced motion, Calm and Off remove travel entirely, where the rules would keep gentle fades. The brief asks for no travel, and nothing is lost without the fades.

**Decision: approve.** Nothing eases in, nothing loops, nothing uses `transition: all`, hover is gated, and everything pressed often is at or under 240 ms. Judged from code and film frames, not on a real phone.
