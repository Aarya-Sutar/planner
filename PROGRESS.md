# Progress

Read this file and `DECISIONS.md`.

## Where things stand

Phase 1 is built and waiting for the owner's pick or mix. This is the only planned stop. Do not start Phase 2 before that answer.

## Done in Phase 1

Three motion studies, one self-contained HTML file each. Same Today screen, same labelled sample data, phone and desktop.

| Study | File | Ticking | Focus | Closing the day |
| --- | --- | --- | --- | --- |
| A, Growth rings | `studies/a-growth-rings.html` | Moss leaves the button and settles on today's ring at that hour | The trunk fills the screen and the ring dyes in as minutes pass | Bark closes over the ring, light runs through all the days |
| B, Instrument | `studies/b-instrument.html` | A ball drops into its half-hour pocket, the needle swings | The dial flips to a minute scale and the needle runs down | A shutter closes, the month's marks appear, the date is stamped |
| C, Terrain | `studies/c-terrain.html` | A contour lands on the map and the ground rises under it | The camera drops among the hills and one rises with the minutes | The sun sets over the range and the moon comes up on it |

`review/` has a clip and a contact sheet of each at both sizes.

## Checked

- No sideways scroll at 360, 390, 768, 1366 and 1440 wide. Main controls at least 44 px high at 390.
- axe finds nothing on Today, focus, the closing dialog and the closed day. axe cannot judge text drawn over the canvas.
- Keyboard ticking, Escape out of focus and out of the dialog, focus returned to the right button, tap to skip the closing.
- Reduced motion, no WebGL, and nothing drawn while idle.
- Four focus sessions and one closing in a row, live, with no crash. Median gap between frames was 9 ms on an Intel UHD laptop at 1440 by 900, with other heavy programs running.

## Not checked

- No real phone. The phone results are Chrome emulating one. Try the picked study on a mid-range Android early in Phase 2.
- No Safari or Firefox. No screen reader run by ear.
- With no WebGL the space for the picture stays empty. Phase 2 needs a still picture there.

## Next

1. The owner picks A, B, C or a mix. Record it in `DECISIONS.md`.
2. Phase 2, as set out in the prompt file.

## How to run

Open any file in `studies/` in a browser. To change one, edit `studies/src/` and rebuild:

    node scripts/build-studies.mjs        (or add a, b or c for one)

`studies/src/core.js` is shared: data, clock, springs, focus, closing. `a.js`, `b.js` and `c.js` draw each direction.

Checks need `npm install` inside `.tools` once, Chrome, and ffmpeg for recording. The scripts hold this folder's full path.

    node .tools/check.mjs a               behaviour, access, layout
    node .tools/soak.mjs a                live run, crashes and frame gaps
    node .tools/record.mjs a phone        clip into review/ (or desktop)

Run the checks one study at a time. Running all three together can time out on this laptop.

## Two traps already hit

- Never let two animation loops run. Drawing can call `wake()`, so `loop()` checks before it asks for a frame. Without that the tab dies in seconds.
- A frame's timestamp can be older than the moment the clock woke. `loop()` clamps the step at zero, or the springs explode.
- Stepped captures (`?capture`) hide both. Always run `soak.mjs` too.
