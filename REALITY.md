# Reality

Study Copilot is a study app a student can ship on an iPad. They write on a blank page. The page reads the ink as math, checks it, and shows a mistake where it happened. Charts, tables, on-device save, and themes (ink, pens, fonts, paper) come later. So does a voice tutor that reads the page and writes the next step.

## Near-term focus

Two things come first.

1. A clean Notability-like page. The whole viewport is a white handwriting canvas. The only tools on the top bar are pen, eraser, color, thickness, undo, and a co-pilot toggle. There is no quiz chrome and no text box.
2. Real-time math error detection on that handwriting, using free tools. Strokes become lines, consecutive lines get checked, and a bad line gets a small red mark on the canvas.

Autosave stays close behind those two, because a page that forgets the ink is not useful. Voice, plots, tables, themes, and the stretch subject modes wait.

## Design north star

SC-038 is the visual rule for every ui task. The page stays almost empty: a handful of small icons, a co-pilot that is off until it is asked, and subject modes (math, writing, plotting, coding) inside that panel rather than a new screen. The written measurements and gestures are in `UI_SPEC.md`.

Engineering free-body diagrams, circuits, code review, block diagrams, and floor plans are stretch goals on that same tutor, drawn in teaching ink. They do not block the two priorities. 3D rendering and animations are not a task yet. They wait with the other future work.

## Where the race points

`RACE.md` scores merged work and tells an agent which open task to take. Take the one that moves this page forward.
