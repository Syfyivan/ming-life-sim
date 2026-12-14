(function (root) {
  'use strict';

  var DATA = (typeof module !== 'undefined' && module.exports)
    ? require('./world-data.js')
    : root.MING_V1_DATA;

  function hasCopper(S, n) {
    return (S.silver || 0) * 1000 + (S.copper || 0) >= n;
  }

  function recordStance(S, eraTitle, stance) {
    if (!S.historyStances) S.historyStances = [];
    S.historyStances.push({ year: S.adYear, era: DATA.formatMingYear(S.adYear), title: eraTitle, stance: stance });
  }

  function boostFig(S, figId, delta) {
    if (!S.historicalFriends) S.historicalFriends = {};
    if (!S.historicalFriends[figId]) S.historicalFriends[figId] = { affinity: 0, metYear: S.adYear };
    S.historicalFriends[figId].affinity = Math.min(100, (S.historicalFriends[figId].affinity || 0) + delta);
  }

  var HISTORY_EVENTS = [
    // ═══════════════════════════════════════════════════════
    // 八、大明历史洪流 9 大时代主线节点（亲身卷入、亲自站队、名留《明史》！）
    // ═══════════════════════════════════════════════════════
    {
      id: 'hist_1555_wokou',
      tag: '历史洪流 · 嘉靖抗倭',
      isHistoryFlood: true,
      priority: 96,
      cond: function (S) { return S.adYear >= 1555 && S.adYear <= 1566 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '嘉靖东南倭患 · 戚继光整军清剿残倭，募江南义士！'; },
      scene: function () {
        return '嘉靖年间东南海疆狼烟四起，数千倭寇与海盗劫掠苏松太仓！年轻将领戚继光正在浙闽招募义士编练“鸳鸯阵”，急缺猛士、粮饷与海防器械。历史的狂澜就拍在门前——你要守住自家小灶，还是纵身入局搏一番不世功名？';
      },
      choices: function (S) {
        return [
          {
            label: '投效戚继光军前随练鸳鸯阵 · 血战太仓破倭！（高危高功）',
            costText: '体魄-10',
            effectText: '结交戚继光 · 胜算随武艺胆气而定：大捷军功+6、赏银+2两、名动东南！（负伤则体魄再-8）',
            can: function () { return S.health >= 25; },
            why: '体魄过弱难以从军冲阵',
            run: function (S, ctx) {
              ctx.delta({ health: -10 });
              boostFig(S, 'qi_jiguang', 38);
              var winP = Math.min(0.88, 0.42 + (S.skills.martial || 0) * 0.04 + (S.traitId === 'bold' ? 0.10 : 0));
              if (ctx.rand() < winP) {
                S.militaryMerit = (S.militaryMerit || 0) + 6;
                S.skills.martial = Math.min(15, (S.skills.martial || 0) + 2);
                ctx.syncMilitaryRank();
                ctx.addReputation(3);
                ctx.delta({ silver: 2, family: 10, mood: 15 });
                recordStance(S, '嘉靖抗倭', '投效戚继光鸳鸯阵血战破倭，立东南大功');
                ctx.addChronicle('随戚继光鸳鸯阵破倭大捷', S.age + '岁投效戚家军夜袭倭营斩获颇丰，戚帅拍肩嘉许！');
                return '长枪狼筅步步推进，你亲斩倭寇旗手！戚继光提刀大笑：“江南竟有此虎将！”记头功并赐赏银二两！';
              }
              S.militaryMerit = (S.militaryMerit || 0) + 2;
              ctx.syncMilitaryRank();
              ctx.delta({ health: -8, copper: 260, mood: -2 });
              recordStance(S, '嘉靖抗倭', '投军抗倭血战负伤，力保江南海塘');
              ctx.addChronicle('抗倭激战负伤不退', S.age + '岁随军抗倭身负刀伤，仍死守海塘未退半步。');
              return '敌锋甚锐，你左臂中刀血流如注，仍死死守住缺口未退半步，得戚营伤药抚恤与军功二点。';
            }
          },
          {
            label: '倾力筹措五百文军粮器械捐助抗倭海防，获官府义民嘉奖',
            costText: '铜钱-500',
            effectText: '结交戚继光 · 商誉+4 · 政绩+3 · 家族+10 · 赐「急公好义」匾',
            can: function () { return hasCopper(S, 500); },
            why: '银钱不足500文',
            run: function (S, ctx) {
              ctx.spendCopper(500);
              boostFig(S, 'qi_jiguang', 24);
              S.politicsMerit = (S.politicsMerit || 0) + 3;
              ctx.addReputation(4);
              ctx.delta({ family: 10, mood: 12 });
              recordStance(S, '嘉靖抗倭', '慷慨捐粮助饷戚家军，获颁急公好义旌表');
              ctx.addChronicle('捐饷助戚家军平倭', S.age + '岁慷慨输财助军粮，乡里皆呼江南义士。');
              return '军粮及时送到前线！苏州知府亲赐「急公好义」金匾，戚继光亦托人致谢你的深明大义。';
            }
          },
          {
            label: '组织乡邻加固圩村栅栏、收留避乱流民，安稳守住小家烟火',
            costText: '体魄-3',
            effectText: '家族+6 · 存米+1 · 保全全家平安度过倭乱',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -3, family: 6, rice: 1, mood: 4 });
              recordStance(S, '嘉靖抗倭', '乱世率乡邻筑栅自保，护佑一方烟火平安');
              ctx.addChronicle('倭乱筑栅护乡邻', S.age + '岁烽烟中稳守乡里，保得一村老小安然无恙。');
              return '乱世里活下来、守住一家老小同样不易。你的沉着周全保住了整条水巷的安宁。';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1567_longqing_open',
      tag: '历史洪流 · 隆庆开关',
      isHistoryFlood: true,
      priority: 95,
      cond: function (S) { return S.adYear >= 1567 && S.adYear <= 1572 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '隆庆开关 · 月港开海引动全球白银涌入江南！'; },
      scene: function () {
        return '隆庆皇帝采纳福建巡抚涂泽民之议，准开漳州月港“贩东西二洋”！吕宋马尼拉与日本长崎的白银如潮涌向松江棉布、湖州辑里丝与景德镇青花瓷。这是大明两百年罕见的财富大风口！';
      },
      choices: function (S) {
        return [
          {
            label: '豪押三两现银组建江南丝茶船队直下月港 · 博取海上商王第一桶金！',
            costText: '白银-3（或铜钱-3000）· 体魄-5',
            effectText: '商誉+4 · 随商才/胆识定成败：大捷净赚白银+4两（总回7两）！失风仅收回1两',
            can: function () { return hasCopper(S, 3000); },
            why: '筹船本银不足3两',
            run: function (S, ctx) {
              ctx.spendCopper(3000);
              ctx.delta({ health: -5 });
              ctx.addReputation(4);
              var okP = Math.min(0.86, 0.50 + (S.reputation || 0) * 0.015 + (S.traitId === 'bold' ? 0.12 : 0) + (S.traitId === 'shrewd' ? 0.10 : 0));
              if (ctx.rand() < okP) {
                ctx.delta({ silver: 7, family: 10, mood: 16 });
                recordStance(S, '隆庆开关', '率先组建丝茶海船直下月港，乘白银大潮名动商界');
                ctx.addChronicle('隆庆开关海贸大获七两番银', S.age + '岁抢占月港开海先机，满载西班牙银元凯旋！');
                return '满船湖丝在月港被西洋番商抢购一空，沉甸甸的七两雪花番银入库！你一跃成为镇上人人侧目的海贸大东家！';
              }
              ctx.delta({ silver: 1, mood: -8 });
              recordStance(S, '隆庆开关', '押本月港海贸遭飓风折本，历尽风浪');
              return '南海骤起飓风打散商船，虽拼死抢回一两残本，这一课却让你看清了大航海时代的惊涛骇浪。';
            }
          },
          {
            label: '撰《开海通商与江南丝政策》呈献士林书坊，以实学建言留名',
            costText: '体魄-2',
            effectText: '文才+2 · 政绩+3 · 商誉+2 · 铜钱+280',
            can: function () { return (S.skills.literacy || 0) >= 5; },
            why: '需文才≥5方可撰论海防通商策论',
            run: function (S, ctx) {
              S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 2);
              S.politicsMerit = (S.politicsMerit || 0) + 3;
              ctx.addReputation(2);
              ctx.delta({ copper: 280, health: -2, mood: 10 });
              recordStance(S, '隆庆开关', '撰《通商海防策》论白银利弊，轰动江南士林');
              ctx.addChronicle('著《通商海防策》名动江南', S.age + '岁借隆庆开关撰论海贸实策，获士林与书坊竞相传抄。');
              return '你的见解切中肯綮，阊门书坊竞相翻刻，连应天巡抚衙门都抄录了一份案头细读！';
            }
          },
          {
            label: '不涉远洋大险，趁江南丝布涨价稳稳多卖几批近水现货',
            costText: '无支出',
            effectText: '铜钱+260 · 商誉+1 · 稳健沾得时代红利',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(1);
              ctx.delta({ copper: 260, mood: 5 });
              recordStance(S, '隆庆开关', '守稳江南水乡市镇，顺势借丝布涨价充实家计');
              return '远洋风浪太大，你借着湖丝涨价的东风稳稳挣了二百六十文现钱，踏实安稳。';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1573_zhangjuzheng',
      tag: '历史洪流 · 张居正变法',
      isHistoryFlood: true,
      priority: 95,
      cond: function (S) { return S.adYear >= 1573 && S.adYear <= 1582 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '万历新政 · 首辅张居正力推考成法与一条鞭清丈！'; },
      scene: function () {
        return '年轻的万历皇帝登基，首辅张居正以雷霆手腕推行“考成法”与全国清丈田亩、改行一条鞭折银！江南豪强怨声载道、清流士子争论不休，而大明国库十年间竟骤然充盈。此刻你站在历史十字路口！';
      },
      choices: function (S) {
        return [
          {
            label: '力挺变法！主动协助官府清丈豪强隐田、核算一条鞭折银册',
            costText: '体魄-4',
            effectText: '结交张居正与海瑞 · 政绩+5 · 声望+3 · 仕途大进（或得赏银+1两）',
            can: function () { return (S.skills.literacy || 0) >= 5 || S.examTier >= 3 || S.officialRank >= 1; },
            why: '需识字≥5或具功名方可参与清丈核册',
            run: function (S, ctx) {
              boostFig(S, 'zhang_juzheng', 34);
              boostFig(S, 'hai_rui', 28);
              S.politicsMerit = (S.politicsMerit || 0) + 5;
              ctx.addReputation(3);
              ctx.delta({ silver: 1, health: -4, family: 6, mood: 12 });
              recordStance(S, '张居正变法', '力挺一条鞭法清丈江南隐田，得张居正与海瑞赏识');
              ctx.addChronicle('赞襄一条鞭法清丈隐田', S.age + '岁力行清丈不避豪强，政声与清望震动江南。');
              return '你查出邻县大族隐瞒的三百亩黑田，百姓拍手称快！张居正批阅奏报时亲用朱笔圈出你的名字！';
            }
          },
          {
            label: '趁豪强畏惧清丈急抛良田，拿二两银抄底买下二亩太湖肥田！',
            costText: '白银-2（或铜钱-2000）',
            effectText: '田亩+2亩（市价半价抄底！）· 家族+6 · 精明改写家业',
            can: function () { return hasCopper(S, 2000); },
            why: '银钱不足2两',
            run: function (S, ctx) {
              ctx.spendCopper(2000);
              ctx.delta({ land: 2, family: 6, mood: 10 });
              if (S.land >= 5) S.flags.boughtOutLand = true;
              recordStance(S, '张居正变法', '顺应一条鞭折银新政，趁田价波动买田扩产');
              ctx.addChronicle('趁清丈新政低价置良田二亩', S.age + '岁看准清丈风潮，二两银购入两亩临河肥田。');
              return '大户急着抛田凑折色官银，你以远低于平日的价格拿下两亩上等水田，家底骤厚！';
            }
          },
          {
            label: '如实申报自家薄田按章纳银，不卷朝堂党争、明哲保身',
            costText: '无支出',
            effectText: '家族+3 · 心气+4 · 免于日后张居正身后反攻倒算之祸',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ family: 3, mood: 4 });
              recordStance(S, '张居正变法', '按章实报田亩折银，不卷朝野风波稳守家业');
              return '改革浪潮起落莫测，你老老实实把自家账目报清，反倒落了个长久心安。';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1592_korea_war',
      tag: '历史洪流 · 壬辰援朝',
      isHistoryFlood: true,
      priority: 95,
      cond: function (S) { return S.adYear >= 1592 && S.adYear <= 1598 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '万历三大征 · 丰臣秀吉侵朝，大明挥师渡鸭绿江！'; },
      scene: function () {
        return '万历二十年，日本关白丰臣秀吉挥师十五万渡海侵朝，朝鲜八道告急！大明朝廷调浙兵、蓟辽铁骑与江南火器粮饷跨江援朝。这是大明国威最盛的一战，亦是封侯建功与倾商助国的千载良机！';
      },
      choices: function (S) {
        return [
          {
            label: '请缨随明军渡鸭绿江血战平壤！搏取封侯拜将盖世奇功！（极高风险）',
            costText: '体魄-14',
            effectText: '大捷：军功+12 · 赏银+3两 · 直冲总兵/封侯！失利：重伤体魄再-10',
            can: function () { return S.health >= 35; },
            why: '体魄不足35难以远征辽东朝鲜',
            run: function (S, ctx) {
              ctx.delta({ health: -14 });
              var winP = Math.min(0.86, 0.36 + (S.skills.martial || 0) * 0.045 + (S.militaryRank || 0) * 0.05 + (S.traitId === 'bold' ? 0.10 : 0));
              if (ctx.rand() < winP) {
                S.militaryMerit = (S.militaryMerit || 0) + 12;
                S.skills.martial = Math.min(15, (S.skills.martial || 0) + 2);
                ctx.syncMilitaryRank();
                ctx.addReputation(5);
                ctx.delta({ silver: 3, family: 14, mood: 18 });
                recordStance(S, '万历壬辰援朝', '跨鸭绿江血战平壤大破倭军，立盖世军功');
                ctx.addChronicle('平壤大捷震动朝野', S.age + '岁远征朝鲜血战牡丹峰攻克平壤，战功彪炳史册！');
                return '大明红夷虎蹲炮齐鸣，你率敢死队率先登城攻克平壤！露布传回京师，兵部重赏白银三两、录头等大功！';
              }
              S.militaryMerit = (S.militaryMerit || 0) + 4;
              ctx.syncMilitaryRank();
              ctx.delta({ health: -10, silver: 1, mood: -4 });
              recordStance(S, '万历壬辰援朝', '碧蹄馆寒冬苦战负重伤，九死一生归国');
              ctx.addChronicle('碧蹄馆血战负伤全师而还', S.age + '岁在朝鲜苦寒战场浴血死战负伤，虽折体魄犹显忠勇。');
              return '冰天雪地血战三昼夜，你身中流矢险些殒命异乡，幸得同袍背出重围，获录军功四点与抚恤银一两。';
            }
          },
          {
            label: '承接朝廷辽东援朝军饷/火器督造大单，以商工报国博厚利！',
            costText: '白银-2（或铜钱-2000）· 体魄-5',
            effectText: '商誉+5 · 政绩+4 · 手艺+2 · 获盐引赏银+5两（净赚3两）！',
            can: function () { return hasCopper(S, 2000); },
            why: '垫资不足2两银',
            run: function (S, ctx) {
              ctx.spendCopper(2000);
              S.politicsMerit = (S.politicsMerit || 0) + 4;
              S.skills.craft = Math.min(15, (S.skills.craft || 0) + 2);
              ctx.addReputation(5);
              ctx.delta({ silver: 5, health: -5, family: 10, mood: 14 });
              recordStance(S, '万历壬辰援朝', '承造军械押运辽东军饷，获朝廷赐盐引厚赏');
              ctx.addChronicle('押运援朝军饷获赐两淮盐引', S.age + '岁万里转运辽东军需无失，获兵部重赏五两官银！');
              return '粮械如期抵鸭绿江！户部与兵部交口称赞，赏下雪花官银五两与皇商口碑！';
            }
          },
          {
            label: '在家乡替出征浙兵军属照看田亩、赋诗记下这场东亚大战',
            costText: '无支出',
            effectText: '文才+1 · 家族+5 · 心气+5 · 安守后方',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 1);
              ctx.delta({ family: 5, mood: 5 });
              recordStance(S, '万历壬辰援朝', '留守江南扶助出征军属，著诗记援朝战事');
              return '你替出征邻户照看老小、记下战报传闻，平凡人亦有平凡人的家国热肠。';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1601_suzhou_weavers',
      tag: '历史洪流 · 苏州织佣之变',
      isHistoryFlood: true,
      priority: 94,
      cond: function (S) { return S.adYear >= 1601 && S.adYear <= 1606 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '万历二十九年 · 税监孙隆横征机税，苏州爆发「织佣之变」！'; },
      scene: function () {
        return '司礼监太监孙隆驻苏州抽收机税，每织机一张加税银三钱，逼得全城机户停织、数千机工断炊！织工葛成摇蕉扇聚众抗税，火烧税棍爪牙，全城震动！';
      },
      choices: function (S) {
        return [
          {
            label: '挺身联名江南士商上疏弹劾税监孙隆，替全城织户请命！（名垂青史）',
            costText: '体魄-4',
            effectText: '政绩+4 · 商誉+5 · 家族+12 · 结交冯梦龙/徐光启 · 险中赢万民口碑',
            can: function () { return true; },
            run: function (S, ctx) {
              boostFig(S, 'feng_menglong', 26);
              boostFig(S, 'xu_guangqi', 22);
              S.politicsMerit = (S.politicsMerit || 0) + 4;
              ctx.addReputation(5);
              ctx.delta({ health: -4, family: 12, mood: 14 });
              recordStance(S, '苏州织佣之变', '挺身联名弹劾税监孙隆，为江南机工万民请命');
              ctx.addChronicle('织佣之变挺身弹劾矿税监', S.age + '岁不畏权阉联名请命，终促朝廷罢撤苏州织税！');
              return '民情沸腾加上朝中清流声援，孙隆狼狈逃往杭州！苏州街头人人传诵你敢为百姓说话的铮铮风骨！';
            }
          },
          {
            label: '开仓发米三百文安抚失业机工，等风波一过低价收编整批熟手织匠！',
            costText: '铜钱-300',
            effectText: '商誉+4 · 手艺+2 · 复工后厚利白银+2两！',
            can: function () { return hasCopper(S, 300); },
            why: '银钱不足300文',
            run: function (S, ctx) {
              ctx.spendCopper(300);
              S.skills.craft = Math.min(15, (S.skills.craft || 0) + 2);
              ctx.addReputation(4);
              ctx.delta({ silver: 2, family: 6, mood: 8 });
              recordStance(S, '苏州织佣之变', '济助停工织匠共度难关，风波后重兴江南织业');
              ctx.addChronicle('织变济工并重兴机坊', S.age + '岁雪中送炭安抚机工，复市后订单暴增净收白银二两。');
              return '危难中见人心，数十名顶手织工感念恩情死心跟你干活，复工首季便赚回白银二两！';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1621_donglin_eunuch',
      tag: '历史洪流 · 东林阉党之争',
      isHistoryFlood: true,
      priority: 95,
      cond: function (S) { return S.adYear >= 1621 && S.adYear <= 1627 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '天启暗流 · 魏忠贤阉党兴大狱，江南东林书院危在旦夕！'; },
      scene: function () {
        return '天启年间九千岁魏忠贤把持东厂锦衣卫，矫旨拆毁天下书院、捕杀杨涟左光斗等东林忠良，缇骑四出抓捕苏州名士周顺昌，苏州百姓愤而击杀缇骑！大明政局已至最凶险的十字路口！';
      },
      choices: function (S) {
        return [
          {
            label: '效杨涟左光斗宁折不弯！公开仗义直谏斥责阉党（极高风险 · 永垂《明史》）',
            costText: '体魄-10 · 银钱恐遭罚没',
            effectText: '政绩+8 · 家族清望+16 · 崇祯平反后名列千古忠臣！（有35%遭东厂廷杖重伤）',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: -10 });
              S.politicsMerit = (S.politicsMerit || 0) + 8;
              ctx.addReputation(6);
              if (ctx.rand() < 0.35) {
                ctx.delta({ health: -12, family: 14, mood: 10 });
                recordStance(S, '天启东林党争', '仗义斥责魏忠贤阉党遭廷杖下狱，崇祯平反名垂忠烈');
                ctx.addChronicle('直谏斥阉党遭杖犹不屈', S.age + '岁抗疏弹劾魏忠贤惨遭东厂迫害，终待崇祯昭雪名震天下！');
                return '东厂缇骑将你打得皮开肉绽削职归里，然崇祯即位诛除魏忠贤后特诏褒奖，你的名字从此写进天下清流丰碑！';
              }
              ctx.delta({ family: 16, mood: 16, silver: 1 });
              recordStance(S, '天启东林党争', '仗义直谏力保东林清流，名重天下士林');
              ctx.addChronicle('力抗阉党清名播天下', S.age + '岁危局中直言不讳，保全忠良，海内士林皆呼铁骨铮铮！');
              return '全城百姓与江南清流死力声援，东厂竟未敢加害！及至阉党伏诛，你已成天下推尊的铁骨名望！';
            }
          },
          {
            label: '暗中出资二百文借商船护送东林孤忠家属与书院秘籍避入太湖！',
            costText: '铜钱-200',
            effectText: '结交徐光启/冯梦龙 · 家族+10 · 商誉+4 · 暗留义侠火种',
            can: function () { return hasCopper(S, 200); },
            why: '银钱不足200文',
            run: function (S, ctx) {
              ctx.spendCopper(200);
              boostFig(S, 'xu_guangqi', 26);
              boostFig(S, 'feng_menglong', 26);
              S.politicsMerit = (S.politicsMerit || 0) + 4;
              ctx.addReputation(4);
              ctx.delta({ family: 10, mood: 14 });
              recordStance(S, '天启东林党争', '暗度太湖义救东林忠良家眷与书院火种');
              ctx.addChronicle('太湖夜舟义救东林火种', S.age + '岁冒死藏匿东林孤忠与典籍，保全江南文脉。');
              return '浓雾掩护下，几艘乌篷船悄然送走了数十位忠良遗孤与珍本古籍，这段大义多年后传为江南美谈！';
            }
          },
          {
            label: '闭门谢客不谈国事、潜心守家治生，躲过这场血雨腥风',
            costText: '无支出',
            effectText: '保全一家老小无恙 · 体魄+3',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ health: 3, mood: -2 });
              recordStance(S, '天启东林党争', '闭门守拙远离东厂血雨，保全满门平安');
              return '乱世党争最吃人，你紧闭柴扉不写一字时政，保住了一家老小性命无虞。';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1628_chongzhen_defense',
      tag: '历史洪流 · 崇祯关宁防线',
      isHistoryFlood: true,
      priority: 94,
      cond: function (S) { return S.adYear >= 1628 && S.adYear <= 1638 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '崇祯新局 · 袁崇焕督师关宁，徐光启力倡红夷火器与农政！'; },
      scene: function () {
        return '崇祯皇帝诛除魏忠贤，起复袁崇焕督师辽东、擢徐光启编纂《农政全书》并仿造西洋红夷大炮！大明国库空虚、北疆告急，江南的钱粮、工匠与智识成为支撑帝国最后的脊梁。';
      },
      choices: function (S) {
        return [
          {
            label: '联手徐光启与宋应星督造改良红夷火炮与农政水车，以实学救国！',
            costText: '体魄-5',
            effectText: '结交徐光启、宋应星与袁崇焕 · 手艺+3 · 政绩+5 · 军功+5 · 赏银+2两',
            can: function () { return (S.skills.craft || 0) >= 6 || (S.skills.literacy || 0) >= 7 || S.officialRank >= 1; },
            why: '需手艺≥6、文才≥7或官身方可参与督造',
            run: function (S, ctx) {
              boostFig(S, 'xu_guangqi', 35);
              boostFig(S, 'song_yingxing', 30);
              boostFig(S, 'yuan_chonghuan', 28);
              S.skills.craft = Math.min(15, (S.skills.craft || 0) + 3);
              S.politicsMerit = (S.politicsMerit || 0) + 5;
              S.militaryMerit = (S.militaryMerit || 0) + 5;
              ctx.syncMilitaryRank();
              ctx.addReputation(4);
              ctx.delta({ silver: 2, health: -5, family: 10, mood: 14 });
              recordStance(S, '崇祯关宁防务', '与徐光启合造红夷大炮与农政器具，实学救国');
              ctx.addChronicle('助徐光启铸造红夷大炮名动京师', S.age + '岁参与精铸火器与水利奇器，徐光启赞为当代实学巨才！');
              return '试炮轰隆震动吴淞口，射程倍增！徐光启抚须长叹：“大明若多十个如君般重实学者，何愁北疆不安！”';
            }
          },
          {
            label: '自募乡勇驰援北疆或捐银一两充关宁军饷，尽一份孤忠热血',
            costText: '白银-1（或体魄-8）',
            effectText: '结交袁崇焕 · 军功+7 · 家族+10 · 商誉+4',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 1000)) ctx.spendCopper(1000);
              else ctx.delta({ health: -8 });
              boostFig(S, 'yuan_chonghuan', 35);
              S.militaryMerit = (S.militaryMerit || 0) + 7;
              ctx.syncMilitaryRank();
              ctx.addReputation(4);
              ctx.delta({ family: 10, mood: 12 });
              recordStance(S, '崇祯关宁防务', '慷慨输饷驰援关宁防线，与袁崇焕肝胆相照');
              ctx.addChronicle('驰援关宁防线获袁督师嘉许', S.age + '岁国难当头倾力助守关宁，忠义之名传遍江南。');
              return '袁崇焕亲笔回书致谢：“江南有此义士，辽东将士死亦无憾！”军功与清望大震！';
            }
          },
          {
            label: '看清小冰期将至：抓紧囤积余粮、修固庄院，先保一家老小活过荒年',
            costText: '无支出',
            effectText: '存米+3石 · 家族+4 · 未雨绸缪度荒',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.delta({ rice: 3, family: 4, mood: 4 });
              recordStance(S, '崇祯末季', '预见小冰期大旱囤粮固本，力保合家生机');
              return '世道愈发艰难，你在屋里多囤下三石陈米，心里总算有了几分底气。';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1644_jiashen',
      tag: '历史洪流 · 甲申国变',
      isHistoryFlood: true,
      priority: 98,
      cond: function (S) { return S.adYear >= 1643 && S.adYear <= 1646 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '甲申国变 · 崇祯煤山殉国，大明江南风云巨变！'; },
      scene: function () {
        return '崇祯十七年三月，李自成攻破北京，崇祯皇帝自缢煤山，随即清兵入关南下！大旱瘟疫与兵燹席卷天下，江南衣冠南渡、社稷倾覆。这是你这一生——乃至整个家族——最沉重也最壮烈的历史抉择！';
      },
      choices: function (S) {
        return [
          {
            label: '起兵勤王 / 率众保卫江南孤城！宁为青史忠烈鬼，不负大明三百年！',
            costText: '体魄-16（生死豪赌！）',
            effectText: '军功+14 · 政绩+10 · 家族永世清望+20 · 名载《明史·忠义列传》！（重伤可能当场殉国）',
            can: function () { return true; },
            run: function (S, ctx) {
              S.militaryMerit = (S.militaryMerit || 0) + 14;
              S.politicsMerit = (S.politicsMerit || 0) + 10;
              ctx.syncMilitaryRank();
              ctx.addReputation(8);
              ctx.delta({ health: -16, family: 20, mood: 20 });
              recordStance(S, '甲申国变', '率江南义士浴血守城抗敌，忠肝义胆名垂青史');
              ctx.addChronicle('甲申之变率义兵血战江南', S.age + '岁国破之际仗剑守土，忠烈风骨永载江南府志！');
              return '城头烽火连天，你与将士乡民血战数昼夜！无论成败，你的名字从此与史可法、阎应元同列江南千古忠烈！';
            }
          },
          {
            label: '倾家开办十处大粥厂与施药棚，活救江南流离失所的万千难民！',
            costText: '白银-2（不足则尽出半数银米）',
            effectText: '家族清望+20 · 商誉+8 · 心气+18 · 十里万民立生祠传颂！',
            can: function () { return true; },
            run: function (S, ctx) {
              if (hasCopper(S, 2000)) ctx.spendCopper(2000);
              else {
                var giveC = Math.floor((S.copper || 0) * 0.5);
                if (giveC > 0) ctx.spendCopper(giveC);
                if ((S.rice || 0) >= 2) ctx.delta({ rice: -2 });
              }
              ctx.addReputation(8);
              ctx.delta({ family: 20, mood: 18 });
              recordStance(S, '甲申国变', '倾家设粥厂药棚救活万民，被乡里尊为乱世活菩萨');
              ctx.addChronicle('甲申大乱倾家施粥活万民', S.age + '岁鼎革兵荒中散财活人无数，万民含泪叩谢立碑。');
              return '乱世人命如草芥，你架起十口大锅日夜施粥施药，不知救活多少母子孤老，功德无量！';
            }
          },
          {
            label: '抢救江南秘本古籍与自家传世书稿归隐太湖烟波，延续华夏文脉！',
            costText: '体魄-4',
            effectText: '文才+3 · 结交柳如是 · 保全全部家产与家族书库传予后世！',
            can: function () { return true; },
            run: function (S, ctx) {
              boostFig(S, 'liu_rushi', 32);
              S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 3);
              ctx.delta({ health: -4, family: 12, mood: 10 });
              recordStance(S, '甲申国变', '抢救古籍典章归隐太湖烟波，为后世守住江南文脉');
              ctx.addChronicle('抢救孤本典籍归隐太湖守文脉', S.age + '岁携书稿孤本避兵太湖洞庭山，力保江南文脉不断。');
              return '你与柳如是等江南遗民连夜装箱抢救千卷秘本避入太湖深处——朝代会更替，文字与人心却绝不会熄灭！';
            }
          }
        ];
      }
    },
    {
      id: 'hist_1662_kangxi_peace',
      tag: '历史洪流 · 康熙重兴',
      isHistoryFlood: true,
      priority: 94,
      cond: function (S) { return S.adYear >= 1662 && S.stage !== 'childhood' && S.stage !== 'choose_route'; },
      title: function () { return '康熙初年 · 江南重兴市镇书院，遗民编修先朝旧史！'; },
      scene: function () {
        return '历经近二十年易代战火，康熙初年江南运河终于重通商船、太湖丝市复旺、官绅重修地方志书。承继了前代家史与书库的你，要如何接续这新一轮百年风云？';
      },
      choices: function () {
        return [
          {
            label: '编修《先朝江南人物志》将先辈事迹与传世名著刻入府志永传！',
            costText: '无支出',
            effectText: '文才+2 · 家族+14 · 商誉+4 · 令家族百年名声永不湮灭',
            can: function () { return true; },
            run: function (S, ctx) {
              S.skills.literacy = Math.min(15, (S.skills.literacy || 0) + 2);
              ctx.addReputation(4);
              ctx.delta({ family: 14, mood: 14 });
              recordStance(S, '康熙江南重兴', '编修府志抢录先辈事迹，令家族百年史诗永存');
              ctx.addChronicle('编修江南府志录家族百年史', S.age + '岁太平初定即著录前朝沧桑与家史，垂范后世。');
              return '墨香四溢的新版府志印成那日，你摩挲着先辈的名字，仿佛看见几代江南人在太湖烟波里静静回望。';
            }
          },
          {
            label: '抢抓承平复市先机重开丝茶商路与织坊，再创百年大族繁华！',
            costText: '无支出',
            effectText: '白银+2两 · 商誉+3 · 家族+8',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(3);
              ctx.delta({ silver: 2, family: 8, mood: 12 });
              recordStance(S, '康熙江南重兴', '顺承平复市重振江南丝茶商业，再兴大族基业');
              ctx.addChronicle('康熙复市重振家族丝茶字号', S.age + '岁借承平大势重开运河商路，家业再迎中兴。');
              return '白墙黛瓦重新挂起金字招牌，太湖两岸又闻彻夜机杼声，你的家族在新朝再度昂扬！';
            }
          }
        ];
      }
    },

    // ═══════════════════════════════════════════════════════
    // 九、六大传奇人生巅峰专属大事件（不是人人都遇，唯有登峰造极者方能触发！）
    // ═══════════════════════════════════════════════════════
    {
      id: 'evt_legend_cabinet_grand_secretary',
      tag: '传奇巅峰 · 拜相入阁',
      isHistoryFlood: true,
      priority: 92,
      cond: function (S) { return S.officialRank >= 4; },
      title: function () { return '奉天殿颁诏 · 授文渊阁大学士兼内阁首辅，赐紫禁城骑马！'; },
      scene: function () {
        return '金銮殿上钟鼓齐鸣，你从江南一介寒门青衿一路披荆斩棘、力抗权奸、推行实政，今日终获天子钦点入阁拜相、位居百官之首！天子询问你上任第一件国策为何？';
      },
      choices: function () {
        return [
          {
            label: '力奏减免江南重赋三成、兴修太湖水利，造福桑梓百万黎民！',
            costText: '体魄-4',
            effectText: '家族+20 · 商誉+8 · 永载《明史·贤相名臣传》！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(8);
              ctx.delta({ family: 20, mood: 20, health: -4, silver: 3 });
              recordStance(S, '入阁拜相', '出任内阁首辅力减江南重赋、兴修水利，惠泽万民');
              ctx.addChronicle('拜相入阁减免江南重赋', S.age + '岁位极内阁首辅，奏减江南漕赋、恩泽乡梓，名垂青史！');
              return '御批“准奏”二字落下，苏松常镇数百万百姓焚香叩谢！这一刻，寒窗数十载的清苦尽数化作千秋功业！';
            }
          },
          {
            label: '整饬边备、起用良将、厉行考成法以挽王朝中兴大局！',
            costText: '体魄-5',
            effectText: '政绩+10 · 家族+18 · 白银+2两 · 铁腕中兴名相！',
            can: function () { return true; },
            run: function (S, ctx) {
              S.politicsMerit = (S.politicsMerit || 0) + 10;
              ctx.addReputation(6);
              ctx.delta({ family: 18, mood: 20, health: -5, silver: 2 });
              recordStance(S, '入阁拜相', '执掌内阁厉行考成整饬边备，呕心沥血力挽狂澜');
              ctx.addChronicle('首辅厉行新政力挽朝局', S.age + '岁入阁整军经武、清查积弊，朝野肃然。');
              return '文武百官肃然起敬，你凭一己铁腕撑起王朝半壁江山，史官秉笔赞你“有张江陵遗风”！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_legend_marquis_enfeoff',
      tag: '传奇巅峰 · 封侯拜将',
      isHistoryFlood: true,
      priority: 92,
      cond: function (S) { return (S.militaryRank || 0) >= 6; },
      title: function (S) { return S.gender === '女' ? '凯旋入京 · 敕封江南镇海女帅，三军万民夹道欢呼！' : '大捷凯旋 · 天子亲颁铁券金印，敕封镇海侯爵！'; },
      scene: function () {
        return '铁甲未卸、战袍犹带海风硝烟！你从乡勇小卒一路血战海防与北疆、身经数十战未尝稍退，今日大军凯旋江南，朝廷特颁金印铁券封赏世袭勋衔，三军齐呼万岁！';
      },
      choices: function () {
        return [
          {
            label: '将御赐赏银半数分给阵亡袍泽遗孤，立忠义军魂永传武庙！',
            costText: '无支出',
            effectText: '白银+3两 · 家族+20 · 商誉+8 · 军功+6 · 名载《明史·名将传》',
            can: function () { return true; },
            run: function (S, ctx) {
              S.militaryMerit = (S.militaryMerit || 0) + 6;
              ctx.syncMilitaryRank();
              ctx.addReputation(8);
              ctx.delta({ silver: 3, family: 20, mood: 20 });
              recordStance(S, '封侯拜将', '封赏大典分银抚恤阵亡袍泽，仁勇之名震动天下');
              ctx.addChronicle('封赏大典分银恤袍泽', S.age + '岁位登江南大将封爵，仍念阵亡兄弟，三军泣拜！');
              return '全军将士齐齐单膝跪地虎目含泪！后世谈起东南名将，皆将你的威名与戚继光并列！';
            }
          },
          {
            label: '上表乞赐太湖军屯良田三亩作世袭爵产，保家族百年勋贵根基',
            costText: '无支出',
            effectText: '田亩+3亩 · 白银+2两 · 家族+16 · 勋贵传家！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(5);
              ctx.delta({ land: 3, silver: 2, family: 16, mood: 18 });
              recordStance(S, '封侯拜将', '获颁勋爵与世袭良田，光耀百年将门');
              ctx.addChronicle('封侯获赐世袭良田三亩', S.age + '岁凭赫赫战功开府建牙，奠定百年将门根基。');
              return '金印红契双双落手，昔日江南布衣之后，如今已成名副其实的勋贵将门！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_legend_literary_giant',
      tag: '传奇巅峰 · 一代文宗',
      isHistoryFlood: true,
      priority: 92,
      cond: function (S) {
        return (S.masterpieces && S.masterpieces.some(function (m) { return m.tier >= 3; })) || (S.ladyFame || 0) >= 5;
      },
      title: function () { return '洛阳纸贵 · 你的传世奇书震动大江南北，士林共尊「晚明一代文宗」！'; },
      scene: function (S) {
        var topBook = (S.masterpieces && S.masterpieces[S.masterpieces.length - 1]) ? ('《' + S.masterpieces[S.masterpieces.length - 1].title + '》') : '你的诗文全集';
        return '苏州阊门与南京三山街的书肆外排起长龙——' + topBook + '一经刊行便被争相抢购翻印，连戏台茶楼都在传唱书中名句，京师翰林与江南诗社联名奉你为「当代文宗」！';
      },
      choices: function () {
        return [
          {
            label: '在姑苏创办免费清溪文社扶持寒门青年才俊，令江南文风薪火相传！',
            costText: '无支出',
            effectText: '白银+2两（书坊厚润笔）· 家族+20 · 商誉+8 · 名载《明史·文苑传》！',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(8);
              ctx.delta({ silver: 2, family: 20, mood: 20 });
              recordStance(S, '一代大文豪', '传世奇书洛阳纸贵，创办文社提携后进，公推晚明文宗');
              ctx.addChronicle('公推晚明一代大文豪', S.age + '岁因传世巨著风靡天下，创办文社名垂《明史·文苑传》！');
              return '四方才子名媛云集门下，你的著作数百年后依然摆在世人案头——这便是文字不朽的力量！';
            }
          },
          {
            label: '与书肆总坊定下正版刻印永续分成，名利双收富足一家',
            costText: '无支出',
            effectText: '白银+4两 · 商誉+5 · 家族+14',
            can: function () { return true; },
            run: function (S, ctx) {
              ctx.addReputation(5);
              ctx.delta({ silver: 4, family: 14, mood: 18 });
              recordStance(S, '一代大文豪', '传世名著风行江南书肆，凭才华名利双收');
              ctx.addChronicle('传世奇书畅销获厚润笔', S.age + '岁名著洛阳纸贵，书坊奉上四两正版润笔雪花银！');
              return '谁说读书写字不能发家？你凭一枝妙笔挣回四两雪花官银与百年清名！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_legend_sea_merchant_king',
      tag: '传奇巅峰 · 海上商王',
      isHistoryFlood: true,
      priority: 92,
      cond: function (S) {
        var netW = (S.silver || 0) + (S.copper || 0) / 1000 + (S.land || 0) * 0.8 - (S.debt || 0);
        return (S.route === 'merchant' || S.route === 'venture') && (S.ventureScale >= 5 || (netW >= 48 && S.reputation >= 16));
      },
      title: function () { return '富甲江南 · 葡萄牙与吕宋海商齐赴太湖求签丝茶大盟约！'; },
      scene: function () {
        return '你的字号旗帜已插遍运河两岸与东南海港！连澳门佛郎机番商与日本长崎大商都派特使携带成箱西洋银元登门，愿与你签下五年独家湖丝瓷茶大约，江湖人已暗称你为「当代沈万三」！';
      },
      choices: function () {
        return [
          {
            label: '签下四海大盟约并慷慨捐建江南十座石桥义仓，富而好礼免遭忌惮！',
            costText: '无支出',
            effectText: '白银+5两 · 家族+20 · 商誉+8 · 享优免礼遇！名载江南商史',
            can: function () { return true; },
            run: function (S, ctx) {
              S.taxExempt = true;
              ctx.addReputation(8);
              ctx.delta({ silver: 5, family: 20, mood: 20 });
              recordStance(S, '海上商王', '主盟四海丝茶贸易并捐建十桥义仓，尊为江南首富大善人');
              ctx.addChronicle('主盟四海丝茶成江南首富', S.age + '岁统领海内外商约并修桥设仓，获赐优免、富甲吴越！');
              return '商通四海而不忘桑梓！官府嘉奖你“富而好仁”特免本户杂役，江南十座青石桥刻满你的善名！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_legend_master_craftsman',
      tag: '传奇巅峰 · 天工宗师',
      isHistoryFlood: true,
      priority: 92,
      cond: function (S) { return S.route === 'craft' && (S.skills.craft || 0) >= 13 && (S.reputation || 0) >= 14; },
      title: function (S) { return S.gender === '女' ? '姑苏织造大典 · 你的绝世顾绣屏风入藏紫禁城，尊为一代绣圣！' : '天工开物 · 你的绝艺花楼织机与水车图样风行江南，尊为一代天工巨匠！'; },
      scene: function () {
        return '数十年如一日在木屑丝缕间呕心沥血，你改良的巧艺终于震动了整个江南！织造衙门与工部主事亲自登门拓印你的图样与绝技，四方千百匠徒皆拜服于门下。';
      },
      choices: function () {
        return [
          {
            label: '将毕生心血图样刻版传授天下工匠，不私藏绝艺留名百工史！',
            costText: '无支出',
            effectText: '白银+3两 · 家族+20 · 商誉+8 · 享匠户优免 · 传世宗师！',
            can: function () { return true; },
            run: function (S, ctx) {
              S.taxExempt = true;
              ctx.addReputation(8);
              ctx.delta({ silver: 3, family: 20, mood: 20 });
              recordStance(S, '一代天工巨匠', '公开毕生绝艺图样惠及天下百工，尊为江南一代宗师');
              ctx.addChronicle('绝艺传世尊为一代天工宗师', S.age + '岁公开匠作秘图造福天下百工，朝廷免除匠籍折银并赐厚赏！');
              return '工部奏准永免你户世袭班匠折银并颁赏官银三两！从此江南百工皆奉你为祖师级大宗师！';
            }
          }
        ];
      }
    },
    {
      id: 'evt_legend_immortal_healer',
      tag: '传奇巅峰 · 太湖医仙',
      isHistoryFlood: true,
      priority: 92,
      cond: function (S) { return S.route === 'daoist' && (S.daoLevel || 0) >= 22; },
      title: function () { return '江南大疫平息 · 你以毕生道医良方活人过万，四乡共尊「太湖医仙」！'; },
      scene: function () {
        return '一场凶险的春夏温疫席卷太湖七十二峰，城里医馆束手无策！你背着药篓走遍村圩，以多年苦修的本草奇方与导引吐纳之术硬生生遏住了疫势，数以万计百姓得以生还！';
      },
      choices: function () {
        return [
          {
            label: '将避瘟良方刻石立于太湖渡口免费传世，自归青山潜修羽化',
            costText: '体魄-3',
            effectText: '道行+4 · 寿数大增 · 家族+20 · 享优免 · 永传江南活神仙佳话！',
            can: function () { return true; },
            run: function (S, ctx) {
              S.daoLevel += 4;
              S.taxExempt = true;
              S.deathAge = Math.max(S.deathAge, 90);
              ctx.addReputation(8);
              ctx.delta({ family: 20, mood: 20, health: -3, silver: 2 });
              recordStance(S, '太湖医仙', '大疫中以奇方活人过万并刻石传方，尊为太湖医仙');
              ctx.addChronicle('刻石传避瘟奇方尊为太湖医仙', S.age + '岁平息太湖大疫活人无数，百姓立碑尊称「太湖医仙」！');
              return '青石碑上的药方救活了一代又一代江南人，而你飘然拂袖重归白云深处，鹤发童颜、笑傲烟霞！';
            }
          }
        ];
      }
    }
  ];

  var api = {
    HISTORY_EVENTS: HISTORY_EVENTS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_HISTORY_EVENTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
