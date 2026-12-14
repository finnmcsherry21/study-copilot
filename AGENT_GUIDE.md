# Agent guide

This guide is for AI coding agents working on Study Copilot (Grok Bot cloud agents, Claude, and others). Read it before you change files. The product owner is Finn McSherry (@finnmcsherry21), a mechanical engineering student. Write code and docs he can follow, and keep the walls between modules intact so two agents can work at the same time.

## Vision

Study Copilot is a notebook page with the helper inside the page. The student handwrites math or engineering work. A wrong sign, product, or subscript gets a small circle on that spot. A spoken question gets a spoken answer, a plot, an equation, or text drawn next to the work. The same page can teach a short lesson and then quiz.

The first version is a website aimed at iPad Safari. A native iPad app can follow. Engineering notation comes first (free-body diagrams, circuits, statics, units). The same checker should still be able to grow into other subjects.

Free checking is the core. Voice, quiz generation, and search over personal notes are the paid features. Search is retrieval over the student's own notes, and it is later. Do not start it from this scaffold.

The full pitch is in the README. Keep it there verbatim.

## Settled architecture

These are decided. The write-up and the alternatives are in `DECISIONS.md`. Follow them unless a new decision entry says otherwise.

- TypeScript website, built with Vite, tested with vitest.
- The checker (math.js) decides whether a step is correct. It runs on the device.
- The frontier model explains and tutors. It is reached through `src/api` only.
- API keys come from the environment. They are never committed.
- Error marks target 300 ms from the end of a stroke or line. The model explanation can stream after the mark is visible. See `docs/LATENCY.md`.
- Personal-note retrieval waits. Fine-tuning is off the table.

## Module map

| Folder | Owns | Import from | Must leave alone |
| --- | --- | --- | --- |
| `src/shell` | Page, canvas entry, strokes. Also `src/main.ts` and `index.html`. | Its own files | Checker, model, voice, settings, annotations |
| `src/annotations` | Circles and text marks | Its own files | Every other module, and `src/main.ts` |
| `src/voice` | Listen and speak | Its own files | Every other module, and `src/main.ts` |
| `src/settings` | Toggles for checks, voice, and mark style | Its own files | Every other module, and `src/main.ts` |
| `src/api` | Model providers and key loading | Its own files | Every other module. It must not judge a step. |
| `src/checker` | Algebra and units decisions | Its own files and math.js | Every other module. It must not draw or call the network. |
| `tests` | Tests and the boundary checks in `tests/support` | The one module under test | Production code, unless the task is for that module |
| `src/main.ts` | Wiring only | Public indexes (`./shell`, `./checker`, …) | Deep imports such as `./checker/algebra` |

`tests/support/boundaries.test.ts` fails the suite when a module imports a neighbor. `src/main.ts` is the one file allowed to import several public indexes, and only the shell task should edit it.

Each folder README repeats the public types, the owner, the status, and the "must not touch" list. If the README and this guide disagree, stop and open a module-change issue rather than guessing.

## Workflow

1. Read `WORK_QUEUE.md` and pick the lowest open ID whose module nobody has claimed.
2. Claim it before you edit. In your branch, set that task's status to `claimed` and set `claimed-by` to your agent name or GitHub login. You can also open a GitHub issue with the Task template and put the issue link in `claimed-by`.
3. If the line already says `claimed` or `done`, leave it alone and pick a different task.
4. Branch from the latest `main`. Name the branch with the module and the task id, for example `shell/sc-001-draw-ink`. One module per branch.
5. Keep the pull request small. A reviewer should be able to read it in one sitting.
6. Add or update tests in that module's test folder. `npm test` must pass. `npm run check` is the full local gate: lint, typecheck, test, and build.
7. If you change a public interface, add a folder, or move a responsibility, add a dated entry to `DECISIONS.md` in the same pull request. Open a module-change issue first when the change touches a module you do not own or a module another agent has finished.
8. Open a pull request. Fill in the template. Wait for CI. `main` receives work by merge.

When the work is merged, set the queue status to `done` in that pull request or a follow-up that only updates the queue line.

## Hard rules

- Never rewrite or restructure another agent's completed module without opening an issue first.
- Never commit secrets or API keys. Never commit `.env`. Use `.env.example` for names of variables only.
- Never push directly to `main`.
- Never change a public interface without a `DECISIONS.md` entry.
- Keep tests green. Do not delete or weaken a failing test to get the suite to pass.
- Never publish or deploy the app from a task that did not ask for that.
- The checker stays synchronous and local. Do not put a network call on the path that draws the error circle.
- The model does the explaining and the tutoring. The checker does the yes-or-no on a step.

The scaffold commit itself landed as the starting tree. Every change after that follows the rules above.

## Commands

```bash
npm install
npm run dev
npm test
npm run lint
npm run typecheck
npm run build
npm run check
```

Node.js 22 or newer. The README has the click-by-click version.
