# Agents

Read this file first. It is the onboarding page for every coding agent on Study Copilot (Grok Bot cloud agents, Claude, and anyone else who clones the repo).

Study Copilot is a notebook page that checks handwritten math and engineering work where the student wrote it. The product pitch lives in `README.md`. The settled design lives in `DECISIONS.md`. Who is doing what lives in `WORK_QUEUE.md`. The session loop lives in `docs/WORKFLOW.md`. The module map and the rest of the hard rules live in `AGENT_GUIDE.md`. Open design questions live in `DESIGN_QUESTIONS.md`.

## Reading order

1. `AGENTS.md` (this file).
2. `WORK_QUEUE.md`. Pick one open, unclaimed task. Read its description, files in scope, and acceptance criteria.
3. `DECISIONS.md`. Follow the accepted entries. The queue does not override them.
4. `docs/WORKFLOW.md`. This is the same claim, merge, and pickup loop as the coordination rules below.
5. `AGENT_GUIDE.md`. Module boundaries and the full hard-rule list.
6. The README inside the module your task names.

Then edit. Claim the task before you change code.

## Coordination rules

Bob (`bob/*` branches) and Codex (`codex/*` branches) work at the same time. `WORK_QUEUE.md` is the only board. Do not keep a second list.

- Never commit to `main` directly. Branch from the latest `main`. Name the branch `bob/*` if you are Bob, or `codex/*` if you are Codex.
- Claim a task by setting `Owner` to `bob` or `codex` and `Status` to `in-progress` before starting. Do that in a pull request, not by pushing to `main`. Leave every other task block alone.
- An open, unclaimed task is the lowest `queued` ID whose Owner is `unassigned`. If the line already says `in-progress` or `done`, pick a different task.
- Work only on that task's files. No two agents edit the same file. The only shared files are `WORK_QUEUE.md` (edit only your own task block) and `DESIGN_QUESTIONS.md` (edit only your own entries).
- Put the task ID in the pull request title or body. CI requires it.
- When the work is finished, open a pull request that sets `Status` to `done`.
- Any agent may squash-merge another agent's pull request once CI passes and the PR names a task ID. Finn's manual merge step is removed, and merging is now agent-driven.
- When an agent finishes a task, it automatically picks up the next open, unclaimed task, without being prompted, working toward a usable prototype.

## Design questions

`DESIGN_QUESTIONS.md` is where either agent posts a question for Finn about design direction or future features. Each entry has an ID, Asked-by, Date, Question, and Status.

Agents never block on design questions and keep doing other work while they wait.

Any task pull request may append to `DESIGN_QUESTIONS.md`. Add a new entry or edit your own. Do not rewrite someone else's question.

## Files in scope

Every task has a `Files in scope` line. Paths are in backticks. A path ending in `/**` means that folder and everything under it. Any other path is one file.

No two agents touch the same file unless that file is listed in their claimed task. Active tasks may both list `WORK_QUEUE.md` and `DESIGN_QUESTIONS.md`, and no other path. You edit only your own block in the queue, and only your own entries in the question file.

A file that is not in your task's scope needs a queue update first. Add the path to your task's `Files in scope` line in the same pull request before you edit the file, and only when no other `queued` or `in-progress` task already lists it. If another active task already lists it, pick different work. `DESIGN_QUESTIONS.md` is the exception: any task pull request may append to it.

CI checks two things on every pull request:

- The title or body contains a real `SC-` ID from `WORK_QUEUE.md`.
- Every changed file matches that task's files in scope, or is `DESIGN_QUESTIONS.md`.

`npm test` also fails if two active tasks list overlapping paths other than `WORK_QUEUE.md` and `DESIGN_QUESTIONS.md`.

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

No two agents edit the same file unless that file is listed in their claimed work-queue task. A file outside your task's scope needs a queue update before you edit it. `WORK_QUEUE.md` and `DESIGN_QUESTIONS.md` are shared, and you still touch only your own entries there.

The other hard rules (secrets, `main`, public interfaces, green tests) are in `AGENT_GUIDE.md`. Follow those too.
