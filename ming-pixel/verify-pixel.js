'use strict';

// ═══════════════════════════════════════════════════════════════
//  《明·江南一生》像素首个切片自动化验收脚本（Contract §5 全项锁死）
// ═══════════════════════════════════════════════════════════════

const assert = require('assert');
const E = require('./assets/pixel-engine.js');

function createMockStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    _raw: map
  };
}

const checks = {};

// 1. 普通入口（从出生开始）与十六岁快速试玩均可进入同一套首年佃田引擎
{
  const sBirth = E.createInitialState({ mode: 'birth' });
  assert.strictEqual(sBirth.stage, 'childhood');
  E.chooseChildhoodStep(sBirth, 'cb_fine');
  E.chooseChildhoodStep(sBirth, 'cb_study');
  E.chooseChildhoodStep(sBirth, 'cb_work');
  assert.strictEqual(sBirth.stage, 'season');
  assert.strictEqual(sBirth.age, 16);
  assert.strictEqual(sBirth.literate, true);

  const s16 = E.createInitialState({ mode: 'quick16' });
  assert.strictEqual(s16.stage, 'season');
  assert.strictEqual(s16.age, 16);
  checks.bothEntriesWork = true;
}

// 2. 走动、看田、问价、预选再撤销均不推进季节、不扣一文钱也不扣一粒米
{
  const s = E.createInitialState({ mode: 'quick16' });
  const before = { silver: s.silver, copper: s.copper, rice: s.rice, seasonIndex: s.seasonIndex, body: s.body };
  E.moveToLocation(s, 'field');
  E.moveToLocation(s, 'village');
  const quote = E.askVillageQuote(s);
  assert.ok(quote.ok && quote.pendingNote.includes('尚未成交'));
  E.selectDraftAction(s, 'sp_hire_plant');
  E.cancelDraftAction(s);
  E.moveToLocation(s, 'home');
  assert.deepStrictEqual(
    { silver: s.silver, copper: s.copper, rice: s.rice, seasonIndex: s.seasonIndex, body: s.body },
    before
  );
  checks.freeInspectAndQuoteZeroMutation = true;
}

// 3. 契约第五节精确复算验收：
//    期初 2 石 + 秋收实收 6 石 = 8 石
//    分支 A：交租 3 石 + 实际卖出 1 石 → 扣口粮前存米 === 4 石，铜钱实增 1 石米价
//    分支 B：只问价不卖 + 交租 3 石 → 扣口粮前存米 === 5 石，铜钱 0 变化
{
  function runToWinter() {
    const s = E.createInitialState({ mode: 'quick16', rice: 2, copper: 600, silver: 1, body: 70 });
    E.selectDraftAction(s, 'sp_self_plant');
    E.commitSeason(s);
    E.selectDraftAction(s, 'su_tend');
    E.commitSeason(s);
    E.selectDraftAction(s, 'au_self_harvest');
    E.commitSeason(s, { fixedHarvestYield: 6 }); // 精确锁定实收 6 石
    assert.strictEqual(s.rice, 8, '期初2石 + 实收6石应为8石');
    assert.strictEqual(s.seasonIndex, 3);
    return s;
  }

  // 分支 A：实际卖出 1 石 + 交租 3 石
  const sSell = runToWinter();
  const copperBeforeSell = sSell.copper;
  E.askVillageQuote(sSell);
  E.selectDraftAction(sSell, 'wi_pay_and_sell1');
  E.commitSeason(sSell);
  assert.strictEqual(sSell._winterAudit.rentPaidNow, 3);
  assert.strictEqual(sSell._winterAudit.soldRice, 1);
  assert.strictEqual(sSell._winterAudit.riceBeforeFood, 4, '8 - 3 - 1 必须等于 4 石');
  assert.strictEqual(sSell._winterAudit.copperBeforeFood, copperBeforeSell + sSell.cast.ricePriceCopper);

  // 分支 B：只问价不卖 + 交租 3 石
  const sQuoteOnly = runToWinter();
  const copperBeforeQuote = sQuoteOnly.copper;
  E.askVillageQuote(sQuoteOnly);
  assert.strictEqual(sQuoteOnly.copper, copperBeforeQuote, '只问价不得增加铜钱');
  E.selectDraftAction(sQuoteOnly, 'wi_settle_keep');
  E.commitSeason(sQuoteOnly);
  assert.strictEqual(sQuoteOnly._winterAudit.rentPaidNow, 3);
  assert.strictEqual(sQuoteOnly._winterAudit.soldRice, 0);
  assert.strictEqual(sQuoteOnly._winterAudit.riceBeforeFood, 5, '8 - 3 必须等于 5 石');
  assert.strictEqual(sQuoteOnly._winterAudit.copperBeforeFood, copperBeforeQuote, '未实际卖出时铜钱不得变化');
  checks.contractExactMathSellVsQuoteOnly = true;
}

// 4. 低体力 / 0 钱局：禁用选项说明原因，可免费歇息，低门槛可继续
{
  const sLow = E.createInitialState({ mode: 'quick16', copper: 0, silver: 0, rice: 1, body: 15 });
  const opts = E.getSeasonOptions(sLow);
  const hire = opts.find((o) => o.id === 'sp_hire_plant');
  const selfPlant = opts.find((o) => o.id === 'sp_self_plant');
  const rest = opts.find((o) => o.id === 'sp_rest');
  assert.strictEqual(hire.can, false);
  assert.ok(hire.why.includes('铜钱不足'));
  assert.strictEqual(selfPlant.can, false);
  assert.ok(selfPlant.why.includes('体魄不足'));
  assert.strictEqual(rest.can, true);
  E.selectDraftAction(sLow, 'sp_rest');
  const res = E.commitSeason(sLow);
  assert.ok(res.ok && sLow.body > 15 && sLow.field.planted === false);
  assert.deepStrictEqual(E.validateState(sLow), []);
  checks.lowStaminaZeroCopperRescue = true;
}

// 5. 存读档契约：中途退出预选只恢复到已结算态、防重复结算、损坏存档保留原件
{
  const store = createMockStorage();
  const s = E.createInitialState({ mode: 'quick16', rice: 2, copper: 600 });
  E.selectDraftAction(s, 'sp_self_plant');
  E.commitSeason(s); // 春结算
  E.saveToStorage(store, s);

  // 重复结算已结算过的春（手动改回 seasonIndex 测试防线）
  const sDup = E.loadFromStorage(store).state;
  sDup.seasonIndex = 0;
  sDup.draftPlan.mainAction = 'sp_self_plant';
  const dupRes = E.commitSeason(sDup);
  assert.strictEqual(dupRes.ok, false, '已结算季节禁止重复入账');

  // 秋收前预选但不提交 → 重新读档应清空未确认预选并保持同账目
  const sPre = E.loadFromStorage(store).state;
  E.selectDraftAction(sPre, 'su_tend');
  const loaded = E.loadFromStorage(store);
  assert.ok(loaded.ok);
  assert.strictEqual(loaded.state.draftPlan.mainAction, null);
  assert.strictEqual(loaded.state.seasonIndex, 1);

  // 同选择确定性一致
  const sA = E.loadFromStorage(store).state;
  const sB = E.loadFromStorage(store).state;
  E.selectDraftAction(sA, 'su_exchange');
  E.commitSeason(sA);
  E.selectDraftAction(sB, 'su_exchange');
  E.commitSeason(sB);
  assert.deepStrictEqual(
    { r: sA.rice, c: sA.copper, b: sA.body, g: sA.field.growth, ex: sA.cast.exchangeLaborPending },
    { r: sB.rice, c: sB.copper, b: sB.body, g: sB.field.growth, ex: sB.cast.exchangeLaborPending }
  );

  // 损坏存档保留原件不静默丢失
  store.setItem(E.SAVE_KEY, '{"broken": true');
  const corrupt = E.loadFromStorage(store);
  assert.strictEqual(corrupt.ok, false);
  assert.strictEqual(corrupt.corrupted, true);
  assert.strictEqual(store.getItem(E.CORRUPT_KEY), '{"broken": true');
  checks.saveResumeNoDoubleSettleAndCorruptBackup = true;
}

console.log(JSON.stringify({ ok: true, checks }, null, 2));
