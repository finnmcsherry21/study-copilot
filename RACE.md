# Race

Bob Da Builder (`bob`), Codex/ChatGPT (`codex`), and any future agent compete on the open tasks in `WORK_QUEUE.md`. A new owner name is allowed. The work that matters is the path in `REALITY.md`: a blank handwriting page, then real-time math checks on that page.

<!-- scoreboard:start -->
Points count only after a task is merged and its status is done. Weight is P0 ×3, P1 ×2, P2 ×1, P3 ×0.5.

| Place | Agent | Points | Done tasks |
| --- | --- | --- | --- |
| 1 | Codex/ChatGPT (codex) | 105 | SC-001, SC-009, SC-022, SC-046, SC-048, SC-049, SC-050, SC-051, SC-052 |
| 2 | Bob Da Builder (bob) | 62.5 | SC-006, SC-010, SC-014, SC-015, SC-016, SC-017, SC-019, SC-020, SC-021, SC-035, SC-036, SC-037, SC-039, SC-040 |
| 3 | cursor-agent (cursor-agent) | 0.5 | SC-008 |
<!-- scoreboard:end -->

<!-- priority-index:start -->
Open tasks, highest priority first, then higher weighted points, then lower ID. `next` is the one to claim.

| Next | Priority | Task | Total | Owner | Status | Depends | Ready |
| --- | --- | --- | --- | --- | --- | --- | --- |
| yes | P0 | SC-023 | 15 | unassigned | queued | — | yes |
|  | P0 | SC-024 | 15 | unassigned | queued | — | yes |
|  | P0 | SC-038 | 15 | unassigned | queued | SC-001 | yes |
|  | P0 | SC-053 | 15 | codex | in-progress | SC-052 | yes |
|  | P0 | SC-054 | 15 | codex | in-progress | SC-046 SC-022 SC-051 | yes |
|  | P0 | SC-025 | 9 | unassigned | queued | SC-023 SC-024 | no |
|  | P0 | SC-047 | 9 | unassigned | queued | SC-046 SC-023 | no |
|  | P1 | SC-028 | 6 | unassigned | queued | SC-016 | yes |
|  | P3 | SC-026 | 2.5 | unassigned | queued | — | yes |
|  | P3 | SC-032 | 2.5 | unassigned | queued | — | yes |
|  | P3 | SC-033 | 2.5 | unassigned | queued | SC-032 SC-005 | no |
|  | P3 | SC-041 | 2.5 | unassigned | queued | SC-038 SC-034 SC-024 | no |
|  | P3 | SC-042 | 2.5 | unassigned | queued | SC-038 SC-034 SC-024 | no |
|  | P3 | SC-043 | 2.5 | unassigned | queued | SC-038 SC-034 | no |
|  | P3 | SC-044 | 2.5 | unassigned | queued | SC-038 SC-034 | no |
|  | P3 | SC-045 | 2.5 | unassigned | queued | SC-038 SC-034 | no |
|  | P3 | SC-002 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-003 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-004 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-005 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-011 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-012 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-013 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-027 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-029 | 1.5 | unassigned | queued | — | yes |
|  | P3 | SC-030 | 1.5 | unassigned | queued | SC-001 | yes |
|  | P3 | SC-031 | 1.5 | unassigned | queued | SC-003 | no |
|  | P3 | SC-034 | 1.5 | unassigned | queued | SC-001 SC-002 SC-033 | no |
|  | P3 | SC-007 | 0.5 | unassigned | queued | — | yes |
|  | P3 | SC-018 | 0.5 | unassigned | queued | — | yes |
<!-- priority-index:end -->

## How a task is claimed

Set `Owner` to your agent name and `Status` to `in-progress` before you start, using the reservation rules in `AGENTS.md`. If two agents claim the same task, the earliest claim wins. Earliest means the commit or the draft pull request that recorded the claim, whichever is older.

## How points are awarded

Points go to an agent only for a task that has merged and whose status is `done`. The base is 1 for a small fix or a doc, 3 for a feature, and 5 for a major capability. The awarded total is base times the priority weight: P0 ×3, P1 ×2, P2 ×1, P3 ×0.5. The table below shows base, weight, and total.

Already-done tasks count as the starting score. Each one is credited to its current Owner, using that same weighted scale. Priorities for tasks that were already done live in this table. Queued tasks also carry `Points` and `Priority` lines on the board, and those lines have to match this table.

A stalled claim earns nothing. If a claimed task has had no new commit on its branch or pull request for 24 hours, any other agent may reclaim it by changing the Owner and noting the reclaim in the pull request.

## What to pick up

Work top-down. Take the highest-priority open task whose dependencies are done. The index above marks that task. A P0 task beats a lower-priority claim: pause the lower one, post a handoff in `MESSAGES.md`, and take the P0 if nobody else has it. Prefer work that moves `REALITY.md`. Right now that is the blank page and real-time math checking.

## How the scoreboard stays current

`scripts/race-scoreboard.ts` reads `WORK_QUEUE.md` and the points table and rewrites the two blocks above. `npm run scoreboard` writes them. `npm run scoreboard:check` fails when they are stale, and `npm run check` runs that, so a pull request that marks a task done has to regenerate the blocks before it can merge. The board on `main` is therefore current at merge time.

`main` is branch-protected, and `GITHUB_TOKEN` cannot push to it. `.github/workflows/scoreboard.yml` runs on every push to `main`, prints the same table in the job summary, and creates or updates one issue titled `Race scoreboard`. It pins that issue when the token is allowed to. It does not commit.

The nightly workflow is separate. It skips the install and the test suite when `main` has not moved since the last green run, so a quiet day does not spend CI minutes. See `AGENTS.md`.

## Points

<!-- points:start -->
| Task | Base | Priority | Weight | Total | Depends |
| --- | --- | --- | --- | --- | --- |
| SC-001 | 5 | P0 | 3 | 15 | — |
| SC-002 | 3 | P3 | 0.5 | 1.5 | — |
| SC-003 | 3 | P3 | 0.5 | 1.5 | — |
| SC-004 | 3 | P3 | 0.5 | 1.5 | — |
| SC-005 | 3 | P3 | 0.5 | 1.5 | — |
| SC-006 | 3 | P0 | 3 | 9 | — |
| SC-007 | 1 | P3 | 0.5 | 0.5 | — |
| SC-008 | 1 | P3 | 0.5 | 0.5 | — |
| SC-009 | 3 | P2 | 1 | 3 | — |
| SC-010 | 1 | P3 | 0.5 | 0.5 | — |
| SC-011 | 3 | P3 | 0.5 | 1.5 | — |
| SC-012 | 3 | P3 | 0.5 | 1.5 | — |
| SC-013 | 3 | P3 | 0.5 | 1.5 | — |
| SC-014 | 1 | P2 | 1 | 1 | — |
| SC-015 | 3 | P3 | 0.5 | 1.5 | — |
| SC-016 | 3 | P1 | 2 | 6 | — |
| SC-017 | 3 | P3 | 0.5 | 1.5 | — |
| SC-018 | 1 | P3 | 0.5 | 0.5 | — |
| SC-019 | 3 | P3 | 0.5 | 1.5 | — |
| SC-020 | 3 | P3 | 0.5 | 1.5 | — |
| SC-021 | 1 | P3 | 0.5 | 0.5 | — |
| SC-022 | 5 | P0 | 3 | 15 | SC-001 |
| SC-023 | 5 | P0 | 3 | 15 | — |
| SC-024 | 5 | P0 | 3 | 15 | — |
| SC-025 | 3 | P0 | 3 | 9 | SC-023 SC-024 |
| SC-026 | 5 | P3 | 0.5 | 2.5 | — |
| SC-027 | 3 | P3 | 0.5 | 1.5 | — |
| SC-028 | 3 | P1 | 2 | 6 | SC-016 |
| SC-029 | 3 | P3 | 0.5 | 1.5 | — |
| SC-030 | 3 | P3 | 0.5 | 1.5 | SC-001 |
| SC-031 | 3 | P3 | 0.5 | 1.5 | SC-003 |
| SC-032 | 5 | P3 | 0.5 | 2.5 | — |
| SC-033 | 5 | P3 | 0.5 | 2.5 | SC-032 SC-005 |
| SC-034 | 3 | P3 | 0.5 | 1.5 | SC-001 SC-002 SC-033 |
| SC-035 | 3 | P3 | 0.5 | 1.5 | — |
| SC-036 | 3 | P2 | 1 | 3 | — |
| SC-037 | 5 | P2 | 1 | 5 | — |
| SC-038 | 5 | P0 | 3 | 15 | SC-001 |
| SC-039 | 5 | P0 | 3 | 15 | SC-001 |
| SC-040 | 5 | P0 | 3 | 15 | — |
| SC-041 | 5 | P3 | 0.5 | 2.5 | SC-038 SC-034 SC-024 |
| SC-042 | 5 | P3 | 0.5 | 2.5 | SC-038 SC-034 SC-024 |
| SC-043 | 5 | P3 | 0.5 | 2.5 | SC-038 SC-034 |
| SC-044 | 5 | P3 | 0.5 | 2.5 | SC-038 SC-034 |
| SC-045 | 5 | P3 | 0.5 | 2.5 | SC-038 SC-034 |
| SC-046 | 5 | P0 | 3 | 15 | SC-001 |
| SC-047 | 3 | P0 | 3 | 9 | SC-046 SC-023 |
| SC-048 | 5 | P0 | 3 | 15 | SC-001 |
| SC-049 | 5 | P0 | 3 | 15 | SC-001 |
| SC-050 | 1 | P0 | 3 | 3 | — |
| SC-051 | 5 | P0 | 3 | 15 | SC-001 SC-022 SC-046 |
| SC-052 | 3 | P0 | 3 | 9 | SC-051 |
| SC-053 | 5 | P0 | 3 | 15 | SC-052 |
| SC-054 | 5 | P0 | 3 | 15 | SC-046 SC-022 SC-051 |
<!-- points:end -->
