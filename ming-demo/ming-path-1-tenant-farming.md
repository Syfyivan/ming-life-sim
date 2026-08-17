# 路线一：留乡佃田

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。农路在成年后继续维持四季三旬，并把中后年完整接到家计与多代。

## 节奏

路线一：留乡佃田。十二个月节奏总览以春耕 / 夏管 / 秋收 / 冬闲为骨架，每季上中下三旬推进，前期耕作、后期养家、当户与养老都继续按同一节奏拆开。

## 后半生承接

农路的 `养家`、`当户`、`养老` 已从一次年终结算拆回全年细账。后半段重点不再是多一个按钮，而是把清明香纸、水口脚费、看田饭钱、催租脚费、灯炭谷秧这些细耗按真实时点压回账本，并在 `farmElderSeasonalDensityRegression` 下保持密度与守恒。

这一轮农路闭环还把 `分得薄田自耕` 与 `待收委托田租` 接进死亡 → 重开。也就是说，当户阶段若把分得薄田真正坐成自耕账，或账上还挂着一笔未收租谷，下一代起手就必须继续看见这层 `结清后的真实余产`，不能再退回一句空泛“名下有田”；这组 bridge 由 `routeAwareEstateResidueDeepReplayRegression` 继续锁定。农路死亡页现在还会把 `早年那回“先押租、后议亲”的定额佃旧约`、`这房临终前留下的委托经营账，也要连着待收租谷一起结清` 直接写明，并把 `定额佃状态=已立定额佃`、`家传农事=2层` 一路带到下一代入口，由 `farmDeathClosureRegression` 锁住这条“老年冬收束 → 死亡结清 → 重开起手”的农路后段闭环。现在连“谁在替你看这几亩薄田”也不能在零账面时被洗掉：哪怕 `委托租谷=0`、`委托待收租谷=0`，只要上一代已经把薄田坐成 `兄代管薄田`，下一代也必须继续看见这层 `委托营生`，而不是被重写成“无”；而且这层口径不只停在重开入口，成家、当户、养老到死亡页整条后半生也都不能把它洗掉，这一点由 `delegatedEstateModeZeroRentCarryRegression` 与 `delegatedEstateModeZeroRentLifecycleRegression` 一起锁住。

## 八、第二父快照补记：江南军户次子

军籍版农路沿用同样的春耕 / 夏管 / 秋收 / 冬闲骨架，后半生 `养家 → 当户 → 养老` 也已按四季三旬拆账，并会先替军装/盘缠留后手；对应军籍正文落在 `ming-military-path-1-tenant-farming.md`。

## 校验锚点

- `路线一：留乡佃田`
- `十二个月节奏总览`
- `〔春尾香纸〕`
- `先把春中水口脚费与清明香纸分开`
- `先把伏夏看田饭钱与凉药草帽分开`
- `先把秋尾看田饭钱与催租脚费分开`
- `先把冬中灯炭与来春谷秧分开`
- `farmElderSeasonalDensityRegression`
- `farmDeathClosureRegression`
- `分得薄田自耕`
- `待收委托田租`
- `结清后的真实余产`
- `早年那回“先押租、后议亲”的定额佃旧约`
- `这房临终前留下的委托经营账，也要连着待收租谷一起结清`
- `定额佃状态=已立定额佃`
- `家传农事=2层`
- `routeAwareEstateResidueDeepReplayRegression`
- `委托营生口径不能因零租谷 / 零待收而洗回“无”`
- `兄代管薄田`
- `delegatedEstateModeZeroRentCarryRegression`
- `delegatedEstateModeZeroRentLifecycleRegression`
- `## 八、第二父快照补记：江南军户次子`
- `后半生 `养家 → 当户 → 养老` 也已按四季三旬拆账`
- `ming-military-path-1-tenant-farming.md`
