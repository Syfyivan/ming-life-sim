// assets/charts.js — 明·江南一生 设计文档图表
(function () {
  if (window.mermaid) {
    mermaid.initialize({ startOnLoad: true, theme: 'neutral', securityLevel: 'loose',
      themeVariables: { fontFamily: 'Lora, Noto Sans CJK SC, serif' } });
  }

  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();
  var accent2 = style.getPropertyValue('--accent2').trim();
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();

  function baseGrid() { return { left: 48, right: 20, top: 30, bottom: 34 }; }

  // ── 图2：外部冲击权重分布 ──
  var elShock = document.getElementById('chart-shock');
  if (elShock) {
    var c1 = echarts.init(elShock, null, { renderer: 'svg' });
    var data = [
      { name: '太平', w: 30, c: accent2 },
      { name: '大水', w: 10, c: accent },
      { name: '大疫', w: 9, c: accent },
      { name: '加派', w: 9, c: accent },
      { name: '米贵', w: 8, c: accent },
      { name: '兵燹', w: 5, c: accent }
    ];
    var total = 71;
    c1.setOption({
      animation: false,
      tooltip: { trigger: 'item', appendToBody: true,
        formatter: function (p) { return p.name + '：权重 ' + p.value + '（≈' + Math.round(p.value / total * 100) + '%）'; } },
      series: [{
        type: 'pie', radius: ['42%', '72%'], center: ['50%', '52%'],
        itemStyle: { borderColor: style.getPropertyValue('--bg').trim(), borderWidth: 3 },
        label: { color: ink, formatter: '{b}\n{d}%', fontSize: 12 },
        labelLine: { lineStyle: { color: muted } },
        data: data.map(function (d) { return { name: d.name, value: d.w, itemStyle: { color: d.c } }; })
      }]
    });
    window.addEventListener('resize', function () { c1.resize(); });
  }

  // ── 图3：寿命概率分布 ──
  var elAge = document.getElementById('chart-age');
  if (elAge) {
    var c2 = echarts.init(elAge, null, { renderer: 'svg' });
    c2.setOption({
      animation: false,
      tooltip: { trigger: 'axis', appendToBody: true, formatter: '{b}：{c}%' },
      grid: baseGrid(),
      xAxis: { type: 'category', data: ['56岁', '62岁', '68岁', '74岁'],
        axisLine: { lineStyle: { color: rule } }, axisLabel: { color: ink } },
      yAxis: { type: 'value', name: '概率%', max: 50, nameTextStyle: { color: muted },
        axisLabel: { color: muted }, splitLine: { lineStyle: { color: rule } } },
      series: [{
        type: 'bar', barWidth: '48%',
        data: [45, 35, 15, 5],
        itemStyle: { color: accent, borderRadius: [4, 4, 0, 0] },
        label: { show: true, position: 'top', color: ink, formatter: '{c}%' }
      }]
    });
    window.addEventListener('resize', function () { c2.resize(); });
  }

  // ── 图4：议亲成算加成幅度 ──
  var elMarry = document.getElementById('chart-marry');
  if (elMarry) {
    var c3 = echarts.init(elMarry, null, { renderer: 'svg' });
    var items = [
      { n: '基础成算', v: 35, base: true },
      { n: '厚聘(银-3)', v: 40 },
      { n: '薄聘(银-1)', v: 20 },
      { n: '托媒相看', v: 12 },
      { n: '识字', v: 12 },
      { n: '手艺', v: 12 },
      { n: '家族≥70', v: 10 }
    ];
    c3.setOption({
      animation: false,
      tooltip: { trigger: 'axis', appendToBody: true, axisPointer: { type: 'shadow' },
        formatter: function (ps) { var p = ps[0]; return p.name + '：' + (p.name === '基础成算' ? '' : '+') + p.value + '%'; } },
      grid: { left: 90, right: 24, top: 20, bottom: 30 },
      xAxis: { type: 'value', name: '百分点', max: 45, nameTextStyle: { color: muted },
        axisLabel: { color: muted }, splitLine: { lineStyle: { color: rule } } },
      yAxis: { type: 'category', inverse: true, data: items.map(function (x) { return x.n; }),
        axisLine: { lineStyle: { color: rule } }, axisLabel: { color: ink } },
      series: [{
        type: 'bar', barWidth: '58%',
        data: items.map(function (x) { return { value: x.v, itemStyle: { color: x.base ? accent2 : accent, borderRadius: [0, 4, 4, 0] } }; }),
        label: { show: true, position: 'right', color: ink,
          formatter: function (p) { return (items[p.dataIndex].base ? '' : '+') + p.value + '%'; } }
      }]
    });
    window.addEventListener('resize', function () { c3.resize(); });
  }
})();
