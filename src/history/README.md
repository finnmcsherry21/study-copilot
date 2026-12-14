# History

## Purpose

A list of problems the student already attempted, newest first.

## Public interface

Import from `src/history`.

- `listHistory(problems)` returns `{ id, title }` items
- The newest `updatedAt` comes first
- An empty input returns an empty list

The caller passes the saved records. This folder does not read storage.

## Owner

Bob, for SC-017. Product owner: Finn McSherry (@finnmcsherry21).

## Status

List only. It is not drawn on the ink page.

## Must not touch

- Do not import storage or the shell.
- Do not edit `src/main.ts` or `index.html`.
