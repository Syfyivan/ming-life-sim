# 五路总索引

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。用于汇总五条立身路、生命周期后半段与多代承接的总口径。

## 当前闭环

立身五路已向后接到完整一生与多代账本，立身 → 成家 → 当户 → 养老 → 死亡与传承 → 下一代重开 已接入同一运行时。五路多代样板（全部完成），并坚持不评分，只保留资源、门路、负债、承继身份与田租等事实性结果。

## 入口与图谱

交互图谱入口已接入运行时，首页沿用 `古代 → 明代 → 江南民籍次子立身的十二个月 → 一生 → 下一代` 这条可见导航。运行时也显式暴露 `死亡 → 下一代重开 → 新一代立身重选`，并把 `父快照ID / 父快照类型 / 户籍类型` 作为跨代归一化字段。首页还保留“父快照入口”卡，当前可切 `江南民籍次子 / 江南军户次子`，用来把民籍与军籍两套起手显式并列给玩家。

## 父辈路线

父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举。第二父快照并行存在于民籍与军籍两种起手，军籍已具备独立总览，并补入 `ming-military-founding-snapshot.md`；五路军籍独立正文 + 五路军籍独立多代账本 也已作为独立文档落地。

## 商路与举业补记

商路与举业的年内拆账已并回默认闭环验证，包含 `merchantYearSpecificActionOrderRegression`、`merchantYearSpecificFrictionCoverageRegression`、`merchantRouteShoulderChoiceRegression`、`merchantWinterCounterNoteRegression`、`runExamSupportLedgerYearEndCarryRegression`。商路首年伏夏三旬如今也补进默认口径：`先把首年伏夏头柜边回帖与供读纸样分开`、`先把首年伏夏中柜边回帖与供读拖账分开`、`先把首年夏尾回客药脚与供读拖账分开`，不再主要靠一笔通用回钱把盛夏中腰和夏尾一起兜住；商路冬清账的制度后手也继续压回旬内：若没先留备役，`冬头差票`、`冬尾补差` 会直接在当旬见光；商路当户冬中 / 冬尾也继续留在默认口径里：`先把冬中回钱拆作供读、拖欠与药包`、`先把冬尾药包与供读家书分开` 不再只停在局部回放。举业链则继续把“秋里先跑互结、具结与廪保口风，冬里可补廪保与资格审查”的分段保结写成显式流程，并把 `〔秋中供读〕`、落第后试接教读与 `runExamGuaranteeStagedChainRegression`、`runExamYearTwoAutumnSupportVisibilityRegression` 一起锁进回放。跨代归一化继续锁定 `runParentRouteCarryCanonicalizationRegression`、`militaryFoundingInheritanceRegression`、`currentStateMilitaryFoundingCarryRegression`。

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
- `先把秋头回签与孩子夹衣分开 / 〔秋头夹衣〕`
- `先把春头药包与锅火家书分开 / 〔春头药包〕`
- `先把伏夏孙辈纸样与凉药门包分开 / 〔伏夏头供读〕`
- `先把夏尾客签与拖欠药包分开 / 〔夏尾拖账〕`
- `先把春头代管脚单与熟号回话分开`
- `先把伏夏家书脚费与布药纸包分开`
- `先把首年伏夏头柜边回帖与供读纸样分开`
- `先把首年伏夏中柜边回帖与供读拖账分开`
- `先把首年夏尾回客药脚与供读拖账分开`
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
- `先把首年冬中回钱拆作供读、回话与药包`
- `先把二年春尾试本回签与供读家书分开`
- `先把三年春中婚话回签与馆课灯药分开`
- `先把冬中柜边回帖与供读回签分开`
- `先把冬尾柜边回签与来春样纸分开`
- `先把秋尾差票与回钱脚费分开`
- `先把二年冬尾试本回签与供读家书分开`
- `先把三年冬尾供读家书与守岁锅火分开`
- `先把冬中回钱拆作供读、拖欠与药包`
- `冬尾补差`
- `先把冬尾药包与供读家书分开`
- `秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查`
- `〔秋中供读〕`
- `落第后试接教读`
- `runExamSupportLedgerYearEndCarryRegression`
- `runExamGuaranteeStagedChainRegression`
- `runExamYearTwoAutumnSupportVisibilityRegression`
- `merchantYearSpecificActionOrderRegression`
- `merchantYearSpecificFrictionCoverageRegression`
- `merchantRouteShoulderChoiceRegression`
- `merchantWinterCounterNoteRegression`
- `runParentRouteCarryCanonicalizationRegression`
- `militaryFoundingInheritanceRegression`
- `currentStateMilitaryFoundingCarryRegression`
- `死亡 → 下一代重开 → 新一代立身重选`
- `父快照ID / 父快照类型 / 户籍类型`
- `父辈路线=留乡佃田 / 受雇长工/短工 / 入城学徒 / 徽商式亦贾亦儒 / 读书应举`
