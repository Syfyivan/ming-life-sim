'use strict';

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

function playLife({ originId, gender, routeId, startMode, wantMarry, playstyle, seed }) {
  const S = STATE.createInitialState({ originId, gender, startMode, seed });
  if (playstyle === 'broke') {
    S.silver = 0; S.copper = 0; S.rice = 1; S.debt = 2;
  }
  let guard = 0;
  let prevAge = S.age;
  let prevAdYear = S.adYear;
  let maxExamTierSeen = 0;

  while (S.stage !== 'death' && guard < 90) {
    guard += 1;
    const inv = STATE.checkInvariants(S);
    assert(inv.length === 0, `Invariant violation at age ${S.age} (${seed}): ${inv.join(', ')}`);
    assert(S.age >= prevAge, `Age regressed ${prevAge} -> ${S.age} (${seed})`);
    assert(S.adYear >= prevAdYear, `Year regressed ${prevAdYear} -> ${S.adYear} (${seed})`);
    assert(S.examTier >= maxExamTierSeen, `Exam tier regressed ${maxExamTierSeen} -> ${S.examTier} (${seed})`);
    maxExamTierSeen = S.examTier;

    if (S.stage === 'choose_route') {
      const avail = DATA.getRoutesForGender(S.gender);
      const chosen = avail.find((r) => r.id === routeId) || avail[0];
      assert(SIM.chooseRoute(S, chosen.id), `Failed to choose route ${chosen.id}`);
      continue;
    }

    if (S.activeEvent) {
      const ev = S.activeEvent;
      eventHitCounts[ev.id] = (eventHitCounts[ev.id] || 0) + 1;

      // 铁律 1：任何事件任何资产状态下都必须有至少 1 个可点选项（绝不卡死）
      const clickable = ev.choices.filter((c) => c.can);
      assert(clickable.length >= 1, `Event soft-lock ${ev.id} at age ${S.age} (${seed})`);

      // 铁律 2：未婚 / 无子 / 考级 / 已逝双亲 / 过继嗣子年龄 严格零穿帮
      if (!S.spouse) {
        assert(!ev.id.startsWith('evt_spouse_') && ev.id !== 'evt_newlywed_childbirth' && ev.id !== 'evt_second_child',
          `Single player leaked spouse event ${ev.id} (${seed})`);
      }
      if (S.children.length === 0) {
        assert(!ev.id.startsWith('evt_parent_') && ev.id !== 'evt_elder_grandchildren',
          `Childless player leaked parenting event ${ev.id} (${seed})`);
      }
      if (ev.id === 'evt_parent_education') {
        const c = S.children[0];
        const cAge = S.age - c.bornAge;
        assert(!c.adopted && cAge >= 6 && cAge <= 13, `Invalid child edu age ${cAge} adopted=${c.adopted} (${seed})`);
      }
      if (ev.id === 'evt_parent_coming_of_age') {
        const c = S.children[0];
        const cAge = S.age - c.bornAge;
        assert(!c.adopted && cAge >= 14 && cAge <= 22, `Invalid child adult age ${cAge} adopted=${c.adopted} (${seed})`);
      }
      if (ev.id === 'evt_elder_grandchildren') {
        const cAge = S.age - S.children[0].bornAge;
        assert(cAge >= 21, `Grandchild event fired when child was only ${cAge} (${seed})`);
      }
      if (ev.id === 'evt_newlywed_childbirth') {
        assert(S.gender === '女' ? S.age <= 45 : S.age <= 52, `Biologically impossible pregnancy age ${S.age} (${S.gender}, ${seed})`);
        assert(S.age >= (S.spouse.marriedAge || 0) + 1, `Pregnancy fired on wedding year (${seed})`);
      }
      if (ev.id === 'evt_exam_clerk') {
        assert(S.examTier < 3, `evt_exam_clerk fired for 生员 (${seed})`);
        if (S.examTier >= 1) assert(!ev.scene.includes('县试'), `Tier>=1 exam clerk still says 县试 (${seed})`);
      }
      if (ev.id === 'evt_parents_aging_ill') {
        assert(S.cast.father.alive || S.cast.mother.alive, `Parent ill fired when both parents dead (${seed})`);
        if (!S.cast.father.alive) assert(!ev.title.includes('老父'), `Dead father called ill (${seed})`);
      }
      if (S.gender === '女') {
        const fullTxt = ev.title + ' ' + ev.scene + ' ' + ev.choices.map((c) => c.label).join(' ');
        assert(!/岳家|小舅子|妻室|产妇/.test(fullTxt), `Female event wording leak in ${ev.id}: ${fullTxt}`);
      }

      const pickIdx = playstyle === 'chaotic'
        ? clickable[Math.floor(DATA.hashStr(seed + '|evpick|' + guard) * clickable.length)].index
        : (playstyle === 'broke' ? clickable[clickable.length - 1].index : clickable[0].index);
      SIM.resolveActiveEvent(S, pickIdx);
      SIM.dismissEventResult(S);
    }

    if (wantMarry && !S.spouse && S.age >= 20 && S.stage !== 'elder' && S.daoSect !== '武当全真派') {
      const cands = SIM.getMatchmakingCandidates(S);
      const affordable = cands.find((c) => c.canAfford);
      if (affordable) {
        const res = SIM.marryCandidate(S, affordable.id);
        if (res.married) {
          assert(S.children.length === 0, `Instant baby on wedding turn at age ${S.age} (${seed})`);
          const expectPending = S.gender === '女' ? S.age <= 44 : S.age <= 50;
          assert(S.pendingBirth === expectPending, `pendingBirth mismatch for age ${S.age} (${S.gender})`);
        }
      }
    }

    const acts = SIM.getTurnActions(S).filter((a) => a.can && !a.isModalAction);
    assert(acts.length >= 1, `No available actions at ${S.stage} age ${S.age} (${seed})`);
    S.picks = [];
    for (let i = 0; i < S.apMax; i++) {
      let pick;
      if (playstyle === 'chaotic') {
        const pool = acts.filter((a) => !(a.once && S.picks.includes(a.id)));
        pick = pool[Math.floor(DATA.hashStr(seed + '|act|' + guard + '|' + i) * pool.length)];
      } else if (playstyle === 'broke') {
        pick = acts.find((a) => a.id === 'act_rest' || a.costText.includes('无支出')) || acts[0];
      } else {
        pick = acts.find((a) => {
          if (a.once && S.picks.includes(a.id)) return false;
          if (S.health < 45 && a.id === 'act_rest') return true;
          return a.id !== 'act_rest';
        }) || acts.find((a) => a.id === 'act_rest') || acts[0];
      }
      if (pick) S.picks.push(pick.id);
    }

    prevAge = S.age;
    prevAdYear = S.adYear;
    SIM.commitTurn(S);
  }

  assert(S.stage === 'death', `Life did not terminate within 90 turns (${seed}, age=${S.age})`);
  assert(S.rice <= 24, `Runaway rice hoarding ${S.rice} (${seed})`);
  assert(S.debt <= 14, `Runaway debt spiral ${S.debt} (${seed})`);
  return S;
}

// ═══ Gate 1: 全枚举 280 组合矩阵（5家世 × 男女 × 7路线 × 婚/独 × 1岁/16岁） ═══
const origins = DATA.ORIGINS.map((o) => o.id);
let matrixRuns = 0;
let totalEvents = 0;
let totalChronicles = 0;
let totalAge = 0;
let marriedFemaleLives = 0;

for (const originId of origins) {
  for (const gender of ['男', '女']) {
    const routes = DATA.getRoutesForGender(gender).map((r) => r.id);
    for (const routeId of routes) {
      for (const wantMarry of [true, false]) {
        for (const startMode of ['childhood', 'establishment']) {
          matrixRuns += 1;
          const S = playLife({
            originId,
            gender,
            routeId,
            startMode,
            wantMarry,
            playstyle: 'normal',
            seed: `matrix-${originId}-${gender}-${routeId}-${wantMarry ? 'm' : 's'}-${startMode}`
          });
          totalEvents += S.seenEvents.length;
          totalChronicles += S.chronicle.length;
          totalAge += S.age;
          if (gender === '女' && S.spouse) marriedFemaleLives += 1;
        }
      }
    }
  }
}

assert(matrixRuns === 280, `Expected 280 matrix runs, got ${matrixRuns}`);
assert(marriedFemaleLives >= 40, `Expected married female coverage >=40, got ${marriedFemaleLives}`);

// ═══ Gate 2: 极端与混沌压力测试（+70 局：零钱破产、混沌乱点、晚婚、早逝） ═══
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
    seed: 'stress-broke-' + i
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
    seed: 'stress-chaotic-' + i
  });
  stressRuns += 1;
}

// ═══ Gate 3: 逐个审计全部 25 个事件：零钱绝不卡死 + 女线零性别穿帮 ═══
{
  const broke = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'broke-ev' });
  broke.silver = 0; broke.copper = 0; broke.rice = 0; broke.health = 10; broke.age = 35;
  broke.spouse = Object.assign({ affection: 50, marriedAge: 20, alive: true }, DATA.SPOUSE_CANDIDATES.male_seeking_wife[0]);
  broke.children = [{ name: '阿顺', sex: '男', bornAge: 22, aspiration: '蒙童', adopted: false }];
  for (const ev of EVENTS.EVENTS) {
    assert(ev.choices(broke).some((c) => c.can(broke)), `Broke soft-lock in event ${ev.id}`);
  }

  const fem = STATE.createInitialState({ originId: 'scholar', gender: '女', startMode: 'establishment', seed: 'fem-ev' });
  fem.silver = 5; fem.copper = 2000; fem.rice = 5; fem.age = 35;
  fem.spouse = Object.assign({ affection: 70, marriedAge: 22, alive: true }, DATA.SPOUSE_CANDIDATES.female_seeking_husband[0]);
  fem.children = [{ name: '兰儿', sex: '女', bornAge: 24, aspiration: '蒙童', adopted: false }];
  for (const ev of EVENTS.EVENTS) {
    const txt = ev.title(fem) + ' ' + ev.scene(fem) + ' ' + ev.choices(fem).map((c) => c.label + ' ' + c.effectText).join(' ');
    assert(!/岳家|小舅子|妻室|产妇/.test(txt), `Female wording leak in ${ev.id}`);
  }
}

// ═══ Gate 4: 全部 25 个事件均在真实游玩中可达（0 死事件） ═══
const neverHit = Object.keys(eventHitCounts).filter((k) => eventHitCounts[k] === 0);
assert(neverHit.length === 0, `Unreachable dead events: ${neverHit.join(', ')}`);

// ═══ Gate 5: 新婚不秒生娃 + 夫妻情分互动 + 50岁晚婚不触发高龄怀胎 ═══
{
  const S = STATE.createInitialState({ originId: 'landowner', gender: '男', startMode: 'establishment', seed: 'qa-marriage' });
  SIM.chooseRoute(S, 'farming');
  S.age = 22; S.copper = 2000;
  const cands = SIM.getMatchmakingCandidates(S);
  assert(cands.length === 3, 'Must offer 3 matchmaking candidates');
  let married = false;
  for (let k = 0; k < 5 && !married; k++) {
    S.flags.matchAttemptTurn = -1;
    married = !!SIM.marryCandidate(S, cands[0].id).married;
  }
  assert(married && S.children.length === 0 && S.pendingBirth === true, 'Newlywed must start 0 children with pendingBirth');
  // 同程再试议亲必须拦截
  const secondTry = SIM.marryCandidate(S, cands[1].id);
  assert(!secondTry.ok, 'Cannot propose again once married');
  const affBefore = S.spouse.affection;
  S.picks = ['act_spouse_bond', 'act_spouse_gift'];
  SIM.commitTurn(S);
  assert(S.spouse.affection > affBefore + 15, 'Spouse bond + gift must boost affection');
  assert(S.activeEvent && S.activeEvent.id === 'evt_newlywed_childbirth', 'Expected delayed childbirth event');
  SIM.resolveActiveEvent(S, 0);
  SIM.dismissEventResult(S);
  assert(S.pendingBirth === false, 'pendingBirth must clear');

  // 50 岁女性晚婚绝不触发怀胎临盆
  const lateFem = STATE.createInitialState({ originId: 'landowner', gender: '女', startMode: 'establishment', seed: 'qa-late-fem' });
  SIM.chooseRoute(lateFem, 'venture');
  lateFem.age = 50; lateFem.copper = 2000;
  const fc = SIM.getMatchmakingCandidates(lateFem)[0];
  let lm = false;
  for (let k = 0; k < 6 && !lm; k++) {
    lateFem.flags.matchAttemptTurn = -1;
    lm = !!SIM.marryCandidate(lateFem, fc.id).married;
  }
  assert(lm && lateFem.pendingBirth === false, '50yo woman marrying must NOT set pendingBirth=true');
  const birthEv = EVENTS.EVENTS.find((e) => e.id === 'evt_newlywed_childbirth');
  lateFem.pendingBirth = true; lateFem.age = 51;
  assert(birthEv.cond(lateFem) === false, '51yo woman must NEVER pass evt_newlywed_childbirth cond');
}

// ═══ Gate 6: 女初代 → 第 2 代称「先母」+ 3 代连绵家史年代顺延 + 早逝不崩溃 ═══
{
  const f1 = playLife({ originId: 'landowner', gender: '女', routeId: 'literati_lady', startMode: 'establishment', wantMarry: true, playstyle: 'normal', seed: 'qa-fgen1' });
  f1.children = [{ name: '慧娘', sex: '女', bornAge: 28, aspiration: '诗画', adopted: false }];
  const f2 = SIM.startNextGeneration(f1, { childIndex: 0, startMode: 'establishment' });
  assert(f2.cast.mother.role === '先母（上一代）' && f2.cast.mother.alive === false, 'Gen-2 of female Gen-1 must label mother as 先母（上一代） and deceased at 16');
  assert(!f2.cast.father.role.includes('先父（上一代）'), 'Gen-2 of female Gen-1 must NOT mislabel Gen-1 as 先父');
  assert(f2.cast.brother === null, 'Single child Gen-2 must have no phantom brother');

  // 3 代家史连跑
  let cur = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'qa-3gen' });
  for (let gen = 1; gen <= 3; gen++) {
    let g = 0;
    while (cur.stage !== 'death' && g < 90) {
      g += 1;
      if (cur.stage === 'choose_route') { SIM.chooseRoute(cur, 'farming'); continue; }
      if (cur.activeEvent) {
        const ch = cur.activeEvent.choices.find((c) => c.can);
        SIM.resolveActiveEvent(cur, ch.index);
        SIM.dismissEventResult(cur);
      }
      const acts = SIM.getTurnActions(cur).filter((a) => a.can && !a.isModalAction);
      cur.picks = acts.slice(0, cur.apMax).map((a) => a.id);
      SIM.commitTurn(cur);
    }
    if (gen < 3) {
      const prevAd = cur.adYear;
      cur = SIM.startNextGeneration(cur, { childIndex: 0, startMode: 'establishment' });
      assert(cur.adYear >= prevAd, `3-gen year regressed at gen ${gen + 1}`);
    }
  }
  assert(cur.lineageHistory.length === 3, '3-gen lineage must contain 3 generations');
  assert(!DATA.formatMingYear(cur.adYear).includes('明季'), `Post-1644 era should use accurate reign name, got ${DATA.formatMingYear(cur.adYear)}`);

  // 早逝（22岁体魄归零）依然平滑结算并可传承第 2 代
  const early = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'establishment', seed: 'qa-early' });
  SIM.chooseRoute(early, 'military');
  early.age = 22; early.health = 0;
  SIM.commitTurn(early);
  assert(early.stage === 'death' && early.deathSummary, 'Early health=0 death must terminate cleanly');
  const earlyG2 = SIM.startNextGeneration(early, { childIndex: 0, startMode: 'establishment' });
  assert(earlyG2.generation === 2 && earlyG2.adYear >= early.adYear, 'Early death must cleanly transition to Gen 2');
}

// ═══ Gate 7: 高上限全真九旬羽化 + 防双扣白嫖 + 8 路线 SVG 画卷 ═══
{
  const Sdao = STATE.createInitialState({ originId: 'military', gender: '男', startMode: 'establishment', seed: 'qa-dao' });
  SIM.chooseRoute(Sdao, 'daoist');
  Sdao.picks = ['act_dao_quanzhen'];
  SIM.commitTurn(Sdao);
  for (let t = 0; t < 35 && Sdao.stage !== 'death'; t++) {
    if (Sdao.activeEvent) {
      const ch = Sdao.activeEvent.choices.find((c) => c.can);
      SIM.resolveActiveEvent(Sdao, ch.index);
      SIM.dismissEventResult(Sdao);
    }
    Sdao.picks = Sdao.apMax >= 2 ? ['act_dao_meditate', 'act_dao_ritual'] : ['act_dao_meditate'];
    SIM.commitTurn(Sdao);
  }
  assert(Sdao.stage === 'death' && Sdao.age >= 82 && Sdao.deathSummary.isImmortal, 'Daoist must achieve 82+ immortal legend');

  const Sexp = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'childhood', seed: 'qa-exploit' });
  Sexp.age = 6; Sexp.silver = 0; Sexp.copper = 150;
  const litBefore = Sexp.skills.literacy;
  Sexp.picks = ['ch_study', 'ch_study'];
  SIM.commitTurn(Sexp);
  assert(Sexp.copper >= 0 && Sexp.skills.literacy === litBefore + 2, 'Double paid pick must not grant free second gain');

  ['farming', 'craft', 'merchant', 'scholar', 'literati_lady', 'venture', 'daoist', 'military'].forEach((r) => {
    const s = STATE.createInitialState({ originId: 'tenant', gender: r === 'literati_lady' ? '女' : '男', startMode: 'establishment', seed: 'svg-' + r });
    SIM.chooseRoute(s, r);
    const svg = ART.renderSceneSvg(s);
    assert(svg.startsWith('<svg') && svg.includes('</svg>'), `Invalid SVG for ${r}`);
  });
}

console.log(JSON.stringify({
  ok: true,
  version: 'v1.0.1-hardened',
  totalSimulatedLives: matrixRuns + stressRuns,
  exhaustiveMatrixCombos: matrixRuns,
  adversarialStressLives: stressRuns,
  marriedFemaleLivesCovered: marriedFemaleLives,
  all25EventsReachable: neverHit.length === 0,
  avgDeathAge: +(totalAge / matrixRuns).toFixed(1),
  avgUniqueEventsPerLife: +(totalEvents / matrixRuns).toFixed(1),
  avgChronicleEntriesPerLife: +(totalChronicles / matrixRuns).toFixed(1),
  gatesPassed: [
    '280-combo exhaustive matrix (5 origins x 2 genders x 7 routes x 2 marriage x 2 start modes)',
    '70 chaotic & broke-state stress lives',
    'all 25 events guaranteed broke-state clickable (0 softlocks)',
    'all 25 events reachable & female wording hygiene verified',
    'strict child/adopted/grandchild/biological-pregnancy timeline bounds',
    'female Gen-1 -> Gen-2 先母 + 3-gen chronological eras + early-death closure',
    'Daoist 82+ immortal legend + double-spend guard + 8-route ink SVG'
  ]
}, null, 2));
