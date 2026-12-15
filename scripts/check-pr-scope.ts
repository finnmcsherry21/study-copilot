import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { checkScope } from './work-queue-scope.ts'

const sha = process.env.PR_BASE_SHA ?? ''
if (!/^[0-9a-f]{40}$/i.test(sha)) {
  console.error('PR_BASE_SHA must be the 40-character base commit of the pull request.')
  process.exit(1)
}

const files = execFileSync('git', ['diff', '--name-only', `${sha}...HEAD`], {
  encoding: 'utf8',
})
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line.length > 0)

const subjects = execFileSync('git', ['log', '--format=%s', `${sha}..HEAD`], {
  encoding: 'utf8',
})
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line.length > 0)

const result = checkScope({
  title: process.env.PR_TITLE ?? '',
  body: process.env.PR_BODY ?? '',
  files,
  queue: readFileSync('WORK_QUEUE.md', 'utf8'),
  headRef: process.env.PR_HEAD_REF ?? '',
  commitSubjects: subjects,
})

if (!result.ok) {
  for (const error of result.errors) console.error(error)
  process.exit(1)
}

console.log(`Work-queue scope covers ${files.length} changed file(s).`)
