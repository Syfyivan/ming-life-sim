(function (root) {
  'use strict';

  var DATA = (typeof module !== 'undefined' && module.exports)
    ? require('../data/world-data.js')
    : root.MING_V1_DATA;

  var SAVE_KEY = 'ming_v1_save_slot_1';
  var BACKUP_KEY = 'ming_v1_save_corrupt_backup';
  var SAVE_VERSION = 1;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createRng(seedStr) {
    var h = 2166136261;
    var s = String(seedStr || 'ming-v1');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    var state = (h >>> 0) || 123456789;
    return function nextRand() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function checkInvariants(S) {
    var issues = [];
    if (!S) return ['状态为空'];
    if (S.silver < 0 || !isFinite(S.silver)) issues.push('白银异常:' + S.silver);
    if (S.copper < 0 || !isFinite(S.copper)) issues.push('铜钱异常:' + S.copper);
    if (S.rice < 0 || !isFinite(S.rice)) issues.push('存米异常:' + S.rice);
    if (S.land < 0 || !isFinite(S.land)) issues.push('田亩异常:' + S.land);
    if (S.debt < 0 || !isFinite(S.debt)) issues.push('负债异常:' + S.debt);
    if (S.health < 0 || S.health > 100) issues.push('体魄越界:' + S.health);
    if (S.mood < 0 || S.mood > 100) issues.push('心气越界:' + S.mood);
    if (S.family < 0 || S.family > 100) issues.push('家族越界:' + S.family);
    if (S.spouse && (S.spouse.affection < 0 || S.spouse.affection > 100)) issues.push('情分越界:' + S.spouse.affection);
    return issues;
  }

  function computeWealthTier(S) {
    var score = (S.silver || 0) + (S.copper || 0) / 1000 + (S.rice || 0) * 0.45 + (S.land || 0) * 0.7 - (S.debt || 0) * 1.2;
    if (score < 4.5 || (S.debt || 0) >= 4) return { id: 'tight', label: '拮据', note: '柴米银钱吃紧，每笔开销都得精打细算。' };
    if (score >= 11) return { id: 'ample', label: '宽裕', note: '家底殷实，读书、置业与人情往来皆从容许多。' };
    return { id: 'steady', label: '温饱', note: '衣食大致周全，留得住余粮便能稳步向上。' };
  }

  function createInitialState(opts) {
    opts = opts || {};
    var origin = DATA.getOrigin(opts.originId || 'tenant');
    var gender = opts.gender === '女' ? '女' : (opts.gender === '男' ? '男' : '男');
    var startMode = opts.startMode === 'establishment' ? 'establishment' : 'childhood';
    var generation = Math.max(1, Number(opts.generation || 1));
    var carry = opts.carry || null;
    var seed = String(opts.seed || ('ming-' + Date.now() + '-' + Math.floor(Math.random() * 99999)));

    var startAge = startMode === 'establishment' ? 16 : 1;
    // 第2代严格顺延先父辞世年份（或晚年出生年份），绝不年代倒跳！
    var startAdYear;
    if (generation > 1 && carry && carry.prevDeathAdYear) {
      startAdYear = startMode === 'establishment'
        ? Math.max(carry.prevDeathAdYear, carry.prevBirthAdYear + 26)
        : Math.max(carry.prevBirthAdYear + 24, carry.prevDeathAdYear - 15);
    } else {
      startAdYear = startMode === 'establishment' ? 1566 : 1551;
    }

    var startSilver = carry ? Math.max(0, Math.floor(carry.silver || 0)) : origin.start.silver;
    var startCopper = carry ? Math.max(0, Math.floor(carry.copper || 0)) : origin.start.copper;
    var startRice = carry ? Math.max(0, Math.floor(carry.rice || 0)) : origin.start.rice;
    var startLand = carry ? Math.max(0, Math.floor(carry.land || 0)) : origin.start.land;
    var startDebt = carry ? Math.max(0, Number(carry.debt || 0)) : origin.start.debt;
    var startHealth = clamp((carry ? 78 : origin.start.health) + ((carry && carry.prep && carry.prep.health) || 0), 50, 96);
    var startFamily = clamp((carry ? 68 : origin.start.family) + ((carry && carry.prep && carry.prep.family) || 0), 40, 95);

    var skills = {
      literacy: (carry && carry.prep ? (carry.prep.literacy || 0) : origin.childBonus.literacy) + (startMode === 'establishment' ? 1 : 0),
      craft: (carry && carry.prep ? (carry.prep.craft || 0) : origin.childBonus.craft) + (startMode === 'establishment' ? 1 : 0),
      farm: (carry && carry.prep ? (carry.prep.farm || 0) : origin.childBonus.farm) + (startMode === 'establishment' ? 1 : 0),
      chore: origin.childBonus.chore + (startMode === 'establishment' ? 1 : 0),
      martial: origin.id === 'military' ? 2 : 0
    };

    var hasBrother = generation === 1 ? true : Boolean(carry && carry.siblingCount > 1);
    var prevWasFemale = Boolean(generation > 1 && carry && carry.prevGender === '女');
    var prevParentAliveAtStart = generation === 1 ? true : (startMode === 'childhood');
    var otherParentAliveAtStart = generation > 1 && carry ? (carry.prevSpouseAlive !== false) : true;
    var prevParentNote = generation > 1 && carry
      ? ('上一代走「' + carry.prevRouteName + '」（' + carry.prevIdentity + '），享年' + carry.prevDeathAge + '岁' + (prevParentAliveAtStart ? '，晚年曾亲手照看你的幼年。' : '，已安葬入土，将田产、账本与门路传予你。'))
      : origin.fatherNote;
    var castFather = prevWasFemale
      ? {
          role: '父亲（先母夫君）',
          alive: otherParentAliveAtStart,
          status: otherParentAliveAtStart ? (prevParentAliveAtStart ? '健在' : '鳏居健在') : '已辞世',
          note: otherParentAliveAtStart ? '昔年与先母携手兴家，如今依然是你最牵挂的至亲。' : '早年辞世，先母独自把这一房撑了下来。'
        }
      : {
          role: generation > 1 ? '先父（上一代）' : '父亲',
          alive: prevParentAliveAtStart,
          status: prevParentAliveAtStart ? '健在' : '已辞世',
          note: prevParentNote
        };
    var castMother = prevWasFemale
      ? {
          role: '先母（上一代）',
          alive: prevParentAliveAtStart,
          status: prevParentAliveAtStart ? '健在' : '已辞世',
          note: prevParentNote
        }
      : {
          role: generation > 1 ? '先母/寡母' : '母亲',
          alive: otherParentAliveAtStart,
          status: otherParentAliveAtStart ? (generation > 1 && !prevParentAliveAtStart ? '寡居健在' : '健在') : '早逝',
          note: otherParentAliveAtStart
            ? (generation > 1 ? '在先父身后强撑门户，操持灶下与纺绩，是你最牵挂的亲人。' : origin.motherNote)
            : '早年辞世，族中长辈替你照拂过幼年时光。'
        };

    var S = {
      version: SAVE_VERSION,
      seed: seed,
      rngStep: 0,
      generation: generation,
      startMode: startMode,
      originId: origin.id,
      originName: origin.name,
      registry: carry ? (carry.registry || origin.registry) : origin.registry,
      gender: gender,
      heirRole: carry ? carry.heirRole : (gender === '女' ? '家中幼女' : '排行次子'),
      adYear: startAdYear,
      age: startAge,
      turn: 1,
      stage: startMode === 'establishment' ? 'choose_route' : 'childhood',
      route: null,
      routeName: '未立身',
      silver: startSilver,
      copper: startCopper,
      rice: startRice,
      land: startLand,
      debt: startDebt,
      health: startHealth,
      mood: 72,
      family: startFamily,
      skills: skills,
      examTier: 0,
      examMomentum: 0,
      ladyFame: 0,
      ventureScale: 0,
      ventureType: '',
      daoSect: '',
      daoLevel: 0,
      daoTitle: '',
      militaryMerit: 0,
      militaryRank: 0,
      taxExempt: false,
      reputation: 0,
      cast: {
        father: castFather,
        mother: castMother,
        brother: hasBrother ? {
          role: '长兄',
          alive: true,
          status: '同灶帮扶',
          note: origin.brotherNote
        } : null,
        peer: {
          name: '王小乙',
          role: '同里同龄故人',
          trust: 55,
          track: '待定',
          note: '同里同甲的同龄伙伴，与你同在江南风浪里走一条截然不同的路。'
        }
      },
      spouse: null,
      pendingBirth: false,
      children: [],
      heirPrep: { literacy: 0, craft: 0, farm: 0, health: 0, family: 0 },
      flags: {},
      seenEvents: [],
      activeEvent: null,
      activeEventResult: null,
      turnSummary: null,
      picks: [],
      apMax: 2,
      climate: DATA.pickClimate(startAdYear, seed),
      chronicle: [],
      ledger: [],
      lineageHistory: clone(opts.lineageHistory || []),
      carryNote: carry ? carry.summary : '',
      birthAdYear: startAdYear - startAge + 1,
      deathAge: 65,
      deathSummary: null
    };

    // 按体魄、路线潜力预估自然寿数基线（后期会随体魄/修道动态抬升至 82–95 岁！）
    var baseRoll = DATA.hashStr(seed + '|lifespan|' + generation);
    S.deathAge = Math.round(59 + baseRoll * 16);

    S.chronicle.push({
      age: startAge,
      adYear: startAdYear,
      title: generation > 1 ? ('第' + generation + '代承继启程') : (startMode === 'childhood' ? '降生江南' : '十六岁立身'),
      detail: generation > 1
        ? ('以' + S.heirRole + '承接先辈家业（银' + S.silver + '两、钱' + S.copper + '文、米' + S.rice + '石、田' + S.land + '亩）。')
        : ('生于' + origin.name + '（' + origin.short + '），由此开启江南一生。')
    });

    return S;
  }

  function snapshotResources(S) {
    return {
      silver: S.silver,
      copper: S.copper,
      rice: S.rice,
      land: S.land,
      debt: S.debt
    };
  }

  function recordLedger(S, label, before, note) {
    var after = snapshotResources(S);
    S.ledger.unshift({
      turn: S.turn,
      age: S.age,
      era: DATA.formatMingYear(S.adYear),
      label: label,
      before: before,
      after: after,
      note: note || ''
    });
    if (S.ledger.length > 120) S.ledger.length = 120;
  }

  // 严格守恒铜钱支出：铜钱不足时自动按 1两 = 1000文 拆整银，绝不凭空造钱或透支为负
  function spendCopper(S, amount) {
    var need = Math.max(0, Math.round(Number(amount) || 0));
    if (need === 0) return true;
    var total = (S.copper || 0) + (S.silver || 0) * 1000;
    if (total < need) return false;
    while (S.copper < need && S.silver > 0) {
      S.silver -= 1;
      S.copper += 1000;
    }
    S.copper = Math.max(0, S.copper - need);
    return true;
  }

  function applyDelta(S, d) {
    if (!d) return;
    if (d.silver) S.silver = Math.max(0, Math.round((S.silver || 0) + d.silver));
    if (d.copper) {
      if (d.copper < 0) spendCopper(S, -d.copper);
      else S.copper = Math.max(0, Math.round((S.copper || 0) + d.copper));
    }
    if (d.rice) S.rice = Math.max(0, Math.round((S.rice || 0) + d.rice));
    if (d.land) S.land = Math.max(0, Math.round((S.land || 0) + d.land));
    if (d.debt) S.debt = Math.max(0, Math.round(((S.debt || 0) + d.debt) * 10) / 10);
    if (d.health) S.health = clamp(Math.round((S.health || 50) + d.health), 0, 100);
    if (d.mood) S.mood = clamp(Math.round((S.mood || 60) + d.mood), 0, 100);
    if (d.family) S.family = clamp(Math.round((S.family || 50) + d.family), 0, 100);
  }

  // 理性自动兑整银与清债（严格 1000文 = 1两 守恒，避免身上揣几万文碎钱却欠旧债）
  function tidyCurrency(S, notes) {
    if (S.debt > 0 && S.silver >= 2) {
      var payS = Math.min(Math.floor(S.debt), S.silver - 1);
      if (payS > 0) {
        S.silver -= payS;
        S.debt = Math.round(Math.max(0, S.debt - payS) * 10) / 10;
        if (notes) notes.push('顺手以现银清偿旧债' + payS + '两');
      }
    }
    if (S.copper >= 2600) {
      var toSilver = Math.floor((S.copper - 1200) / 1000);
      if (toSilver > 0) {
        S.copper -= toSilver * 1000;
        S.silver += toSilver;
        if (notes) notes.push('将多余铜钱' + (toSilver * 1000) + '文兑存为白银' + toSilver + '两');
      }
    }
    if (S.rice > 12) {
      var sell = Math.floor((S.rice - 9) * 0.6);
      if (sell > 0) {
        var price = (S.climate && S.climate.ricePrice) || 440;
        S.rice -= sell;
        S.copper += sell * price;
        if (notes) notes.push('防陈米生虫粜出余粮' + sell + '石换铜钱' + (sell * price) + '文');
      }
    }
  }

  function identityLabel(S) {
    if (S.stage === 'childhood') {
      if (S.age >= 15) return S.registry + ' · ' + (S.gender === '女' ? '将及笄少女' : '将成丁少年');
      var childTag = S.originId === 'scholar' ? '书香' : (S.originId === 'artisan' ? '匠户' : (S.originId === 'military' ? '军户' : (S.originId === 'landowner' ? '殷实户' : '农家')));
      return S.registry + ' · ' + childTag + (S.gender === '女' ? '女童' : '孩提');
    }
    if (!S.route) return S.registry + ' · 待立身';
    if (S.route === 'scholar' || S.examTier >= 1) {
      var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
      if (S.examTier >= 3) return S.registry + ' · ' + tier.name + (S.taxExempt ? '（享优免）' : '');
      return S.registry + ' · ' + tier.name;
    }
    if (S.route === 'literati_lady') {
      var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
      return S.registry + ' · ' + lf.name;
    }
    if (S.route === 'venture' || S.ventureScale >= 1) {
      var vs = DATA.VENTURE_SCALES[Math.min(S.ventureScale || 0, DATA.VENTURE_SCALES.length - 1)];
      return S.registry + ' · ' + (S.gender === '女' ? vs.name.replace('东家', '女东家').replace('机户', '女机户') : vs.name);
    }
    if (S.route === 'daoist') {
      if (S.daoTitle) return S.registry + ' · ' + S.daoTitle + '（享优免）';
      var roleD = S.gender === '女' ? '女冠' : '道士';
      return S.registry + ' · ' + (S.daoSect ? (S.daoSect.slice(2, 4) + roleD) : ('入山问道' + roleD));
    }
    if (S.route === 'military') {
      var mr = DATA.MILITARY_RANKS[Math.min(S.militaryRank || 0, DATA.MILITARY_RANKS.length - 1)];
      return S.registry + ' · ' + mr.name + (mr.exempt ? '（武职优免）' : '');
    }
    if (S.route === 'merchant') return S.registry + ' · ' + (S.gender === '女' ? '江南商号女掌柜' : '江南行商掌柜');
    if (S.route === 'craft') return S.registry + ' · ' + (S.gender === '女' ? '江南绣坊名家' : '市镇手艺匠师');
    return S.registry + ' · ' + (S.land >= 8 ? '殷实自耕户' : '江南耕织户');
  }

  function buildHeirCarry(S, selectedChildIndex) {
    var kids = S.children || [];
    var chosen = (kids.length > 0 && kids[selectedChildIndex || 0]) ? kids[selectedChildIndex || 0] : null;
    var shareDiv = kids.length >= 2 ? 2 : 1; // 明代诸子均分（多子时析产分算；独子或嗣子全承）
    var heirRole = kids.length === 0 ? '旁支继子' : (kids.length === 1 ? (chosen.adopted ? '过继嗣子' : (chosen.sex === '女' ? '独女承家' : '独子承家')) : (chosen.sex === '女' ? '家中爱女' : '析产次子'));
    var carrySilver = Math.max(0, Math.floor((S.silver || 0) / shareDiv));
    var carryCopper = Math.max(200, Math.floor((S.copper || 0) / shareDiv));
    var carryRice = Math.max(1, Math.floor((S.rice || 0) / shareDiv));
    var carryLand = Math.max(1, Math.floor((S.land || 0) / shareDiv));
    var carryDebt = Math.round(((S.debt || 0) / shareDiv) * 10) / 10;

    return {
      originId: S.originId,
      registry: S.registry,
      heirRole: heirRole,
      gender: chosen ? chosen.sex : S.gender,
      siblingCount: kids.length,
      silver: carrySilver,
      copper: carryCopper,
      rice: carryRice,
      land: carryLand,
      debt: carryDebt,
      prep: clone(S.heirPrep || { literacy: 0, craft: 0, farm: 0, health: 0, family: 0 }),
      prevGender: S.gender,
      prevRouteName: S.routeName || '耕织立家',
      prevIdentity: identityLabel(S),
      prevDeathAge: S.age,
      prevBirthAdYear: S.birthAdYear,
      prevDeathAdYear: S.adYear,
      prevSpouseAlive: Boolean(S.spouse && S.spouse.alive),
      summary: '承接先辈「' + identityLabel(S) + '」析产余数：白银' + carrySilver + '两、铜钱' + carryCopper + '文、存米' + carryRice + '石、田' + carryLand + '亩' + (carryDebt > 0 ? ('（带旧债' + carryDebt + '两）') : '') + '。'
    };
  }

  function getStore() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('__ming_v1_probe__', '1');
        window.localStorage.removeItem('__ming_v1_probe__');
        return window.localStorage;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function saveState(S) {
    var store = getStore();
    if (!store || !S) return false;
    try {
      var payload = {
        version: SAVE_VERSION,
        savedAt: new Date().toISOString(),
        summary: '第' + S.generation + '代 · ' + S.age + '岁 · ' + identityLabel(S) + '（银' + S.silver + ' 钱' + S.copper + ' 米' + S.rice + '）',
        state: S
      };
      store.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadState() {
    var store = getStore();
    if (!store) return { ok: false, reason: 'no_storage' };
    var raw = store.getItem(SAVE_KEY);
    if (!raw) return { ok: false, reason: 'empty' };
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== SAVE_VERSION || !parsed.state) {
        store.setItem(BACKUP_KEY, raw);
        return { ok: false, reason: 'version_mismatch' };
      }
      var issues = checkInvariants(parsed.state);
      if (issues.length) {
        store.setItem(BACKUP_KEY, raw);
        return { ok: false, reason: issues.join('; ') };
      }
      return { ok: true, summary: parsed.summary || '', state: parsed.state };
    } catch (e) {
      store.setItem(BACKUP_KEY, raw);
      return { ok: false, reason: 'corrupt_json' };
    }
  }

  function clearSave() {
    var store = getStore();
    if (store) store.removeItem(SAVE_KEY);
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION,
    clamp: clamp,
    clone: clone,
    createRng: createRng,
    checkInvariants: checkInvariants,
    computeWealthTier: computeWealthTier,
    createInitialState: createInitialState,
    snapshotResources: snapshotResources,
    recordLedger: recordLedger,
    spendCopper: spendCopper,
    applyDelta: applyDelta,
    tidyCurrency: tidyCurrency,
    identityLabel: identityLabel,
    buildHeirCarry: buildHeirCarry,
    saveState: saveState,
    loadState: loadState,
    clearSave: clearSave
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_STATE = api;
})(typeof window !== 'undefined' ? window : globalThis);
