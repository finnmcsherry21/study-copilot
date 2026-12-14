# Workflow

This is how Finn McSherry works on Study Copilot, and how agents should keep up.

Finn iterates fast. He writes the assignment down, hands it to an agent, looks at the result, and moves to the next slice. Several agents can be in the repo at once: Grok Bot cloud agents, Claude connected to the same repository, and others. They stay aligned because the queue records work and a draft pull request makes a reservation visible before the work reaches `main`.

- `WORK_QUEUE.md` says who is doing what, and open draft pull requests show the live reservations.
- `DECISIONS.md` says what is already settled.

If those files and a pull request disagree, the files win until a pull request updates them.

## Start a session

1. Get the latest `main`.

   ```bash
   git checkout main
   git pull
   ```

2. Check CI. Open the Actions tab for this repository and confirm the newest run on `main` is green. A red run is the first thing to deal with, before new feature work.
3. Read `WORK_QUEUE.md` from the top and check the repository's open draft pull requests. Note which tasks are `open`, which are `claimed`, who `claimed-by` names, and any task ID already named by a draft pull request. An open draft reservation wins over a stale `open` line on `main`.
4. Skim `DECISIONS.md` for entries dated after your last session. Those are the rules for the next task.

## Write a task and hand it to an agent

Add the task to `WORK_QUEUE.md` before anyone starts coding. Use the next free ID. Give the agent enough written context that they can work without guessing.

```markdown
### SC-0XX — Short name

- Module: shell
- Status: open
- Claimed-by: (none)
- Files in scope: `src/shell/**`, `tests/shell/**`, `WORK_QUEUE.md`
- Context: What the student is doing on the page, and which ADR in DECISIONS.md applies.
- Acceptance criteria:
  - What Finn can see, or the test name that should pass.
  - `npm test` passes.
```

Write the context in plain sentences. Name the files in scope. Name acceptance criteria a reviewer can check without being a specialist. `WORK_QUEUE.md` belongs on every task, because claiming the task edits that file. Two active tasks may both list `WORK_QUEUE.md`. They may not both list any other path.

Leave `Status: open` and `Claimed-by: (none)` when any agent may take it. Before an agent changes feature code, it commits the claim, pushes the branch, and opens a draft pull request that names the task ID. That draft is the shared reservation: other agents skip it even if the queue edit has not reached `main` yet.

The exact claim steps for the agent are in `AGENTS.md`.

## Review the output

Open the pull request. You are checking that the agent did the task you wrote.

- The title or body names the task ID, such as the `SC-` number in the queue.
- No other open pull request names the same task ID. CI checks this automatically.
- CI is green. The scope check is part of that: the pull request must name a real task, and every changed file must sit in that task's files in scope.
- The pull request checklist is filled in.
- The files list matches "Files in scope". A surprise file means the agent left the assignment. Send it back, or update the queue first if you now want that file included.
- Behavior changes come with tests. Read the test names. They should sound like the acceptance criteria.
- The diff has no `.env` file and no API key.
- If the public interface changed, `DECISIONS.md` has a new entry and the old entries are still there.

You do not have to re-derive the algebra. The test named in the task is the evidence. If the test name and the acceptance line say the same thing, and CI is green, the slice is ready.

## Merge

`main` changes when a pull request is merged. On the pull request, choose **Squash and merge**. One task becomes one commit on `main`, which is easier to read and easier to undo.

After the merge:

1. `WORK_QUEUE.md` on `main` shows that task as `done`. The pull request should have made that edit. If it did not, a tiny follow-up pull request fixes the line.
2. Any new rule is already an entry in `DECISIONS.md`.
3. Pull `main` again.

## Pick up the next task

Read the queue again. Take the lowest `open` ID, or write the next task the same way as above. One task, one branch, one pull request. If a task grows past its file list, add a new ID for the extra slice instead of quietly editing files that belong to someone else.
