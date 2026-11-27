// 用 GitHub 搜索按日期反推过去的 Issue / PR 处理比例（纯函数部分）。
//
// 某一天 D 的数字：
//   截至 D 创建的   = is:issue created:<D
//   截至 D 已关闭的 = is:issue closed:<D
//   未关闭 = 创建 − 已关闭
// 误差：D 之前关掉、后来又重开的 Issue 会被漏算；转移走或删掉的 Issue 也查不到。
// 和每日快照用的 GraphQL 计数在今天这个时间点对得上，回填只作趋势参考。
import type { SnapshotValues } from '../../src/lib/radar-types.ts'
import { closedRatio, requireCount, toIsoDate } from './metrics.ts'

const KINDS = [
  { key: 'issue', qualifier: 'is:issue' },
  { key: 'pr', qualifier: 'is:pr' },
] as const

/** 从 today 往前，每月 1 号一个点，共 months 个（按时间从早到晚）。 */
export function monthlyDates(today: Date, months: number): string[] {
  const year = today.getUTCFullYear()
  const month = today.getUTCMonth()
  return Array.from({ length: months }, (_, i) => toIsoDate(Date.UTC(year, month - (months - 1 - i), 1)))
}

/** 一个仓库所有日期的搜索合成一条 GraphQL，每个点 4 个别名。 */
export function buildBackfillQuery(repo: string, dates: string[]): string {
  const fields = dates.flatMap((date, index) =>
    KINDS.flatMap(({ key, qualifier }) => [
      `${key}Created${index}: search(query: "repo:${repo} ${qualifier} created:<${date}", type: ISSUE) { issueCount }`,
      `${key}Closed${index}: search(query: "repo:${repo} ${qualifier} closed:<${date}", type: ISSUE) { issueCount }`,
    ]),
  )
  return `query {\n  ${fields.join('\n  ')}\n}`
}

/** 把搜索结果还原成每个日期的快照字段。仓库还没创建时（创建数为 0）比例为空，不写。 */
export function parseBackfillResult(data: Record<string, unknown>, dates: string[]): Map<string, SnapshotValues> {
  const count = (alias: string): number =>
    requireCount((data[alias] as { issueCount?: unknown } | undefined)?.issueCount, alias)

  return new Map(
    dates.map((date, index) => {
      const issueCreated = count(`issueCreated${index}`)
      const issueClosed = count(`issueClosed${index}`)
      const prCreated = count(`prCreated${index}`)
      const prClosed = count(`prClosed${index}`)
      const openIssues = Math.max(issueCreated - issueClosed, 0)
      const openPrs = Math.max(prCreated - prClosed, 0)
      const values: SnapshotValues = { openIssues, openPrs }
      const issueRatio = closedRatio(openIssues, issueClosed)
      const prRatio = closedRatio(openPrs, prClosed)
      if (issueRatio != null) {
        values.issueRatio = issueRatio
      }
      if (prRatio != null) {
        values.prRatio = prRatio
      }
      return [date, values]
    }),
  )
}
