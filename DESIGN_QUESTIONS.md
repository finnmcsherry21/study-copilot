# Design questions

Questions for Finn about design direction or future features. Bob or Codex may append an entry. Edit only your own entries. Do not wait for an answer. Keep working on the next task.

Any task pull request may append here. The scope check allows this file the same way it allows two tasks to list `WORK_QUEUE.md`.

## Format

```markdown
### DQ-001

- Asked-by: bob
- Date: YYYY-MM-DD
- Status: open
- Question: One sentence.
```

`Asked-by` is `bob` or `codex`. `Status` is `open` or `answered`. Leave answered entries in place.

## Questions

### DQ-001

- Asked-by: bob
- Date: 2026-12-14
- Status: open
- Question: `DECISIONS.md` is listed by the ink task, so the handwriting task cannot append an ADR there yet. Is it all right for the free-recognizer evaluation to live in the recognition README until that file is free?

### DQ-002

- Asked-by: bob
- Date: 2026-12-14
- Status: open
- Question: If no free handwriting recognizer is good enough in iPad Safari, is a paid engine acceptable?
- Note: A read-only audit found no free browser handwriting-math recognizer worth shipping. Seshat is GPL-3.0 and stale since 2015. The TrOCR math model is about 2.4 GB. The recognizer task should try, in order, a small open model exported to ONNX or transformers.js, symbol-level recognition plus a grammar (Detexify-style), and a self-hosted open model. If none of those work, the paid options are a server-side model, MyScript iink, or Mathpix. That choice is Finn's. Typed entry is no longer the stand-in. The page is a blank canvas either way.
