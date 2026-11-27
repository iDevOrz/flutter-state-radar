# Flutter 状态管理库对比

每天自动拉取主流 Flutter 状态管理库的文档覆盖率、Issue / PR 处理情况和活跃度，生成柱状图和明细表。

## 怎么运作

```
定时任务（每天 09:00）
  └─ npm run fetch-data   → public/data/latest.json
  └─ npm run build        → dist/（页面 + 数据）
  └─ 发布到 GitHub Pages
页面只读 data/latest.json，不在浏览器里调任何外部接口。
```

| 指标 | 来源 |
| --- | --- |
| 文档覆盖率 | pub.dev 评分页 HTML（`/packages/<包>/score`，API 里没有这个字段） |
| Open / Closed Issues、PR | GitHub GraphQL，整个仓库的数字（monorepo 含家族里所有包） |
| pub 分、点赞、近 30 天下载 | pub.dev `/api/packages/<包>/score` |
| 最新版本、发布日期 | pub.dev `/api/packages/<包>` |

处理比例 = 已关闭 ÷（未关闭 + 已关闭）。Closed PRs 包含已合并和未合并就关掉的。

## 走势数据

| 指标 | 历史从哪来 |
| --- | --- |
| 周下载量 | pub.dev 评分页自带近 52 周，每次抓取都是完整的一年 |
| Issues / PR 处理比例、Open Issues | 过去 12 个月每月 1 号的点由回填脚本用 GitHub 搜索反推；之后每天一个点 |
| 文档覆盖率、Stars | 查不到历史，从开始运行那天起每天一个点 |

每次抓取会把当天的快照写进 `public/data/history.json`（一天一条，同一天重跑会覆盖），流水线再把它提交回
仓库，所以历史靠仓库本身累积。

回填用的口径：截至某天的未关闭数 = `created:<日期` − `closed:<日期`。之前关掉、后来又重开的 Issue 会被
漏算，所以回填的点只作趋势参考；它和每日快照在同一天对得上。新增一个库后可以重跑回填（不会覆盖已有的每日
快照）：

```bash
GITHUB_TOKEN=$(gh auth token) npm run backfill-history        # 默认 12 个月
GITHUB_TOKEN=$(gh auth token) npm run backfill-history -- 24  # 最多 36 个月
```

## 增删要对比的库

改 `config/libraries.json`，一个库一行：

```json
{ "id": "riverpod", "label": "Riverpod", "pubPackage": "flutter_riverpod", "repo": "rrousselGit/riverpod", "isNew": false }
```

- `pubPackage`：pub.dev 上的包名，文档覆盖率和下载量按它取。
- `repo`：GitHub 仓库 `owner/name`。
- `isNew`：新一代库，页面上标「新」、图表上带 `*`。

推到 `main` 会触发一次刷新。

## 本地开发

需要 Node 24（脚本直接用 Node 跑 TypeScript）。

```bash
npm install
GITHUB_TOKEN=$(gh auth token) npm run fetch-data   # 刷新 public/data/latest.json
npm run dev
```

```bash
npm test          # 单元测试
npm run coverage  # 覆盖率（纯逻辑部分，门槛 80%）
npm run build
```

## 首次部署到 GitHub Pages

1. 推到 GitHub 仓库的 `main`。
2. 仓库 Settings → Pages → Source 选 **GitHub Actions**。
3. Actions 里手动跑一次「刷新数据并发布」，之后每天自动跑。

用的是 Actions 自带的 `GITHUB_TOKEN`，不需要配置 Secret。

## 目录

| 路径 | 内容 |
| --- | --- |
| `config/libraries.json` | 要对比的库 |
| `scripts/fetch-data.ts` | 抓取入口，单个来源失败只记错误、不中断；顺带写当天快照 |
| `scripts/backfill-history.ts` | 一次性回填过去 N 个月的 Issue / PR 数据 |
| `scripts/lib/sources.ts` | GitHub / pub.dev 请求 |
| `scripts/lib/metrics.ts`、`history.ts`、`backfill.ts` | 解析、校验、合并、计算（纯函数，有单测） |
| `src/` | 页面（React + shadcn/ui + Recharts） |
| `public/data/latest.json` | 最近一次抓取结果 |
| `public/data/history.json` | 每日快照 + 回填数据，走势图用 |
