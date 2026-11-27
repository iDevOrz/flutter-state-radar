export type Language = 'zh-CN' | 'en-US'

const STORAGE_KEY = 'flutter-state-radar-language'

export function readLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en-US' || saved === 'zh-CN') return saved
  } catch {
    // Browser preferences are still available when storage is blocked.
  }

  for (const locale of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const primary = locale.split('-')[0].toLowerCase()
    if (primary === 'zh') return 'zh-CN'
    if (primary === 'en') return 'en-US'
  }
  return 'zh-CN'
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // The selection still applies to the current page.
  }
}

export function translate(language: Language, chinese: string, english: string): string {
  return language === 'en-US' ? english : chinese
}

export function translateDataMessage(language: Language, message: string): string {
  if (language === 'zh-CN') return message

  return message
    .replace(/^读取历史数据失败（HTTP (\d+)）$/, 'Could not load historical data (HTTP $1)')
    .replace(/^读取数据失败（HTTP (\d+)）$/, 'Could not load data (HTTP $1)')
    .replace(/^数据格式不对：不是对象$/, 'Invalid data: expected an object')
    .replace(/^数据格式不对：缺少 generatedAt 或 libraries$/, 'Invalid data: missing generatedAt or libraries')
    .replace(/^读取数据失败$/, 'Could not load data')
    .replace(/^pub.dev 评分页：/, 'pub.dev score page: ')
    .replace(/^pub.dev 评分：/, 'pub.dev score: ')
    .replace(/^pub.dev 版本：/, 'pub.dev release: ')
    .replace(/^GitHub：/, 'GitHub: ')
    .replace('GitHub 找不到仓库 ', 'GitHub repository not found: ')
    .replace(/pub.dev 没返回 (.+) 的最新版本/, 'pub.dev did not return a release for $1')
    .replace(' 返回 HTTP ', ' returned HTTP ')
    .replace(/^文档覆盖率：评分页里找不到$/, 'Documentation coverage was missing from the score page')
    .replace(/^周下载量：评分页里找不到$/, 'Weekly downloads were missing from the score page')
}
