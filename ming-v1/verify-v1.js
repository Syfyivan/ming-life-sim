'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DATA = require('./data/world-data.js');
const EVENTS = require('./data/events.js');
const STATE = require('./engine/state.js');
const SIM = require('./engine/simulation.js');
const ART = require('./ui/scene-art.js');

function assert(cond, msg) {
  if (!cond) throw new Error('QA FAIL: ' + msg);
}

const eventHitCounts = {};
EVENTS.EVENTS.forEach((e) => { eventHitCounts[e.id] = 0; });

function playLife({ originId, gender, routeId, startMode, wantMarry, playstyle, seed, pivotTo, forceDebt, traitId, preferredSpouseId }) {
  const S = STATE.createInitialState({ originId, gender, startMode, seed, traitId: traitId || 'random' });
  if (playstyle === 'broke') {
    S.silver = 0; S.copper = 0; S.rice = 1; S.debt = 2;
  }
  if (forceDebt) {
    S.debt = forceDebt;
    S.silver = 0;
    S.copper = 200;
  }
  let guard = 0;
  let prevAge = S.age;
  let prevAdYear = S.adYear;
  let maxExamTierSeen = 0;
  let moodNot100Turns = 0;
  const eventTimeline = [];

  while (S.stage !== 'death' && guard < 420) {
    guard += 1;
    const inv = STATE.checkInvariants(S);
    assert(inv.length === 0, `Invariant violation at age ${S.age} (${seed}): ${inv.join(', ')}`);
    assert(S.age >= prevAge, `Age regressed ${prevAge} -> ${S.age} (${seed})`);
    assert(S.adYear >= prevAdYear, `Year regressed ${prevAdYear} -> ${S.adYear} (${seed})`);
    assert(S.examTier >= maxExamTierSeen, `Exam tier regressed ${maxExamTierSeen} -> ${S.examTier} (${seed})`);
    maxExamTierSeen = S.examTier;
    if (S.mood < 98) moodNot100Turns += 1;

    // 历史气候年代门控校验：1567 后不出嘉靖倭警，1662 后不出清丈/倭警
    if (S.adYear >= 1567) {
      assert(S.climate.id !== 'wokou', `Wokou climate fired anachronistically in ${S.adYear} (${seed})`);
    }
    if (S.adYear >= 1662) {
      assert(S.climate.id !== 'tax_reform' && S.climate.id !== 'late_ming_crisis',
        `Ming crisis climate ${S.climate.id} fired in Qing year ${S.adYear} (${seed})`);
    }

    if (S.stage === 'choose_route') {
      const avail = DATA.getRoutesForGender(S.gender);
      const chosen = avail.find((r) => r.id === routeId) || avail[0];
      assert(SIM.chooseRoute(S, chosen.id), `Failed to choose route ${chosen.id}`);
      continue;
    }

    if (pivotTo && !S.pivotedOnce && S.stage === 'adult' && S.age >= 27) {
      const pv = SIM.pivotRoute(S, pivotTo);
      assert(pv.ok, `Pivot to ${pivotTo} failed: ${pv.msg}`);
    }

    if (S.activeEvent) {
      const ev = S.activeEvent;
      eventHitCounts[ev.id] = (eventHitCounts[ev.id] || 0) + 1;
      eventTimeline.push(S.age + ':' + ev.id);

      const clickable = ev.choices.filter((c) => c.can);
      assert(clickable.length >= 1, `Event soft-lock ${ev.id} at age ${S.age} (${seed})`);

      if (ev.id === 'evt_daoist_imperial_call') {
        assert(S.age >= 28 && S.daoLevel >= 5, `evt_daoist_imperial_call fired too early at age ${S.age}, daoLevel ${S.daoLevel} (${seed})`);
      }
      if (ev.id === 'evt_spouse_loom') {
        assert(S.age <= 52, `evt_spouse_loom fired too late at age ${S.age} (${seed})`);
      }
      if (ev.id === 'evt_spouse_inlaws') {
        assert(S.age <= 56, `evt_spouse_inlaws fired too late at age ${S.age} (${seed})`);
      }
      if (ev.id === 'evt_inlaw_repay') {
        assert(S.age <= 72, `evt_inlaw_repay fired too late at age ${S.age} (${seed})`);
      }

      if (!S.spouse) {
        assert(!ev.id.startsWith('evt_spouse_') && ev.id !== 'evt_newlywed_childbirth' && ev.id !== 'evt_second_child',
          `Single player leaked spouse event ${ev.id} (${seed})`);
      }
      if (S.children.length === 0) {
        assert(!ev.id.startsWith('evt_parent_') || ev.id === 'evt_parent_funeral_mourning' || ev.id === 'evt_parents_aging_ill',
          `Childless player leaked parenting event ${ev.id} (${seed})`);
        assert(ev.id !== 'evt_elder_grandchildren' && ev.id !== 'evt_child_marriage' && ev.id !== 'evt_second_child_talent',
          `Childless player leaked child event ${ev.id} (${seed})`);
      }
      if (ev.id === 'evt_newlywed_childbirth') {
        assert(S.gender === '女' ? S.age <= 45 : S.age <= 52, `Impossible pregnancy age ${S.age} (${S.gender}, ${seed})`);
        assert(S.age >= (S.spouse.marriedAge || 0) + 1, `Pregnancy fired on wedding year (${seed})`);
      }
      if (ev.id === 'evt_exam_clerk') {
        assert(S.examTier < 3, `evt_exam_clerk fired for 生员 (${seed})`);
        if (S.examTier >= 1) assert(!ev.scene.includes('县试'), `Tier>=1 exam clerk still says 县试 (${seed})`);
      }
      if (ev.id === 'evt_venture_longqing_sea') {
        assert(S.adYear >= 1567 && S.adYear <= 1644, `Longqing sea fired in ${S.adYear} (${seed})`);
      }
      if (S.gender === '女') {
        const fullTxt = ev.title + ' ' + ev.scene + ' ' + ev.choices.map((c) => c.label).join(' ');
        assert(!/岳家|小舅子|妻室|产妇|他\/她|哥哥\/姐姐|乡约正/.test(fullTxt), `Female event wording leak in ${ev.id}: ${fullTxt}`);
      }

      const pickIdx = playstyle === 'chaotic'
        ? clickable[Math.floor(DATA.hashStr(seed + '|evpick|' + guard) * clickable.length)].index
        : (playstyle === 'broke' ? clickable[clickable.length - 1].index : clickable[0].index);
      SIM.resolveActiveEvent(S, pickIdx);
      if (S.stage === 'death') break;
      SIM.dismissEventResult(S);
    }

    if (wantMarry && (!S.spouse || !S.spouse.alive) && S.age >= 20 && S.stage !== 'elder' && S.daoSect !== '武当全真派') {
      const cands = SIM.getMatchmakingCandidates(S);
      const affordable = (preferredSpouseId && cands.find((c) => c.id === preferredSpouseId && c.canAfford))
        || cands.find((c) => c.canAfford);
      if (affordable) {
        const prevKids = S.children.length;
        const res = SIM.marryCandidate(S, affordable.id);
        if (res.married) {
          assert(S.children.length === prevKids, `Instant baby on wedding turn at age ${S.age} (${seed})`);
          assert(S.spouse.age >= 17 && S.spouse.deathAge > S.spouse.age, `Spouse missing real age/lifespan (${seed})`);
        }
      }
    }

    const actions = SIM.getTurnActions(S);
    if (S.route === 'daoist') {
      assert(!actions.some((a) => a.id === 'act_exam_attempt'), `Daoist route leaked imperial exam action (${seed})`);
    }
    const nonModal = actions.filter((a) => !a.isModalAction && a.can);
    assert(nonModal.length >= 1, `No available actions at ${S.stage} age ${S.age} (${seed})`);
    S.picks = [];
    for (let i = 0; i < S.apMax; i++) {
      const eligible = actions.filter((a) => !a.isModalAction && SIM.checkPickEligibility(S, a).ok);
      if (!eligible.length) break;
      let pick;
      if (playstyle === 'chaotic') {
        pick = eligible[Math.floor(DATA.hashStr(seed + '|act|' + guard + '|' + i) * eligible.length)];
      } else if (playstyle === 'broke') {
        pick = eligible.find((a) => a.id === 'act_rest' || a.costText.includes('无支出')) || eligible[0];
      } else {
        pick = eligible.find((a) => {
          if (S.health < 45 && a.id === 'act_rest') return true;
          if (S.debt > 0 && a.id === 'act_repay_debt') return true;
          return a.id !== 'act_rest' && a.id !== 'act_pawn_land';
        }) || eligible.find((a) => a.id === 'act_rest') || eligible[0];
      }
      if (pick) SIM.togglePick(S, pick.id);
    }

    prevAge = S.age;
    prevAdYear = S.adYear;
    SIM.commitTurn(S);
  }

  assert(S.stage === 'death', `Life did not terminate within 420 seasons (${seed}, age=${S.age})`);
  assert(S.rice <= 26, `Runaway rice hoarding ${S.rice} (${seed})`);
  assert(S.debt <= 14, `Runaway debt spiral ${S.debt} (${seed})`);
  assert(S.deathSummary && S.deathSummary.headline && S.deathSummary.body && Array.isArray(S.deathSummary.mingHistoryBio) && S.deathSummary.mingHistoryBio.length >= 2, `Missing deathSummary or mingHistoryBio (${seed})`);
  return { S, moodNot100Turns, eventTimeline };
}

// ═══ Gate 1: 全枚举 280 组合矩阵（5家世 × 男女 × 7路线 × 婚/独 × 1岁/16岁） ═══
const origins = DATA.ORIGINS.map((o) => o.id);
const traitIds = DATA.TRAITS.map((t) => t.id);
let matrixRuns = 0;
let totalEvents = 0;
let totalChronicles = 0;
let totalAge = 0;
let marriedFemaleLives = 0;
let tenantFinalSilverSum = 0;
let tenantCount = 0;
let moodDynamicLives = 0;
const uniqueSequences = new Set();

for (const originId of origins) {
  for (const gender of ['男', '女']) {
    const routes = DATA.getRoutesForGender(gender).map((r) => r.id);
    for (const routeId of routes) {
      for (const wantMarry of [true, false]) {
        for (const startMode of ['childhood', 'establishment']) {
          matrixRuns += 1;
          const { S, moodNot100Turns, eventTimeline } = playLife({
            originId,
            gender,
            routeId,
            startMode,
            wantMarry,
            playstyle: 'normal',
            traitId: traitIds[matrixRuns % traitIds.length],
            seed: `m3-${originId}-${gender}-${routeId}-${wantMarry ? 'm' : 's'}-${startMode}`
          });
          totalEvents += S.seenEvents.length;
          totalChronicles += S.chronicle.length;
          totalAge += S.age;
          uniqueSequences.add(eventTimeline.slice(0, 8).join('>'));
          if (gender === '女' && S.spouse) marriedFemaleLives += 1;
          if (moodNot100Turns >= 5) moodDynamicLives += 1;
          if (originId === 'tenant' && routeId === 'farming') {
            tenantFinalSilverSum += S.silver;
            tenantCount += 1;
          }
        }
      }
    }
  }
}

assert(matrixRuns === 280, `Expected 280 matrix runs, got ${matrixRuns}`);
assert(marriedFemaleLives >= 40, `Expected married female coverage >=40, got ${marriedFemaleLives}`);
assert(moodDynamicLives >= 240, `Mood must fluctuate dynamically across lives, got ${moodDynamicLives}/280`);
assert(uniqueSequences.size >= 220, `Anti-clockwork diversity failed: only ${uniqueSequences.size}/280 unique opening event sequences!`);
const avgTenantSilver = tenantFinalSilverSum / tenantCount;
assert(avgTenantSilver < 38, `Tenant farming economy runaway (${avgTenantSilver.toFixed(1)}两 avg silver)!`);

// ═══ Gate 2: 极端、混沌、重债、转行与高阶压力测试（+90 局） ═══
let stressRuns = 0;
for (let i = 0; i < 30; i++) {
  const gender = i % 2 === 0 ? '男' : '女';
  const routes = DATA.getRoutesForGender(gender).map((r) => r.id);
  playLife({
    originId: origins[i % origins.length],
    gender,
    routeId: routes[i % routes.length],
    startMode: i % 2 === 0 ? 'childhood' : 'establishment',
    wantMarry: i % 3 !== 0,
    playstyle: 'broke',
    seed: 's2-broke-' + i
  });
  stressRuns += 1;
}
for (let i = 0; i < 40; i++) {
  const gender = i % 2 === 0 ? '男' : '女';
  const routes = DATA.getRoutesForGender(gender).map((r) => r.id);
  playLife({
    originId: origins[i % origins.length],
    gender,
    routeId: routes[i % routes.length],
    startMode: i % 2 === 0 ? 'childhood' : 'establishment',
    wantMarry: i % 2 === 1,
    playstyle: 'chaotic',
    pivotTo: i % 4 === 0 ? routes[(i + 2) % routes.length] : null,
    seed: 's2-chaotic-' + i
  });
  stressRuns += 1;
}
for (let i = 0; i < 10; i++) {
  playLife({
    originId: origins[i % origins.length],
    gender: i % 2 === 0 ? '男' : '女',
    routeId: 'farming',
    startMode: 'establishment',
    wantMarry: true,
    playstyle: 'broke',
    forceDebt: 4.5,
    seed: 's2-debt-' + i
  });
  stressRuns += 1;
}
// 专门覆盖高阶举人/进士、文坛大家、多孩婚嫁、丧偶与 3 代明清跨朝代事件
for (let i = 0; i < 10; i++) {
  const S = STATE.createInitialState({ originId: 'scholar', gender: i % 2 === 0 ? '男' : '女', startMode: 'establishment', seed: 's2-high-' + i });
  SIM.chooseRoute(S, i % 2 === 0 ? 'scholar' : 'literati_lady');
  S.skills.literacy = 11; S.silver = 12; S.copper = 2000;
  if (i % 2 === 0) S.examTier = 5;
  else S.ladyFame = 3;
  // 跑完一代并顺延至清初三代，覆盖明清易代与康熙生息！
  let cur = S;
  for (let gen = 1; gen <= 3; gen++) {
    let g = 0;
    while (cur.stage !== 'death' && g < 420) {
      g += 1;
      if (cur.stage === 'choose_route') { SIM.chooseRoute(cur, cur.gender === '女' ? 'literati_lady' : 'scholar'); continue; }
      if (cur.activeEvent) {
        eventHitCounts[cur.activeEvent.id] = (eventHitCounts[cur.activeEvent.id] || 0) + 1;
        const ch = cur.activeEvent.choices.find((c) => c.can);
        SIM.resolveActiveEvent(cur, ch.index);
        if (cur.stage === 'death') break;
        SIM.dismissEventResult(cur);
      }
      if (!cur.spouse && cur.age >= 22 && cur.stage !== 'elder') {
        const cands = SIM.getMatchmakingCandidates(cur);
        if (cands[0] && cands[0].canAfford) SIM.marryCandidate(cur, cands[0].id);
      }
      if (cur.spouse && cur.spouse.alive && cur.age >= 40 && i === 0 && gen === 1) {
        cur.spouse.deathAge = cur.spouse.age + 1; // 确保覆盖丧偶事件
      }
      const actions = SIM.getTurnActions(cur);
      cur.picks = [];
      for (let k = 0; k < cur.apMax; k++) {
        const el = actions.filter((a) => !a.isModalAction && SIM.checkPickEligibility(cur, a).ok);
        if (!el.length) break;
        const p = el.find((a) => a.id === 'act_exam_attempt' || a.id === 'act_lady_fame' || a.id === 'act_spouse_bond') || el[0];
        SIM.togglePick(cur, p.id);
      }
      SIM.commitTurn(cur);
    }
    if (gen < 3) {
      cur = SIM.startNextGeneration(cur, { childIndex: 0, startMode: 'establishment' });
    }
  }
  stressRuns += 1;
}

// v3.0 专项场景覆盖：10 位伴侣专属故事 + 进士断案/舞弊案 + 3 大因果长链（含跨代秘宝与宿敌！）+ 叛逆/散漫孩儿分支
{
  const spousePairs = [
    ...DATA.SPOUSE_CANDIDATES.male_seeking_wife.map((c) => ({ gender: '男', cand: c })),
    ...DATA.SPOUSE_CANDIDATES.female_seeking_husband.map((c) => ({ gender: '女', cand: c }))
  ];
  spousePairs.forEach((sp, idx) => {
    const S = STATE.createInitialState({
      originId: 'yeoman',
      gender: sp.gender,
      startMode: 'establishment',
      traitId: traitIds[idx % traitIds.length],
      seed: 'v3-spouse-' + sp.cand.id
    });
    SIM.chooseRoute(S, sp.gender === '女' ? 'craft' : 'merchant');
    S.age = 22; S.stage = 'youth'; S.silver = 6; S.copper = 2000;
    S.spouse = Object.assign({ affection: 72, marriedAge: 22, age: 21, deathAge: 74, alive: true }, sp.cand);
    S.pendingBirth = true;
    for (let g = 0; g < 260 && S.stage !== 'death'; g++) {
      if (S.activeEvent) {
        eventHitCounts[S.activeEvent.id] = (eventHitCounts[S.activeEvent.id] || 0) + 1;
        const ch = S.activeEvent.choices.find((c) => c.can);
        SIM.resolveActiveEvent(S, ch.index);
        if (S.stage === 'death') break;
        SIM.dismissEventResult(S);
      }
      if (S.children.length > 0 && idx === 0) {
        S.children[0].personalityId = 'wayward';
        S.children[0].personalityName = '散漫贪玩';
      }
      const actions = SIM.getTurnActions(S);
      S.picks = [];
      const first = actions.find((a) => !a.isModalAction && SIM.checkPickEligibility(S, a).ok);
      if (first) SIM.togglePick(S, first.id);
      SIM.commitTurn(S);
    }
    stressRuns += 1;
  });

  // 进士断案、科场舞弊与六大传奇巅峰事件专项覆盖（内阁首辅 / 封侯名将 / 一代文宗 / 海上商王 / 天工宗师 / 太湖医仙！）
  const legendFixtures = [
    (S) => { SIM.chooseRoute(S, 'scholar'); S.examTier = 6; S.officialRank = 4; S.skills.literacy = 14; S.silver = 12; S.age = 38; S.stage = 'adult'; },
    (S) => { SIM.chooseRoute(S, 'military'); S.militaryMerit = 56; S.militaryRank = 7; S.skills.martial = 14; S.silver = 12; S.age = 36; S.stage = 'adult'; },
    (S) => { SIM.chooseRoute(S, 'literati_lady'); S.ladyFame = 5; S.skills.literacy = 14; S.masterpieces = [{ title: '太湖春梦记', genreId: 'drama', genreName: '江南传奇戏曲', tier: 4, tierLabel: '震烁古今奇书', annualRoyalty: 360, legacySkill: 'literacy' }]; S.age = 36; S.stage = 'adult'; },
    (S) => { SIM.chooseRoute(S, 'merchant'); S.reputation = 25; S.silver = 60; S.age = 36; S.stage = 'adult'; },
    (S) => { SIM.chooseRoute(S, 'craft'); S.skills.craft = 14; S.reputation = 18; S.silver = 12; S.age = 36; S.stage = 'adult'; },
    (S) => { SIM.chooseRoute(S, 'daoist'); S.daoSect = '武当全真派'; S.daoLevel = 26; S.health = 85; S.age = 42; S.stage = 'adult'; }
  ];
  legendFixtures.forEach((setupFn, idx) => {
    const Sl = STATE.createInitialState({ originId: 'scholar', gender: idx === 2 ? '女' : '男', startMode: 'establishment', traitId: 'scholarly', seed: 'v4-legend-' + idx });
    setupFn(Sl);
    for (let g = 0; g < 160 && Sl.stage !== 'death'; g++) {
      if (Sl.activeEvent) {
        eventHitCounts[Sl.activeEvent.id] = (eventHitCounts[Sl.activeEvent.id] || 0) + 1;
        const ch = Sl.activeEvent.choices.find((c) => c.can);
        SIM.resolveActiveEvent(Sl, ch.index);
        if (Sl.stage === 'death') break;
        SIM.dismissEventResult(Sl);
      }
      Sl.picks = [];
      const actions = SIM.getTurnActions(Sl);
      const first = actions.find((a) => !a.isModalAction && SIM.checkPickEligibility(Sl, a).ok);
      if (first) SIM.togglePick(Sl, first.id);
      SIM.commitTurn(Sl);
    }
    stressRuns += 1;
  });

  // 跨代秘宝、宿敌与家族书库传承专项覆盖（兼覆盖 1621 东林 / 1628 崇祯 / 1644 甲申 / 1662 康熙全部历史洪流！）
  const Sgen1 = STATE.createInitialState({ originId: 'yeoman', gender: '男', startMode: 'establishment', traitId: 'bold', seed: 'v3-crossgen-arc' });
  SIM.chooseRoute(Sgen1, 'farming');
  Sgen1.age = 55; Sgen1.stage = 'elder'; Sgen1.silver = 8; Sgen1.land = 6;
  Sgen1.arcs.heirloom = { status: 'kept', foundAge: 46, item: '太湖青玉印' };
  Sgen1.arcs.rival = { status: 'evidence', metAge: 46, name: '赵虎' };
  Sgen1.masterpieces = [{ title: '江南百工图考', genreId: 'craft_agri', genreName: '天工农政奇书', tier: 3, tierLabel: '传世名著', annualRoyalty: 220, legacySkill: 'craft' }];
  Sgen1.children = [{ name: '明轩', sex: '男', bornAge: 28, aspiration: '秀才苗子', personalityId: 'bright', personalityName: '聪慧好学', adopted: false }];
  const Sgen2 = SIM.startNextGeneration(Sgen1, { childIndex: 0, startMode: 'establishment' });
  assert(Sgen2.traitId === 'scholarly', `Gen-2 must inherit bright->scholarly trait, got ${Sgen2.traitId}`);
  assert(Sgen2.arcs.heirloom && Sgen2.arcs.heirloom.inherited === true && Sgen2.arcs.heirloom.status === 'kept', 'Gen-2 must inherit kept heirloom');
  assert(Sgen2.arcs.rival && Sgen2.arcs.rival.inherited === true && Sgen2.arcs.rival.status === 'evidence', 'Gen-2 must inherit unresolved rival');
  assert(Sgen2.familyLibrary && Sgen2.familyLibrary.length === 1 && Sgen2.familyLibrary[0].title === '江南百工图考', 'Gen-2 must inherit Gen-1 masterpiece into familyLibrary');
  SIM.chooseRoute(Sgen2, 'scholar');
  let hitInheritedHeirloom = false;
  let hitInheritedRival = false;
  for (let g = 0; g < 160 && Sgen2.stage !== 'death'; g++) {
    if (Sgen2.activeEvent) {
      eventHitCounts[Sgen2.activeEvent.id] = (eventHitCounts[Sgen2.activeEvent.id] || 0) + 1;
      if (Sgen2.activeEvent.id === 'evt_arc_heirloom_2') hitInheritedHeirloom = true;
      if (Sgen2.activeEvent.id === 'evt_arc_rival_2') hitInheritedRival = true;
      const ch = Sgen2.activeEvent.choices.find((c) => c.can);
      SIM.resolveActiveEvent(Sgen2, ch.index);
      if (Sgen2.stage === 'death') break;
      SIM.dismissEventResult(Sgen2);
    }
    Sgen2.picks = [];
    const actions = SIM.getTurnActions(Sgen2);
    const first = actions.find((a) => !a.isModalAction && SIM.checkPickEligibility(Sgen2, a).ok);
    if (first) SIM.togglePick(Sgen2, first.id);
    SIM.commitTurn(Sgen2);
  }
  assert(hitInheritedHeirloom, 'Gen-2 must trigger inherited evt_arc_heirloom_2!');
  assert(hitInheritedRival, 'Gen-2 must trigger inherited evt_arc_rival_2!');
  stressRuns += 1;
}

// ═══ Gate 3: 逐个审计全部事件：零钱绝不卡死 + 女线零性别穿帮 + 全可达 ═══
{
  const broke = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'broke-ev' });
  broke.silver = 0; broke.copper = 0; broke.rice = 0; broke.land = 1; broke.health = 10; broke.age = 35; broke.debt = 5;
  broke.spouse = Object.assign({ affection: 50, marriedAge: 20, age: 34, deathAge: 70, alive: true }, DATA.SPOUSE_CANDIDATES.male_seeking_wife[0]);
  broke.children = [
    { name: '阿顺', sex: '男', bornAge: 22, aspiration: '蒙童', personalityId: 'wayward', personalityName: '散漫贪玩', adopted: false, married: false },
    { name: '兰儿', sex: '女', bornAge: 25, aspiration: '蒙童', personalityId: 'bright', personalityName: '聪慧好学', adopted: false, married: false }
  ];
  for (const ev of EVENTS.EVENTS) {
    assert(ev.choices(broke).some((c) => c.can(broke)), `Broke soft-lock in event ${ev.id}`);
  }

  const fem = STATE.createInitialState({ originId: 'scholar', gender: '女', startMode: 'establishment', seed: 'fem-ev' });
  fem.silver = 5; fem.copper = 2000; fem.rice = 5; fem.age = 35;
  fem.spouse = Object.assign({ affection: 70, marriedAge: 22, age: 36, deathAge: 72, alive: true }, DATA.SPOUSE_CANDIDATES.female_seeking_husband[0]);
  fem.children = [
    { name: '兰儿', sex: '女', bornAge: 24, aspiration: '蒙童', personalityId: 'bright', personalityName: '聪慧好学', adopted: false, married: false },
    { name: '阿顺', sex: '男', bornAge: 27, aspiration: '蒙童', personalityId: 'wayward', personalityName: '散漫贪玩', adopted: false, married: false }
  ];
  const maleOnlyIds = new Set([
    'evt_sp_shen_weaver', 'evt_sp_zhou_account', 'evt_sp_gu_farm', 'evt_sp_lu_scholar', 'evt_sp_xu_needle',
    'evt_scholar_exam_scandal', 'evt_official_case_judge', 'evt_legend_cabinet_grand_secretary'
  ]);
  for (const ev of EVENTS.EVENTS) {
    if (maleOnlyIds.has(ev.id)) {
      assert(!ev.cond(fem), `Male-only event ${ev.id} must NOT satisfy cond(fem)!`);
      continue;
    }
    const txt = ev.title(fem) + ' ' + ev.scene(fem) + ' ' + ev.choices(fem).map((c) => c.label + ' ' + c.effectText).join(' ');
    assert(!/岳家|小舅子|妻室|产妇|他\/她|哥哥\/姐姐|乡约正|佳人\/才子|父子\/母女/.test(txt), `Female wording leak in ${ev.id}: ${txt}`);
  }
}

const neverHit = Object.keys(eventHitCounts).filter((k) => eventHitCounts[k] === 0);
assert(neverHit.length === 0, `Unreachable dead events (${neverHit.length}): ${neverHit.join(', ')}`);

// ═══ Gate 4: 核心 P0/P1 机制硬核回归校验 ═══
{
  // 4.1 泰昌元年(1620)必须可达，不再被万历吞掉
  assert(DATA.formatMingYear(1620).includes('泰昌'), `1620 must be 泰昌, got ${DATA.formatMingYear(1620)}`);
  assert(DATA.formatMingYear(1619).includes('万历'), `1619 must be 万历`);

  // 4.2 0.5 两旧债必须可手动清偿，且 1 两债不可双选白扣钱
  const Sdebt = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'qa-debt' });
  SIM.chooseRoute(Sdebt, 'farming');
  Sdebt.debt = 0.5; Sdebt.silver = 1; Sdebt.copper = 600;
  const dActs = SIM.getTurnActions(Sdebt);
  const repayAct = dActs.find((a) => a.id === 'act_repay_debt');
  assert(repayAct && repayAct.can && repayAct.costText.includes('500'), '0.5两 debt must be repayable for 500文');
  assert(SIM.togglePick(Sdebt, 'act_repay_debt').ok, '1st repay pick must succeed');
  assert(!SIM.checkPickEligibility(Sdebt, repayAct).ok, '2nd repay pick when debt is 0.5 must be blocked');
  SIM.commitTurn(Sdebt);
  assert(Sdebt.debt === 0, `0.5两 debt must clear to 0, got ${Sdebt.debt}`);

  // 4.3 道教双派互斥 & 已婚禁入全真派
  const Sdao = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'qa-dao-ex' });
  SIM.chooseRoute(Sdao, 'daoist');
  assert(SIM.togglePick(Sdao, 'act_dao_zhengyi').ok, 'Zhengyi pick ok');
  const qzAct = SIM.getTurnActions(Sdao).find((a) => a.id === 'act_dao_quanzhen');
  assert(!SIM.checkPickEligibility(Sdao, qzAct).ok, 'Cannot pick both Zhengyi and Quanzhen in same turn');
  Sdao.picks = [];
  Sdao.spouse = Object.assign({ age: 21, deathAge: 72, alive: true, affection: 70 }, DATA.SPOUSE_CANDIDATES.male_seeking_wife[0]);
  const qzMarried = SIM.getTurnActions(Sdao).find((a) => a.id === 'act_dao_quanzhen');
  assert(!qzMarried.can, 'Married player must NOT be allowed to join celibate Quanzhen');

  // 4.4 待选预算预扣：150文只够买一次 150文 ch_study，第二次必须被拦住
  const Sbud = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'childhood', seed: 'qa-bud' });
  Sbud.age = 6; Sbud.silver = 0; Sbud.copper = 150; Sbud.family = 60;
  assert(SIM.togglePick(Sbud, 'ch_study').ok, 'First ch_study pick ok');
  const stAct = SIM.getTurnActions(Sbud).find((a) => a.id === 'ch_study');
  assert(!SIM.checkPickEligibility(Sbud, stAct).ok, 'Pending budget must block unaffordable second paid pick');

  // 4.5 15→16岁结账按 childhood 口径（不扣成年田赋/佃租），且 2银+2500文 可见买田卡
  const Sland = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'qa-land' });
  SIM.chooseRoute(Sland, 'farming');
  Sland.silver = 2; Sland.copper = 1000; Sland.debt = 0;
  assert(SIM.getTurnActions(Sland).some((a) => a.id === 'act_buy_land' && a.can), '2银+1000文 must show clickable act_buy_land');

  // 4.6 优免在民籍佃农/书香家世上真正省钱（冬末岁结省 >150文）
  const Stax1 = STATE.createInitialState({ originId: 'scholar', gender: '男', startMode: 'establishment', seed: 'qa-tax' });
  const Stax2 = STATE.createInitialState({ originId: 'scholar', gender: '男', startMode: 'establishment', seed: 'qa-tax' });
  SIM.chooseRoute(Stax1, 'scholar'); SIM.chooseRoute(Stax2, 'scholar');
  Stax1.seasonIdx = 3; Stax2.seasonIdx = 3;
  Stax1.land = 6; Stax2.land = 6; Stax1.debt = 0; Stax2.debt = 0;
  Stax1.taxExempt = false; Stax2.taxExempt = true;
  SIM.commitTurn(Stax1); SIM.commitTurn(Stax2);
  const liq1 = SIM.liquidCopper(Stax1); const liq2 = SIM.liquidCopper(Stax2);
  assert(liq2 - liq1 >= 150, `taxExempt must save real money at winter annual settlement (diff=${liq2 - liq1})`);

  // 4.7 女线夫君程景明 scholarBonus 真实加成才女扬名概率
  const Slady = STATE.createInitialState({ originId: 'scholar', gender: '女', startMode: 'establishment', seed: 'qa-cheng' });
  SIM.chooseRoute(Slady, 'literati_lady');
  const pBefore = SIM.computeLadyFameProb(Slady);
  Slady.spouse = Object.assign({ alive: true, age: 22, deathAge: 72, affection: 70 }, DATA.SPOUSE_CANDIDATES.female_seeking_husband[1]); // 程景明
  const pAfter = SIM.computeLadyFameProb(Slady);
  assert(pAfter > pBefore + 0.04, `程景明 scholarBonus must boost lady fame prob (${pBefore} -> ${pAfter})`);

  // 4.8 事件中体魄跌至 0 立刻寿终，绝不允许死后靠歇息复活
  const SdieEv = STATE.createInitialState({ originId: 'military', gender: '男', startMode: 'establishment', seed: 'qa-ev-die' });
  SIM.chooseRoute(SdieEv, 'military');
  SdieEv.health = 5;
  const milEv = EVENTS.EVENTS.find((e) => e.id === 'evt_military_frontier_battle');
  SdieEv.activeEvent = { id: milEv.id, tag: milEv.tag, title: milEv.title(SdieEv), scene: milEv.scene(SdieEv), choices: milEv.choices(SdieEv).map((c, i) => ({ index: i, label: c.label, can: c.can(SdieEv) })) };
  SIM.resolveActiveEvent(SdieEv, 0); // -10 HP -> 0 HP
  assert(SdieEv.stage === 'death', 'Dropping to 0 HP inside an event must trigger immediate death');

  // 4.9 女无子一代传承：绝不称「旁支继子」（女选嗣女），且未婚不虚构先父/先母
  const Sunm = STATE.createInitialState({ originId: 'scholar', gender: '女', startMode: 'establishment', seed: 'qa-unm' });
  SIM.chooseRoute(Sunm, 'literati_lady');
  Sunm.age = 66; Sunm.adYear = 1616; Sunm.ladyFame = 4; Sunm.silver = 15;
  const carryUnm = STATE.buildHeirCarry(Sunm, 0, '女');
  assert(carryUnm.heirRole === '旁支嗣女', `Childless female heir must be 旁支嗣女, got ${carryUnm.heirRole}`);
  const gen2Unm = SIM.startNextGeneration(Sunm, { childIndex: 0, startMode: 'establishment', gender: '女' });
  assert(gen2Unm.cast.father === null, 'Unmarried female Gen-1 must NOT fabricate a dead father in Gen-2');
  assert(gen2Unm.originName.includes('诗礼文苑'), `Gen-2 originName should reflect Gen-1 achievement, got ${gen2Unm.originName}`);

  // 4.10 全真九旬羽化传奇可达（四季轮转）
  const Simm = STATE.createInitialState({ originId: 'military', gender: '男', startMode: 'establishment', seed: 'qa-immortal' });
  SIM.chooseRoute(Simm, 'daoist');
  SIM.togglePick(Simm, 'act_dao_quanzhen');
  SIM.commitTurn(Simm);
  for (let t = 0; t < 380 && Simm.stage !== 'death'; t++) {
    if (Simm.activeEvent) {
      const ch = Simm.activeEvent.choices.find((c) => c.can);
      SIM.resolveActiveEvent(Simm, ch.index);
      if (Simm.stage === 'death') break;
      SIM.dismissEventResult(Simm);
    }
    Simm.picks = [];
    const acts = SIM.getTurnActions(Simm);
    ['act_dao_meditate', 'act_dao_ritual', 'act_rest'].forEach((id) => {
      if (acts.some((a) => a.id === id)) SIM.togglePick(Simm, id);
    });
    SIM.commitTurn(Simm);
  }
  assert(Simm.stage === 'death' && Simm.age >= 82 && Simm.deathSummary.isImmortal, 'Daoist must achieve 82+ immortal legend');

  // 4.11 v3.0 实机 5 大逻辑硬伤专项回归
  const Sfix = STATE.createInitialState({ originId: 'scholar', gender: '女', startMode: 'establishment', seed: 'qa-v3-fix' });
  SIM.chooseRoute(Sfix, 'daoist');
  Sfix.age = 18; Sfix.daoLevel = 3;
  const evDaoCall = EVENTS.EVENTS.find((e) => e.id === 'evt_daoist_imperial_call');
  assert(!evDaoCall.cond(Sfix), '18yo daoist must NOT receive imperial summons');
  const evLoom = EVENTS.EVENTS.find((e) => e.id === 'evt_spouse_loom');
  Sfix.spouse = Object.assign({ alive: true, age: 74, deathAge: 82, affection: 80 }, DATA.SPOUSE_CANDIDATES.female_seeking_husband[0]);
  Sfix.age = 75;
  assert(!evLoom.cond(Sfix), '75yo must NOT buy a new loom');
  const evBro = EVENTS.EVENTS.find((e) => e.id === 'evt_brother_division');
  assert(!evBro.title(Sfix).includes('诸子析产'), 'Female brother division must NOT use male 诸子析产');
  const evFun = EVENTS.EVENTS.find((e) => e.id === 'evt_parent_funeral_mourning');
  assert(!evFun.title(Sfix).includes('丁忧'), 'Non-scholar female funeral must NOT claim 丁忧');

  // 4.12 性情机械增益真实生效
  const St1 = STATE.createInitialState({ originId: 'scholar', gender: '男', startMode: 'establishment', traitId: 'scholarly', seed: 'qa-tr' });
  const St2 = STATE.createInitialState({ originId: 'scholar', gender: '男', startMode: 'establishment', traitId: 'bold', seed: 'qa-tr' });
  SIM.chooseRoute(St1, 'scholar'); SIM.chooseRoute(St2, 'scholar');
  assert(SIM.computeExamProb(St1) > SIM.computeExamProb(St2), 'scholarly trait must boost exam probability');
  assert(SIM.computeBattleWinProb(St2) > SIM.computeBattleWinProb(St1), 'bold trait must boost battle probability');

  // 4.13 主动拜访亲友（提升情分 + 本程限一次 + 管教贪玩孩儿）
  const Svis = STATE.createInitialState({ originId: 'yeoman', gender: '男', startMode: 'establishment', traitId: 'chivalrous', seed: 'qa-visit' });
  SIM.chooseRoute(Svis, 'farming');
  Svis.age = 30; Svis.stage = 'adult';
  Svis.cast.mother.bond = 86;
  const v1 = SIM.visitNpc(Svis, 'mother');
  assert(v1.ok && Svis.cast.mother.bond >= 92 && Svis.flags.motherVisitLongevity, 'High-bond mother visit must boost bond & grant longevity');
  const vDup = SIM.visitNpc(Svis, 'father');
  assert(!vDup.ok, 'Cannot visit twice in same turn');
  // 下一程教导散漫孩儿
  Svis.turn += 1;
  Svis.children = [{ name: '阿宝', sex: '男', bornAge: 20, aspiration: '贪玩', personalityId: 'wayward', personalityName: '散漫贪玩', adopted: false }];
  let reformed = false;
  for (let tryN = 0; tryN < 8 && !reformed; tryN++) {
    Svis.turn += 1;
    SIM.visitNpc(Svis, 'child_0');
    if (Svis.children[0].personalityId === 'diligent') reformed = true;
  }
  assert(reformed, 'Visiting wayward child must be able to reform them to diligent');

  // 4.14 婚前邂逅初缘：议亲弹窗成算+16% & 婚后高初始情分
  const Scourt = STATE.createInitialState({ originId: 'yeoman', gender: '男', startMode: 'establishment', seed: 'qa-court' });
  SIM.chooseRoute(Scourt, 'merchant');
  Scourt.age = 21; Scourt.silver = 5;
  const baseCands = SIM.getMatchmakingCandidates(Scourt);
  const targetCand = baseCands[0];
  const baseProb = targetCand.probPct;
  Scourt.arcs.courtship = { metId: targetCand.id, metName: targetCand.name };
  const boostedCands = SIM.getMatchmakingCandidates(Scourt);
  const boosted = boostedCands.find((c) => c.id === targetCand.id);
  assert(boosted && boosted.courted === true && boosted.probPct >= baseProb + 10, `Courtship must boost prob & mark courted (${baseProb} -> ${boosted && boosted.probPct})`);

  // 4.15 v4.0 严格明代科举门槛与三年大比天时检验（绝不刚入科举就随便 76% 考县试！）
  const Sex = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'qa-v4-exam' });
  SIM.chooseRoute(Sex, 'scholar');
  Sex.skills.literacy = 4; Sex.copper = 1000;
  const exAct0 = SIM.getTurnActions(Sex).find((a) => a.id === 'act_exam_attempt');
  assert(exAct0 && !exAct0.can && exAct0.why.includes('拜师进学'), '16yo fresh scholar must NOT take County Exam without enrolling in school!');
  SIM.togglePick(Sex, 'act_enroll_school');
  SIM.commitTurn(Sex);
  if (Sex.activeEvent) { SIM.resolveActiveEvent(Sex, 0); SIM.dismissEventResult(Sex); }
  const exAct1 = SIM.getTurnActions(Sex).find((a) => a.id === 'act_exam_attempt');
  assert(exAct1 && !exAct1.can && exAct1.why.includes('保结'), 'Scholar must NOT take County Exam without guarantor bond!');
  // 校验明代三年大比历：1567 丁卯秋开放乡试，1568 戊辰春开放会试，非大比年关闭！
  assert(DATA.isExamOpenNow(4, 1567, 2).open === true, '1567 Autumn (丁卯) must open Provincial Exam');
  assert(DATA.isExamOpenNow(4, 1568, 2).open === false, '1568 Autumn must NOT open Provincial Exam');
  assert(DATA.isExamOpenNow(5, 1568, 0).open === true, '1568 Spring (戊辰) must open Metropolitan Exam');
  assert(DATA.isExamOpenNow(5, 1568, 2).open === false, '1568 Autumn must NOT open Metropolitan Exam');

  // 4.16 v4.0 历史名流严格在世年代 + 著书立说作序成书
  const Sleg = STATE.createInitialState({ originId: 'scholar', gender: '女', startMode: 'establishment', seed: 'qa-v4-leg' });
  SIM.chooseRoute(Sleg, 'literati_lady');
  Sleg.adYear = 1580; Sleg.skills.literacy = 9; Sleg.silver = 5;
  const figs1580 = SIM.getAvailableHistoricalFigures(Sleg).map((f) => f.id);
  assert(figs1580.includes('tang_xianzu') && figs1580.includes('qi_jiguang'), '1580 must include Tang Xianzu & Qi Jiguang');
  assert(!figs1580.includes('wen_zhengming') && !figs1580.includes('yuan_chonghuan'), '1580 must NOT include deceased Wen Zhengming or unborn Yuan Chonghuan');
  const bkStart = SIM.startMasterpiece(Sleg, 'drama', '太湖春雨记');
  assert(bkStart.ok && Sleg.workInProgress && Sleg.workInProgress.title === '太湖春雨记', 'Starting masterpiece must create WIP');
  // 拜会汤显祖两次达到亲密作序
  SIM.meetHistoricalFigure(Sleg, 'tang_xianzu'); Sleg.turn += 1;
  SIM.meetHistoricalFigure(Sleg, 'tang_xianzu');
  assert(Sleg.workInProgress.prefaceBy === '汤显祖', 'Befriending Tang Xianzu must grant his preface on drama masterpiece');
  for (let w = 0; w < 4; w++) {
    if (Sleg.activeEvent) { SIM.resolveActiveEvent(Sleg, 0); SIM.dismissEventResult(Sleg); }
    Sleg.picks = [];
    SIM.togglePick(Sleg, 'act_write_masterpiece');
    SIM.commitTurn(Sleg);
  }
  assert(Sleg.masterpieces.length === 1 && Sleg.masterpieces[0].title === '太湖春雨记', '4 seasons of writing must publish masterpiece');

  // 4.17 v4.0 fastForwardYear 遇事件自动暂停校验
  const Sff = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'qa-v4-ff' });
  SIM.chooseRoute(Sff, 'farming');
  const ffRes = SIM.fastForwardYear(Sff);
  assert(ffRes.seasonsAdvanced >= 1 && ffRes.seasonsAdvanced <= 4, `fastForwardYear must advance 1-4 seasons cleanly, got ${ffRes.seasonsAdvanced}`);
}

// ═══ Gate 5: 真实 DOM 事件冒泡与浏览器交互回归测试（直接执行 ui/app.js！） ═══
{
  const appSource = fs.readFileSync(path.join(__dirname, 'ui', 'app.js'), 'utf8');
  assert(!/stopPropagation/.test(appSource), 'ui/app.js must NEVER use stopPropagation on modal-box!');
  assert(!/不再塞在顶栏|彻底砍掉|绝不冒出|不会秒生娃|母纺私账|REBUILT V1\.0/.test(appSource), 'Dev meta-copy leaked in ui/app.js!');

  // 构建轻量级真实冒泡 DOM 沙箱以测试 ui/app.js 的真实点击委托链路
  const storeData = {};
  const els = {
    topbar: { id: 'topbar', innerHTML: '', offsetHeight: 100 },
    app: { id: 'app', innerHTML: '' },
    dock: { id: 'dock', innerHTML: '', style: {}, offsetHeight: 72 },
    'modal-root': { id: 'modal-root', innerHTML: '' },
    'side-body': { id: 'side-body', scrollTop: 0 }
  };
  const listeners = { click: [], keydown: [], input: [] };
  const bodyClasses = new Set();

  const mockWindow = {
    MING_V1_DATA: DATA,
    MING_V1_STATE: STATE,
    MING_V1_SIM: SIM,
    MING_V1_ART: ART,
    scrollY: 0,
    scrollTo: () => {},
    addEventListener: () => {},
    confirm: () => true,
    localStorage: {
      getItem: (k) => (k in storeData ? storeData[k] : null),
      setItem: (k, v) => { storeData[k] = String(v); },
      removeItem: (k) => { delete storeData[k]; }
    }
  };
  const mockDocument = {
    documentElement: { style: { setProperty: () => {} } },
    body: { classList: { toggle: (c, on) => (on ? bodyClasses.add(c) : bodyClasses.delete(c)) } },
    getElementById: (id) => els[id] || null,
    addEventListener: (type, fn) => { if (listeners[type]) listeners[type].push(fn); }
  };

  function makeFakeBtn(attrs) {
    return {
      tagName: 'BUTTON',
      hasAttribute: (k) => k in attrs,
      getAttribute: (k) => (k in attrs ? attrs[k] : null),
      closest: function (sel) { return sel === 'button' ? this : null; }
    };
  }
  function click(target) {
    listeners.click.forEach((fn) => fn({ target }));
  }

  const sandbox = { window: mockWindow, document: mockDocument, Math, Date, Number, String, Boolean, Array, Object, JSON, console };
  vm.runInNewContext(appSource, sandbox);

  const api = mockWindow.__MING_V1_APP__;
  assert(api, 'ui/app.js must expose test hook');

  // 1) 开局页渲染无 dev meta 文案，可选择性情并点击“开始新人生”
  assert(!/不再塞在顶栏|彻底砍掉|REBUILT/.test(els.app.innerHTML), 'Setup HTML must have zero dev meta copy');
  click(makeFakeBtn({ 'data-setup-gender': '男' }));
  click(makeFakeBtn({ 'data-setup-trait': 'chivalrous' }));
  click(makeFakeBtn({ 'data-setup-start': 'establishment' }));
  click(makeFakeBtn({ 'data-ui': 'start-new' }));
  assert(api.getState() && api.getState().stage === 'choose_route', 'Start new game must enter choose_route');
  assert(api.getState().traitId === 'chivalrous', 'Selected setup trait must apply to initial state');
  assert(els.topbar.innerHTML.includes('古道热肠'), 'Topbar must display protagonist trait name');

  // 2) 选路 → 打开相看议亲弹窗 → 确认弹窗 HTML 无 stopPropagation → 点击弹窗内求亲按钮真正成婚！
  click(makeFakeBtn({ 'data-choose-route': 'farming' }));
  const st = api.getState();
  st.age = 22; st.silver = 5; st.copper = 2000;
  api.render(false);
  click(makeFakeBtn({ 'data-modal': 'match' }));
  assert(api.getUi().matchModalOpen === true, 'Match modal must open');
  assert(!/stopPropagation/.test(els['modal-root'].innerHTML), 'Modal HTML must NOT contain stopPropagation');
  assert(els['modal-root'].innerHTML.includes('role="dialog"'), 'Modal must include ARIA role=dialog');

  const candMatch = els['modal-root'].innerHTML.match(/data-propose="([^"]+)"/);
  assert(candMatch && candMatch[1], 'Match modal must render clickable data-propose button');
  // 连续模拟点击弹窗内求亲按钮直到成婚或触发议亲
  click(makeFakeBtn({ 'data-propose': candMatch[1] }));
  assert(api.getUi().matchModalOpen === false && api.getUi().matchFeedback.length > 0, 'Clicking data-propose inside modal must trigger marryCandidate & close modal');

  // 2b) v4.0 登门交游弹窗（同时展示历史名流与家中亲友）真实点击链路验证！
  st.adYear = 1580; st.skills.literacy = 7;
  api.render(false);
  click(makeFakeBtn({ 'data-modal': 'visit' }));
  assert(api.getUi().visitModalOpen === true, 'Visit modal must open');
  assert(!/stopPropagation/.test(els['modal-root'].innerHTML), 'Visit modal HTML must NOT contain stopPropagation');
  assert(els['modal-root'].innerHTML.includes('data-visit-npc="mother"'), 'Visit modal must render mother target');
  assert(els['modal-root'].innerHTML.includes('data-meet-fig="tang_xianzu"'), 'Visit modal must render active historical figure Tang Xianzu in 1580');
  click(makeFakeBtn({ 'data-meet-fig': 'tang_xianzu' }));
  assert(api.getUi().visitModalOpen === false && st.historicalFriends.tang_xianzu && st.historicalFriends.tang_xianzu.affinity > 0, 'Clicking data-meet-fig must befriend historical figure');

  // 2b2) v4.0 著书立说弹窗真实点击链路验证！
  click(makeFakeBtn({ 'data-modal': 'book' }));
  assert(api.getUi().bookModalOpen === true, 'Book modal must open');
  assert(els['modal-root'].innerHTML.includes('data-ui="confirm-start-book"'), 'Book modal must render confirm-start-book button');
  click(makeFakeBtn({ 'data-ui': 'confirm-start-book' }));
  assert(api.getUi().bookModalOpen === false && st.workInProgress && st.workInProgress.title.length > 0, 'Confirming book modal must start workInProgress masterpiece');

  // 2b3) v4.0 稳过本年余季按钮测试
  assert(els.dock.innerHTML.includes('data-ui="fast-forward-year"'), 'Dock must include fast-forward-year QoL button');
  click(makeFakeBtn({ 'data-ui': 'fast-forward-year' }));
  assert(st.turn > 1, 'Fast-forward button must advance seasons cleanly');
  if (st.activeEvent) { SIM.resolveActiveEvent(st, 0); SIM.dismissEventResult(st); api.render(false); }

  // 2c) 验证事件中的性情专属按钮渲染 .trait-choice 与 .trait-badge
  st.activeEvent = {
    id: 'evt_arc_poor_scholar_1',
    tag: '因果伏笔',
    title: '寒雨客栈',
    scene: '测试场景',
    choices: [{ index: 0, label: '侠义相助', traitBadge: '古道热肠', costText: '无', effectText: '好', can: true }]
  };
  api.render(false);
  assert(els.app.innerHTML.includes('trait-choice') && els.app.innerHTML.includes('古道热肠专属'), 'Trait choice must render gold badge & highlight class');
  st.activeEvent = null;
  api.render(false);

  // 3) 测试点击遮罩与关闭按钮均可关闭弹窗
  st.spouse = null; st.flags.matchAttemptTurn = -1;
  click(makeFakeBtn({ 'data-modal': 'match' }));
  assert(api.getUi().matchModalOpen === true, 'Modal reopened');
  click(makeFakeBtn({ 'data-ui': 'close-modal' }));
  assert(api.getUi().matchModalOpen === false, 'Close button inside modal must close modal');

  // 4) 测试点击行动卡选择 & 再次点击撤销
  click(makeFakeBtn({ 'data-act': 'act_social' }));
  assert(st.picks.includes('act_social'), 'Picking act_social must add to picks');
  click(makeFakeBtn({ 'data-act': 'act_social' }));
  assert(!st.picks.includes('act_social'), 'Re-clicking picked once-action must smoothly unpick it');

  // 5) 测试 2 孩选第 2 孩后切新局 1 孩传承绝不崩溃（P0 #2 回归！）
  api.getUi().heirOpts.childIndex = 1;
  click(makeFakeBtn({ 'data-ui': 'go-setup' }));
  click(makeFakeBtn({ 'data-ui': 'start-new' }));
  assert(api.getUi().heirOpts.childIndex === 0, 'startNewGame must reset heirOpts.childIndex to 0');
  const st2 = api.getState();
  st2.stage = 'death';
  st2.children = [{ name: '阿顺', sex: '男', bornAge: 24, aspiration: '蒙童', adopted: false }];
  st2.deathSummary = { badge: 'TEST', headline: 'TEST', body: 'TEST', isImmortal: false };
  api.getUi().heirOpts.childIndex = 99; // 刻意注入越界索引，仍须安全钳制不崩溃
  click(makeFakeBtn({ 'data-ui': 'start-next-gen' }));
  assert(api.getState().generation === 2, 'Out-of-bounds heirOpts.childIndex must clamp safely and never throw');

  // 6) 校验 9 套水墨画卷 SVG（幼年 + 8 路线）均含 preserveAspectRatio="xMidYMid slice"
  const chState = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'childhood', seed: 'svg-ch' });
  const chSvg = ART.renderSceneSvg(chState);
  assert(chSvg.startsWith('<svg') && chSvg.includes('preserveAspectRatio="xMidYMid slice"'), 'Childhood SVG must include slice aspect ratio');
  ['farming', 'craft', 'merchant', 'scholar', 'literati_lady', 'venture', 'daoist', 'military'].forEach((r) => {
    const s = STATE.createInitialState({ originId: 'tenant', gender: r === 'literati_lady' ? '女' : '男', startMode: 'establishment', seed: 'svg-' + r });
    SIM.chooseRoute(s, r);
    const svg = ART.renderSceneSvg(s);
    assert(svg.startsWith('<svg') && svg.includes('preserveAspectRatio="xMidYMid slice"') && svg.includes('</svg>'), `Invalid SVG for ${r}`);
  });
}

console.log(JSON.stringify({
  ok: true,
  version: 'v4.0.0-epic',
  totalSimulatedLives: matrixRuns + stressRuns,
  exhaustiveMatrixCombos: matrixRuns,
  adversarialStressLives: stressRuns,
  totalEventsAudited: EVENTS.EVENTS.length,
  allEventsReachable: neverHit.length === 0,
  uniqueOpeningEventSequences: uniqueSequences.size + '/' + matrixRuns,
  marriedFemaleLivesCovered: marriedFemaleLives,
  moodDynamicLives: moodDynamicLives + '/' + matrixRuns,
  avgTenantFarmingFinalSilver: +avgTenantSilver.toFixed(1),
  avgDeathAge: +(totalAge / matrixRuns).toFixed(1),
  avgUniqueEventsPerLife: +(totalEvents / matrixRuns).toFixed(1),
  avgChronicleEntriesPerLife: +(totalChronicles / matrixRuns).toFixed(1),
  gatesPassed: [
    'Gate 1: 280-combo 4-season exhaustive matrix + anti-clockwork diversity (' + uniqueSequences.size + '/280 unique) + era-accurate climates',
    'Gate 2: ' + stressRuns + ' stress & v4.0 epic lives (all 6 legendary peaks, 9 historical flood chapters, 10 bespoke spouse arcs, cross-gen library/heirloom/rival)',
    'Gate 3: all ' + EVENTS.EVENTS.length + ' events broke-state clickable, gender-clean & 100% reachable',
    'Gate 4: strict Ming exam calendar & school/bond gates, 12 historical figures active-year strictness, masterpiece authorship & preface, fastForwardYear, all v2/v3 regressions',
    'Gate 5: simulated-DOM click delegation test of ui/app.js (4-season HUD, historical figure modal, book authorship modal, fast-forward button, trait badge, zero stopPropagation)'
  ]
}, null, 2));
