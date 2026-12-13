(function (root) {
  'use strict';

  // ═══════════════════════════════════════════════════════════════
  //  《明·江南一生》像素版首个垂直切片 —— 纯净无头仿真核（Contract §5）
  //  范围：江南民籍次子 16 岁佃田首年（春耕 → 夏管 → 秋收 → 冬闲 → 新年处境）
  //        支持普通入口（从出生幼年简章推进至16岁）与「十六岁快速试玩」
  //  红线：
  //    1. 走动、看田、问价、取消预选均不推进时间、不改动任何真实账目
  //    2. 严守白银/铜钱/存米/田亩/未清租额守恒，零成功分/道德分/排名
  //    3. 未成交问价、未确认还工绝不计入现钱或已结事项
  //    4. 仅在季末确认时落账并自动保存；重复确认或读档严禁重复入账
  // ═══════════════════════════════════════════════════════════════

  var SAVE_KEY = 'ming_pixel_slice_v1';
  var CORRUPT_KEY = 'ming_pixel_slice_v1_corrupt_backup';
  var SCHEMA_VERSION = 1;

  var SEASONS = [
    { id: 'spring', index: 0, name: '春耕', label: '春耕 · 插秧窗口', tip: '在水田查看插秧期限：自家插秧、请短工助插，或腾手顾家/接零活。完成插秧才开启生长期。' },
    { id: 'summer', index: 1, name: '夏管', label: '夏管 · 看水除草', tip: '查看秧苗长势、水情与身体，决定看水除草、换工、照料或歇息；满格长势会提示边际收益。' },
    { id: 'autumn', index: 2, name: '秋收', label: '秋收 · 抢收定租', tip: '查看收割窗口与已有人手，决定自行收割或雇短工；按租约看清实收归己与待交租额。' },
    { id: 'winter', index: 3, name: '冬闲', label: '冬闲 · 问价交租结年账', tip: '在家对照口粮与租额，到村口问价后自主决定留米交租、实际卖米、照料、歇息或接零活。' }
  ];

  var CHILDHOOD_STEPS = [
    {
      age: 3, stage: '襁褓', title: '幼年简章（一）· 襁褓与疫病（3岁）',
      scene: '你降生在江南一户民籍佃农家，排行次子，家有四亩佃田与三石口粮。秋冬风寒渐紧，母亲要抉择怎么照料你。',
      choices: [
        { id: 'cb_fine', name: '母亲停农精养', desc: '家里少半季劳力（现钱-80文），换你身子底子厚实（体魄+8）。', apply: function (s) { s.copper = Math.max(0, s.copper - 80); s.body = clamp(s.body + 8, 20, 100); s.family = clamp(s.family + 2, 0, 100); } },
        { id: 'cb_normal', name: '寻常粗养·母亲照常下田', desc: '省下家用（铜钱+40文），身子凭常理生长（体魄+2）。', apply: function (s) { s.copper += 40; s.body = clamp(s.body + 2, 20, 100); } }
      ]
    },
    {
      age: 9, stage: '蒙童', title: '幼年简章（二）· 蒙童启蒙（9岁）',
      scene: '九岁上，村口私塾传来诵书声，田头也缺放牛打草的帮手。家里权衡现钱与人手。',
      choices: [
        { id: 'cb_study', name: '交束脩入村塾认字', desc: '铜钱-150文，识得《三百千》与账单（问价与核租更明明白白）。', apply: function (s) { if (s.copper >= 150) { s.copper -= 150; s.literate = true; } else { s.body = clamp(s.body + 2, 20, 100); } } },
        { id: 'cb_farm', name: '随父放牛下田学农事', desc: '不花束脩，提前摸熟圩田水口（农事底子+1、体魄+4）。', apply: function (s) { s.farmSkill += 1; s.body = clamp(s.body + 4, 20, 100); } }
      ]
    },
    {
      age: 14, stage: '半大', title: '幼年简章（三）· 半大打底子（14岁）',
      scene: '转眼十四岁已能顶半个劳力。明年就要成丁接手四亩佃田一季，眼下最后攒一笔底子。',
      choices: [
        { id: 'cb_work', name: '跟父兄熟习插秧车水', desc: '农事底子+1、体魄+3，来年春耕夏管更稳。', apply: function (s) { s.farmSkill += 1; s.body = clamp(s.body + 3, 20, 100); } },
        { id: 'cb_cash', name: '农闲给镇上做短工贴家', desc: '铜钱+120文、体魄-2，多带一笔活钱进十六岁。', apply: function (s) { s.copper += 120; s.body = clamp(s.body - 2, 20, 100); } }
      ]
    }
  ];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function hashRoll(seed, step) {
    var str = String(seed || 'ming-pixel') + '|' + String(step || 0);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return (h >>> 0) / 4294967296;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createInitialState(opts) {
    opts = opts || {};
    var quick16 = opts.mode === 'quick16';
    var seed = opts.seed || 'jiangnan-pixel-1566';
    var state = {
      version: SCHEMA_VERSION,
      seed: seed,
      rngStep: 0,
      mode: quick16 ? 'quick16' : 'birth',
      stage: quick16 ? 'season' : 'childhood', // 'childhood' | 'season' | 'year_end'
      childStepIndex: 0,
      age: quick16 ? 16 : 3,
      seasonIndex: 0, // 0 spring, 1 summer, 2 autumn, 3 winter
      settledSeasonFlags: [false, false, false, false],
      founding: {
        id: 'jiangnan_farmer_second_son',
        label: '江南民籍次子 · 佃农之家',
        registry: '民籍'
      },
      route: '留乡佃田（首年垂直切片）',
      location: 'home', // 'home' | 'field' | 'village'
      // 真实账目（严格守恒，非负）
      silver: opts.silver != null ? opts.silver : 1,
      copper: opts.copper != null ? opts.copper : 600,
      rice: opts.rice != null ? opts.rice : 2,
      landMu: 4,
      rentDueRice: 3,      // 租约规定秋后待交租额（石）
      rentPaidRice: 0,     // 本年已实交租额（石）
      unpaidRentDebtRice: 0, // 冬闲结账仍未清的租债（石）
      debtSilver: 0,
      body: opts.body != null ? opts.body : 66,
      family: opts.family != null ? opts.family : 62,
      literate: !!opts.literate,
      farmSkill: opts.farmSkill || 0,
      // 田况（真实状态机，春影响夏，夏影响秋）
      field: {
        planted: false,
        delayed: false,
        growth: 0,        // 0..3（3 为生长上限）
        harvested: false,
        harvestYield: 0,
        harvestNote: '尚未插秧'
      },
      // 人手与未确认往来（绝不冒充已确认资源）
      cast: {
        fatherAvailable: true,
        brotherAvailable: true,
        motherNote: '在家操持锅火与纺绩，可留粮照应',
        exchangeLaborPending: false, // 换工还工待定（尚未确认）
        lastQuoteAsked: false,       // 村口只问价，未成交
        ricePriceCopper: 640,        // 当前市价（文/石，问价可见）
        hireWageCopper: 180          // 雇短工工钱（文/季）
      },
      // 本季预选安排（确认前可自由改/撤销，绝不提前改账或推进时间）
      draftPlan: {
        mainAction: null,
        winterRentRice: 0,
        winterSellRice: 0,
        winterSideAction: null
      },
      // 已结算记录（用于验收复核）
      history: [],
      ledger: [],
      lastSeasonSummary: null
    };
    pushLedger(state, quick16 ? '十六岁快速试玩开账' : '出生起账',
      '白银' + state.silver + '两 · 铜钱' + state.copper + '文 · 存米' + state.rice + '石 · 佃田' + state.landMu + '亩（约租' + state.rentDueRice + '石）');
    return state;
  }

  function pushLedger(state, title, detail) {
    state.ledger.push({
      seq: state.ledger.length + 1,
      season: state.stage === 'childhood' ? ('幼年·' + state.age + '岁') : (state.stage === 'year_end' ? '新年期初' : SEASONS[state.seasonIndex].name),
      title: title,
      detail: detail,
      snap: {
        silver: state.silver,
        copper: state.copper,
        rice: state.rice,
        rentRemaining: Math.max(0, state.rentDueRice - state.rentPaidRice),
        debtSilver: state.debtSilver,
        unpaidRentDebtRice: state.unpaidRentDebtRice,
        body: state.body
      }
    });
  }

  function validateState(state) {
    var errors = [];
    if (!state || typeof state !== 'object') return ['状态为空'];
    if (state.version !== SCHEMA_VERSION) errors.push('存档版本不匹配');
    ['silver', 'copper', 'rice', 'landMu', 'rentPaidRice', 'debtSilver', 'unpaidRentDebtRice'].forEach(function (k) {
      if (typeof state[k] !== 'number' || !isFinite(state[k]) || state[k] < 0) errors.push(k + ' 为负或非法');
    });
    if (typeof state.body !== 'number' || state.body < 0 || state.body > 100) errors.push('体魄越界');
    if (typeof state.seasonIndex !== 'number' || state.seasonIndex < 0 || state.seasonIndex > 3) errors.push('季节索引非法');
    return errors;
  }

  // ── 幼年简章推进（普通入口）────────────────────────────────
  function getCurrentChildStep(state) {
    if (state.stage !== 'childhood') return null;
    return CHILDHOOD_STEPS[state.childStepIndex] || null;
  }

  function chooseChildhoodStep(state, choiceId) {
    if (state.stage !== 'childhood') return { ok: false, reason: '当前不在幼年简章' };
    var step = CHILDHOOD_STEPS[state.childStepIndex];
    if (!step) return { ok: false, reason: '幼年简章已结束' };
    var choice = step.choices.filter(function (c) { return c.id === choiceId; })[0];
    if (!choice) return { ok: false, reason: '未知选项' };
    choice.apply(state);
    pushLedger(state, step.stage + '：' + choice.name, choice.desc);
    state.childStepIndex += 1;
    if (state.childStepIndex >= CHILDHOOD_STEPS.length) {
      state.stage = 'season';
      state.age = 16;
      state.seasonIndex = 0;
      state.location = 'home';
      pushLedger(state, '十六岁成丁接田', '进入江南民籍次子佃田首年：春耕插秧窗口已开，可在家中、水田、村口自由走动查看并定夺本季安排。');
    } else {
      state.age = CHILDHOOD_STEPS[state.childStepIndex].age;
    }
    return { ok: true, state: state };
  }

  // ── 自由走动与问价（绝不推进时间、绝不扣钱/改米）────────────────
  function moveToLocation(state, loc) {
    if (['home', 'field', 'village'].indexOf(loc) < 0) return { ok: false, reason: '未知地点' };
    state.location = loc;
    return { ok: true, location: loc };
  }

  function askVillageQuote(state) {
    // 只问价：展示当下能拿到什么、要付什么、对方还没确认什么；绝不扣米也不进铜钱！
    state.cast.lastQuoteAsked = true;
    return {
      ok: true,
      ricePriceCopper: state.cast.ricePriceCopper,
      hireWageCopper: state.cast.hireWageCopper,
      pendingNote: '【仅问价·尚未成交】粮贩口头报价 ' + state.cast.ricePriceCopper + ' 文/石，雇短工 ' + state.cast.hireWageCopper + ' 文/季。不确认实际卖出前，存米与铜钱一文不变。',
      exchangeNote: state.cast.exchangeLaborPending
        ? '邻佃换工账上仍有一笔“待还工（尚未确认日期）”。'
        : '村口老邻愿在夏管或秋收换工，但对方尚未立契定死哪天来还工。'
    };
  }

  // ── 按当前季节与地点列出可预选的方案 ────────────────────────
  function getSeasonOptions(state) {
    if (state.stage !== 'season') return [];
    var sIdx = state.seasonIndex;
    var wage = state.cast.hireWageCopper;
    var opts = [];

    if (sIdx === 0) {
      // 春耕
      opts.push({
        id: 'sp_self_plant', location: 'field', name: '自家带人下田插秧',
        costText: '铜钱 0 文 · 体魄 -10 · 消耗本季父兄帮手',
        effectText: '按时完成插秧（开启生长期，夏管秧苗长势+1）；若体魄过低可改选请短工或歇息。',
        riskText: '耗体力较多，但省下全部雇工现钱。',
        can: state.body >= 22,
        why: state.body >= 22 ? '' : '体魄不足（低于22），硬下冷田易病倒，请先歇息或雇短工'
      });
      opts.push({
        id: 'sp_hire_plant', location: 'village', name: '村口雇短工助插秧',
        costText: '铜钱 -' + wage + ' 文 · 体魄 -3',
        effectText: '抢在最稳窗口插完四亩秧（长势起点+2），保住自身体力。',
        riskText: '先付现钱；钱不够时不可赊雇。',
        can: state.copper >= wage,
        why: state.copper >= wage ? '' : ('铜钱不足 ' + wage + ' 文（当前仅 ' + state.copper + ' 文）')
      });
      opts.push({
        id: 'sp_oddjob', location: 'village', name: '暂缓插秧·先做短工挣现钱',
        costText: '体魄 -6 · 耽误春耕正期',
        effectText: '铜钱 +160 文；但水田记作“未种/误农时”，秋收将颗粒无收（须靠冬闲活钱买粮）。',
        riskText: '错过插秧窗口后，今年这四亩水田无法开启正常稻作生长期！',
        can: state.body >= 16,
        why: state.body >= 16 ? '' : '体魄太弱，做不得重短工，可回屋免费歇息'
      });
      opts.push({
        id: 'sp_rest', location: 'home', name: '在家免费歇息照料',
        costText: '铜钱 0 文（免费保底）',
        effectText: '体魄 +14 · 家族 +3；但本季未下田插秧（误农时将写入田况）。',
        riskText: '低体力或无钱时的安全保底；若想保秋收，体魄够用时优先插秧。',
        can: true, why: ''
      });
    } else if (sIdx === 1) {
      // 夏管
      var atCap = state.field.growth >= 3;
      opts.push({
        id: 'su_tend', location: 'field', name: '水田看水除草',
        costText: '铜钱 0 文 · 体魄 -8',
        effectText: !state.field.planted
          ? '春里未插秧，田里并无正季稻秧，改拾田边杂草杂活（铜钱+40文）。'
          : (atCap ? '秧苗已达生长上限（3/3），追加看水边际收益极微（仅稳产防倒伏）。' : '秧苗长势 +1（当前 ' + state.field.growth + '/3），秋收更厚实。'),
        riskText: atCap ? '【边际收益提示】长势已封顶，可考虑换顾家、零活或养身。' : '三伏看水较费体力。',
        can: state.body >= 18,
        why: state.body >= 18 ? '' : '体魄不足（低于18），三伏晒田易中暑，建议免费歇息'
      });
      opts.push({
        id: 'su_exchange', location: 'village', name: '村口约老邻换工车水',
        costText: '铜钱 0 文 · 体魄 -4 · 记下“待还工（未确认日期）”',
        effectText: state.field.planted
          ? (atCap ? '长势已满（3/3），换工省己力、稳水情，留一笔未确认还工往来。' : '秧苗长势 +1（省一半体力），同时账上单列“欠邻换工（待确认）”。')
          : '春里未种正稻，改帮邻里车水换得 90 文工钱。',
        riskText: '换工不是白占便宜，对方尚未确认何时来要你还工。',
        can: true, why: ''
      });
      opts.push({
        id: 'su_oddjob', location: 'village', name: '伏夏接轻省零活贴补家用',
        costText: '体魄 -4',
        effectText: '铜钱 +130 文；水田维持现有长势不变。',
        riskText: '若春里已插秧，不看水会使秋收比精管略少一成。',
        can: state.body >= 14,
        why: state.body >= 14 ? '' : '体魄过低，先在家免费歇息'
      });
      opts.push({
        id: 'su_rest', location: 'home', name: '在家免费歇息纳凉照料',
        costText: '铜钱 0 文（免费保底）',
        effectText: '体魄 +14 · 家族 +3，为秋收抢割留住身子骨。',
        riskText: '水田维持现有长势。',
        can: true, why: ''
      });
    } else if (sIdx === 2) {
      // 秋收
      var estYield = computeExpectedHarvest(state, false);
      var estHireYield = computeExpectedHarvest(state, true);
      opts.push({
        id: 'au_self_harvest', location: 'field', name: '自家抢收割稻归仓',
        costText: '铜钱 0 文 · 体魄 -10',
        effectText: state.field.planted
          ? ('预计实收新米约 ' + estYield + ' 石入仓（另须在冬闲按租约结 ' + state.rentDueRice + ' 石租额）。')
          : '春里未插秧，田头无正季稻谷可割，仅收田埂豆麦折铜钱 +60 文。',
        riskText: '秋收抢天最耗体力；实收米入仓后与待交租额分列两栏。',
        can: state.body >= 20,
        why: state.body >= 20 ? '' : '体魄不足（低于20），割不动四亩稻，可改雇短工或免费歇息'
      });
      opts.push({
        id: 'au_hire_harvest', location: 'village', name: '村口雇短工抢晴秋收',
        costText: '铜钱 -' + wage + ' 文 · 体魄 -3',
        effectText: state.field.planted
          ? ('抢在秋雨前收干净，预计实收新米约 ' + estHireYield + ' 石入仓，省下大半体力。')
          : '春里未插秧，无须雇工收割。',
        riskText: '雇工费当季从铜钱实扣；无田可割时不建议白花钱。',
        can: state.field.planted && state.copper >= wage,
        why: !state.field.planted ? '今年水田未插秧，无稻可雇工收割' : ('铜钱不足 ' + wage + ' 文（当前仅 ' + state.copper + ' 文）')
      });
      opts.push({
        id: 'au_rest', location: 'home', name: '在家歇息照料（错过抢割窗口）',
        costText: '铜钱 0 文（免费保底）',
        effectText: state.field.planted
          ? '体魄 +12 · 家族 +2；错过秋收窗口，仅家人勉强抢回 2 石湿稻，其余倒伏损毁。'
          : '体魄 +14 · 家族 +3，平安歇过秋忙。',
        riskText: state.field.planted ? '若已种田却错过收割窗口，收成将大损！' : '无稻可割时的安全保底。',
        can: true, why: ''
      });
    } else {
      // 冬闲：留米交租 / 实际卖米 / 照料歇息 / 零活（支持精准设置交租石数与实际卖出石数！）
      var remRent = Math.max(0, state.rentDueRice - state.rentPaidRice);
      opts.push({
        id: 'wi_settle_keep', location: 'home', name: '留米交租·不卖余粮',
        costText: '交租 ' + Math.min(state.rice, remRent) + ' 石（不卖米，若此前只问过价则铜钱不变）',
        effectText: '先按租约交付实米（最多 ' + remRent + ' 石），余米全留自家仓中过冬，体魄 +6。',
        riskText: remRent > state.rice ? ('存米不够足额交租，余下 ' + (remRent - state.rice) + ' 石将单列为未清租债。') : '稳妥保口粮，不急着低价粜米。',
        can: true, why: ''
      });
      opts.push({
        id: 'wi_pay_and_sell1', location: 'village', name: '交租后在村口实际卖出 1 石余米',
        costText: '交租 ' + Math.min(state.rice, remRent) + ' 石 · 实际卖出 1 石米',
        effectText: '铜钱 +' + state.cast.ricePriceCopper + ' 文（按村口实价落账），余米留作全家过冬口粮。',
        riskText: '唯有选择此项并确认结算，米才会真正卖出、铜钱才会到账；只问价不落账。',
        can: state.rice >= Math.min(state.rice, remRent) + 1 && (state.rice - remRent) >= 1,
        why: '交完 ' + remRent + ' 石租额后，仓里已不足 1 石余米可卖'
      });
      opts.push({
        id: 'wi_oddjob_pay', location: 'village', name: '冬闲接零活凑现钱 + 按力交租',
        costText: '体魄 -4 · 尽现有存米交租（最多 ' + Math.min(state.rice, remRent) + ' 石）',
        effectText: '铜钱 +140 文，适合存米紧巴或手头无钱的过冬局。',
        riskText: '少留些歇冬体力，但多挣一口来年开春买种子活钱。',
        can: state.body >= 12,
        why: state.body >= 12 ? '' : '体魄过低，宜在家免费歇息'
      });
      opts.push({
        id: 'wi_rest_only', location: 'home', name: '只免费歇息养身（按现有存米交租）',
        costText: '铜钱 0 文（免费保底）',
        effectText: '体魄 +14 · 家族 +3；存米按力交租，不卖米、不耗钱。',
        riskText: '无钱低体局的保底过冬法。',
        can: true, why: ''
      });
    }
    return opts;
  }

  function computeExpectedHarvest(state, hired) {
    if (!state.field.planted) return 0;
    var base = 4 + Math.min(2, state.field.growth >= 3 ? 2 : (state.field.growth >= 2 ? 1 : 0));
    if (hired) base = Math.min(7, base + 1);
    if (state.farmSkill >= 2 && base < 6) base += 1;
    return base;
  }

  // ── 预选与撤销（绝不改变真实账目，绝不推进季节）────────────────
  function selectDraftAction(state, actionId) {
    if (state.stage !== 'season') return { ok: false, reason: '当前不在四季计划阶段' };
    var opts = getSeasonOptions(state);
    var picked = opts.filter(function (o) { return o.id === actionId; })[0];
    if (!picked) return { ok: false, reason: '无效选项' };
    if (!picked.can) return { ok: false, reason: picked.why || '当前不可选' };
    state.draftPlan.mainAction = actionId;
    return { ok: true, picked: picked };
  }

  function cancelDraftAction(state) {
    state.draftPlan.mainAction = null;
    return { ok: true };
  }

  // ── 确认本季安排并真实结算（严格防重复结算 & 精准守恒）────────────
  function commitSeason(state, customOpts) {
    customOpts = customOpts || {};
    if (state.stage !== 'season') return { ok: false, reason: '当前无可结算的季节' };
    var sIdx = state.seasonIndex;
    if (state.settledSeasonFlags[sIdx]) return { ok: false, reason: '本季已经结算过，禁止重复入账' };

    var actionId = state.draftPlan.mainAction;
    if (!actionId) return { ok: false, reason: '请先选定一项本季安排再确认推进' };

    var opts = getSeasonOptions(state);
    var picked = opts.filter(function (o) { return o.id === actionId; })[0];
    if (!picked || !picked.can) return { ok: false, reason: (picked && picked.why) || '所选安排当前不可执行' };

    var before = { silver: state.silver, copper: state.copper, rice: state.rice, body: state.body, rentPaid: state.rentPaidRice };
    var seasonName = SEASONS[sIdx].name;
    var wage = state.cast.hireWageCopper;
    var logLines = [];

    if (sIdx === 0) {
      // 春耕结算
      if (actionId === 'sp_self_plant') {
        state.body = clamp(state.body - 10, 0, 100);
        state.field.planted = true;
        state.field.delayed = false;
        state.field.growth = 1;
        state.field.harvestNote = '已按时插秧（长势 1/3），待夏管看水';
        state.cast.fatherAvailable = false;
        logLines.push('你随父兄抢在清明谷雨间插完四亩秧：体魄-10，水田正式进入生长期（长势 1/3）。');
      } else if (actionId === 'sp_hire_plant') {
        state.copper -= wage;
        state.body = clamp(state.body - 3, 0, 100);
        state.field.planted = true;
        state.field.delayed = false;
        state.field.growth = 2;
        state.field.harvestNote = '雇短工抢正期插秧（长势 2/3），苗齐根稳';
        logLines.push('在村口付现钱雇短工助插四亩水田：铜钱-' + wage + '文、体魄-3，秧苗起点扎实（长势 2/3）。');
      } else if (actionId === 'sp_oddjob') {
        state.copper += 160;
        state.body = clamp(state.body - 6, 0, 100);
        state.field.planted = false;
        state.field.delayed = true;
        state.field.growth = 0;
        state.field.harvestNote = '春耕误农时（未插秧），今年无正季稻收';
        logLines.push('先去村口做短工挣现钱：铜钱+160文、体魄-6；但四亩水田错过插秧正期，今年无正稻可收。');
      } else {
        state.body = clamp(state.body + 14, 0, 100);
        state.family = clamp(state.family + 3, 0, 100);
        state.field.planted = false;
        state.field.delayed = true;
        state.field.growth = 0;
        state.field.harvestNote = '春耕未插秧（在家养身），今年无正季稻收';
        logLines.push('在家免费歇息照料：体魄+14、家族+3；本季未插秧，水田记作未种。');
      }
    } else if (sIdx === 1) {
      // 夏管结算
      if (actionId === 'su_tend') {
        state.body = clamp(state.body - 8, 0, 100);
        if (state.field.planted) {
          if (state.field.growth < 3) {
            state.field.growth += 1;
            state.field.harvestNote = '夏管看水除草到位（长势 ' + state.field.growth + '/3）';
            logLines.push('伏夏守水口、耘田除草：体魄-8，秧苗长势升至 ' + state.field.growth + '/3。');
          } else {
            logLines.push('秧苗早已封顶（3/3），本季追加看水仅防倒伏，体魄-8。');
          }
        } else {
          state.copper += 40;
          logLines.push('春里未插正稻，顺手割田边青草换得铜钱+40文、体魄-8。');
        }
      } else if (actionId === 'su_exchange') {
        state.body = clamp(state.body - 4, 0, 100);
        if (state.field.planted) {
          state.cast.exchangeLaborPending = true;
          if (state.field.growth < 3) state.field.growth += 1;
          state.field.harvestNote = '换工车水（长势 ' + state.field.growth + '/3；欠邻一笔待确认还工）';
          logLines.push('与老邻换工车水：省力（体魄-4），长势达 ' + state.field.growth + '/3；账上单列“待还工（对方尚未确认日期）”。');
        } else {
          state.copper += 90;
          logLines.push('自家未种正稻，帮邻里车水挣得工钱铜钱+90文、体魄-4。');
        }
      } else if (actionId === 'su_oddjob') {
        state.copper += 130;
        state.body = clamp(state.body - 4, 0, 100);
        logLines.push('伏夏外出接轻省零活：铜钱+130文、体魄-4，水田保持原状。');
      } else {
        state.body = clamp(state.body + 14, 0, 100);
        state.family = clamp(state.family + 3, 0, 100);
        logLines.push('在家纳凉歇息照料：体魄+14、家族+3，攒力气迎秋收。');
      }
    } else if (sIdx === 2) {
      // 秋收结算
      state.field.harvested = true;
      if (actionId === 'au_self_harvest') {
        state.body = clamp(state.body - 10, 0, 100);
        if (state.field.planted) {
          var y1 = customOpts.fixedHarvestYield != null ? customOpts.fixedHarvestYield : computeExpectedHarvest(state, false);
          state.field.harvestYield = y1;
          state.rice += y1;
          state.field.harvestNote = '已自行秋收：实收 ' + y1 + ' 石入仓（待冬闲交租 ' + state.rentDueRice + ' 石）';
          logLines.push('全家冒秋阳抢割四亩稻：实收新米 +' + y1 + ' 石入仓，体魄-10。注意：其中 ' + state.rentDueRice + ' 石须在冬闲按租约交付地主，余下才归自家。');
        } else {
          state.copper += 60;
          state.field.harvestYield = 0;
          state.field.harvestNote = '春未插秧，秋无稻收（仅收豆麦折60文）';
          logLines.push('春里未插秧，秋收仅收田埂零星豆麦折铜钱+60文，存米+0石。');
        }
      } else if (actionId === 'au_hire_harvest') {
        state.copper -= wage;
        state.body = clamp(state.body - 3, 0, 100);
        var y2 = customOpts.fixedHarvestYield != null ? customOpts.fixedHarvestYield : computeExpectedHarvest(state, true);
        state.field.harvestYield = y2;
        state.rice += y2;
        state.field.harvestNote = '雇短工抢晴秋收：实收 ' + y2 + ' 石入仓（待冬闲交租 ' + state.rentDueRice + ' 石）';
        logLines.push('雇短工抢在秋雨前收割干净：铜钱-' + wage + '文、体魄-3、实收新米 +' + y2 + ' 石入仓；待交租额 ' + state.rentDueRice + ' 石单列于冬账。');
      } else {
        state.body = clamp(state.body + 12, 0, 100);
        state.family = clamp(state.family + 2, 0, 100);
        if (state.field.planted) {
          state.field.harvestYield = 2;
          state.rice += 2;
          state.field.harvestNote = '错过最佳收割窗口：仅抢回 2 石湿稻，大部倒伏损毁';
          logLines.push('因在家歇息错过秋收正窗，家人仅勉强抢回 2 石湿稻：存米+2石、体魄+12、家族+2。');
        } else {
          state.field.harvestYield = 0;
          logLines.push('在家歇息过秋：体魄+12、家族+2。');
        }
      }
    } else {
      // 冬闲对账结算（严格区分“交租 / 实际卖出 / 只问价未卖 / 过冬口粮”）
      var remRent = Math.max(0, state.rentDueRice - state.rentPaidRice);
      var rentNow = Math.min(state.rice, remRent);
      state.rice -= rentNow;
      state.rentPaidRice += rentNow;
      var unpaidRent = Math.max(0, state.rentDueRice - state.rentPaidRice);
      state.unpaidRentDebtRice = unpaidRent;

      var soldRice = 0;
      var saleCopper = 0;
      if (actionId === 'wi_pay_and_sell1' && state.rice >= 1) {
        soldRice = 1;
        state.rice -= 1;
        saleCopper = state.cast.ricePriceCopper;
        state.copper += saleCopper;
      } else if (actionId === 'wi_oddjob_pay') {
        state.body = clamp(state.body - 4, 0, 100);
        state.copper += 140;
      } else if (actionId === 'wi_rest_only') {
        state.body = clamp(state.body + 14, 0, 100);
        state.family = clamp(state.family + 3, 0, 100);
      } else {
        // wi_settle_keep
        state.body = clamp(state.body + 6, 0, 100);
      }

      // 记录“扣除口粮前”的真实交租与售米后结余（精确对应契约第五节验收公式！）
      var riceBeforeFood = state.rice;
      var copperBeforeFood = state.copper;
      var foodCostRice = customOpts.skipWinterFood ? 0 : Math.min(state.rice, 2);
      var foodShort = customOpts.skipWinterFood ? 0 : (2 - foodCostRice);
      state.rice -= foodCostRice;
      var boughtFoodCopper = 0;
      if (foodShort > 0) {
        var needBuy = foodShort * state.cast.ricePriceCopper;
        if (state.copper >= needBuy) {
          state.copper -= needBuy;
          boughtFoodCopper = needBuy;
        } else if (state.silver >= 1) {
          state.silver -= 1;
        } else {
          state.debtSilver += 1;
        }
      }
      logLines.push('冬闲对账：实交地主田租 ' + rentNow + ' 石' + (unpaidRent > 0 ? ('（尚欠未清租债 ' + unpaidRent + ' 石）') : '（租额全清）') + '。');
      if (soldRice > 0) {
        logLines.push('村口实际卖出余米 ' + soldRice + ' 石，实收铜钱 +' + saleCopper + ' 文（扣口粮前存米 ' + riceBeforeFood + ' 石）。');
      } else {
        logLines.push('未实际卖米' + (state.cast.lastQuoteAsked ? '（此前在村口仅问价，不扣米也不进铜钱）' : '') + '，扣口粮前存米 ' + riceBeforeFood + ' 石。');
      }
      if (!customOpts.skipWinterFood) {
        logLines.push('全家过冬口粮支出 ' + foodCostRice + ' 石' + (boughtFoodCopper > 0 ? (' + 买粮花铜钱 ' + boughtFoodCopper + ' 文') : (foodShort > 0 ? '（缺口以银/借债补足）' : '')) + '。');
      }
      state._winterAudit = {
        rentPaidNow: rentNow,
        unpaidRent: unpaidRent,
        soldRice: soldRice,
        saleCopper: saleCopper,
        riceBeforeFood: riceBeforeFood,
        copperBeforeFood: copperBeforeFood,
        riceAfterFood: state.rice
      };
    }

    state.settledSeasonFlags[sIdx] = true;
    state.rngStep += 1;
    state.draftPlan.mainAction = null;

    var summary = {
      seasonId: SEASONS[sIdx].id,
      seasonName: seasonName,
      actionId: actionId,
      actionName: picked.name,
      before: before,
      after: { silver: state.silver, copper: state.copper, rice: state.rice, body: state.body, rentPaid: state.rentPaidRice },
      lines: logLines
    };
    state.lastSeasonSummary = summary;
    state.history.push(summary);
    pushLedger(state, seasonName + '结算：' + picked.name, logLines.join(' '));

    if (sIdx < 3) {
      state.seasonIndex += 1;
      state.cast.fatherAvailable = true;
    } else {
      state.stage = 'year_end';
      state.age = 17;
    }

    return { ok: true, summary: summary, state: state };
  }

  // ── 版本化存读档（防损坏覆盖、防重复入账）──────────────────────
  function serializeSave(state) {
    // 存档时强制清空未确认草稿（中途退出预选只恢复到最近一次已结算状态）
    var clean = clone(state);
    clean.draftPlan = { mainAction: null, winterRentRice: 0, winterSellRice: 0, winterSideAction: null };
    return JSON.stringify(clean);
  }

  function saveToStorage(storage, state) {
    if (!storage || !storage.setItem) return false;
    try {
      storage.setItem(SAVE_KEY, serializeSave(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadFromStorage(storage) {
    if (!storage || !storage.getItem) return { ok: false, empty: true };
    var raw = storage.getItem(SAVE_KEY);
    if (!raw) return { ok: false, empty: true };
    try {
      var parsed = JSON.parse(raw);
      var errs = validateState(parsed);
      if (errs.length > 0) {
        // 无法读取/不合规的档保留原件，不静默清空
        try { storage.setItem(CORRUPT_KEY, raw); } catch (e2) {}
        return { ok: false, corrupted: true, errors: errs, rawBackupKey: CORRUPT_KEY };
      }
      parsed.draftPlan = { mainAction: null, winterRentRice: 0, winterSellRice: 0, winterSideAction: null };
      return { ok: true, state: parsed };
    } catch (e) {
      try { storage.setItem(CORRUPT_KEY, raw); } catch (e2) {}
      return { ok: false, corrupted: true, errors: ['JSON 解析失败'], rawBackupKey: CORRUPT_KEY };
    }
  }

  function clearStorage(storage) {
    if (!storage || !storage.removeItem) return;
    try { storage.removeItem(SAVE_KEY); } catch (e) {}
  }

  var api = {
    SAVE_KEY: SAVE_KEY,
    CORRUPT_KEY: CORRUPT_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    SEASONS: SEASONS,
    CHILDHOOD_STEPS: CHILDHOOD_STEPS,
    createInitialState: createInitialState,
    validateState: validateState,
    getCurrentChildStep: getCurrentChildStep,
    chooseChildhoodStep: chooseChildhoodStep,
    moveToLocation: moveToLocation,
    askVillageQuote: askVillageQuote,
    getSeasonOptions: getSeasonOptions,
    selectDraftAction: selectDraftAction,
    cancelDraftAction: cancelDraftAction,
    commitSeason: commitSeason,
    serializeSave: serializeSave,
    saveToStorage: saveToStorage,
    loadFromStorage: loadFromStorage,
    clearStorage: clearStorage
  };

  if (root) root.__MING_PIXEL_ENGINE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
