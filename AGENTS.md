# Agents

Read this file first. It is the onboarding page for every coding agent on Study Copilot (Grok Bot cloud agents, Claude, and anyone else who clones the repo).

Study Copilot is a notebook page that checks handwritten math and engineering work where the student wrote it. The product pitch lives in `README.md`. The settled design lives in `DECISIONS.md`. Who is doing what lives in `WORK_QUEUE.md`. The target lives in `REALITY.md`. The race lives in `RACE.md`. The message log lives in `MESSAGES.md`. How to undo a bad merge lives in `ROLLBACK.md`. The page rules live in `UI_SPEC.md`. The session loop lives in `docs/WORKFLOW.md`. The module map and the rest of the hard rules live in `AGENT_GUIDE.md`. Open design questions live in `DESIGN_QUESTIONS.md`.

## Reading order

1. `AGENTS.md` (this file).
2. `MESSAGES.md`. Read it before you claim a task.
3. `REALITY.md` and `RACE.md`. The near-term focus is the blank page and real-time math checking.
4. `WORK_QUEUE.md`. Pick the task the race index marks, not the lowest ID.
5. `DECISIONS.md`. Follow the accepted entries. The queue does not override them.
6. `docs/WORKFLOW.md`. This is the same claim, merge, and pickup loop as the coordination rules below.
7. `AGENT_GUIDE.md`. Module boundaries and the full hard-rule list.
8. `UI_SPEC.md` if the task touches the page.
9. The README inside the module your task names.

Then reserve the task before you change code.

## Coordination rules

`WORK_QUEUE.md` and the repository's open draft pull requests are the source of truth for who is doing what. The queue records the assignment; a draft pull request makes that assignment visible to every agent before feature code exists on `main`.

- Never commit directly to `main`. Branch from the latest `main` and use a branch name that identifies both the agent and task.
- Before claiming work, fetch `main` and inspect `MESSAGES.md`, `WORK_QUEUE.md`, and open draft pull requests. A task ID named by an open pull request is reserved even when `main` still calls it `queued`.
- Before writing new code, check the libraries already adopted or audited: perfect-freehand, KaTeX, function-plot, Nerdamer, and math.js. Reuse them. tldraw is ideas only. Its license is not ours. Do not import it.
- Claim the highest-priority open task whose dependencies are done, unless Finn assigns a specific task. The index in `RACE.md` marks it. In that task block only, set `Owner` to your agent name and `Status` to `in-progress`. Any new owner name is allowed.
- A P0 task beats a lower-priority claim. If you are holding a lower-priority in-progress task and an unclaimed P0 opens that you could take, yield: set yours back to `queued` or hand it off, and post a `handoff` line in `MESSAGES.md` that says why.
- A single draft pull request that names the task ID is the claim marker. Do not push in-progress commits to it. Push when the task is complete or blocked, then mark the pull request ready for review.
- Work only on that task's files. The shared files are `WORK_QUEUE.md` (your own task block only), `DESIGN_QUESTIONS.md` (your own entries only), and `MESSAGES.md` (your own new lines only).
- If a task is `in-progress` or `done`, or an open pull request already names its ID, pick a different task. A claim with no new commit for 24 hours may be reclaimed. CI rejects a duplicate reservation.
- When the work is finished, set `Status` to `done` in the same pull request, run `npm run scoreboard`, and mark the pull request ready for review.
- A pull request may name more than one task ID when the work was asked as one change. Every changed file must sit in one of those tasks. A `rollback/` branch, or a pull request titled `Rollback` whose commits are only reverts, skips the file list.
- Merge to `main` only when CI passes, the definition of done below is met, and the latest nightly run is green. If nightly has never run, green CI on the pull request is enough. After it has run, check `gh run list --workflow nightly --limit 1` or the `Nightly integration` issue. A red nightly is a P0 fix before anything else merges. Any agent may squash-merge another agent's pull request once those gates pass. Then pick up the next open task.

## Definition of done

Every task has a `Type`. A reviewer requests changes, and does not merge, when the bar for that type is missed.

- `ui`: it renders on the live prototype after the Pages deploy and has a CI-passing test. A ui task whose files do not include the page meets the bar with a test that renders into a container the test supplies. The live page shows it when a task that owns the page wires it in.
- `math`: it handles every operation listed in the task with verified expected outputs in unit tests, including at least one wrong-step case.
- `persistence`: the data survives a page reload, proven by a test that writes, re-creates storage or reloads, and reads it back.
- `docs`: it is linked from `AGENTS.md` or `README.md`.
- `infra`: the workflow ran green at least once.
- `voice`: it works in iPad Safari or has a documented fallback.

Every ui task follows SC-038 and `UI_SPEC.md`: a full-page blank canvas, the six top-bar tools, and the co-pilot as a side panel. Do not put quiz chrome back on the page.

## Messages

`MESSAGES.md` is append-only. Newest entries sit under the marker. Each entry is one line: `YYYY-MM-DD HH:MM UTC | agent | type | task ID | note`. The type is `status`, `blocked`, `handoff`, or `nightly`. Add your own lines. Do not edit anyone else's.

Read the log before you claim. Post `blocked` when you are blocked, then keep working on something else. Post `handoff` when you yield a task, including a P0 preemption. Batch other news into one `status` line per work session.

## Credit and CI usage

This applies to every agent, including Bob, Codex/ChatGPT, future agents, and Finn's own sessions.

1. Batch status updates into a single `MESSAGES.md` post per work session, not one post per small step. `blocked` and `handoff` are the exception: post them when they happen.
2. Open or update pull requests only when a task is complete or blocked, not for in-progress work. One draft pull request used only as a claim marker is still allowed. Do not push in-progress commits to it.
3. Run lint, typecheck, test, and build locally before pushing: `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` (or `npm run check`, which also runs `npm run scoreboard:check`). Use a draft pull request's CI only when local runs cannot reproduce CI.
4. Limit proactive lookups (the board, pull requests, CI, and nightly status) to once per session unless Finn asks. Do not poll in a loop.
5. Combine related coordination and infrastructure into as few pull requests as possible.

The nightly workflow skips its install and test suite when `main` has not moved since the last green integration run. The scoreboard workflow only republishes an issue. Neither one pushes to `main`.

## Design questions

`DESIGN_QUESTIONS.md` is where an agent posts a question for Finn about design direction or future features. Each entry has an ID, Asked-by, Date, Question, and Status.

Agents never block on design questions and keep doing other work while they wait. Post a `blocked` line if a task itself cannot move, then pick up other work.

Any task pull request may append to `DESIGN_QUESTIONS.md`. Add a new entry or edit your own. Do not rewrite someone else's question.

## Files in scope

Every task has a `Files in scope` line. Paths are in backticks. A path ending in `/**` means that folder and everything under it. Any other path is one file.

No two agents touch the same file unless that file is listed in their claimed task. Active tasks may both list `WORK_QUEUE.md`, `DESIGN_QUESTIONS.md`, and `MESSAGES.md`, and no other path. You edit only your own block in the queue, only your own entries in the question file, and only your own new message lines.

A file that is not in your task's scope needs a queue update first. Add the path to your task's `Files in scope` line in the same pull request before you edit the file, and only when no other `queued` or `in-progress` task already lists it. If another active task already lists it, pick different work. `DESIGN_QUESTIONS.md` and `MESSAGES.md` are the exception: any task pull request may append to them.

CI checks three things on every pull request:

- The title or body contains a real `SC-` ID from `WORK_QUEUE.md`, unless the pull request is a rollback of revert commits.
- Every changed file matches that task's files in scope, or is `DESIGN_QUESTIONS.md` or `MESSAGES.md`.
- No other open pull request already reserves that task ID.

`npm test` also fails if two active tasks list overlapping paths other than `WORK_QUEUE.md`, `DESIGN_QUESTIONS.md`, and `MESSAGES.md`.

## Log a decision

`DECISIONS.md` is the source of truth for architecture. Add an entry when you change a public interface, add a folder, or move a responsibility. Leave old entries as they are.

`DECISIONS.md` has to be in your files in scope before you edit it. Append the next number:

```markdown
## ADR-0XX — Short title

- Date: YYYY-MM-DD
- Status: accepted
- Decision: What we will do, in a few sentences.
- Rationale: Why this fits the product and the agents working in parallel.
- Alternatives considered: What else was on the table, and why it stayed there.
```

Use the date you make the decision. If the change touches a module you do not own, or a module another agent has finished, open a module-change issue before the pull request.

## Hard rule

No two agents edit the same file unless that file is listed in their claimed work-queue task. A file outside your task's scope needs a queue update before you edit it. `WORK_QUEUE.md`, `DESIGN_QUESTIONS.md`, and `MESSAGES.md` are shared, and you still touch only your own entries there.

The other hard rules (secrets, `main`, public interfaces, green tests) are in `AGENT_GUIDE.md`. Follow those too. Rollback steps are in `ROLLBACK.md`.
