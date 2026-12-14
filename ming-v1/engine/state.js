(function (root) {
  'use strict';

  var DATA = (typeof module !== 'undefined' && module.exports)
    ? require('../data/world-data.js')
    : root.MING_V1_DATA;

  var SAVE_KEY = 'ming_v4_save_slot_1';
  var LEGACY_SAVE_KEY = 'ming_v3_save_slot_1';
  var BACKUP_KEY = 'ming_v4_save_corrupt_backup';
  var SAVE_VERSION = 4;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function roundDebt(v) {
    return Math.max(0, Math.round((Number(v) || 0) * 2) / 2);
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
    if (S.reputation < 0 || S.reputation > 30) issues.push('商誉越界:' + S.reputation);
    if (S.spouse && (S.spouse.affection < 0 || S.spouse.affection > 100)) issues.push('情分越界:' + S.spouse.affection);
    return issues;
  }

  function computeWealthTier(S) {
    var score = (S.silver || 0) + (S.copper || 0) / 1000 + (S.rice || 0) * 0.45 + (S.land || 0) * 0.7 - (S.debt || 0) * 1.2;
    if (score < 4.5 || (S.debt || 0) >= 4) return { id: 'tight', label: '拮据', note: '柴米银钱吃紧，每笔开销都得精打细算。' };
    if (score >= 12) return { id: 'ample', label: '宽裕', note: '家底殷实，读书、置业与人情往来皆从容许多。' };
    return { id: 'steady', label: '温饱', note: '衣食大致周全，留得住余粮便能稳步向上。' };
  }

  function sanitizeName(str, fallback) {
    var clean = String(str || '').replace(/[<>"'&]/g, '').trim();
    if (!clean) return fallback;
    return clean.slice(0, 6);
  }

  function createInitialState(opts) {
    opts = opts || {};
    var carry = opts.carry || null;
    var origin = DATA.getOrigin((carry && carry.originId) || opts.originId || 'tenant');
    var gender = opts.gender === '女' ? '女' : '男';
    var startMode = opts.startMode === 'establishment' ? 'establishment' : 'childhood';
    var generation = Math.max(1, Number(opts.generation || 1));
    var seed = String(opts.seed || ('ming-' + Date.now() + '-' + Math.floor(Math.random() * 99999)));

    // 姓名体系：初代可自定或随机；二代继承姓氏与所选儿女真名
    var rolled = DATA.randomName(gender, seed + '|name|' + generation);
    var surname = sanitizeName(carry ? carry.surname : opts.surname, rolled.surname);
    var givenName = sanitizeName(carry ? carry.givenName : opts.givenName, rolled.givenName);
    var fullName = (givenName.indexOf(surname) === 0 && givenName.length > surname.length) ? givenName : (surname + givenName);

    var startAge = startMode === 'establishment' ? 16 : 1;
    var startAdYear;
    var birthAdYear;

    if (generation > 1 && carry) {
      if (carry.isBiological && carry.heirBirthAdYear) {
        birthAdYear = carry.heirBirthAdYear;
        startAdYear = birthAdYear + startAge - 1;
      } else {
        // 过继嗣子/旁支承祧：立身直接接班先辈辞世之年；幼年从辞世前15年起步
        startAdYear = startMode === 'establishment'
          ? Math.max(carry.prevDeathAdYear, carry.prevBirthAdYear + 26)
          : Math.max(carry.prevBirthAdYear + 24, carry.prevDeathAdYear - 15);
        birthAdYear = startAdYear - startAge + 1;
      }
    } else {
      birthAdYear = 1551;
      startAdYear = birthAdYear + startAge - 1;
    }

    var startSilver = carry ? Math.max(0, Math.floor(carry.silver || 0)) : origin.start.silver;
    var startCopper = carry ? Math.max(0, Math.floor(carry.copper || 0)) : origin.start.copper;
    var startRice = carry ? Math.max(0, Math.floor(carry.rice || 0)) : origin.start.rice;
    var startLand = carry ? Math.max(0, Math.floor(carry.land || 0)) : origin.start.land;
    var startDebt = carry ? roundDebt(carry.debt || 0) : roundDebt(origin.start.debt);
    var prep = (carry && carry.prep) || {};
    var startHealth = clamp((carry ? 78 : origin.start.health) + Math.min(8, prep.health || 0), 50, 95);
    var startFamily = clamp((carry ? 68 : origin.start.family) + Math.min(12, prep.family || 0), 40, 94);

    // heirPrep 叠加在出身底子上并合理设上限（1岁幼童不至于满级，也不覆盖出身底子）
    var startCap = startMode === 'establishment' ? 7 : 5;
    var skills = {
      literacy: clamp(origin.childBonus.literacy + Math.min(3, prep.literacy || 0) + (startMode === 'establishment' ? 1 : 0), 0, startCap),
      craft: clamp(origin.childBonus.craft + Math.min(3, prep.craft || 0) + (startMode === 'establishment' ? 1 : 0), 0, startCap),
      farm: clamp(origin.childBonus.farm + Math.min(3, prep.farm || 0) + (startMode === 'establishment' ? 1 : 0), 0, startCap),
      chore: clamp(origin.childBonus.chore + (startMode === 'establishment' ? 1 : 0), 0, startCap),
      martial: clamp((origin.id === 'military' ? 2 : 0) + Math.min(2, prep.martial || 0), 0, startCap)
    };

    var hasBrother = generation === 1 ? true : Boolean(carry && carry.siblingCount > 1);
    var fDeathRoll = Math.round(68 + DATA.hashStr(seed + '|fdeath|' + generation) * 9);
    var mDeathRoll = Math.round(70 + DATA.hashStr(seed + '|mdeath|' + generation) * 9);

    var castFather = null;
    var castMother = null;

    if (generation === 1) {
      castFather = {
        name: surname + '氏老父',
        role: '父亲',
        age: 26 + startAge,
        deathAge: fDeathRoll,
        alive: true,
        status: '健在',
        note: origin.fatherNote
      };
      castMother = {
        name: '母亲',
        role: '母亲',
        age: 23 + startAge,
        deathAge: mDeathRoll,
        alive: true,
        status: '健在',
        note: origin.motherNote
      };
    } else if (carry) {
      var prevWasFemale = carry.prevGender === '女';
      var prevAgeNow = Math.max(18, startAdYear - carry.prevBirthAdYear + 1);
      var prevAliveNow = carry.isBiological
        ? (startAdYear < carry.prevDeathAdYear)
        : (startMode === 'childhood' && startAdYear < carry.prevDeathAdYear);
      var prevParentObj = {
        name: carry.prevFullName || (prevWasFemale ? '先母' : '先父'),
        role: prevWasFemale ? '先母（上一代）' : '先父（上一代）',
        age: prevAliveNow ? prevAgeNow : carry.prevDeathAge,
        deathAge: carry.prevDeathAge,
        alive: prevAliveNow,
        status: prevAliveNow ? (prevAgeNow >= 58 ? '两鬓斑白' : '健在') : '已辞世',
        note: prevAliveNow
          ? ('上一代「' + (carry.prevFullName || '') + '」走「' + carry.prevRouteName + '」（' + carry.prevIdentity + '），眼下尚在身边照拂家业。')
          : ('上一代「' + (carry.prevFullName || '') + '」走「' + carry.prevRouteName + '」（' + carry.prevIdentity + '），享年' + carry.prevDeathAge + '岁已安葬入土，将家业传予你。')
      };

      var otherParentObj = null;
      if (carry.hasOtherParent) {
        var opAgeNow = Math.max(18, startAdYear - carry.otherParentBirthAdYear + 1);
        var opAliveNow = opAgeNow < carry.otherParentDeathAge;
        otherParentObj = {
          name: carry.otherParentName || (prevWasFemale ? '父亲' : '母亲'),
          role: prevWasFemale ? ('父亲（' + (carry.otherParentName || '先母夫君') + '）') : ('母亲（' + (carry.otherParentName || '先父妻室') + '）'),
          age: opAliveNow ? opAgeNow : carry.otherParentDeathAge,
          deathAge: carry.otherParentDeathAge,
          alive: opAliveNow,
          status: opAliveNow ? (prevAliveNow ? '健在' : (prevWasFemale ? '鳏居健在' : '寡居健在')) : '已辞世',
          note: opAliveNow
            ? ('昔年与' + (prevWasFemale ? '先母' : '先父') + '携手兴家，如今依然是你最牵挂的至亲。')
            : ('享年' + carry.otherParentDeathAge + '岁已辞世归土，坟前岁岁香火不断。')
        };
      }

      if (prevWasFemale) {
        castMother = prevParentObj;
        castFather = otherParentObj; // 未婚先母过继者不凭空虚构“早逝生父”
      } else {
        castFather = prevParentObj;
        castMother = otherParentObj; // 未婚先父过继者不凭空虚构“早逝生母”
      }
    }

    var peerDef = DATA.pickPeer(generation, seed, gender);
    var traitObj = (carry && carry.traitId)
      ? DATA.getTrait(carry.traitId)
      : (opts.traitId && opts.traitId !== 'random' ? DATA.getTrait(opts.traitId) : DATA.pickTrait(seed, generation));
    var carryArcs = (carry && carry.arcs) ? clone(carry.arcs) : {};
    if (castFather) castFather.bond = 72;
    if (castMother) castMother.bond = 76;

    var S = {
      version: SAVE_VERSION,
      seed: seed,
      rngStep: 0,
      generation: generation,
      startMode: startMode,
      surname: surname,
      givenName: givenName,
      fullName: fullName,
      traitId: traitObj.id,
      traitName: traitObj.name,
      originId: origin.id,
      originName: (carry && carry.originName) ? carry.originName : origin.name,
      registry: carry ? (carry.registry || origin.registry) : origin.registry,
      gender: gender,
      heirRole: carry ? carry.heirRole : (gender === '女' ? '家中幼女' : '排行次子'),
      adYear: startAdYear,
      birthAdYear: birthAdYear,
      age: startAge,
      seasonIdx: 0,
      turn: 1,
      stage: startMode === 'establishment' ? 'choose_route' : 'childhood',
      route: null,
      routeName: '未立身',
      pivotedOnce: false,
      silver: startSilver,
      copper: startCopper,
      rice: startRice,
      land: startLand,
      debt: startDebt,
      health: startHealth,
      mood: 70,
      family: startFamily,
      skills: skills,
      examTier: 0,
      examMomentum: 0,
      examSchool: '',
      examBondedForTier: -1,
      officialRank: 0,
      politicsMerit: 0,
      isZhuangyuan: false,
      officialPost: '',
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
      masterpieces: [],
      workInProgress: null,
      familyLibrary: clone((carry && carry.familyLibrary) || []),
      historicalFriends: {},
      historyStances: [],
      cast: {
        father: castFather,
        mother: castMother,
        brother: hasBrother ? {
          role: '长兄',
          age: startAge + 3,
          alive: true,
          divided: false,
          bond: 68,
          status: '同灶帮扶',
          note: origin.brotherNote
        } : null,
        peer: {
          name: peerDef.name,
          gender: peerDef.gender,
          trait: peerDef.trait,
          role: '同里同龄故人',
          trust: 55,
          track: '待定',
          note: peerDef.baseNote
        }
      },
      spouse: null,
      formerSpouseName: '',
      widowedCount: 0,
      pendingBirth: false,
      birthAttempts: 0,
      children: [],
      heirPrep: { literacy: 0, craft: 0, farm: 0, health: 0, family: 0, martial: 0 },
      arcs: {
        poorScholar: null,
        heirloom: carryArcs.heirloom || null,
        rival: carryArcs.rival || null,
        courtship: null
      },
      flags: {},
      seenEvents: [],
      activeEvent: null,
      activeEventResult: null,
      turnSummary: null,
      lastTurnSummary: null,
      picks: [],
      apMax: startMode === 'establishment' ? 0 : 3,
      climate: DATA.pickClimate(startAdYear, seed),
      chronicle: [],
      ledger: [],
      lineageHistory: clone(opts.lineageHistory || []),
      carryNote: carry ? carry.summary : '',
      deathAge: 65,
      deathSummary: null
    };

    var baseRoll = DATA.hashStr(seed + '|lifespan|' + generation);
    S.deathAge = Math.round(60 + baseRoll * 15);

    S.chronicle.push({
      age: startAge,
      adYear: startAdYear,
      title: generation > 1 ? ('第' + generation + '代 · ' + fullName + '承继启程') : (startMode === 'childhood' ? (fullName + '降生江南') : (fullName + '十六岁立身')),
      detail: generation > 1
        ? (fullName + '以' + S.heirRole + '承接先辈家业（银' + S.silver + '两、钱' + S.copper + '文、米' + S.rice + '石、田' + S.land + '亩）。')
        : (fullName + '生于' + S.originName + '（' + origin.short + '），由此开启江南一生。')
    });

    return S;
  }

  function snapshotResources(S) {
    return {
      silver: S.silver,
      copper: S.copper,
      rice: S.rice,
      land: S.land,
      debt: S.debt,
      health: S.health,
      mood: S.mood,
      family: S.family,
      affection: (S.spouse && S.spouse.alive) ? S.spouse.affection : null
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

  function addReputation(S, diff) {
    S.reputation = clamp(Math.round((S.reputation || 0) + (diff || 0)), 0, 30);
  }

  function applyDelta(S, d) {
    if (!d) return;
    if (d.silver) {
      if (d.silver < 0) spendCopper(S, Math.round(-d.silver * 1000));
      else S.silver = Math.max(0, Math.round((S.silver || 0) + d.silver));
    }
    if (d.copper) {
      if (d.copper < 0) spendCopper(S, -d.copper);
      else S.copper = Math.max(0, Math.round((S.copper || 0) + d.copper));
    }
    if (d.rice) S.rice = Math.max(0, Math.round((S.rice || 0) + d.rice));
    if (d.land) S.land = Math.max(0, Math.round((S.land || 0) + d.land));
    if (d.debt) S.debt = roundDebt((S.debt || 0) + d.debt);
    if (d.health) S.health = clamp(Math.round((S.health == null ? 50 : S.health) + d.health), 0, 100);
    if (d.mood) S.mood = clamp(Math.round((S.mood == null ? 60 : S.mood) + d.mood), 0, 100);
    if (d.family) S.family = clamp(Math.round((S.family == null ? 50 : S.family) + d.family), 0, 100);
    if (d.reputation) addReputation(S, d.reputation);
  }

  // 理性自动粜余粮 -> 兑整银 -> 顺手清旧债（完整支持 0.5 两碎债，严格 1000文 = 1两守恒）
  function tidyCurrency(S, notes) {
    // 1. 先粜防虫余粮（家用谷仓常备约 10 石，超过 14 石自动粜出余粮换现防霉变）
    if (S.rice > 14) {
      var sell = S.rice - 10;
      if (sell > 0) {
        var price = (S.climate && S.climate.ricePrice) || 440;
        S.rice -= sell;
        S.copper += sell * price;
        if (notes) notes.push('谷仓满溢防霉粜出余粮' + sell + '石换铜钱' + (sell * price) + '文');
      }
    }
    // 2. 将多余铜钱兑存整银
    if (S.copper >= 2400) {
      var toSilver = Math.floor((S.copper - 1000) / 1000);
      if (toSilver > 0) {
        S.copper -= toSilver * 1000;
        S.silver += toSilver;
        if (notes) notes.push('将多余铜钱' + (toSilver * 1000) + '文兑存白银' + toSilver + '两');
      }
    }
    // 3. 留足 1500 文活钱缓冲后，顺手清偿整银与 0.5 两旧债
    if (S.debt > 0) {
      var liquid = S.silver * 1000 + S.copper;
      var spare = liquid - 1500;
      if (spare >= 500) {
        var payHalfUnits = Math.min(Math.round(S.debt * 2), Math.floor(spare / 500));
        if (payHalfUnits > 0) {
          var payDebt = payHalfUnits / 2;
          var payCost = payHalfUnits * 500;
          if (spendCopper(S, payCost)) {
            S.debt = roundDebt(S.debt - payDebt);
            if (notes) notes.push('顺手以余资清偿旧债' + payDebt + '两');
          }
        }
      }
    }
  }

  function renameChild(S, childIndex, newName) {
    if (!S || !S.children || !S.children[childIndex]) return false;
    var cleaned = sanitizeName(newName, '');
    if (!cleaned) return false;
    S.children[childIndex].name = cleaned;
    return true;
  }

  function identityLabel(S) {
    if (S.stage === 'childhood') {
      if (S.age >= 15) return S.registry + ' · ' + (S.gender === '女' ? '将及笄少女' : '将成丁少年');
      var childTag = S.originId === 'scholar' ? '书香' : (S.originId === 'artisan' ? '匠户' : (S.originId === 'military' ? '军户' : (S.originId === 'landowner' ? '殷实户' : '农家')));
      return S.registry + ' · ' + childTag + (S.gender === '女' ? '女童' : '孩提');
    }
    if (!S.route) return S.registry + ' · 待立身';
    if (S.route === 'scholar' || (S.gender === '男' && S.examTier >= 3)) {
      var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
      if ((S.officialRank || 0) >= 1) {
        var oObj = DATA.OFFICIAL_RANKS[Math.min(S.officialRank, DATA.OFFICIAL_RANKS.length - 1)];
        return S.registry + ' · ' + (S.isZhuangyuan ? '状元 · ' : '') + oObj.name;
      }
      if (S.officialPost) return S.registry + ' · ' + tier.name + '（' + S.officialPost + '）';
      if (S.examTier >= 3) return S.registry + ' · ' + tier.name + (S.taxExempt ? '（享优免）' : '');
      return S.registry + ' · ' + tier.name;
    }
    if (S.masterpieces && S.masterpieces.some(function (m) { return m.tier >= 3; }) && S.route !== 'military' && S.route !== 'daoist') {
      return S.registry + ' · 晚明一代大文豪' + (S.taxExempt ? '（享优免）' : '');
    }
    if (S.route === 'literati_lady') {
      var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
      return S.registry + ' · ' + lf.name + (S.taxExempt ? '（享乡望优免）' : '');
    }
    if (S.route === 'venture') {
      var vs = DATA.VENTURE_SCALES[Math.min(S.ventureScale || 0, DATA.VENTURE_SCALES.length - 1)];
      var vLabel = S.gender === '女' ? vs.name.replace('东家', '女东家').replace('机户', '女机户') : vs.name;
      return S.registry + ' · ' + vLabel;
    }
    if (S.route === 'daoist') {
      if ((S.daoLevel || 0) >= 28) return S.registry + ' · 太湖医仙 · 一代道祖（享优免）';
      if (S.daoTitle) return S.registry + ' · ' + S.daoTitle + '（享优免）';
      var roleD = S.gender === '女' ? '女冠' : '道士';
      return S.registry + ' · ' + (S.daoSect ? (S.daoSect.slice(2, 4) + roleD) : ('入山问道' + roleD));
    }
    if (S.route === 'military') {
      var ranks = DATA.getMilitaryRanks(S.gender);
      var mr = ranks[Math.min(S.militaryRank || 0, ranks.length - 1)];
      return S.registry + ' · ' + mr.name + (mr.exempt ? '（享优免）' : '');
    }
    var ladder = DATA.getRouteLadder(S);
    if (ladder) {
      return S.registry + ' · ' + ladder.current.replace(/（.*?）/g, '');
    }
    return S.registry + ' · 江南耕织户';
  }

  function deriveHeirOrigin(S) {
    if ((S.officialRank || 0) >= 3) return { originId: 'scholar', originName: S.registry + ' · 柱国重臣世家' };
    if ((S.militaryRank || 0) >= 6) return { originId: 'military', originName: S.registry + ' · 镇海名将侯府' };
    if (S.masterpieces && S.masterpieces.some(function (m) { return m.tier >= 3; })) return { originId: 'scholar', originName: S.registry + ' · 一代文宗世家' };
    if (S.examTier >= 5) return { originId: 'scholar', originName: S.registry + ' · 书香仕宦门第' };
    if (S.ladyFame >= 3) return { originId: 'scholar', originName: S.registry + ' · 江南诗礼文苑之家' };
    if (S.ventureScale >= 5 || S.silver >= 60) return { originId: 'landowner', originName: S.registry + ' · 江南首富海商门第' };
    if (S.ventureScale >= 3 || S.silver >= 25) return { originId: 'landowner', originName: S.registry + ' · 江南机户富商之家' };
    if (S.militaryRank >= 3) return { originId: 'military', originName: S.registry + ' · 东南武勋之家' };
    if (S.land >= 10) return { originId: 'landowner', originName: S.registry + ' · 殷实良田大户' };
    if (S.route === 'craft' && S.skills.craft >= 8) return { originId: S.originId === 'artisan' ? 'artisan' : 'landowner', originName: S.registry + ' · 市镇名匠手艺世家' };
    if (S.land >= 5) return { originId: 'landowner', originName: S.registry + ' · 自耕农家' };
    return { originId: S.originId, originName: S.originName };
  }

  function buildHeirCarry(S, selectedChildIndex, requestedGender) {
    var kids = S.children || [];
    var safeIdx = kids.length > 0 ? clamp(Number(selectedChildIndex) || 0, 0, kids.length - 1) : -1;
    var chosen = safeIdx >= 0 ? kids[safeIdx] : null;
    var shareDiv = kids.length >= 2 ? 2 : 1;

    var finalGender = chosen
      ? chosen.sex
      : (requestedGender === '女' || requestedGender === '男' ? requestedGender : S.gender);

    var heirRole;
    if (!chosen) {
      heirRole = finalGender === '女' ? '旁支嗣女' : '旁支继子';
    } else if (chosen.adopted) {
      heirRole = chosen.sex === '女' ? '过继嗣女' : '过继嗣子';
    } else if (kids.length === 1) {
      heirRole = chosen.sex === '女' ? '独女承家' : '独子承家';
    } else {
      heirRole = chosen.sex === '女' ? '析产爱女' : '析产次子';
    }

    var carrySilver = Math.max(0, Math.floor((S.silver || 0) / shareDiv));
    var carryCopper = Math.max(200, Math.floor((S.copper || 0) / shareDiv));
    var carryRice = Math.max(1, Math.floor((S.rice || 0) / shareDiv));
    var carryLand = Math.max(1, Math.floor((S.land || 0) / shareDiv));
    var carryDebt = roundDebt((S.debt || 0) / shareDiv);

    var derived = deriveHeirOrigin(S);
    var isBio = Boolean(chosen && !chosen.adopted);
    var heirBirthAdYear = isBio ? (S.birthAdYear + (chosen.bornAge || 24)) : null;

    var hasOtherParent = Boolean(S.spouse);
    var otherParentBirthAdYear = hasOtherParent ? (S.adYear - (S.spouse.age || S.age) + 1) : null;
    var otherParentDeathAge = hasOtherParent ? (S.spouse.alive ? (S.spouse.deathAge || 72) : (S.spouse.age || 60)) : null;

    var kidTraitMap = { bright: 'scholarly', diligent: 'steadfast', rebellious: 'bold', deft: 'ingenious', wayward: 'shrewd' };
    var heirTraitId = (chosen && chosen.personalityId && kidTraitMap[chosen.personalityId]) ? kidTraitMap[chosen.personalityId] : null;
    var carryArcs = {};
    if (S.arcs && S.arcs.heirloom && S.arcs.heirloom.status === 'kept') {
      carryArcs.heirloom = { status: 'kept', inherited: true, foundAge: 1, item: S.arcs.heirloom.item || '太湖青玉印', prevOwner: S.fullName };
    }
    if (S.arcs && S.arcs.rival && (S.arcs.rival.status === 'feud' || S.arcs.rival.status === 'evidence')) {
      carryArcs.rival = { status: S.arcs.rival.status, inherited: true, metAge: 1, name: S.arcs.rival.name || '赵虎', prevOwner: S.fullName };
    }

    var nextLib = clone(S.familyLibrary || []);
    (S.masterpieces || []).forEach(function (m) {
      if (m.tier >= 2) {
        nextLib.push({ title: m.title, genreName: m.genreName, author: S.fullName, gen: S.generation, tierLabel: m.tierLabel, legacySkill: m.legacySkill });
      }
    });
    if (nextLib.length > 8) nextLib = nextLib.slice(-8);

    return {
      originId: derived.originId,
      originName: derived.originName,
      registry: S.registry,
      surname: S.surname,
      givenName: chosen ? chosen.name : null,
      traitId: heirTraitId,
      arcs: carryArcs,
      familyLibrary: nextLib,
      heirRole: heirRole,
      gender: finalGender,
      isBiological: isBio,
      heirBirthAdYear: heirBirthAdYear,
      siblingCount: kids.length,
      silver: carrySilver,
      copper: carryCopper,
      rice: carryRice,
      land: carryLand,
      debt: carryDebt,
      prep: clone(S.heirPrep || { literacy: 0, craft: 0, farm: 0, health: 0, family: 0, martial: 0 }),
      prevGender: S.gender,
      prevFullName: S.fullName,
      prevRouteName: S.routeName || '耕织立家',
      prevIdentity: identityLabel(S),
      prevDeathAge: S.age,
      prevBirthAdYear: S.birthAdYear,
      prevDeathAdYear: S.adYear,
      hasOtherParent: hasOtherParent,
      otherParentName: hasOtherParent ? S.spouse.name : '',
      otherParentBirthAdYear: otherParentBirthAdYear,
      otherParentDeathAge: otherParentDeathAge,
      summary: '承接先辈「' + S.fullName + ' · ' + identityLabel(S) + '」家业：白银' + carrySilver + '两、铜钱' + carryCopper + '文、存米' + carryRice + '石、田' + carryLand + '亩' + (carryDebt > 0 ? ('（带旧债' + carryDebt + '两）') : '') + '。'
    };
  }

  function getStore() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('__ming_v2_probe__', '1');
        window.localStorage.removeItem('__ming_v2_probe__');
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
        summary: '第' + S.generation + '代 · ' + S.fullName + ' · ' + S.age + '岁' + (S.stage !== 'childhood' && S.stage !== 'choose_route' ? ('·' + DATA.getSeason(S.seasonIdx).name + '季') : '') + ' · ' + identityLabel(S) + '（银' + S.silver + ' 钱' + S.copper + ' 米' + S.rice + '）',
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
    if (!raw) {
      if (store.getItem(LEGACY_SAVE_KEY) || store.getItem('ming_v2_save_slot_1') || store.getItem('ming_v1_save_slot_1')) {
        return { ok: false, reason: 'legacy', msg: '检测到旧版存档，v4.0 全新升级为一年四季推进、真实明代科举大比历、12位历史名流、著书立说与六大传奇人生，请开启新人生体验完整内容。' };
      }
      return { ok: false, reason: 'empty' };
    }
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== SAVE_VERSION || !parsed.state) {
        store.setItem(BACKUP_KEY, raw);
        return { ok: false, reason: 'version_mismatch', msg: '存档版本不匹配，已自动备份原数据。' };
      }
      var issues = checkInvariants(parsed.state);
      if (issues.length) {
        store.setItem(BACKUP_KEY, raw);
        return { ok: false, reason: issues.join('; '), msg: '存档数据校验异常（' + issues[0] + '），已自动备份。' };
      }
      return { ok: true, summary: parsed.summary || '', state: parsed.state };
    } catch (e) {
      store.setItem(BACKUP_KEY, raw);
      return { ok: false, reason: 'corrupt_json', msg: '本地存档文件损坏，已备份以便排查。' };
    }
  }

  function clearSave() {
    var store = getStore();
    if (store) {
      store.removeItem(SAVE_KEY);
      store.removeItem(LEGACY_SAVE_KEY);
    }
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION,
    clamp: clamp,
    clone: clone,
    roundDebt: roundDebt,
    checkInvariants: checkInvariants,
    computeWealthTier: computeWealthTier,
    createInitialState: createInitialState,
    snapshotResources: snapshotResources,
    recordLedger: recordLedger,
    spendCopper: spendCopper,
    addReputation: addReputation,
    applyDelta: applyDelta,
    tidyCurrency: tidyCurrency,
    renameChild: renameChild,
    identityLabel: identityLabel,
    buildHeirCarry: buildHeirCarry,
    saveState: saveState,
    loadState: loadState,
    clearSave: clearSave
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_STATE = api;
})(typeof window !== 'undefined' ? window : globalThis);
