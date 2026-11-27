import { afterEach, describe, expect, test, vi } from 'vitest'
import { loadHistory, loadRadarData, parseRadarData } from './load-data'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('parseRadarData', () => {
  test('骨架完整时原样返回', () => {
    const data = { generatedAt: '2026-11-27T00:00:00Z', libraries: [] }

    expect(parseRadarData(data)).toBe(data)
  })

  test('不是对象或缺字段时抛错', () => {
    expect(() => parseRadarData(null)).toThrow('不是对象')
    expect(() => parseRadarData({ generatedAt: 'x' })).toThrow('缺少 generatedAt 或 libraries')
  })
})

describe('loadRadarData', () => {
  test('读取并校验 latest.json', async () => {
    const data = { generatedAt: '2026-11-27T00:00:00Z', libraries: [] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(data) }))

    await expect(loadRadarData()).resolves.toEqual(data)
  })

  test('历史文件不存在时返回空历史', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }))

    await expect(loadHistory()).resolves.toEqual({ snapshots: [] })
  })

  test('历史文件读取失败时报错', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))

    await expect(loadHistory()).rejects.toThrow('HTTP 500')
  })

  test('历史文件结构不对时返回空历史', async () => {
    const snapshots = [{ date: '2026-11-27', source: 'daily', libraries: {} }]
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ snapshots }) })
        .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({}) }),
    )

    await expect(loadHistory()).resolves.toEqual({ snapshots })
    await expect(loadHistory()).resolves.toEqual({ snapshots: [] })
  })

  test('HTTP 失败时带上状态码', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }))

    await expect(loadRadarData()).rejects.toThrow('HTTP 404')
  })
})
