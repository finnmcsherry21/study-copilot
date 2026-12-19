# Recognition

## Purpose

This module turns completed ink strokes into a LaTeX math line. The shell captures strokes, the checker decides correctness, and a later integration task places a correction on the page.

## Decision record

### ADR-011 — On-device math recognition behind a local adapter

- Date: 2026-12-14
- Status: accepted for the browser prototype
- Decision: use `ink-on` with its CoMER ONNX models through `createOnDeviceRecognitionEngine`.
- Rationale: it runs in the browser with no API key or handwriting upload. The runtime falls back to WebAssembly and the initial model download is about 7 MB.
- Alternatives considered: Apple PencilKit is native-only; Mathpix needs a paid server-backed token flow; Mathorium bundles a much larger client model; a template recognizer is too narrow for real expressions.

## Public interface

- `recognizeMathLine(strokes, engine)` returns recognized LaTeX or a clear non-recognition result.
- `createOnDeviceRecognitionEngine()` creates the local browser engine; its optional `warm()` method starts model/session setup before the first equation needs a result.

The page prewarms the model after initial idle time, then recognition stays off the shell's immediate drawing path so ink remains responsive. The first visit still downloads and caches local models. Stroke width is passed through so thicker pen ink is rendered closer to the model's training strokes. Isolated operators and messy glyphs can still be misread; an unreadable line is left unmarked.

## Model notice

The browser adapter and model package are sourced from `ink-on`, Apache-2.0. Before a commercial launch, validate the provenance and redistribution terms of the underlying CoMER weights with counsel; the adapter boundary allows replacement without changing the notebook or checker.
