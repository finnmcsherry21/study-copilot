## What changed

<!-- One or two sentences a teammate can read without opening the diff. -->

## Module

<!-- shell, annotations, voice, settings, api, checker, tests, or docs/ci -->

## Work queue

<!-- Write the one task ID from WORK_QUEUE.md on the next line. -->

## Checklist

- [ ] This pull request stays inside one module (a docs-only or CI-only fix may stand alone)
- [ ] I did not rewrite or restructure a module another agent already finished
- [ ] Tests cover the change, and `npm test` passes
- [ ] I did not commit a secret, an API key, or a `.env` file
- [ ] If a public interface changed, this pull request adds a `DECISIONS.md` entry
- [ ] The title or body names one work-queue ID, and every changed file is in that task's files in scope
- [ ] If this claims or finishes queued work, `WORK_QUEUE.md` is updated here
- [ ] The definition of done for this task's Type is met (ui renders, math tests include a wrong step, persistence survives reload, docs are linked, infra ran green, or voice works or has a fallback)
- [ ] I checked perfect-freehand, KaTeX, function-plot, Nerdamer, math.js, and tldraw (ideas only; do not import it) before writing new code
- [ ] If this marks a task done, `npm run scoreboard` regenerated the `RACE.md` block
