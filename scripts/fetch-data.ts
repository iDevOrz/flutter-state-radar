// 拉取所有库的数据，写出 public/data/latest.json，并把当天的快照追加进 history.json。
// 用法：GITHUB_TOKEN=<token> npm run fetch-data
import type { LibraryConfig, LibraryMetrics, RadarData } from '../src/lib/radar-types.ts'
import { HISTORY_PATH, LATEST_PATH, readHistory, readLibraryConfigs, requireGithubToken, writeJson } from './lib/files.ts'
import { snapshotFromMetrics, upsertDailySnapshot } from './lib/history.ts'
import { toIsoDate } from './lib/metrics.ts'
import { fetchGithubStats, fetchPubRelease, fetchPubStats, fetchScorePage } from './lib/sources.ts'

/** 每个库的数据来源数，全部失败时不写文件。 */
const SOURCE_COUNT = 4

/** 单个来源失败只记错误、不影响其他来源；返回 null 表示这一项没取到。 */
async function settle<T>(label: string, task: Promise<T>, errors: string[]): Promise<T | null> {
  try {
    return await task
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    errors.push(`${label}：${message}`)
    return null
  }
}

async function collect(config: LibraryConfig, token: string): Promise<LibraryMetrics> {
  const errors: string[] = []
  const [github, pub, release, scorePage] = await Promise.all([
    settle('GitHub', fetchGithubStats(config.repo, token), errors),
    settle('pub.dev 评分', fetchPubStats(config.pubPackage), errors),
    settle('pub.dev 版本', fetchPubRelease(config.pubPackage), errors),
    settle('pub.dev 评分页', fetchScorePage(config.pubPackage), errors),
  ])
  if (scorePage && !scorePage.docs) {
    errors.push('文档覆盖率：评分页里找不到')
  }
  if (scorePage && scorePage.weeklyDownloads.length === 0) {
    errors.push('周下载量：评分页里找不到')
  }
  return {
    ...config,
    docs: scorePage?.docs ?? null,
    weeklyDownloads: scorePage?.weeklyDownloads ?? [],
    issues: github?.issues ?? null,
    pullRequests: github?.pullRequests ?? null,
    popularity: {
      stars: github?.stars ?? null,
      likes: pub?.likes ?? null,
      downloads30d: pub?.downloads30d ?? null,
      points: pub?.points ?? null,
      maxPoints: pub?.maxPoints ?? null,
    },
    release,
    lastPushAt: github?.lastPushAt ?? null,
    errors,
  }
}

async function main(): Promise<void> {
  const token = requireGithubToken()
  const configs = await readLibraryConfigs()
  const history = await readHistory()

  // 逐个库请求，避免并发过高触发 GitHub 的二级限流。
  const libraries: LibraryMetrics[] = []
  for (const config of configs) {
    const metrics = await collect(config, token)
    const status = metrics.errors.length === 0 ? 'ok' : `${metrics.errors.length} 项失败`
    console.log(`${config.label}: ${status}`)
    metrics.errors.forEach((e) => console.warn(`  - ${e}`))
    libraries.push(metrics)
  }

  if (libraries.every((lib) => lib.errors.length >= SOURCE_COUNT)) {
    throw new Error('所有库的所有来源都失败了，不覆盖旧数据')
  }

  const now = new Date()
  const data: RadarData = { generatedAt: now.toISOString(), libraries }
  await writeJson(LATEST_PATH, data)
  const snapshot = snapshotFromMetrics(toIsoDate(now.getTime()), libraries)
  await writeJson(HISTORY_PATH, upsertDailySnapshot(history, snapshot))
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
