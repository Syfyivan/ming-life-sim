(function (root) {
  'use strict';

  // ═══════════════════════════════════════════════════════════════
  // 《明·江南一生》v2.0 世界观、历史年表、家世、八路阶梯与人物档案库
  // 原则：严格三币守恒、零评分排名、历史肌理与人物温度并重
  // ═══════════════════════════════════════════════════════════════

  // 严格无重叠的历史年号（万历1573-1619、泰昌1620、明清易代至乾隆）
  var ERAS = [
    { name: '嘉靖', start: 1522, end: 1566 },
    { name: '隆庆', start: 1567, end: 1572 },
    { name: '万历', start: 1573, end: 1619 },
    { name: '泰昌', start: 1620, end: 1620 },
    { name: '天启', start: 1621, end: 1627 },
    { name: '崇祯', start: 1628, end: 1644 },
    { name: '顺治', start: 1645, end: 1661 },
    { name: '康熙', start: 1662, end: 1722 },
    { name: '雍正', start: 1723, end: 1735 },
    { name: '乾隆', start: 1736, end: 1795 }
  ];

  function formatMingYear(adYear) {
    var y = Math.max(1522, Math.floor(Number(adYear) || 1551));
    for (var i = 0; i < ERAS.length; i++) {
      var e = ERAS[i];
      if (y >= e.start && y <= e.end) {
        if (e.name === '顺治') return '顺治' + (y - e.start + 2) + '年（明清易代 · 约' + y + '）';
        var yr = y - e.start + 1;
        return e.name + (yr === 1 ? '元' : yr) + '年（约' + y + '）';
      }
    }
    return '约公元' + y + '年';
  }

  function getEraStage(adYear) {
    var y = Math.floor(Number(adYear) || 1551);
    if (y <= 1566) return 'jiajing';
    if (y <= 1620) return 'longqing_wanli';
    if (y <= 1644) return 'late_ming';
    if (y <= 1661) return 'transition';
    return 'early_qing';
  }

  function formatEraSpan(startAdYear, endAdYear) {
    var s = Math.max(1522, Math.floor(Number(startAdYear) || 1551));
    var e = Math.max(s, Math.floor(Number(endAdYear) || s));
    var names = [];
    for (var i = 0; i < ERAS.length; i++) {
      var era = ERAS[i];
      if (era.end >= s && era.start <= e) {
        if (names.indexOf(era.name) < 0) names.push(era.name);
      }
    }
    return names.length ? names.join('、') : '明清江南';
  }

  var CLIMATES = [
    {
      id: 'bumper',
      name: '风调雨顺',
      tag: '丰年',
      badge: 'good',
      ricePrice: 350,
      farmRiceMod: 1,
      tradeMod: 90,
      note: '太湖流域梅雨匀称，晚稻丰稔；市面米价略平，买粮度日松快，囤米留荒正当时。'
    },
    {
      id: 'normal',
      name: '平年常岁',
      tag: '平年',
      badge: 'ok',
      ricePrice: 440,
      farmRiceMod: 0,
      tradeMod: 0,
      note: '今岁寻常光景，无大灾亦无大丰，全看一户人家的细算与勤谨。'
    },
    {
      id: 'silk_boom',
      name: '丝布畅销',
      tag: '市旺',
      badge: 'good',
      ricePrice: 460,
      farmRiceMod: 0,
      tradeMod: 180,
      note: '松江棉布与湖州辑里丝走俏外埠，市镇机坊、商号与手艺人皆有活钱。'
    },
    {
      id: 'drought',
      name: '伏夏亢旱',
      tag: '旱年',
      badge: 'thin',
      ricePrice: 570,
      farmRiceMod: -1,
      tradeMod: -90,
      note: '三伏少雨，高田龟裂，农人日夜踏车车水；市面米价走高。'
    },
    {
      id: 'flood',
      name: '梅雨涝灾',
      tag: '水患',
      badge: 'bad',
      ricePrice: 650,
      farmRiceMod: -1,
      tradeMod: -140,
      note: '江南梅雨连月，低圩渍水、米价腾贵，家无余粮便极易借债。'
    },
    {
      id: 'wokou',
      name: '东南倭警',
      tag: '兵警',
      badge: 'bad',
      ricePrice: 590,
      farmRiceMod: 0,
      tradeMod: -190,
      note: '嘉靖东南沿海烽烟频传，商船滞航、乡里编练保甲；乱世里军功与胆识亦有出路。'
    },
    {
      id: 'tax_reform',
      name: '清丈折银',
      tag: '改制',
      badge: 'thin',
      ricePrice: 490,
      farmRiceMod: 0,
      tradeMod: 50,
      note: '官府推行清丈田亩与一条鞭折银，现银紧俏，懂算识字与享优免者更能稳住家底。'
    },
    {
      id: 'late_ming_crisis',
      name: '辽饷加派',
      tag: '岁艰',
      badge: 'bad',
      ricePrice: 660,
      farmRiceMod: -1,
      tradeMod: -130,
      note: '明末小冰期寒旱交加，三饷加派叠至，粮价飞涨，民间生计步步维艰。'
    },
    {
      id: 'dynastic_turmoil',
      name: '鼎革兵燹',
      tag: '易代',
      badge: 'bad',
      ricePrice: 680,
      farmRiceMod: -1,
      tradeMod: -200,
      note: '甲申易代之际兵马过境、商路阻滞，乡里首重保全家口与薄田。'
    },
    {
      id: 'qing_recovery',
      name: '清初生息',
      tag: '渐安',
      badge: 'ok',
      ricePrice: 420,
      farmRiceMod: 1,
      tradeMod: 120,
      note: '江南渐复旧观，河运商埠重开烟火，织布蚕桑与书院文风再起。'
    }
  ];

  function getClimateById(id) {
    for (var i = 0; i < CLIMATES.length; i++) {
      if (CLIMATES[i].id === id) return CLIMATES[i];
    }
    return CLIMATES[1];
  }

  // 严格按历史年代匹配的江南气候与时局池（杜绝康熙年出倭寇、嘉靖初年出一条鞭）
  function pickClimate(adYear, seed) {
    var stage = getEraStage(adYear);
    var r = hashStr(String(seed) + '|climate|' + String(adYear));
    if (stage === 'jiajing') {
      if (r < 0.20) return getClimateById('bumper');
      if (r < 0.42) return getClimateById('normal');
      if (r < 0.56) return getClimateById('silk_boom');
      if (r < 0.68) return getClimateById('drought');
      if (r < 0.78) return getClimateById('flood');
      return getClimateById('wokou');
    }
    if (stage === 'longqing_wanli') {
      if (r < 0.22) return getClimateById('bumper');
      if (r < 0.44) return getClimateById('normal');
      if (r < 0.64) return getClimateById('silk_boom');
      if (r < 0.74) return getClimateById('drought');
      if (r < 0.84) return getClimateById('flood');
      return getClimateById('tax_reform');
    }
    if (stage === 'late_ming') {
      if (r < 0.14) return getClimateById('bumper');
      if (r < 0.32) return getClimateById('normal');
      if (r < 0.44) return getClimateById('silk_boom');
      if (r < 0.60) return getClimateById('drought');
      if (r < 0.74) return getClimateById('flood');
      return getClimateById('late_ming_crisis');
    }
    if (stage === 'transition') {
      if (r < 0.18) return getClimateById('normal');
      if (r < 0.34) return getClimateById('bumper');
      if (r < 0.50) return getClimateById('drought');
      if (r < 0.66) return getClimateById('flood');
      return getClimateById('dynastic_turmoil');
    }
    // early_qing (1662+)
    if (r < 0.24) return getClimateById('bumper');
    if (r < 0.46) return getClimateById('normal');
    if (r < 0.66) return getClimateById('silk_boom');
    if (r < 0.80) return getClimateById('qing_recovery');
    if (r < 0.90) return getClimateById('drought');
    return getClimateById('flood');
  }

  // 姓氏、男女雅名、幼年乳名与历代同龄故人池
  var SURNAMES = ['陈', '沈', '周', '陆', '顾', '徐', '吴', '林', '钱', '朱', '张', '苏', '程', '宋', '许', '唐'];
  var MALE_GIVEN_NAMES = [
    '明远', '文安', '景行', '承业', '嘉禾', '守拙', '清远', '敬之',
    '允中', '怀瑾', '志和', '思齐', '伯庸', '子谦', '延年', '季平',
    '德润', '启明', '维桢', '彦博'
  ];
  var FEMALE_GIVEN_NAMES = [
    '婉清', '素心', '知微', '绣云', '青黛', '秋月', '慧娘', '明霞',
    '玉兰', '采薇', '若水', '景娴', '映雪', '凝霜', '书瑶', '静姝',
    '嘉柔', '令仪', '清婉', '锦瑟'
  ];
  var BOY_NAMES = ['阿顺', '承祖', '文安', '明礼', '景行', '嘉禾', '守拙', '清远', '阿福', '敬修'];
  var GIRL_NAMES = ['兰儿', '慧娘', '绣云', '青黛', '婉宁', '秋月', '知微', '素心', '穗儿', '玉荷'];

  var PEER_POOL = [
    { name: '王小乙', gender: '男', trait: '机敏活络', baseNote: '同里同甲的发小，性子机灵，与你在江南风浪里各自闯荡。' },
    { name: '周阿牛', gender: '男', trait: '憨厚踏实', baseNote: '邻村一块摸鱼长大的同龄人，力气大心肠热，常在河埠头照面。' },
    { name: '陆文远', gender: '男', trait: '好学多思', baseNote: '同乡里一起听过社戏的少年，爱打听市镇风声与科场消息。' },
    { name: '沈翠娥', gender: '女', trait: '爽利能干', baseNote: '同巷一道采桑挑花的发小，嘴快心善，最通十里八乡的行情。' },
    { name: '林素娘', gender: '女', trait: '雅静细心', baseNote: '邻家织布读书的同龄女伴，与你自幼相知，半生常有书信往来。' },
    { name: '陈阿福', gender: '男', trait: '重情仗义', baseNote: '运河渡口边相识的同龄伙伴，走南闯北见识极广。' }
  ];

  function randomName(gender, seed) {
    var sIdx = Math.floor(hashStr(String(seed) + '|surname') * SURNAMES.length);
    var pool = gender === '女' ? FEMALE_GIVEN_NAMES : MALE_GIVEN_NAMES;
    var gIdx = Math.floor(hashStr(String(seed) + '|given') * pool.length);
    return { surname: SURNAMES[sIdx], givenName: pool[gIdx], fullName: SURNAMES[sIdx] + pool[gIdx] };
  }

  function pickPeer(generation, seed, gender) {
    var prefer = PEER_POOL.filter(function (p) { return generation % 2 === 1 ? true : p.gender === gender; });
    var pool = prefer.length ? prefer : PEER_POOL;
    var idx = Math.floor(hashStr(String(seed) + '|peer|' + generation) * pool.length);
    return pool[idx] || PEER_POOL[0];
  }

  // 5 种明代江南初代出生家世（严格历史考据：民籍/军籍/匠籍）
  var ORIGINS = [
    {
      id: 'tenant',
      name: '民籍 · 江南佃农家',
      registry: '民籍',
      short: '四亩佃田，勤谨守灶',
      desc: '最典型的太湖平原民籍人家。父母守着四亩水田与一纸佃约，岁末须交租谷，全靠汗水、副业与精打细算熬出头。',
      start: { silver: 1, copper: 680, rice: 4, land: 4, debt: 0, health: 80, family: 64 },
      childBonus: { farm: 1, chore: 1, literacy: 0, craft: 0 },
      annualBurden: null,
      fatherNote: '老实佃农，守着四亩水田与一纸佃约养活一家，最看重仓里的口粮。',
      motherNote: '操持灶下并夜纺土布贴补油盐，总在青黄不接时替家里周旋。',
      brotherNote: '长你三岁，随父下田打理水口，将来看家分产与你各有担子。'
    },
    {
      id: 'landowner',
      name: '民籍 · 殷实自耕户',
      registry: '民籍',
      short: '十亩良田，家底宽裕',
      desc: '乡里少有的中产自耕户，自有十亩上等水田与几两现银，从小便可供束脩入塾或筹本创业；只是田多税重，里甲差役与亲邻借贷也盯得紧。',
      start: { silver: 4, copper: 1100, rice: 6, land: 10, debt: 0, health: 82, family: 72 },
      childBonus: { farm: 1, chore: 1, literacy: 1, craft: 0 },
      annualBurden: { type: 'land_levy', copper: 180, label: '田多里甲正杂役摊派' },
      fatherNote: '精于田契算账的殷实自耕户，守着十亩良田，最盼儿女守业或光大门楣。',
      motherNote: '持家有度，既照料中馈又留心子女启蒙与乡里人情。',
      brotherNote: '稳重老成，平日随父核田租与粮单，将来与你分算祖业。'
    },
    {
      id: 'artisan',
      name: '匠籍 · 市镇篾木手艺户',
      registry: '匠籍',
      short: '作坊傍身，轮班纳银',
      desc: '世袭匠籍人家，居于江南市镇运河畔，屋后只有两亩菜田，全家靠木作篾编手艺吃饭；依明代匠籍旧制须赴班或折纳班匠银，却天生贴近市井商机。',
      start: { silver: 2, copper: 920, rice: 3, land: 2, debt: 0, health: 80, family: 66 },
      childBonus: { farm: 0, chore: 1, literacy: 0, craft: 2 },
      annualBurden: { type: 'artisan_tax', copper: 160, label: '世袭匠籍班匠折银' },
      fatherNote: '市镇老木匠，手艺在十里八乡有名号，常叹“荒年饿不死手艺人”。',
      motherNote: '一面操持灶火，一面帮着给作坊收料记零账，精明干练。',
      brotherNote: '自幼随父学刨木雕花，日后多半承下老作坊门面。'
    },
    {
      id: 'scholar',
      name: '民籍 · 寒门书香人家',
      registry: '民籍',
      short: '旧箱藏书，耕读清苦',
      desc: '祖父与父亲都是考过童试的乡塾老蒙师，家里只剩三亩薄田与一两旧债，唯独满箱经史未散，在宗族里颇有体面，自幼便浸润笔墨书香。',
      start: { silver: 1, copper: 580, rice: 3, land: 3, debt: 1, health: 74, family: 74 },
      childBonus: { farm: 0, chore: 0, literacy: 2, craft: 0 },
      annualBurden: null,
      fatherNote: '考了半辈子童试的乡馆先生，清贫守礼，把一生的读书盼头都写在旧注疏里。',
      motherNote: '通晓文墨，靠夜织与帮人缝补硬撑起一户清贫书香门第。',
      brotherNote: '见家中供读艰难，早早弃儒务农扛起柴米，把书箱多让给了你。'
    },
    {
      id: 'military',
      name: '军籍 · 江南卫所军户',
      registry: '军籍',
      short: '世袭兵册，重负亦藏胆气',
      desc: '明初编入太仓、金山卫所的世袭军户，守着四亩军屯薄田，年年要凑一笔原籍卫所军装盘缠；家风硬朗重义，东南烽起时投军立功更有天然门路。',
      start: { silver: 1, copper: 740, rice: 4, land: 4, debt: 0, health: 86, family: 68 },
      childBonus: { farm: 1, chore: 0, literacy: 0, craft: 1 },
      annualBurden: { type: 'military_levy', copper: 170, label: '世袭军户卫所军装盘缠' },
      fatherNote: '身板硬朗的军户户主，年年为卫所勾军盘缠奔忙，却教出孩子一身胆气。',
      motherNote: '能扛事、嘴硬心软，把军户人家的烟火撑得稳稳当当。',
      brotherNote: '身为长子，按例先顶着原籍卫所名册的头一份差事。'
    }
  ];

  // 8 条人生主干路线（男女双视角同等深度，每条均有独立阶梯与专属事件！）
  var ROUTES = [
    {
      id: 'farming',
      name: '留乡耕织 · 守田立户',
      femaleName: '留乡耕织 · 桑棉持家',
      tag: '稳守根本',
      gender: 'both',
      scene: 'farming',
      summary: '守住江南水田与桑棉织机，在稻桑改种、圩田修堤与置买良田中步步扩产，把薄田做成十里八乡称道的殷实大户。',
      baseIncome: { rice: 0, copper: 140 },
      unlockHint: '无前置门槛，有田有米最稳当，买田扩产可晋乡绅地主'
    },
    {
      id: 'craft',
      name: '入城学艺 · 匠作名师',
      femaleName: '入城绣坊 · 顾绣名家',
      tag: '一技傍身',
      gender: 'both',
      scene: 'craft',
      summary: '进江南市镇拜师学篾木、织染或顾绣手艺，从学徒熬到掌作名师，凭口碑接官府织造与大户定活，终成一代宗师。',
      baseIncome: { rice: 0, copper: 340 },
      unlockHint: '幼年手艺高者上手更快、工价更高'
    },
    {
      id: 'merchant',
      name: '商号走货 · 亦贾亦儒',
      femaleName: '市镇商号 · 女掌柜',
      tag: '商海纵横',
      gender: 'both',
      scene: 'merchant',
      summary: '顺京杭运河与江南水网跑丝茶棉布行情，低买高卖、结交牙行徽商，在丰荒涨跌间积累厚银与商帮声望。',
      baseIncome: { rice: 0, copper: 400 },
      unlockHint: '识字记账者不易吃亏，风险与回报并存'
    },
    {
      id: 'scholar',
      name: '读书应举 · 科甲功名',
      femaleName: null,
      tag: '十年寒窗',
      gender: 'male',
      scene: 'scholar',
      summary: '循明清科制逐关冲击县试、府试、院试（生员享丁役优免）、补廪、江南乡试中举乃至春闱进士出仕，以文脉光耀门楣。',
      baseIncome: { rice: 0, copper: 220 },
      unlockHint: '幼年启蒙识字者起手占优；需持续兼顾生计与文笔'
    },
    {
      id: 'literati_lady',
      name: null,
      femaleName: '闺塾诗社 · 刻书才女',
      tag: '晚明风雅',
      gender: 'female',
      scene: 'literati_lady',
      summary: '晚明江南才女文化鼎盛！入闺塾研习诗文书画，主持吴中女子诗社、批点闺阁诗集、经营刻书与设帐授徒，登顶文坛大家享乡望礼遇。',
      baseIncome: { rice: 0, copper: 260 },
      unlockHint: '取材沈宜修、黄媛介等史实才女风尚，文才越厚名望越盛'
    },
    {
      id: 'venture',
      name: '市镇实业 · 开坊机户',
      femaleName: '织坊实业 · 江南女东家',
      tag: '白手巨富',
      gender: 'both',
      scene: 'venture',
      summary: '顺应江南“机户出资、机工出力”之势，择办丝布机坊、阊门书肆或运河茶楼，雇工扩厂、押货海贸，冲击江南巨富。',
      baseIncome: { rice: 0, copper: 320 },
      unlockHint: '有本钱或先摆摊攒本皆可起步，高风险亦高回报'
    },
    {
      id: 'daoist',
      name: '方外修道 · 入山问道',
      femaleName: '女冠问道 · 方外清修',
      tag: '长生奇遇',
      gender: 'both',
      scene: 'daoist',
      summary: '择入龙虎正一派（火居可成家传业）或武当全真派（清修高寿），行医济世、斋醮静修、乃至敕封真人元君，享八九十岁羽化传奇。',
      baseIncome: { rice: 0, copper: 250 },
      unlockHint: '重体魄与道行积累，可婚可独身，寿数最长'
    },
    {
      id: 'military',
      name: '疆场立功 · 保境御侮',
      femaleName: '巾帼乡勇 · 保境安民',
      tag: '铁血封赏',
      gender: 'both',
      scene: 'military',
      summary: '东南海防与地方保甲多事！操练阵法武艺、沿海御寇护乡，从乡勇新兵步步升迁至封赏大将或诰封忠义女侠，享武职优免。',
      baseIncome: { rice: 0, copper: 320 },
      unlockHint: '重体魄与武艺，军户出身尤有门路，高阶享优免'
    }
  ];

  // 实业三种主营行当（开办工坊时按志趣择定，各有年景红利）
  var VENTURE_TYPES = [
    { id: 'silk_loom', name: '松江丝布机坊', climateBonus: 'silk_boom', desc: '织标布湖丝，市旺之年利润大涨' },
    { id: 'book_press', name: '阊门刻书坊', climateBonus: 'tax_reform', desc: '印经史诗集，识字文才高者额外增收' },
    { id: 'tea_house', name: '运河茶楼酒肆', climateBonus: 'bumper', desc: '迎南北客商，丰年平岁现金流最稳' }
  ];

  // 可结亲伴侣档案（男女各 5 位！净聘礼/嫁妆合理投资，绝无套利刷钱）
  var SPOUSE_CANDIDATES = {
    male_seeking_wife: [
      {
        id: 'shen_weaver',
        name: '沈青娘',
        surname: '沈氏',
        origin: '松江织布农家女',
        trait: '善织勤勉',
        personality: '性情温婉却有韧劲，一架木织机能织出十里八乡最好的标布。',
        copperBonus: 220,
        riceBonus: 0,
        scholarBonus: 0,
        healthBonus: 0,
        dowryCopper: 340,
        giftCostCopper: 560,
        likes: '新布料、逛灯市、一起盘算织机添置'
      },
      {
        id: 'zhou_account',
        name: '周明慧',
        surname: '周氏',
        origin: '市镇粮铺掌柜之女',
        trait: '精算持家',
        personality: '算盘打得噼啪响，嘴快心细，油盐米价门清，最不让人在账上吃亏。',
        copperBonus: 280,
        riceBonus: 0,
        scholarBonus: 0,
        healthBonus: 0,
        dowryCopper: 520,
        giftCostCopper: 820,
        likes: '一起商议买卖、买田置业、逛集市看行情'
      },
      {
        id: 'gu_farm',
        name: '顾穗儿',
        surname: '顾氏',
        origin: '邻乡自耕农家女',
        trait: '熟农健朗',
        personality: '爽利爱笑、手脚麻利，插秧养蚕样样在行，家里有她顿顿热饭不断。',
        copperBonus: 120,
        riceBonus: 1,
        scholarBonus: 0,
        healthBonus: 1,
        dowryCopper: 280,
        giftCostCopper: 480,
        likes: '踏青庙会、灶下帮手、安稳过小日子'
      },
      {
        id: 'lu_scholar',
        name: '陆婉清',
        surname: '陆氏',
        origin: '没落书香闺秀',
        trait: '通墨知礼',
        personality: '识文断字、性情雅致，能陪你灯下校卷论诗、亲自给儿女开蒙，只是身子略单薄。',
        copperBonus: 150,
        riceBonus: 0,
        scholarBonus: 1,
        healthBonus: 0,
        dowryCopper: 400,
        giftCostCopper: 680,
        likes: '夜灯论诗、买新书画、文雅清谈'
      },
      {
        id: 'xu_needle',
        name: '徐锦娘',
        surname: '徐氏',
        origin: '城南绣坊手艺女',
        trait: '巧绣灵心',
        personality: '心思灵巧、善解人意，一手苏绣能贴补家用，最懂得体贴你的难处。',
        copperBonus: 250,
        riceBonus: 0,
        scholarBonus: 0,
        healthBonus: 0,
        dowryCopper: 420,
        giftCostCopper: 660,
        likes: '银簪花钿、赏月谈心、带着孩子逛花灯'
      }
    ],
    female_seeking_husband: [
      {
        id: 'lin_artisan',
        name: '林砚舟',
        surname: '林郎',
        origin: '市镇细木作坊少东家',
        trait: '踏实顾家',
        personality: '话不多却极护内，尊重你做织坊或手艺事业，从不拿大男子的架子压人。',
        copperBonus: 260,
        riceBonus: 0,
        scholarBonus: 0,
        healthBonus: 0,
        dowryCopper: 340,
        giftCostCopper: 560,
        likes: '并肩打理作坊、冬夜围炉谈心'
      },
      {
        id: 'cheng_scholar',
        name: '程景明',
        surname: '程郎',
        origin: '寒门读书童生',
        trait: '温雅知音',
        personality: '敬重女子才学，愿与你灯下唱和诗文、同编书稿，甘做你背后稳妥的书生夫君。',
        copperBonus: 180,
        riceBonus: 0,
        scholarBonus: 1,
        healthBonus: 0,
        dowryCopper: 300,
        giftCostCopper: 500,
        likes: '诗酒唱和、游春访古、共教儿女读诗'
      },
      {
        id: 'song_merchant',
        name: '宋致远',
        surname: '宋郎',
        origin: '运河丝茶客商',
        trait: '精明通达',
        personality: '见识广、手面活络，最欣赏有主见的女子，夫妻联手极易把生意做大。',
        copperBonus: 310,
        riceBonus: 0,
        scholarBonus: 0,
        healthBonus: 0,
        dowryCopper: 480,
        giftCostCopper: 780,
        likes: '共商大买卖、同游姑苏市集'
      },
      {
        id: 'wu_farmer',
        name: '吴阿诚',
        surname: '吴郎',
        origin: '殷实自耕农家子',
        trait: '憨厚厚道',
        personality: '身强力壮、脾气极好，田里灶下全肯出力，给家里托起最厚实的一口热饭。',
        copperBonus: 140,
        riceBonus: 1,
        scholarBonus: 0,
        healthBonus: 1,
        dowryCopper: 280,
        giftCostCopper: 460,
        likes: '春游庙会、家里烟火气、陪孩子玩耍'
      },
      {
        id: 'gu_physician',
        name: '顾怀安',
        surname: '顾郎',
        origin: '市镇济世堂少东家',
        trait: '仁心济世',
        personality: '自幼随父习医炮制药材，待人温和周全，常替家人调理脾胃、照拂冷暖。',
        copperBonus: 220,
        riceBonus: 0,
        scholarBonus: 0,
        healthBonus: 3,
        dowryCopper: 380,
        giftCostCopper: 640,
        likes: '辨药晒草、品茶听雨、安稳守家'
      }
    ]
  };

  // ═══ 全部 8 条路线完整晋级阶梯 ═══

  var FARMING_TIERS = [
    { tier: 0, name: '江南佃农小户', needLand: 0, needFarm: 0, bonusText: '勤谨耕作，先稳住自家口粮' },
    { tier: 1, name: '勤谨自耕户', needLand: 5, needFarm: 3, bonusText: '脱离佃租束缚，自耕自足' },
    { tier: 2, name: '太湖殷实农家', needLand: 8, needFarm: 6, bonusText: '良田丰稔，荒年亦有余粮' },
    { tier: 3, name: '桑棉良田主', needLand: 12, needFarm: 8, bonusText: '稻桑并举，每程田利大增' },
    { tier: 4, name: '江南乡绅地主', needLand: 16, needFarm: 10, bonusText: '十里八乡推重，恒产传世' }
  ];

  var CRAFT_TIERS = [
    { tier: 0, name: '作坊学徒', femaleName: '绣坊学徒', needCraft: 0, needRep: 0 },
    { tier: 1, name: '熟手工匠', femaleName: '巧手绣娘', needCraft: 4, needRep: 1 },
    { tier: 2, name: '市镇掌作', femaleName: '顾绣掌针', needCraft: 7, needRep: 4 },
    { tier: 3, name: '匠作行头', femaleName: '江南绣坊东家', needCraft: 10, needRep: 8 },
    { tier: 4, name: '织造官匠名师', femaleName: '江南闺绣宗师', needCraft: 12, needRep: 12 }
  ];

  var MERCHANT_TIERS = [
    { tier: 0, name: '行脚伙计', femaleName: '市镇货娘', needRep: 0, needWealth: 0 },
    { tier: 1, name: '运河客商', femaleName: '水网行商女客', needRep: 3, needWealth: 4 },
    { tier: 2, name: '牙行掌柜', femaleName: '商号女掌柜', needRep: 7, needWealth: 10 },
    { tier: 3, name: '江南商帮会首', femaleName: '姑苏女商会首', needRep: 12, needWealth: 20 },
    { tier: 4, name: '汇通南北巨贾', femaleName: '江南财商名家', needRep: 16, needWealth: 35 }
  ];

  var EXAM_TIERS = [
    { tier: 0, name: '白丁童蒙', nextExam: '县试', clerk: '县衙礼房', cost: 180, baseProb: 0.54, gift: 140, honor: '县试登榜', minAge: 16, minLit: 0 },
    { tier: 1, name: '童生（县试已过）', nextExam: '府试', clerk: '府衙礼房', cost: 240, baseProb: 0.46, gift: 220, honor: '府试高中', minAge: 16, minLit: 2 },
    { tier: 2, name: '童生（府试已过）', nextExam: '院试', clerk: '学道衙门', cost: 320, baseProb: 0.40, gift: 360, honor: '院试入泮成生员（秀才）', minAge: 17, minLit: 4 },
    { tier: 3, name: '县学生员（秀才）', nextExam: '提学岁考补廪', clerk: '儒学教谕', cost: 220, baseProb: 0.50, gift: 260, honor: '岁考一等补廪生', minAge: 19, minLit: 5 },
    { tier: 4, name: '县学廪膳生员', nextExam: '江南乡试', clerk: '江南贡院', cost: 1300, baseProb: 0.24, gift: 900, honor: '江南乡试中举（举人）', minAge: 22, minLit: 6 },
    { tier: 5, name: '江南举人（孝廉）', nextExam: '北京礼部会试', clerk: '礼部贡院', cost: 2400, baseProb: 0.16, gift: 1800, honor: '春闱登第成进士', minAge: 26, minLit: 8 },
    { tier: 6, name: '赐进士出身', nextExam: null, clerk: null, cost: 0, baseProb: 0, gift: 0, honor: '金榜进士', minAge: 26, minLit: 8 }
  ];

  function getExamNameForYear(tierIndex, adYear) {
    var t = EXAM_TIERS[Math.min(tierIndex, EXAM_TIERS.length - 1)];
    if (!t || !t.nextExam) return null;
    if (tierIndex === 4) {
      return (Number(adYear) || 1551) >= 1645 ? '江南江宁府乡试' : '南京应天府乡试';
    }
    return t.nextExam;
  }

  var LADY_FAME_TIERS = [
    { tier: 0, name: '闺阁初学', nextGoal: '乡里诗社雅集', cost: 140, baseProb: 0.60, gift: 140, minAge: 16, minLit: 0 },
    { tier: 1, name: '清词闺秀', nextGoal: '刻印个人诗稿初集', cost: 260, baseProb: 0.52, gift: 260, minAge: 18, minLit: 3 },
    { tier: 2, name: '江南才女', nextGoal: '主持吴中女子诗社', cost: 420, baseProb: 0.44, gift: 460, minAge: 21, minLit: 6 },
    { tier: 3, name: '诗社盟主 · 刻书名家', nextGoal: '总纂《吴越闺秀诗选》传世', cost: 760, baseProb: 0.36, gift: 860, minAge: 27, minLit: 8 },
    { tier: 4, name: '江南文坛大家', nextGoal: null, cost: 0, baseProb: 0, gift: 0, minAge: 27, minLit: 8 }
  ];

  var MILITARY_RANKS = [
    { rank: 0, name: '乡勇新兵', needMerit: 0, bonusCopper: 0, exempt: false },
    { rank: 1, name: '海防小旗', needMerit: 3, bonusCopper: 160, exempt: false },
    { rank: 2, name: '海防总旗', needMerit: 6, bonusCopper: 320, exempt: false },
    { rank: 3, name: '卫所百户', needMerit: 10, bonusCopper: 540, exempt: false },
    { rank: 4, name: '江南守备', needMerit: 15, bonusCopper: 840, exempt: true },
    { rank: 5, name: '东南参将', needMerit: 22, bonusCopper: 1200, exempt: true }
  ];

  var MILITARY_RANKS_FEMALE = [
    { rank: 0, name: '巾帼乡勇', needMerit: 0, bonusCopper: 0, exempt: false },
    { rank: 1, name: '团练女什长', needMerit: 3, bonusCopper: 160, exempt: false },
    { rank: 2, name: '保甲女头目', needMerit: 6, bonusCopper: 320, exempt: false },
    { rank: 3, name: '乡勇女总练', needMerit: 10, bonusCopper: 540, exempt: false },
    { rank: 4, name: '江南巾帼义勇', needMerit: 15, bonusCopper: 840, exempt: true },
    { rank: 5, name: '诰封忠义女侠', needMerit: 22, bonusCopper: 1200, exempt: true }
  ];

  function getMilitaryRanks(gender) {
    return gender === '女' ? MILITARY_RANKS_FEMALE : MILITARY_RANKS;
  }

  var VENTURE_SCALES = [
    { scale: 0, name: '初筹微本', copperProfit: 0, silverProfit: 0 },
    { scale: 1, name: '巷口小作坊', copperProfit: 220, silverProfit: 0 },
    { scale: 2, name: '市镇工坊字号', copperProfit: 380, silverProfit: 0 },
    { scale: 3, name: '运河字号东家', copperProfit: 520, silverProfit: 1 },
    { scale: 4, name: '江南大机户', copperProfit: 680, silverProfit: 2 },
    { scale: 5, name: '江南巨富字号', copperProfit: 900, silverProfit: 3 }
  ];

  var DAOIST_TIERS = [
    { tier: 0, name: '初入山门', needLevel: 0 },
    { tier: 1, name: '炼气清修', needLevel: 3 },
    { tier: 2, name: '济世高道', needLevel: 6 },
    { tier: 3, name: '江南道门名宿', needLevel: 10 },
    { tier: 4, name: '清微真人/元君', needLevel: 14 }
  ];

  function hashStr(str) {
    var h = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 100000) / 100000;
  }

  function getOrigin(id) {
    for (var i = 0; i < ORIGINS.length; i++) {
      if (ORIGINS[i].id === id) return ORIGINS[i];
    }
    return ORIGINS[0];
  }

  function getRoute(id) {
    for (var i = 0; i < ROUTES.length; i++) {
      if (ROUTES[i].id === id) return ROUTES[i];
    }
    return null;
  }

  function getVentureType(id) {
    for (var i = 0; i < VENTURE_TYPES.length; i++) {
      if (VENTURE_TYPES[i].id === id) return VENTURE_TYPES[i];
    }
    return VENTURE_TYPES[0];
  }

  function getRoutesForGender(gender) {
    var isF = gender === '女';
    return ROUTES.filter(function (r) {
      if (r.gender === 'both') return true;
      return isF ? r.gender === 'female' : r.gender === 'male';
    }).map(function (r) {
      return {
        id: r.id,
        name: isF ? (r.femaleName || r.name) : (r.name || r.femaleName),
        tag: r.tag,
        scene: r.scene,
        summary: r.summary,
        baseIncome: r.baseIncome,
        unlockHint: r.unlockHint
      };
    });
  }

  function getRouteLadder(S) {
    if (!S || !S.route) return null;
    var isF = S.gender === '女';
    var i, best, cur, nxt;
    if (S.route === 'scholar') {
      var et = Math.min(S.examTier || 0, EXAM_TIERS.length - 1);
      cur = EXAM_TIERS[et];
      var nxtName = getExamNameForYear(et, S.adYear);
      return {
        label: '科举功名阶梯',
        current: S.officialPost ? (cur.name + ' · ' + S.officialPost) : cur.name,
        next: nxtName ? ('下一关：' + nxtName) : '已登进士出仕巅峰',
        tier: et,
        maxTier: 6,
        pct: Math.round((et / 6) * 100)
      };
    }
    if (S.route === 'literati_lady') {
      var lt = Math.min(S.ladyFame || 0, LADY_FAME_TIERS.length - 1);
      cur = LADY_FAME_TIERS[lt];
      return {
        label: '江南才女名望',
        current: cur.name,
        next: cur.nextGoal ? ('下一目标：' + cur.nextGoal) : '已成江南文坛大家（享乡望优免）',
        tier: lt,
        maxTier: 4,
        pct: Math.round((lt / 4) * 100)
      };
    }
    if (S.route === 'venture') {
      var vt = Math.min(S.ventureScale || 0, 5);
      cur = VENTURE_SCALES[vt];
      nxt = VENTURE_SCALES[vt + 1];
      var vtObj = S.ventureType ? getVentureType(S.ventureType) : null;
      return {
        label: '市镇实业规模' + (vtObj ? (' · ' + vtObj.name) : ''),
        current: isF ? cur.name.replace('东家', '女东家').replace('机户', '女机户') : cur.name,
        next: nxt ? ('下一阶：' + nxt.name) : '已成江南巨富字号',
        tier: vt,
        maxTier: 5,
        pct: Math.round((vt / 5) * 100)
      };
    }
    if (S.route === 'military') {
      var ranks = getMilitaryRanks(S.gender);
      var mr = Math.min(S.militaryRank || 0, ranks.length - 1);
      cur = ranks[mr];
      nxt = ranks[mr + 1];
      return {
        label: isF ? '巾帼义勇阶梯' : '军功官阶阶梯',
        current: cur.name + '（军功 ' + (S.militaryMerit || 0) + '）',
        next: nxt ? ('需军功 ' + nxt.needMerit + ' 晋「' + nxt.name + '」') : '已登封赏巅峰（享优免）',
        tier: mr,
        maxTier: 5,
        pct: Math.round((mr / 5) * 100)
      };
    }
    if (S.route === 'daoist') {
      best = 0;
      for (i = 0; i < DAOIST_TIERS.length; i++) {
        if ((S.daoLevel || 0) >= DAOIST_TIERS[i].needLevel) best = i;
      }
      if (S.daoTitle) best = 4;
      cur = DAOIST_TIERS[best];
      nxt = DAOIST_TIERS[best + 1];
      var cname = S.daoTitle || (isF ? cur.name.replace('真人/元君', '元君') : cur.name.replace('真人/元君', '真人'));
      return {
        label: '方外修道境界' + (S.daoSect ? (' · ' + S.daoSect) : ''),
        current: cname + '（道行 ' + (S.daoLevel || 0) + ' 层）',
        next: nxt ? ('道行 ' + nxt.needLevel + ' 层晋「' + nxt.name.replace('真人/元君', isF ? '元君' : '真人') + '」') : '道行圆满，有望九旬羽化传奇',
        tier: best,
        maxTier: 4,
        pct: Math.round((best / 4) * 100)
      };
    }
    if (S.route === 'farming') {
      best = 0;
      for (i = 0; i < FARMING_TIERS.length; i++) {
        if ((S.land || 0) >= FARMING_TIERS[i].needLand && ((S.skills && S.skills.farm) || 0) >= FARMING_TIERS[i].needFarm) best = i;
      }
      cur = FARMING_TIERS[best];
      nxt = FARMING_TIERS[best + 1];
      return {
        label: '农家置业阶梯',
        current: cur.name + '（' + (S.land || 0) + '亩）',
        next: nxt ? ('需 ' + nxt.needLand + ' 亩且农事≥' + nxt.needFarm + ' 晋「' + nxt.name + '」') : '已成十里八乡推重的良田大户',
        tier: best,
        maxTier: 4,
        pct: Math.round((best / 4) * 100)
      };
    }
    if (S.route === 'craft') {
      best = 0;
      for (i = 0; i < CRAFT_TIERS.length; i++) {
        if (((S.skills && S.skills.craft) || 0) >= CRAFT_TIERS[i].needCraft && (S.reputation || 0) >= CRAFT_TIERS[i].needRep) best = i;
      }
      cur = CRAFT_TIERS[best];
      nxt = CRAFT_TIERS[best + 1];
      return {
        label: isF ? '顾绣名家阶梯' : '市镇匠师阶梯',
        current: isF ? cur.femaleName : cur.name,
        next: nxt ? ('需手艺≥' + nxt.needCraft + ' 且商誉≥' + nxt.needRep + ' 晋「' + (isF ? nxt.femaleName : nxt.name) + '」') : '已登江南一代宗师',
        tier: best,
        maxTier: 4,
        pct: Math.round((best / 4) * 100)
      };
    }
    if (S.route === 'merchant') {
      var netW = (S.silver || 0) + (S.copper || 0) / 1000 + (S.land || 0) * 0.8 - (S.debt || 0);
      best = 0;
      for (i = 0; i < MERCHANT_TIERS.length; i++) {
        if ((S.reputation || 0) >= MERCHANT_TIERS[i].needRep && netW >= MERCHANT_TIERS[i].needWealth) best = i;
      }
      cur = MERCHANT_TIERS[best];
      nxt = MERCHANT_TIERS[best + 1];
      return {
        label: '江南商道阶梯',
        current: isF ? cur.femaleName : cur.name,
        next: nxt ? ('需商誉≥' + nxt.needRep + ' 且身家≥' + nxt.needWealth + '两 晋「' + (isF ? nxt.femaleName : nxt.name) + '」') : '已成汇通南北江南巨贾',
        tier: best,
        maxTier: 4,
        pct: Math.round((best / 4) * 100)
      };
    }
    return null;
  }

  // ═══ 主角性情底色（6 种鲜明江南性情：直接影响数值效率并解锁隐藏事件选项！） ═══
  var TRAITS = [
    {
      id: 'shrewd',
      name: '精明算计',
      tag: '生财有道',
      short: '商号实业与粮市获利 +12%，多事件解锁精算反赚选项',
      desc: '眼里揉不得糊涂账，极擅察言观色、逢低吸纳，在市镇商海与田契往来里最不吃亏。',
      tradeMult: 1.12,
      examBonus: 0,
      riskBonus: 0.03,
      upkeepSave: 0.05,
      craftBonus: 0
    },
    {
      id: 'chivalrous',
      name: '古道热肠',
      tag: '重情仗义',
      short: '宗族与故人情谊涨势更旺，战功与断事尤具威望，解锁仗义隐藏选项',
      desc: '见不得弱者受欺，一诺千金；虽常替人操心破费，却极易在危难时得贵人乡邻死力相护。',
      tradeMult: 1.0,
      examBonus: 0,
      riskBonus: 0.04,
      upkeepSave: 0,
      craftBonus: 0
    },
    {
      id: 'scholarly',
      name: '清雅文心',
      tag: '书香灵悟',
      short: '科举与才女扬名成算 +5%、研读悟性高，解锁引经据典隐藏选项',
      desc: '自幼对诗书笔墨有天然灵气，谈吐温润不俗，无论应举还是结社论道都极易赢得名师青眼。',
      tradeMult: 1.0,
      examBonus: 0.05,
      riskBonus: 0,
      upkeepSave: 0,
      craftBonus: 0
    },
    {
      id: 'bold',
      name: '胆大敢闯',
      tag: '险中求富',
      short: '海贸、军功与险中求财成算 +8%，解锁孤注一掷隐藏选项',
      desc: '生就一副敢赌敢闯的江湖胆气，越是风浪大越敢押重注，极易大起大落写出传奇一生。',
      tradeMult: 1.06,
      examBonus: 0,
      riskBonus: 0.08,
      upkeepSave: 0,
      craftBonus: 0
    },
    {
      id: 'steadfast',
      name: '沉稳持重',
      tag: '稳守根基',
      short: '日常持家开销再省 12%、逆境心气更稳，解锁未雨绸缪隐藏选项',
      desc: '遇事不慌、细水长流，哪怕碰上大灾荒或冤案风波也能咬牙稳住一家老小。',
      tradeMult: 1.0,
      examBonus: 0.02,
      riskBonus: 0,
      upkeepSave: 0.12,
      craftBonus: 0
    },
    {
      id: 'ingenious',
      name: '灵心巧手',
      tag: '百工巧思',
      short: '手艺、农桑与机坊出货额外 +12%，解锁巧思改良隐藏选项',
      desc: '天生一双巧手与活脑筋，木作织绣、改种桑棉乃至修缮器具总能琢磨出胜人一筹的窍门。',
      tradeMult: 1.04,
      examBonus: 0,
      riskBonus: 0.02,
      upkeepSave: 0.05,
      craftBonus: 0.12
    }
  ];

  // 儿女独立性格池（让每个孩子真正长出不同命运：好学成才、巧手兴家、爱闯闯祸或散漫败家！）
  var CHILD_PERSONALITIES = [
    { id: 'bright', name: '聪慧好学', note: '爱翻书卷、记性极佳，极易读出名堂。' },
    { id: 'diligent', name: '勤谨务实', note: '踏实肯干、懂得心疼父母，最稳妥顾家。' },
    { id: 'rebellious', name: '叛逆爱闯', note: '不甘守旧、爱结交江湖客，大成或闯祸皆在一念。' },
    { id: 'deft', name: '巧手灵心', note: '对织绣木作与商算一点就通，手艺商才出众。' },
    { id: 'wayward', name: '散漫贪玩', note: '嘴甜却好逛茶肆赌坊，若不严加管教极易惹债。' }
  ];

  function getTrait(id) {
    for (var i = 0; i < TRAITS.length; i++) {
      if (TRAITS[i].id === id) return TRAITS[i];
    }
    return TRAITS[4];
  }

  function pickTrait(seed, generation) {
    var idx = Math.floor(hashStr(String(seed) + '|trait|' + (generation || 1)) * TRAITS.length);
    return TRAITS[idx] || TRAITS[0];
  }

  function pickChildPersonality(seed, idx) {
    var r = hashStr(String(seed) + '|kidp|' + (idx || 0));
    if (r < 0.24) return CHILD_PERSONALITIES[0];
    if (r < 0.50) return CHILD_PERSONALITIES[1];
    if (r < 0.72) return CHILD_PERSONALITIES[2];
    if (r < 0.88) return CHILD_PERSONALITIES[3];
    return CHILD_PERSONALITIES[4];
  }

  var api = {
    ERAS: ERAS,
    CLIMATES: CLIMATES,
    TRAITS: TRAITS,
    CHILD_PERSONALITIES: CHILD_PERSONALITIES,
    SURNAMES: SURNAMES,
    MALE_GIVEN_NAMES: MALE_GIVEN_NAMES,
    FEMALE_GIVEN_NAMES: FEMALE_GIVEN_NAMES,
    BOY_NAMES: BOY_NAMES,
    GIRL_NAMES: GIRL_NAMES,
    PEER_POOL: PEER_POOL,
    ORIGINS: ORIGINS,
    ROUTES: ROUTES,
    VENTURE_TYPES: VENTURE_TYPES,
    SPOUSE_CANDIDATES: SPOUSE_CANDIDATES,
    FARMING_TIERS: FARMING_TIERS,
    CRAFT_TIERS: CRAFT_TIERS,
    MERCHANT_TIERS: MERCHANT_TIERS,
    EXAM_TIERS: EXAM_TIERS,
    LADY_FAME_TIERS: LADY_FAME_TIERS,
    MILITARY_RANKS: MILITARY_RANKS,
    MILITARY_RANKS_FEMALE: MILITARY_RANKS_FEMALE,
    VENTURE_SCALES: VENTURE_SCALES,
    DAOIST_TIERS: DAOIST_TIERS,
    formatMingYear: formatMingYear,
    getEraStage: getEraStage,
    formatEraSpan: formatEraSpan,
    getClimateById: getClimateById,
    pickClimate: pickClimate,
    randomName: randomName,
    pickPeer: pickPeer,
    hashStr: hashStr,
    getTrait: getTrait,
    pickTrait: pickTrait,
    pickChildPersonality: pickChildPersonality,
    getOrigin: getOrigin,
    getRoute: getRoute,
    getVentureType: getVentureType,
    getRoutesForGender: getRoutesForGender,
    getMilitaryRanks: getMilitaryRanks,
    getExamNameForYear: getExamNameForYear,
    getRouteLadder: getRouteLadder
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_DATA = api;
})(typeof window !== 'undefined' ? window : globalThis);
