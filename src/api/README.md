# API client

## Purpose

This is the only module that talks to a frontier model. The checker decides whether a step is correct. The model explains the mistake and writes tutoring. One client, with a provider behind it, keeps that door in one place.

## Public interface

Import from `src/api`.

- `createModel(provider)` returns a `StudyCopilotModel` with `explainError` and `tutor`
- `createStubProvider()` answers without a key and without the network. This is the default.
- `providerFromEnv(env?)` reads `STUDY_COPILOT_PROVIDER`, `STUDY_COPILOT_API_KEY`, `STUDY_COPILOT_BASE_URL`, and `STUDY_COPILOT_MODEL`
- `createOpenAiCompatibleProvider(options)` calls an OpenAI-style `/chat/completions` endpoint
- `HttpTransport.postJson` is the seam tests use so they never hit the network

`completeStream` is on the provider. The live provider currently yields the whole reply as one chunk. Streaming token by token is queued as SC-005.

Keys come from the environment or from the options object a caller built from the environment. This folder has no key in source.

## Owner

Unassigned. Product owner: Finn McSherry (@finnmcsherry21). Claim an api task in `WORK_QUEUE.md` before editing.

## Status

Stub plus a live request builder. The app shell does not call it yet, so `npm run dev` needs no key.

## Must not touch

- Do not import the checker, the shell, annotations, voice, or settings. Accept plain strings.
- Do not decide whether student work is correct. That is the checker.
- Do not log request headers or response bodies. They can contain the key.
- Do not change `StudyCopilotModel` or `ModelProvider` without a `DECISIONS.md` entry.
- Do not edit other module folders or `src/main.ts`.
