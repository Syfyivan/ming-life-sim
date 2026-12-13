# 多代账本一：留乡佃田

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。说明农路如何把未取得、旧债、田面与承继身份带到下一代。

## 承接边界

农路在多代账本里把田亩、存米、白银、铜钱、旧债与待结田租分开记录。委托田租作为“应收”承接，不自动折现成下一代期初存米。

这套账本现在还显式区分 `次子承余数` 与 `绝嗣旁支承旧债`。死亡结算只把 `结清后的真实余产` 带进下一代：若上一代把分得薄田坐成了 `分得薄田自耕`，这层自耕账会原样压到下一代门前；若还挂着 `待收委托田租`，也只按“应收未得”继续显示，不能偷算进起手存米。`routeAwareEstateResidueDeepReplayRegression` 用来锁定这组 residue carry。农路旧约与自耕承继这轮还继续写实到死亡页和重开口径：`早年那回“先押租、后议亲”的定额佃旧约`、`这房临终前留下的委托经营账，也要连着待收租谷一起结清`、`定额佃状态=已立定额佃` 与 `家传农事=2层` 都不再只停在老年说明里，而由 `farmDeathClosureRegression` 锁定为跨代账本字段。现在账本连委托经营模式本身也不再偷白洗：即便 `委托租谷=0`、`委托待收租谷=0`，`兄代管薄田 / 书户分得薄田出佃 / 出佃收租` 这类已经坐实的 `委托营生` 仍要继续带进下一代，而不是被改写成“无”；而且这层账本字段还要穿过 `成家 → 当户 → 养老 → 死亡 → 重开` 整条后半生，不允许只在死亡页和重开入口短暂可见，这一层由 `delegatedEstateModeZeroRentCarryRegression` 与 `delegatedEstateModeZeroRentLifecycleRegression` 一起锁定。

## 六、第二父快照补记：江南军户次子

军籍版不只停在立身入口，而是已沿路一接到 `养家 → 当户 → 养老` 的四季三旬拆账；军籍账本落在 `ming-military-multigen-ledger-1-tenant-farming.md`。

## 校验锚点

- `## 六、第二父快照补记：江南军户次子`
- `不只停在立身入口，而是已沿路一接到 `养家 → 当户 → 养老` 的四季三旬拆账`
- `ming-military-multigen-ledger-1-tenant-farming.md`
- `〔春尾香纸〕`
- `先把春中水口脚费与清明香纸分开`
- `先把冬中佃账回签与灯炭谷种分开`
- `先把伏夏看田饭钱与凉药草帽分开`
- `先把秋尾看田饭钱与催租脚费分开`
- `先把冬中灯炭与来春谷秧分开`
- `次子承余数`
- `绝嗣旁支承旧债`
- `结清后的真实余产`
- `分得薄田自耕`
- `待收委托田租`
- `早年那回“先押租、后议亲”的定额佃旧约`
- `这房临终前留下的委托经营账，也要连着待收租谷一起结清`
- `定额佃状态=已立定额佃`
- `家传农事=2层`
- `farmDeathClosureRegression`
- `routeAwareEstateResidueDeepReplayRegression`
- `委托营生口径不能因零租谷 / 零待收而洗回“无”`
- `兄代管薄田 / 书户分得薄田出佃 / 出佃收租`
- `delegatedEstateModeZeroRentCarryRegression`
- `delegatedEstateModeZeroRentLifecycleRegression`
