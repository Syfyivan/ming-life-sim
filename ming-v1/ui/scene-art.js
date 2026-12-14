(function (root) {
  'use strict';

  // 动态明清江南水墨画卷 SVG：9 套独立构图（幼年小院 + 8 路专属风物），随年景天气与年龄变幻
  function renderSceneSvg(S) {
    var stage = (S && S.stage) || 'childhood';
    var route = stage === 'childhood' ? 'childhood' : ((S && S.route) || 'farming');
    var climateId = (S && S.climate && S.climate.id) || 'normal';
    var isStorm = climateId === 'flood' || climateId === 'wokou' || climateId === 'dynastic_turmoil';
    var isDrought = climateId === 'drought' || climateId === 'late_ming_crisis';
    var isBoom = climateId === 'silk_boom' || climateId === 'bumper' || climateId === 'qing_recovery';
    var isElder = stage === 'elder';

    var skyTop = isStorm ? '#c3cacd' : (isDrought ? '#efd2b0' : (isElder ? '#f2d9be' : '#ede4d2'));
    var skyBot = isStorm ? '#dce0dc' : (isDrought ? '#faeee0' : '#fbf4e6');
    var hillFar = isStorm ? '#79878b' : (route === 'daoist' ? '#657e78' : '#96a194');
    var hillNear = isStorm ? '#536262' : (route === 'daoist' ? '#46615a' : '#6c7c6a');
    var water = isStorm ? '#95a5aa' : (route === 'literati_lady' ? '#c6d8d1' : '#ccd8d3');
    var sunColor = isStorm ? '#d7d3c6' : (isElder ? '#c85b37' : (isDrought ? '#df7f38' : '#d67844'));

    var landmark = '';
    if (route === 'childhood') {
      // 江南农家小院、竹篱炊烟与纸鸢
      landmark =
        '<g opacity=".94">' +
          '<rect x="468" y="96" width="76" height="34" fill="#faf3e6" stroke="#5a493c" stroke-width="1.3"/>' +
          '<polygon points="458,96 506,72 554,96" fill="#4b3d33"/>' +
          '<rect x="498" y="108" width="16" height="22" fill="#855132"/>' +
          '<path d="M530 74 Q535 58 544 50 Q550 42 544 32" stroke="#998f83" stroke-width="2" fill="none" opacity=".62"/>' +
          '<path d="M368 128 L466 128 M378 120 L378 134 M396 120 L396 134 M414 120 L414 134 M432 120 L432 134 M450 120 L450 134" stroke="#856b4c" stroke-width="1.5"/>' +
          '<polygon points="242,46 254,36 264,48 252,58" fill="#c75933" opacity=".82"/>' +
          '<path d="M252 58 Q266 78 296 112" stroke="#6f6254" stroke-width="1" stroke-dasharray="3 2" fill="none"/>' +
        '</g>';
    } else if (route === 'scholar') {
      // 江南飞檐书院、文庙牌坊与修竹
      landmark =
        '<g opacity=".94">' +
          '<path d="M500 104 Q556 84 612 104 L604 109 L508 109 Z" fill="#372c24"/>' +
          '<path d="M514 90 Q556 72 598 90 L592 95 L520 95 Z" fill="#4b3c31"/>' +
          '<rect x="524" y="109" width="64" height="27" fill="#f7efe0" stroke="#4a3b30" stroke-width="1.4"/>' +
          '<rect x="548" y="114" width="16" height="22" fill="#8f4a2a"/>' +
          '<rect x="412" y="100" width="4" height="32" fill="#5e4d3f"/><rect x="444" y="100" width="4" height="32" fill="#5e4d3f"/>' +
          '<rect x="406" y="100" width="48" height="6" fill="#43362c"/><rect x="416" y="92" width="28" height="6" fill="#8f4a2a"/>' +
          '<path d="M474 136 Q480 100 490 72 M490 72 Q480 82 468 80 M490 72 Q500 82 508 77" stroke="#48654a" stroke-width="2" fill="none"/>' +
        '</g>';
    } else if (route === 'literati_lady') {
      // 姑苏水阁亭台、荷塘曲桥与梅影
      landmark =
        '<g opacity=".94">' +
          '<path d="M492 94 Q544 74 596 94 L588 99 L500 99 Z" fill="#43352c"/>' +
          '<line x1="510" y1="99" x2="510" y2="132" stroke="#7d472b" stroke-width="3"/>' +
          '<line x1="578" y1="99" x2="578" y2="132" stroke="#7d472b" stroke-width="3"/>' +
          '<rect x="502" y="122" width="84" height="10" fill="#efe4d0" stroke="#6c594a" stroke-width="1.2"/>' +
          '<path d="M360 136 L418 126 L468 134 L506 128" fill="none" stroke="#856e59" stroke-width="4"/>' +
          '<ellipse cx="320" cy="146" rx="14" ry="4" fill="#557d5a" opacity=".75"/>' +
          '<ellipse cx="360" cy="150" rx="12" ry="3.5" fill="#557d5a" opacity=".7"/>' +
          '<circle cx="324" cy="142" r="3.5" fill="#d9756c"/><circle cx="358" cy="146" r="3" fill="#e59a8c"/>' +
          '<path d="M618 134 Q634 102 652 78 M638 96 Q622 92 612 96" stroke="#534237" stroke-width="2" fill="none"/>' +
          '<circle cx="652" cy="78" r="3" fill="#d9736b"/><circle cx="644" cy="86" r="2.6" fill="#d9736b"/><circle cx="614" cy="95" r="2.5" fill="#e29489"/>' +
        '</g>';
    } else if (route === 'daoist') {
      // 太湖云海孤峰道观、古松与双飞仙鹤
      landmark =
        '<g opacity=".94">' +
          '<path d="M512 134 L564 42 L618 134 Z" fill="#4a605a"/>' +
          '<path d="M538 72 Q564 58 590 72 L584 77 L544 77 Z" fill="#352b24"/>' +
          '<rect x="550" y="77" width="28" height="17" fill="#f4ebd8"/>' +
          '<rect x="560" y="83" width="8" height="11" fill="#8e4a2a"/>' +
          '<ellipse cx="516" cy="118" rx="78" ry="11" fill="#fffaf0" opacity=".7"/>' +
          '<ellipse cx="624" cy="124" rx="56" ry="8" fill="#fffaf0" opacity=".55"/>' +
          '<path d="M352 52 Q360 45 368 52 Q376 45 384 52" stroke="#3c3128" stroke-width="1.6" fill="none"/>' +
          '<path d="M398 42 Q405 36 412 42 Q419 36 426 42" stroke="#3c3128" stroke-width="1.4" fill="none"/>' +
        '</g>';
    } else if (route === 'military') {
      // 东南海塘烽火台、旌旗与破浪战船
      landmark =
        '<g opacity=".94">' +
          '<rect x="536" y="82" width="48" height="52" fill="#594b40"/>' +
          '<rect x="530" y="76" width="60" height="8" fill="#43372f"/>' +
          '<line x1="582" y1="76" x2="582" y2="48" stroke="#3c3027" stroke-width="2"/>' +
          '<polygon points="582,48 606,54 582,62" fill="#b8442a"/>' +
          '<path d="M558 74 Q564 54 574 42 Q554 52 550 66 Z" fill="#cc5d35" opacity=".82"/>' +
          '<path d="M366 130 L432 130 L422 142 L376 142 Z" fill="#3c2f26"/>' +
          '<path d="M398 130 L398 90 L424 118 Z" fill="#ebe0ca" stroke="#5b4d42" stroke-width="1.2"/>' +
          '<path d="M398 130 L398 100 L380 122 Z" fill="#dfd2ba" stroke="#5b4d42" stroke-width="1"/>' +
        '</g>';
    } else if (route === 'merchant') {
      // 京杭运河三孔石拱桥、高帆商船与码头灯火
      landmark =
        '<g opacity=".94">' +
          '<path d="M250 132 Q290 100 330 132 M330 132 Q370 96 410 132 M410 132 Q450 100 490 132" fill="none" stroke="#5a4b3f" stroke-width="6"/>' +
          '<line x1="246" y1="114" x2="494" y2="114" stroke="#6c5a4c" stroke-width="2.5"/>' +
          '<path d="M524 134 L592 134 L582 146 L534 146 Z" fill="#3d3026"/>' +
          '<path d="M558 134 L558 84 L586 118 Z" fill="#f6ecda" stroke="#5b4a3e" stroke-width="1.2"/>' +
          '<rect x="614" y="96" width="54" height="36" fill="#faf3e6" stroke="#524338" stroke-width="1.2"/>' +
          '<polygon points="608,96 641,78 674,96" fill="#3c3129"/>' +
          '<circle cx="628" cy="110" r="4" fill="#c7532b"/><circle cx="654" cy="110" r="4" fill="#c7532b"/>' +
        '</g>';
    } else if (route === 'venture') {
      // 江南市镇高耸马头墙机坊字号、悬灯与装货码头
      landmark =
        '<g opacity=".94">' +
          '<path d="M446 132 L446 88 L462 88 L462 78 L496 78 L496 88 L512 88 L512 132 Z" fill="#fbf5e8" stroke="#4d3f35" stroke-width="1.4"/>' +
          '<path d="M518 132 L518 82 L536 82 L536 70 L580 70 L580 82 L598 82 L598 132 Z" fill="#f7eedd" stroke="#4d3f35" stroke-width="1.4"/>' +
          '<rect x="546" y="106" width="24" height="26" fill="#8b4827"/>' +
          '<circle cx="534" cy="96" r="4.5" fill="#c8512b"/><circle cx="582" cy="96" r="4.5" fill="#c8512b"/>' +
          '<rect x="466" y="100" width="26" height="10" fill="#a84d24"/>' +
          '<path d="M294 142 Q334 132 374 142 L364 150 L304 150 Z" fill="#3d3128"/>' +
          '<rect x="318" y="132" width="32" height="8" fill="#d9c6a5"/>' +
        '</g>';
    } else if (route === 'craft') {
      // 市镇临水工坊、布招幌子与花格木窗
      landmark =
        '<g opacity=".94">' +
          '<rect x="468" y="94" width="112" height="38" fill="#faf2e4" stroke="#534439" stroke-width="1.3"/>' +
          '<polygon points="458,94 524,70 590,94" fill="#3f332b"/>' +
          '<rect x="484" y="104" width="22" height="16" fill="#e6d6bc" stroke="#6c5949" stroke-width="1"/>' +
          '<rect x="546" y="104" width="22" height="16" fill="#e6d6bc" stroke="#6c5949" stroke-width="1"/>' +
          '<rect x="516" y="110" width="18" height="22" fill="#824b2c"/>' +
          '<line x1="454" y1="98" x2="432" y2="90" stroke="#4a3c32" stroke-width="2"/>' +
          '<rect x="424" y="92" width="14" height="28" rx="2" fill="#36657c"/>' +
          '<path d="M286 144 Q320 134 354 144 L346 150 L294 150 Z" fill="#3d3128"/>' +
        '</g>';
    } else {
      // 江南水田圩堤、农舍炊烟与垂柳
      landmark =
        '<g opacity=".94">' +
          '<rect x="492" y="100" width="66" height="32" fill="#faf3e6" stroke="#5a493c" stroke-width="1.2"/>' +
          '<polygon points="484,100 525,78 566,100" fill="#4b3d33"/>' +
          '<rect x="518" y="112" width="14" height="20" fill="#7c4a2b"/>' +
          '<path d="M542 78 Q546 62 556 54 Q562 46 556 36" stroke="#9b9286" stroke-width="2" fill="none" opacity=".65"/>' +
          '<path d="M230 138 L466 138 M252 146 L446 146 M288 130 L268 156 M358 130 L353 156 M424 130 L440 156" stroke="#6a8559" stroke-width="1.4" opacity=".68"/>' +
          '<path d="M582 132 Q592 98 608 82 M608 82 Q600 100 598 118 M608 82 Q616 100 618 116" stroke="#536d4b" stroke-width="1.8" fill="none"/>' +
        '</g>';
    }

    var weatherFx = '';
    if (climateId === 'flood') {
      weatherFx =
        '<g stroke="#64777d" stroke-width="1.1" opacity=".46">' +
          '<line x1="110" y1="16" x2="94" y2="74"/><line x1="210" y1="12" x2="194" y2="70"/>' +
          '<line x1="330" y1="22" x2="314" y2="80"/><line x1="460" y1="14" x2="444" y2="72"/>' +
          '<line x1="600" y1="18" x2="584" y2="76"/>' +
        '</g>';
    } else if (climateId === 'wokou' || climateId === 'dynastic_turmoil') {
      weatherFx =
        '<path d="M640 88 Q650 64 666 48 Q674 34 668 18" stroke="#6c5f57" stroke-width="6" fill="none" opacity=".32"/>';
    } else if (isBoom) {
      weatherFx =
        '<g opacity=".55" fill="#d97236"><circle cx="176" cy="40" r="2.2"/><circle cx="192" cy="52" r="1.8"/></g>';
    }

    return (
      '<svg class="scene-svg" viewBox="0 0 720 164" preserveAspectRatio="xMidYMid slice" role="img" aria-label="江南水墨年景">' +
        '<defs>' +
          '<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + skyTop + '"/>' +
            '<stop offset="100%" stop-color="' + skyBot + '"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="720" height="164" fill="url(#skyG)"/>' +
        '<circle cx="112" cy="48" r="22" fill="' + sunColor + '" opacity=".84"/>' +
        '<path d="M0 116 Q110 64 230 98 T490 86 T720 104 L720 164 L0 164 Z" fill="' + hillFar + '" opacity=".56"/>' +
        '<path d="M0 128 Q160 88 310 118 T620 106 T720 122 L720 164 L0 164 Z" fill="' + hillNear + '" opacity=".70"/>' +
        '<rect x="0" y="130" width="720" height="34" fill="' + water + '"/>' +
        '<path d="M30 144 Q130 140 230 145 M460 148 Q560 144 680 149" stroke="#ffffff" stroke-width="1.2" opacity=".55" fill="none"/>' +
        landmark +
        weatherFx +
      '</svg>'
    );
  }

  var api = { renderSceneSvg: renderSceneSvg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_ART = api;
})(typeof window !== 'undefined' ? window : globalThis);
