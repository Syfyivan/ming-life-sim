# 生命周期扩展

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。用于定义从立身后半段到跨代重开的统一守恒口径。

## 生命周期链路

成家 → 当户 → 诸子均分 → 养老 → 死亡传承 是当前文字版后半生的主干。五路可递归重开，且死亡页、重开按钮、承嗣来路与下一代入口保持同一套字段来源，不回滚成白纸。

## 统一规则

五路共享同一套时间/三币种/镜像/未取得守恒规则，继续用田亩、存米、白银、铜钱、负债、待结田租和供读旧账承接事实结果。父快照与承继字段统一走 `父快照ID / 父快照类型 / 户籍类型`，避免军籍/民籍在 deep replay 或当前态直切时互相写坏。第二父快照总览另见 `ming-military-founding-snapshot.md`，并在生命周期说明里单列（军籍者）承接口径。

## 校验与桥接

举业链与跨代桥接继续以 `runExamSupportLedgerYearEndCarryRegression`、`runExamYearThreeSpringShoulderVisibilityRegression`、`runParentRouteCarryCanonicalizationRegression` 为锚。供读旧账=三年共供读，且举业与商路、家计、婚配、养老都在同一套 route-aware 承接里落账。最新闭环里，商路首年春开路、伏夏与秋试手都已补成显式细账：春头 / 春中 / 春尾的 `先把首年春头柜签门包与供读家书分开`、`先把首年春中样价与柜边回话分开`、`先把首年春尾脚单与供读药包分开`，并补上 `春尾口风`，让供读、差钱与旧拖欠若已压上、却还没先递话或贴回一点现钱时，家里口角直接在春尾同旬见账；伏夏三旬的 `先把首年伏夏头柜边回帖与供读纸样分开`、`先把首年伏夏中柜边回帖与供读拖账分开`、`先把首年夏尾回客药脚与供读拖账分开`，以及前移到同季的 `夏尾口粮`；再加上秋头 / 秋中 / 秋尾的 `先把首年秋头回钱拆作供读、拖欠与药包`、`先把首年秋中回签供读与拖欠回话分开`、`先把首年秋尾回签家书与供读药包分开`，都不再主要靠几笔通用回钱兜住供读、拖欠、回帖、药脚与家计去向；第三商年冬清账也已拆到冬头 / 冬中 / 冬尾三旬：`先把三年冬头供读差票与拖欠锅火分开`、`先把三年冬中供读拖账与柜边回帖分开`、`先把三年冬尾回钱拆作供读、拖欠与差票`、`先把三年冬尾供读家书与守岁锅火分开`、`先把三年冬尾供读差票与拖欠药包分开`，让供读、差票、旧欠、锅火、药包与柜边回签都继续留在年关同年，而不是放到来春再并一笔；冬清账若没先留备役，`冬头差票`、`冬尾补差` 也会在旬内直接见光，不再整笔拖回年终；商路议亲三旬也继续沿用同一口径：说合 / 回话 / 下聘现在会显式出现 `先把说合门包与旧账回话分开`、`先把回话拖账与锅火药包分开`、`先把下聘门包与旧账回签分开`、`先把下聘家用与供读底银分开`，把旧账、供读、待收旧租与婚后锅火都压回婚前各旬，而不是等婚后再抽象概括；这层由 `merchantMarriageSeasonalDensityRegression` 锁定。商路养家 / 当户 / 养老三段也继续把 `〔伏夏路药〕`、`〔秋路锅火〕`、`先把伏夏柜边回帖与孩子纸样分开`、`先把秋中回签与孩子夹衣分开`、`〔冬中供读〕`、`〔冬尾供读〕` 压回同年对应旬位，并由 `merchantFamilySeasonalDensityRegression`、`merchantHouseholdSeasonalDensityRegression`、`merchantElderSeasonalDensityRegression` 锁住，不让供读底银、夹衣、药包、拖欠与明春门路重新缩回年终摘要；商路当户冬中 / 冬尾继续把 `先把冬中回钱拆作供读、拖欠与药包`、`先把冬尾药包与供读家书分开` 压回同一年，同时让 `本年户衣药` 这种细项计数跟着前台拆账一起出现，不再只留一句“身体受了累”。举业则把“秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查”、`〔夏尾口粮〕`、`〔冬尾口粮〕`、`本年举业已结口粮石`、`〔秋中供读〕`、落第后试接教读，以及第三举业年冬尾仍可补接塾馆教读一并写进可见链路；这样首年举业的家中锅火会先在伏夏压下第一口，冬清账下旬再收余口，不再把整年口粮都拖到年终总账里重复结。如今连 `〔三年锅火〕` 也被并进举业旧账：`举业累计已结口粮石` 会和 `供读旧账=三年共供读` 一起带进婚议、养老、死亡与重开，不再让“家里多年供你读书”只剩纸墨束脩。婚议三旬现在也被补成显式细账：说合 / 回话 / 下聘会露出 `先把说合门包与供读旧账分开`、`先把说合夹衣与三年锅火分开`、`先把回话婚札与母纺旧账分开`、`先把回话灯药与身耗药包分开`、`先把下聘家用与三年锅火分开`、`先把下聘回话与教读后手分开`，让供读旧账、母纺贴补、兄婚让读、三年锅火与教读退路直接压回婚前各旬，并由 `examMarriageSeasonalLedgerRegression` 锁住。第三举业年冬尾还要把 `先把三年冬尾婚期回信与回场门包分开` 留在前台，并由 `examYearThreeWinterTailTutorBridgeRegression` 锁住“先见回场门包，再见塾馆教读退路与家中续供”的排序，避免冬尾桥接重新缩回一句年终摘要。首年举业肩部现在还继续把 `先把首年秋头保帖底样与婚话夹衣分开`、`先把首年冬头回榜口风与来春帖样分开` 放在玩家前台，由 `examYearOneUpperDelayVisibilityRegression` 锁定“延婚上移”不会遮掉供读明账与家中续供；跨代桥接则再补上 `亦贾亦儒底子`、`供读底子`、`旧门路衰减` 不会在旁支接祧续户后被洗掉，`父辈路线=入城学徒` 与 `旁支过继 / 弟妹接续 / 本支次子承继 / 旁支续承` 这些 lineage token 也必须在死亡页和重开入口同义续接。与此同时，学徒旧去向里只写作 `归乡` 的旧称呼也统一改成 `归乡另谋`，并由 `apprenticeHomeboundAliasLifecycleRegression` 锁住它在当户、养老、死亡、下一代重开以及重开后再换路时的同义承接，不再把同一条回乡去路拆成两种状态。

死亡 → 重开 这段现在还继续显式承接 `结清后的真实余产`。也就是说，`次子承余数 / 绝嗣旁支承旧债 / 待收委托田租 / 分得薄田自耕` 不再只是死亡页说明文字，而要同时落进 `restartWithHeir` 与五路重选起手提示；`routeAwareEstateResidueDeepReplayRegression` 用来锁定这组 residue bridge，不让 deep replay 再出现“死亡页看得见、下一代状态却掉空”的假闭环。农路后段则再明确一层：`早年那回“先押租、后议亲”的定额佃旧约`、`这房临终前留下的委托经营账，也要连着待收租谷一起结清`、`定额佃状态=已立定额佃` 与 `家传农事=2层`，都要穿过 `farmDeathClosureRegression` 的死亡页与重开起手，不再只停留在老人阶段口述。现在连委托经营模式本身也补成硬约束：即便 `委托租谷=0`、`委托待收租谷=0`，上一代若已把薄田坐成 `兄代管薄田 / 书户分得薄田出佃 / 出佃收租`，死亡页、重开入口与换路后的起手都必须继续看见这层 `委托营生`，不能被洗回“无”；如今这层字段还要穿过 `成家 → 当户 → 养老 → 死亡 → 重开` 整条链路保持同义可见，不允许只在结算节点短暂出现；这组桥接由 `delegatedEstateModeZeroRentCarryRegression` 与 `delegatedEstateModeZeroRentLifecycleRegression` 继续锁定。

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
- `先把首年春头柜签门包与供读家书分开`
- `先把说合门包与旧账回话分开`
- `先把回话拖账与锅火药包分开`
- `先把下聘门包与旧账回签分开`
- `先把下聘家用与供读底银分开`
- `先把首年春中样价与柜边回话分开`
- `先把首年春尾脚单与供读药包分开`
- `春尾口风`
- `先把伏夏回钱拆作供读、差帖与凉药`
- `先把首年伏夏头柜边回帖与供读纸样分开`
- `先把首年伏夏中柜边回帖与供读拖账分开`
- `先把首年夏尾回客药脚与供读拖账分开`
- `夏尾口粮`
- `冬尾口粮`
- `本年举业已结口粮石`
- `〔三年锅火〕`
- `举业累计已结口粮石`
- `先把首年秋头回钱拆作供读、拖欠与药包`
- `先把首年秋中回签供读与拖欠回话分开`
- `先把首年秋尾回签家书与供读药包分开`
- `冬头差票`
- `先把二年春尾试本回签与供读家书分开`
- `先把三年春中婚话回签与馆课灯药分开`
- `先把三年冬头供读差票与拖欠锅火分开`
- `先把三年冬中供读拖账与柜边回帖分开`
- `先把三年冬尾回钱拆作供读、拖欠与差票`
- `先把三年冬尾供读家书与守岁锅火分开`
- `先把三年冬尾供读差票与拖欠药包分开`
- `先把冬中回钱拆作供读、拖欠与药包`
- `冬尾补差`
- `先把冬尾药包与供读家书分开`
- `〔伏夏路药〕`
- `〔秋路锅火〕`
- `merchantFamilySeasonalDensityRegression`
- `merchantMarriageSeasonalDensityRegression`
- `merchantHouseholdSeasonalDensityRegression`
- `merchantElderSeasonalDensityRegression`
- `〔冬中供读〕`
- `〔冬尾供读〕`
- `秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查`
- `先把首年秋头保帖底样与婚话夹衣分开`
- `先把首年冬头回榜口风与来春帖样分开`
- `〔秋中供读〕`
- `落第后试接教读`
- `先把三年冬尾婚期回信与回场门包分开`
- `examYearOneUpperDelayVisibilityRegression`
- `examYearThreeWinterTailTutorBridgeRegression`
- `第三举业年冬尾仍可补接塾馆教读`
- `runExamGuaranteeStagedChainRegression`
- `runExamYearTwoAutumnSupportVisibilityRegression`
- `runParentRouteCarryCanonicalizationRegression`
- `结清后的真实余产`
- `次子承余数 / 绝嗣旁支承旧债 / 待收委托田租 / 分得薄田自耕`
- `早年那回“先押租、后议亲”的定额佃旧约`
- `这房临终前留下的委托经营账，也要连着待收租谷一起结清`
- `定额佃状态=已立定额佃`
- `家传农事=2层`
- `farmDeathClosureRegression`
- `亦贾亦儒底子`
- `旧门路衰减`
- `父辈路线=入城学徒`
- `归乡另谋`
- `旁支过继 / 弟妹接续 / 本支次子承继 / 旁支续承`
- `inheritedLegacyCarryForwardRegression`
- `apprenticeHomeboundAliasLifecycleRegression`
- `siblingLineageRegression`
- `routeAwareEstateResidueDeepReplayRegression`
- `委托营生口径不能因零租谷 / 零待收而洗回“无”`
- `兄代管薄田 / 书户分得薄田出佃 / 出佃收租`
- `delegatedEstateModeZeroRentCarryRegression`
- `delegatedEstateModeZeroRentLifecycleRegression`
- `父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举`
