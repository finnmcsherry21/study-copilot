# UI shell

## Purpose

This folder holds the north-star page architecture: a full-page blank canvas, the six top-bar tools, one More menu, and a co-pilot side panel with subject modes.

## Public interface

Import from `src/ui-shell` (this folder's `index.ts`).

- `mountUiShell(root, options?)` mounts the blank page into a container the caller supplies
- `TOP_BAR_TOOLS` is pen, eraser, color, thickness, undo, co-pilot, and More
- `SUBJECT_MODES` is `math`, `writing`, `plotting`, and `coding`
- The returned `UiShell` reports the current tool, ink, subject, and whether the co-pilot is open

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim a ui-shell task in `WORK_QUEUE.md` before editing.

## Status

The co-pilot starts closed. Color and thickness open from their own icons and from a second tap on the pen. Engineering and the other stretch modes are named in the panel and are not tools on the bar.

## Must not touch

- Do not import the shell, the checker, flags, the model client, voice, or settings from this folder.
- Do not add quiz prompts, typed step forms, sample-problem buttons, or text fields.
- Do not add extra top-bar icons. Leftover actions stay in More.
- Do not read or write API keys.
