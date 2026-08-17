# 生命周期扩展

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。用于定义从立身后半段到跨代重开的统一守恒口径。

## 生命周期链路

成家 → 当户 → 诸子均分 → 养老 → 死亡传承 是当前文字版后半生的主干。五路可递归重开，且死亡页、重开按钮、承嗣来路与下一代入口保持同一套字段来源，不回滚成白纸。

## 统一规则

五路共享同一套时间/三币种/镜像/未取得守恒规则，继续用田亩、存米、白银、铜钱、负债、待结田租和供读旧账承接事实结果。父快照与承继字段统一走 `父快照ID / 父快照类型 / 户籍类型`，避免军籍/民籍在 deep replay 或当前态直切时互相写坏。第二父快照总览另见 `ming-military-founding-snapshot.md`，并在生命周期说明里单列（军籍者）承接口径。

## 校验与桥接

举业链与跨代桥接继续以 `runExamSupportLedgerYearEndCarryRegression`、`runExamYearThreeSpringShoulderVisibilityRegression`、`runParentRouteCarryCanonicalizationRegression` 为锚。供读旧账=三年共供读，且举业与商路、家计、婚配、养老都在同一套 route-aware 承接里落账。最新闭环里，商路首年伏夏三旬也已补成显式细账：`先把首年伏夏头柜边回帖与供读纸样分开`、`先把首年伏夏中柜边回帖与供读拖账分开`、`先把首年夏尾回客药脚与供读拖账分开`，不再主要靠一笔通用回钱兜住盛夏里最容易糊掉的供读、拖欠、回帖与药脚；冬清账若没先留备役，`冬头差票`、`冬尾补差` 也会在旬内直接见光，不再整笔拖回年终；商路当户冬中 / 冬尾继续把 `先把冬中回钱拆作供读、拖欠与药包`、`先把冬尾药包与供读家书分开` 压回同一年；举业则把“秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查”、`〔秋中供读〕` 与落第后试接教读一并写进可见链路。

## 校验锚点

- `成家 → 当户 → 诸子均分 → 养老 → 死亡传承`
- `五路可递归重开`
- `共享同一套时间/三币种/镜像/未取得守恒规则`
- `militaryFoundingInheritanceRegression`
- `currentStateMilitaryFoundingCarryRegression`
- `父快照ID / 父快照类型 / 户籍类型`
- `runExamSupportLedgerYearEndCarryRegression`
- `runExamYearThreeSpringShoulderVisibilityRegression`
- `供读旧账=三年共供读`
- `先把伏夏回钱拆作供读、差帖与凉药`
- `先把首年伏夏头柜边回帖与供读纸样分开`
- `先把首年伏夏中柜边回帖与供读拖账分开`
- `先把首年夏尾回客药脚与供读拖账分开`
- `冬头差票`
- `先把二年春尾试本回签与供读家书分开`
- `先把三年春中婚话回签与馆课灯药分开`
- `先把冬中回钱拆作供读、拖欠与药包`
- `冬尾补差`
- `先把冬尾药包与供读家书分开`
- `秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查`
- `〔秋中供读〕`
- `落第后试接教读`
- `runExamGuaranteeStagedChainRegression`
- `runExamYearTwoAutumnSupportVisibilityRegression`
- `runParentRouteCarryCanonicalizationRegression`
- `父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举`
