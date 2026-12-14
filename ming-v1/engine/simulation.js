(function (root) {
  'use strict';

  var DATA = (typeof module !== 'undefined' && module.exports)
    ? require('../data/world-data.js')
    : root.MING_V1_DATA;
  var EVENTS = (typeof module !== 'undefined' && module.exports)
    ? require('../data/events.js')
    : root.MING_V1_EVENTS;
  var STATE = (typeof module !== 'undefined' && module.exports)
    ? require('./state.js')
    : root.MING_V1_STATE;

  function nextRand(S) {
    S.rngStep = (S.rngStep || 0) + 1;
    return DATA.hashStr(S.seed + '|r|' + S.generation + '|' + S.rngStep);
  }

  function liquidCopper(S) {
    return (S.copper || 0) + (S.silver || 0) * 1000;
  }

  function hasCopper(S, n) {
    return liquidCopper(S) >= n;
  }

  // ═══ 唯一口径核心公式（v4.0 一年四季 + 明代真科举概率 + 六大传奇机制！） ═══

  function computeApMax(S) {
    if (S.stage === 'choose_route' || S.stage === 'death') return 0;
    if (S.stage === 'childhood') return S.health < 35 ? 2 : 3;
    if (S.health < 30 || S.mood < 25) return 1;
    if (S.stage === 'elder') {
      if (S.health >= 75) return 3;
      if (S.health >= 40) return 2;
      return 1;
    }
    return (S.health >= 60 && S.mood >= 55) ? 3 : 2;
  }

  function apReason(S) {
    if (S.stage === 'childhood') {
      return S.health < 35 ? '幼年体弱（<35），本程 2 点精力' : '幼年成长节点每程 3 点精力（16岁立身起进入一年四季逐季推进）';
    }
    if (S.health < 30) return '体魄重伤虚弱（<30），本季仅 1 点精力，亟须将养';
    if (S.mood < 25) return '心气低迷（<25），本季精力折损为 1 点，宜散心或访友宽怀';
    if (S.stage === 'elder') {
      return S.health >= 75 ? '老当益壮（体魄≥75），每季仍享 3 点充裕精力' : (S.health >= 40 ? '晚年稳健，每季 2 点精力（体魄≥75可享3点）' : '年迈体弱，本季 1 点精力');
    }
    return (S.health >= 60 && S.mood >= 55)
      ? '四季流年每季 3 点满精力（一年 12 点）：可兼顾主业、著书/立功与交游（体魄≥60且心气≥55维持）'
      : '本季 2 点精力（调养体魄≥60且心气≥55可恢复至 3 点满精力）';
  }

  // 幼年开蒙费：宗族和睦（义塾≥70）或寒门书香人家享 90 文义塾减免
  function computeStudyCost(S) {
    return (S.family >= 70 || S.originId === 'scholar') ? 90 : 150;
  }

  function hasHistoricalFriend(S, ids, minAff) {
    var hf = S.historicalFriends || {};
    var need = minAff || 50;
    for (var i = 0; i < ids.length; i++) {
      if (hf[ids[i]] && (hf[ids[i]].affinity || 0) >= need) return true;
    }
    return false;
  }

  // 严苛且真实的明代科举成算：普通苦读多止步秀才/举人；须文才+师承+名流知交+性情+天命方能中进士/夺状元！
  function computeExamProb(S) {
    var tier = DATA.EXAM_TIERS[Math.min(S.examTier || 0, DATA.EXAM_TIERS.length - 1)];
    if (!tier || !tier.nextExam) return 0;
    var trait = DATA.getTrait(S.traitId);
    var excessLit = Math.max(0, (S.skills.literacy || 0) - (tier.minLit || 0));
    var litRate = S.examTier >= 5 ? 0.014 : (S.examTier === 4 ? 0.018 : 0.036);
    var momCap = S.examTier >= 5 ? 0.06 : (S.examTier === 4 ? 0.08 : 0.18);
    var schoolMod = S.examSchool ? 0.03 : 0;
    var moodMod = S.mood >= 80 ? 0.02 : (S.mood < 35 ? -0.06 : 0);
    var famMod = S.family >= 75 ? 0.02 : 0;
    var spMod = (S.spouse && S.spouse.alive && S.spouse.scholarBonus) ? 0.04 : 0;
    var figMod = hasHistoricalFriend(S, ['wen_zhengming', 'zhang_juzheng', 'hai_rui', 'tang_xianzu', 'xu_guangqi', 'feng_menglong'], 45) ? 0.06 : 0;
    var libMod = (S.familyLibrary && S.familyLibrary.length > 0) ? 0.03 : 0;
    var hasEdge = figMod > 0 || (trait.examBonus || 0) >= 0.05 || libMod > 0;
    var cap = S.examTier >= 5 ? (hasEdge ? 0.24 : 0.11) : (S.examTier === 4 ? (hasEdge ? 0.30 : 0.16) : (S.examTier === 2 ? 0.52 : 0.65));
    var raw = tier.baseProb + excessLit * litRate + Math.min(momCap, S.examMomentum || 0) + schoolMod + spMod + moodMod + famMod + figMod + libMod + (trait.examBonus || 0);
    return STATE.clamp(raw, 0.04, cap);
  }

  function computeOfficialPromoteProb(S) {
    var curRank = S.officialRank || 0;
    var nextObj = DATA.OFFICIAL_RANKS[curRank + 1];
    if (!nextObj) return 0;
    var trait = DATA.getTrait(S.traitId);
    var excessPol = Math.max(0, (S.politicsMerit || 0) - nextObj.needPol);
    var figMod = hasHistoricalFriend(S, ['zhang_juzheng', 'hai_rui', 'xu_guangqi'], 45) ? 0.12 : 0;
    var zhuangyuanMod = S.isZhuangyuan ? 0.08 : 0;
    var baseP = curRank >= 3 ? 0.18 : 0.26;
    var raw = baseP + excessPol * 0.02 + Math.max(0, (S.reputation || 0) - nextObj.needRep) * 0.015 + figMod + zhuangyuanMod + (trait.examBonus || 0);
    return STATE.clamp(raw, 0.10, 0.72);
  }

  function computeLadyFameProb(S) {
    var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
    if (!lf || !lf.nextGoal) return 0;
    var trait = DATA.getTrait(S.traitId);
    var excessLit = Math.max(0, (S.skills.literacy || 0) - (lf.minLit || 0));
    var moodMod = S.mood >= 80 ? 0.04 : (S.mood < 35 ? -0.06 : 0);
    var famMod = S.family >= 75 ? 0.03 : 0;
    var spMod = (S.spouse && S.spouse.alive && S.spouse.scholarBonus) ? 0.05 : 0;
    var figMod = hasHistoricalFriend(S, ['wen_zhengming', 'tang_xianzu', 'feng_menglong', 'liu_rushi'], 45) ? 0.06 : 0;
    var bookMod = (S.masterpieces && S.masterpieces.length > 0) ? 0.06 : 0;
    var cap = (S.ladyFame || 0) >= 4 ? 0.56 : 0.78;
    var raw = lf.baseProb + excessLit * 0.042 + (S.examMomentum || 0) + spMod + moodMod + famMod + figMod + bookMod + (trait.examBonus || 0);
    return STATE.clamp(raw, 0.10, cap);
  }

  function computeBattleWinProb(S) {
    var trait = DATA.getTrait(S.traitId);
    var moodMod = S.mood >= 80 ? 0.04 : (S.mood < 35 ? -0.06 : 0);
    var figMod = hasHistoricalFriend(S, ['qi_jiguang', 'yuan_chonghuan', 'xu_guangqi'], 45) ? 0.07 : 0;
    return STATE.clamp(0.46 + (S.skills.martial || 0) * 0.032 + moodMod + figMod + (trait.riskBonus || 0), 0.26, 0.88);
  }

  function computeRepayAmount(S, alreadyPickedCount) {
    var remDebt = STATE.roundDebt((S.debt || 0) - (alreadyPickedCount || 0));
    if (remDebt <= 0) return 0;
    return Math.min(1, remDebt);
  }

  function computeExamBondCost(S) {
    var t = S.examTier || 0;
    if (t === 0) return 80;
    if (t === 1) return 100;
    if (t === 2) return 120;
    if (t === 4) return 180;
    return 240;
  }

  function computeLandBuyCost(S) {
    var l = S.land || 0;
    if (l >= 24) return 5000;
    if (l >= 12) return 4000;
    return 3000;
  }

  function computeActionCopperCost(S, actId, priorPicks) {
    priorPicks = priorPicks || [];
    switch (actId) {
      case 'ch_care_fine': return 40;
      case 'ch_herb': return 70;
      case 'ch_study': return computeStudyCost(S);
      case 'ch_craft': return S.originId === 'artisan' ? 0 : 35;
      case 'act_merchant_trade': return 180;
      case 'act_enroll_school': return 180;
      case 'act_exam_bond': return computeExamBondCost(S);
      case 'act_study_polish': return 35;
      case 'act_lady_polish': return 30;
      case 'act_exam_attempt': {
        var tier = DATA.EXAM_TIERS[Math.min(S.examTier || 0, DATA.EXAM_TIERS.length - 1)];
        return tier ? tier.cost : 0;
      }
      case 'act_lady_fame': {
        var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
        return lf ? lf.cost : 0;
      }
      case 'act_venture_expand_silk':
      case 'act_venture_expand_book':
      case 'act_venture_expand_tea':
        return 600;
      case 'act_venture_expand': {
        var ns = (S.ventureScale || 0) + 1;
        return ns === 1 ? 600 : (ns * 1200);
      }
      case 'act_venture_sea': return 2000;
      case 'act_sea_fleet': return 3000;
      case 'act_write_masterpiece': return 40;
      case 'act_official_promote': return 180;
      case 'act_repay_debt': {
        var prevRepay = priorPicks.filter(function (p) { return p === 'act_repay_debt'; }).length;
        var amt = computeRepayAmount(S, prevRepay);
        return Math.round(amt * 1000);
      }
      case 'act_buy_land': return computeLandBuyCost(S);
      case 'act_grain_buy': return ((S.climate && S.climate.ricePrice) || 350) * 2;
      case 'act_spouse_gift': return 60;
      case 'act_family_outing': return 45;
      case 'act_social': return 30;
      case 'act_elder_adopt': return 200;
      case 'act_elder_travel': return 90;
      default: return 0;
    }
  }

  function isMutuallyExclusive(a, b) {
    if ((a === 'act_dao_zhengyi' && b === 'act_dao_quanzhen') || (a === 'act_dao_quanzhen' && b === 'act_dao_zhengyi')) return true;
    var vStarts = ['act_venture_expand_silk', 'act_venture_expand_book', 'act_venture_expand_tea'];
    if (vStarts.indexOf(a) >= 0 && vStarts.indexOf(b) >= 0 && a !== b) return true;
    return false;
  }

  function getPendingBudget(S) {
    var picks = S.picks || [];
    var totalCost = 0;
    var usedAp = 0;
    for (var i = 0; i < picks.length; i++) {
      totalCost += computeActionCopperCost(S, picks[i], picks.slice(0, i));
      usedAp += 1;
    }
    var avail = liquidCopper(S);
    return {
      usedAp: usedAp,
      remainAp: Math.max(0, (S.apMax || 0) - usedAp),
      reservedCopper: totalCost,
      availCopper: avail,
      remainCopper: Math.max(0, avail - totalCost)
    };
  }

  function checkPickEligibility(S, actObj) {
    if (!actObj) return { ok: false, why: '无效行动' };
    if (actObj.isModalAction) {
      return { ok: Boolean(actObj.can), why: actObj.can ? '' : (actObj.why || '当前不可用') };
    }
    var picks = S.picks || [];
    var count = picks.filter(function (p) { return p === actObj.id; }).length;
    if (!actObj.can) return { ok: false, why: actObj.why || '条件不足' };
    if (actObj.once && count > 0) return { ok: false, why: '本程已选（再次点击可撤销）', alreadyPickedOnce: true };
    for (var i = 0; i < picks.length; i++) {
      if (isMutuallyExclusive(picks[i], actObj.id)) {
        return { ok: false, why: '与已选定方向互斥，先撤销原选项方可改选' };
      }
    }
    if (actObj.id === 'act_repay_debt') {
      var nextAmt = computeRepayAmount(S, count);
      if (nextAmt <= 0) return { ok: false, why: '已选次数足以清完当前全部旧债' };
    }
    var budget = getPendingBudget(S);
    if (budget.remainAp < (actObj.cost || 1)) {
      return { ok: false, why: '本程精力已满，可直接结算或点击已选卡撤销' };
    }
    var nextCost = computeActionCopperCost(S, actObj.id, picks);
    if (nextCost > budget.remainCopper) {
      return { ok: false, why: '计入已选支出后银钱不足（需 ' + nextCost + '文，余 ' + budget.remainCopper + '文）' };
    }
    return { ok: true, why: '' };
  }

  function revalidatePicks(S) {
    if (!S || !S.picks || !S.picks.length) return;
    var old = S.picks.slice();
    S.picks = [];
    var actions = getTurnActions(S);
    var map = {};
    actions.forEach(function (a) { map[a.id] = a; });
    for (var i = 0; i < old.length; i++) {
      var a = map[old[i]];
      if (a && checkPickEligibility(S, a).ok) {
        S.picks.push(old[i]);
      }
    }
  }

  function togglePick(S, actId) {
    if (!S || S.activeEvent || S.stage === 'choose_route' || S.stage === 'death') return { ok: false };
    var actions = getTurnActions(S);
    var act = actions.filter(function (a) { return a.id === actId; })[0];
    if (!act || act.isModalAction) return { ok: false };
    var existingIdx = S.picks.lastIndexOf(actId);
    // 若为限一次且已选，或精力已满且该卡已选，点击直接撤销（流畅不报错！）
    var budget = getPendingBudget(S);
    if (existingIdx >= 0 && (act.once || budget.remainAp < act.cost || !checkPickEligibility(S, act).ok)) {
      S.picks.splice(existingIdx, 1);
      revalidatePicks(S);
      return { ok: true, removed: true };
    }
    var elig = checkPickEligibility(S, act);
    if (!elig.ok) return { ok: false, why: elig.why };
    S.picks.push(actId);
    return { ok: true, added: true };
  }

  function syncMilitaryRank(S) {
    var ranks = DATA.getMilitaryRanks(S.gender);
    var best = 0;
    for (var i = 0; i < ranks.length; i++) {
      if ((S.militaryMerit || 0) >= ranks[i].needMerit) best = i;
    }
    if (best > (S.militaryRank || 0)) {
      S.militaryRank = best;
      var rObj = ranks[best];
      if (rObj.exempt) S.taxExempt = true;
      S.chronicle.push({
        age: S.age,
        adYear: S.adYear,
        title: '军功升迁 · ' + rObj.name,
        detail: S.age + '岁凭保境御侮战功升任「' + rObj.name + '」' + (rObj.exempt ? '，从此享优免礼遇！' : '。')
      });
    }
  }

  function makeEventCtx(S) {
    return {
      rand: function () { return nextRand(S); },
      spendCopper: function (amt) { return STATE.spendCopper(S, amt); },
      delta: function (d) { STATE.applyDelta(S, d); },
      addReputation: function (d) { STATE.addReputation(S, d); },
      updateAffection: function (diff) {
        if (!S.spouse || !S.spouse.alive) return;
        var curAff = S.spouse.affection == null ? 60 : S.spouse.affection;
        S.spouse.affection = STATE.clamp(Math.round(curAff + diff), 0, 100);
      },
      extendParentLife: function (whoKey, years) {
        var p = S.cast && S.cast[whoKey];
        if (p && p.alive) {
          p.deathAge = Math.min(88, (p.deathAge || 72) + (years || 5));
        }
      },
      syncMilitaryRank: function () { syncMilitaryRank(S); },
      addChronicle: function (title, detail) {
        S.chronicle.push({ age: S.age, adYear: S.adYear, title: title, detail: detail });
      },
      resolveBirth: function (careMode) {
        var r1 = nextRand(S);
        var r2 = nextRand(S);
        var affBoost = (S.spouse && S.spouse.affection >= 75) ? 0.08 : 0;
        var careBoost = careMode === 'grand' ? 0.08 : (careMode === 'warm' ? 0.05 : 0);
        var hasChildProb = S.age <= 36 ? Math.min(0.95, 0.80 + affBoost + careBoost)
          : (S.age <= 43 ? Math.min(0.84, 0.62 + affBoost + careBoost) : 0.44);
        S.pendingBirth = false;
        S.birthAttempts = (S.birthAttempts || 0) + 1;
        if (r1 < hasChildProb) {
          var isBoy = r2 < 0.52;
          var pool = isBoy ? DATA.BOY_NAMES : DATA.GIRL_NAMES;
          var name = pool[Math.floor(nextRand(S) * pool.length)];
          var kp = DATA.pickChildPersonality(S.seed + '|' + S.age, S.children.length);
          S.children.push({
            name: name,
            sex: isBoy ? '男' : '女',
            bornAge: S.age,
            aspiration: '襁褓幼童',
            personalityId: kp.id,
            personalityName: kp.name,
            adopted: false,
            married: false
          });
          if (S.rice >= 1) S.rice -= 1;
          var label = isBoy ? '喜添麟儿' : '喜得千金';
          S.chronicle.push({
            age: S.age,
            adYear: S.adYear,
            title: label + ' · ' + name,
            detail: S.age + '岁婚后添丁，得一' + (isBoy ? '男婴' : '女婴') + '，乳名「' + name + '」（性情：' + kp.name + '）。'
          });
          S.flags.lastBornChildIdx = S.children.length - 1;
          return '一声清亮啼哭响彻小院——' + label + '！暂取乳名「' + name + '」（' + (isBoy ? '男' : '女') + '，天性' + kp.name + '），全家喜不自胜！';
        }
        // 首胎未保住不再永久绝育：若尚在育龄且不足2次尝试，留待2年后仍有再孕机缘
        var canRetry = S.birthAttempts < 2 && (S.gender === '女' ? S.age <= 40 : S.age <= 46);
        if (canRetry) {
          S.flags.birthRetryAfter = S.age + 2;
        }
        STATE.applyDelta(S, { mood: -8, health: S.gender === '女' ? -6 : -2 });
        S.chronicle.push({
          age: S.age,
          adYear: S.adYear,
          title: '此胎未得保全',
          detail: S.age + '岁临盆辛苦未能保住孩儿，夫妻相拥宽慰，先养身子。'
        });
        return '产房熬了一整夜终究没留住孩儿，好在大人平安。' + (S.spouse ? S.spouse.name : '伴侣') + '与你相拥落泪，决定先细细养好身子' + (canRetry ? '，日后仍有添丁机缘。' : '。');
      },
      resolveAdditionalBirth: function () {
        var firstKid = S.children[0];
        var isBoy = firstKid.sex === '女' ? (nextRand(S) < 0.64) : (nextRand(S) < 0.42);
        var pool = isBoy ? DATA.BOY_NAMES : DATA.GIRL_NAMES;
        var used = S.children.map(function (c) { return c.name; });
        var avail = pool.filter(function (n) { return used.indexOf(n) < 0; });
        var name = (avail.length ? avail : pool)[Math.floor(nextRand(S) * (avail.length || pool.length))];
        var kp2 = DATA.pickChildPersonality(S.seed + '|kid2|' + S.age, S.children.length);
        S.children.push({
          name: name,
          sex: isBoy ? '男' : '女',
          bornAge: S.age,
          aspiration: '襁褓幼童',
          personalityId: kp2.id,
          personalityName: kp2.name,
          adopted: false,
          married: false
        });
        if (S.rice >= 1) S.rice -= 1;
        S.flags.lastBornChildIdx = S.children.length - 1;
        var elderTerm = firstKid.sex === '女' ? '姐姐' : '哥哥';
        S.chronicle.push({
          age: S.age,
          adYear: S.adYear,
          title: '再添新丁 · ' + name,
          detail: S.age + '岁家中再添一' + (isBoy ? '男' : '女') + '，取名「' + name + '」（性情：' + kp2.name + '），儿女成双。'
        });
        return '家中再添一' + (isBoy ? '男婴' : '女婴') + '，暂取名「' + name + '」（天性' + kp2.name + '）！' + elderTerm + firstKid.name + '凑在摇篮边笑个不停。';
      }
    };
  }

  function syncCastAging(S, yearsSpan, notes) {
    // 1. 父母真实年龄推进（寿命可被延医侍疾真实延长，寿终触发治丧守制事件！）
    ['father', 'mother'].forEach(function (k) {
      var p = S.cast && S.cast[k];
      if (!p || !p.alive) return;
      p.age = (p.age || 40) + yearsSpan;
      if (p.age >= (p.deathAge || 72)) {
        p.alive = false;
        p.status = '已辞世';
        p.note = '享年' + p.age + '岁安详辞世，清明重阳坟前常留一柱香火。';
        notes.push((k === 'father' ? '父亲' : '母亲') + '年迈辞世（享年' + p.age + '岁）');
        STATE.applyDelta(S, { mood: -10 });
        S.chronicle.push({
          age: S.age,
          adYear: S.adYear,
          title: '送别' + (k === 'father' ? '老父' : '慈母'),
          detail: S.age + '岁，' + (k === 'father' ? '父亲' : '母亲') + '享年' + p.age + '岁辞世。'
        });
        if (!S.flags.pendingParentFuneral && S.stage !== 'childhood' && S.stage !== 'choose_route') {
          S.flags.pendingParentFuneral = k;
        }
      } else if (p.age >= 60) {
        p.status = k === 'father' ? '年迈体衰' : '两鬓斑白';
      }
    });

    // 2. 长兄年龄推进
    if (S.cast && S.cast.brother && S.cast.brother.alive) {
      S.cast.brother.age = (S.cast.brother.age || (S.age + 3)) + yearsSpan;
      if (S.cast.brother.age >= 74) {
        S.cast.brother.alive = false;
        S.cast.brother.status = '已辞世';
      } else if (S.cast.brother.divided) {
        S.cast.brother.status = '分家另过';
      }
    }

    // 3. 配偶真实年龄推进（绝不出现 129 岁永生配偶！）
    if (S.spouse && S.spouse.alive) {
      S.spouse.age = (S.spouse.age || S.age) + yearsSpan;
      if (S.spouse.age >= (S.spouse.deathAge || 72)) {
        S.spouse.alive = false;
        S.pendingBirth = false;
        S.widowedCount = (S.widowedCount || 0) + 1;
        S.formerSpouseName = S.spouse.name;
        STATE.applyDelta(S, { mood: -14 });
        notes.push((S.gender === '女' ? '夫君' : '妻室') + S.spouse.name + '享年' + S.spouse.age + '岁辞世');
        S.chronicle.push({
          age: S.age,
          adYear: S.adYear,
          title: '悼亡伴侣 · ' + S.spouse.name,
          detail: S.age + '岁，携手相伴多年的' + S.spouse.name + '（享年' + S.spouse.age + '岁）先你而去。'
        });
        if (!S.flags.pendingSpouseBereavement) {
          S.flags.pendingSpouseBereavement = true;
        }
      }
    }

    // 4. 全部儿女随真实年龄平滑更新成长阶段
    (S.children || []).forEach(function (c) {
      var cAge = Math.max(0, S.age - (c.bornAge || S.age));
      if (c.married) {
        c.aspiration = c.sex === '女' ? '已出阁成家' : '已娶妻立户';
      } else if (cAge >= 18 && (c.aspiration === '襁褓幼童' || c.aspiration === '蒙童成长' || c.aspiration === '少年向学')) {
        c.aspiration = '已成丁帮家';
      } else if (cAge >= 13 && (c.aspiration === '襁褓幼童' || c.aspiration === '蒙童成长')) {
        c.aspiration = '少年向学';
      } else if (cAge >= 6 && c.aspiration === '襁褓幼童') {
        c.aspiration = '蒙童成长';
      }
    });

    // 5. 若首胎流产且已过调养期、仍在育龄，重新恢复待育机会
    if (S.spouse && S.spouse.alive && S.children.length === 0 && !S.pendingBirth && S.flags.birthRetryAfter && S.age >= S.flags.birthRetryAfter) {
      var maxFertile = S.gender === '女' ? 43 : 49;
      if (S.age <= maxFertile) {
        S.pendingBirth = true;
        S.flags.birthRetryAfter = 0;
        // 允许 evt_newlywed_childbirth 再次触发（最多一次重试）
        var idx = S.seenEvents.indexOf('evt_newlywed_childbirth');
        if (idx >= 0) S.seenEvents.splice(idx, 1);
      }
    }
  }

  function getMatchmakingCandidates(S) {
    var list = S.gender === '女'
      ? DATA.SPOUSE_CANDIDATES.female_seeking_husband
      : DATA.SPOUSE_CANDIDATES.male_seeking_wife;
    var picked = [];
    var offset = Math.floor(DATA.hashStr(S.seed + '|match|' + S.age + '|' + (S.widowedCount || 0)) * list.length);
    for (var i = 0; i < Math.min(3, list.length); i++) {
      var cand = list[(offset + i) % list.length];
      var prob = 0.56
        + (S.examTier >= 3 ? 0.22 : (S.examTier >= 1 ? 0.10 : 0))
        + (S.ladyFame >= 2 ? 0.16 : 0)
        + (S.ventureScale >= 2 ? 0.16 : 0)
        + (S.militaryRank >= 2 ? 0.14 : 0)
        + (S.land >= 6 ? 0.08 : 0)
        + (S.family >= 75 ? 0.06 : (S.family < 35 ? -0.06 : 0))
        + (S.reputation >= 8 ? 0.06 : 0)
        - (S.debt >= 3 ? 0.12 : 0);
      var hasCourt = Boolean(S.arcs && S.arcs.courtship && S.arcs.courtship.metId === cand.id);
      if (hasCourt) prob += 0.16;
      prob = STATE.clamp(Math.round(prob * 100), 36, 96);
      picked.push({
        id: cand.id,
        name: cand.name,
        surname: cand.surname,
        origin: cand.origin,
        trait: cand.trait,
        personality: cand.personality,
        likes: cand.likes,
        courted: hasCourt,
        giftCostCopper: cand.giftCostCopper,
        dowryCopper: cand.dowryCopper,
        copperBonus: cand.copperBonus,
        riceBonus: cand.riceBonus,
        scholarBonus: cand.scholarBonus,
        healthBonus: cand.healthBonus || 0,
        probPct: prob,
        canAfford: hasCopper(S, cand.giftCostCopper)
      });
    }
    return picked;
  }

  function marryCandidate(S, candidateId) {
    if (S.spouse && S.spouse.alive) return { ok: false, msg: '你已成家立室。' };
    if (S.daoSect === '武当全真派') return { ok: false, msg: '武当全真派清修持戒，不涉世俗婚嫁。' };
    if (S.flags.matchAttemptTurn === S.turn) return { ok: false, msg: '本程已经托媒议过一回亲，待下一程再相看。' };
    var cands = getMatchmakingCandidates(S);
    var cand = cands.filter(function (c) { return c.id === candidateId; })[0];
    if (!cand) return { ok: false, msg: '未找到该相看对象。' };
    if (!hasCopper(S, cand.giftCostCopper)) return { ok: false, msg: '银钱不足备礼（需' + cand.giftCostCopper + '文）。' };
    S.flags.matchAttemptTurn = S.turn;

    var isRemarry = Boolean(S.widowedCount > 0 || (S.spouse && !S.spouse.alive));
    var isF = S.gender === '女';
    var costWord = isF ? '备嫁妆' : '下聘礼';
    var returnWord = isF ? '男方纳聘礼金' : '女方陪嫁奁产';

    var before = STATE.snapshotResources(S);
    STATE.spendCopper(S, cand.giftCostCopper);
    var roll = nextRand(S) * 100;
    if (roll < cand.probPct) {
      var spAge = STATE.clamp(S.age + Math.round((nextRand(S) - 0.5) * 4), 17, 68);
      var spDeath = Math.max(spAge + 14, Math.round(64 + nextRand(S) * 16));
      S.spouse = {
        id: cand.id,
        name: cand.name,
        surname: cand.surname,
        origin: cand.origin,
        trait: cand.trait,
        personality: cand.personality,
        likes: cand.likes,
        copperBonus: cand.copperBonus,
        riceBonus: cand.riceBonus,
        scholarBonus: cand.scholarBonus,
        healthBonus: cand.healthBonus || 0,
        affection: cand.courted ? 74 : 64,
        marriedAge: S.age,
        age: spAge,
        deathAge: spDeath,
        alive: true,
        remarried: isRemarry
      };
      var canBearAge = (isF ? S.age <= 44 : S.age <= 50) && (S.children.length === 0);
      S.pendingBirth = canBearAge;
      STATE.applyDelta(S, { copper: cand.dowryCopper, family: 8, mood: 12 });
      S.chronicle.push({
        age: S.age,
        adYear: S.adYear,
        title: (isRemarry ? '续弦重结良缘 · ' : '成家立室 · ') + cand.name,
        detail: S.age + '岁与' + cand.origin + cand.name + '（' + cand.trait + '，' + spAge + '岁）喜结连理，' + costWord + cand.giftCostCopper + '文、收' + returnWord + cand.dowryCopper + '文。'
      });
      STATE.recordLedger(S, (isRemarry ? '续结良缘 · ' : '成婚大喜 · ') + cand.name, before, costWord + '-' + cand.giftCostCopper + '文，收' + returnWord + '+' + cand.dowryCopper + '文');
      revalidatePicks(S);
      return {
        ok: true,
        married: true,
        msg: '两家喜结良缘！与' + cand.name + '（' + cand.trait + '，' + spAge + '岁）拜堂成亲，' + costWord + '-' + cand.giftCostCopper + '文、得' + returnWord + '+' + cand.dowryCopper + '文、家族+8、心气+12。' + (canBearAge ? '新婚燕尔，往后多陪伴谈心增进情分，来年自渐有添丁喜信。' : '彼此相伴扶持，从此灯前冷暖有人知。')
      };
    }
    var refund = Math.round(cand.giftCostCopper * 0.6);
    STATE.applyDelta(S, { copper: refund, mood: -2 });
    STATE.recordLedger(S, '议亲未成 · ' + cand.name, before, '媒人退回六成礼钱+' + refund + '文');
    revalidatePicks(S);
    return {
      ok: true,
      married: false,
      msg: '两家八字与时机暂未合拍，媒人退回六成礼钱（+' + refund + '文），不妨充实家底或下程再相看。'
    };
  }

  function chooseRoute(S, routeId) {
    var list = DATA.getRoutesForGender(S.gender);
    var picked = list.filter(function (r) { return r.id === routeId; })[0];
    if (!picked) return false;
    S.route = picked.id;
    S.routeName = picked.name;
    S.stage = 'youth';
    S.seasonIdx = 0;
    S.apMax = computeApMax(S);
    var p = S.cast.peer;
    p.track = routeId === 'merchant' ? '留乡教蒙童' : (routeId === 'farming' ? '运河商号跑单' : '市镇织坊营生');
    p.note = '同里同甲故人，十六岁走上了「' + p.track + '」的平行人生，将在中年与晚年与你重逢。';
    S.chronicle.push({
      age: S.age,
      adYear: S.adYear,
      title: '十六岁立身 · ' + picked.name,
      detail: '十六岁定下人生方向：' + picked.name + '。'
    });
    S.picks = [];
    S.turnSummary = null;
    S.activeEvent = null;
    S.activeEventResult = null;
    return true;
  }

  // 中年转行改道（24-48岁每人有一次真转折机会：弃儒就贾 / 积资开坊 / 归田守业 / 入山问道等）
  function pivotRoute(S, newRouteId) {
    if (!S || S.pivotedOnce || S.stage !== 'adult' || S.age < 24 || S.age > 50) {
      return { ok: false, msg: '当前阶段不可改弦易辙。' };
    }
    if (newRouteId === S.route) return { ok: false, msg: '你当前已在这条路上。' };
    var list = DATA.getRoutesForGender(S.gender);
    var target = list.filter(function (r) { return r.id === newRouteId; })[0];
    if (!target) return { ok: false, msg: '未找到该目标路径。' };

    var oldName = S.routeName;
    S.route = target.id;
    S.routeName = target.name;
    S.pivotedOnce = true;
    // 若已婚转修道，自动归入允许火居成家的龙虎正一派
    if (newRouteId === 'daoist' && S.spouse && S.spouse.alive && !S.daoSect) {
      S.daoSect = '龙虎正一派';
      S.daoLevel = Math.max(1, S.daoLevel || 0);
    }
    STATE.applyDelta(S, { mood: 6 });
    S.chronicle.push({
      age: S.age,
      adYear: S.adYear,
      title: '中年转行 · ' + target.name,
      detail: S.age + '岁审时度势，由「' + oldName + '」改道「' + target.name + '」，开启半生新章。'
    });
    S.picks = [];
    return { ok: true, msg: '已由「' + oldName + '」改道「' + target.name + '」！此前积攒的田产、功名、技能与声望全数保留。' };
  }

  // ═══ 活人关系网：每程免费亲探 1 位至亲故人 / 教导儿女（不占主业精力，让 NPC 真正活起来！） ═══
  function getVisitableNpcs(S) {
    if (!S || S.stage === 'choose_route' || S.stage === 'death' || S.stage === 'childhood') return [];
    var list = [];
    if (S.cast && S.cast.father && S.cast.father.alive) {
      list.push({
        id: 'father',
        name: S.cast.father.role + '（' + (S.cast.father.age || 50) + '岁）',
        tag: '情分 ' + (S.cast.father.bond || 72),
        desc: '登门奉茶捶背、细说近况；亲情深厚（≥90）可替老父宽心延寿。',
        effectText: '父子/女情分+8 · 家族+3 · 心气+4'
      });
    }
    if (S.cast && S.cast.mother && S.cast.mother.alive) {
      list.push({
        id: 'mother',
        name: S.cast.mother.role + '（' + (S.cast.mother.age || 48) + '岁）',
        tag: '情分 ' + (S.cast.mother.bond || 76),
        desc: '陪母亲灶下话家常、喝一碗热汤，听几句贴心叮嘱。',
        effectText: '母子/女情分+8 · 家族+3 · 体魄+2 · 心气+4'
      });
    }
    if (S.cast && S.cast.brother && S.cast.brother.alive) {
      list.push({
        id: 'brother',
        name: '长兄（' + (S.cast.brother.age || (S.age + 3)) + '岁）',
        tag: '情分 ' + (S.cast.brother.bond || 68),
        desc: '提壶清茶寻长兄叙旧，互通田产市集门路，兄弟守望相助。',
        effectText: '手足情分+8 · 家族+3 · 偶得贴补或行情+50文'
      });
    }
    if (S.spouse && S.spouse.alive) {
      list.push({
        id: 'spouse',
        name: (S.gender === '女' ? '夫君' : '妻室') + ' · ' + S.spouse.name,
        tag: '情分 ' + (S.spouse.affection || 60) + '/100',
        desc: '放下营生与伴侣灯下交心，听听对方近来心事与盼头。',
        effectText: '夫妻情分+6 · 心气+5'
      });
    }
    if (S.cast && S.cast.peer) {
      list.push({
        id: 'peer',
        name: '同龄故人 · ' + S.cast.peer.name,
        tag: '情谊 ' + (S.cast.peer.trust || 55),
        desc: '去河埠茶肆会会发小，打听江南四乡行情与官府风声。',
        effectText: '故人情谊+8 · 铜钱+45（市集风声）· 心气+4'
      });
    }
    (S.children || []).forEach(function (c, idx) {
      var cAge = Math.max(0, S.age - (c.bornAge || S.age));
      if (cAge >= 5 && cAge <= 22) {
        var isWayward = c.personalityId === 'wayward';
        list.push({
          id: 'child_' + idx,
          name: (c.sex === '女' ? '爱女' : '爱子') + ' · ' + c.name + '（' + cAge + '岁 · ' + (c.personalityName || '成长中') + '）',
          tag: isWayward ? '亟须管教' : '亲授家风',
          desc: isWayward ? '耐着性子与孩子深谈规劝，有望改掉散漫贪玩习气！' : '灯下亲授识字算账或做人道理，稳步厚植下一代开局底子。',
          effectText: isWayward ? '高几率改「散漫贪玩」为「勤谨务实」· 家族+4' : '家族+3 · 心气+4 · 惠及下代底子'
        });
      }
    });
    return list;
  }

  function visitNpc(S, targetId) {
    if (!S || S.stage === 'choose_route' || S.stage === 'death' || S.stage === 'childhood') {
      return { ok: false, msg: '当前阶段不可外出拜访。' };
    }
    if (S.flags.visitedTurn === S.turn) {
      return { ok: false, msg: '本程已经探望过亲友，待下一程再登门走动。' };
    }
    var trait = DATA.getTrait(S.traitId);
    var bondBoost = trait.id === 'chivalrous' ? 11 : 8;
    S.flags.visitedTurn = S.turn;

    if (targetId === 'father' && S.cast.father && S.cast.father.alive) {
      S.cast.father.bond = STATE.clamp((S.cast.father.bond || 72) + bondBoost, 0, 100);
      STATE.applyDelta(S, { family: 3, mood: 4 });
      if (S.cast.father.bond >= 90 && !S.flags.fatherVisitLongevity) {
        S.flags.fatherVisitLongevity = true;
        S.cast.father.deathAge = Math.min(88, (S.cast.father.deathAge || 72) + 3);
        return { ok: true, msg: '你陪父亲喝茶话旧、细心捶背，老人眉开眼笑精神大振（亲情 ' + S.cast.father.bond + '，老父更添寿元！家族+3、心气+4）。' };
      }
      return { ok: true, msg: '你登门探望父亲奉茶叙旧，老人连夸你懂事周全（情分 ' + S.cast.father.bond + ' · 家族+3 · 心气+4）。' };
    }
    if (targetId === 'mother' && S.cast.mother && S.cast.mother.alive) {
      S.cast.mother.bond = STATE.clamp((S.cast.mother.bond || 76) + bondBoost, 0, 100);
      STATE.applyDelta(S, { family: 3, health: 2, mood: 4 });
      if (S.cast.mother.bond >= 92 && !S.flags.motherVisitLongevity) {
        S.flags.motherVisitLongevity = true;
        S.cast.mother.deathAge = Math.min(88, (S.cast.mother.deathAge || 74) + 3);
        return { ok: true, msg: '你在灶下帮母亲择菜谈心，喝了一碗热腾腾的姜枣汤，慈母宽怀大悦（亲情 ' + S.cast.mother.bond + '，延年安康！体魄+2、家族+3）。' };
      }
      return { ok: true, msg: '你陪母亲说了半晌家常，临走还塞给你两块热桂花糕（情分 ' + S.cast.mother.bond + ' · 体魄+2 · 家族+3 · 心气+4）。' };
    }
    if (targetId === 'brother' && S.cast.brother && S.cast.brother.alive) {
      S.cast.brother.bond = STATE.clamp((S.cast.brother.bond || 68) + bondBoost, 0, 100);
      STATE.applyDelta(S, { family: 3, copper: 50, mood: 3 });
      return { ok: true, msg: '与长兄围桌小酌叙旧，兄长顺手告诉了你一桩集市俏货门路（情分 ' + S.cast.brother.bond + ' · 铜钱+50 · 家族+3）。' };
    }
    if (targetId === 'spouse' && S.spouse && S.spouse.alive) {
      var curA = S.spouse.affection == null ? 60 : S.spouse.affection;
      S.spouse.affection = STATE.clamp(curA + 6, 0, 100);
      STATE.applyDelta(S, { mood: 5 });
      return { ok: true, msg: '夜灯下你替' + S.spouse.name + '斟满热茶，两人细说近来心事，屋里满是温情（夫妻情分+6 → ' + S.spouse.affection + '/100 · 心气+5）。' };
    }
    if (targetId === 'peer' && S.cast.peer) {
      S.cast.peer.trust = STATE.clamp((S.cast.peer.trust || 55) + bondBoost, 0, 100);
      STATE.applyDelta(S, { copper: 45, mood: 4 });
      return { ok: true, msg: '你在河埠茶肆找到发小' + S.cast.peer.name + '聊了半个时辰，打听到不少四乡米布行情（情谊 ' + S.cast.peer.trust + ' · 铜钱+45 · 心气+4）。' };
    }
    if (targetId && targetId.indexOf('child_') === 0) {
      var idx = Number(targetId.slice(6));
      var kid = S.children && S.children[idx];
      if (kid) {
        STATE.applyDelta(S, { family: 3, mood: 4 });
        if (kid.personalityId === 'wayward' && nextRand(S) < 0.72) {
          kid.personalityId = 'diligent';
          kid.personalityName = '勤谨务实';
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '春风化雨教子成材', detail: S.age + '岁耐心规劝' + kid.name + '，使其改去贪玩习气、转为勤谨务实。' });
          return { ok: true, msg: '你一番掏心窝的长谈让' + kid.name + '红了眼眶，从此收心向实——性情已由「散漫贪玩」转为「勤谨务实」！' };
        }
        S.heirPrep.family = Math.min(10, (S.heirPrep.family || 0) + 1);
        if (kid.personalityId === 'bright') S.heirPrep.literacy = Math.min(3, (S.heirPrep.literacy || 0) + 1);
        else if (kid.personalityId === 'deft') S.heirPrep.craft = Math.min(3, (S.heirPrep.craft || 0) + 1);
        else S.heirPrep.farm = Math.min(3, (S.heirPrep.farm || 0) + 1);
        return { ok: true, msg: '你在灯下耐心教导' + kid.name + '（' + (kid.personalityName || '勤学') + '），孩儿听得连连点头，家风底子更厚实了（家族+3 · 心气+4 · 惠及下代）！' };
      }
    }
    S.flags.visitedTurn = -1;
    return { ok: false, msg: '未找到该亲友。' };
  }

  // ═══ 12 位真实明代历史名流交游（严格按在世年代开放，与亲友拜访共享每季 1 次机会） ═══
  function getAvailableHistoricalFigures(S) {
    if (!S || S.stage === 'choose_route' || S.stage === 'death' || S.stage === 'childhood') return [];
    var hf = S.historicalFriends || {};
    return DATA.getActiveHistoricalFigures(S.adYear).map(function (fig) {
      var rec = hf[fig.id] || { affinity: 0 };
      return {
        id: fig.id,
        name: fig.name,
        title: fig.title,
        activeSpan: fig.startYear + '–' + fig.endYear,
        cost: fig.cost,
        canAfford: hasCopper(S, fig.cost),
        bio: fig.bio,
        giftText: fig.giftText,
        affinity: rec.affinity || 0,
        tierText: (rec.affinity || 0) >= 75 ? '莫逆之交' : ((rec.affinity || 0) >= 45 ? '忘年知交' : ((rec.affinity || 0) > 0 ? '已有交情' : '素昧平生'))
      };
    });
  }

  function meetHistoricalFigure(S, figId) {
    if (!S || S.stage === 'choose_route' || S.stage === 'death' || S.stage === 'childhood') {
      return { ok: false, msg: '当前阶段不可外出拜会名流。' };
    }
    if (S.flags.visitedTurn === S.turn) {
      return { ok: false, msg: '本季已经走动拜会过亲友或名流，待下季再登门。' };
    }
    var active = DATA.getActiveHistoricalFigures(S.adYear);
    var fig = active.filter(function (f) { return f.id === figId; })[0];
    if (!fig) return { ok: false, msg: '该历史人物当前年份未在江南活跃。' };
    if (!STATE.spendCopper(S, fig.cost)) {
      return { ok: false, msg: '束脩茶礼不足' + fig.cost + '文。' };
    }
    S.flags.visitedTurn = S.turn;
    if (!S.historicalFriends) S.historicalFriends = {};
    if (!S.historicalFriends[fig.id]) S.historicalFriends[fig.id] = { affinity: 0, metYear: S.adYear };
    var prevAff = S.historicalFriends[fig.id].affinity || 0;
    var trait = DATA.getTrait(S.traitId);
    var addAff = trait.id === 'chivalrous' || trait.id === 'scholarly' ? 28 : 24;
    var newAff = STATE.clamp(prevAff + addAff, 0, 100);
    S.historicalFriends[fig.id].affinity = newAff;

    var gainNote = '';
    if (fig.focus === 'literacy') {
      S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 1);
      S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.04);
      STATE.applyDelta(S, { mood: 6, reputation: 1 });
      gainNote = '文才+1、应试/扬名火候+4%、商誉+1';
    } else if (fig.focus === 'martial') {
      S.skills.martial = Math.min(15, (S.skills.martial || 0) + 1);
      S.militaryMerit = (S.militaryMerit || 0) + 2;
      syncMilitaryRank(S);
      STATE.applyDelta(S, { mood: 6 });
      gainNote = '武艺+1、军功+2';
    } else if (fig.focus === 'politics') {
      S.politicsMerit = (S.politicsMerit || 0) + 2;
      S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.04);
      STATE.applyDelta(S, { family: 3, mood: 5, reputation: 1 });
      gainNote = '政绩+2、仕途/应试+4%、家族+3';
    } else if (fig.focus === 'craft') {
      S.skills.craft = Math.min(15, (S.skills.craft || 0) + 1);
      S.skills.farm = Math.min(15, (S.skills.farm || 0) + 1);
      S.politicsMerit = (S.politicsMerit || 0) + 1;
      STATE.applyDelta(S, { reputation: 1, mood: 5 });
      gainNote = '手艺+1、农事+1、政绩+1、商誉+1';
    } else if (fig.focus === 'dao') {
      S.daoLevel = (S.daoLevel || 0) + 2;
      STATE.applyDelta(S, { health: 5, mood: 5 });
      gainNote = '道行+2、体魄+5、心气+5';
    } else {
      STATE.applyDelta(S, { mood: 8, health: 4, reputation: 1 });
      gainNote = '心气+8、体魄+4、商誉+1';
    }

    // 若正在写对应领域书稿，名流亲赠指点甚至允诺作序！
    var prefaceNote = '';
    if (S.workInProgress && newAff >= 45) {
      var genre = DATA.getBookGenre(S.workInProgress.genreId);
      if (genre && genre.mentorIds.indexOf(fig.id) >= 0 && !S.workInProgress.prefaceBy) {
        S.workInProgress.prefaceBy = fig.name;
        S.workInProgress.quality = (S.workInProgress.quality || 0) + 18;
        prefaceNote = '！更得' + fig.name + '欣然允诺为你的书稿《' + S.workInProgress.title + '》亲笔作序！';
      }
    }

    if (prevAff < 75 && newAff >= 75) {
      S.chronicle.push({
        age: S.age,
        adYear: S.adYear,
        title: '与' + fig.name + '结为莫逆之交',
        detail: S.age + '岁与当代名流' + fig.name + '（' + fig.title + '）论道交心、结为生死知己。'
      });
    } else if (prevAff === 0) {
      S.chronicle.push({
        age: S.age,
        adYear: S.adYear,
        title: '初会名流 · ' + fig.name,
        detail: S.age + '岁备礼拜会' + fig.name + '（' + fig.title + '），畅谈半日大受启发。'
      });
    }
    return {
      ok: true,
      msg: '备礼' + fig.cost + '文拜会「' + fig.name + '（' + fig.title + '）」：' + gainNote + '，情谊升至 ' + newAff + '/100' + prefaceNote
    };
  }

  // ═══ 著书立说系统（男女全线皆可撰写传世名著，凭才学/阅历/名流作序/概率冲一代大文豪！） ═══
  function getAvailableBookGenres(S) {
    if (!S || S.stage === 'childhood' || S.stage === 'choose_route' || S.stage === 'death') return [];
    return DATA.BOOK_GENRES.map(function (g) {
      var curVal = g.needStat === 'dao' ? (S.daoLevel || 0) : ((S.skills && S.skills[g.needStat]) || 0);
      var statLabel = g.needStat === 'literacy' ? '文才' : (g.needStat === 'craft' ? '手艺' : '道行');
      return {
        id: g.id,
        name: g.name,
        desc: g.desc,
        needText: '需' + statLabel + '≥' + g.needVal + '（当前 ' + curVal + '）',
        can: curVal >= g.needVal,
        sampleTitle: DATA.randomBookTitle(g.id, S.seed + '|' + S.turn + '|' + g.id)
      };
    });
  }

  function startMasterpiece(S, genreId, customTitle) {
    if (!S || S.stage === 'childhood' || S.stage === 'choose_route' || S.stage === 'death') {
      return { ok: false, msg: '当前阶段不可开题著书。' };
    }
    if (S.workInProgress) {
      return { ok: false, msg: '案头已有未完书稿《' + S.workInProgress.title + '》，请先打磨刊行。' };
    }
    var g = DATA.getBookGenre(genreId);
    var curVal = g.needStat === 'dao' ? (S.daoLevel || 0) : ((S.skills && S.skills[g.needStat]) || 0);
    if (curVal < g.needVal) {
      return { ok: false, msg: '根底尚浅，暂不足以立项撰写「' + g.name + '」。' };
    }
    var cleaned = String(customTitle || '').replace(/[《》<>"'&]/g, '').trim().slice(0, 12);
    var title = cleaned || DATA.randomBookTitle(g.id, S.seed + '|title|' + S.turn);
    // 检查是否已有对应名流知交直接作序！
    var prefaceBy = '';
    var initQ = 10;
    var hf = S.historicalFriends || {};
    for (var i = 0; i < g.mentorIds.length; i++) {
      var mid = g.mentorIds[i];
      if (hf[mid] && (hf[mid].affinity || 0) >= 45) {
        var fObj = DATA.getHistoricalFigure(mid);
        if (fObj) { prefaceBy = fObj.name; initQ += 18; break; }
      }
    }
    S.workInProgress = {
      title: title,
      genreId: g.id,
      genreName: g.name,
      legacySkill: g.legacySkill,
      progress: 0,
      maxProgress: 4,
      quality: initQ,
      prefaceBy: prefaceBy,
      startAge: S.age
    };
    return {
      ok: true,
      msg: '已立项起草《' + title + '》（' + g.name + '）！此后每季可在「著书立说」挑灯润色（满 4 季雕版刊行）' + (prefaceBy ? ('，已获' + prefaceBy + '应允作序！') : '。')
    };
  }

  function publishMasterpiece(S, logs) {
    var wip = S.workInProgress;
    if (!wip) return;
    var g = DATA.getBookGenre(wip.genreId);
    var mainStat = g.needStat === 'dao' ? (S.daoLevel || 0) : ((S.skills && S.skills[g.needStat]) || 0);
    var trait = DATA.getTrait(S.traitId);
    var score = wip.quality + mainStat * 4 + (S.skills.literacy || 0) * 2 + Math.min(15, (S.chronicle || []).length * 0.4) + (trait.id === 'scholarly' ? 10 : 0) + Math.floor(nextRand(S) * 26);

    var tier, tierLabel, rewardCopper, rewardSilver, annualRoyalty;
    if (score >= 102) {
      tier = 4; tierLabel = '震烁古今奇书'; rewardCopper = 0; rewardSilver = 2; annualRoyalty = 360;
      S.taxExempt = true;
    } else if (score >= 82) {
      tier = 3; tierLabel = '传世名著'; rewardCopper = 0; rewardSilver = 1; annualRoyalty = 220;
      S.taxExempt = true;
    } else if (score >= 60) {
      tier = 2; tierLabel = '江南风行'; rewardCopper = 420; rewardSilver = 0; annualRoyalty = 110;
    } else {
      tier = 1; tierLabel = '乡里小集'; rewardCopper = 160; rewardSilver = 0; annualRoyalty = 0;
    }

    var rec = {
      title: wip.title,
      genreId: wip.genreId,
      genreName: wip.genreName,
      legacySkill: wip.legacySkill,
      tier: tier,
      tierLabel: tierLabel,
      prefaceBy: wip.prefaceBy || '',
      annualRoyalty: annualRoyalty,
      pubAge: S.age,
      pubYear: S.adYear
    };
    if (!S.masterpieces) S.masterpieces = [];
    S.masterpieces.push(rec);
    S.workInProgress = null;

    STATE.addReputation(S, tier * 2);
    STATE.applyDelta(S, { silver: rewardSilver, copper: rewardCopper, family: tier * 3, mood: 8 + tier * 3 });
    S.chronicle.push({
      age: S.age,
      adYear: S.adYear,
      title: '刊行《' + rec.title + '》· ' + tierLabel,
      detail: S.age + '岁雕版刊行' + rec.genreName + '《' + rec.title + '》' + (rec.prefaceBy ? ('（' + rec.prefaceBy + '作序）') : '') + '，评为「' + tierLabel + '」！'
    });
    logs.push('【新书付梓 · 《' + rec.title + '》】经阊门书肆刊行评为「' + tierLabel + '」' + (rec.prefaceBy ? ('（名流' + rec.prefaceBy + '题序）') : '') + '！得润笔' + (rewardSilver ? ('白银+' + rewardSilver + '两') : ('铜钱+' + rewardCopper + '文')) + '、商誉+' + (tier * 2) + (annualRoyalty ? ('，此后每年收版税+' + annualRoyalty + '文！') : '。'));
  }

  // ═══ 每回合精选高价值行动（主业随阶梯真实蜕变 + 活人拜访入口） ═══
  function getTurnActions(S) {
    var A = [];
    if (S.stage === 'choose_route' || S.stage === 'death') return A;
    var isF = S.gender === '女';
    var eraStage = DATA.getEraStage(S.adYear);
    var trait = DATA.getTrait(S.traitId);
    var ladder = DATA.getRouteLadder(S);
    var rTier = ladder ? ladder.tier : 0;

    // ─── 1. 幼年成长（1 / 6 / 10 / 15 岁） ───
    if (S.stage === 'childhood') {
      if (S.age <= 2) {
        A.push({
          id: 'ch_care_fine',
          group: '幼年抚育',
          name: (S.cast.mother && S.cast.mother.alive) ? '母亲停农精养照护' : '家中长辈停工精养照护',
          cost: 1,
          costText: '铜钱-40',
          effectText: '体魄+10 · 家族+4 · 心气+4',
          desc: '襁褓幼童最怕秋冬风寒，专心照料让体魄底子打得最牢。',
          can: hasCopper(S, 40),
          why: '铜钱不足40文',
          once: true
        });
        A.push({
          id: 'ch_herb',
          group: '幼年抚育',
          name: '请郎中抓小儿安神保婴散',
          cost: 1,
          costText: '铜钱-70',
          effectText: '体魄+12',
          desc: '花些碎钱抓温补药汤，保住幼年元气。',
          can: hasCopper(S, 70),
          why: '铜钱不足70文',
          once: true
        });
        A.push({
          id: 'ch_sleep',
          group: '幼年抚育',
          name: S.cast.brother ? '寻常哺育 · 兄长帮看顾' : '寻常哺育 · 亲邻帮看顾',
          cost: 1,
          costText: '无支出',
          effectText: '体魄+5 · 家族+3',
          desc: '省下现钱，靠家里人轮流照看安稳长大。',
          can: true
        });
        return A;
      }

      var studyCost = computeStudyCost(S);
      var studyMaxed = (S.skills.literacy || 0) >= 5;
      A.push({
        id: 'ch_study',
        group: '立身底子',
        name: isF ? '入闺塾/请老儒启蒙读书' : '入私塾/宗族义塾识字读书',
        cost: 1,
        costText: '铜钱-' + studyCost,
        effectText: studyMaxed ? '蒙学已纯熟（满5），温书稳心气+4' : ('识字+1（幼年上限5）· 心气+4' + (studyCost === 90 ? '（宗族义塾/书香减费）' : '')),
        desc: '幼年蒙学最高读至 5（四书蒙学纯熟），十六岁后须再进书院/师门深造方可冲刺科甲大比。',
        can: hasCopper(S, studyCost),
        why: '铜钱不足' + studyCost + '文'
      });
      var craftCost = S.originId === 'artisan' ? 0 : 35;
      A.push({
        id: 'ch_craft',
        group: '立身底子',
        name: isF ? '学挑花织布与顾绣手艺' : '跟长辈匠人学篾木手艺',
        cost: 1,
        costText: craftCost > 0 ? ('铜钱-' + craftCost) : '无支出（匠户家传）',
        effectText: '手艺+2 · 铜钱+45',
        desc: '荒年饿不死手艺人：学成后无论成年走哪条路，都能随时接活挣现钱。',
        can: hasCopper(S, craftCost),
        why: '铜钱不足' + craftCost + '文'
      });
      A.push({
        id: 'ch_farm',
        group: '立身底子',
        name: '下田帮耕与操持家务',
        cost: 1,
        costText: '无支出',
        effectText: '农事+2 · 持家+1 · 存米+1 · 体魄+3',
        desc: '帮家里分担田埂灶下，持家越高成年后日常开销越省。',
        can: true
      });
      A.push({
        id: 'ch_body',
        group: '强身习武',
        name: '练武强身 · 打熬筋骨',
        cost: 1,
        costText: '无支出',
        effectText: '体魄+7 · 武艺+2 · 心气+3',
        desc: '身板硬朗是一生最大本钱，将来保境从军或长寿养老皆倚赖于此。',
        can: true
      });
      if (S.skills.craft >= 2 || S.skills.literacy >= 2) {
        A.push({
          id: 'ch_earn',
          group: '贴补家用',
          name: S.skills.literacy >= S.skills.craft ? '替乡邻抄账写家书挣润笔' : '编篾绣帕去市集换现钱',
          cost: 1,
          costText: '无支出',
          effectText: '铜钱+105 · 家族+2',
          desc: '小小年纪已能凭本事替家里挣来活钱。',
          can: true
        });
      }
      return A;
    }

    // ─── 2. 青年与壮年（16–54 岁 · 一年四季逐季推进，单季收益按季精准校准！） ───
    if (S.stage === 'youth' || S.stage === 'adult') {
      var sIdx = S.seasonIdx || 0;
      var sMult = 0.19;
      // (A) 本路线核心精进（按当前阶梯真正蜕变 + 四季农时/商机真实联动！）
      if (S.route === 'farming') {
        var fPay = Math.round((130 + S.skills.farm * 14 + rTier * 20 + (S.climate.id === 'bumper' ? 50 : 0)) * sMult * (1 + (trait.craftBonus || 0)));
        var isHarvest = sIdx === 2;
        var fRice = isHarvest ? (1 + (S.climate.id === 'bumper' ? 1 : 0)) : 0;
        var farmName = rTier >= 4
          ? (isHarvest ? '秋收坐镇庄田 · 督征租谷兴仓' : '坐镇乡绅庄田 · 管水督耕理业')
          : (rTier >= 2 ? (isHarvest ? '秋收稻桑良田 · 颗粒归仓' : '经营稻桑良田 · 雇工督耕') : (isHarvest ? '秋收割稻归仓 · 交租留粮' : '精耕水田 · 修渠护禾'));
        var farmDesc = isHarvest
          ? '金秋十月正值稻谷归仓大季，下田收割既得实粮又得现钱！'
          : (rTier >= 4 ? '已成十里八乡推重的良田大户，收租调水、积谷备荒、抬高宗族乡望。' : '把自家水田伺候精细，春夏蓄力养苗，待秋收满仓。');
        A.push({
          id: 'act_farm_work',
          group: '主业精进',
          name: farmName,
          cost: 1,
          costText: rTier >= 4 ? '体魄-1' : '体魄-2',
          effectText: (fRice > 0 ? ('存米+' + fRice + ' · ') : '') + '铜钱+' + fPay + ' · 农事+1 · 持家+1' + (rTier >= 4 ? ' · 家族+2 · 商誉+1' : ''),
          desc: farmDesc,
          can: true,
          once: true
        });
        A.push({
          id: 'act_farm_sideline',
          group: '主业精进',
          name: isF ? (rTier >= 2 ? '统领家织桑蚕坊 · 售江南标布' : '养蚕缫丝织土布贴家') : (rTier >= 2 ? '圩田农闲兴修水利 · 兼营桑棉副业' : '农闲编篾修堤挣外快'),
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + Math.round((140 + S.skills.craft * 14 + S.skills.chore * 7 + rTier * 12) * sMult * (1 + (trait.craftBonus || 0))) + ' · 手艺+1',
          desc: '农耕之外多一门农闲手艺活，四季现金周转更从容。',
          can: true,
          once: true
        });
      } else if (S.route === 'craft') {
        var craftPay = Math.round((185 + S.skills.craft * 20 + rTier * 22 + (S.climate.id === 'silk_boom' ? 75 : 0)) * sMult * (1 + (trait.craftBonus || 0)));
        var craftName = rTier >= 4
          ? (isF ? '开宗立馆 · 承绣织造府传世珍品' : '天工大匠 · 承造官府书院传世奇器')
          : (rTier >= 2 ? (isF ? '顾绣掌针 · 接江南名门高价定制' : '市镇掌作 · 督工承造大户名器') : (isF ? '精绣市镇大户定活' : '接掌大户木作器物定活'));
        A.push({
          id: 'act_craft_work',
          group: '主业精进',
          name: craftName,
          cost: 1,
          costText: rTier >= 4 ? '体魄-1' : '体魄-2',
          effectText: '铜钱+' + craftPay + ' · 手艺+1 · 商誉+1' + (rTier >= 4 ? ' · 家族+2' : ''),
          desc: rTier >= 4 ? '名师招牌响彻吴越，一器一绣皆值重金且扬家族门楣！' : '手艺越熟工价越高，口碑立起来后主顾络绎不绝。',
          can: true,
          once: true
        });
        A.push({
          id: 'act_craft_apprentice',
          group: '主业精进',
          name: isF ? '收徒传绣艺 · 立顾绣招牌' : '收徒授艺 · 扩市镇作坊口碑',
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + Math.round((130 + S.reputation * 14) * sMult) + ' · 商誉+1 · 家族+2',
          desc: '带出徒弟分担粗活、打响字号，助你迈向一代天工巨匠阶梯。',
          can: S.skills.craft >= 4,
          why: '手艺须先达 4 以上方可收徒立招牌',
          once: true
        });
      } else if (S.route === 'merchant') {
        var estGain = Math.max(120, Math.round((380 + S.reputation * 20 + rTier * 22 + S.climate.tradeMod) * sMult * (trait.tradeMult || 1)) + 90);
        var mName = rTier >= 4
          ? '执掌江南商帮票号 · 汇通苏杭扬州银路'
          : (rTier >= 2 ? '坐镇牙行商号 · 调拨南北大宗货船' : '运河贩运丝茶棉布');
        A.push({
          id: 'act_merchant_trade',
          group: '主业精进',
          name: mName,
          cost: 1,
          costText: '铜钱-180（本季货本）',
          effectText: '预计回笼约 ' + estGain + '–' + (estGain + 95) + '文' + (rTier >= 4 ? ' + 巨贾汇兑利+120文' : '') + ' · 商誉+1',
          desc: rTier >= 4 ? '坐镇大号调度南北丝茶盐银，步步冲刺海上商王！' : '顺江南水网低收高卖，市旺时获利丰厚，兵警水患时须谨防折本。',
          can: hasCopper(S, 180),
          why: '货本不足180文',
          once: true
        });
        A.push({
          id: 'act_merchant_broker',
          group: '主业精进',
          name: rTier >= 2 ? '总揽牙行大单说合 · 抽成收佣' : '牙行居间说合记账挣佣',
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + Math.round((175 + S.skills.literacy * 16 + S.reputation * 12) * sMult * (trait.tradeMult || 1)) + ' · 商誉+1',
          desc: '不用垫本银，凭识字算账与口碑稳挣牙佣。',
          can: true,
          once: true
        });
        if (rTier >= 3 && sIdx === 0) {
          var fleetProb = Math.min(0.84, ((S.climate.id === 'wokou' || S.climate.id === 'dynastic_turmoil') ? 0.44 : 0.70) + (trait.riskBonus || 0));
          A.push({
            id: 'act_sea_fleet',
            group: '海上商王 · 春季风信',
            name: '乘春季季风组远洋船队直航吕宋长崎',
            cost: 1,
            costText: '白银-3（或铜钱-3000）· 体魄-3（每年春季限发 1 趟）',
            effectText: '成算约 ' + Math.round(fleetProb * 100) + '% · 大捷回银+5两（净赚2两）· 失风仅收回1两 · 商誉+2',
            desc: '依明代东亚季风律，远洋大商船每年春季扬帆启航！敢押重注者方能跻身海上商王。',
            can: hasCopper(S, 3000),
            why: '远洋船队本银不足3两',
            once: true
          });
        }
      } else if (S.route === 'scholar') {
        var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
        var nextExamName = DATA.getExamNameForYear(S.examTier, S.adYear);
        var copyPay = Math.round((165 + S.examTier * 60 + S.skills.literacy * 12) * sMult);
        if (nextExamName) {
          // 1) 拜师入塾/进书院（科举前置第一步，不可空手考县试！）
          if (!S.examSchool && tier.needSchool) {
            A.push({
              id: 'act_enroll_school',
              group: '科举正途 · 前置门槛',
              name: '拜师进学 · 束脩入县城书院/私塾',
              cost: 1,
              costText: '铜钱-180',
              effectText: '确立师承（解锁童试报名资格）· 文才+1 · 应试成算永久+4%',
              desc: '按明代规矩，白丁须先正式拜师进学、立下师门名册，方能由师友举荐应考县府院试。',
              can: hasCopper(S, 180),
              why: '束脩不足180文',
              once: true
            });
          }
          // 2) 本关保结与履历文书（每考一关皆须先托廪生/师门办妥保结！）
          if (tier.needBond && (S.examBondedForTier !== S.examTier)) {
            var bondCost = computeExamBondCost(S);
            A.push({
              id: 'act_exam_bond',
              group: '科举正途 · 前置门槛',
              name: '托廪保办妥【' + nextExamName + '】履历甘结与保结',
              cost: 1,
              costText: '铜钱-' + bondCost,
              effectText: '齐备本关报名保结 · 下次应试火候+3%',
              desc: '明代科举严防冒籍替考，赴考前必须先备齐同乡廪生画押保结与三代履历文书。',
              can: hasCopper(S, bondCost) && (!tier.needSchool || Boolean(S.examSchool)),
              why: (!S.examSchool && tier.needSchool) ? '须先「拜师进学」确立师承' : ('保结跑腿费不足' + bondCost + '文'),
              once: true
            });
          }
          // 3) 赴考（严格卡死：师承 + 保结 + 真实考季/三年大比 + 年龄 + 文才 + 盘缠！）
          var exWin = DATA.isExamOpenNow(S.examTier, S.adYear, sIdx);
          var hasSchoolOk = !tier.needSchool || Boolean(S.examSchool);
          var hasBondOk = !tier.needBond || (S.examBondedForTier === S.examTier);
          var examAgeOk = S.age >= tier.minAge && S.skills.literacy >= tier.minLit;
          var prob = computeExamProb(S);
          var examWhy = !hasSchoolOk
            ? '须先「拜师进学」确立师承方可应试'
            : (!hasBondOk
              ? ('须先办妥【' + nextExamName + '】履历与廪生保结')
              : (!exWin.open
                ? exWin.reason
                : (!examAgeOk
                  ? (S.age < tier.minAge ? ('须待年满 ' + tier.minAge + ' 岁方可赴考') : ('文才须先磨至 ' + tier.minLit + ' 以上（当前 ' + S.skills.literacy + '）'))
                  : ('赴试盘缠不足' + tier.cost + '文'))));
          A.push({
            id: 'act_exam_attempt',
            group: '科举正途 · 考场大比',
            name: '赴考 · 参加【' + nextExamName + '】',
            cost: 1,
            costText: '铜钱-' + tier.cost + ' · 体魄-5',
            effectText: '成算约 ' + Math.round(prob * 100) + '% · 考中即晋「' + tier.honor + '」' + (S.examTier === 2 ? '（享优免！）' : (S.examTier === 5 ? '（高文才有机会中状元！）' : '')),
            desc: '当前「' + tier.name + '」；' + (exWin.open ? exWin.reason : exWin.nextHint) + '。功名凭真才与天命，落第亦保留既有资格。',
            can: hasSchoolOk && hasBondOk && exWin.open && examAgeOk && hasCopper(S, tier.cost),
            why: examWhy,
            once: true
          });
          A.push({
            id: 'act_study_polish',
            group: '科举正途 · 考场大比',
            name: S.examSchool ? ('书院研经 · ' + S.examSchool + '评文改卷') : '自修经义 · 临帖写八股文',
            cost: 1,
            costText: '铜钱-35 · 体魄-1',
            effectText: '文才+1（上限15）· 下次【' + nextExamName + '】成算+' + (S.examSchool ? '5%' : '3%'),
            desc: '十年寒窗贵在积淀火候，把文才磨过门槛并攒满应试蓄势方有胜算。',
            can: hasCopper(S, 35),
            why: '灯油纸墨不足35文',
            once: true
          });
        } else {
          // 进士入仕 → 知县 → 江南巡抚 → 六部尚书 → 内阁首辅！
          var oRank = S.officialRank || 0;
          var curOff = DATA.OFFICIAL_RANKS[Math.min(oRank, DATA.OFFICIAL_RANKS.length - 1)];
          var nxtOff = DATA.OFFICIAL_RANKS[oRank + 1];
          A.push({
            id: 'act_official_duty',
            group: '朝堂仕途 · 柱国之路',
            name: oRank >= 4 ? '主持内阁票拟 · 经略大明天下新政' : (oRank >= 1 ? ('勤政署理 · ' + curOff.name) : '吏部授职 · 出任江南知县'),
            cost: 1,
            costText: '体魄-2',
            effectText: '政绩+' + (oRank >= 2 ? 3 : 2) + ' · 俸禄铜钱+' + (180 + oRank * 90) + ' · 家族+3 · 商誉+1',
            desc: '勤政清廉、修水利兴学校，逐季积累考成政绩与朝野清望。',
            can: true,
            once: true
          });
          if (nxtOff && oRank >= 1) {
            var isEvalSeason = sIdx === 3 && (S.adYear % 3 === 0);
            var polOk = (S.politicsMerit || 0) >= nxtOff.needPol && (S.reputation || 0) >= nxtOff.needRep;
            var pProb = computeOfficialPromoteProb(S);
            A.push({
              id: 'act_official_promote',
              group: '朝堂仕途 · 三年京察大计',
              name: '吏部大计考成 · 冲击晋升【' + nxtOff.name + '】',
              cost: 1,
              costText: '铜钱-180 · 体魄-3（每三年冬季京察开考）',
              effectText: '成算约 ' + Math.round(pProb * 100) + '% · 晋「' + nxtOff.name + '」（岁俸' + nxtOff.salarySilver + '两）',
              desc: '依明代三年京察大计：须政绩、清望与名臣赏识俱备方能超擢，位极内阁首辅绝非易事！',
              can: isEvalSeason && polOk && hasCopper(S, 180),
              why: !isEvalSeason ? '明制每三年冬季方开吏部大计考成' : (!polOk ? ('须政绩≥' + nxtOff.needPol + '（现' + (S.politicsMerit || 0) + '）且声望≥' + nxtOff.needRep + '（现' + (S.reputation || 0) + '）') : '打点路费不足180文'),
              once: true
            });
          }
        }
        A.push({
          id: 'act_scholar_teach',
          group: '主业生计',
          name: S.examTier >= 6 ? '主讲江南书院 · 编修地方府志' : (S.examTier >= 3 ? '坐馆授徒 · 乡绅延请西席' : '抄书代笔 · 蒙馆兼教挣润笔'),
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + copyPay + ' · 家族+' + (S.examTier >= 6 ? 3 : 1),
          desc: '以笔墨换实打实的现钱，既供家计又攒赴试盘缠。',
          can: true,
          once: true
        });
      } else if (S.route === 'literati_lady') {
        var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
        var ladyPay = Math.round((180 + (S.ladyFame || 0) * 65 + S.skills.literacy * 12) * sMult);
        if (lf.nextGoal) {
          var ladyReady = S.age >= lf.minAge && S.skills.literacy >= lf.minLit;
          var lProb = computeLadyFameProb(S);
          var ladyWhy = !hasCopper(S, lf.cost)
            ? ('纸墨刊资不足' + lf.cost + '文')
            : (S.age < lf.minAge ? ('须待年满 ' + lf.minAge + ' 岁资历渐厚方可' + lf.nextGoal) : ('文才须先磨至 ' + lf.minLit + ' 以上（当前 ' + S.skills.literacy + '）'));
          A.push({
            id: 'act_lady_fame',
            group: '江南才名',
            name: '扬名 · ' + lf.nextGoal,
            cost: 1,
            costText: '铜钱-' + lf.cost + ' · 体魄-2',
            effectText: '成算约 ' + Math.round(lProb * 100) + '% · 扬名得润笔+' + lf.gift + '文' + (S.ladyFame === 2 ? '（晋诗社盟主享乡望优免！）' : ''),
            desc: '以晚明江南才女之姿结社刊诗、传名吴中；若有传世名著与名流知交加持，成算大增！',
            can: hasCopper(S, lf.cost) && ladyReady,
            why: ladyWhy,
            once: true
          });
          A.push({
            id: 'act_lady_polish',
            group: '江南才名',
            name: '闺阁咏诗习画 · 批点旧籍',
            cost: 1,
            costText: '铜钱-30',
            effectText: '文才+1（上限15）· 心气+5 · 下次扬名成算+5%',
            desc: '静心读书作画，在青灯梅影间养出一身才情。',
            can: hasCopper(S, 30),
            why: '笔墨纸绢不足30文',
            once: true
          });
        }
        A.push({
          id: 'act_lady_teach',
          group: '主业生计',
          name: S.ladyFame >= 4 ? '主持江南诗坛 · 总纂闺秀诗选' : '设闺塾教女蒙童 · 替书坊批点诗稿',
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + ladyPay + ' · 家族+' + (S.ladyFame >= 4 ? 3 : 1),
          desc: S.ladyFame >= 4 ? '吴中名士闺秀争相延请批点序跋，一纸序言便值厚金。' : '江南名门极重闺阁才学，批点诗集与教导闺秀皆有不菲润笔。',
          can: true,
          once: true
        });
      } else if (S.route === 'venture') {
        if ((S.ventureScale || 0) === 0) {
          DATA.VENTURE_TYPES.forEach(function (vt) {
            var aid = vt.id === 'silk_loom' ? 'act_venture_expand_silk' : (vt.id === 'book_press' ? 'act_venture_expand_book' : 'act_venture_expand_tea');
            A.push({
              id: aid,
              group: '创业择业（三选一）',
              name: '创办「' + vt.name + '」',
              cost: 1,
              costText: '银钱-600文',
              effectText: '工坊规模→1阶 · ' + vt.desc + ' · 家族+4',
              desc: '择定主营行当，正式从摆摊迈向市镇实体字号！',
              can: hasCopper(S, 600),
              why: '开坊本钱不足600文',
              once: true
            });
          });
        } else {
          var nextScale = (S.ventureScale || 0) + 1;
          if (nextScale <= 6) {
            var expandCost = nextScale * 1200;
            A.push({
              id: 'act_venture_expand',
              group: '实业扩产',
              name: '扩建字号至 ' + nextScale + ' 阶 · ' + DATA.VENTURE_SCALES[nextScale].name,
              cost: 1,
              costText: '银钱-' + expandCost + '文',
              effectText: '工坊规模→' + nextScale + '阶 · 年度分红大涨 · 家族+4',
              desc: '扩增机台人手、拓宽海内外商埠，直指江南首富与皇商巨擘！',
              can: hasCopper(S, expandCost),
              why: '扩产本钱不足' + expandCost + '文',
              once: true
            });
          }
        }
        var vtBonus = (S.ventureType === 'book_press' ? S.skills.literacy * 6 : 0);
        var opPay = Math.round((S.ventureScale === 0 ? 150 : (155 + S.ventureScale * 55 + vtBonus)) * sMult * (trait.tradeMult || 1));
        A.push({
          id: 'act_venture_operate',
          group: '实业经营',
          name: S.ventureScale === 0 ? '市镇摆摊走货攒创业本钱' : (S.ventureScale >= 3 ? ('统筹「' + DATA.getVentureType(S.ventureType).name + '」南北分号出货') : ('亲理「' + DATA.getVentureType(S.ventureType).name + '」账务出货')),
          cost: 1,
          costText: S.ventureScale >= 3 ? '体魄-1' : '体魄-2',
          effectText: '铜钱+' + opPay + ' · 商誉+1',
          desc: S.ventureScale === 0 ? '本钱尚薄先做小买卖攒起第一桶金。' : '盯紧成色与交货期，稳收当季现钱利润。',
          can: true,
          once: true
        });
        if (S.ventureScale >= 2 && sIdx === 0) {
          var seaProb = Math.min(0.84, ((S.climate.id === 'wokou' || S.climate.id === 'dynastic_turmoil') ? 0.46 : 0.70) + (trait.riskBonus || 0));
          A.push({
            id: 'act_venture_sea',
            group: '实业经营 · 春季海贸',
            name: eraStage === 'early_qing' ? '趁春季季风押货东南海贸 · 换番银' : '趁春季季风押货月港海贸 · 换南洋番银',
            cost: 1,
            costText: '白银-2（或铜钱-2000）· 体魄-2（每年春季启航）',
            effectText: '成算约 ' + Math.round(seaProb * 100) + '% · 顺风回银+4两（净赚2两）· 失风仅收回1两',
            desc: '顺应季风每年春帆出海，高回报亦伴随真风浪！',
            can: hasCopper(S, 2000),
            why: '海贸货本不足2两银',
            once: true
          });
        }
      } else if (S.route === 'daoist') {
        if (!S.daoSect) {
          A.push({
            id: 'act_dao_zhengyi',
            group: '择派入道（二选一）',
            name: '拜入龙虎正一派（火居可成家传业）',
            cost: 1,
            costText: '无支出',
            effectText: '定派龙虎正一 · 道行+2 · 心气+8 · 可照常婚嫁生子',
            desc: '江南最盛之' + (isF ? '火居女冠' : '火居道士') + '，斋醮香火鼎盛，且可兼顾家室传家。',
            can: true,
            once: true
          });
          A.push({
            id: 'act_dao_quanzhen',
            group: '择派入道（二选一）',
            name: '拜入武当全真派（清修高寿羽化）',
            cost: 1,
            costText: '无支出',
            effectText: '定派武当全真 · 道行+3 · 体魄+6 · 延寿潜力最高',
            desc: '专心内丹清修、不拘红尘婚嫁，修至高深有望八九十岁羽化传奇。',
            can: !(S.spouse && S.spouse.alive),
            why: '已成家室，仅可拜入火居龙虎正一派',
            once: true
          });
        } else {
          A.push({
            id: 'act_dao_meditate',
            group: '修道养气',
            name: '静坐吐纳 · 研习内丹道藏',
            cost: 1,
            costText: '无支出',
            effectText: '道行+1 · 体魄+4 · 心气+5（满28层臻太湖医仙道祖之境！）',
            desc: '于太湖青山清修吐纳，道行深厚且体魄硬朗者可成羽化传奇。',
            can: true,
            once: true
          });
          A.push({
            id: 'act_dao_ritual',
            group: '济世生计',
            name: S.daoLevel >= 10 ? '开坛传度讲道 · 悬壶医经济世' : '下山采药行医 · 主持祈福斋醮',
            cost: 1,
            costText: '体魄-1',
            effectText: '铜钱+' + Math.round((185 + S.daoLevel * 12) * sMult) + ' · 家族+2',
            desc: S.daoLevel >= 10 ? '已成一方名道，四乡信众与名流皆慕名登门求方问安。' : '凭道医良方与斋醮科仪济助乡民，香火礼银源源不断。',
            can: true,
            once: true
          });
        }
      } else if (S.route === 'military') {
        var battleProb = computeBattleWinProb(S);
        var battleTitle = eraStage === 'jiajing'
          ? '沿海巡哨御倭 · 截击寇船立功'
          : (eraStage === 'early_qing' ? '巡缉太湖水匪 · 护境立功' : '东南海防巡哨 · 剿盗护乡立功');
        A.push({
          id: 'act_mil_drill',
          group: '疆场立功',
          name: isF ? '操演团练阵法 · 强身习武' : '操练鸳鸯阵 · 研读兵法',
          cost: 1,
          costText: '无支出',
          effectText: '武艺+1（上限15）· 体魄+3（军功须凭实战斗寇或大战立功！）',
          desc: '平时多流汗、战时少流血，把阵法与体魄练到炉火纯青以抬高出战胜算。',
          can: true,
          once: true
        });
        A.push({
          id: 'act_mil_battle',
          group: '疆场立功',
          name: battleTitle,
          cost: 1,
          costText: '体魄-5',
          effectText: '胜算约 ' + Math.round(battleProb * 100) + '% · 胜得军功+2与赏钱+260文（败则负伤体魄再-5得军功+1）',
          desc: '凭胆识与武艺保境安民，军功升至四阶即享优免礼遇。',
          can: S.health >= 30,
          why: '体魄低于30不宜出战',
          once: true
        });
        if ((S.militaryRank || 0) >= 3 && sIdx === 2) {
          var campProb = STATE.clamp(battleProb - 0.12, 0.20, 0.80);
          A.push({
            id: 'act_mil_campaign',
            group: '封侯拜将 · 秋汛大战',
            name: eraStage === 'late_ming' ? '秋汛率精锐驰援辽东/东南大战（每年秋季限 1 次）' : '秋汛亲率水师奇袭海寇老巢（每年秋季限 1 次）',
            cost: 1,
            costText: '体魄-9（高危！）',
            effectText: '胜算约 ' + Math.round(campProb * 100) + '% · 大捷军功+5、赏银+1两、商誉+2！败则重伤体魄再-10',
            desc: '百户以上将领每逢秋汛防边大季方可请缨挂帅：敢在刀锋上搏命者方能封侯拜将！',
            can: S.health >= 42,
            why: '须体魄≥42方可挂帅奇袭大战',
            once: true
          });
        }
        A.push({
          id: 'act_mil_escort',
          group: '主业生计',
          name: '替运河商船护镖押货',
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + Math.round((170 + S.skills.martial * 14) * sMult) + ' · 商誉+1',
          desc: '凭一身好武艺护送商旅，稳挣厚实镖银。',
          can: true,
          once: true
        });
      }

      // (A2) 著书立说与传家书库（全路线皆可凭文才/手艺/道行写出传世名著，冲一代大文豪！）
      if (S.workInProgress) {
        var wip = S.workInProgress;
        A.push({
          id: 'act_write_masterpiece',
          group: '著书立说 · 传世名著',
          name: '挑灯润色《' + wip.title + '》（进度 ' + wip.progress + '/' + wip.maxProgress + '）',
          cost: 1,
          costText: '铜钱-40 · 体魄-1',
          effectText: (wip.progress + 1 >= wip.maxProgress) ? '本季完稿付梓！按才学、阅历与名流作序评定传世品级！' : ('进度+1 · 书稿火候提升' + (wip.prefaceBy ? ('（已得' + wip.prefaceBy + '题序）') : '（可拜会历史名流求序！）')),
          desc: '打磨传世奇书《' + wip.title + '》（' + wip.genreName + '），成书后享年年版税、扬名士林并永存家族书库。',
          can: hasCopper(S, 40),
          why: '灯油纸墨不足40文',
          once: true
        });
      } else if ((S.skills.literacy || 0) >= 5 || (S.skills.craft || 0) >= 6 || (S.daoLevel || 0) >= 6) {
        A.push({
          id: 'act_open_book',
          group: '著书立说 · 传世名著',
          name: '立项著书 · 亲撰你的传世名著（自拟书名）',
          cost: 0,
          costText: '开题免费 · 不耗精力',
          effectText: '6 大体裁任选（戏曲/话本/诗集/游记/天工农政/医藏），成书传世可成一代大文豪！',
          desc: '不论出身男女，皆可凭满腹才情、工艺绝学或医道心得立言传世，留给后世子孙研读！',
          can: true,
          isModalAction: true,
          modalKind: 'book'
        });
      }
      if (S.familyLibrary && S.familyLibrary.length > 0 && !S.flags.studiedLibraryThisLife) {
        var topLib = S.familyLibrary[S.familyLibrary.length - 1];
        A.push({
          id: 'act_read_family_library',
          group: '著书立说 · 传世名著',
          name: '研读先辈传世遗著《' + topLib.title + '》',
          cost: 1,
          costText: '无支出（每世限一次深读）',
          effectText: '承继先辈绝学：对应专长+2 · 心气+10 · 家族+4',
          desc: '翻开先辈「' + topLib.author + '」留下的传世名著（' + topLib.tierLabel + '），字字皆是隔代心血传承！',
          can: true,
          once: true
        });
      }

      // (B) 粮市行情、田产进退、还债与中年转行
      if (S.debt > 0) {
        var repayAmt = Math.min(1, S.debt);
        var repayCost = Math.round(repayAmt * 1000);
        A.push({
          id: 'act_repay_debt',
          group: '家业筹划',
          name: '销契还债 · 清偿 ' + repayAmt + ' 两旧债',
          cost: 1,
          costText: '银钱-' + repayCost + '文',
          effectText: '负债-' + repayAmt + '两（现欠' + S.debt + '两）· 家族+3 · 心气+4',
          desc: '早清旧债省去滚息，全家夜里都睡得踏实。',
          can: hasCopper(S, repayCost),
          why: '银钱不足' + repayCost + '文'
        });
      }
      var landBuyCost = computeLandBuyCost(S);
      if (S.debt === 0 && hasCopper(S, landBuyCost - 200) && S.flags.boughtLandYear !== S.adYear) {
        A.push({
          id: 'act_buy_land',
          group: '家业筹划',
          name: '买田置业 · 添购一亩江南水田（每年限购 1 亩）',
          cost: 1,
          costText: '白银-' + (landBuyCost / 1000) + '（或铜钱-' + landBuyCost + '）',
          effectText: '田亩+1（现' + S.land + '亩）· 家族+4 · 心气+5 · 传予后世恒产',
          desc: '江南良田紧俏，田产越多后续并购地价越高（12亩以上4两、24亩以上5两）；满 5 亩即可摆脱佃租。',
          can: hasCopper(S, landBuyCost),
          why: '银钱不足' + (landBuyCost / 1000) + '两',
          once: true
        });
      }
      if (S.land >= 2 && (S.debt >= 2 || liquidCopper(S) < 500)) {
        A.push({
          id: 'act_pawn_land',
          group: '家业筹划',
          name: '典卖一亩水田应急周转',
          cost: 1,
          costText: '田亩-1 · 家族-3',
          effectText: '立刻变现白银+2两、铜钱+400文',
          desc: '手头窘迫或债息缠身时，割爱典出一亩田保住全家命脉。',
          can: true,
          once: true
        });
      }
      if (S.climate.ricePrice <= 410 && S.rice < 12) {
        var buyRiceCost = S.climate.ricePrice * 2;
        A.push({
          id: 'act_grain_buy',
          group: '粮市行情',
          name: '趁丰年米贱 · 购入二石余粮囤仓',
          cost: 1,
          costText: '铜钱-' + buyRiceCost + '（' + S.climate.ricePrice + '文/石）',
          effectText: '存米+2石（备荒年保口粮或高价粜出）',
          desc: '今年米价低平，正是趁贱入仓的好时机。',
          can: hasCopper(S, buyRiceCost),
          why: '银钱不足' + buyRiceCost + '文',
          once: true
        });
      } else if (S.climate.ricePrice >= 530 && S.rice >= 3) {
        var sellRiceGain = S.climate.ricePrice * 2;
        A.push({
          id: 'act_grain_sell',
          group: '粮市行情',
          name: '趁米价高企 · 粜出二石余粮换现',
          cost: 1,
          costText: '存米-2石',
          effectText: '铜钱+' + sellRiceGain + '文（' + S.climate.ricePrice + '文/石）',
          desc: '眼下市面粮贵，粜出富余陈米可换回一笔厚实活钱。',
          can: true,
          once: true
        });
      }

      // 跨路续考（严格遵循明代真实季节与三年大比天时 + 须办妥保结！）
      if (S.route !== 'scholar' && S.route !== 'daoist' && S.gender === '男' && S.skills.literacy >= 4 && S.examTier < 5 && S.age >= 22) {
        var crossTier = DATA.EXAM_TIERS[S.examTier];
        var crossName = DATA.getExamNameForYear(S.examTier, S.adYear);
        var crossWin = DATA.isExamOpenNow(S.examTier, S.adYear, S.seasonIdx || 0);
        if (crossTier && crossName && crossWin.open && S.age >= crossTier.minAge && S.skills.literacy >= crossTier.minLit) {
          var cProb = computeExamProb(S);
          A.push({
            id: 'act_exam_attempt',
            group: '跨路逐梦',
            name: '恰逢考季 · 跨路续赴【' + crossName + '】',
            cost: 1,
            costText: '铜钱-' + crossTier.cost + ' · 体魄-5',
            effectText: '成算约 ' + Math.round(cProb * 100) + '% · 考中即晋「' + crossTier.honor + '」',
            desc: '明代童生不限龄，恰逢本季开考，营生之余亦可搏一回科举功名。',
            can: hasCopper(S, crossTier.cost),
            why: '盘缠不足' + crossTier.cost + '文',
            once: true
          });
        }
      }

      // 中年转行入口（24–48岁，一生限一次）
      if (!S.pivotedOnce && S.stage === 'adult' && S.age >= 24 && S.age <= 48) {
        A.push({
          id: 'act_open_pivot',
          group: '跨路逐梦',
          name: '中年改弦易辙 · 另择人生主业',
          cost: 0,
          costText: '不耗精力 · 一生限一次',
          effectText: '可弃儒就贾、积资开坊、归田守业或入山问道，旧有功名与资产全数保留',
          desc: '半生阅历已足，若想换一种江南活法，如今正可从容转身。',
          can: true,
          isModalAction: true,
          modalKind: 'pivot'
        });
      }

      // (C) 婚恋、夫妻情感与家庭烟火
      if ((!S.spouse || !S.spouse.alive) && S.age >= 20 && S.daoSect !== '武当全真派') {
        var matchedThisTurn = S.flags.matchAttemptTurn === S.turn;
        var isRe = Boolean(S.widowedCount > 0 || (S.spouse && !S.spouse.alive));
        A.push({
          id: 'act_open_matchmake',
          group: '婚姻与人情',
          name: isRe ? '亲友说合续缘 · 择伴共度余生' : '托媒相看议亲 · 亲选心仪伴侣',
          cost: 0,
          costText: '相看免费 · 择定后备礼',
          effectText: '从 3 位性格家世各异的候选人中亲选结亲（也可自在独身）',
          desc: isRe ? '虽经悼亡，若愿再寻一位知冷暖的伴侣相扶余生，亲友仍乐意说合。' : '良缘讲求脾气相投，婚后多陪伴谈心增进情分，小家自会渐暖。',
          can: !matchedThisTurn,
          why: '本程已经相看议过亲，待下一程再议',
          isModalAction: true,
          modalKind: 'match'
        });
      } else if (S.spouse && S.spouse.alive) {
        var sp = S.spouse.name;
        var seasonNames = ['携' + sp + '春游踏青逛集', '夏夜摇扇陪' + sp + '纳凉谈心', '中秋陪' + sp + '分月饼赏月', '冬夜围炉替' + sp + '分担灶活'];
        A.push({
          id: 'act_spouse_bond',
          group: '夫妻与家室',
          name: seasonNames[S.turn % 4],
          cost: 1,
          costText: '无支出',
          effectText: '夫妻情分+9 · 心气+7 · 体魄+3 · 家族+3（情分≥75享持家增收）',
          desc: '抽空陪' + sp + '说体己话、分担柴米，小家才越过越暖。',
          can: true,
          once: true
        });
        A.push({
          id: 'act_spouse_gift',
          group: '夫妻与家室',
          name: isF ? ('给' + sp + '置新青衫备好茶') : ('给' + sp + '扯匹新布买银簪'),
          cost: 1,
          costText: '铜钱-60',
          effectText: '夫妻情分+11 · 心气+7 · 家族+3',
          desc: '买份贴心小礼哄伴侣欢心，换来满屋笑声。',
          can: hasCopper(S, 60),
          why: '铜钱不足60文',
          once: true
        });
        if (S.children.length > 0) {
          A.push({
            id: 'act_family_outing',
            group: '夫妻与家室',
            name: '携伴带' + S.children[0].name + '逛城隍庙会 · 亲授家风',
            cost: 1,
            costText: '铜钱-45',
            effectText: '夫妻情分+6 · 家族+4 · 心气+7 · 体魄+2 · 惠及下代底子',
            desc: '带一家老小看花灯买糖画，在人间烟火里把好家风传给孩子。',
            can: hasCopper(S, 45),
            why: '铜钱不足45文',
            once: true
          });
        }
      }

      // (D) 亲友走动 + 拜会当世历史名流、社交与养身保底
      var visitTargets = getVisitableNpcs(S);
      var histFigs = getAvailableHistoricalFigures(S);
      if (visitTargets.length > 0 || histFigs.length > 0) {
        var visitedAlready = S.flags.visitedTurn === S.turn;
        A.push({
          id: 'act_open_visit',
          group: '亲友与历史名流',
          name: '登门交游 · 探望至亲故人 / 拜会当世历史名流（' + histFigs.length + '位在世）',
          cost: 0,
          costText: '不耗精力 · 每季限访 1 位',
          effectText: '探望父母伴侣儿女，或拜会' + (histFigs.length ? histFigs.slice(0, 3).map(function (f) { return f.name; }).join('、') + '等当世名流' : '江南故旧'),
          desc: '结交历史名流可获亲授绝艺、举荐仕途/军功，甚至请其为你的传世名著亲笔作序！',
          can: !visitedAlready,
          why: '本季已经走动或拜会过名流，待下季再登门',
          isModalAction: true,
          modalKind: 'visit'
        });
      }
      A.push({
        id: 'act_social',
        group: '生活与养身',
        name: S.skills.literacy >= 3 ? '江南文会茶叙 · 结交同好' : '镇上茶肆听书 · 会友散心',
        cost: 1,
        costText: '铜钱-30',
        effectText: '心气+8 · 体魄+2 · 商誉+1' + (S.skills.literacy >= 3 ? ' · 文才+1' : ''),
        desc: '走出屋门听听四乡风声、会会老熟人，给绷紧的日子透一口气。',
        can: hasCopper(S, 30),
        why: '铜钱不足30文',
        once: true
      });
      A.push({
        id: 'act_rest',
        group: '生活与养身',
        name: '歇息将养 · 调理身子',
        cost: 1,
        costText: '无支出',
        effectText: '体魄+8 · 心气+5',
        desc: '留得青山在，体魄≥60且心气≥55方可保持每季 3 点满精力。',
        can: true
      });
      return A;
    }

    // ─── 3. 晚年志业与逸趣（55岁+ · 一年四季，同样支持著书立说、名流拜会、老骥考大比与封侯首辅！） ───
    if (S.stage === 'elder') {
      A.push({
        id: 'act_elder_teach',
        group: '晚年志业',
        name: '坐馆授徒 · 修撰族谱家训',
        cost: 1,
        costText: '体魄-1',
        effectText: '铜钱+' + (110 + S.reputation * 6) + ' · 家族+3 · 下代开局识字+1（上限+3）',
        desc: '把半生见识与学问写成家训族谱传予后人，同时稳收束脩。',
        can: true,
        once: true
      });

      if (S.workInProgress) {
        var eWip = S.workInProgress;
        A.push({
          id: 'act_write_masterpiece',
          group: '著书立说 · 晚年传世',
          name: '晚灯润色《' + eWip.title + '》（进度 ' + eWip.progress + '/' + eWip.maxProgress + '）',
          cost: 1,
          costText: '铜钱-40 · 体魄-1',
          effectText: (eWip.progress + 1 >= eWip.maxProgress) ? '本季完稿付梓，评定传世名著品级！' : '进度+1 · 积淀毕生心血',
          desc: '趁晚年阅历最厚，将毕生绝学与沧桑写入传世奇书。',
          can: hasCopper(S, 40),
          why: '灯油纸墨不足40文',
          once: true
        });
      } else if ((S.skills.literacy || 0) >= 5 || (S.skills.craft || 0) >= 6 || (S.daoLevel || 0) >= 6) {
        A.push({
          id: 'act_open_book',
          group: '著书立说 · 晚年传世',
          name: '立项著书 · 撰毕生传世名著',
          cost: 0,
          costText: '开题免费 · 不耗精力',
          effectText: '亲撰传世巨著，留入家族书库惠及后世子孙',
          desc: '白首著书立说，把半生风云留在字里行间。',
          can: true,
          isModalAction: true,
          modalKind: 'book'
        });
      }

      // 晚年老骥伏枥赴大比（同样严格遵循明代考季与三年大比！）
      if (S.gender === '男' && S.route !== 'daoist' && S.skills.literacy >= 4 && S.examTier < 6) {
        var eTier = DATA.EXAM_TIERS[S.examTier];
        var eName = DATA.getExamNameForYear(S.examTier, S.adYear);
        var eWin = DATA.isExamOpenNow(S.examTier, S.adYear, S.seasonIdx || 0);
        if (eTier && eName) {
          var eReady = S.skills.literacy >= eTier.minLit && eWin.open;
          var eProb = computeExamProb(S);
          A.push({
            id: 'act_exam_attempt',
            group: '老骥伏枥',
            name: '晚岁圆梦 · 再赴【' + eName + '】',
            cost: 1,
            costText: '铜钱-' + eTier.cost + ' · 体魄-5',
            effectText: '成算约 ' + Math.round(eProb * 100) + '% · 考中即晋「' + eTier.honor + '」光耀宗族',
            desc: eWin.open ? '恰逢开考之季！五六十岁老秀才老举人一朝登科，明史屡见不鲜。' : eWin.nextHint,
            can: hasCopper(S, eTier.cost) && eReady,
            why: !eWin.open ? eWin.reason : (!hasCopper(S, eTier.cost) ? ('盘缠不足' + eTier.cost + '文') : ('文才须先达 ' + eTier.minLit + ' 以上')),
            once: true
          });
        }
      } else if (S.examTier >= 6) {
        var eoRank = S.officialRank || 1;
        var eoCur = DATA.OFFICIAL_RANKS[Math.min(eoRank, DATA.OFFICIAL_RANKS.length - 1)];
        A.push({
          id: 'act_official_duty',
          group: '晚年志业',
          name: eoRank >= 4 ? '元老首辅 · 坐镇内阁定国策' : ('致仕乡贤 · ' + eoCur.name + '修志讲学'),
          cost: 1,
          costText: '体魄-1',
          effectText: '俸禄铜钱+' + (160 + eoRank * 80) + ' · 家族+4 · 商誉+1',
          desc: '德高望重受朝野礼重，修地方志书、提携江南后学。',
          can: true,
          once: true
        });
      }

      if (S.route === 'literati_lady' && (S.ladyFame || 0) < 5) {
        var elf = DATA.LADY_FAME_TIERS[S.ladyFame || 0];
        if (elf && elf.nextGoal) {
          var elProb = computeLadyFameProb(S);
          var elReady = S.skills.literacy >= elf.minLit;
          A.push({
            id: 'act_lady_fame',
            group: '晚年志业',
            name: '晚晴刊集 · ' + elf.nextGoal,
            cost: 1,
            costText: '铜钱-' + elf.cost + ' · 体魄-2',
            effectText: '成算约 ' + Math.round(elProb * 100) + '% · 刊成传世名望晋阶',
            desc: '趁晚年将一生诗稿整理付梓，冲刺晚明一代文宗。',
            can: hasCopper(S, elf.cost) && elReady,
            why: !hasCopper(S, elf.cost) ? ('刊资不足' + elf.cost + '文') : ('文才须先达 ' + elf.minLit + ' 以上'),
            once: true
          });
        }
      }

      if (S.route === 'venture' && S.ventureScale >= 1) {
        A.push({
          id: 'act_venture_operate',
          group: '晚年志业',
          name: '坐镇老字号 · 督查总账传帮带',
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + (100 + S.ventureScale * 45) + ' · 商誉+1',
          desc: '老东家亲核总账、带出新掌柜，字号根基稳如磐石。',
          can: true,
          once: true
        });
      }

      if (S.route === 'daoist') {
        A.push({
          id: 'act_dao_meditate',
          group: '归山羽化',
          name: '深山辟谷吐纳 · 冲击羽化高寿',
          cost: 1,
          costText: '无支出',
          effectText: '道行+2 · 体魄+6 · 心气+8（道行≥16有望九旬羽化！）',
          desc: '放下尘念养元固本，延年益寿直冲方外传奇结局。',
          can: true,
          once: true
        });
      }

      if (S.debt > 0) {
        var eRepayAmt = Math.min(1, S.debt);
        var eRepayCost = Math.round(eRepayAmt * 1000);
        A.push({
          id: 'act_repay_debt',
          group: '传家留业',
          name: '晚年清债 · 销去 ' + eRepayAmt + ' 两旧账',
          cost: 1,
          costText: '银钱-' + eRepayCost + '文',
          effectText: '负债-' + eRepayAmt + '两 · 不给后辈留债担',
          desc: '趁在世把旧债逐笔勾销，让下一代轻装起步。',
          can: hasCopper(S, eRepayCost),
          why: '银钱不足' + eRepayCost + '文'
        });
      }
      var eLandCost = computeLandBuyCost(S);
      if (S.debt === 0 && hasCopper(S, eLandCost - 200) && S.flags.boughtLandYear !== S.adYear) {
        A.push({
          id: 'act_buy_land',
          group: '传家留业',
          name: '置买良田传家 · 添一亩水田（每年限 1 亩）',
          cost: 1,
          costText: '白银-' + (eLandCost / 1000) + '（或铜钱-' + eLandCost + '）',
          effectText: '田亩+1（现' + S.land + '亩）· 家族+5 · 实打实传给下代',
          desc: '趁身子硬朗把余银换成上等水田，给后辈留下最稳妥的立身之本。',
          can: hasCopper(S, eLandCost),
          why: '银钱不足' + (eLandCost / 1000) + '两',
          once: true
        });
      }
      if (S.children.length === 0) {
        A.push({
          id: 'act_elder_adopt',
          group: '传家留业',
          name: '生前择立嗣子 · 亲选贤侄承祧',
          cost: 1,
          costText: '铜钱-200',
          effectText: '得贤侄嗣子 · 家族+10 · 亲手托付家业给下代',
          desc: '依明代宗法生前择贤过继，把半生家业亲手交托可信之人。',
          can: hasCopper(S, 200),
          why: '礼酒不足200文',
          once: true
        });
      }
      if (S.spouse && S.spouse.alive) {
        A.push({
          id: 'act_spouse_bond',
          group: '白首相伴',
          name: '与' + S.spouse.name + '檐下晒太阳叙旧',
          cost: 1,
          costText: '无支出',
          effectText: '夫妻情分+9 · 心气+7 · 体魄+4 · 家族+3',
          desc: '老来伴最难得，两杯清茶细数当年风霜与欢笑。',
          can: true,
          once: true
        });
      } else if (S.daoSect !== '武当全真派' && S.flags.matchAttemptTurn !== S.turn) {
        A.push({
          id: 'act_open_matchmake',
          group: '晚年伴侣',
          name: '晚年寻老伴 · 亲友说合相扶终老',
          cost: 0,
          costText: '相看免费 · 择定后备礼',
          effectText: '择一位知冷暖的老伴相伴余年（也可清静独行）',
          desc: '年过半百依然可以寻觅一位同频相守之人。',
          can: true,
          isModalAction: true,
          modalKind: 'match'
        });
      }
      var elderVisits = getVisitableNpcs(S);
      var elderFigs = getAvailableHistoricalFigures(S);
      if (elderVisits.length > 0 || elderFigs.length > 0) {
        var eVisited = S.flags.visitedTurn === S.turn;
        A.push({
          id: 'act_open_visit',
          group: '亲友与当世名流',
          name: '登门交游 · 探望亲友 / 拜会历史名流（' + elderFigs.length + '位在世）',
          cost: 0,
          costText: '不耗精力 · 每季限访 1 位',
          effectText: '维系伴侣儿孙情谊，或会当世名流清谈留墨',
          desc: '年纪大了最念旧人，不耗精力随时串串门、话半生风云。',
          can: !eVisited,
          why: '本季已经走动或拜会过名流，待下季再登门',
          isModalAction: true,
          modalKind: 'visit'
        });
      }
      A.push({
        id: 'act_elder_travel',
        group: '晚年逸趣',
        name: (S.spouse && S.spouse.alive) ? ('携' + S.spouse.name + '泛舟游太湖西湖') : '轻装泛舟游历江南山水',
        cost: 1,
        costText: '铜钱-90',
        effectText: '心气+12 · 体魄+5' + (S.spouse && S.spouse.alive ? ' · 夫妻情分+8' : ''),
        desc: '辛苦了大半辈子，坐一回画舫听曲赏荷、看看人间好山水。',
        can: hasCopper(S, 90),
        why: '盘缠不足90文',
        once: true
      });
      A.push({
        id: 'act_rest',
        group: '养寿延年',
        name: (S.spouse && S.spouse.alive) ? ('与' + S.spouse.name + '闲坐品茶将养') : '静养品茶 · 延医调理',
        cost: 1,
        costText: '无支出',
        effectText: '体魄+8 · 心气+5' + (S.spouse && S.spouse.alive ? ' · 夫妻情分+4' : ''),
        desc: '保养好身子（体魄≥75即老当益壮享每季 3 点精力），多享几年江南晚晴。',
        can: true
      });
      return A;
    }

    return A;
  }

  function executeAction(S, actId, logs) {
    var ctx = makeEventCtx(S);
    var isF = S.gender === '女';
    var sIdx = S.seasonIdx || 0;
    var sMult = 0.19;
    var trait = DATA.getTrait(S.traitId);
    var ladder = DATA.getRouteLadder(S);
    var rTier = ladder ? ladder.tier : 0;
    switch (actId) {
      case 'ch_care_fine':
        if (STATE.spendCopper(S, 40)) {
          STATE.applyDelta(S, { health: 10, family: 4, mood: 4 });
          logs.push('家中停工精养照护：铜钱-40、体魄+10、家族+4，襁褓里长得很壮实。');
        } else {
          logs.push('现钱不足40文，未能安排停工精养。');
        }
        break;
      case 'ch_herb':
        if (STATE.spendCopper(S, 70)) {
          STATE.applyDelta(S, { health: 12 });
          logs.push('请郎中抓保婴散：铜钱-70、体魄+12，幼年元气大稳。');
        } else {
          logs.push('现钱不足70文，未能抓保婴散。');
        }
        break;
      case 'ch_sleep':
        STATE.applyDelta(S, { health: 5, family: 3 });
        logs.push('寻常哺育安睡：体魄+5、家族+3。');
        break;
      case 'ch_study': {
        var sc = computeStudyCost(S);
        if (STATE.spendCopper(S, sc)) {
          if ((S.skills.literacy || 0) < 5) {
            S.skills.literacy = Math.min(5, (S.skills.literacy || 0) + 1);
            STATE.applyDelta(S, { mood: 4 });
            logs.push('入塾启蒙读书：铜钱-' + sc + '、识字+1（现' + S.skills.literacy + '/5 幼年蒙学上限）。');
          } else {
            STATE.applyDelta(S, { mood: 4 });
            logs.push('温习蒙学四书：铜钱-' + sc + '、心气+4（幼年蒙学已纯熟，待十六岁入书院深造）。');
          }
        } else {
          logs.push('现钱不足' + sc + '文，本程束脩未凑齐。');
        }
        break;
      }
      case 'ch_craft': {
        var cc = S.originId === 'artisan' ? 0 : 35;
        if (cc === 0 || STATE.spendCopper(S, cc)) {
          S.skills.craft = Math.min(8, S.skills.craft + 1);
          STATE.applyDelta(S, { copper: 45 });
          logs.push('习得手艺：' + (cc > 0 ? ('铜钱-' + cc + '、') : '') + '手艺+1（现' + S.skills.craft + '）、顺手挣零钱+45文。');
        } else {
          logs.push('现钱不足' + cc + '文，学艺暂缓。');
        }
        break;
      }
      case 'ch_farm':
        S.skills.farm = Math.min(8, S.skills.farm + 1);
        S.skills.chore = Math.min(8, S.skills.chore + 1);
        STATE.applyDelta(S, { rice: 1, health: 3 });
        logs.push('下田习农帮持家务：农事+1、持家+1、存米+1、体魄+3。');
        break;
      case 'ch_body':
        S.skills.martial = Math.min(8, S.skills.martial + 1);
        STATE.applyDelta(S, { health: 6, mood: 3 });
        logs.push('强身打熬筋骨：体魄+6、武艺+1。');
        break;
      case 'ch_earn':
        STATE.applyDelta(S, { copper: 105, family: 2 });
        logs.push('少年凭本事贴补家用：铜钱+105、家族+2。');
        break;
      case 'act_farm_work': {
        var fPay = Math.round((130 + S.skills.farm * 14 + rTier * 20 + (S.climate.id === 'bumper' ? 50 : 0)) * sMult * (1 + (trait.craftBonus || 0)));
        var isHarvest = sIdx === 2;
        var fRice = isHarvest ? (1 + (S.climate.id === 'bumper' ? 1 : 0)) : 0;
        S.skills.farm = Math.min(15, S.skills.farm + 1);
        S.skills.chore = Math.min(15, S.skills.chore + 1);
        var fDelta = { rice: fRice, copper: fPay, health: rTier >= 4 ? -1 : -2 };
        if (rTier >= 4) { fDelta.family = 2; fDelta.reputation = 1; }
        STATE.applyDelta(S, fDelta);
        logs.push((isHarvest ? '金秋收割归仓' : (rTier >= 4 ? '坐镇庄田督耕兴仓' : '精耕水田修渠护禾')) + '：' + (fRice > 0 ? ('存米+' + fRice + '、') : '') + '铜钱+' + fPay + '、农事+1、持家+1。');
        break;
      }
      case 'act_farm_sideline': {
        var sidePay = Math.round((140 + S.skills.craft * 14 + S.skills.chore * 7 + rTier * 12) * sMult * (1 + (trait.craftBonus || 0)));
        S.skills.craft = Math.min(15, S.skills.craft + 1);
        STATE.applyDelta(S, { copper: sidePay, health: -1 });
        logs.push((isF ? '养蚕缫丝织布' : '农闲编篾副业') + '：铜钱+' + sidePay + '、手艺+1、体魄-1。');
        break;
      }
      case 'act_craft_work': {
        var cp = Math.round((185 + S.skills.craft * 20 + rTier * 22 + (S.climate.id === 'silk_boom' ? 75 : 0)) * sMult * (1 + (trait.craftBonus || 0)));
        S.skills.craft = Math.min(15, S.skills.craft + 1);
        STATE.addReputation(S, 1);
        var cDelta = { copper: cp, health: rTier >= 4 ? -1 : -2 };
        if (rTier >= 4) cDelta.family = 2;
        STATE.applyDelta(S, cDelta);
        logs.push((rTier >= 4 ? '开宗立馆承造传世奇器' : '接掌大户手艺定活') + '：铜钱+' + cp + '、手艺+1、商誉+1。');
        break;
      }
      case 'act_craft_apprentice': {
        var apPay = Math.round((130 + S.reputation * 14) * sMult);
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: apPay, family: 2, health: -1, mood: 3 });
        logs.push('收徒授艺打响招牌：铜钱+' + apPay + '、商誉+1、家族+2。');
        break;
      }
      case 'act_merchant_trade':
        if (STATE.spendCopper(S, 180)) {
          var mGain = Math.round((380 + S.reputation * 20 + rTier * 22 + S.climate.tradeMod) * sMult * (trait.tradeMult || 1)) + 90 + Math.round(nextRand(S) * 95);
          mGain = Math.max(100, mGain) + (rTier >= 4 ? 120 : 0);
          STATE.addReputation(S, 1);
          STATE.applyDelta(S, { copper: mGain, health: -2 });
          logs.push((rTier >= 4 ? '执掌商帮票号汇通南北' : '运河贩运丝茶棉布') + '：本钱-180文，回笼铜钱+' + mGain + '文、商誉+1。');
        } else {
          logs.push('本钱不足180文，本季运河跑单暂缓。');
        }
        break;
      case 'act_merchant_broker': {
        var bPay = Math.round((175 + S.skills.literacy * 16 + S.reputation * 12) * sMult * (trait.tradeMult || 1));
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: bPay, health: -1 });
        logs.push('牙行居间说合记账：铜钱+' + bPay + '、商誉+1。');
        break;
      }
      case 'act_sea_fleet':
        if (STATE.spendCopper(S, 3000)) {
          STATE.applyDelta(S, { health: -3 });
          STATE.addReputation(S, 2);
          var fRisk = S.climate.id === 'wokou' || S.climate.id === 'dynastic_turmoil';
          var fProb = Math.min(0.84, (fRisk ? 0.44 : 0.70) + (trait.riskBonus || 0));
          if (nextRand(S) < fProb) {
            STATE.applyDelta(S, { silver: 5, mood: 12, family: 5 });
            logs.push('【远洋船队凯旋！】押本3两直航吕宋长崎，满载回银+5两（净赚2两整银）、商誉+2！');
          } else {
            STATE.applyDelta(S, { silver: 1, mood: -8 });
            logs.push('【海上飓风折货】远洋船队遭大风折损，仅收回残本白银1两（净亏2两），商海凶险！');
          }
        } else {
          logs.push('筹船本银不足3两，远洋船队未能启航。');
        }
        break;
      case 'act_enroll_school':
        if (STATE.spendCopper(S, 180)) {
          var schoolName = S.originId === 'scholar' ? '姑苏紫阳书院' : '江南县学蒙馆';
          S.examSchool = schoolName;
          S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 1);
          STATE.applyDelta(S, { mood: 6, family: 3 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '拜师进学 · ' + schoolName, detail: S.age + '岁备束脩180文正式拜入「' + schoolName + '」，确立科举师承。' });
          logs.push('正式拜入「' + schoolName + '」：铜钱-180、文才+1，解锁童试报名与师门评文（应试成算永久+4%）！');
        } else {
          logs.push('束脩不足180文，暂未拜师入塾。');
        }
        break;
      case 'act_exam_bond': {
        var bCost = computeExamBondCost(S);
        if (STATE.spendCopper(S, bCost)) {
          S.examBondedForTier = S.examTier;
          S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.03);
          STATE.applyDelta(S, { mood: 3 });
          logs.push('托廪保办妥本关履历甘结与保结：铜钱-' + bCost + '、火候+3%，已具正考入场资格！');
        } else {
          logs.push('跑腿保结费不足' + bCost + '文，手续暂缓。');
        }
        break;
      }
      case 'act_study_polish':
        if (STATE.spendCopper(S, 35)) {
          var litGain = (S.skills.literacy || 0) < 8 ? 1 : (nextRand(S) < 0.48 ? 1 : 0);
          if (litGain > 0) S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 1);
          var momAdd = S.examSchool ? 0.04 : 0.025;
          S.examMomentum = Math.min(0.22, (S.examMomentum || 0) + momAdd);
          STATE.applyDelta(S, { health: -1, mood: 2 });
          logs.push((S.examSchool ? '书院研经评文：' : '自修经义写稿：') + '铜钱-35、' + (litGain > 0 ? ('文才+1（现' + S.skills.literacy + '）、') : ('深耕义理渐入佳境（现' + S.skills.literacy + '）、')) + '下次应试成算+' + Math.round(momAdd * 100) + '%。');
        } else {
          logs.push('灯油纸墨不足35文，本季研经暂缓。');
        }
        break;
      case 'act_exam_attempt': {
        var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
        var exName = DATA.getExamNameForYear(S.examTier, S.adYear);
        var winCheck = DATA.isExamOpenNow(S.examTier, S.adYear, sIdx);
        if (!tier || !exName) {
          logs.push('你已登进士巅峰，无需再赴科场。');
        } else if (!winCheck.open) {
          logs.push('非开考时令：' + winCheck.reason);
        } else if (S.age < tier.minAge || S.skills.literacy < tier.minLit) {
          logs.push('尚未满足赴【' + exName + '】的年岁或文才历练门槛。');
        } else if (STATE.spendCopper(S, tier.cost)) {
          STATE.applyDelta(S, { health: -5 });
          var prob = computeExamProb(S);
          if (nextRand(S) < prob) {
            S.examTier += 1;
            S.examMomentum = 0;
            S.examBondedForTier = -1;
            if (S.examTier >= 3) S.taxExempt = true;
            var zyMsg = '';
            if (S.examTier === 6) {
              S.officialRank = Math.max(1, S.officialRank || 0);
              S.officialPost = '江南知县';
              if ((S.skills.literacy || 0) >= 14 && S.mood >= 80 && nextRand(S) < 0.28) {
                S.isZhuangyuan = true;
                zyMsg = '【天子殿试亲点状元及第！！】御街夸官十里欢呼，百年奇才！';
                S.chronicle.push({ age: S.age, adYear: S.adYear, title: '殿试一甲第一名 · 状元及第！', detail: S.age + '岁春闱会试后殿试大魁天下、钦点状元，名震大明朝野！' });
              }
            }
            STATE.applyDelta(S, { copper: tier.gift, family: 10, mood: 16 });
            S.chronicle.push({
              age: S.age,
              adYear: S.adYear,
              title: tier.honor,
              detail: S.age + '岁通过「' + exName + '」，晋为「' + DATA.EXAM_TIERS[S.examTier].name + '」，宗族致贺礼铜钱' + tier.gift + '文。'
            });
            logs.push('【金榜题名 · ' + exName + '高中！】铜钱-' + tier.cost + '、贺仪+' + tier.gift + '文、家族+10、心气+16，晋为「' + DATA.EXAM_TIERS[S.examTier].name + '」' + (S.examTier === 3 ? '（从此享丁役与田赋优免！）' : '！') + zyMsg);
          } else {
            S.skills.literacy = Math.min(15, S.skills.literacy + 1);
            S.examMomentum = Math.min(0.26, (S.examMomentum || 0) + 0.04);
            STATE.applyDelta(S, { mood: -6 });
            logs.push('【' + exName + '落第】盘缠-' + tier.cost + '文、体魄-5、心气-6；科场千军万马过独木桥，历练更深（文才+1、下回成算+4%），已过资格完整保留。');
          }
        } else {
          logs.push('赴考盘缠不足' + tier.cost + '文，未能成行。');
        }
        break;
      }
      case 'act_official_duty': {
        if ((S.officialRank || 0) < 1) {
          S.officialRank = 1;
          S.officialPost = '江南知县';
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '进士授职 · 江南知县', detail: S.age + '岁以进士授正七品江南知县，踏上仕途。' });
        }
        var oR = S.officialRank || 1;
        var oObj = DATA.OFFICIAL_RANKS[Math.min(oR, DATA.OFFICIAL_RANKS.length - 1)];
        S.officialPost = oObj.title || '江南知县';
        var polGain = oR >= 2 ? 3 : 2;
        S.politicsMerit = (S.politicsMerit || 0) + polGain;
        var payOff = 180 + oR * 90;
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: payOff, family: 3, health: -2, mood: 4 });
        logs.push('【' + oObj.name + '】勤政署理公务：政绩+' + polGain + '（现' + S.politicsMerit + '）、俸禄铜钱+' + payOff + '、家族+3、声望+1。');
        break;
      }
      case 'act_official_promote': {
        var curOR = S.officialRank || 1;
        var nxtOR = DATA.OFFICIAL_RANKS[curOR + 1];
        if (!nxtOR) {
          logs.push('已位极内阁首辅，德望冠绝百官。');
        } else if ((S.politicsMerit || 0) < nxtOR.needPol || (S.reputation || 0) < nxtOR.needRep) {
          logs.push('政绩或清望尚欠火候，考成未能入围。');
        } else if (STATE.spendCopper(S, 180)) {
          STATE.applyDelta(S, { health: -3 });
          var promP = computeOfficialPromoteProb(S);
          if (nextRand(S) < promP) {
            S.officialRank = curOR + 1;
            S.officialPost = nxtOR.title;
            STATE.addReputation(S, 2);
            STATE.applyDelta(S, { family: 10, mood: 16, silver: 1 });
            S.chronicle.push({
              age: S.age,
              adYear: S.adYear,
              title: '大计升迁 · ' + nxtOR.name,
              detail: S.age + '岁凭政绩清望获吏部大计超擢，晋任「' + nxtOR.name + '」！'
            });
            logs.push('【吏部超擢！】大计考成一等，晋任「' + nxtOR.name + '」！赐银+1两、家族+10、心气+16！');
          } else {
            S.politicsMerit = (S.politicsMerit || 0) + 2;
            STATE.applyDelta(S, { mood: -4 });
            logs.push('【吏部留任历练】朝堂竞争激烈，本次考成暂留原职再察（政绩+2，下回考成胜算更高）。');
          }
        } else {
          logs.push('赴京述职盘缠不足180文。');
        }
        break;
      }
      case 'act_scholar_teach': {
        var tPay = Math.round((165 + S.examTier * 60 + S.skills.literacy * 12) * sMult);
        var famAdd = S.examTier >= 6 ? 3 : 1;
        STATE.applyDelta(S, { copper: tPay, family: famAdd, health: -1 });
        logs.push('坐馆授徒/抄书代笔：铜钱+' + tPay + '、家族+' + famAdd + '。');
        break;
      }
      case 'act_lady_polish':
        if (STATE.spendCopper(S, 30)) {
          S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 1);
          S.examMomentum = Math.min(0.26, (S.examMomentum || 0) + 0.05);
          STATE.applyDelta(S, { mood: 5 });
          logs.push('闺阁咏诗习画批点旧籍：铜钱-30、文才+1（现' + S.skills.literacy + '）、心气+5、下次扬名成算+5%。');
        } else {
          logs.push('笔墨纸绢不足30文，本季研诗暂缓。');
        }
        break;
      case 'act_lady_fame': {
        var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
        if (!lf || !lf.nextGoal) {
          logs.push('你已登晚明一代文宗之巅。');
        } else if (S.age < lf.minAge || S.skills.literacy < lf.minLit) {
          logs.push('资历或文才尚欠火候，待历练后再赴雅集刊稿。');
        } else if (STATE.spendCopper(S, lf.cost)) {
          STATE.applyDelta(S, { health: -2 });
          var lp = computeLadyFameProb(S);
          if (nextRand(S) < lp) {
            S.ladyFame += 1;
            S.examMomentum = 0;
            if (S.ladyFame >= 3) S.taxExempt = true;
            STATE.applyDelta(S, { copper: lf.gift, family: 8, mood: 15 });
            S.chronicle.push({
              age: S.age,
              adYear: S.adYear,
              title: '才名远播 · ' + DATA.LADY_FAME_TIERS[S.ladyFame].name,
              detail: S.age + '岁圆满完成「' + lf.nextGoal + '」，名噪江南书坊，获润笔贺礼' + lf.gift + '文' + (S.ladyFame >= 3 ? '，乡里推尊享田赋优免礼遇。' : '。')
            });
            logs.push('【江南扬名！】圆满完成「' + lf.nextGoal + '」，晋为「' + DATA.LADY_FAME_TIERS[S.ladyFame].name + '」，获润笔+' + lf.gift + '文、家族+8' + (S.ladyFame === 3 ? '（从此享乡望优免！）' : '！'));
          } else {
            S.skills.literacy = Math.min(15, S.skills.literacy + 1);
            S.examMomentum = Math.min(0.26, (S.examMomentum || 0) + 0.05);
            STATE.applyDelta(S, { mood: -3 });
            logs.push('此番「' + lf.nextGoal + '」声势尚欠火候，但佳句流传、文才+1、下次成算+5%。');
          }
        } else {
          logs.push('纸墨刊资不足' + lf.cost + '文，本季刊稿暂缓。');
        }
        break;
      }
      case 'act_lady_teach': {
        var lPay = Math.round((180 + (S.ladyFame || 0) * 65 + S.skills.literacy * 12) * sMult);
        var lFam = S.ladyFame >= 4 ? 3 : 1;
        STATE.applyDelta(S, { copper: lPay, family: lFam, health: -1 });
        logs.push('设闺塾授徒/书坊批点诗稿：铜钱+' + lPay + '、家族+' + lFam + '。');
        break;
      }
      case 'act_write_masterpiece': {
        if (!S.workInProgress) {
          logs.push('案头暂无在撰书稿。');
        } else if (STATE.spendCopper(S, 40)) {
          S.workInProgress.progress += 1;
          S.workInProgress.quality = (S.workInProgress.quality || 0) + 9 + Math.floor((S.mood || 60) / 15);
          STATE.applyDelta(S, { health: -1, mood: 4 });
          if (S.workInProgress.progress >= S.workInProgress.maxProgress) {
            publishMasterpiece(S, logs);
          } else {
            logs.push('挑灯润色《' + S.workInProgress.title + '》：铜钱-40，进度推进至 ' + S.workInProgress.progress + '/' + S.workInProgress.maxProgress + '，文思渐熟！');
          }
        } else {
          logs.push('灯油纸墨不足40文，本季润色暂缓。');
        }
        break;
      }
      case 'act_read_family_library': {
        if (S.familyLibrary && S.familyLibrary.length > 0 && !S.flags.studiedLibraryThisLife) {
          S.flags.studiedLibraryThisLife = true;
          var libBook = S.familyLibrary[S.familyLibrary.length - 1];
          var lsk = libBook.legacySkill || 'literacy';
          if (lsk === 'health') STATE.applyDelta(S, { health: 10, mood: 10, family: 4 });
          else {
            S.skills[lsk] = Math.min(15, (S.skills[lsk] || 0) + 2);
            STATE.applyDelta(S, { mood: 10, family: 4 });
          }
          logs.push('灯下深读先辈「' + libBook.author + '」传世遗著《' + libBook.title + '》：承继家学底蕴，受益匪浅！');
        }
        break;
      }
      case 'act_venture_expand_silk':
      case 'act_venture_expand_book':
      case 'act_venture_expand_tea': {
        var chosenVt = actId === 'act_venture_expand_silk' ? 'silk_loom' : (actId === 'act_venture_expand_book' ? 'book_press' : 'tea_house');
        if ((S.ventureScale || 0) === 0 && STATE.spendCopper(S, 600)) {
          S.ventureScale = 1;
          S.ventureType = chosenVt;
          var vtObj = DATA.getVentureType(chosenVt);
          STATE.addReputation(S, 2);
          STATE.applyDelta(S, { family: 4, mood: 10 });
          S.chronicle.push({
            age: S.age,
            adYear: S.adYear,
            title: '创办实业 · ' + vtObj.name,
            detail: S.age + '岁投入本钱600文创办「' + vtObj.name + '」，迈出实业立身第一步。'
          });
          logs.push('【开坊立号！】投入600文创办「' + vtObj.name + '」（1阶），此后岁末皆有稳定分红！');
        } else {
          logs.push('开坊本钱不足600文或已立坊，未能重复开办。');
        }
        break;
      }
      case 'act_venture_expand': {
        var ns = (S.ventureScale || 0) + 1;
        var ec = ns === 1 ? 600 : (ns * 1200);
        if (ns <= 6 && STATE.spendCopper(S, ec)) {
          S.ventureScale = ns;
          if (!S.ventureType) S.ventureType = 'silk_loom';
          STATE.addReputation(S, 2);
          STATE.applyDelta(S, { family: 4, mood: 10 });
          S.chronicle.push({
            age: S.age,
            adYear: S.adYear,
            title: '实业扩产 · ' + DATA.VENTURE_SCALES[ns].name,
            detail: S.age + '岁投入本钱' + ec + '文将「' + DATA.getVentureType(S.ventureType).name + '」扩至第' + ns + '阶「' + DATA.VENTURE_SCALES[ns].name + '」。'
          });
          logs.push('【实业晋阶！】投入' + ec + '文，字号扩建为「' + DATA.VENTURE_SCALES[ns].name + '」（' + ns + '阶）！');
        } else {
          logs.push('扩产本钱不足' + ec + '文，本次扩建暂缓。');
        }
        break;
      }
      case 'act_venture_operate': {
        var vtB = S.ventureType === 'book_press' ? S.skills.literacy * 6 : 0;
        var vp = Math.round((S.ventureScale === 0 ? 150 : (155 + S.ventureScale * 55 + vtB)) * sMult * (trait.tradeMult || 1)) + Math.max(0, Math.round(S.climate.tradeMod * 0.2));
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: vp, health: (S.stage === 'elder' || S.ventureScale >= 3) ? -1 : -2 });
        logs.push((S.ventureScale === 0 ? '市镇摆摊攒本' : (S.ventureScale >= 3 ? '统筹南北分号出货' : '督工出货理账')) + '：铜钱+' + vp + '、商誉+1。');
        break;
      }
      case 'act_venture_sea':
        if (STATE.spendCopper(S, 2000)) {
          STATE.applyDelta(S, { health: -2 });
          STATE.addReputation(S, 2);
          var riskHigh = S.climate.id === 'wokou' || S.climate.id === 'dynastic_turmoil';
          var seaProbVal = Math.min(0.86, (riskHigh ? 0.48 : 0.72) + (trait.riskBonus || 0));
          var seaOk = nextRand(S) < seaProbVal;
          if (seaOk) {
            STATE.applyDelta(S, { silver: 4, mood: 10, family: 3 });
            logs.push('【海贸大捷！】押本2两换回南洋番银+4两（净赚2两整银）、商誉+2！');
          } else {
            STATE.applyDelta(S, { silver: 1, mood: -6 });
            logs.push('【海面遇风折货】巨浪阻航损毁半舱丝布，最终只收回本银1两（净亏1两），商道凶险可见一斑。');
          }
        } else {
          logs.push('货本不足2两银，此次海贸未能成行。');
        }
        break;
      case 'act_dao_zhengyi':
        if (S.daoSect) {
          logs.push('你已拜入「' + S.daoSect + '」，不再另择门派。');
        } else {
          S.daoSect = '龙虎正一派';
          S.daoLevel += 2;
          STATE.applyDelta(S, { mood: 8 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '入龙虎正一派', detail: S.age + '岁拜入火居正一派，兼顾修行与尘世家室。' });
          logs.push('正式拜入「龙虎正一派」：道行+2、心气+8（可照常成家传业）。');
        }
        break;
      case 'act_dao_quanzhen':
        if (S.daoSect || (S.spouse && S.spouse.alive)) {
          logs.push('已定派或已成家室，不可再拜入清修全真派。');
        } else {
          S.daoSect = '武当全真派';
          S.daoLevel += 3;
          S.deathAge = Math.max(S.deathAge, 78);
          STATE.applyDelta(S, { health: 6, mood: 10 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '入武当全真派', detail: S.age + '岁立志清修，拜入武当全真派养气炼丹。' });
          logs.push('正式拜入「武当全真派」：道行+3、体魄+6、心气+10（清修延寿大增）。');
        }
        break;
      case 'act_dao_meditate':
        S.daoLevel += (S.stage === 'elder' ? 2 : 1);
        if (S.daoLevel >= 16 && S.health >= 65) S.deathAge = Math.max(S.deathAge, 85 + Math.floor(nextRand(S) * 8));
        if (S.stage === 'elder') {
          STATE.applyDelta(S, { health: 6, mood: 8 });
          logs.push('深山辟谷吐纳：道行+2（现' + S.daoLevel + '层）、体魄+6、心气+8。');
        } else {
          STATE.applyDelta(S, { health: 4, mood: 5 });
          logs.push('青山静坐吐纳：道行+1（现' + S.daoLevel + '层）、体魄+4、心气+5。');
        }
        break;
      case 'act_dao_ritual': {
        var dPay = Math.round((185 + S.daoLevel * 12) * sMult);
        STATE.applyDelta(S, { copper: dPay, family: 2, health: -1 });
        logs.push('采药行医与祈福斋醮：铜钱+' + dPay + '、家族+2。');
        break;
      }
      case 'act_mil_drill':
        S.skills.martial = Math.min(15, S.skills.martial + 1);
        STATE.applyDelta(S, { health: 3, mood: 3 });
        logs.push('操练阵法研习兵书：武艺+1（现' + S.skills.martial + '）、体魄+3。');
        break;
      case 'act_mil_battle': {
        STATE.applyDelta(S, { health: -5 });
        var battleWin = nextRand(S) < computeBattleWinProb(S);
        if (battleWin) {
          S.militaryMerit += 2;
          STATE.applyDelta(S, { copper: 260, family: 3, mood: 6 });
          syncMilitaryRank(S);
          logs.push('【巡哨破寇立功！】捷报上闻：赏钱+260文、军功+2（现' + S.militaryMerit + '）、家族+3！');
        } else {
          S.militaryMerit += 1;
          STATE.applyDelta(S, { copper: 100, health: -5, mood: -4 });
          syncMilitaryRank(S);
          logs.push('激战失利身负刀伤（体魄再-5），拼死稳住防线得抚恤+100文、军功+1。');
        }
        break;
      }
      case 'act_mil_campaign': {
        STATE.applyDelta(S, { health: -9 });
        var campP = STATE.clamp(computeBattleWinProb(S) - 0.12, 0.20, 0.80);
        if (nextRand(S) < campP) {
          S.militaryMerit += 5;
          STATE.addReputation(S, 2);
          STATE.applyDelta(S, { silver: 1, family: 6, mood: 12 });
          syncMilitaryRank(S);
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '奇袭大战建奇功', detail: S.age + '岁挂帅奇袭破敌，立军功五点、威震东南！' });
          logs.push('【大战告捷！】亲率精锐直捣贼巢斩获颇丰：军功+5（现' + S.militaryMerit + '）、赏银+1两、声望+2！');
        } else {
          S.militaryMerit += 2;
          STATE.applyDelta(S, { health: -10, mood: -8 });
          syncMilitaryRank(S);
          logs.push('【血战遇伏重伤！】敌军援兵合围，你拼杀突围身受重创（体魄再-10），九死一生带回军功+2！');
        }
        break;
      }
      case 'act_mil_escort': {
        var ePay = Math.round((170 + S.skills.martial * 14) * sMult);
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: ePay, health: -1 });
        logs.push('护送运河商船：镖银铜钱+' + ePay + '、商誉+1。');
        break;
      }
      case 'act_repay_debt': {
        if (S.debt <= 0) {
          logs.push('名下已无旧债，无需再还。');
          break;
        }
        var payAmt = Math.min(1, S.debt);
        var payCopper = Math.round(payAmt * 1000);
        if (STATE.spendCopper(S, payCopper)) {
          S.debt = STATE.roundDebt(S.debt - payAmt);
          STATE.applyDelta(S, { family: 3, mood: 4 });
          logs.push('销契清偿旧债 ' + payAmt + ' 两：银钱-' + payCopper + '文、余债' + S.debt + '两、心气+4。');
        } else {
          logs.push('银钱不足' + payCopper + '文，未能销契还债。');
        }
        break;
      }
      case 'act_buy_land': {
        var bLandCost = computeLandBuyCost(S);
        if (S.flags.boughtLandYear === S.adYear) {
          logs.push('本年已置买过良田，待来年再寻地契。');
        } else if (STATE.spendCopper(S, bLandCost)) {
          S.flags.boughtLandYear = S.adYear;
          var famB = S.stage === 'elder' ? 5 : 4;
          STATE.applyDelta(S, { land: 1, family: famB, mood: 5 });
          if (S.land >= 5 && S.originId === 'tenant' && !S.flags.boughtOutLand) {
            S.flags.boughtOutLand = true;
            logs.push('置买江南水田一亩：银钱-' + (bLandCost / 1000) + '两、田亩+1（现' + S.land + '亩，从此摆脱佃租！）、家族+' + famB + '！');
          } else {
            logs.push('置买江南水田一亩：银钱-' + (bLandCost / 1000) + '两、田亩+1（现' + S.land + '亩）、家族+' + famB + '！');
          }
          if ([5, 10, 15, 20, 30, 50].indexOf(S.land) >= 0) {
            S.chronicle.push({ age: S.age, adYear: S.adYear, title: '置田里程碑 · 名下达' + S.land + '亩', detail: S.age + '岁购置江南良田，名下恒产正式突破' + S.land + '亩！' });
          }
        } else {
          logs.push('银钱不足' + (bLandCost / 1000) + '两，买田契约未能成交。');
        }
        break;
      }
      case 'act_pawn_land':
        if (S.land >= 2) {
          STATE.applyDelta(S, { land: -1, silver: 2, copper: 400, family: -3, mood: -4 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '典田应急', detail: S.age + '岁典卖水田一亩换银二两四钱以解燃眉之急。' });
          logs.push('典卖水田一亩应急：田亩-1（余' + S.land + '亩）、得白银+2两、铜钱+400文、家族-3。');
        } else {
          logs.push('名下仅剩保底薄田，不可再典。');
        }
        break;
      case 'act_grain_buy': {
        var bCost = ((S.climate && S.climate.ricePrice) || 350) * 2;
        if (STATE.spendCopper(S, bCost)) {
          STATE.applyDelta(S, { rice: 2, mood: 2 });
          logs.push('趁丰年米贱购入余粮：铜钱-' + bCost + '文、存米+2石。');
        } else {
          logs.push('银钱不足' + bCost + '文，未能趁贱买粮。');
        }
        break;
      }
      case 'act_grain_sell': {
        if (S.rice >= 2) {
          var sGain = ((S.climate && S.climate.ricePrice) || 560) * 2;
          STATE.applyDelta(S, { rice: -2, copper: sGain, mood: 3 });
          logs.push('趁米价高企粜出陈米：存米-2石、铜钱+' + sGain + '文。');
        } else {
          logs.push('仓中存米不足2石，未能粜粮。');
        }
        break;
      }
      case 'act_spouse_bond':
        if (S.spouse && S.spouse.alive) {
          ctx.updateAffection(9);
          var hpB = S.stage === 'elder' ? 4 : 3;
          STATE.applyDelta(S, { mood: 7, health: hpB, family: 3 });
          logs.push('陪伴' + S.spouse.name + '谈心分担：夫妻情分+9（现' + S.spouse.affection + '/100）、心气+7、体魄+' + hpB + '。');
        }
        break;
      case 'act_spouse_gift':
        if (S.spouse && S.spouse.alive && STATE.spendCopper(S, 60)) {
          ctx.updateAffection(11);
          STATE.applyDelta(S, { mood: 7, family: 3 });
          logs.push('给' + S.spouse.name + '备了份贴心礼物：铜钱-60、夫妻情分+11（现' + S.spouse.affection + '/100）、家族+3。');
        } else {
          logs.push('银钱不足60文，未能置办礼物。');
        }
        break;
      case 'act_family_outing':
        if (STATE.spendCopper(S, 45)) {
          ctx.updateAffection(6);
          S.heirPrep.family = Math.min(10, (S.heirPrep.family || 0) + 1);
          STATE.applyDelta(S, { family: 4, mood: 7, health: 2 });
          logs.push('全家逛城隍庙会：铜钱-45、夫妻情分+6、家族+4、心气+7，孩儿一路欢笑。');
        } else {
          logs.push('银钱不足45文，庙会之行暂缓。');
        }
        break;
      case 'act_social':
        if (STATE.spendCopper(S, 30)) {
          STATE.addReputation(S, 1);
          if (S.skills.literacy >= 3) S.skills.literacy = Math.min(15, S.skills.literacy + 1);
          STATE.applyDelta(S, { mood: 8, health: 2 });
          logs.push('茶肆文会访友散心：铜钱-30、心气+8、体魄+2、商誉+1。');
        } else {
          logs.push('茶钱不足30文，未能赴会。');
        }
        break;
      case 'act_elder_teach': {
        var teachPay = 110 + S.reputation * 6;
        S.heirPrep.literacy = Math.min(3, (S.heirPrep.literacy || 0) + 1);
        STATE.applyDelta(S, { copper: teachPay, family: 3, health: -1, mood: 5 });
        logs.push('坐馆授徒修撰族谱：铜钱+' + teachPay + '、家族+3、下代开局识字底子+1。');
        break;
      }
      case 'act_elder_adopt':
        if (STATE.spendCopper(S, 200)) {
          var an = DATA.BOY_NAMES[Math.floor(nextRand(S) * DATA.BOY_NAMES.length)];
          S.children.push({ name: an, sex: '男', bornAge: Math.max(18, S.age - 16), aspiration: '过继贤侄', personalityId: 'diligent', personalityName: '勤谨务实', adopted: true, married: false });
          STATE.applyDelta(S, { family: 10, mood: 10 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '生前亲择立嗣 · ' + an, detail: S.age + '岁亲择族中贤侄' + an + '过继承祧。' });
          logs.push('依礼择立贤侄「' + an + '」为嗣子：铜钱-200、家族+10，半生家业有了亲传托付！');
        } else {
          logs.push('宗祠礼酒不足200文，立嗣暂缓。');
        }
        break;
      case 'act_elder_travel':
        if (STATE.spendCopper(S, 90)) {
          if (S.spouse && S.spouse.alive) ctx.updateAffection(8);
          STATE.applyDelta(S, { mood: 12, health: 5 });
          logs.push('泛舟游历江南山水：铜钱-90、心气+12、体魄+5，太湖烟波尽收眼底！');
        } else {
          logs.push('盘缠不足90文，泛舟之游暂缓。');
        }
        break;
      case 'act_rest':
        if (S.stage === 'elder' && S.spouse && S.spouse.alive) ctx.updateAffection(4);
        STATE.applyDelta(S, { health: 8, mood: 5 });
        logs.push('安心歇息将养：体魄+8、心气+5' + (S.stage === 'elder' && S.spouse && S.spouse.alive ? '、夫妻情分+4。' : '。'));
        break;
    }
  }

  // ═══ L0 透明守恒家计结算（春夏秋轻量季结 + 冬末统一结全年田赋、租谷、工坊/官俸/版税年红！） ═══
  function settleBackgroundEconomy(S, yearsSpan, notes, econStage) {
    // 季中（春→夏 / 夏→秋 / 秋→冬）：寻常生活按时作息自然回元（+3体魄），不做重复年税扣费！
    if (yearsSpan === 0) {
      var natRec = econStage === 'elder' ? (S.route === 'daoist' ? 2 : 1) : 3;
      if (S.health > 0 && S.health < 92) STATE.applyDelta(S, { health: natRec });
      if (S.mood > 74) STATE.applyDelta(S, { mood: -2 });
      else if (S.mood < 46) STATE.applyDelta(S, { mood: 1 });
      STATE.tidyCurrency(S, notes);
      return;
    }

    var scale = 1.0;
    var climate = S.climate || DATA.CLIMATES[1];
    var spouseAlive = Boolean(S.spouse && S.spouse.alive);

    var riceIn = 0;
    var copperIn = 0;
    var land = S.land || 0;

    if (econStage === 'childhood') {
      riceIn = Math.max(1, Math.floor(land * 0.3));
      copperIn = 120 + (S.originId === 'artisan' ? 160 : 0);
    } else {
      // 1. 田产与桑棉净收（12亩以上雇佃分收边际递减，杜绝无上限雪球！）
      var cropMode = S.flags.cropDecided;
      var effLand = land <= 12 ? land : (12 + (land - 12) * 0.42);
      var landRice = Math.max(0, Math.floor(effLand * 0.34) + climate.farmRiceMod);
      if (cropMode === 'cash_crop') {
        landRice = Math.max(0, landRice - 1);
        copperIn += 160;
      }
      riceIn += landRice;

      // 2. 路线年红 / 官俸 / 军俸 / 书坊年版权税
      if (S.ventureScale >= 1) {
        var vs = DATA.VENTURE_SCALES[Math.min(S.ventureScale, 6)];
        var vt = DATA.getVentureType(S.ventureType);
        var vtClimateAdd = (vt && climate.id === vt.climateBonus) ? 110 : 0;
        copperIn += (vs.copperProfit + vtClimateAdd);
        if (vs.silverProfit > 0) {
          S.silver += vs.silverProfit;
          notes.push('字号岁末分红白银+' + vs.silverProfit + '两');
        }
      } else {
        var rInfo = DATA.getRoute(S.route);
        if (rInfo) {
          copperIn += Math.round(rInfo.baseIncome.copper * 0.45);
          riceIn += Math.min(1, rInfo.baseIncome.rice);
        }
      }
      if ((S.officialRank || 0) >= 1) {
        var oObj = DATA.OFFICIAL_RANKS[Math.min(S.officialRank, DATA.OFFICIAL_RANKS.length - 1)];
        if (oObj && oObj.salarySilver > 0) {
          S.silver += oObj.salarySilver;
          notes.push(oObj.title + '岁俸白银+' + oObj.salarySilver + '两');
        }
      }
      if (S.examTier >= 4) {
        riceIn += 1;
        notes.push('廪膳生员官给廪米+1石');
      }
      if (S.route === 'literati_lady' && (S.ladyFame || 0) >= 2) {
        var royalty = S.ladyFame >= 4 ? 300 : (S.ladyFame >= 3 ? 220 : 130);
        copperIn += royalty;
        notes.push('阊门书肆诗集印刻润笔+' + royalty + '文');
      }
      if (S.masterpieces && S.masterpieces.length) {
        var bookRoyalty = 0;
        S.masterpieces.forEach(function (m) { bookRoyalty += (m.annualRoyalty || 0); });
        if (bookRoyalty > 0) {
          copperIn += bookRoyalty;
          notes.push('传世名著年印版税+' + bookRoyalty + '文');
        }
      }
      if (S.militaryRank >= 1) {
        var mr = DATA.getMilitaryRanks(S.gender)[S.militaryRank];
        if (mr && mr.bonusCopper) copperIn += Math.round(mr.bonusCopper * 0.72);
      }
      if (S.daoTitle) {
        S.silver += 1;
        notes.push('敕封年例供奉白银+1两');
      }
    }

    // 3. 配偶持家与夫妻情分红利 + 成年儿女反哺
    if (spouseAlive) {
      var spCopper = Math.round((S.spouse.copperBonus || 160) * 0.72)
        + (S.spouse.affection >= 75 ? 60 : 0)
        + (S.flags.newLoom ? 110 : 0);
      copperIn += Math.round(spCopper * scale);
      riceIn += (S.spouse.riceBonus || 0);
      if (S.spouse.healthBonus) {
        STATE.applyDelta(S, { health: S.spouse.healthBonus });
      }
      if (S.spouse.affection >= 75) notes.push('夫妻同心持家增收');
    }

    var activeKids = (S.children || []).filter(function (c) {
      var ca = S.age - (c.bornAge || S.age);
      return ca >= 0 && ca < 18;
    }).length;
    var grownKids = (S.children || []).filter(function (c) {
      return (S.age - (c.bornAge || S.age)) >= 16;
    }).length;
    if (grownKids > 0) {
      var kidHelp = Math.round(grownKids * (S.flags.supportedChildDream ? 190 : 110) * (yearsSpan >= 3 ? 1.4 : 1));
      copperIn += kidHelp;
      notes.push('儿女长成贴补家用+' + kidHelp + '文');
      if (S.flags.childStayedHome) {
        riceIn += 1;
        notes.push('留家儿女帮耕存米+1石');
      }
    }

    // 4. 真实年度支出：全年柴米油盐衣履修缮人情（持家与沉稳性情可省！）+ 田赋里甲（优免限额20亩）+ 世袭差役
    var levyCopper = 0;
    var trObj = DATA.getTrait(S.traitId);
    if (econStage !== 'childhood') {
      var baseUpkeep = 420 + (spouseAlive ? 170 : 0) + activeKids * 120;
      var choreSave = Math.min(Math.round(baseUpkeep * 0.36), (S.skills.chore || 0) * 18);
      var traitSave = Math.round((baseUpkeep - choreSave) * (trObj.upkeepSave || 0));
      var upkeep = Math.round((baseUpkeep - choreSave - traitSave) * scale);
      levyCopper += upkeep;

      // 普遍田赋与里甲银（按明代万历「优免限额」：前 20 亩享优免 80%，超出 20 亩之大庄园照章纳江南重赋！）
      var exemptLand = S.taxExempt ? Math.min(land, 20) : 0;
      var fullTaxLand = land - exemptLand;
      var rawLandTax = Math.round((land * 40 + 65) * scale);
      if (S.family < 35) rawLandTax = Math.round(rawLandTax * 1.15);
      if (S.taxExempt) {
        var actualTax = Math.round(((exemptLand * 40 + 65) * 0.2 + fullTaxLand * 55) * scale);
        var savedTax = Math.max(0, rawLandTax - actualTax);
        levyCopper += actualTax;
        if (savedTax > 0) notes.push('凭优免限额省田赋里甲银' + savedTax + '文');
      } else {
        levyCopper += rawLandTax;
      }

      // 世袭差役（匠籍班匠银 / 军户盘缠 / 大户杂役）
      var origin = DATA.getOrigin(S.originId);
      if (origin && origin.annualBurden) {
        if (S.taxExempt) {
          notes.push('免除「' + origin.annualBurden.label + '」');
        } else {
          levyCopper += Math.round(origin.annualBurden.copper * (yearsSpan >= 3 ? 1.4 : 1));
        }
      }

      // 佃农交租（直至买足 5 亩脱离佃籍）
      if (S.originId === 'tenant' && land <= 4 && !S.flags.boughtOutLand) {
        var rentRice = 1;
        if (riceIn + S.rice >= rentRice + 1) {
          riceIn -= rentRice;
          notes.push('佃田纳租谷1石');
        } else {
          var rentCash = Math.round(280 * scale);
          levyCopper += rentCash;
          notes.push('佃田折纳租银' + rentCash + '文');
        }
      }
    }

    // 5. 债息（按年跨真实缩放！）
    if (S.debt > 0) {
      var interest = Math.round(S.debt * 165 * scale);
      levyCopper += interest;
      notes.push('旧债息钱支出' + interest + '文');
    }

    // 6. 净铜钱结算（借债多出零钱精确入账，绝不销毁铜钱！）
    var netCopper = copperIn - levyCopper;
    if (netCopper >= 0) {
      S.copper += netCopper;
    } else {
      var shortfall = -netCopper;
      if (!STATE.spendCopper(S, shortfall)) {
        var avail = liquidCopper(S);
        STATE.spendCopper(S, avail);
        var rem = shortfall - avail;
        if (S.debt < 10) {
          var addDebt = Math.min(2, Math.max(0.5, Math.ceil((rem / 1000) * 2) / 2));
          var borrowedCopper = Math.round(addDebt * 1000);
          S.debt = STATE.roundDebt(S.debt + addDebt);
          if (borrowedCopper > rem) {
            S.copper += (borrowedCopper - rem);
          }
          notes.push('银钱不敷借债' + addDebt + '两周转');
        } else {
          STATE.applyDelta(S, { health: -4, mood: -4 });
          notes.push('债重难借，节衣缩食硬熬（体魄-4）');
        }
      }
    }

    // 7. 存米与全家全年真实口粮消耗（单人 2 石、夫妇 3 石、添孩渐增）
    S.rice = Math.max(0, S.rice + riceIn);
    var needRice = econStage === 'childhood' ? 1 : Math.min(5, (spouseAlive ? 3 : 2) + Math.floor((activeKids + 1) / 2));
    if (S.rice >= needRice) {
      S.rice -= needRice;
    } else {
      var miss = needRice - S.rice;
      S.rice = 0;
      var buyCost = miss * climate.ricePrice;
      if (STATE.spendCopper(S, buyCost)) {
        notes.push('市面籴米' + miss + '石度口（花' + buyCost + '文）');
      } else {
        STATE.applyDelta(S, { health: -5, mood: -4 });
        notes.push('米缸见底掺糠菜度日（体魄-5）');
      }
    }

    // 8. 心气自然波动（高心气微养身，不再永远钉死 100！）
    if (S.mood >= 80) {
      STATE.applyDelta(S, { health: 1 });
    }
    if (S.mood > 72) STATE.applyDelta(S, { mood: -4 });
    else if (S.mood > 66) STATE.applyDelta(S, { mood: -2 });
    else if (S.mood < 46) STATE.applyDelta(S, { mood: 2 });

    // 9. 晚年岁末体魄衰减（温和，保证四季玩得从容）
    if (econStage === 'elder') {
      var decay = S.route === 'daoist' ? 1 : 2;
      STATE.applyDelta(S, { health: -decay });
    }

    STATE.tidyCurrency(S, notes);
  }

  function buildDeathEnding(S) {
    var eraSpan = DATA.formatEraSpan(S.birthAdYear, S.adYear);
    var isImmortal = S.route === 'daoist' && S.daoLevel >= 16 && S.health >= 55;
    var isF = S.gender === '女';
    var hasGreatBook = Boolean(S.masterpieces && S.masterpieces.some(function (m) { return m.tier >= 3; }));
    var badge = 'LIFE CHRONICLE · 江南烟火传';
    var headline = '享年 ' + S.age + ' 岁 · ' + STATE.identityLabel(S);
    var body = '';

    if (isImmortal) {
      badge = 'LEGENDARY ASCENSION · 《明史·方技传》';
      headline = '享年 ' + S.age + ' 岁 · ' + (S.daoLevel >= 28 ? '太湖医仙 · 入山羽化' : '入山羽化，莫测所终');
      body = S.fullName + '这一世修道济世至高深境界，年近九旬犹鹤发童颜。某日秋晨独入太湖云雾深山，唯留道冠旧履于松石之上，江南百姓立碑奉为活神仙。';
    } else if (S.age < 35) {
      badge = 'FLEETING YOUTH · 少年早逝';
      headline = '年仅 ' + S.age + ' 岁 · 英年早逝';
      body = S.fullName + '生逢' + eraSpan + '之间，尚未走完半生便积劳成疾或血战捐躯。亲友在河畔送别，把你未竟的志业与余产交予后人续写。';
    } else if ((S.officialRank || 0) >= 4) {
      badge = 'GRAND SECRETARY · 《明史·名臣列传》';
      headline = '享年 ' + S.age + ' 岁 · ' + (S.isZhuangyuan ? '状元及第 · ' : '') + '内阁首辅 · 柱国重臣';
      body = S.fullName + '起自江南' + S.originName + '，历经' + eraSpan + '风雨，从寒门青衿一路登科入阁、位极文渊阁大学士，力推新政泽被苍生，谥号文忠、永载《明史》！';
    } else if ((S.militaryRank || 0) >= 6) {
      badge = 'LEGENDARY GENERAL · 《明史·名将列传》';
      headline = '享年 ' + S.age + ' 岁 · ' + (isF ? '敕封镇海一品女帅 · 巾帼传奇' : '敕封镇海侯 · 一代名将');
      body = S.fullName + '生于' + eraSpan + '多事之秋，凭铁血战功从江南乡勇杀成封侯统帅，抗倭卫疆、功垂武庙，后世与戚继光并称东南柱石！';
    } else if (hasGreatBook || (S.ladyFame || 0) >= 5) {
      badge = 'LITERARY MASTER · 《明史·文苑列传》';
      headline = '享年 ' + S.age + ' 岁 · 晚明一代大文豪 · 奇书传世';
      body = S.fullName + '纵横' + eraSpan + '江南文坛，亲撰传世奇书轰动阊门与士林。身后书卷数百年翻刻不绝，成为大明文学史上熠熠生辉的名字！';
    } else if ((S.ventureScale || 0) >= 5 || S.silver >= 65) {
      badge = 'MERCHANT KING · 江南商史巨擘';
      headline = '享年 ' + S.age + ' 岁 · 海上商王 · 江南首富';
      body = S.fullName + '乘' + eraSpan + '大航海白银狂潮，从运河小舟做成跨海船队与江南巨富字号，富而好仁、修桥设仓，江湖尊为当代沈万三！';
    } else if (S.route === 'craft' && (S.skills.craft || 0) >= 13 && (S.reputation || 0) >= 14) {
      badge = 'MASTER ARTISAN · 百工天工宗师';
      headline = '享年 ' + S.age + ' 岁 · ' + (isF ? '传世顾绣大宗师' : '一代天工巨匠');
      body = S.fullName + '毕生深耕百工绝艺，绝世巧作流传海内，获朝廷免除匠籍折银并入祀江南百工祠，名垂科技与工艺史！';
    } else if (S.examTier >= 6) {
      badge = 'IMPERIAL SCHOLAR · 金榜乡贤';
      headline = '享年 ' + S.age + ' 岁 · ' + (S.isZhuangyuan ? '状元及第 · ' : '赐进士出身 · ') + (S.officialPost || '江南清官');
      body = S.fullName + '历' + eraSpan + '风云，寒窗苦读终登春闱金榜，出仕勤政、致仕修志，为江南门楣立下百年书香气象。';
    } else if (S.examTier === 5) {
      badge = 'PROVINCIAL GRADUATE · 孝廉清望';
      headline = '享年 ' + S.age + ' 岁 · 江南举人 · 耕读传家';
      body = S.fullName + '历经' + eraSpan + '，于三年秋闱大比中脱颖而出，以举人清望泽被宗族乡里。';
    } else if ((S.ladyFame || 0) >= 4) {
      badge = 'LITERATI MASTER · 江南文坛大家';
      headline = '享年 ' + S.age + ' 岁 · 江南文坛大家 · 诗集传世';
      body = S.fullName + '纵横' + eraSpan + '吴中文坛，主持诗社、总纂闺秀总集，身后诗卷仍在阊门书肆翻刻不绝。';
    } else if ((S.militaryRank || 0) >= 4) {
      badge = 'DEFENDER OF JIANGNAN · 勋业留名';
      headline = '享年 ' + S.age + ' 岁 · ' + (isF ? '诰封忠义女侠' : '东南名将') + ' · 保境安民';
      body = S.fullName + '在' + eraSpan + '烽烟中凭一身胆魄护住江南乡梓，坊间长传当年威名。';
    } else if (S.land >= 12) {
      badge = 'ESTEEMED HOUSEHOLD · 良田大户';
      headline = '享年 ' + S.age + ' 岁 · 江南良田大户';
      body = S.fullName + '在' + eraSpan + '间一寸寸买田立业，把一户寻常农家经营成十里八乡称道的殷实恒产。';
    } else {
      var spClause = S.spouse ? ('曾与' + S.spouse.name + '携手烟火，') : '独行世间自在清静，';
      var kidClause = S.children.length > 0 ? ('膝下育有' + S.children.length + '位后辈。') : '身后家业留由宗族承续。';
      body = S.fullName + '从' + DATA.formatMingYear(S.birthAdYear) + '走到' + DATA.formatMingYear(S.adYear) + '，历经' + eraSpan + '岁月。虽未封侯拜相，却以一双凡人之手走过四季寒暑，' + spClause + kidClause + '大明三百年，正是千千万万如你般的普通人撑起了江南人间烟火。';
    }

    // 自动修撰专属《明史·[姓名]列传》史官碑文！
    var bioParts = [];
    bioParts.push('【人物本传】' + S.fullName + '，江南' + S.originName + '人，性' + (S.traitName || '沉稳') + '，生于' + DATA.formatMingYear(S.birthAdYear) + '，卒于' + DATA.formatMingYear(S.adYear) + '，享年' + S.age + '岁。终官/名号：' + STATE.identityLabel(S) + '。');
    if (S.historyStances && S.historyStances.length) {
      bioParts.push('【历史洪流】' + S.historyStances.map(function (st) { return st.era + '「' + st.title + '」：' + st.stance; }).join('；') + '。');
    }
    var closeFigs = [];
    Object.keys(S.historicalFriends || {}).forEach(function (fid) {
      var rec = S.historicalFriends[fid];
      if (rec && rec.affinity >= 45) {
        var fObj = DATA.getHistoricalFigure(fid);
        if (fObj) closeFigs.push(fObj.name + '（' + (rec.affinity >= 75 ? '莫逆之交' : '知交') + '）');
      }
    });
    if (closeFigs.length) {
      bioParts.push('【名流交游】平生与' + closeFigs.join('、') + '相契最深，传为吴中佳话。');
    }
    if (S.masterpieces && S.masterpieces.length) {
      bioParts.push('【传世著作】著有' + S.masterpieces.map(function (m) {
        return '《' + m.title + '》（' + m.tierLabel + (m.prefaceBy ? ('·' + m.prefaceBy + '作序') : '') + '）';
      }).join('、') + '，刊行海内、收入家族书库。');
    }
    var isLegend = Boolean(isImmortal || (S.officialRank || 0) >= 3 || (S.militaryRank || 0) >= 5 || hasGreatBook || (S.ladyFame || 0) >= 4 || (S.ventureScale || 0) >= 5 || S.silver >= 60);
    bioParts.push('【太史赞曰】' + (isLegend
      ? ('布衣崛起而能留名青史、纵横' + eraSpan + '风云，实乃江南豪杰之翘楚！')
      : ('生逢大明沧桑，不慕虚华而守住一灶烟火与一脉家风，亦是人间极难得之完满。')));

    return { isImmortal: isImmortal, badge: badge, headline: headline, body: body, mingHistoryBio: bioParts };
  }

  function finishDeath(S, finalSummary) {
    if (finalSummary) S.lastTurnSummary = finalSummary;
    else if (S.turnSummary) S.lastTurnSummary = S.turnSummary;
    S.stage = 'death';
    S.apMax = 0;
    S.picks = [];
    S.activeEvent = null;
    S.activeEventResult = null;
    var ending = buildDeathEnding(S);
    var funeralCost = ending.isImmortal ? 150 : 300;
    STATE.spendCopper(S, Math.min(funeralCost, liquidCopper(S)));

    S.chronicle.push({
      age: S.age,
      adYear: S.adYear,
      title: ending.isImmortal ? '入山羽化·莫测所终' : '寿终归土',
      detail: ending.headline
    });

    S.lineageHistory.push({
      generation: S.generation,
      fullName: S.fullName,
      gender: S.gender,
      identity: STATE.identityLabel(S),
      routeName: S.routeName,
      birthAdYear: S.birthAdYear,
      deathAdYear: S.adYear,
      deathAge: S.age,
      estateText: '银' + S.silver + '两 · 钱' + S.copper + '文 · 米' + S.rice + '石 · 田' + S.land + '亩' + (S.debt > 0 ? (' · 债' + S.debt + '两') : '')
    });

    S.deathSummary = {
      isImmortal: ending.isImmortal,
      badge: ending.badge,
      headline: ending.headline,
      body: ending.body,
      mingHistoryBio: ending.mingHistoryBio || [],
      estate: STATE.snapshotResources(S)
    };
  }

  function resolveActiveEvent(S, choiceIndex) {
    if (!S.activeEvent || S.activeEventResult) return null;
    var evDef = EVENTS.EVENTS.filter(function (e) { return e.id === S.activeEvent.id; })[0];
    if (!evDef) { S.activeEvent = null; return null; }
    var choices = evDef.choices(S);
    var chosen = choices[choiceIndex];
    if (!chosen || !chosen.can(S)) return null;

    var before = STATE.snapshotResources(S);
    var ctx = makeEventCtx(S);
    var outcomeText = chosen.run(S, ctx);
    var after = STATE.snapshotResources(S);
    STATE.recordLedger(S, '际遇 · ' + S.activeEvent.title, before, chosen.label);
    S.activeEventResult = {
      choiceLabel: chosen.label,
      outcomeText: outcomeText,
      before: before,
      after: after,
      bornChildIdx: S.flags.lastBornChildIdx != null ? S.flags.lastBornChildIdx : null
    };
    S.flags.lastBornChildIdx = null;

    // 关键修复：事件后立刻重算精力上限、校验已选行动，并在体魄归零时立刻结算寿终！
    S.apMax = computeApMax(S);
    revalidatePicks(S);
    if (S.health <= 0 && S.stage !== 'childhood' && S.stage !== 'choose_route') {
      finishDeath(S, {
        fromAge: S.age,
        toAge: S.age,
        logs: ['际遇「' + S.activeEvent.title + '」：' + outcomeText],
        econNotes: ['体魄耗尽，寿缘已至'],
        before: before,
        after: after
      });
    }
    return S.activeEventResult;
  }

  function dismissEventResult(S) {
    S.activeEvent = null;
    S.activeEventResult = null;
    S.apMax = computeApMax(S);
    revalidatePicks(S);
  }

  function commitTurn(S) {
    if (S.stage === 'choose_route' || S.stage === 'death') return null;
    if (S.activeEvent) return null;

    var before = STATE.snapshotResources(S);
    var logs = [];
    var econNotes = [];
    var prevStage = S.stage;
    var prevAge = S.age;
    var prevSeasonIdx = S.seasonIdx || 0;
    var prevSeasonName = DATA.getSeason(prevSeasonIdx).name;

    // 1. 执行本季所选行动
    var picks = S.picks || [];
    if (picks.length === 0) {
      logs.push('本季未作特别安排，顺其自然过活。');
    } else {
      picks.forEach(function (pid) {
        executeAction(S, pid, logs);
      });
    }

    // 2. 四季推进时间轴：
    //    - 幼年：1 → 6 → 8 → 10 → 12 → 14 → 15 → 16(choose_route)，每节点 3 点精力
    //    - 16 岁起：严格春(0) → 夏(1) → 秋(2) → 冬(3) → 次年春(0)，冬末统一结算全年家计与衰老！
    var yearsSpan = 0;
    var nextStage = prevStage;
    var nextSeasonIdx = prevSeasonIdx;
    if (prevStage === 'childhood') {
      if (S.age < 6) { yearsSpan = 6 - S.age; S.age = 6; }
      else if (S.age < 8) { yearsSpan = 8 - S.age; S.age = 8; }
      else if (S.age < 10) { yearsSpan = 10 - S.age; S.age = 10; }
      else if (S.age < 12) { yearsSpan = 12 - S.age; S.age = 12; }
      else if (S.age < 14) { yearsSpan = 14 - S.age; S.age = 14; }
      else if (S.age < 15) { yearsSpan = 15 - S.age; S.age = 15; }
      else { yearsSpan = 1; S.age = 16; nextStage = 'choose_route'; nextSeasonIdx = 0; }
    } else {
      if (prevSeasonIdx < 3) {
        nextSeasonIdx = prevSeasonIdx + 1;
        yearsSpan = 0;
      } else {
        nextSeasonIdx = 0;
        yearsSpan = 1;
        S.age += 1;
        if (prevStage === 'youth' && S.age >= 24) nextStage = 'adult';
        else if (prevStage === 'adult' && S.age >= 55) nextStage = 'elder';
      }
    }

    settleBackgroundEconomy(S, yearsSpan, econNotes, prevStage);

    // 3. 推进季节、年号、阶段与人物真实年龄（仅跨年或幼年跳岁时换气候与衰老！）
    S.stage = nextStage;
    S.seasonIdx = nextSeasonIdx;
    S.turn += 1;
    if (yearsSpan > 0) {
      S.adYear += yearsSpan;
      S.climate = DATA.pickClimate(S.adYear, S.seed);
      syncCastAging(S, yearsSpan, econNotes);
      if (S.stage === 'elder' && S.health >= 78 && S.mood >= 70 && S.deathAge < 78) {
        S.deathAge += 1;
      }
    }

    var after = STATE.snapshotResources(S);
    var nextSeasonName = DATA.getSeason(nextSeasonIdx).name;
    var spanLabel = prevStage === 'childhood'
      ? (prevAge + '岁 → ' + S.age + '岁')
      : (prevAge + '岁·' + prevSeasonName + ' → ' + S.age + '岁·' + nextSeasonName + (yearsSpan > 0 ? '（岁末结账）' : ''));
    STATE.recordLedger(S, spanLabel, before, econNotes.join('；'));

    S.picks = [];
    S.apMax = computeApMax(S);

    var summary = {
      fromAge: prevAge,
      toAge: S.age,
      spanLabel: spanLabel,
      isYearEnd: yearsSpan > 0,
      logs: logs,
      econNotes: econNotes,
      before: before,
      after: after
    };
    S.turnSummary = summary;
    S.lastTurnSummary = summary;

    // 5. 寿终判定
    if (S.stage !== 'childhood' && S.stage !== 'choose_route' && (S.age >= S.deathAge || S.health <= 0)) {
      finishDeath(S, summary);
      return { logs: logs, econNotes: econNotes, died: true };
    }

    // 6. 为新一季/程挑选 1 个高匹配际遇或历史洪流大事件
    if (S.stage !== 'choose_route') {
      var evDef = EVENTS.pickEvent(S);
      if (evDef) {
        S.seenEvents.push(evDef.id);
        S.activeEvent = {
          id: evDef.id,
          tag: evDef.tag,
          isHistoryFlood: Boolean(evDef.isHistoryFlood),
          title: evDef.title(S),
          scene: evDef.scene(S),
          choices: evDef.choices(S).map(function (c, i) {
            return {
              index: i,
              label: c.label,
              traitBadge: c.traitBadge || '',
              costText: c.costText,
              effectText: c.effectText,
              can: Boolean(c.can(S)),
              why: c.why || ''
            };
          })
        };
        S.activeEventResult = null;
      }
    }

    return summary;
  }

  // 智能「稳过本年余季」：仅在玩家主动点击时自动安稳推完今年余下季节；
  // 途中一旦遇到历史洪流事件、家庭际遇、恰逢科举开考季、阶段变化或寿终，立刻自动停下交还玩家！
  function fastForwardYear(S) {
    if (!S || S.stage === 'childhood' || S.stage === 'choose_route' || S.stage === 'death' || S.activeEvent) {
      return { seasonsAdvanced: 0, stoppedReason: '当前不可快进' };
    }
    var startYear = S.adYear;
    var advanced = 0;
    var stoppedReason = '已安稳度过本年余季并完成岁末大结账。';
    for (var step = 0; step < 4; step++) {
      if (S.adYear !== startYear || S.stage === 'death' || S.stage === 'choose_route' || S.activeEvent) break;
      // 自动安排稳妥日常（优先体魄恢复、主业与著书，不乱花大钱/不乱上高危战场）
      var acts = getTurnActions(S);
      S.picks = [];
      for (var k = 0; k < S.apMax; k++) {
        var elig = acts.filter(function (a) { return !a.isModalAction && checkPickEligibility(S, a).ok; });
        if (!elig.length) break;
        var chosen = elig.find(function (a) {
          if (S.health < 65 && a.id === 'act_rest') return true;
          return a.id === 'act_farm_work' || a.id === 'act_craft_work' || a.id === 'act_merchant_broker'
            || a.id === 'act_study_polish' || a.id === 'act_lady_polish' || a.id === 'act_official_duty'
            || a.id === 'act_venture_operate' || a.id === 'act_dao_meditate' || a.id === 'act_mil_drill'
            || a.id === 'act_write_masterpiece' || a.id === 'act_elder_teach';
        }) || elig.find(function (a) { return a.id === 'act_rest'; }) || elig[0];
        if (chosen) togglePick(S, chosen.id);
      }
      commitTurn(S);
      advanced += 1;
      if (S.stage === 'death') {
        stoppedReason = '寿缘已至，已为你停下。';
        break;
      }
      if (S.activeEvent) {
        stoppedReason = '途遇「' + S.activeEvent.tag + '」，已自动停下交由你亲手定夺！';
        break;
      }
      if (S.route === 'scholar' && S.examTier < 6 && DATA.isExamOpenNow(S.examTier, S.adYear, S.seasonIdx || 0).open) {
        stoppedReason = '恰逢「' + DATA.getExamNameForYear(S.examTier, S.adYear) + '」开考之季，已自动停下！';
        break;
      }
    }
    return { seasonsAdvanced: advanced, stoppedReason: stoppedReason };
  }

  function startNextGeneration(S, opts) {
    opts = opts || {};
    var reqGender = opts.gender === '男' || opts.gender === '女' ? opts.gender : null;
    var carry = STATE.buildHeirCarry(S, opts.childIndex || 0, reqGender);
    var gender = reqGender || carry.gender;
    return STATE.createInitialState({
      originId: carry.originId,
      gender: gender,
      startMode: opts.startMode === 'childhood' ? 'childhood' : 'establishment',
      generation: S.generation + 1,
      carry: carry,
      lineageHistory: S.lineageHistory,
      seed: S.seed + '-g' + (S.generation + 1)
    });
  }

  var api = {
    liquidCopper: liquidCopper,
    hasCopper: hasCopper,
    computeApMax: computeApMax,
    apReason: apReason,
    computeStudyCost: computeStudyCost,
    computeExamProb: computeExamProb,
    computeOfficialPromoteProb: computeOfficialPromoteProb,
    computeLadyFameProb: computeLadyFameProb,
    computeBattleWinProb: computeBattleWinProb,
    computeActionCopperCost: computeActionCopperCost,
    getPendingBudget: getPendingBudget,
    checkPickEligibility: checkPickEligibility,
    revalidatePicks: revalidatePicks,
    togglePick: togglePick,
    getMatchmakingCandidates: getMatchmakingCandidates,
    marryCandidate: marryCandidate,
    getVisitableNpcs: getVisitableNpcs,
    visitNpc: visitNpc,
    getAvailableHistoricalFigures: getAvailableHistoricalFigures,
    meetHistoricalFigure: meetHistoricalFigure,
    getAvailableBookGenres: getAvailableBookGenres,
    startMasterpiece: startMasterpiece,
    chooseRoute: chooseRoute,
    pivotRoute: pivotRoute,
    getTurnActions: getTurnActions,
    resolveActiveEvent: resolveActiveEvent,
    dismissEventResult: dismissEventResult,
    commitTurn: commitTurn,
    fastForwardYear: fastForwardYear,
    startNextGeneration: startNextGeneration
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_SIM = api;
})(typeof window !== 'undefined' ? window : globalThis);
