// 纯函数：解析、校验、计算。不发请求，方便单测。
import type { DocCoverage, IssueStats, LibraryConfig, WeeklyDownload } from '../../src/lib/radar-types.ts'

const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/
const PUB_PACKAGE_PATTERN = /^[a-z_][a-z0-9_]*$/
const DOC_COVERAGE_PATTERN = /(\d[\d,]*)\s+out of\s+(\d[\d,]*)\s+API elements/i

/** 校验 config/libraries.json 的内容，不合法时抛出带位置的错误。 */
export function parseLibraryConfigs(raw: unknown): LibraryConfig[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('libraries.json 必须是非空数组')
  }
  const configs = raw.map((item, index) => parseLibraryConfig(item, index))
  const duplicated = configs.map((c) => c.id).find((id, i, ids) => ids.indexOf(id) !== i)
  if (duplicated) {
    throw new Error(`libraries.json 里 id 重复：${duplicated}`)
  }
  return configs
}

function parseLibraryConfig(item: unknown, index: number): LibraryConfig {
  const where = `libraries.json 第 ${index + 1} 项`
  if (typeof item !== 'object' || item === null) {
    throw new Error(`${where} 不是对象`)
  }
  const record = item as Record<string, unknown>
  const text = (key: string): string => {
    const value = record[key]
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`${where} 缺少字符串字段 ${key}`)
    }
    return value.trim()
  }
  const repo = text('repo')
  if (!REPO_PATTERN.test(repo)) {
    throw new Error(`${where} 的 repo 应为 owner/name，实际是 ${repo}`)
  }
  const pubPackage = text('pubPackage')
  if (!PUB_PACKAGE_PATTERN.test(pubPackage)) {
    throw new Error(`${where} 的 pubPackage 不是合法包名：${pubPackage}`)
  }
  return {
    id: text('id'),
    label: text('label'),
    pubPackage,
    repo,
    isNew: record.isNew === true,
  }
}

/**
 * 从 pub.dev 评分页（/packages/<包>/score）的 HTML 里取文档覆盖率。
 * 页面文案形如「161 out of 170 API elements (94.7 %) have documentation comments」。
 * 找不到时返回 null，由调用方记为错误。
 */
export function parseDocCoverage(html: string): DocCoverage | null {
  const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')
  const match = DOC_COVERAGE_PATTERN.exec(text)
  if (!match) {
    return null
  }
  const documented = toInt(match[1])
  const total = toInt(match[2])
  if (documented > total) {
    return null
  }
  return { documented, total, coverage: total === 0 ? null : documented / total }
}

const DOWNLOADS_ATTR_PATTERN = /data-downloads-chart-points="([A-Za-z0-9+/=]+)"/
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/**
 * 从评分页 HTML 里取近 52 周的周下载量。
 * 页面的下载量图表把数据以 base64 JSON 放在 data-downloads-chart-points 上：
 * totalWeeklyDownloads 从最新一周往前排，newestDate 是最新一周的截止日。
 * 返回按时间从早到晚排的数组；取不到时返回空数组。
 */
export function parseWeeklyDownloads(html: string): WeeklyDownload[] {
  const match = DOWNLOADS_ATTR_PATTERN.exec(html)
  if (!match) {
    return []
  }
  let payload: unknown
  try {
    payload = JSON.parse(atob(match[1]))
  } catch {
    return []
  }
  const { totalWeeklyDownloads, newestDate } = (payload ?? {}) as Record<string, unknown>
  const newest = typeof newestDate === 'string' ? Date.parse(newestDate) : Number.NaN
  if (!Array.isArray(totalWeeklyDownloads) || Number.isNaN(newest)) {
    return []
  }
  return totalWeeklyDownloads
    .map((count, weeksAgo) => ({ date: toIsoDate(newest - weeksAgo * WEEK_MS), count }))
    .filter((week): week is WeeklyDownload => Number.isInteger(week.count) && week.count >= 0)
    .reverse()
}

/** 时间戳转 YYYY-MM-DD（UTC）。 */
export function toIsoDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}

function toInt(digits: string): number {
  return Number.parseInt(digits.replace(/,/g, ''), 10)
}

/** 处理比例 = closed ÷ (open + closed)；两者都为 0 时没有意义，返回 null。 */
export function closedRatio(open: number, closed: number): number | null {
  const total = open + closed
  return total === 0 ? null : closed / total
}

export function buildIssueStats(open: number, closed: number): IssueStats {
  return { open, closed, ratio: closedRatio(open, closed) }
}

/** 把外部接口返回的字段收成非负整数，不是的话抛错，避免脏数据进图表。 */
export function requireCount(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error(`${field} 不是非负整数：${String(value)}`)
  }
  return value
}

/** 可选数值：缺失或类型不对时返回 null。 */
export function optionalNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
