(function (root) {
  'use strict';

  // ═══════════════════════════════════════════════════════════════
  //  明·江南一生 —— 世事风波、年景气候、身边人簿、中年家计平衡与平生纪事
  //  设计原则：
  //    1. 绝不生成成功分、排名、道德分（红线）
  //    2. 所有资源变化严格守恒且非负，未取得项绝不伪装成现钱
  //    3. 使用独立确定性哈希随机源，绝不消耗主 Math.random()，零污染旧回放序列
  //    4. 史料不确定项以区间与明代江南情境呈现，不伪造精确史实
  // ═══════════════════════════════════════════════════════════════

  var YEAR_CLIMATES = [
    { id: 'bumper', name: '风调雨顺', tag: '丰年', badge: 'good', riceMod: 1, copperMod: 120, ricePrice: 520, bodyRisk: 0, note: '今岁雨顺风调，田禾丰稔，市面米价略平，卖粮难得高价，买米度日却松快些。' },
    { id: 'normal_a', name: '平年常岁', tag: '平年', badge: 'ok', riceMod: 0, copperMod: 0, ricePrice: 640, bodyRisk: 0, note: '今岁寻常光景，无大灾亦无大丰，全看一户人家的细算与勤谨。' },
    { id: 'normal_b', name: '夏微亢、秋尚稳', tag: '平年', badge: 'ok', riceMod: 0, copperMod: -20, ricePrice: 660, bodyRisk: 0, note: '伏夏稍旱而秋雨接上，田亩收成勉强打平，集市草鞋与水脚略贵。' },
    { id: 'flood', name: '太湖春涝', tag: '水灾', badge: 'bad', riceMod: -1, copperMod: -140, ricePrice: 880, bodyRisk: -2, note: '连旬阴雨、圩岸渗水，低田易涝。米价闻声抬高，无粮人家最为吃紧。' },
    { id: 'drought', name: '伏旱蝗声', tag: '旱歉', badge: 'bad', riceMod: -1, copperMod: -110, ricePrice: 920, bodyRisk: -1, note: '三伏少雨、河浜见底，水车日夜不歇；米价大涨，乡间借粮利息暗抬。' },
    { id: 'epidemic', name: '江南时疫', tag: '疫年', badge: 'bad', riceMod: 0, copperMod: -160, ricePrice: 760, bodyRisk: -5, note: '秋冬风寒与疟疾交作，药铺柴胡生姜翻倍，体弱者最怕硬扛。' },
    { id: 'wokou', name: '东南倭警', tag: '动荡', badge: 'thin', riceMod: 0, copperMod: -130, ricePrice: 820, bodyRisk: -1, note: '嘉靖中后期沿海烽烟传至江南，水路盘查渐严、商船缓行，军户与商路皆受波及。' },
    { id: 'levy', name: '里甲清丈折银', tag: '重役', badge: 'thin', riceMod: 0, copperMod: -150, ricePrice: 700, bodyRisk: 0, note: '县里催清黄册与折银摊派，现银紧俏、铜钱折算吃亏，懂账识字者更能避开糊涂摊派。' }
  ];

  var WIFE_PROFILES = [
    { surname: '沈氏', origin: '邻村自耕农家女', trait: '善纺织能贴家', copperBonus: 120, riceBonus: 0, bodyCost: 0, note: '沈氏勤于纺绩，冬春闲月能织出几匹土布贴补油盐。' },
    { surname: '周氏', origin: '镇边小户之女', trait: '精于算账持家', copperBonus: 90, riceBonus: 0, bodyCost: 0, note: '周氏理家精细，油盐锅火少有虚耗，最能帮你看住家中细账。' },
    { surname: '顾氏', origin: '圩田佃农之女', trait: '熟谙农事肯吃苦', copperBonus: 40, riceBonus: 1, bodyCost: 0, note: '顾氏自幼随家下田晒谷，农忙时能顶半个劳力，仓里少漏米。' },
    { surname: '陆氏', origin: '旧识小吏旁亲', trait: '略识文墨、身子偏弱', copperBonus: 60, riceBonus: 0, bodyCost: -90, note: '陆氏略通字墨、知晓人情体面，只是身子偏弱，入冬须常备药钱。' },
    { surname: '陈氏', origin: '市集杂货小贩女', trait: '晓市价善周旋', copperBonus: 140, riceBonus: 0, bodyCost: 0, note: '陈氏熟悉镇上市价与街坊口风，粜米买布总能少吃些生亏。' },
    { surname: '徐氏', origin: '乡间匠户之女', trait: '手巧缝补顾家', copperBonus: 80, riceBonus: 0, bodyCost: 0, note: '徐氏针线利落，全家衣履修补多出自她手，省下不少零碎现钱。' }
  ];

  var CHILD_NAMES_BOY = ['阿福', '阿寿', '承宗', '明远', '阿顺', '文安', '永年', '阿禄'];
  var CHILD_NAMES_GIRL = ['阿兰', '秀姑', '春梅', '阿莲', '桂英', '淑贞'];

  function hashNum(str) {
    var h = 2166136261 >>> 0;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return (h >>> 0) / 4294967296;
  }

  function pickByHash(arr, seedStr) {
    if (!arr || !arr.length) return null;
    var idx = Math.floor(hashNum(seedStr) * arr.length) % arr.length;
    return arr[idx];
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function spendCopperSafe(S, amount) {
    var need = Math.max(0, Math.floor(amount || 0));
    if ((S.铜钱 || 0) < need) return false;
    S.铜钱 -= need;
    return true;
  }

  function spendSilverSafe(S, amount) {
    var need = Math.max(0, Math.floor(amount || 0));
    if ((S.白银 || 0) < need) return false;
    S.白银 -= need;
    return true;
  }

  function spendRiceSafe(S, amount) {
    var need = Math.max(0, Math.floor(amount || 0));
    if ((S.存米 || 0) < need) return false;
    S.存米 -= need;
    return true;
  }

  function worldSeedOf(S, generation) {
    if (!S) return 'ming-1';
    if (!S._worldSeed) {
      S._worldSeed = 'g' + (generation || 1) + '-' + (S.父快照ID || 'civil') + '-' + (S.田亩 || 0) + '-' + (S.铜钱 || 0);
    }
    return S._worldSeed;
  }

  function eraYearNumber(S, generation) {
    // 第1代约从嘉靖三十年（1551）起算；第2代起若承接先父辞世年份，则按真实世系衔接（绝不时间倒退）
    var gen = Math.max(1, Number(generation || 1));
    var age = Math.max(1, Number((S && S.年龄) || 1));
    if (gen > 1 && S && Number(S._genBaseYear) > 1550) {
      return Number(S._genBaseYear) + Math.max(0, age - 1);
    }
    var base = 1551 + Math.max(0, gen - 1) * 28;
    return base + Math.max(0, age - 1);
  }

  function eraLabel(year) {
    if (year <= 1566) return '嘉靖' + Math.max(1, year - 1521) + '年（约）';
    if (year <= 1572) return '隆庆' + Math.max(1, year - 1566) + '年（约）';
    if (year <= 1620) return '万历' + Math.max(1, year - 1572) + '年（约）';
    if (year <= 1627) return '天启' + Math.max(1, year - 1620) + '年（约）';
    if (year <= 1644) return '崇祯' + Math.max(1, year - 1627) + '年（约）';
    return '明末清初' + Math.max(1, year - 1644) + '年（约）';
  }

  // ── 家境三档客观资源处境（不评分，只反映明代江南真实教育/医疗资源通道）──
  function householdWealthTier(S) {
    if (!S) return { id: 'modest', label: '温饱', score: 6, note: '寻常江南小户处境。' };
    var score = (Number(S.田亩) || 0) * 1.5
      + (Number(S.白银) || 0) * 1.0
      + (Number(S.铜钱) || 0) / 1000
      + (Number(S.存米) || 0) * 0.5
      - (Number(S.负债银) || 0) * 1.2;
    var rounded = Math.round(score * 10) / 10;
    if (score < 4.5 || (Number(S.负债银) || 0) >= 4) {
      return {
        id: 'tight',
        label: '窘迫',
        score: rounded,
        note: '家计吃紧，交村塾束脩负担极重；若家族关系稳（≥62）可入宗族义塾，否则宜走农闲认《日用杂字》或先贴补家用。'
      };
    }
    if (score >= 10.5) {
      return {
        id: 'ample',
        label: '宽裕',
        score: rounded,
        note: '家底渐厚，送私塾束脩与请医抓药更从容，7岁起便可早早启蒙并兼顾手艺。'
      };
    }
    return {
      id: 'modest',
      label: '温饱',
      score: rounded,
      note: '寻常小户光景：交束脩送私塾要权衡现钱与少一双童工劳力的机会成本。'
    };
  }

  // ── 识字三阶模型（0 未识字 / 1 实用杂字 / 2 蒙学开蒙）──
  function literacyTierInfo(S) {
    if (!S) return { level: 0, label: '未识字', desc: '尚未认字，看不懂契约账目' };
    var explicit = Number(S.识字层级);
    var level = 0;
    if (explicit >= 2) level = 2;
    else if (explicit === 1) level = 1;
    else if (S.识字) level = 2;
    if (level >= 2) {
      return {
        level: 2,
        label: '蒙学开蒙',
        desc: '已受《三百千》蒙学启蒙：幼年可代书挣润笔，16岁举业起步更顺，核账立契少吃亏'
      };
    }
    if (level === 1) {
      return {
        level: 1,
        label: '实用杂字',
        desc: '认得《日用杂字》与常见账目：够核工钱田契、可抄简单账单，但考科举仍须先补经书蒙学'
      };
    }
    var formal = Math.min(2, Math.max(0, Number(S.识字进度) || 0));
    var zazi = Math.min(3, Math.max(0, Number(S.杂字进度) || 0));
    return {
      level: 0,
      label: '未识字',
      desc: formal > 0
        ? ('蒙学进度 ' + formal + '/2（满2即蒙学开蒙）')
        : (zazi > 0 ? ('日用杂字 ' + zazi + '/3（满3成实用识字）') : '尚未认字：可交束脩入私塾、凭高家族进宗族义塾，或农闲免费慢认《日用杂字》')
    };
  }

  function getYearClimate(S, generation) {
    var seed = worldSeedOf(S, generation);
    var yr = eraYearNumber(S, generation);
    var r = hashNum(seed + '|climate|' + yr);
    var picked;
    // 概率偏向平年与丰年，约 38% 出现灾疫/倭警/重役等显著年份
    if (r < 0.22) picked = YEAR_CLIMATES[0];
    else if (r < 0.44) picked = YEAR_CLIMATES[1];
    else if (r < 0.60) picked = YEAR_CLIMATES[2];
    else if (r < 0.70) picked = YEAR_CLIMATES[3];
    else if (r < 0.79) picked = YEAR_CLIMATES[4];
    else if (r < 0.87) picked = YEAR_CLIMATES[5];
    else if (r < 0.94) picked = YEAR_CLIMATES[6];
    else picked = YEAR_CLIMATES[7];
    return {
      id: picked.id,
      name: picked.name,
      tag: picked.tag,
      badge: picked.badge,
      riceMod: picked.riceMod,
      copperMod: picked.copperMod,
      ricePrice: picked.ricePrice,
      bodyRisk: picked.bodyRisk,
      note: picked.note,
      year: yr,
      era: eraLabel(yr)
    };
  }

  // ── 身边人簿（家谱与故人） ─────────────────────────────────
  function ensureCast(S, generation) {
    if (!S) return null;
    var seed = worldSeedOf(S, generation);
    var isMil = S.户籍类型 === '军籍';
    var isArtisan = S.户籍类型 === '匠籍';
    var snapId = S.父快照ID || '';
    var gen = Math.max(1, Number(generation || 1));
    var isFemale = S.性别 === '女';
    var hasBrother = (gen <= 1) || (S.承继身份 !== '独子' && S.承继身份 !== '旁支继子');
    if (!S._cast) {
      var fatherRole = gen > 1 ? (S.承继身份 === '旁支继子' ? '嗣父（上一代）' : '先父（上一代）') : '父亲';
      var fatherDeadAtStart = gen > 1 && (Number(S.年龄 || 1) >= 16 || S._startMode === 'establishment');
      var fatherNote;
      if (gen > 1) {
        var prevRoute = S.父辈路线 && S.父辈路线 !== '未定' ? S.父辈路线 : '上一代家业';
        var prevId = S.先父身份 || '';
        var prevAge = Number(S.先父终年 || 0);
        fatherNote = '上一代走「' + prevRoute + '」'
          + (prevId ? ('（' + prevId + '）') : '')
          + (prevAge > 0 ? ('，享年' + prevAge + '岁') : '')
          + (fatherDeadAtStart ? '，身后已办讫丧葬，留下这笔家底与门路传予你。' : '，晚年仍悉心照看你幼年成长。');
      } else {
        fatherNote = isMil
          ? '卫所军户出身，常年为原籍军装盘缠与田面奔忙。'
          : isArtisan
            ? '市镇轮班篾木匠出身，守着两间作坊手艺养家，年年按例纳班匠折银。'
            : snapId === 'jiangnan_landowner_second_son'
              ? '守着十亩自耕水田的江南中产自耕户，年景好时仓里有余粮，却最怕里甲催税与族亲攀借。'
              : snapId === 'jiangnan_scholar_second_son'
                ? '早年考过童试的老童生，靠薄田与替乡邻教蒙童度日，书箱里还留着几部旧注疏。'
                : '老实佃农，守着祖上几亩薄田与佃约养活一家。';
      }
      var motherStatus = (gen > 1 && S.先母健在 === false) ? '早逝' : (gen > 1 && fatherDeadAtStart ? '寡居健在' : '健在');
      var motherNote = (gen > 1 && S.先母健在 === false)
        ? '先父未留正室或早年辞世，族中长辈替你料理了幼年与承祧之事。'
        : (gen > 1 && fatherDeadAtStart
          ? '先父辞世后强撑门户，操持灶下与纺绩（母纺私账独立自理），是你立身最牵挂的老亲。'
          : (isArtisan
            ? '操持灶下、纺绩（母纺私账独立自理）并帮手打理作坊杂务，是家中最常周旋柴米的人。'
            : '操持灶下与纺绩（母纺私账独立自理，不并入户主公账），是家中最常为口粮和衣药周旋的人。'));
      var brotherNote = isMil
        ? '按例先顶着原籍卫所名册的头一份担子。'
        : isArtisan
          ? '从小跟着父亲在作坊里刨木编篾，将来多半先接下铺头手艺。'
          : snapId === 'jiangnan_landowner_second_son'
            ? '长你几岁，平日随父管水田账目与里甲差票，析产时将与你均分这十亩家业。'
            : '长你几岁，待成家析产时将与你分算家业。';
      S._cast = {
        father: {
          role: fatherRole,
          status: fatherDeadAtStart ? '已辞世' : '健在',
          note: fatherNote
        },
        mother: {
          role: '母亲',
          status: motherStatus,
          spindleLedger: '独立纺绩私账自理（不并入户主公账）',
          note: motherNote
        },
        brother: hasBrother ? {
          role: '长兄',
          status: isArtisan ? '作坊帮工' : '同灶帮耕',
          relation: '尚睦',
          note: brotherNote
        } : null,
        wife: null,
        children: [],
        mentor: null,
        bonds: []
      };
    }
    var cast = S._cast;
    var age = Number(S.年龄 || 1);

    // 兼容旧档：若第2代为独子或旁支继子，清掉旧版遗留的虚构“长兄”
    if (gen > 1 && cast.brother && (
      S.承继身份 === '独子' || S.承继身份 === '旁支继子'
      || (S._carry && (S._carry.承继身份 === '独子' || S._carry.承继身份 === '旁支继子'))
      || (S.兄弟总数 !== undefined && Number(S.兄弟总数) <= 1)
      || /独子|旁支/.test(String(S.身份 || ''))
    )) {
      cast.brother = null;
    }

    // 兼容旧档：已婚却尚未初始化夫妻情分的存档，按60（相敬如宾）起步
    if (S.妻室 && !(Number(S.夫妻情分) > 0)) {
      S.夫妻情分 = 60;
    }

    // 第2代幼年走到16岁时，先父自然辞世传产；第1代按常规年龄流逝
    if (gen > 1 && age >= 16 && cast.father && cast.father.status !== '已辞世') {
      cast.father.status = '已辞世';
      cast.father.note = '已于你成丁立身前辞世入土，留下田产、账本与门路交到你手上。';
    }
    // 随年龄自然更新双亲与长兄处境（不凭空删改数值，只体现真实人生流逝）
    if (age >= 40 && cast.father && cast.father.status === '健在') {
      cast.father.status = '年迈体衰';
      cast.father.note = '年过六旬，已下不得重田，遇冬春最怕风寒。';
    }
    if (age >= 50 && cast.father && cast.father.status !== '已辞世') {
      cast.father.status = '已辞世';
      cast.father.note = '早年送终入土，坟前清明仍须一柱香纸。';
    }
    if (age >= 44 && cast.mother && (cast.mother.status === '健在' || cast.mother.status === '寡居健在')) {
      cast.mother.status = '两鬓斑白';
      cast.mother.note = '眼力渐弱，纺车转得慢了，仍时常挂念儿孙冷暖。';
    }
    if (age >= 53 && cast.mother && cast.mother.status !== '已辞世' && cast.mother.status !== '早逝') {
      cast.mother.status = '已辞世';
      cast.mother.note = '劳碌一生，临终前还念着家里存米够不够过冬。';
    }
    if (cast.brother && age >= 36 && cast.brother.status === '同灶帮耕') {
      cast.brother.status = S.合爨状态 === '合爨共居' ? '合爨同住' : '各立门户';
    }

    // 婚后生成有姓氏与特质的配偶（男线称妻室，女线称夫君）
    if (S.妻室 && !cast.wife) {
      var wp = pickByHash(WIFE_PROFILES, seed + '|wife|' + (S.路线 || ''));
      var spouseLabel = isFemale ? wp.surname.replace(/氏$/, '郎') : wp.surname;
      cast.wife = {
        surname: spouseLabel,
        origin: wp.origin,
        trait: wp.trait,
        copperBonus: wp.copperBonus,
        riceBonus: wp.riceBonus,
        bodyCost: wp.bodyCost,
        status: '同甘共苦',
        note: isFemale ? (spouseLabel + '（' + wp.origin + '）持家踏实，与你共担江南一家生计。') : wp.note
      };
      recordChronicle(S, '成家立室', (isFemale ? '与' : '迎娶') + wp.origin + spouseLabel + '（' + wp.trait + '）' + (isFemale ? '结为夫妻' : '') + '，从此另起锅火、共担家计。', generation);
    }

    // 同步子女名册
    var targetBoys = Math.max(0, Math.floor(S.子数 || 0));
    var targetGirls = Math.max(0, Math.floor(S.女数 || 0));
    var curBoys = cast.children.filter(function (c) { return c.sex === '男'; }).length;
    var curGirls = cast.children.filter(function (c) { return c.sex === '女'; }).length;
    while (curBoys < targetBoys) {
      var bName = CHILD_NAMES_BOY[(curBoys + Math.floor(hashNum(seed + '|b|' + curBoys) * CHILD_NAMES_BOY.length)) % CHILD_NAMES_BOY.length];
      cast.children.push({ sex: '男', name: bName, bornAge: S._justBornAge ? Number(S._justBornAge) : Math.max(20, age - 1), aspiration: '未定' });
      curBoys += 1;
    }
    while (curGirls < targetGirls) {
      var gName = CHILD_NAMES_GIRL[(curGirls + Math.floor(hashNum(seed + '|g|' + curGirls) * CHILD_NAMES_GIRL.length)) % CHILD_NAMES_GIRL.length];
      cast.children.push({ sex: '女', name: gName, bornAge: S._justBornAge ? Number(S._justBornAge) : Math.max(20, age - 1), aspiration: '持家' });
      curGirls += 1;
    }
    if (S._justBornAge) delete S._justBornAge;

    // 同步路线关键人物与第 6 位固定人物：同里同甲同龄参照「王小乙」（走与主角不同的平行人生）
    var route = String(S.路线 || '');
    if (!cast.mentor && route && route !== '未定') {
      if (route.indexOf('留乡佃田') >= 0) {
        cast.mentor = { name: '邻佃老吴', role: '乡里老邻', note: '耕了三十年圩田，水口田埂最熟，农忙时常互相换工。' };
      } else if (route.indexOf('受雇') >= 0) {
        cast.mentor = { name: '工头赵三', role: '镇上揽工头', note: '嘴快手辣但消息灵通，哪家地主缺短工、哪段河工结现都先经他手。' };
      } else if (route.indexOf('学徒') >= 0) {
        cast.mentor = { name: '周掌柜', role: '城中铺主', note: '规矩极严、算盘极精，最看重学徒手脚干不干净、记账错不错。' };
      } else if (route.indexOf('徽商') >= 0) {
        cast.mentor = { name: '徽州族叔', role: '商号领路人', note: '常年跑茶丝水路，口风紧、认现钱，肯带亲侄入行却绝不替人垫赔。' };
      } else if (route.indexOf('读书') >= 0) {
        cast.mentor = { name: '刘塾师', role: '乡馆先生', note: '考了一辈子童试的老秀才，讲章法极细，也最明白寒门供读的苦。' };
      } else if (route.indexOf('市镇创业') >= 0 || route.indexOf('织坊女东家') >= 0) {
        cast.mentor = { name: '沈掌柜', role: '苏州机户前辈', note: '在盛泽镇开了二十年丝坊机户，最懂织工工价、牙行风声与海外生丝行市。' };
      } else if (route.indexOf('方外修道') >= 0 || route.indexOf('女冠问道') >= 0) {
        cast.mentor = { name: '清虚道长', role: '茅山引路师', note: '通晓内外丹经与本草采药，常说“修道先修身与心，切莫急于求丹伤命”。' };
      } else if (route.indexOf('抗倭投军') >= 0 || route.indexOf('巾帼乡勇') >= 0) {
        cast.mentor = { name: '陈把总', role: '戚家军老教头', note: '随戚帅在台州破倭出身，治军极严，逢人便讲鸳鸯阵配合与临阵不怯。' };
      }
    }
    if (!cast.peer && age >= 16 && route && route !== '未定') {
      var peerPath = route.indexOf('留乡佃田') >= 0
        ? { track: '入城学徒·布铺伙计', note: '同里同甲同龄人，十六岁进城学布业，少种田却常年守柜看掌柜脸色。' }
        : (route.indexOf('读书') >= 0
          ? { track: '留乡佃田·精耕薄田', note: '同里同甲同龄人，十六岁没去考科举，留在圩里种田织布，屋里锅火倒比书房踏实。' }
          : (route.indexOf('徽商') >= 0
            ? { track: '乡馆蒙师·苦读童试', note: '同里同甲同龄人，留在乡下读《四书》教蒙童，清苦却不必常年漂泊水路。' }
            : { track: '随商走货·水路伙计', note: '同里同甲同龄人，跟着运河米茶船跑外埠，见识广但风浪大、回乡少。' }));
      cast.peer = {
        name: '王小乙',
        role: '同里同龄参照',
        track: peerPath.track,
        status: '初入行',
        trust: 60,
        note: peerPath.note
      };
    }
    if (cast.peer) {
      if (age >= 50 && cast.peer.status !== '两鬓苍白') {
        cast.peer.status = '两鬓苍白';
        cast.peer.note = '走完半生“' + cast.peer.track + '”，各有酸甜余数，偶在村口槐树下吃茶叙旧。';
      } else if (age >= 32 && cast.peer.status === '初入行') {
        cast.peer.status = '中年营生';
      }
    }

    return cast;
  }

  function recordChronicle(S, title, detail, generation) {
    if (!S) return;
    if (!Array.isArray(S._chronicle)) S._chronicle = [];
    var age = Math.max(1, Number(S.年龄 || 1));
    var yr = eraYearNumber(S, generation);
    var entry = {
      age: age,
      era: eraLabel(yr),
      title: String(title || '纪事'),
      detail: String(detail || '')
    };
    // 防止同岁同标题重复写入
    var dup = S._chronicle.some(function (item) {
      return item.age === entry.age && item.title === entry.title;
    });
    if (!dup) {
      S._chronicle.push(entry);
      if (S._chronicle.length > 48) S._chronicle = S._chronicle.slice(-48);
    }
  }

  function renderCastHTML(S, generation) {
    var cast = ensureCast(S, generation);
    if (!cast) return '';
    var rows = [];
    var isFemaleCast = S && S.性别 === '女';
    if (cast.father) rows.push('<li><b>' + esc(cast.father.role || '父亲') + '</b>（' + esc(cast.father.status) + '）：' + esc(cast.father.note) + '</li>');
    if (cast.mother) rows.push('<li><b>' + esc(cast.mother.role || '母亲') + '</b>（' + esc(cast.mother.status) + '）：' + esc(cast.mother.note) + '</li>');
    if (cast.brother) {
      rows.push('<li><b>' + esc(cast.brother.role || '长兄') + '</b>（' + esc(cast.brother.status) + '·' + esc(cast.brother.relation) + '）：' + esc(cast.brother.note) + '</li>');
    } else if (generation > 1 && S && (S.承继身份 === '独子' || S.承继身份 === '旁支继子')) {
      rows.push('<li><b>同辈手足</b>（无兄长分产）：' + (S.承继身份 === '独子' ? '独承这一房家业，无需与兄长析产。' : '以旁支承祧接手本房旧产，须与族中长老和睦往来。') + '</li>');
    }
    if (cast.wife) {
      var affVal = clamp(Math.round(Number(S && S.夫妻情分) || 60), 0, 100);
      var affWord = affVal >= 85 ? '琴瑟和鸣' : (affVal >= 72 ? '举案齐眉' : (affVal >= 55 ? '相敬如宾' : '略生罅隙'));
      rows.push('<li><b>' + (isFemaleCast ? '夫君' : '妻室') + ' · ' + esc(cast.wife.surname) + '</b>（' + esc(cast.wife.trait) + ' · 情分 ' + affVal + '/100 ' + affWord + '）：' + esc(cast.wife.note) + '</li>');
    }
    if (cast.children.length) {
      var kids = cast.children.map(function (c) {
        return c.name + '（' + c.sex + (c.aspiration && c.aspiration !== '未定' ? '·' + c.aspiration : '') + '）';
      }).join('、');
      rows.push('<li><b>膝下儿女</b>：' + esc(kids) + '</li>');
    }
    if (cast.mentor) {
      rows.push('<li><b>' + esc(cast.mentor.role) + ' · ' + esc(cast.mentor.name) + '</b>：' + esc(cast.mentor.note) + '</li>');
    }
    if (cast.peer) {
      rows.push('<li><b>' + esc(cast.peer.role) + ' · ' + esc(cast.peer.name) + '</b>（' + esc(cast.peer.track) + ' · ' + esc(cast.peer.status) + '）：' + esc(cast.peer.note) + '</li>');
    }
    if (cast.bonds.length) {
      rows.push('<li><b>人情往来记</b>：' + esc(cast.bonds.slice(-4).join('；')) + '</li>');
    }
    return '<details class="dossier cast-dossier"><summary>家中与故人（' + (cast.wife ? '已成家' : '原籍人家') + (cast.children.length ? ' · 儿女' + cast.children.length + '人' : '') + '）</summary>' +
      '<div class="dossier-body"><ul class="cast-list">' + rows.join('') + '</ul></div></details>';
  }

  function renderClimateBannerHTML(S, generation) {
    var c = getYearClimate(S, generation);
    return '<div class="climate-strip climate-' + esc(c.badge) + '">' +
      '<span class="climate-era">' + esc(c.era) + '</span>' +
      '<strong class="climate-name">' + esc(c.tag) + ' · ' + esc(c.name) + '</strong>' +
      '<span class="climate-note">' + esc(c.note) + '</span>' +
      '</div>';
  }

  // ── 幼年各阶段差异化时代叙事（消除 11 轮重复同一句话） ─────────
  function childhoodRichNarrative(S, childStage, childRound, isLast, generation, carryOver, inheritedCarryNoteFn) {
    var isMil = S.户籍类型 === '军籍';
    var isArtisan = S.户籍类型 === '匠籍';
    var snapId = S.父快照ID || '';
    var cast = ensureCast(S, generation);
    var climate = getYearClimate(S, generation);
    if (childStage === 0 && childRound === 0) {
      if (isMil) {
        return '这段人生从出生开始：你降生在江南一户<span class="em">世袭军户</span>人家，<span class="em">排行次子</span>。家里名下薄田 ' + S.田亩 + ' 亩、存米 ' + S.存米 + ' 石，却还要年年筹措原籍卫所的军装与盘缠。' +
          (generation > 1 && carryOver ? ('这一手承自上一代结清后的家底：' + inheritedCarryNoteFn(carryOver)) : '') +
          '往后十几年，你在灶火、田埂与兵册风声里一点点长大。';
      }
      if (isArtisan) {
        return '这段人生从出生开始：你降生在江南市镇一户<span class="em">世袭匠籍手艺人家</span>，<span class="em">排行次子</span>。屋后只有 ' + S.田亩 + ' 亩菜地薄田，全家靠作坊篾木泥水手艺吃饭，按嘉靖四十一年定例还得年年缴纳班匠折银。' +
          (generation > 1 && carryOver ? ('这一手承自上一代结清后的家底：' + inheritedCarryNoteFn(carryOver)) : '') +
          '从小听着刨花声与算盘声长大，手艺底子就在耳濡目染里落了根。';
      }
      if (snapId === 'jiangnan_landowner_second_son' && generation <= 1) {
        return '这段人生从出生开始：你降生在江南一户<span class="em">殷实自耕户</span>人家，<span class="em">排行次子</span>。家里自有水田 ' + S.田亩 + ' 亩、白银 ' + S.白银 + ' 两、存米 ' + S.存米 + ' 石，在乡里算宽裕中产，七岁便可从容入私塾；只是田多役重，里甲催粮折银与族亲借贷也同样盯着这扇大门。';
      }
      if (snapId === 'jiangnan_scholar_second_son' && generation <= 1) {
        return '这段人生从出生开始：你降生在江南一户<span class="em">寒门书香人家</span>，<span class="em">排行次子</span>。家中仅有薄田 ' + S.田亩 + ' 亩、背着 ' + (S.负债银 || 0) + ' 两旧债，却藏着祖父留下的旧书箱，族中尚存几分体面。从小听着爹娘念诵《三百千》长大，既比旁家早摸书卷，也最懂“耕读难全”的紧巴滋味。';
      }
      return '这段人生从出生开始：你降生在江南一户民籍佃农家，<span class="em">排行次子</span>。这户有薄田 ' + S.田亩 + ' 亩、存米 ' + S.存米 + ' 石。' +
        (generation > 1 && carryOver ? ('这一手不是凭空重置，而是沿上一手结清后的家底接着长：' + inheritedCarryNoteFn(carryOver)) : '') +
        '往后十几年，你一天天长大，家里也一年年在耕、在缴租、在吃饭——你的每一样活计，都掺进这本家计账里。';
    }
    var scenes = {
      0: [
        '灶下柴烟袅袅，屋梁上挂着几串干菜。两三岁的孩子最怕秋冬一阵风寒，母亲背着你下地还是停工精养，都在抢同一份力气。'
      ],
      1: [
        '七岁上，村口槐树下常听见乡馆里拖长腔的诵书声，圩岸边则是放牛娃甩鞭的脆响。' + climate.era + '正值' + climate.name + '，家里每一文铜钱都要掰开算。',
        '清明前后，邻村迎社神敲起锣鼓，货郎担子叮当响过田埂。你开始明白家里米缸浅深，也开始琢磨自己将来靠什么吃饭。',
        '蒙童这几年过得飞快，长兄已能扛起整担稻谷，你手里这点气力，是拿去认几个字，还是先帮衬家务？'
      ],
      2: [
        '十一岁半大不小，已经能顶半个劳力。' + (isMil ? '前日里卫所又来催过一回帮贴银，父亲眉头拧成了疙瘩。' : '秋收前地主家的管事刚来量过田头，父亲在灯下拨算盘算了半宿。'),
        '夏夜在晒谷场摇蒲扇听村里老人讲城中铺面、徽州商船与县学秀才，几条截然不同的活路第一次在你心里显出轮廓。',
        '半大年纪正是打底子的关键时候：识字、手艺、农事都得趁早磨，否则到了十六成丁，手里什么筹码也没有。'
      ],
      3: [
        '十五岁将成丁，明年黄册造报就要把你正式记作一丁。' + climate.name + '里，屋里屋外都在悄悄议论你明年的去向。',
        '父亲这几年腰背明显驼了些，母亲灯下给你纳新草鞋。你心里清楚，留乡守田、外出卖工、入城学徒、跟叔跑商还是读书应举，转眼就要拍板。',
        '将成丁的最后一轮：再攒一点力气、把识字或手艺补齐一格，十六岁推开门的那一刻，脚下才不至于发虚。'
      ]
    };
    var list = scenes[childStage] || scenes[1];
    var text = list[childRound % list.length];
    if (isLast && childStage > 0) {
      text += ' 这一段眼看就要收尾，段末将一并结算这几年的全家口粮与家计。';
    }
    return text;
  }

  // ── 26+ 个江南世事风波事件库 ─────────────────────────────────
  function buildWorldEventPool(S, phase, generation) {
    var route = String(S.路线 || '');
    var isMil = S.户籍类型 === '军籍';
    var cast = ensureCast(S, generation);
    var climate = getYearClimate(S, generation);
    var pool = [];

    // ─── 1. 幼年风波（按年龄区分：7岁蒙童只做孩童力所能及的小事，11岁半大才跑腿见世面）───
    if (phase === 'childhood') {
      var curAge = Number(S.年龄 || 7);
      if (curAge <= 8) {
        pool.push({
          id: 'evt_child_borrow_rice',
          tag: '邻里急难',
          title: '荒春邻家登门借米',
          scene: '青黄不接的四月天，隔墙吴大婶红着眼眶拎着空布袋登门找爹娘借米，大人们在堂屋压低嗓音发愁。吴家五岁小娃跟着站在门边直吞口水。你才七岁，当不了大人的家，但眼前你能做点自己的事。',
          choices: [
            {
              label: '把自己省下的半块窝头悄悄塞给吴家小娃',
              cost: '体魄-1（自己略饿）',
              effect: '家里关系+4，种下乡里发小厚谊（晚年将有回响）',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) - 1, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                st._helpedNeighborRice = true;
                if (st._cast) st._cast.bonds.push('七岁荒春把半块窝头分给吴家小娃，结下发小厚谊');
                recordChronicle(st, '荒春分食', '七岁荒春时把自己的半块杂粮窝头塞给邻家小娃，种下乡里厚谊。', generation);
                log.push(['吴家小娃捧着窝头眼眶红了，吴大婶出门时摸了摸你的头：体魄-1、家里关系+4。这份情分记在了乡邻心里。', 'good']);
              }
            },
            {
              label: '挎起小竹篮去河滩多挖两筐野菜贴补家锅',
              cost: '体魄-2',
              effect: '家务历练+1、家里关系+2（替娘省些米粮）',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) - 2, 0, 100);
                st.家务历练 = (st.家务历练 || 0) + 1;
                st.家族 = clamp((st.家族 || 0) + 2, 0, 100);
                log.push(['你绕着河浜挖了满满两篮荠菜马兰头背回家，母亲笑着蒸进杂粮饭里：家务历练+1、家里关系+2、体魄-2。', 'good']);
              }
            },
            {
              label: '蹲在门槛边安静听爹娘算这本荒年细账',
              cost: '无支出',
              effect: '农事历练+1，早早懂了米缸浅深',
              can: function () { return true; },
              run: function (st, log) {
                st.农事历练 = (st.农事历练 || 0) + 1;
                log.push(['你听见父亲一笔笔算着口粮、租谷与借欠，头一回真懂了过日子的难处：农事历练+1。', 'good']);
              }
            }
          ]
        });

        pool.push({
          id: 'evt_child_village_opera',
          tag: '村社见闻',
          title: '村口迎社戏与乡馆书声',
          scene: '清明前后村里迎社神唱戏，锣鼓喧天。戏台西边是乡馆老先生带着蒙童拍桌背《三字经》，东边是货郎担子围满孩子。爹娘下地前叮嘱你别乱跑，这一晌你打算去哪边？',
          choices: [
            {
              label: '趴在乡馆窗台外悄悄跟着念半晌书',
              cost: '无支出',
              effect: '识字进度+1（不用花束脩蹭学一课）',
              can: function () { return true; },
              run: function (st, log) {
                st.识字进度 = Math.min(4, (st.识字进度 || 0) + 1);
                if (st.识字进度 >= 2) { st.识字 = true; st.识字层级 = 2; }
                recordChronicle(st, '窗外蹭读', '七岁清明趁村里唱社戏，独自蹲在乡馆窗外跟着念了半晌蒙书。', generation);
                log.push(['老先生瞥见窗外专心跟读的你，非但没赶，还故意放慢了领读声：识字进度+1' + ((st.识字层级 || 0) >= 2 ? '（已达蒙学开蒙！）' : '') + '。', 'good']);
              }
            },
            {
              label: '趁戏散场去帮着捡碎柴和零散铜钱',
              cost: '体魄-1',
              effect: '铜钱+25、家务历练+1',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) - 1, 0, 100);
                st.铜钱 = (st.铜钱 || 0) + 25;
                st.家务历练 = (st.家务历练 || 0) + 1;
                log.push(['散场后你拾了一大捆松柴还捡到几枚看客落下的散钱交给母亲：铜钱+25、家务历练+1、体魄-1。', 'good']);
              }
            },
            {
              label: '回院里帮着照看年幼弟妹和鸡棚',
              cost: '无支出',
              effect: '家里关系+3、体魄+2',
              can: function () { return true; },
              run: function (st, log) {
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
                log.push(['你没贪看热闹，踏实看好了屋院和弟妹，母亲收工回来直夸懂事：家里关系+3、体魄+2。', 'good']);
              }
            }
          ]
        });
      } else {
        pool.push({
          id: 'evt_child_county_fair',
          tag: '少年见世面',
          title: '随父进县城交租赶集',
          scene: '立冬前，父亲推着独轮车送租粮进县城，带着十一岁的你帮推车、见世面。城门口东街是县学书摊，西街是木匠篾铺与米行牙店。父亲趁过秤的空档塞给你三十文零用，准你在附近转转。',
          choices: [
            {
              label: '在县学外旧书摊花三十文淘半本残字帖',
              cost: '铜钱-30',
              effect: '识字进度+1，拓宽读书见识',
              can: function (st) { return (st.铜钱 || 0) >= 30; },
              why: '铜钱不足30文',
              run: function (st, log) {
                spendCopperSafe(st, 30);
                st.识字进度 = Math.min(4, (st.识字进度 || 0) + 1);
                if (st.识字进度 >= 2) { st.识字 = true; st.识字层级 = 2; }
                recordChronicle(st, '县城购帖', '十一岁随父入城交租，花三十文在旧书摊淘得半本残字帖。', generation);
                log.push(['你在旧书摊花三十文淘得半本字帖，蹲在县学墙根听了一下午读书声：铜钱-30、识字进度+1' + ((st.识字层级 || 0) >= 2 ? '（已达蒙学开蒙！）' : '') + '。', 'good']);
              }
            },
            {
              label: '钻进西街篾木作坊帮师傅递料偷师',
              cost: '体魄-2',
              effect: '手艺进度+1，得零赏铜钱+25',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) - 2, 0, 100);
                st.铜钱 = (st.铜钱 || 0) + 25;
                st.技艺进度 = Math.min(4, (st.技艺进度 || 0) + 1);
                if (st.技艺 === '无' && st.技艺进度 >= 2) st.技艺 = '手艺';
                recordChronicle(st, '作坊偷师', '十一岁在城中木作坊帮着拉锯递料，得了师傅指点与二十五文零赏。', generation);
                log.push(['你在作坊里手脚麻利，师傅顺手教了你几下卯榫窍门还给了赏钱：手艺进度+1、铜钱+25、体魄-2。', 'good']);
              }
            },
            {
              label: '守在米行替父亲盯紧牙人的斗秤',
              cost: '无支出',
              effect: '少吃秤亏守住铜钱+50、农事历练+1',
              can: function () { return true; },
              run: function (st, log) {
                st.铜钱 = (st.铜钱 || 0) + 50;
                st.农事历练 = (st.农事历练 || 0) + 1;
                log.push(['你眼尖瞧出牙人用大斗量粮，当场喊住父亲重秤，替家里守住五十文实惠：铜钱+50、农事历练+1。', 'good']);
              }
            }
          ]
        });

        if (isMil) {
          pool.push({
            id: 'evt_child_military_levy',
            tag: '军户家事',
            title: '卫所差人上门催盘缠',
            scene: '秋深风凉，原籍卫所派来的老兵卒敲开柴门催缴今年军装帮贴银。爹娘在屋里急得团团转，你虽只有十一岁当不了家，但已经能替大人们跑腿分忧。',
            choices: [
              {
                label: '替父亲连夜跑腿去族长家递口信求通融缓缴',
                cost: '体魄-3',
                effect: '家里关系+4，替爹娘解了一层燃眉之急',
                can: function () { return true; },
                run: function (st, log) {
                  st.体魄 = clamp((st.体魄 || 0) - 3, 0, 100);
                  st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                  recordChronicle(st, '夜跑求缓军差', '十一岁时卫所差人上门催贴银，连夜替父亲跑腿请族长出面说情。', generation);
                  log.push(['你顶着秋风跑了五里夜路请来族长说和，差人答应宽限到冬后：体魄-3、家里关系+4。', 'good']);
                }
              },
              {
                label: '帮母亲劈柴照炉、多赶两夜纺线挣贴补',
                cost: '体魄-2',
                effect: '家务历练+1、替家里多攒铜钱+40',
                can: function () { return true; },
                run: function (st, log) {
                  st.体魄 = clamp((st.体魄 || 0) - 2, 0, 100);
                  st.家务历练 = (st.家务历练 || 0) + 1;
                  st.铜钱 = (st.铜钱 || 0) + 40;
                  log.push(['你陪着母亲赶织出两匹土布卖给货郎，替家里添了四十文急用钱：铜钱+40、家务历练+1、体魄-2。', 'good']);
                }
              }
            ]
          });
        }
      }
    }

    // ─── 2. 留乡佃田（farm）专属风波 ───
    if (phase === 'farm') {
      pool.push({
        id: 'evt_farm_water_dispute',
        tag: '圩田争水',
        title: '伏旱水车抢水风波',
        scene: '连晴十余日，河浜水位骤降，上游两户佃农把水口堵死先灌自家高田，你家那几亩秧苗已经卷叶。邻佃老吴喊你抄起铁锹去理论，可对面人多势众。',
        choices: [
          {
            label: '花铜钱请里老吃茶公断分时放水',
            cost: '铜钱-90',
            effect: '田禾转稳、农事历练+1、家族+3',
            can: function (st) { return (st.铜钱 || 0) >= 90; },
            why: '铜钱不足90文',
            run: function (st, log) {
              spendCopperSafe(st, 90);
              st.农事历练 = (st.农事历练 || 0) + 1;
              st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
              if (st.成长 != null) st.成长 = Math.min(10, (st.成长 || 0) + 2);
              recordChronicle(st, '里老分水', '伏旱争水时请里老说和，立下昼夜轮灌规矩，保住几亩禾苗。', generation);
              log.push(['里老出面定下白天灌高田、夜里放低田的规矩，既没结死仇又保住了秧苗：铜钱-90、家族+3、农事历练+1。', 'good']);
            }
          },
          {
            label: '忍让半日，连夜踏水车另引远浜水',
            cost: '体魄-7',
            effect: '保住田禾、省下现钱、农事历练+2',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 7, 0, 100);
              st.农事历练 = (st.农事历练 || 0) + 2;
              if (st.成长 != null) st.成长 = Math.min(10, (st.成长 || 0) + 1);
              log.push(['你和长兄轮流踩了一整夜龙骨水车，小腿浮肿却总算灌透了田：体魄-7、农事历练+2。', 'good']);
            }
          },
          {
            label: '据理硬顶，带人扒开上游土堰',
            cost: '体魄-4·家族-4',
            effect: '当场抢到急水（存米+1），但结下邻怨',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 4, 0, 100);
              st.家族 = clamp((st.家族 || 0) - 4, 0, 100);
              st.存米 = (st.存米 || 0) + 1;
              if (st._cast) st._cast.bonds.push('曾因抢水与上游佃户闹过一场官司口角');
              recordChronicle(st, '强扒水堰', '旱天抢水与上游佃户动了推搡，虽抢回一季收成却结下邻怨。', generation);
              log.push(['推搡间挨了两下竹杠，但上游水哗啦冲进了你家田沟：保住收成存米+1，代价是体魄-4、家族-4。', 'bad']);
            }
          }
        ]
      });

      pool.push({
        id: 'evt_farm_rain_harvest',
        tag: '天时抢收',
        title: '秋收突逢连阴雨风声',
        scene: '稻穗刚黄透，天边却压来大片黑云，老农都说三日内必有秋台暴雨。若不抢割，稻谷倒伏发芽就要烂在田里；可村里短工此刻漫天要价。',
        choices: [
          {
            label: '高价雇两名短工连夜抢收',
            cost: '铜钱-160',
            effect: '颗粒归仓：存米+2',
            can: function (st) { return (st.铜钱 || 0) >= 160; },
            why: '铜钱不足160文',
            run: function (st, log) {
              spendCopperSafe(st, 160);
              st.存米 = (st.存米 || 0) + 2;
              log.push(['雨点落下前抢回大半干谷，虽破了财却保住过冬口粮：铜钱-160、存米+2。', 'good']);
            }
          },
          {
            label: '全家披蓑衣冒雨死抢',
            cost: '体魄-8',
            effect: '保住存米+1，省下雇工钱',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 8, 0, 100);
              st.存米 = (st.存米 || 0) + 1;
              log.push(['在冷雨里泡了两天，染了一身寒气，总算抢回来一石谷子：体魄-8、存米+1。', 'good']);
            }
          },
          {
            label: '先收高田好谷，低田听天由命',
            cost: '无直接支出',
            effect: '保住体魄与现钱，少收些谷',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
              log.push(['你没拿身子去拼冷雨，保住了高田正谷，低田烂了几分：体魄+2，心里却难免惋惜。', 'bad']);
            }
          }
        ]
      });
    }

    // ─── 3. 卖工路（wage）专属风波 ───
    if (phase === 'wage') {
      pool.push({
        id: 'evt_wage_river_work',
        tag: '险工重赏',
        title: '运河决口急募抢险夫',
        scene: '县衙与大户急募壮丁抢筑圩堤，开出的工钱比平时高出一倍有余，当天现结铜钱。只是秋水冰冷刺骨，工头赵三私下提醒：干这活容易落下一身湿寒病根。',
        choices: [
          {
            label: '咬牙接下三日险工',
            cost: '体魄-10',
            effect: '现结重赏铜钱+360、雇工历练+2',
            can: function (st) { return (st.体魄 || 0) >= 25; },
            why: '体魄太弱，扛不住险工',
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 10, 0, 100);
              st.铜钱 = (st.铜钱 || 0) + 360;
              st.雇工历练 = (st.雇工历练 || 0) + 2;
              recordChronicle(st, '运河抢堤', '秋水冰寒时接下运河抢险重活，拿命搏回三百六十文现钱。', generation);
              log.push(['在泥水里扛了三天土袋，拿到沉甸甸的铜钱时双腿直抖：铜钱+360、雇工历练+2、体魄-10。', 'good']);
            }
          },
          {
            label: '只接岸上挑土运草的轻活',
            cost: '体魄-4',
            effect: '稳挣铜钱+160、雇工历练+1',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 4, 0, 100);
              st.铜钱 = (st.铜钱 || 0) + 160;
              st.雇工历练 = (st.雇工历练 || 0) + 1;
              log.push(['你不下冷河，只在岸上帮着转运草袋，钱少些却没伤了筋骨：铜钱+160、雇工历练+1、体魄-4。', 'good']);
            }
          },
          {
            label: '婉拒险工，留神照看工棚老乡',
            cost: '无支出',
            effect: '体魄+3、家族+2',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) + 3, 0, 100);
              st.家族 = clamp((st.家族 || 0) + 2, 0, 100);
              log.push(['钱再厚也得有命花，你趁这几日歇了歇脚，还帮病倒的同乡熬了药：体魄+3、家族+2。', 'good']);
            }
          }
        ]
      });

      pool.push({
        id: 'evt_wage_unpaid_boss',
        tag: '欠工风波',
        title: '东家借口货烂克扣工钱',
        scene: '忙活半月收工结账，镇上东家却挑刺说两袋豆子受潮，硬要扣掉你二百文工钱。同工几个汉子都在看着你怎么办。',
        choices: [
          {
            label: '拉同工一起据理力争、扬言告到里长处',
            cost: '体魄-3',
            effect: '讨回被扣工钱铜钱+220，但今后难再进这家做活',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 3, 0, 100);
              st.铜钱 = (st.铜钱 || 0) + 220;
              if (st._cast) st._cast.bonds.push('曾替同工讨回克扣工钱，在工棚颇有义气名声');
              recordChronicle(st, '工棚讨薪', '东家借故扣钱，联合同工理论讨回二百二十文血汗钱。', generation);
              log.push(['东家怕闹大坏了名声，黑着脸扔出工钱：铜钱+220、体魄-3。同工们私下都竖起大拇指。', 'good']);
            }
          },
          {
            label: '凭识字/算账当场对清交接数目',
            cost: '无支出',
            effect: '有理有据拿回铜钱+240、家族+3',
            can: function (st) { return !!st.识字 || (st.识字进度 || 0) >= 1; },
            why: '尚未识字，难以当场对账',
            run: function (st, log) {
              st.铜钱 = (st.铜钱 || 0) + 240;
              st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
              log.push(['你把入库日辰和袋数一条条报得丝毫不差，账房先生自知理亏，足额结清还多敬了一杯茶：铜钱+240、家族+3。', 'good']);
            }
          },
          {
            label: '忍气折半拿钱，保住下季活路',
            cost: '家族-2',
            effect: '拿到铜钱+100，少生是非',
            can: function () { return true; },
            run: function (st, log) {
              st.铜钱 = (st.铜钱 || 0) + 100;
              st.家族 = clamp((st.家族 || 0) - 2, 0, 100);
              log.push(['你咽下这口气，只拿到一百文散钱：铜钱+100、家族-2。穷汉出门卖力，有时最难吞的不是苦，是委屈。', 'bad']);
            }
          }
        ]
      });
    }

    // ─── 4. 学徒路（apprentice）专属风波 ───
    if (phase === 'apprentice') {
      pool.push({
        id: 'evt_appr_ledger_gap',
        tag: '柜边风波',
        title: '盘点发现大师兄账上少三百文',
        scene: '月底关门对流水，你核到一笔布匹零卖账，分明少入柜三百文——经手的是平日里最照顾你的大师兄。明天一早周掌柜就要亲自查总簿。',
        choices: [
          {
            label: '私下提醒大师兄连夜补平，不声张',
            cost: '铜钱-100（替他垫一小半）',
            effect: '铺中人情极稳：学徒历练+1、家族+4',
            can: function (st) { return (st.铜钱 || 0) >= 100; },
            why: '手头铜钱不足100文',
            run: function (st, log) {
              spendCopperSafe(st, 100);
              st.学徒历练 = (st.学徒历练 || 0) + 1;
              st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
              if (st._cast) st._cast.bonds.push('曾在铺中帮大师兄掩平一笔错账，结下深情');
              recordChronicle(st, '柜边圆场', '夜里查出同门错账，帮垫百文连夜补平，既全铺规又全情面。', generation);
              log.push(['大师兄满头大汗凑齐余数补进柜里，从此把最难学的进货诀窍私下教了你：铜钱-100、学徒历练+1、家族+4。', 'good']);
            }
          },
          {
            label: '据实禀报周掌柜',
            cost: '无支出',
            effect: '得掌柜器重：授艺度+1、铜钱+120，同门疏远（家族-2）',
            can: function () { return true; },
            run: function (st, log) {
              st.学徒授艺度 = (st.学徒授艺度 || 0) + 1;
              st.铜钱 = (st.铜钱 || 0) + 120;
              st.家族 = clamp((st.家族 || 0) - 2, 0, 100);
              recordChronicle(st, '直禀错账', '月底核账发现亏空直禀周掌柜，获赏器重，同门却自此生分。', generation);
              log.push(['周掌柜大怒罚了大师兄，转头赏了你一百二十文并准你旁听总账：授艺度+1、铜钱+120、家族-2。', 'good']);
            }
          },
          {
            label: '装作未曾看见，只管好自己手头活',
            cost: '无支出',
            effect: '不损钱财，但错失表现机会',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
              log.push(['你合上账本假装没看见，次日掌柜发了一通无名火，大家都战战兢兢：体魄+2，未得额外照拂。', 'bad']);
            }
          }
        ]
      });

      pool.push({
        id: 'evt_appr_poach',
        tag: '城中门路',
        title: '西街新开字号暗中挖角',
        scene: '西街新开一家绸布铺，掌柜看中你手脚麻利、会算账，私下递话：只要你现在过去当二伙计，立刻月给工钱三百文，不必再熬学徒苦役。但你的投师字据还未满期。',
        choices: [
          {
            label: '守住投师字据，谢绝挖角',
            cost: '放弃眼前快钱',
            effect: '周掌柜闻知后大为宽慰：授艺度+1、家族+5、铜钱+80',
            can: function () { return true; },
            run: function (st, log) {
              st.学徒授艺度 = (st.学徒授艺度 || 0) + 1;
              st.家族 = clamp((st.家族 || 0) + 5, 0, 100);
              st.铜钱 = (st.铜钱 || 0) + 80;
              recordChronicle(st, '守约拒聘', '未满师时遭他铺高薪挖角，念及保人与字据婉拒，赢得城中好口碑。', generation);
              log.push(['周掌柜听说后没多夸，只在年节多塞了你八十文赏钱，放手让你学进货看样：授艺度+1、家族+5、铜钱+80。', 'good']);
            }
          },
          {
            label: '暗中帮西街铺子夜间抄账赚外快',
            cost: '体魄-6',
            effect: '得现钱铜钱+280，有损两头信誉风险',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 6, 0, 100);
              st.铜钱 = (st.铜钱 || 0) + 280;
              st.家族 = clamp((st.家族 || 0) - 3, 0, 100);
              log.push(['你每晚吹灯后溜去帮人清了半月旧账，揣回二百八十文，人却熬瘦了一圈：铜钱+280、体魄-6、家族-3。', 'good']);
            }
          }
        ]
      });
    }

    // ─── 5. 商路（merchant）专属风波 ───
    if (phase === 'merchant') {
      pool.push({
        id: 'evt_merch_wokou_cargo',
        tag: '行市剧震',
        title: '东南倭警传闻，丝茶暴跌',
        scene: '运河码头突传沿海倭警、松江水路戒严，几家客商急着脱手一批上好湖丝与春茶，价钱压到了平时七成。族叔看着账本沉吟：这是险中求利，还是烂在手里的坑？',
        choices: [
          {
            label: '动用现银趁低吃进一批丝茶',
            cost: '白银-1',
            effect: '若水路重通记入未回款银+2（未取得）与商信誉+1；若阻运则压本',
            can: function (st) { return (st.白银 || 0) >= 1; },
            why: '手头现银不足1两',
            run: function (st, log) {
              spendSilverSafe(st, 1);
              st.未回款银 = (st.未回款银 || 0) + 2;
              st.商信誉 = (st.商信誉 || 0) + 1;
              st.商历练 = (st.商历练 || 0) + 2;
              recordChronicle(st, '倭警抄底', '东南风声鹤唳时逆势吃进一船湖丝，押上现银博来日通路。', generation);
              log.push(['你咬牙垫出一两现银吃进这批压仓货：白银-1、未回款银+2（货未出手前仍算未取得）、商信誉+1。', 'good']);
            }
          },
          {
            label: '帮客商牵线转卖内河米行，只收稳妥牙佣',
            cost: '体魄-3',
            effect: '不冒压本风险：铜钱+240、商历练+1',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 3, 0, 100);
              st.铜钱 = (st.铜钱 || 0) + 240;
              st.商历练 = (st.商历练 || 0) + 1;
              log.push(['你不赌大行市，只跑腿替两边撮合成交，稳稳落袋二百四十文牙佣：铜钱+240、商历练+1、体魄-3。', 'good']);
            }
          },
          {
            label: '收拢现钱按兵不动，先守住本钱',
            cost: '无支出',
            effect: '保本安身：体魄+2、商信誉+1',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
              st.商信誉 = (st.商信誉 || 0) + 1;
              log.push(['族叔点头道：“做生意先学不亏，再学赚。”你按兵不动，保住了全副身家：体魄+2、商信誉+1。', 'good']);
            }
          }
        ]
      });

      pool.push({
        id: 'evt_merch_old_client',
        tag: '商道赊欠',
        title: '老主顾遇灾求赊一笔货',
        scene: '往年常来进货的苏州布商遭了回禄火灾，登门恳请先赊价值一两银的货周转，立契明秋连本带利还清。拒绝最稳，却可能断了一条熟客路；答应则全看对方人品与天时。',
        choices: [
          {
            label: '立契赊给他，留下一份重义口碑',
            cost: '白银-1（转为未回款银+1）',
            effect: '商信誉+2、家族+4（日后或有重报）',
            can: function (st) { return (st.白银 || 0) >= 1; },
            why: '现银不足1两',
            run: function (st, log) {
              spendSilverSafe(st, 1);
              st.未回款银 = (st.未回款银 || 0) + 1;
              st.商信誉 = (st.商信誉 || 0) + 2;
              st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
              st._helpedMerchantClient = true;
              if (st._cast) st._cast.bonds.push('曾雪中送炭赊货给遭火的苏州布商');
              recordChronicle(st, '雪中赊货', '老主顾遭灾求周转，立契赊出一两银货物，博得商界“厚道”二字。', generation);
              log.push(['你按规矩立了借据赊货给他：白银-1、未回款银+1（未回前不作现银）、商信誉+2、家族+4。', 'good']);
            }
          },
          {
            label: '不赊大货，自掏一百二十文作慰问礼',
            cost: '铜钱-120',
            effect: '守住账面安全，留住商信誉+1',
            can: function (st) { return (st.铜钱 || 0) >= 120; },
            why: '铜钱不足120文',
            run: function (st, log) {
              spendCopperSafe(st, 120);
              st.商信誉 = (st.商信誉 || 0) + 1;
              log.push(['你以商号规矩不能赊空账婉拒，但私人包了一百二十文慰问，对方也能理解：铜钱-120、商信誉+1。', 'good']);
            }
          },
          {
            label: '一口回绝，认银不认人',
            cost: '无支出',
            effect: '守住现银，但口碑略硬（家族-2）',
            can: function () { return true; },
            run: function (st, log) {
              st.家族 = clamp((st.家族 || 0) - 2, 0, 100);
              log.push(['“柜上无现不发货。”你铁面守住了底线，老主顾叹息离去：未损现钱，家族-2。', 'bad']);
            }
          }
        ]
      });
    }

    // ─── 6. 举业路（civilExam）专属风波 ───
    if (phase === 'civilExam') {
      if (!S.生员身份) {
        var examTierForBribe = Math.max(0, Math.min(2, Number(S.童试层级) || 0));
        var nextExamName = examTierForBribe >= 2 ? '院试' : (examTierForBribe === 1 ? '府试' : '县试');
        var examClerkRole = examTierForBribe >= 2 ? '学道衙门书吏' : (examTierForBribe === 1 ? '府衙礼房书吏' : '县衙礼房书吏');
        pool.push({
          id: 'evt_exam_clerk_bribe',
          tag: '科场暗流',
          title: '同窗暗约凑银打点' + examClerkRole,
          scene: nextExamName + '将近，两位家境殷实的同窗拉你进茶楼低声道：' + examClerkRole + '透风，每人凑两百文茶水费，既能免去保结刁难，卷子排号也能占个好位置。刘塾师平日最恨这种歪门邪道。',
          choices: [
            {
              label: '严词拒绝，只靠真才实学应试',
              cost: '无支出',
              effect: '文章火候+1、家族+3，刘塾师另眼相看',
              can: function () { return true; },
              run: function (st, log) {
                st.文章火候 = (st.文章火候 || 0) + 1;
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                recordChronicle(st, '拒贿守正', nextExamName + '前拒不同窗凑银通关节，潜心改文，得刘塾师称许。', generation);
                log.push(['你起身拱手辞谢。刘塾师闻知后连夜替你多批改了两篇八股：文章火候+1、家族+3。', 'good']);
              }
            },
            {
              label: '凑出铜钱跟着打点，免被书吏卡手续',
              cost: '铜钱-200',
              effect: '保结更顺（保结履历/互结推进），但寒门钱袋大出血',
              can: function (st) { return (st.铜钱 || 0) >= 200; },
              why: '铜钱不足200文',
              run: function (st, log) {
                spendCopperSafe(st, 200);
                st.保结履历已具 = true;
                st.本年保帖底样次数 = (st.本年保帖底样次数 || 0) + 1;
                st.家族 = clamp((st.家族 || 0) - 2, 0, 100);
                recordChronicle(st, '随俗打点', nextExamName + '前为免保结遭书吏刁难，咬牙随同窗凑了二百文茶水费。', generation);
                log.push(['银钱递进去后，衙门办事果然痛快了许多，只是想起母亲纺布钱心里不是滋味：铜钱-200、保帖底样+1、家族-2。', 'bad']);
              }
            }
          ]
        });
      }

      pool.push({
        id: 'evt_exam_petition_job',
        tag: '寒门救急',
        title: '乡间富户重金请代拟田产讼状',
        scene: '邻镇一户富农因坟山界址打官司，听说你字迹工整、懂文辞，捧着三百文润笔费求你代写状纸。眼下家里供读正缺纸墨钱，可接讼师的活容易招惹是非，还耽误两旬功课。',
        choices: [
          {
            label: '接下代笔，先解家中供读燃眉之急',
            cost: '体魄-3',
            effect: '实得润笔铜钱+300，补贴供读',
            can: function () { return true; },
            run: function (st, log) {
              st.铜钱 = (st.铜钱 || 0) + 300;
              st.体魄 = clamp((st.体魄 || 0) - 3, 0, 100);
              st.家族 = clamp((st.家族 || 0) - 1, 0, 100);
              recordChronicle(st, '代拟状纸', '寒门供读告急时替人代写田产状纸，换得三百文润笔解燃眉之急。', generation);
              log.push(['你闭门两夜写就一纸条理分明的状文，三百文沉甸甸落袋，总算够买半年纸墨：铜钱+300、体魄-3、家族-1。', 'good']);
            }
          },
          {
            label: '拒写讼状，改为替村里蒙童抄写千字文',
            cost: '体魄-2',
            effect: '稳挣清白钱铜钱+120、文章火候+1',
            can: function () { return true; },
            run: function (st, log) {
              st.铜钱 = (st.铜钱 || 0) + 120;
              st.文章火候 = (st.文章火候 || 0) + 1;
              st.体魄 = clamp((st.体魄 || 0) - 2, 0, 100);
              log.push(['你不沾讼事，老实替人抄了十本蒙学课本，钱少些却睡得安稳：铜钱+120、文章火候+1、体魄-2。', 'good']);
            }
          }
        ]
      });
    }

    // ─── 7. 中年养家 / 当户大事件（打破 27→54 岁平淡！）───
    if (phase === 'family' || phase === 'household') {
      pool.push({
        id: 'evt_mid_flood_famine',
        tag: '岁荒风云',
        title: '江南大水，米价一日三涨',
        scene: climate.era + '，江南连月大雨冲垮多处圩堤，镇上米铺门前排起长龙，米价涨至平时近两倍。有人趁机囤积居奇，也有亲族登门告急。你看着自家仓底与钱袋，必须拿个主意。',
        choices: [
          {
            label: '趁高价粜出一石余粮，先清一两旧债或存作现银',
            cost: '存米-1',
            effect: '得高价铜钱+920（若背债则优先消债，顺手稳住家计）',
            can: function (st) { return (st.存米 || 0) >= 2; },
            why: '存米不足2石，卖了恐断自家口粮',
            run: function (st, log) {
              spendRiceSafe(st, 1);
              st.铜钱 = (st.铜钱 || 0) + 920;
              recordChronicle(st, '荒年高粜', '江南大水米价腾贵时粜出一石余粮，换回九百二十文活钱贴补家用。', generation);
              log.push(['你在米价最高时粜出一石陈米，手里立刻宽裕了一截：存米-1、铜钱+920。', 'good']);
            }
          },
          {
            label: '平价匀一石米给缺粮的兄房与近邻',
            cost: '存米-1',
            effect: '收回本钱铜钱+450、家族+8，危难见真情',
            can: function (st) { return (st.存米 || 0) >= 2; },
            why: '存米不足2石',
            run: function (st, log) {
              spendRiceSafe(st, 1);
              st.铜钱 = (st.铜钱 || 0) + 450;
              st.家族 = clamp((st.家族 || 0) + 8, 0, 100);
              if (st._cast) st._cast.bonds.push('大水荒年按平价分粮济亲邻，乡里至今感念');
              recordChronicle(st, '大水施平价粮', '大水之年不趁火打劫，按常价匀出一石米接济亲邻，乡望大增。', generation);
              log.push(['你没赚亲邻的灾年钱，按平价匀出一石米：存米-1、铜钱+450、家族+8。', 'good']);
            }
          },
          {
            label: '紧守仓米，全家人掺糠菜熬过荒年',
            cost: '体魄-4',
            effect: '保住所有粮食与现钱，平安熬过灾岁',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 4, 0, 100);
              log.push(['全家每日一稀一干、野菜掺米，硬生生熬过了最贵粮的那半年：未损粮钱，体魄-4。', 'bad']);
            }
          }
        ]
      });

      if (cast && cast.father && cast.father.status !== '已辞世') {
        var hasBro = !!(cast && cast.brother);
        pool.push({
          id: 'evt_mid_parents_ill',
          tag: '双亲暮年',
          title: '老父入冬骤染重疾',
          scene: '一场寒潮过后，年迈的父亲咳喘不止、卧床难起。郎中诊完脉说须用参桂细药慢慢调养，前后至少要花三百多文甚至一两银。' + (hasBro ? '长兄手头也紧，兄弟俩在油灯下商量怎样分摊。' : '家里全靠你一人拿主意，油灯下你对着账本仔细盘算。'),
          choices: [
            {
              label: '你多出大头现钱，请城中好郎中全力医治',
              cost: '铜钱-350',
              effect: '老父转危为安、家族+7（绝无道德分，只记实账与亲情）',
              can: function (st) { return (st.铜钱 || 0) >= 350; },
              why: '现钱不足350文',
              run: function (st, log) {
                spendCopperSafe(st, 350);
                st.家族 = clamp((st.家族 || 0) + 7, 0, 100);
                if (st._cast) {
                  if (st._cast.father) st._cast.father.note = '曾有一场大病被你花重金救回，老人家至今常念叨。';
                  if (st._cast.brother) st._cast.brother.relation = '更加亲厚';
                }
                recordChronicle(st, '竭力延医', '老父入冬重病，自掏三百五十文延请良医，老人终于熬过寒冬。', generation);
                log.push(['连服七剂好药后，父亲总算能下床喝粥了：铜钱-350、家族+7' + (st._cast && st._cast.brother ? '，长兄也记住你这份担当。' : '，全家松了口气。'), 'good']);
              }
            },
            {
              label: hasBro ? '与长兄各凑一半钱，再由你轮班熬药侍奉' : '抓普通草药自己熬夜侍奉照料',
              cost: '铜钱-160·体魄-6',
              effect: '省下一半现钱、家族+4，老人渐渐稳住',
              can: function (st) { return (st.铜钱 || 0) >= 160; },
              why: '现钱不足160文',
              run: function (st, log) {
                spendCopperSafe(st, 160);
                st.体魄 = clamp((st.体魄 || 0) - 6, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                recordChronicle(st, hasBro ? '兄弟共侍疾' : '守炉侍疾', '老父病重，凑药费并夜夜守炉熬药侍奉。', generation);
                log.push(['你守着药罐熬了十来夜，老人总算稳住了：铜钱-160、体魄-6、家族+4。', 'good']);
              }
            },
            {
              label: '手头实在拮据，只抓寻常草药并记下亏欠',
              cost: '无直接支出（若借药则负债+1）',
              effect: '保住家中口粮，但老父元气大损（家族-3）',
              can: function () { return true; },
              run: function (st, log) {
                st.家族 = clamp((st.家族 || 0) - 3, 0, 100);
                recordChronicle(st, '贫病无奈', '老父重病时家计实在腾挪不开，只能抓几帖寻常草药苦撑。', generation);
                log.push(['不是不想请好大夫，是家里米缸与现钱早见了底：未增新债，家族-3，心里添了一层沉重。', 'bad']);
              }
            }
          ]
        });
      }

      pool.push({
        id: 'evt_mid_land_or_debt',
        tag: (S.负债银 || 0) >= 3 ? '债主临门' : '家业起伏',
        title: (S.负债银 || 0) >= 3 ? '年关债主带中人上门催契' : '邻户急售两亩上等水田',
        scene: (S.负债银 || 0) >= 3
          ? '账上还压着 ' + S.负债银 + ' 两旧债，债主趁冬闲带着中人登门，摆出借契要你立刻拿出个说法：要么现结一笔还本，要么拿田作抵，否则明年利息再滚一层。'
          : '邻村一户人家因官司急需现银，愿以极公道的价钱（白银2两或铜钱1600文）出让一亩近河上等水田。买下来，你这一房的田产与后代家底便能实打实厚上一寸。',
        choices: (S.负债银 || 0) >= 3 ? [
          {
            label: '咬牙拿出铜钱折银还掉2两旧债',
            cost: '铜钱-1800（或白银抵扣）',
            effect: '负债银-2，卸下大包袱、家族+4',
            can: function (st) { return (st.铜钱 || 0) >= 1800 || (st.白银 || 0) >= 2; },
            why: '现钱不足1800文且现银不足2两',
            run: function (st, log) {
              if (spendSilverSafe(st, 2)) {
                st.负债银 = Math.max(0, (st.负债银 || 0) - 2);
                log.push(['你数出二两现银当场销掉一张旧借契：白银-2、负债银-2、家族+4。', 'good']);
              } else {
                spendCopperSafe(st, 1800);
                st.负债银 = Math.max(0, (st.负债银 || 0) - 2);
                log.push(['你凑出一千八百文铜钱折银消掉二两旧债：铜钱-1800、负债银-2、家族+4。', 'good']);
              }
              st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
              recordChronicle(st, '年关销契', '咬牙凑齐银钱当场销掉二两陈年旧契，家门终于清静。', generation);
            }
          },
          {
            label: '请中人说和展期，先付一百二十文茶礼息事',
            cost: '铜钱-120',
            effect: '保住田产，保住今年不再滚利',
            can: function (st) { return (st.铜钱 || 0) >= 120; },
            why: '铜钱不足120文',
            run: function (st, log) {
              spendCopperSafe(st, 120);
              log.push(['中人出面写下展期字据，债主暂且收手：铜钱-120，旧债仍挂账上，至少没丢田产。', 'good']);
            }
          },
          {
            label: '割爱典出一亩薄田抵债',
            cost: '田亩-1',
            effect: '负债银-3，卸下重担',
            can: function (st) { return (st.田亩 || 0) >= 1; },
            why: '名下已无田亩可典',
            run: function (st, log) {
              st.田亩 = Math.max(0, (st.田亩 || 0) - 1);
              st.负债银 = Math.max(0, (st.负债银 || 0) - 3);
              recordChronicle(st, '典田偿债', '旧债压门，只得咬牙典出一亩薄田抵掉三两债务。', generation);
              log.push(['签下典田文书那刻手都有些凉，但债头一下消去三两：田亩-1、负债银-3。', 'bad']);
            }
          }
        ] : [
          {
            label: '买下这一亩上等水田，立契归户',
            cost: '白银-2（或铜钱-1600）',
            effect: '田亩+1、家族+6，实打实增厚传家基业',
            can: function (st) { return (st.白银 || 0) >= 2 || (st.铜钱 || 0) >= 1600; },
            why: '现银不足2两且铜钱不足1600文',
            run: function (st, log) {
              if (spendSilverSafe(st, 2)) {
                st.田亩 = (st.田亩 || 0) + 1;
                log.push(['验契画押，你名下实打实添了一亩近河好田：白银-2、田亩+1、家族+6。', 'good']);
              } else {
                spendCopperSafe(st, 1600);
                st.田亩 = (st.田亩 || 0) + 1;
                log.push(['拎着沉甸甸一千六百文铜钱过户立契，添了一亩水田：铜钱-1600、田亩+1、家族+6。', 'good']);
              }
              st.家族 = clamp((st.家族 || 0) + 6, 0, 100);
              recordChronicle(st, '置买水田', '中年积攒渐厚，趁邻户急售买进一亩近河上等水田立契归户。', generation);
            }
          },
          {
            label: '留着活钱周转，不把家底全压进田土',
            cost: '无支出',
            effect: '保持手中现金充裕，体魄+2',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
              log.push(['你权衡再三，觉得家里还得留活钱防灾防病，婉拒了这桩田产买卖：体魄+2。', 'good']);
            }
          }
        ]
      });

      var hasHouseholdFamily = !!S.妻室 || (S.子数 || 0) > 0 || (S.女数 || 0) > 0;
      pool.push({
        id: 'evt_mid_wokou_militia',
        tag: '东南风声',
        title: '沿海倭警逼近，县里编练乡勇保甲',
        scene: '传闻海寇在太仓一带登陆，县衙急令各里编排保甲巡夜，每户要么出壮丁轮值半月，要么纳银钱雇人代巡。' + (hasHouseholdFamily ? '妻儿夜里听见犬吠都睡不踏实。' : '屋里老亲与四邻夜里听见犬吠都睡不踏实。'),
        choices: [
          {
            label: hasHouseholdFamily ? '出铜钱雇壮丁代巡，自己守在家里护住老小' : '出铜钱雇壮丁代巡，自己守在家里照看原籍家宅',
            cost: '铜钱-200',
            effect: '免去熬夜巡逻，家族+3',
            can: function (st) { return (st.铜钱 || 0) >= 200; },
            why: '铜钱不足200文',
            run: function (st, log) {
              spendCopperSafe(st, 200);
              st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
              recordChronicle(st, '倭警雇巡', '东南倭警起时出二百文雇丁代巡，守在家中' + (hasHouseholdFamily ? '安顿老小。' : '照看原籍家宅。'), generation);
              log.push(['你花了二百文请里中闲汉顶差，夜里亲自顶牢门闩：铜钱-200、家族+3。', 'good']);
            }
          },
          {
            label: '提着红缨木棍亲随保甲巡夜',
            cost: '体魄-6',
            effect: '省下代巡钱，赢得乡里敬重（家族+5）',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 6, 0, 100);
              st.家族 = clamp((st.家族 || 0) + 5, 0, 100);
              recordChronicle(st, '亲巡保甲', '倭警戒严期间执械随乡勇夜巡半月，虽乏累却赢得四邻敬重。', generation);
              log.push(['在秋风里顶着露水巡了半月夜，好在倭寇未进县境，四邻都夸你胆气足：体魄-6、家族+5。', 'good']);
            }
          }
        ]
      });

      if ((S.子数 || 0) > 0) {
        var eldestBoy = (cast && cast.children && cast.children.find(function (c) { return c.sex === '男'; })) || { name: '长子' };
        pool.push({
          id: 'evt_mid_son_path',
          tag: '代际分歧',
          title: eldestBoy.name + '长大成人，想改走别路',
          scene: '儿子' + eldestBoy.name + '已十多岁，性子有主见。他晚饭后郑重向你磕头说：不想一辈子照着老路熬下去，想趁年轻换一门门路闯一闯（读书开蒙或入城学艺/跑商）。这需要家里拿出一笔实打实的贴补。',
          choices: [
            {
              label: '拿出二百五十文支持他去学字/入铺闯荡',
              cost: '铜钱-250',
              effect: '下代继承底子变厚（家传书香/城里门路+1）、家族+4',
              can: function (st) { return (st.铜钱 || 0) >= 250; },
              why: '铜钱不足250文',
              run: function (st, log) {
                spendCopperSafe(st, 250);
                st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                if (route.indexOf('读书') >= 0) {
                  st.城里门路 = (st.城里门路 || 0) + 1;
                  if (eldestBoy) eldestBoy.aspiration = '入城谋生';
                } else {
                  st.家传书香 = (st.家传书香 || 0) + 1;
                  if (eldestBoy) eldestBoy.aspiration = '读书向学';
                }
                recordChronicle(st, '助子改路', '儿子' + eldestBoy.name + '不愿墨守旧业，你拿出二百五十文助他另拓门路。', generation);
                log.push(['你叹了口气，还是从柜底数出二百五十文塞给他：“去吧，路是自己走出来的。”铜钱-250、家族+4，下一代门路底子增厚。', 'good']);
              }
            },
            {
              label: '劝他先守住家中老本行，把手艺/农事传给他',
              cost: '无支出',
              effect: '家传农事/手艺更稳（农事或技艺历练+2），保住现钱',
              can: function () { return true; },
              run: function (st, log) {
                st.农事历练 = (st.农事历练 || 0) + 2;
                if (eldestBoy) eldestBoy.aspiration = '承继家业';
                log.push(['你把家里这几年的账本一页页摊给他看，他沉默半晌点了头，决定先守住眼前饭碗：家业底子更稳。', 'good']);
              }
            }
          ]
        });
      }

      // ─── 7.5 出身家世专属风波（殷实大户 / 匠籍班匠银 / 寒门书箱）───
      if ((S.田亩 || 0) >= 8 || S.父快照ID === 'jiangnan_landowner_second_son') {
        pool.push({
          id: 'evt_origin_landowner_levy',
          tag: '里甲大户',
          title: '轮值里甲催税与族亲登门借粮',
          scene: '乡里人都晓得你家田亩厚实。今年县里清丈折银、催办漕粮，里书头一个找上门要大户垫办水脚银；偏巧两家远房族亲也拎着空袋来借稻种。殷实人家在江南从不是高枕无忧，越有产越被盯着。',
          choices: [
            {
              label: '出铜钱二百八十文了结里甲水脚并匀出一石米济族',
              cost: '铜钱-280·存米-1',
              effect: '家族+8、乡里口碑稳固，避免里书挑刺',
              can: function (st) { return (st.铜钱 || 0) >= 280 && (st.存米 || 0) >= 1; },
              why: '铜钱不足280文或存米不足1石',
              run: function (st, log) {
                spendCopperSafe(st, 280);
                spendRiceSafe(st, 1);
                st.家族 = clamp((st.家族 || 0) + 8, 0, 100);
                recordChronicle(st, '大户应役济族', '轮值里甲折银时垫付水脚并匀米周济远房，保住门第体面。', generation);
                log.push(['你按田册核清数额交了水脚，又匀出一石米借给远房作种：铜钱-280、存米-1、家族+8。', 'good']);
              }
            },
            {
              label: '只按黄册实数交折银，婉拒远房借粮',
              cost: '铜钱-160',
              effect: '保住仓米，家族-2',
              can: function (st) { return (st.铜钱 || 0) >= 160; },
              why: '铜钱不足160文',
              run: function (st, log) {
                spendCopperSafe(st, 160);
                st.家族 = clamp((st.家族 || 0) - 2, 0, 100);
                log.push(['你翻出老田契把折银算得分毫不差，推说仓里要留口粮婉拒了借米：铜钱-160、家族-2。', 'good']);
              }
            },
            {
              label: '亲自去县衙房科对账申辩，力争少摊杂派',
              cost: '体魄-4',
              effect: '识字/懂账者可省下折银，家族+2',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) - 4, 0, 100);
                if (st.识字) {
                  st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                  log.push(['你凭着识字懂账在房科逐条核对鱼鳞册，里书不敢乱加耗米：体魄-4、家族+3。', 'good']);
                } else {
                  spendCopperSafe(st, Math.min(st.铜钱 || 0, 100));
                  log.push(['不懂官房暗语，在县前苦等两日仍破费些许茶水钱：体魄-4。', 'bad']);
                }
              }
            }
          ]
        });
      }

      if (S.户籍类型 === '匠籍') {
        pool.push({
          id: 'evt_origin_artisan_banjiang',
          tag: '匠籍定例',
          title: '嘉靖四十一年定例·班匠折银催征',
          scene: '按朝廷嘉靖四十一年全面定例，轮班匠不须赴京服力役，一律改为每名每年征班匠银四钱五分（折约四百五十文）。虽免了千里奔波之苦，世袭匠籍仍在老册上钉着，今年衙役又按册来收这笔折银。',
          choices: [
            {
              label: '爽快如数纳四百五十文班匠折银，换一年清静',
              cost: '铜钱-450',
              effect: '免官差纠缠，家族+3、保住工坊信誉',
              can: function (st) { return (st.铜钱 || 0) >= 450; },
              why: '铜钱不足450文',
              run: function (st, log) {
                spendCopperSafe(st, 450);
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                recordChronicle(st, '完纳班匠银', '依嘉靖四十一年班匠折银定例按期完纳四钱五分，保住市镇工坊安稳。', generation);
                log.push(['领了朱红印票收好，虽肉疼却不用再听差役拍门：铜钱-450、家族+3。', 'good']);
              }
            },
            {
              label: '连夜赶一批精细篾木急活凑钱抵银',
              cost: '体魄-6',
              effect: '少动家底，实耗铜钱-150，手艺更纯熟',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) - 6, 0, 100);
                spendCopperSafe(st, Math.min(st.铜钱 || 0, 150));
                st.技艺进度 = Math.min(4, (st.技艺进度 || 0) + 1);
                st.家传手艺 = Math.max(st.家传手艺 || 0, 1);
                log.push(['点着菜油灯连熬五夜赶完邻镇茶商的货箱，拿工钱折了大半班匠银：体魄-6、手艺见长。', 'good']);
              }
            }
          ]
        });
      }

      if (S.父快照ID === 'jiangnan_scholar_second_son' || (S.家传书香 || 0) >= 1) {
        pool.push({
          id: 'evt_origin_scholar_books',
          tag: '书香守旧',
          title: '城里书坊高价求购祖传旧版注疏',
          scene: '家里书箱底层压着两套先祖手批的《四书大全》旧抄本。苏州书坊掌柜听闻后派人来问价，愿出整银一两收去翻刻。家里眼下正缺现钱周转，卖还是留，全在你一念之间。',
          choices: [
            {
              label: '咬牙守住祖传书箱不卖，留给后人启蒙',
              cost: '放弃一两现银',
              effect: '家传书香+1、家族+5，后代启蒙底子更厚',
              can: function () { return true; },
              run: function (st, log) {
                st.家传书香 = (st.家传书香 || 0) + 1;
                st.家族 = clamp((st.家族 || 0) + 5, 0, 100);
                recordChronicle(st, '守书传家', '手头吃紧之际婉拒书坊高价，守住先祖手批《四书》旧抄本留传后人。', generation);
                log.push(['你把旧书晒过秋阳重新用蓝布包好：“饿肚子能熬，书箱空了家风就散了。”家传书香+1、家族+5。', 'good']);
              }
            },
            {
              label: '含泪售出旧抄本换白银一两应急',
              cost: '家传书香-1',
              effect: '白银+1两，立刻缓解家中燃眉之急',
              can: function () { return true; },
              run: function (st, log) {
                st.白银 = (st.白银 || 0) + 1;
                st.家传书香 = Math.max(0, (st.家传书香 || 0) - 1);
                recordChronicle(st, '典书救急', '家计困窘时忍痛将祖传旧书售予书坊，换得白银一两撑过难关。', generation);
                log.push(['把银锭揣进袖口时心里空落落的，但家里的债与口粮终于松了口气：白银+1两。', 'bad']);
              }
            }
          ]
        });
      }

      // ─── 7.6 科举进阶事件链（生员岁考补廪 → 南京应天府秋闱乡试）───
      if (S.生员身份 && !S.功名进阶) {
        pool.push({
          id: 'evt_exam_suikao',
          tag: '提学岁考',
          title: '提学道按临本府·三年岁考定等第',
          scene: '明制提学官三岁两行岁考，生员按文章分列六等：考列一等者依序补为“廪膳生员”，官府月给廪米、乡里礼遇倍增；若考落四五等则要受戒饬乃至革退。同县秀才都在挑灯温《四书》制艺。',
          choices: [
            {
              label: '备足纸墨盘缠赴府学参加岁考',
              cost: '铜钱-120·体魄-4',
              effect: '文笔/识字扎实者可考列一等补廪膳生（此后岁给廪米+1石），否则稳守生员名分',
              can: function (st) { return (st.铜钱 || 0) >= 120; },
              why: '铜钱不足120文',
              run: function (st, log) {
                spendCopperSafe(st, 120);
                st.体魄 = clamp((st.体魄 || 0) - 4, 0, 100);
                var strongScholar = (st.文章火候 || 0) >= 4 || (st.识字进度 || 0) >= 3 || (st.家传书香 || 0) >= 1;
                if (strongScholar && hashNum(worldSeedOf(st, generation) + '|suikao|' + st.年龄) < 0.72) {
                  st.功名进阶 = '廪生';
                  st.家族 = clamp((st.家族 || 0) + 8, 0, 100);
                  st.存米 = (st.存米 || 0) + 1;
                  recordChronicle(st, '岁考补廪', '府学提学岁考名列一等，循例补为廪膳生员，享官给廪米。', generation);
                  log.push(['放榜之日你名列一等前列，循例补为县学廪膳生员！铜钱-120、体魄-4、存米+1、家族+8（往后中年每年再享廪米补贴）。', 'good']);
                } else {
                  st.功名进阶 = '附生';
                  st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                  recordChronicle(st, '岁考平过', '赴府学应提学岁考，列二三等平安保住生员衣巾。', generation);
                  log.push(['岁考稳居二三等，虽未补上廪额，却安稳保住生员衣巾与二丁优免：铜钱-120、体魄-4、家族+3。', 'good']);
                }
              }
            },
            {
              label: '递呈告假缓考，留在乡馆专心教蒙童挣束脩',
              cost: '错失补廪机会',
              effect: '铜钱+180，保住体力与眼前锅火',
              can: function () { return true; },
              run: function (st, log) {
                st.铜钱 = (st.铜钱 || 0) + 180;
                st.功名进阶 = '附生';
                log.push(['你盘算家中用度实在抽不开身，托学官递了告假条，安心在乡馆多收两月束脩：铜钱+180。', 'good']);
              }
            }
          ]
        });
      }

      if (S.生员身份 && S.功名进阶 !== '举人') {
        pool.push({
          id: 'evt_exam_xiangshi',
          tag: '秋闱乡试',
          title: '子午卯酉秋闱大比·赴南京应天府乡试',
          scene: '又逢三年秋闱大比，南直隶士子云集南京江南贡院。按《明史·选举志》，南直隶乡试解额仅一百三十余名，实际录取率仅百分之三至五，千军万马挤一独木桥。去一趟南京盘缠需白银二两（或铜钱千六），中了便成“举人老爷”免全户杂徭，不中便是江南无数老秀才的寻常宿命。',
          choices: [
            {
              label: '筹足盘缠渡江赴南京江南贡院应秋闱乡试',
              cost: '白银-2（或白银-1+铜钱-800，或铜钱-1600）·体魄-6',
              effect: '依史实严酷录取率搏举人功名；若落第仍增厚大场阅历与乡馆身价',
              can: function (st) {
                return (st.白银 || 0) >= 2
                  || ((st.白银 || 0) >= 1 && (st.铜钱 || 0) >= 800)
                  || (st.铜钱 || 0) >= 1600;
              },
              why: '盘缠不足（需白银2两，或1两+800文，或1600文）',
              run: function (st, log) {
                if (spendSilverSafe(st, 2)) {
                  // paid 2 silver
                } else if ((st.白银 || 0) >= 1 && (st.铜钱 || 0) >= 800) {
                  spendSilverSafe(st, 1);
                  spendCopperSafe(st, 800);
                } else {
                  spendCopperSafe(st, 1600);
                }
                st.体魄 = clamp((st.体魄 || 0) - 6, 0, 100);
                // 严守史实低中举率：基础 6%，廪生/高文笔/书香最高加成至 18%
                var passRate = 0.06
                  + (st.功名进阶 === '廪生' ? 0.05 : 0)
                  + ((st.文章火候 || 0) >= 5 ? 0.04 : 0)
                  + ((st.家传书香 || 0) >= 2 ? 0.03 : 0);
                var roll = hashNum(worldSeedOf(st, generation) + '|xiangshi|' + st.年龄 + '|' + (st.文章火候 || 0));
                if (roll < passRate) {
                  st.功名进阶 = '举人';
                  var reg = st.户籍类型 || '民籍';
                  st.身份 = reg + '·举人';
                  st.家族 = clamp((st.家族 || 0) + 18, 0, 100);
                  st.家传书香 = (st.家传书香 || 0) + 2;
                  st.铜钱 = (st.铜钱 || 0) + 600;
                  recordChronicle(st, '应天中举', '秋闱渡江赴南京江南贡院应试，竟然金榜题名中式举人，宗族乡里大振！', generation);
                  log.push(['桂榜张出，报喜锣鼓一路敲到村口——你竟中了南直隶乡试举人！体魄-6、家族+18、贺仪铜钱+600、家传书香+2，往后享举人免差优免。', 'good']);
                } else {
                  st.家传书香 = (st.家传书香 || 0) + 1;
                  st.识字转业值 = (st.识字转业值 || 0) + 2;
                  st.铜钱 = (st.铜钱 || 0) + 200;
                  recordChronicle(st, '秋闱落第', '筹资赴南京应天府乡试，九日三场竭尽心力仍名落孙山，返乡坐馆课徒。', generation);
                  log.push(['贡院号舍里熬过三场九日，桂榜上终究无名。虽叹时运，但大场阅历让乡里东家更敬重，返乡坐馆反添聘仪：铜钱+200、体魄-6、家传书香+1。', 'bad']);
                }
              }
            },
            {
              label: '量力而行、辞谢秋闱，留乡坐馆专心教书贴家',
              cost: '无支出',
              effect: '铜钱+360、家族+4，安稳守住一家锅火',
              can: function () { return true; },
              run: function (st, log) {
                st.铜钱 = (st.铜钱 || 0) + 360;
                st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                recordChronicle(st, '坐馆课徒', '权衡秋闱成算与家计，选择留乡坐馆教蒙童，稳收束脩养家。', generation);
                log.push(['你看着账本上的米油细数，合上试帖诗集安心在镇上坐馆教书：铜钱+360、家族+4。', 'good']);
              }
            },
            {
              label: '留乡替大户草拟田契呈文（涉讼师边缘挣厚酬）',
              cost: '声望风险（家族-5）',
              effect: '铜钱+520，但易招官府与乡里非议',
              can: function () { return true; },
              run: function (st, log) {
                st.铜钱 = (st.铜钱 || 0) + 520;
                st.家族 = clamp((st.家族 || 0) - 5, 0, 100);
                recordChronicle(st, '代笔呈文', '凭生员文笔替人草拟田契状纸挣得厚酬，虽宽了家计却遭乡里微词。', generation);
                log.push(['几纸利落呈文换来沉甸甸五百二十文润笔，只是街坊背地里议论你沾了讼师气：铜钱+520、家族-5。', 'good']);
              }
            }
          ]
        });
      }

      // ─── 7.7 夫妻日常与磨合事件链（严格门控：仅已婚触发，独身 0 泄漏）───
      if (S.妻室 && cast && cast.wife) {
        var wifeName = cast.wife.surname;
        var isFemSp = S.性别 === '女';
        var spRole = isFemSp ? '夫君' : '妻室';
        var inlawHome = isFemSp ? '婆家' : '岳家';
        var inlawKin = isFemSp ? '小叔子' : '小舅子';
        if (S._newlywedPendingBirth && (S.子数 || 0) === 0 && (S.女数 || 0) === 0 && ((S.家季 || 1) >= 3 || (S.家年 || 1) >= 2 || phase === 'household')) {
          var rollChildbirthChoice = function (st, log, mode) {
            var curAge = Number(st.年龄 || 26);
            var affBonus = (Number(st.夫妻情分) || 60) >= 75 ? 0.08 : 0;
            var careBonus = mode === 'grand' ? 0.08 : (mode === 'warm' ? 0.05 : 0);
            var bSeed = worldSeedOf(st, generation) + '|newborn|' + curAge + '|' + mode;
            var r1 = hashNum(bSeed + '|1');
            var r2 = hashNum(bSeed + '|2');
            var sons = 0;
            var daus = 0;
            if (curAge <= 34) {
              sons = r1 < (0.58 + affBonus + careBonus) ? 1 : (r1 < 0.86 ? 2 : 0);
              daus = r2 < 0.45 ? 1 : 0;
              if (sons === 0 && daus === 0) daus = 1;
            } else if (curAge <= 42) {
              sons = r1 < (0.50 + affBonus + careBonus) ? 1 : 0;
              daus = r2 < 0.44 ? 1 : 0;
            } else {
              sons = r1 < (0.34 + affBonus + careBonus) ? 1 : 0;
              daus = r2 < 0.30 ? 1 : 0;
            }
            st._newlywedPendingBirth = false;
            st._justBornAge = curAge;
            st.子数 = sons;
            st.女数 = daus;
            var feedCost = Math.min(st.存米 || 0, sons + daus);
            st.存米 = Math.max(0, (st.存米 || 0) - feedCost);
            ensureCast(st, generation);
            var kidsTxt = (sons + daus > 0)
              ? ('平安育成 ' + sons + ' 男 ' + daus + ' 女' + (feedCost > 0 ? ('（月子与育儿先耗存米' + feedCost + '石）') : ''))
              : '此番怀胎辛苦，终究未得留住孩儿（婚育有常，往后仍可养身或晚年择立嗣子）';
            var titleChron = (sons > 0 && daus > 0) ? '喜得儿女双全' : (sons > 0 ? '喜添麟儿' : (daus > 0 ? '喜得千金' : '求子未遂'));
            recordChronicle(st, titleChron, curAge + '岁时' + (isFemSp ? '怀胎分娩' : (wifeName + '分娩')) + '，' + kidsTxt + '。', generation);
            log.push(['〔添丁喜信〕' + kidsTxt + '。', (sons + daus > 0) ? 'good' : 'bad']);
          };
          pool.push({
            id: 'evt_newlywed_childbirth',
            tag: '瓜瓞绵绵',
            title: isFemSp ? '婚后有喜·十月怀胎临盆在即' : ('婚后有喜·' + wifeName + '怀胎十月将临盆'),
            scene: '成婚磨合了这些时日，家中终于传来喜信——' + (isFemSp ? '你已有身孕，转眼便到临盆之期，' + wifeName + '忙前忙后烧热水、备襁褓。' : (wifeName + '有了身孕，转眼怀胎十月临盆在即，产房里热水布巾早已备齐。')) + '请镇上老稳婆、备红糖鸡米坐月子、满月分红蛋都要花钱，你打算如何操办？',
            choices: [
              {
                label: '请镇上老稳婆接生，满月办红蛋酒告慰亲邻',
                cost: '铜钱-160',
                effect: '夫妻情分+10、家族+6，母子平安育成把握最高',
                can: function (st) { return (st.铜钱 || 0) >= 160; },
                why: '铜钱不足160文',
                run: function (st, log) {
                  spendCopperSafe(st, 160);
                  st.夫妻情分 = clamp((st.夫妻情分 || 60) + 10, 0, 100);
                  st.家族 = clamp((st.家族 || 0) + 6, 0, 100);
                  log.push(['请来镇上口碑最好的陈老稳婆，满月又给乡邻分了红蛋：铜钱-160、夫妻情分+10、家族+6。', 'good']);
                  rollChildbirthChoice(st, log, 'grand');
                }
              },
              {
                label: '简朴请邻里产婆，余钱买红糖鸡蛋好好调养月子',
                cost: '铜钱-60',
                effect: '夫妻情分+8、家族+3、体魄+1，细水长流护母子',
                can: function (st) { return (st.铜钱 || 0) >= 60; },
                why: '铜钱不足60文',
                run: function (st, log) {
                  spendCopperSafe(st, 60);
                  st.夫妻情分 = clamp((st.夫妻情分 || 60) + 8, 0, 100);
                  st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                  st.体魄 = clamp((st.体魄 || 50) + 1, 0, 100);
                  log.push(['不摆排场，把现钱全花在产婆与红糖鸡蛋上，' + wifeName + '看在眼里满心暖意：铜钱-60、夫妻情分+8、家族+3。', 'good']);
                  rollChildbirthChoice(st, log, 'warm');
                }
              },
              {
                label: '家计吃紧，只靠母亲与邻婶照拂接生',
                cost: '无支出',
                effect: '保住现钱、夫妻情分+3，只是产房格外辛苦',
                can: function () { return true; },
                run: function (st, log) {
                  st.夫妻情分 = clamp((st.夫妻情分 || 60) + 3, 0, 100);
                  log.push(['母亲与邻婶守了一整夜才把孩子接出来，省下现钱却让产房众人熬红了眼：夫妻情分+3。', 'good']);
                  rollChildbirthChoice(st, log, 'frugal');
                }
              }
            ]
          });
        }

        pool.push({
          id: 'evt_spouse_festival',
          tag: '夫妻烟火',
          title: '江南灯市庙会·与' + wifeName + '暂歇营生同游',
          scene: '镇上城隍庙会张灯结彩，河岸卖糖画、荷花灯与桂花糕的摊子排了半里长。连日里你忙生计、' + wifeName + '操持灶下织机，难得今夜月色正好，' + wifeName + '换了件浆洗得干干净净的细布衣裳，眼里藏着几分期盼。',
          choices: [
            {
              label: '带六十文陪' + wifeName + '逛灯市、买盒桂花糕和花灯',
              cost: '铜钱-60',
              effect: '夫妻情分+11、体魄+3、家族+3，留下难忘烟火记忆',
              can: function (st) { return (st.铜钱 || 0) >= 60; },
              why: '铜钱不足60文',
              run: function (st, log) {
                spendCopperSafe(st, 60);
                st.夫妻情分 = clamp((st.夫妻情分 || 60) + 11, 0, 100);
                st.体魄 = clamp((st.体魄 || 50) + 3, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                recordChronicle(st, '携伴游灯市', '与' + wifeName + '同游江南灯市庙会，烟火人间难得偷闲。', generation);
                log.push(['桥头灯火映水，' + wifeName + '提着莲花灯笑得眉眼弯弯，连日疲惫一扫而空：铜钱-60、夫妻情分+11、体魄+3、家族+3。', 'good']);
              }
            },
            {
              label: '不花闲钱，牵着手沿运河石桥散步说心里话',
              cost: '无支出',
              effect: '夫妻情分+7、体魄+2、家族+2',
              can: function () { return true; },
              run: function (st, log) {
                st.夫妻情分 = clamp((st.夫妻情分 || 60) + 7, 0, 100);
                st.体魄 = clamp((st.体魄 || 50) + 2, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 2, 0, 100);
                log.push(['两人在石桥上看了一晚花灯倒影，说起从前与往后的打算，心里踏实了许多：夫妻情分+7、体魄+2、家族+2。', 'good']);
              }
            },
            {
              label: '实在走不开，留在灯下赶完手头活计挣现钱',
              cost: '夫妻情分-4',
              effect: '铜钱+90、体魄-1，但' + wifeName + '暗自失落',
              can: function () { return true; },
              run: function (st, log) {
                st.铜钱 = (st.铜钱 || 0) + 90;
                st.体魄 = clamp((st.体魄 || 50) - 1, 0, 100);
                st.夫妻情分 = clamp((st.夫妻情分 || 60) - 4, 0, 100);
                log.push([wifeName + '默默把换下的好衣裳折回箱底，替你添了一盏灯油：铜钱+90、体魄-1、夫妻情分-4。', 'bad']);
              }
            }
          ]
        });

        pool.push({
          id: 'evt_spouse_quarrel_makeup',
          tag: '家室磨合',
          title: '油盐琐事起小口角·夜灯下夫妻交心',
          scene: '一连几日阴雨连绵，米价略涨、灶下柴湿烟重，你和' + wifeName + '为一笔节礼与家计开销拌了几句嘴。晚饭桌上谁也没先开口，夜深了屋里只剩油灯哔剥作响。',
          choices: [
            {
              label: '先低头递碗热姜茶，把家里的账摊开一起商量',
              cost: '体魄-1',
              effect: '夫妻情分+9、家族+3，彼此心结彻底解开',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 50) - 1, 0, 100);
                st.夫妻情分 = clamp((st.夫妻情分 || 60) + 9, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                log.push(['你先递过热茶赔了个不是，两人把油盐杂账一笔笔理顺，' + wifeName + '眼眶一热反倒笑出了声：夫妻情分+9、家族+3。', 'good']);
              }
            },
            {
              label: '绕到街口买两碗热腾腾的阳春面端回桌前赔礼',
              cost: '铜钱-40',
              effect: '夫妻情分+11、体魄+1、家族+2',
              can: function (st) { return (st.铜钱 || 0) >= 40; },
              why: '铜钱不足40文',
              run: function (st, log) {
                spendCopperSafe(st, 40);
                st.夫妻情分 = clamp((st.夫妻情分 || 60) + 11, 0, 100);
                st.体魄 = clamp((st.体魄 || 50) + 1, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 2, 0, 100);
                log.push(['热气腾腾的葱油面摆上桌，气话全化在热汤里：铜钱-40、夫妻情分+11、体魄+1、家族+2。', 'good']);
              }
            },
            {
              label: '拉不下脸面，各自闷头睡去不管它',
              cost: '夫妻情分-6',
              effect: '家族-2，冷战几日家里气氛沉闷',
              can: function () { return true; },
              run: function (st, log) {
                st.夫妻情分 = clamp((st.夫妻情分 || 60) - 6, 0, 100);
                st.家族 = clamp((st.家族 || 0) - 2, 0, 100);
                log.push(['两人连着三日没正眼说话，屋里冷清得连灶火都不旺：夫妻情分-6、家族-2。', 'bad']);
              }
            }
          ]
        });

        pool.push({
          id: 'evt_spouse_loom',
          tag: '夫妻共济',
          title: '冬夜油灯下·与' + wifeName + '商议添置新织机',
          scene: '江南松江太仓一带土布畅销。夜里灯花结穗，你与' + wifeName + '商量：家里那台旧织机梭子总卡线，若肯花二百六十文请木匠打一台新机子，往后每年冬春多织出几匹好布，家里现钱能活络许多。',
          choices: [
            {
              label: '咬牙拿出二百六十文请木匠打新织机',
              cost: '铜钱-260',
              effect: '家中织布贴家永久增收（每年+120文）、家族+4',
              can: function (st) { return (st.铜钱 || 0) >= 260; },
              why: '铜钱不足260文',
              run: function (st, log) {
                spendCopperSafe(st, 260);
                st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                if (st._cast && st._cast.wife) {
                  st._cast.wife.copperBonus = (st._cast.wife.copperBonus || 0) + 120;
                  st._cast.wife.note = '夫妻添了新织机，机杼声彻冬夜，土布贴家愈发稳当。';
                }
                recordChronicle(st, '添置织机', '与' + spRole + wifeName + '商议添置新棉织机，夫妻同心共撑家计。', generation);
                log.push(['新织机支在东厢窗下，梭声清脆利落，' + wifeName + '眉眼都舒展开了：铜钱-260、家族+4，往后每年纺绩贴家+120文。', 'good']);
              }
            },
            {
              label: '先修补旧机凑合用，省下现钱防灾荒',
              cost: '无支出',
              effect: '保住现钱周转，体魄+2（若会手艺可顺手修好省钱！）',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
                if (st.技艺 && st.技艺 !== '无' && st._cast && st._cast.wife) {
                  st._cast.wife.copperBonus = (st._cast.wife.copperBonus || 0) + 60;
                  st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                  log.push(['你凭着幼年练就的篾木手艺亲手刨换了旧机梭轴，没花一文钱也顺滑不少：家族+3、往后每年纺绩贴家+60文！', 'good']);
                } else {
                  log.push([wifeName + '体谅手头紧，只点了点头把旧梭子绑紧接着用：保住现钱、体魄+2。', 'good']);
                }
              }
            }
          ]
        });

        pool.push({
          id: 'evt_spouse_illness',
          tag: '家室冷暖',
          title: '寒冬劳累·' + wifeName + '风寒卧病',
          scene: '入冬连日阴湿，' + wifeName + '冒雨奔波受了寒，入夜发起高热咳得直不起腰。屋里冷灶冰锅，请镇上郎中开好药是一笔不小开销，但硬扛又怕落下病根。',
          choices: [
            {
              label: '立刻请城里良医诊脉抓三副好药细心煎服',
              cost: '铜钱-220',
              effect: wifeName + '很快痊愈不落病根，夫妻情深（家族+6）',
              can: function (st) { return (st.铜钱 || 0) >= 220; },
              why: '铜钱不足220文',
              run: function (st, log) {
                spendCopperSafe(st, 220);
                st.家族 = clamp((st.家族 || 0) + 6, 0, 100);
                recordChronicle(st, isFemSp ? '延医护夫' : '延医护妻', spRole + wifeName + '冬夜病重，倾囊请良医调治痊愈。', generation);
                log.push(['连喝三副汤药出了透汗，' + wifeName + '退了烧，紧握你的手连声道谢：铜钱-220、家族+6。', 'good']);
              }
            },
            {
              label: '买两副寻常姜桂草药，自己守夜熬粥照料',
              cost: '铜钱-60·体魄-4',
              effect: '省下大半药费，家族+3',
              can: function (st) { return (st.铜钱 || 0) >= 60; },
              why: '铜钱不足60文',
              run: function (st, log) {
                spendCopperSafe(st, 60);
                st.体魄 = clamp((st.体魄 || 0) - 4, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                log.push(['你在灶前守了两夜火，虽然熬得眼圈发青，好在' + wifeName + '慢慢缓过来了：铜钱-60、体魄-4、家族+3。', 'good']);
              }
            },
            {
              label: '手头实在拮据，只熬红糖生姜汤硬扛过去',
              cost: '无支出',
              effect: '体魄-2、家族-3，' + spRole + '落了点体弱病根',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) - 2, 0, 100);
                st.家族 = clamp((st.家族 || 0) - 3, 0, 100);
                if (st._cast && st._cast.wife) st._cast.wife.bodyCost = (st._cast.wife.bodyCost || 0) - 40;
                log.push(['病拖了半月才勉强下床，自此入冬总爱咳嗽：体魄-2、家族-3。', 'bad']);
              }
            }
          ]
        });

        pool.push({
          id: 'evt_spouse_inlaws',
          tag: '姻亲急难',
          title: inlawHome + '遭旱颗粒无收，' + inlawKin + '登门借急',
          scene: '秋收刚过，' + wifeName + '的弟弟满脚泥泞找上门，说' + inlawHome + '高田遭旱绝收，连过冬口粮都没着落，红着脸求借三百文（或一石米）渡过年关。' + wifeName + '站在门后没作声，只是眉头紧锁。',
          choices: [
            {
              label: '匀出三百文（或一石存米）帮衬' + inlawHome + '过冬',
              cost: '铜钱-300（或存米-1）',
              effect: '家族+7，姻亲感念深厚（晚年留人情回响）',
              can: function (st) { return (st.铜钱 || 0) >= 300 || (st.存米 || 0) >= 1; },
              why: '铜钱不足300文且存米不足1石',
              run: function (st, log) {
                if (spendCopperSafe(st, 300)) {
                  log.push(['你数出三百文塞给' + inlawKin + '带回买粮：铜钱-300、家族+7，' + wifeName + '感激不已。', 'good']);
                } else {
                  spendRiceSafe(st, 1);
                  log.push(['你亲自帮着装满一石新米让' + inlawKin + '挑回去：存米-1、家族+7，两家亲戚走得更近。', 'good']);
                }
                st.家族 = clamp((st.家族 || 0) + 7, 0, 100);
                st._helpedInlaws = true;
                recordChronicle(st, '周济' + inlawHome, inlawHome + '高田遭旱时慷慨匀资周济，两家姻亲愈发和睦。', generation);
              }
            },
            {
              label: '自家也不宽裕，量力匀八十文略表心意',
              cost: '铜钱-80',
              effect: '保住自家过冬口粮，家族+1',
              can: function (st) { return (st.铜钱 || 0) >= 80; },
              why: '铜钱不足80文',
              run: function (st, log) {
                spendCopperSafe(st, 80);
                st.家族 = clamp((st.家族 || 0) + 1, 0, 100);
                log.push(['你如实摊开自家难处，拿出八十文请' + inlawKin + '带回买粗粮：铜钱-80、家族+1。', 'good']);
              }
            },
            {
              label: '实言自家米缸见底，只能留顿便饭婉拒',
              cost: '无支出',
              effect: '保住现钱与存米，家族-3',
              can: function () { return true; },
              run: function (st, log) {
                st.家族 = clamp((st.家族 || 0) - 3, 0, 100);
                log.push([inlawKin + '低着头吃完一碗糙米饭走了，屋里一连几日都静悄悄的：家族-3。', 'bad']);
              }
            }
          ]
        });
      }

      // ─── 7.8 儿女教养养成与第 2 代真实遗传（严格门控：仅育有子女触发，无子 0 泄漏）───
      if ((S.子数 || 0) + (S.女数 || 0) > 0) {
        var firstChild = (cast && cast.children && cast.children[0]) || { name: '长儿' };
        pool.push({
          id: 'evt_parenting_educate',
          tag: '育儿教养',
          title: '孩儿七八岁开蒙之年·教什么安身立命？',
          scene: '膝下' + firstChild.name + '转眼到了七八岁启蒙的年纪，大眼睛机灵透亮。你在灯下想起自己当年幼年吃的苦、走的路——这一代打算先给后辈打下哪一块底子？这项安排将直接传到下一代起手。',
          choices: [
            {
              label: '咬牙交束脩送去村塾开蒙认字',
              cost: '铜钱-240',
              effect: '家传书香+1、家族+4；下一代出生自带识字启蒙底子！',
              can: function (st) { return (st.铜钱 || 0) >= 240; },
              why: '铜钱不足240文',
              run: function (st, log) {
                spendCopperSafe(st, 240);
                st.家传书香 = (st.家传书香 || 0) + 1;
                st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                st._heirPrep = st._heirPrep || {};
                st._heirPrep.study = 1;
                if (firstChild) firstChild.aspiration = '蒙学开蒙';
                recordChronicle(st, '送儿开蒙', '省吃俭用交足束脩送' + firstChild.name + '入村塾读《三百千》，替下一代铺下书香底子。', generation);
                log.push(['你给' + firstChild.name + '备了新笔墨领去拜过蒙师：铜钱-240、家传书香+1、家族+4（下一代出生将直接继承识字启蒙进度）。', 'good']);
              }
            },
            {
              label: '教他/她跟着学一门篾木算账实用手艺',
              cost: '铜钱-80',
              effect: '家传手艺+1、家族+3；下一代出生自带手艺根底！',
              can: function (st) { return (st.铜钱 || 0) >= 80; },
              why: '铜钱不足80文',
              run: function (st, log) {
                spendCopperSafe(st, 80);
                st.家传手艺 = (st.家传手艺 || 0) + 1;
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                st._heirPrep = st._heirPrep || {};
                st._heirPrep.craft = 1;
                if (firstChild) firstChild.aspiration = '习手艺';
                recordChronicle(st, '传儿手艺', '安排' + firstChild.name + '自幼习篾木账目手艺，盼他荒年不至断炊。', generation);
                log.push(['“荒年饿不死手艺人。”你给孩子置了小刨子与算盘：铜钱-80、家传手艺+1、家族+3（下一代出生将直接继承手艺根底）。', 'good']);
              }
            },
            {
              label: '省下束脩，亲自带下田教看水色、识农时',
              cost: '无支出',
              effect: '家传农事+1、体魄+2；下一代出生自带农事历练！',
              can: function () { return true; },
              run: function (st, log) {
                st.家传农事 = (st.家传农事 || 0) + 1;
                st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
                st._heirPrep = st._heirPrep || {};
                st._heirPrep.farm = 1;
                if (firstChild) firstChild.aspiration = '熟农事';
                recordChronicle(st, '教儿农事', '带着' + firstChild.name + '走田埂识水口，把一家几十年守田的本领手把手传下去。', generation);
                log.push(['清晨露水里你手把手教孩子分清稗草与稻秧：家传农事+1、体魄+2（下一代出生将直接继承农事历练）。', 'good']);
              }
            }
          ]
        });
      }

      if ((S.女数 || 0) > 0) {
        var eldestGirl = (cast && cast.children && cast.children.find(function (c) { return c.sex === '女'; })) || { name: '长女' };
        pool.push({
          id: 'evt_parenting_daughter',
          tag: '儿女婚嫁',
          title: '女儿' + eldestGirl.name + '及笄议嫁·备妆奁',
          scene: '一转眼女儿' + eldestGirl.name + '已到及笄议嫁的年纪，邻乡一户殷实忠厚人家托媒人上门求亲。明代江南素重嫁妆体面，多添一两箱笼体面些，节俭些也能过日子，全看家中手头宽窄。',
          choices: [
            {
              label: '凑银一两（或铜钱六百文）置办木箱棉被银钗体面出嫁',
              cost: '白银-1（或铜钱-600）',
              effect: '家族+8，女儿在婆家腰杆更硬、两家走动亲厚',
              can: function (st) { return (st.白银 || 0) >= 1 || (st.铜钱 || 0) >= 600; },
              why: '白银不足1两且铜钱不足600文',
              run: function (st, log) {
                if (spendSilverSafe(st, 1)) {
                  log.push(['两口朱漆木箱装满新棉被与衣衫，' + eldestGirl.name + '坐上花轿时回头望了你一眼：白银-1两、家族+8。', 'good']);
                } else {
                  spendCopperSafe(st, 600);
                  log.push(['凑齐六百文置办了体面箱笼送' + eldestGirl.name + '出门：铜钱-600、家族+8。', 'good']);
                }
                st.家族 = clamp((st.家族 || 0) + 8, 0, 100);
                if (eldestGirl) eldestGirl.aspiration = '已出嫁';
                recordChronicle(st, '嫁女置妆', '筹办体面嫁妆送女儿' + eldestGirl.name + '出阁，两家结为姻亲。', generation);
              }
            },
            {
              label: '两家商议从简实用，花百八十文置衣被送亲',
              cost: '铜钱-180',
              effect: '家族+3，既不落俗套也不至为面子借债',
              can: function (st) { return (st.铜钱 || 0) >= 180; },
              why: '铜钱不足180文',
              run: function (st, log) {
                spendCopperSafe(st, 180);
                st.家族 = clamp((st.家族 || 0) + 3, 0, 100);
                if (eldestGirl) eldestGirl.aspiration = '已出嫁';
                recordChronicle(st, '简妆嫁女', '与亲家商定从简置办实用衣被送女儿' + eldestGirl.name + '出阁，不背债负。', generation);
                log.push(['亲家亦是实在人，不嫌妆奁简朴，一家人和和气气送了亲：铜钱-180、家族+3。', 'good']);
              }
            }
          ]
        });
      }
      // ─── 7.9 成年战略大决策与同龄参照「王小乙」平行人生重逢（v0.3）───
      if ((S.田亩 || 0) >= 3) {
        pool.push({
          id: 'evt_macro_crop_switch',
          tag: '农商大决策',
          title: '太湖风气渐盛：拨田改种桑棉，还是稳守稻粮？',
          scene: '明代中后期江南太湖一带“改稻种桑棉”渐成风气：桑叶与木棉卖给市镇织户现钱极厚，但若逢水涝或米价飙升，家里缺了自给口粮便得高价籴米。看着名下这 ' + (S.田亩 || 3) + ' 亩田，你今年如何排大局？',
          choices: [
            {
              label: '拨出两亩改种木棉/桑叶，搏市镇织户现钱',
              cost: '押注当年气候与米价',
              effect: climate.id === 'flood' ? '今岁遇涝桑棉受损（仅得铜钱+120，须自备口粮）' : '丰平年大赚市镇现钱（铜钱+460文），但少收自家稻谷',
              can: function () { return true; },
              run: function (st, log) {
                if (climate.id === 'flood') {
                  st.铜钱 = (st.铜钱 || 0) + 120;
                  recordChronicle(st, '改种遇涝', '拨田改种木棉桑叶恰逢春涝，收成大减，见识了商品农业风险。', generation);
                  log.push(['偏巧碰上太湖春涝，棉株泡了水，辛苦一季只换回铜钱+120文：商品农业高收益背后本就藏着天时风险。', 'bad']);
                } else {
                  st.铜钱 = (st.铜钱 || 0) + 460;
                  st.商路门路 = (st.商路门路 || 0) + 1;
                  recordChronicle(st, '稻棉兼营', '顺应江南市镇风气拨田改种桑棉，换得大笔现钱贴补家计。', generation);
                  log.push(['秋后木棉与桑叶卖给镇上布商，实打实数回铜钱+460文，顺带摸熟了市镇行情（商路门路+1）。', 'good']);
                }
              }
            },
            {
              label: '稳守祖法精耕稻麦，先保全家口粮不求人',
              cost: '放弃桑棉高价现钱',
              effect: '存米+2石、农事更扎实，荒年心里不慌',
              can: function () { return true; },
              run: function (st, log) {
                st.存米 = (st.存米 || 0) + 2;
                st.农事历练 = Math.min(6, (st.农事历练 || 0) + 1);
                recordChronicle(st, '稳守稻粮', '不随市面追风改种，踏实精耕稻麦多存两石自家口粮。', generation);
                log.push(['你摇摇头：“手里有粮，米价涨到天上也不慌。”实收存米+2石、农事更稳。', 'good']);
              }
            }
          ]
        });
      }

      pool.push({
        id: 'evt_macro_usury_or_pawn',
        tag: '借贷大决策',
        title: '钱铺放“九出十三归”印子钱：借银周转还是守本自熬？',
        scene: '镇上钱铺掌柜放出风声，愿凭乡邻田契作保借出整银二两周转（实借二两、立据记债三两，俗称“印子钱”）。手头多二两活银能立刻扩业、买农具或应付急用，但利滚利压上田面也是江南农户破家最快的滑坡。',
        choices: [
          {
            label: '咬牙签借据拿整银二两应急/扩业（负债+3两）',
            cost: '负债银+3两（高利）',
            effect: '立刻落袋白银+2两，但往后多年须从家计逐两填债',
            can: function (st) { return (st.负债银 || 0) < 8; },
            why: '旧债已重，钱铺拒放高利贷',
            run: function (st, log) {
              st.白银 = (st.白银 || 0) + 2;
              st.负债银 = Math.round(((st.负债银 || 0) + 3) * 10) / 10;
              recordChronicle(st, '借印子钱', '为应急周转在镇上钱铺借高利白银二两、立据记债三两。', generation);
              log.push(['白花花二两纹银落了袋，借据上却白纸黑字写着三两本息：白银+2两、负债银+3两。', 'bad']);
            }
          },
          {
            label: '婉拒高利印子钱，量入为出硬守家底',
            cost: '无现银入账',
            effect: '不背高利债、家族口碑+4、体魄+2',
            can: function () { return true; },
            run: function (st, log) {
              st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
              st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
              log.push(['你见过太多邻户沾了印子钱丢掉田面的惨状，转身离了钱铺：守住家底，家族+4、体魄+2。', 'good']);
            }
          }
        ]
      });

      pool.push({
        id: 'evt_macro_clan_council',
        tag: '宗族大事',
        title: '族长召议重修祠堂兼扩充宗族义田义塾',
        scene: '秋祭之后，族长在祠堂召齐各房头商议：重修漏雨祠堂并添置几亩族中义田，日后收益专供族内贫寒子弟免束脩入义塾。各房出钱出力全凭自愿，但在宗族里的体面与话语权，往往就看这一回。',
        choices: [
          {
            label: '慷慨捐铜钱三百文（或存米一石）助建义田义塾',
            cost: '铜钱-300（或存米-1）',
            effect: '家族声望+10、家传书香+1，大幅稳固后辈进宗族义塾之资',
            can: function (st) { return (st.铜钱 || 0) >= 300 || (st.存米 || 0) >= 1; },
            why: '铜钱不足300文且存米不足1石',
            run: function (st, log) {
              if (spendCopperSafe(st, 300)) {
                log.push(['你当场认捐三百文入族中义田公账，族老连声称赞：铜钱-300、家族+10、家传书香+1。', 'good']);
              } else {
                spendRiceSafe(st, 1);
                log.push(['你捐出一石新米充作义塾束脩粮，族中上下刮目相看：存米-1、家族+10、家传书香+1。', 'good']);
              }
              st.家族 = clamp((st.家族 || 0) + 10, 0, 100);
              st.家传书香 = (st.家传书香 || 0) + 1;
              recordChronicle(st, '捐助义塾', '宗族扩建义田义塾时慷慨解囊，既厚族望亦泽被后辈。', generation);
            }
          },
          {
            label: '不硬充大户，自告奋勇替祠堂核账监工出力',
            cost: '体魄-4',
            effect: S.识字 ? '识字懂账赢得全族敬重（家族+7）' : '出力搬砖监工得家族+4',
            can: function () { return true; },
            run: function (st, log) {
              st.体魄 = clamp((st.体魄 || 0) - 4, 0, 100);
              var fg = st.识字 ? 7 : 4;
              st.家族 = clamp((st.家族 || 0) + fg, 0, 100);
              log.push([st.识字 ? '你替祠堂把砖瓦工料账算得一清二楚，省下不少虚报：体魄-4、家族+7。' : '你撸起袖子连帮五天搬砖砌墙，族里都记你实诚：体魄-4、家族+4。', 'good']);
            }
          },
          {
            label: '实言自家锅火紧巴，只随例行祭拜不出份子',
            cost: '无支出',
            effect: '保住自家现金与存米，家族-2',
            can: function () { return true; },
            run: function (st, log) {
              st.家族 = clamp((st.家族 || 0) - 2, 0, 100);
              log.push(['你如实说明自家账紧，族长虽无责备，几家殷实堂房神色却淡了些：家族-2。', 'bad']);
            }
          }
        ]
      });

      if (!S.妻室 && phase === 'family' && (S.年龄 || 25) <= 44 && S.道派 !== '武当全真派') {
        var isFemUrge = S.性别 === '女';
        var urgeDesc = S.功名进阶 === '举人' || S.生员身份
          ? '你如今已有功名在身，亲族长辈和镇上王媒婆几乎天天登门催婚，今日又领着邻乡殷实人家的庚帖前来提亲。'
          : ((S.童试层级 || 0) >= 1
            ? '你已过' + ((S.童试层级 || 0) >= 2 ? '府试' : '县试') + '又到' + (S.年龄 || 30) + '岁年纪，原籍叔伯与媒婆隔三差五托人来催婚，今日递来一户邻村自耕农家的庚帖，说对方看中你读书本分。'
            : '你已' + (S.年龄 || 30) + '岁仍独身一人，亲戚邻里逢节必催婚。镇上媒婆今日登门说合了一户邻村勤俭人家，问你肯不肯趁早立室成家。');
        pool.push({
          id: 'evt_adult_urge_marriage',
          tag: '岁时催婚',
          title: '亲族催婚 · 媒婆递来邻乡庚帖',
          scene: urgeDesc,
          choices: [
            {
              label: isFemUrge ? '应下这门亲事，备一份嫁妆简礼成婚' : '应下这门亲事，备一份薄聘立室成家',
              cost: '白银-1 或 铜钱-500',
              effect: '正式成婚（' + (isFemUrge ? '夫家礼金' : '妻带奁产') + '+400文、家族+8），开启夫妻共担家计与育儿人生',
              can: function (st) { return (st.白银 || 0) >= 1 || (st.铜钱 || 0) >= 500; },
              why: '白银不足1两且铜钱不足500文',
              run: function (st, log) {
                if ((st.白银 || 0) >= 1) {
                  st.白银 -= 1;
                } else {
                  spendCopperSafe(st, 500);
                }
                st.妻室 = true;
                st.婚配路径 = '壮年应媒成婚';
                st._marriageAtAge = st.年龄 || 30;
                st.铜钱 = (st.铜钱 || 0) + 400;
                st.家族 = clamp((st.家族 || 0) + 8, 0, 100);
                if ((st.年龄 || 30) <= 38 && (st.子数 || 0) === 0 && (st.女数 || 0) === 0) {
                  st.子数 = 1;
                  if ((st.年龄 || 30) <= 34) st.女数 = 1;
                }
                ensureCast(st, generation);
                recordChronicle(st, '壮年应媒成家', (st.年龄 || 30) + '岁时应亲族媒妁之言立室成家，夫妻共撑锅火。', generation);
                log.push(['你应下这门亲事，简礼成婚：' + (st.性别 === '女' ? '夫家礼金' : '妻带奁产') + '铜钱+400、家族+8，自此夫妻携手共担家计。', 'good']);
              }
            },
            {
              label: '先礼貌留个话头，等考中功名或清掉旧债再正式下聘',
              cost: '无支出',
              effect: '家族+2，后续主动「托媒说亲」成算永久+10%',
              can: function () { return true; },
              run: function (st, log) {
                st.家族 = clamp((st.家族 || 0) + 2, 0, 100);
                st._adultMatchBonus = Math.min(0.30, (st._adultMatchBonus || 0) + 0.10);
                log.push(['你请媒婆喝了盏粗茶，言明待家底更稳些便正式托她做媒：家族+2，往后主动托媒说亲成算+10%。', 'good']);
              }
            },
            {
              label: '婉拒媒人，明言自己安心独身过活',
              cost: '无支出',
              effect: '体魄+2、家族-1（尊重独身意愿，不强迫成婚）',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) + 2, 0, 100);
                st.家族 = clamp((st.家族 || 0) - 1, 0, 100);
                log.push(['你坦然谢绝媒人，言明一人过活清静自在；亲戚虽嘀咕两句，也只得由你：体魄+2、家族-1。', 'good']);
              }
            }
          ]
        });
      }

      if (cast && cast.peer) {
        pool.push({
          id: 'evt_peer_wangxiaoyi_mid',
          tag: '同龄参照',
          title: '镇上茶肆偶遇同里同龄人王小乙',
          scene: '昔日同里同甲的王小乙与你同龄，十六岁那年他走了「' + cast.peer.track + '」。如今两人都过而立，在镇上小茶肆对坐一壶粗茶，说起这些年各自撞过的坎、错过的机缘，并无谁高谁低，只有两条活路各自沉甸甸的实账。席间他提及手里正缺一笔二百文急周转，也愿把他那一行摸熟的门道讲给你听。',
          choices: [
            {
              label: '拿出二百文仗义帮他周转，顺带请教他那行的门路',
              cost: '铜钱-200',
              effect: '城里/商路门路+1、家族+4，留下一段半生深交（晚年回响）',
              can: function (st) { return (st.铜钱 || 0) >= 200; },
              why: '铜钱不足200文',
              run: function (st, log) {
                spendCopperSafe(st, 200);
                st.城里门路 = (st.城里门路 || 0) + 1;
                st.家族 = clamp((st.家族 || 0) + 4, 0, 100);
                st._helpedWangXiaoyi = true;
                if (st._cast && st._cast.peer) {
                  st._cast.peer.trust = clamp((st._cast.peer.trust || 60) + 20, 0, 100);
                }
                recordChronicle(st, '周济王小乙', '中年与走「' + cast.peer.track + '」的同龄人王小乙重逢，出二百文助其周转并互换门道。', generation);
                log.push(['你数出二百文推过茶桌，王小乙郑重记下并把他这些年看行情防坑的窍门倾囊相授：铜钱-200、城里门路+1、家族+4。', 'good']);
              }
            },
            {
              label: '各自吐露甘苦、互道珍重，不谈银钱往来',
              cost: '无支出',
              effect: '保住现钱，体魄+3、家族+2',
              can: function () { return true; },
              run: function (st, log) {
                st.体魄 = clamp((st.体魄 || 0) + 3, 0, 100);
                st.家族 = clamp((st.家族 || 0) + 2, 0, 100);
                log.push(['一壶粗茶喝到日头偏西，两人各自拎着篮子回各自的日子里去：体魄+3、家族+2。', 'good']);
              }
            }
          ]
        });
      }
    }

    // ─── 8. 晚年（elder）故人重逢与回响 ───
    if (phase === 'elder') {
      var reunionTitle, reunionScene, reunionSilver = 0, reunionCopper = 0, reunionRice = 0;
      if (S._helpedWangXiaoyi && cast && cast.peer) {
        reunionTitle = '同龄故人王小乙白发登门还当年茶肆情';
        reunionScene = '当年走「' + cast.peer.track + '」的同里同龄人王小乙如今也已两鬓霜白。趁重阳风清，他特意提着一坛绍兴黄酒、捧着三百五十文铜钱来寻你：“当年茶肆里你那二百文帮我顶过了一关，今日两个老伙计再喝一碗，不算谁赢了谁，都算熬过来了。”';
        reunionCopper = 350;
      } else if (S._helpedMerchantClient) {
        reunionTitle = '苏州老主顾后人千里还旧银';
        reunionScene = '当年遭火灾向你赊过货的苏州布商早已过世，他儿子如今把铺子重振起来，竟按旧账簿一路寻到江南乡下，捧着二两白银和一盒点心登门还当年雪中送炭之情。';
        reunionSilver = 2;
      } else if (S._helpedInlaws && S.妻室) {
        reunionTitle = '妻弟后辈载米送绸感念当年旱年一助';
        reunionScene = '当年高田遭旱向你借急的岳家早已缓过气来。如今妻侄接了家业，趁重阳挑来一石上好新米与两百五十文礼钱，说老丈人生前常念叨“落难时是姑父拉了一把”。';
        reunionRice = 1; reunionCopper = 250;
      } else if (S._helpedNeighborRice) {
        reunionTitle = '吴家后辈挑着新米登门还当年荒春情';
        reunionScene = '当年幼年荒春时你悄悄把半块窝头塞给小娃的吴大婶家，如今后辈也在圩里立住了脚。重阳前后，吴家儿子挑来一石上好新米与两百文酒钱，念叨着老娘临终前叮嘱“莫忘东邻一饭之恩”。';
        reunionRice = 1; reunionCopper = 200;
      } else if (route.indexOf('读书') >= 0) {
        reunionTitle = '当年乡馆同窗路过故里登门叙旧';
        reunionScene = '昔日同在刘塾师门下苦读的一位老友，如今在外县教谕任满归乡，特意绕道来寻你。两鬓霜白的两个老人对坐喝了一壶粗茶，临别他留下三百文润笔礼，托你帮他家幼童评几篇启蒙字。';
        reunionCopper = 300;
      } else if (route.indexOf('学徒') >= 0 || route.indexOf('徽商') >= 0) {
        reunionTitle = '旧铺少东家派人结回一笔陈年尾账';
        reunionScene = '城中旧铺整理几十年前的陈账，少东家翻出你早年经手的一笔零星尾款，特意托脚夫捎来二百六十文现钱和两包茶叶，说一句“老伙计当年账目最清楚”。';
        reunionCopper = 260;
      } else {
        reunionTitle = '村中老邻拎着新酿黄酒来叙半生旧事';
        reunionScene = '秋风起，和你一起在田埂上扛过水车、躲过差票的老邻晃晃悠悠提来一坛自酿米酒和一篮新藕。两个人掰着手指头算起这几十年谁家起楼、谁家典田，竟一晃已是白头。';
        reunionCopper = 150;
      }
      pool.push({
        id: 'evt_elder_reunion',
        tag: '晚年回音',
        title: reunionTitle,
        scene: reunionScene,
        choices: [
          {
            label: '欣然收下，留故人吃一顿家常便饭',
            cost: '无支出',
            effect: (reunionSilver ? ('白银+' + reunionSilver + '两 ') : '') + (reunionRice ? ('存米+' + reunionRice + '石 ') : '') + (reunionCopper ? ('铜钱+' + reunionCopper + '文 ') : '') + '体魄+4、家族+5',
            can: function () { return true; },
            run: function (st, log) {
              if (reunionSilver) {
                st.白银 = (st.白银 || 0) + reunionSilver;
                if ((st.未回款银 || 0) > 0) st.未回款银 = Math.max(0, st.未回款银 - reunionSilver);
              }
              if (reunionRice) st.存米 = (st.存米 || 0) + reunionRice;
              if (reunionCopper) st.铜钱 = (st.铜钱 || 0) + reunionCopper;
              st.体魄 = clamp((st.体魄 || 0) + 4, 0, 100);
              st.家族 = clamp((st.家族 || 0) + 5, 0, 100);
              recordChronicle(st, '晚年故人', reunionTitle + '，半生人情在垂暮之年泛起回响。', generation);
              log.push(['一顿家常酒菜吃得满屋暖意，半生奔波里难得的回音落在了实处：体魄+4、家族+5。', 'good']);
            }
          },
          {
            label: '只收心意、将礼金转给族中/晚辈作纸墨口粮',
            cost: '转赠晚辈',
            effect: '家族+9、体魄+5，替下一代攒厚一层乡里口碑',
            can: function () { return true; },
            run: function (st, log) {
              st.家族 = clamp((st.家族 || 0) + 9, 0, 100);
              st.体魄 = clamp((st.体魄 || 0) + 5, 0, 100);
              recordChronicle(st, '散财厚族', '晚年故人来访致礼，将礼金尽数转赠晚辈与乡邻，只留清名。', generation);
              log.push(['你笑说自己一把年纪用不着多少现钱，转手分给了' + (((st.子数 || 0) > 0 || (st.女数 || 0) > 0) ? '家中晚辈' : '族中晚辈') + '与邻里幼童：家族+9、体魄+5。', 'good']);
            }
          }
        ]
      });
    }

    // ── v0.4 三条高上限路线专属历史世事风波 ──
    if ((phase === 'venture' || phase === 'family') && ((S.路线 || '').indexOf('市镇创业') >= 0 || (S.工坊规模 || 0) >= 1)) {
      pool.push({
        id: 'evt_venture_longqing_sea',
        tag: '市镇大潮',
        title: '隆庆开关·月港海商来镇收丝布',
        scene: '福建月港开海禁的消息传遍太湖丝市！几位带着满箱墨西哥番银的海商行脚来到镇上，愿出高价现银急收一批上等湖丝棉布，但限十日内凑齐，极耗人力与本钱。',
        choices: [
          {
            label: '咬牙垫本赶工接下海商急单（白银-1或铜钱-800，搏番银厚利）',
            cost: '白银-1或铜钱-800 · 体魄-4',
            effect: '白银+3两、商脉口碑+2、家族+4',
            can: function (st) { return (st.白银 || 0) >= 1 || (st.铜钱 || 0) >= 800; },
            run: function (st, log) {
              if ((st.白银 || 0) >= 1) st.白银 -= 1;
              else st.铜钱 = Math.max(0, (st.铜钱 || 0) - 800);
              st.白银 = (st.白银 || 0) + 3;
              st.商脉口碑 = (st.商脉口碑 || 0) + 2;
              st.体魄 = clamp((st.体魄 || 50) - 4, 0, 100);
              st.家族 = clamp((st.家族 || 50) + 4, 0, 100);
              recordChronicle(st, '赶接海商急单', '隆庆开海禁后亲接月港海商丝布大单，十日昼夜赶工挣回三两雪花番银，在市镇行帮名声大噪。', generation);
              log.push(['你连夜调度织工赶出头批上等货色，海商验货大喜当场付清番银：净增厚利、商脉口碑+2、家族+4！', 'good']);
            }
          },
          {
            label: '稳健分包给行帮熟人，只抽一成居间牙佣',
            cost: '无本钱风险',
            effect: '铜钱+280文、商脉口碑+1',
            can: function () { return true; },
            run: function (st, log) {
              st.铜钱 = (st.铜钱 || 0) + 280;
              st.商脉口碑 = (st.商脉口碑 || 0) + 1;
              log.push(['你不贪急利，把海商急单转手分给镇上熟识机户，稳稳抽得牙佣铜钱+280、商脉口碑+1。', 'good']);
            }
          }
        ]
      });
    }

    if ((phase === 'daoist' || phase === 'family') && (S.路线 || '').indexOf('方外修道') >= 0) {
      pool.push({
        id: 'evt_daoist_jiajing_edict',
        tag: '方外风云',
        title: '江南伏夏大旱·乡绅请道长登坛祈雨',
        scene: '连月赤日炎炎，河港见底，县里乡绅与里老捧着香烛仪仗登门，恳请你设坛斋醮祈雨。若坛上恰逢阵雨，合县尊为神仙活道；若祈雨无果，难免遭人议论。',
        choices: [
          {
            label: '观天象察风湿，顺势登坛祈雨济苍生',
            cost: '体魄-4',
            effect: '道行+2、道誉+3、香火铜钱+360文、家族+5',
            can: function () { return true; },
            run: function (st, log) {
              st.道行 = (st.道行 || 0) + 2;
              st.道誉 = (st.道誉 || 0) + 3;
              st.铜钱 = (st.铜钱 || 0) + 360;
              st.体魄 = clamp((st.体魄 || 50) - 4, 0, 100);
              st.家族 = clamp((st.家族 || 50) + 5, 0, 100);
              recordChronicle(st, '登坛祈雨应验', '江南大旱时察云气观风向登坛斋醮，三日果降甘霖，十里八乡尊为得道高真。', generation);
              log.push(['你先观江南湖上湿云起势，再开坛斋戒三日，果见雷雨倾盆！乡绅大喜奉香火铜钱+360、道行+2、道誉+3、家族+5！', 'good']);
            }
          },
          {
            label: '婉拒祈雨虚名，转而施发解暑草药与组织开渠',
            cost: '体魄-2',
            effect: '道行+1、道誉+2、家族+6、体魄+2',
            can: function () { return true; },
            run: function (st, log) {
              st.道行 = (st.道行 || 0) + 1;
              st.道誉 = (st.道誉 || 0) + 2;
              st.家族 = clamp((st.家族 || 50) + 6, 0, 100);
              recordChronicle(st, '旱年施药救民', '大旱之年不逞符水虚名，熬清暑草药施救乡民，远近传颂德行。', generation);
              log.push(['你直言“天时难强求，救人先救眼前苦”，在观前支起大锅施送解暑汤药：道行+1、道誉+2、家族+6。', 'good']);
            }
          }
        ]
      });
    }

    if ((phase === 'military' || phase === 'family') && (S.路线 || '').indexOf('抗倭投军') >= 0) {
      pool.push({
        id: 'evt_military_qi_jiguang',
        tag: '东南海防',
        title: '戚家军老教头过境募练鸳鸯阵',
        scene: '东南倭患正炽，朝廷调戚继光部老教头南来江南水网整训乡勇卫兵，专授狼筅、长枪、藤牌十二人鸳鸯阵法。入营加训极苦，却能学到真能保命立功的实战硬本事。',
        choices: [
          {
            label: '咬牙入营跟训一月，吃透鸳鸯阵配合',
            cost: '体魄-6',
            effect: '武艺+3、军纪+2、军功+2、赏银+1两',
            can: function () { return true; },
            run: function (st, log) {
              st.武艺 = (st.武艺 || 0) + 3;
              st.军纪 = (st.军纪 || 0) + 2;
              st.军功 = (st.军功 || 0) + 2;
              st.白银 = (st.白银 || 0) + 1;
              st.体魄 = clamp((st.体魄 || 50) - 6, 0, 100);
              recordChronicle(st, '习成鸳鸯阵法', '随戚家军老教头苦练狼筅长枪鸳鸯阵一月，大阅校场夺魁得赏银一两。', generation);
              log.push(['你在泥水里硬扛一个月严训，校场大阅脱颖而出：武艺+3、军纪+2、军功+2、赏银+1两、体魄-6！', 'good']);
            }
          },
          {
            label: '留守本汛护乡里，顺带替军营抄造兵册军粮账',
            cost: '体魄-2',
            effect: '铜钱+240文、军纪+1、家族+4',
            can: function () { return true; },
            run: function (st, log) {
              st.铜钱 = (st.铜钱 || 0) + 240;
              st.军纪 = (st.军纪 || 0) + 1;
              st.家族 = clamp((st.家族 || 50) + 4, 0, 100);
              st.体魄 = clamp((st.体魄 || 50) - 2, 0, 100);
              log.push(['你主动协办本汛粮草名册与守卡巡防：补贴月饷铜钱+240、军纪+1、家族+4。', 'good']);
            }
          }
        ]
      });
    }

    return pool;
  }

  function pickWorldEvent(S, phase, generation, opts) {
    if (!S) return null;
    if (!Array.isArray(S._seenWorldEvents)) S._seenWorldEvents = [];
    var pool = buildWorldEventPool(S, phase, generation).filter(function (ev) {
      return S._seenWorldEvents.indexOf(ev.id) < 0;
    });
    if (!pool.length) return null;
    var priorityBirth = pool.filter(function (ev) { return ev.id === 'evt_newlywed_childbirth'; })[0];
    if (priorityBirth) return priorityBirth;
    var seed = worldSeedOf(S, generation) + '|ev|' + phase + '|' + (S.年龄 || 1) + '|' + S._seenWorldEvents.length + '|' + ((opts && opts.salt) || '');
    return pickByHash(pool, seed);
  }

  // ── 理性中年跨年家计平衡（根治 299 石米 / 32,512 文铜钱 / 怀巨款不还债 Bug）──
  function settleHiddenLifecycleYear(S, phase, generation, policy, helpers) {
    var cast = ensureCast(S, generation);
    var climate = getYearClimate(S, generation);
    var route = String(S.路线 || '');
    var isMil = S.户籍类型 === '军籍';
    var notes = [];
    // 新婚延迟生育兜底：若跨过婚后第2年仍未触发临盆弹窗，自动自然结算添丁，避免永远卡在0男0女
    if (S.妻室 && S._newlywedPendingBirth && (S.子数 || 0) === 0 && (S.女数 || 0) === 0 && Number(S.年龄 || 0) >= Number(S._marriageAtAge || 20) + 2) {
      var hAge = Number(S.年龄 || 28);
      var hSeed = worldSeedOf(S, generation) + '|hidden-birth|' + hAge;
      var hAff = (Number(S.夫妻情分) || 60) >= 75 ? 0.08 : 0;
      var hSons = hAge <= 36 ? (hashNum(hSeed + '|s') < (0.62 + hAff) ? 1 : 0) : (hashNum(hSeed + '|s') < (0.42 + hAff) ? 1 : 0);
      var hDaus = hashNum(hSeed + '|d') < 0.45 ? 1 : 0;
      if (hAge <= 34 && hSons === 0 && hDaus === 0) hDaus = 1;
      S._newlywedPendingBirth = false;
      S._justBornAge = hAge;
      S.子数 = hSons;
      S.女数 = hDaus;
      cast = ensureCast(S, generation);
      if (hSons + hDaus > 0) {
        notes.push('婚后喜添' + hSons + '男' + hDaus + '女');
        recordChronicle(S, hSons > 0 ? '婚后添丁' : '喜得千金', hAge + '岁时家中添丁，育成' + hSons + '男' + hDaus + '女。', generation);
      }
    }
    var kids = Math.max(0, Math.floor(S.子数 || 0)) + Math.max(0, Math.floor(S.女数 || 0));
    var mouths = (S.妻室 ? 2 : 1) + kids;
    // 明代江南“男耕女织”：已婚家庭妻室纺绩织布与操持家计能稳补一笔日常家用；
    // 儿女长至半大（主角约36岁后）也能下田帮耕或做零活分担家计，不会25年一直只吃不干。
    var wifeBaseHelp = S.妻室 ? 520 : 0;
    var wifeHarmonyBonus = (S.妻室 && (Number(S.夫妻情分) || 0) >= 75) ? 80 : 0;
    var grownKidsHelpCopper = (kids > 0 && Number(S.年龄 || 30) >= 36) ? (Math.min(2, kids) * 240) : 0;
    var wifeCopper = wifeBaseHelp + wifeHarmonyBonus + ((cast && cast.wife) ? (cast.wife.copperBonus + cast.wife.bodyCost) : 0);
    var wifeRice = (cast && cast.wife) ? cast.wife.riceBonus : 0;
    notes.unshift(climate.era + '（' + climate.tag + '·' + climate.name + '）');
    if (wifeHarmonyBonus > 0) notes.push('夫妻同心持家增收+80文');

    // 1. 按路线与田产计算当年真实总产与净收（严格有界，五路与婚育/单身均保持明代江南合理量级）
    var riceIn = 0;
    var copperIn = 0;
    var tian = Math.max(0, Number(S.田亩 || 0));

    if (route.indexOf('留乡佃田') >= 0 || S.委托营生 === '分得薄田自耕') {
      // 明代江南薄田扣完地租/官粮后净余有限：普通 3~4 亩佃户胜在口粮稳当、不易饿肚，但现银积累慢于商/匠；
      // 唯有自有 8 亩以上的殷实自耕户才能连年多留余粮换银。
      var effectiveMu = Math.max(2, Math.min(10, tian || 3));
      var baseRice = Math.max(1, Math.min(2, Math.floor(effectiveMu * 0.35))) + (effectiveMu >= 8 ? 1 : 0);
      var familyFarmRice = (S.妻室 && Number(S.年龄 || 30) >= 36 && kids > 0) ? 1 : 0;
      riceIn = Math.max(1, baseRice + familyFarmRice + climate.riceMod + wifeRice);
      copperIn = 280 + Math.round(climate.copperMod * 0.5) + wifeCopper + Math.round(grownKidsHelpCopper * 0.45) + (effectiveMu > 5 ? (effectiveMu - 5) * 90 : 0);
      if (policy === '挣钱') copperIn += 90;
    } else if (route.indexOf('受雇') >= 0) {
      // 雇工靠工钱买米过活：正常年纯工钱约 1480~1760 文，配妻室纺绩与半大子女帮工可稳住温饱
      copperIn = 1480 + climate.copperMod + wifeCopper + grownKidsHelpCopper + (S.技艺 !== '无' ? 180 : 0) + ((S.雇工历练 || 0) >= 3 ? 120 : 0);
      riceIn = (tian > 0 ? 1 : 0) + wifeRice;
    } else if (route.indexOf('入城学徒') >= 0) {
      var settledShop = S.学徒去向 === '留店伙计' || S.学徒去向 === '店铺做工';
      copperIn = (settledShop ? 1700 : 1480) + climate.copperMod + wifeCopper + grownKidsHelpCopper + (S.识字 ? 140 : 0);
      riceIn = (S.委托租谷 > 0 ? Math.min(2, S.委托租谷) : 0) + wifeRice;
    } else if (route.indexOf('徽商') >= 0) {
      // 商路波动更大：丰平年回现显著高于农路，倭警/灾年易滞账
      var merchSwing = climate.id === 'wokou' ? -360 : (climate.id === 'bumper' ? 460 : 0);
      copperIn = 1860 + merchSwing + climate.copperMod + wifeCopper + grownKidsHelpCopper + Math.min(380, (S.商信誉 || 0) * 50);
      riceIn = (S.委托租谷 > 0 ? Math.min(2, S.委托租谷) : 0) + wifeRice;
      // 商路若账上有未回款，正常年份偶可追回 1 两
      if ((S.未回款银 || 0) > 0 && hashNum(worldSeedOf(S, generation) + '|rec|' + S.年龄) < 0.35) {
        S.未回款银 = Math.max(0, S.未回款银 - 1);
        S.白银 = (S.白银 || 0) + 1;
        S.累计回钱银 = (S.累计回钱银 || 0) + 1;
        notes.push('追回旧年商账白银1两');
      }
    } else if (route.indexOf('市镇创业') >= 0 || (S.工坊规模 || 0) >= 1) {
      var scale = Math.max(1, Number(S.工坊规模 || 1));
      copperIn = 1550 + scale * 320 + Math.min(400, (S.商脉口碑 || 0) * 45) + climate.copperMod + wifeCopper + grownKidsHelpCopper;
      riceIn = (tian > 0 ? 1 : 0) + wifeRice;
      if (scale >= 3 && climate.id !== 'wokou') {
        S.白银 = (S.白银 || 0) + Math.min(2, scale - 2);
        notes.push('市镇工坊年度净利折银+' + Math.min(2, scale - 2) + '两');
      }
    } else if (route.indexOf('方外修道') >= 0) {
      copperIn = 1350 + Math.min(600, (S.道行 || 0) * 55 + (S.道誉 || 0) * 40) + (S.敕封真人 ? 500 : 0) + wifeCopper;
      riceIn = (tian > 0 ? 1 : 0) + wifeRice;
      if (S.敕封真人) {
        S.白银 = (S.白银 || 0) + 1;
        notes.push('朝廷敕封真人年例供奉白银+1两');
      }
    } else if (route.indexOf('抗倭投军') >= 0) {
      var milRankBonus = S.军阶 === '抗倭守备' ? 750 : (S.军阶 === '卫所百户' ? 480 : (S.军阶 === '总旗' ? 280 : 140));
      copperIn = 1480 + milRankBonus + climate.copperMod + wifeCopper + grownKidsHelpCopper;
      riceIn = (tian > 0 ? 1 : 0) + wifeRice;
    } else {
      // 读书应举（塾馆教读 / 抄写 / 生员优免）
      copperIn = (S.生员身份 ? 1800 : 1500) + climate.copperMod + wifeCopper + grownKidsHelpCopper;
      riceIn = (S.委托租谷 > 0 ? Math.min(2, S.委托租谷) : 0) + wifeRice;
    }

    // 1.5 幼年四维属性、户籍制度与功名在中年跨年中的全周期持续实效（消灭死属性）
    if ((S.农事历练 || 0) >= 3 && (climate.id === 'flood' || climate.id === 'drought') && (route.indexOf('留乡佃田') >= 0 || S.委托营生 === '分得薄田自耕' || tian > 0)) {
      riceIn += 1;
      notes.push('农活扎实灾年多保住1石粮');
    }
    if (S.技艺 && S.技艺 !== '无' && route.indexOf('受雇') < 0) {
      var craftMidGain = (S.技艺进度 || 0) >= 4 ? 180 : 140;
      copperIn += craftMidGain;
      notes.push('农闲凭' + ((S.技艺进度 || 0) >= 4 ? '纯熟手艺' : '手艺') + '贴家+' + craftMidGain + '文');
    }
    if (S.识字 && climate.id === 'levy') {
      copperIn += 100;
      notes.push('识字核账避开糊涂折银+100文');
    }
    if (S.功名进阶 === '廪生') {
      riceIn += 1;
      notes.push('廪膳生官给廪米折补+1石');
    } else if (S.功名进阶 === '举人') {
      copperIn += 280;
      notes.push('举人乡里教读礼仪+280文');
    }
    if (S.户籍类型 === '匠籍') {
      copperIn += 180;
      notes.push('市镇作坊熟活贴家+180文');
    }

    // 2. 年度刚性生活支出（盐油布药、农具房舍岁修、里甲零差；军户军装、匠籍班匠银、大户里甲折银；家务历练省碎耗）
    var isArtisan = S.户籍类型 === '匠籍';
    var banjiangSilverCopper = isArtisan ? (climate.id === 'levy' ? 450 : 180) : 0;
    var landownerLevyExtra = (tian >= 8 && climate.id === 'levy') ? 140 : 0;
    var annualLivingCopper = 400 + (S.妻室 ? 160 : 0) + Math.min(4, kids) * 85 + (isMil ? 120 : 0) + banjiangSilverCopper + landownerLevyExtra;
    if (banjiangSilverCopper > 0) notes.push('纳班匠折银-' + banjiangSilverCopper + '文');
    if (landownerLevyExtra > 0) notes.push('田厚里甲折银加耗-' + landownerLevyExtra + '文');
    if ((S.家务历练 || 0) >= 6) {
      annualLivingCopper = Math.max(260, annualLivingCopper - 140);
      notes.push('持家有道省下碎耗140文');
    } else if ((S.家务历练 || 0) >= 3) {
      annualLivingCopper = Math.max(260, annualLivingCopper - 80);
      notes.push('家务麻利省下碎耗80文');
    }
    if (S.功名进阶 === '举人' || S.敕封真人 || S.军阶 === '抗倭守备') annualLivingCopper = Math.max(220, annualLivingCopper - 180); // 举人/敕封真人/守备免正杂差徭
    else if (S.生员身份 || S.优免启用) annualLivingCopper = Math.max(280, annualLivingCopper - 100); // 生员优免二丁差役
    var netCopper = copperIn - annualLivingCopper;

    S.存米 = Math.max(0, (S.存米 || 0) + Math.max(0, riceIn));
    if (netCopper >= 0) {
      S.铜钱 = (S.铜钱 || 0) + netCopper;
    } else {
      var deficitCopper = -netCopper;
      if ((S.铜钱 || 0) >= deficitCopper) {
        S.铜钱 -= deficitCopper;
      } else {
        var remainDef = deficitCopper - (S.铜钱 || 0);
        S.铜钱 = 0;
        var needSilver = Math.ceil(remainDef / 1000);
        if ((S.白银 || 0) >= needSilver) {
          S.白银 -= needSilver;
        } else {
          var debtAdd = needSilver - (S.白银 || 0);
          S.白银 = 0;
          // 乡里普通人家债台已高（≥10两）时债主不再无限放贷，只得勒紧裤带缩衣节食硬熬
          if ((S.负债银 || 0) < 10) {
            var actualDebt = Math.min(debtAdd, Math.max(1, 10 - Math.floor(S.负债银 || 0)));
            S.负债银 = Math.round(((S.负债银 || 0) + actualDebt) * 10) / 10;
            notes.push('入不敷出新借旧债' + actualDebt + '两');
          } else {
            S.体魄 = clamp((S.体魄 || 50) - 2, 20, 95);
            notes.push('债重难借只得缩衣节食熬过');
          }
        }
      }
    }

    // 3. 全家年度口粮扣除（成人约1石/年，幼童折半并辅以杂粮菜蔬，上限3石主粮；独身1石）
    var needRice = Math.max(1, Math.min(3, (S.妻室 ? 2 : 1) + Math.floor((kids + 1) / 2)));
    if (S.存米 >= needRice) {
      S.存米 -= needRice;
    } else {
      var shortRice = needRice - S.存米;
      S.存米 = 0;
      var buyCost = shortRice * climate.ricePrice;
      if ((S.铜钱 || 0) >= buyCost) {
        S.铜钱 -= buyCost;
        notes.push('籴米' + shortRice + '石度口（花' + buyCost + '文）');
      } else {
        // 尽力买能买的，余下先动银，再酌情借贷或掺糠菜熬过（不无限滚成百两巨债）
        var canBuy = Math.floor((S.铜钱 || 0) / climate.ricePrice);
        if (canBuy > 0) {
          S.铜钱 -= canBuy * climate.ricePrice;
          shortRice -= canBuy;
        }
        if (shortRice > 0) {
          if ((S.白银 || 0) >= shortRice) {
            S.白银 -= shortRice;
            notes.push('动用白银' + shortRice + '两买米补口粮');
          } else {
            var borrow = shortRice - (S.白银 || 0);
            S.白银 = 0;
            if ((S.负债银 || 0) < 10) {
              var actualBorrow = Math.min(borrow, Math.max(1, 10 - Math.floor(S.负债银 || 0)));
              S.负债银 = Math.round(((S.负债银 || 0) + actualBorrow) * 10) / 10;
              notes.push('口粮缺口借债' + actualBorrow + '两');
            } else {
              S.体魄 = clamp((S.体魄 || 50) - 3, 20, 95);
              notes.push('无处赊米掺糠菜硬熬（体魄受损）');
            }
          }
        }
      }
    }

    // 4. 余粮自然换现（普通农家仓廒有限，存米超过 10 石时按当年市价粜出超出部分，免变“囤三百石巨富”）
    if (S.存米 > 10) {
      var excessRice = S.存米 - 10;
      // 最多粜出一半，留稳仓底
      var sellCount = Math.max(1, Math.floor(excessRice * 0.6));
      S.存米 -= sellCount;
      var sellCopper = sellCount * climate.ricePrice;
      S.铜钱 = (S.铜钱 || 0) + sellCopper;
      notes.push('防陈米霉耗粜出' + sellCount + '石换铜钱' + sellCopper + '文');
    }

    // 5. 理性自动清债 & 碎钱兑整银（严格 1000 文 = 1 两守恒，根治“揣三万文钱欠二十两债”）
    if ((S.负债银 || 0) > 0) {
      if ((S.白银 || 0) >= 2 && S.负债银 >= 1) {
        var payBySilver = Math.min(Math.floor(S.负债银), S.白银 - 1);
        if (payBySilver > 0) {
          S.白银 -= payBySilver;
          S.负债银 = Math.round(Math.max(0, S.负债银 - payBySilver) * 10) / 10;
          notes.push('以现银还旧债' + payBySilver + '两');
        }
      }
      if ((S.负债银 || 0) >= 1 && (S.铜钱 || 0) >= 1600) {
        var payByCopperSilver = Math.min(Math.floor(S.负债银), Math.floor((S.铜钱 - 600) / 1000));
        if (payByCopperSilver > 0) {
          S.铜钱 -= payByCopperSilver * 1000;
          S.负债银 = Math.round(Math.max(0, S.负债银 - payByCopperSilver) * 10) / 10;
          notes.push('凑铜钱' + (payByCopperSilver * 1000) + '文折银还债' + payByCopperSilver + '两');
        }
      }
      // 军户零头旧债（<1两）手头有余钱时按 1000文=1两 直接清尾，不留零碎小数
      if ((S.负债银 || 0) > 0 && S.负债银 < 1) {
        var tailCopper = Math.ceil(S.负债银 * 1000);
        if ((S.铜钱 || 0) >= tailCopper + 300) {
          S.铜钱 -= tailCopper;
          notes.push('用铜钱' + tailCopper + '文清掉零头旧债' + S.负债银 + '两');
          S.负债银 = 0;
        }
      }
    }
    // 闲余铜钱超过 4000 文时，折兑成整银入箱（1000 文 = 1 两，符合明代银钱并行习惯）
    if ((S.铜钱 || 0) >= 4000) {
      var convertSilver = Math.floor((S.铜钱 - 2000) / 1000);
      if (convertSilver > 0) {
        S.铜钱 -= convertSilver * 1000;
        S.白银 = (S.白银 || 0) + convertSilver;
        notes.push('铜钱' + (convertSilver * 1000) + '文兑银' + convertSilver + '两收箱');
      }
    }

    // 6. 身体与年景自然折损（有养身策略可缓和）
    var bodyDelta = climate.bodyRisk + (policy === '养身' ? 2 : -1);
    S.体魄 = clamp((S.体魄 || 50) + bodyDelta, 20, 95);

    if (helpers && helpers.recordEntry) {
      helpers.recordEntry(
        (phase === 'family' ? '养家岁记' : '当户岁记') + ' · ' + S.年龄 + '岁',
        helpers.before,
        notes.join('；') + '。年末结余：白银' + S.白银 + '两、铜钱' + S.铜钱 + '文、存米' + S.存米 + '石' + (S.负债银 > 0 ? ('、旧债' + S.负债银 + '两') : '') + '。'
      );
    }
    return { climate: climate, notes: notes };
  }

  // ── 平滑合理的寿命分布（告别 5 条路全死在 58 岁，且严格遵守不倒跳/无道德惩罚红线）──
  function computeSmoothDeathAge(S, baseTableRoll, livedAge, generation) {
    var minAge = Math.max(livedAge + 1, Number(livedAge || 50));
    var expSig = (S.农事历练 || 0) + (S.雇工历练 || 0) * 3 + (S.学徒历练 || 0) * 5 + (S.商历练 || 0) * 7 + (S.文章火候 || 0) * 11;
    var seed = worldSeedOf(S, generation) + '|deathAge|' + (S.路线 || '') + '|' + livedAge + '|' + (S.体魄 || 50) + '|' + (S.白银 || 0) + '|' + (S.铜钱 || 0) + '|' + expSig + '|' + ((S._seenWorldEvents || []).length);
    var r1 = hashNum(seed + '|a');
    var r2 = hashNum(seed + '|b');
    var bodyOffset = ((S.体魄 || 50) >= 68) ? 5 : (((S.体魄 || 50) <= 36) ? -3 : 1);
    var baseCenter = Math.max(minAge + 2, Math.round(((Number(baseTableRoll) || 58) + minAge + 6) / 2));
    var spread = Math.round((r1 - 0.38) * 18) + Math.round((r2 - 0.5) * 6) + bodyOffset;
    return clamp(Math.max(minAge, baseCenter + spread), minAge, 79);
  }

  // ── 死亡页《平生纪事》与《家族世系简谱》（纯事实陈述，绝无评分/排名/道德评语）──
  function renderDeathChronicleHTML(S, generation, lineageHistory) {
    var chron = Array.isArray(S._chronicle) ? S._chronicle : [];
    var cast = S._cast || null;
    var h = '<div class="chronicle-card">';
    h += '<div class="chronicle-kicker">平生纪事 · 事实小传（不评分 · 只记行迹）</div>';
    h += '<div class="chronicle-lead">第 ' + (generation || 1) + ' 代 · ' + esc(S.父快照类型 || '江南民籍次子') + ' · 享年 ' + (S.年龄 || 58) + ' 岁</div>';
    var summaryBits = [];
    var isFemDeath = S.性别 === '女';
    summaryBits.push('立身所走：' + esc(S.路线 || '未定'));
    if (S.功名进阶 === '举人') summaryBits.push('功名：南直隶举人（孝廉）');
    else if (S.功名进阶 === '廪生') summaryBits.push('功名：县学廪膳生员');
    else if (S.生员身份) summaryBits.push('功名：生员（秀才）');
    if (S.敕封真人) summaryBits.push('道号：嘉靖敕封' + (isFemDeath ? '元君' : '真人'));
    else if ((S.道行 || 0) >= 8) summaryBits.push('道行：' + S.道行 + '层（' + esc(S.道派 || '方外高真') + '）');
    if ((S.工坊规模 || 0) >= 1) summaryBits.push('实业：' + esc(S.创业门类 || '市镇工坊') + '（' + S.工坊规模 + '阶' + (S.工坊规模 >= 5 ? '·江南巨富' : '') + '）');
    if ((S.军功 || 0) > 0 || (S.路线 || '').indexOf('抗倭投军') >= 0) summaryBits.push('军职：' + esc(S.军阶 || '乡勇') + '（军功' + (S.军功 || 0) + '）');
    summaryBits.push(S.妻室 ? ('婚配：已成家' + (cast && cast.wife ? ('（' + (isFemDeath ? '夫君' : '娶') + esc(cast.wife.surname) + '）') : '')) : ('婚配：' + esc(S.婚配路径 || (isFemDeath ? '终身独身' : '终身未娶'))));
    summaryBits.push((S.子数 || 0) > 0 ? ('育有 ' + S.子数 + ' 子' + ((S.女数 || 0) > 0 ? (' ' + S.女数 + ' 女') : '')) : '膝下无育成男嗣（旁支过继承祧）');
    summaryBits.push('身后留产：田 ' + (S.田亩 || 0) + ' 亩、白银 ' + (S.白银 || 0) + ' 两、存米 ' + (S.存米 || 0) + ' 石' + ((S.负债银 || 0) > 0 ? ('、旧债 ' + S.负债银 + ' 两') : ''));
    h += '<p class="chronicle-summary">' + summaryBits.join(' ｜ ') + '。</p>';

    if (chron.length) {
      h += '<ol class="chronicle-timeline">';
      chron.slice(0, 14).forEach(function (item) {
        h += '<li><span class="ch-age">' + item.age + '岁 · ' + esc(item.era) + '</span><b>' + esc(item.title) + '</b>：' + esc(item.detail) + '</li>';
      });
      h += '</ol>';
    } else {
      h += '<p class="chronicle-empty">这一生波澜不大，柴米油盐尽在身后账本之中。</p>';
    }

    if (Array.isArray(lineageHistory) && lineageHistory.length > 0) {
      h += '<details class="lineage-box"><summary>家族世系简谱（已历经 ' + (lineageHistory.length + 1) + ' 代）</summary><ul>';
      lineageHistory.forEach(function (genItem) {
        h += '<li><b>第' + genItem.generation + '代</b>（' + esc(genItem.route) + '，享年' + genItem.age + '岁）：' + esc(genItem.ending) + '</li>';
      });
      h += '</ul></details>';
    }
    h += '</div>';
    return h;
  }

  var api = {
    YEAR_CLIMATES: YEAR_CLIMATES,
    WIFE_PROFILES: WIFE_PROFILES,
    eraYearNumber: eraYearNumber,
    eraLabel: eraLabel,
    householdWealthTier: householdWealthTier,
    literacyTierInfo: literacyTierInfo,
    getYearClimate: getYearClimate,
    ensureCast: ensureCast,
    recordChronicle: recordChronicle,
    renderCastHTML: renderCastHTML,
    renderClimateBannerHTML: renderClimateBannerHTML,
    childhoodRichNarrative: childhoodRichNarrative,
    buildWorldEventPool: buildWorldEventPool,
    pickWorldEvent: pickWorldEvent,
    settleHiddenLifecycleYear: settleHiddenLifecycleYear,
    computeSmoothDeathAge: computeSmoothDeathAge,
    renderDeathChronicleHTML: renderDeathChronicleHTML
  };

  if (root) root.__MING_WORLD = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
