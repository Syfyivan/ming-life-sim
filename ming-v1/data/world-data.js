(function (root) {
  'use strict';

  // ═══════════════════════════════════════════════════════════════
  // 《明·江南一生》v1.0 世界观、历史年表、家世、路线与人物档案库
  // 原则：严格三币守恒、零评分排名、历史肌理与人物温度并重
  // ═══════════════════════════════════════════════════════════════

  var ERAS = [
    { name: '嘉靖', start: 1522, end: 1566 },
    { name: '隆庆', start: 1567, end: 1572 },
    { name: '万历', start: 1573, end: 1620 },
    { name: '泰昌', start: 1620, end: 1620 },
    { name: '天启', start: 1621, end: 1627 },
    { name: '崇祯', start: 1628, end: 1644 },
    { name: '顺治/南明', start: 1645, end: 1661 },
    { name: '康熙', start: 1662, end: 1722 },
    { name: '雍正', start: 1723, end: 1735 },
    { name: '乾隆', start: 1736, end: 1795 }
  ];

  function formatMingYear(adYear) {
    var y = Math.max(1522, Math.floor(Number(adYear) || 1551));
    for (var i = 0; i < ERAS.length; i++) {
      var e = ERAS[i];
      if (y >= e.start && y <= e.end) {
        return e.name + (y - e.start + 1) + '年（约' + y + '）';
      }
    }
    return '约公元' + y + '年';
  }

  var CLIMATES = [
    {
      id: 'bumper',
      name: '风调雨顺',
      tag: '丰年',
      badge: 'good',
      ricePrice: 360,
      farmRiceMod: 1,
      tradeMod: 120,
      note: '太湖流域梅雨匀称，晚稻丰稔；市面米价略平，买粮度日松快些。'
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
      ricePrice: 450,
      farmRiceMod: 0,
      tradeMod: 220,
      note: '松江棉布与湖州辑里丝走俏外埠，市镇机坊、商号与手艺人皆有活钱。'
    },
    {
      id: 'drought',
      name: '伏夏亢旱',
      tag: '旱年',
      badge: 'thin',
      ricePrice: 560,
      farmRiceMod: -1,
      tradeMod: -80,
      note: '三伏少雨，高田龟裂，农人日夜踏车车水；市面米价上浮。'
    },
    {
      id: 'flood',
      name: '梅雨涝灾',
      tag: '水患',
      badge: 'bad',
      ricePrice: 640,
      farmRiceMod: -1,
      tradeMod: -140,
      note: '江南梅雨连月，低圩渍水、米价腾贵，家无余粮便极易借债。'
    },
    {
      id: 'wokou',
      name: '东南倭警',
      tag: '兵警',
      badge: 'bad',
      ricePrice: 580,
      farmRiceMod: 0,
      tradeMod: -220,
      note: '沿海烽烟频传，商船滞航、乡里编练保甲；乱世里军功与胆识亦有出路。'
    },
    {
      id: 'tax_reform',
      name: '清丈折银',
      tag: '重役',
      badge: 'thin',
      ricePrice: 490,
      farmRiceMod: 0,
      tradeMod: 40,
      note: '官府推行清丈田亩与一条鞭折银，现银紧俏，懂算识字者更能避开糊涂摊派。'
    }
  ];

  // 5 种明代江南初代出生家世（严格历史考据：民籍/军籍/匠籍）
  var ORIGINS = [
    {
      id: 'tenant',
      name: '民籍 · 江南佃农家',
      registry: '民籍',
      short: '四亩薄田，勤谨守灶',
      desc: '最典型的太湖平原民籍人家。父母守着四亩水田与一纸佃约，日子紧巴却有根基，全靠汗水与精打细算熬出头。',
      start: { silver: 1, copper: 750, rice: 4, land: 4, debt: 0, health: 80, family: 64 },
      childBonus: { farm: 1, chore: 1, literacy: 0, craft: 0 },
      annualBurden: null,
      fatherNote: '老实佃农，守着四亩水田与佃约养活一家，最看重仓里的口粮。',
      motherNote: '操持灶下并夜纺土布（母纺私账自理），总在青黄不接时替家里周旋。',
      brotherNote: '长你三岁，随父下田打理水口，将来看家分产与你各有担子。'
    },
    {
      id: 'landowner',
      name: '民籍 · 殷实自耕户',
      registry: '民籍',
      short: '十亩良田，家底宽裕',
      desc: '乡里少有的中产自耕户，自有十亩上等水田与几两现银，从小便可供束脩入私塾或做本钱创业；只是田多税重，里甲差役与亲邻借贷也盯得紧。',
      start: { silver: 5, copper: 1400, rice: 6, land: 10, debt: 0, health: 84, family: 72 },
      childBonus: { farm: 1, chore: 0, literacy: 1, craft: 0 },
      annualBurden: { type: 'land_levy', copper: 160, label: '田多里甲正杂役摊派' },
      fatherNote: '精于田契算账的殷实自耕户，守着十亩良田，最盼儿女守业或光大门楣。',
      motherNote: '持家有度，既照料中馈又留心子女启蒙与乡里人情。',
      brotherNote: '稳重老成，平日随父核田租与粮单，将来与你均分祖业。'
    },
    {
      id: 'artisan',
      name: '匠籍 · 市镇篾木手艺户',
      registry: '匠籍',
      short: '作坊傍身，按例纳班匠银',
      desc: '世袭匠籍人家，居于江南市镇运河畔，屋后只有两亩菜田，全家靠木作篾编手艺吃饭；按嘉靖四十一年定例须年纳班匠折银，却天生贴近市井商机。',
      start: { silver: 2, copper: 1100, rice: 3, land: 2, debt: 0, health: 80, family: 66 },
      childBonus: { farm: 0, chore: 1, literacy: 0, craft: 2 },
      annualBurden: { type: 'artisan_tax', copper: 140, label: '世袭匠籍班匠折银' },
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
      start: { silver: 1, copper: 650, rice: 3, land: 3, debt: 1, health: 74, family: 74 },
      childBonus: { farm: 0, chore: 0, literacy: 2, craft: 0 },
      annualBurden: null,
      fatherNote: '考了半辈子童试的乡馆先生，清贫守礼，把一生的读书盼头都写在旧注疏里。',
      motherNote: '通晓些文墨，靠夜织与帮人缝补硬撑起一户清贫书香门第。',
      brotherNote: '见家中供读艰难，早早弃儒务农扛起柴米，把书箱多让给了你。'
    },
    {
      id: 'military',
      name: '军籍 · 江南卫所军户',
      registry: '军籍',
      short: '世袭兵册，重负亦藏胆气',
      desc: '明初编入太仓/金山卫所的世袭军户，守着四亩军屯薄田，年年要凑一笔原籍卫所军装盘缠；家风硬朗重义，乱世投军抗倭更有天然门路。',
      start: { silver: 1, copper: 800, rice: 4, land: 4, debt: 0, health: 88, family: 68 },
      childBonus: { farm: 1, chore: 0, literacy: 0, craft: 1 },
      annualBurden: { type: 'military_levy', copper: 150, label: '世袭军户卫所军装盘缠' },
      fatherNote: '身板硬朗的军户户主，年年为卫所勾军盘缠奔忙，却教出孩子一身胆气。',
      motherNote: '能扛事、嘴硬心软，把军户人家的烟火撑得稳稳当当。',
      brotherNote: '身为长子，按例先顶着原籍卫所名册的头一份差事。'
    }
  ];

  // 8 条人生主干路线（严格区分男女史实视角，同时保证双方都有同等深度与极高上限！）
  var ROUTES = [
    {
      id: 'farming',
      name: '留乡耕织 · 守田立户',
      femaleName: '留乡耕织 · 桑棉持家',
      tag: '稳守根本',
      gender: 'both',
      scene: 'farm',
      summary: '守住江南水田与桑棉织机，在稻桑改种、圩田修堤与置买良田中步步扩产，把薄田做成十里八乡称道的殷实大户。',
      baseIncome: { rice: 3, copper: 380 },
      unlockHint: '无前置门槛，有田有米最稳当'
    },
    {
      id: 'craft',
      name: '入城学艺 · 匠作名师',
      femaleName: '入城绣坊 · 顾绣名家',
      tag: '一技傍身',
      gender: 'both',
      scene: 'town',
      summary: '进江南市镇拜师学篾木/织染/顾绣手艺，从学徒熬到掌作名师，凭口碑接官府与大户定活，甚至自立门面收徒传艺。',
      baseIncome: { rice: 1, copper: 920 },
      unlockHint: '幼年手艺高者上手更快、工价更高'
    },
    {
      id: 'merchant',
      name: '商号走货 · 亦贾亦儒',
      femaleName: '市镇商号 · 女掌柜',
      tag: '商海纵横',
      gender: 'both',
      scene: 'canal',
      summary: '顺京杭运河与江南水网跑丝茶棉布行情，低买高卖、结交牙行主顾，借隆庆开关与市镇商潮积累厚银。',
      baseIncome: { rice: 0, copper: 1180 },
      unlockHint: '识字记账者不易吃亏，风险与回报并存'
    },
    {
      id: 'scholar',
      name: '读书应举 · 科甲功名',
      femaleName: null,
      tag: '十年寒窗',
      gender: 'male',
      scene: 'academy',
      summary: '循明制逐关冲击县试 → 府试 → 院试（入泮生员享丁役优免）→ 岁考补廪 → 南京应天府乡试中举，以文脉光耀门楣。',
      baseIncome: { rice: 0, copper: 620 },
      unlockHint: '幼年启蒙识字者起手占优；需持续兼顾生计与文笔'
    },
    {
      id: 'literati_lady',
      name: null,
      femaleName: '闺塾诗社 · 刻书才女',
      tag: '晚明风雅',
      gender: 'female',
      scene: 'academy',
      summary: '晚明江南才女文化鼎盛！入闺塾研习诗文书画，主持女子诗社、批点闺阁诗集、经营刻书坊与设帐教女蒙童，以才名享誉江南。',
      baseIncome: { rice: 0, copper: 780 },
      unlockHint: '明末江南真实风尚（如沈宜修、黄媛介），识字底子越厚名望越盛'
    },
    {
      id: 'venture',
      name: '市镇实业 · 开坊机户',
      femaleName: '织坊实业 · 江南女东家',
      tag: '白手巨富',
      gender: 'both',
      scene: 'workshop',
      summary: '顺应嘉靖万历“机户出资、机工出力”之势，开办丝布机坊/刻书坊/茶楼，雇工扩厂、押货月港海贸，冲击江南巨富。',
      baseIncome: { rice: 0, copper: 1050 },
      unlockHint: '有本钱或敢先摆摊攒本皆可起步，上限极高'
    },
    {
      id: 'daoist',
      name: '方外修道 · 入山问道',
      femaleName: '女冠问道 · 方外清修',
      tag: '长生奇遇',
      gender: 'both',
      scene: 'mountain',
      summary: '择入龙虎正一派（火居可成家传业）或武当全真派（清修高寿），行医济世、斋醮静修、乃至嘉靖朝进京献方敕封真人/元君，享八九十岁羽化传奇。',
      baseIncome: { rice: 1, copper: 720 },
      unlockHint: '重体魄与道行积累，可婚可独身，寿数最长'
    },
    {
      id: 'military',
      name: '抗倭投军 · 疆场立功',
      femaleName: '巾帼乡勇 · 保境抗倭',
      tag: '铁血封赏',
      gender: 'both',
      scene: 'coast',
      summary: '东南倭患正炽！入戚家军/江南乡勇操练鸳鸯阵、研读《纪效新书》、沿海御倭血战，从新兵步步升至小旗、总旗、卫所百户乃至抗倭守备。',
      baseIncome: { rice: 1, copper: 860 },
      unlockHint: '重体魄与武艺，军户出身尤有门路，升至守备享武职优免'
    }
  ];

  // 可结亲伴侣档案（男女双视角，各有性格、家世、真实能力与互动台词）
  var SPOUSE_CANDIDATES = {
    male_seeking_wife: [
      {
        id: 'shen_weaver',
        name: '沈青娘',
        surname: '沈氏',
        origin: '松江织布农家女',
        trait: '善织勤勉',
        personality: '性情温婉却有韧劲，一架木织机能织出十里八乡最好的标布。',
        copperBonus: 260,
        riceBonus: 0,
        scholarBonus: 0,
        dowryCopper: 450,
        giftCostCopper: 480,
        likes: '新布料、逛灯市、一起盘算织机添置'
      },
      {
        id: 'zhou_account',
        name: '周明慧',
        surname: '周氏',
        origin: '市镇粮铺掌柜之女',
        trait: '精算持家',
        personality: '算盘打得噼啪响，嘴快心细，油盐米价门清，最不让人在账上吃亏。',
        copperBonus: 320,
        riceBonus: 0,
        scholarBonus: 0,
        dowryCopper: 680,
        giftCostCopper: 720,
        likes: '一起商议买卖、买田置业、逛集市看行情'
      },
      {
        id: 'gu_farm',
        name: '顾穗儿',
        surname: '顾氏',
        origin: '邻乡自耕农家女',
        trait: '熟农健朗',
        personality: '爽利爱笑、手脚麻利，插秧养蚕样样在行，家里有她顿顿热饭不断。',
        copperBonus: 140,
        riceBonus: 1,
        scholarBonus: 0,
        dowryCopper: 420,
        giftCostCopper: 420,
        likes: '踏青庙会、灶下帮手、安稳过小日子'
      },
      {
        id: 'lu_scholar',
        name: '陆婉清',
        surname: '陆氏',
        origin: '没落书香闺秀',
        trait: '通墨知礼',
        personality: '识文断字、性情雅致，能陪你灯下校卷论诗、亲自给儿女开蒙，只是身子略单薄。',
        copperBonus: 180,
        riceBonus: 0,
        scholarBonus: 1,
        dowryCopper: 520,
        giftCostCopper: 600,
        likes: '夜灯论诗、买新书画、文雅清谈'
      },
      {
        id: 'xu_needle',
        name: '徐锦娘',
        surname: '徐氏',
        origin: '城南绣坊手艺女',
        trait: '巧绣灵心',
        personality: '心思灵巧、善解人意，一手苏绣能贴补家用，最懂得体贴你的难处。',
        copperBonus: 280,
        riceBonus: 0,
        scholarBonus: 0,
        dowryCopper: 560,
        giftCostCopper: 560,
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
        copperBonus: 300,
        riceBonus: 0,
        scholarBonus: 0,
        dowryCopper: 520,
        giftCostCopper: 450,
        likes: '并肩打理作坊、冬夜围炉谈心'
      },
      {
        id: 'cheng_scholar',
        name: '程景明',
        surname: '程郎',
        origin: '寒门读书童生',
        trait: '温雅知音',
        personality: '敬重女子才学，愿与你灯下唱和诗文、同编书稿，甘做你背后稳妥的书生夫君。',
        copperBonus: 210,
        riceBonus: 0,
        scholarBonus: 1,
        dowryCopper: 440,
        giftCostCopper: 420,
        likes: '诗酒唱和、游春访古、共教儿女读诗'
      },
      {
        id: 'song_merchant',
        name: '宋致远',
        surname: '宋郎',
        origin: '运河丝茶客商',
        trait: '精明通达',
        personality: '见识广、手面活络，最欣赏有主见的女子，夫妻联手极易把生意做大。',
        copperBonus: 360,
        riceBonus: 0,
        scholarBonus: 0,
        dowryCopper: 650,
        giftCostCopper: 680,
        likes: '共商大买卖、同游姑苏市集'
      },
      {
        id: 'wu_farmer',
        name: '吴阿诚',
        surname: '吴郎',
        origin: '殷实自耕农家子',
        trait: '憨厚厚道',
        personality: '身强力壮、脾气极好，田里灶下全肯出力，给家里托起最厚实的一口热饭。',
        copperBonus: 180,
        riceBonus: 1,
        scholarBonus: 0,
        dowryCopper: 460,
        giftCostCopper: 400,
        likes: '春游庙会、家里烟火气、陪孩子玩耍'
      }
    ]
  };

  var BOY_NAMES = ['阿顺', '承祖', '文安', '明礼', '景行', '嘉禾', '守拙', '清远'];
  var GIRL_NAMES = ['兰儿', '慧娘', '绣云', '青黛', '婉宁', '秋月', '知微', '素心'];

  // 科举阶梯（男线）与 才女名望阶梯（女线）
  var EXAM_TIERS = [
    { tier: 0, name: '白丁童蒙', nextExam: '县试', clerk: '县衙礼房', cost: 160, baseProb: 0.56, gift: 140, honor: '县试登榜' },
    { tier: 1, name: '童生（县试已过）', nextExam: '府试', clerk: '府衙礼房', cost: 200, baseProb: 0.48, gift: 220, honor: '府试高中' },
    { tier: 2, name: '童生（府试已过）', nextExam: '院试', clerk: '学道衙门', cost: 260, baseProb: 0.42, gift: 360, honor: '院试入泮成生员（秀才）' },
    { tier: 3, name: '县学生员（秀才）', nextExam: '提学岁考补廪', clerk: '儒学教谕', cost: 180, baseProb: 0.52, gift: 260, honor: '岁考一等补廪生' },
    { tier: 4, name: '县学廪膳生员', nextExam: '南京应天府乡试', clerk: '江南贡院', cost: 1200, baseProb: 0.24, gift: 900, honor: '南直隶乡试中举（举人）' },
    { tier: 5, name: '南直隶举人（孝廉）', nextExam: '北京礼部会试', clerk: '礼部贡院', cost: 2200, baseProb: 0.16, gift: 1800, honor: '春闱登第成进士' },
    { tier: 6, name: '赐进士出身', nextExam: null, clerk: null, cost: 0, baseProb: 0, gift: 0, honor: '金榜进士' }
  ];

  var LADY_FAME_TIERS = [
    { tier: 0, name: '闺阁初学', nextGoal: '乡里诗社雅集', cost: 120, baseProb: 0.62, gift: 140 },
    { tier: 1, name: '清词闺秀', nextGoal: '刻印个人诗稿初集', cost: 240, baseProb: 0.54, gift: 280 },
    { tier: 2, name: '江南才女', nextGoal: '主持姑苏女子诗社', cost: 360, baseProb: 0.46, gift: 480 },
    { tier: 3, name: '诗社盟主 · 刻书名家', nextGoal: '编纂《吴越闺秀诗选》传世', cost: 680, baseProb: 0.38, gift: 880 },
    { tier: 4, name: '江南文坛大家', nextGoal: null, cost: 0, baseProb: 0, gift: 0 }
  ];

  var MILITARY_RANKS = [
    { rank: 0, name: '乡勇新兵', needMerit: 0, bonusCopper: 0, exempt: false },
    { rank: 1, name: '抗倭小旗', needMerit: 3, bonusCopper: 180, exempt: false },
    { rank: 2, name: '抗倭总旗', needMerit: 6, bonusCopper: 360, exempt: false },
    { rank: 3, name: '卫所百户', needMerit: 10, bonusCopper: 620, exempt: false },
    { rank: 4, name: '抗倭守备', needMerit: 15, bonusCopper: 960, exempt: true },
    { rank: 5, name: '江南参将', needMerit: 22, bonusCopper: 1400, exempt: true }
  ];

  var VENTURE_SCALES = [
    { scale: 0, name: '初筹微本', copperProfit: 0, silverProfit: 0 },
    { scale: 1, name: '巷口小作坊', copperProfit: 480, silverProfit: 0 },
    { scale: 2, name: '市镇机坊/书肆', copperProfit: 780, silverProfit: 1 },
    { scale: 3, name: '运河字号东家', copperProfit: 1080, silverProfit: 2 },
    { scale: 4, name: '江南大机户', copperProfit: 1450, silverProfit: 3 },
    { scale: 5, name: '江南巨富字号', copperProfit: 1900, silverProfit: 5 }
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

  function pickClimate(adYear, seed) {
    var r = hashStr(String(seed) + '|climate|' + String(adYear));
    if (r < 0.22) return CLIMATES[0];
    if (r < 0.46) return CLIMATES[1];
    if (r < 0.62) return CLIMATES[2];
    if (r < 0.74) return CLIMATES[3];
    if (r < 0.84) return CLIMATES[4];
    if (r < 0.93) return CLIMATES[5];
    return CLIMATES[6];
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

  var api = {
    ERAS: ERAS,
    CLIMATES: CLIMATES,
    ORIGINS: ORIGINS,
    ROUTES: ROUTES,
    SPOUSE_CANDIDATES: SPOUSE_CANDIDATES,
    BOY_NAMES: BOY_NAMES,
    GIRL_NAMES: GIRL_NAMES,
    EXAM_TIERS: EXAM_TIERS,
    LADY_FAME_TIERS: LADY_FAME_TIERS,
    MILITARY_RANKS: MILITARY_RANKS,
    VENTURE_SCALES: VENTURE_SCALES,
    formatMingYear: formatMingYear,
    hashStr: hashStr,
    pickClimate: pickClimate,
    getOrigin: getOrigin,
    getRoute: getRoute,
    getRoutesForGender: getRoutesForGender
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_DATA = api;
})(typeof window !== 'undefined' ? window : globalThis);
