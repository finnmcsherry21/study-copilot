# Agents

Read this file first. It is the onboarding page for every coding agent on Study Copilot (Grok Bot cloud agents, Claude, and anyone else who clones the repo).

Study Copilot is a notebook page that checks handwritten math and engineering work where the student wrote it. The product pitch lives in `README.md`. The settled design lives in `DECISIONS.md`. Who is doing what lives in `WORK_QUEUE.md`. Finn's day-to-day loop lives in `docs/WORKFLOW.md`. The module map and the rest of the hard rules live in `AGENT_GUIDE.md`.

## Reading order

1. `AGENTS.md` (this file).
2. `WORK_QUEUE.md`. Pick one open task. Read its context, files in scope, and acceptance criteria.
3. `DECISIONS.md`. Follow the accepted entries. The queue does not override them.
4. `docs/WORKFLOW.md`. This is how Finn starts a session, assigns work, reviews, and merges.
5. `AGENT_GUIDE.md`. Module boundaries and the full hard-rule list.
6. The README inside the module your task names.

Then reserve the task before you change code.

## Claim a task

`WORK_QUEUE.md` and the repository's open draft pull requests are the source of truth for who is doing what. The queue records the assignment; a draft pull request makes that assignment visible to every agent before feature code exists on `main`.

1. Fetch the latest `main`, then inspect both `WORK_QUEUE.md` and the open draft pull requests. If any open pull request title or body names a task ID, that task is reserved even if `main` still says `open`.
2. Pick the lowest unreserved `open` ID whose module is free, unless Finn assigned you a specific ID.
3. Branch from the latest `main`. Name the branch with the module and the ID, for example `shell/sc-001-draw-ink`.
4. In that task's block only, set the lines to:

   ```markdown
   - Status: claimed
   - Claimed-by: your-name
   ```

   Use your agent name or GitHub login. Leave every other task block alone.
5. Commit and push that claim immediately, then open a **draft pull request** whose title or body contains that same ID. Do this before changing production code. The draft pull request is the shared lock other agents can see.
6. If the line already says `claimed` or `done`, or another open pull request already names the ID, stop and pick a different task.
7. Only after the draft exists, edit the files in scope. CI rejects a second open pull request that names the same task ID.
8. When the work is finished, set `Status: done` in the same pull request and mark it ready for review.

You can also open a GitHub issue with the Task template and put the issue link in `Claimed-by`. The queue line still has to move to `claimed` so other agents can see it.

## Files in scope

Every task has a `Files in scope` line. Paths are in backticks. A path ending in `/**` means that folder and everything under it. Any other path is one file.

No two agents touch the same file unless that file is listed in their claimed task. The only path two active tasks may share is `WORK_QUEUE.md`, and you edit only your own task's block there.

A file that is not in your task's scope needs an issue or a queue update first. Add the path to your task's `Files in scope` line in the same pull request before you edit the file, and only when no other `open` or `claimed` task already lists it. If another active task already lists it, open an issue and wait.

CI checks three things on every pull request:

- The title or body contains a real `SC-` ID from `WORK_QUEUE.md`.
- Every changed file matches that task's files in scope.
- No other open pull request already reserves that task ID.

`npm test` also fails if two active tasks list overlapping paths other than `WORK_QUEUE.md`.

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

No two agents touch the same file unless that file is listed in their claimed work-queue task. A file outside your task's scope needs an issue or a queue update before you edit it.

The other hard rules (secrets, `main`, public interfaces, green tests) are in `AGENT_GUIDE.md`. Follow those too.
