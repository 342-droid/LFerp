/**
 * 系统默认门店（B 端门店档案写入，C 端自然流量用户读取）
 * localStorage: mdm_system_default_store_v1
 */
(function (global) {
  var STORE_KEY = 'mdm_system_default_store_v1';
  var HOVER_TIP =
    '系统默认门店会作为自然流量用户的默认门店，避免造成分佣资损，请设置冷丰主体下的门店';

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var data = JSON.parse(raw);
      return data && typeof data === 'object' ? data : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      /* ignore */
    }
  }

  function readDefault() {
    return readJson(STORE_KEY, null);
  }

  /* 演示数据：B 端未设置系统默认门店时，C 端兜底默认店为 LF-LFGT-26080001（中心店01），同样视为系统默认门店 */
  var DEMO_FALLBACK = { storeId: 'LF-LFGT-26080001', name: '中心店01', homeName: '中心店01' };

  function readEffectiveDefault() {
    var d = readDefault();
    if (d && d.storeId) return d;
    return Object.assign({ fallback: true }, DEMO_FALLBACK);
  }

  function writeDefault(store) {
    if (!store || !store.storeId) {
      try {
        localStorage.removeItem(STORE_KEY);
      } catch (e) {
        /* ignore */
      }
      return null;
    }
    writeJson(STORE_KEY, store);
    return store;
  }

  function isSplitOpened(txt) {
    var s = String(txt || '').trim();
    return s === '已开通' || s === '开启';
  }

  function isStoreEnabled(txt) {
    var s = String(txt || '').trim();
    return s === '正常' || s === '已启用' || s === '启用';
  }

  function canSetAsDefault(meta) {
    if (!meta) return false;
    return (
      String(meta.onboardStatus || '').trim() === '进件成功' &&
      String(meta.balancePay || '').trim() === '已开通' &&
      isSplitOpened(meta.splitService) &&
      isStoreEnabled(meta.storeStatus)
    );
  }

  global.MdmSystemDefaultStore = {
    STORE_KEY: STORE_KEY,
    HOVER_TIP: HOVER_TIP,
    readDefault: readDefault,
    readEffectiveDefault: readEffectiveDefault,
    writeDefault: writeDefault,
    canSetAsDefault: canSetAsDefault,
    isSplitOpened: isSplitOpened,
    isStoreEnabled: isStoreEnabled
  };
})(typeof window !== 'undefined' ? window : this);
