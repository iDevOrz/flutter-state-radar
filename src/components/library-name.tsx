import { type Language, translate } from '@/lib/language'
import { Badge } from '@/components/ui/badge'
import type { LibraryMetrics } from '@/lib/radar-types'

/** 表格第一列：库名链到 pub.dev，新一代库带「新」标记。 */
export function LibraryName({ library, language }: { library: LibraryMetrics; language: Language }) {
  return (
    <div className="flex items-center gap-2">
      <a
        href={`https://pub.dev/packages/${library.pubPackage}`}
        target="_blank"
        rel="noreferrer"
        className="font-medium underline-offset-4 hover:underline"
      >
        {library.label}
      </a>
      {library.isNew && <Badge variant="secondary">{translate(language, '新', 'New')}</Badge>}
    </div>
  )
}
