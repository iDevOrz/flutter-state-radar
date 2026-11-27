import { type Language, readLanguage, saveLanguage, translate, translateDataMessage } from '@/lib/language'
import { useEffect, useState } from 'react'
import { ActivityChart } from '@/components/activity-chart'
import { ActivityTable } from '@/components/activity-table'
import { HealthTable } from '@/components/health-table'
import { RatioChart } from '@/components/ratio-chart'
import { ThemeToggle } from '@/components/theme-toggle'
import { TrendChart } from '@/components/trend-chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { loadHistory, loadRadarData } from '@/lib/load-data'
import type { HistoryData, RadarData } from '@/lib/radar-types'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: RadarData; history: HistoryData }

export default function App() {
  const [language, setLanguage] = useState(readLanguage)
  const title = translate(language, '主流 Flutter 状态管理库对比', 'Flutter State Management Libraries')

  useEffect(() => {
    document.documentElement.lang = language
    document.title = title
  }, [language, title])

  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    Promise.all([loadRadarData(), loadHistory()])
      .then(([data, history]) => setState({ status: 'ready', data, history }))
      .catch((error: unknown) =>
        setState({ status: 'error', message: error instanceof Error ? error.message : '读取数据失败' }),
      )
  }, [])

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-muted-foreground text-sm">
            {state.status === 'ready' && (
              <>
                {translate(language, '数据更新于 ', 'Updated ')}
                {new Date(state.data.generatedAt).toLocaleString(language, { hour12: false })}
                {' · '}
              </>
            )}
            {translate(language, '每天自动刷新', 'Refreshed daily')}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={language}
            aria-label={translate(language, '语言', 'Language')}
            onValueChange={(next) => {
              if (next !== 'zh-CN' && next !== 'en-US') return
              setLanguage(next)
              saveLanguage(next)
            }}
          >
            <ToggleGroupItem value="zh-CN" lang="zh-CN" className="px-2.5">
              中文
            </ToggleGroupItem>
            <ToggleGroupItem value="en-US" lang="en-US" aria-label="English" className="px-2.5">
              EN
            </ToggleGroupItem>
          </ToggleGroup>
          <ThemeToggle language={language} />
          <a
            href="https://github.com/iDevOrz/flutter-state-radar"
            target="_blank"
            rel="noreferrer"
            aria-label={translate(language, 'GitHub 仓库', 'GitHub repository')}
            title="GitHub"
            className="border-input hover:bg-accent focus-visible:ring-ring inline-flex size-8 items-center justify-center rounded-md border focus-visible:ring-2"
          >
            <svg aria-hidden="true" className="size-4" viewBox="0 0 16 16" fill="currentColor">
              <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
            </svg>
          </a>
        </div>
      </header>
      {state.status === 'loading' && <p className="text-muted-foreground">{translate(language, '加载中…', 'Loading…')}</p>}
      {state.status === 'error' && <p className="text-destructive">{translateDataMessage(language, state.message)}</p>}
      {state.status === 'ready' && <Dashboard data={state.data} history={state.history} language={language} />}
    </main>
  )
}

function Dashboard({ data, history, language }: { data: RadarData; history: HistoryData; language: Language }) {
  const { libraries } = data
  const failed = libraries.filter((lib) => lib.errors.length > 0)
  const generatedAt = new Date(data.generatedAt)

  return (
    <>
      {failed.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">{translate(language, '部分数据这次没取到', 'Some data is unavailable')}</CardTitle>
            <CardDescription>{translate(language, '对应格子显示为「—」，下次刷新会重试。', 'Missing values appear as —. The next refresh will retry.')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {failed.flatMap((lib) =>
                lib.errors.map((error) => <li key={`${lib.id}-${error}`}>{`${lib.label}: ${translateDataMessage(language, error)}`}</li>),
              )}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{translate(language, '文档覆盖率 / Issues 处理比例 / PR 处理比例', 'Documentation Coverage / Issue Closure Rate / PR Closure Rate')}</CardTitle>
          <CardDescription>{translate(language, '带 * 的是新一代库。处理比例 = 已关闭 ÷（未关闭 + 已关闭）。', 'An asterisk marks newer libraries. Closure rate = closed ÷ (open + closed).')}</CardDescription>
        </CardHeader>
        <CardContent>
          <RatioChart libraries={libraries} language={language} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{translate(language, '走势', 'Trends')}</CardTitle>
          <CardDescription>{translate(language, '切换上方的指标查看各库随时间的变化。', 'Select a metric to see how each library changes over time.')}</CardDescription>
        </CardHeader>
        <CardContent>
          <TrendChart libraries={libraries} language={language} history={history} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{translate(language, '明细', 'Details')}</CardTitle>
          <CardDescription>
            {translate(language, '文档覆盖率取自 pub.dev 评分页（pana 分析）。Issue 和 PR 按整个 GitHub 仓库统计，包含 monorepo 中的所有包。已关闭 PR 包含已合并和未合并就关掉的。', 'Documentation coverage comes from the pub.dev score page (pana). Issue and PR counts cover the entire GitHub repository, including all packages in a monorepo. Closed PRs include merged and unmerged PRs.')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HealthTable libraries={libraries} language={language} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{translate(language, '体量与活跃度', 'Popularity and Activity')}</CardTitle>
          <CardDescription>
            {translate(language, '小仓库的处理比例容易接近 100%，结合这张表一起看。超过一年没发版或没推送的日期标红。', 'Small repositories can reach nearly 100% closure rates. Use this table for context. Releases and pushes over a year old appear in red.')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ActivityChart libraries={libraries} language={language} now={generatedAt} />
          <ActivityTable libraries={libraries} language={language} now={generatedAt} />
        </CardContent>
      </Card>
    </>
  )
}
