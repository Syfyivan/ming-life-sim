# 多代账本五：读书应举

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。说明举业路如何把三年供读与馆约旧账承接到下一代。

## 承接边界

举业路把保结、束脩、纸墨、馆约、家中供读与未取得支援都视为真实账，而非背景叙事。报名、担保、赴试、失利和续读的阶段压力继续影响下一代起手余绪。正式担保继续允许“秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查”；首年秋头 / 冬头肩部现在也必须显式保留 `先把首年秋头保帖底样与婚话夹衣分开`、`先把首年冬头回榜口风与来春帖样分开`，并由 `examYearOneUpperDelayVisibilityRegression` 锁定“延婚上移”不会把供读明账与家中续供遮掉。首年举业的口粮如今也改成旬内两段落账：`〔夏尾口粮〕` 先把第一口锅火压回同年伏夏，`〔冬尾口粮〕` 再把余口收在冬清账下旬，且 `本年举业已结口粮石` 会继续记住当年已经落下的口粮份额，不让年终补记把同一口粮再扣一次。

第三举业年若在冬中还没把教读退路接上，冬尾仍要先把 `先把三年冬尾婚期回信与回场门包分开` 放回前台，再用识字底子去替塾馆誊课、带蒙童；这一层由 `examYearThreeWinterTailTutorBridgeRegression` 锁住，不让冬尾的回场门包、教读退路与家中续供重新挤成一团。老年 `〔秋中供读〕` 与落第后试接教读，也继续按真实账承接，不会被洗成抽象书香。

## 六、第二父快照补记：江南军户次子

军籍版不只停在立身入口，而会沿路五继续接到 `养家 → 当户 → 养老` 的四季三旬拆账；军籍账本落在 `ming-military-multigen-ledger-5-civil-exam.md`。

## 校验锚点

- `先把春尾扇药与塾门回帖分开 / 〔春尾扇药〕`
- `先把秋中馆账脚费与租路饭钱分开 / 〔秋中馆脚〕`
- `先把年下回话与炭药草鞋分开 / 〔冬尾炭鞋〕`
- `秋里常先把互结、具结与廪保口风跑起来，冬里还可补廪保与资格审查`
- `先把首年秋头保帖底样与婚话夹衣分开`
- `先把首年冬头回榜口风与来春帖样分开`
- `〔夏尾口粮〕`
- `〔冬尾口粮〕`
- `本年举业已结口粮石`
- `〔秋中供读〕`
- `落第后试接教读`
- `冬尾仍可再用识字底子去替塾馆誊课、带蒙童`
- `先把三年冬尾婚期回信与回场门包分开`
- `examYearOneUpperDelayVisibilityRegression`
- `examYearThreeWinterTailTutorBridgeRegression`
- `runExamSupportLedgerYearEndCarryRegression`
- `runExamGuaranteeStagedChainRegression`
- `runExamYearTwoAutumnSupportVisibilityRegression`
- `供读旧账=三年共供读`
- `## 六、第二父快照补记：江南军户次子`
- `不只停在立身入口，而是已沿路五接到 `养家 → 当户 → 养老` 的四季三旬拆账`
- `ming-military-multigen-ledger-5-civil-exam.md`
