# 多代账本三：入城学徒

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。说明学徒路如何把铺里门路、家计与承继状态持续写入下一代。

## 承接边界

学徒路的旧铺回话、回签、熟客与铺里人情不会折成分数，而是以可承接的门路、职业余绪和家中实账继续向后流。旁支过继、弟妹接续、本支次子承继与旁支续承这些承嗣来路，这轮也不再允许在死亡页与重开入口里互相洗掉顺序或词义；只要父辈路线还是 `入城学徒`，`父辈路线=入城学徒` 与整条 lineage token 都要继续稳定可见，由 `siblingLineageRegression` 锁定这组兄弟房续户链。旧回放里那类只写作 `归乡` 的学徒去向，如今也统一并回 `归乡另谋`：它不再只在当前态短暂改名，而要穿过当户、养老、死亡与重开按钮一起稳定可见，这条 alias lifecycle 由 `apprenticeHomeboundAliasLifecycleRegression` 继续锁住。

这份账本还继续把后半生的铺账细耗并入可承接旧账。成年期会显式落 `〔秋脚路〕这一旬先把回铺脚路、托人带话与给掌柜照面的薄礼压进后手里`、`〔年关铺耗〕年关里旧掌柜的薄礼、回铺脚路、灯油针线与来春头程小脚费已被你先分开`；养老期则继续保留 `〔春尾铺脚〕这一旬先把清明香纸、抄手纸费、回铺脚费和灶下锅火分开了`、`〔秋中铺账〕这一旬先把结回旧脚钱、租路饭钱、回话脚费和家里锅火分开了`。`apprenticeFamilySeasonalDensityRegression`、`apprenticeHouseholdSeasonalDensityRegression` 与 `apprenticeElderSeasonalDensityRegression` 锁定的是同一件事：铺里门路要靠逐旬真账续命，不能在死亡页才突然被写成“还有旧识”。

## 六、第二父快照补记：江南军户次子

军籍版不只停在立身入口，而是已沿路三接到 `养家 → 当户 → 养老` 的四季三旬拆账；军籍账本落在 `ming-military-multigen-ledger-3-apprentice.md`。

## 校验锚点

- `先把春中回铺回话与灯油盐药分开 / 〔旧铺回话〕`
- `先把秋中铺账脚费与租路饭钱分开 / 〔秋中铺账〕`
- `先把年下回铺回签与来春脚单分开 / 〔冬尾铺签〕`
- `〔秋脚路〕这一旬先把回铺脚路、托人带话与给掌柜照面的薄礼压进后手里`
- `〔年关铺耗〕年关里旧掌柜的薄礼、回铺脚路、灯油针线与来春头程小脚费已被你先分开`
- `〔春尾铺脚〕这一旬先把清明香纸、抄手纸费、回铺脚费和灶下锅火分开了`
- `apprenticeFamilySeasonalDensityRegression`
- `apprenticeHouseholdSeasonalDensityRegression`
- `apprenticeElderSeasonalDensityRegression`
- `父辈路线=入城学徒`
- `归乡另谋`
- `旁支过继`
- `弟妹接续`
- `本支次子承继`
- `旁支续承`
- `siblingLineageRegression`
- `apprenticeHomeboundAliasLifecycleRegression`
- `## 六、第二父快照补记：江南军户次子`
- `不只停在立身入口，而是已沿路三接到 `养家 → 当户 → 养老` 的四季三旬拆账`
- `ming-military-multigen-ledger-3-apprentice.md`
