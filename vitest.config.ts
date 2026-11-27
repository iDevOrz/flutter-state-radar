import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  test: {
    include: ['scripts/**/*.test.ts', 'src/**/*.test.ts'],
    coverage: {
      // 只统计纯逻辑；网络请求（sources.ts）靠定时任务真实跑来验证，UI 靠浏览器验证。
      include: ['scripts/lib/metrics.ts', 'scripts/lib/history.ts', 'scripts/lib/backfill.ts', 'src/lib/*.ts'],
      exclude: ['src/lib/radar-types.ts', 'src/lib/utils.ts', '**/*.test.ts'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
})
