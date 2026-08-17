# ming-demo

## 当前可运行范围

当前工作区里的文字版已经覆盖出生、五路立身、成家、当户、养老、死亡与传承、下一代重开，以及民籍 / 军籍双父快照起手。当前文字版已经闭环；未来版本继续长大。

## 目录

- 运行时：`assets/game.js`
- 设计校验口径：`design-doc-specs.js`
- 回放与仓库校验入口：`verify-replays.js`
- 五路正文与五路账本：根目录下所有 `ming-path-*.md` / `ming-multigen-ledger-*.md`

## 验证命令

- `npm run verify`：执行当前闭环最小可发校验入口。
- `npm run verify:all`：执行完整摘要口径。
- 指定 `--suite` / `--test` 的聚焦验证不会再覆盖完整摘要。

## 说明

本仓库坚持不评分、不排名、不提供最优路线结论；只记录资源、门路、负债、承继身份、未取得与 route-aware 承接结果。
