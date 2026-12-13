(function (root) {
  'use strict';

  // ═══════════════════════════════════════════════════════════════
  //  《明·江南一生》像素首切片 —— HTML5 Canvas 2D 像素画布渲染器
  //  320x180 逻辑像素画布，整数倍清晰缩放，含四季光色、实时稻田长势、
  //  江南粉墙黛瓦农舍、龙骨水车、村口石桥粮摊与可走动主角。
  // ═══════════════════════════════════════════════════════════════

  var W = 320;
  var H = 180;
  var ZONES = {
    home: { id: 'home', x: 56, minX: 8, maxX: 108, label: '家中 · 查账留粮' },
    field: { id: 'field', x: 162, minX: 112, maxX: 214, label: '水田 · 秧苗农时' },
    village: { id: 'village', x: 266, minX: 218, maxX: 312, label: '村口 · 问价换工' }
  };

  var PALETTES = [
    // 春耕
    { skyTop: '#cfe2e8', skyBot: '#eef3ea', hillFar: '#9fb8ad', hillNear: '#7d9e89', ground: '#8ea874', path: '#cfc1a3', water: '#6b9aa8', tree: '#5b8a4d', treeHi: '#85b867' },
    // 夏管
    { skyTop: '#9fc5de', skyBot: '#dfeef5', hillFar: '#7ca193', hillNear: '#588269', ground: '#6d9454', path: '#cbb894', water: '#4c889e', tree: '#3c6e3b', treeHi: '#629c52' },
    // 秋收
    { skyTop: '#d7c49e', skyBot: '#f5ead2', hillFar: '#ad9d81', hillNear: '#8d7d63', ground: '#a69663', path: '#cbb68e', water: '#5e8591', tree: '#a86b35', treeHi: '#d49a48' },
    // 冬闲
    { skyTop: '#b8c4cf', skyBot: '#e3e8ec', hillFar: '#97a2ad', hillNear: '#798591', ground: '#9da39a', path: '#c5bfb3', water: '#5c7585', tree: '#696863', treeHi: '#9ea6ad' }
  ];

  function createPixelScene(canvas, callbacks) {
    var ctx = canvas.getContext('2d');
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;

    var playerX = ZONES.home.x;
    var targetX = ZONES.home.x;
    var facing = 1;
    var walkTick = 0;
    var frame = 0;
    var keys = { left: false, right: false };
    var currentState = null;
    var lastReportedZone = 'home';
    var rafId = null;

    function px(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    function zoneForX(x) {
      if (x < 110) return 'home';
      if (x < 216) return 'field';
      return 'village';
    }

    function setState(st) {
      currentState = st;
      if (st && st.location && ZONES[st.location]) {
        if (zoneForX(targetX) !== st.location) {
          targetX = ZONES[st.location].x;
        }
        lastReportedZone = st.location;
      }
    }

    function walkToZone(zoneId) {
      if (!ZONES[zoneId]) return;
      targetX = ZONES[zoneId].x;
    }

    function drawSkyAndHills(pal, sIdx) {
      px(0, 0, W, 46, pal.skyTop);
      px(0, 46, W, 42, pal.skyBot);
      // 远山剪影
      for (var i = 0; i < W; i += 4) {
        var h1 = Math.floor(Math.sin(i * 0.025) * 9 + Math.cos(i * 0.055) * 5 + 16);
        px(i, 76 - h1, 4, h1 + 14, pal.hillFar);
      }
      for (var j = 0; j < W; j += 4) {
        var h2 = Math.floor(Math.sin(j * 0.032 + 1.4) * 7 + Math.cos(j * 0.07) * 4 + 10);
        px(j, 84 - h2, 4, h2 + 8, pal.hillNear);
      }
      // 飘云
      var cx = (frame * 0.08) % (W + 40) - 20;
      px(cx, 16, 22, 5, '#ffffffaa');
      px(cx + 4, 13, 14, 4, '#ffffffcc');
      var cx2 = ((frame * 0.05) + 150) % (W + 50) - 25;
      px(cx2, 26, 28, 5, '#ffffff99');
      px(cx2 + 6, 23, 16, 4, '#ffffffbb');

      // 地面与青石板小路
      px(0, 88, W, 92, pal.ground);
      px(0, 128, W, 18, pal.path);
      // 青石板缝隙
      for (var sx = 4; sx < W; sx += 16) {
        px(sx, 129, 12, 1, '#b5a485');
        px(sx + 6, 138, 10, 1, '#b5a485');
      }
      // 前景江南小河浜
      px(0, 152, W, 28, pal.water);
      px(0, 150, W, 3, '#6b6759'); // 石驳岸
      // 水波动画
      for (var wx = 8; wx < W; wx += 26) {
        var shift = Math.floor(Math.sin((frame * 0.06) + wx) * 3);
        px(wx + shift, 160, 10, 1, '#ffffff55');
        px(wx - shift + 8, 170, 8, 1, '#ffffff44');
      }
      // 季节天气粒子（春雨/冬雪）
      if (sIdx === 0) {
        ctx.fillStyle = '#d9eff566';
        for (var r = 0; r < 14; r += 1) {
          var rx = (r * 27 + frame * 1.1) % W;
          var ry = (r * 19 + frame * 2.4) % 148;
          ctx.fillRect(Math.round(rx), Math.round(ry), 1, 4);
        }
      } else if (sIdx === 3) {
        ctx.fillStyle = '#ffffffcc';
        for (var sn = 0; sn < 18; sn += 1) {
          var snx = (sn * 23 + Math.sin(frame * 0.03 + sn) * 6 + W) % W;
          var sny = (sn * 17 + frame * 0.6) % 150;
          ctx.fillRect(Math.round(snx), Math.round(sny), 2, 2);
        }
      }
    }

    function drawHome(pal, sIdx) {
      // 江南粉墙黛瓦农舍
      var x = 22;
      var y = 74;
      // 院墙与阴影
      px(x - 4, y + 42, 74, 4, '#00000022');
      // 主白墙
      px(x + 4, y + 14, 58, 30, '#f3efe6');
      px(x + 4, y + 40, 58, 4, '#d3cab9');
      // 黛瓦马头墙屋顶
      px(x, y + 12, 66, 4, '#363b42');
      px(x + 4, y + 7, 58, 6, '#464d57');
      px(x + 10, y + 3, 46, 5, '#363b42');
      px(x - 1, y + 10, 4, 3, '#262a30'); // 飞檐翘角
      px(x + 63, y + 10, 4, 3, '#262a30');
      if (sIdx === 3) {
        px(x + 5, y + 7, 56, 2, '#eef4f8'); // 冬雪积檐
      }
      // 烟囱与动态炊烟
      px(x + 48, y - 2, 6, 10, '#6e655c');
      var smokePhase = Math.floor(frame / 16) % 3;
      px(x + 50 + smokePhase, y - 8, 4, 4, '#ffffff88');
      px(x + 52 + smokePhase, y - 14, 6, 4, '#ffffff55');
      // 木门与格子窗
      px(x + 26, y + 25, 13, 19, '#6e472c');
      px(x + 28, y + 27, 9, 15, '#593720');
      px(x + 10, y + 24, 10, 9, '#7a5234');
      px(x + 11, y + 25, 8, 7, '#e6c88a'); // 暖灯窗纸
      px(x + 14, y + 25, 1, 7, '#7a5234');
      px(x + 11, y + 28, 8, 1, '#7a5234');
      // 门口米缸
      px(x + 46, y + 34, 9, 10, '#8f6544');
      px(x + 47, y + 33, 7, 2, '#d8c7a3');
      if (currentState && currentState.rice > 0) {
        px(x + 48, y + 34, 5, 2, '#faf6e8');
      }
      // 屋旁小竹丛
      px(x - 8, y + 18, 2, 26, pal.tree);
      px(x - 12, y + 22, 2, 22, pal.tree);
      px(x - 14, y + 14, 10, 8, pal.treeHi);
    }

    function drawField(pal, sIdx) {
      // 四亩江南圩田 + 龙骨水车 + 动态稻苗
      var x = 114;
      var y = 92;
      // 田埂
      px(x, y, 96, 32, '#7d6b4e');
      // 稻田泥面/水面
      var fieldBg = (sIdx === 3) ? '#8f8773' : '#5f7d7a';
      px(x + 3, y + 3, 90, 26, fieldBg);
      // 田间横埂分成四小块（象征四亩）
      px(x + 47, y + 3, 2, 26, '#7d6b4e');
      px(x + 3, y + 15, 90, 2, '#7d6b4e');

      var f = currentState ? currentState.field : { planted: false, growth: 0, harvested: false };
      var sway = Math.round(Math.sin(frame * 0.08));
      if (f.planted && !f.harvested) {
        var stalkColor = f.growth >= 3 || sIdx === 2 ? '#d9aa38' : (f.growth >= 2 ? '#4d943c' : '#7ec252');
        var tipColor = f.growth >= 3 || sIdx === 2 ? '#f5d76e' : '#a1de68';
        var h = f.growth >= 3 ? 7 : (f.growth >= 2 ? 5 : 3);
        for (var row = 0; row < 2; row += 1) {
          var baseY = y + (row === 0 ? 13 : 27);
          for (var col = 0; col < 10; col += 1) {
            var cx = x + 7 + col * 9;
            if (cx > x + 44 && cx < x + 51) continue;
            px(cx + (h > 4 ? sway : 0), baseY - h, 2, h, stalkColor);
            px(cx + 3 + (h > 4 ? sway : 0), baseY - h + 1, 2, h - 1, tipColor);
          }
        }
      } else if (f.harvested && f.harvestYield > 0) {
        // 秋收后稻茬与草垛
        for (var hx = x + 8; hx < x + 86; hx += 10) {
          px(hx, y + 11, 4, 2, '#bfa358');
          px(hx, y + 25, 4, 2, '#bfa358');
        }
        // 金黄稻草垛
        px(x + 76, y - 6, 14, 12, '#cf9e44');
        px(x + 79, y - 10, 8, 5, '#e6be63');
      } else {
        // 未插秧：水面反光
        px(x + 12, y + 8, 16, 1, '#b8d7db88');
        px(x + 60, y + 22, 18, 1, '#b8d7db88');
      }

      // 木质水车
      px(x + 36, y + 27, 22, 5, '#7a5433');
      var wheelTick = Math.floor(frame / 12) % 2;
      px(x + 42, y + 24 + wheelTick, 10, 3, '#a67a4e');
    }

    function drawVillage(pal, sIdx) {
      // 村口老槐树 + 粮摊牙人 + 石拱桥
      var x = 224;
      var y = 70;
      // 老槐树
      px(x + 56, y + 20, 9, 34, '#63432b');
      px(x + 42, y + 4, 36, 22, pal.tree);
      px(x + 46, y, 28, 10, pal.treeHi);
      if (sIdx === 3) px(x + 48, y + 1, 22, 3, '#eef4f8');

      // 村口米摊棚子
      px(x + 6, y + 26, 36, 4, '#8f4b2b'); // 布篷顶
      px(x + 8, y + 30, 3, 24, '#6b472b');
      px(x + 37, y + 30, 3, 24, '#6b472b');
      px(x + 8, y + 42, 32, 10, '#a67b4f'); // 摊桌
      // 粮袋
      px(x + 12, y + 36, 8, 7, '#dfd2b4');
      px(x + 22, y + 37, 8, 6, '#d1c29f');
      // 牙人/粮贩像素小人
      px(x + 26, y + 32, 6, 10, '#596b7d');
      px(x + 27, y + 28, 4, 4, '#f0cbb0');
      px(x + 26, y + 26, 6, 2, '#2d2d2d');

      // 河上江南石拱桥
      px(x + 22, 145, 50, 8, '#b5aea0');
      px(x + 28, 141, 38, 6, '#ccc5b6');
      px(x + 38, 150, 18, 9, pal.water); // 桥洞
    }

    function drawPlayer() {
      var x = Math.round(playerX);
      var y = 122;
      var isMoving = Math.abs(targetX - playerX) > 1.2 || keys.left || keys.right;
      var step = isMoving ? (Math.floor(walkTick / 6) % 2) : 0;
      // 地面影子
      px(x - 5, y + 14, 10, 3, '#00000033');
      // 双腿
      px(x - 3, y + 9 + (step === 0 ? 0 : -1), 2, 6, '#363b42');
      px(x + 1, y + 9 + (step === 1 ? 0 : -1), 2, 6, '#363b42');
      // 蓝布短褐衣衫
      px(x - 4, y + 2, 8, 8, '#3d6385');
      px(x - 2, y + 3, 4, 6, '#507aa1');
      // 脸庞
      px(x - 3, y - 3, 6, 5, '#f2ccb0');
      // 眼睛（朝向）
      px(facing > 0 ? (x + 1) : (x - 2), y - 1, 1, 1, '#26211c');
      // 江南竹笠
      px(x - 6, y - 5, 12, 2, '#c9a663');
      px(x - 4, y - 7, 8, 2, '#b38b46');
    }

    function drawZoneTag(zoneId, active) {
      var z = ZONES[zoneId];
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      var text = z.label;
      var tw = Math.min(92, text.length * 7 + 12);
      var bx = Math.round(z.x - tw / 2);
      var by = active ? 52 : 56;
      px(bx, by, tw, 13, active ? '#2b1e16ee' : '#2b1e1699');
      if (active) px(bx, by + 12, tw, 1, '#d4a353');
      ctx.fillStyle = active ? '#fff4dc' : '#e6ddd0';
      ctx.fillText(text, z.x, by + 9);
    }

    function tick() {
      frame += 1;
      var moveSpeed = 1.8;
      if (keys.left) {
        playerX = Math.max(22, playerX - moveSpeed);
        targetX = playerX;
        facing = -1;
        walkTick += 1;
      } else if (keys.right) {
        playerX = Math.min(W - 22, playerX + moveSpeed);
        targetX = playerX;
        facing = 1;
        walkTick += 1;
      } else if (Math.abs(targetX - playerX) > 1.2) {
        facing = targetX > playerX ? 1 : -1;
        playerX += facing * moveSpeed;
        walkTick += 1;
      }

      var curZone = zoneForX(playerX);
      if (curZone !== lastReportedZone) {
        lastReportedZone = curZone;
        if (callbacks && callbacks.onZoneChange) callbacks.onZoneChange(curZone);
      }

      var sIdx = currentState ? currentState.seasonIndex : 0;
      var pal = PALETTES[sIdx] || PALETTES[0];
      drawSkyAndHills(pal, sIdx);
      drawHome(pal, sIdx);
      drawField(pal, sIdx);
      drawVillage(pal, sIdx);
      drawPlayer();

      drawZoneTag('home', curZone === 'home');
      drawZoneTag('field', curZone === 'field');
      drawZoneTag('village', curZone === 'village');

      rafId = root.requestAnimationFrame(tick);
    }

    function handleClick(ev) {
      var rect = canvas.getBoundingClientRect();
      var cx = ((ev.clientX - rect.left) / rect.width) * W;
      var z = zoneForX(cx);
      targetX = ZONES[z].x;
    }

    function onKeyDown(ev) {
      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') keys.left = true;
      if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') keys.right = true;
    }

    function onKeyUp(ev) {
      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') keys.left = false;
      if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') keys.right = false;
    }

    canvas.addEventListener('click', handleClick);
    root.addEventListener('keydown', onKeyDown);
    root.addEventListener('keyup', onKeyUp);
    rafId = root.requestAnimationFrame(tick);

    return {
      setState: setState,
      walkToZone: walkToZone,
      destroy: function () {
        if (rafId) root.cancelAnimationFrame(rafId);
        canvas.removeEventListener('click', handleClick);
        root.removeEventListener('keydown', onKeyDown);
        root.removeEventListener('keyup', onKeyUp);
      }
    };
  }

  if (root) root.__MING_PIXEL_CANVAS = { createPixelScene: createPixelScene, ZONES: ZONES };
})(typeof window !== 'undefined' ? window : globalThis);
