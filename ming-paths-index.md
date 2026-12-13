# 五路总索引

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。用于汇总五条立身路、生命周期后半段与多代承接的总口径。

## 当前闭环

立身五路已向后接到完整一生与多代账本，立身 → 成家 → 当户 → 养老 → 死亡与传承 → 下一代重开 已接入同一运行时。五路多代样板（全部完成），并坚持不评分，只保留资源、门路、负债、承继身份与田租等事实性结果。

## 入口与图谱

交互图谱入口已接入运行时，首页沿用 `古代 → 明代 → 江南民籍次子立身的十二个月 → 一生 → 下一代` 这条可见导航。运行时也显式暴露 `死亡 → 下一代重开 → 新一代立身重选`，并把 `父快照ID / 父快照类型 / 户籍类型` 作为跨代归一化字段。首页还保留“父快照入口”卡，当前可切 `江南民籍次子 / 江南军户次子` 两套标准回放基线，并已扩展至 **5 种明代江南出生家世**（含殷实自耕户[宽裕]、匠籍手艺户[班匠折银]、寒门书香户），把民籍、军籍、匠籍与三档家境显式并列给玩家。

## v0.3 / v0.4 权威策划总包目录

- 核心系统总规范：`ming-core-systems-design.md`（分龄主体权、5 种家世、家境三档与宗族义塾、识字三阶、幼年四维属性全周期效用、不婚边界、v0.4 三条高上限路线与闺阁女线）
- 成年大决策与 NPC 关系网：`ming-npc-and-macro-decisions.md`（五路宏观战略决策矩阵、六位固定人物与同龄参照王小乙完整演进状态机）
- 独立数值配置与经济平衡：`ming-economy-balance.md` 与 `ming-demo/data/economy-config.json`（含 `npm run verify:balance` 5 家世×5 路线蒙特卡洛平衡报告）
- 史料考据专卷：`ming-historical-sources.md`（嘉靖四十一年班匠银、一条鞭法、江南米价区间、南直隶乡试解额与基层教育文献核查）
- 像素版首个垂直切片：`ming-pixel/index.html`（按 `ming-design-completion-contract.md` 第五节落地）
- v0.4 高上限进阶三路 + 闺阁女线：`路径六 · 市镇创业·实业致富`（机坊/刻书坊/茶楼、雇工扩坊至江南巨富、隆庆开关出海贸银）、`路径七 · 方外修道·入山问道`（龙虎正一/武当全真、炼丹行医、嘉靖献方敕封真人、82–96岁羽化传说）、`路径八 · 抗倭投军·疆场立功`（戚家军鸳鸯阵、沿海巡哨抗倭晋升至抗倭守备），以及完整可玩的明代江南女子线与第2代真实先父/年代/独子世系衔接。

## 父辈路线

父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举。第二父快照并行存在于民籍与军籍两种起手，军籍已具备独立总览，并补入 `ming-military-founding-snapshot.md`；五路军籍独立正文 + 五路军籍独立多代账本 也已作为独立文档落地。

## 商路与举业补记

商路与举业的年内拆账已并回默认闭环验证，包含 `merchantYearSpecificActionOrderRegression`、`merchantYearSpecificFrictionCoverageRegression`、`merchantRouteShoulderChoiceRegression`、`merchantWinterCounterNoteRegression`、`runExamSupportLedgerYearEndCarryRegression`。商路首年现在把春开路、伏夏与秋试手都压回旬内：春头 / 春中 / 春尾补进 `先把首年春头柜签门包与供读家书分开`、`先把首年春中样价与柜边回话分开`、`先把首年春尾脚单与供读药包分开`，并补上 `春尾口风`，让供读、差钱与旧拖欠若已先压上、却还没先递话或贴回一点现钱时，家里口角直接在春尾同旬见账；伏夏三旬保留 `先把首年伏夏头柜边回帖与供读纸样分开`、`先把首年伏夏中柜边回帖与供读拖账分开`、`先把首年夏尾回客药脚与供读拖账分开`，并把第一口家中口粮前移到 `夏尾口粮`，不再主要靠秋尾、冬尾才集中见米账；秋头 / 秋中 / 秋尾再补 `先把首年秋头回钱拆作供读、拖欠与药包`、`先把首年秋中回签供读与拖欠回话分开`、`先把首年秋尾回签家书与供读药包分开`，不再主要靠几笔通用回钱把春尾、盛夏中腰和秋收尾一起兜住；商路第三年冬清账也继续压回旬内：`先把三年冬头供读差票与拖欠锅火分开`、`先把三年冬中供读拖账与柜边回帖分开`、`先把三年冬尾回钱拆作供读、拖欠与差票`、`先把三年冬尾供读家书与守岁锅火分开`、`先把三年冬尾供读差票与拖欠药包分开` 把供读、差票、旧欠、锅火、药包与柜边回签都留在今冬，而不是拖到来春再并账；若没先留备役，`冬头差票`、`冬尾补差` 会直接在当旬见光。商路议亲三旬现在也并入同一口径：说合 / 回话 / 下聘会显式出现 `先把说合门包与旧账回话分开`、`先把回话拖账与锅火药包分开`、`先把下聘门包与旧账回签分开`、`先把下聘家用与供读底银分开`，把旧账、供读、待收旧租与婚后锅火都压回成婚前的当旬，而不是等婚后再一句“日后慢慢理”；这层由 `merchantMarriageSeasonalDensityRegression` 锁住。商路养家 / 当户 / 养老也都不再只剩“年里大概有回钱”这类摘要，而是分别由 `merchantFamilySeasonalDensityRegression`、`merchantHouseholdSeasonalDensityRegression`、`merchantElderSeasonalDensityRegression` 锁住 `〔伏夏路药〕`、`〔秋路锅火〕`、`先把伏夏柜边回帖与孩子纸样分开`、`先把秋中回签与孩子夹衣分开`、`〔冬中供读〕`、`〔冬尾供读〕`、`先把年下回签与来春草鞋分开`、`〔冬尾草鞋〕` 这些肩部细账，保证供读、夹衣、药包、拖欠与明春门路继续留在当旬前台；商路当户冬中 / 冬尾的 `先把冬中回钱拆作供读、拖欠与药包`、`先把冬尾药包与供读家书分开` 也不再只停在局部回放，并且会在状态侧继续显式累进 `本年户衣药` 这类计数，不再把药包细账缩回一句“冬里受累”。举业链则继续把“秋里先跑互结、具结与廪保口风，冬里可补廪保与资格审查”的分段保结写成显式流程，并把 `〔夏尾口粮〕`、`〔冬尾口粮〕`、`本年举业已结口粮石`、`〔秋中供读〕`、落第后试接教读、第三举业年冬尾补接塾馆教读与 `runExamGuaranteeStagedChainRegression`、`runExamYearTwoAutumnSupportVisibilityRegression`、`examYearThreeWinterTailTutorBridgeRegression` 一起锁进回放；这样举业首年的家中口粮也会先在伏夏见第一口、冬清账下旬再收余口，不再整笔拖到年终总账里重复扣。如今连 `〔三年锅火〕` 也并回默认口径：`举业累计已结口粮石` 会跟着供读旧账一起穿过婚议、养老、死亡与下一代入口，不再让“多年供读”只剩纸墨束脩、不见多年锅火。婚议三旬现在也被压回举业默认闭环：说合 / 回话 / 下聘会显式露出 `先把说合门包与供读旧账分开`、`先把说合夹衣与三年锅火分开`、`先把回话婚札与母纺旧账分开`、`先把回话灯药与身耗药包分开`、`先把下聘家用与三年锅火分开`、`先把下聘回话与教读后手分开`，把供读旧账、母纺贴补、兄婚让读、三年锅火与教读退路都压回婚前各旬，而不是等成婚后再抽象说一句“书路拖婚”；这层由 `examMarriageSeasonalLedgerRegression` 锁住。第三举业年冬尾还要把 `先把三年冬尾婚期回信与回场门包分开` 留在玩家前台，先亮出回场门包，再给出塾馆教读退路与家中续供，不让冬尾肩部重新缩回一句“年末再想办法”；首年秋头 / 冬头则再补 `先把首年秋头保帖底样与婚话夹衣分开`、`先把首年冬头回榜口风与来春帖样分开`，由 `examYearOneUpperDelayVisibilityRegression` 保证延婚肩部仍留在玩家前台。跨代归一化继续锁定 `runParentRouteCarryCanonicalizationRegression`、`militaryFoundingInheritanceRegression`、`currentStateMilitaryFoundingCarryRegression`，并补上 `inheritedLegacyCarryForwardRegression`、`siblingLineageRegression` 与 `apprenticeHomeboundAliasLifecycleRegression` 对“底子不洗白、lineage 不换词、旧学徒去向 `归乡` 统一归一成 `归乡另谋`，且在重开后再换一条立身路时也不掉回旧称呼”的约束。

## 遗余与重开补记

最新闭环还把 `次子承余数 / 绝嗣旁支承旧债 / 待收委托田租 / 分得薄田自耕` 并回默认口径，不再允许死亡页只会写一句“有田有债”，却把真实余产、应收租谷与自耕薄田在下一代入口里洗回空白。`routeAwareEstateResidueDeepReplayRegression` 继续锁定这组 bridge：死亡页、`restartWithHeir`、五路重选与 deep replay 都要同时看见 `结清后的真实余产`、`待收委托田租` 与 `分得薄田自耕`。农路后段还继续把 `早年那回“先押租、后议亲”的定额佃旧约`、`这房临终前留下的委托经营账，也要连着待收租谷一起结清`、`定额佃状态=已立定额佃` 与 `家传农事=2层` 绑进 `farmDeathClosureRegression`；商路与学徒路则把 `亦贾亦儒底子`、`供读底子`、`旧门路衰减` 以及 `父辈路线=入城学徒`、`旁支过继 / 弟妹接续 / 本支次子承继 / 旁支续承` 一并锁进死亡 → 重开 → 换路重选的同义承接。最新还补了一层旧田账守恒：哪怕 `委托租谷=0`、`委托待收租谷=0`，只要上一代已经把薄田坐成 `兄代管薄田 / 书户分得薄田出佃 / 出佃收租` 之一，下一代入口也不能把这层 `委托营生` 洗回“无”；如今这层口径还继续穿过 `成家 → 当户 → 养老 → 死亡 → restartWithHeir` 整条后半生，不允许只在重开入口短暂存在，这一口径由 `delegatedEstateModeZeroRentCarryRegression` 与 `delegatedEstateModeZeroRentLifecycleRegression` 一起锁住。

## 校验锚点

下列片段直接作为文档与运行时对齐锚点：
- `立身五路已向后接到完整一生与多代账本`
- `五路多代样板（全部完成）`
- `不评分`
- `交互图谱入口已接入运行时`
- `古代 → 明代 → 江南民籍次子立身的十二个月 → 一生 → 下一代`
- `先把秋尾回签与灯油针线分开 / 〔秋尾灯油〕`
- `先把春尾扇药与塾门回帖分开 / 〔春尾扇药〕`
- `先把伏夏柜边回帖与孩子纸样分开 / 〔伏夏供读回帖〕`
- `先把伏夏回钱拆作供读、差帖与凉药 / 〔伏夏回钱〕`
- `先把秋头差帖与孩子夹衣分开 / 〔秋头夹衣〕`
- `先把春头药包与锅火家书分开 / 〔春头药包〕`
- `先把伏夏孙辈纸样与凉药门包分开 / 〔伏夏头供读〕`
- `先把夏尾客签与拖欠药包分开 / 〔夏尾拖账〕`
- `先把春头代管脚单与熟号回话分开`
- `先把说合门包与旧账回话分开`
- `先把回话拖账与锅火药包分开`
- `先把下聘门包与旧账回签分开`
- `先把下聘家用与供读底银分开`
- `先把首年春头柜签门包与供读家书分开`
- `先把首年春中样价与柜边回话分开`
- `先把首年春尾脚单与供读药包分开`
- `春尾口风`
- `先把伏夏家书脚费与布药纸包分开`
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
- `先把冬中纸样炭笔与柜边回帖分开`
- `先把伏夏中回钱拆作供读与拖欠`
- `先把二年秋尾试本与拖欠回话分开`
- `先把二年夏尾试本与拖欠回话分开`
- `先把三年秋尾回钱拆作供读、差票与锅火`
- `冬头差票`
- `先把二年秋中试本供读与回客药包分开`
- `先把二年冬头试本样纸与供读回签分开`
- `先把三年春中回钱拆作供读、差钱与药包`
- `先把三年夏尾回钱拆作供读、拖欠与差票`
- `先把三年冬头供读差票与拖欠锅火分开`
- `先把三年冬中供读拖账与柜边回帖分开`
- `先把三年冬尾回钱拆作供读、拖欠与差票`
- `先把首年冬中回钱拆作供读、回话与药包`
- `先把二年春尾试本回签与供读家书分开`
- `先把三年春中婚话回签与馆课灯药分开`
- `先把冬中柜边回帖与供读回签分开`
- `先把冬尾柜边回签与来春样纸分开`
- `先把秋尾差票与回钱脚费分开`
- `先把二年冬尾试本回签与供读家书分开`
- `先把三年冬尾供读家书与守岁锅火分开`
- `先把三年冬尾供读差票与拖欠药包分开`
- `先把冬中回钱拆作供读、拖欠与药包`
- `冬尾补差`
- `先把冬尾药包与供读家书分开`
- `秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查`
- `先把首年秋头保帖底样与婚话夹衣分开`
- `先把首年冬头回榜口风与来春帖样分开`
- `〔秋中供读〕`
- `落第后试接教读`
- `先把三年冬尾婚期回信与回场门包分开`
- `examYearOneUpperDelayVisibilityRegression`
- `examYearThreeWinterTailTutorBridgeRegression`
- `第三举业年冬尾补接塾馆教读`
- `runExamSupportLedgerYearEndCarryRegression`
- `runExamGuaranteeStagedChainRegression`
- `runExamYearTwoAutumnSupportVisibilityRegression`
- `merchantYearSpecificActionOrderRegression`
- `merchantYearSpecificFrictionCoverageRegression`
- `merchantRouteShoulderChoiceRegression`
- `merchantWinterCounterNoteRegression`
- `〔伏夏路药〕`
- `〔秋路锅火〕`
- `merchantFamilySeasonalDensityRegression`
- `merchantMarriageSeasonalDensityRegression`
- `merchantHouseholdSeasonalDensityRegression`
- `merchantElderSeasonalDensityRegression`
- `〔冬中供读〕`
- `〔冬尾供读〕`
- `runParentRouteCarryCanonicalizationRegression`
- `militaryFoundingInheritanceRegression`
- `currentStateMilitaryFoundingCarryRegression`
- `次子承余数 / 绝嗣旁支承旧债 / 待收委托田租 / 分得薄田自耕`
- `结清后的真实余产`
- `早年那回“先押租、后议亲”的定额佃旧约`
- `这房临终前留下的委托经营账，也要连着待收租谷一起结清`
- `定额佃状态=已立定额佃`
- `家传农事=2层`
- `farmDeathClosureRegression`
- `亦贾亦儒底子`
- `供读底子`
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
- `死亡 → 下一代重开 → 新一代立身重选`
- `父快照ID / 父快照类型 / 户籍类型`
- `父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举`
