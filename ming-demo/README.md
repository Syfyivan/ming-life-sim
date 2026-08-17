# ming-demo

## 当前可运行范围

当前工作区里的文字版已经覆盖出生、五路立身、成家、当户、养老、死亡与传承、下一代重开，以及民籍 / 军籍双父快照起手。当前文字版已经闭环；未来版本继续长大。

## 目录

- 运行时：`assets/game.js`
- 设计校验口径：`design-doc-specs.js`
- 回放与仓库校验入口：`verify-replays.js`
- 五路正文与五路账本：根目录下所有 `ming-path-*.md` / `ming-multigen-ledger-*.md`

## 验证命令

- `npm run check:syntax`：先做本轮最小静态校验，确认 `assets/game.js`、`verify-replays.js`、`design-doc-specs.js` 语法正常。
- `npm run verify`：执行当前运行时闭环的最小必要验证，默认走 `current-runtime-closure`，不重复覆盖文档与仓库交付这类稳定块。
- `npm run verify:workflow`：执行当前工作流闭环，额外包含文档与仓库交付口径，适合准备同步博客仓库前再跑一轮。
- `npm run verify:all`：执行完整摘要口径。
- 指定 `--suite` / `--test` 的聚焦验证不会再覆盖完整摘要。

## 说明

本仓库坚持不评分、不排名、不提供最优路线结论；只记录资源、门路、负债、承继身份、未取得与 route-aware 承接结果。
