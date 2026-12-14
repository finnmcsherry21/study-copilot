export type IssueKind = 'algebra' | 'units' | 'syntax'

export interface CheckIssue {
  kind: IssueKind
  message: string
}

export interface CheckResult {
  /** True when the work checks out and `issues` is empty. */
  ok: boolean
  issues: CheckIssue[]
}
