// 抓取脚本和页面共用的数据结构。脚本写出 public/data/latest.json，页面原样读取。

/** config/libraries.json 里的一项。 */
export interface LibraryConfig {
  id: string
  label: string
  pubPackage: string
  /** GitHub 仓库，形如 owner/name。 */
  repo: string
  /** 是否为新一代库（页面上单独标出）。 */
  isNew: boolean
}

export interface DocCoverage {
  documented: number
  total: number
  /** 0–1，total 为 0 时为 null。 */
  coverage: number | null
}

export interface IssueStats {
  open: number
  closed: number
  /** closed ÷ (open + closed)，0–1。 */
  ratio: number | null
}

export interface PullRequestStats extends IssueStats {
  /** closed 中实际合并的数量（closed 包含合并和未合并就关掉的）。 */
  merged: number
}

export interface Popularity {
  stars: number | null
  likes: number | null
  downloads30d: number | null
  points: number | null
  maxPoints: number | null
}

export interface Release {
  version: string
  publishedAt: string
}

/** 一周的下载量，date 是这一周的截止日（YYYY-MM-DD）。 */
export interface WeeklyDownload {
  date: string
  count: number
}

export interface LibraryMetrics extends LibraryConfig {
  docs: DocCoverage | null
  /** 近 52 周的周下载量，按时间从早到晚排；取自 pub.dev 评分页。 */
  weeklyDownloads: WeeklyDownload[]
  issues: IssueStats | null
  pullRequests: PullRequestStats | null
  popularity: Popularity
  release: Release | null
  lastPushAt: string | null
  /** 某个来源取数失败时的说明，页面上展示，不中断其他来源。 */
  errors: string[]
}

export interface RadarData {
  generatedAt: string
  libraries: LibraryMetrics[]
}

/** 某一天某个库的指标。比例都是 0–1；取不到的字段不写。 */
export interface SnapshotValues {
  docCoverage?: number
  issueRatio?: number
  prRatio?: number
  openIssues?: number
  openPrs?: number
  stars?: number
  likes?: number
}

/**
 * 一天的快照。
 * - daily：定时任务当天取的，字段齐全；
 * - backfill：回填脚本用 GitHub 搜索按日期反推的，只有 Issue / PR 相关字段。
 */
export interface Snapshot {
  date: string
  source: 'daily' | 'backfill'
  libraries: Record<string, SnapshotValues>
}

/** public/data/history.json，按日期从早到晚排，一天一条。 */
export interface HistoryData {
  snapshots: Snapshot[]
}
