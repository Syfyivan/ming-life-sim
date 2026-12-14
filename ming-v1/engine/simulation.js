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

  // ═══ 唯一口径核心公式（UI 展示与底层结算完全同源，零不一致！） ═══

  function computeApMax(S) {
    if (S.stage === 'choose_route' || S.stage === 'death') return 0;
    if (S.health < 35 || S.mood < 35) return 1;
    if (S.stage === 'elder' && S.health < 65) return 1;
    return 2;
  }

  function apReason(S) {
    if (S.health < 35) return '体魄偏弱（<35），本程仅 1 点精力，建议先将养';
    if (S.mood < 35) return '心气低落（<35），精力折损为 1 点，宜散心或陪家人缓一缓';
    if (S.stage === 'elder') {
      return S.health >= 65 ? '老当益壮（体魄≥65），仍享 2 点精力' : '年迈体衰（体魄<65），本程 1 点精力';
    }
    return '每程 2 点精力：可兼顾主业精进与家室生活（体魄与心气≥35 维持满精力）';
  }

  // 幼年开蒙费：宗族和睦（义塾≥70）或寒门书香人家享 90 文义塾减免，贫寒家若宗族稳亦能受益
  function computeStudyCost(S) {
    return (S.family >= 70 || S.originId === 'scholar') ? 90 : 150;
  }

  function computeExamProb(S) {
    var tier = DATA.EXAM_TIERS[Math.min(S.examTier || 0, DATA.EXAM_TIERS.length - 1)];
    if (!tier || !tier.nextExam) return 0;
    var trait = DATA.getTrait(S.traitId);
    var moodMod = S.mood >= 80 ? 0.05 : (S.mood < 35 ? -0.06 : 0);
    var famMod = S.family >= 75 ? 0.04 : 0;
    var spMod = (S.spouse && S.spouse.alive && S.spouse.scholarBonus) ? 0.05 : 0;
    var raw = tier.baseProb + (S.skills.literacy || 0) * 0.026 + (S.examMomentum || 0) + spMod + moodMod + famMod + (trait.examBonus || 0);
    return STATE.clamp(raw, 0.12, 0.88);
  }

  function computeLadyFameProb(S) {
    var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
    if (!lf || !lf.nextGoal) return 0;
    var trait = DATA.getTrait(S.traitId);
    var moodMod = S.mood >= 80 ? 0.05 : (S.mood < 35 ? -0.06 : 0);
    var famMod = S.family >= 75 ? 0.04 : 0;
    var spMod = (S.spouse && S.spouse.alive && S.spouse.scholarBonus) ? 0.05 : 0;
    var raw = lf.baseProb + (S.skills.literacy || 0) * 0.026 + (S.examMomentum || 0) + spMod + moodMod + famMod + (trait.examBonus || 0);
    return STATE.clamp(raw, 0.14, 0.90);
  }

  function computeBattleWinProb(S) {
    var trait = DATA.getTrait(S.traitId);
    var moodMod = S.mood >= 80 ? 0.04 : (S.mood < 35 ? -0.06 : 0);
    return STATE.clamp(0.56 + (S.skills.martial || 0) * 0.036 + moodMod + (trait.riskBonus || 0), 0.30, 0.92);
  }

  function computeRepayAmount(S, alreadyPickedCount) {
    var remDebt = STATE.roundDebt((S.debt || 0) - (alreadyPickedCount || 0));
    if (remDebt <= 0) return 0;
    return Math.min(1, remDebt);
  }

  function computeActionCopperCost(S, actId, priorPicks) {
    priorPicks = priorPicks || [];
    switch (actId) {
      case 'ch_care_fine': return 40;
      case 'ch_herb': return 70;
      case 'ch_study': return computeStudyCost(S);
      case 'ch_craft': return S.originId === 'artisan' ? 0 : 35;
      case 'act_merchant_trade': return 240;
      case 'act_study_polish': return 50;
      case 'act_lady_polish': return 40;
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
        return ns === 1 ? 600 : (ns * 1100);
      }
      case 'act_venture_sea': return 2000;
      case 'act_repay_debt': {
        var prevRepay = priorPicks.filter(function (p) { return p === 'act_repay_debt'; }).length;
        var amt = computeRepayAmount(S, prevRepay);
        return Math.round(amt * 1000);
      }
      case 'act_buy_land': return 3000;
      case 'act_grain_buy': return ((S.climate && S.climate.ricePrice) || 350) * 2;
      case 'act_spouse_gift': return 90;
      case 'act_family_outing': return 60;
      case 'act_social': return 40;
      case 'act_elder_adopt': return 200;
      case 'act_elder_travel': return 120;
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
      A.push({
        id: 'ch_study',
        group: '立身底子',
        name: isF ? '入闺塾/请老儒启蒙读书' : '入私塾/宗族义塾识字读书',
        cost: 1,
        costText: '铜钱-' + studyCost,
        effectText: '识字/文才+2 · 心气+4' + (studyCost === 90 ? '（宗族义塾/书香门第减费）' : ''),
        desc: '幼年识字将全额带入成年：科举、闺阁诗社、商号记账与避役皆大有用处。',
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

    // ─── 2. 青年与壮年（16–54 岁） ───
    if (S.stage === 'youth' || S.stage === 'adult') {
      var actMult = S.stage === 'adult' ? 1.55 : 1.0;
      // (A) 本路线核心精进（按当前阶梯真正蜕变，不再一辈子重复同一打工按钮！）
      if (S.route === 'farming') {
        var fPay = Math.round((130 + S.skills.farm * 16 + rTier * 22 + (S.climate.id === 'bumper' ? 60 : 0)) * actMult * (1 + (trait.craftBonus || 0)));
        var fRice = (S.stage === 'adult' ? 2 : 1) + (rTier >= 2 ? 1 : 0) + (S.climate.id === 'bumper' ? 1 : 0);
        var farmName = rTier >= 4
          ? '坐镇乡绅庄田 · 管租兴修义仓'
          : (rTier >= 2 ? '经营稻桑良田 · 雇工督耕扩收' : '精耕水田 · 修渠护禾');
        var farmDesc = rTier >= 4
          ? '已成十里八乡推重的良田大户，收租调水、积谷备荒、顺带抬高宗族乡望。'
          : (rTier >= 2 ? '良田成片，雇短工协力耕桑，稻谷与现钱双收！' : '把自家水田伺候精细，丰年多留余粮、灾年也能稳住口粮。');
        A.push({
          id: 'act_farm_work',
          group: '主业精进',
          name: farmName,
          cost: 1,
          costText: rTier >= 4 ? '体魄-2' : '体魄-3',
          effectText: '存米+' + fRice + ' · 铜钱+' + fPay + ' · 农事+1 · 持家+1' + (rTier >= 4 ? ' · 家族+3 · 商誉+1' : ''),
          desc: farmDesc,
          can: true,
          once: true
        });
        A.push({
          id: 'act_farm_sideline',
          group: '主业精进',
          name: isF ? (rTier >= 2 ? '统领家织桑蚕坊 · 售江南标布' : '养蚕缫丝织土布贴家') : (rTier >= 2 ? '圩田农闲兴修水利 · 兼营桑棉副业' : '农闲编篾修堤挣外快'),
          cost: 1,
          costText: '体魄-2',
          effectText: '铜钱+' + Math.round((140 + S.skills.craft * 15 + S.skills.chore * 8 + rTier * 15) * actMult * (1 + (trait.craftBonus || 0))) + ' · 手艺+1',
          desc: '农耕之外多一门农闲手艺活，手里现金周转更从容。',
          can: true,
          once: true
        });
      } else if (S.route === 'craft') {
        var craftPay = Math.round((180 + S.skills.craft * 22 + rTier * 26 + (S.climate.id === 'silk_boom' ? 80 : 0)) * actMult * (1 + (trait.craftBonus || 0)));
        var craftName = rTier >= 4
          ? (isF ? '开宗立馆 · 承绣织造府传世珍品' : '一代名师 · 承造官府书院传世大作')
          : (rTier >= 2 ? (isF ? '顾绣掌针 · 接江南名门高价定制' : '市镇掌作 · 督工承造大户名器') : (isF ? '精绣市镇大户定活' : '接掌大户木作器物定活'));
        A.push({
          id: 'act_craft_work',
          group: '主业精进',
          name: craftName,
          cost: 1,
          costText: rTier >= 4 ? '体魄-2' : '体魄-3',
          effectText: '铜钱+' + craftPay + ' · 手艺+1 · 商誉+1' + (rTier >= 4 ? ' · 家族+3' : ''),
          desc: rTier >= 4 ? '名师招牌响彻吴越，一器一绣皆值重金且扬家族门楣！' : '手艺越熟工价越高，口碑立起来后主顾络绎不绝。',
          can: true,
          once: true
        });
        A.push({
          id: 'act_craft_apprentice',
          group: '主业精进',
          name: isF ? '收徒传绣艺 · 立顾绣招牌' : '收徒授艺 · 扩市镇作坊口碑',
          cost: 1,
          costText: '体魄-2',
          effectText: '铜钱+' + Math.round((140 + S.reputation * 18) * actMult) + ' · 商誉+2 · 家族+2',
          desc: '带出徒弟分担粗活、打响字号，助你迈向行头与宗师阶梯。',
          can: S.skills.craft >= 4,
          why: '手艺须先达 4 以上方可收徒立招牌',
          once: true
        });
      } else if (S.route === 'merchant') {
        var estGain = Math.max(180, Math.round((430 + S.reputation * 26 + rTier * 25 + S.climate.tradeMod) * actMult * (trait.tradeMult || 1)));
        var mName = rTier >= 4
          ? '执掌江南商帮票号 · 汇通苏杭扬州银路'
          : (rTier >= 2 ? '坐镇牙行商号 · 调拨南北大宗货船' : '运河贩运丝茶棉布');
        A.push({
          id: 'act_merchant_trade',
          group: '主业精进',
          name: mName,
          cost: 1,
          costText: '铜钱-240（周转本钱）',
          effectText: '预计回笼约 ' + estGain + '–' + (estGain + 160) + '文' + (rTier >= 4 ? ' + 巨贾汇兑利+280文' : '') + ' · 商誉+2',
          desc: rTier >= 4 ? '坐镇大号调度南北丝茶盐银，举手投足皆是雪花官银入库！' : '顺江南水网低收高卖，市旺时获利极厚，战乱水患时须谨防折损。',
          can: hasCopper(S, 240),
          why: '本钱不足240文',
          once: true
        });
        A.push({
          id: 'act_merchant_broker',
          group: '主业精进',
          name: rTier >= 2 ? '总揽牙行大单说合 · 抽成收佣' : '牙行居间说合记账挣佣',
          cost: 1,
          costText: '体魄-2',
          effectText: '铜钱+' + Math.round((190 + S.skills.literacy * 20 + S.reputation * 14) * actMult * (trait.tradeMult || 1)) + ' · 商誉+1',
          desc: '不用垫本银，凭识字算账与口碑稳挣牙佣。',
          can: true,
          once: true
        });
      } else if (S.route === 'scholar') {
        var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
        var nextExamName = DATA.getExamNameForYear(S.examTier, S.adYear);
        var copyPay = Math.round((170 + S.examTier * 80 + S.skills.literacy * 14) * actMult);
        if (nextExamName) {
          var examAgeOk = S.age >= tier.minAge && S.skills.literacy >= tier.minLit;
          var prob = computeExamProb(S);
          var examWhy = !hasCopper(S, tier.cost)
            ? ('赴试盘缠不足' + tier.cost + '文')
            : (S.age < tier.minAge ? ('须待年满 ' + tier.minAge + ' 岁方可赴' + nextExamName) : ('文才须先磨至 ' + tier.minLit + ' 以上方可赴' + nextExamName));
          A.push({
            id: 'act_exam_attempt',
            group: '科举晋级',
            name: '赴考 · 参加【' + nextExamName + '】',
            cost: 1,
            costText: '铜钱-' + tier.cost + ' · 体魄-5',
            effectText: '成算约 ' + Math.round(prob * 100) + '% · 考中即晋「' + tier.honor + '」' + (S.examTier === 2 ? '（享优免！）' : ''),
            desc: '当前已为「' + tier.name + '」，本次冲击「' + nextExamName + '」；未中亦完整保留已过资格。',
            can: hasCopper(S, tier.cost) && examAgeOk,
            why: examWhy,
            once: true
          });
          A.push({
            id: 'act_study_polish',
            group: '科举晋级',
            name: '潜心研经 · 请师友评文改卷',
            cost: 1,
            costText: '铜钱-50 · 体魄-2',
            effectText: '文才+2 · 下次【' + nextExamName + '】成算+6%',
            desc: '打磨八股经义火候，把下次进场的把握扎扎实实抬上去。',
            can: hasCopper(S, 50),
            why: '灯油纸墨不足50文',
            once: true
          });
        } else {
          // 进士出仕！告别“进士还在村口教蒙童”
          A.push({
            id: 'act_official_duty',
            group: '进士仕途',
            name: S.officialPost ? ('署理公务 · ' + S.officialPost) : '授职出仕 · 署理江南知县/翰林修史',
            cost: 1,
            costText: '体魄-3',
            effectText: '俸禄白银+1两 · 铜钱+360 · 家族+5 · 商誉+2',
            desc: '既登春闱进士，当勤政爱民、修志兴学，为乡里与门楣留一段清官佳话。',
            can: true,
            once: true
          });
        }
        A.push({
          id: 'act_scholar_teach',
          group: '主业生计',
          name: S.examTier >= 6 ? '主讲江南书院 · 编修地方县志' : (S.examTier >= 3 ? '坐馆授徒 · 乡绅延请西席' : '抄书代笔 · 蒙馆兼教挣润笔'),
          cost: 1,
          costText: '体魄-2',
          effectText: '铜钱+' + copyPay + ' · 家族+' + (S.examTier >= 6 ? 4 : 2),
          desc: '以笔墨换实打实的现钱，既供家计又攒赴试盘缠。',
          can: true,
          once: true
        });
      } else if (S.route === 'literati_lady') {
        var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
        var ladyPay = Math.round((190 + (S.ladyFame || 0) * 90 + S.skills.literacy * 14) * actMult);
        if (lf.nextGoal) {
          var ladyReady = S.age >= lf.minAge && S.skills.literacy >= lf.minLit;
          var lProb = computeLadyFameProb(S);
          var ladyWhy = !hasCopper(S, lf.cost)
            ? ('纸墨刊资不足' + lf.cost + '文')
            : (S.age < lf.minAge ? ('须待年满 ' + lf.minAge + ' 岁资历渐厚方可' + lf.nextGoal) : ('文才须先磨至 ' + lf.minLit + ' 以上'));
          A.push({
            id: 'act_lady_fame',
            group: '江南才名',
            name: '扬名 · ' + lf.nextGoal,
            cost: 1,
            costText: '铜钱-' + lf.cost + ' · 体魄-3',
            effectText: '成算约 ' + Math.round(lProb * 100) + '% · 扬名得润笔+' + lf.gift + '文' + (S.ladyFame === 2 ? '（晋诗社盟主享乡望优免！）' : ''),
            desc: '以晚明江南才女之姿结社刊诗、传名吴中，才名越高书坊润笔越丰厚。',
            can: hasCopper(S, lf.cost) && ladyReady,
            why: ladyWhy,
            once: true
          });
          A.push({
            id: 'act_lady_polish',
            group: '江南才名',
            name: '闺阁咏诗习画 · 批点旧籍',
            cost: 1,
            costText: '铜钱-40',
            effectText: '文才+2 · 心气+6 · 下次扬名成算+6%',
            desc: '静心读书作画，在青灯梅影间养出一身才情。',
            can: hasCopper(S, 40),
            why: '笔墨纸绢不足40文',
            once: true
          });
        }
        A.push({
          id: 'act_lady_teach',
          group: '主业生计',
          name: S.ladyFame >= 4 ? '主持江南诗坛 · 总纂闺秀诗选' : '设闺塾教女蒙童 · 替书坊批点诗稿',
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + ladyPay + ' · 家族+' + (S.ladyFame >= 4 ? 4 : 2),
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
          if (nextScale <= 5) {
            var expandCost = nextScale * 1100;
            A.push({
              id: 'act_venture_expand',
              group: '实业扩产',
              name: '扩建字号至 ' + nextScale + ' 阶 · ' + DATA.VENTURE_SCALES[nextScale].name,
              cost: 1,
              costText: '银钱-' + expandCost + '文',
              effectText: '工坊规模→' + nextScale + '阶 · 常态分红跃升 · 家族+4',
              desc: '扩增机台人手、拓宽市镇字号，步步迈向江南巨富。',
              can: hasCopper(S, expandCost),
              why: '扩产本钱不足' + expandCost + '文',
              once: true
            });
          }
        }
        var vtBonus = (S.ventureType === 'book_press' ? S.skills.literacy * 8 : 0);
        var opPay = Math.round((S.ventureScale === 0 ? 170 : (175 + S.ventureScale * 68 + vtBonus)) * actMult * (trait.tradeMult || 1));
        A.push({
          id: 'act_venture_operate',
          group: '实业经营',
          name: S.ventureScale === 0 ? '市镇摆摊走货攒创业本钱' : (S.ventureScale >= 3 ? ('统筹「' + DATA.getVentureType(S.ventureType).name + '」南北分号出货') : ('亲理「' + DATA.getVentureType(S.ventureType).name + '」账务出货')),
          cost: 1,
          costText: S.ventureScale >= 3 ? '体魄-2' : '体魄-3',
          effectText: '铜钱+' + opPay + ' · 商誉+1',
          desc: S.ventureScale === 0 ? '本钱尚薄先做小买卖攒起第一桶金。' : '盯紧成色与交货期，稳收现钱利润。',
          can: true,
          once: true
        });
        if (S.ventureScale >= 2) {
          var seaProb = Math.min(0.92, ((S.climate.id === 'wokou' || S.climate.id === 'dynastic_turmoil') ? 0.50 : 0.76) + (trait.riskBonus || 0));
          A.push({
            id: 'act_venture_sea',
            group: '实业经营',
            name: eraStage === 'early_qing' ? '押货东南海贸 · 贩丝换番银' : '押货月港海贸 · 换南洋番银',
            cost: 1,
            costText: '白银-2（或铜钱-2000）',
            effectText: '成算约 ' + Math.round(seaProb * 100) + '% · 顺风回银+4两（净赚2两）· 失风仅收回1两',
            desc: '高回报亦伴随真风浪，将江南丝布远销南洋博厚重番银！',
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
            effectText: '道行+2 · 体魄+6 · 心气+7（大幅延年益寿）',
            desc: '于太湖青山清修吐纳，道行满 10 层且体魄硬朗者可成羽化传奇。',
            can: true,
            once: true
          });
          A.push({
            id: 'act_dao_ritual',
            group: '济世生计',
            name: S.daoLevel >= 6 ? '开坛传度讲道 · 著养生医经济世' : '下山采药行医 · 主持祈福斋醮',
            cost: 1,
            costText: '体魄-2',
            effectText: '铜钱+' + Math.round((190 + S.daoLevel * 22) * actMult) + ' · 家族+3',
            desc: S.daoLevel >= 6 ? '已成一方名道，四乡信众与名流皆慕名登门求方问安。' : '凭道医良方与斋醮科仪济助乡民，香火礼银源源不断。',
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
          effectText: '武艺+2 · 体魄+4 · 军功+1',
          desc: '平时多流汗、战时少流血，把阵法与体魄练到炉火纯青。',
          can: true,
          once: true
        });
        A.push({
          id: 'act_mil_battle',
          group: '疆场立功',
          name: battleTitle,
          cost: 1,
          costText: '体魄-6',
          effectText: '胜算约 ' + Math.round(battleProb * 100) + '% · 胜得军功+3与赏银+1两（败则轻伤得军功+1与240文）',
          desc: '凭胆识与武艺保境安民，军功升至四阶即享优免礼遇。',
          can: S.health >= 30,
          why: '体魄低于30不宜出战',
          once: true
        });
        A.push({
          id: 'act_mil_escort',
          group: '主业生计',
          name: '替运河商船护镖押货',
          cost: 1,
          costText: '体魄-2',
          effectText: '铜钱+' + Math.round((180 + S.skills.martial * 20) * actMult) + ' · 商誉+1',
          desc: '凭一身好武艺护送商旅，稳挣厚实镖银。',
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
      if (S.debt === 0 && hasCopper(S, 2800)) {
        A.push({
          id: 'act_buy_land',
          group: '家业筹划',
          name: '买田置业 · 添购一亩江南水田',
          cost: 1,
          costText: '白银-3（或铜钱-3000）',
          effectText: '田亩+1（现' + S.land + '亩）· 家族+5 · 心气+6 · 传予后世恒产',
          desc: '添置水田让本代与后辈都有厚实根基，满 5 亩即可摆脱佃租。',
          can: hasCopper(S, 3000),
          why: '银钱不足3两',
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
      if (S.climate.ricePrice <= 410) {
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

      // 跨路续考（男线尊重真实年龄与文才门槛，道门方外人士不跨路赴俗世科场）
      if (S.route !== 'scholar' && S.route !== 'daoist' && S.gender === '男' && S.skills.literacy >= 3 && S.examTier < 5 && S.age >= 22) {
        var crossTier = DATA.EXAM_TIERS[S.examTier];
        var crossName = DATA.getExamNameForYear(S.examTier, S.adYear);
        if (crossTier && crossName && S.age >= crossTier.minAge && S.skills.literacy >= crossTier.minLit) {
          var cProb = computeExamProb(S);
          A.push({
            id: 'act_exam_attempt',
            group: '跨路逐梦',
            name: '不忘书卷 · 续赴【' + crossName + '】',
            cost: 1,
            costText: '铜钱-' + crossTier.cost + ' · 体魄-5',
            effectText: '成算约 ' + Math.round(cProb * 100) + '% · 考中即晋「' + crossTier.honor + '」',
            desc: '明代童生不限龄，营生之余仍可搏一回科举功名。',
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
          costText: '铜钱-90',
          effectText: '夫妻情分+14 · 心气+9 · 家族+4',
          desc: '买份贴心小礼哄伴侣欢心，换来满屋笑声。',
          can: hasCopper(S, 90),
          why: '铜钱不足90文',
          once: true
        });
        if (S.children.length > 0) {
          A.push({
            id: 'act_family_outing',
            group: '夫妻与家室',
            name: '携伴带' + S.children[0].name + '逛城隍庙会 · 亲授家风',
            cost: 1,
            costText: '铜钱-60',
            effectText: '夫妻情分+7 · 家族+6 · 心气+9 · 体魄+2 · 惠及下代底子',
            desc: '带一家老小看花灯买糖画，在人间烟火里把好家风传给孩子。',
            can: hasCopper(S, 60),
            why: '铜钱不足60文',
            once: true
          });
        }
      }

      // (D) 活人走动拜访、社交与养身保底
      var visitTargets = getVisitableNpcs(S);
      if (visitTargets.length > 0) {
        var visitedAlready = S.flags.visitedTurn === S.turn;
        A.push({
          id: 'act_open_visit',
          group: '生活与养身',
          name: '走动亲友 · 亲探至亲故人与教导儿女',
          cost: 0,
          costText: '不耗精力 · 每程限探 1 位',
          effectText: '可探望父母延寿、叙旧长兄、找发小听风声、与伴侣交心或规劝儿女改习气',
          desc: '人情冷暖都在平日走动里：每程抽片刻登门问安，亲友与儿女都会给出真切回响。',
          can: !visitedAlready,
          why: '本程已经走动过亲友，待下一程再探望',
          isModalAction: true,
          modalKind: 'visit'
        });
      }
      A.push({
        id: 'act_social',
        group: '生活与养身',
        name: S.skills.literacy >= 3 ? '江南文会茶叙 · 结交同好' : '镇上茶肆听书 · 会友散心',
        cost: 1,
        costText: '铜钱-40',
        effectText: '心气+10 · 体魄+3 · 商誉+1' + (S.skills.literacy >= 3 ? ' · 文才+1' : ''),
        desc: '走出屋门听听四乡风声、会会老熟人，给绷紧的日子透一口气。',
        can: hasCopper(S, 40),
        why: '铜钱不足40文',
        once: true
      });
      A.push({
        id: 'act_rest',
        group: '生活与养身',
        name: '歇息将养 · 调理身子',
        cost: 1,
        costText: '无支出',
        effectText: '体魄+10 · 心气+6',
        desc: '留得青山在，体魄与心气俱稳方能看尽江南春色。',
        can: true
      });
      return A;
    }

    // ─── 3. 晚年志业与逸趣（55岁+：完整保留路线巅峰、还债、伴侣温度与传家！） ───
    if (S.stage === 'elder') {
      A.push({
        id: 'act_elder_teach',
        group: '晚年志业',
        name: '坐馆授徒 · 著书修族谱',
        cost: 1,
        costText: '体魄-2',
        effectText: '铜钱+' + (280 + S.reputation * 12) + ' · 家族+5 · 下代开局识字+1（上限+3）',
        desc: '把半生见识与学问写成家训族谱传予后人，同时稳收丰厚束脩。',
        can: true,
        once: true
      });

      // 晚年延续核心路线特色，不再把 8 条路压扁成一样！（方外道门不跨考俗世举人）
      if (S.gender === '男' && S.route !== 'daoist' && S.skills.literacy >= 3 && S.examTier < 6) {
        var eTier = DATA.EXAM_TIERS[S.examTier];
        var eName = DATA.getExamNameForYear(S.examTier, S.adYear);
        if (eTier && eName) {
          var eReady = S.skills.literacy >= eTier.minLit;
          var eProb = computeExamProb(S);
          A.push({
            id: 'act_exam_attempt',
            group: '老骥伏枥',
            name: '晚岁圆梦 · 再赴【' + eName + '】',
            cost: 1,
            costText: '铜钱-' + eTier.cost + ' · 体魄-5',
            effectText: '成算约 ' + Math.round(eProb * 100) + '% · 考中即晋「' + eTier.honor + '」光耀宗族',
            desc: '五六十岁老童生、老秀才一朝金榜题名，史册中屡见不鲜。',
            can: hasCopper(S, eTier.cost) && eReady,
            why: !hasCopper(S, eTier.cost) ? ('盘缠不足' + eTier.cost + '文') : ('文才须先达 ' + eTier.minLit + ' 以上'),
            once: true
          });
        }
      } else if (S.examTier >= 6) {
        A.push({
          id: 'act_official_duty',
          group: '晚年志业',
          name: '致仕乡贤 · 主修府志与书院讲学',
          cost: 1,
          costText: '体魄-2',
          effectText: '白银+1两 · 铜钱+360 · 家族+5 · 商誉+2',
          desc: '告老归乡仍受府县礼重，修地方志书、提携江南后学。',
          can: true,
          once: true
        });
      }

      if (S.route === 'literati_lady' && (S.ladyFame || 0) < 4) {
        var elf = DATA.LADY_FAME_TIERS[S.ladyFame || 0];
        if (elf && elf.nextGoal) {
          var elProb = computeLadyFameProb(S);
          var elReady = S.skills.literacy >= elf.minLit;
          A.push({
            id: 'act_lady_fame',
            group: '晚年志业',
            name: '晚晴刊集 · ' + elf.nextGoal,
            cost: 1,
            costText: '铜钱-' + elf.cost + ' · 体魄-3',
            effectText: '成算约 ' + Math.round(elProb * 100) + '% · 刊成传世名望晋阶',
            desc: '趁晚年将一生诗稿整理付梓，为江南闺阁文脉留下墨香。',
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
          costText: '体魄-2',
          effectText: '铜钱+' + (260 + S.ventureScale * 120) + ' · 商誉+1',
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
          effectText: '道行+2 · 体魄+8 · 心气+10（道行≥10有望九旬羽化！）',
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
      if (S.debt === 0 && hasCopper(S, 2800)) {
        A.push({
          id: 'act_buy_land',
          group: '传家留业',
          name: '置买良田传家 · 添一亩水田',
          cost: 1,
          costText: '白银-3（或铜钱-3000）',
          effectText: '田亩+1（现' + S.land + '亩）· 家族+6 · 实打实传给下代',
          desc: '趁身子硬朗把余银换成上等水田，给后辈留下最稳妥的立身之本。',
          can: hasCopper(S, 3000),
          why: '银钱不足3两',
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
      if (elderVisits.length > 0) {
        var eVisited = S.flags.visitedTurn === S.turn;
        A.push({
          id: 'act_open_visit',
          group: '亲友晚晴',
          name: '走动亲友 · 探望老友与叮嘱后辈',
          cost: 0,
          costText: '不耗精力 · 每程限探 1 位',
          effectText: '维系老友、伴侣与儿孙情谊，亲手厚植家风',
          desc: '年纪大了最念旧人，不耗精力随时串串门、说说话。',
          can: !eVisited,
          why: '本程已经走动过亲友，待下一程再探望',
          isModalAction: true,
          modalKind: 'visit'
        });
      }
      A.push({
        id: 'act_elder_travel',
        group: '晚年逸趣',
        name: (S.spouse && S.spouse.alive) ? ('携' + S.spouse.name + '泛舟游太湖西湖') : '轻装泛舟游历江南山水',
        cost: 1,
        costText: '铜钱-120',
        effectText: '心气+14 · 体魄+6' + (S.spouse && S.spouse.alive ? ' · 夫妻情分+10' : ''),
        desc: '辛苦了大半辈子，坐一回画舫听曲赏荷、看看人间好山水。',
        can: hasCopper(S, 120),
        why: '盘缠不足120文',
        once: true
      });
      A.push({
        id: 'act_rest',
        group: '养寿延年',
        name: (S.spouse && S.spouse.alive) ? ('与' + S.spouse.name + '闲坐品茶将养') : '静养品茶 · 延医调理',
        cost: 1,
        costText: '无支出',
        effectText: '体魄+10 · 心气+6' + (S.spouse && S.spouse.alive ? ' · 夫妻情分+5' : ''),
        desc: '保养好身子（体魄≥65即老当益壮享 2 点精力），多享几年江南晚晴。',
        can: true
      });
      return A;
    }

    return A;
  }

  function executeAction(S, actId, logs) {
    var ctx = makeEventCtx(S);
    var isF = S.gender === '女';
    var actMult = S.stage === 'adult' ? 1.55 : 1.0;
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
          S.skills.literacy = Math.min(10, S.skills.literacy + 2);
          STATE.applyDelta(S, { mood: 4 });
          logs.push('入塾启蒙读书：铜钱-' + sc + '、识字/文才+2（现' + S.skills.literacy + '）。');
        } else {
          logs.push('现钱不足' + sc + '文，本程束脩未凑齐。');
        }
        break;
      }
      case 'ch_craft': {
        var cc = S.originId === 'artisan' ? 0 : 35;
        if (cc === 0 || STATE.spendCopper(S, cc)) {
          S.skills.craft = Math.min(10, S.skills.craft + 2);
          STATE.applyDelta(S, { copper: 45 });
          logs.push('习得手艺：' + (cc > 0 ? ('铜钱-' + cc + '、') : '') + '手艺+2（现' + S.skills.craft + '）、顺手挣零钱+45文。');
        } else {
          logs.push('现钱不足' + cc + '文，学艺暂缓。');
        }
        break;
      }
      case 'ch_farm':
        S.skills.farm = Math.min(10, S.skills.farm + 2);
        S.skills.chore = Math.min(10, S.skills.chore + 1);
        STATE.applyDelta(S, { rice: 1, health: 3 });
        logs.push('下田习农帮持家务：农事+2、持家+1、存米+1、体魄+3。');
        break;
      case 'ch_body':
        S.skills.martial = Math.min(10, S.skills.martial + 2);
        STATE.applyDelta(S, { health: 7, mood: 3 });
        logs.push('强身打熬筋骨：体魄+7、武艺+2。');
        break;
      case 'ch_earn':
        STATE.applyDelta(S, { copper: 105, family: 2 });
        logs.push('少年凭本事贴补家用：铜钱+105、家族+2。');
        break;
      case 'act_farm_work': {
        var fPay = Math.round((130 + S.skills.farm * 16 + rTier * 22 + (S.climate.id === 'bumper' ? 60 : 0)) * actMult * (1 + (trait.craftBonus || 0)));
        var fRice = (S.stage === 'adult' ? 2 : 1) + (rTier >= 2 ? 1 : 0) + (S.climate.id === 'bumper' ? 1 : 0);
        S.skills.farm = Math.min(12, S.skills.farm + 1);
        S.skills.chore = Math.min(12, S.skills.chore + 1);
        var fDelta = { rice: fRice, copper: fPay, health: rTier >= 4 ? -2 : -3 };
        if (rTier >= 4) { fDelta.family = 3; fDelta.reputation = 1; }
        STATE.applyDelta(S, fDelta);
        logs.push((rTier >= 4 ? '坐镇乡绅庄田管租兴仓' : (rTier >= 2 ? '经营稻桑良田雇工扩收' : '精耕水田护禾')) + '：存米+' + fRice + '、铜钱+' + fPay + '、农事+1、持家+1。');
        break;
      }
      case 'act_farm_sideline': {
        var sidePay = Math.round((140 + S.skills.craft * 15 + S.skills.chore * 8 + rTier * 15) * actMult * (1 + (trait.craftBonus || 0)));
        S.skills.craft = Math.min(12, S.skills.craft + 1);
        STATE.applyDelta(S, { copper: sidePay, health: -2 });
        logs.push((isF ? '养蚕缫丝织布' : '农闲编篾副业') + '：铜钱+' + sidePay + '、手艺+1、体魄-2。');
        break;
      }
      case 'act_craft_work': {
        var cp = Math.round((180 + S.skills.craft * 22 + rTier * 26 + (S.climate.id === 'silk_boom' ? 80 : 0)) * actMult * (1 + (trait.craftBonus || 0)));
        S.skills.craft = Math.min(12, S.skills.craft + 1);
        STATE.addReputation(S, 1);
        var cDelta = { copper: cp, health: rTier >= 4 ? -2 : -3 };
        if (rTier >= 4) cDelta.family = 3;
        STATE.applyDelta(S, cDelta);
        logs.push((rTier >= 4 ? '开宗立馆承造传世名作' : '接掌大户手艺定活') + '：铜钱+' + cp + '、手艺+1、商誉+1。');
        break;
      }
      case 'act_craft_apprentice': {
        var apPay = Math.round((140 + S.reputation * 18) * actMult);
        STATE.addReputation(S, 2);
        STATE.applyDelta(S, { copper: apPay, family: 2, health: -2, mood: 4 });
        logs.push('收徒授艺打响招牌：铜钱+' + apPay + '、商誉+2、家族+2。');
        break;
      }
      case 'act_merchant_trade':
        if (STATE.spendCopper(S, 240)) {
          var mGain = Math.round((430 + S.reputation * 26 + rTier * 25 + S.climate.tradeMod) * actMult * (trait.tradeMult || 1)) + Math.round(nextRand(S) * 160);
          mGain = Math.max(160, mGain) + (rTier >= 4 ? 280 : 0);
          STATE.addReputation(S, 2);
          STATE.applyDelta(S, { copper: mGain, health: -3 });
          logs.push((rTier >= 4 ? '执掌商帮票号汇通南北' : '运河贩运丝茶棉布') + '：本钱-240文，回笼铜钱+' + mGain + '文、商誉+2。');
        } else {
          logs.push('本钱不足240文，此次运河跑单暂缓。');
        }
        break;
      case 'act_merchant_broker': {
        var bPay = Math.round((190 + S.skills.literacy * 20 + S.reputation * 14) * actMult * (trait.tradeMult || 1));
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: bPay, health: -2 });
        logs.push('牙行居间说合记账：铜钱+' + bPay + '、商誉+1。');
        break;
      }
      case 'act_study_polish':
        if (STATE.spendCopper(S, 50)) {
          S.skills.literacy = Math.min(12, S.skills.literacy + 2);
          S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.06);
          STATE.applyDelta(S, { health: -2, mood: 3 });
          logs.push('潜心研经评文改卷：铜钱-50、文才+2（现' + S.skills.literacy + '）、下次应试成算+6%。');
        } else {
          logs.push('灯油纸墨不足50文，本程改卷暂缓。');
        }
        break;
      case 'act_exam_attempt': {
        var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
        var exName = DATA.getExamNameForYear(S.examTier, S.adYear);
        if (!tier || !exName) {
          logs.push('你已登进士巅峰，无需再赴科场。');
        } else if (S.age < tier.minAge || S.skills.literacy < tier.minLit) {
          logs.push('尚未满足赴【' + exName + '】的年岁或文才历练门槛。');
        } else if (STATE.spendCopper(S, tier.cost)) {
          STATE.applyDelta(S, { health: -5 });
          var prob = computeExamProb(S);
          if (nextRand(S) < prob) {
            S.examTier += 1;
            S.examMomentum = 0;
            if (S.examTier >= 3) S.taxExempt = true;
            STATE.applyDelta(S, { copper: tier.gift, family: 10, mood: 16 });
            S.chronicle.push({
              age: S.age,
              adYear: S.adYear,
              title: tier.honor,
              detail: S.age + '岁顺利通过「' + exName + '」，晋为「' + DATA.EXAM_TIERS[S.examTier].name + '」，宗族致贺礼铜钱' + tier.gift + '文。'
            });
            logs.push('【金榜题名 · ' + exName + '高中！】铜钱-' + tier.cost + '、贺仪+' + tier.gift + '文、家族+10、心气+16，晋为「' + DATA.EXAM_TIERS[S.examTier].name + '」' + (S.examTier === 3 ? '（从此享丁役与田赋优免！）' : '！'));
          } else {
            S.skills.literacy = Math.min(12, S.skills.literacy + 1);
            S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.05);
            STATE.applyDelta(S, { mood: -6 });
            logs.push('【' + exName + '落第】盘缠-' + tier.cost + '文、体魄-5、心气-6；历练更深（文才+1、下回成算+5%），此前已过资格「' + tier.name + '」完整保留。');
          }
        } else {
          logs.push('赴考盘缠不足' + tier.cost + '文，未能成行。');
        }
        break;
      }
      case 'act_official_duty':
        if (!S.officialPost) {
          S.officialPost = S.stage === 'elder' ? '致仕乡贤' : '江南知县';
          S.chronicle.push({
            age: S.age,
            adYear: S.adYear,
            title: '进士授职 · ' + S.officialPost,
            detail: S.age + '岁以进士出身出任「' + S.officialPost + '」，勤政兴学、口碑载道。'
          });
        } else if (S.stage === 'elder') {
          S.officialPost = '致仕乡贤';
        }
        STATE.addReputation(S, 2);
        STATE.applyDelta(S, { silver: 1, copper: 360, family: 5, health: -3, mood: 6 });
        logs.push('【' + S.officialPost + '】清廉履职修志兴学：俸禄白银+1两、铜钱+360、家族+5、商誉+2。');
        break;
      case 'act_scholar_teach': {
        var tPay = Math.round((170 + S.examTier * 80 + S.skills.literacy * 14) * actMult);
        var famAdd = S.examTier >= 6 ? 4 : 2;
        STATE.applyDelta(S, { copper: tPay, family: famAdd, health: -2 });
        logs.push('坐馆授徒/抄书代笔：铜钱+' + tPay + '、家族+' + famAdd + '。');
        break;
      }
      case 'act_lady_polish':
        if (STATE.spendCopper(S, 40)) {
          S.skills.literacy = Math.min(12, S.skills.literacy + 2);
          S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.06);
          STATE.applyDelta(S, { mood: 6 });
          logs.push('闺阁咏诗习画批点旧籍：铜钱-40、文才+2、心气+6、下次扬名成算+6%。');
        } else {
          logs.push('笔墨纸绢不足40文，本程研诗暂缓。');
        }
        break;
      case 'act_lady_fame': {
        var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
        if (!lf || !lf.nextGoal) {
          logs.push('你已成江南文坛大家。');
        } else if (S.age < lf.minAge || S.skills.literacy < lf.minLit) {
          logs.push('资历或文才尚欠火候，待历练后再赴雅集刊稿。');
        } else if (STATE.spendCopper(S, lf.cost)) {
          STATE.applyDelta(S, { health: -3 });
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
            S.skills.literacy = Math.min(12, S.skills.literacy + 1);
            S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.06);
            STATE.applyDelta(S, { mood: -3 });
            logs.push('此番「' + lf.nextGoal + '」声势尚欠火候，但佳句流传、文才+1、下次成算+6%。');
          }
        } else {
          logs.push('纸墨刊资不足' + lf.cost + '文，本程刊稿暂缓。');
        }
        break;
      }
      case 'act_lady_teach': {
        var lPay = Math.round((190 + (S.ladyFame || 0) * 90 + S.skills.literacy * 14) * actMult);
        var lFam = S.ladyFame >= 4 ? 4 : 2;
        STATE.applyDelta(S, { copper: lPay, family: lFam, health: -1 });
        logs.push('设闺塾授徒/书坊批点诗稿：铜钱+' + lPay + '、家族+' + lFam + '。');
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
          logs.push('【开坊立号！】投入600文创办「' + vtObj.name + '」（1阶），此后每程皆有稳定分红！');
        } else {
          logs.push('开坊本钱不足600文或已立坊，未能重复开办。');
        }
        break;
      }
      case 'act_venture_expand': {
        var ns = (S.ventureScale || 0) + 1;
        var ec = ns === 1 ? 600 : (ns * 1100);
        if (ns <= 5 && STATE.spendCopper(S, ec)) {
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
        var vtB = S.ventureType === 'book_press' ? S.skills.literacy * 8 : 0;
        var vp = Math.round((S.ventureScale === 0 ? 170 : (175 + S.ventureScale * 68 + vtB)) * actMult * (trait.tradeMult || 1)) + Math.max(0, Math.round(S.climate.tradeMod * 0.45));
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: vp, health: (S.stage === 'elder' || S.ventureScale >= 3) ? -2 : -3 });
        logs.push((S.ventureScale === 0 ? '市镇摆摊攒本' : (S.ventureScale >= 3 ? '统筹南北分号出货' : '督工出货理账')) + '：铜钱+' + vp + '、商誉+1。');
        break;
      }
      case 'act_venture_sea':
        if (STATE.spendCopper(S, 2000)) {
          STATE.addReputation(S, 2);
          var riskHigh = S.climate.id === 'wokou' || S.climate.id === 'dynastic_turmoil';
          var seaProbVal = Math.min(0.92, (riskHigh ? 0.50 : 0.76) + (trait.riskBonus || 0));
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
        S.daoLevel += 2;
        if (S.daoLevel >= 10 && S.health >= 65) S.deathAge = Math.max(S.deathAge, 85 + Math.floor(nextRand(S) * 8));
        if (S.stage === 'elder') {
          STATE.applyDelta(S, { health: 8, mood: 10 });
          logs.push('深山辟谷吐纳：道行+2（现' + S.daoLevel + '层）、体魄+8、心气+10。');
        } else {
          STATE.applyDelta(S, { health: 6, mood: 7 });
          logs.push('青山静坐吐纳：道行+2（现' + S.daoLevel + '层）、体魄+6、心气+7。');
        }
        break;
      case 'act_dao_ritual': {
        var dPay = Math.round((190 + S.daoLevel * 22) * actMult);
        STATE.applyDelta(S, { copper: dPay, family: 3, health: -2 });
        logs.push('采药行医与祈福斋醮：铜钱+' + dPay + '、家族+3。');
        break;
      }
      case 'act_mil_drill':
        S.skills.martial = Math.min(12, S.skills.martial + 2);
        S.militaryMerit += 1;
        STATE.applyDelta(S, { health: 4, mood: 4 });
        syncMilitaryRank(S);
        logs.push('操练阵法研习兵书：武艺+2、体魄+4、军功+1。');
        break;
      case 'act_mil_battle': {
        STATE.applyDelta(S, { health: -6 });
        var battleWin = nextRand(S) < computeBattleWinProb(S);
        if (battleWin) {
          S.militaryMerit += 3;
          STATE.applyDelta(S, { silver: 1, family: 5, mood: 8 });
          syncMilitaryRank(S);
          logs.push('【巡哨破寇立功！】捷报上闻：赏银+1两、军功+3（现' + S.militaryMerit + '）、家族+5！');
        } else {
          S.militaryMerit += 1;
          STATE.applyDelta(S, { copper: 240, health: -4, mood: -3 });
          syncMilitaryRank(S);
          logs.push('激战中略受皮外伤，拼死守住地界得抚恤赏钱+240文、军功+1。');
        }
        break;
      }
      case 'act_mil_escort': {
        var ePay = Math.round((180 + S.skills.martial * 20) * actMult);
        STATE.addReputation(S, 1);
        STATE.applyDelta(S, { copper: ePay, health: -2 });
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
      case 'act_buy_land':
        if (STATE.spendCopper(S, 3000)) {
          var famB = S.stage === 'elder' ? 6 : 5;
          STATE.applyDelta(S, { land: 1, family: famB, mood: 6 });
          if (S.land >= 5 && S.originId === 'tenant' && !S.flags.boughtOutLand) {
            S.flags.boughtOutLand = true;
            logs.push('置买江南水田一亩：银钱-3两、田亩+1（现' + S.land + '亩，从此摆脱佃租！）、家族+' + famB + '！');
          } else {
            logs.push('置买江南水田一亩：银钱-3两、田亩+1（现' + S.land + '亩）、家族+' + famB + '！');
          }
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '购置良田', detail: S.age + '岁置买江南上等水田一亩，名下田产增至' + S.land + '亩。' });
        } else {
          logs.push('银钱不足3两，买田契约未能成交。');
        }
        break;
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
        if (S.spouse && S.spouse.alive && STATE.spendCopper(S, 90)) {
          ctx.updateAffection(14);
          STATE.applyDelta(S, { mood: 9, family: 4 });
          logs.push('给' + S.spouse.name + '备了份贴心礼物：铜钱-90、夫妻情分+14（现' + S.spouse.affection + '/100）、家族+4。');
        } else {
          logs.push('银钱不足90文，未能置办礼物。');
        }
        break;
      case 'act_family_outing':
        if (STATE.spendCopper(S, 60)) {
          ctx.updateAffection(7);
          S.heirPrep.family = Math.min(10, (S.heirPrep.family || 0) + 2);
          STATE.applyDelta(S, { family: 6, mood: 9, health: 2 });
          logs.push('全家逛城隍庙会：铜钱-60、夫妻情分+7、家族+6、心气+9，孩儿一路欢笑。');
        } else {
          logs.push('银钱不足60文，庙会之行暂缓。');
        }
        break;
      case 'act_social':
        if (STATE.spendCopper(S, 40)) {
          STATE.addReputation(S, 1);
          if (S.skills.literacy >= 3) S.skills.literacy = Math.min(12, S.skills.literacy + 1);
          STATE.applyDelta(S, { mood: 10, health: 3 });
          logs.push('茶肆文会访友散心：铜钱-40、心气+10、体魄+3、商誉+1。');
        } else {
          logs.push('茶钱不足40文，未能赴会。');
        }
        break;
      case 'act_elder_teach': {
        var teachPay = 280 + S.reputation * 12;
        S.heirPrep.literacy = Math.min(3, (S.heirPrep.literacy || 0) + 1);
        STATE.applyDelta(S, { copper: teachPay, family: 5, health: -2, mood: 6 });
        logs.push('坐馆授徒著书修谱：铜钱+' + teachPay + '、家族+5、下代开局识字底子+1。');
        break;
      }
      case 'act_elder_adopt':
        if (STATE.spendCopper(S, 200)) {
          var an = DATA.BOY_NAMES[Math.floor(nextRand(S) * DATA.BOY_NAMES.length)];
          S.children.push({ name: an, sex: '男', bornAge: Math.max(18, S.age - 16), aspiration: '过继贤侄', adopted: true, married: false });
          STATE.applyDelta(S, { family: 10, mood: 10 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '生前亲择立嗣 · ' + an, detail: S.age + '岁亲择族中贤侄' + an + '过继承祧。' });
          logs.push('依礼择立贤侄「' + an + '」为嗣子：铜钱-200、家族+10，半生家业有了亲传托付！');
        } else {
          logs.push('宗祠礼酒不足200文，立嗣暂缓。');
        }
        break;
      case 'act_elder_travel':
        if (STATE.spendCopper(S, 120)) {
          if (S.spouse && S.spouse.alive) ctx.updateAffection(10);
          STATE.applyDelta(S, { mood: 14, health: 6 });
          logs.push('泛舟游历江南山水：铜钱-120、心气+14、体魄+6，太湖烟波尽收眼底！');
        } else {
          logs.push('盘缠不足120文，泛舟之游暂缓。');
        }
        break;
      case 'act_rest':
        if (S.stage === 'elder' && S.spouse && S.spouse.alive) ctx.updateAffection(5);
        STATE.applyDelta(S, { health: 10, mood: 6 });
        logs.push('安心歇息将养：体魄+10、心气+6' + (S.stage === 'elder' && S.spouse && S.spouse.alive ? '、夫妻情分+5。' : '。'));
        break;
    }
  }

  // ═══ L0 透明守恒家计结算（收支按真实年跨同步缩放，田赋优免、持家省费、佃租、心气全实装！） ═══
  function settleBackgroundEconomy(S, yearsSpan, notes, econStage) {
    var scale = yearsSpan >= 3 ? 1.65 : 1.0;
    var climate = S.climate || DATA.CLIMATES[1];
    var spouseAlive = Boolean(S.spouse && S.spouse.alive);

    var riceIn = 0;
    var copperIn = 0;
    var land = S.land || 0;

    if (econStage === 'childhood') {
      riceIn = Math.max(1, Math.floor(land * 0.3));
      copperIn = 120 + (S.originId === 'artisan' ? 160 : 0);
    } else {
      // 1. 田产与桑棉净收
      var cropMode = S.flags.cropDecided;
      var landRice = Math.max(0, Math.floor(land * 0.34) + climate.farmRiceMod);
      if (cropMode === 'cash_crop') {
        landRice = Math.max(0, landRice - 1);
        copperIn += Math.round(180 * scale);
      }
      riceIn += Math.round(landRice * (yearsSpan >= 3 ? 1.4 : 1));

      // 2. 路线底薪与工坊/功名/军阶常态收益
      if (S.ventureScale >= 1) {
        var vs = DATA.VENTURE_SCALES[Math.min(S.ventureScale, 5)];
        var vt = DATA.getVentureType(S.ventureType);
        var vtClimateAdd = (vt && climate.id === vt.climateBonus) ? 110 : 0;
        copperIn += Math.round((vs.copperProfit + vtClimateAdd) * scale);
        if (vs.silverProfit > 0) {
          S.silver += vs.silverProfit;
          notes.push('字号分红白银+' + vs.silverProfit + '两');
        }
      } else {
        var rInfo = DATA.getRoute(S.route);
        if (rInfo) {
          copperIn += Math.round((rInfo.baseIncome.copper * 0.5) * scale);
          riceIn += Math.min(1, rInfo.baseIncome.rice);
        }
      }
      if (S.examTier >= 4) {
        riceIn += 1;
        notes.push('廪膳生员官给廪米+1石');
      }
      if (S.route === 'literati_lady' && (S.ladyFame || 0) >= 2) {
        var royalty = Math.round((S.ladyFame >= 3 ? 240 : 140) * scale);
        copperIn += royalty;
        notes.push('阊门书肆诗集印刻润笔+' + royalty + '文');
      }
      if (S.militaryRank >= 1) {
        var mr = DATA.getMilitaryRanks(S.gender)[S.militaryRank];
        if (mr && mr.bonusCopper) copperIn += Math.round(mr.bonusCopper * 0.8);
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

    // 4. 真实支出：日常油盐衣履修缮（持家技能与沉稳性情可省！）+ 普遍田赋里甲 + 世袭差役（优免真正省大钱！）
    var levyCopper = 0;
    var trObj = DATA.getTrait(S.traitId);
    if (econStage !== 'childhood') {
      var baseUpkeep = 180 + (spouseAlive ? 85 : 0) + activeKids * 55;
      var choreSave = Math.min(Math.round(baseUpkeep * 0.40), (S.skills.chore || 0) * 14);
      var traitSave = Math.round((baseUpkeep - choreSave) * (trObj.upkeepSave || 0));
      var upkeep = Math.round((baseUpkeep - choreSave - traitSave) * scale);
      levyCopper += upkeep;

      // 普遍田赋与里甲银（所有 5 种出身均缴，优免减免 80%！）
      var rawLandTax = Math.round((land * 36 + 65) * scale);
      if (S.family < 35) rawLandTax = Math.round(rawLandTax * 1.15);
      if (S.taxExempt) {
        var exemptTax = Math.round(rawLandTax * 0.2);
        var savedTax = rawLandTax - exemptTax;
        levyCopper += exemptTax;
        notes.push('凭优免资格省田赋里甲银' + savedTax + '文');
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

    // 7. 存米与全家口粮消耗（3年跨步同步缩放）
    S.rice = Math.max(0, S.rice + riceIn);
    var baseNeed = econStage === 'childhood' ? 1 : ((spouseAlive ? 2 : 1) + Math.floor((activeKids + 1) / 2));
    var needRice = econStage === 'childhood' ? 1 : Math.min(4, Math.round(baseNeed * (yearsSpan >= 3 ? 1.45 : 1)));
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

    // 9. 晚年体魄自然衰减（按实际当程身份判断）
    if (econStage === 'elder') {
      var decay = S.route === 'daoist' ? 2 : 4;
      STATE.applyDelta(S, { health: -decay });
    }

    STATE.tidyCurrency(S, notes);
  }

  function buildDeathEnding(S) {
    var eraSpan = DATA.formatEraSpan(S.birthAdYear, S.adYear);
    var isImmortal = S.route === 'daoist' && S.daoLevel >= 10 && S.health >= 55;
    var isF = S.gender === '女';
    var badge = 'LIFE CHRONICLE · 一生落幕';
    var headline = '享年 ' + S.age + ' 岁 · ' + STATE.identityLabel(S);
    var body = '';

    if (isImmortal) {
      badge = 'LEGENDARY ASCENSION · 方外传奇';
      headline = '享年 ' + S.age + ' 岁 · 入山羽化，莫测所终';
      body = S.fullName + '这一世修道至高深境界，年近九旬仍鹤发童颜。某日秋晨独入太湖云雾深山，唯留道冠旧履于松石之上，亲族敬立衣冠冢记念，江南乡里传为方外佳话。';
    } else if (S.age < 35) {
      badge = 'FLEETING YOUTH · 少年早逝';
      headline = '年仅 ' + S.age + ' 岁 · 英年早逝';
      body = S.fullName + '生逢' + eraSpan + '之间，尚未走完半生便积劳成疾、早早别离人世。亲友在河畔送别，只把你未竟的念想与余产郑重留待后人续写。';
    } else if (S.examTier >= 6) {
      badge = 'IMPERIAL SCHOLAR · 金榜乡贤';
      headline = '享年 ' + S.age + ' 岁 · 赐进士出身 · 江南乡贤';
      body = S.fullName + '历' + eraSpan + '风云，寒窗苦读终登春闱金榜，出仕勤政、致仕修志，为江南门楣立下百年书香气象，入祀乡贤祠受人敬仰。';
    } else if (S.examTier === 5) {
      badge = 'PROVINCIAL GRADUATE · 孝廉清望';
      headline = '享年 ' + S.age + ' 岁 · 江南举人 · 耕读传家';
      body = S.fullName + '历经' + eraSpan + '，终以一纸举人功名光耀宗祠。虽未位极人臣，却以清望与书香泽被乡里，令族中后辈世代感念。';
    } else if (S.ladyFame >= 4) {
      badge = 'LITERATI MASTER · 江南文坛大家';
      headline = '享年 ' + S.age + ' 岁 · 江南文坛大家 · 诗集传世';
      body = S.fullName + '纵横' + eraSpan + '吴中文坛，以一枝生花妙笔主持诗社、总纂闺秀总集。身后诗卷仍在阊门书肆翻刻不绝，成为江南闺阁传奇。';
    } else if (S.ventureScale >= 4 || S.silver >= 35) {
      badge = 'JIANGNAN MAGNATE · 商通南北';
      headline = '享年 ' + S.age + ' 岁 · 江南巨富字号东家';
      body = S.fullName + '顺应' + eraSpan + '江南市镇大潮，白手兴起大字号、通南北丝茶银路，身后留下良田厚银与一块响当当的金字招牌。';
    } else if (S.militaryRank >= 4) {
      badge = 'DEFENDER OF JIANGNAN · 勋业留名';
      headline = '享年 ' + S.age + ' 岁 · ' + (isF ? '诰封忠义女侠' : '东南名将') + ' · 保境安民';
      body = S.fullName + '生于' + eraSpan + '多事之秋，凭一身胆魄与铁血战功护住江南乡梓，身后坊间仍传颂你当年的阵前威名。';
    } else if (S.land >= 12 || (S.route === 'craft' && S.skills.craft >= 11)) {
      badge = 'ESTEEMED HOUSEHOLD · 基业长青';
      headline = '享年 ' + S.age + ' 岁 · ' + (S.land >= 12 ? '江南良田大户' : (isF ? '江南闺绣宗师' : '市镇一代名匠'));
      body = S.fullName + '在' + eraSpan + '间一寸寸打拼出厚实家业，靠真本事与勤谨守成赢得十里八乡敬重，把一份安稳体面的根基传予后世。';
    } else {
      var spClause = S.spouse ? ('曾与' + S.spouse.name + '携手烟火，') : '独行世间自在清静，';
      var kidClause = S.children.length > 0 ? ('膝下育有' + S.children.length + '位后辈。') : '身后家业留由宗族承续。';
      body = S.fullName + '从' + DATA.formatMingYear(S.birthAdYear) + '走到' + DATA.formatMingYear(S.adYear) + '，历经' + eraSpan + '岁月与' + S.chronicle.length + '桩人生转折。' + spClause + kidClause + '没有评分与高低，唯有这一本实打实的江南家计，静静传与后来人。';
    }

    return { isImmortal: isImmortal, badge: badge, headline: headline, body: body };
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

    // 1. 执行本程所选行动
    var picks = S.picks || [];
    if (picks.length === 0) {
      logs.push('本程未作特别安排，顺其自然过活。');
    } else {
      picks.forEach(function (pid) {
        executeAction(S, pid, logs);
      });
    }

    // 2. 先算本程跨度并在旧阶段口径下结算家计（彻底修复 15→16 / 52→55 阶段错位 bug！）
    var yearsSpan = 1;
    var nextStage = prevStage;
    if (prevStage === 'childhood') {
      if (S.age < 6) { yearsSpan = 6 - S.age; S.age = 6; }
      else if (S.age < 10) { yearsSpan = 10 - S.age; S.age = 10; }
      else if (S.age < 15) { yearsSpan = 15 - S.age; S.age = 15; }
      else { yearsSpan = 1; S.age = 16; nextStage = 'choose_route'; }
    } else if (prevStage === 'youth') {
      yearsSpan = 1;
      S.age += 1;
      if (S.age >= 24) nextStage = 'adult';
    } else if (prevStage === 'adult') {
      yearsSpan = 3;
      S.age += 3;
      if (S.age >= 55) nextStage = 'elder';
    } else if (prevStage === 'elder') {
      yearsSpan = 3;
      S.age += 3;
    }

    settleBackgroundEconomy(S, yearsSpan, econNotes, prevStage);

    // 3. 推进年号、阶段与人物真实年龄
    S.stage = nextStage;
    S.adYear += yearsSpan;
    S.turn += 1;
    S.climate = DATA.pickClimate(S.adYear, S.seed);
    syncCastAging(S, yearsSpan, econNotes);

    // 4. 动态寿命微调（体魄与心气俱佳则长寿）
    if (S.stage === 'elder' && S.health >= 78 && S.mood >= 70 && S.deathAge < 76) {
      S.deathAge += 2;
    }

    var after = STATE.snapshotResources(S);
    STATE.recordLedger(S, '第' + (S.turn - 1) + '程结账（' + prevAge + '→' + S.age + '岁）', before, econNotes.join('；'));

    S.picks = [];
    S.apMax = computeApMax(S);

    var summary = {
      fromAge: prevAge,
      toAge: S.age,
      logs: logs,
      econNotes: econNotes,
      before: before,
      after: after
    };
    S.turnSummary = summary;
    S.lastTurnSummary = summary;

    // 5. 寿终判定（保留末程战报，死因一目了然！）
    if (S.stage !== 'childhood' && S.stage !== 'choose_route' && (S.age >= S.deathAge || S.health <= 0)) {
      finishDeath(S, summary);
      return { logs: logs, econNotes: econNotes, died: true };
    }

    // 6. 为新一程挑选 1 个高匹配、绝不重复的鲜活际遇事件（立身选路页除外）
    if (S.stage !== 'choose_route') {
      var evDef = EVENTS.pickEvent(S);
      if (evDef) {
        S.seenEvents.push(evDef.id);
        S.activeEvent = {
          id: evDef.id,
          tag: evDef.tag,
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
    chooseRoute: chooseRoute,
    pivotRoute: pivotRoute,
    getTurnActions: getTurnActions,
    resolveActiveEvent: resolveActiveEvent,
    dismissEventResult: dismissEventResult,
    commitTurn: commitTurn,
    startNextGeneration: startNextGeneration
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_SIM = api;
})(typeof window !== 'undefined' ? window : globalThis);
