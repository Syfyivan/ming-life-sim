# 第二父快照总览：江南军户次子

根据当前 `assets/game.js`、`verify-replays.js` 与 `design-doc-specs.js`，这份文档只记录当前工作区已经落到运行时和校验口径里的设计，不补不存在的机制。用于说明军籍起手如何在当前文字版范围内闭环。

## 总览

第二父快照总览：江南军户次子。该快照把军装 / 盘缠 / 原籍差派后手视为真实外流，不作为背景文字跳过；本快照在当前文字版范围内闭环。

## 闭环范围

五路军籍正文与五路军籍账本均已成册，并沿民籍同一条生命周期继续接到成家、当户、养老、死亡与下一代立身。死亡 → 下一代重开 → 新一代立身 继续保留军籍制度后手，不在跨代时被悄悄洗回民籍。

## 回放锚点

军籍链路继续由 `runMilitaryFoundingRouteRegression`、`runMilitaryFoundingLifecycleRegression`、`militaryFoundingInheritanceRegression`、`currentStateMilitaryFoundingCarryRegression` 锁定。父快照字段继续使用 `父快照ID / 父快照类型 / 户籍类型`。

## 校验锚点

- `第二父快照总览：江南军户次子`
- `本快照在当前文字版范围内闭环`
- `五路军籍正文与五路军籍账本均已成册`
- `runMilitaryFoundingRouteRegression`
- `runMilitaryFoundingLifecycleRegression`
- `militaryFoundingInheritanceRegression`
- `currentStateMilitaryFoundingCarryRegression`
- `死亡 → 下一代重开 → 新一代立身`
- `父快照ID / 父快照类型 / 户籍类型`
