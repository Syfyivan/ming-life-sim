(function (root) {
  'use strict';

  // 动态明代江南水墨画卷 SVG：随人生路线、年景天气与年龄自然变换氛围
  function renderSceneSvg(S) {
    var route = (S && S.route) || 'farm';
    var climateId = (S && S.climate && S.climate.id) || 'normal';
    var isStorm = climateId === 'flood' || climateId === 'wokou';
    var isDrought = climateId === 'drought';
    var isElder = S && S.stage === 'elder';

    var skyTop = isStorm ? '#c9ced1' : (isDrought ? '#f2dcc0' : (isElder ? '#f3dfc9' : '#efe6d5'));
    var skyBot = isStorm ? '#dde0dc' : (isDrought ? '#faf0df' : '#fbf4e6');
    var hillFar = isStorm ? '#7d8a8d' : (route === 'daoist' ? '#6d837d' : '#96a194');
    var hillNear = isStorm ? '#586666' : (route === 'daoist' ? '#49635d' : '#6f7e6c');
    var water = isStorm ? '#9ba9ad' : '#cdd8d4';
    var sunColor = isStorm ? '#d8d4c8' : (isElder ? '#c8603c' : '#d67844');

    var landmark = '';
    if (route === 'academy' || route === 'scholar' || route === 'literati_lady') {
      // 江南书院飞檐与翠竹
      landmark =
        '<g opacity=".9">' +
          '<path d="M510 104 Q560 88 610 104 L602 108 L518 108 Z" fill="#3a2f27"/>' +
          '<path d="M522 92 Q560 76 598 92 L592 96 L528 96 Z" fill="#4b3c31"/>' +
          '<rect x="530" y="108" width="60" height="28" fill="#f7efe0" stroke="#4a3b30" stroke-width="1.5"/>' +
          '<rect x="552" y="114" width="16" height="22" fill="#8f4a2a"/>' +
          '<path d="M476 138 Q482 104 492 78 M492 78 Q482 88 470 86 M492 78 Q502 86 508 82" stroke="#48634a" stroke-width="2" fill="none"/>' +
        '</g>';
    } else if (route === 'daoist') {
      // 太湖云海孤峰道观与仙鹤
      landmark =
        '<g opacity=".92">' +
          '<path d="M520 132 L565 44 L615 132 Z" fill="#4c615b"/>' +
          '<path d="M542 74 Q565 62 588 74 L582 78 L548 78 Z" fill="#352b24"/>' +
          '<rect x="552" y="78" width="26" height="16" fill="#f4ebd8"/>' +
          '<ellipse cx="520" cy="118" rx="70" ry="10" fill="#fffaf0" opacity=".68"/>' +
          '<path d="M360 54 Q368 48 376 54 Q384 48 392 54" stroke="#3f3329" stroke-width="1.6" fill="none"/>' +
          '<path d="M402 44 Q408 39 414 44 Q420 39 426 44" stroke="#3f3329" stroke-width="1.4" fill="none"/>' +
        '</g>';
    } else if (route === 'military') {
      // 东南海塘烽火台与战船帆影
      landmark =
        '<g opacity=".92">' +
          '<rect x="538" y="84" width="44" height="50" fill="#5b4d42"/>' +
          '<rect x="534" y="78" width="52" height="8" fill="#463a31"/>' +
          '<path d="M560 76 Q566 56 576 44 Q556 54 552 68 Z" fill="#c95a34" opacity=".82"/>' +
          '<path d="M390 128 L430 128 L422 138 L398 138 Z" fill="#3d3027"/>' +
          '<path d="M410 128 L410 96 L428 118 Z" fill="#e8dcc6" stroke="#5b4d42" stroke-width="1"/>' +
        '</g>';
    } else if (route === 'merchant' || route === 'venture' || route === 'craft') {
      // 江南运河石拱桥、白墙黛瓦市镇与乌篷船
      landmark =
        '<g opacity=".92">' +
          '<rect x="460" y="96" width="54" height="36" fill="#faf3e6" stroke="#54453a" stroke-width="1.2"/>' +
          '<polygon points="454,96 487,78 520,96" fill="#3a3029"/>' +
          '<rect x="518" y="88" width="62" height="44" fill="#f7eedd" stroke="#54453a" stroke-width="1.2"/>' +
          '<polygon points="512,88 549,68 586,88" fill="#463930"/>' +
          '<circle cx="534" cy="108" r="4" fill="#c4572d"/>' +
          '<circle cx="564" cy="108" r="4" fill="#c4572d"/>' +
          '<path d="M270 132 Q325 94 380 132" fill="none" stroke="#5a4b3f" stroke-width="7"/>' +
          '<path d="M300 144 Q330 134 360 144 L352 150 L308 150 Z" fill="#3d3128"/>' +
        '</g>';
    } else {
      // 江南水田圩堤、农舍炊烟与垂柳
      landmark =
        '<g opacity=".92">' +
          '<rect x="492" y="100" width="66" height="32" fill="#faf3e6" stroke="#5a493c" stroke-width="1.2"/>' +
          '<polygon points="484,100 525,78 566,100" fill="#4b3d33"/>' +
          '<rect x="518" y="112" width="14" height="20" fill="#7c4a2b"/>' +
          '<path d="M542 78 Q546 62 556 54 Q562 46 556 36" stroke="#9b9286" stroke-width="2" fill="none" opacity=".65"/>' +
          '<path d="M240 138 L460 138 M260 146 L440 146 M290 130 L270 156 M360 130 L355 156 M425 130 L440 156" stroke="#6f875e" stroke-width="1.3" opacity=".65"/>' +
        '</g>';
    }

    var rain = isStorm
      ? '<g stroke="#6c7d82" stroke-width="1" opacity=".45">' +
          '<line x1="120" y1="20" x2="105" y2="70"/><line x1="220" y1="15" x2="205" y2="65"/>' +
          '<line x1="340" y1="25" x2="325" y2="75"/><line x1="470" y1="18" x2="455" y2="68"/>' +
          '<line x1="620" y1="22" x2="605" y2="72"/>' +
        '</g>'
      : '';

    return (
      '<svg class="scene-svg" viewBox="0 0 720 164" role="img" aria-label="江南水墨年景">' +
        '<defs>' +
          '<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + skyTop + '"/>' +
            '<stop offset="100%" stop-color="' + skyBot + '"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="720" height="164" fill="url(#skyG)"/>' +
        '<circle cx="116" cy="48" r="22" fill="' + sunColor + '" opacity=".82"/>' +
        '<path d="M0 116 Q110 64 230 98 T490 86 T720 104 L720 164 L0 164 Z" fill="' + hillFar + '" opacity=".58"/>' +
        '<path d="M0 128 Q160 88 310 118 T620 106 T720 122 L720 164 L0 164 Z" fill="' + hillNear + '" opacity=".72"/>' +
        '<rect x="0" y="130" width="720" height="34" fill="' + water + '"/>' +
        '<path d="M30 144 Q130 140 230 145 M460 148 Q560 144 680 149" stroke="#ffffff" stroke-width="1.2" opacity=".55" fill="none"/>' +
        landmark +
        rain +
      '</svg>'
    );
  }

  var api = { renderSceneSvg: renderSceneSvg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MING_V1_ART = api;
})(typeof window !== 'undefined' ? window : globalThis);
