# ming-life-sim · agent.md

本文件是本仓库对 AI 的“权威说明”。当回答或改动与本项目相关的问题时，应优先阅读本文件，其次阅读仓库根目录 `README.md` 与 `PROJECT_HANDOFF.md`。

## 项目目标（不要改口径）

- 把“明代江南普通人一生模拟”做成 **设计稿 + 运行时 Demo + 回放验证** 三位一体的闭环。
- 五条立身路（`ming-path-1~5-*.md`）都必须贯通到：`成家 → 当户 → 养老 → 死亡与传承 → 下一代重开`。
- 成年阶段的一年内节奏，不得长期停留在“按年结算”；当前文字 Demo 的时间压缩口径是 **四季×上中下三旬 = 12 回合/年**（代表旬位），成品 GDD 目标仍是 36 旬/年。

## 硬约束（红线）

- 禁止生成任何“成功分、排名、最优路线评分、道德分（孝顺分/不孝分等）”。结局只做事实陈述与账本结算。
- 资源守恒与不变量必须保持：白银/铜钱/存米/田亩/负债银/委托租谷(含待收) 等，不得凭空生灭。
- “未取得”不得伪装成现金或确定收益：未卖米、未回款、未收租、未成婚、未录取等都只能作为未取得事项存在。
- 史料诚实：缺权威来源的量化项必须保持 `[存疑]` / `[MAJORITY 需核原书]` 标注，游戏内只能以区间/概率表达，不得冒充精确史实。

## 当前权威文件与入口

- 运行时：`ming-demo/index.html`、`ming-demo/assets/storage.js`、`ming-demo/assets/life-world.js`、`ming-demo/assets/game.js`
- 回放验证：`ming-demo/verify-replays.js`（以仓库根目录为唯一权威文档源，读取 `design-doc-specs.js` 并按紧凑摘要更新 `ming-demo/replay-summary.json`）
- 设计主索引：`ming-paths-index.md`
- 生命周期延伸：`ming-lifecycle-extension.md`
- 五路正文：`ming-path-1~5-*.md`
- 五路多代账本：`ming-multigen-ledger-1~5-*.md`
- 军籍第二父快照及五路军籍并行文档：`ming-military-*.md`

## 本地最小验证（不跑回放）

回放/回归属于“测试型验证”，在受限环境下应迁移到 Devbox 执行；在本机只做**语法级**最小验证：

- `npm run check:syntax`

## Devbox 回放验证口径（需要时执行）

- 聚焦闭环：`npm run verify`（`current-workflow-closure`）
- 仅必需项：`npm run verify:required`
- 全量并覆盖 `replay-summary.json`：`npm run verify:all`
- 列表：`npm run verify:list`

原则：每次改动只跑“最小必要验证”；只有当你确实修改了回放覆盖的逻辑或文档契约时，才升级到更重的套件。

## 部署 / 博客同步（仅在本轮形成稳定增量且验证通过时做）

本项目的“主仓库”是 `ming-life-sim`；博客仓库仅作为展示出口。若需要同步 Demo 到博客：

- 只同步 `ming-demo/assets/game.js` 到博客仓库对应的 `source/ming-demo/assets/game.js`
- 然后在博客仓库执行 `npx hexo generate`
- 只提交并推送 `ming-demo` 相关改动，明确跳过无关改动

