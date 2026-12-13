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

  function hasCopper(S, n) {
    return (S.copper || 0) + (S.silver || 0) * 1000 >= n;
  }

  // 所有事件必须遵守：
  // 1. 严格状态门控（未婚 0 妻室泄漏，无子 0 育儿泄漏，已故长辈 0 病重穿帮，已过考级 0 倒退文案）
  // 2. 每个选项都通过引擎统一记账接口 ctx.delta / ctx.addChronicle / ctx.birthChild / ctx.updateAffection 变动
  var EVENTS = [
    // ═══════════════════════════════════════════════════════
    // 一、幼年成长事件（1–15岁）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_child_village_school',
      tag: '幼年际遇',
      priority: 5,
      cond: function (S) { return S.stage === 'childhood' && S.age >= 6 && S.age <= 11; },
      title: function (S) { return S.gender === '女' ? '族中老儒开闺塾·旁听识字' : '宗族义塾开馆·老秀才招蒙童'; },
      scene: function (S) {
        return S.gender === '女'
          ? '邻巷教蒙童的陈老先生宅院外，常飘出朗朗读书声。你隔着花窗默背了半本《千字文》，老先生的女儿看出你悟性极高，悄声问你愿不愿拿几十文束脩进闺塾一起听讲。'
          : '祠堂偏厅今年重开宗族义塾，老秀才收族中子弟极宽厚。母亲在灯下把纺布攒下的铜钱数了又数，问你愿不愿把这口现钱押在识字开蒙上。';
      },
      choices: function (S) {
        return [
          {
            label: '交一笔薄束脩，正经入塾开蒙认字',
            costText: '铜钱-160',
            effectText: '识字+2 · 心气+5 · 家传文脉起势',
            can: function () { return hasCopper(S, 160); },
            why: '银钱不足160文',
            run: function (S, ctx) {
              ctx.spendCopper(160, '幼年入塾束脩');
              S.skills.literacy = Math.min(10, S.skills.literacy + 2);
              ctx.delta({ mood: 5, family: 2 });
              ctx.addChronicle('幼年入塾开蒙', S.age + '岁凑出束脩入塾认字，第一次摸到《三百千》与笔墨。');
              return '先生教得极细，你一笔一划描红，心里第一次生出走出村口看看天地的念头。';
            }
          },
          {
            label: '省下束脩，白天帮家、夜里向兄长/乡邻借旧历书自认',
            costText: '体魄-3',
            effectText: '识字+1 · 农事/家务+1 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(10, S.skills.literacy + 1);
              S.skills.chore = Math.min(10, S.skills.chore + 1);
              ctx.delta({ health: -3, family: 3 });
              return '虽没进成学堂，你在灶火边照着旧历书与契纸硬认下了百十个常用字，父母夸你懂事。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_craft_master',
      tag: '市井奇缘',
      priority: 4,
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
              ctx.spendCopper(60, '拜师薄礼');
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
              return '你留在屋里替父母搭把手，把自家的地和灶火守得安安稳稳。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_child_peer_xiaoyi',
      tag: '少年故人',
      priority: 6,
      cond: function (S) { return S.stage === 'childhood' && S.age >= 10 && S.age <= 15; },
      title: function () { return '河埠头结识同龄人 · 王小乙'; },
      scene: function () {
        return '同里同甲的王小乙与你同岁，生得瘦削却机灵。夏夜里两人坐在运河石桥上吹风，他指着南来北往的米船与丝船问你：“等过了十六，你是打算守着这几亩水田，还是去外面闯一闯？”';
      },
      choices: function () {
        return [
          {
            label: '与他击掌约定：各自挣出一番光景，莫忘今日桥头话',
            costText: '无支出',
            effectText: '心气+6 · 王小乙情谊+15（日后中年晚年自有重逢回响）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ mood: 6 });
              S.cast.peer.trust = Math.min(100, (S.cast.peer.trust || 55) + 15);
              ctx.addChronicle('桥头订交王小乙', S.age + '岁与同里同龄人王小乙石桥夜话，各自立下志向。');
              return '晚风吹过稻穗，两个少年笑声落在运河水里，往后数十年浮沉里他都会是你的一面镜子。';
            }
          },
          {
            label: '把兜里攒的几文糖钱分他一半，劝他行路留三分稳妥',
            costText: '铜钱-20',
            effectText: '家族+2 · 王小乙情谊+22',
            can: function (S) { return hasCopper(S, 20); },
            why: '铜钱不足20文',
            run: function (S, ctx) {
              ctx.spendCopper(20, '与王小乙买糖瓜');
              ctx.delta({ family: 2, mood: 4 });
              S.cast.peer.trust = Math.min(100, (S.cast.peer.trust || 55) + 22);
              ctx.addChronicle('分糖订交王小乙', S.age + '岁在运河桥头与王小乙分食糖瓜，结为莫逆。');
              return '小乙把这半分人情记了半辈子，拍着胸脯说将来谁难了互相搭把手。';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 二、路线专属核心剧情（科举 / 才女 / 农耕 / 匠艺 / 徽商 / 创业 / 修道 / 抗倭）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_exam_clerk',
      tag: '科场暗流',
      priority: 6,
      cond: function (S) {
        return S.gender === '男' && S.route === 'scholar' && S.stage !== 'childhood' && S.examTier < 3;
      },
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
              S.examMomentum = (S.examMomentum || 0) + 0.06;
              ctx.delta({ family: 4, mood: 6 });
              ctx.addChronicle('科场守正拒贿', tier.nextExam + '前拒不同窗通关节，刘塾师连夜为之点批文章。');
              return '刘塾师闻知后连夜多替你批改了三篇制艺，直夸你脊梁骨立得住。';
            }
          },
          {
            label: '咬牙凑二百文随众打点，免得手续被人卡死',
            costText: '铜钱-200',
            effectText: '下次考试成算+10% · 心气-3 · 家族-2',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200, '打点' + tier.clerk + '书吏');
              S.examMomentum = (S.examMomentum || 0) + 0.10;
              ctx.delta({ mood: -3, family: -2 });
              return '银钱递进去后，衙门办保结果然痛快了许多，只是夜里想起父母血汗钱心里沉甸甸的。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_lady_poetry_circle',
      tag: '晚明风雅',
      priority: 6,
      cond: function (S) { return S.gender === '女' && (S.route === 'literati_lady' || S.skills.literacy >= 4) && S.age >= 17 && S.age <= 45; },
      title: function () { return '姑苏女子诗社邀约 · 唱和刊稿'; },
      scene: function () {
        return '苏州府城几位名门才女在虎丘水阁办起蕉园诗社，读过你抄传出去的一首江南采菱词，特遣丫鬟送来洒金笺邀你赴会，并提议合资把诸位闺秀诗作付梓刊刻。';
      },
      choices: function (S) {
        return [
          {
            label: '凑二百文入股刊刻《江南闺秀合集》',
            costText: '铜钱-200',
            effectText: '文才+2 · 闺阁名望大涨 · 书肆分红铜钱+360',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200, '合资刊刻闺秀诗集');
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.ladyFame = Math.min(4, (S.ladyFame || 0) + 1);
              ctx.delta({ copper: 360, family: 5, mood: 10 });
              ctx.addChronicle('虎丘诗社刊稿传名', S.age + '岁赴姑苏女子诗社合刻诗集，一纸风行江南书坊。');
              return '诗集在阊门书肆一印再印，不仅收回刊资还赚得丰厚润笔，你的名字头一回传遍吴中。';
            }
          },
          {
            label: '携清茶赴会即席赋诗，不贸然垫银刻书',
            costText: '无支出（宽裕备40文茶点）',
            effectText: '文才+1 · 心气+8 · 结交闺阁知音',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 40)) ctx.spendCopper(40, '诗社茶点往来');
              S.skills.literacy = Math.min(12, S.skills.literacy + 1);
              ctx.delta({ mood: 8, family: 3 });
              return '水阁清风里，一首咏荷七绝赢得满座击节赞叹，此后常有书坊来请你批点闺阁诗卷。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_venture_longqing_sea',
      tag: '时代大潮',
      priority: 6,
      cond: function (S) { return (S.route === 'venture' || S.ventureScale >= 1) && S.age >= 18; },
      title: function () { return '隆庆开关 · 福建月港海商来镇收大宗丝布'; },
      scene: function () {
        return '朝廷准开漳州月港海禁，南洋与吕宋白银源源涌入江南！两位福建海商找上门来，开出高出市价三成的价码包收你工坊的湖丝标布，但须提前垫本赶工。';
      },
      choices: function (S) {
        return [
          {
            label: '押二两现银全力赶工接下海贸大单',
            costText: '白银-2',
            effectText: '大概率净赚白银+5（风险：遇海警则仅收回本银）· 商誉+2',
            can: function () { return (S.silver || 0) >= 2; },
            why: '白银不足2两',
            run: function (S, ctx) {
              ctx.delta({ silver: -2, health: -4 });
              var ok = ctx.rand() < (S.climate.id === 'wokou' ? 0.52 : 0.80);
              S.reputation = (S.reputation || 0) + 2;
              if (ok) {
                ctx.delta({ silver: 5, family: 5, mood: 8 });
                ctx.addChronicle('月港海贸大获厚银', S.age + '岁接下月港海商丝布大单，一举赚得番银五两。');
                return '货船顺风抵吕宋，海商守信结回雪花官银五两，你在镇上商界声名鹊起！';
              }
              ctx.delta({ silver: 2, mood: -2 });
              return '海上风浪大阻延船期，好在货色过硬最终收回二两本银，积累了宝贵海商门路。';
            }
          },
          {
            label: '只接一笔五百文小单现钱现货，稳字当头',
            costText: '铜钱-500',
            effectText: '稳赚铜钱+860 · 商誉+1',
            can: function () { return hasCopper(S, 500); },
            why: '银钱不足500文',
            run: function (S, ctx) {
              ctx.spendCopper(500, '赶工海商现货小单');
              ctx.delta({ copper: 860, mood: 4 });
              S.reputation = (S.reputation || 0) + 1;
              return '一手交货一手结钱，稳稳净挣三百六十文，毫发无损。';
            }
          },
          {
            label: '手头本银尚薄，仅居间牵线代介绍织户挣笔茶水佣',
            costText: '无支出',
            effectText: '铜钱+120 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              S.reputation = (S.reputation || 0) + 1;
              ctx.delta({ copper: 120, mood: 2 });
              return '虽无大本吃下整单，替海商牵线验货也挣回一百二十文佣钱与人脉。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_daoist_jiajing_edict',
      tag: '方外奇遇',
      priority: 6,
      cond: function (S) { return S.route === 'daoist' && S.daoLevel >= 3 && !S.daoTitle; },
      title: function () { return '礼部采访江南高道 · 荐表进京祈福'; },
      scene: function () {
        return '朝廷崇尚道教斋醮，苏州知府闻知你深谙符箓医理、清誉远播，遣吏来问：愿不愿整理养生丹方与祈雨科仪随表呈递京师，搏一回御赐真人/元君名号？';
      },
      choices: function (S) {
        return [
          {
            label: '献上仁心养生医方（不献虎狼丹药），坦荡应诏',
            costText: '铜钱-300 · 体魄-4',
            effectText: '高成算敕封「清微真人/元君」（赐银+6两 + 丁役优免！）',
            can: function () { return hasCopper(S, 300); },
            why: '盘缠不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300, '进表京师盘缠');
              ctx.delta({ health: -4 });
              var pass = ctx.rand() < Math.min(0.88, 0.48 + S.daoLevel * 0.06);
              if (pass) {
                S.daoTitle = S.gender === '女' ? '敕封清微元君' : '敕封清微真人';
                S.taxExempt = true;
                ctx.delta({ silver: 6, family: 12, mood: 14 });
                ctx.addChronicle(S.daoTitle, S.age + '岁以仁心养生方应诏获封「' + S.daoTitle + '」，赐银六两并免本户差徭。');
                return '御批嘉许“不尚奇诡、独存仁心”！钦赐度牒与白银六两，从此享丁役优免，香火鼎盛！';
              }
              S.daoLevel += 1;
              ctx.delta({ copper: 420, mood: 3 });
              return '虽未获敕封，礼部仍赏赐道资四百二十文，归山后你的道行与清名更上一层。';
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
              ctx.addChronicle('谢诏守静青山', S.age + '岁婉拒京师荐举，安守太湖青山采药济民。');
              return '知府赞你真有方外高人之风。你关上山门煮一壶松针茶，神清气爽，寿数更绵长。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_military_qi_jiguang',
      tag: '东南烽烟',
      priority: 6,
      cond: function (S) { return (S.route === 'military' || S.militaryMerit >= 2) && S.age >= 17 && S.age <= 52; },
      title: function () { return '倭寇犯太仓沿海 · 驰援鸳鸯阵夜袭'; },
      scene: function () {
        return '三百余真倭乘潮登陆太仓海塘，焚掠市镇！营中号角骤响，参将点名募敢死先锋持狼筅藤牌绕后截断倭船退路——凶险万分，却是一战成名的良机。';
      },
      choices: function () {
        return [
          {
            label: '请缨担任鸳鸯阵前锋，破阵焚敌船',
            costText: '体魄-10',
            effectText: '军功+4 · 军饷赏银+3两 · 极易晋升军阶！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -10 });
              var win = ctx.rand() < Math.min(0.90, 0.55 + (S.skills.martial || 0) * 0.05);
              if (win) {
                S.militaryMerit = (S.militaryMerit || 0) + 4;
                ctx.delta({ silver: 3, family: 10, mood: 12 });
                ctx.syncMilitaryRank();
                ctx.addChronicle('太仓夜袭破倭大捷', S.age + '岁率鸳鸯阵前锋截焚倭船，获赏银三两、记大功。');
                return '狼筅长枪步步紧逼，倭寇溃逃入海！主将亲斟庆功酒，颁赏银三两并替你上报大功！';
              }
              S.militaryMerit = (S.militaryMerit || 0) + 2;
              ctx.delta({ copper: 400, health: -6, mood: 2 });
              ctx.syncMilitaryRank();
              return '激战中左肩中了一记刀伤，好在拼死守住了海塘缺口，得伤药抚恤四百文与军功。';
            }
          },
          {
            label: '稳守后营护送乡民撤离，兼保粮草无失',
            costText: '体魄-4',
            effectText: '军功+2 · 铜钱+320 · 家族+6（百姓感念）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.militaryMerit = (S.militaryMerit || 0) + 2;
              ctx.delta({ copper: 320, health: -4, family: 6, mood: 6 });
              ctx.syncMilitaryRank();
              return '你护着两百余名老幼安全退进城垣，乡里人人念你的好。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_merchant_credit_crisis',
      tag: '商道人心',
      priority: 5,
      cond: function (S) { return S.route === 'merchant' && S.age >= 18; },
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
              ctx.spendCopper(500, '赊货济助老主顾');
              S.reputation = (S.reputation || 0) + 3;
              if (ctx.rand() < 0.75) {
                ctx.delta({ silver: 1, family: 4, mood: 6 });
                ctx.addChronicle('仗义赊货获厚报', S.age + '岁助老主顾度荒，对方信守承诺回馈雪花银一两。');
                return '老主顾翻身后第一件事便是登门奉还一两整银，此后运河行商处处替你引荐大客。';
              }
              ctx.delta({ mood: -4 });
              return '对方运道太差终究没能翻身，只抵回几捆粗茶，你在商海上记下了血淋淋一课。';
            }
          },
          {
            label: '按行规婉拒赊货，送杯热茶留三分体面',
            costText: '无支出（宽裕赠50文路费）',
            effectText: '保住本钱 · 商誉+1 · 稳健守成',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 50)) ctx.spendCopper(50, '赠老主顾路费');
              S.reputation = (S.reputation || 0) + 1;
              return '虽没做成这笔险买卖，对方也明白“柜上无现不发货”的规矩，彼此留足体面。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_craft_grand_order',
      tag: '匠心口碑',
      priority: 5,
      cond: function (S) { return S.route === 'craft' && S.age >= 18; },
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
            effectText: '铜钱+680 · 手艺+2 · 家族+5 · 名声大噪',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 680, health: -7, family: 5, mood: 8 });
              S.skills.craft = Math.min(12, S.skills.craft + 2);
              ctx.addChronicle('承造名作蜚声乡里', S.age + '岁倾心承造大户名作，手艺口碑一时无两。');
              return '交付那日满堂喝彩！沉甸甸的六百八十文工银落袋，你的名号从此立住了。';
            }
          },
          {
            label: '邀同门师兄妹合伙分担，稳妥挣一份清闲钱',
            costText: '体魄-2',
            effectText: '铜钱+360 · 手艺+1 · 家族+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ copper: 360, health: -2, family: 3, mood: 4 });
              S.skills.craft = Math.min(12, S.skills.craft + 1);
              return '有钱大家一起挣，既没熬坏眼睛身子，又在同行里落了个厚道名声。';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 三、恋爱、新婚、夫妻情感与延迟生育（核心情感骨架！）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_newlywed_childbirth',
      tag: '瓜瓞绵绵',
      priority: 100, // 婚后满1年以上优先触发，彻底告别“结婚当天秒生娃”！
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
        return S.gender === '女'
          ? '新婚一载有喜 · 十月怀胎临盆在即'
          : ('新婚有喜 · ' + spName(S) + '怀胎十月将临盆');
      },
      scene: function (S) {
        return S.gender === '女'
          ? '成婚相伴已有时日，家中终于传来喜信——你十月怀胎临盆在即。' + spName(S) + '在院里忙前忙后烧热水、熬红糖姜汤，产房里新缝的百家衣襁褓已叠得齐齐整整。'
          : '婚后夫妻磨合渐入佳境，家中终于迎来喜信——' + spName(S) + '怀胎十月今日临盆！屋里热水布巾早已备齐，你在产房外踱来踱去，心都提到了嗓子眼。';
      },
      choices: function (S) {
        return [
          {
            label: '请镇上最好的陈老稳婆，满月办红蛋酒请亲邻贺喜',
            costText: '铜钱-200',
            effectText: '夫妻情分+12 · 家族+6 · 母子平安育成把握最高',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200, '请老稳婆与办满月红蛋酒');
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
              ctx.spendCopper(80, '请产婆与买月子补品');
              ctx.updateAffection(10);
              ctx.delta({ family: 3, health: 2, mood: 8 });
              return ctx.resolveBirth('warm');
            }
          },
          {
            label: '家计紧巴，靠母亲与邻婶守夜照拂接生',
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
      priority: 12,
      cond: function (S) {
        return Boolean(
          S.spouse && S.spouse.alive
          && !S.pendingBirth
          && S.children.length === 1
          && S.age <= 39
          && (S.spouse.affection || 60) >= 72
          && S.age >= (S.children[0].bornAge || 20) + 3
        );
      },
      title: function (S) { return '夫妻恩爱 · 家中再传弄璋/弄瓦喜信'; },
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
              ctx.spendCopper(120, '二胎备产与月子');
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
              ctx.spendCopper(70, '上元灯市同游');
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
            costText: '夫妻情分-5',
            effectText: '铜钱+140 · 心气-3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.updateAffection(-5);
              ctx.delta({ copper: 140, mood: -3 });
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
              ctx.spendCopper(40, '买阳春面赔礼');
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
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive && !S.flags.newLoom); },
      title: function (S) { return '冬夜商议添置松江新织机'; },
      scene: function (S) {
        return '江南土布正俏，' + spName(S) + '摸着家里吱呀卡线的旧织机同你商量：若肯花二百六十文请木匠打一台新织机，往后年年多织几匹好布，家里现钱能宽裕一大截。';
      },
      choices: function (S) {
        return [
          {
            label: '拿出二百六十文请木匠打一台新织机',
            costText: '铜钱-260',
            effectText: '此后每年家计永久增收+150文 · 夫妻情分+8 · 家族+4',
            can: function () { return hasCopper(S, 260); },
            why: '银钱不足260文',
            run: function (S, ctx) {
              ctx.spendCopper(260, '添置松江新织机');
              S.flags.newLoom = true;
              ctx.updateAffection(8);
              ctx.delta({ family: 4, mood: 6 });
              ctx.addChronicle('添置新织机兴家', S.age + '岁与' + spName(S) + '合议打制新织机，机杼声里家业渐兴。');
              return '新织机梭子轻快如飞，' + spName(S) + '欢喜得直夸你有远见！';
            }
          },
          {
            label: '自己动手修补旧织机凑合用，现钱留着防灾荒',
            costText: '无支出（体魄-2）',
            effectText: '保住现钱 · 夫妻情分+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -2 });
              ctx.updateAffection(3);
              return '你亲手把卡线的梭子和旧木轴重新刨平修妥，' + spName(S) + '也体谅你未雨绸缪的心思。';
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
            effectText: spName(S) + '彻底痊愈 · 夫妻情分+14 · 家族+5',
            can: function () { return hasCopper(S, 220); },
            why: '银钱不足220文',
            run: function (S, ctx) {
              ctx.spendCopper(220, '延医诊治' + spTitle(S));
              ctx.updateAffection(14);
              ctx.delta({ health: -2, family: 5, mood: 6 });
              return '三副温补汤药下去烧退咳止，' + spName(S) + '拉着你的手红着眼说：“这辈子跟对人了。”';
            }
          },
          {
            label: '去村口赊/抓两包寻常姜草药，自己守夜多照看几日',
            costText: '无支出（宽裕付50文）· 体魄-4',
            effectText: '勉强熬过 · 夫妻情分+5',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 50)) ctx.spendCopper(50, '买草药照料' + spTitle(S));
              ctx.updateAffection(5);
              ctx.delta({ health: -4 });
              return '熬了半月才渐渐缓过来，虽省下银钱，看着' + spName(S) + '瘦了一圈心里颇不是滋味。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_spouse_inlaws',
      tag: '姻亲急难',
      priority: 5,
      cond: function (S) { return Boolean(S.spouse && S.spouse.alive); },
      title: function (S) { return inlawHome(S) + '遭旱绝收 · ' + inlawKin(S) + '登门借急'; },
      scene: function (S) {
        return '秋收刚过，' + spName(S) + '的弟弟满脚泥泞找上门，说' + inlawHome(S) + '高田绝收连过冬口粮都断了，红着脸求借三百文或一石米。' + spName(S) + '站在灶门后没说话，眉头紧锁。';
      },
      choices: function (S) {
        return [
          {
            label: '慷慨匀出三百文（或一石存米）周济' + inlawHome(S),
            costText: '铜钱-300（或存米-1）',
            effectText: '夫妻情分+10 · 家族+7 · 姻亲深厚情义',
            can: function () { return hasCopper(S, 300) || (S.rice || 0) >= 1; },
            why: '银钱与存米皆不足',
            run: function (S, ctx) {
              if (hasCopper(S, 300)) ctx.spendCopper(300, '周济' + inlawHome(S));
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
              ctx.spendCopper(80, '量力贴补' + inlawHome(S));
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

    // ═══════════════════════════════════════════════════════
    // 四、儿女成长与跨代传承塑造（严格门控：仅育有子女且达对应年龄触发！）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_parent_education',
      tag: '儿女启蒙',
      priority: 30,
      cond: function (S) {
        if (!S.children.length) return false;
        var c = S.children[0];
        if (c.adopted) return false;
        var cAge = S.age - (c.bornAge || S.age);
        return cAge >= 6 && cAge <= 13;
      },
      title: function (S) { return S.children[0].name + '到了开蒙年纪 · 教什么安身立命？'; },
      scene: function (S) {
        var c = S.children[0];
        return '转眼' + c.name + '（' + c.sex + '）已长到七八岁，一双眼睛机灵透亮。你在灯下想起自己一路走来的甜酸——这一代打算先给后辈打下哪一块底子？（将真实遗传给第 2 代起手！）';
      },
      choices: function (S) {
        var c = S.children[0];
        return [
          {
            label: '咬牙交束脩送去启蒙读书，传下书香文脉',
            costText: '铜钱-240',
            effectText: '家族+5 · ' + c.name + '志向「耕读」· 下代开局识字+2！',
            can: function () { return hasCopper(S, 240); },
            why: '银钱不足240文',
            run: function (S, ctx) {
              ctx.spendCopper(240, '送' + c.name + '入塾启蒙');
              c.aspiration = '耕读向学';
              S.heirPrep.literacy = (S.heirPrep.literacy || 0) + 2;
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
              ctx.spendCopper(100, '为' + c.name + '置学艺器具');
              c.aspiration = '匠艺商算';
              S.heirPrep.craft = (S.heirPrep.craft || 0) + 2;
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
              S.heirPrep.farm = (S.heirPrep.farm || 0) + 2;
              S.heirPrep.health = (S.heirPrep.health || 0) + 6;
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
      priority: 25,
      cond: function (S) {
        if (!S.children.length) return false;
        var c = S.children[0];
        if (c.adopted) return false;
        var cAge = S.age - (c.bornAge || S.age);
        return cAge >= 14 && cAge <= 22;
      },
      title: function (S) { return S.children[0].name + '已渐长成 · 提出想走自己的路'; },
      scene: function (S) {
        var c = S.children[0];
        return c.name + '今年已满十五六岁，眼里藏不住少年锐气。饭桌上他/她鼓起勇气说：不想一辈子只照着老辈的老路过，想去市镇闯闯机坊商号，或另拜名师闯出一番天地。';
      },
      choices: function (S) {
        var c = S.children[0];
        return [
          {
            label: '拿出三百文路费支持其放手去闯，莫留遗憾',
            costText: '铜钱-300',
            effectText: '家族+8 · 心气+8 · 晚年儿女反哺大幅增厚！',
            can: function () { return hasCopper(S, 300); },
            why: '银钱不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300, '资助' + c.name + '外出立身');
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
            effectText: '家族+2 · 家底稳固 · 每年多得帮手存米+1',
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

    // ═══════════════════════════════════════════════════════
    // 五、同龄人王小乙（平行人生 3 幕）与 双亲老去
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_peer_midlife_reunion',
      tag: '故人重逢',
      priority: 15,
      cond: function (S) { return S.age >= 28 && S.age <= 48; },
      title: function () { return '市镇茶肆偶遇同龄故人 · 王小乙'; },
      scene: function (S) {
        var track = S.route === 'merchant' ? '留在乡下教蒙童' : '跟着运河米茶船跑外埠';
        return '镇口茶肆人声鼎沸，一个风尘仆仆的汉子忽然拍案叫出你的名字——竟是当年桥头一起吹风的王小乙！他如今' + track + '，眉宇间添了几道霜痕，正碰上一笔棘手的周转难关。';
      },
      choices: function (S) {
        return [
          {
            label: '二话不说借他二百文应急，请吃一壶黄酒叙旧',
            costText: '铜钱-200',
            effectText: '心气+8 · 家族+4 · 王小乙情谊大涨（晚年必有深情回响）',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200, '茶肆借资帮扶王小乙');
              S.flags.helpedXiaoyi = true;
              S.cast.peer.trust = Math.min(100, (S.cast.peer.trust || 60) + 25);
              ctx.delta({ mood: 8, family: 4 });
              ctx.addChronicle('茶肆仗义助王小乙', S.age + '岁偶遇同龄故人王小乙，慷慨解囊助其渡难。');
              return '小乙仰头干了碗黄酒，拍着你的肩笑道：“人到中年，能叫出小名还肯伸手的没几个了！”';
            }
          },
          {
            label: '邀他在桥头坐下喝碗粗茶互通四乡行情门路，各自珍重',
            costText: '无支出（宽裕付30文茶钱）',
            effectText: '心气+6 · 商誉/见识+1 · 铜钱+120（行情受益）',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 30)) ctx.spendCopper(30, '与王小乙茶肆叙旧');
              S.reputation = (S.reputation || 0) + 1;
              ctx.delta({ copper: 120, mood: 6 });
              return '两人畅谈半日，小乙告诉了你几条极灵通的江南市价风声，让你省下不少弯路。';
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
      title: function () { return '王小乙白发登门 · 提酒共话半生'; },
      scene: function (S) {
        return S.flags.helpedXiaoyi
          ? '秋菊初开，头发花白的王小乙拎着一坛绍兴老酒与三百文谢礼登门！他笑着把当年那笔救命钱郑重奉还，感叹一辈子走过这么多码头，最难忘的还是咱俩少年时桥头那阵风。'
          : '两鬓斑白的王小乙提着一包新炒的松子登门拜访。两个同龄人坐在檐下晒太阳，细数嘉靖、隆庆、万历几十年间的江南沧桑，忽觉半生如梦。';
      },
      choices: function (S) {
        return [
          {
            label: '杀鸡温酒畅饮半日，把酒言欢不谈虚利',
            costText: '无支出',
            effectText: S.flags.helpedXiaoyi ? '铜钱+360（还情礼）· 体魄+5 · 心气+14' : '体魄+5 · 心气+12 · 家族+4',
            can: function () { return true; },
            run: function (S, ctx) {
              if (S.flags.helpedXiaoyi) ctx.delta({ copper: 360, health: 5, mood: 14, family: 5 });
              else ctx.delta({ health: 5, mood: 12, family: 4 });
              ctx.addChronicle('白首与王小乙共醉', S.age + '岁故人王小乙白发登门，檐下温酒共话半生风雨。');
              return '两个老友笑得像六十年前的少年，窗外桂花落了一肩。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_parents_aging_ill',
      tag: '子欲养亲',
      priority: 22,
      cond: function (S) {
        return S.age >= 32 && S.age <= 50 && (S.cast.father.alive || S.cast.mother.alive);
      },
      title: function (S) {
        var who = S.cast.father.alive ? '老父' : '老母';
        return '岁寒风雪 · ' + who + '年迈染疾卧床';
      },
      scene: function (S) {
        var who = S.cast.father.alive ? '父亲' : '母亲';
        return '腊月北风卷雪，劳碌一辈子的' + who + '旧喘发作卧床不起。老郎中诊脉后沉吟道：须用上等参桂细细温养半月方能保住元气，只是药费需三百文。';
      },
      choices: function (S) {
        var who = S.cast.father.alive ? '父亲' : '母亲';
        return [
          {
            label: '倾力延良医抓参桂好药，日夜侍奉汤药',
            costText: '铜钱-300 · 体魄-3',
            effectText: '家族+10 · 心气+6 · ' + who + '延寿安康，乡里称孝',
            can: function () { return hasCopper(S, 300); },
            why: '银钱不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300, '为' + who + '延医抓参桂药');
              ctx.delta({ family: 10, health: -3, mood: 6 });
              ctx.addChronicle('侍疾奉亲延寿', S.age + '岁腊月倾资延医侍奉' + who + '，终得转危为安。');
              return '半月细心侍疾后，' + who + '终于又能坐起来喝一碗热粥，宗族乡邻无不赞你赤诚孝心。';
            }
          },
          {
            label: '请邻里草医调理并亲手煎姜汤照拂，手头先留口过冬钱',
            costText: '无支出（宽裕付80文）· 体魄-2',
            effectText: '保住现钱 · 家族+1 · 心中微有愧疚',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 80)) ctx.spendCopper(80, '请草医照料' + who);
              ctx.delta({ family: 1, health: -2, mood: -3 });
              return who + '虽慢慢熬过这一冬，身子却明显大不如前，你夜里想起总觉鼻子发酸。';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 六、江南时代与战略大决策（稻棉改种 / 印子钱 / 宗族祠堂 / 岁荒救济）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_macro_crop_switch',
      tag: '江南变局',
      priority: 9,
      cond: function (S) { return S.land >= 3 && S.age >= 24 && S.age <= 52 && !S.flags.cropDecided; },
      title: function () { return '太湖风气渐盛 · 改种桑棉，还是稳守稻粮？'; },
      scene: function () {
        return '明代江南商品经济大兴，邻村好几户已把水田改种木棉与桑树，一年卖花卖叶挣的现钱抵得上种稻两倍；可一旦遇上涝灾粮贵，手里没余粮就得高价籴米。';
      },
      choices: function () {
        return [
          {
            label: '顺应市镇风气：拨半数田改种桑棉博厚利',
            costText: '存米产出-1/年',
            effectText: '此后每年田产现金增收+260文（丰市更旺）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.flags.cropDecided = 'cash_crop';
              ctx.delta({ mood: 5, copper: 180 });
              ctx.addChronicle('改种桑棉顺应商潮', S.age + '岁顺应江南市镇商风，拨田改种桑棉以增现钱。');
              return '桑叶棉桃长势喜人，市镇商贩抢着上门收货，手里活钱顿宽不少！';
            }
          },
          {
            label: '稳守太湖稻粮：手里有米心里不慌',
            costText: '无支出',
            effectText: '此后每年稳守口粮、遇旱涝抗风险最强 · 存米+2',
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
            effectText: '家族+14 · 商誉+2 · 下代享宗族庇护（开局家族+10）',
            can: function () { return (S.silver || 0) >= 1 || hasCopper(S, 1000); },
            why: '银钱不足1两',
            run: function (S, ctx) {
              if ((S.silver || 0) >= 1) ctx.delta({ silver: -1 });
              else ctx.spendCopper(1000, '捐修宗祠义仓');
              S.reputation = (S.reputation || 0) + 2;
              S.heirPrep.family = (S.heirPrep.family || 0) + 10;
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
              ctx.spendCopper(200, '宗祠薄资');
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
      cond: function (S) { return (S.climate.id === 'flood' || S.climate.id === 'drought') && S.age >= 20; },
      title: function (S) { return S.climate.id === 'flood' ? '太湖大水米价翻番 · 荒年抉择' : '三伏大旱河床见底 · 车水抢禾'; },
      scene: function (S) {
        return S.climate.id === 'flood'
          ? '连月暴雨冲垮了低圩堤坝，镇上米铺早早关门抬价，不少穷户已开始啃榆树皮。官府与乡绅正募人修堤并平价粜粮。'
          : '七月骄阳似火，河浜水位一落再落，各家抢着车水灌田，邻里间差点为争水口动起锄头。';
      },
      choices: function (S) {
        return [
          {
            label: '带头出力抢修圩堤 / 调解水口换工车水',
            costText: '体魄-6',
            effectText: '存米+1 · 家族+8 · 铜钱+180（官府工食/邻里酬谢）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -6, rice: 1, family: 8, copper: 180, mood: 6 });
              ctx.addChronicle('荒年协力救灾', S.age + '岁灾年带头出力抢堤调水，保住乡里收成。');
              return '一身泥水熬过三天三夜，保住了半圩晚稻，乡邻个个记你的大恩！';
            }
          },
          {
            label: '趁市镇急需货粮，拿出二百文倒腾紧俏干货赚差价',
            costText: '铜钱-200',
            effectText: '铜钱+460 · 家族-2',
            can: function () { return hasCopper(S, 200); },
            why: '铜钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200, '荒年调运紧俏日用');
              ctx.delta({ copper: 460, family: -2 });
              return '荒年活钱最值钱，你靠眼光赚了一笔急财，只是街坊背后小声嘀咕了几句。';
            }
          },
          {
            label: '紧闭家门节衣缩食，先保住自家老小平安',
            costText: '无支出',
            effectText: '体魄+2 · 安稳度荒',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: 2 });
              return '乱岁不逞强，关起门来粗茶淡饭，平平安安熬过了最难的关口。';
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
      title: function () { return '苏州书坊客商求购旧版古籍/家藏契卷'; },
      scene: function () {
        return '一位从阊门来的书贾走村串户收旧书，竟在你家旧木箱底翻出一套前朝刻本残卷，两眼放光当场出价白银二两；可若留作传家课子，亦是难得文脉。';
      },
      choices: function () {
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
            can: function (S) { return hasCopper(S, 30); },
            why: '铜钱不足30文',
            run: function (S, ctx) {
              ctx.spendCopper(30, '装裱家藏旧籍');
              S.skills.literacy = Math.min(12, S.skills.literacy + 2);
              S.heirPrep.literacy = (S.heirPrep.literacy || 0) + 1;
              ctx.delta({ mood: 6, family: 3 });
              return '旧籍经你细心裱好，淡淡墨香留在了书箱最深处。';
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
      title: function () { return '十里八乡公推你出任乡约正 · 断事调解'; },
      scene: function () {
        return '你已年过半百、半生处事公道。两户邻村人家为一条灌溉浜争执不下，闹到差点见官，双方竟不约而同请德高望重的你坐镇宗祠评理。';
      },
      choices: function () {
        return [
          {
            label: '翻出旧鱼鳞图册公道划界，化干戈为玉帛',
            costText: '体魄-2',
            effectText: '家族+10 · 心气+10 · 乡邻致谢茶礼铜钱+280',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -2, family: 10, mood: 10, copper: 280 });
              ctx.addChronicle('乡约断事化纷争', S.age + '岁受托调停两村水口争端，凭公道赢得十里敬重。');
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
      id: 'evt_farming_tenant_buyout',
      tag: '农家跃升',
      priority: 7,
      cond: function (S) { return S.route === 'farming' && S.age >= 19 && S.age <= 50; },
      title: function () { return '邻户急售两亩上等高产水田'; },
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
              ctx.spendCopper(3000, '低价购置两亩临河良田');
              ctx.delta({ land: 2, family: 8, mood: 8 });
              ctx.addChronicle('购得两亩临河良田', S.age + '岁以三两银低价置入上等水田二亩，家产愈厚。');
              return '红契盖上县印那一刻，你捧着田契站在田埂上，看着绿油油的稻浪长舒一口气！';
            }
          },
          {
            label: '只合资搭股先租种一年，留住手里活钱',
            costText: '铜钱-240',
            effectText: '存米+2 · 铜钱+280 · 稳健不冒险',
            can: function () { return hasCopper(S, 240); },
            why: '铜钱不足240文',
            run: function (S, ctx) {
              ctx.spendCopper(240, '合租临河良田');
              ctx.delta({ rice: 2, copper: 280, mood: 3 });
              return '不冒倾家买田的风险，先稳稳多收了两石好谷。';
            }
          },
          {
            label: '手头银钱吃紧，帮老赵家牵线立契挣点中人谢礼',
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
      id: 'evt_daoist_plague_cure',
      tag: '悬壶济世',
      priority: 7,
      cond: function (S) { return S.route === 'daoist' && S.age >= 19; },
      title: function () { return '邻镇时疫流行 · 下山施药还是闭观清修？'; },
      scene: function () {
        return '春夏之交运河沿岸忽起痢疾时疫，城里药铺坐地起价，穷苦人家病倒一片。你背篓里刚好晒着半筐采来的金银花、黄连与艾草，山门外已有乡民跪地求方。';
      },
      choices: function () {
        return [
          {
            label: '开坛熬大锅避瘟汤免费施药，日夜救治染病乡民',
            costText: '铜钱-120 · 体魄-5',
            effectText: '道行+2 · 家族+10 · 乡邻感恩奉香火铜钱+340',
            can: function (S) { return hasCopper(S, 120); },
            why: '备药资不足120文',
            run: function (S, ctx) {
              ctx.spendCopper(120, '配药施汤救治时疫');
              S.daoLevel += 2;
              ctx.delta({ health: -5, family: 10, copper: 340, mood: 12 });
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
      id: 'evt_mid_usury_temptation',
      tag: '钱庄风波',
      priority: 8,
      cond: function (S) { return S.age >= 24 && S.age <= 50 && (S.debt > 0 || (S.copper + S.silver * 1000) < 600); },
      title: function () { return '镇上钱铺放「九出十三归」印子钱'; },
      scene: function () {
        return '听说你家眼下银钱略紧，镇上放印子钱的陈三爷笑眯眯登门：借一两先扣一钱利，只要按月还息，立刻拿现银周转——明代江南无数农家正是栽进这口高利贷里。';
      },
      choices: function () {
        return [
          {
            label: '严词拒绝高利印子钱，咬紧牙关自力熬过',
            costText: '体魄-3',
            effectText: '不背高利债 · 心气+6 · 铜钱+150（勤俭多攒现钱）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -3, mood: 6, copper: 150 });
              return '你当场把陈三爷请出门外，宁可多熬两晚零活，绝不让印子钱咬住家里命根子！';
            }
          },
          {
            label: '救急借下二两银，打算趁市旺尽快翻本还清',
            costText: '负债+2.5两',
            effectText: '白银+2（立刻到手周转）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ silver: 2, debt: 2.5, mood: -2 });
              return '沉甸甸二两雪花银进了腰包，可字据上那行重利看着让人夜里睡不踏实。';
            }
          }
        ];
      }
    },
    {
      id: 'evt_mid_single_freedom',
      tag: '独行自在',
      priority: 7,
      cond: function (S) { return !S.spouse && S.age >= 26 && S.age <= 52; },
      title: function () { return '未拘室家之累 · 江南访山游水遇知己'; },
      scene: function () {
        return '未成家室虽常听乡邻几句闲话，却也换来一身轻省自在。秋高气爽时，一位游历太湖的画师兼客商邀你同舟泛游洞庭西山，品碧螺春、观橘林、谈天下奇闻。';
      },
      choices: function (S) {
        return [
          {
            label: '欣然登舟同游太湖三日，交下这位江湖知己',
            costText: '铜钱-90',
            effectText: '心气+14 · 体魄+5 · 文才/见识+1 · 获赠名画折钱+220',
            can: function () { return hasCopper(S, 90); },
            why: '铜钱不足90文',
            run: function (S, ctx) {
              ctx.spendCopper(90, '泛舟太湖盘缠');
              S.skills.literacy = Math.min(12, S.skills.literacy + 1);
              ctx.delta({ mood: 14, health: 5, copper: 220 });
              ctx.addChronicle('泛舟太湖结江湖知己', S.age + '岁独身轻装游太湖洞庭西山，与四方名士把酒论世。');
              return '太湖烟波浩渺，临别时画师赠你一幅墨竹扇面，在苏州裱画铺竟值两百二十文！';
            }
          },
          {
            label: '在码头边清谈半日互通见闻，而后回去忙事业',
            costText: '无支出（宽裕请30文茶酒）',
            effectText: '心气+8 · 商誉+1',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 30)) ctx.spendCopper(30, '码头小酌');
              S.reputation = (S.reputation || 0) + 1;
              ctx.delta({ mood: 8 });
              return '岸边清风徐来，听尽江南四方风物，胸中顿觉开阔。';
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
            costText: '无支出（宽裕添100文好菜）',
            effectText: '心气+15 · 体魄+6 · 家族+10 · 儿女奉养铜钱+360',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 100)) ctx.spendCopper(100, '备家宴待儿孙');
              ctx.delta({ mood: 15, health: 6, family: 10, copper: 360 });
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
      title: function () { return '年近六旬膝下无子 · 宗族长老议立贤侄承祧'; },
      scene: function () {
        return '膝下尚未育有儿女，族中长老趁清明祭祖来问你的心意：按明代宗法，生前不妨亲自在族中挑一位品行纯良、手脚勤快的贤侄过继承祧，既得晚年侍奉，半生家业与书香也有可靠托付。';
      },
      choices: function (S) {
        return [
          {
            label: '亲自择立一位勤谨贤侄过继承祧，写入族谱',
            costText: '铜钱-200',
            effectText: '喜得嗣子 · 家族+10 · 心气+10 · 亲手把家底传给第2代',
            can: function () { return hasCopper(S, 200); },
            why: '宗祠礼酒不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200, '祠堂立嗣酒礼');
              var adoptedName = DATA.BOY_NAMES[Math.floor(DATA.hashStr(S.seed + '|adopt') * DATA.BOY_NAMES.length)];
              S.children.push({ name: adoptedName, sex: '男', bornAge: Math.max(18, S.age - 16), aspiration: '过继贤侄', adopted: true });
              ctx.delta({ family: 10, mood: 10 });
              ctx.addChronicle('生前亲择贤侄立嗣', S.age + '岁依宗法亲择族中贤侄' + adoptedName + '承祧传业。');
              return '嗣子' + adoptedName + '恭恭敬敬奉上一盏敬老茶，此后家中田产、字号与藏书皆有了稳妥传人。';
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
    }
  ];

  function pickEvent(S) {
    var seen = S.seenEvents || [];
    var eligible = EVENTS.filter(function (ev) {
      return seen.indexOf(ev.id) < 0 && ev.cond(S);
    });
    if (!eligible.length) return null;
    eligible.sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
    // 高优先级人生节点（>=20：如延迟生育、儿女启蒙/长成、父母病重）直接触发；其余在同档中按确定性哈希挑出，保证每局新鲜多变
    if ((eligible[0].priority || 0) >= 20) return eligible[0];
    var topSlice = eligible.slice(0, Math.min(4, eligible.length));
    var idx = Math.floor(DATA.hashStr(S.seed + '|ev|' + S.age + '|' + seen.length) * topSlice.length);
    return topSlice[idx] || topSlice[0];
  }

  var api = {
    EVENTS: EVENTS,
    pickEvent: pickEvent
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_EVENTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
