/**
 * 丰银宝 · 直播推广身份
 * 店长/员工固定本店；BD 切到某门店后，列表按该店可见范围，分享携带该店 + BD 姓名/手机号。
 */
(function (global) {
  var KEY = 'sa_live_promo_session_v1';
  /* 丰银宝本店停用验收（不依赖 C 端是否允许暂停默认店） */
  var PAUSE_DEMO_KEY = 'sa_store_pause_demo_v1';
  /* 与门店档案编码一致 */
  var STAFF_STORE_ID = 'HGH00002';
  var LEGACY_ID_ALIAS = {
    ONS303445581201: 'HGH00002',
    'ONS-CENTER-01': 'HGH00002',
    'ONS-XIXI-SOUTH': 'BJS00001',
    'ONS-JIANGCUN': 'TSN00001'
  };

  var STAFF = {
    id: 'STAFF-001',
    name: '牛店长',
    phone: '13812348001'
  };

  var BD = {
    id: 'BD20240001',
    name: '李泽峰',
    phone: '13822118801'
  };

  var STORES = [
    {
      id: 'HGH00002',
      name: '中心店01',
      region: '浙江省杭州市西湖区'
    },
    {
      id: 'BJS00001',
      name: '测试通知',
      region: '北京市东城区'
    },
    {
      id: 'TSN00001',
      name: '111',
      region: '天津市河东区'
    },
    {
      id: 'SHA00001',
      name: 'DDD',
      region: '上海市浦东新区'
    },
    {
      id: 'HGH00001',
      name: '张三',
      region: '浙江省杭州市余杭区'
    }
  ];

  function readJson(fallback) {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return fallback;
      var data = JSON.parse(raw);
      return data && typeof data === 'object' ? data : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      /* ignore */
    }
  }

  function resolveStoreId(id) {
    var sid = String(id || '');
    return LEGACY_ID_ALIAS[sid] || sid;
  }

  function getStore(id) {
    var sid = resolveStoreId(id);
    for (var i = 0; i < STORES.length; i++) {
      if (STORES[i].id === sid) return STORES[i];
    }
    return null;
  }

  function readPauseDemo() {
    try {
      var raw = localStorage.getItem(PAUSE_DEMO_KEY);
      if (!raw) return { paused: false, storeId: '' };
      var data = JSON.parse(raw);
      return data && typeof data === 'object'
        ? { paused: !!data.paused, storeId: String(data.storeId || '') }
        : { paused: false, storeId: '' };
    } catch (e) {
      return { paused: false, storeId: '' };
    }
  }

  function writePauseDemo(demo) {
    try {
      localStorage.setItem(
        PAUSE_DEMO_KEY,
        JSON.stringify({
          paused: !!(demo && demo.paused),
          storeId: String((demo && demo.storeId) || '')
        })
      );
    } catch (e) {
      /* ignore */
    }
  }

  function isStoreDisabledMeta(store) {
    if (!store) return false;
    if (global.MdmArchiveEnableDisable && typeof global.MdmArchiveEnableDisable.isStoreDisabledByMeta === 'function') {
      return !!global.MdmArchiveEnableDisable.isStoreDisabledByMeta({
        id: store.id,
        storeId: store.id,
        name: store.name
      });
    }
    try {
      var map = JSON.parse(localStorage.getItem('lferp_store_disabled_v1') || '{}') || {};
      return !!(map[store.id] && map[store.id].disabled) || !!(map[store.name] && map[store.name].disabled);
    } catch (e) {
      return false;
    }
  }

  function isCurrentStoreDisabled() {
    var info = identity();
    var store = getStore(info.storeId);
    if (!store) return false;
    var demo = readPauseDemo();
    if (new URLSearchParams(location.search).get("enableDisableDemo") === "1" && demo.paused && (!demo.storeId || String(demo.storeId) === String(store.id))) return true;
    return isStoreDisabledMeta(store);
  }

  function mountPauseDemoPanel() {
    if (document.getElementById('sa-store-pause-demo')) return;
    var info = identity();
    var demo = readPauseDemo();
    var pausedNow = isCurrentStoreDisabled();
    var panel = document.createElement('div');
    panel.id = 'sa-store-pause-demo';
    panel.className = 'sa-lp-demo sa-lp-demo--pause';
    panel.setAttribute('aria-label', '停用验收开关');
    panel.innerHTML =
      '<div class="sa-lp-demo__title">停用验收开关</div>' +
      '<label class="sa-lp-demo__row">本店状态' +
      '<select id="saPauseDemoStatus">' +
      '<option value="on"' +
      (!pausedNow ? ' selected' : '') +
      '>启用</option>' +
      '<option value="off"' +
      (pausedNow ? ' selected' : '') +
      '>停用</option>' +
      '</select></label>' +
      '<p class="sa-lp-demo__hint">暂停后顶栏灰态+「停用」标与横幅；禁开直播/进货；履约核销充值提现仍可用。</p>' +
      '<button type="button" class="sa-lp-demo__apply" id="saPauseDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var apply = document.getElementById('saPauseDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        var statusEl = document.getElementById('saPauseDemoStatus');
        var off = statusEl && statusEl.value === 'off';
        var storeId = (identity() && identity().storeId) || STAFF_STORE_ID;
        writePauseDemo({ paused: off, storeId: storeId });
        /* 同步写入档案停用表，便于 BD 列表后续读取同一数据源（默认店仅演示覆盖） */
        if (global.MdmArchiveEnableDisable && typeof global.MdmArchiveEnableDisable.setStoreDisabled === 'function') {
          var store = getStore(storeId);
          var storeName = (store && store.name) || '';
          global.MdmArchiveEnableDisable.setStoreDisabled({
            id: storeId,
            name: storeName,
            disabled: !!off
          });
          /* 停用同步合同：待签署撤销，已签署作废 */
          if (off && global.LfContract && typeof global.LfContract.deactivateArchive === 'function') {
            try {
              global.LfContract.deactivateArchive(
                { kind: 'store', id: storeId, name: storeName },
                'DEMO-STORE-DISABLE'
              );
            } catch (err) {
              /* ignore */
            }
          }
        }
        location.reload();
      });
    }
  }

  function defaultSession() {
    return { role: 'staff', storeId: STAFF_STORE_ID, from: 'store-app' };
  }

  function normalize(raw) {
    var next = Object.assign(defaultSession(), raw || {});
    if (next.role !== 'bd') next.role = 'staff';
    next.storeId = resolveStoreId(next.storeId);
    if (next.role === 'staff') next.storeId = STAFF_STORE_ID;
    if (!getStore(next.storeId)) next.storeId = STAFF_STORE_ID;
    if (next.from !== 'bd-app') next.from = 'store-app';
    return next;
  }

  function read() {
    return normalize(readJson(null));
  }

  function write(patch) {
    var next = normalize(Object.assign(read(), patch || {}));
    writeJson(next);
    return next;
  }

  function pageParams() {
    try {
      return new URLSearchParams(location.search || '');
    } catch (e) {
      return new URLSearchParams();
    }
  }

  function applyUrlHints() {
    var params = pageParams();
    var patch = {};
    var from = params.get('from');
    var role = params.get('role');
    var storeId = params.get('storeId');
    if (from === 'bd-app' || role === 'bd') patch.role = 'bd';
    if (from === 'bd-app') patch.from = 'bd-app';
    if (storeId && getStore(storeId)) patch.storeId = storeId;
    if (Object.keys(patch).length) return write(patch);
    return read();
  }

  function maskPhone(phone) {
    var d = String(phone || '').replace(/\D/g, '');
    if (d.length !== 11) return d || '';
    return d.slice(0, 3) + '****' + d.slice(7);
  }

  function identity() {
    var sess = read();
    var store = getStore(sess.storeId) || STORES[0];
    var person = sess.role === 'bd' ? BD : STAFF;
    return {
      role: sess.role,
      from: sess.from,
      storeId: store.id,
      storeName: store.name,
      storeRegion: store.region || '',
      staffId: person.id,
      staffName: person.name,
      staffPhone: person.phone,
      roleLabel: sess.role === 'bd' ? 'BD' : '店长'
    };
  }

  function isBd() {
    return identity().role === 'bd';
  }

  function whoText() {
    var info = identity();
    return (
      '当前门店 ' +
      info.storeName +
      ' · 推广人 ' +
      info.staffName +
      ' ' +
      maskPhone(info.staffPhone)
    );
  }

  function livePromoHref() {
    var info = identity();
    var q = [];
    if (info.from === 'bd-app' || info.role === 'bd') {
      q.push('from=' + (info.from === 'bd-app' ? 'bd-app' : 'store-app'));
      if (info.role === 'bd') q.push('role=bd');
      q.push('storeId=' + encodeURIComponent(info.storeId));
    }
    return 'live-promo.html' + (q.length ? '?' + q.join('&') : '');
  }

  function backHref() {
    var info = identity();
    if (info.from === 'bd-app' || pageParams().get('from') === 'bd-app') {
      if (global.wmsPath && typeof global.wmsPath.page === 'function') {
        return global.wmsPath.page('MDM/mdm_bd_workbench.html');
      }
      return '../../MDM/mdm_bd_workbench.html';
    }
    return 'home.html';
  }

  function persistListUrl() {
    if (!/live-promo\.html/i.test(location.pathname || '')) return;
    var info = identity();
    var url = new URL(location.href);
    if (info.role === 'bd') url.searchParams.set('role', 'bd');
    else url.searchParams.delete('role');
    if (info.from === 'bd-app') url.searchParams.set('from', 'bd-app');
    url.searchParams.set('storeId', info.storeId);
    if (global.history && global.history.replaceState) {
      global.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  function mountDemoPanel() {
    if (document.getElementById('sa-lp-demo')) return;
    var info = identity();
    var panel = document.createElement('div');
    panel.id = 'sa-lp-demo';
    panel.className = 'sa-lp-demo sa-lp-demo--live-promo';
    var storeOpts = STORES.map(function (s) {
      var off =
        global.MdmArchiveEnableDisable && typeof global.MdmArchiveEnableDisable.isStoreDisabledByMeta === 'function'
          ? !!global.MdmArchiveEnableDisable.isStoreDisabledByMeta({ id: s.id, storeId: s.id, name: s.name })
          : false;
      return (
        '<option value="' +
        esc(s.id) +
        '"' +
        (s.id === info.storeId ? ' selected' : '') +
        '>' +
        esc(s.name) +
        (off ? '（停用）' : '') +
        '</option>'
      );
    }).join('');
    panel.innerHTML =
      '<div class="sa-lp-demo__title">直播推广验收开关</div>' +
      '<label class="sa-lp-demo__row">身份' +
      '<select id="saLpDemoRole">' +
      '<option value="staff"' +
      (info.role === 'staff' ? ' selected' : '') +
      '>店长/员工</option>' +
      '<option value="bd"' +
      (info.role === 'bd' ? ' selected' : '') +
      '>BD</option>' +
      '</select></label>' +
      '<label class="sa-lp-demo__row" id="saLpDemoStoreRow">当前门店' +
      '<select id="saLpDemoStore">' +
      storeOpts +
      '</select></label>' +
      '<p class="sa-lp-demo__hint">BD 切到门店后可看该店直播列表；分享绑定该店，推广人是 BD 姓名和手机号。</p>' +
      '<button type="button" class="sa-lp-demo__apply" id="saLpDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);

    function syncStoreRow() {
      var roleEl = document.getElementById('saLpDemoRole');
      var row = document.getElementById('saLpDemoStoreRow');
      var storeEl = document.getElementById('saLpDemoStore');
      var bd = roleEl && roleEl.value === 'bd';
      if (row) row.style.display = bd ? 'flex' : 'none';
      if (storeEl) storeEl.disabled = !bd;
    }
    syncStoreRow();
    var roleEl = document.getElementById('saLpDemoRole');
    if (roleEl) roleEl.addEventListener('change', syncStoreRow);
    var apply = document.getElementById('saLpDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        var role = (document.getElementById('saLpDemoRole') || {}).value || 'staff';
        var storeEl = document.getElementById('saLpDemoStore');
        write({
          role: role,
          storeId: role === 'bd' && storeEl ? storeEl.value : STAFF_STORE_ID
        });
        location.reload();
      });
    }
  }

  global.SaLivePromoSession = {
    STORES: STORES,
    STAFF: STAFF,
    BD: BD,
    STAFF_STORE_ID: STAFF_STORE_ID,
    read: read,
    write: write,
    applyUrlHints: applyUrlHints,
    getStore: getStore,
    identity: identity,
    isBd: isBd,
    isCurrentStoreDisabled: isCurrentStoreDisabled,
    isStoreDisabledMeta: isStoreDisabledMeta,
    readPauseDemo: readPauseDemo,
    writePauseDemo: writePauseDemo,
    maskPhone: maskPhone,
    whoText: whoText,
    livePromoHref: livePromoHref,
    backHref: backHref,
    persistListUrl: persistListUrl,
    mountDemoPanel: mountDemoPanel,
    mountPauseDemoPanel: mountPauseDemoPanel
  };
})(window);
