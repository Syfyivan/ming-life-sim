'use strict';

// ═══════════════════════════════════════════════════════════════
//  《明·江南一生》独立数值配置一致性校验 + 5 家世 × 5 路线 × 婚育 经济蒙特卡洛平衡审计
//  运行方式：npm run verify:balance
// ═══════════════════════════════════════════════════════════════

const fs = require('fs');
const vm = require('vm');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DEMO_ASSETS = path.join(REPO_ROOT, 'ming-demo', 'assets');
const CONFIG_PATH = path.join(REPO_ROOT, 'ming-demo', 'data', 'economy-config.json');

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const storageScript = new vm.Script(fs.readFileSync(path.join(DEMO_ASSETS, 'storage.js'), 'utf8'), { filename: 'storage.js' });
const worldScript = new vm.Script(fs.readFileSync(path.join(DEMO_ASSETS, 'life-world.js'), 'utf8'), { filename: 'life-world.js' });
const gameScript = new vm.Script(fs.readFileSync(path.join(DEMO_ASSETS, 'game.js'), 'utf8'), { filename: 'game.js' });

function createHarness() {
  const els = new Map();
  function mkEl(id) {
    const obj = {
      id, innerHTML: '', textContent: '', style: {}, classList: { add() {}, remove() {}, toggle() {} },
      addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
      getBoundingClientRect() { return { top: 0, height: 100 }; }
    };
    els.set(id, obj);
    return obj;
  }
  ['stage', 'status', 'ledger', 'btn-restart-birth', 'btn-restart-16', 'save-bar'].forEach(mkEl);
  const store = {};
  const ctx = {
    console, Math, Date, JSON, Number, String, Boolean, Array, Object, RegExp, Error, parseInt, parseFloat, isFinite, isNaN,
    setTimeout, clearTimeout, scrollTo() {}, scrollY: 0,
    localStorage: {
      getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem(k, v) { store[k] = String(v); },
      removeItem(k) { delete store[k]; }
    },
    document: {
      getElementById(id) { return els.get(id) || mkEl(id); },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      createElement() { return mkEl('_tmp'); },
      body: mkEl('body')
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  storageScript.runInContext(ctx);
  worldScript.runInContext(ctx);
  gameScript.runInContext(ctx);
  return { ctx, api: ctx.__MING_TEST_API, world: ctx.__MING_WORLD };
}

// 1. 校验 economy-config.json 与运行时 FOUNDING_SNAPSHOTS / YEAR_CLIMATES 严格同源
function verifyConfigSync() {
  const h = createHarness();
  const runtimeSnaps = h.api.getFoundingSnapshots();
  const runtimeClimates = h.world.YEAR_CLIMATES;
  const issues = [];

  if (Object.keys(runtimeSnaps).length !== config.foundingHouseholds.length) {
    issues.push(`foundingHouseholds count mismatch: config=${config.foundingHouseholds.length}, runtime=${Object.keys(runtimeSnaps).length}`);
  }
  for (const cfg of config.foundingHouseholds) {
    const rt = runtimeSnaps[cfg.id];
    if (!rt) { issues.push(`missing runtime founding snapshot: ${cfg.id}`); continue; }
    const p = rt.patch || {};
    if (p.户籍类型 !== cfg.registry) issues.push(`${cfg.id} registry mismatch`);
    if (p.田亩 !== cfg.landMu) issues.push(`${cfg.id} landMu mismatch`);
    if (p.白银 !== cfg.silver) issues.push(`${cfg.id} silver mismatch`);
    if (p.铜钱 !== cfg.copper) issues.push(`${cfg.id} copper mismatch`);
    if (p.存米 !== cfg.rice) issues.push(`${cfg.id} rice mismatch`);
    if ((p.负债银 || 0) !== cfg.debtSilver) issues.push(`${cfg.id} debtSilver mismatch`);
  }

  if (runtimeClimates.length !== config.eraClimates.length) {
    issues.push(`eraClimates count mismatch`);
  }
  for (const cc of config.eraClimates) {
    const rc = runtimeClimates.find((x) => x.id === cc.id);
    if (!rc || rc.ricePrice !== cc.ricePriceCopper || rc.riceMod !== cc.riceMod || rc.copperMod !== cc.copperMod) {
      issues.push(`climate mismatch for ${cc.id}`);
    }
  }
  return issues;
}

const ROUTES = [
  { key: 'farm', index: 0, label: '留乡佃田' },
  { key: 'wage', index: 1, label: '受雇卖工' },
  { key: 'apprentice', index: 2, label: '入城学徒' },
  { key: 'merchant', index: 3, label: '徽商商路' },
  { key: 'civilExam', index: 4, label: '读书应举' }
];

function simulateOneLife(originId, routeObj, wantMarried, seedTag) {
  const { ctx, api } = createHarness();
  api.setWorldEventsEnabled(true);
  api.setRandomSeed(seedTag);
  api.setFoundingSnapshot(originId);

  let guard = 0;
  let stateAt16 = null;
  let worldEventCount = 0;

  while (api.getPhase() !== 'death' && guard < 180) {
    guard += 1;
    const we = api.getWorldEvent();
    if (we) {
      worldEventCount += 1;
      const playableIdx = we.choices.findIndex((c) => c.can);
      api.chooseWorldEvent(playableIdx >= 0 ? playableIdx : 0);
      api.continueWorldEvent();
      continue;
    }
    const ph = api.getPhase();
    if (ph === 'childhood') {
      const acts = api.getAvailableActions().filter((a) => a.can !== false);
      if (acts[0]) api.pickAction(acts[0].id);
      api.commit();
      api.next();
      if (api.getState()._childDied) {
        api.next(); // 弟妹接续
      }
      continue;
    }
    if (ph === 'establishment') {
      stateAt16 = api.getState();
      api.choose(routeObj.index);
      api.next();
      continue;
    }
    if (ph === 'marriage') {
      const avail = api.getAvailableActions().filter((a) => a.can !== false);
      if (wantMarried) {
        const pref = avail.find((a) => /match|gift|betroth|m_match|m_gift|m_talk|m_betroth/.test(a.id))
          || avail.find((a) => a.id !== 'm_independent' && a.id !== 'm_wait')
          || avail[0];
        if (pref) api.pickAction(pref.id);
      } else {
        const ind = avail.find((a) => a.id === 'm_independent') || avail[0];
        if (ind) api.pickAction(ind.id);
      }
      api.commit();
      api.playerNext();
      continue;
    }
    // 五路 / 养家 / 当户 / 养老
    const vis = api.getPlayerFacingActions().filter((a) => a.can !== false);
    const pick = vis[0] || api.getAvailableActions().filter((a) => a.can !== false)[0];
    if (pick) api.pickAction(pick.id);
    api.commit();
    api.playerNext();
  }

  const end = api.getState();
  const inv = (ctx.__INV || []).length;
  return {
    originId,
    route: routeObj.key,
    wantMarried,
    reachedDeath: api.getPhase() === 'death',
    age16: stateAt16 ? { silver: stateAt16.白银, copper: stateAt16.铜钱, rice: stateAt16.存米, debt: stateAt16.负债银, land: stateAt16.田亩 } : null,
    deathAge: end.年龄,
    married: !!end.妻室,
    kids: (end.子数 || 0) + (end.女数 || 0),
    silver: end.白银 || 0,
    copper: end.铜钱 || 0,
    rice: end.存米 || 0,
    land: end.田亩 || 0,
    debt: end.负债银 || 0,
    netWorthSilverEq: Math.round(((end.田亩 || 0) * 1.5 + (end.白银 || 0) + (end.铜钱 || 0) / 1000 + (end.存米 || 0) * 0.6 - (end.负债银 || 0)) * 10) / 10,
    worldEventCount,
    inv
  };
}

function main() {
  const syncIssues = verifyConfigSync();
  const runs = [];
  const seeds = ['bal-s1', 'bal-s2'];

  for (const hh of config.foundingHouseholds) {
    for (const r of ROUTES) {
      for (const wantMarried of [true, false]) {
        for (const s of seeds) {
          runs.push(simulateOneLife(hh.id, r, wantMarried, `${s}-${hh.id}-${r.key}-${wantMarried ? 'm' : 's'}`));
        }
      }
    }
  }

  const totalRuns = runs.length;
  const invViolations = runs.filter((x) => x.inv > 0);
  const notDead = runs.filter((x) => !x.reachedDeath);
  const overDebt = runs.filter((x) => x.debt > config.balanceGuardrails.maxExpectedEndDebtSilver);
  const overRice = runs.filter((x) => x.rice > config.balanceGuardrails.maxExpectedEndRice);

  // 按家世与按路线汇总
  function summarize(group) {
    const n = group.length || 1;
    const avg = (fn) => Math.round((group.reduce((acc, x) => acc + fn(x), 0) / n) * 10) / 10;
    const ages = group.map((x) => x.deathAge).sort((a, b) => a - b);
    return {
      n: group.length,
      avgDeathAge: avg((x) => x.deathAge),
      ageRange: `${ages[0]}–${ages[ages.length - 1]}`,
      avgSilver: avg((x) => x.silver),
      avgCopper: Math.round(avg((x) => x.copper)),
      avgRice: avg((x) => x.rice),
      avgDebt: avg((x) => x.debt),
      avgNetEq: avg((x) => x.netWorthSilverEq),
      avgEvents: avg((x) => x.worldEventCount),
      maxDebt: Math.max(...group.map((x) => x.debt)),
      maxRice: Math.max(...group.map((x) => x.rice))
    };
  }

  const byOrigin = {};
  for (const hh of config.foundingHouseholds) {
    byOrigin[hh.title] = summarize(runs.filter((x) => x.originId === hh.id));
  }
  const byRoute = {};
  for (const r of ROUTES) {
    byRoute[r.label] = summarize(runs.filter((x) => x.route === r.key));
  }
  const byMarriage = {
    '成家路径': summarize(runs.filter((x) => x.wantMarried)),
    '不婚路径': summarize(runs.filter((x) => !x.wantMarried))
  };

  const ok = syncIssues.length === 0
    && invViolations.length === 0
    && notDead.length === 0
    && overDebt.length === 0
    && overRice.length === 0;

  const report = {
    ok,
    totalRuns,
    syncIssues,
    failures: {
      invViolations: invViolations.length,
      notDead: notDead.length,
      overDebt: overDebt.map((x) => ({ o: x.originId, r: x.route, m: x.wantMarried, debt: x.debt })),
      overRice: overRice.map((x) => ({ o: x.originId, r: x.route, m: x.wantMarried, rice: x.rice }))
    },
    byOrigin,
    byRoute,
    byMarriage
  };

  console.log(JSON.stringify(report, null, 2));
  if (!ok) process.exit(1);
}

main();
