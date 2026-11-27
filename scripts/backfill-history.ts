// 一次性回填：用 GitHub 搜索反推过去 N 个月（每月 1 号）的 Issue / PR 处理比例，合并进 history.json。
// 已有每日快照的日期不会被覆盖；重跑会覆盖之前的回填结果。新增库后可以再跑一次。
// 用法：GITHUB_TOKEN=<token> npm run backfill-history [-- 月数，默认 12]
import type { Snapshot, SnapshotValues } from '../src/lib/radar-types.ts'
import { buildBackfillQuery, monthlyDates, parseBackfillResult } from './lib/backfill.ts'
import { HISTORY_PATH, readHistory, readLibraryConfigs, requireGithubToken, writeJson } from './lib/files.ts'
import { mergeBackfill } from './lib/history.ts'
import { githubGraphql } from './lib/sources.ts'

const DEFAULT_MONTHS = 12
const MAX_MONTHS = 36

function parseMonths(arg: string | undefined): number {
  if (arg === undefined) {
    return DEFAULT_MONTHS
  }
  const months = Number(arg)
  if (!Number.isInteger(months) || months < 1 || months > MAX_MONTHS) {
    throw new Error(`月数应为 1–${MAX_MONTHS} 的整数，实际是 ${arg}`)
  }
  return months
}

async function main(): Promise<void> {
  const token = requireGithubToken()
  const months = parseMonths(process.argv[2])
  const configs = await readLibraryConfigs()
  const dates = monthlyDates(new Date(), months)
  console.log(`回填 ${dates[0]} ~ ${dates.at(-1)}，共 ${dates.length} 个点`)

  // date → 库 id → 指标
  const byDate = new Map<string, Record<string, SnapshotValues>>(dates.map((d) => [d, {}]))
  for (const config of configs) {
    try {
      const data = await githubGraphql(buildBackfillQuery(config.repo, dates), {}, token)
      for (const [date, values] of parseBackfillResult(data, dates)) {
        byDate.get(date)![config.id] = values
      }
      console.log(`${config.label}: ok`)
    } catch (error) {
      console.warn(`${config.label}: 失败，跳过 —— ${error instanceof Error ? error.message : error}`)
    }
  }

  const backfills: Snapshot[] = [...byDate].map(([date, libraries]) => ({ date, source: 'backfill', libraries }))
  await writeJson(HISTORY_PATH, mergeBackfill(await readHistory(), backfills))
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
