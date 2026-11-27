import { describe, expect, test } from 'vitest'
import { buildBackfillQuery, monthlyDates, parseBackfillResult } from './backfill.ts'

describe('monthlyDates', () => {
  test('每月 1 号一个点，含当月，从早到晚', () => {
    expect(monthlyDates(new Date('2026-02-15T00:00:00Z'), 3)).toEqual(['2025-12-01', '2026-01-01', '2026-02-01'])
  })
})

describe('buildBackfillQuery', () => {
  test('每个日期生成 Issue / PR 的创建数和关闭数四个别名', () => {
    const query = buildBackfillQuery('felangel/bloc', ['2026-01-01', '2026-02-01'])

    expect(query).toContain('issueCreated0: search(query: "repo:felangel/bloc is:issue created:<2026-01-01"')
    expect(query).toContain('prClosed1: search(query: "repo:felangel/bloc is:pr closed:<2026-02-01"')
    expect(query.match(/search\(/g)).toHaveLength(8)
  })
})

describe('parseBackfillResult', () => {
  const result = (issueCreated: number, issueClosed: number, prCreated: number, prClosed: number) => ({
    issueCreated0: { issueCount: issueCreated },
    issueClosed0: { issueCount: issueClosed },
    prCreated0: { issueCount: prCreated },
    prClosed0: { issueCount: prClosed },
  })

  test('未关闭 = 创建 − 已关闭，比例 = 已关闭 ÷ 创建', () => {
    const values = parseBackfillResult(result(2740, 2678, 1956, 1930), ['2026-11-27']).get('2026-11-27')

    expect(values).toEqual({
      openIssues: 62,
      openPrs: 26,
      issueRatio: 2678 / 2740,
      prRatio: 1930 / 1956,
    })
  })

  test('那时还没有任何 Issue / PR 时不写比例', () => {
    expect(parseBackfillResult(result(0, 0, 0, 0), ['2020-01-01']).get('2020-01-01')).toEqual({
      openIssues: 0,
      openPrs: 0,
    })
  })

  test('关闭数大于创建数（重开等误差）时未关闭记为 0', () => {
    expect(parseBackfillResult(result(5, 6, 1, 1), ['d']).get('d')?.openIssues).toBe(0)
  })

  test('缺字段时抛错', () => {
    expect(() => parseBackfillResult({}, ['d'])).toThrow('issueCreated0')
  })
})
