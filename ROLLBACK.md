# Rollback

`main` is branch-protected. Force-pushes and direct pushes are off for everyone, including GitHub Actions. Use the revert pull request unless Finn has turned force-pushes on for a minute.

## Default: revert the last squash merge

Squash merges are single-parent, so a plain revert works. Use `-m 1` only when the commit is a real merge with two parents.

```bash
git fetch origin && git switch -c rollback/$(date +%s) origin/main && git revert --no-edit HEAD && git push -u origin HEAD && gh pr create --fill --base main
```

Merge that pull request once CI passes. A branch named `rollback/…`, or a pull request titled `Rollback` whose commits are only reverts, is allowed through the scope check.

## Emergency: reset to a known-good SHA

Only Finn can do this. It discards every commit after that SHA.

1. In the `main` branch protection settings, turn on **Allow force pushes**.
2. Push the known-good commit:

```bash
git push --force-with-lease origin <GOOD_SHA>:main
```

3. Turn **Allow force pushes** back off.

## Where the last green SHA is

The nightly job cannot write to `main`. It records the integration commit it verified in two places:

- The pinned issue titled `Nightly integration`, on the line `Verified-SHA:`.
- A `nightly` line at the top of `MESSAGES.md` on the `integration` branch.

A scheduled run on `main` also reports that commit as `headSha`:

```bash
gh run list --workflow nightly --status success --limit 1 --json headSha,url
```

A run started by hand from another branch reports that branch as `headSha`. Use the issue's `Verified-SHA` line in that case. The job summary prints the same SHA.
