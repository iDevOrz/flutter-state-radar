// 抓取脚本和回填脚本共用的文件读写。
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { HistoryData, LibraryConfig } from '../../src/lib/radar-types.ts'
import { parseHistory } from './history.ts'
import { parseLibraryConfigs } from './metrics.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const CONFIG_PATH = resolve(ROOT, 'config/libraries.json')
export const LATEST_PATH = resolve(ROOT, 'public/data/latest.json')
export const HISTORY_PATH = resolve(ROOT, 'public/data/history.json')

export function requireGithubToken(): string {
  const token = process.env.GITHUB_TOKEN?.trim()
  if (!token) {
    throw new Error('缺少环境变量 GITHUB_TOKEN（GitHub GraphQL 必须带 Token）')
  }
  return token
}

export async function readLibraryConfigs(): Promise<LibraryConfig[]> {
  return parseLibraryConfigs(JSON.parse(await readFile(CONFIG_PATH, 'utf8')))
}

/** 文件不存在时返回空历史；内容损坏时报错退出，避免把坏文件覆盖成只剩一天。 */
export async function readHistory(): Promise<HistoryData> {
  let text: string
  try {
    text = await readFile(HISTORY_PATH, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { snapshots: [] }
    }
    throw error
  }
  return parseHistory(JSON.parse(text))
}

export async function writeJson(path: string, data: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, `${JSON.stringify(data, null, 2)}\n`)
  console.log(`已写入 ${path}`)
}
