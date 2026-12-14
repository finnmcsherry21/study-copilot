# Storage

## Purpose

Problems and their checked steps stay on the device. A reload reads the same list back.

## Public interface

Import from `src/storage`.

- `loadProblems(store)` returns the saved problems, or an empty list
- `saveProblems(store, problems)` writes that list
- `browserStore(localStorage)` adapts the browser store
- Tests pass their own `KeyValueStore`

## Owner

Bob, for SC-016. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Save and load work through an injected store.

## Must not touch

- Do not import the shell, the checker, or the model client.
- Do not call the network.
- Do not edit `src/main.ts` or `index.html`.
