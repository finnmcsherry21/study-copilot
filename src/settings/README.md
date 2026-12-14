# Settings

## Purpose

Settings are how a student turns behavior on and off: which checks run, whether the agent speaks, and whether marks are drawn, written, or both.

## Public interface

Import from `src/settings`.

- `defaultSettings()` returns a fresh `CopilotSettings`
- `applySettingsPatch(current, patch)` returns a new settings object and leaves `current` unchanged
- `checks.algebra` and `checks.units` default to on
- `feedbackMode` is `'voice'` or `'silent'`, and the default is `'silent'`
- `annotationStyle` is `'text'`, `'drawn'`, or `'both'`, and the default is `'drawn'`

The defaults match the free core: checking is on, and the paid voice agent stays quiet until someone turns it on.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim a settings task in `WORK_QUEUE.md` before editing.

## Status

Stub. Plain data, no settings screen yet.

## Must not touch

- Do not import the checker, the shell, annotations, voice, or the model client from this folder. Callers read settings and pass flags into those modules.
- Do not change `CopilotSettings` without a `DECISIONS.md` entry.
- Do not edit `src/main.ts` or any other module folder.
