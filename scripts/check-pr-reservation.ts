import { duplicateTaskIds, type PullRequestReservation } from './task-reservation.ts'

const repository = process.env.GITHUB_REPOSITORY ?? ''
const token = process.env.GITHUB_TOKEN ?? ''
const pullRequestNumber = Number(process.env.PR_NUMBER)

if (!repository || !token || !Number.isInteger(pullRequestNumber)) {
  console.error('GITHUB_REPOSITORY, GITHUB_TOKEN, and PR_NUMBER are required.')
  process.exit(1)
}

const current: PullRequestReservation = {
  number: pullRequestNumber,
  title: process.env.PR_TITLE ?? '',
  body: process.env.PR_BODY ?? '',
}

const response = await fetch(
  `https://api.github.com/repos/${repository}/pulls?state=open&per_page=100`,
  {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  },
)

if (!response.ok) {
  console.error(`Could not read open pull requests: ${response.status} ${response.statusText}`)
  process.exit(1)
}

const openPullRequests = (await response.json()) as PullRequestReservation[]
const duplicates = duplicateTaskIds(current, openPullRequests)

if (duplicates.length > 0) {
  console.error(`Task reservation conflict: ${duplicates.join(', ')} is already named by another open pull request.`)
  process.exit(1)
}

console.log('No duplicate task reservation found.')
