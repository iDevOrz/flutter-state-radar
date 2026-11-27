import { type Language, translate } from '@/lib/language'
import { LibraryName } from '@/components/library-name'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { daysSince, formatCompact, formatCount, formatDate } from '@/lib/format'
import type { LibraryMetrics } from '@/lib/radar-types'
import { cn } from '@/lib/utils'

/** 超过这么多天没发版 / 没推送，就标红提示可能已停止维护。 */
const STALE_DAYS = 365

function StaleDate({ iso, now, language }: { iso: string | null | undefined; now: Date; language: Language }) {
  const days = daysSince(iso, now)
  const isStale = days != null && days > STALE_DAYS
  return (
    <span className={cn(isStale && 'font-medium text-destructive')} title={days == null ? undefined : new Intl.RelativeTimeFormat(language).format(-days, 'day')}>
      {formatDate(iso)}
    </span>
  )
}

export function ActivityTable({ libraries, now, language }: { libraries: LibraryMetrics[]; now: Date; language: Language }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{translate(language, '库', 'Library')}</TableHead>
          <TableHead className="text-right">Stars</TableHead>
          <TableHead className="text-right">{translate(language, '近 30 天下载', '30-Day Downloads')}</TableHead>
          <TableHead className="text-right">{translate(language, 'pub 点赞', 'pub.dev Likes')}</TableHead>
          <TableHead className="text-right">{translate(language, 'pub 分', 'pub.dev Points')}</TableHead>
          <TableHead className="text-right">{translate(language, '合并的 PR', 'Merged PRs')}</TableHead>
          <TableHead>{translate(language, '最新版本', 'Latest Version')}</TableHead>
          <TableHead>{translate(language, '发布日期', 'Release Date')}</TableHead>
          <TableHead>{translate(language, '仓库最近推送', 'Last Repository Push')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {libraries.map((lib) => (
          <TableRow key={lib.id}>
            <TableCell>
              <LibraryName library={lib} language={language} />
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatCount(lib.popularity.stars)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatCompact(lib.popularity.downloads30d)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatCount(lib.popularity.likes)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {lib.popularity.points == null ? '—' : `${lib.popularity.points}/${lib.popularity.maxPoints ?? '—'}`}
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatCount(lib.pullRequests?.merged)}</TableCell>
            <TableCell className="font-mono">{lib.release?.version ?? '—'}</TableCell>
            <TableCell>
              <StaleDate iso={lib.release?.publishedAt} now={now} language={language} />
            </TableCell>
            <TableCell>
              <a
                href={`https://github.com/${lib.repo}`}
                target="_blank"
                rel="noreferrer"
                className="underline-offset-4 hover:underline"
              >
                <StaleDate iso={lib.lastPushAt} now={now} language={language} />
              </a>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
