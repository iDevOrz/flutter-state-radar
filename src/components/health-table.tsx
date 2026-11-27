import { type Language, translate } from '@/lib/language'
import { LibraryName } from '@/components/library-name'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCount, formatPercent } from '@/lib/format'
import type { LibraryMetrics } from '@/lib/radar-types'

export function HealthTable({ libraries, language }: { libraries: LibraryMetrics[]; language: Language }) {
  const labels = [
    translate(language, 'Api Documented', 'Documented API Elements'),
    translate(language, 'Api Elements', 'API Elements'),
    translate(language, '文档覆盖率', 'Documentation Coverage'),
    'Open Issues',
    translate(language, 'Close Issues', 'Closed Issues'),
    translate(language, 'Issues 处理比例', 'Issue Closure Rate'),
    'Open PRs',
    translate(language, 'Close PRs', 'Closed PRs'),
    translate(language, 'PR 处理比例', 'PR Closure Rate'),
  ]
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{translate(language, '库', 'Library')}</TableHead>
          {labels.map((column) => (
            <TableHead key={column} className="text-right">
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {libraries.map((lib) => {
          const cells = [
            formatCount(lib.docs?.documented),
            formatCount(lib.docs?.total),
            formatPercent(lib.docs?.coverage),
            formatCount(lib.issues?.open),
            formatCount(lib.issues?.closed),
            formatPercent(lib.issues?.ratio),
            formatCount(lib.pullRequests?.open),
            formatCount(lib.pullRequests?.closed),
            formatPercent(lib.pullRequests?.ratio),
          ]
          return (
            <TableRow key={lib.id}>
              <TableCell>
                <LibraryName library={lib} language={language} />
              </TableCell>
              {cells.map((cell, index) => (
                <TableCell key={labels[index]} className="text-right tabular-nums">
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
