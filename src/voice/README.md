# Voice

## Purpose

The voice agent is how the student talks to the page. They can ask "hey, what's my next step?" out loud. The agent speaks the reply. Voice is a paid feature in the product plan. The free checker still works with the speaker off.

## Public interface

Import from `src/voice`.

- `createVoiceAgent()` returns a `VoiceAgent`
- `startListening()` and `stopListening()` flip `listening`
- `receiveUtterance(text)` delivers one recognized phrase to subscribers
- `onUtterance(handler)` subscribes and returns an unsubscribe function
- `speak(text)` records a line the agent would say. `spoken` lists those lines.

This stub does not open the microphone or the speaker. A later task adds a browser adapter behind the same interface.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim a voice task in `WORK_QUEUE.md` before editing.

## Status

Stub. Safe to call in Node tests. No Web Speech API yet.

## Must not touch

- Do not import the checker, the shell, annotations, settings, or the model client from this folder.
- Do not put an API key here. If a reply needs the model, the composition root passes text in and sends text back to `speak`.
- Do not change `VoiceAgent` without a `DECISIONS.md` entry.
- Do not edit `src/main.ts` or any other module folder.
