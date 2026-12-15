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

One More (…) button sits at the far right for everything else. Notability moves leftover buttons into that overflow when the bar runs out of room. We keep More even on a wide screen so search, export, and settings never grow a second toolbar. Finger drawing and clear page live there now.

## 3. The pen popover

Tapping the active pen again opens a popover for color and thickness. GoodNotes does this: select the pen again to open its settings, then pick a stroke and a color. Color and thickness are also their own icons, so all six tools are on the bar even if the popover is closed. Choosing a swatch or a size closes the popover. Swatches and sizes are buttons, not text fields.

Presets: black `#1c1915`, blue `#2457d6`, red `#d23b3b`, green `#1f7a4d`. Sizes: 4, 8, 14, and 22. The default is black at 8.

## 4. Gestures

- A pen pointer (`pointerType` `pen`) draws. A mouse draws, so a desktop can be tested.
- Touch scrolls the page. Notability does the same once a pencil is connected: the finger scrolls, the pencil writes.
- Palm rejection is pointer-type filtering. A touch does not draw. A touch wider than 40px does not draw even when finger drawing is on. Notability's palm detection is the same idea: the pencil and the palm are different.
- Finger drawing is off until More says otherwise. Notability hides that switch in the note menu (disconnect the pencil). Ours is the same kind of fallback, for a student with no pencil.
- A two-finger tap undoes. A three-finger tap redoes. That is Notability's default undo/redo gesture.
- Pinch zoom is the GoodNotes gesture (spread to zoom, pinch to zoom out, one finger to pan). It is not built yet. One-finger touch already pans by scrolling.

## 5. Ink

Strokes keep x, y, time, and pressure. Pressure of 0 or an unsupported reading is stored as 0.5. The stroke is a filled outline from perfect-freehand, redrawn at the device pixel ratio when the page resizes or rotates. Resize does not drop strokes. The eraser removes strokes it touches. Undo and redo walk that history.

## 6. The co-pilot

The co-pilot is off by default. Turning it on slides a panel in from the right, over the page, and does not replace the page. The panel says the tutor is coming, shows one KaTeX sample, and offers math, writing, plotting, and coding. A sample plot loads only after the panel opens. Engineering, circuits, code review, block diagrams, and floor plans are named there as stretch goals. They are not tools on the bar.

## Sources

- Notability, settings for gestures, palm detection, seamless notes, and the overflow bar: [Settings: Appearances, Tools, & Gestures](https://support.gingerlabs.com/en-us/articles/16300218-settings-appearances-tools-gestures)
- Notability, pencil versus finger, and the menu switch that turns finger drawing on: [Writing with Apple Pencil](https://support.gingerlabs.com/en-us/articles/16300204-writing-with-apple-pencil)
- GoodNotes, tap the pen again for color and thickness: [Write and customize ink with the Pen tool](https://support.goodnotes.com/hc/en-us/articles/7353756785679-Write-and-customize-ink-with-the-Pen-tool)
- GoodNotes, pinch zoom, one-finger pan, and scrolling direction under More (…): [Zoom, pan, and scroll through pages](https://support.goodnotes.com/hc/en-us/articles/6554036735631-Zoom-pan-and-scroll-through-pages-in-Goodnotes)
