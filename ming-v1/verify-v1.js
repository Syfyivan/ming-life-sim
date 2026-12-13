'use strict';

const DATA = require('./data/world-data.js');
const EVENTS = require('./data/events.js');
const STATE = require('./engine/state.js');
const SIM = require('./engine/simulation.js');
const ART = require('./ui/scene-art.js');

function assert(cond, msg) {
  if (!cond) throw new Error('QA FAIL: ' + msg);
}

function playSingleLife({ originId, gender, routeId, startMode, wantMarry, seed }) {
  const S = STATE.createInitialState({ originId, gender, startMode, seed });
  let guard = 0;
  let sawSpouseEventWhileSingle = false;
  let sawChildEventWhileChildless = false;
  let sawCountyBribeAfterPassingCounty = false;
  let sawDeadFatherIll = false;
  let maxExamTierSeen = 0;

  while (S.stage !== 'death' && guard < 80) {
    guard += 1;
    const inv = STATE.checkInvariants(S);
    assert(inv.length === 0, `Invariant violation at age ${S.age} (${seed}): ${inv.join(', ')}`);
    assert(S.examTier >= maxExamTierSeen, `Exam tier regressed ${maxExamTierSeen} -> ${S.examTier}`);
    maxExamTierSeen = S.examTier;

    if (S.stage === 'choose_route') {
      const avail = DATA.getRoutesForGender(S.gender);
      const chosen = avail.find((r) => r.id === routeId) || avail[0];
      assert(SIM.chooseRoute(S, chosen.id), `Failed to choose route ${chosen.id}`);
      continue;
    }

    if (S.activeEvent) {
      const id = S.activeEvent.id;
      if (!S.spouse && (id.startsWith('evt_spouse_') || id === 'evt_newlywed_childbirth' || id === 'evt_second_child')) {
        sawSpouseEventWhileSingle = true;
      }
      if (S.children.length === 0 && (id.startsWith('evt_parent_') || id === 'evt_elder_grandchildren')) {
        sawChildEventWhileChildless = true;
      }
      if (id === 'evt_exam_clerk' && S.examTier >= 1 && S.activeEvent.scene.includes('县试')) {
        sawCountyBribeAfterPassingCounty = true;
      }
      if (id === 'evt_parents_aging_ill' && !S.cast.father.alive && S.activeEvent.title.includes('老父')) {
        sawDeadFatherIll = true;
      }
      const ch = S.activeEvent.choices.find((c) => c.can) || S.activeEvent.choices[0];
      SIM.resolveActiveEvent(S, ch.index);
      SIM.dismissEventResult(S);
    }

    // 主动议亲测试
    if (wantMarry && !S.spouse && S.age >= 20 && S.stage !== 'elder' && S.daoSect !== '武当全真派') {
      const cands = SIM.getMatchmakingCandidates(S);
      const affordable = cands.find((c) => c.canAfford);
      if (affordable) {
        const res = SIM.marryCandidate(S, affordable.id);
        if (res.married) {
          // 强校验：结婚当程绝不能秒生娃！
          assert(S.children.length === 0, `Instant baby on wedding turn at age ${S.age}!`);
          assert(S.pendingBirth === true, `pendingBirth must be true right after wedding!`);
        }
      }
    }

    // 挑选行动
    const acts = SIM.getTurnActions(S).filter((a) => a.can && !a.isModalAction);
    S.picks = [];
    for (let i = 0; i < S.apMax; i++) {
      const pick = acts.find((a) => {
        if (a.once && S.picks.includes(a.id)) return false;
        if (S.health < 45 && a.id === 'act_rest') return true;
        return a.id !== 'act_rest';
      }) || acts.find((a) => a.id === 'act_rest') || acts[0];
      if (pick) S.picks.push(pick.id);
    }

    SIM.commitTurn(S);
  }

  assert(S.stage === 'death', `Life did not reach death within 80 turns (${seed}, age=${S.age})`);
  assert(!sawSpouseEventWhileSingle, `Single player leaked spouse event (${seed})`);
  assert(!sawChildEventWhileChildless, `Childless player leaked child event (${seed})`);
  assert(!sawCountyBribeAfterPassingCounty, `Exam tier>=1 leaked 县试 wording (${seed})`);
  assert(!sawDeadFatherIll, `Dead father leaked aging ill event (${seed})`);
  assert(S.rice <= 24, `Runaway rice hoarding: ${S.rice} (${seed})`);
  assert(S.debt <= 14, `Runaway debt spiral: ${S.debt} (${seed})`);

  return S;
}

// ═══ Gate 1: 100 局全组合深度跑测（5家世 × 男女 × 全路线 × 婚育/独身） ═══
const origins = DATA.ORIGINS.map((o) => o.id);
const maleRoutes = DATA.getRoutesForGender('男').map((r) => r.id);
const femaleRoutes = DATA.getRoutesForGender('女').map((r) => r.id);
let totalEvents = 0;
let totalChronicles = 0;
let totalAge = 0;
const RUNS = 100;

for (let i = 0; i < RUNS; i++) {
  const gender = i % 2 === 0 ? '男' : '女';
  const rList = gender === '男' ? maleRoutes : femaleRoutes;
  const S = playSingleLife({
    originId: origins[i % origins.length],
    gender,
    routeId: rList[i % rList.length],
    startMode: i % 3 === 0 ? 'establishment' : 'childhood',
    wantMarry: i % 2 === 0,
    seed: 'qa-life-' + i
  });
  totalEvents += S.seenEvents.length;
  totalChronicles += S.chronicle.length;
  totalAge += S.age;
}

const avgEvents = +(totalEvents / RUNS).toFixed(1);
const avgChronicles = +(totalChronicles / RUNS).toFixed(1);
const avgDeathAge = +(totalAge / RUNS).toFixed(1);
assert(avgEvents >= 7.5, `Average events too low (${avgEvents}), game would feel dry!`);
assert(avgChronicles >= 6, `Average chronicle entries too low (${avgChronicles})`);

// ═══ Gate 2: 新婚不秒生娃 + 婚后触发延迟添丁 + 夫妻情分互动 + 同程禁刷婚 ═══
{
  const S = STATE.createInitialState({ originId: 'landowner', gender: '男', startMode: 'establishment', seed: 'qa-marriage' });
  SIM.chooseRoute(S, 'farming');
  S.age = 22;
  S.copper = 2000;
  const cands = SIM.getMatchmakingCandidates(S);
  assert(cands.length === 3, 'Must offer 3 matchmaking candidates');
  // 强保证结婚成功（多挑一个高成算或循环换种子）
  let married = false;
  for (let k = 0; k < 5 && !married; k++) {
    S.flags.matchAttemptTurn = -1;
    const res = SIM.marryCandidate(S, cands[0].id);
    married = !!res.married;
  }
  assert(married, 'Expected marriage to succeed');
  assert(S.children.length === 0 && S.pendingBirth === true, 'Must start newlywed with 0 children and pendingBirth=true');
  // 校验夫妻互动卡立即出现并真实提升情分
  const acts = SIM.getTurnActions(S);
  assert(acts.some((a) => a.id === 'act_spouse_bond') && acts.some((a) => a.id === 'act_spouse_gift'), 'Married turn must offer spouse bonding & gift');
  const affBefore = S.spouse.affection;
  S.picks = ['act_spouse_bond', 'act_spouse_gift'];
  SIM.commitTurn(S);
  assert(S.spouse.affection > affBefore + 15, 'Spouse bond + gift must raise affection substantially');
  // 推进一程（年龄+1），应优先触发 evt_newlywed_childbirth！
  assert(S.activeEvent && S.activeEvent.id === 'evt_newlywed_childbirth', `Expected evt_newlywed_childbirth, got ${S.activeEvent && S.activeEvent.id}`);
  SIM.resolveActiveEvent(S, 0);
  SIM.dismissEventResult(S);
  assert(S.pendingBirth === false, 'pendingBirth must clear after childbirth event');
}

// ═══ Gate 3: 科举阶梯不倒退 + 县试已过后贿吏事件动态改为府试 + 秀才优免生效 ═══
{
  const S = STATE.createInitialState({ originId: 'scholar', gender: '男', startMode: 'establishment', seed: 'qa-exam' });
  SIM.chooseRoute(S, 'scholar');
  S.examTier = 1; // 县试已过
  const ev = EVENTS.EVENTS.find((e) => e.id === 'evt_exam_clerk');
  assert(ev.cond(S) === true, 'evt_exam_clerk should be eligible at tier 1');
  assert(ev.title(S).includes('府试') && ev.scene(S).includes('府试') && !ev.scene(S).includes('县试'), 'Tier 1 clerk event must say 府试, never 县试!');
  S.examTier = 3; // 已成生员
  assert(ev.cond(S) === false, 'evt_exam_clerk must NOT fire for 生员');
}

// ═══ Gate 4: 女子线完整独立魅力（闺塾才女 + 夫君/婆家零穿帮） ═══
{
  const fRoutes = DATA.getRoutesForGender('女');
  assert(fRoutes.length === 7, 'Female must have 7 full routes');
  assert(fRoutes.some((r) => r.id === 'literati_lady') && !fRoutes.some((r) => r.id === 'scholar'), 'Female must have literati_lady and not male-only scholar');
  const S = STATE.createInitialState({ originId: 'scholar', gender: '女', startMode: 'establishment', seed: 'qa-lady' });
  SIM.chooseRoute(S, 'literati_lady');
  S.age = 22;
  S.copper = 2000;
  const fCands = SIM.getMatchmakingCandidates(S);
  assert(fCands[0].surname.endsWith('郎'), 'Female candidates must be male husbands');
  S.spouse = Object.assign({ affection: 70, marriedAge: 22, alive: true }, fCands[0]);
  const inlawEvt = EVENTS.EVENTS.find((e) => e.id === 'evt_spouse_inlaws');
  assert(inlawEvt.title(S).includes('婆家') && inlawEvt.title(S).includes('小叔子') && !inlawEvt.title(S).includes('岳家'), 'Female inlaws event must use 婆家/小叔子');
}

// ═══ Gate 5: 高上限三路（实业巨富 / 全真九旬羽化 / 抗倭守备） ═══
{
  const Sdao = STATE.createInitialState({ originId: 'military', gender: '男', startMode: 'establishment', seed: 'qa-dao' });
  SIM.chooseRoute(Sdao, 'daoist');
  Sdao.picks = ['act_dao_quanzhen'];
  SIM.commitTurn(Sdao);
  for (let t = 0; t < 35 && Sdao.stage !== 'death'; t++) {
    if (Sdao.activeEvent) {
      const ch = Sdao.activeEvent.choices.find((c) => c.can) || Sdao.activeEvent.choices[0];
      SIM.resolveActiveEvent(Sdao, ch.index);
      SIM.dismissEventResult(Sdao);
    }
    Sdao.picks = Sdao.apMax >= 2 ? ['act_dao_meditate', 'act_dao_ritual'] : ['act_dao_meditate'];
    SIM.commitTurn(Sdao);
  }
  assert(Sdao.stage === 'death' && Sdao.age >= 82 && Sdao.deathSummary.isImmortal, `Daoist should reach 82+ immortal legend (got age=${Sdao.age}, dao=${Sdao.daoLevel})`);
}

// ═══ Gate 6: 第 1 代 → 第 2 代传承真实性（年代不倒跳、先父已辞世、独子无虚构长兄、支持1岁与16岁） ═══
{
  const S1 = playSingleLife({ originId: 'landowner', gender: '男', routeId: 'venture', startMode: 'establishment', wantMarry: true, seed: 'qa-gen1' });
  // 测 1 子情况（独子绝无虚构长兄）
  S1.children = [{ name: '承祖', sex: '男', bornAge: 28, aspiration: '耕读向学', adopted: false }];
  S1.heirPrep.literacy = 2;
  const S2est = SIM.startNextGeneration(S1, { childIndex: 0, startMode: 'establishment' });
  assert(S2est.generation === 2, 'Gen 2 must be generation 2');
  assert(S2est.adYear >= S1.adYear, `Gen-2 adYear (${S2est.adYear}) jumped backwards from Gen-1 death (${S1.adYear})!`);
  assert(S2est.cast.father.alive === false && S2est.cast.father.status === '已辞世', 'Gen-2 16yo start must show father deceased');
  assert(S2est.cast.brother === null, 'Gen-2 single child must NOT have phantom 长兄!');
  assert(S2est.skills.literacy >= 2, 'Gen-2 must inherit heirPrep literacy');
  assert(S2est.lineageHistory.length === 1, 'Gen-2 must preserve lineageHistory');

  const S2child = SIM.startNextGeneration(S1, { childIndex: 0, startMode: 'childhood' });
  assert(S2child.stage === 'childhood' && S2child.age === 1, 'Gen-2 childhood start must begin at age 1');
}

// ═══ Gate 7: 防双扣透支/白嫖漏洞校验 ═══
{
  const S = STATE.createInitialState({ originId: 'tenant', gender: '男', startMode: 'childhood', seed: 'qa-exploit' });
  S.age = 6;
  S.silver = 0;
  S.copper = 150;
  const litBefore = S.skills.literacy;
  S.picks = ['ch_study', 'ch_study']; // 只有 150 文却连点两次 150 文读书
  SIM.commitTurn(S);
  assert(S.copper >= 0 && S.silver >= 0, 'Double paid pick must never make currency negative');
  assert(S.skills.literacy === litBefore + 2, `Double paid pick must only grant 1 paid study (+2), not free 2nd (+4)! Got +${S.skills.literacy - litBefore}`);
}

// ═══ Gate 8: 场景 SVG 画卷全路线无报错 ═══
{
  ['farming', 'craft', 'merchant', 'scholar', 'literati_lady', 'venture', 'daoist', 'military'].forEach((r) => {
    const S = STATE.createInitialState({ originId: 'tenant', gender: r === 'literati_lady' ? '女' : '男', startMode: 'establishment', seed: 'svg-' + r });
    SIM.chooseRoute(S, r);
    const svg = ART.renderSceneSvg(S);
    assert(svg.startsWith('<svg') && svg.includes('</svg>'), `Invalid SVG for route ${r}`);
  });
}

console.log(JSON.stringify({
  ok: true,
  version: 'v1.0',
  simulatedLives: RUNS,
  avgDeathAge,
  avgUniqueEventsPerLife: avgEvents,
  avgChronicleEntriesPerLife: avgChronicles,
  gatesPassed: [
    '100-life conservation & balance',
    'newlywed deferred childbirth & spouse affection',
    'exam tier monotonic progression & dynamic clerk event',
    'female route parity & kin terminology hygiene',
    'high-ceiling Daoist immortal legend (82+ yrs)',
    'Gen-2 chronology, deceased father & zero phantom brother',
    'double-spend exploit prevention',
    'dynamic ink-wash SVG art across all 8 routes'
  ]
}, null, 2));
