const REQUIRED_ROUTE_DOCS = [
  'ming-path-1-tenant-farming.md',
  'ming-path-2-wage-labor.md',
  'ming-path-3-apprentice.md',
  'ming-path-4-merchant.md',
  'ming-path-5-civil-exam.md'
];

const REQUIRED_LEDGER_DOCS = [
  'ming-multigen-ledger-1-tenant-farming.md',
  'ming-multigen-ledger-2-wage-labor.md',
  'ming-multigen-ledger-3-apprentice.md',
  'ming-multigen-ledger-4-merchant.md',
  'ming-multigen-ledger-5-civil-exam.md'
];

const REQUIRED_LEDGER_SYNC_DOCS = [
  {
    file: 'ming-multigen-ledger-1-tenant-farming.md',
    mustInclude: [
      '〔春尾香纸〕',
      '先把春中水口脚费与清明香纸分开',
      '先把冬中佃账回签与灯炭谷种分开',
      '先把伏夏看田饭钱与凉药草帽分开',
      '先把秋尾看田饭钱与催租脚费分开',
      '先把冬中灯炭与来春谷秧分开',
      '次子承余数',
      '绝嗣旁支承旧债',
      '结清后的真实余产',
      '分得薄田自耕',
      '待收委托田租',
      '早年那回“先押租、后议亲”的定额佃旧约',
      '这房临终前留下的委托经营账，也要连着待收租谷一起结清',
      '定额佃状态=已立定额佃',
      '家传农事=2层',
      'farmDeathClosureRegression',
      'routeAwareEstateResidueDeepReplayRegression',
      '委托营生口径不能因零租谷 / 零待收而洗回“无”',
      '兄代管薄田 / 书户分得薄田出佃 / 出佃收租',
      'delegatedEstateModeZeroRentCarryRegression',
      'delegatedEstateModeZeroRentLifecycleRegression'
    ]
  },
  {
    file: 'ming-multigen-ledger-2-wage-labor.md',
    mustInclude: [
      '先把秋尾回签与灯油针线分开 / 〔秋尾灯油〕',
      '先把冬头回签与孩子炭笔分开 / 〔冬头炭笔〕',
      '先把年下回签与来春草鞋分开 / 〔冬尾草鞋〕',
      '〔春中回话〕这一旬你把旧工头回话、路边饭钱与草鞋碎账先顾住了',
      '〔春尾工包〕这一旬先把春尾草鞋香纸、回话脚费和家里盐药锅火分开了',
      'wageFamilySeasonalDensityRegression',
      'wageHouseholdSeasonalDensityRegression',
      'wageElderSeasonalDensityRegression'
    ]
  },
  {
    file: 'ming-multigen-ledger-3-apprentice.md',
    mustInclude: [
      '先把春中回铺回话与灯油盐药分开 / 〔旧铺回话〕',
      '先把秋中铺账脚费与租路饭钱分开 / 〔秋中铺账〕',
      '先把年下回铺回签与来春脚单分开 / 〔冬尾铺签〕',
      '〔秋脚路〕这一旬先把回铺脚路、托人带话与给掌柜照面的薄礼压进后手里',
      '〔年关铺耗〕年关里旧掌柜的薄礼、回铺脚路、灯油针线与来春头程小脚费已被你先分开',
      '〔春尾铺脚〕这一旬先把清明香纸、抄手纸费、回铺脚费和灶下锅火分开了',
      'apprenticeFamilySeasonalDensityRegression',
      'apprenticeHouseholdSeasonalDensityRegression',
      'apprenticeElderSeasonalDensityRegression',
      '父辈路线=入城学徒',
      '归乡另谋',
      '旁支过继',
      '弟妹接续',
      '本支次子承继',
      '旁支续承',
      'siblingLineageRegression',
      'apprenticeHomeboundAliasLifecycleRegression'
    ]
  },
  {
    file: 'ming-multigen-ledger-4-merchant.md',
    mustInclude: [
      '先把伏夏柜边回帖与孩子纸样分开 / 〔伏夏供读回帖〕',
      '先把秋头差帖与孩子夹衣分开 / 〔秋头夹衣〕',
      '先把明春牙帖与里书回签分开 / 〔冬尾牙帖〕',
      '先把春头药包与锅火家书分开 / 〔春头药包〕',
      '先把伏夏孙辈纸样与凉药门包分开 / 〔伏夏头供读〕',
      '先把夏尾客签与拖欠药包分开 / 〔夏尾拖账〕',
      '〔伏夏路药〕',
      '〔秋路锅火〕',
      '先把说合门包与旧账回话分开',
      '先把回话拖账与锅火药包分开',
      '先把下聘门包与旧账回签分开',
      '先把下聘家用与供读底银分开',
      '先把春头代管脚单与熟号回话分开',
      '先把首年春头柜签门包与供读家书分开',
      '先把首年春中样价与柜边回话分开',
      '先把首年春尾脚单与供读药包分开',
      '先把伏夏家书脚费与布药纸包分开',
      '先把首年伏夏头柜边回帖与供读纸样分开',
      '先把首年伏夏中柜边回帖与供读拖账分开',
      '先把首年夏尾回客药脚与供读拖账分开',
      '先把首年秋头回钱拆作供读、拖欠与药包',
      '先把首年秋中回签供读与拖欠回话分开',
      '先把首年秋尾回签家书与供读药包分开',
      '冬头差票',
      '先把伏夏回钱拆作供读、差帖与凉药',
      '先把冬中纸样炭笔与柜边回帖分开',
      '先把伏夏中回钱拆作供读与拖欠',
      '先把二年秋尾试本与拖欠回话分开',
      '先把二年夏尾试本与拖欠回话分开',
      '先把三年秋尾回钱拆作供读、差票与锅火',
      '先把二年秋中试本供读与回客药包分开',
      '先把二年冬头试本样纸与供读回签分开',
      '先把三年春中回钱拆作供读、差钱与药包',
      '先把三年夏尾回钱拆作供读、拖欠与差票',
      '先把三年冬头供读差票与拖欠锅火分开',
      '先把三年冬中供读拖账与柜边回帖分开',
      '先把三年冬尾回钱拆作供读、拖欠与差票',
      '先把首年冬中回钱拆作供读、回话与药包',
      '先把二年春尾试本回签与供读家书分开',
      '先把三年春中婚话回签与馆课灯药分开',
      '先把冬中柜边回帖与供读回签分开',
      '先把冬尾柜边回签与来春样纸分开',
      '先把秋尾差票与回钱脚费分开',
      '先把二年冬尾试本回签与供读家书分开',
      '先把三年冬尾供读家书与守岁锅火分开',
      '先把三年冬尾供读差票与拖欠药包分开',
      '先把冬中回钱拆作供读、拖欠与药包',
      '冬尾补差',
      '先把冬尾药包与供读家书分开',
      'merchantFamilySeasonalDensityRegression',
      'merchantMarriageSeasonalDensityRegression',
      'merchantHouseholdSeasonalDensityRegression',
      'merchantElderSeasonalDensityRegression',
      '〔冬中供读〕',
      '〔冬尾供读〕',
      '亦贾亦儒底子',
      '供读底子',
      '旧门路衰减',
      'inheritedLegacyCarryForwardRegression'
    ]
  },
  {
    file: 'ming-multigen-ledger-5-civil-exam.md',
    mustInclude: [
      '先把春尾扇药与塾门回帖分开 / 〔春尾扇药〕',
      '先把秋中馆账脚费与租路饭钱分开 / 〔秋中馆脚〕',
      '先把年下回话与炭药草鞋分开 / 〔冬尾炭鞋〕',
      '秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查',
      '先把首年秋头保帖底样与婚话夹衣分开',
      '先把首年冬头回榜口风与来春帖样分开',
      '〔夏尾口粮〕',
      '〔冬尾口粮〕',
      '本年举业已结口粮石',
      '〔三年锅火〕',
      '举业累计已结口粮石',
      '〔秋中供读〕',
      '落第后试接教读',
      '先把三年冬尾婚期回信与回场门包分开',
      'examYearOneUpperDelayVisibilityRegression',
      'examYearThreeWinterTailTutorBridgeRegression',
      'runExamSupportLedgerYearEndCarryRegression',
      'runExamGuaranteeStagedChainRegression',
      'runExamYearTwoAutumnSupportVisibilityRegression',
      '供读旧账=三年共供读'
    ]
  }
];

const REQUIRED_DESIGN_DOCS = [
  {
    file: 'ming-core-systems-design.md',
    mustInclude: [
      '分龄操作主体与能动性边界',
      '家境三档与明代江南资源获取通道',
      '识字三阶模型',
      '禁止 15 岁免费点“温书”白嫖开蒙',
      '宗族义塾',
      '幼年四维属性全周期效用矩阵',
      '不婚与无子女边界规范'
    ]
  },
  {
    file: 'ming-npc-and-macro-decisions.md',
    mustInclude: [
      'L0 底层守恒细账',
      'L2 成年战略大决策',
      '王小乙',
      '独立纺绩私账',
      '防反模式红线'
    ]
  },
  {
    file: 'ming-economy-balance.md',
    mustInclude: [
      'economy-config.json',
      '100 局',
      '蒙特卡洛',
      '留乡佃田',
      '徽商商路'
    ]
  },
  {
    file: 'ming-historical-sources.md',
    mustInclude: [
      '嘉靖四十一年',
      '班匠折银',
      '一条鞭法',
      '南直隶应天府乡试',
      'Evelyn S. Rawski'
    ]
  },
  {
    file: 'ming-design-completion-contract.md',
    mustInclude: [
      'design-complete-for-current-scope',
      '不使用成功分、排名、最优路线或道德分',
      '旧回放摘要不能代替当前注册表结果',
      '更多地域与父快照、女性主人公完整视角、多人同县',
      'ming-demo/design-doc-specs.js'
    ]
  },
  {
    file: 'ming-player-experience-contract.md',
    mustInclude: [
      '生活细节多，不等于按钮必须多',
      '最多 6 个方向',
      '25—36 次决定',
      '本旬已选，待结算',
      '资格指引只推荐当前真能执行的动作',
      '举业报名按“春夏准备 → 秋冬正式担保 → 下一旬亲自决定是否应试”呈现',
      '一次正式担保就是一次完整办理'
    ]
  },
  {
    file: 'ming-paths-index.md',
    mustInclude: [
      '立身五路已向后接到完整一生与多代账本',
      '五路多代样板（全部完成）',
      '不评分',
      '交互图谱入口已接入运行时',
      '古代 → 明代 → 江南民籍次子立身的十二个月 → 一生 → 下一代',
      '先把秋尾回签与灯油针线分开 / 〔秋尾灯油〕',
      '先把春尾扇药与塾门回帖分开 / 〔春尾扇药〕',
      '先把伏夏柜边回帖与孩子纸样分开 / 〔伏夏供读回帖〕',
      '冬头差票',
      '先把伏夏回钱拆作供读、差帖与凉药 / 〔伏夏回钱〕',
      '先把秋头差帖与孩子夹衣分开 / 〔秋头夹衣〕',
      '先把春头药包与锅火家书分开 / 〔春头药包〕',
      '先把伏夏孙辈纸样与凉药门包分开 / 〔伏夏头供读〕',
      '先把夏尾客签与拖欠药包分开 / 〔夏尾拖账〕',
      '先把春头代管脚单与熟号回话分开',
      '先把首年春头柜签门包与供读家书分开',
      '先把首年春中样价与柜边回话分开',
      '先把首年春尾脚单与供读药包分开',
      '先把伏夏家书脚费与布药纸包分开',
      '先把冬中纸样炭笔与柜边回帖分开',
      '先把伏夏中回钱拆作供读与拖欠',
      '冬尾口粮',
      '本年举业已结口粮石',
      '先把首年秋头回钱拆作供读、拖欠与药包',
      '先把首年秋中回签供读与拖欠回话分开',
      '先把首年秋尾回签家书与供读药包分开',
      '先把二年秋尾试本与拖欠回话分开',
      '先把二年夏尾试本与拖欠回话分开',
      '先把三年秋尾回钱拆作供读、差票与锅火',
      '先把二年秋中试本供读与回客药包分开',
      '先把二年冬头试本样纸与供读回签分开',
      '先把三年春中回钱拆作供读、差钱与药包',
      '先把三年夏尾回钱拆作供读、拖欠与差票',
      '先把首年冬中回钱拆作供读、回话与药包',
      '先把二年春尾试本回签与供读家书分开',
      '先把三年春中婚话回签与馆课灯药分开',
      '先把冬中柜边回帖与供读回签分开',
      '先把冬尾柜边回签与来春样纸分开',
      '先把秋尾差票与回钱脚费分开',
      '先把二年冬尾试本回签与供读家书分开',
      '先把三年冬尾供读家书与守岁锅火分开',
      '先把冬中回钱拆作供读、拖欠与药包',
      '冬尾补差',
      '先把冬尾药包与供读家书分开',
      '秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查',
      '〔秋中供读〕',
      '落第后试接教读',
      'runExamSupportLedgerYearEndCarryRegression',
      'runExamGuaranteeStagedChainRegression',
      'runExamYearTwoAutumnSupportVisibilityRegression',
      'merchantYearSpecificActionOrderRegression',
      'merchantYearSpecificFrictionCoverageRegression',
      'merchantRouteShoulderChoiceRegression',
      'merchantWinterCounterNoteRegression',
      '〔伏夏路药〕',
      '〔秋路锅火〕',
      'merchantFamilySeasonalDensityRegression',
      'merchantMarriageSeasonalDensityRegression',
      'merchantHouseholdSeasonalDensityRegression',
      'merchantElderSeasonalDensityRegression',
      '〔冬中供读〕',
      '〔冬尾供读〕',
      'runParentRouteCarryCanonicalizationRegression',
      'militaryFoundingInheritanceRegression',
      'currentStateMilitaryFoundingCarryRegression',
      '次子承余数 / 绝嗣旁支承旧债 / 待收委托田租 / 分得薄田自耕',
      '结清后的真实余产',
      '早年那回“先押租、后议亲”的定额佃旧约',
      '这房临终前留下的委托经营账，也要连着待收租谷一起结清',
      '定额佃状态=已立定额佃',
      '家传农事=2层',
      'farmDeathClosureRegression',
      '亦贾亦儒底子',
      '供读底子',
      '旧门路衰减',
      '父辈路线=入城学徒',
      '旁支过继 / 弟妹接续 / 本支次子承继 / 旁支续承',
      'inheritedLegacyCarryForwardRegression',
      'siblingLineageRegression',
      'routeAwareEstateResidueDeepReplayRegression',
      '委托营生口径不能因零租谷 / 零待收而洗回“无”',
      '兄代管薄田 / 书户分得薄田出佃 / 出佃收租',
      'delegatedEstateModeZeroRentCarryRegression',
      'delegatedEstateModeZeroRentLifecycleRegression',
      '死亡 → 下一代重开 → 新一代立身重选',
      '父快照ID / 父快照类型 / 户籍类型',
      '父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举'
    ]
  },
  {
    file: 'ming-lifecycle-extension.md',
    mustInclude: [
      '成家 → 当户 → 诸子均分 → 养老 → 死亡传承',
      '五路可递归重开',
      '共享同一套时间/三币种/镜像/未取得守恒规则',
      'militaryFoundingInheritanceRegression',
      'currentStateMilitaryFoundingCarryRegression',
      '父快照ID / 父快照类型 / 户籍类型',
      'runExamSupportLedgerYearEndCarryRegression',
      'runExamYearThreeSpringShoulderVisibilityRegression',
      '先把三年冬尾婚期回信与回场门包分开',
      'examYearThreeWinterTailTutorBridgeRegression',
      '供读旧账=三年共供读',
      '〔三年锅火〕',
      '举业累计已结口粮石',
      '先把首年春头柜签门包与供读家书分开',
      '先把说合门包与旧账回话分开',
      '先把回话拖账与锅火药包分开',
      '先把下聘门包与旧账回签分开',
      '先把下聘家用与供读底银分开',
      '先把首年春中样价与柜边回话分开',
      '先把首年春尾脚单与供读药包分开',
      '先把伏夏回钱拆作供读、差帖与凉药',
      '先把首年伏夏头柜边回帖与供读纸样分开',
      '先把首年伏夏中柜边回帖与供读拖账分开',
      '先把首年夏尾回客药脚与供读拖账分开',
      '冬尾口粮',
      '本年举业已结口粮石',
      '先把首年秋头回钱拆作供读、拖欠与药包',
      '先把首年秋中回签供读与拖欠回话分开',
      '先把首年秋尾回签家书与供读药包分开',
      '冬头差票',
      '先把二年春尾试本回签与供读家书分开',
      '先把三年春中婚话回签与馆课灯药分开',
      '先把三年冬头供读差票与拖欠锅火分开',
      '先把三年冬中供读拖账与柜边回帖分开',
      '先把三年冬尾回钱拆作供读、拖欠与差票',
      '先把三年冬尾供读家书与守岁锅火分开',
      '先把三年冬尾供读差票与拖欠药包分开',
      '先把冬中回钱拆作供读、拖欠与药包',
      '冬尾补差',
      '先把冬尾药包与供读家书分开',
      '〔伏夏路药〕',
      '〔秋路锅火〕',
      'merchantFamilySeasonalDensityRegression',
      'merchantMarriageSeasonalDensityRegression',
      'merchantHouseholdSeasonalDensityRegression',
      'merchantElderSeasonalDensityRegression',
      '〔冬中供读〕',
      '〔冬尾供读〕',
      '秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查',
      '先把首年秋头保帖底样与婚话夹衣分开',
      '先把首年冬头回榜口风与来春帖样分开',
      '〔秋中供读〕',
      '落第后试接教读',
      '先把三年冬尾婚期回信与回场门包分开',
      'examYearOneUpperDelayVisibilityRegression',
      'examYearThreeWinterTailTutorBridgeRegression',
      'runExamGuaranteeStagedChainRegression',
      'runExamYearTwoAutumnSupportVisibilityRegression',
      'runParentRouteCarryCanonicalizationRegression',
      '结清后的真实余产',
      '次子承余数 / 绝嗣旁支承旧债 / 待收委托田租 / 分得薄田自耕',
      '早年那回“先押租、后议亲”的定额佃旧约',
      '这房临终前留下的委托经营账，也要连着待收租谷一起结清',
      '定额佃状态=已立定额佃',
      '家传农事=2层',
      'farmDeathClosureRegression',
      '亦贾亦儒底子',
      '旧门路衰减',
      '父辈路线=入城学徒',
      '归乡另谋',
      '旁支过继 / 弟妹接续 / 本支次子承继 / 旁支续承',
      'inheritedLegacyCarryForwardRegression',
      'apprenticeHomeboundAliasLifecycleRegression',
      'siblingLineageRegression',
      'routeAwareEstateResidueDeepReplayRegression',
      '委托营生口径不能因零租谷 / 零待收而洗回“无”',
      '兄代管薄田 / 书户分得薄田出佃 / 出佃收租',
      'delegatedEstateModeZeroRentCarryRegression',
      '父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举'
    ]
  },
  {
    file: 'ming-military-founding-snapshot.md',
    mustInclude: [
      '第二父快照总览：江南军户次子',
      '本快照在当前文字版范围内闭环',
      '五路军籍正文与五路军籍账本均已成册',
      'runMilitaryFoundingRouteRegression',
      'runMilitaryFoundingLifecycleRegression',
      'militaryFoundingInheritanceRegression',
      'currentStateMilitaryFoundingCarryRegression',
      '死亡 → 下一代重开 → 新一代立身',
      '父快照ID / 父快照类型 / 户籍类型'
    ]
  },
  {
    file: 'ming-path-1-tenant-farming.md',
    mustInclude: [
      '路线一：留乡佃田',
      '十二个月节奏总览',
      '〔春尾香纸〕',
      '先把春中水口脚费与清明香纸分开',
      '先把伏夏看田饭钱与凉药草帽分开',
      '先把秋尾看田饭钱与催租脚费分开',
      '先把冬中灯炭与来春谷秧分开',
      'farmElderSeasonalDensityRegression',
      'farmDeathClosureRegression',
      '分得薄田自耕',
      '待收委托田租',
      '结清后的真实余产',
      '早年那回“先押租、后议亲”的定额佃旧约',
      '这房临终前留下的委托经营账，也要连着待收租谷一起结清',
      '定额佃状态=已立定额佃',
      '家传农事=2层',
      'routeAwareEstateResidueDeepReplayRegression',
      '委托营生口径不能因零租谷 / 零待收而洗回“无”',
      '兄代管薄田',
      'delegatedEstateModeZeroRentCarryRegression',
      'delegatedEstateModeZeroRentLifecycleRegression'
    ]
  },
  {
    file: 'ming-path-2-wage-labor.md',
    mustInclude: [
      '路径二：受雇长工 / 短工',
      '一年四季、每季上中下三旬',
      '〔春中回话〕这一旬你把旧工头回话、路边饭钱与草鞋碎账先顾住了',
      '〔伏夏零耗〕这一旬先把凉汤、草鞋、汗药和工棚茶钱顾住了',
      '〔秋中饭脚〕这一旬你把回乡饭钱、递话脚费与草鞋碎账先分开了',
      '先把秋尾回签与灯油针线分开 / 〔秋尾灯油〕',
      '先把冬头回签与孩子炭笔分开 / 〔冬头炭笔〕',
      '〔春尾工包〕这一旬先把春尾草鞋香纸、回话脚费和家里盐药锅火分开了',
      'wageHouseholdSeasonalDensityRegression',
      'wageElderSeasonalDensityRegression'
    ]
  },
  {
    file: 'ming-path-3-apprentice.md',
    mustInclude: [
      '路径三进一步拆成**一年四季、每季三旬**',
      '养老',
      '〔秋脚路〕这一旬先把回铺脚路、托人带话与给掌柜照面的薄礼压进后手里',
      '〔年关铺耗〕年关里旧掌柜的薄礼、回铺脚路、灯油针线与来春头程小脚费已被你先分开',
      '〔春尾铺脚〕这一旬先把清明香纸、抄手纸费、回铺脚费和灶下锅火分开了',
      '〔秋中铺账〕这一旬先把结回旧脚钱、租路饭钱、回话脚费和家里锅火分开了',
      'apprenticeHouseholdSeasonalDensityRegression',
      'apprenticeElderSeasonalDensityRegression',
      '归乡另谋',
      'apprenticeHomeboundAliasLifecycleRegression'
    ]
  },
  {
    file: 'ming-path-4-merchant.md',
    mustInclude: [
      '四季三旬',
      '商路运行时继续把',
      '先把伏夏柜边回帖与孩子纸样分开',
      '〔伏夏供读回帖〕',
      '先把秋头差帖与孩子夹衣分开',
      '〔秋头夹衣〕',
      '先把春头药包与锅火家书分开',
      '〔春头药包〕',
      '先把伏夏孙辈纸样与凉药门包分开',
      '〔伏夏头供读〕',
      '先把夏尾客签与拖欠药包分开',
      '〔夏尾拖账〕',
      '先把春头代管脚单与熟号回话分开',
      '先把说合门包与旧账回话分开',
      '先把回话拖账与锅火药包分开',
      '先把下聘门包与旧账回签分开',
      '先把下聘家用与供读底银分开',
      '先把首年春头柜签门包与供读家书分开',
      '先把首年春中样价与柜边回话分开',
      '先把首年春尾脚单与供读药包分开',
      '先把伏夏家书脚费与布药纸包分开',
      '先把首年伏夏头柜边回帖与供读纸样分开',
      '先把首年伏夏中柜边回帖与供读拖账分开',
      '先把首年夏尾回客药脚与供读拖账分开',
      '先把首年秋头回钱拆作供读、拖欠与药包',
      '先把首年秋中回签供读与拖欠回话分开',
      '先把首年秋尾回签家书与供读药包分开',
      '冬头差票',
      '先把伏夏回钱拆作供读、差帖与凉药',
      '先把冬中纸样炭笔与柜边回帖分开',
      '先把伏夏中回钱拆作供读与拖欠',
      '先把二年春尾试本回签与供读家书分开',
      '先把二年秋尾试本与拖欠回话分开',
      '先把二年夏尾试本与拖欠回话分开',
      '先把三年秋尾回钱拆作供读、差票与锅火',
      '先把三年冬头供读差票与拖欠锅火分开',
      '先把三年冬中供读拖账与柜边回帖分开',
      '先把三年冬尾回钱拆作供读、拖欠与差票',
      '先把冬中回钱拆作供读、拖欠与药包',
      '冬尾补差',
      '先把三年冬尾供读家书与守岁锅火分开',
      '先把三年冬尾供读差票与拖欠药包分开',
      '先把冬尾药包与供读家书分开',
      'merchantMarriageSeasonalDensityRegression',
      '亦贾亦儒底子',
      '供读底子',
      '旧门路衰减',
      'inheritedLegacyCarryForwardRegression'
    ]
  },
  {
    file: 'ming-path-5-civil-exam.md',
    mustInclude: [
      '举业路成年后的 `养家` 阶段继续拆成 **四季三旬**',
      '举业路老年的 `养老` 阶段',
      '玩家交互口径（运行时硬约束）',
      '报名成功不自动替玩家参加考试',
      '秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查',
      '先把首年秋头保帖底样与婚话夹衣分开',
      '先把首年冬头回榜口风与来春帖样分开',
      '〔夏尾口粮〕',
      '〔冬尾口粮〕',
      '本年举业已结口粮石',
      '〔三年锅火〕',
      '举业累计已结口粮石',
      '先把春尾扇药与塾门回帖分开 / 〔春尾扇药〕',
      '先把秋头馆回与孩子夹衣分开 / 〔秋头夹衣〕',
      '先把年下回话与炭药草鞋分开 / 〔冬尾炭鞋〕',
      '〔秋中供读〕',
      '落第后试接教读',
      '先把三年冬尾婚期回信与回场门包分开',
      'examYearOneUpperDelayVisibilityRegression',
      'examYearThreeWinterTailTutorBridgeRegression',
      'runExamSupportLedgerYearEndCarryRegression',
      'runExamGuaranteeStagedChainRegression',
      'runExamYearTwoAutumnSupportVisibilityRegression',
      'runExamYearThreeSpringShoulderVisibilityRegression',
      '先把三年春中婚话回签与馆课灯药分开',
      '供读旧账=三年共供读'
    ]
  }
];

const REQUIRED_MILITARY_SNAPSHOT_DOCS = [
  {
    file: 'ming-paths-index.md',
    mustInclude: [
      '父快照入口”卡，当前可切 `江南民籍次子 / 江南军户次子`',
      '五路军籍独立正文 + 五路军籍独立多代账本',
      'ming-military-founding-snapshot.md',
      '军籍已具备独立总览',
      'militaryFoundingInheritanceRegression',
      '父快照ID / 父快照类型 / 户籍类型'
    ]
  },
  {
    file: 'ming-lifecycle-extension.md',
    mustInclude: [
      'ming-military-founding-snapshot.md',
      '（军籍者）',
      'militaryFoundingInheritanceRegression',
      '父快照ID / 父快照类型 / 户籍类型'
    ]
  },
  {
    file: 'ming-military-founding-snapshot.md',
    mustInclude: [
      '第二父快照总览：江南军户次子',
      '本快照在当前文字版范围内闭环',
      'runMilitaryFoundingRouteRegression',
      'runMilitaryFoundingLifecycleRegression',
      '五路军籍正文与五路军籍账本均已成册',
      'militaryFoundingInheritanceRegression',
      '父快照ID / 父快照类型 / 户籍类型'
    ]
  },
  {
    file: 'ming-military-path-2-wage-labor.md',
    mustInclude: [
      '路径二军籍版：受雇长工 / 短工',
      '第一工年十二旬',
      '军装 / 盘缠 / 原籍差派后手',
      '养家`：`先把春头回签与门包盐药分开'
    ]
  },
  {
    file: 'ming-military-multigen-ledger-2-wage-labor.md',
    mustInclude: [
      '路径二军籍版：受雇长工 / 短工',
      '下一代承接边界',
      '军户旧负担',
      'ming-military-path-2-wage-labor.md'
    ]
  },
  {
    file: 'ming-path-1-tenant-farming.md',
    mustInclude: [
      '## 八、第二父快照补记：江南军户次子',
      '后半生 `养家 → 当户 → 养老` 也已按四季三旬拆账',
      'ming-military-path-1-tenant-farming.md'
    ]
  },
  {
    file: 'ming-path-2-wage-labor.md',
    mustInclude: [
      '## 14. 第二父快照补记：江南军户次子',
      '军户供养在本路里仍按真实外流处理',
      'ming-military-path-2-wage-labor.md'
    ]
  },
  {
    file: 'ming-path-3-apprentice.md',
    mustInclude: [
      '## 14. 第二父快照补记：江南军户次子',
      '也已把军装/盘缠后手继续带进 `养家 → 当户 → 养老` 的四季三旬拆账',
      'ming-military-path-3-apprentice.md'
    ]
  },
  {
    file: 'ming-path-4-merchant.md',
    mustInclude: [
      '## 14. 第二父快照补记：江南军户次子',
      '也已把军装/盘缠后手继续带进 `养家 → 当户 → 养老` 的四季三旬拆账',
      'ming-military-path-4-merchant.md'
    ]
  },
  {
    file: 'ming-path-5-civil-exam.md',
    mustInclude: [
      '## 14. 第二父快照补记：江南军户次子',
      '军户供养在本路里仍按真实外流处理',
      'ming-military-path-5-civil-exam.md'
    ]
  },
  {
    file: 'ming-multigen-ledger-1-tenant-farming.md',
    mustInclude: [
      '## 六、第二父快照补记：江南军户次子',
      '不只停在立身入口，而是已沿路一接到 `养家 → 当户 → 养老` 的四季三旬拆账',
      'ming-military-multigen-ledger-1-tenant-farming.md'
    ]
  },
  {
    file: 'ming-multigen-ledger-2-wage-labor.md',
    mustInclude: [
      '## 六、第二父快照补记：江南军户次子',
      '不只停在立身入口，而是已沿路二接到 `养家 → 当户 → 养老` 的四季三旬拆账',
      'ming-military-multigen-ledger-2-wage-labor.md'
    ]
  },
  {
    file: 'ming-multigen-ledger-3-apprentice.md',
    mustInclude: [
      '## 六、第二父快照补记：江南军户次子',
      '不只停在立身入口，而是已沿路三接到 `养家 → 当户 → 养老` 的四季三旬拆账',
      'ming-military-multigen-ledger-3-apprentice.md'
    ]
  },
  {
    file: 'ming-multigen-ledger-4-merchant.md',
    mustInclude: [
      '## 六、第二父快照补记：江南军户次子',
      '不只停在立身入口，而是已沿路四接到 `养家 → 当户 → 养老` 的四季三旬拆账',
      'ming-military-multigen-ledger-4-merchant.md'
    ]
  },
  {
    file: 'ming-multigen-ledger-5-civil-exam.md',
    mustInclude: [
      '## 六、第二父快照补记：江南军户次子',
      '不只停在立身入口，而是已沿路五接到 `养家 → 当户 → 养老` 的四季三旬拆账',
      'ming-military-multigen-ledger-5-civil-exam.md'
    ]
  }
];

module.exports = {
  REQUIRED_ROUTE_DOCS,
  REQUIRED_LEDGER_DOCS,
  REQUIRED_LEDGER_SYNC_DOCS,
  REQUIRED_DESIGN_DOCS,
  REQUIRED_MILITARY_SNAPSHOT_DOCS
};
