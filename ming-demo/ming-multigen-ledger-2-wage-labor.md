# 多代账本二：受雇长工 / 短工

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。说明卖工路如何在现钱、劳损、家计和继承之间保持守恒。

## 承接边界

卖工路的回钱不会被写成抽象成功值，而是继续回到白银、铜钱、欠账、田面与养家旧账。身体劳损和家中已应差、已供养等事实也继续改写后半生入口；`wageFamilySeasonalDensityRegression`、`wageHouseholdSeasonalDensityRegression` 与 `wageElderSeasonalDensityRegression` 共同锁定这条路不是只在立身一年里有细账。

因此账本里不只记 `先把秋尾回签与灯油针线分开 / 〔秋尾灯油〕`、`先把冬头回签与孩子炭笔分开 / 〔冬头炭笔〕`、`先把年下回签与来春草鞋分开 / 〔冬尾草鞋〕` 这些老年尾账，也继续承接成年后半段已落地的旬内碎账，例如 `〔春中回话〕这一旬你把旧工头回话、路边饭钱与草鞋碎账先顾住了` 与 `〔春尾工包〕这一旬先把春尾草鞋香纸、回话脚费和家里盐药锅火分开了`。死亡与下一代起手看到的卖工旧账，必须来自这类真实逐旬收口，而不是一句“卖工赚过现钱”。

## 六、第二父快照补记：江南军户次子

军籍版不只停在立身入口，而是已沿路二接到 `养家 → 当户 → 养老` 的四季三旬拆账；军籍账本落在 `ming-military-multigen-ledger-2-wage-labor.md`。

## 校验锚点

- `先把秋尾回签与灯油针线分开 / 〔秋尾灯油〕`
- `先把冬头回签与孩子炭笔分开 / 〔冬头炭笔〕`
- `先把年下回签与来春草鞋分开 / 〔冬尾草鞋〕`
- `〔春中回话〕这一旬你把旧工头回话、路边饭钱与草鞋碎账先顾住了`
- `〔春尾工包〕这一旬先把春尾草鞋香纸、回话脚费和家里盐药锅火分开了`
- `wageFamilySeasonalDensityRegression`
- `wageHouseholdSeasonalDensityRegression`
- `wageElderSeasonalDensityRegression`
- `## 六、第二父快照补记：江南军户次子`
- `不只停在立身入口，而是已沿路二接到 `养家 → 当户 → 养老` 的四季三旬拆账`
- `ming-military-multigen-ledger-2-wage-labor.md`
