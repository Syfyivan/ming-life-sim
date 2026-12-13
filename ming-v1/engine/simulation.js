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

  function hasCopper(S, n) {
    return (S.copper || 0) + (S.silver || 0) * 1000 >= n;
  }

  function computeApMax(S) {
    if (S.stage === 'choose_route' || S.stage === 'death') return 0;
    if (S.health < 35) return 1;
    if (S.stage === 'elder' && S.health < 65) return 1;
    return 2;
  }

  function apReason(S) {
    if (S.health < 35) return '体魄偏弱（<35），本程仅 1 点精力，建议先将养';
    if (S.stage === 'elder') {
      return S.health >= 65 ? '老当益壮（体魄≥65），仍享 2 点精力' : '年迈体衰（体魄<65），本程 1 点精力';
    }
    return '每程固定 2 点精力：1 项主业 + 1 项生活/人情';
  }

  function syncMilitaryRank(S) {
    var ranks = DATA.MILITARY_RANKS;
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
        detail: S.age + '岁凭东南抗倭战功升任「' + rObj.name + '」' + (rObj.exempt ? '，从此享武职丁役优免！' : '。')
      });
    }
  }

  function makeEventCtx(S) {
    return {
      rand: function () { return nextRand(S); },
      spendCopper: function (amt) { return STATE.spendCopper(S, amt); },
      delta: function (d) { STATE.applyDelta(S, d); },
      updateAffection: function (diff) {
        if (!S.spouse) return;
        S.spouse.affection = STATE.clamp(Math.round((S.spouse.affection || 60) + diff), 0, 100);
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
          : (S.age <= 43 ? Math.min(0.84, 0.62 + affBoost + careBoost) : 0.42);
        S.pendingBirth = false;
        if (r1 < hasChildProb) {
          var isBoy = r2 < 0.54;
          var pool = isBoy ? DATA.BOY_NAMES : DATA.GIRL_NAMES;
          var name = pool[Math.floor(nextRand(S) * pool.length)];
          S.children.push({ name: name, sex: isBoy ? '男' : '女', bornAge: S.age, aspiration: '襁褓幼童', adopted: false });
          if (S.rice >= 1) S.rice -= 1;
          var label = isBoy ? '喜添麟儿' : '喜得千金';
          S.chronicle.push({
            age: S.age,
            adYear: S.adYear,
            title: label + ' · ' + name,
            detail: S.age + '岁婚后添丁，得一' + (isBoy ? '男婴' : '女婴') + '，乳名「' + name + '」。'
          });
          return '一声清亮啼哭响彻小院——' + label + '！取乳名「' + name + '」（' + (isBoy ? '男' : '女') + '），全家喜不自胜！';
        }
        S.chronicle.push({
          age: S.age,
          adYear: S.adYear,
          title: '此胎未得保全',
          detail: S.age + '岁临盆辛苦未能保住孩儿，夫妻相拥宽慰。'
        });
        return '产房熬了一整夜终究没留住孩儿，好在大人平安。' + (S.spouse ? S.spouse.name : '伴侣') + '与你相拥落泪，决定先养好身子。';
      },
      resolveAdditionalBirth: function () {
        var isBoy = S.children[0].sex === '女' ? (nextRand(S) < 0.65) : (nextRand(S) < 0.42);
        var pool = isBoy ? DATA.BOY_NAMES : DATA.GIRL_NAMES;
        var used = S.children.map(function (c) { return c.name; });
        var avail = pool.filter(function (n) { return used.indexOf(n) < 0; });
        var name = (avail.length ? avail : pool)[Math.floor(nextRand(S) * (avail.length || pool.length))];
        S.children.push({ name: name, sex: isBoy ? '男' : '女', bornAge: S.age, aspiration: '襁褓幼童', adopted: false });
        if (S.rice >= 1) S.rice -= 1;
        S.chronicle.push({
          age: S.age,
          adYear: S.adYear,
          title: '再添新丁 · ' + name,
          detail: S.age + '岁家中再添一' + (isBoy ? '男' : '女') + '，取名「' + name + '」，儿女成双。'
        });
        return '家中再添一' + (isBoy ? '男婴' : '女婴') + '，取名「' + name + '」！哥哥/姐姐凑在摇篮边笑个不停。';
      }
    };
  }

  function syncCastAging(S, notes) {
    // 随真实年龄推进双亲与故人状态，绝不出现已逝先父突然复活或活到120岁
    if (S.cast.father && S.cast.father.alive) {
      if (S.generation > 1 && S.age >= 16 && S.cast.father.role === '先父（上一代）') {
        S.cast.father.alive = false;
        S.cast.father.status = '已辞世';
        S.cast.father.note = '已于你十六岁立身前安葬入土，家底与门路皆传予你。';
      } else if (S.age >= 48) {
        S.cast.father.alive = false;
        S.cast.father.status = '已辞世';
        S.cast.father.note = '早年送终入土，清明重阳坟前常留一柱香火。';
        notes.push('老父年迈辞世，你依礼安葬送终');
        S.chronicle.push({ age: S.age, adYear: S.adYear, title: '送别老父', detail: S.age + '岁父亲寿终，依礼治丧入土。' });
      } else if (S.age >= 36) {
        S.cast.father.status = '年迈体衰';
      }
    }
    if (S.cast.mother && S.cast.mother.alive) {
      if (S.generation > 1 && S.age >= 16 && S.cast.mother.role === '先母（上一代）') {
        S.cast.mother.alive = false;
        S.cast.mother.status = '已辞世';
        S.cast.mother.note = '已于你十六岁立身前安葬入土，家底与门路皆传予你。';
      } else if (S.age >= 52) {
        S.cast.mother.alive = false;
        S.cast.mother.status = '已辞世';
        S.cast.mother.note = '劳碌一生安详辞世，临终仍念着儿孙冷暖。';
        notes.push('慈母寿终辞世，你披麻送别');
        S.chronicle.push({ age: S.age, adYear: S.adYear, title: '送别慈母', detail: S.age + '岁母亲辞世，忆起昔年纺灯不禁潸然。' });
      } else if (S.age >= 40) {
        S.cast.mother.status = '两鬓斑白';
      }
    }
    if (S.cast.brother && S.cast.brother.alive && S.age >= 30 && S.cast.brother.status === '同灶帮扶') {
      S.cast.brother.status = '各立门户';
    }
    // 儿女随年龄更新成长阶段标签
    (S.children || []).forEach(function (c) {
      var cAge = Math.max(0, S.age - (c.bornAge || S.age));
      if (cAge >= 16 && c.aspiration === '襁褓幼童') c.aspiration = '已成丁帮家';
      else if (cAge >= 7 && c.aspiration === '襁褓幼童') c.aspiration = '蒙童成长';
    });
  }

  function getMatchmakingCandidates(S) {
    var list = S.gender === '女'
      ? DATA.SPOUSE_CANDIDATES.female_seeking_husband
      : DATA.SPOUSE_CANDIDATES.male_seeking_wife;
    // 确定性选出 3 位候选人，让玩家真正有得挑！
    var picked = [];
    var offset = Math.floor(DATA.hashStr(S.seed + '|match|' + S.age) * list.length);
    for (var i = 0; i < Math.min(3, list.length); i++) {
      var cand = list[(offset + i) % list.length];
      var prob = 0.56
        + (S.examTier >= 3 ? 0.22 : (S.examTier >= 1 ? 0.10 : 0))
        + (S.ladyFame >= 2 ? 0.16 : 0)
        + (S.ventureScale >= 2 ? 0.16 : 0)
        + (S.militaryRank >= 2 ? 0.14 : 0)
        + (S.land >= 6 ? 0.08 : 0)
        + (S.family >= 75 ? 0.08 : 0)
        - (S.debt >= 3 ? 0.12 : 0);
      prob = STATE.clamp(Math.round(prob * 100), 38, 94);
      picked.push({
        id: cand.id,
        name: cand.name,
        surname: cand.surname,
        origin: cand.origin,
        trait: cand.trait,
        personality: cand.personality,
        likes: cand.likes,
        giftCostCopper: cand.giftCostCopper,
        dowryCopper: cand.dowryCopper,
        copperBonus: cand.copperBonus,
        riceBonus: cand.riceBonus,
        scholarBonus: cand.scholarBonus,
        probPct: prob,
        canAfford: hasCopper(S, cand.giftCostCopper)
      });
    }
    return picked;
  }

  function marryCandidate(S, candidateId) {
    if (S.spouse) return { ok: false, msg: '你已成家立室。' };
    if (S.flags.matchAttemptTurn === S.turn) return { ok: false, msg: '本程已经托媒议过一回亲，待下一程再相看。' };
    var cands = getMatchmakingCandidates(S);
    var cand = cands.filter(function (c) { return c.id === candidateId; })[0];
    if (!cand) return { ok: false, msg: '未找到该相看对象。' };
    if (!hasCopper(S, cand.giftCostCopper)) return { ok: false, msg: '银钱不足备礼（需' + cand.giftCostCopper + '文）。' };
    S.flags.matchAttemptTurn = S.turn;

    var before = STATE.snapshotResources(S);
    STATE.spendCopper(S, cand.giftCostCopper);
    var roll = nextRand(S) * 100;
    if (roll < cand.probPct) {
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
        affection: 64,
        marriedAge: S.age,
        alive: true
      };
      // 关键体验原则：刚结婚绝不秒生娃！适育年龄内才置 pendingBirth=true，等婚后 1 年以上再触发有喜临盆；晚岁成婚则为黄昏相伴
      var canBearAge = S.gender === '女' ? S.age <= 44 : S.age <= 50;
      S.pendingBirth = canBearAge;
      STATE.applyDelta(S, { copper: cand.dowryCopper, family: 8, mood: 12 });
      S.chronicle.push({
        age: S.age,
        adYear: S.adYear,
        title: '成家立室 · ' + cand.name,
        detail: S.age + '岁与' + cand.origin + cand.name + '（' + cand.trait + '）喜结连理，带回奁产礼金' + cand.dowryCopper + '文，' + (canBearAge ? '新婚燕尔。' : '晚岁相伴。')
      });
      STATE.recordLedger(S, '成婚大喜 · ' + cand.name, before, '备聘礼-' + cand.giftCostCopper + '文，得奁产礼金+' + cand.dowryCopper + '文（新婚暂未添丁）');
      return {
        ok: true,
        married: true,
        msg: '两家喜结良缘！与' + cand.name + '（' + cand.trait + '）拜堂成亲，带回奁产礼金+' + cand.dowryCopper + '文、家族+8、心气+12。' + (canBearAge ? '新婚燕尔（0男0女），往后多陪伴谈心增进情分，来年自渐有添丁喜信！' : '晚岁结缘彼此扶持（暂不求子嗣，晚年亦可择立贤侄承祧），从此冷暖有人知！')
      };
    }
    var refund = Math.round(cand.giftCostCopper * 0.6);
    STATE.applyDelta(S, { copper: refund, mood: -2 });
    STATE.recordLedger(S, '议亲未成 · ' + cand.name, before, '媒人退回六成礼钱+' + refund + '文');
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
    // 让同龄故人王小乙走一条与主角不同的平行路线
    S.cast.peer.track = routeId === 'merchant' ? '留乡教蒙童' : (routeId === 'farming' ? '运河商号跑单' : '市镇织坊伙计');
    S.cast.peer.note = '同里同甲伙伴，十六岁走上了「' + S.cast.peer.track + '」的平行人生，将在中年与晚年与你重逢。';
    S.chronicle.push({
      age: S.age,
      adYear: S.adYear,
      title: '十六岁立身 · ' + picked.name,
      detail: '十六岁定下人生方向：' + picked.name + '。'
    });
    // 立刻安排 16 岁立身首年际遇（或保持干净开局，等次年触发）
    S.picks = [];
    S.turnSummary = null;
    S.activeEvent = null;
    S.activeEventResult = null;
    return true;
  }

  // 每回合精选高价值行动（绝无碎账按钮！按类别分组，玩家一眼看清取舍）
  function getTurnActions(S) {
    var A = [];
    if (S.stage === 'choose_route' || S.stage === 'death') return A;

    // ─── 1. 幼年成长（1 / 6 / 10 / 15 岁） ───
    if (S.stage === 'childhood') {
      if (S.age <= 2) {
        A.push({
          id: 'ch_care_fine',
          group: '幼年抚育',
          name: '母亲停农精养照护',
          cost: 1,
          costText: '铜钱-40',
          effectText: '体魄+10 · 家族+4 · 心气+4',
          desc: '襁褓幼童最怕秋冬风寒，母亲少下两回田专心照料，底子打得最牢。',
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
          name: '寻常哺育 · 兄姊帮看顾',
          cost: 1,
          costText: '无支出',
          effectText: '体魄+5 · 家族+3',
          desc: '省下现钱，靠家里人轮流照看安稳长大。',
          can: true
        });
        return A;
      }

      var wealth = STATE.computeWealthTier(S);
      var studyCost = (wealth.id === 'ample' || S.family >= 72) ? 90 : 150;
      A.push({
        id: 'ch_study',
        group: '立身底子',
        name: S.gender === '女' ? '入闺塾/请老儒启蒙读书' : '入私塾/宗族义塾识字读书',
        cost: 1,
        costText: '铜钱-' + studyCost,
        effectText: '识字/文才+2 · 心气+4' + (studyCost === 90 ? '（家宽/宗族义塾减费）' : ''),
        desc: '幼年识字将全额带入成年：科举、闺阁诗社、商号记账与避役皆大有用处。',
        can: hasCopper(S, studyCost),
        why: '铜钱不足' + studyCost + '文'
      });
      var craftCost = S.originId === 'artisan' ? 0 : 35;
      A.push({
        id: 'ch_craft',
        group: '立身底子',
        name: S.gender === '女' ? '学挑花织布与顾绣手艺' : '跟长辈匠人学篾木手艺',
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
        desc: '帮父母分担田埂灶下，既攒下口粮又练出结实筋骨。',
        can: true
      });
      A.push({
        id: 'ch_body',
        group: '强身习武',
        name: '练武强身 · 打熬筋骨',
        cost: 1,
        costText: '无支出',
        effectText: '体魄+7 · 武艺+2 · 心气+3',
        desc: '身板硬朗是一生最大本钱，将来抗倭投军或长寿养老皆倚赖于此。',
        can: true
      });
      if (S.skills.craft >= 2 || S.skills.literacy >= 2) {
        A.push({
          id: 'ch_earn',
          group: '贴补家用',
          name: S.skills.literacy >= S.skills.craft ? '替乡邻抄账写家书挣润笔' : '编篾绣帕去市集换现钱',
          cost: 1,
          costText: '无支出',
          effectText: '铜钱+110 · 家族+2',
          desc: '小小年纪已能凭本事替家里挣来活钱！',
          can: true
        });
      }
      return A;
    }

    // ─── 2. 青年与壮年（16–54 岁） ───
    if (S.stage === 'youth' || S.stage === 'adult') {
      // (A) 本路线核心精进
      if (S.route === 'farming') {
        A.push({
          id: 'act_farm_work',
          group: '主业精进',
          name: '精耕水田 · 修渠护禾',
          cost: 1,
          costText: '体魄-3',
          effectText: '存米+2 · 铜钱+' + (180 + S.skills.farm * 25) + ' · 农事+1',
          desc: '把自家水田伺候精细，丰年多留余粮、灾年也能稳住口粮。',
          can: true
        });
      } else if (S.route === 'craft') {
        var craftPay = 260 + S.skills.craft * 40;
        A.push({
          id: 'act_craft_work',
          group: '主业精进',
          name: S.gender === '女' ? '精绣市镇大户定活' : '接掌大户木作/器物定活',
          cost: 1,
          costText: '体魄-3',
          effectText: '铜钱+' + craftPay + ' · 手艺+1 · 商誉+1',
          desc: '手艺越熟工价越高，口碑立起来后主顾络绎不绝。',
          can: true
        });
      } else if (S.route === 'merchant') {
        A.push({
          id: 'act_merchant_trade',
          group: '主业精进',
          name: '运河贩运丝茶棉布',
          cost: 1,
          costText: '铜钱-240（周转本钱）',
          effectText: '净回笼约铜钱+' + (480 + S.reputation * 35) + ' · 商誉+1（看年景行情）',
          desc: '顺江南水网低收高卖，市旺时获利极厚，倭警时略有波动。',
          can: hasCopper(S, 240),
          why: '本钱不足240文'
        });
        A.push({
          id: 'act_merchant_broker',
          group: '主业精进',
          name: '牙行居间说合记账挣佣',
          cost: 1,
          costText: '体魄-2',
          effectText: '铜钱+' + (220 + S.skills.literacy * 28) + ' · 商誉+1',
          desc: '不用垫本银，凭识字算账与口碑稳挣牙佣。',
          can: true
        });
      } else if (S.route === 'scholar') {
        var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
        var copyPay = 190 + S.examTier * 95 + S.skills.literacy * 16;
        if (tier.nextExam) {
          var minExamAge = S.examTier >= 5 ? 26 : (S.examTier >= 4 ? 22 : 16);
          var minExamLit = S.examTier >= 5 ? 8 : (S.examTier >= 4 ? 6 : 0);
          var examAgeOk = S.age >= minExamAge && S.skills.literacy >= minExamLit;
          var prob = Math.min(0.84, Math.max(0.12, tier.baseProb + S.skills.literacy * 0.024 + (S.examMomentum || 0) + (S.spouse && S.spouse.scholarBonus ? 0.04 : 0)));
          var examWhy = !hasCopper(S, tier.cost)
            ? ('赴试盘缠不足' + tier.cost + '文')
            : (S.age < minExamAge ? ('须待年满 ' + minExamAge + ' 岁大比之年方可赴' + tier.nextExam) : ('文才须先磨至 ' + minExamLit + ' 以上方可赴' + tier.nextExam));
          A.push({
            id: 'act_exam_attempt',
            group: '科举晋级',
            name: '赴考 · 参加【' + tier.nextExam + '】',
            cost: 1,
            costText: '铜钱-' + tier.cost + ' · 体魄-5',
            effectText: '当前成算约 ' + Math.round(prob * 100) + '% · 考中即晋「' + tier.honor + '」' + (S.examTier === 2 ? '（享优免！）' : ''),
            desc: '明码晋级阶梯：当前已为「' + tier.name + '」，本次冲击「' + tier.nextExam + '」，考中绝不回头，未中亦保留此前所有已过资格！',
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
            effectText: '文才+2 · 下次【' + tier.nextExam + '】成算+6%',
            desc: '打磨八股经义火候，把下次进场的把握扎扎实实抬上去。',
            can: hasCopper(S, 50),
            why: '灯油纸墨不足50文'
          });
        }
        A.push({
          id: 'act_scholar_teach',
          group: '主业生计',
          name: S.examTier >= 6 ? '主讲江南书院 · 编修地方县志' : (S.examTier >= 3 ? '坐馆授徒 · 乡绅延请西席' : '抄书代笔 · 蒙馆兼教挣润笔'),
          cost: 1,
          costText: '体魄-2',
          effectText: '铜钱+' + copyPay + ' · 家族+' + (S.examTier >= 6 ? 4 : 2) + '（功名越高润笔越丰）',
          desc: S.examTier >= 6 ? '以进士清望主讲书院、修志著书，润笔与乡望俱为江南翘楚。' : '以笔墨换实实在在的现钱，既供家计又攒赴试盘缠。',
          can: true
        });
      } else if (S.route === 'literati_lady') {
        var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
        var ladyPay = 210 + (S.ladyFame || 0) * 110 + S.skills.literacy * 18;
        if (lf.nextGoal) {
          var minLadyAge = S.ladyFame >= 3 ? 27 : (S.ladyFame >= 2 ? 21 : 16);
          var minLadyLit = S.ladyFame >= 3 ? 8 : (S.ladyFame >= 2 ? 6 : 0);
          var ladyReady = S.age >= minLadyAge && S.skills.literacy >= minLadyLit;
          var lProb = Math.min(0.86, lf.baseProb + S.skills.literacy * 0.025 + (S.examMomentum || 0));
          var ladyWhy = !hasCopper(S, lf.cost)
            ? ('纸墨刊资不足' + lf.cost + '文')
            : (S.age < minLadyAge ? ('须待年满 ' + minLadyAge + ' 岁资历渐厚方可' + lf.nextGoal) : ('文才须先磨至 ' + minLadyLit + ' 以上'));
          A.push({
            id: 'act_lady_fame',
            group: '江南才名',
            name: '扬名 · ' + lf.nextGoal,
            cost: 1,
            costText: '铜钱-' + lf.cost + ' · 体魄-3',
            effectText: '成算约 ' + Math.round(lProb * 100) + '% · 扬名得润笔贺礼+' + lf.gift + '文、名望晋阶',
            desc: '以晚明江南才女之姿结社刊诗、传名吴中，才名越高书坊润笔越丰厚！',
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
            why: '笔墨纸绢不足40文'
          });
        }
        A.push({
          id: 'act_lady_teach',
          group: '主业生计',
          name: S.ladyFame >= 4 ? '主持江南诗坛 · 总纂闺秀诗选' : '设闺塾教女蒙童 / 替书坊批点诗稿',
          cost: 1,
          costText: '体魄-1',
          effectText: '铜钱+' + ladyPay + ' · 家族+' + (S.ladyFame >= 4 ? 4 : 2),
          desc: S.ladyFame >= 4 ? '吴中名士闺秀争相延请批点序跋，一纸序言便值厚金！' : '晚明江南名门极重闺阁才学，批点诗集与教导闺秀皆有不菲润笔。',
          can: true
        });
      } else if (S.route === 'venture') {
        var nextScale = (S.ventureScale || 0) + 1;
        if (nextScale <= 5) {
          var expandCost = nextScale === 1 ? 600 : (nextScale * 1100);
          A.push({
            id: 'act_venture_expand',
            group: '实业扩产',
            name: nextScale === 1 ? '创办江南市镇丝布/刻书小坊' : ('扩建工坊至 ' + nextScale + ' 阶 · ' + DATA.VENTURE_SCALES[nextScale].name),
            cost: 1,
            costText: '银钱-' + expandCost + '文',
            effectText: '工坊规模→' + nextScale + '阶 · 年度利润大幅跃升 · 家族+4',
            desc: '从巷口小坊一路扩成江南大机户字号，雇工织布刻书，真正白手起家！',
            can: hasCopper(S, expandCost),
            why: '扩产本钱不足' + expandCost + '文',
            once: true
          });
        }
        var opPay = S.ventureScale === 0 ? 220 : (300 + S.ventureScale * 150);
        A.push({
          id: 'act_venture_operate',
          group: '实业扩产',
          name: S.ventureScale === 0 ? '市镇摆摊走货攒创业本钱' : '亲理字号账务 · 督工出货',
          cost: 1,
          costText: '体魄-3',
          effectText: '铜钱+' + opPay + ' · 商誉+1',
          desc: S.ventureScale === 0 ? '本钱不够先做无本小买卖攒起第一桶金，绝不卡死。' : '盯紧织机成色与交货期，稳收现钱利润。',
          can: true
        });
        if (S.ventureScale >= 2) {
          A.push({
            id: 'act_venture_sea',
            group: '实业扩产',
            name: '押货月港海贸 · 换南洋番银',
            cost: 1,
            costText: '白银-2（或铜钱-2000）',
            effectText: '顺风净回白银+4两 · 商誉+2（遇倭警保本）',
            desc: '借隆庆开关大潮，将江南丝布远销南洋换取厚重番银！',
            can: hasCopper(S, 2000),
            why: '海贸货本不足2两银',
            once: true
          });
        }
      } else if (S.route === 'daoist') {
        if (!S.daoSect) {
          A.push({
            id: 'act_dao_zhengyi',
            group: '择派入道',
            name: '拜入龙虎正一派（火居可成家传业）',
            cost: 1,
            costText: '无支出',
            effectText: '定派龙虎正一 · 道行+2 · 可照常婚嫁生子',
            desc: '江南最盛之火居道士/女冠，斋醮香火鼎盛，且可兼顾家室传家。',
            can: true,
            once: true
          });
          A.push({
            id: 'act_dao_quanzhen',
            group: '择派入道',
            name: '拜入武当全真派（清修高寿羽化）',
            cost: 1,
            costText: '无支出',
            effectText: '定派武当全真 · 道行+3 · 体魄+6 · 延寿潜力最高',
            desc: '专心内丹清修、不拘红尘婚嫁，修至高深有望八九十岁羽化传奇！',
            can: true,
            once: true
          });
        } else {
          A.push({
            id: 'act_dao_meditate',
            group: '修道养气',
            name: '静坐吐纳 · 研习内丹道藏',
            cost: 1,
            costText: '无支出',
            effectText: '道行+2 · 体魄+5 · 心气+6（大幅延年益寿）',
            desc: '于太湖青山清修吐纳，道行满 10 层且体魄硬朗者可成羽化传奇。',
            can: true,
            once: true
          });
          A.push({
            id: 'act_dao_ritual',
            group: '济世生计',
            name: '下山采药行医 · 主持祈福斋醮',
            cost: 1,
            costText: '体魄-2',
            effectText: '铜钱+' + (260 + S.daoLevel * 32) + ' · 家族+3',
            desc: '凭道医良方与斋醮科仪济助乡民，香火礼银源源不断。',
            can: true
          });
        }
      } else if (S.route === 'military') {
        A.push({
          id: 'act_mil_drill',
          group: '疆场立功',
          name: '操练鸳鸯阵 · 研读《纪效新书》',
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
          name: '沿海巡哨御倭 · 截击寇船立功',
          cost: 1,
          costText: '体魄-6',
          effectText: '军功+2~3 · 军饷赏银+1两（或420文）· 晋升军阶',
          desc: '提刀赴东南海塘御倭！军功升至「抗倭守备」即享朝廷武职优免。',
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
          effectText: '铜钱+' + (260 + S.skills.martial * 30) + ' · 商誉+1',
          desc: '凭一身好武艺护送商旅，稳挣厚实镖银。',
          can: true
        });
      }

      // (B) 跨路自由拓展（中年可随时买田、还债、或跨路续考/创业，不锁死人生！）
      if (S.debt >= 1) {
        A.push({
          id: 'act_repay_debt',
          group: '家业筹划',
          name: '销契还债 · 清偿一两旧债',
          cost: 1,
          costText: '白银-1（或铜钱-1000）',
          effectText: '负债-1两 · 家族+3 · 心气+4',
          desc: '早清旧债省去滚息，全家夜里都睡得踏实。',
          can: hasCopper(S, 1000),
          why: '银钱不足1两'
        });
      }
      if (S.debt === 0 && (S.silver >= 3 || S.copper >= 2800)) {
        A.push({
          id: 'act_buy_land',
          group: '家业筹划',
          name: '买田置业 · 添购一亩江南水田',
          cost: 1,
          costText: '白银-3（或铜钱-3000）',
          effectText: '田亩+1（现' + S.land + '亩）· 家族+5 · 传给后世恒产',
          desc: '乱世黄金盛世田，添置水田让本代与后辈都有厚实根基。',
          can: hasCopper(S, 3000),
          why: '银钱不足3两',
          once: true
        });
      }
      if (S.route !== 'scholar' && S.gender === '男' && S.skills.literacy >= 3 && S.examTier < 5 && S.age >= 22) {
        var crossTier = DATA.EXAM_TIERS[S.examTier];
        if (crossTier && crossTier.nextExam) {
          A.push({
            id: 'act_exam_attempt',
            group: '跨路逐梦',
            name: '不忘书卷 · 续赴【' + crossTier.nextExam + '】',
            cost: 1,
            costText: '铜钱-' + crossTier.cost + ' · 体魄-5',
            effectText: '明代童生不限龄！考中即晋「' + crossTier.honor + '」',
            desc: '即便走了别条营生，手里有识字底子照样随时可以搏一回科举功名！',
            can: hasCopper(S, crossTier.cost),
            why: '盘缠不足' + crossTier.cost + '文',
            once: true
          });
        }
      }

      // (C) 婚恋、夫妻情感与家庭烟火（每回合都有温度！）
      if (!S.spouse && S.age >= 20 && S.daoSect !== '武当全真派') {
        var matchedThisTurn = S.flags.matchAttemptTurn === S.turn;
        A.push({
          id: 'act_open_matchmake',
          group: '婚姻与人情',
          name: '托媒相看议亲 · 亲选心仪伴侣',
          cost: 0, // 打开相看面板选择候选人，选中才扣礼钱
          costText: '相看免费 · 择定后付聘礼',
          effectText: '可从 3 位性格家世各异的候选人中亲选结亲（也可继续自在独身）',
          desc: '婚后不秒生娃，先过新婚烟火、培养夫妻情分，来年渐有添丁喜信。',
          can: !matchedThisTurn,
          why: '本程已经相看议过亲，待下一程再议',
          isModalAction: true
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
          effectText: '夫妻情分+9 · 心气+6 · 体魄+3 · 家族+3（情分≥75享持家增收）',
          desc: '日子不是冷冰冰的账本：抽空陪' + sp + '说体己话、分担柴米，小家才越过越暖。',
          can: true,
          once: true
        });
        A.push({
          id: 'act_spouse_gift',
          group: '夫妻与家室',
          name: S.gender === '女' ? ('给' + sp + '置新青衫备好茶') : ('给' + sp + '扯匹新布买银簪'),
          cost: 1,
          costText: '铜钱-90',
          effectText: '夫妻情分+14 · 心气+8 · 家族+4',
          desc: '买份贴心小礼哄伴侣欢心，换来满屋笑声。',
          can: hasCopper(S, 90),
          why: '铜钱不足90文',
          once: true
        });
        if (S.children.length > 0) {
          A.push({
            id: 'act_family_outing',
            group: '夫妻与家室',
            name: '携伴带' + S.children[0].name + '逛城隍庙会 · 亲授立身道理',
            cost: 1,
            costText: '铜钱-60',
            effectText: '夫妻情分+7 · 家族+6 · 心气+8 · 体魄+2 · 惠及下代底子',
            desc: '带一家老小看花灯买糖画，在人间烟火里把好家风传给孩子。',
            can: hasCopper(S, 60),
            why: '铜钱不足60文',
            once: true
          });
        }
      }

      // (D) 社交与养身保底
      A.push({
        id: 'act_social',
        group: '生活与养身',
        name: S.skills.literacy >= 3 ? '江南文会茶叙 · 结交同好' : '镇上茶肆听书 · 会友散心',
        cost: 1,
        costText: '铜钱-40',
        effectText: '心气+9 · 体魄+3 · 商誉+1' + (S.skills.literacy >= 3 ? ' · 文才+1' : ''),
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
        effectText: '体魄+10 · 心气+4',
        desc: '留得青山在，体魄硬朗才能多活几十年、看尽江南春色。',
        can: true
      });
      return A;
    }

    // ─── 3. 晚年志业与逸趣（55岁+） ───
    if (S.stage === 'elder') {
      A.push({
        id: 'act_elder_teach',
        group: '晚年志业',
        name: '坐馆授徒 · 著书修族谱',
        cost: 1,
        costText: '体魄-2',
        effectText: '铜钱+340 · 家族+5 · 下代开局识字+1',
        desc: '把半生见识与学问写成家训族谱传予后人，同时稳收丰厚束脩。',
        can: true
      });
      if (S.gender === '男' && S.skills.literacy >= 3 && S.examTier < 6) {
        var eTier = DATA.EXAM_TIERS[S.examTier];
        if (eTier && eTier.nextExam) {
          A.push({
            id: 'act_exam_attempt',
            group: '老骥伏枥',
            name: '五旬圆梦 · 再赴【' + eTier.nextExam + '】',
            cost: 1,
            costText: '铜钱-' + eTier.cost + ' · 体魄-5',
            effectText: '范进式圆梦！考中即晋「' + eTier.honor + '」光耀宗族',
            desc: '明代五六十岁老童生、老秀才一朝金榜题名并非孤例！',
            can: hasCopper(S, eTier.cost),
            why: '盘缠不足' + eTier.cost + '文',
            once: true
          });
        }
      }
      if (S.silver >= 3 || S.copper >= 3000) {
        A.push({
          id: 'act_buy_land',
          group: '传家留业',
          name: '置买良田传家 · 添一亩水田',
          cost: 1,
          costText: '白银-3（或铜钱-3000）',
          effectText: '田亩+1（现' + S.land + '亩）· 家族+6 · 实打实传给第2代',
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
          effectText: '得贤侄嗣子 · 家族+10 · 亲手托付家业给第2代',
          desc: '依明代宗法生前择贤过继，不必等身后旁支分产。',
          can: hasCopper(S, 200),
          why: '礼酒不足200文',
          once: true
        });
      }
      A.push({
        id: 'act_elder_travel',
        group: '晚年逸趣',
        name: (S.spouse && S.spouse.alive) ? ('携' + S.spouse.name + '泛舟游太湖西湖') : '轻装泛舟游历江南山水',
        cost: 1,
        costText: '铜钱-120',
        effectText: '心气+14 · 体魄+6' + (S.spouse && S.spouse.alive ? ' · 夫妻情分+10' : ''),
        desc: '辛苦了大半辈子，坐一回画舫听曲赏荷、看看人间好山水！',
        can: hasCopper(S, 120),
        why: '盘缠不足120文',
        once: true
      });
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
      A.push({
        id: 'act_rest',
        group: '养寿延年',
        name: (S.spouse && S.spouse.alive) ? ('与' + S.spouse.name + '闲坐品茶将养') : '静养品茶 · 延医调理',
        cost: 1,
        costText: '无支出',
        effectText: '体魄+10 · 心气+5' + (S.spouse && S.spouse.alive ? ' · 夫妻情分+5' : ''),
        desc: '保养好身子（体魄≥65即老当益壮享 2 点精力），多享几年江南晚晴。',
        can: true
      });
      return A;
    }

    return A;
  }

  function executeAction(S, actId, logs) {
    var ctx = makeEventCtx(S);
    switch (actId) {
      case 'ch_care_fine':
        if (STATE.spendCopper(S, 40)) {
          STATE.applyDelta(S, { health: 10, family: 4, mood: 4 });
          logs.push('母亲停农精养照护：铜钱-40、体魄+10、家族+4，襁褓里长得很壮实。');
        } else {
          logs.push('现钱不足40文，未能安排停农精养。');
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
      case 'ch_study':
        var w = STATE.computeWealthTier(S);
        var sc = (w.id === 'ample' || S.family >= 72) ? 90 : 150;
        if (STATE.spendCopper(S, sc)) {
          S.skills.literacy = Math.min(10, S.skills.literacy + 2);
          STATE.applyDelta(S, { mood: 4 });
          logs.push('入塾启蒙读书：铜钱-' + sc + '、识字/文才+2（现' + S.skills.literacy + '）。');
        } else {
          logs.push('现钱不足' + sc + '文，本程束脩未凑齐。');
        }
        break;
      case 'ch_craft':
        var cc = S.originId === 'artisan' ? 0 : 35;
        if (cc === 0 || STATE.spendCopper(S, cc)) {
          S.skills.craft = Math.min(10, S.skills.craft + 2);
          STATE.applyDelta(S, { copper: 45 });
          logs.push('习得手艺：' + (cc > 0 ? ('铜钱-' + cc + '、') : '') + '手艺+2（现' + S.skills.craft + '）、顺手挣零钱+45文。');
        } else {
          logs.push('现钱不足' + cc + '文，学艺暂缓。');
        }
        break;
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
        STATE.applyDelta(S, { copper: 110, family: 2 });
        logs.push('少年凭本事贴补家用：铜钱+110、家族+2。');
        break;
      case 'act_farm_work':
        var fPay = 180 + S.skills.farm * 25 + (S.climate.id === 'bumper' ? 90 : 0);
        S.skills.farm = Math.min(12, S.skills.farm + 1);
        STATE.applyDelta(S, { rice: 2, copper: fPay, health: -3 });
        logs.push('精耕水田护禾：存米+2、铜钱+' + fPay + '、农事+1、体魄-3。');
        break;
      case 'act_craft_work':
        var cp = 260 + S.skills.craft * 40 + (S.climate.id === 'silk_boom' ? 120 : 0);
        S.skills.craft = Math.min(12, S.skills.craft + 1);
        S.reputation += 1;
        STATE.applyDelta(S, { copper: cp, health: -3 });
        logs.push('接掌大户手艺定活：铜钱+' + cp + '、手艺+1、商誉+1、体魄-3。');
        break;
      case 'act_merchant_trade':
        if (STATE.spendCopper(S, 240)) {
          var mGain = 480 + S.reputation * 35 + S.climate.tradeMod + Math.round(nextRand(S) * 180);
          mGain = Math.max(180, mGain);
          S.reputation += 1;
          STATE.applyDelta(S, { copper: mGain, health: -3 });
          logs.push('运河贩运丝茶棉布：本钱-240文，回笼铜钱+' + mGain + '文（净赚' + (mGain - 240) + '文）、商誉+1。');
        } else {
          logs.push('本钱不足240文，此次运河跑单暂缓。');
        }
        break;
      case 'act_merchant_broker':
        var bPay = 220 + S.skills.literacy * 28;
        S.reputation += 1;
        STATE.applyDelta(S, { copper: bPay, health: -2 });
        logs.push('牙行居间说合记账：铜钱+' + bPay + '、商誉+1。');
        break;
      case 'act_study_polish':
        if (STATE.spendCopper(S, 50)) {
          S.skills.literacy = Math.min(12, S.skills.literacy + 2);
          S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.06);
          STATE.applyDelta(S, { health: -2, mood: 3 });
          logs.push('潜心研经评文改卷：铜钱-50、文才+2（现' + S.skills.literacy + '）、下次应试成算+6%！');
        } else {
          logs.push('灯油纸墨不足50文，本程改卷暂缓。');
        }
        break;
      case 'act_exam_attempt':
        var tier = DATA.EXAM_TIERS[Math.min(S.examTier, DATA.EXAM_TIERS.length - 1)];
        if (tier && tier.nextExam && STATE.spendCopper(S, tier.cost)) {
          STATE.applyDelta(S, { health: -5 });
          var prob = Math.min(0.88, Math.max(0.14, tier.baseProb + S.skills.literacy * 0.03 + (S.examMomentum || 0) + (S.spouse && S.spouse.scholarBonus ? 0.04 : 0)));
          if (nextRand(S) < prob) {
            S.examTier += 1;
            S.examMomentum = 0;
            if (S.examTier >= 3) S.taxExempt = true;
            STATE.applyDelta(S, { copper: tier.gift, family: 10, mood: 16 });
            S.chronicle.push({
              age: S.age,
              adYear: S.adYear,
              title: tier.honor,
              detail: S.age + '岁顺利通过「' + tier.nextExam + '」，晋为「' + DATA.EXAM_TIERS[S.examTier].name + '」，宗族致贺礼铜钱' + tier.gift + '文！'
            });
            logs.push('【金榜题名 · ' + tier.nextExam + '高中！】铜钱-' + tier.cost + '、贺仪+' + tier.gift + '文、家族+10、心气+16！你已晋为「' + DATA.EXAM_TIERS[S.examTier].name + '」' + (S.examTier === 3 ? '，从此享丁役优免！' : '！'));
          } else {
            S.skills.literacy = Math.min(12, S.skills.literacy + 1);
            S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.05);
            STATE.applyDelta(S, { mood: -4 });
            logs.push('【' + tier.nextExam + '落第】盘缠-' + tier.cost + '文、体魄-5，虽未登榜但历练更深（文才+1、下回成算+5%）；此前已过资格「' + tier.name + '」完整保留，绝不退回重考！');
          }
        }
        break;
      case 'act_scholar_teach':
        var tPay = 190 + S.examTier * 95 + S.skills.literacy * 16;
        STATE.applyDelta(S, { copper: tPay, family: 2, health: -2 });
        logs.push('坐馆授徒/抄书代笔：铜钱+' + tPay + '、家族+2。');
        break;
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
      case 'act_lady_fame':
        var lf = DATA.LADY_FAME_TIERS[Math.min(S.ladyFame || 0, DATA.LADY_FAME_TIERS.length - 1)];
        if (lf && lf.nextGoal && STATE.spendCopper(S, lf.cost)) {
          STATE.applyDelta(S, { health: -3 });
          var lp = Math.min(0.90, lf.baseProb + S.skills.literacy * 0.03 + (S.examMomentum || 0));
          if (nextRand(S) < lp) {
            S.ladyFame += 1;
            S.examMomentum = 0;
            STATE.applyDelta(S, { copper: lf.gift, family: 8, mood: 15 });
            S.chronicle.push({
              age: S.age,
              adYear: S.adYear,
              title: '才名远播 · ' + DATA.LADY_FAME_TIERS[S.ladyFame].name,
              detail: S.age + '岁圆满完成「' + lf.nextGoal + '」，名噪江南书坊，获润笔贺礼' + lf.gift + '文。'
            });
            logs.push('【江南扬名！】圆满完成「' + lf.nextGoal + '」，晋为「' + DATA.LADY_FAME_TIERS[S.ladyFame].name + '」，获润笔贺礼+' + lf.gift + '文、家族+8！');
          } else {
            S.skills.literacy = Math.min(12, S.skills.literacy + 1);
            S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.06);
            logs.push('此番「' + lf.nextGoal + '」声势尚欠火候，但佳句流传、文才+1、下次成算+6%。');
          }
        }
        break;
      case 'act_lady_teach':
        var lPay = 210 + (S.ladyFame || 0) * 110 + S.skills.literacy * 18;
        STATE.applyDelta(S, { copper: lPay, family: 2, health: -1 });
        logs.push('设闺塾授徒/书坊批点诗稿：铜钱+' + lPay + '、家族+2。');
        break;
      case 'act_venture_expand':
        var ns = (S.ventureScale || 0) + 1;
        var ec = ns === 1 ? 600 : (ns * 1100);
        if (ns <= 5 && STATE.spendCopper(S, ec)) {
          S.ventureScale = ns;
          S.reputation += 2;
          STATE.applyDelta(S, { family: 4, mood: 10 });
          S.chronicle.push({
            age: S.age,
            adYear: S.adYear,
            title: '实业扩产 · ' + DATA.VENTURE_SCALES[ns].name,
            detail: S.age + '岁投入本钱' + ec + '文将工坊扩至第' + ns + '阶「' + DATA.VENTURE_SCALES[ns].name + '」。'
          });
          logs.push('【实业晋阶！】投入' + ec + '文，工坊扩建为「' + DATA.VENTURE_SCALES[ns].name + '」（' + ns + '阶），此后每程收益大幅跃升！');
        }
        break;
      case 'act_venture_operate':
        var vp = S.ventureScale === 0 ? 220 : (300 + S.ventureScale * 150 + Math.max(0, S.climate.tradeMod));
        S.reputation += 1;
        STATE.applyDelta(S, { copper: vp, health: -3 });
        logs.push((S.ventureScale === 0 ? '市镇摆摊攒本' : '督工出货理账') + '：铜钱+' + vp + '、商誉+1、体魄-3。');
        break;
      case 'act_venture_sea':
        if (STATE.spendCopper(S, 2000)) {
          S.reputation += 2;
          var seaOk = nextRand(S) < (S.climate.id === 'wokou' ? 0.55 : 0.80);
          if (seaOk) {
            STATE.applyDelta(S, { silver: 4, mood: 10, family: 3 });
            logs.push('【月港海贸大捷！】押本2两换回南洋番银+4两（净赚2两整银）！');
          } else {
            STATE.applyDelta(S, { silver: 2 });
            logs.push('海面风浪阻航，幸亏船老大机敏保住了货，收回本银2两。');
          }
        }
        break;
      case 'act_dao_zhengyi':
        S.daoSect = '龙虎正一派';
        S.daoLevel += 2;
        STATE.applyDelta(S, { mood: 8 });
        S.chronicle.push({ age: S.age, adYear: S.adYear, title: '入龙虎正一派', detail: S.age + '岁拜入火居正一派，兼顾修行与尘世家室。' });
        logs.push('正式拜入「龙虎正一派」：道行+2、心气+8（可照常成家传业）。');
        break;
      case 'act_dao_quanzhen':
        S.daoSect = '武当全真派';
        S.daoLevel += 3;
        S.deathAge = Math.max(S.deathAge, 78);
        STATE.applyDelta(S, { health: 6, mood: 10 });
        S.chronicle.push({ age: S.age, adYear: S.adYear, title: '入武当全真派', detail: S.age + '岁立志清修，拜入武当全真派养气炼丹。' });
        logs.push('正式拜入「武当全真派」：道行+3、体魄+6、心气+10（清修延寿大增）。');
        break;
      case 'act_dao_meditate':
        S.daoLevel += 2;
        if (S.daoLevel >= 10 && S.health >= 65) S.deathAge = Math.max(S.deathAge, 86 + Math.floor(nextRand(S) * 8));
        STATE.applyDelta(S, { health: 6, mood: 7 });
        logs.push('青山静坐吐纳：道行+2（现' + S.daoLevel + '层）、体魄+6、心气+7。');
        break;
      case 'act_dao_ritual':
        var dPay = 260 + S.daoLevel * 32;
        STATE.applyDelta(S, { copper: dPay, family: 3, health: -2 });
        logs.push('采药行医与祈福斋醮：铜钱+' + dPay + '、家族+3。');
        break;
      case 'act_mil_drill':
        S.skills.martial = Math.min(12, S.skills.martial + 2);
        S.militaryMerit += 1;
        STATE.applyDelta(S, { health: 4, mood: 4 });
        syncMilitaryRank(S);
        logs.push('操练鸳鸯阵与研读兵法：武艺+2、体魄+4、军功+1。');
        break;
      case 'act_mil_battle':
        STATE.applyDelta(S, { health: -6 });
        var battleWin = nextRand(S) < Math.min(0.90, 0.56 + S.skills.martial * 0.04);
        if (battleWin) {
          S.militaryMerit += 3;
          STATE.applyDelta(S, { silver: 1, family: 5, mood: 8 });
          syncMilitaryRank(S);
          logs.push('【沿海破倭立功！】斩获倭寇捷报上闻：赏银+1两、军功+3（现' + S.militaryMerit + '）、家族+5！');
        } else {
          S.militaryMerit += 1;
          STATE.applyDelta(S, { copper: 260, health: -4 });
          syncMilitaryRank(S);
          logs.push('与倭寇苦战一场略受皮外伤，守住海塘得赏钱+260文、军功+1。');
        }
        break;
      case 'act_mil_escort':
        var ePay = 260 + S.skills.martial * 30;
        S.reputation += 1;
        STATE.applyDelta(S, { copper: ePay, health: -2 });
        logs.push('护送运河商船：镖银铜钱+' + ePay + '、商誉+1。');
        break;
      case 'act_repay_debt':
        if (STATE.spendCopper(S, 1000)) {
          S.debt = Math.round(Math.max(0, S.debt - 1) * 10) / 10;
          STATE.applyDelta(S, { family: 3, mood: 4 });
          logs.push('销契还清一两旧债：银钱-1两、负债-1两（剩' + S.debt + '两）、心气+4。');
        }
        break;
      case 'act_buy_land':
        if (STATE.spendCopper(S, 3000)) {
          STATE.applyDelta(S, { land: 1, family: 5, mood: 7 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '购置良田', detail: S.age + '岁置买江南上等水田一亩，名下田产增至' + S.land + '亩。' });
          logs.push('置买江南水田一亩：银钱-3两、田亩+1（现' + S.land + '亩）、家族+5！');
        }
        break;
      case 'act_spouse_bond':
        if (S.spouse && S.spouse.alive) {
          ctx.updateAffection(9);
          STATE.applyDelta(S, { mood: 6, health: 3, family: 3 });
          logs.push('陪伴' + S.spouse.name + '谈心分担琐事：夫妻情分+9（现' + S.spouse.affection + '/100）、心气+6、体魄+3、家里更和睦。');
        }
        break;
      case 'act_spouse_gift':
        if (S.spouse && S.spouse.alive && STATE.spendCopper(S, 90)) {
          ctx.updateAffection(14);
          STATE.applyDelta(S, { mood: 8, family: 4 });
          logs.push('给' + S.spouse.name + '备了份贴心礼物：铜钱-90、夫妻情分+14（现' + S.spouse.affection + '/100）、家里关系+4！');
        }
        break;
      case 'act_family_outing':
        if (STATE.spendCopper(S, 60)) {
          ctx.updateAffection(7);
          S.heirPrep.family = (S.heirPrep.family || 0) + 2;
          STATE.applyDelta(S, { family: 6, mood: 8, health: 2 });
          logs.push('全家逛城隍庙会：铜钱-60、夫妻情分+7、家族+6、心气+8，孩儿一路欢笑。');
        }
        break;
      case 'act_social':
        if (STATE.spendCopper(S, 40)) {
          S.reputation += 1;
          if (S.skills.literacy >= 3) S.skills.literacy = Math.min(12, S.skills.literacy + 1);
          STATE.applyDelta(S, { mood: 9, health: 3 });
          logs.push('茶肆文会访友散心：铜钱-40、心气+9、体魄+3、商誉+1。');
        }
        break;
      case 'act_elder_teach':
        S.heirPrep.literacy = (S.heirPrep.literacy || 0) + 1;
        STATE.applyDelta(S, { copper: 340, family: 5, health: -2, mood: 6 });
        logs.push('坐馆授徒著书修谱：铜钱+340、家族+5、下代开局识字底子+1。');
        break;
      case 'act_elder_adopt':
        if (STATE.spendCopper(S, 200)) {
          var an = DATA.BOY_NAMES[Math.floor(nextRand(S) * DATA.BOY_NAMES.length)];
          S.children.push({ name: an, sex: '男', bornAge: Math.max(18, S.age - 16), aspiration: '过继贤侄', adopted: true });
          STATE.applyDelta(S, { family: 10, mood: 10 });
          S.chronicle.push({ age: S.age, adYear: S.adYear, title: '生前亲择立嗣 · ' + an, detail: S.age + '岁亲择族中贤侄' + an + '过继承祧。' });
          logs.push('依礼择立贤侄「' + an + '」为嗣子：铜钱-200、家族+10，半生家业有了亲传托付！');
        }
        break;
      case 'act_elder_travel':
        if (STATE.spendCopper(S, 120)) {
          if (S.spouse && S.spouse.alive) ctx.updateAffection(10);
          STATE.applyDelta(S, { mood: 14, health: 6 });
          logs.push('泛舟游历江南山水：铜钱-120、心气+14、体魄+6，太湖烟波尽收眼底！');
        }
        break;
      case 'act_rest':
        if (S.stage === 'elder' && S.spouse && S.spouse.alive) ctx.updateAffection(5);
        STATE.applyDelta(S, { health: 10, mood: 4 });
        logs.push('安心歇息将养：体魄+10、心气+4。');
        break;
    }
  }

  // L0 自动守恒家计结算（柴米、口粮、田产、配偶纺绩、优免税役、债息全部透明自动算清！）
  function settleBackgroundEconomy(S, yearsSpan, notes) {
    var scale = yearsSpan >= 3 ? 2.2 : 1.0; // 3年大跨步按稳健净收支折叠，避免通膨或雪崩
    var climate = S.climate || DATA.CLIMATES[1];

    // 1. 田产与桑棉净收
    var riceIn = 0;
    var copperIn = 0;
    var land = S.land || 0;
    if (S.stage === 'childhood') {
      riceIn = Math.max(1, Math.floor(land * 0.35));
      copperIn = 180 + (S.originId === 'artisan' ? 220 : 0);
    } else {
      var cropMode = S.flags.cropDecided;
      var landRice = Math.max(0, Math.floor(land * 0.38) + climate.farmRiceMod);
      if (cropMode === 'cash_crop') {
        landRice = Math.max(0, landRice - 1);
        copperIn += Math.round(260 * scale);
      }
      riceIn += Math.round(landRice * (yearsSpan >= 3 ? 1.4 : 1));

      // 路线底薪与工坊/功名/军阶常态收益
      if (S.ventureScale >= 1) {
        var vs = DATA.VENTURE_SCALES[Math.min(S.ventureScale, 5)];
        copperIn += Math.round(vs.copperProfit * scale);
        if (vs.silverProfit > 0) {
          S.silver += vs.silverProfit;
          notes.push('工坊字号分红入账白银+' + vs.silverProfit + '两');
        }
      } else {
        var rInfo = DATA.getRoute(S.route);
        if (rInfo) {
          copperIn += Math.round((rInfo.baseIncome.copper * 0.45) * scale);
          riceIn += Math.min(2, rInfo.baseIncome.rice);
        }
      }
      if (S.examTier >= 4) {
        riceIn += 1;
        notes.push('廪膳生员享官给廪米+1石');
      }
      if (S.militaryRank >= 1) {
        copperIn += DATA.MILITARY_RANKS[S.militaryRank].bonusCopper;
      }
      if (S.daoTitle) {
        S.silver += 1;
        notes.push('朝廷敕封年例供奉白银+1两');
      }
    }

    // 2. 配偶持家与夫妻情分红利 + 成年儿女反哺
    if (S.spouse && S.spouse.alive) {
      var spCopper = (S.spouse.copperBonus || 200)
        + (S.spouse.affection >= 75 ? 90 : 0)
        + (S.flags.newLoom ? 150 : 0);
      copperIn += Math.round(spCopper * scale);
      riceIn += (S.spouse.riceBonus || 0);
      if (S.spouse.affection >= 75) notes.push('夫妻同心（情分≥75）持家额外增收');
    }
    var grownKids = (S.children || []).filter(function (c) { return (S.age - (c.bornAge || S.age)) >= 15; }).length;
    if (grownKids > 0) {
      var kidHelp = grownKids * (S.flags.supportedChildDream ? 320 : 190);
      copperIn += Math.round(kidHelp * (yearsSpan >= 3 ? 1.5 : 1));
      notes.push('儿女长成帮家贴补铜钱+' + Math.round(kidHelp * (yearsSpan >= 3 ? 1.5 : 1)) + '文');
    }

    // 3. 世袭家世定额税役（优免真正生效！）
    var origin = DATA.getOrigin(S.originId);
    var levyCopper = 0;
    if (origin && origin.annualBurden) {
      if (S.taxExempt) {
        notes.push('凭功名/优免资格免除「' + origin.annualBurden.label + '」');
      } else {
        levyCopper += Math.round(origin.annualBurden.copper * (yearsSpan >= 3 ? 1.5 : 1));
      }
    }

    // 4. 债息（有上限，不无限雪崩）
    if (S.debt > 0) {
      var interest = Math.round(S.debt * 160);
      levyCopper += interest;
      notes.push('旧债年息支出' + interest + '文');
    }

    // 5. 净铜钱结算
    var netCopper = copperIn - levyCopper;
    if (netCopper >= 0) {
      S.copper += netCopper;
    } else {
      var shortfall = -netCopper;
      if (!STATE.spendCopper(S, shortfall)) {
        var avail = S.copper + S.silver * 1000;
        STATE.spendCopper(S, avail);
        var rem = shortfall - avail;
        if (S.debt < 10) {
          var addDebt = Math.min(2, Math.max(0.5, Math.ceil((rem / 1000) * 2) / 2));
          S.debt = Math.round((S.debt + addDebt) * 10) / 10;
          notes.push('银钱不敷借债' + addDebt + '两周转');
        } else {
          STATE.applyDelta(S, { health: -4 });
          notes.push('债重难借，节衣缩食硬熬（体魄-4）');
        }
      }
    }

    // 6. 存米与全家口粮消耗
    S.rice += riceIn;
    var needRice = S.stage === 'childhood' ? 1 : Math.min(3, (S.spouse && S.spouse.alive ? 2 : 1) + Math.floor((S.children.length + 1) / 2));
    if (S.rice >= needRice) {
      S.rice -= needRice;
    } else {
      var miss = needRice - S.rice;
      S.rice = 0;
      var buyCost = miss * climate.ricePrice;
      if (STATE.spendCopper(S, buyCost)) {
        notes.push('市面籴米' + miss + '石度口（花' + buyCost + '文）');
      } else {
        STATE.applyDelta(S, { health: -5 });
        notes.push('米缸见底掺糠菜度日（体魄-5）');
      }
    }

    // 7. 年龄自然体魄衰减（仅55+岁缓慢下降，保养得宜可长寿）
    if (S.stage === 'elder') {
      var decay = S.route === 'daoist' ? 2 : 4;
      STATE.applyDelta(S, { health: -decay });
    }

    STATE.tidyCurrency(S, notes);
  }

  function finishDeath(S) {
    S.stage = 'death';
    S.apMax = 0;
    S.picks = [];
    S.activeEvent = null;
    S.activeEventResult = null;
    var isImmortal = S.route === 'daoist' && S.daoLevel >= 10 && S.health >= 55;
    var funeralCost = isImmortal ? 150 : 300;
    STATE.spendCopper(S, Math.min(funeralCost, S.copper + S.silver * 1000));

    var endingHeadline = isImmortal
      ? ('享年 ' + S.age + ' 岁 · 入山羽化，莫测所终（世传白日飞升）')
      : ('享年 ' + S.age + ' 岁 · ' + STATE.identityLabel(S));

    var endingBody = isImmortal
      ? '这一世修道至高深境界，年近九旬仍鹤发童颜。某日秋晨独入太湖云雾深山，唯留道冠旧履于松石之上，亲族敬立衣冠冢记念，江南乡里传为方外佳话。'
      : '这一世从' + DATA.formatMingYear(S.birthAdYear) + '走到' + DATA.formatMingYear(S.adYear) + '，历经' + (S.chronicle.length) + '桩人生转折。没有评分与排名，唯有这一本实打实的家计余数，留给后人接着往下写。';

    S.chronicle.push({
      age: S.age,
      adYear: S.adYear,
      title: isImmortal ? '入山羽化·莫测所终' : '寿终归土',
      detail: endingHeadline
    });

    S.lineageHistory.push({
      generation: S.generation,
      gender: S.gender,
      identity: STATE.identityLabel(S),
      routeName: S.routeName,
      birthAdYear: S.birthAdYear,
      deathAdYear: S.adYear,
      deathAge: S.age,
      estateText: '银' + S.silver + '两 · 钱' + S.copper + '文 · 米' + S.rice + '石 · 田' + S.land + '亩' + (S.debt > 0 ? (' · 债' + S.debt + '两') : '')
    });

    S.deathSummary = {
      isImmortal: isImmortal,
      headline: endingHeadline,
      body: endingBody,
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
    STATE.recordLedger(S, '际遇 · ' + S.activeEvent.title, before, chosen.label);
    S.activeEventResult = {
      choiceLabel: chosen.label,
      outcomeText: outcomeText
    };
    return S.activeEventResult;
  }

  function dismissEventResult(S) {
    S.activeEvent = null;
    S.activeEventResult = null;
  }

  function commitTurn(S) {
    if (S.stage === 'choose_route' || S.stage === 'death') return null;
    if (S.activeEvent) return null; // 先处理完本程际遇事件

    var before = STATE.snapshotResources(S);
    var logs = [];
    var econNotes = [];

    // 1. 执行本程所选行动
    var picks = S.picks || [];
    if (picks.length === 0) {
      logs.push('本程未作特别安排，顺其自然过活。');
    } else {
      picks.forEach(function (pid) {
        executeAction(S, pid, logs);
      });
    }

    // 2. 推进时间与年龄
    var yearsSpan = 1;
    if (S.stage === 'childhood') {
      if (S.age < 6) { yearsSpan = 6 - S.age; S.age = 6; }
      else if (S.age < 10) { yearsSpan = 10 - S.age; S.age = 10; }
      else if (S.age < 15) { yearsSpan = 15 - S.age; S.age = 15; }
      else { yearsSpan = 1; S.age = 16; S.stage = 'choose_route'; }
    } else if (S.stage === 'youth') {
      yearsSpan = 1;
      S.age += 1;
      if (S.age >= 24) S.stage = 'adult';
    } else if (S.stage === 'adult') {
      yearsSpan = 3;
      S.age += 3;
      if (S.age >= 55) S.stage = 'elder';
    } else if (S.stage === 'elder') {
      yearsSpan = 3;
      S.age += 3;
    }
    S.adYear += yearsSpan;
    S.turn += 1;
    S.climate = DATA.pickClimate(S.adYear, S.seed);

    // 3. L0 后台自动守恒家计结算
    settleBackgroundEconomy(S, yearsSpan, econNotes);
    syncCastAging(S, econNotes);

    // 4. 动态寿命微调（体魄高、修道深则长寿）
    if (S.stage === 'elder' && S.health >= 78 && S.deathAge < 74) {
      S.deathAge += 2;
    }

    STATE.recordLedger(S, '第' + (S.turn - 1) + '程结账（' + (S.age - yearsSpan) + '→' + S.age + '岁）', before, econNotes.join('；'));

    S.picks = [];
    S.apMax = computeApMax(S);

    // 5. 寿终判定
    if (S.stage !== 'childhood' && S.stage !== 'choose_route' && (S.age >= S.deathAge || S.health <= 0)) {
      finishDeath(S);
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

    S.turnSummary = {
      fromAge: S.age - yearsSpan,
      toAge: S.age,
      logs: logs,
      econNotes: econNotes,
      before: before,
      after: STATE.snapshotResources(S)
    };
    return S.turnSummary;
  }

  function startNextGeneration(S, opts) {
    opts = opts || {};
    var carry = STATE.buildHeirCarry(S, opts.childIndex || 0);
    var gender = opts.gender === '男' || opts.gender === '女' ? opts.gender : carry.gender;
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
    computeApMax: computeApMax,
    apReason: apReason,
    getMatchmakingCandidates: getMatchmakingCandidates,
    marryCandidate: marryCandidate,
    chooseRoute: chooseRoute,
    getTurnActions: getTurnActions,
    resolveActiveEvent: resolveActiveEvent,
    dismissEventResult: dismissEventResult,
    commitTurn: commitTurn,
    startNextGeneration: startNextGeneration
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_SIM = api;
})(typeof window !== 'undefined' ? window : globalThis);
