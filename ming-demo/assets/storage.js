(function (root) {
  'use strict';

  var STORAGE_KEY = 'ming_life_sim_save_v1';
  var CORRUPT_BACKUP_KEY = 'ming_life_sim_save_corrupt_backup_v1';
  var SAVE_VERSION = 1;
  var MAX_LEDGER_ENTRIES = 240;

  function getStore() {
    try {
      if (root && root.localStorage) {
        var testKey = '__ming_ls_probe__';
        root.localStorage.setItem(testKey, '1');
        root.localStorage.removeItem(testKey);
        return root.localStorage;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function safeClone(val) {
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (e) {
      return null;
    }
  }

  function buildSummaryText(payload) {
    if (!payload || !payload.S) return '';
    var S = payload.S;
    var gen = Math.max(1, Number(payload.generation || 1));
    var age = Math.max(1, Number(S.年龄 || 1));
    var route = S.路线 && S.路线 !== '未定' ? S.路线 : (S.身份 || '初生');
    var silver = Number(S.白银 || 0);
    var copper = Number(S.铜钱 || 0);
    var rice = Number(S.存米 || 0);
    return '第' + gen + '代 · ' + age + '岁 · ' + route + '（银' + silver + '两 钱' + copper + '文 米' + rice + '石）';
  }

  function serialize(snapshot) {
    if (!snapshot || !snapshot.S || !snapshot.phase) return null;
    var ledger = Array.isArray(snapshot.ledger) ? snapshot.ledger.slice(-MAX_LEDGER_ENTRIES) : [];
    var payload = {
      version: SAVE_VERSION,
      savedAt: new Date().toISOString(),
      phase: String(snapshot.phase),
      generation: Math.max(1, Number(snapshot.generation || 1)),
      startMode: snapshot.startMode === 'establishment' ? 'establishment' : 'childhood',
      selectedFoundingSnapshotId: String(snapshot.selectedFoundingSnapshotId || 'jiangnan_farmer_second_son'),
      carryOver: safeClone(snapshot.carryOver || null),
      S: safeClone(snapshot.S),
      ledger: safeClone(ledger) || [],
      seq: Math.max(0, Number(snapshot.seq || 0)),
      xunIndex: Math.max(0, Number(snapshot.xunIndex || 0)),
      childStage: Math.max(0, Number(snapshot.childStage || 0)),
      childRound: Math.max(0, Number(snapshot.childRound || 0)),
      playerSeasonPolicies: safeClone(snapshot.playerSeasonPolicies || {}) || {},
      phaseTrace: safeClone(Array.isArray(snapshot.phaseTrace) ? snapshot.phaseTrace.slice(-120) : []) || [],
      lineageHistory: safeClone(Array.isArray(snapshot.lineageHistory) ? snapshot.lineageHistory.slice(-24) : []) || [],
      gameOver: !!snapshot.gameOver,
      childResolved: typeof snapshot.childResolved === 'string' ? snapshot.childResolved : null,
      resolved: typeof snapshot.resolved === 'string' ? snapshot.resolved : null,
      stageOutcome: typeof snapshot.stageOutcome === 'string' ? snapshot.stageOutcome : null
    };
    payload.summary = buildSummaryText(payload);
    return payload;
  }

  function validatePayload(data) {
    if (!data || typeof data !== 'object') return { ok: false, reason: '存档格式为空或非对象' };
    if (data.version !== SAVE_VERSION) return { ok: false, reason: '存档版本不匹配（期望 v' + SAVE_VERSION + '）' };
    if (!data.S || typeof data.S !== 'object') return { ok: false, reason: '缺少人物状态数据' };
    if (typeof data.phase !== 'string' || !data.phase) return { ok: false, reason: '缺少当前人生阶段标识' };
    var allowedPhases = [
      'childhood', 'establishment', 'farm', 'wage', 'apprentice',
      'merchant', 'civilExam', 'venture', 'daoist', 'military',
      'marriage', 'family', 'household', 'elder', 'death'
    ];
    if (allowedPhases.indexOf(data.phase) < 0) {
      return { ok: false, reason: '未知阶段：' + data.phase };
    }
    var numFields = ['白银', '铜钱', '存米', '田亩', '负债银'];
    for (var i = 0; i < numFields.length; i++) {
      var k = numFields[i];
      var v = Number(data.S[k]);
      if (!isFinite(v) || v < 0) {
        return { ok: false, reason: '账本字段异常：' + k };
      }
    }
    return { ok: true, data: data };
  }

  function save(snapshot) {
    var payload = serialize(snapshot);
    if (!payload) return { ok: false, reason: '无效快照' };
    var store = getStore();
    if (!store) return { ok: false, reason: '当前环境不支持本地存储', payload: payload };
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(payload));
      return { ok: true, summary: payload.summary, savedAt: payload.savedAt };
    } catch (e) {
      return { ok: false, reason: '写入本地存储失败：' + (e && e.message ? e.message : String(e)) };
    }
  }

  function parseRaw(raw) {
    if (!raw || typeof raw !== 'string') return { ok: false, empty: true, reason: '暂无存档' };
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return { ok: false, corrupt: true, raw: raw, reason: '存档 JSON 已损坏，已保留原件备份' };
    }
    var checked = validatePayload(parsed);
    if (!checked.ok) {
      return { ok: false, corrupt: true, raw: raw, reason: checked.reason };
    }
    return { ok: true, data: checked.data };
  }

  function load() {
    var store = getStore();
    if (!store) return { ok: false, empty: true, reason: '当前环境无本地存储' };
    var raw = null;
    try {
      raw = store.getItem(STORAGE_KEY);
    } catch (e) {
      return { ok: false, empty: true, reason: '读取本地存储失败' };
    }
    var res = parseRaw(raw);
    if (res.corrupt) {
      // 保留坏档原件，避免静默清空玩家历史数据
      try {
        store.setItem(CORRUPT_BACKUP_KEY, raw);
      } catch (e) {}
    }
    return res;
  }

  function peekSummary() {
    var res = load();
    if (!res.ok) return res;
    return {
      ok: true,
      summary: res.data.summary || buildSummaryText(res.data),
      savedAt: res.data.savedAt || '',
      phase: res.data.phase,
      generation: res.data.generation
    };
  }

  function clear() {
    var store = getStore();
    if (!store) return false;
    try {
      store.removeItem(STORAGE_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    CORRUPT_BACKUP_KEY: CORRUPT_BACKUP_KEY,
    SAVE_VERSION: SAVE_VERSION,
    serialize: serialize,
    validatePayload: validatePayload,
    parseRaw: parseRaw,
    save: save,
    load: load,
    peekSummary: peekSummary,
    clear: clear
  };

  if (root) root.__MING_STORAGE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
