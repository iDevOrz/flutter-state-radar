import { describe, expect, test } from 'vitest'
import {
  buildIssueStats,
  closedRatio,
  optionalNumber,
  parseDocCoverage,
  parseLibraryConfigs,
  parseWeeklyDownloads,
  requireCount,
} from './metrics.ts'

const validConfig = { id: 'bloc', label: 'Bloc', pubPackage: 'flutter_bloc', repo: 'felangel/bloc', isNew: false }

describe('parseDocCoverage', () => {
  test('从评分页 HTML 里取出已写文档数和总数', () => {
    const html = '<li><p>161 out of 170 API elements (94.7 %) have documentation comments.</p></li>'

    const result = parseDocCoverage(html)

    expect(result).toEqual({ documented: 161, total: 170, coverage: 161 / 170 })
  })

  test('数字被标签拆开、带千分位时也能解析', () => {
    const html = '<b>1,039</b>\n  out of <b>2,548</b> API elements'

    expect(parseDocCoverage(html)).toEqual({ documented: 1039, total: 2548, coverage: 1039 / 2548 })
  })

  test('总数为 0 时覆盖率为 null', () => {
    expect(parseDocCoverage('0 out of 0 API elements')?.coverage).toBeNull()
  })

  test('页面里没有这段文案时返回 null', () => {
    expect(parseDocCoverage('<html>Package not found</html>')).toBeNull()
  })

  test('已写文档数大于总数时视为脏数据，返回 null', () => {
    expect(parseDocCoverage('10 out of 5 API elements')).toBeNull()
  })
})

describe('parseWeeklyDownloads', () => {
  const page = (payload: unknown) =>
    `<div data-downloads-chart-points="${btoa(JSON.stringify(payload))}" class="x"></div>`

  test('解码评分页里的周下载量，按时间从早到晚排', () => {
    const html = page({ totalWeeklyDownloads: [300, 200, 100], newestDate: '2026-11-25T00:00:00.000Z' })

    expect(parseWeeklyDownloads(html)).toEqual([
      { date: '2026-11-11', count: 100 },
      { date: '2026-11-18', count: 200 },
      { date: '2026-11-25', count: 300 },
    ])
  })

  test('丢掉不是非负整数的点', () => {
    const html = page({ totalWeeklyDownloads: [5, -1, 'x'], newestDate: '2026-11-25' })

    expect(parseWeeklyDownloads(html)).toEqual([{ date: '2026-11-25', count: 5 }])
  })

  test.each([
    ['没有这个属性', '<div></div>'],
    ['不是合法 JSON', '<div data-downloads-chart-points="bm90IGpzb24="></div>'],
    ['缺少 newestDate', page({ totalWeeklyDownloads: [1] })],
    ['totalWeeklyDownloads 不是数组', page({ totalWeeklyDownloads: 1, newestDate: '2026-11-25' })],
    ['payload 是 null', page(null)],
  ])('%s 时返回空数组', (_, html) => {
    expect(parseWeeklyDownloads(html)).toEqual([])
  })
})

describe('closedRatio / buildIssueStats', () => {
  test('处理比例 = closed ÷ (open + closed)', () => {
    expect(closedRatio(62, 2678)).toBeCloseTo(0.97737, 5)
  })

  test('open 和 closed 都为 0 时返回 null', () => {
    expect(closedRatio(0, 0)).toBeNull()
  })

  test('buildIssueStats 带上计算好的比例', () => {
    expect(buildIssueStats(1, 3)).toEqual({ open: 1, closed: 3, ratio: 0.75 })
  })
})

describe('requireCount / optionalNumber', () => {
  test('非负整数原样返回', () => {
    expect(requireCount(12, 'x')).toBe(12)
  })

  test.each([[-1], [1.5], ['3'], [undefined], [null]])('%s 不是非负整数时抛错', (value) => {
    expect(() => requireCount(value, 'openIssues')).toThrow('openIssues')
  })

  test('optionalNumber 只接受有限数值', () => {
    expect(optionalNumber(3)).toBe(3)
    expect(optionalNumber(Number.NaN)).toBeNull()
    expect(optionalNumber('3')).toBeNull()
  })
})

describe('parseLibraryConfigs', () => {
  test('合法配置原样返回，isNew 缺省为 false', () => {
    const { isNew: _omitted, ...withoutIsNew } = validConfig

    const result = parseLibraryConfigs([withoutIsNew])

    expect(result).toEqual([{ ...validConfig, isNew: false }])
  })

  test('不是数组或为空时抛错', () => {
    expect(() => parseLibraryConfigs({})).toThrow('非空数组')
    expect(() => parseLibraryConfigs([])).toThrow('非空数组')
  })

  test('缺字段时指出是第几项', () => {
    expect(() => parseLibraryConfigs([validConfig, { ...validConfig, id: 'x', label: '' }])).toThrow(
      '第 2 项 缺少字符串字段 label',
    )
  })

  test('repo 不是 owner/name 时抛错', () => {
    expect(() => parseLibraryConfigs([{ ...validConfig, repo: 'https://github.com/a/b' }])).toThrow('owner/name')
  })

  test('pubPackage 不合法时抛错', () => {
    expect(() => parseLibraryConfigs([{ ...validConfig, pubPackage: '../evil' }])).toThrow('pubPackage')
  })

  test('id 重复时抛错', () => {
    expect(() => parseLibraryConfigs([validConfig, validConfig])).toThrow('id 重复：bloc')
  })

  test('数组项不是对象时抛错', () => {
    expect(() => parseLibraryConfigs(['bloc'])).toThrow('不是对象')
  })
})
