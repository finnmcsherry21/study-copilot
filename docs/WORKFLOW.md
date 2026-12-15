# Workflow

This is how Finn and the coding agents work on Study Copilot without losing parallel progress. The queue records the work, and a draft pull request makes each reservation visible before it reaches `main`.

- `WORK_QUEUE.md` says who is doing what, and open draft pull requests show the live reservations.
- `DECISIONS.md` says what is already settled.

If those files and a pull request disagree, the files win until a pull request updates them. `AGENTS.md` is the rule page. This file is the same loop, written as a session.

## Start a session

1. Get the latest `main`.

   ```bash
   git checkout main
   git pull
   ```

2. Check CI. Open the Actions tab for this repository and confirm the newest run on `main` is green. A red run is the first thing to deal with, before new feature work.
3. Read `WORK_QUEUE.md` from the top and check the repository's open draft pull requests. Note which tasks are `queued`, which are `in-progress`, who owns them, and any task ID already named by a draft pull request. An open draft reservation wins over a stale `queued` line on `main`.
4. Skim `DECISIONS.md` for entries dated after your last session. Those are the rules for the next task.

## Write a task

Add the task to `WORK_QUEUE.md` before anyone starts coding. Use the next free ID.

```markdown
### SC-0XX — Short name

- Module: shell
- Owner: unassigned
- Status: queued
- Description: One line a student or a reviewer can read.
- Files in scope: `src/shell/**`, `tests/shell/**`, `WORK_QUEUE.md`
- Context: What the student is doing on the page, and which ADR in DECISIONS.md applies.
- Acceptance criteria:
  - What the student can see, or the test name that should pass.
  - `npm test` passes.
```

Write the context in plain sentences. Name the files in scope. Name acceptance criteria a reviewer can check without being a specialist. `WORK_QUEUE.md` belongs on every task, because claiming the task edits that file. Two active tasks may both list `WORK_QUEUE.md` and `DESIGN_QUESTIONS.md`. They may not both list any other path.

Leave `Owner: unassigned` and `Status: queued` when an agent may take the task. Before an agent changes feature code, it commits the claim, pushes the branch, and opens a draft pull request that names the task ID. That draft is the shared reservation: other agents skip it even if the queue edit has not reached `main` yet.

The exact claim steps are in `AGENTS.md`.

## Review the output

Open the pull request. Check that the agent did the task.

- The title or body names the task ID, such as the `SC-` number in the queue.
- No other open pull request names the same task ID. CI checks this automatically.
- CI is green. The scope check is part of that: the pull request must name a real task, and every changed file must sit in that task's files in scope. `DESIGN_QUESTIONS.md` and `MESSAGES.md` are allowed on any task pull request. The definition of done for the task's type is met.
- The pull request checklist is filled in.
- The files list matches "Files in scope". A surprise file means the agent left the assignment.
- Behavior changes come with tests. Read the test names. They should sound like the acceptance criteria.
- The diff has no `.env` file and no API key.
- If the public interface changed, `DECISIONS.md` has a new entry and the old entries are still there.

You do not have to re-derive the algebra. The test named in the task is the evidence. If the test name and the acceptance line say the same thing, and CI is green, the slice is ready.

## Merge

Any agent may squash-merge another agent's pull request once CI passes and the PR names a task ID. Finn's manual merge step is removed, and merging is now agent-driven.

On the pull request, choose **Squash and merge**. One task becomes one commit on `main`, which is easier to read and easier to undo.

After the merge:

1. `WORK_QUEUE.md` on `main` shows that task as `done`. The pull request should have made that edit. If it did not, a tiny follow-up pull request fixes the line.
2. Any new rule is already an entry in `DECISIONS.md`.
3. Pull `main` again.

## Pick up the next task

When an agent finishes a task, it automatically picks up the next open, unclaimed task, without being prompted, working toward a usable prototype. An open, unclaimed task is the highest-priority `queued` task whose dependencies are done. The index in `RACE.md` marks it. Do not merge while the latest nightly run is red.

One task, one branch, one pull request. Branch from the latest `main` as `bob/*` or `codex/*`. If a task grows past its file list, add a new ID for the extra slice instead of quietly editing files that belong to someone else.
