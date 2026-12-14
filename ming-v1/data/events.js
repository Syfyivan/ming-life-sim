(function (root) {
  'use strict';

  var DATA = (typeof module !== 'undefined' && module.exports)
    ? require('./world-data.js')
    : root.MING_V1_DATA;

  function spName(S) {
    return (S.spouse && S.spouse.name) || (S.gender === '女' ? '夫君' : '妻室');
  }
  function spTitle(S) {
    return S.gender === '女' ? '夫君' : '妻室';
  }
  function inlawHome(S) {
    return S.gender === '女' ? '婆家' : '岳家';
  }
  function inlawKin(S) {
    return S.gender === '女' ? '小叔子' : '小舅子';
  }
  function peerName(S) {
    return (S.cast && S.cast.peer && S.cast.peer.name) || '王小乙';
  }
  function hasCopper(S, n) {
    return (S.copper || 0) + (S.silver || 0) * 1000 >= n;
  }
  function findChildInAgeRange(S, minAge, maxAge, allowAdopted, requireUnmarried) {
    var kids = S.children || [];
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (!allowAdopted && c.adopted) continue;
      if (requireUnmarried && c.married) continue;
      var age = S.age - (c.bornAge || S.age);
      if (age >= minAge && age <= maxAge) return c;
    }
    return null;
  }

  // 所有 63 个事件严守铁律：
  // 1. 任何资产状态下（即使 0 银 0 钱 0 米）至少 1 个选项可点，绝不卡死
  // 2. 严格状态门控：未婚/无子/已逝长辈/历史年代/男女措辞 0 穿帮
  // 3. 免费选项绝不暗拆整银
  var EVENTS = [
    // ═══════════════════════════════════════════════════════
    // 一、幼年成长事件（9 个：5 个出身专属 + 4 个通用成长）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_child_origin_tenant',
      tag: '农家初晓',
      priority: 11,
      cond: function (S) { return S.stage === 'childhood' && S.originId === 'tenant' && S.age >= 6 && S.age <= 15; },
      title: function () { return '秋收量租风波 · 地主家管事多撇一升谷'; },
      scene: function () {
        return '秋稻刚晒干入箩，东家管事带着加厚木沿的大租斗上门收租。你站在谷场边一眼看出管事脚尖暗踩斗沿，父亲搓着手不敢多言，怕明年被退佃。';
      },
      choices: function () {
        return [
          {
            label: '帮家里细算斗数，拉上邻户做见证和气据理力争',
            costText: '体魄-2',
            effectText: '识字+1 · 存米+1 · 家族+4 · 心气+5',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(10, S.skills.literacy + 1);
              ctx.delta({ rice: 1, health: -2, family: 4, mood: 5 });
              ctx.addChronicle('谷场护租显灵气', S.age + '岁识破管事大斗多量，替家里守住一石口粮。');
              return '邻户围上来一瞧，管事自知理亏讪讪换回公斗，父亲破天荒夸你有算计、有胆识！';
            }
          },
          {
            label: '记下这口气，发誓长大必攒钱买自家水田',
            costText: '无支出',
            effectText: '农事+1 · 持家+1 · 心气+4',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.farm = Math.min(10, S.skills.farm + 1);
              S.skills.chore = Math.min(10, S.skills.chore + 1);
              ctx.delta({ mood: 4 });
              return '你默默把这一幕刻在心里，发愿往后一定要置下属于自家的红契良田。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_origin_landowner',
      tag: '大户见闻',
      priority: 11,
      cond: function (S) { return S.stage === 'childhood' && S.originId === 'landowner' && S.age >= 6 && S.age <= 15; },
      title: function () { return '里长登门催里甲折银 · 初识田赋账册'; },
      scene: function () {
        return '家里十亩良田在乡里显眼，里长趁秋凉拎着黄册底账上门摊派修堤杂银。父亲把旧田契和税票铺满八仙桌，叫你凑近灯下学着看鱼鳞图册与折银算法。';
      },
      choices: function (S) {
        return [
          {
            label: '认真帮父亲核对税票，抓出两笔重复摊派的糊涂账',
            costText: '体魄-2',
            effectText: '识字+2 · 持家+1 · 为家省下铜钱+120',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(10, S.skills.literacy + 2);
              S.skills.chore = Math.min(10, S.skills.chore + 1);
              ctx.delta({ copper: 120, health: -2, family: 4, mood: 5 });
              ctx.addChronicle('幼年核明里甲税账', S.age + '岁在灯下核出重复摊派，替家中省下杂银。');
              return '里长听完你念出的田号亩数连连改口，父亲拍案笑道：“家业交给懂账的娃才稳当！”';
            }
          },
          {
            label: '随长辈备礼请里长吃顿薄酒，先结一份乡里善缘',
            costText: '铜钱-80',
            effectText: '家族+6 · 商誉+1 · 心气+4',
            can: function () { return hasCopper(S, 80); },
            why: '铜钱不足80文',
            run: function (S, ctx) {
              ctx.spendCopper(80);
              ctx.addReputation(1);
              ctx.delta({ family: 6, mood: 4 });
              return '一壶温黄酒把差役口风谈顺了不少，你也头一回领教了江南乡里的人情世故。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_origin_artisan',
      tag: '匠户家风',
      priority: 11,
      cond: function (S) { return S.stage === 'childhood' && S.originId === 'artisan' && S.age >= 6 && S.age <= 15; },
      title: function () { return '作坊急赶婚嫁家具 · 班匠银催单又至'; },
      scene: function () {
        return '运河畔的老作坊正赶制一堂大户嫁妆木器，偏偏府里催班匠折银的差票又贴上了门。工期紧、银子急，屋里刨花漫天飞舞。';
      },
      choices: function () {
        return [
          {
            label: '连夜帮着打磨榫卯、分拣丝料，提前交出精工活计',
            costText: '体魄-3',
            effectText: '手艺+2 · 铜钱+110 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.craft = Math.min(10, S.skills.craft + 2);
              ctx.delta({ copper: 110, health: -3, family: 3, mood: 5 });
              ctx.addChronicle('匠户作坊急工显巧手', S.age + '岁连夜协力赶出精工嫁妆，解了班匠银之急。');
              return '主顾验货时赞不绝口，多赏了百十文喜钱，把这年的班匠银稳稳凑齐了。';
            }
          },
          {
            label: '替家里跑市镇牙行赊进便宜好木料，省下一截本钱',
            costText: '无支出',
            effectText: '持家+2 · 商誉+1 · 铜钱+60',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.chore = Math.min(10, S.skills.chore + 2);
              ctx.addReputation(1);
              ctx.delta({ copper: 60, mood: 4 });
              return '你跟着老伙计在码头货比三家，摸清了市镇进料的门道。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_origin_scholar',
      tag: '寒门书香',
      priority: 11,
      cond: function (S) { return S.stage === 'childhood' && S.originId === 'scholar' && S.age >= 6 && S.age <= 15; },
      title: function () { return '岁末缺米 · 典卖祖传旧注疏还是忍饥守卷？'; },
      scene: function () {
        return '腊月霜寒，家里的旧米缸快见了底，书肆伙计听说你家藏着一套前辈朱批《四书集注》，愿出二百文收去。屋里静悄悄的，油灯映着那箱泛黄书卷。';
      },
      choices: function () {
        return [
          {
            label: '护住祖传书箱不卖，去镇上替人写春联桃符换米钱',
            costText: '体魄-3',
            effectText: '识字+2 · 铜钱+90 · 家族+5 · 心气+6',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(10, S.skills.literacy + 2);
              ctx.delta({ copper: 90, health: -3, family: 5, mood: 6 });
              ctx.addChronicle('寒门写春联护书箱', S.age + '岁寒冬挥毫卖春联保住祖传旧籍，乡邻交口称赞。');
              return '寒风里冻红了手指，却凭一笔清秀馆阁小楷换回满袋新米，保住了那箱书香！';
            }
          },
          {
            label: '忍痛割爱典出复本旧书，先让全家过个饱暖年',
            costText: '无支出',
            effectText: '铜钱+200 · 存米+1 · 体魄+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 200, rice: 1, health: 3, mood: -2 });
              return '人活下来书才读得下去。看着锅里腾起的白米饭香气，你暗暗发誓将来要买回十倍藏书。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_origin_military',
      tag: '军户胆气',
      priority: 11,
      cond: function (S) { return S.stage === 'childhood' && S.originId === 'military' && S.age >= 6 && S.age <= 15; },
      title: function () { return '卫所勾军清册抵门 · 校场旁初试弓刀'; },
      scene: function () {
        return '卫所军吏拿着世袭军籍黄册前来查丁并催凑军装银。军吏腰佩腰刀、步履沉稳，见你站在晒谷场上眼神不怯，笑着递过一根白蜡木杆试你的臂力。';
      },
      choices: function () {
        return [
          {
            label: '咬牙稳稳舞出一套庄稼把式，赢得军吏赏识指点',
            costText: '体魄-2',
            effectText: '武艺+2 · 体魄+4 · 家族+4 · 心气+6',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.martial = Math.min(10, S.skills.martial + 2);
              ctx.delta({ health: 4, family: 4, mood: 6 });
              ctx.addChronicle('军户幼年校场试艺', S.age + '岁接过木杆不怯场，得卫所老兵指点拳脚门路。');
              return '军吏哈哈大笑，临走还多教了你几招扎马步与防身枪架，说你是块好料子！';
            }
          },
          {
            label: '细细打听卫所免差折银的规矩，帮家里把账算明白',
            costText: '无支出',
            effectText: '识字+1 · 持家+1 · 铜钱+80（省下糊涂盘缠）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(10, S.skills.literacy + 1);
              S.skills.chore = Math.min(10, S.skills.chore + 1);
              ctx.delta({ copper: 80, mood: 3 });
              return '摸清了卫所定例，没被中间差役多敲去一文冤枉钱。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_village_school',
      tag: '幼年际遇',
      priority: 6,
      cond: function (S) { return S.stage === 'childhood' && S.age >= 6 && S.age <= 11; },
      title: function (S) { return S.gender === '女' ? '族中老儒开闺塾 · 旁听识字' : '宗族义塾开馆 · 老秀才招蒙童'; },
      scene: function (S) {
        var kinWho = (S.cast.mother && S.cast.mother.alive) ? '母亲' : '家中长辈';
        return S.gender === '女'
          ? '邻巷教蒙童的陈老先生宅院外，常飘出朗朗读书声。你隔着花窗默背了半本《千字文》，老先生的女儿看出你悟性极高，悄声问你愿不愿拿几十文束脩进闺塾一起听讲。'
          : '祠堂偏厅今年重开宗族义塾，老秀才收族中子弟极宽厚。' + kinWho + '在灯下把攒下的铜钱数了又数，问你愿不愿把这口现钱押在识字开蒙上。';
      },
      choices: function (S) {
        var borrowWho = S.cast.brother ? '兄长与乡邻' : '乡邻蒙师';
        return [
          {
            label: '交一笔薄束脩，正经入塾开蒙认字',
            costText: '铜钱-150',
            effectText: '识字+2 · 心气+5 · 家传文脉起势',
            can: function () { return hasCopper(S, 150); },
            why: '银钱不足150文',
            run: function (S, ctx) {
              ctx.spendCopper(150);
              S.skills.literacy = Math.min(10, S.skills.literacy + 2);
              ctx.delta({ mood: 5, family: 2 });
              ctx.addChronicle('幼年入塾开蒙', S.age + '岁凑出束脩入塾认字，第一次摸到《三百千》与笔墨。');
              return '先生教得极细，你一笔一划描红，心里第一次生出走出村口看看天地的念头。';
            }
          },
          {
            label: '省下束脩，白天帮家、夜里向' + borrowWho + '借旧历书自认',
            costText: '体魄-3',
            effectText: '识字+1 · 持家+1 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(10, S.skills.literacy + 1);
              S.skills.chore = Math.min(10, S.skills.chore + 1);
              ctx.delta({ health: -3, family: 3 });
              return '虽没进成学堂，你在灶火边照着旧历书与契纸硬认下了百十个常用字，长辈夸你懂事。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_craft_master',
      tag: '市井奇缘',
      priority: 5,
      cond: function (S) { return S.stage === 'childhood' && S.age >= 10 && S.age <= 15; },
      title: function (S) { return S.gender === '女' ? '镇上绣娘相中你的巧手' : '走街老木匠愿收你打下手'; },
      scene: function (S) {
        return S.gender === '女'
          ? '镇上顾家绣坊的林绣娘来村里收丝线，瞧见你纳的鞋底针脚匀净利落，笑着说若肯抽空跟她学两月挑花顾绣，往后手里便有了一门体面活计。'
          : '村口修祠堂梁架的老木匠见你递卯榫眼色极准，拍着你的肩说：“庄稼看老天，手艺看自己。肯吃苦的话，这个秋冬跟着老汉打打下手？”';
      },
      choices: function (S) {
        return [
          {
            label: '拜师打下手，苦学一手真手艺',
            costText: '铜钱-60 · 体魄-4',
            effectText: '手艺+2 · 铜钱+90（工钱）· 日后百业皆可贴家',
            can: function () { return hasCopper(S, 60); },
            why: '备薄礼不足60文',
            run: function (S, ctx) {
              ctx.spendCopper(60);
              ctx.delta({ copper: 90, health: -4, mood: 4 });
              S.skills.craft = Math.min(10, S.skills.craft + 2);
              ctx.addChronicle('少年习得手艺', S.age + '岁拜师习艺，手艺进益，攒下立身底气。');
              return '磨破几层手指皮，却换回实打实的工钱与一手旁人抢不走的营生。';
            }
          },
          {
            label: '留在家里照看田亩灶下，不往外跑',
            costText: '无支出',
            effectText: '农事+1 · 体魄+3 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.farm = Math.min(10, S.skills.farm + 1);
              ctx.delta({ health: 3, family: 3 });
              return '你留在屋里替家里搭把手，把自家的地和灶火守得安安稳稳。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_peer_intro',
      tag: '少年故人',
      priority: 7,
      cond: function (S) { return S.stage === 'childhood' && S.age >= 10 && S.age <= 15; },
      title: function (S) { return '河埠头结识同龄故人 · ' + peerName(S); },
      scene: function (S) {
        var pn = peerName(S);
        var pPron = (S.cast.peer && S.cast.peer.gender === '女') ? '她' : '他';
        return '同里同甲的' + pn + '与你同岁，性情' + ((S.cast.peer && S.cast.peer.trait) || '机灵') + '。夏夜里两人坐在运河石桥上吹风，' + pPron + '指着南来北往的米船与丝船问你：“等过了十六，你是打算守着这几亩水田，还是去外面闯一闯？”';
      },
      choices: function (S) {
        var pn = peerName(S);
        var pPron = (S.cast.peer && S.cast.peer.gender === '女') ? '她' : '他';
        return [
          {
            label: '与' + pPron + '击掌约定：各自挣出一番光景，莫忘今日桥头话',
            costText: '无支出',
            effectText: '心气+6 · ' + pn + '情谊+15（中年晚年自有重逢回响）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ mood: 6 });
              S.cast.peer.trust = Math.min(100, (S.cast.peer.trust || 55) + 15);
              ctx.addChronicle('桥头订交' + pn, S.age + '岁与同里同龄人' + pn + '石桥夜话，各自立下志向。');
              return '晚风吹过稻穗，两个少年的笑声落在运河水里，往后数十年浮沉里' + pPron + '都会是你的一面镜子。';
            }
          },
          {
            label: '把兜里攒的几文糖钱分' + pPron + '一半，劝' + pPron + '行路留三分稳妥',
            costText: '铜钱-20',
            effectText: '家族+2 · ' + pn + '情谊+22',
            can: function () { return hasCopper(S, 20); },
            why: '铜钱不足20文',
            run: function (S, ctx) {
              ctx.spendCopper(20);
              ctx.delta({ family: 2, mood: 4 });
              S.cast.peer.trust = Math.min(100, (S.cast.peer.trust || 55) + 22);
              ctx.addChronicle('分糖订交' + pn, S.age + '岁在运河桥头与' + pn + '分食糖瓜，结为莫逆。');
              return pn + '把这半分人情记了半辈子，笑着说将来谁难了互相搭把手。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_spring_fair',
      tag: '江南童趣',
      priority: 4,
      cond: function (S) { return S.stage === 'childhood' && S.age >= 6 && S.age <= 15; },
      title: function () { return '清明草台社戏 · 庙会百工烟火'; },
      scene: function () {
        return '清明踏青时节，镇口河滩搭起高台唱昆腔社戏，台下捏面人、打铁器、卖松江花布与旧书摊挤得水泄不通。这是你幼年难得见识江南繁华市井的一天。';
      },
      choices: function () {
        return [
          {
            label: '凑到书画摊和织布摊前细看门道，听老客商讲四方见闻',
            costText: '无支出',
            effectText: '心气+6 · 商誉+1 · 识字+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(10, S.skills.literacy + 1);
              ctx.addReputation(1);
              ctx.delta({ mood: 6 });
              return '你在摊前听得入神，第一次知道运河尽头还有苏州、南京与海船商港。';
            }
          },
          {
            label: '顺手帮卖糖藕的阿婆搭把手抬担子，换一碗热桂花藕与好体格',
            costText: '无支出',
            effectText: '体魄+5 · 家族+3 · 心气+4',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: 5, family: 3, mood: 4 });
              return '阿婆笑着多盛了两勺桂花蜜，说你这孩子心善力壮、日后必有福气。';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 二、八路专属深度剧情（每路 3 个，共 24 个！）
    // ═══════════════════════════════════════════════════════
    // --- 科举（3） ---
    {
      id: 'evt_exam_clerk',
      tag: '科场暗流',
      priority: 7,
      cond: function (S) { return S.gender === '男' && S.route === 'scholar' && S.stage !== 'childhood' && S.examTier < 3; },
      title: function (S) {
        var tier = DATA.EXAM_TIERS[S.examTier] || DATA.EXAM_TIERS[0];
        return tier.nextExam + '将近 · 同窗暗约打点' + tier.clerk;
      },
      scene: function (S) {
        var tier = DATA.EXAM_TIERS[S.examTier] || DATA.EXAM_TIERS[0];
        return tier.nextExam + '眼看就要开考，两位富户同窗拉你进茶楼压低声音道：' + tier.clerk + '的书吏透了风，每人凑二百文茶水费，既免保结刁难，坐号还能排在前头。乡塾刘先生平日最恨这等钻营。';
      },
      choices: function (S) {
        var tier = DATA.EXAM_TIERS[S.examTier] || DATA.EXAM_TIERS[0];
        return [
          {
            label: '拱手婉拒，只凭真才实学下场应' + tier.nextExam,
            costText: '无支出',
            effectText: '文才+2 · 家族+4 · 下次考试成算+6%',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.06);
              ctx.delta({ family: 4, mood: 6 });
              ctx.addChronicle('科场守正拒贿', tier.nextExam + '前拒不同窗通关节，刘塾师连夜为之点批文章。');
              return '刘塾师闻知后连夜多替你批改了三篇制艺，直夸你脊梁骨立得住。';
            }
          },
          {
            label: '咬牙凑二百文随众打点，免得手续被人卡死',
            costText: '铜钱-200',
            effectText: '下次考试成算+10% · 心气-4 · 家族-2',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.10);
              ctx.delta({ mood: -4, family: -2 });
              return '银钱递进去后，衙门办保结果然痛快了许多，只是夜里想起父母血汗钱心里沉甸甸的。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_scholar_literary_society',
      tag: '江南文社',
      priority: 6,
      cond: function (S) { return S.gender === '男' && S.route === 'scholar' && S.age >= 18 && S.age <= 52; },
      title: function () { return '姑苏文社雅集 · 评文刻稿风潮'; },
      scene: function () {
        return '江南士子最盛结社切磋制艺！苏州城外几名廪生邀你入社评文，若肯凑些纸墨印资将社中佳作汇刻流行，不仅能磨砺文锋，还能结识府县名师。';
      },
      choices: function (S) {
        return [
          {
            label: '凑一百八十文入社刊文，切磋八股经义',
            costText: '铜钱-180',
            effectText: '文才+2 · 商誉+2 · 下次应试成算+8%',
            can: function () { return hasCopper(S, 180); },
            why: '银钱不足180文',
            run: function (S, ctx) {
              ctx.spendCopper(180);
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.08);
              ctx.addReputation(2);
              ctx.delta({ mood: 7, family: 3 });
              ctx.addChronicle('入姑苏文社刻稿', S.age + '岁加入江南文社评文刊稿，文锋大进。');
              return '一篇策论被社长朱笔圈满，传抄出社后连城里书院先生都记住了你的名字！';
            }
          },
          {
            label: '省下印资，自带茶点旁听辩论、默默记下要点',
            costText: '无支出',
            effectText: '文才+1 · 心气+4',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(12, S.skills.literacy + 1);
              ctx.delta({ mood: 4 });
              return '听了一日名士评文，胸中对经义破题豁然开朗，一文未花亦满载而归。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_scholar_jinshi_post',
      tag: '仕途清望',
      priority: 18,
      cond: function (S) { return S.gender === '男' && S.examTier >= 5 && S.stage !== 'childhood'; },
      title: function (S) { return S.examTier >= 6 ? '金榜进士授职 · 外放知县还是留修国史？' : '孝廉清望远播 · 乡绅延请主讲江南书院'; },
      scene: function (S) {
        return S.examTier >= 6
          ? '春闱登第后吏部观政期满，摆在你面前两条仕途：或外放江南一县作父母官，实打实替百姓理清赋役；或留任翰林清贵之地编修典籍、清名传世。'
          : '你已身负举人清望，苏州一位乡绅愿出厚束脩延请你出任东林/江南书院主讲，既能广收门生，又能攒足北上会试盘缠。';
      },
      choices: function (S) {
        return [
          {
            label: S.examTier >= 6 ? '请授江南知县 · 亲理农桑清丈减民累' : '慨然受聘书院主讲 · 广育江南后学',
            costText: '体魄-4',
            effectText: S.examTier >= 6 ? '授职「江南知县」· 白银+3两 · 家族+12 · 商誉+3' : '白银+2两 · 家族+8 · 下次会试成算+8%',
            can: function () { return true; },
            run: function (S, ctx) {
              if (S.examTier >= 6) {
                S.officialPost = '江南知县';
                ctx.addReputation(3);
                ctx.delta({ silver: 3, family: 12, mood: 12, health: -4 });
                ctx.addChronicle('进士出任江南知县', S.age + '岁外放江南知县，革除弊政、轻徭薄赋，百姓立生祠称颂。');
                return '上任三载平冤狱、修圩堤、清弊账，满县百姓呼为青天，门楣自此大振！';
              }
              S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.08);
              ctx.addReputation(2);
              ctx.delta({ silver: 2, family: 8, mood: 8, health: -4 });
              ctx.addChronicle('举人主讲江南书院', S.age + '岁受聘主讲书院，门生渐众，束脩厚实。');
              return '书院桃李渐盛，既攒足北上春闱盘缠，更在江南士林立住了声望。';
            }
          },
          {
            label: S.examTier >= 6 ? '留任翰林编修 · 著书立说清贵自守' : '婉辞繁务，只做客座点评以专心备考会试',
            costText: '无支出',
            effectText: S.examTier >= 6 ? '授职「翰林编修」· 白银+2两 · 心气+14 · 延年益寿' : '文才+2 · 铜钱+420 · 体魄+2',
            can: function () { return true; },
            run: function (S, ctx) {
              if (S.examTier >= 6) {
                S.officialPost = '翰林编修';
                ctx.addReputation(3);
                ctx.delta({ silver: 2, family: 10, mood: 14, health: 3 });
                ctx.addChronicle('授翰林编修清望', S.age + '岁入翰林编修典籍，不染尘俗，清誉满朝野。');
                return '清贵文臣远离官场倾轧，著书立说之余颐养身心，门庭清雅传世。';
              }
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              ctx.delta({ copper: 420, health: 2, mood: 5 });
              return '闲云野鹤般点评书院卷宗，既得润笔又不误自家闭门攻读。';
            }
          }
        ];
      }
    },

    // --- 闺阁才女（3，严守晚明江南史实：吴江午梦堂 / 姑苏清溪诗社！） ---
    {
      id: 'evt_lady_poetry_circle',
      tag: '晚明风雅',
      priority: 7,
      cond: function (S) { return S.gender === '女' && (S.route === 'literati_lady' || S.skills.literacy >= 4) && S.age >= 17 && S.age <= 48; },
      title: function () { return '吴江午梦堂雅集 · 江南闺秀诗社邀约'; },
      scene: function () {
        return '吴江与姑苏名门才女效法沈宜修「午梦堂」遗风，在虎丘水阁办起江南闺秀诗社。诸位女史读过你传抄出去的采菱词，遣人送来洒金笺邀你赴会，并提议合资把闺阁诗稿付梓刊刻。';
      },
      choices: function (S) {
        return [
          {
            label: '凑二百文入股刊刻《江南闺秀合集》',
            costText: '铜钱-200',
            effectText: '文才+2 · 才女名望晋升 · 书肆分红铜钱+340',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.ladyFame = Math.min(4, (S.ladyFame || 0) + 1);
              if (S.ladyFame >= 4) S.taxExempt = true;
              ctx.delta({ copper: 340, family: 5, mood: 10 });
              ctx.addChronicle('虎丘闺秀诗社刊稿传名', S.age + '岁赴江南闺秀诗社合刻诗集，一纸风行阊门书肆。');
              return '诗集在阊门书肆一印再印，不仅收回刊资还赚得丰厚润笔，你的名字头一回传遍吴中！';
            }
          },
          {
            label: '携清茶赴会即席赋诗，不贸然垫银刻书',
            costText: '无支出',
            effectText: '文才+1 · 心气+8 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(12, S.skills.literacy + 1);
              ctx.delta({ mood: 8, family: 3 });
              return '水阁清风里，一首咏荷七绝赢得满座击节赞叹，此后常有书坊来请你批点闺阁诗卷。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_lady_pirated_book',
      tag: '书肆风波',
      priority: 6,
      cond: function (S) { return S.route === 'literati_lady' && S.age >= 20 && S.age <= 55; },
      title: function () { return '阊门书商擅刻盗版诗集 · 维权还是借势？'; },
      scene: function () {
        return '苏州阊门一家精明书商未打招呼便把你散落的诗稿凑成一本《吴中才女新咏》翻刻售卖，还夹杂了不少错字。丫鬟气呼呼找来，问你如何处置。';
      },
      choices: function () {
        return [
          {
            label: '亲赴书坊校勘错字并谈定正版润笔分成，反客为主',
            costText: '体魄-2',
            effectText: '铜钱+320 · 商誉+2 · 下次扬名成算+7%',
            can: function () { return true; },
            run: function (S, ctx) {
              S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.07);
              ctx.addReputation(2);
              ctx.delta({ copper: 320, health: -2, mood: 7 });
              ctx.addChronicle('阊门书肆巧定润笔约', S.age + '岁从容与书商议定精校善本分成，既保诗格又增润笔。');
              return '书商见你气度从容、校本精绝，连忙赔礼改印精装善本，并奉上厚实润笔！';
            }
          },
          {
            label: '置之一笑：“诗能流传已属幸事”，闭门自写新卷',
            costText: '无支出',
            effectText: '文才+2 · 心气+8',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              ctx.delta({ mood: 8 });
              return '不与市侩争短长，反倒落得一份超然名士气度，笔下诗境更胜从前。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_lady_salon_patron',
      tag: '文坛知音',
      priority: 6,
      cond: function (S) { return S.route === 'literati_lady' && S.age >= 26 && S.age <= 62; },
      title: function () { return '江南大藏书家延请校评闺阁诗选总集'; },
      scene: function () {
        return '常熟汲古阁一脉的江南藏书名家慕你才名，携一箱历朝女诗人抄本登门，请你执笔撰写总序与评点，成书后将附印你的名号传之海内。';
      },
      choices: function () {
        return [
          {
            label: '倾心闭门校阅半载，写就千古传诵的闺阁诗评序言',
            costText: '体魄-4',
            effectText: '白银+1两 · 文才+2 · 家族+8 · 心气+10',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              ctx.addReputation(2);
              ctx.delta({ silver: 1, family: 8, mood: 10, health: -4 });
              ctx.addChronicle('执笔闺阁诗选总序', S.age + '岁受邀评点历代闺秀诗集，总序风行吴越文坛。');
              return '序言刊出后洛阳纸贵，连京师名士都传阅赞叹，白银润笔与百年文名尽收囊中！';
            }
          },
          {
            label: '荐举门下女弟子协力校勘，既护身子又提携后辈',
            costText: '无支出',
            effectText: '铜钱+320 · 家族+5 · 下代开局识字+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.heirPrep.literacy = Math.min(3, (S.heirPrep.literacy || 0) + 1);
              ctx.delta({ copper: 320, family: 5, mood: 6 });
              return '门下才女皆感你的提携之恩，江南闺塾文脉愈加兴盛。';
            }
          }
        ];
      }
    },

    // --- 农耕（3） ---
    {
      id: 'evt_farming_tenant_buyout',
      tag: '农家跃升',
      priority: 7,
      cond: function (S) { return S.route === 'farming' && S.age >= 19 && S.age <= 52; },
      title: function () { return '邻户急售两亩上等高产临河水田'; },
      scene: function () {
        return '村西老赵家因儿子在城里做买卖折了本，急着押卖两亩临河上等水田，只要白银三两（或铜钱三千）——比平日市价便宜整整一两多！村里好几家都在打听。';
      },
      choices: function (S) {
        return [
          {
            label: '果断掏银买下这两亩临河良田，立契过户',
            costText: '白银-3（或铜钱-3000）',
            effectText: '田亩+2 · 家族+8 · 心气+8（永传后世的恒产！）',
            can: function () { return hasCopper(S, 3000); },
            why: '银钱不足3两',
            run: function (S, ctx) {
              ctx.spendCopper(3000);
              ctx.delta({ land: 2, family: 8, mood: 8 });
              if (S.land >= 5) S.flags.boughtOutLand = true;
              ctx.addChronicle('购得两亩临河良田', S.age + '岁以三两银低价置入上等水田二亩，家产愈厚。');
              return '红契盖上县印那一刻，你捧着田契站在田埂上，看着绿油油的稻浪长舒一口气！';
            }
          },
          {
            label: '合资搭股先租种一年，留住手里活钱',
            costText: '铜钱-240',
            effectText: '存米+2 · 铜钱+260 · 稳健不冒险',
            can: function () { return hasCopper(S, 240); },
            why: '铜钱不足240文',
            run: function (S, ctx) {
              ctx.spendCopper(240);
              ctx.delta({ rice: 2, copper: 260, mood: 3 });
              return '不冒倾家买田的风险，先稳稳多收了两石好谷。';
            }
          },
          {
            label: '手头银钱吃紧，帮老赵家牵线立契挣笔中人谢礼',
            costText: '无支出',
            effectText: '铜钱+80 · 家族+2',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 80, family: 2 });
              return '虽买不起这两亩好田，替邻户做中人丈量画押也得了一笔清亮茶礼。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_farming_water_dispute',
      tag: '圩田风波',
      priority: 6,
      cond: function (S) { return S.route === 'farming' && S.age >= 18 && S.age <= 54; },
      title: function () { return '三伏灌田争水口 · 邻圩筑坝截流'; },
      scene: function () {
        return '大暑时节禾苗正等水抽穗，上游邻圩却趁夜筑起土坝截走大半河水。本村几个血气方刚的后生扛起锄头就要去掘坝，眼看就要酿成械斗官司。';
      },
      choices: function () {
        return [
          {
            label: '拦住乡亲，翻出旧水规与两村老人立下轮灌日夜契约',
            costText: '体魄-3',
            effectText: '存米+1 · 家族+8 · 商誉+2 · 农事+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.farm = Math.min(12, S.skills.farm + 1);
              ctx.addReputation(2);
              ctx.delta({ rice: 1, family: 8, health: -3, mood: 7 });
              ctx.addChronicle('定水规化解圩田纷争', S.age + '岁调停两圩争水，订立轮灌契约保住百亩晚稻。');
              return '两村按时辰轮流开闸，既省了流血打官司的冤枉钱，全圩禾苗也都救活了！';
            }
          },
          {
            label: '连夜自费雇工另挖一条引水沟，先救自家田禾',
            costText: '铜钱-160 · 体魄-3',
            effectText: '存米+2 · 农事+1',
            can: function (S) { return hasCopper(S, 160); },
            why: '铜钱不足160文',
            run: function (S, ctx) {
              ctx.spendCopper(160);
              S.skills.farm = Math.min(12, S.skills.farm + 1);
              ctx.delta({ rice: 2, health: -3, mood: 3 });
              return '清凉河水顺着新沟哗哗流进稻田，自家今年稳稳多保下两石新谷。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_farming_silkworm_boom',
      tag: '桑棉农时',
      priority: 6,
      cond: function (S) { return S.route === 'farming' && S.age >= 24 && S.age <= 58; },
      title: function () { return '清明春蚕大熟 · 丝商联手压价收茧'; },
      scene: function () {
        return '今年太湖边桑叶肥厚，你家和邻里养出的春蚕白亮结实。可镇上丝行看准蚕茧放不住，几家牙人串通把收茧价压低了三成！';
      },
      choices: function () {
        return [
          {
            label: '连夜架起土丝车，亲手把鲜茧缫成湖丝直卖苏州织坊',
            costText: '体魄-5',
            effectText: '铜钱+440 · 手艺+1 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.craft = Math.min(12, S.skills.craft + 1);
              ctx.addReputation(1);
              ctx.delta({ copper: 440, health: -5, mood: 8 });
              ctx.addChronicle('自缫湖丝破丝行压价', S.age + '岁不甘丝商压价，自缫生丝直售织坊获利丰厚。');
              return '熬了三宿把白丝摇得匀净雪亮，直接卖给城里机户，多挣了近一倍活钱！';
            }
          },
          {
            label: '不熬夜伤身，按市价先脱手换现钱落袋为安',
            costText: '无支出',
            effectText: '铜钱+200 · 体魄+2',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 200, health: 2 });
              return '少赚些却省下心血力气，趁着天晴好生歇息了两日。';
            }
          }
        ];
      }
    },

    // --- 匠艺（3） ---
    {
      id: 'evt_craft_grand_order',
      tag: '匠心口碑',
      priority: 7,
      cond: function (S) { return S.route === 'craft' && S.age >= 18 && S.age <= 54; },
      title: function (S) { return S.gender === '女' ? '苏州大户重金定绣百子屏风' : '县城书院高价定做楠木书橱'; },
      scene: function (S) {
        return S.gender === '女'
          ? '姑苏城里一位致仕乡绅为老母七十大寿，托人捧着定钱来请你主绣一架八扇顾绣松鹤屏风，工期极紧但工价极丰。'
          : '县里重修文庙书院，学官听说你木作榫卯严丝合缝，点名请你承造十二座楠木藏书大橱，做成了十里八乡都会认你的招牌。';
      },
      choices: function () {
        return [
          {
            label: '接下大活，焚膏继晷精雕细琢按期交工',
            costText: '体魄-7',
            effectText: '铜钱+620 · 手艺+2 · 商誉+2 · 家族+5',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 620, health: -7, family: 5, mood: 8 });
              S.skills.craft = Math.min(12, S.skills.craft + 2);
              ctx.addReputation(2);
              ctx.addChronicle('承造名作蜚声乡里', S.age + '岁倾心承造大户名作，手艺口碑一时无两。');
              return '交付那日满堂喝彩！沉甸甸的六百二十文工银落袋，你的名号从此立住了。';
            }
          },
          {
            label: '邀同门师兄妹合伙分担，稳妥挣一份清闲钱',
            costText: '体魄-2',
            effectText: '铜钱+340 · 手艺+1 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 340, health: -2, family: 3, mood: 4 });
              S.skills.craft = Math.min(12, S.skills.craft + 1);
              return '有钱大家一起挣，既没熬坏眼睛身子，又在同行里落了个厚道名声。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_craft_guild_rival',
      tag: '行会风云',
      priority: 6,
      cond: function (S) { return S.route === 'craft' && S.age >= 22 && S.age <= 54; },
      title: function () { return '市镇行会旧把头压价排挤 · 自立门面还是妥协？'; },
      scene: function () {
        return '你的活计越来越俏，镇上老行会把头心里眼红，放出风声要同行不许赊料给你，除非按月交一笔“行规抽成”。';
      },
      choices: function (S) {
        return [
          {
            label: '掏二百文备宴请四乡主顾试手艺，凭真功夫自立招牌',
            costText: '铜钱-200',
            effectText: '商誉+3 · 手艺+1 · 铜钱+380（新客定钱）',
            can: function () { return hasCopper(S, 200); },
            why: '铜钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              S.skills.craft = Math.min(12, S.skills.craft + 1);
              ctx.addReputation(3);
              ctx.delta({ copper: 380, mood: 8, family: 4 });
              ctx.addChronicle('凭技破行会压制', S.age + '岁自立门面比技赢客，打破旧行会垄断。');
              return '几件绝活摆上桌面，主顾当场拍下定钱，老把头只得灰溜溜收手！';
            }
          },
          {
            label: '暂避锋芒、改接邻县散客单子，稳扎稳打不硬碰',
            costText: '体魄-2',
            effectText: '铜钱+180 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ copper: 180, health: -2, mood: 2 });
              return '惹不起躲得起，绕去邻镇另辟客源，照样把日子过得安稳。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_craft_imperial_weaving',
      tag: '织造官单',
      priority: 7,
      cond: function (S) { return S.route === 'craft' && S.skills.craft >= 6 && S.age >= 26; },
      title: function (S) { return S.gender === '女' ? '苏州织造府采办宫廷绣品大单' : '江南织造局征调良工修造大织机'; },
      scene: function (S) {
        return S.gender === '女'
          ? '苏州织造衙门急征江南顶级绣娘赶制一批御用云锦绣袍，工价极其丰厚，但成色稍有瑕疵便会扣钱问责。'
          : '苏州织造局要换装二十架提花大花楼织机，点名征聘江湖名匠督造，做成了便是轰动江南的官造名师！';
      },
      choices: function () {
        return [
          {
            label: '凭精湛手艺接下官单，亲把每一道成色关',
            costText: '体魄-6',
            effectText: '白银+2两 · 手艺+2 · 商誉+3 · 家族+8',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.craft = Math.min(12, S.skills.craft + 2);
              ctx.addReputation(3);
              ctx.delta({ silver: 2, family: 8, mood: 12, health: -6 });
              ctx.addChronicle('承造苏州织造官单', S.age + '岁出色完成织造府精工官单，从此名列江南大匠。');
              return '总管验完赞不绝口，赏下雪花官银二两，你“一代宗师”的名号就此传开！';
            }
          },
          {
            label: '官门水深，推说目力欠佳婉辞，只接民间厚利熟客',
            costText: '无支出',
            effectText: '铜钱+260 · 体魄+3 · 心气+4',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 260, health: 3, mood: 4 });
              return '不沾官场是非，平平安安挣民间熟客的清净银子，心里最踏实。';
            }
          }
        ];
      }
    },

    // --- 商号（3） ---
    {
      id: 'evt_merchant_credit_crisis',
      tag: '商道人心',
      priority: 7,
      cond: function (S) { return S.route === 'merchant' && S.age >= 18 && S.age <= 54; },
      title: function () { return '徽州老主顾遭灾求赊一船茶丝'; },
      scene: function () {
        return '合作多年的老茶商因春汛翻船折了本，红着眼上门求你先赊一笔五百文的丝茶货帮他翻身。行规最忌赊账，但帮这一把或许能换来半辈子铁杆主顾。';
      },
      choices: function (S) {
        return [
          {
            label: '立下契约赊货五百文帮他度过难关',
            costText: '铜钱-500',
            effectText: '商誉+3 · 75%来年连本带利还白银1两（否则折本）',
            can: function () { return hasCopper(S, 500); },
            why: '银钱不足500文',
            run: function (S, ctx) {
              ctx.spendCopper(500);
              ctx.addReputation(3);
              if (ctx.rand() < 0.75) {
                ctx.delta({ silver: 1, family: 4, mood: 6 });
                ctx.addChronicle('仗义赊货获厚报', S.age + '岁助老主顾度荒，对方信守承诺回馈雪花银一两。');
                return '老主顾翻身后第一件事便是登门奉还一两整银，此后运河行商处处替你引荐大客。';
              }
              ctx.delta({ mood: -5 });
              return '对方运道太差终究没能翻身，只抵回几捆粗茶，你在商海上记下了血淋淋一课。';
            }
          },
          {
            label: '按行规婉拒赊货，请杯热茶留三分体面',
            costText: '无支出',
            effectText: '保住本钱 · 商誉+1 · 稳健守成',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              return '虽没做成这笔险买卖，对方也明白“柜上无现不发货”的规矩，彼此留足体面。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_merchant_canal_storm',
      tag: '运河风浪',
      priority: 6,
      cond: function (S) { return S.route === 'merchant' && S.age >= 20 && S.age <= 54; },
      title: function () { return '京杭运河骤起暴风 · 抢货还是救落水船户？'; },
      scene: function () {
        return '你的丝布货船行至吴江平望驿，黑云压顶骤降冰雹，旁边一艘小渔船当场倾覆，船家老小在浊浪里呼救！若此刻靠船救人，自家舱面上的干茶恐被雨水打湿大半。';
      },
      choices: function () {
        return [
          {
            label: '命舵手立刻靠船救人，货湿了还能再挣，人命只有一条！',
            costText: '铜钱-160（若不足则仅损体魄）· 体魄-3',
            effectText: '商誉+3 · 家族+8 · 心气+12（运河船帮传为义商）',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 160)) ctx.spendCopper(160);
              ctx.addReputation(3);
              ctx.delta({ family: 8, mood: 12, health: -3 });
              ctx.addChronicle('平望驿冒浪救船户', S.age + '岁运河暴风中舍货救人，江南船帮皆呼义商。');
              return '捞起一家三口虽泡坏两箱粗茶，此后运河两岸船帮见了你的旗号无不抢着替你护航！';
            }
          },
          {
            label: '先扯油布死死盖住高价丝茶，再抛竹竿叫岸边渔户搭救',
            costText: '无支出',
            effectText: '保住货银+140文 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ copper: 140, mood: -2 });
              return '货全数保住、落水人也被岸上拉了上去，只是风声里你心里总觉缺了几分痛快。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_merchant_hui_alliance',
      tag: '江南商帮',
      priority: 6,
      cond: function (S) { return S.route === 'merchant' && S.age >= 26 && S.age <= 58; },
      title: function () { return '扬州徽商大号邀你合股运销湖丝盐茶'; },
      scene: function () {
        return '一位在扬州与苏州两头开分号的徽商大东家赏识你账目清爽、信用极佳，邀你出资二两现银入股南北联运大帮，年底按股分红。';
      },
      choices: function (S) {
        return [
          {
            label: '出二两现银入股南北商帮，把生意做到江北',
            costText: '白银-2（或铜钱-2000）',
            effectText: '商誉+3 · 80%分红白银+4两（失利收回1两）',
            can: function () { return hasCopper(S, 2000); },
            why: '银钱不足2两',
            run: function (S, ctx) {
              ctx.spendCopper(2000);
              ctx.addReputation(3);
              if (ctx.rand() < 0.80) {
                ctx.delta({ silver: 4, family: 6, mood: 10 });
                ctx.addChronicle('合股徽商名震江淮', S.age + '岁入股徽商南北联运，岁末分红白银四两。');
                return '联运大船一路畅通，腊月结回雪花官银四两，你在江南商帮已有一席之地！';
              }
              ctx.delta({ silver: 1, mood: -5 });
              return '江北税卡临时加抽耽误了旺市，年底只分回一两本银，叹商海终究难测。';
            }
          },
          {
            label: '不压重本，仅凭熟路替大号代办江南采买挣佣金',
            costText: '无支出',
            effectText: '铜钱+280 · 商誉+2',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(2);
              ctx.delta({ copper: 280, mood: 5 });
              return '旱涝保收赚下一笔实实在在的代办佣银，还把徽商大号的人脉握在了手里。';
            }
          }
        ];
      }
    },

    // --- 实业机户（3，含严格年代门控的隆庆开关 + 晚明机工叫歇 + 全年代商路） ---
    {
      id: 'evt_venture_longqing_sea',
      tag: '时代大潮',
      priority: 8,
      cond: function (S) { return (S.route === 'venture' || S.ventureScale >= 1) && S.age >= 18 && S.adYear >= 1567 && S.adYear <= 1644; },
      title: function () { return '隆庆开关 · 福建月港海商来镇收大宗丝布'; },
      scene: function () {
        return '朝廷准开漳州月港海禁，南洋与吕宋白银源源涌入江南！两位福建海商找上门来，开出高出市价三成的价码包收你工坊的湖丝标布，但须提前垫本赶工。';
      },
      choices: function (S) {
        return [
          {
            label: '押二两银全力赶工接下海贸大单',
            costText: '白银-2（或铜钱-2000）',
            effectText: '顺风回银+5两（净赚3两）· 遇风浪仅收回1两 · 商誉+2',
            can: function () { return hasCopper(S, 2000); },
            why: '银钱不足2两',
            run: function (S, ctx) {
              ctx.spendCopper(2000);
              ctx.delta({ health: -4 });
              var ok = ctx.rand() < (S.climate.id === 'wokou' ? 0.50 : 0.78);
              ctx.addReputation(2);
              if (ok) {
                ctx.delta({ silver: 5, family: 5, mood: 9 });
                ctx.addChronicle('月港海贸大获厚银', S.age + '岁接下月港海商丝布大单，一举赚回番银五两。');
                return '货船顺风抵吕宋，海商守信结回雪花官银五两，你在镇上商界声名鹊起！';
              }
              ctx.delta({ silver: 1, mood: -5 });
              return '海上风暴掀翻一艘伴船，最终只结算回一两残本，让你深知海贸暴利背后的惊涛骇浪。';
            }
          },
          {
            label: '只接一笔五百文小单现钱现货，稳字当头',
            costText: '铜钱-500',
            effectText: '稳回铜钱+820 · 商誉+1',
            can: function () { return hasCopper(S, 500); },
            why: '银钱不足500文',
            run: function (S, ctx) {
              ctx.spendCopper(500);
              ctx.delta({ copper: 820, mood: 4 });
              ctx.addReputation(1);
              return '一手交货一手结钱，稳稳净挣三百二十文，毫发无损。';
            }
          },
          {
            label: '手头本银尚薄，仅居间牵线代介绍织户挣笔茶水佣',
            costText: '无支出',
            effectText: '铜钱+120 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ copper: 120, mood: 2 });
              return '虽无大本吃下整单，替海商牵线验货也挣回一百二十文佣钱与人脉。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_venture_worker_strike',
      tag: '机工叫歇',
      priority: 7,
      cond: function (S) { return S.route === 'venture' && S.age >= 20 && S.age <= 54; },
      title: function () { return '米价波动 · 坊中雇工相约「叫歇」求加工钱'; },
      scene: function () {
        return '明清江南市镇常有“机工叫歇”风潮！眼看一批急货后日就要交船，坊里十几个熟手匠工却停下活计，推举老领班来要求每日加二成工钱并管一顿干饭。';
      },
      choices: function (S) {
        return [
          {
            label: '爽快答应涨工钱并加肉菜，趁机定下长工保质契约',
            costText: '铜钱-240',
            effectText: '商誉+3 · 家族+5 · 心气+6 · 交付加急厚赏铜钱+360',
            can: function () { return hasCopper(S, 240); },
            why: '铜钱不足240文',
            run: function (S, ctx) {
              ctx.spendCopper(240);
              ctx.addReputation(3);
              ctx.delta({ copper: 360, family: 5, mood: 6 });
              ctx.addChronicle('厚待雇工平息叫歇', S.age + '岁加薪留人按期交货，字号被镇上工匠奉为良心东家。');
              return '匠工们吃饱喝足连夜赶工，货物成色出奇地好，客商验货痛快多给了三百六十文加急赏！';
            }
          },
          {
            label: '自己卷袖子上阵顶班，与熟手推心置腹分批结账',
            costText: '体魄-5',
            effectText: '保住现钱 · 商誉+1 · 稳住工坊',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ health: -5, mood: 2 });
              return '你亲手摊开账本让伙计看到东家也不容易，众人感念诚意终究复工交了货。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_venture_overseas_guild',
      tag: '江南商潮',
      priority: 6,
      cond: function (S) { return S.route === 'venture' && S.age >= 24; },
      title: function () { return '姑苏丝布书茶公会 · 商议合办直运大字号'; },
      scene: function () {
        return '江南几家殷实字号想联手买下运河边一座大栈房，共享仓储船队，把松江布、湖丝与刻书直接运销京津与两广。入会虽须摊本，长远却极省脚力。';
      },
      choices: function (S) {
        return [
          {
            label: '出银一两入股联运栈房，打通南北大商路',
            costText: '白银-1（或铜钱-1000）',
            effectText: '商誉+3 · 家族+5 · 岁末返利白银+2两',
            can: function () { return hasCopper(S, 1000); },
            why: '银钱不足1两',
            run: function (S, ctx) {
              ctx.spendCopper(1000);
              ctx.addReputation(3);
              ctx.delta({ silver: 2, family: 5, mood: 8 });
              ctx.addChronicle('入股运河联运栈房', S.age + '岁与江南名商合办大栈房，字号直通南北。');
              return '大栈房落成后成本骤降三成，年底稳稳分回雪花银二两！';
            }
          },
          {
            label: '暂不入股，先借联运顺风车搭运几批零货',
            costText: '无支出',
            effectText: '铜钱+220 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ copper: 220, mood: 3 });
              return '灵巧借势省下大笔运费，稳稳赚了一笔顺风利。';
            }
          }
        ];
      }
    },

    // --- 方外修道（3，年代自适应！） ---
    {
      id: 'evt_daoist_imperial_call',
      tag: '方外奇遇',
      priority: 10,
      cond: function (S) { return S.route === 'daoist' && S.age >= 28 && S.daoLevel >= 5 && !S.daoTitle; },
      title: function (S) {
        return DATA.getEraStage(S.adYear) === 'early_qing'
          ? '江南名山重修道观 · 抚院荐举高道主持'
          : '礼部采访江南高道 · 荐表进京祈福';
      },
      scene: function (S) {
        return DATA.getEraStage(S.adYear) === 'early_qing'
          ? '江南清平后府县重修太湖名观，巡抚闻知你深谙医理丹道、清誉远播，遣使来邀你整理养生良方与主持重修科仪，赐匾题额并免本户差徭。'
          : '朝廷重道斋醮，苏州知府闻知你深谙符箓医理、清誉远播，遣吏来问：愿不愿整理仁心养生医方随表呈递京师，搏一回' + (S.gender === '女' ? '御赐元君名号' : '御赐真人名号') + '？';
      },
      choices: function (S) {
        var titleName = S.gender === '女' ? '敕封清微元君' : '敕封清微真人';
        return [
          {
            label: '献上仁心养生医方（不献虎狼丹药），坦荡应邀',
            costText: '铜钱-300 · 体魄-4',
            effectText: '高成算获封「' + titleName + '」（赐银+5两 + 丁役优免！）',
            can: function () { return hasCopper(S, 300); },
            why: '盘缠不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300);
              ctx.delta({ health: -4 });
              var pass = ctx.rand() < Math.min(0.88, 0.48 + S.daoLevel * 0.06);
              if (pass) {
                S.daoTitle = titleName;
                S.taxExempt = true;
                ctx.delta({ silver: 5, family: 12, mood: 14 });
                ctx.addChronicle(titleName, S.age + '岁以仁心养生方获封「' + titleName + '」，赐银五两并免本户差徭。');
                return '上峰嘉许“不尚奇诡、独存仁心”！钦赐度牒与白银五两，从此享丁役田赋优免，香火鼎盛！';
              }
              S.daoLevel += 1;
              ctx.delta({ copper: 420, mood: 3 });
              return '虽未获敕封，官府仍赏赐道资四百二十文，归山后你的道行与清名更上一层。';
            }
          },
          {
            label: '谢绝红尘虚名，留在青山采药济世',
            costText: '无支出',
            effectText: '道行+2 · 体魄+8 · 心气+10（大幅延年益寿）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.daoLevel += 2;
              ctx.delta({ health: 8, mood: 10 });
              ctx.addChronicle('谢诏守静青山', S.age + '岁婉拒虚名，安守太湖青山采药济民。');
              return '来使赞你真有方外高人之风。你关上山门煮一壶松针茶，神清气爽，寿数更绵长。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_daoist_plague_cure',
      tag: '悬壶济世',
      priority: 7,
      cond: function (S) { return S.route === 'daoist' && S.age >= 19; },
      title: function () { return '邻镇时疫流行 · 下山施药还是闭观清修？'; },
      scene: function () {
        return '春夏之交运河沿岸忽起痢疾时疫，城里药铺坐地起价，穷苦人家病倒一片。你背篓里刚好晒着半筐采来的金银花、黄连与艾草，山门外已有乡民跪地求方。';
      },
      choices: function (S) {
        return [
          {
            label: '开坛熬大锅避瘟汤免费施药，日夜救治染病乡民',
            costText: '铜钱-120 · 体魄-5',
            effectText: '道行+2 · 家族+10 · 乡邻感恩奉香火铜钱+300',
            can: function () { return hasCopper(S, 120); },
            why: '备药资不足120文',
            run: function (S, ctx) {
              ctx.spendCopper(120);
              S.daoLevel += 2;
              ctx.delta({ health: -5, family: 10, copper: 300, mood: 12 });
              ctx.addChronicle('疫年施药济活乡民', S.age + '岁疫疠横行时开锅施汤药，远近皆称活神仙。');
              return '十余日后时疫渐退，病愈的乡民自发挑着米菜香火上山叩谢，你的清名传遍三县！';
            }
          },
          {
            label: '抄录十份简明避瘟药方贴在山门，自己静守清修',
            costText: '无支出',
            effectText: '道行+1 · 体魄+4 · 心气+4',
            can: function () { return true; },
            run: function (S, ctx) {
              S.daoLevel += 1;
              ctx.delta({ health: 4, mood: 4 });
              return '既传了方子救人，又免于身染疫气，进退皆有分寸。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_daoist_mountain_alchemy',
      tag: '云水仙缘',
      priority: 6,
      cond: function (S) { return S.route === 'daoist' && S.age >= 26; },
      title: function () { return '洞庭深山雨夜 · 偶遇云游鹤发老道'; },
      scene: function () {
        return '秋雨锁山，一位背着葫芦的鹤发老道借宿你的茅庵。灯下论道三更，他笑称见你心无俗尘，愿传你一卷不外传的导引吐纳古经，或赠你几包罕见奇药换资建观。';
      },
      choices: function () {
        return [
          {
            label: '拜求导引吐纳古经，潜心内炼养寿',
            costText: '无支出',
            effectText: '道行+3 · 体魄+8 · 心气+10 · 寿数大增！',
            can: function () { return true; },
            run: function (S, ctx) {
              S.daoLevel += 3;
              S.deathAge = Math.max(S.deathAge, 86);
              ctx.delta({ health: 8, mood: 10 });
              ctx.addChronicle('深山得授吐纳古经', S.age + '岁雨夜遇云游高道传授内炼心法，元气沛然。');
              return '次日晨雾散尽，老道已杳然无踪，唯案头留下一卷工楷导引经，读罢顿觉百脉通畅！';
            }
          },
          {
            label: '求取稀世良药下山济助贵客，充实道观香火',
            costText: '无支出',
            effectText: '白银+1两 · 铜钱+300 · 道行+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.daoLevel += 1;
              ctx.delta({ silver: 1, copper: 300, mood: 6 });
              return '几包奇药治好了县城大户的顽疾，换回丰厚香火银修缮了漏雨的道观。';
            }
          }
        ];
      }
    },

    // --- 疆场立功（3，年代严格自适应：嘉靖抗倭 / 万历海防 / 清初保境！） ---
    {
      id: 'evt_military_frontier_battle',
      tag: '东南烽烟',
      priority: 8,
      cond: function (S) { return (S.route === 'military' || S.militaryMerit >= 2) && S.age >= 17 && S.age <= 54; },
      title: function (S) {
        var es = DATA.getEraStage(S.adYear);
        if (es === 'jiajing') return '倭寇犯太仓沿海 · 驰援鸳鸯阵夜袭';
        if (es === 'early_qing') return '太湖巨盗劫掠商埠 · 乡勇夜围湖匪';
        return '东南海匪犯境 · 率众驰援海塘保卫市镇';
      },
      scene: function (S) {
        var es = DATA.getEraStage(S.adYear);
        if (es === 'jiajing') {
          return '三百余倭寇乘潮登陆太仓海塘，焚掠市镇！营中号角骤响，主将募敢死先锋持狼筅藤牌绕后截断寇船退路——凶险万分，却是一战成名的良机。';
        }
        return '一股盘踞海岛湖荡的悍匪趁夜突袭运河市镇，火光冲天！团练号角骤响，急需胆大艺高之人领前队抄其后路，保住全镇百姓。';
      },
      choices: function () {
        return [
          {
            label: '请缨担任前锋破阵，截击匪船立大功',
            costText: '体魄-10',
            effectText: '军功+4 · 赏银+2两 · 极易晋升军阶！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -10 });
              var win = ctx.rand() < Math.min(0.90, 0.56 + (S.skills.martial || 0) * 0.045);
              if (win) {
                S.militaryMerit = (S.militaryMerit || 0) + 4;
                ctx.delta({ silver: 2, family: 10, mood: 12 });
                ctx.syncMilitaryRank();
                ctx.addChronicle('海塘夜袭大捷', S.age + '岁率前锋破敌立大功，获赏银二两、乡里传颂。');
                return '长枪藤牌步步紧逼，匪徒溃逃入水！主将亲斟庆功酒，颁赏银二两并替你上报大功！';
              }
              S.militaryMerit = (S.militaryMerit || 0) + 2;
              ctx.delta({ copper: 380, health: -6, mood: 2 });
              ctx.syncMilitaryRank();
              return '激战中左肩中了一记刀伤，好在拼死守住了缺口，得伤药抚恤三百八十文与军功。';
            }
          },
          {
            label: '稳守后队护送乡民撤离，兼保粮草无失',
            costText: '体魄-4',
            effectText: '军功+2 · 铜钱+300 · 家族+6（百姓感念）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.militaryMerit = (S.militaryMerit || 0) + 2;
              ctx.delta({ copper: 300, health: -4, family: 6, mood: 6 });
              ctx.syncMilitaryRank();
              return '你护着两百余名老幼安全退进城垣，乡里人人念你的好。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_military_grain_audit',
      tag: '军营风骨',
      priority: 6,
      cond: function (S) { return S.route === 'military' && S.age >= 20 && S.age <= 54; },
      title: function () { return '营中军需书吏掺沙克扣粮饷'; },
      scene: function () {
        return '发饷日，兄弟们领到的军米里竟掺了半碗碎沙！你查出是粮房书吏暗中倒卖好米，书吏塞来三百文求你睁一只眼闭一只眼。';
      },
      choices: function () {
        return [
          {
            label: '摔回贿银当众禀报主将，替袍泽讨回足秤好粮',
            costText: '无支出',
            effectText: '军功+2 · 家族+8 · 心气+10 · 袍泽死心追随',
            can: function () { return true; },
            run: function (S, ctx) {
              S.militaryMerit = (S.militaryMerit || 0) + 2;
              ctx.addReputation(2);
              ctx.delta({ family: 8, mood: 10 });
              ctx.syncMilitaryRank();
              ctx.addChronicle('军营拒贿护袍泽', S.age + '岁揭发军需掺沙弊案，全营军士无不敬服。');
              return '主将震怒严办贪吏，当场提拔嘉奖你刚正不阿，全营弟兄见了你都叫一声好汉！';
            }
          },
          {
            label: '收下银钱暗中分给营里受伤穷苦兄弟，既不树敌也济弟兄',
            costText: '无支出',
            effectText: '铜钱+200 · 军功+1 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.militaryMerit = (S.militaryMerit || 0) + 1;
              ctx.addReputation(1);
              ctx.delta({ copper: 200, mood: 2 });
              ctx.syncMilitaryRank();
              return '暗中贴补了伤兵医药并自留一份路费，不动声色便稳住了局势。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_military_coastal_patrol',
      tag: '保境安民',
      priority: 6,
      cond: function (S) { return S.route === 'military' && S.age >= 24 && S.age <= 56; },
      title: function () { return '太湖芦苇荡夜巡 · 缉获私盐悍匪'; },
      scene: function () {
        return '月黑风高，你带队巡查太湖汊口，撞见三艘私盐快船正往岸上卸货，匪首拔刀叫嚣。若能一举拿下，不仅功劳厚重，还能分得官府缉私赏银。';
      },
      choices: function () {
        return [
          {
            label: '借芦苇掩护突袭夺船，生擒匪首归案',
            costText: '体魄-5',
            effectText: '军功+3 · 白银+1两 · 武艺+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.martial = Math.min(12, S.skills.martial + 1);
              S.militaryMerit = (S.militaryMerit || 0) + 3;
              ctx.delta({ silver: 1, health: -5, mood: 8, family: 4 });
              ctx.syncMilitaryRank();
              ctx.addChronicle('太湖夜巡擒私匪', S.age + '岁芦苇荡生擒盐匪头目，获官府厚赏。');
              return '干净利落夺下三艘快船，县衙颁下缉私官银一两，你的威名震慑整个太湖！';
            }
          },
          {
            label: '鸣锣示警驱逐匪船出境，保乡里平安无伤亡',
            costText: '体魄-2',
            effectText: '军功+1 · 铜钱+220 · 家族+4',
            can: function () { return true; },
            run: function (S, ctx) {
              S.militaryMerit = (S.militaryMerit || 0) + 1;
              ctx.delta({ copper: 220, health: -2, family: 4, mood: 4 });
              ctx.syncMilitaryRank();
              return '不冒无谓伤亡将匪船逼出地界，乡绅送上劳军犒赏二百二十文。';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 三、恋爱、新婚、夫妻情感、亲族与多代传承（18 个核心情感事件）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_newlywed_childbirth',
      tag: '瓜瓞绵绵',
      priority: 100,
      cond: function (S) {
        var maxBirthAge = S.gender === '女' ? 45 : 52;
        return Boolean(
          S.spouse && S.spouse.alive && S.pendingBirth
          && S.children.length === 0
          && S.age <= maxBirthAge
          && S.age >= (S.spouse.marriedAge || 20) + 1
        );
      },
      title: function (S) {
        var retry = (S.birthAttempts || 0) > 0;
        if (S.gender === '女') return retry ? '调养有成再传喜信 · 临盆在即' : '新婚一载有喜 · 十月怀胎临盆在即';
        return (retry ? '再传有喜 · ' : '新婚有喜 · ') + spName(S) + '怀胎十月将临盆';
      },
      scene: function (S) {
        return S.gender === '女'
          ? '成婚相伴已有时日，家中终于迎来喜信——你十月怀胎临盆在即。' + spName(S) + '在院里忙前忙后烧热水、熬红糖姜汤，产房里新缝的百家衣襁褓已叠得齐齐整整。'
          : '婚后夫妻磨合渐入佳境，家中终于迎来喜信——' + spName(S) + '怀胎十月今日临盆！屋里热水布巾早已备齐，你在产房外踱来踱去，心都提到了嗓子眼。';
      },
      choices: function (S) {
        var elderHelper = (S.cast.mother && S.cast.mother.alive) ? '母亲与邻婶' : '族中长嫂与邻婶';
        return [
          {
            label: '请镇上最好的陈老稳婆，满月办红蛋酒请亲邻贺喜',
            costText: '铜钱-200',
            effectText: '夫妻情分+12 · 家族+6 · 母子平安育成把握最高',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              ctx.updateAffection(12);
              ctx.delta({ family: 6, mood: 10 });
              return ctx.resolveBirth('grand');
            }
          },
          {
            label: '请邻里熟手产婆，现钱全买红糖鸡米好好调养月子',
            costText: '铜钱-80',
            effectText: '夫妻情分+10 · 家族+3 · 体魄+2 · 细水长流',
            can: function () { return hasCopper(S, 80); },
            why: '铜钱不足80文',
            run: function (S, ctx) {
              ctx.spendCopper(80);
              ctx.updateAffection(10);
              ctx.delta({ family: 3, health: 2, mood: 8 });
              return ctx.resolveBirth('warm');
            }
          },
          {
            label: '家计紧巴，靠' + elderHelper + '守夜照拂接生',
            costText: '无支出',
            effectText: '保住现钱 · 夫妻情分+4',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(4);
              ctx.delta({ mood: 4 });
              return ctx.resolveBirth('frugal');
            }
          }
        ];
      }
    },
    {
      id: 'evt_second_child',
      tag: '再添新丁',
      priority: 14,
      cond: function (S) {
        return Boolean(
          S.spouse && S.spouse.alive
          && !S.pendingBirth
          && S.children.length === 1
          && !S.children[0].adopted
          && S.age <= (S.gender === '女' ? 39 : 44)
          && (S.spouse.affection || 60) >= 72
          && S.age >= (S.children[0].bornAge || 20) + 3
        );
      },
      title: function () { return '夫妻恩爱 · 家中再传弄璋弄瓦喜信'; },
      scene: function (S) {
        return '大孩儿' + S.children[0].name + '已经会满院跑着叫爹娘，今年屋里又传来喜信！多添一口人意味着往后多一份口粮衣药，但也多一双儿女承欢膝下。';
      },
      choices: function (S) {
        return [
          {
            label: '欢喜备产，热热闹闹迎接第二个孩子',
            costText: '铜钱-120',
            effectText: '再添一子或一女 · 夫妻情分+8 · 家族+5',
            can: function () { return hasCopper(S, 120); },
            why: '铜钱不足120文',
            run: function (S, ctx) {
              ctx.spendCopper(120);
              ctx.updateAffection(8);
              ctx.delta({ family: 5, mood: 8 });
              return ctx.resolveAdditionalBirth();
            }
          },
          {
            label: '量力简朴照料，只求母子安康',
            costText: '无支出',
            effectText: '再添一子或一女 · 夫妻情分+4',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(4);
              ctx.delta({ family: 2, mood: 5 });
              return ctx.resolveAdditionalBirth();
            }
          }
        ];
      }
    },
    {
      id: 'evt_spouse_lantern_festival',
      tag: '夫妻烟火',
      priority: 8,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.age <= 56); },
      title: function (S) { return '上元灯市 · 与' + spName(S) + '暂歇营生同游'; },
      scene: function (S) {
        return '正月十五运河两岸挂满走马灯与莲花灯，卖桂花糖藕和龙须糖的吆喝声此起彼伏。' + spName(S) + '忙了一整年家务，难得换上一件浆洗得清清爽爽的新衫，眼波盈盈地望着你。';
      },
      choices: function (S) {
        return [
          {
            label: '揣七十文陪' + spName(S) + '逛灯市、买桂花糕和莲花灯',
            costText: '铜钱-70',
            effectText: '夫妻情分+12 · 心气+10 · 体魄+3 · 家族+3',
            can: function () { return hasCopper(S, 70); },
            why: '铜钱不足70文',
            run: function (S, ctx) {
              ctx.spendCopper(70);
              ctx.updateAffection(12);
              ctx.delta({ mood: 10, health: 3, family: 3 });
              ctx.addChronicle('上元灯市携伴游', S.age + '岁与' + spName(S) + '同游江南灯市，灯火阑珊处笑语盈盈。');
              return '桥头灯火映进河水，' + spName(S) + '提着莲花灯笑得眉眼弯弯，这一夜胜过世间无数金银。';
            }
          },
          {
            label: '不花闲钱，牵着手沿石桥散步说一夜体己话',
            costText: '无支出',
            effectText: '夫妻情分+8 · 心气+7 · 体魄+2',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(8);
              ctx.delta({ mood: 7, health: 2 });
              return '两人在桥头看了一晚满城灯火，说起从前与将来，手心暖融融的。';
            }
          },
          {
            label: '营生紧要，留在屋里赶活挣一笔节市现钱',
            costText: '夫妻情分-6',
            effectText: '铜钱+140 · 心气-4',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(-6);
              ctx.delta({ copper: 140, mood: -4 });
              return spName(S) + '默默把换下的衣裳折回箱底，替你添了一勺灯油，这一晚屋里安静得有些发凉。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_spouse_quarrel',
      tag: '家室磨合',
      priority: 7,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.age <= 54); },
      title: function (S) { return '阴雨连绵起小口角 · 夜灯下夫妻交心'; },
      scene: function (S) {
        return '连日黄梅雨下得柴湿灶冷，你和' + spName(S) + '为一笔亲戚节礼和家用开销拌了几句嘴。晚饭桌上谁也没先夹菜，夜深了屋里只听见雨打芭蕉和油灯哔剥。';
      },
      choices: function (S) {
        return [
          {
            label: '先低头端碗热姜茶，把家计细账摊开温柔商量',
            costText: '体魄-1',
            effectText: '夫妻情分+10 · 家族+3 · 心气+6',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(10);
              ctx.delta({ health: -1, family: 3, mood: 6 });
              return '你先赔了个软话，两人把油盐杂账一笔笔理清，' + spName(S) + '眼圈一红反倒笑出了声。';
            }
          },
          {
            label: '冒雨去街口端回两碗热腾腾的葱油阳春面赔礼',
            costText: '铜钱-40',
            effectText: '夫妻情分+13 · 心气+8 · 体魄+1',
            can: function () { return hasCopper(S, 40); },
            why: '铜钱不足40文',
            run: function (S, ctx) {
              ctx.spendCopper(40);
              ctx.updateAffection(13);
              ctx.delta({ mood: 8, health: 1 });
              return '热气腾腾的汤面端上桌，满腹委屈全化在热汤里，屋里又亮堂了起来。';
            }
          },
          {
            label: '拉不下脸面，各自闷头睡去',
            costText: '夫妻情分-7',
            effectText: '家族-3 · 心气-5',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(-7);
              ctx.delta({ family: -3, mood: -5 });
              return '两人冷战了三四日，连灶下端饭都磕磕碰碰，家里气氛好一阵才缓过来。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_spouse_loom',
      tag: '夫妻共济',
      priority: 6,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.age <= 52 && !S.flags.newLoom); },
      title: function () { return '冬夜商议添置松江新织机'; },
      scene: function (S) {
        return S.gender === '女'
          ? '江南土布正俏，你摸着家里吱呀卡线的旧织机同' + spName(S) + '商量：若肯花二百六十文请木匠打一台新织机，往后年年多织几匹好布，家里现钱能宽裕一大截。'
          : '江南土布正俏，' + spName(S) + '摸着家里吱呀卡线的旧织机同你商量：若肯花二百六十文请木匠打一台新织机，往后年年多织几匹好布，家里现钱能宽裕一大截。';
      },
      choices: function (S) {
        return [
          {
            label: '拿出二百六十文请木匠打一台新织机',
            costText: '铜钱-260',
            effectText: '此后每年家计永久增收+140文 · 夫妻情分+8 · 家族+4',
            can: function () { return hasCopper(S, 260); },
            why: '银钱不足260文',
            run: function (S, ctx) {
              ctx.spendCopper(260);
              S.flags.newLoom = true;
              ctx.updateAffection(8);
              ctx.delta({ family: 4, mood: 6 });
              ctx.addChronicle('添置新织机兴家', S.age + '岁与' + spName(S) + '合议打制新织机，机杼声里家业渐兴。');
              return '新织机梭子轻快如飞，' + spName(S) + '欢喜得直夸你有远见！';
            }
          },
          {
            label: '自己动手修补旧织机凑合用，现钱留着防灾荒',
            costText: '体魄-2',
            effectText: '保住现钱 · 夫妻情分+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -2 });
              ctx.updateAffection(3);
              return '两人一块把卡线的梭子和旧木轴重新刨平修妥，虽简朴却满屋同心。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_spouse_illness',
      tag: '冷暖相守',
      priority: 6,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.age >= 28); },
      title: function (S) { return '严冬风寒 · ' + spName(S) + '高热卧病'; },
      scene: function (S) {
        return '入冬连日冻雨，' + spName(S) + '为家里奔波受了重寒，入夜烧得脸颊通红、咳得直不起腰。请城里良医开好药要花一笔不小的现钱，硬扛却极易落下病根。';
      },
      choices: function (S) {
        return [
          {
            label: '连夜请城里良医诊脉抓三副好药，亲手守灶煎服',
            costText: '铜钱-220 · 体魄-2',
            effectText: spName(S) + '彻底痊愈并延寿 · 夫妻情分+14 · 家族+5',
            can: function () { return hasCopper(S, 220); },
            why: '银钱不足220文',
            run: function (S, ctx) {
              ctx.spendCopper(220);
              if (S.spouse) S.spouse.deathAge = Math.min(86, (S.spouse.deathAge || 72) + 4);
              ctx.updateAffection(14);
              ctx.delta({ health: -2, family: 5, mood: 6 });
              return '三副温补汤药下去烧退咳止，' + spName(S) + '拉着你的手红着眼说：“这辈子跟对人了。”';
            }
          },
          {
            label: '自己上山采姜草熬汤、守夜细心照看几日',
            costText: '体魄-4',
            effectText: '保住现钱 · 夫妻情分+5 · 慢慢熬过',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(5);
              ctx.delta({ health: -4, mood: -2 });
              return '熬了半月才渐渐缓过来，虽省下银钱，看着' + spName(S) + '瘦了一圈心里颇不是滋味。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_spouse_inlaws',
      tag: '姻亲急难',
      priority: 6,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.age <= 56); },
      title: function (S) { return inlawHome(S) + '遭旱绝收 · ' + inlawKin(S) + '登门借急'; },
      scene: function (S) {
        return '秋收刚过，' + spName(S) + '的弟弟满脚泥泞找上门，说' + inlawHome(S) + '高田绝收连过冬口粮都断了，红着脸求借三百文或一石米。' + spName(S) + '站在灶门后没说话，眉头紧锁。';
      },
      choices: function (S) {
        return [
          {
            label: '慷慨匀出三百文（或一石存米）周济' + inlawHome(S),
            costText: '铜钱-300（或存米-1）',
            effectText: '夫妻情分+10 · 家族+7 · 日后姻亲厚报',
            can: function () { return hasCopper(S, 300) || (S.rice || 0) >= 1; },
            why: '银钱与存米皆不足',
            run: function (S, ctx) {
              if (hasCopper(S, 300)) ctx.spendCopper(300);
              else ctx.delta({ rice: -1 });
              S.flags.helpedInlaws = true;
              ctx.updateAffection(10);
              ctx.delta({ family: 7, mood: 5 });
              ctx.addChronicle('周济' + inlawHome(S), inlawHome(S) + '荒年绝收时慷慨匀资相助，两家情义愈厚。');
              return spName(S) + '眼里的石头落了地，送走亲人后悄悄替你多炒了一碟好菜。';
            }
          },
          {
            label: '实言自家也紧，匀八十文略表心意',
            costText: '铜钱-80',
            effectText: '夫妻情分+3 · 家族+2 · 稳住自家口粮',
            can: function () { return hasCopper(S, 80); },
            why: '铜钱不足80文',
            run: function (S, ctx) {
              ctx.spendCopper(80);
              ctx.updateAffection(3);
              ctx.delta({ family: 2 });
              return '摊开自家难处却没让人空手而归，' + spName(S) + '也能明白你的分寸。';
            }
          },
          {
            label: '留顿热饭婉拒借粮，死守自家米缸',
            costText: '夫妻情分-6 · 家族-3',
            effectText: '保住全部银米',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(-6);
              ctx.delta({ family: -3, mood: -3 });
              return inlawKin(S) + '低头吃完糙米饭走了，屋里连着几日冷冷清清。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_inlaw_repay',
      tag: '姻亲厚报',
      priority: 10,
      cond: function (S) { return Boolean(S.flags.helpedInlaws && S.spouse && S.age >= 32 && S.age <= 72); },
      title: function (S) { return inlawHome(S) + '念当年救荒之恩 · 登门厚谢'; },
      scene: function (S) {
        var aliveNote = (S.spouse && S.spouse.alive)
          ? ('当年荒年里你匀资帮扶过的' + inlawHome(S) + '如今缓过劲来，')
          : ('虽' + spName(S) + '已故去多年，当年荒年里你曾周济过的' + inlawHome(S) + '始终感念旧情，逢清明祭扫后');
        return aliveNote + inlawKin(S) + '挑着两石新米与四百文谢银登门拜望，直说“患难见真亲，这辈子忘不了你当年的伸手！”';
      },
      choices: function () {
        return [
          {
            label: '笑着收下心意，杀鸡留客两家欢聚一堂',
            costText: '无支出',
            effectText: '铜钱+400 · 存米+2 · 家族+8 · 心气+10',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(8);
              ctx.delta({ copper: 400, rice: 2, family: 8, mood: 10 });
              ctx.addChronicle('姻亲念旧登门厚报', S.age + '岁，当年周济过的' + inlawHome(S) + '送回新米与厚礼，两家情义如亲。');
              return '善因结善果，两家举杯欢笑，满屋子都是暖融融的人情味！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_spouse_bereavement',
      tag: '悼亡之痛',
      priority: 96,
      cond: function (S) { return Boolean(S.flags.pendingSpouseBereavement && S.spouse && !S.spouse.alive); },
      title: function (S) { return '半生伴侣辞世 · 挥泪送别' + S.spouse.name; },
      scene: function (S) {
        return '秋风萧瑟，与你相扶多年的' + S.spouse.name + '（享年' + S.spouse.age + '岁）终于走完这一程。案上还留着平日爱用的茶盏与旧衫，空落落的院子里只剩落叶声。';
      },
      choices: function (S) {
        return [
          {
            label: '倾力操办体面葬礼，立碑铭志念其一生辛劳',
            costText: '铜钱-240',
            effectText: '家族+8 · 心气+4（稍得宽慰）· 乡邻感叹深情',
            can: function () { return hasCopper(S, 240); },
            why: '银钱不足240文',
            run: function (S, ctx) {
              S.flags.pendingSpouseBereavement = false;
              ctx.spendCopper(240);
              ctx.delta({ family: 8, mood: 4 });
              ctx.addChronicle('厚葬悼亡' + S.spouse.name, S.age + '岁依礼厚葬亡伴' + S.spouse.name + '，挥泪立碑铭念。');
              return '白幡摇曳中你送走了最知冷暖的人。往后或清静独守、或缘分再续，心里永远留着这方位置。';
            }
          },
          {
            label: '俭朴安葬于祖茔之侧，强打精神照看好眼前家业与儿孙',
            costText: '无支出',
            effectText: '保住家底 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              S.flags.pendingSpouseBereavement = false;
              ctx.delta({ family: 3 });
              return '你擦干眼泪亲手添上最后一捧黄土，替故人把未竟的日子好好过下去。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_brother_division',
      tag: '分家析产',
      priority: 14,
      cond: function (S) { return Boolean(S.cast.brother && S.cast.brother.alive && !S.cast.brother.divided && S.age >= 25 && S.age <= 44); },
      title: function (S) {
        if (S.gender === '女' && S.spouse && S.spouse.alive) return '夫家兄弟议分家 · 娘家兄长亦送来添箱礼';
        if (S.gender === '女') return '娘家长兄成家议分产 · 亲兄备厚礼念旧情';
        return '长兄议分家析产 · 宗族舅父坐镇立分书';
      },
      scene: function (S) {
        if (S.gender === '女' && S.spouse && S.spouse.alive) {
          return '成婚立户后，夫家几房叔伯议起分家另过；恰逢娘家长兄也托人捎来信与一笔体己添箱银，叮嘱你在夫家立户时把细账看稳、莫让自己受委屈。';
        }
        if (S.gender === '女') {
          return '娘家长兄已成家立业、拟另立门户单过。依明代旧俗祖田由兄长承耕，长兄却念着你平日帮家辛劳，红着脸捧出私房攒下的体己钱问你如何安置。';
        }
        return '你与长兄都已成年，同灶共炊难免柴米磕绊。清明前后长兄请来族中长辈商议按明代旧例「诸子析产立分书」——自此各立门户、各记家账，原家薄田与活钱如何分法全看今日。';
      },
      choices: function (S) {
        var isF = S.gender === '女';
        return [
          {
            label: isF ? '公道核清小家细账、收下兄长心意，两家往来愈亲' : '公道立分书：按例平分旧产，兄弟和睦日后互照应',
            costText: '无支出',
            effectText: '家族+8 · 铜钱+240 · 心气+6',
            can: function () { return true; },
            run: function (S, ctx) {
              S.cast.brother.divided = true;
              S.cast.brother.status = '分家另过';
              ctx.delta({ copper: 240, family: 8, mood: 6 });
              ctx.addChronicle(isF ? '分家立户亲兄添箱' : '兄弟和睦分家立书', S.age + '岁各立门户清账明晰，手足情义丝毫不减。');
              return '一笔笔账目理得清清楚楚，没有半句红脸争吵，亲邻都夸你家通情达理！';
            }
          },
          {
            label: isF ? '添五百文顺势折买下分家挂出的一亩零田，添自家恒产' : '拿出五百文买下长兄名下的一亩零田，集中田产扩户',
            costText: '铜钱-500',
            effectText: '田亩+1 · 家族+4 · 心气+4',
            can: function () { return hasCopper(S, 500); },
            why: '银钱不足500文',
            run: function (S, ctx) {
              ctx.spendCopper(500);
              S.cast.brother.divided = true;
              S.cast.brother.status = '分家另过';
              ctx.delta({ land: 1, family: 4, mood: 4 });
              if (S.land >= 5) S.flags.boughtOutLand = true;
              ctx.addChronicle('分家折价添置水田', S.age + '岁趁分家析产掏现钱折购一亩水田，自家田产更整。');
              return '对方得了急用的现钱，你则凑整了田亩，两全其美！';
            }
          },
          {
            label: '念手足早年辛劳，辞去浮财分毫、只留一桌团圆家宴',
            costText: '无支出',
            effectText: '家族+12 · 心气+8 · 商誉+2（乡里盛赞高义）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.cast.brother.divided = true;
              S.cast.brother.status = '分家另过';
              ctx.addReputation(2);
              ctx.delta({ family: 12, mood: 8 });
              ctx.addChronicle('分家让产赢得乡誉', S.age + '岁分家时不争浮财，乡里盛赞厚道。');
              return '长兄握着你的手连说惭愧，宗族长老当众把你树为厚道重情的榜样！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_parents_aging_ill',
      tag: '子欲养亲',
      priority: 15,
      cond: function (S) {
        return S.age >= 30 && S.age <= 52 && ((S.cast.father && S.cast.father.alive) || (S.cast.mother && S.cast.mother.alive));
      },
      title: function (S) {
        var who = (S.cast.father && S.cast.father.alive) ? '老父' : '老母';
        return '岁寒风雪 · ' + who + '年迈染疾卧床';
      },
      scene: function (S) {
        var who = (S.cast.father && S.cast.father.alive) ? '父亲' : '母亲';
        return '腊月北风卷雪，劳碌一辈子的' + who + '旧喘发作卧床不起。老郎中诊脉后沉吟道：须用上等参桂细细温养半月方能保住元气，只是药费需三百文。';
      },
      choices: function (S) {
        var whoKey = (S.cast.father && S.cast.father.alive) ? 'father' : 'mother';
        var who = whoKey === 'father' ? '父亲' : '母亲';
        return [
          {
            label: '倾力延良医抓参桂好药，日夜侍奉汤药',
            costText: '铜钱-300 · 体魄-3',
            effectText: '家族+10 · 心气+6 · ' + who + '真实延寿 +6 岁！',
            can: function () { return hasCopper(S, 300); },
            why: '银钱不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300);
              ctx.extendParentLife(whoKey, 6);
              ctx.delta({ family: 10, health: -3, mood: 6 });
              ctx.addChronicle('侍疾奉亲延寿', S.age + '岁腊月倾资延医侍奉' + who + '，终得转危为安、延年安康。');
              return '半月细心侍疾后，' + who + '终于又能坐起来喝一碗热粥，身子比先头硬朗许多，乡邻无不赞你赤诚孝心！';
            }
          },
          {
            label: '自己熬姜汤草药悉心照拂，手头先留口过冬钱',
            costText: '体魄-2',
            effectText: '保住现钱 · 家族+2 · 心中微有愧疚',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ family: 2, health: -2, mood: -4 });
              return who + '虽慢慢熬过这一冬，身子却明显大不如前，你夜里想起总觉鼻子发酸。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_parent_funeral_mourning',
      tag: '慎终追远',
      priority: 95,
      cond: function (S) { return Boolean(S.flags.pendingParentFuneral && S.stage !== 'childhood' && S.stage !== 'choose_route'); },
      title: function (S) {
        var who = S.flags.pendingParentFuneral === 'father' ? '父亲' : '母亲';
        var hasDingyou = S.gender === '男' && S.examTier >= 3;
        return '大故临门 · ' + who + (hasDingyou ? '寿终治丧与丁忧守制' : '寿终治丧送别');
      },
      scene: function (S) {
        var who = S.flags.pendingParentFuneral === 'father' ? '老父' : '慈母';
        var extra = (S.gender === '男' && S.examTier >= 3)
          ? '你身负功名，按明清礼制更须谨守丁忧之礼以示孝道。'
          : '灵堂素烛摇曳，你须为养育一生的至亲定下妥帖的后事排场。';
        return '含辛茹苦拉扯你长大的' + who + '走完了这一生。宗族亲友已聚在灵前，' + extra;
      },
      choices: function (S) {
        var who = S.flags.pendingParentFuneral === 'father' ? '父亲' : '母亲';
        return [
          {
            label: '依古礼厚葬立碑，斋戒守孝尽人子最后一份心意',
            costText: '铜钱-280 · 体魄-3',
            effectText: '家族+12 · 商誉+2 · 心气+4（哀思稍慰，十里称孝）',
            can: function () { return hasCopper(S, 280); },
            why: '银钱不足280文',
            run: function (S, ctx) {
              S.flags.pendingParentFuneral = '';
              ctx.spendCopper(280);
              ctx.addReputation(2);
              ctx.delta({ family: 12, mood: 4, health: -3 });
              ctx.addChronicle('依礼厚葬' + who, S.age + '岁倾力治丧送别' + who + '，孝名传遍宗族乡里。');
              return '灵柩入土为安，族中长老含泪扶起你，说你把一份孝道做到了尽善尽美。';
            }
          },
          {
            label: '量力俭葬入祖茔，留足现钱养好在世一家老小',
            costText: '无支出',
            effectText: '保住家底 · 家族+4 · 承志前行',
            can: function () { return true; },
            run: function (S, ctx) {
              S.flags.pendingParentFuneral = '';
              ctx.delta({ family: 4, mood: -2 });
              return '一抔黄土掩哀思，你想起' + who + '生前常念“活着的人要把日子过稳”，擦泪重新挑起门户。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_parent_education',
      tag: '儿女启蒙',
      priority: 16,
      cond: function (S) { return Boolean(findChildInAgeRange(S, 6, 13, false, false)); },
      title: function (S) {
        var c = findChildInAgeRange(S, 6, 13, false, false) || S.children[0];
        return c.name + '到了开蒙年纪 · 教什么安身立命？';
      },
      scene: function (S) {
        var c = findChildInAgeRange(S, 6, 13, false, false) || S.children[0];
        return '转眼' + c.name + '（' + c.sex + '）已长到七八岁，一双眼睛机灵透亮。你在灯下想起自己一路走来的甜酸——这一代打算先给后辈打下哪一块底子？（将真实遗传给下一代起手！）';
      },
      choices: function (S) {
        var c = findChildInAgeRange(S, 6, 13, false, false) || S.children[0];
        return [
          {
            label: '咬牙交束脩送去启蒙读书，传下书香文脉',
            costText: '铜钱-240',
            effectText: '家族+5 · ' + c.name + '志向「耕读」· 下代开局识字+2！',
            can: function () { return hasCopper(S, 240); },
            why: '银钱不足240文',
            run: function (S, ctx) {
              ctx.spendCopper(240);
              c.aspiration = '耕读向学';
              S.heirPrep.literacy = Math.min(3, (S.heirPrep.literacy || 0) + 2);
              ctx.delta({ family: 5, mood: 6 });
              ctx.addChronicle('送儿女启蒙读书', '送' + c.name + '入塾开蒙，把识字文脉传给下一代。');
              return '听着屋里头一回响起孩童背诵《三字经》的声音，你觉得这些年吃的苦都值了。';
            }
          },
          {
            label: '亲手教手艺算盘，传下一门稳妥营生',
            costText: '铜钱-100 · 体魄-2',
            effectText: '家族+4 · ' + c.name + '志向「匠艺商算」· 下代开局手艺+2！',
            can: function () { return hasCopper(S, 100); },
            why: '铜钱不足100文',
            run: function (S, ctx) {
              ctx.spendCopper(100);
              c.aspiration = '匠艺商算';
              S.heirPrep.craft = Math.min(3, (S.heirPrep.craft || 0) + 2);
              ctx.delta({ family: 4, health: -2, mood: 5 });
              ctx.addChronicle('传艺后辈', '手把手教' + c.name + '手艺与珠算，望其荒年有技傍身。');
              return c.name + '学得极快，算盘珠子拨得清脆响亮。';
            }
          },
          {
            label: '带在身边强身习农、懂柴米知冷暖',
            costText: '无支出',
            effectText: '家族+3 · ' + c.name + '志向「务实立家」· 下代开局体魄+6与农事+2！',
            can: function () { return true; },
            run: function (S, ctx) {
              c.aspiration = '务实耕织';
              S.heirPrep.farm = Math.min(3, (S.heirPrep.farm || 0) + 2);
              S.heirPrep.health = Math.min(8, (S.heirPrep.health || 0) + 6);
              ctx.delta({ family: 3, mood: 4 });
              return '田埂上的风把孩子吹得结实黑亮，小小年纪已懂得帮家里照看灶火。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_parent_coming_of_age',
      tag: '两代分歧',
      priority: 15,
      cond: function (S) { return Boolean(findChildInAgeRange(S, 14, 22, false, false)); },
      title: function (S) {
        var c = findChildInAgeRange(S, 14, 22, false, false) || S.children[0];
        return c.name + '已渐长成 · 提出想走自己的路';
      },
      scene: function (S) {
        var c = findChildInAgeRange(S, 14, 22, false, false) || S.children[0];
        var pron = c.sex === '女' ? '她' : '他';
        return c.name + '今年已满十五六岁，眼里藏不住少年锐气。饭桌上' + pron + '鼓起勇气说：不想一辈子只照着老辈的老路过，想去市镇闯闯机坊商号，或另拜名师闯出一番天地。';
      },
      choices: function (S) {
        var c = findChildInAgeRange(S, 14, 22, false, false) || S.children[0];
        return [
          {
            label: '拿出三百文路费支持其放手去闯，莫留遗憾',
            costText: '铜钱-300',
            effectText: '家族+8 · 心气+8 · 晚年儿女反哺大幅增厚！',
            can: function () { return hasCopper(S, 300); },
            why: '银钱不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300);
              S.flags.supportedChildDream = true;
              c.aspiration = '远游闯荡';
              ctx.delta({ family: 8, mood: 8 });
              ctx.addChronicle('放手助后辈远行', '拿出盘缠资助' + c.name + '按己志向立身，两代彼此成全。');
              return c.name + '红着眼眶深深拜了三拜，往后每逢年节都往家里捎银报喜。';
            }
          },
          {
            label: '劝其先守住家业稳妥起步，往后再图拓展',
            costText: '无支出',
            effectText: '家族+2 · 家底稳固 · 此后每程多得帮耕存米+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.flags.childStayedHome = true;
              ctx.delta({ family: 2, rice: 1 });
              return c.name + '虽略带失落，终究体谅父母不易，踏实留下替你挑起半边家计。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_marriage',
      tag: '儿女婚嫁',
      priority: 14,
      cond: function (S) { return Boolean(findChildInAgeRange(S, 18, 28, true, true)); },
      title: function (S) {
        var c = findChildInAgeRange(S, 18, 28, true, true) || S.children[0];
        return c.sex === '女' ? ('爱女' + c.name + '及笄出阁 · 商议嫁妆') : ('爱子' + c.name + '成家娶妇 · 备礼迎亲');
      },
      scene: function (S) {
        var c = findChildInAgeRange(S, 18, 28, true, true) || S.children[0];
        return c.sex === '女'
          ? '一转眼女儿' + c.name + '已到了出阁年纪，媒婆牵线了一户江南殷实忠厚人家。虽万般不舍，看着女儿眼里带笑，你也该替她把风风光光的嫁妆盘算好。'
          : '一转眼儿子' + c.name + '已届弱冠，两家议定了一门踏实亲事。屋里张灯结彩，正等着你拍板这桩喜事的礼数排场。';
      },
      choices: function (S) {
        var c = findChildInAgeRange(S, 18, 28, true, true) || S.children[0];
        return [
          {
            label: c.sex === '女' ? '置办体面嫁妆欢送爱女出阁，体体面面办喜酒' : '备足体面聘礼办三日喜酒，风风光光迎新妇过门',
            costText: '铜钱-360',
            effectText: '家族+12 · 心气+12 · 儿女成家立业',
            can: function () { return hasCopper(S, 360); },
            why: '银钱不足360文',
            run: function (S, ctx) {
              ctx.spendCopper(360);
              c.married = true;
              c.aspiration = c.sex === '女' ? '已出阁成家' : '已娶妻立户';
              ctx.delta({ family: 12, mood: 12 });
              ctx.addChronicle('操办' + c.name + '婚事', S.age + '岁体面操办' + c.name + '婚嫁喜事，了却为人父母一大心愿。');
              return '吹吹打打红轿临门，你笑着敬了亲家三杯酒，转过身偷偷抹了一把欢喜泪。';
            }
          },
          {
            label: '两家讲求实在不铺张，省下虚礼给小夫妻留作过日子的本钱',
            costText: '无支出',
            effectText: '家族+6 · 心气+8 · 儿女成家',
            can: function () { return true; },
            run: function (S, ctx) {
              c.married = true;
              c.aspiration = c.sex === '女' ? '已出阁成家' : '已娶妻立户';
              ctx.delta({ family: 6, mood: 8 });
              ctx.addChronicle('简朴办妥' + c.name + '婚事', S.age + '岁简朴而温馨地送' + c.name + '成家立室。');
              return '亲家极赞你家风务实，一桌热腾腾的家宴便成就了一桩美满姻缘。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_second_child_talent',
      tag: '二孩成材',
      priority: 15,
      cond: function (S) {
        if (!S.children || S.children.length < 2) return false;
        var c2 = S.children[1];
        var age2 = S.age - (c2.bornAge || S.age);
        return age2 >= 8 && age2 <= 18;
      },
      title: function (S) { return '次孩' + S.children[1].name + '显露过人天分'; },
      scene: function (S) {
        var c2 = S.children[1];
        return '比起沉稳的长兄长姐，老二' + c2.name + '（' + c2.sex + '）打小机灵嘴甜，跟着镇上掌柜逛两圈集市就能把各色布匹米价背得丝毫不差！';
      },
      choices: function (S) {
        var c2 = S.children[1];
        return [
          {
            label: '花一百二十文送去市镇商号/艺馆历练，因材施教',
            costText: '铜钱-120',
            effectText: '家族+6 · 商誉+1 · 下代开局手艺/识字+1',
            can: function () { return hasCopper(S, 120); },
            why: '铜钱不足120文',
            run: function (S, ctx) {
              ctx.spendCopper(120);
              c2.aspiration = '精明商才';
              S.heirPrep.craft = Math.min(3, (S.heirPrep.craft || 0) + 1);
              ctx.addReputation(1);
              ctx.delta({ family: 6, mood: 8 });
              ctx.addChronicle('栽培次孩' + c2.name, S.age + '岁因材施教送次孩' + c2.name + '入市镇历练。');
              return '掌柜大赞你家老二是天生好苗子，儿女各有出息让你宽慰万分！';
            }
          },
          {
            label: '留在身边帮着管自家账本，一家人热热闹闹在一起',
            costText: '无支出',
            effectText: '持家+1 · 家族+4 · 铜钱+120',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.chore = Math.min(12, S.skills.chore + 1);
              c2.aspiration = '帮理家账';
              ctx.delta({ family: 4, copper: 120, mood: 6 });
              return c2.name + '帮家里把陈年零账理得井井有条，竟还追回一百二十文旧尾款！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_elder_grandchildren',
      tag: '天伦晚晴',
      priority: 16,
      cond: function (S) {
        return S.age >= 58 && S.children.length > 0 && (S.age - (S.children[0].bornAge || S.age)) >= 21;
      },
      title: function (S) { return S.children[0].name + '携孙辈回乡拜寿 · 满堂欢声'; },
      scene: function (S) {
        return '秋桂飘香，' + S.children[0].name + '带着刚会跑的孙辈挑着鲜藕、桂花酒和两匹绸缎回乡给你拜寿！小孙儿抱着你的膝头要听你讲年轻时的故事。';
      },
      choices: function () {
        return [
          {
            label: '开怀设家宴，把半生历练与传家道理细细讲给儿孙听',
            costText: '无支出',
            effectText: '心气+15 · 体魄+6 · 家族+10 · 儿女奉养铜钱+320',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ mood: 15, health: 6, family: 10, copper: 320 });
              ctx.addChronicle('儿孙绕膝贺寿', S.age + '岁与儿孙满堂团聚，灯下细述一生风云。');
              return '满院笑声直飘出竹篱笆，这一刻你觉得半生奔波全都落了圆满。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_elder_adopt_heir',
      tag: '宗法传家',
      priority: 16,
      cond: function (S) { return S.age >= 56 && S.children.length === 0; },
      title: function () { return '年近六旬膝下无子 · 宗族长老议立贤嗣承祧'; },
      scene: function () {
        return '膝下尚未育有儿女，族中长老趁清明祭祖来问你的心意：按江南宗法，生前不妨亲自在族中挑一位品行纯良、手脚勤快的贤侄或族女过继承祧，既得晚年侍奉，半生家业也有可靠托付。';
      },
      choices: function (S) {
        return [
          {
            label: '亲自择立一位勤谨贤侄过继承祧，写入族谱',
            costText: '铜钱-200',
            effectText: '喜得嗣子 · 家族+10 · 心气+10 · 亲手把家底传给下代',
            can: function () { return hasCopper(S, 200); },
            why: '宗祠礼酒不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              var adoptedName = DATA.BOY_NAMES[Math.floor(DATA.hashStr(S.seed + '|adoptB') * DATA.BOY_NAMES.length)];
              S.children.push({ name: adoptedName, sex: '男', bornAge: Math.max(18, S.age - 16), aspiration: '过继贤侄', adopted: true, married: false });
              ctx.delta({ family: 10, mood: 10 });
              ctx.addChronicle('生前亲择贤侄立嗣', S.age + '岁依宗法亲择族中贤侄' + adoptedName + '承祧传业。');
              return '嗣子' + adoptedName + '恭恭敬敬奉上一盏敬老茶，此后家中田产、字号与藏书皆有了稳妥传人。';
            }
          },
          {
            label: '择立一位聪慧能干的族中侄女为嗣女承业',
            costText: '铜钱-200',
            effectText: '喜得嗣女 · 家族+10 · 心气+10 · 传业予下代女子',
            can: function () { return hasCopper(S, 200); },
            why: '宗祠礼酒不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              var adoptedGirl = DATA.GIRL_NAMES[Math.floor(DATA.hashStr(S.seed + '|adoptG') * DATA.GIRL_NAMES.length)];
              S.children.push({ name: adoptedGirl, sex: '女', bornAge: Math.max(18, S.age - 16), aspiration: '过继贤女', adopted: true, married: false });
              ctx.delta({ family: 10, mood: 10 });
              ctx.addChronicle('生前亲择族女承业', S.age + '岁亲择聪慧族女' + adoptedGirl + '承继本房家业。');
              return '嗣女' + adoptedGirl + '手脚麻利又极重情义，细细接过了你的账本与藏书！';
            }
          },
          {
            label: '不强求子嗣，身前自由行乐、身后留归族中公议',
            costText: '无支出',
            effectText: '心气+8 · 体魄+4 · 潇洒一生',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ mood: 8, health: 4 });
              return '你洒脱一笑：“人来世上一遭，活透自己便已足矣。”';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 四、故人重逢、江南世局、债务危机与跨朝代史诗节点（12 个）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_peer_midlife_reunion',
      tag: '故人重逢',
      priority: 15,
      cond: function (S) { return S.age >= 28 && S.age <= 48; },
      title: function (S) { return '市镇茶肆偶遇同龄故人 · ' + peerName(S); },
      scene: function (S) {
        var pn = peerName(S);
        var pPron = (S.cast.peer && S.cast.peer.gender === '女') ? '她' : '他';
        var track = (S.cast.peer && S.cast.peer.track && S.cast.peer.track !== '待定') ? S.cast.peer.track : '在运河商号讨生活';
        return '镇口茶肆人声鼎沸，一个风尘仆仆的熟面孔忽然叫出你的名字——竟是当年桥头一起吹风的' + pn + '！' + pPron + '如今' + track + '，眉宇间添了几道霜痕，眼下正碰上一笔棘手的周转难关。';
      },
      choices: function (S) {
        var pn = peerName(S);
        var pPron = (S.cast.peer && S.cast.peer.gender === '女') ? '她' : '他';
        return [
          {
            label: '二话不说借' + pPron + '二百文应急，请吃一壶黄酒叙旧',
            costText: '铜钱-200',
            effectText: '心气+8 · 家族+4 · ' + pn + '情谊大涨（晚年必有厚报）',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              S.flags.helpedPeer = true;
              S.cast.peer.trust = Math.min(100, (S.cast.peer.trust || 60) + 25);
              ctx.delta({ mood: 8, family: 4 });
              ctx.addChronicle('茶肆仗义助' + pn, S.age + '岁偶遇同龄故人' + pn + '，慷慨解囊助其渡难。');
              return pn + '端起黄酒感慨道：“人到中年，能叫出小名还肯伸手的没几个了！”';
            }
          },
          {
            label: '邀' + pPron + '在桥头坐下喝碗粗茶互通四乡行情门路，各自珍重',
            costText: '无支出',
            effectText: '心气+6 · 商誉+1 · 铜钱+100（行情受益）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ copper: 100, mood: 6 });
              return '两人畅谈半日，' + pn + '告诉了你几条极灵通的江南市价风声，让你省下不少弯路。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_peer_elder_reunion',
      tag: '白首故交',
      priority: 18,
      cond: function (S) { return S.age >= 56; },
      title: function (S) { return peerName(S) + '白发登门 · 提酒共话半生'; },
      scene: function (S) {
        var pn = peerName(S);
        var eras = DATA.formatEraSpan(S.birthAdYear, S.adYear);
        var highTrust = S.flags.helpedPeer || (S.cast.peer && S.cast.peer.trust >= 78);
        return highTrust
          ? '秋菊初开，头发花白的' + pn + '拎着一坛绍兴老酒与三百六十文谢礼登门！笑着把当年那份患难情义郑重奉还，细数' + eras + '几十年间走过的码头风霜，最难忘的还是少年时桥头那阵风。'
          : '两鬓斑白的' + pn + '提着一包新炒的松子登门拜访。两个同龄人坐在檐下晒太阳，细数' + eras + '几十年间的江南沧桑，忽觉半生如梦。';
      },
      choices: function (S) {
        var pn = peerName(S);
        var highTrust = S.flags.helpedPeer || (S.cast.peer && S.cast.peer.trust >= 78);
        return [
          {
            label: '杀鸡温酒畅饮半日，把酒言欢不谈虚利',
            costText: '无支出',
            effectText: highTrust ? '铜钱+360（还情礼）· 体魄+5 · 心气+14 · 家族+5' : '体魄+5 · 心气+12 · 家族+4',
            can: function () { return true; },
            run: function (S, ctx) {
              if (highTrust) ctx.delta({ copper: 360, health: 5, mood: 14, family: 5 });
              else ctx.delta({ health: 5, mood: 12, family: 4 });
              ctx.addChronicle('白首与' + pn + '共醉', S.age + '岁故人' + pn + '白发登门，檐下温酒共话半生风雨。');
              return '两个老友笑得像六十年前的少年，窗外桂花落了一肩。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_macro_crop_switch',
      tag: '江南变局',
      priority: 9,
      cond: function (S) { return S.land >= 3 && S.age >= 24 && S.age <= 52 && !S.flags.cropDecided; },
      title: function () { return '太湖风气渐盛 · 改种桑棉，还是稳守稻粮？'; },
      scene: function () {
        return '江南商品经济大兴，邻村好几户已把水田改种木棉与桑树，一年卖花卖叶挣的现钱抵得上种稻两倍；可一旦遇上涝灾粮贵，手里没余粮就得高价籴米。';
      },
      choices: function () {
        return [
          {
            label: '顺应市镇风气：拨半数田改种桑棉博厚利',
            costText: '存米产出-1/程',
            effectText: '此后每程田产现金增收+220文（丰市更旺）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.flags.cropDecided = 'cash_crop';
              ctx.delta({ mood: 5, copper: 140 });
              ctx.addChronicle('改种桑棉顺应商潮', S.age + '岁顺应江南市镇商风，拨田改种桑棉以增现钱。');
              return '桑叶棉桃长势喜人，市镇商贩抢着上门收货，手里活钱顿宽不少！';
            }
          },
          {
            label: '稳守太湖稻粮：手里有米心里不慌',
            costText: '无支出',
            effectText: '此后稳守口粮、遇旱涝抗风险最强 · 存米+2',
            can: function () { return true; },
            run: function (S, ctx) {
              S.flags.cropDecided = 'rice_first';
              ctx.delta({ rice: 2, family: 3 });
              return '你摇摇头说“布帛不能充饥”，踏踏实实把米缸填得满满当当。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_macro_clan_council',
      tag: '宗族大议',
      priority: 8,
      cond: function (S) { return S.age >= 30 && S.age <= 58; },
      title: function () { return '族长召议重修祠堂兼扩建义仓义塾'; },
      scene: function () {
        return '清明祭祖后，族长把各房请进宗祠：旧祠堂漏雨，义仓也见了底，倡议各房按力捐资修祠并续办族中义塾。出钱出力者，往后族中大事与水口分利皆更有话语权。';
      },
      choices: function (S) {
        return [
          {
            label: '慷慨捐银一两（或一千文）并入族谱义举录',
            costText: '白银-1（或铜钱-1000）',
            effectText: '家族+14 · 商誉+2 · 下代享宗族庇护（开局家族+8）',
            can: function () { return hasCopper(S, 1000); },
            why: '银钱不足1两',
            run: function (S, ctx) {
              ctx.spendCopper(1000);
              ctx.addReputation(2);
              S.heirPrep.family = Math.min(10, (S.heirPrep.family || 0) + 8);
              ctx.delta({ family: 14, mood: 8 });
              ctx.addChronicle('捐资重修宗祠义仓', S.age + '岁慨捐白银一两修祠续办义塾，名载族谱。');
              return '族长当众把你的名字刻上捐资石碑，往后乡里遇事，族人都愿替你家撑腰。';
            }
          },
          {
            label: '亲自出力帮着核账监工，出二百文薄资',
            costText: '铜钱-200 · 体魄-3',
            effectText: '家族+7 · 乡里口碑稳固',
            can: function () { return hasCopper(S, 200); },
            why: '铜钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              ctx.delta({ family: 7, health: -3, mood: 4 });
              return '你一笔笔把工料账核得清清楚楚，族人皆夸你公道干练。';
            }
          },
          {
            label: '实言手头紧巴，婉言谢过只来上柱香',
            costText: '无支出',
            effectText: '保住银钱 · 家族-3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ family: -3 });
              return '族长虽未多言，席间邻房看你的眼光淡了几分。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_macro_flood_relief',
      tag: '岁荒考验',
      priority: 10,
      cond: function (S) { return (S.climate.id === 'flood' || S.climate.id === 'drought' || S.climate.id === 'late_ming_crisis') && S.age >= 20; },
      title: function (S) { return S.climate.id === 'flood' ? '太湖大水米价翻番 · 荒年抉择' : '岁荒旱灾米贵 · 圩田告急'; },
      scene: function (S) {
        return S.climate.id === 'flood'
          ? '连月暴雨冲垮了低圩堤坝，镇上米铺早早关门抬价，不少穷户已开始啃榆树皮。官府与乡绅正募人修堤并劝富户捐粮救济。'
          : '大旱连月河浜见底，米价一路飙升，各家都在抢水保苗，穷户家里的米缸早已见了底。';
      },
      choices: function (S) {
        return [
          {
            label: '冒雨抢修圩堤并匀出微资买草袋救灾，保住全圩收成',
            costText: '铜钱-120 · 体魄-6',
            effectText: '家族+10 · 商誉+2 · 存米+1（保住晚稻收成）',
            can: function () { return hasCopper(S, 120); },
            why: '铜钱不足120文',
            run: function (S, ctx) {
              ctx.spendCopper(120);
              ctx.addReputation(2);
              ctx.delta({ health: -6, rice: 1, family: 10, mood: 6 });
              ctx.addChronicle('荒年出资出力救灾', S.age + '岁灾年带头买草袋抢堤保圩，乡邻铭记大恩。');
              return '一身泥水熬过三天三夜，虽贴了钱耗了力气，却保住了半圩晚稻，乡邻个个记你的大恩！';
            }
          },
          {
            label: '紧闭家门节衣缩食、只出劳力帮修自家田埂',
            costText: '体魄-4',
            effectText: '保住银钱 · 勉强安稳度荒',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -4, mood: -2 });
              return '荒年里每颗米都金贵，你咬牙保住了自家屋檐下的老小，总算熬过难关。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_macro_book_collector',
      tag: '旧物奇遇',
      priority: 5,
      cond: function (S) { return S.age >= 22 && S.age <= 54; },
      title: function () { return '苏州书坊客商求购旧版古籍契卷'; },
      scene: function () {
        return '一位从阊门来的书贾走村串户收旧书，竟在你家旧木箱底翻出一套前朝刻本残卷，两眼放光当场出价白银二两；可若留作传家课子，亦是难得文脉。';
      },
      choices: function (S) {
        return [
          {
            label: '顺势兑成白银二两，解家计燃眉之急或作本钱',
            costText: '无支出',
            effectText: '白银+2 · 现钱大宽',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ silver: 2, mood: 3 });
              return '两锭亮闪闪的官银落到手心，书贾捧着旧卷如获至宝而去。';
            }
          },
          {
            label: '婉拒高价，仔细裱糊留在书箱里自读传家',
            costText: '铜钱-30',
            effectText: '文才+2 · 心气+6 · 下代开局识字+1',
            can: function () { return hasCopper(S, 30); },
            why: '铜钱不足30文',
            run: function (S, ctx) {
              ctx.spendCopper(30);
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.heirPrep.literacy = Math.min(3, (S.heirPrep.literacy || 0) + 1);
              ctx.delta({ mood: 6, family: 3 });
              return '旧籍经你细心裱好，淡淡墨香留在了书箱最深处。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_mid_usury_temptation',
      tag: '钱庄风波',
      priority: 8,
      cond: function (S) { return S.age >= 24 && S.age <= 52 && (S.debt > 0 || (S.copper + S.silver * 1000) < 600); },
      title: function () { return '手头吃紧 · 钱铺放「九出十三归」印子钱'; },
      scene: function () {
        return '听说你家眼下银钱略紧，镇上放印子钱的陈三爷笑眯眯登门：借一两先扣一钱利，只要按月还息，立刻拿现银周转——明清江南无数农家正是栽进这口高利贷里。';
      },
      choices: function (S) {
        var list = [
          {
            label: '严词拒绝高利印子钱，节衣缩食熬过眼下难关',
            costText: '体魄-4',
            effectText: '不背高利债 · 持家+1 · 心气+4',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.chore = Math.min(12, S.skills.chore + 1);
              ctx.delta({ health: -4, mood: 4 });
              return '你当场把陈三爷请出门外，宁可勒紧裤带喝几顿稀粥，绝不让印子钱咬住家里命根子！';
            }
          }
        ];
        if (S.family >= 70) {
          list.push({
            label: '凭宗族好人缘向祠堂义庄低息借一两银应急',
            costText: '负债+1两（无扣头）',
            effectText: '白银+1两 · 避开重利盘剥（家族≥70专属）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ silver: 1, debt: 1, mood: 4 });
              return '族长念你平日热心族务，爽快从祠堂公账挪出一两整银救急，彻底避开了陈三爷的高利陷阱！';
            }
          });
        }
        list.push({
          label: '救急借下二两银，打算趁市旺尽快翻本还清',
          costText: '负债+2.5两',
          effectText: '白银+2（立刻到手周转）· 心气-4',
          can: function () { return true; },
          run: function (S, ctx) {
            ctx.delta({ silver: 2, debt: 2.5, mood: -4 });
            return '沉甸甸二两雪花银进了腰包，可字据上那行重利看着让人夜里睡不踏实。';
          }
        });
        return list;
      }
    },
    {
      id: 'evt_debt_collector_crisis',
      tag: '催债危机',
      priority: 18,
      cond: function (S) { return S.debt >= 4 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '债主带伙计堵门催契 · 家业岌岌可危'; },
      scene: function (S) {
        return '连年滚息下来，你名下旧债已攒到 ' + S.debt + ' 两！放债大户带着两个壮汉敲响院门，拍着红纸借据冷笑：今日若不见个章程，便要拉走家里水田或报官锁拿！';
      },
      choices: function (S) {
        return [
          {
            label: '割爱折抵一亩水田清去二两半旧债，断臂求生',
            costText: '田亩-1 · 家族-4',
            effectText: '负债-2.5两 · 立刻打发债主解围',
            can: function () { return S.land >= 2; },
            why: '名下不足2亩田不可再抵',
            run: function (S, ctx) {
              ctx.delta({ land: -1, debt: -2.5, family: -4, mood: -3 });
              ctx.addChronicle('割田清债断臂求生', S.age + '岁债重难支，忍痛抵出一亩水田销去二两半旧债。');
              return '画押交契那一刻心里像剜了一块肉，好在沉重债担骤轻，全家总算保住了喘气余地。';
            }
          },
          {
            label: '掏一两现银先销一两本金，请族中长老作保宽限三年',
            costText: '白银-1（或铜钱-1000）',
            effectText: '负债-1.5两（免去半两罚息）· 保住田产',
            can: function () { return hasCopper(S, 1000); },
            why: '银钱不足1两',
            run: function (S, ctx) {
              ctx.spendCopper(1000);
              ctx.delta({ debt: -1.5, mood: 2 });
              return '长老出面说和，债主收了一两真银勉强抹掉半两滞息，给了你宝贵的翻身宽限。';
            }
          },
          {
            label: '软磨硬抗恳求展期，苦撑家门不退半步',
            costText: '家族-6 · 体魄-5 · 心气-6',
            effectText: '勉强保住田产，但邻里议论纷纷',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ family: -6, health: -5, mood: -6 });
              return '折腾了大半日才把催债人送走，颜面扫地、心力交瘁，发誓往后定要尽早把债清干净！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_mid_single_freedom',
      tag: '独行自在',
      priority: 7,
      cond: function (S) { return (!S.spouse || !S.spouse.alive) && S.age >= 26 && S.age <= 54; },
      title: function () { return '未拘室家之累 · 江南访山游水遇知己'; },
      scene: function () {
        return '独行自在虽常听乡邻几句闲话，却也换来一身轻省。秋高气爽时，一位游历太湖的画师兼客商邀你同舟泛游洞庭西山，品碧螺春、观橘林、谈天下奇闻。';
      },
      choices: function (S) {
        return [
          {
            label: '欣然登舟同游太湖三日，交下这位江湖知己',
            costText: '铜钱-90',
            effectText: '心气+14 · 体魄+5 · 文才+1 · 获赠墨竹扇面折钱+180',
            can: function () { return hasCopper(S, 90); },
            why: '铜钱不足90文',
            run: function (S, ctx) {
              ctx.spendCopper(90);
              S.skills.literacy = Math.min(12, S.skills.literacy + 1);
              ctx.delta({ mood: 14, health: 5, copper: 180 });
              ctx.addChronicle('泛舟太湖结江湖知己', S.age + '岁轻装游太湖洞庭西山，与四方名士把酒论世。');
              return '太湖烟波浩渺，临别时画师赠你一幅墨竹扇面，在苏州裱画铺竟值一百八十文！';
            }
          },
          {
            label: '在码头边清谈半日互通见闻，而后回去忙事业',
            costText: '无支出',
            effectText: '心气+8 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ mood: 8 });
              return '岸边清风徐来，听尽江南四方风物，胸中顿觉开阔。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_elder_clan_elder_honor',
      tag: '乡望晚晴',
      priority: 12,
      cond: function (S) { return S.age >= 56 && S.family >= 68; },
      title: function (S) {
        return S.gender === '女'
          ? '十里八乡尊你为乡中女长者 · 调解家务田邻纷争'
          : '十里八乡公推你出任乡约正 · 断事调解';
      },
      scene: function () {
        return '你已年过半百、半生处事公道。两户邻村人家为一条灌溉浜与祖产界石争执不下，闹到差点见官，双方竟不约而同请德高望重的你坐镇评理。';
      },
      choices: function () {
        return [
          {
            label: '翻出旧鱼鳞图册公道划界，化干戈为玉帛',
            costText: '体魄-2',
            effectText: '家族+10 · 心气+10 · 乡邻致谢茶礼铜钱+240',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(2);
              ctx.delta({ health: -2, family: 10, mood: 10, copper: 240 });
              ctx.addChronicle('乡里断事化纷争', S.age + '岁受托调停两村争端，凭公道赢得十里敬重。');
              return '两家心服口服当场立字画押，省下几两打官司的冤枉钱，逢人便夸你老成持重！';
            }
          },
          {
            label: '婉辞繁务，只让小辈代传几句和气生财的老话',
            costText: '无支出',
            effectText: '体魄+4 · 家族+2 · 清闲养老',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: 4, family: 2, mood: 4 });
              return '年纪大了懒得再卷是非，晒着太阳喝口清茶最自在。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_era_ming_qing_transition',
      tag: '甲申鼎革',
      priority: 28,
      cond: function (S) { return S.adYear >= 1644 && S.adYear <= 1660 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '甲申易代 · 江南兵燹中的保家抉择'; },
      scene: function () {
        return '北方惊变传来，南明与清兵在江淮与江南拉锯，溃兵与土匪趁乱四起，城门日日盘查。乱世人命如草芥，你必须立刻为这一户人家定下避祸方略。';
      },
      choices: function (S) {
        return [
          {
            label: '花二百文备干粮雇小船，带全家暂避太湖水乡远村',
            costText: '铜钱-200',
            effectText: '全家平安无损 · 家族+8 · 体魄+2 · 保住大半家业',
            can: function () { return hasCopper(S, 200); },
            why: '盘缠不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              ctx.delta({ family: 8, health: 2, mood: 4 });
              ctx.addChronicle('鼎革避乱太湖水乡', S.age + '岁明清易代兵荒之际果断携家避居水乡，合家平安。');
              return '避过最凶险的一阵过境乱兵，待风头稍定返乡时，老屋薄田仍安然无恙！';
            }
          },
          {
            label: '联络乡邻筑栅结保甲，共守村口田舍',
            costText: '体魄-6',
            effectText: '家族+10 · 商誉+2 · 存米+1（邻里共济）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(2);
              ctx.delta({ health: -6, family: 10, rice: 1, mood: 3 });
              ctx.addChronicle('易代乱世结保甲护乡', S.age + '岁率乡邻筑栅自保，护住一村老幼未遭洗劫。');
              return '全村齐心鸣锣击退两股游匪，乱世中守住了一方难得的净土！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_era_kangxi_peace',
      tag: '江南重兴',
      priority: 14,
      cond: function (S) { return S.adYear >= 1665 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '康熙生息 · 江南市镇重现百业烟火'; },
      scene: function () {
        return '历经数十年兵燹动荡，江南终于重归承平！运河里漕船丝船再度首尾相连，苏州织坊、松江布市与书院文社一一重开，父老感叹“久违的太平光景又回来了”。';
      },
      choices: function () {
        return [
          {
            label: '趁太平伊始广结新客、整修家业迎新局',
            costText: '无支出',
            effectText: '铜钱+280 · 商誉+2 · 心气+10 · 家族+5',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(2);
              ctx.delta({ copper: 280, mood: 10, family: 5 });
              ctx.addChronicle('太平重兴江南家业', S.age + '岁逢康熙承平商埠重兴，顺势扩充家业。');
              return '旧时瓦砾上重起白墙黛瓦，这一代人的精气神一下子昂扬起来！';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 五、婚前情缘 & 10 位可婚配伴侣专属个人剧情线（v3.0 活人温度！）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_youth_courtship',
      tag: '江南邂逅',
      priority: 12,
      cond: function (S) {
        return !S.spouse && S.age >= 18 && S.age <= 23 && S.stage === 'youth' && S.daoSect !== '武当全真派';
      },
      title: function () { return '河埠灯影偶遇知音 · 一面定下好缘分'; },
      scene: function (S) {
        var pool = S.gender === '女' ? DATA.SPOUSE_CANDIDATES.female_seeking_husband : DATA.SPOUSE_CANDIDATES.male_seeking_wife;
        var idx = Math.floor(DATA.hashStr(S.seed + '|court') * pool.length);
        var cand = pool[idx] || pool[0];
        return '清明微雨，你在河埠茶棚避雨时恰好与' + cand.origin + '「' + cand.name + '」（' + cand.trait + '）同坐一檐。两人聊起江南风物竟格外投缘，雨歇临别时对方含笑望你一眼，似有再续前缘之意。';
      },
      choices: function (S) {
        var pool = S.gender === '女' ? DATA.SPOUSE_CANDIDATES.female_seeking_husband : DATA.SPOUSE_CANDIDATES.male_seeking_wife;
        var idx = Math.floor(DATA.hashStr(S.seed + '|court') * pool.length);
        var cand = pool[idx] || pool[0];
        var list = [
          {
            label: '赠一把油纸伞并互通姓名住处，留待日后托媒再续前缘',
            costText: '铜钱-30（不足则仅赠手帕免支出）',
            effectText: '心气+8 · 与' + cand.name + '结下初缘（日后相看成算+16%、新婚初情分更高！）',
            can: function () { return true; },
            run: function (S, ctx) {
              if ((S.copper || 0) >= 30) ctx.spendCopper(30);
              if (!S.arcs) S.arcs = {};
              S.arcs.courtship = { metId: cand.id, metName: cand.name };
              ctx.delta({ mood: 8 });
              ctx.addChronicle('细雨河埠邂逅' + cand.name, S.age + '岁避雨时结识' + cand.name + '，彼此留心。');
              return '微雨斜织中，' + cand.name + '撑起油纸伞回头轻笑——待年满二十相看议亲时，这段旧缘自会开花结果！';
            }
          },
          {
            label: '只作萍水相逢拱手道别，眼下先把心思放在立身事业上',
            costText: '无支出',
            effectText: '心气+4 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ mood: 4 });
              return '你洒脱一笑转身步入雨帘，少年心性先图自立，儿女情长不急于一时。';
            }
          }
        ];
        if (S.traitId === 'scholarly') {
          list.unshift({
            label: '即席题一首江南春雨小诗相赠，赢得' + (S.gender === '女' ? '才俊' : '佳人') + '倾心',
            traitBadge: '清雅文心',
            costText: '无支出',
            effectText: '文才+1 · 心气+12 · 与' + cand.name + '定下深厚初缘！',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(12, S.skills.literacy + 1);
              if (!S.arcs) S.arcs = {};
              S.arcs.courtship = { metId: cand.id, metName: cand.name };
              ctx.delta({ mood: 12 });
              ctx.addChronicle('题诗订交' + cand.name, S.age + '岁细雨题诗赠与' + cand.name + '，才情动人。');
              return cand.name + '展笺细读连赞妙句，郑重收入袖中——这段书香情缘已深植心间！';
            }
          });
        }
        return list;
      }
    },

    // --- 5 位妻室专属故事（男线） ---
    {
      id: 'evt_sp_shen_weaver',
      tag: '青娘织梦',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'shen_weaver' && S.age >= 24 && S.age <= 54); },
      title: function () { return '沈青娘钻研出新花纹标布 · 想在镇上挂「青娘布」牌子'; },
      scene: function () {
        return '沈青娘连着三个月挑灯改良提花经纬，织出的青花标布密实柔滑，松江布商瞧见后连声叫绝！她眼里发着亮问你：愿不愿匀二百文帮她买好靛蓝染料，把「青娘标布」招牌打出去？';
      },
      choices: function (S) {
        var list = [
          {
            label: '全力支持青娘！出二百文买上等染料并替她跑镇上布庄',
            costText: '铜钱-200',
            effectText: '夫妻情分+15 · 铜钱+460 · 家族+5 · 青娘织艺名扬市镇',
            can: function () { return hasCopper(S, 200); },
            why: '铜钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              ctx.updateAffection(15);
              S.spouse.copperBonus = (S.spouse.copperBonus || 220) + 70;
              ctx.delta({ copper: 460, family: 5, mood: 10 });
              ctx.addChronicle('助沈青娘立「青娘标布」名号', S.age + '岁夫妻同心推出新纹标布，名噪松江市镇。');
              return '第一批「青娘标布」半日抢空！青娘笑着把滚烫的铜钱塞进你手里，往后每年持家增收再上一层！';
            }
          },
          {
            label: '先用家里旧染料小批试卖，稳妥摸清行情再扩',
            costText: '无支出',
            effectText: '夫妻情分+8 · 铜钱+180',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(8);
              ctx.delta({ copper: 180, mood: 5 });
              return '先小试牛刀赚回一百八十文，青娘虽略觉步子小些，仍甜笑着夸你细心。';
            }
          }
        ];
        if (S.traitId === 'ingenious') {
          list.unshift({
            label: '帮青娘亲手改造提花梭架，不花大钱就能织出双倍花色！',
            traitBadge: '灵心巧手',
            costText: '体魄-2',
            effectText: '夫妻情分+18 · 铜钱+520 · 永久增收+90文！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(18);
              S.spouse.copperBonus = (S.spouse.copperBonus || 220) + 90;
              ctx.delta({ copper: 520, health: -2, family: 6, mood: 12 });
              ctx.addChronicle('夫妻巧造提花机立招牌', S.age + '岁与沈青娘合改提花梭架，标布风行江南。');
              return '你一晚改出的新梭架省了三成工时！青娘欢喜得拉着你的手转了两圈，夫妻同心其利断金！';
            }
          });
        }
        return list;
      }
    },
    {
      id: 'evt_sp_zhou_account',
      tag: '明慧破局',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'zhou_account' && S.age >= 24 && S.age <= 54); },
      title: function () { return '周明慧娘家粮铺遭同行联手挤兑 · 急寻破局之策'; },
      scene: function () {
        return '镇上两家大粮行眼红岳父粮铺生意好，故意压价倾销还散播流言挤兑！周明慧算盘打得飞快，拉你商议：若凑三百文反手把对方低价米全吃进自家仓，半月后行情反弹就能反败为胜！';
      },
      choices: function (S) {
        var list = [
          {
            label: '信妻室的毒辣眼光！凑三百文配合岳家反手抄底',
            costText: '铜钱-300',
            effectText: '夫妻情分+15 · 白银+1两 · 商誉+2 · 岳家大赞贤婿',
            can: function () { return hasCopper(S, 300); },
            why: '铜钱不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300);
              ctx.updateAffection(15);
              ctx.addReputation(2);
              ctx.delta({ silver: 1, family: 8, mood: 10 });
              ctx.addChronicle('助周明慧反抄粮市破挤兑', S.age + '岁夫妻联手吃进对手低价粮，大获全胜。');
              return '半月后对方资金断链反求饶！明慧笑着拍案：“咱俩联手，这镇上没谁算得过咱们！”';
            }
          },
          {
            label: '帮着明慧去码头替岳家稳住老主顾口碑，不冒重本风险',
            costText: '体魄-3',
            effectText: '夫妻情分+8 · 家族+5 · 存米+1',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(8);
              ctx.delta({ rice: 1, family: 5, health: -3, mood: 5 });
              return '一家家拜访稳住熟客，虽没大赚却保住了粮铺招牌，岳父送来一石好新米致谢。';
            }
          }
        ];
        if (S.traitId === 'shrewd') {
          list.unshift({
            label: '看穿对手仓底空虚，空手套白狼散布官府采买风声逼其自乱阵脚！',
            traitBadge: '精明算计',
            costText: '无支出',
            effectText: '夫妻情分+18 · 白银+1两 · 铜钱+260 · 商誉+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(18);
              ctx.addReputation(3);
              ctx.delta({ silver: 1, copper: 260, family: 8, mood: 12 });
              return '未花一文钱便逼得对手高价回补，明慧满眼佩服笑道：“论起算计，我竟还输你半筹！”';
            }
          });
        }
        return list;
      }
    },
    {
      id: 'evt_sp_gu_farm',
      tag: '穗儿护禾',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'gu_farm' && S.age >= 24 && S.age <= 54); },
      title: function () { return '顾穗儿发现山脚古暗渠 · 旱季巧引清泉灌田'; },
      scene: function () {
        return '伏夏久晴，村里高田眼看要焦，爽利的顾穗儿上山割草时竟发现一道前朝荒废的石砌暗泉！她擦着汗笑道：“咱俩趁夜清开暗渠，保准自家和半村稻苗都活过来！”';
      },
      choices: function () {
        return [
          {
            label: '夫妻齐心连夜清淤通渠，并大方放水惠及邻户',
            costText: '体魄-4',
            effectText: '夫妻情分+14 · 存米+3 · 家族+10 · 心气+10',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(14);
              ctx.delta({ rice: 3, family: 10, mood: 10, health: -4 });
              ctx.addChronicle('与顾穗儿疏通古暗渠救禾', S.age + '岁夫妻清通山泉救活全圩稻苗，乡里传为佳话。');
              return '清冽泉水哗哗涌进稻田，全村老少拍手欢呼，穗儿笑得比秋阳还灿烂！';
            }
          },
          {
            label: '只在自家田边开小口引水，悄悄保住自家丰收不张扬',
            costText: '体魄-2',
            effectText: '夫妻情分+7 · 存米+2 · 铜钱+140',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(7);
              ctx.delta({ rice: 2, copper: 140, health: -2, mood: 5 });
              return '自家稻谷颗粒饱满，多卖了一笔俏价米钱，小日子越过越红火。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_sp_lu_scholar',
      tag: '婉清家冤',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'lu_scholar' && S.age >= 24 && S.age <= 54); },
      title: function () { return '陆婉清整理亡父旧箱 · 寻出当年书香陆家被侵田产实证'; },
      scene: function () {
        return '书香闺秀陆婉清翻晒亡父遗稿，竟在夹层里发现一份盖有县印的旧红契与族叔伪造改契的亲笔信——正是当年害陆家没落的罪证！婉清攥着旧纸眼眶泛红，问你敢不敢替岳家讨回公道。';
      },
      choices: function (S) {
        var list = [
          {
            label: '陪婉清具状递禀县衙，堂堂正正替陆家洗雪旧怨！',
            costText: '铜钱-160 · 体魄-3',
            effectText: '夫妻情分+18 · 田亩+1 · 家族+8 · 婉清心结彻底解开',
            can: function () { return hasCopper(S, 160); },
            why: '状纸跑腿费不足160文',
            run: function (S, ctx) {
              ctx.spendCopper(160);
              ctx.updateAffection(18);
              ctx.delta({ land: 1, family: 8, mood: 12, health: -3 });
              ctx.addChronicle('助陆婉清公堂雪家冤', S.age + '岁凭旧红契替陆家讨回公道，追回良田一亩。');
              return '铁证如山，县令当堂判还陆家祖田一亩！归途灯下婉清深深拜谢：“遇君此生无憾！”';
            }
          },
          {
            label: '不惊动官府，请族中清流持证私下迫使奸叔赔银了结',
            costText: '无支出',
            effectText: '夫妻情分+12 · 铜钱+360 · 稳妥不树死敌',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(12);
              ctx.delta({ copper: 360, family: 4, mood: 7 });
              return '对方自知理亏连忙捧出三百六十文赔罪银求饶，既雪了旧恨又免去官司拖累。';
            }
          }
        ];
        if (S.traitId === 'chivalrous') {
          list.unshift({
            label: '免费替婉清写就凛然诉状、邀全县读书人旁听公堂，逼县衙秉公重判！',
            traitBadge: '古道热肠',
            costText: '体魄-2',
            effectText: '夫妻情分+20 · 田亩+1 · 铜钱+280 · 商誉+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(20);
              ctx.addReputation(3);
              ctx.delta({ land: 1, copper: 280, family: 10, mood: 14, health: -2 });
              return '满堂士子喝彩声中，奸叔不仅退田还赔了诉讼银，婉清含泪赞你真有君子古风！';
            }
          });
        }
        return list;
      }
    },
    {
      id: 'evt_sp_xu_needle',
      tag: '锦娘名绣',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'xu_needle' && S.age >= 24 && S.age <= 54); },
      title: function () { return '苏州绣坊总管重金聘徐锦娘任掌针教习'; },
      scene: function () {
        return '徐锦娘一幅双面绣荷花惊艳姑苏！城里最大绣坊的总管亲自登门，开出一年一两银的厚薪请她去当掌针教习，只是往后每月有半月要在城里忙活、顾不上家里灶下。';
      },
      choices: function () {
        return [
          {
            label: '支持锦娘施展才华！家里琐事我来多分担，莫埋没这手绝活',
            costText: '体魄-2',
            effectText: '夫妻情分+16 · 白银+1两 · 锦娘持家增收永久+70文！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(16);
              S.spouse.copperBonus = (S.spouse.copperBonus || 250) + 70;
              ctx.delta({ silver: 1, health: -2, mood: 10, family: 5 });
              ctx.addChronicle('助徐锦娘任姑苏绣坊掌针', S.age + '岁支持妻室一展苏绣绝技，名利双收。');
              return '锦娘眼含惊喜笑道：“世间男子多愿妻室守灶，唯你懂我心意！”很快便捧回雪花官银一两！';
            }
          },
          {
            label: '商议改成在家接城里绣坊外发高价单，既顾家又不丢手艺',
            costText: '无支出',
            effectText: '夫妻情分+10 · 铜钱+320 · 家庭和睦',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(10);
              ctx.delta({ copper: 320, family: 4, mood: 7 });
              return '总管惜才痛快应下外发高价单，夫妻日日相守又能稳收绣银。';
            }
          }
        ];
      }
    },

    // --- 5 位夫君专属故事（女线） ---
    {
      id: 'evt_sp_lin_artisan',
      tag: '砚舟护坊',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'lin_artisan' && S.age >= 24 && S.age <= 54); },
      title: function () { return '林砚舟祖传鲁班榫卯秘图遭同行窃取 · 夫妻智夺招牌'; },
      scene: function () {
        return '敦厚寡言的林砚舟头一回急红了眼——作坊叛逃的旧伙计偷抄了林家祖传榫卯秘图，抢在市集上低价仿造！砚舟手足无措，唯有主意正的你能替他拿个章程。';
      },
      choices: function () {
        return [
          {
            label: '替夫君设计全新江南花窗雕纹，在市集当众比技碾压仿品！',
            costText: '体魄-3',
            effectText: '夫妻情分+16 · 铜钱+460 · 商誉+2 · 砚舟持家永久增收+70文',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(16);
              S.spouse.copperBonus = (S.spouse.copperBonus || 260) + 70;
              ctx.addReputation(2);
              ctx.delta({ copper: 460, health: -3, mood: 10, family: 6 });
              ctx.addChronicle('助夫君林砚舟智胜仿冒', S.age + '岁夫妻合创雕花新样，力压盗图同行大振林记招牌。');
              return '新样花窗一经摆出惊艳全镇，仿品瞬间无人问津！砚舟紧紧握住你的手：“家里有你，真是我三生修来的福分！”';
            }
          },
          {
            label: '邀市镇木作行老前辈出面验图公断，迫其赔银撤货',
            costText: '无支出',
            effectText: '夫妻情分+10 · 铜钱+280 · 家族+5',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(10);
              ctx.delta({ copper: 280, family: 5, mood: 6 });
              return '几位老师傅当众拆穿拙劣仿工，对方赔银撤摊，老作坊招牌安然无恙。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_sp_cheng_scholar',
      tag: '景明知音',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'cheng_scholar' && S.age >= 24 && S.age <= 54); },
      title: function () { return '程景明再度童试落第意气消沉 · 青灯下夫妻长谈'; },
      scene: function () {
        return '放榜那晚下着冷雨，温雅书生程景明淋着雨回来，把落榜试卷揉成一团苦笑道：“读了半辈子书却连个秀才都考不中，反要靠娘子贴补家计，实在愧对……”';
      },
      choices: function (S) {
        return [
          {
            label: '温柔宽慰并提议夫妻合开校刻诗社书稿，把满腹才华变现传名！',
            costText: '无支出',
            effectText: '夫妻情分+18 · 铜钱+360 · 文才+2 · 景明重拾意气并永久增收+70文',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(18);
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.spouse.copperBonus = (S.spouse.copperBonus || 180) + 70;
              ctx.delta({ copper: 360, mood: 12, family: 6 });
              ctx.addChronicle('与夫君程景明合刻诗文传名', S.age + '岁宽慰落第夫君，夫妻合编吴中诗选大受欢迎。');
              return '“八股容不下你的才情，吴中文坛容得下！”景明豁然开朗，两人合编的诗稿一印再印，羡煞旁人！';
            }
          },
          {
            label: '递上二百文盘缠鼓励他莫灰心，下回再拼一程功名',
            costText: '铜钱-200',
            effectText: '夫妻情分+14 · 65%夫君来年中秀才光耀家门（享优免！）',
            can: function () { return hasCopper(S, 200); },
            why: '铜钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              ctx.updateAffection(14);
              if (ctx.rand() < 0.65) {
                S.taxExempt = true;
                S.spouse.copperBonus = (S.spouse.copperBonus || 180) + 110;
                ctx.delta({ family: 12, mood: 14, copper: 260 });
                ctx.addChronicle('夫君程景明入泮成生员', S.age + '岁鼓励夫君再赴院试终得高中秀才，合家享优免！');
                return '来年院试捷报传来——程郎中秀才啦！不仅全户从此享丁役田赋优免，景明更是对你感激涕零！';
              }
              ctx.delta({ mood: 4, family: 4 });
              return '虽仍差了一步，你的不离不弃让他彻底走出阴霾，安心坐馆教书贴补家用。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_sp_song_merchant',
      tag: '致远智斗',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'song_merchant' && S.age >= 24 && S.age <= 54); },
      title: function () { return '宋致远运河茶船遭钞关恶吏刁难扣货'; },
      scene: function () {
        return '运河钞关来了个贪婪税吏，硬扣下宋致远一船明前好茶索要重贿！致远急得直搓手，你瞧了一眼货单上的商帮印信，忽然想到一条借力打力的妙计。';
      },
      choices: function () {
        return [
          {
            label: '亲自携商帮公文拜访知县夫人说清原委，反压税吏立刻放船！',
            costText: '体魄-2',
            effectText: '夫妻情分+16 · 白银+1两 · 商誉+3 · 致远赞你巾帼奇才',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(16);
              ctx.addReputation(3);
              ctx.delta({ silver: 1, health: -2, mood: 12, family: 6 });
              ctx.addChronicle('助夫君宋致远智解钞关扣船', S.age + '岁借官眷商帮斡旋破贪吏敲诈，保下整船明前茶。');
              return '次日税吏赔着笑脸亲自开闸放行！致远卖完春茶捧回一两整银，直夸娶到你抵过十个好掌柜！';
            }
          },
          {
            label: '破财消灾递一百五十文常例茶钱，抢在谷雨前赶上市卖高价',
            costText: '铜钱-150',
            effectText: '夫妻情分+9 · 铜钱+420',
            can: function (S) { return hasCopper(S, 150); },
            why: '铜钱不足150文',
            run: function (S, ctx) {
              ctx.spendCopper(150);
              ctx.updateAffection(9);
              ctx.delta({ copper: 420, mood: 5 });
              return '抢住头茬春茶旺市，一进一出反倒净赚二百七十文！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_sp_wu_farmer',
      tag: '阿诚遇骗',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'wu_farmer' && S.age >= 24 && S.age <= 54); },
      title: function () { return '憨厚夫君吴阿诚险些被恶邻骗签担保黑契'; },
      scene: function () {
        return '心软厚道的吴阿诚险些替赌输了钱的远房表兄画押担保二两银！幸好你正好端茶出来瞥见契纸上藏着的“连带抵田”小字，一把按住了阿诚的手！';
      },
      choices: function () {
        return [
          {
            label: '当众逐字念出黑契陷阱，拉着阿诚退契并给恶邻立下规矩',
            costText: '无支出',
            effectText: '夫妻情分+15 · 家族+6 · 持家+2 · 护住全家田产',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.chore = Math.min(12, S.skills.chore + 2);
              ctx.updateAffection(15);
              ctx.delta({ family: 6, mood: 10 });
              ctx.addChronicle('识破黑契护住家产', S.age + '岁当场拆穿连带抵田黑契，保住小家安稳。');
              return '阿诚惊出一身冷汗，羞愧又欢喜地挠头道：“往后家里契纸大账，全听娘子一个人说了算！”';
            }
          },
          {
            label: '撕掉黑契，只拿五十文打发表兄出门买几斤米，既防坑又留体面',
            costText: '铜钱-50',
            effectText: '夫妻情分+12 · 家族+8 · 乡里称贤',
            can: function (S) { return hasCopper(S, 50); },
            why: '铜钱不足50文',
            run: function (S, ctx) {
              ctx.spendCopper(50);
              ctx.updateAffection(12);
              ctx.delta({ family: 8, mood: 8 });
              return '既有锋芒又有分寸，连村里长老都夸你持家御内滴水不漏。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_sp_gu_physician',
      tag: '怀安悬壶',
      priority: 15,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && S.spouse.id === 'gu_physician' && S.age >= 24 && S.age <= 54); },
      title: function () { return '顾怀安妙手救活县令独子 · 济世堂名扬三县'; },
      scene: function () {
        return '知县幼子误食毒蕈高热抽搐，城里名医束手无策！温和沉静的顾怀安连夜查古医案配出一副清毒良方，但须你帮着去城外采新鲜草药并照看药火三时辰。';
      },
      choices: function () {
        return [
          {
            label: '夫妻连夜冒露采药煎方，拼尽全力救下幼童性命！',
            costText: '体魄-4',
            effectText: '夫妻情分+18 · 白银+2两 · 家族+10 · 怀安诊金永久+80文',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(18);
              S.spouse.copperBonus = (S.spouse.copperBonus || 220) + 80;
              ctx.addReputation(3);
              ctx.delta({ silver: 2, family: 10, mood: 14, health: -4 });
              ctx.addChronicle('助夫君顾怀安救活县令幼子', S.age + '岁夫妻采药救危，知县亲赐「妙手回春」金匾与谢银二两。');
              return '幼童转危为安！知县亲赐金匾与雪花银二两，济世堂门庭若市，夫妻恩爱令人艳羡！';
            }
          },
          {
            label: '留在家中稳妥看炉煎药，托熟识采药农代采草药',
            costText: '铜钱-60',
            effectText: '夫妻情分+12 · 白银+1两 · 家族+6',
            can: function (S) { return hasCopper(S, 60); },
            why: '铜钱不足60文',
            run: function (S, ctx) {
              ctx.spendCopper(60);
              ctx.updateAffection(12);
              ctx.delta({ silver: 1, family: 6, mood: 9 });
              return '稳妥妥救回幼童，知县奉上厚礼一两银，全家安康喜庆。';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 六、三大跨回合/跨代因果长链（v3.0 真正埋伏笔、引反转、传下代！）
    // ═══════════════════════════════════════════════════════
    // --- 长链 1：落魄书生许清风（2 幕，跨度 12+ 年） ---
    {
      id: 'evt_arc_poor_scholar_1',
      tag: '因果伏笔',
      priority: 12,
      cond: function (S) { return S.age >= 18 && S.age <= 34 && S.stage !== 'childhood' && S.stage !== 'choose_route' && !(S.arcs && S.arcs.poorScholar) && DATA.hashStr(S.seed + '|arc_ps|' + S.generation) < 0.58; },
      title: function () { return '寒雨客栈 · 盘缠尽失的落魄赶考举子「许清风」'; },
      scene: function () {
        return '深秋暴雨夜，你在镇口米栈屋檐下遇见个浑身湿透、高烧哆嗦的年轻举子「许清风」——他赴京赶考途中遭贼偷光了盘缠，被店小二轰了出来，眼看就要病倒在雨地里。';
      },
      choices: function (S) {
        var list = [
          {
            label: '解囊相赠二百五十文盘缠并买热汤姜茶送他上路',
            costText: '铜钱-250',
            effectText: '心气+8 · 家族+4 · 埋下深厚善因（十余年后必有惊天回响！）',
            can: function () { return hasCopper(S, 250); },
            why: '银钱不足250文',
            run: function (S, ctx) {
              ctx.spendCopper(250);
              if (!S.arcs) S.arcs = {};
              S.arcs.poorScholar = { status: 'helped', metAge: S.age, name: '许清风' };
              ctx.delta({ mood: 8, family: 4 });
              ctx.addChronicle('寒雨慷慨助举子许清风', S.age + '岁雨夜赠盘缠救济落魄举子许清风。');
              return '许清风含泪记下你的姓名籍贯，长揖到地：“他日若得寸进，必报今日一饭一银之恩！”';
            }
          },
          {
            label: '手里也不宽裕，带回家烤干衣裳吃碗热粥，送几块干粮',
            costText: '存米-1（若无米则体魄-2）',
            effectText: '心气+6 · 结下一份温暖善缘',
            can: function () { return true; },
            run: function (S, ctx) {
              if (S.rice >= 1) ctx.delta({ rice: -1, mood: 6, family: 2 });
              else ctx.delta({ health: -2, mood: 6, family: 2 });
              if (!S.arcs) S.arcs = {};
              S.arcs.poorScholar = { status: 'fed', metAge: S.age, name: '许清风' };
              ctx.addChronicle('寒夜留粥济举子许清风', S.age + '岁留落魄举子许清风烤火吃粥，结下善缘。');
              return '一碗热腾腾的姜粥暖透了他的身子，临行他深深看了你家门牌一眼才踏入晨雾。';
            }
          },
          {
            label: '世道险恶恐是骗子，冷言催他快走免惹麻烦',
            costText: '无支出',
            effectText: '保住银米 · 或种下日后隐患',
            can: function () { return true; },
            run: function (S, ctx) {
              if (!S.arcs) S.arcs = {};
              S.arcs.poorScholar = { status: 'rejected', metAge: S.age, name: '许清风' };
              ctx.delta({ mood: -2 });
              return '那书生在雨里默立片刻，眼里闪过一丝冷意，咬着牙转身消失在夜色里。';
            }
          }
        ];
        if (S.traitId === 'chivalrous') {
          list.unshift({
            label: '当场替他喝退刻薄店小二，凑出盘缠并替他写荐信托运河船帮顺路载往京师！',
            traitBadge: '古道热肠',
            costText: '铜钱-180',
            effectText: '心气+12 · 家族+6 · 结下生死莫逆之恩！',
            can: function () { return hasCopper(S, 180); },
            why: '银钱不足180文',
            run: function (S, ctx) {
              ctx.spendCopper(180);
              if (!S.arcs) S.arcs = {};
              S.arcs.poorScholar = { status: 'helped', metAge: S.age, name: '许清风' };
              ctx.delta({ mood: 12, family: 6 });
              ctx.addChronicle('雨夜侠义护送许清风', S.age + '岁侠义相助落魄举子许清风并托船帮送行。');
              return '许清风感动得声音发颤：“世间多锦上添花，唯君雪中送炭！此恩许某刻骨铭心！”';
            }
          });
        }
        return list;
      }
    },
    {
      id: 'evt_arc_poor_scholar_2',
      tag: '十年回响',
      priority: 84,
      cond: function (S) {
        return Boolean(S.arcs && S.arcs.poorScholar && S.arcs.poorScholar.status !== 'resolved' && S.age >= (S.arcs.poorScholar.metAge || 20) + 12);
      },
      title: function (S) {
        var ps = (S.arcs && S.arcs.poorScholar) || { status: 'helped' };
        return ps.status === 'rejected'
          ? '新任江南巡按御史微服查访 · 竟是当年雨夜书生许清风！'
          : '钦差巡按御史亲临寒舍 · 竟是昔年落魄举子许清风！';
      },
      scene: function (S) {
        var st = (S.arcs && S.arcs.poorScholar && S.arcs.poorScholar.status) || 'helped';
        if (st === 'helped') {
          return '仪仗避开大街、一顶青布小轿停在你家门前！下轿的竟是当年寒雨里你解囊相助的许清风——他如今已金榜高升、出任巡按江南御史！他亲自提笔赠匾，并问你家眼下可有难处。';
        }
        if (st === 'fed') {
          return '一位气度轩昂的朝廷官爷微服登门，笑着拱手道：“可还记得十多年前雨夜那碗热粥？”当年落魄书生许清风如今已任江南按察副使，专程来还一饭之恩！';
        }
        return '新任江南巡按许清风严查地方赋税商账，公堂上抬头一看你的名册竟冷笑一声——他正是十多年前被你冷言轰出屋檐的落魄举子！虽未公报私仇，却把你家田契商账翻了个底朝天严加核查！';
      },
      choices: function (S) {
        var st = (S.arcs && S.arcs.poorScholar && S.arcs.poorScholar.status) || 'helped';
        if (st === 'helped' || st === 'fed') {
          return [
            {
              label: '谢过大人厚意，请赐一块「厚德载物」墨宝并收下厚谢礼金',
              costText: '无支出',
              effectText: st === 'helped' ? '白银+2两 · 家族+14 · 商誉+3 · 丁役优免特恩！' : '白银+1两 · 家族+10 · 商誉+2',
              can: function () { return true; },
              run: function (S, ctx) {
                var wasFull = st === 'helped';
                S.arcs.poorScholar.status = 'resolved';
                if (wasFull) {
                  S.taxExempt = true;
                  ctx.addReputation(3);
                  ctx.delta({ silver: 2, family: 14, mood: 16 });
                  ctx.addChronicle('巡按御史许清风报恩赐匾', S.age + '岁，昔年救济的寒士许清风官拜御史登门报恩，赐银二两并豁免差役！');
                  return '满镇百姓围在巷口惊叹不已！当年寒夜一念之善，竟换来半生门庭显赫！';
                }
                ctx.addReputation(2);
                ctx.delta({ silver: 1, family: 10, mood: 12 });
                ctx.addChronicle('故人许清风登门还一饭之恩', S.age + '岁，昔年雨夜留粥的许清风高升回乡厚礼致谢。');
                return '一饭之恩终得厚报，满堂宾客皆叹“积善之家必有余庆”！';
              }
            }
          ];
        }
        return [
          {
            label: '老实补缴查出的历年零星折耗银并诚恳致歉，免得节外生枝',
            costText: '铜钱-260（不足则清空零钱并损家族）',
            effectText: '平息核查风波 · 记下深刻一课',
            can: function () { return true; },
            run: function (S, ctx) {
              S.arcs.poorScholar.status = 'resolved';
              if (hasCopper(S, 260)) ctx.spendCopper(260);
              else ctx.delta({ family: -6 });
              ctx.delta({ mood: -8, family: -4 });
              ctx.addChronicle('遭御史许清风严查旧账', S.age + '岁因昔年雨夜冷待，被升任巡按的许清风严核家账补银。');
              return '许清风公事公办并未冤枉你，却让你真切体会到“莫欺少年穷、凡事留一线”的份量。';
            }
          }
        ];
      }
    },

    // --- 长链 2：前朝秘宝「太湖青玉印」（可跨越第 2 代引爆！！） ---
    {
      id: 'evt_arc_heirloom_1',
      tag: '传世奇物',
      priority: 11,
      cond: function (S) { return S.age >= 20 && S.age <= 48 && S.stage !== 'childhood' && S.stage !== 'choose_route' && !(S.arcs && S.arcs.heirloom) && DATA.hashStr(S.seed + '|arc_hl|' + S.generation) < 0.52; },
      title: function () { return '翻修老墙暗格 · 惊现前朝「太湖青玉印」'; },
      scene: function () {
        return '修补旧灶墙基时，砖缝里竟滚出一个油布严封的紫檀小匣——里面是一方温润剔透的前朝「太湖青玉私印」与半张残缺诗笺！古玩商若见了至少肯出二两银，可若私藏留待识货旧族寻上门，或许藏着更大机缘（甚至可传给下一代！）。';
      },
      choices: function () {
        return [
          {
            label: '秘而不宣仔细珍藏，静待有缘人或作为传家秘宝留给后代',
            costText: '无支出',
            effectText: '获得传家秘宝「太湖青玉印」· 心气+6（本代晚年或第 2 代引爆惊天奇遇！）',
            can: function () { return true; },
            run: function (S, ctx) {
              if (!S.arcs) S.arcs = {};
              S.arcs.heirloom = { status: 'kept', foundAge: S.age, item: '太湖青玉印' };
              ctx.delta({ mood: 6 });
              ctx.addChronicle('得前朝「太湖青玉印」', S.age + '岁修墙偶得油布封存的太湖青玉印，秘藏箱底。');
              return '你把青玉印重新用油布包好藏进箱底暗格，指尖抚过温润玉纹，总觉它背后的故事尚未落幕。';
            }
          },
          {
            label: '落袋为安！去苏州古玩铺换成二两实打实的雪花官银',
            costText: '无支出',
            effectText: '白银+2两 · 立刻改善家计',
            can: function () { return true; },
            run: function (S, ctx) {
              if (!S.arcs) S.arcs = {};
              S.arcs.heirloom = { status: 'sold', foundAge: S.age, item: '太湖青玉印' };
              ctx.delta({ silver: 2, mood: 5 });
              ctx.addChronicle('售出古玉印换银二两', S.age + '岁将偶得古玉印变现二两官银充实家底。');
              return '古玩掌柜眼里放光当场称足二两官银！虚无缥缈的奇遇哪比得上眼前真金白银踏实？';
            }
          }
        ];
      }
    },
    {
      id: 'evt_arc_heirloom_2',
      tag: '跨代秘辛',
      priority: 85,
      cond: function (S) {
        if (!S.arcs || !S.arcs.heirloom || S.arcs.heirloom.status !== 'kept') return false;
        if (S.stage === 'childhood' || S.stage === 'choose_route') return false;
        return S.arcs.heirloom.inherited ? (S.age >= 24) : (S.age >= (S.arcs.heirloom.foundAge || 25) + 18);
      },
      title: function (S) {
        var hl = (S.arcs && S.arcs.heirloom) || {};
        return hl.inherited
          ? '江南旧世家后人寻上门 · 先辈秘藏「太湖青玉印」真相揭晓！'
          : '江南名门遗老寻访「太湖青玉印」 · 百年秘辛浮出水面！';
      },
      scene: function (S) {
        var hl = (S.arcs && S.arcs.heirloom) || {};
        var intro = hl.inherited
          ? ('先辈「' + (hl.prevOwner || '上代') + '」传下的那方「太湖青玉印」终于等来了真正的主人！')
          : '当年你藏在箱底暗格的那方「太湖青玉印」，竟然等来了真正的寻印之人！';
        return intro + '一位白发江南旧世家后人拿着另外半张诗笺登门拜访——原来那方玉印正是前朝避祸时失散的宗族信物与义田凭据！老人动容愿以重金或良田酬谢归璧！';
      },
      choices: function () {
        return [
          {
            label: '完璧归赵并结下世交，受领四两重谢官银！',
            costText: '交还「太湖青玉印」',
            effectText: '白银+4两 · 家族+12 · 商誉+3 · 心气+15',
            can: function () { return true; },
            run: function (S, ctx) {
              S.arcs.heirloom.status = 'resolved';
              ctx.addReputation(3);
              ctx.delta({ silver: 4, family: 12, mood: 15 });
              ctx.addChronicle('青玉印完璧归赵获重谢', S.age + '岁归还百年信物「太湖青玉印」，获谢银四两并与旧世家结为世交！');
              return '老人捧印老泪纵横，当场奉上雪花官银四两并立帖结为世交！当年一念珍藏终成百年传奇！';
            }
          },
          {
            label: '不要现银，请对方将名下二亩太湖上等良田立红契相赠传家！',
            costText: '交还「太湖青玉印」',
            effectText: '田亩+2亩 · 家族+14 · 心气+15（世代恒产！）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.arcs.heirloom.status = 'resolved';
              ctx.addReputation(3);
              ctx.delta({ land: 2, family: 14, mood: 15 });
              if (S.land >= 5) S.flags.boughtOutLand = true;
              ctx.addChronicle('青玉印换得二亩传家良田', S.age + '岁以青玉印完璧归赵，获赠二亩太湖良田永传子孙！');
              return '二亩临河良田红契落到手心，世家后人盛赞你眼光长远、堪称江南佳话！';
            }
          }
        ];
      }
    },

    // --- 长链 3：恶霸刁商「赵虎」恩怨链（可跨第 2 代雪耻！！） ---
    {
      id: 'evt_arc_rival_1',
      tag: '强邻结怨',
      priority: 12,
      cond: function (S) { return S.age >= 20 && S.age <= 44 && S.stage !== 'childhood' && S.stage !== 'choose_route' && !(S.arcs && S.arcs.rival) && DATA.hashStr(S.seed + '|arc_rv|' + S.generation) < 0.55; },
      title: function () { return '恶霸「赵虎」倚仗衙役撑腰 · 强占水口敲诈银钱'; },
      scene: function (S) {
        var spot = (S.route === 'merchant' || S.route === 'venture') ? '运货小舟' : '灌溉水口';
        return '镇上有名的泼皮头子「赵虎」仗着姐夫在县衙当捕快，带着几个打手拦住你家的' + spot + '，皮笑肉不笑要收一百八十文“过路香火钱”，不交便要掀翻家伙！';
      },
      choices: function (S) {
        var list = [
          {
            label: '暗暗记下人证账据、暂不吃眼前亏，发誓留待日后连本带利讨回来！',
            costText: '铜钱-120（不足则体魄-3）',
            effectText: '埋下「手握实证」伏笔 · 心气-3（日后清算赵家必大胜！）',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 120)) ctx.spendCopper(120);
              else ctx.delta({ health: -3 });
              if (!S.arcs) S.arcs = {};
              S.arcs.rival = { status: 'evidence', metAge: S.age, name: '赵虎' };
              ctx.delta({ mood: -3 });
              ctx.addChronicle('遭恶霸赵虎勒索暗留实证', S.age + '岁遭恶霸赵虎刁难，暗留人证画押以待后图。');
              return '你冷眼记下了在场每个帮闲的姓名与画押，把这笔账狠狠刻进了心里！';
            }
          },
          {
            label: '血性上头抄起扁担硬刚到底，绝不叫恶人踩到头上！',
            costText: '体魄-8',
            effectText: '保住银钱 · 家族+5 · 商誉+2 · 与赵家结下死仇',
            can: function () { return true; },
            run: function (S, ctx) {
              if (!S.arcs) S.arcs = {};
              S.arcs.rival = { status: 'feud', metAge: S.age, name: '赵虎' };
              ctx.addReputation(2);
              ctx.delta({ health: -8, family: 5, mood: 6 });
              ctx.addChronicle('持棍硬刚恶霸赵虎', S.age + '岁不甘受辱与恶霸赵虎血拼，保住家产却结下梁子。');
              return '你拼着挨了两棍把赵虎打得鼻血长流狼狈而逃！他捂着脸撂下狠话：“咱们走着瞧！”';
            }
          }
        ];
        if (S.traitId === 'bold') {
          list.unshift({
            label: '当众夺过打手木棍反制赵虎，逼他在乡邻面前磕头写下永不犯境字据！',
            traitBadge: '胆大敢闯',
            costText: '体魄-4',
            effectText: '白银+1两（反讨赔罪银）· 商誉+3 · 家族+8 · 埋下宿敌伏笔',
            can: function () { return true; },
            run: function (S, ctx) {
              if (!S.arcs) S.arcs = {};
              S.arcs.rival = { status: 'evidence', metAge: S.age, name: '赵虎' };
              ctx.addReputation(3);
              ctx.delta({ silver: 1, family: 8, mood: 12, health: -4 });
              ctx.addChronicle('当众制服恶霸赵虎立字据', S.age + '岁胆气过人反制赵虎，逼其赔银一两并画押认错。');
              return '全镇百姓轰然叫好！赵虎灰溜溜扔下一两赔罪银逃窜，却也记恨在心。';
            }
          });
        }
        return list;
      }
    },
    {
      id: 'evt_arc_rival_2',
      tag: '恩怨清算',
      priority: 82,
      cond: function (S) {
        if (!S.arcs || !S.arcs.rival || S.arcs.rival.status === 'resolved') return false;
        if (S.stage === 'childhood' || S.stage === 'choose_route') return false;
        return S.arcs.rival.inherited ? (S.age >= 22) : (S.age >= (S.arcs.rival.metAge || 22) + 12);
      },
      title: function (S) {
        var rv = (S.arcs && S.arcs.rival) || {};
        return rv.inherited
          ? '先辈旧仇终清算 · 恶霸赵家靠山倒台遭全乡公审！'
          : '多行不义必自毙 · 宿敌赵虎靠山落马，旧账一朝清算！';
      },
      scene: function (S) {
        var rv = (S.arcs && S.arcs.rival) || {};
        var hasEv = rv.status === 'evidence';
        var pre = rv.inherited ? ('当年欺压过先辈「' + (rv.prevOwner || '上代') + '」的赵家恶霸，') : '当年横行乡里的宿敌赵虎，';
        return pre + '如今他那县衙捕快靠山因贪墨事发被革职拿办！官府张榜征集赵家历年强占民财的苦主——' + (hasEv ? '你箱底当年暗留的那份人证画押，此刻正是致命一击！' : '虽然当年未留书面凭据，你仍可上堂作证出一口恶气！');
      },
      choices: function (S) {
        var rv = (S.arcs && S.arcs.rival) || {};
        var hasEv = rv.status === 'evidence';
        return [
          {
            label: hasEv ? '呈上当年亲留的铁证画押，追回双倍赔银与夺回水口田！' : '亲自上公堂联合乡邻指证赵虎罪状，替全镇除一大害！',
            costText: '体魄-2',
            effectText: hasEv ? '白银+1两 · 田亩+1 · 家族+12 · 商誉+3（大快人心！）' : '铜钱+520 · 家族+10 · 商誉+2 · 心气+14',
            can: function () { return true; },
            run: function (S, ctx) {
              S.arcs.rival.status = 'resolved';
              if (hasEv) {
                ctx.addReputation(3);
                ctx.delta({ silver: 1, land: 1, family: 12, mood: 16, health: -2 });
                if (S.land >= 5) S.flags.boughtOutLand = true;
                ctx.addChronicle('呈证清算赵家追回田银', S.age + '岁凭当年实证将恶霸赵家绳之以法，判赔银一两与良田一亩！');
                return '惊堂木一拍，赵家抄没家产优先赔付苦主！你捧着一两赔银与一亩良田红契，半生郁气一扫而空！';
              }
              ctx.addReputation(2);
              ctx.delta({ copper: 520, family: 10, mood: 14, health: -2 });
              ctx.addChronicle('联合乡邻公堂指证赵虎', S.age + '岁上堂作证将恶霸赵虎绳之以法，十里拍手称快。');
              return '恶霸枷号游街，全镇放鞭炮庆贺，官府颁还你五百二十文补偿银，扬眉吐气！';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 七、大起大落黑天鹅、绝境考验、仕途断案与儿女命运分化（7 个高燃事件！）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_crisis_fire',
      tag: '飞来横祸',
      priority: 10,
      cond: function (S) { return S.age >= 24 && S.age <= 58 && S.stage !== 'childhood' && S.stage !== 'choose_route' && DATA.hashStr(S.seed + '|cr_fi|' + S.generation) < 0.45; },
      title: function () { return '冬夜走水 · 邻巷失火延烧半间柴房！'; },
      scene: function () {
        return '三更天干物燥，隔壁油坊失火借着北风瞬间烧着了你家柴房和半间谷仓！火舌冲天、浓烟滚滚，人命与银米箱笼只能先保一头！';
      },
      choices: function (S) {
        var list = [
          {
            label: '先呼喊家人与邻里逃命、再合力泼水保住正屋，宁弃仓米不伤人！',
            costText: '存米-2（有则扣）· 体魄-5',
            effectText: '全家平安 · 家族+8 · 乡邻感激搭手修屋',
            can: function () { return true; },
            run: function (S, ctx) {
              var loseRice = Math.min(2, S.rice || 0);
              ctx.delta({ rice: -loseRice, health: -5, family: 8, mood: -3 });
              ctx.addChronicle('冬夜失火先保人命', S.age + '岁寒夜火灾中冷静疏散老小，虽损余粮却合家平安。');
              return '柴房烧成了黑炭，好在一家老小毫发无损，次日乡邻们挑着竹木热心来替你搭起了新棚。';
            }
          },
          {
            label: '冒着浓烟冲进仓房抢出契纸箱笼与大半细软！',
            costText: '体魄-12',
            effectText: '保住银钱田契（险情：极伤体魄）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -12, mood: -4 });
              return '呛得咳出黑灰、手臂烫起水泡，好歹把最值钱的红契账本死死抱了出来！';
            }
          }
        ];
        if (S.traitId === 'steadfast') {
          list.unshift({
            label: '平日早备好了两口大太平水缸与湿棉被！镇定扑灭火头化险为夷',
            traitBadge: '沉稳持重',
            costText: '体魄-3',
            effectText: '零财物损失 · 家族+10 · 邻里称赞治家有方！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -3, family: 10, mood: 8 });
              ctx.addChronicle('早备水缸扑灭冬夜大火', S.age + '岁凭平日备下的太平水缸镇定救火，保住整条小巷！');
              return '亏得你平日沉稳早备下两口满水缸，三两桶泼上去便截断了火势，全巷老小连连拱手道谢！';
            }
          });
        }
        return list;
      }
    },
    {
      id: 'evt_crisis_lawsuit',
      tag: '无妄官司',
      priority: 10,
      cond: function (S) { return S.age >= 26 && S.age <= 56 && S.land >= 3 && S.stage !== 'childhood' && DATA.hashStr(S.seed + '|cr_la|' + S.generation) < 0.48; },
      title: function () { return '豪强勾结讼师伪造田契 · 状告你强占两亩水田！'; },
      scene: function () {
        return '一张县衙传票骤然拍在桌上！邻乡一个贪婪豪强买通刁钻讼师，拿出一张墨迹做旧的假田契告你强占祖业！若败诉不仅赔田损名，还得背上一笔沉重讼费。';
      },
      choices: function (S) {
        var list = [
          {
            label: '花三百文延请名讼师翻出县衙鱼鳞册原档，公堂对质赢到底！',
            costText: '铜钱-300 · 体魄-4',
            effectText: '82%大胜反获赔铜钱+520与声望 · 败则失一亩田',
            can: function () { return hasCopper(S, 300); },
            why: '讼费不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300);
              ctx.delta({ health: -4 });
              var winProb = 0.82 + (S.skills.literacy >= 6 ? 0.08 : 0) + (S.examTier >= 3 ? 0.10 : 0);
              if (ctx.rand() < winProb) {
                ctx.addReputation(2);
                ctx.delta({ copper: 520, family: 8, mood: 10 });
                ctx.addChronicle('公堂识破假契打赢官司', S.age + '岁调出鱼鳞原册当堂戳穿伪契，豪强反赔银五百二十文。');
                return '鱼鳞册原号一核对，假契当堂露馅！知县怒罚豪强赔你五百二十文，痛快淋漓！';
              }
              if (S.land > 1) ctx.delta({ land: -1, mood: -10, family: -6 });
              else ctx.delta({ debt: 1.5, mood: -10, family: -6 });
              return '对方竟买通了书吏抽换底册，官司落败丢了一亩水田，让你尝尽世道炎凉。';
            }
          },
          {
            label: '托族中老人与里长出面摆酒说和，贴点茶钱息讼保田',
            costText: '铜钱-160（不足则家族-5）',
            effectText: '稳妥保住田产 · 略受委屈',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 160)) ctx.spendCopper(160);
              else ctx.delta({ family: -5 });
              ctx.delta({ mood: -4 });
              return '几方老人反复撮合，破了点财总算把无妄官司压了下去，保住了命根子水田。';
            }
          }
        ];
        if (S.traitId === 'scholarly' || S.examTier >= 3 || S.ladyFame >= 2) {
          list.unshift({
            label: '亲写铿锵诉状当庭点破假契年号笔误，一文不花驳得讼师哑口无言！',
            traitBadge: S.traitId === 'scholarly' ? '清雅文心' : '饱学之士',
            costText: '体魄-2',
            effectText: '100%大胜！获赔铜钱+440 · 商誉+3 · 家族+8',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(3);
              ctx.delta({ copper: 440, family: 8, mood: 14, health: -2 });
              ctx.addChronicle('亲撰诉状当堂驳倒假契', S.age + '岁凭过人学识当堂点破伪契破绽，不费一文大胜。');
              return '你指着假契上写错的年号朗声驳斥，满堂衙役哗然！豪强灰头土脸当场赔银四百四十文！';
            }
          });
        }
        return list;
      }
    },
    {
      id: 'evt_crisis_plague_self',
      tag: '大病生死关',
      priority: 10,
      cond: function (S) { return S.age >= 32 && S.age <= 62 && S.stage !== 'childhood' && DATA.hashStr(S.seed + '|cr_pl|' + S.generation) < 0.45; },
      title: function () { return '积劳成疾 · 忽染江南湿热重瘟卧床不起！'; },
      scene: function () {
        return '连年奔波加上梅雨瘴气，你忽地寒热交作、咳血卧床，整个人瘦得脱了形！家人急得团团转：城里名医开出重方要三百二十文好药，若省钱硬扛怕是要大损阳寿甚至危及性命！';
      },
      choices: function (S) {
        return [
          {
            label: '命比银子金贵！倾资请苏州名医用好参药彻底拔除病根',
            costText: '铜钱-320',
            effectText: '体魄+4（彻底康复！）· 心气+4 · 保住阳寿',
            can: function () { return hasCopper(S, 320); },
            why: '银钱不足320文',
            run: function (S, ctx) {
              ctx.spendCopper(320);
              ctx.delta({ health: 4, mood: 4 });
              ctx.addChronicle('重疾延名医转危为安', S.age + '岁染江南重瘟，幸得名医悉心救治捡回一命。');
              return '十副名贵汤药灌下去，你从鬼门关硬生生走了回来，大病一场更懂珍惜光阴。';
            }
          },
          {
            label: '喝寻常苦草药硬熬赌命，把银钱留给家人保底',
            costText: '体魄-16（重伤元气，高危！）',
            effectText: '省下银钱 · 若挺过则心气坚韧',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -16, mood: -6 });
              return '在床上浑浑噩噩烧了半个多月，总算靠底子硬熬了过来，只是元气大伤、鬓角白了一片。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_windfall_treasure',
      tag: '天降奇遇',
      priority: 9,
      cond: function (S) { return S.age >= 22 && S.age <= 58 && S.stage !== 'childhood' && S.stage !== 'choose_route' && DATA.hashStr(S.seed + '|wf_tr|' + S.generation) < 0.30; },
      title: function () { return '太湖退潮惊现沉船漆匣 · 内藏宋版孤本与番银！'; },
      scene: function () {
        return '一场大风过后太湖浅滩退潮，你在芦苇荡边踢到一个沉甸甸的桐油密封黑漆匣——撬开一看，里面竟裹着几锭雪花番银与一卷保存完好的宋代名家山水真迹！四下无人，唯有芦花沙沙作响。';
      },
      choices: function () {
        return [
          {
            label: '悄然收归己有，分批去苏州裱画铺与钱庄变现改命！',
            costText: '无支出',
            effectText: '白银+3两 · 心气+10（难得一遇的江南横财！）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ silver: 3, mood: 10 });
              ctx.addChronicle('太湖浅滩奇得沉船秘匣', S.age + '岁退潮偶获沉船漆匣，得番银古画折银三两！');
              return '三锭沉甸甸的官银落入箱底，真是“人无横财不富”，这一步抵得上寻常人家数年苦熬！';
            }
          },
          {
            label: '查访漆匣印记归还当年遇难船商遗孤，拾金不昧！',
            costText: '无支出',
            effectText: '白银+1两（谢礼）· 家族+14 · 商誉+4 · 心气+15（十里传颂）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(4);
              ctx.delta({ silver: 1, family: 14, mood: 15 });
              ctx.addChronicle('拾金不昧归还沉船遗匣', S.age + '岁将太湖拾获重宝寻访归还遗孤，县令赠匾赞其高义。');
              return '遗孤跪地泣谢奉上一两谢银，知县听闻后特书「江南义士」匾额，你的清名传遍三县！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_scholar_exam_scandal',
      tag: '科场惊雷',
      priority: 15,
      cond: function (S) { return S.gender === '男' && S.examTier >= 3 && S.age >= 22 && S.age <= 58; },
      title: function () { return '江南科场爆发「关节舞弊」大案 · 牵连同榜士子！'; },
      scene: function () {
        return '轰动朝野的科场舞弊案骤发！主考房官受贿泄题被锦衣卫拿办，凡与涉案同乡吃过酒的生员举人全被传去覆试核查——稍有差池便要革去功名！';
      },
      choices: function () {
        return [
          {
            label: '坦荡赴堂接受当面覆试，挥毫再作一篇策论自证清白！',
            costText: '体魄-4',
            effectText: '高成算大获主审激赏：文才+2 · 家族+10 · 下次大考成算+10%！',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.examMomentum = Math.min(0.24, (S.examMomentum || 0) + 0.10);
              ctx.addReputation(3);
              ctx.delta({ family: 10, mood: 12, health: -4 });
              ctx.addChronicle('科场覆试挥毫自证清白', S.age + '岁遭舞弊大案波及，当堂覆试文章冠绝全厅，反得名声大振！');
              return '主审御史看完你一挥而就的覆试策论抚掌大赞：“真才实学，岂容宵小污蔑！”你不仅平安脱身，反倒名震江南士林！';
            }
          },
          {
            label: '托师门长辈联名出具保结清白书，稳妥避开公堂是非',
            costText: '铜钱-160（不足则家族-4）',
            effectText: '稳保功名无虞 · 心气略受惊吓',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 160)) ctx.spendCopper(160);
              else ctx.delta({ family: -4 });
              ctx.delta({ mood: -4 });
              return '几位致仕老翰林联名作保，有惊无险保住了来之不易的功名，夜里想起仍一身冷汗。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_official_case_judge',
      tag: '知县断案',
      priority: 22,
      cond: function (S) { return S.gender === '男' && S.examTier >= 6 && S.stage !== 'childhood'; },
      title: function () { return '公堂审理江南豪门遗产奇案 · 豪绅暗送重金贿银！'; },
      scene: function () {
        return '你以进士出任江南地方官，堂下正审一桩轰动全府的孤女争产案：恶霸族叔勾结豪绅侵吞孤女十亩良田，昨夜派人悄悄往你后院送来四两雪花官银，只求你判个“双方和解”。';
      },
      choices: function () {
        return [
          {
            label: '当堂亮出贿银斥退豪绅，铁面判归孤女全部祖产！',
            costText: '体魄-3',
            effectText: '家族+16 · 商誉+4 · 心气+18 · 获「江南青天」万民伞！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(4);
              ctx.delta({ family: 16, mood: 18, health: -3 });
              ctx.addChronicle('铁面断案获万民青天伞', S.age + '岁公堂拒贿替孤女夺回祖产，百姓齐呼青天！');
              return '满堂百姓跪地欢呼，数千人联名送来万民伞！这才是十年寒窗读圣贤书的真正意义！';
            }
          },
          {
            label: '暗收四两谢银判个“折中分田”，不得罪地方大族',
            costText: '心气-10 · 家族-4',
            effectText: '白银+4两（灰色厚利）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ silver: 4, mood: -10, family: -4 });
              ctx.addChronicle('公堂折中判案收厚银', S.age + '岁断案时顾忌豪绅势力折中了结，暗得四两白银。');
              return '四两官银冰凉沉手，退堂后看着案头“明镜高悬”匾额，你久久未能安眠。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_destiny_branch',
      tag: '儿女造化',
      priority: 15,
      cond: function (S) { return Boolean(findChildInAgeRange(S, 19, 34, true, false)); },
      title: function (S) {
        var c = findChildInAgeRange(S, 19, 34, true, false) || (S.children && S.children[0]) || { name: '孩儿', sex: '男', personalityId: 'diligent', personalityName: '勤谨务实' };
        if (c.personalityId === 'wayward') return '孽障闯祸！' + c.name + '在市镇赌坊欠下重债被人押上门！';
        if (c.personalityId === 'bright') return '喜报临门！' + c.name + '文采斐然扬名乡里！';
        if (c.personalityId === 'rebellious') return c.name + '远闯南北商港 · 携奇货厚银归乡报喜！';
        return c.name + '自立门户渐成气候 · 捧厚礼回乡孝敬！';
      },
      scene: function (S) {
        var c = findChildInAgeRange(S, 19, 34, true, false) || (S.children && S.children[0]) || { name: '孩儿', sex: '男', personalityId: 'diligent', personalityName: '勤谨务实' };
        if (c.personalityId === 'wayward') {
          return '天性散漫贪玩的' + c.name + '瞒着家里钻进运河赌坊，一夜间竟欠下二百六十文赌债！赌坊打手拎着借据押人上门，' + c.name + '吓得扑通跪地求你救命。';
        }
        if (c.personalityId === 'bright') {
          return '天性聪慧好学的' + c.name + '果然没辜负你的栽培，一篇诗文在府城书肆赢得满堂喝彩，得主顾重赏并托人给家里捎回银钱与美名！';
        }
        if (c.personalityId === 'rebellious') {
          return '当年叛逆爱闯的' + c.name + '真在外面闯出了一番名堂！带着南北商客的厚礼风风火火回到老屋，拍着胸脯要替家里添置家当！';
        }
        return '性情' + (c.personalityName || '勤谨') + '的' + c.name + '早已能独当一面，趁秋凉挑着两筐时鲜和沉甸甸的银钱回乡孝敬你。';
      },
      choices: function (S) {
        var c = findChildInAgeRange(S, 19, 34, true, false) || (S.children && S.children[0]) || { name: '孩儿', sex: '男', personalityId: 'diligent', personalityName: '勤谨务实' };
        if (c.personalityId === 'wayward') {
          return [
            {
              label: '替其还清二百六十文赌债并请家法严惩，逼其从此洗心革面！',
              costText: '铜钱-260',
              effectText: c.name + '改过转为「勤谨务实」· 家族+2',
              can: function () { return hasCopper(S, 260); },
              why: '银钱不足260文',
              run: function (S, ctx) {
                ctx.spendCopper(260);
                c.personalityId = 'diligent';
                c.personalityName = '勤谨务实';
                ctx.delta({ family: 2, mood: -4 });
                ctx.addChronicle('严管' + c.name + '戒赌改过', S.age + '岁替' + c.name + '偿债并施家法严管，使其痛改前非。');
                return '一顿家法打得' + c.name + '痛哭流涕，从此彻底斩断赌瘾、踏踏实实跟着家里干活。';
              }
            },
            {
              label: '狠心不替其擦屁股，令其自己去做苦工还债长记性！',
              costText: '家族-4 · 心气-6',
              effectText: '保住家里银钱 · 让其自尝苦果',
              can: function () { return true; },
              run: function (S, ctx) {
                ctx.delta({ family: -4, mood: -6 });
                var kinWord = (S.gender === '女' ? '母' : '父') + (c.sex === '女' ? '女' : '子');
                return '你铁着心没出一文钱，' + c.name + '灰头土脸去码头扛了半年大包还清赌债，' + kinWord + '间却多了道裂痕。';
              }
            }
          ];
        }
        return [
          {
            label: '欣慰接过孩子心意，设一桌热酒家宴夸赞其出息！',
            costText: '无支出',
            effectText: '白银+1两 · 家族+10 · 心气+14 · 惠及下代底子',
            can: function () { return true; },
            run: function (S, ctx) {
              S.heirPrep.family = Math.min(10, (S.heirPrep.family || 0) + 2);
              ctx.delta({ silver: 1, family: 10, mood: 14 });
              ctx.addChronicle('后辈' + c.name + '成材孝亲', S.age + '岁，' + c.name + '学成业立携厚银归乡孝敬，满门生辉！');
              return '看着当年怀里嗷嗷待哺的娃娃如今长成顶天立地的栋梁，半生辛苦尽数化作眉间笑意！';
            }
          }
        ];
      }
    }
  ];

  // 合并历史洪流与传奇巅峰事件包（共 102 段事件！）
  var HIST = (typeof module !== 'undefined' && module.exports)
    ? require('./history-events.js')
    : root.MING_V1_HISTORY_EVENTS;
  if (HIST && HIST.HISTORY_EVENTS && HIST.HISTORY_EVENTS.length) {
    EVENTS = EVENTS.concat(HIST.HISTORY_EVENTS);
  }

  // v4.0 四季呼吸感 + 反轨道闹钟事件抽签器：
  // 1) 紧迫刚需与历史洪流节点（>=80：临盆、治丧、悼亡、历史大事件、因果长链反转、传奇登顶）立刻触发，绝不漏过！
  // 2) 幼年阶段每节点必遇 1 段成长际遇；成年四季阶段常规日常事件按约 44% 季概率自然出现（让四季有松弛呼吸感，同时一世经历 35–55 段丰富事件！）
  function pickEvent(S) {
    var seen = S.seenEvents || [];
    var eligible = EVENTS.filter(function (ev) {
      return seen.indexOf(ev.id) < 0 && ev.cond(S);
    });
    if (!eligible.length) return null;
    eligible.sort(function (a, b) {
      var pa = a.priority || 0;
      var pb = b.priority || 0;
      if (pb !== pa) return pb - pa;
      return DATA.hashStr(S.seed + '|ord|' + a.id) - DATA.hashStr(S.seed + '|ord|' + b.id);
    });
    if ((eligible[0].priority || 0) >= 80) return eligible[0];
    if (S.stage !== 'childhood') {
      var seasonRoll = DATA.hashStr(S.seed + '|evfreq|' + S.generation + '|' + S.adYear + '|' + (S.seasonIdx || 0) + '|' + seen.length);
      var threshold = S.stage === 'youth' ? 0.56 : 0.44;
      if (seasonRoll > threshold) return null;
    }
    var poolSize = Math.min(8, eligible.length);
    var pool = eligible.slice(0, poolSize);
    var idx = Math.floor(DATA.hashStr(S.seed + '|ev4|' + S.generation + '|' + S.age + '|' + (S.seasonIdx || 0) + '|' + seen.length) * pool.length);
    return pool[idx] || pool[0];
  }

  var api = {
    EVENTS: EVENTS,
    pickEvent: pickEvent
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_EVENTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
