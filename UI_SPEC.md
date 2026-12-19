# UI spec

Rules for the Study Copilot page. They follow Notability and GoodNotes closely, and they are the bar for SC-038. Handwriting recognition is a separate question, tracked in DQ-002: the audit found no free in-browser handwritten-math recognizer worth shipping.

## 1. The page

The viewport is one white page. Ink is the content. There is no title block, no question prompt, no multiple-choice box, and no text field on the page.

Notability's default note view is seamless or single page. Ours is one continuous vertical page that grows as ink approaches the bottom. The student scrolls down. GoodNotes puts vertical or horizontal scrolling behind the More (…) button. We keep vertical, and we do not add a thumbnail strip.

## 2. The top bar

The bar is 44px tall. Each tool is a 32px target with an 18px glyph. The tools, and only these tools, are:

- Left: pen, eraser.
- Center: color, thickness.
- Right: undo, co-pilot.

One More (…) button sits at the far right for everything else. Notability moves leftover buttons into that overflow when the bar runs out of room. We keep More even on a wide screen so search, export, and settings never grow a second toolbar. Clear page lives there now.

## 3. The pen popover

Tapping the active pen again opens a popover for color and thickness. GoodNotes does this: select the pen again to open its settings, then pick a stroke and a color. Color and thickness are also their own icons, so all six tools are on the bar even if the popover is closed. Choosing a swatch or a size closes the popover. Swatches and sizes are buttons, not text fields.

Presets: black `#1c1915`, blue `#2457d6`, red `#d23b3b`, green `#1f7a4d`. Thickness uses a continuous 2–30 slider, defaulting to 8, so the student can tune a fine engineering note or a broad marker stroke precisely.

## 4. Gestures

- A pen pointer (`pointerType` `pen`) or a mouse writes. Touch pans and pinches unless **Draw with finger** is turned on from More. A touch wider than 80px is still a palm and never writes.
- The page disables browser text selection and touch callouts, so a resting hand cannot highlight the notebook while the Pencil writes.
- A touch wider than 80px is treated as a palm and ignored. One narrow finger pans; two narrow fingers pinch between 0.75× and 3×. While a Pencil is touching the canvas, touch gestures pause so a resting hand cannot move the page under live ink.
- The eraser button is the reliable Safari control. Browsers can honor a standard stylus eraser button when one is exposed. Apple's side double-tap is an iPadOS native-app interaction, not a Safari web event, so an exact hardware double-tap implementation waits for the native app.

## 5. Ink

Strokes keep x, y, time, and pressure. Pressure of 0 or an unsupported reading is stored as 0.5. The stroke is a filled outline from perfect-freehand, redrawn at the device pixel ratio when the page resizes or rotates. Resize does not drop strokes. The eraser shows a circular target and grays the ink it will remove until the Pencil lifts, when removal commits. Undo uses a familiar left-turn arrow and walks the history.

## 6. Local error feedback

After the writer pauses, the page groups the newest handwriting into lines, reads those lines, and sends recognizable algebra to the local checker. A false arithmetic line such as `2 + 2 = 5` is flagged on its own. Two stacked equations are checked as a step. Opening the co-pilot gives the student a **Check latest math** button and a plain result: writing needed, reading, unreadable, consistent, or a broken line. A broken algebra step gets a subtle red oval around the newest line. An unreadable line gets no mark; the app must not guess or send handwriting to a network service.

## 7. The co-pilot

The co-pilot is off by default. Turning it on slides a panel in from the right, over the page, and does not replace the page. Its first job is an actionable local Math Check, not a promise that a tutor will arrive later. It offers math, writing, plotting, and coding subject modes; the latter three remain future directions. Engineering, circuits, code review, block diagrams, and floor plans are named there as stretch goals. They are not tools on the bar.

## Sources

- Notability, settings for gestures, palm detection, seamless notes, and the overflow bar: [Settings: Appearances, Tools, & Gestures](https://support.gingerlabs.com/en-us/articles/16300218-settings-appearances-tools-gestures)
- Notability, pencil versus finger, and the menu switch that turns finger drawing on: [Writing with Apple Pencil](https://support.gingerlabs.com/en-us/articles/16300204-writing-with-apple-pencil)
- GoodNotes, tap the pen again for color and thickness: [Write and customize ink with the Pen tool](https://support.goodnotes.com/hc/en-us/articles/7353756785679-Write-and-customize-ink-with-the-Pen-tool)
- GoodNotes, pinch zoom, one-finger pan, and scrolling direction under More (…): [Zoom, pan, and scroll through pages](https://support.goodnotes.com/hc/en-us/articles/6554036735631-Zoom-pan-and-scroll-through-pages-in-Goodnotes)
