// 外部数据源：GitHub GraphQL 与 pub.dev。只负责请求和字段校验，计算交给 metrics.ts。
import type { DocCoverage, IssueStats, PullRequestStats, Release, WeeklyDownload } from '../../src/lib/radar-types.ts'
import {
  buildIssueStats,
  closedRatio,
  optionalNumber,
  parseDocCoverage,
  parseWeeklyDownloads,
  requireCount,
} from './metrics.ts'

const REQUEST_TIMEOUT_MS = 30_000
const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql'
const PUB_BASE_URL = 'https://pub.dev'
const USER_AGENT = 'flutter-state-radar'

export interface GithubStats {
  stars: number
  lastPushAt: string | null
  issues: IssueStats
  pullRequests: PullRequestStats
}

export interface PubStats {
  likes: number | null
  downloads30d: number | null
  points: number | null
  maxPoints: number | null
}

const REPO_QUERY = `
query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    stargazerCount
    pushedAt
    openIssues: issues(states: OPEN) { totalCount }
    closedIssues: issues(states: CLOSED) { totalCount }
    openPrs: pullRequests(states: OPEN) { totalCount }
    closedPrs: pullRequests(states: [CLOSED, MERGED]) { totalCount }
    mergedPrs: pullRequests(states: MERGED) { totalCount }
  }
}`

async function request(url: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: { 'User-Agent': USER_AGENT, ...init.headers },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw new Error(`${url} 返回 HTTP ${response.status}`)
  }
  return response
}

type GraphqlData = Record<string, any>

/** 调 GitHub GraphQL，返回 data；有 errors 时抛错。 */
export async function githubGraphql(query: string, variables: Record<string, unknown>, token: string): Promise<GraphqlData> {
  const response = await request(GITHUB_GRAPHQL_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  const body = (await response.json()) as { data?: GraphqlData; errors?: { message: string }[] }
  if (body.errors?.length) {
    throw new Error(`GitHub：${body.errors.map((e) => e.message).join('；')}`)
  }
  return body.data ?? {}
}

/** 仓库级别的 Issue / PR 计数和 Star（monorepo 包含家族里所有包）。 */
export async function fetchGithubStats(repo: string, token: string): Promise<GithubStats> {
  const [owner, name] = repo.split('/')
  const repoData = (await githubGraphql(REPO_QUERY, { owner, name }, token)).repository
  if (!repoData) {
    throw new Error(`GitHub 找不到仓库 ${repo}`)
  }
  const openPrs = requireCount(repoData.openPrs?.totalCount, 'openPrs')
  const closedPrs = requireCount(repoData.closedPrs?.totalCount, 'closedPrs')
  return {
    stars: requireCount(repoData.stargazerCount, 'stargazerCount'),
    lastPushAt: typeof repoData.pushedAt === 'string' ? repoData.pushedAt : null,
    issues: buildIssueStats(
      requireCount(repoData.openIssues?.totalCount, 'openIssues'),
      requireCount(repoData.closedIssues?.totalCount, 'closedIssues'),
    ),
    pullRequests: {
      open: openPrs,
      closed: closedPrs,
      merged: requireCount(repoData.mergedPrs?.totalCount, 'mergedPrs'),
      ratio: closedRatio(openPrs, closedPrs),
    },
  }
}

export async function fetchPubStats(pubPackage: string): Promise<PubStats> {
  const response = await request(`${PUB_BASE_URL}/api/packages/${pubPackage}/score`)
  const body = (await response.json()) as Record<string, unknown>
  return {
    likes: optionalNumber(body.likeCount),
    downloads30d: optionalNumber(body.downloadCount30Days),
    points: optionalNumber(body.grantedPoints),
    maxPoints: optionalNumber(body.maxPoints),
  }
}

export async function fetchPubRelease(pubPackage: string): Promise<Release> {
  const response = await request(`${PUB_BASE_URL}/api/packages/${pubPackage}`)
  const body = (await response.json()) as { latest?: { version?: unknown; published?: unknown } }
  const { version, published } = body.latest ?? {}
  if (typeof version !== 'string' || typeof published !== 'string') {
    throw new Error(`pub.dev 没返回 ${pubPackage} 的最新版本`)
  }
  return { version, publishedAt: published }
}

export interface ScorePageData {
  docs: DocCoverage | null
  weeklyDownloads: WeeklyDownload[]
}

/** pub.dev 的 API 不含文档覆盖率和周下载量历史，只能读评分页 HTML。 */
export async function fetchScorePage(pubPackage: string): Promise<ScorePageData> {
  const response = await request(`${PUB_BASE_URL}/packages/${pubPackage}/score`)
  const html = await response.text()
  return { docs: parseDocCoverage(html), weeklyDownloads: parseWeeklyDownloads(html) }
}
