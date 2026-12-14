(function () {
  'use strict';

  var DATA = window.MING_V1_DATA;
  var STATE = window.MING_V1_STATE;
  var SIM = window.MING_V1_SIM;
  var ART = window.MING_V1_ART;

  var initialName = DATA.randomName('男', 'setup-init-' + Math.floor(Math.random() * 99999));

  var ui = {
    view: 'setup', // 'setup' | 'play'
    setup: {
      gender: 'random', // 'random' | '男' | '女'
      traitId: 'random', // 'random' | trait id
      originId: 'tenant',
      startMode: 'childhood',
      surname: initialName.surname,
      givenName: initialName.givenName
    },
    sideTab: 'cast', // 'cast' | 'skills' | 'ledger' | 'chronicle'
    matchModalOpen: false,
    pivotModalOpen: false,
    visitModalOpen: false,
    bookModalOpen: false,
    bookDraft: {
      genreId: 'drama',
      title: ''
    },
    matchFeedback: '',
    babyRenamedNotice: '',
    heirOpts: {
      childIndex: 0,
      startMode: 'childhood',
      gender: '男'
    }
  };

  var S = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stageLabel(st) {
    if (st === 'childhood') return '幼年成长';
    if (st === 'choose_route') return '十六立身';
    if (st === 'youth') return '青年成业';
    if (st === 'adult') return '壮年持家';
    if (st === 'elder') return '晚年晚晴';
    return '一生落幕';
  }

  function statusClass(val) {
    if (val < 35) return 'warn';
    if (val < 65) return 'thin';
    return 'good';
  }

  function renderDeltaChips(before, after) {
    if (!before || !after) return '';
    var items = [
      { label: '银', diff: (after.silver || 0) - (before.silver || 0), unit: '两' },
      { label: '钱', diff: (after.copper || 0) - (before.copper || 0), unit: '文' },
      { label: '米', diff: (after.rice || 0) - (before.rice || 0), unit: '石' },
      { label: '田', diff: (after.land || 0) - (before.land || 0), unit: '亩' },
      { label: '债', diff: Math.round(((after.debt || 0) - (before.debt || 0)) * 2) / 2, unit: '两', invert: true },
      { label: '体魄', diff: (after.health || 0) - (before.health || 0), unit: '' },
      { label: '心气', diff: (after.mood || 0) - (before.mood || 0), unit: '' },
      { label: '家族', diff: (after.family || 0) - (before.family || 0), unit: '' }
    ];
    if (before.affection != null && after.affection != null) {
      items.push({ label: '情分', diff: after.affection - before.affection, unit: '' });
    }
    var chips = items.filter(function (x) { return x.diff !== 0; }).map(function (x) {
      var good = x.invert ? x.diff < 0 : x.diff > 0;
      var sign = x.diff > 0 ? '+' : '';
      return '<span class="delta-chip ' + (good ? 'pos' : 'neg') + '">' + x.label + sign + x.diff + x.unit + '</span>';
    });
    return chips.length ? ('<div class="delta-chips">' + chips.join('') + '</div>') : '';
  }

  function stageNarrative(S) {
    var era = DATA.formatMingYear(S.adYear);
    var sea = DATA.getSeason(S.seasonIdx || 0);
    if (S.stage === 'childhood') {
      if (S.age <= 2) return era + '，' + S.fullName + '降生于江南一户' + S.originName + '。灶下柴烟袅袅，屋梁挂着几串干菜，全家正盘算着如何把你安稳养大。';
      if (S.age <= 8) return era + '，你已' + S.age + '岁，正是开蒙认字或初学手艺的好年纪。' + (S.carryNote || '长辈看着你渐长，盘算着给你铺哪块立身底子（16岁立身起将开启一年四季逐季推进）。');
      if (S.age <= 14) return era + '，你已' + S.age + '岁，懂事伶俐，每程享 3 点精力，可趁少年时光磨出立身底子。';
      return era + '，你已十五岁（' + (S.gender === '女' ? '将及笄' : '将成丁入黄册') + '），明年春季就要真正择路立身、踏入大明四季风云。';
    }
    if (S.stage === 'choose_route') {
      return era + '·春季，' + S.fullName + '已十六岁！' + (S.carryNote ? (S.carryNote + ' ') : '') + '少年底子已打下（识字' + S.skills.literacy + ' · 手艺' + S.skills.craft + ' · 农事' + S.skills.farm + ' · 持家' + S.skills.chore + ' · 武艺' + S.skills.martial + '），今朝立身，你先踏上哪一条江南活路？无论安稳烟火还是封侯拜相、著书传世，皆由你亲手抉择！';
    }
    if (S.stage === 'youth') {
      var spouseHint = (S.spouse && S.spouse.alive) ? ('与' + S.spouse.name + '携手共济，') : (S.age >= 20 ? '年过二十已可托媒议亲（也可自在独身），' : '');
      return era + ' · ' + sea.badge + '（' + sea.fullName + '），你' + S.age + '岁，正走在「' + S.routeName + '」的青年立身期。' + spouseHint + sea.desc;
    }
    if (S.stage === 'adult') {
      var homeHint = (S.spouse && S.spouse.alive)
        ? ('家中与' + S.spouse.name + '相伴（' + S.spouse.age + '岁，情分 ' + S.spouse.affection + '/100）' + (S.children.length ? ('，膝下育有 ' + S.children.length + ' 名儿女') : '，尚在二人世界') + '。')
        : '你眼下独行自在，全副心气尽可押在志业、著书、交游名流或择伴成家上。';
      return era + ' · ' + sea.badge + '（' + sea.fullName + '），你已' + S.age + '岁。' + homeHint + sea.desc;
    }
    if (S.stage === 'elder') {
      return era + ' · ' + sea.badge + '（' + sea.fullName + '），你已' + S.age + '岁，步入江南晚晴。' + (S.health >= 75 ? '老当益壮每季犹有 3 点充裕精力：著书传世、续冲大比、置田传家或泛舟游山水皆可从容为之！' : '岁数渐高，宜品茶将养、整理毕生著述与家业，将这一世沧桑传予后人。');
    }
    return '';
  }

  function renderTopbar() {
    var el = document.getElementById('topbar');
    if (ui.view === 'setup' || !S) {
      el.innerHTML =
        '<div class="topbar-inner">' +
          '<div class="topbar-row">' +
            '<div class="brand">明·江南一生 <span class="brand-seal">v4.0</span></div>' +
            '<div class="top-meta">大明史诗模拟 · 一年四季流年 · 真科举大比 · 12位历史名流 · 著书立说与六大传奇</div>' +
            '<div class="top-actions">' +
              '<a class="btn-ghost" href="../index.html" style="text-decoration:none">项目主页</a>' +
              '<a class="btn-ghost" href="../ming-demo/" style="text-decoration:none">旧版 Demo</a>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    var budget = SIM.getPendingBudget(S);
    var debtHtml = S.debt > 0 ? '<span class="hud-pill warn">债 <b>' + S.debt + '两</b></span>' : '';
    var apHtml = (S.stage !== 'choose_route' && S.stage !== 'death')
      ? '<span class="hud-pill ap-pill" title="' + esc(SIM.apReason(S)) + '">可用精力 <b>' + budget.remainAp + ' / ' + S.apMax + '</b></span>'
      : '';
    var sea = DATA.getSeason(S.seasonIdx || 0);
    var seaPill = (S.stage !== 'childhood' && S.stage !== 'death')
      ? '<span class="season-pill">' + esc(sea.badge) + ' · ' + esc(sea.fullName) + '</span>'
      : '';

    el.innerHTML =
      '<div class="topbar-inner">' +
        '<div class="topbar-row">' +
          '<div class="brand">明·江南一生 <span class="brand-seal">第' + S.generation + '代</span></div>' +
          '<div class="top-meta">' +
            '<strong>' + esc(S.fullName) + ' · ' + S.age + '岁 · ' + esc(STATE.identityLabel(S)) + '</strong>' +
            (S.traitName ? '<span class="trait-pill">' + esc(S.traitName) + '</span>' : '') +
            seaPill +
            '<span>' + esc(DATA.formatMingYear(S.adYear)) + '</span>' +
            '<span>· ' + esc(stageLabel(S.stage)) + '</span>' +
          '</div>' +
          '<div class="top-actions">' +
            '<button class="btn-ghost" data-ui="go-setup">新开人生</button>' +
            '<a class="btn-ghost" href="../index.html" style="text-decoration:none">主页</a>' +
          '</div>' +
        '</div>' +
        '<div class="hud-strip">' +
          '<span class="hud-pill">银 <b>' + S.silver + '两</b></span>' +
          '<span class="hud-pill info">钱 <b>' + S.copper + '文</b></span>' +
          '<span class="hud-pill">米 <b>' + S.rice + '石</b></span>' +
          '<span class="hud-pill">田 <b>' + S.land + '亩</b></span>' +
          debtHtml +
          '<span class="hud-pill ' + statusClass(S.health) + '">体魄 <b>' + S.health + '</b></span>' +
          '<span class="hud-pill ' + statusClass(S.mood) + '" title="高心气（≥80）提升应试与交锋成算；低心气（<35）损 1 点精力">心气 <b>' + S.mood + '</b></span>' +
          '<span class="hud-pill">家族 <b>' + S.family + '</b></span>' +
          apHtml +
        '</div>' +
      '</div>';
  }

  function renderSetupView() {
    var saved = STATE.loadState();
    var savedBar = '';
    if (saved.ok) {
      savedBar =
        '<div class="turn-recap" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:0">' +
          '<div><strong>检测到本地存档</strong><div style="color:var(--muted);font-size:.8rem">' + esc(saved.summary) + '</div></div>' +
          '<div style="display:flex;gap:8px">' +
            '<button class="btn-primary" data-ui="resume-save" style="padding:8px 18px;font-size:.84rem">读档继续 →</button>' +
            '<button class="btn-ghost" data-ui="clear-save">清除存档</button>' +
          '</div>' +
        '</div>';
    } else if (saved.msg) {
      savedBar = '<div class="corrupt-notice">' + esc(saved.msg) + '</div>';
    }

    var genderOpts = [
      { id: 'random', title: '随机投胎', sub: '听凭天命降生为男儿或女子' },
      { id: '男', title: '男子开局', sub: '可走科举功名、商号、机坊、修道、抗倭等 7 路' },
      { id: '女', title: '女子开局', sub: '可走闺塾诗社才女、织坊女东家、女冠、巾帼乡勇等 7 路' }
    ];
    var startOpts = [
      { id: 'childhood', title: '从 1 岁出生（推荐）', sub: '7 程幼年成长（1/6/8/10/12/14/15岁，每程 3 点精力），16 岁起进入一年四季流年' },
      { id: 'establishment', title: '直接从 16 岁立身', sub: '跳过幼年，直接从十六岁春季踏入一年四季大明风云' }
    ];

    var html = '<section class="panel setup-hero">' +
      savedBar +
      '<div class="setup-kicker">JIANGNAN EPIC · 嘉靖至清初 · 四季流年与传奇人生</div>' +
      '<h1 class="setup-title">凡人烟火，亦或青史留名。</h1>' +
      '<p class="setup-sub">在嘉靖抗倭、隆庆开关、张居正变法、壬辰援朝、东林党争与甲申国变的百年洪流里，一年四季细品柴米姻缘；凭你的每一次抉择与机制概率，既可安稳守灶终老，亦可结交历史名流、著书传世、封侯拜相，把自己的名字写进《明史·列传》。</p>';

    html += '<div class="setup-block"><h3>一、择定降生性别与家族姓名</h3><div class="seg-row" style="margin-bottom:10px">';
    genderOpts.forEach(function (g) {
      html += '<button class="seg-btn' + (ui.setup.gender === g.id ? ' active' : '') + '" data-setup-gender="' + g.id + '">' +
        '<strong>' + esc(g.title) + '</strong><small>' + esc(g.sub) + '</small></button>';
    });
    html += '</div>' +
      '<div class="name-row">' +
        '<label class="name-field"><span>姓氏</span><input id="input-surname" maxlength="2" value="' + esc(ui.setup.surname) + '" aria-label="姓氏"></label>' +
        '<label class="name-field"><span>名字</span><input id="input-given" class="given" maxlength="4" value="' + esc(ui.setup.givenName) + '" aria-label="名字"></label>' +
        '<button class="btn-ghost" data-ui="roll-name">随机江南雅名</button>' +
      '</div></div>';

    html += '<div class="setup-block"><h3>二、择定主角性情底色（影响谋生增益与事件隐藏专属选项）</h3><div class="trait-grid">';
    html += '<button class="origin-card' + (ui.setup.traitId === 'random' ? ' active' : '') + '" data-setup-trait="random">' +
      '<span class="tag">随缘天性</span>' +
      '<strong>随机性情（推荐）</strong>' +
      '<p>听凭天命赋予六种江南人物性情之一，每一世皆有不同际遇解法。</p>' +
    '</button>';
    (DATA.TRAITS || []).forEach(function (t) {
      html += '<button class="origin-card' + (ui.setup.traitId === t.id ? ' active' : '') + '" data-setup-trait="' + t.id + '">' +
        '<span class="tag">' + esc(t.tag) + '</span>' +
        '<strong>' + esc(t.name) + '</strong>' +
        '<p>' + esc(t.short) + '</p>' +
      '</button>';
    });
    html += '</div></div>';

    html += '<div class="setup-block"><h3>三、择定初代出生家世（明代民籍 / 军籍 / 匠籍）</h3><div class="origin-grid">';
    DATA.ORIGINS.forEach(function (o) {
      html += '<button class="origin-card' + (ui.setup.originId === o.id ? ' active' : '') + '" data-setup-origin="' + o.id + '">' +
        '<span class="tag">' + esc(o.registry) + '</span>' +
        '<strong>' + esc(o.name) + '</strong>' +
        '<p>' + esc(o.desc) + '</p>' +
        '<div class="res">银' + o.start.silver + '两 · 钱' + o.start.copper + '文 · 米' + o.start.rice + '石 · 田' + o.start.land + '亩' + (o.start.debt ? (' · 债' + o.start.debt + '两') : '') + '</div>' +
      '</button>';
    });
    html += '</div></div>';

    html += '<div class="setup-block"><h3>四、择定启程年纪</h3><div class="seg-row">';
    startOpts.forEach(function (st) {
      html += '<button class="seg-btn' + (ui.setup.startMode === st.id ? ' active' : '') + '" data-setup-start="' + st.id + '">' +
        '<strong>' + esc(st.title) + '</strong><small>' + esc(st.sub) + '</small></button>';
    });
    html += '</div></div>';

    html += '<div class="setup-footer">' +
      '<button class="btn-primary" data-ui="start-new">开启这一世江南人生 →</button>' +
      '<span style="font-size:.8rem;color:var(--muted)">自动保存至浏览器本地 · 严格三币守恒 · 八路完整阶梯</span>' +
    '</div></section>';

    return html;
  }

  function renderSidePanel() {
    var tabs = [
      { id: 'cast', label: '人物羁绊' },
      { id: 'skills', label: '能力阶梯' },
      { id: 'ledger', label: '流水账本' },
      { id: 'chronicle', label: '平生纪事' }
    ];
    var h = '<aside class="panel side-panel"><div class="tabs" role="tablist">';
    tabs.forEach(function (t) {
      h += '<button class="tab-btn' + (ui.sideTab === t.id ? ' active' : '') + '" role="tab" aria-selected="' + (ui.sideTab === t.id ? 'true' : 'false') + '" data-tab="' + t.id + '">' + t.label + '</button>';
    });
    h += '</div><div class="side-body" id="side-body">';

    if (ui.sideTab === 'cast') {
      if (S.spouse && S.spouse.alive) {
        var aff = S.spouse.affection || 60;
        var affLabel = aff >= 85 ? '琴瑟和鸣' : (aff >= 75 ? '举案齐眉·增收+80' : (aff >= 55 ? '相敬如宾' : '待多关怀'));
        h += '<div class="npc-card highlight">' +
          '<div class="npc-head"><strong>' + (S.gender === '女' ? '夫君' : '妻室') + ' · ' + esc(S.spouse.name) + '（' + (S.spouse.age || S.age) + '岁）</strong><span>' + esc(S.spouse.trait) + '</span></div>' +
          '<p>' + esc(S.spouse.personality) + '</p>' +
          '<div style="display:flex;justify-content:space-between;font-size:.72rem;margin-top:6px"><span>夫妻情分 · ' + affLabel + '</span><b>' + aff + '/100</b></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + aff + '%"></div></div>' +
        '</div>';
      } else if (S.spouse && !S.spouse.alive) {
        h += '<div class="npc-card"><div class="npc-head"><strong>故去伴侣 · ' + esc(S.spouse.name) + '</strong><span>已辞世（享年' + S.spouse.age + '岁）</span></div>' +
          '<p>昔年相扶多年已先你而去；余生可清静独守，亦可托亲友再寻伴侣。</p></div>';
      } else {
        h += '<div class="npc-card"><div class="npc-head"><strong>婚室状况</strong><span>未婚</span></div>' +
          '<p>' + (S.age >= 20 ? '已至适婚年纪，可随时托媒相看选伴，也可自在独身一生。' : '尚未及婚龄，待年满二十即可相看议亲。') + '</p></div>';
      }

      if (S.children.length) {
        S.children.forEach(function (c) {
          var cAge = Math.max(0, S.age - (c.bornAge || S.age));
          var pCls = c.personalityId === 'wayward' ? 'kid-trait-pill warn' : 'kid-trait-pill';
          var pBadge = c.personalityName ? ('<span class="' + pCls + '">' + esc(c.personalityName) + '</span>') : '';
          h += '<div class="npc-card highlight">' +
            '<div class="npc-head"><strong>' + (c.adopted ? (c.sex === '女' ? '过继嗣女' : '过继嗣子') : (c.sex === '男' ? '爱子' : '爱女')) + ' · ' + esc(c.name) + ' ' + pBadge + '</strong><span>' + cAge + '岁 · ' + esc(c.sex) + '</span></div>' +
            '<p>近况：' + esc(c.aspiration || '成长中') + (c.personalityId === 'wayward' ? '（可登门拜访耐心规劝引导）' : '') + '</p>' +
          '</div>';
        });
      }

      if (S.arcs) {
        var arcRows = [];
        if (S.arcs.courtship && S.arcs.courtship.metName && (!S.spouse || !S.spouse.alive)) {
          arcRows.push('<strong>河埠初缘 · ' + esc(S.arcs.courtship.metName) + '</strong>：相看议亲时成算+16%，新婚情分更高。');
        }
        if (S.arcs.poorScholar && S.arcs.poorScholar.status !== 'resolved') {
          var psNote = S.arcs.poorScholar.status === 'rejected' ? '当年冷待的寒士远去未归，或有余波' : '昔年雨夜相助的赶考举子尚未回音';
          arcRows.push('<strong>旧缘伏笔 · 许清风</strong>：' + psNote + '。');
        }
        if (S.arcs.heirloom && S.arcs.heirloom.status === 'kept') {
          arcRows.push('<strong>传家秘宝 · ' + esc(S.arcs.heirloom.item || '太湖青玉印') + '</strong>：秘藏箱底，静待识货旧族寻访（可传下代）。');
        }
        if (S.arcs.rival && S.arcs.rival.status !== 'resolved') {
          var rvNote = S.arcs.rival.status === 'evidence' ? '箱底暗留实证画押，静待靠山倒台清算' : '与赵家恶霸结下梁子，终须清算';
          arcRows.push('<strong>强邻旧账 · 赵虎</strong>：' + rvNote + '（可跨代清算）。');
        }
        if (arcRows.length) {
          h += '<div class="npc-card arc-card"><div class="npc-head"><strong>因果伏笔与秘藏</strong><span>' + arcRows.length + ' 条未了</span></div>' +
            arcRows.map(function (r) { return '<p style="margin-top:4px">' + r + '</p>'; }).join('') +
          '</div>';
        }
      }

      // 历史名流故交卡片
      var metFigIds = Object.keys(S.historicalFriends || {}).filter(function (fid) {
        return S.historicalFriends[fid] && S.historicalFriends[fid].affinity > 0;
      });
      if (metFigIds.length) {
        h += '<div class="npc-card fig-card"><div class="npc-head"><strong>大明历史名流故交</strong><span>' + metFigIds.length + ' 位</span></div>' +
          metFigIds.map(function (fid) {
            var fObj = DATA.getHistoricalFigure(fid);
            var affV = S.historicalFriends[fid].affinity;
            if (!fObj) return '';
            var tLbl = affV >= 75 ? '莫逆之交' : (affV >= 45 ? '忘年知交' : '已有交情');
            return '<p style="margin-top:3px"><b>' + esc(fObj.name) + '</b>（' + esc(fObj.title) + '）· ' + tLbl + ' ' + affV + '/100</p>';
          }).join('') +
        '</div>';
      }

      // 传世名著与家族书库
      if ((S.masterpieces && S.masterpieces.length) || (S.familyLibrary && S.familyLibrary.length) || S.workInProgress) {
        var bLines = [];
        if (S.workInProgress) {
          bLines.push('<p style="margin-top:3px"><b>在撰书稿：</b>《' + esc(S.workInProgress.title) + '》（' + S.workInProgress.progress + '/' + S.workInProgress.maxProgress + '季' + (S.workInProgress.prefaceBy ? (' · ' + esc(S.workInProgress.prefaceBy) + '作序') : '') + '）</p>');
        }
        (S.masterpieces || []).forEach(function (m) {
          bLines.push('<p style="margin-top:3px"><b>本世名著：</b>《' + esc(m.title) + '》· ' + esc(m.tierLabel) + (m.annualRoyalty ? ('（年税+' + m.annualRoyalty + '文）') : '') + '</p>');
        });
        (S.familyLibrary || []).forEach(function (lb) {
          bLines.push('<p style="margin-top:3px"><b>祖传典籍：</b>《' + esc(lb.title) + '》（第' + lb.gen + '代' + esc(lb.author) + '著 · ' + esc(lb.tierLabel) + '）</p>');
        });
        h += '<div class="npc-card highlight"><div class="npc-head"><strong>传世名著与家族书库</strong><span>' + ((S.masterpieces || []).length + (S.familyLibrary || []).length) + ' 部</span></div>' + bLines.join('') + '</div>';
      }

      // 历史洪流亲历立场
      if (S.historyStances && S.historyStances.length) {
        h += '<div class="npc-card arc-card"><div class="npc-head"><strong>亲历历史洪流足迹</strong><span>' + S.historyStances.length + ' 桩</span></div>' +
          S.historyStances.slice(-4).map(function (st) {
            return '<p style="margin-top:3px"><b>' + esc(st.title) + '：</b>' + esc(st.stance) + '</p>';
          }).join('') +
        '</div>';
      }

      if (S.cast.father) {
        var f = S.cast.father;
        h += '<div class="npc-card"><div class="npc-head"><strong>' + esc(f.role) + (f.alive && f.age ? ('（' + f.age + '岁）') : '') + '</strong><span>' + esc(f.status) + (f.alive && f.bond != null ? (' · 情分' + f.bond) : '') + '</span></div><p>' + esc(f.note) + '</p></div>';
      }
      if (S.cast.mother) {
        var m = S.cast.mother;
        h += '<div class="npc-card"><div class="npc-head"><strong>' + esc(m.role) + (m.alive && m.age ? ('（' + m.age + '岁）') : '') + '</strong><span>' + esc(m.status) + (m.alive && m.bond != null ? (' · 情分' + m.bond) : '') + '</span></div><p>' + esc(m.note) + '</p></div>';
      }
      if (S.cast.brother) {
        var b = S.cast.brother;
        h += '<div class="npc-card"><div class="npc-head"><strong>' + esc(b.role) + (b.alive && b.age ? ('（' + b.age + '岁）') : '') + '</strong><span>' + esc(b.status) + (b.alive && b.bond != null ? (' · 情分' + b.bond) : '') + '</span></div><p>' + esc(b.note) + '</p></div>';
      }
      var p = S.cast.peer;
      h += '<div class="npc-card"><div class="npc-head"><strong>' + esc(p.role) + ' · ' + esc(p.name) + '</strong><span>情谊 ' + p.trust + '</span></div><p>平行人生：' + esc(p.track) + '。' + esc(p.note) + '</p></div>';
    } else if (ui.sideTab === 'skills') {
      var traitObj = DATA.getTrait(S.traitId);
      if (traitObj) {
        h += '<div class="npc-card arc-card"><div class="npc-head"><strong>性情底色 · ' + esc(traitObj.name) + '</strong><span>' + esc(traitObj.tag) + '</span></div><p>' + esc(traitObj.desc) + '</p></div>';
      }
      var wealth = STATE.computeWealthTier(S);
      h += '<div class="npc-card highlight"><div class="npc-head"><strong>当前家境 · ' + esc(wealth.label) + '</strong><span>' + esc(S.registry) + '</span></div><p>' + esc(wealth.note) + (S.taxExempt ? '（已享田赋与丁役优免）' : '') + '</p></div>';

      var ladder = DATA.getRouteLadder(S);
      if (ladder) {
        h += '<div class="npc-card"><div class="npc-head"><strong>' + esc(ladder.label) + '</strong><span>第 ' + ladder.tier + '/' + ladder.maxTier + ' 阶</span></div>' +
          '<p>当前：<b>' + esc(ladder.current) + '</b><br>' + esc(ladder.next) + '</p>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + ladder.pct + '%"></div></div></div>';
      }

      if (S.examSchool) {
        h += '<div class="npc-card"><div class="npc-head"><strong>科举师承与保结</strong><span>' + esc(S.examSchool) + '</span></div><p>' +
          (S.examTier >= 6 ? ('已登进士仕途 · 累计政绩 ' + (S.politicsMerit || 0)) : (S.examBondedForTier === S.examTier ? '本关报名保结已备齐，待开考季即可进场' : '下关赴考前须先托廪保办妥保结')) +
        '</p></div>';
      }

      var sks = [
        { name: '识字 / 文才', val: S.skills.literacy, max: 15 },
        { name: '手艺 / 织绣', val: S.skills.craft, max: 15 },
        { name: '农事 / 耕织', val: S.skills.farm, max: 15 },
        { name: '持家 / 算账（省日常费）', val: S.skills.chore, max: 15 },
        { name: '武艺 / 胆识', val: S.skills.martial, max: 15 },
        { name: '商誉 / 乡望', val: S.reputation, max: 30 }
      ];
      sks.forEach(function (sk) {
        var pct = Math.min(100, Math.round((sk.val / sk.max) * 100));
        h += '<div class="skill-row"><div class="skill-top"><span>' + sk.name + '</span><b>' + sk.val + ' / ' + sk.max + '</b></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div></div>';
      });
    } else if (ui.sideTab === 'ledger') {
      if (!S.ledger.length) {
        h += '<p style="font-size:.8rem;color:var(--muted)">尚无流水入账，完成第一程后将在此逐笔列明三币守恒明细。</p>';
      } else {
        S.ledger.slice(0, 35).forEach(function (item) {
          h += '<div class="ledger-item">' +
            '<strong>' + item.age + '岁 · ' + esc(item.label) + '</strong>' +
            '<div class="bal">银 ' + item.before.silver + '→' + item.after.silver + ' ｜ 钱 ' + item.before.copper + '→' + item.after.copper + ' ｜ 米 ' + item.before.rice + '→' + item.after.rice + ' ｜ 田 ' + item.before.land + '→' + item.after.land + '</div>' +
            (item.note ? '<div class="note">' + esc(item.note) + '</div>' : '') +
          '</div>';
        });
      }
    } else {
      S.chronicle.slice().reverse().forEach(function (ch) {
        h += '<div class="chronicle-item">' +
          '<span class="age">' + ch.age + '岁 · ' + esc(DATA.formatMingYear(ch.adYear)) + '</span>' +
          '<strong>' + esc(ch.title) + '</strong>' +
          '<p>' + esc(ch.detail) + '</p>' +
        '</div>';
      });
    }

    h += '</div></aside>';
    return h;
  }

  function renderDeathMain() {
    var ds = S.deathSummary;
    var kids = S.children || [];
    if (kids.length > 0 && ui.heirOpts.childIndex >= kids.length) {
      ui.heirOpts.childIndex = 0;
    }
    var parentWord = S.gender === '女' ? '先母' : '先父';
    var h = '<div class="death-box">' +
      '<div class="setup-kicker">' + esc(ds.badge || 'LIFE CHRONICLE · 一生落幕') + '</div>' +
      '<h2 class="death-headline">' + esc(ds.headline) + '</h2>' +
      '<p style="color:var(--muted);margin-bottom:14px">' + esc(ds.body) + '</p>';

    if (ds.mingHistoryBio && ds.mingHistoryBio.length) {
      h += '<div class="ming-history-scroll"><h4>《明史 · ' + esc(S.fullName) + '列传》</h4>' +
        ds.mingHistoryBio.map(function (para) { return '<p>' + esc(para) + '</p>'; }).join('') +
      '</div>';
    }

    if (S.lastTurnSummary) {
      var lts = S.lastTurnSummary;
      h += '<div class="turn-recap"><h4>临终末程记事（' + lts.fromAge + '岁 → ' + lts.toAge + '岁）</h4>' +
        renderDeltaChips(lts.before, lts.after) +
        '<ul>' + lts.logs.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>' +
        (lts.econNotes && lts.econNotes.length ? ('<div class="econ-line">' + esc(lts.econNotes.join(' ｜ ')) + '</div>') : '') +
      '</div>';
    }

    h += '<div class="turn-recap"><h4>身后实存家底（严格守恒 · 无评分排名）</h4>' +
      '<div style="font-family:var(--mono);font-size:.86rem;color:var(--ink)">白银 ' + S.silver + ' 两 · 铜钱 ' + S.copper + ' 文 · 存米 ' + S.rice + ' 石 · 田产 ' + S.land + ' 亩' + (S.debt > 0 ? (' · 旧债 ' + S.debt + ' 两') : ' · 无负债') + '</div></div>';

    h += '<div class="section-bar"><h3>《' + esc(S.surname) + '氏家族世系简谱》</h3><small>累计 ' + S.lineageHistory.length + ' 代</small></div><div class="lineage-grid">';
    S.lineageHistory.forEach(function (row) {
      h += '<div class="lineage-row"><strong>第 ' + row.generation + ' 代 · ' + esc(row.fullName || '') + '（' + esc(row.gender) + '）· ' + esc(row.identity) + '</strong>' +
        '<div style="color:var(--muted);font-size:.76rem">' + esc(DATA.formatMingYear(row.birthAdYear)) + ' – ' + esc(DATA.formatMingYear(row.deathAdYear)) + '（享年 ' + row.deathAge + ' 岁）｜ ' + esc(row.estateText) + '</div></div>';
    });
    h += '</div>';

    h += '<div class="section-bar"><h3>开启第 ' + (S.generation + 1) + ' 代传承</h3><small>真实承继姓名、家底与历史年代</small></div>';

    if (kids.length > 0) {
      h += '<div class="seg-row" style="margin-bottom:12px">';
      kids.forEach(function (c, idx) {
        h += '<button class="seg-btn' + (ui.heirOpts.childIndex === idx ? ' active' : '') + '" data-heir-child="' + idx + '">' +
          '<strong>传予 · ' + esc(S.surname + c.name) + '（' + esc(c.sex) + '）</strong>' +
          '<small>' + esc(c.aspiration || '承家后辈') + (kids.length >= 2 ? '（诸子析产承半数家底）' : '（独承全部家底）') + '</small></button>';
      });
      h += '</div>';
    } else {
      h += '<p style="font-size:.82rem;color:var(--muted);margin-bottom:8px">本代未育子嗣，将由宗族旁支贤嗣承祧接手本房家业，可自选承嗣人性别：</p>' +
        '<div class="seg-row" style="margin-bottom:12px">' +
          '<button class="seg-btn' + (ui.heirOpts.gender === '男' ? ' active' : '') + '" data-heir-gender="男"><strong>旁支继子（男）</strong><small>由族中贤侄承祧立户</small></button>' +
          '<button class="seg-btn' + (ui.heirOpts.gender === '女' ? ' active' : '') + '" data-heir-gender="女"><strong>旁支嗣女（女）</strong><small>由族中贤女承业持家</small></button>' +
        '</div>';
    }

    h += '<div class="seg-row" style="margin-bottom:16px">' +
      '<button class="seg-btn' + (ui.heirOpts.startMode === 'childhood' ? ' active' : '') + '" data-heir-start="childhood"><strong>从 1 岁重开第 ' + (S.generation + 1) + ' 代幼年</strong><small>亲历下一代成长与开蒙</small></button>' +
      '<button class="seg-btn' + (ui.heirOpts.startMode === 'establishment' ? ' active' : '') + '" data-heir-start="establishment"><strong>直接从 16 岁立身接班</strong><small>接手' + parentWord + '留下的门户底子，直接择路立身</small></button>' +
    '</div>';

    h += '<div style="display:flex;gap:12px;flex-wrap:wrap">' +
      '<button class="btn-primary" data-ui="start-next-gen">以第 ' + (S.generation + 1) + ' 代身份续写江南家史 →</button>' +
      '<button class="btn-secondary" data-ui="go-setup">回到开局另起新族</button>' +
    '</div></div>';

    return h;
  }

  function renderMainStage() {
    if (S.stage === 'death') return '<section class="panel">' + renderDeathMain() + '</section>';

    var h = '<section class="panel">';
    var seaNow = DATA.getSeason(S.seasonIdx || 0);
    h += '<div class="scene-banner">' + ART.renderSceneSvg(S) +
      '<div class="scene-overlay">' +
        '<div class="scene-badge"><strong>' + esc(stageLabel(S.stage)) + ' · ' + S.age + '岁' + (S.stage !== 'childhood' ? (' · ' + esc(seaNow.badge)) : '') + '</strong><div>' + esc(S.routeName) + '</div></div>' +
        '<div class="scene-climate">' + esc(S.climate.tag) + ' · ' + esc(S.climate.name) + '（米价 ' + S.climate.ricePrice + '文/石）</div>' +
      '</div></div>';

    h += '<div class="panel-pad">';

    // 主舞台常驻路线阶梯进度条 + 配偶情分迷你条（一眼看清目标！）
    var ladder = DATA.getRouteLadder(S);
    if (ladder || (S.spouse && S.spouse.alive)) {
      h += '<div class="stage-progress-strip">';
      if (ladder) {
        h += '<div class="prog-box">' +
          '<div class="prog-top"><strong>' + esc(ladder.label) + ' · ' + esc(ladder.current) + '</strong><span>' + ladder.tier + '/' + ladder.maxTier + '阶</span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + ladder.pct + '%"></div></div>' +
          '<div class="prog-sub">' + esc(ladder.next) + '</div></div>';
      }
      if (S.spouse && S.spouse.alive) {
        var aff = S.spouse.affection || 60;
        h += '<div class="prog-box">' +
          '<div class="prog-top"><strong>' + (S.gender === '女' ? '夫君' : '妻室') + ' · ' + esc(S.spouse.name) + '（' + (S.spouse.age || S.age) + '岁）</strong><span>情分 ' + aff + '/100</span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + aff + '%"></div></div>' +
          '<div class="prog-sub">' + (aff >= 75 ? '夫妻同心（持家额外增收）' : '多陪伴谈心可增进情分与家计') + '</div></div>';
      }
      h += '</div>';
    }

    h += '<div class="narrative-box"><p class="narrative-lead">' + esc(stageNarrative(S)) + '</p>' +
      '<p class="climate-note">年景：' + esc(S.climate.note) + '</p></div>';

    if (ui.matchFeedback) {
      h += '<div class="turn-recap" style="border-left-color:var(--accent)"><h4>家事回话</h4><p>' + esc(ui.matchFeedback) + '</p></div>';
    }

    // 关键修复：上程战报永远在事件卡上方展示，绝不再被新事件吞掉！
    if (S.turnSummary) {
      var ts = S.turnSummary;
      var recapTitle = ts.spanLabel ? ('上季结算（' + ts.spanLabel + '）') : ('上程结算（' + ts.fromAge + '岁 → ' + ts.toAge + '岁）');
      h += '<div class="turn-recap"><h4><span>' + esc(recapTitle) + '</span></h4>' +
        renderDeltaChips(ts.before, ts.after) + '<ul>';
      ts.logs.forEach(function (line) { h += '<li>' + esc(line) + '</li>'; });
      h += '</ul>';
      if (ts.econNotes && ts.econNotes.length) {
        h += '<div class="econ-line">家计入账：' + esc(ts.econNotes.join(' ｜ ')) + '</div>';
      }
      h += '</div>';
    }

    // 1. 十六岁选路
    if (S.stage === 'choose_route') {
      var routes = DATA.getRoutesForGender(S.gender);
      h += '<div class="section-bar"><h3>十六立身 · 择定你的人生主干（共 ' + routes.length + ' 路）</h3><small>壮年以后仍可买田、续考或中年转行</small></div>';
      h += '<div class="card-grid">';
      routes.forEach(function (r) {
        h += '<button class="act-card" data-choose-route="' + r.id + '">' +
          '<div class="act-top"><strong>' + esc(r.name) + '</strong><span class="act-ap">' + esc(r.tag) + '</span></div>' +
          '<div class="act-desc">' + esc(r.summary) + '</div>' +
          '<div class="act-eff">' + esc(r.unlockHint) + '</div>' +
        '</button>';
      });
      h += '</div></div></section>';
      return h;
    }

    // 2. 当程突发际遇卡（先做决定再安排本程精力）
    if (S.activeEvent) {
      var ev = S.activeEvent;
      h += '<div class="event-card' + (ev.isHistoryFlood ? ' history-flood' : '') + '">' +
        '<span class="event-tag">' + (ev.isHistoryFlood ? '★ ' : '本季际遇 · ') + esc(ev.tag) + '</span>' +
        '<h3>' + esc(ev.title) + '</h3>' +
        '<p class="event-scene">' + esc(ev.scene) + '</p>';
      if (S.activeEventResult) {
        var er = S.activeEventResult;
        h += '<div class="event-outcome"><strong>抉择结果（' + esc(er.choiceLabel) + '）：</strong>' +
          renderDeltaChips(er.before, er.after) +
          '<div>' + esc(er.outcomeText) + '</div></div>';
        if (er.bornChildIdx != null && S.children[er.bornChildIdx]) {
          var kid = S.children[er.bornChildIdx];
          h += '<div class="baby-name-box">' +
            '<span>为新生' + (kid.sex === '女' ? '爱女' : '爱子') + '定名（姓' + esc(S.surname) + '）：</span>' +
            '<input id="input-baby-name" maxlength="4" value="' + esc(kid.name) + '" aria-label="孩子名字">' +
            '<button class="btn-secondary" style="padding:5px 12px;font-size:.78rem" data-rename-child="' + er.bornChildIdx + '">定下此名</button>' +
            (ui.babyRenamedNotice ? ('<span style="color:var(--jade)">' + esc(ui.babyRenamedNotice) + '</span>') : '') +
          '</div>';
        }
        h += '<button class="btn-primary" data-ui="dismiss-event">继续安排本程精力 →</button>';
      } else {
        h += '<div class="event-choices">';
        ev.choices.forEach(function (c) {
          var tBadge = c.traitBadge ? ('<span class="trait-badge">★ ' + esc(c.traitBadge) + '专属</span>') : '';
          h += '<button class="event-choice-btn' + (c.traitBadge ? ' trait-choice' : '') + '" data-ev-choice="' + c.index + '"' + (c.can ? '' : ' disabled') + '>' +
            tBadge +
            '<strong>' + esc(c.label) + '</strong>' +
            '<div class="meta"><span class="cost">' + esc(c.costText) + '</span><span class="eff">' + esc(c.effectText) + '</span></div>' +
            (!c.can && c.why ? '<div class="act-why" style="margin-top:5px">' + esc(c.why) + '</div>' : '') +
          '</button>';
        });
        h += '</div>';
      }
      h += '</div></div></section>';
      return h;
    }

    // 3. 精选行动卡（带实时已选预算扣减 + 点击已选卡平滑撤销！）
    var actions = SIM.getTurnActions(S);
    var budget = SIM.getPendingBudget(S);
    var groups = [];
    var groupMap = {};
    actions.forEach(function (a) {
      if (!groupMap[a.group]) {
        groupMap[a.group] = [];
        groups.push({ name: a.group, items: groupMap[a.group] });
      }
      groupMap[a.group].push(a);
    });

    h += '<div class="section-bar"><h3>本程安排（可用精力 ' + budget.remainAp + ' / ' + S.apMax + '）</h3><small>' + esc(SIM.apReason(S)) + '</small></div>';

    groups.forEach(function (g) {
      h += '<div class="action-group"><div class="group-label">◆ ' + esc(g.name) + '</div><div class="card-grid">';
      g.items.forEach(function (a) {
        var count = (S.picks || []).filter(function (pid) { return pid === a.id; }).length;
        var elig = SIM.checkPickEligibility(S, a);
        // 已选卡保持可点击以支持一键撤销！
        var canClick = a.isModalAction ? elig.ok : (elig.ok || count > 0);
        var modalAttr = a.isModalAction ? (' data-modal="' + (a.modalKind || 'match') + '"') : '';
        var badgeTxt = a.isModalAction
          ? (a.modalKind === 'pivot' ? '转行' : (a.modalKind === 'visit' ? '交游' : (a.modalKind === 'book' ? '著书' : '相看')))
          : (count > 0 ? ('已选 ×' + count) : ('精力 ' + a.cost));

        var footerTip = '';
        if (count > 0 && (a.once || !elig.ok)) {
          footerTip = '<div class="act-picked-tip">已加入本程计划 · 再次点击可撤销</div>';
        } else if (!elig.ok && elig.why) {
          footerTip = '<div class="act-why">' + esc(elig.why) + '</div>';
        }

        h += '<button class="act-card' + (count > 0 ? ' picked' : '') + '" data-act="' + a.id + '"' + modalAttr + (canClick ? '' : ' disabled') + '>' +
          '<div class="act-top"><strong>' + esc(a.name) + '</strong><span class="act-ap">' + badgeTxt + '</span></div>' +
          '<div class="act-cost">' + esc(a.costText) + '</div>' +
          '<div class="act-eff">' + esc(a.effectText) + '</div>' +
          '<div class="act-desc">' + esc(a.desc) + '</div>' +
          footerTip +
        '</button>';
      });
      h += '</div></div>';
    });

    h += '</div></section>';
    return h;
  }

  function renderDock() {
    var dock = document.getElementById('dock');
    if (ui.view !== 'play' || !S || S.stage === 'choose_route' || S.stage === 'death' || S.activeEvent) {
      dock.style.display = 'none';
      return;
    }
    dock.style.display = 'block';
    var budget = SIM.getPendingBudget(S);
    var pips = '';
    for (var i = 0; i < S.apMax; i++) {
      pips += '<span class="pip' + (i < budget.remainAp ? '' : ' used') + '"></span>';
    }
    var actions = SIM.getTurnActions(S);
    var picksHtml = '';
    if (S.picks.length) {
      S.picks.forEach(function (pid, idx) {
        var found = actions.filter(function (a) { return a.id === pid; })[0];
        var label = found ? found.name : pid;
        picksHtml += '<button class="pick-pill" data-undo-idx="' + idx + '" title="点击撤销">' + esc(label) + ' <i>×</i></button>';
      });
      picksHtml += '<button class="btn-ghost" data-ui="clear-picks" style="padding:3px 10px;font-size:.72rem;white-space:nowrap">清空</button>';
    } else {
      picksHtml = '<span class="dock-hint">点选上方 1–' + S.apMax + ' 张行动卡加入本程计划</span>';
    }
    var budgetHtml = budget.reservedCopper > 0
      ? '<span class="dock-budget">预计支出 -' + budget.reservedCopper + '文 · 余 ' + budget.remainCopper + '文</span>'
      : '';
    var unusedHint = budget.remainAp > 0
      ? '<span class="commit-warn">尚余' + budget.remainAp + '点精力</span>'
      : '';
    var isWinter = (S.seasonIdx || 0) === 3;
    var commitTxt = S.stage === 'childhood'
      ? '结算这一程并长大 →'
      : (isWinter ? '结算岁末大账并入来年 →' : ('定夺本季并入' + DATA.getSeason((S.seasonIdx || 0) + 1).badge + ' →'));
    var ffBtn = S.stage !== 'childhood'
      ? '<button class="btn-secondary" data-ui="fast-forward-year" style="padding:8px 13px;font-size:.78rem" title="按主业安稳推完今年余下季节；若遇历史洪流、家庭际遇或考试季会自动停下">稳过本年余季 ⏭</button>'
      : '';
    dock.innerHTML = '<div class="dock-inner">' +
      '<div class="dock-ap">可用精力 <b>' + budget.remainAp + '</b> / ' + S.apMax + ' ' + pips + '</div>' +
      budgetHtml +
      '<div class="dock-picks">' + picksHtml + '</div>' +
      '<div class="commit-wrap">' + unusedHint +
        ffBtn +
        '<button class="btn-primary" data-ui="commit-turn" style="padding:9px 20px;font-size:.85rem">' + commitTxt + '</button>' +
      '</div>' +
    '</div>';
  }

  function renderModal() {
    var root = document.getElementById('modal-root');
    var hasModal = false;
    var h = '';

    if (ui.matchModalOpen && S && (!S.spouse || !S.spouse.alive)) {
      hasModal = true;
      var cands = SIM.getMatchmakingCandidates(S);
      var isF = S.gender === '女';
      var costLbl = isF ? '备嫁妆' : '备聘礼';
      var retLbl = isF ? '男方纳聘' : '陪嫁奁产';
      var btnVerb = isF ? '两家议定 · 许配 ' : '托媒下聘 · 迎娶 ';

      // 弹窗仅通过 data-modal-backdrop 响应遮罩关闭，确保内部按钮正常冒泡至 document
      h = '<div class="modal-mask" data-modal-backdrop="1" role="dialog" aria-modal="true" aria-label="托媒相看议亲">' +
        '<div class="modal-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px">' +
            '<div><div class="setup-kicker">MATCHMAKING · 亲选良缘</div><h3 style="font-family:var(--serif);font-size:1.28rem">托媒相看议亲（择定心仪之人）</h3></div>' +
            '<button class="btn-ghost" data-ui="close-modal">暂不成婚 · 关闭</button>' +
          '</div>' +
          '<p style="font-size:.84rem;color:var(--muted);margin-top:6px">三位候选对象各有性情与长处。婚后先过新婚烟火、陪伴谈心增进情分，来年自渐有添丁喜信。</p>' +
          '<div class="cand-grid">';
      cands.forEach(function (c) {
        h += '<div class="cand-card' + (c.courted ? ' courted' : '') + '">' +
          (c.courted ? '<div class="courted-pill">★ 曾有河埠一面之缘（成算+16% · 新婚情分更高）</div>' : '') +
          '<h4>' + esc(c.name) + '</h4>' +
          '<div class="sub">' + esc(c.origin) + ' · ' + esc(c.trait) + '</div>' +
          '<p>' + esc(c.personality) + '</p>' +
          '<p style="color:var(--ink)"><b>喜尚：</b>' + esc(c.likes) + '</p>' +
          '<div style="font-family:var(--mono);font-size:.74rem;color:var(--accent)">' + costLbl + ' ' + c.giftCostCopper + '文 · ' + retLbl + '+' + c.dowryCopper + '文 · 成算约 ' + c.probPct + '%</div>' +
          '<button class="btn-primary" style="margin-top:auto;padding:8px 14px;font-size:.82rem" data-propose="' + c.id + '"' + (c.canAfford ? '' : ' disabled') + '>' +
            (c.canAfford ? (btnVerb + esc(c.name)) : ('银钱不足 ' + c.giftCostCopper + '文')) +
          '</button>' +
        '</div>';
      });
      h += '</div></div></div>';
    } else if (ui.visitModalOpen && S && S.stage !== 'choose_route' && S.stage !== 'death') {
      hasModal = true;
      var targets = SIM.getVisitableNpcs(S);
      var figs = SIM.getAvailableHistoricalFigures(S);
      h = '<div class="modal-mask" data-modal-backdrop="1" role="dialog" aria-modal="true" aria-label="登门交游亲友与拜会历史名流">' +
        '<div class="modal-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px">' +
            '<div><div class="setup-kicker">SOCIAL & LEGENDS · 亲友交游与大明名流</div><h3 style="font-family:var(--serif);font-size:1.28rem">登门走动亲友 / 拜会当世历史名流（每季限访 1 位 · 不耗精力）</h3></div>' +
            '<button class="btn-ghost" data-ui="close-modal">改日再访 · 关闭</button>' +
          '</div>';
      if (figs.length) {
        h += '<div class="modal-subhead">★ 当世在世大明历史名流（' + esc(DATA.formatMingYear(S.adYear)) + ' · 结交满 45 可助科举/升官/封侯/名著作序！）</div><div class="cand-grid">';
        figs.forEach(function (f) {
          h += '<div class="cand-card fig-card">' +
            '<h4>' + esc(f.name) + '</h4>' +
            '<div class="sub">' + esc(f.title) + '（活跃 ' + esc(f.activeSpan) + '）· ' + esc(f.tierText) + ' ' + f.affinity + '/100</div>' +
            '<p>' + esc(f.bio) + '</p>' +
            '<div style="font-family:var(--mono);font-size:.73rem;color:var(--jade)">' + esc(f.giftText) + '</div>' +
            '<button class="btn-primary" style="margin-top:auto;padding:8px 14px;font-size:.82rem" data-meet-fig="' + esc(f.id) + '"' + (f.canAfford ? '' : ' disabled') + '>' +
              (f.canAfford ? ('备礼 ' + f.cost + '文 拜会请教 →') : ('束脩茶礼不足 ' + f.cost + '文')) +
            '</button>' +
          '</div>';
        });
        h += '</div>';
      }
      if (targets.length) {
        h += '<div class="modal-subhead">家中至亲、故人与教导儿女（免费探望）</div><div class="cand-grid">';
        targets.forEach(function (t) {
          h += '<div class="cand-card">' +
            '<h4>' + esc(t.name) + '</h4>' +
            '<div class="sub">' + esc(t.tag) + '</div>' +
            '<p>' + esc(t.desc) + '</p>' +
            '<div style="font-family:var(--mono);font-size:.74rem;color:var(--jade)">' + esc(t.effectText) + '</div>' +
            '<button class="btn-primary" style="margin-top:auto;padding:8px 14px;font-size:.82rem" data-visit-npc="' + esc(t.id) + '">前往叙旧 / 交心 →</button>' +
          '</div>';
        });
        h += '</div>';
      }
      h += '</div></div>';
    } else if (ui.bookModalOpen && S && !S.workInProgress && S.stage !== 'childhood' && S.stage !== 'choose_route' && S.stage !== 'death') {
      hasModal = true;
      var genres = SIM.getAvailableBookGenres(S);
      var selGenre = genres.filter(function (g) { return g.id === ui.bookDraft.genreId; })[0] || genres.filter(function (g) { return g.can; })[0] || genres[0];
      if (selGenre) ui.bookDraft.genreId = selGenre.id;
      if (!ui.bookDraft.title && selGenre) ui.bookDraft.title = selGenre.sampleTitle;
      h = '<div class="modal-mask" data-modal-backdrop="1" role="dialog" aria-modal="true" aria-label="立项著书立说">' +
        '<div class="modal-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px">' +
            '<div><div class="setup-kicker">MASTERPIECE · 著书立说</div><h3 style="font-family:var(--serif);font-size:1.28rem">亲撰传世名著（立项免费 · 历时四季打磨付梓）</h3></div>' +
            '<button class="btn-ghost" data-ui="close-modal">暂不开书 · 关闭</button>' +
          '</div>' +
          '<p style="font-size:.84rem;color:var(--muted);margin-top:6px">成书后按才学、阅历与名流作序评定品级（乡里小集 → 江南风行 → 传世名著 → 震烁古今奇书），可享年年版税、成就一代大文豪并收入《家族书库》传予下代！</p>' +
          '<div class="cand-grid">';
      genres.forEach(function (g) {
        var isAct = ui.bookDraft.genreId === g.id;
        h += '<button class="origin-card' + (isAct ? ' active' : '') + '" data-book-genre="' + esc(g.id) + '"' + (g.can ? '' : ' disabled') + '>' +
          '<span class="tag">' + esc(g.needText) + '</span>' +
          '<strong>' + esc(g.name) + '</strong>' +
          '<p>' + esc(g.desc) + '</p>' +
        '</button>';
      });
      h += '</div>' +
        '<div class="name-row" style="margin-top:10px">' +
          '<label class="name-field" style="flex:1;min-width:200px"><span>书名《</span><input id="input-book-title" style="width:100%" maxlength="12" value="' + esc(ui.bookDraft.title) + '" aria-label="书名"><span>》</span></label>' +
          '<button class="btn-ghost" data-ui="roll-book-title">随机古雅书名</button>' +
          '<button class="btn-primary" data-ui="confirm-start-book"' + (selGenre && selGenre.can ? '' : ' disabled') + '>正式开笔立项 →</button>' +
        '</div>' +
      '</div></div>';
    } else if (ui.pivotModalOpen && S && !S.pivotedOnce && S.stage === 'adult') {
      hasModal = true;
      var routes = DATA.getRoutesForGender(S.gender).filter(function (r) { return r.id !== S.route; });
      h = '<div class="modal-mask" data-modal-backdrop="1" role="dialog" aria-modal="true" aria-label="中年改弦易辙">' +
        '<div class="modal-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px">' +
            '<div><div class="setup-kicker">MIDLIFE PIVOT · 另辟蹊径</div><h3 style="font-family:var(--serif);font-size:1.28rem">中年改弦易辙（一生限一次）</h3></div>' +
            '<button class="btn-ghost" data-ui="close-modal">暂不转行 · 关闭</button>' +
          '</div>' +
          '<p style="font-size:.84rem;color:var(--muted);margin-top:6px">当前主业为「' + esc(S.routeName) + '」。转行后，此前积攒的银钱、田亩、功名与技能全数保留。</p>' +
          '<div class="cand-grid">';
      routes.forEach(function (r) {
        h += '<div class="cand-card">' +
          '<h4>' + esc(r.name) + '</h4>' +
          '<div class="sub">' + esc(r.tag) + '</div>' +
          '<p>' + esc(r.summary) + '</p>' +
          '<button class="btn-primary" style="margin-top:auto;padding:8px 14px;font-size:.82rem" data-pivot-to="' + r.id + '">改走此路 →</button>' +
        '</div>';
      });
      h += '</div></div></div>';
    }

    root.innerHTML = h;
    if (document.body) {
      document.body.classList.toggle('modal-open', hasModal);
    }
  }

  function syncLayoutVars() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    var tb = document.getElementById('topbar');
    var dk = document.getElementById('dock');
    if (tb && tb.offsetHeight) {
      document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
    }
    if (dk && dk.style.display !== 'none' && dk.offsetHeight) {
      document.documentElement.style.setProperty('--dock-h', dk.offsetHeight + 'px');
    } else {
      document.documentElement.style.setProperty('--dock-h', '20px');
    }
  }

  function render(preserveScroll) {
    var y = preserveScroll ? (window.scrollY || 0) : 0;
    var sideEl = document.getElementById('side-body');
    var sideScroll = (preserveScroll && sideEl) ? sideEl.scrollTop : 0;

    renderTopbar();
    var app = document.getElementById('app');
    if (ui.view === 'setup' || !S) {
      app.innerHTML = renderSetupView();
    } else {
      app.innerHTML = '<div class="workspace">' + renderMainStage() + renderSidePanel() + '</div>';
    }
    renderDock();
    renderModal();
    syncLayoutVars();

    if (preserveScroll) {
      if (window.scrollTo) window.scrollTo(0, y);
      var newSide = document.getElementById('side-body');
      if (newSide && sideScroll) newSide.scrollTop = sideScroll;
    }
  }

  function startNewGame() {
    var chosenGender = ui.setup.gender === 'random'
      ? (Math.random() < 0.5 ? '男' : '女')
      : ui.setup.gender;
    var sInput = document.getElementById('input-surname');
    var gInput = document.getElementById('input-given');
    if (sInput) ui.setup.surname = sInput.value.trim() || ui.setup.surname;
    if (gInput) ui.setup.givenName = gInput.value.trim() || ui.setup.givenName;

    S = STATE.createInitialState({
      originId: ui.setup.originId,
      gender: chosenGender,
      traitId: ui.setup.traitId,
      startMode: ui.setup.startMode,
      surname: ui.setup.surname,
      givenName: ui.setup.givenName,
      generation: 1
    });
    ui.view = 'play';
    ui.sideTab = 'cast';
    ui.matchModalOpen = false;
    ui.pivotModalOpen = false;
    ui.visitModalOpen = false;
    ui.bookModalOpen = false;
    ui.matchFeedback = '';
    ui.babyRenamedNotice = '';
    // 关键修复：新开局重置继承选项，防止上局 2 孩残留 childIndex 导致越界崩溃！
    ui.heirOpts = { childIndex: 0, startMode: 'childhood', gender: chosenGender };
    STATE.saveState(S);
    render(false);
    if (window.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('input', function (ev) {
    if (!ev.target) return;
    if (ev.target.id === 'input-surname') ui.setup.surname = ev.target.value;
    if (ev.target.id === 'input-given') ui.setup.givenName = ev.target.value;
    if (ev.target.id === 'input-book-title') ui.bookDraft.title = ev.target.value;
  });

  document.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
    var inInput = tag === 'INPUT' || tag === 'TEXTAREA';
    if (ev.key === 'Escape' && (ui.matchModalOpen || ui.pivotModalOpen || ui.visitModalOpen || ui.bookModalOpen)) {
      ui.matchModalOpen = false;
      ui.pivotModalOpen = false;
      ui.visitModalOpen = false;
      ui.bookModalOpen = false;
      render(true);
      return;
    }
    if (!inInput && ev.key === 'Backspace' && ui.view === 'play' && S && !S.activeEvent && S.picks && S.picks.length) {
      ev.preventDefault();
      S.picks.pop();
      SIM.revalidatePicks(S);
      STATE.saveState(S);
      render(true);
    }
  });

  document.addEventListener('click', function (ev) {
    var target = ev.target;
    // 仅点击遮罩本身关闭弹窗，绝不阻断弹窗内部按钮冒泡！
    if (target && target.getAttribute && target.getAttribute('data-modal-backdrop') === '1') {
      ui.matchModalOpen = false;
      ui.pivotModalOpen = false;
      ui.visitModalOpen = false;
      ui.bookModalOpen = false;
      render(true);
      return;
    }

    var btn = target && target.closest ? target.closest('button') : null;
    if (!btn) return;

    if (btn.hasAttribute('data-setup-gender')) {
      ui.setup.gender = btn.getAttribute('data-setup-gender');
      var rGender = ui.setup.gender === '女' ? '女' : '男';
      var rn = DATA.randomName(rGender, 'g-' + Date.now());
      ui.setup.givenName = rn.givenName;
      render(true);
      return;
    }
    if (btn.hasAttribute('data-setup-trait')) {
      ui.setup.traitId = btn.getAttribute('data-setup-trait');
      render(true);
      return;
    }
    if (btn.hasAttribute('data-setup-origin')) {
      ui.setup.originId = btn.getAttribute('data-setup-origin');
      render(true);
      return;
    }
    if (btn.hasAttribute('data-setup-start')) {
      ui.setup.startMode = btn.getAttribute('data-setup-start');
      render(true);
      return;
    }
    if (btn.hasAttribute('data-tab')) {
      ui.sideTab = btn.getAttribute('data-tab');
      render(true);
      return;
    }
    if (btn.hasAttribute('data-choose-route')) {
      if (SIM.chooseRoute(S, btn.getAttribute('data-choose-route'))) {
        STATE.saveState(S);
        render(false);
        if (window.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    if (btn.hasAttribute('data-ev-choice')) {
      ui.babyRenamedNotice = '';
      SIM.resolveActiveEvent(S, Number(btn.getAttribute('data-ev-choice')));
      STATE.saveState(S);
      render(true);
      return;
    }
    if (btn.hasAttribute('data-rename-child')) {
      var cIdx = Number(btn.getAttribute('data-rename-child'));
      var inp = document.getElementById('input-baby-name');
      if (inp && STATE.renameChild(S, cIdx, inp.value)) {
        ui.babyRenamedNotice = '已定名为「' + S.surname + S.children[cIdx].name + '」';
        STATE.saveState(S);
        render(true);
      }
      return;
    }
    if (btn.hasAttribute('data-modal')) {
      var kind = btn.getAttribute('data-modal');
      if (kind === 'match') ui.matchModalOpen = true;
      if (kind === 'pivot') ui.pivotModalOpen = true;
      if (kind === 'visit') ui.visitModalOpen = true;
      if (kind === 'book') {
        ui.bookDraft = { genreId: 'drama', title: '' };
        ui.bookModalOpen = true;
      }
      render(true);
      return;
    }
    if (btn.hasAttribute('data-visit-npc')) {
      var vRes = SIM.visitNpc(S, btn.getAttribute('data-visit-npc'));
      ui.visitModalOpen = false;
      ui.matchFeedback = vRes.msg || '';
      STATE.saveState(S);
      render(true);
      return;
    }
    if (btn.hasAttribute('data-meet-fig')) {
      var fRes = SIM.meetHistoricalFigure(S, btn.getAttribute('data-meet-fig'));
      ui.visitModalOpen = false;
      ui.matchFeedback = fRes.msg || '';
      STATE.saveState(S);
      render(true);
      return;
    }
    if (btn.hasAttribute('data-book-genre')) {
      var gid = btn.getAttribute('data-book-genre');
      ui.bookDraft.genreId = gid;
      ui.bookDraft.title = DATA.randomBookTitle(gid, S.seed + '|' + Date.now());
      render(true);
      return;
    }
    if (btn.hasAttribute('data-propose')) {
      var res = SIM.marryCandidate(S, btn.getAttribute('data-propose'));
      ui.matchModalOpen = false;
      ui.matchFeedback = res.msg || '';
      STATE.saveState(S);
      render(true);
      return;
    }
    if (btn.hasAttribute('data-pivot-to')) {
      var pRes = SIM.pivotRoute(S, btn.getAttribute('data-pivot-to'));
      ui.pivotModalOpen = false;
      ui.matchFeedback = pRes.msg || '';
      STATE.saveState(S);
      render(true);
      return;
    }
    if (btn.hasAttribute('data-act')) {
      var actId = btn.getAttribute('data-act');
      var pickRes = SIM.togglePick(S, actId);
      if (pickRes.ok) {
        STATE.saveState(S);
        render(true);
      }
      return;
    }
    if (btn.hasAttribute('data-undo-idx')) {
      var idx = Number(btn.getAttribute('data-undo-idx'));
      if (idx >= 0 && idx < S.picks.length) {
        S.picks.splice(idx, 1);
        SIM.revalidatePicks(S);
        STATE.saveState(S);
        render(true);
      }
      return;
    }
    if (btn.hasAttribute('data-heir-child')) {
      ui.heirOpts.childIndex = Number(btn.getAttribute('data-heir-child'));
      render(true);
      return;
    }
    if (btn.hasAttribute('data-heir-gender')) {
      ui.heirOpts.gender = btn.getAttribute('data-heir-gender');
      render(true);
      return;
    }
    if (btn.hasAttribute('data-heir-start')) {
      ui.heirOpts.startMode = btn.getAttribute('data-heir-start');
      render(true);
      return;
    }

    var action = btn.getAttribute('data-ui');
    if (action === 'roll-name') {
      var rg = ui.setup.gender === '女' ? '女' : '男';
      var rolled = DATA.randomName(rg, 'roll-' + Date.now() + '-' + Math.random());
      ui.setup.surname = rolled.surname;
      ui.setup.givenName = rolled.givenName;
      render(true);
      return;
    }
    if (action === 'start-new') {
      var existing = STATE.loadState();
      if (existing.ok && ui.view === 'setup' && typeof window.confirm === 'function') {
        if (!window.confirm('当前已有本地存档（' + existing.summary + '），新开一世将覆盖它，确定继续吗？')) return;
      }
      startNewGame();
      return;
    }
    if (action === 'go-setup') {
      ui.view = 'setup';
      ui.matchModalOpen = false;
      ui.pivotModalOpen = false;
      ui.visitModalOpen = false;
      ui.bookModalOpen = false;
      render(false);
      return;
    }
    if (action === 'roll-book-title') {
      ui.bookDraft.title = DATA.randomBookTitle(ui.bookDraft.genreId || 'drama', 'bk-' + Date.now() + '-' + Math.random());
      render(true);
      return;
    }
    if (action === 'confirm-start-book') {
      var bInp = document.getElementById('input-book-title');
      if (bInp) ui.bookDraft.title = bInp.value;
      var bRes = SIM.startMasterpiece(S, ui.bookDraft.genreId, ui.bookDraft.title);
      ui.bookModalOpen = false;
      ui.matchFeedback = bRes.msg || '';
      STATE.saveState(S);
      render(true);
      return;
    }
    if (action === 'fast-forward-year') {
      var ffRes = SIM.fastForwardYear(S);
      ui.matchFeedback = ffRes.stoppedReason || '';
      STATE.saveState(S);
      render(false);
      if (window.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (action === 'resume-save') {
      var loaded = STATE.loadState();
      if (loaded.ok) {
        S = loaded.state;
        ui.view = 'play';
        ui.heirOpts = { childIndex: 0, startMode: 'childhood', gender: S.gender };
        render(false);
      }
      return;
    }
    if (action === 'clear-save') { STATE.clearSave(); render(true); return; }
    if (action === 'clear-picks') {
      if (S) { S.picks = []; STATE.saveState(S); render(true); }
      return;
    }
    if (action === 'dismiss-event') {
      SIM.dismissEventResult(S);
      ui.babyRenamedNotice = '';
      STATE.saveState(S);
      render(false);
      return;
    }
    if (action === 'commit-turn') {
      ui.matchFeedback = '';
      SIM.commitTurn(S);
      STATE.saveState(S);
      render(false);
      if (window.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (action === 'close-modal' || action === 'close-match') {
      ui.matchModalOpen = false;
      ui.pivotModalOpen = false;
      ui.visitModalOpen = false;
      ui.bookModalOpen = false;
      render(true);
      return;
    }
    if (action === 'start-next-gen') {
      var safeIdx = (S.children && S.children.length > 0) ? STATE.clamp(ui.heirOpts.childIndex, 0, S.children.length - 1) : 0;
      S = SIM.startNextGeneration(S, {
        childIndex: safeIdx,
        startMode: ui.heirOpts.startMode,
        gender: (S.children && S.children.length > 0) ? undefined : ui.heirOpts.gender
      });
      ui.heirOpts = { childIndex: 0, startMode: 'childhood', gender: S.gender };
      ui.matchFeedback = '';
      ui.babyRenamedNotice = '';
      STATE.saveState(S);
      render(false);
      if (window.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
  });

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('resize', syncLayoutVars);
  }

  // 供自动化 DOM 回归测试检查内部状态与渲染结果
  window.__MING_V1_APP__ = {
    getState: function () { return S; },
    setState: function (st) { S = st; ui.view = 'play'; render(false); },
    getUi: function () { return ui; },
    render: render
  };

  render(false);
})();
