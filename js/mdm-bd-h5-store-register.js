/**
 * 门店扫码 H5：注册 / 补充资料 / 提交后状态 — 对齐 bd-guanli-main
 * 店长扫码注册不填事业线、品牌名称、业务线；BD 添加/编辑仍必填。
 * StoreRegistrationForm + H5StoreRegisterPage + H5StoreStatusPage
 */
(function () {
  var MOCK_POIS = [
    {
      id: 'poi-xf',
      displayName: '鲜丰水果文一西路店',
      regionCascade: '浙江省 / 杭州市 / 西湖区',
      detailAddress: '文一西路 558 号 1 层临街',
      lng: 120.09841,
      lat: 30.28552,
      mapX: 42,
      mapY: 48
    },
    {
      id: 'poi-oldbbq',
      displayName: '老城烧烤武林店',
      regionCascade: '浙江省 / 杭州市 / 拱墅区',
      detailAddress: '武林广场延安路 508 号',
      lng: 120.16352,
      lat: 30.27622,
      mapX: 55,
      mapY: 38
    },
    {
      id: 'poi-sams',
      displayName: '山姆会员商店奥体店',
      regionCascade: '浙江省 / 杭州市 / 滨江区',
      detailAddress: '飞虹路 1408 号',
      lng: 120.23688,
      lat: 30.21005,
      mapX: 68,
      mapY: 62
    }
  ];
  var REGION_PRESETS = [
    '浙江省 / 杭州市 / 西湖区',
    '浙江省 / 杭州市 / 拱墅区',
    '浙江省 / 杭州市 / 滨江区',
    '浙江省 / 杭州市 / 上城区',
    '浙江省 / 杭州市 / 余杭区',
    '—'
  ];
  var BD_WAREHOUSES = ['华东 RDC-杭州', '杭州城市前置仓', '图书中央仓'];
  var BD_CODE_TO_NAME = { BD20240001: '李泽峰', BD2024LZF: '李泽峰' };
  /** 与人员中心 BD 列表 / 门店档案 boundBd 枚举一致 */
  var BD_NAME_OPTIONS = ['李泽峰', '李明', '赵丽', '王强', '周杰', '张芳'];
  /** 新增可选：加盟店、联营店、直营店，资料均按加盟店填写。 */
  var PARTNER_DIVISIONS = ['加盟店', '联营店', '直营店'];
  var MDM_BD_CURRENT_KEY = 'mdmBdCurrentBd';
  var MDM_BD_ROLE_KEY = 'mdmBdAccountRole';

  function qsParse() {
    var p = {};
    location.search
      .slice(1)
      .split('&')
      .forEach(function (x) {
        var a = x.split('=');
        if (a[0]) p[decodeURIComponent(a[0])] = decodeURIComponent((a[1] || '').replace(/\+/g, ' '));
      });
    return p;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function resolveBdName(id) {
    if (!id || id === '—') return '—';
    return BD_CODE_TO_NAME[id] || id;
  }

  function getMdmBdCurrentAccount() {
    try {
      var v = sessionStorage.getItem(MDM_BD_CURRENT_KEY);
      if (v && String(v).trim()) return String(v).trim();
    } catch (e) {}
    return '李泽峰';
  }

  function resolveBdSuperAdmin() {
    try {
      if (sessionStorage.getItem(MDM_BD_ROLE_KEY) === 'super') return true;
      var cu = JSON.parse(sessionStorage.getItem('currentUser') || 'null');
      if (cu && (cu.role === 'super' || cu.username === 'admin')) return true;
    } catch (e) {}
    var q = qsParse();
    if (q.bdRole === 'super' || q.role === 'super') return true;
    if (document.body && document.body.getAttribute('data-bd-role') === 'super') return true;
    return false;
  }

  function resolveBoundBdForCtx(isCreate, record, loginBd) {
    if (isCreate) return loginBd;
    if (record && record.boundBd) return String(record.boundBd).trim();
    return loginBd;
  }

  function defaultWarehouse(bdKey) {
    return BD_WAREHOUSES[0];
  }

  function normalizePartnerDivision(v) {
    var t = String(v || '').trim();
    if (t === '生鲜店' || t === '同行店') return '加盟店';
    if (t === '合作店') return '联营店';
    if (!t) return '加盟店';
    return t;
  }

  function partnerChoices(current) {
    var list = PARTNER_DIVISIONS.slice();
    if (current && list.indexOf(current) < 0) list.push(current);
    return list;
  }

  function usesFranchiseMaterials(v) {
    v = normalizePartnerDivision(v);
    return v === '加盟店' || v === '联营店' || v === '直营店';
  }

  function filterPois(q) {
    var t = String(q || '').trim();
    if (!t) return [];
    var lower = t.toLowerCase();
    return MOCK_POIS.filter(function (p) {
      return (
        p.displayName.indexOf(t) >= 0 ||
        p.displayName.toLowerCase().indexOf(lower) >= 0 ||
        p.detailAddress.indexOf(t) >= 0 ||
        p.regionCascade.indexOf(t) >= 0
      );
    });
  }

  function maskPhone(p) {
    var d = String(p).replace(/\D/g, '');
    if (d.length >= 11) return d.slice(0, 3) + '****' + d.slice(-4);
    return p || '';
  }

  function formatCoords(p) {
    return '经度 ' + p.lng.toFixed(5) + '，纬度 ' + p.lat.toFixed(5) + '（地图选点）';
  }

  function h5BaseUrl() {
    var bp = window.bdPage || function (f) {
      return f;
    };
    var u = bp('mdm_bd_h5.html');
    if (/^https?:/i.test(u)) return u.replace(/#.*$/, '');
    var loc = window.location.pathname.replace(/[^/]+$/, '');
    if (u.indexOf('/') === 0) return window.location.origin + u;
    return window.location.origin + loc + u;
  }

  function navigateStatus(params) {
    var q = new URLSearchParams(params).toString();
    window.location.href = h5BaseUrl().split('?')[0] + '?' + q + '#status';
  }

  function renderBlocked(title, msg) {
    return (
      '<div class="h5-block-title-bar"><h1>' +
      esc(title) +
      '</h1></div>' +
      '<div class="h5-block-msg"><p>' +
      esc(msg) +
      '</p></div>'
    );
  }

  function renderStatusPage() {
    var q = qsParse();
    var STATUS = {
      pending: {
        title: '申请已提交',
        desc: '门店注册资料已提交至 BD 审核处，请等待 BD 审核。审核结果将由 BD 同步通知。',
        badge: '待审核',
        tone: 'h5-st-icon--amber'
      },
      updated: {
        title: '资料已更新',
        desc: '您提交的门店资料已同步至 BD，请等待 BD 审核。如需继续修改可返回表单。',
        badge: '待审核',
        tone: 'h5-st-icon--sky'
      },
      cancelled: {
        title: '已取消',
        desc: '本次填写已取消，未提交注册。如需注册请重新扫码打开链接。',
        badge: '已取消',
        tone: 'h5-st-icon--muted'
      },
      approved: {
        title: '审核通过',
        desc: '门店资料审核已通过，后续将由 BD 协助完成进件与开店准备。',
        badge: '审核成功',
        tone: 'h5-st-icon--green'
      }
    };
    var raw = q.status || 'pending';
    var meta = STATUS[raw === 'draft' || !STATUS[raw] ? 'pending' : raw];
    var storeName = q.storeName || '您的门店';
    var bdId = q.bdId || '—';
    var storeId = (q.storeId || '').trim();
    var bdName = (q.bdName || '').trim() || resolveBdName(bdId);
    var showId = bdId !== '—' && bdName !== bdId;

    var now = new Date();
    var pad = function (n) {
      return n < 10 ? '0' + n : '' + n;
    };
    var submittedAt =
      now.getFullYear() +
      '-' +
      pad(now.getMonth() + 1) +
      '-' +
      pad(now.getDate()) +
      ' ' +
      pad(now.getHours()) +
      ':' +
      pad(now.getMinutes());

    var backQs = new URLSearchParams();
    if (bdId !== '—') backQs.set('bdId', bdId);
    if (storeId) backQs.set('storeId', storeId);
    var backHref = h5BaseUrl().split('?')[0] + (backQs.toString() ? '?' + backQs.toString() : '') + '#register';

    return (
      '<div class="h5-status-wrap">' +
      '<div class="h5-status-card">' +
      '<div class="h5-st-icon ' +
      meta.tone +
      '">⌛</div>' +
      '<h1 class="h5-st-title">' +
      esc(meta.title) +
      '</h1>' +
      '<p class="h5-st-desc">' +
      esc(meta.desc) +
      '</p>' +
      '<div class="h5-st-meta">' +
      '<div class="h5-st-rowline"><span class="h5-muted">当前状态</span><span class="h5-badge">' +
      esc(meta.badge) +
      '</span></div>' +
      '<div class="h5-st-grid">' +
      '<div class="h5-st-line"><span class="h5-muted">门店名称</span><b>' +
      esc(storeName) +
      '</b></div>' +
      '<div class="h5-st-line"><span class="h5-muted">绑定 BD</span><div class="h5-st-bd">' +
      '<span>' +
      esc(bdName) +
      '</span>' +
      (showId ? '<small>工号 ' + esc(bdId) + '</small>' : '') +
      '</div></div>' +
      '<div class="h5-st-line"><span class="h5-muted">提交时间</span><b>' +
      (raw === 'cancelled' ? '—' : esc(submittedAt)) +
      '</b></div>' +
      '</div></div>' +
      (raw !== 'cancelled'
        ? '<div class="h5-st-actions">' +
          '<button type="button" class="bd-btn bd-btn-outline" id="h5StRefresh">刷新状态</button>' +
          '<button type="button" class="bd-btn bd-btn-primary" id="h5StContinue">继续填写</button>' +
          '</div>'
        : '') +
      '</div></div>'
    );
  }

  function bindStatus(root) {
    var r = document.getElementById('h5StRefresh');
    if (r) r.onclick = function () {
      window.location.reload();
    };
    var c = document.getElementById('h5StContinue');
    if (c)
      c.onclick = function () {
        var q = qsParse();
        var backQs = new URLSearchParams();
        if (q.bdId) backQs.set('bdId', q.bdId);
        if (q.storeId) backQs.set('storeId', q.storeId);
        window.location.href = h5BaseUrl().split('?')[0] + (backQs.toString() ? '?' + backQs.toString() : '') + '#register';
      };
  }

  var BD_STORES_SESSION_KEY = 'lf_bd_stores_v1';

  function bdStoresPageHref() {
    var bp = window.bdPage || function (f) {
      return f;
    };
    return bp('mdm_bd_stores.html');
  }

  function findPoiIdByAddress(detail) {
    var t = String(detail || '').trim();
    if (!t) return null;
    var hit = MOCK_POIS.find(function (p) {
      return t.indexOf(p.detailAddress) >= 0 || p.detailAddress.indexOf(t) >= 0;
    });
    return hit ? hit.id : null;
  }

  function mapJsonStoreToSt(rec) {
    var pid = findPoiIdByAddress(rec.detailAddress);
    var st0 = {
      storeSubject: rec.storeSubject && rec.storeSubject !== '—' ? rec.storeSubject : rec.name || '',
      name: rec.name || '',
      shortName: rec.shortName && rec.shortName !== '—' ? rec.shortName : '',
      warehouse: rec.warehouse || defaultWarehouse('BD20240001'),
      partnerDivision: normalizePartnerDivision(rec.partnerDivision),
      storeTypeDetail: (rec.storeType && rec.storeType !== '—' ? rec.storeType : '') || '',
      hasRef: rec.hasRefrigeratedCabinet || '',
      hasFre: rec.hasFreezerCabinet || '',
      refPhotos: [],
      frePhotos: [],
      mapQuery: rec.name || '',
      selectedPoiId: pid,
      regionCascade: (rec.regionCascade || '').replace(/\s*\/\s*/g, ' / ') || '',
      detailAddress: rec.detailAddress || '',
      gaodeTxt: rec.gaodeLocationText || '',
      frontPhoto: !!rec.frontPhotoUploaded,
      contactPhone: String(rec.contactPhone || '').replace(/\*+/, '0000'),
      verifyCode: '8888',
      contactName: rec.contactName || '',
      storeArea: rec.storeArea || '',
      storeFloors: rec.storeFloors || '',
      vidF: rec.videoStorefrontIntroUrl || '',
      vidI: rec.videoInteriorIntroUrl || '',
      householdsWithin500m: rec.householdsWithin500m || '',
      dailyOrderVolume: rec.dailyOrderVolume || '',
      staffCount: rec.staffCount || '',
      liveCommerceUnderstanding: rec.liveCommerceUnderstanding || '',
      dailyOpsCooperationNote: rec.dailyOpsCooperationNote || '',
      privateLiveRoiExpectation: rec.privateLiveRoiExpectation || '',
      privateCommerceFamiliarity: rec.privateCommerceFamiliarity || '',
      surroundingCommunityNote: rec.surroundingCommunityNote || '',
      confidenceReach1000: rec.confidenceReach1000 || '',
      specialCircumstancesNote:
        rec.specialCircumstancesNote && rec.specialCircumstancesNote !== '—' ? rec.specialCircumstancesNote : '',
      specialPhotos: [],
      otherPlatforms: rec.otherPlatformsCooperation || '',
      broadcastPhotos: [],
      companyCb: !!rec.companyCallbackNotified,
      boundBd: rec.boundBd || '',
      bizLine: rec.bizLine || '',
      brandName: rec.brandName || '',
      bizLines: window.StoreBizStructure ? window.StoreBizStructure.normalizeBiz(rec.bizLines) : [],
      entryMaterials: rec.entryMaterials || null,
      rbfApply: rec.rbfApply || '',
      rbfLevel: rec.rbfLevel || '',
      rbfQuota: rec.rbfQuota || '',
      rbfTimes: rec.rbfTimes || '1',
      rbfDeposit: rec.rbfDeposit || '',
      rbfVoucherName: rec.rbfVoucherName || ''
    };
    if (!st0.selectedPoiId && st0.regionCascade && st0.detailAddress) {
      st0.selectedPoiId = 'legacy';
    }
    if (!st0.gaodeTxt && st0.selectedPoiId && st0.selectedPoiId !== 'legacy') {
      var po = MOCK_POIS.find(function (x) {
        return x.id === st0.selectedPoiId;
      });
      if (po) st0.gaodeTxt = formatCoords(po);
    }
    return st0;
  }

  function fmtNowBd() {
    var now = new Date();
    var p = function (n) {
      return n < 10 ? '0' + n : '' + n;
    };
    return (
      now.getFullYear() +
      '-' +
      p(now.getMonth() + 1) +
      '-' +
      p(now.getDate()) +
      ' ' +
      p(now.getHours()) +
      ':' +
      p(now.getMinutes())
    );
  }

  function applyStToStoreRecord(st, rec, boundBdName, submitMode, isCreate) {
    var masked = st.contactPhone;
    var contactLine = ((st.contactName || '').trim() + ' ' + (masked || '').trim()).trim() || '—';
    var addrLine =
      [st.regionCascade, (st.detailAddress || '').trim()].join(' ').replace(/\s+/g, ' ').trim() || '—';
    var typeTrim = (st.storeTypeDetail || '').trim();
    var phase;
    if (submitMode === 'draft') {
      phase = isCreate ? 'draft' : rec.phase;
    } else {
      if (isCreate) phase = 'awaiting_leader';
      else if (rec.phase === 'draft') phase = 'awaiting_leader';
      else if (rec.phase === 'awaiting_bd') phase = 'awaiting_leader';
      else phase = rec.phase;
    }
    var out = Object.assign({}, rec, {
      name: (st.name || '').trim() || (isCreate ? '未命名门店' : rec.name),
      storeSubject: (st.storeSubject || '').trim() || '—',
      storeType: typeTrim || rec.storeType || '—',
      shortName: (st.shortName || '').trim() || '—',
      warehouse: st.warehouse || rec.warehouse,
      boundBd: boundBdName,
      partnerDivision: normalizePartnerDivision(st.partnerDivision || rec.partnerDivision),
      regionCascade: st.regionCascade,
      detailAddress: st.detailAddress,
      contactPhone: masked || rec.contactPhone,
      contactName: st.contactName,
      contact: contactLine,
      address: addrLine,
      withdrawPhone: masked || rec.withdrawPhone || '—',
      hasRefrigeratedCabinet: st.hasRef || undefined,
      hasFreezerCabinet: st.hasFre || undefined,
      frontPhotoUploaded: !!st.frontPhoto,
      gaodeLocationText: st.gaodeTxt,
      storeArea: st.storeArea,
      storeFloors: st.storeFloors,
      householdsWithin500m: st.householdsWithin500m,
      dailyOrderVolume: st.dailyOrderVolume,
      staffCount: st.staffCount,
      liveCommerceUnderstanding: st.liveCommerceUnderstanding,
      dailyOpsCooperationNote: st.dailyOpsCooperationNote,
      privateLiveRoiExpectation: st.privateLiveRoiExpectation,
      privateCommerceFamiliarity: st.privateCommerceFamiliarity,
      surroundingCommunityNote: st.surroundingCommunityNote,
      confidenceReach1000: st.confidenceReach1000,
      entryMaterials: st.entryMaterials || rec.entryMaterials,
      videoStorefrontIntroUrl: st.vidF || rec.videoStorefrontIntroUrl || undefined,
      videoInteriorIntroUrl: st.vidI || rec.videoInteriorIntroUrl || undefined,
      videoStorefrontIntroDone: !!(st.vidF || rec.videoStorefrontIntroDone),
      videoInteriorIntroDone: !!(st.vidI || rec.videoInteriorIntroDone),
      specialCircumstancesNote: (st.specialCircumstancesNote || '').trim() || '—',
      otherPlatformsCooperation: (st.otherPlatforms || '').trim() || '—',
      companyCallbackNotified: !!st.companyCb,
      bizLine: st.bizLine || '',
      brandName: st.brandName || '',
      bizLines: (st.bizLines || []).slice(),
      phase: phase
    });
    if (document.getElementById('rbfSec')) {
      out.rbfApply = st.rbfApply || '';
      out.rbfLevel = st.rbfLevel || '';
      out.rbfQuota = st.rbfQuota || '';
      out.rbfTimes = st.rbfTimes || '1';
      out.rbfDeposit = st.rbfDeposit || '';
      out.rbfVoucherName = st.rbfVoucherName || '';
      out.rbfCaptured = true;
    }
    if (submitMode === 'submit' && !isCreate && rec.phase === 'awaiting_bd' && phase === 'awaiting_leader') {
      if (!out.auditHistory) out.auditHistory = [];
      out.auditHistory = out.auditHistory.concat([
        {
          id: 'h' + Date.now(),
          stage: 'BD初审',
          auditorLabel: 'BD · ' + boundBdName,
          auditedAt: fmtNowBd(),
          result: '通过',
          remark: '资料修订并提交终审'
        }
      ]);
      out.bdApprovedAt = fmtNowBd();
    }
    if (isCreate && submitMode === 'submit') {
      out.submittedAt = fmtNowBd();
    }
    if (isCreate && submitMode === 'draft') {
      out.phase = 'draft';
    }
    return out;
  }

  var _bdStoresLoadedOnce = null;

  function mountBdStoreFormPage() {
    var root = document.getElementById('bd-store-form-root');
    if (!root || document.body.getAttribute('data-bd-store-form') !== '1') return false;

    var storesUrl =
      (document.body.getAttribute('data-json-stores') || '').trim() ||
      new URL('../js/mdm-bd-store-audits.json', location.href).toString();

    function migrateFreshPartner(list) {
      var changed = false;
      (list || []).forEach(function (s) {
        if (!s || !s.partnerDivision) return;
        var next = normalizePartnerDivision(s.partnerDivision);
        if (next !== s.partnerDivision) {
          s.partnerDivision = next;
          changed = true;
        }
      });
      return changed;
    }

    function resolveFromSession(base) {
      var raw = sessionStorage.getItem(BD_STORES_SESSION_KEY);
      if (raw) {
        try {
          var o = JSON.parse(raw);
          if (Array.isArray(o) && o.length) {
            if (migrateFreshPartner(o)) {
              try {
                sessionStorage.setItem(BD_STORES_SESSION_KEY, JSON.stringify(o));
              } catch (e2) {}
            }
            return o;
          }
        } catch (e) {}
      }
      var list = Array.isArray(base) ? base : [];
      migrateFreshPartner(list);
      return list;
    }

    function paint(data) {
      var merged = resolveFromSession(data);
      _bdStoresLoadedOnce = merged;
      var h = (location.hash || '').replace(/^#/, '');
      var isCreate = h === 'new' || h === '';
      var editId = null;
      if (h.indexOf('edit/') === 0) editId = parseInt(h.replace(/^edit\//, ''), 10);
      var record = null;
      if (!isCreate && editId != null && !isNaN(editId)) {
        record = merged.find(function (s) {
          return String(s.id) === String(editId);
        });
      }
      var loginBd = getMdmBdCurrentAccount();
      var isSuperAdmin = resolveBdSuperAdmin();
      var bdCtx = {
        mode: 'bd',
        isCreate: isCreate,
        record: record,
        stores: merged,
        loginBd: loginBd,
        isSuperAdmin: isSuperAdmin,
        boundBd: resolveBoundBdForCtx(isCreate, record, loginBd)
      };
      renderForm(root, bdCtx);
    }

    if (window.__BD_STORE_AUDITS__) {
      paint(window.__BD_STORE_AUDITS__);
    } else {
      root.innerHTML =
        '<p class="bd-empty" style="margin:24px;text-align:center;font-size:14px;color:var(--bd-muted)">加载中…</p>';
      fetch(storesUrl)
        .then(function (r) {
          if (!r.ok) throw new Error('bad status');
          return r.json();
        })
        .then(paint)
        .catch(function () {
          root.innerHTML =
            '<div class="h5-block-title-bar"><h1>提示</h1></div>' +
            '<div class="h5-block-msg"><p style="margin:16px;color:var(--bd-muted);font-size:14px;text-align:center">无法加载门店数据。</p></div>';
        });
    }
    if (!mountBdStoreFormPage._wired) {
      mountBdStoreFormPage._wired = true;
      window.addEventListener('hashchange', function () {
        if (document.body.getAttribute('data-bd-store-form') !== '1') return;
        var base = _bdStoresLoadedOnce ? _bdStoresLoadedOnce.slice() : window.__BD_STORE_AUDITS__ || [];
        paint(Array.isArray(base) ? base : []);
      });
    }
    return true;
  }

  function renderForm(root, bdCtx) {
    bdCtx = bdCtx || null;
    var isBdApp = !!(bdCtx && bdCtx.mode === 'bd');
    var q = qsParse();
    var storeIdRaw = '';
    var supplementMode = false;
    var phaseBlocked = false;
    var boundBd;
    var loginBd = '李泽峰';
    var isSuperAdmin = false;

    if (isBdApp) {
      if (!bdCtx.isCreate && (!bdCtx.record || bdCtx.record.id == null)) {
        root.innerHTML = renderBlocked('编辑门店', '门店不存在或已被删除。');
        return;
      }
      loginBd = bdCtx.loginBd || getMdmBdCurrentAccount();
      isSuperAdmin = !!bdCtx.isSuperAdmin;
      boundBd = bdCtx.boundBd || resolveBoundBdForCtx(bdCtx.isCreate, bdCtx.record, loginBd);
    } else {
      var bdId = (q.bdId || q.bdEmployeeCode || 'BD20240001').trim();
      storeIdRaw = (q.storeId || '').trim();
      boundBd = bdId;

      if (storeIdRaw === '404') {
        root.innerHTML = renderBlocked('门店资料', '未找到该门店，链接可能已失效。请联系拓展 BD 重新获取补充资料链接。');
        return;
      }
      supplementMode = storeIdRaw === '1';
      phaseBlocked = storeIdRaw === '2';
      if (phaseBlocked) {
        root.innerHTML = renderBlocked(
          '门店资料',
          '当前门店状态无需店长在此补充资料；若有疑问请联系拓展 BD。'
        );
        return;
      }
    }

    var MAX_REF = 5;
    var MAX_SP = 6;
    var MAX_BR = 6;

    var st = {
      storeSubject: '',
      name: '',
      shortName: '',
      boundBd: boundBd,
      warehouse: defaultWarehouse(boundBd),
      partnerDivision: normalizePartnerDivision('加盟店'),
      storeTypeDetail: '',
      hasRef: '',
      hasFre: '',
      refPhotos: [],
      frePhotos: [],
      mapQuery: '',
      selectedPoiId: null,
      regionCascade: '',
      detailAddress: '',
      gaodeTxt: '',
      frontPhoto: false,
      contactPhone: '',
      verifyCode: '',
      contactName: '',
      storeArea: '',
      storeFloors: '',
      vidF: '',
      vidI: '',
      householdsWithin500m: '',
      dailyOrderVolume: '',
      staffCount: '',
      liveCommerceUnderstanding: '',
      dailyOpsCooperationNote: '',
      privateLiveRoiExpectation: '',
      privateCommerceFamiliarity: '',
      surroundingCommunityNote: '',
      confidenceReach1000: '',
      specialCircumstancesNote: '',
      specialPhotos: [],
      otherPlatforms: '',
      broadcastPhotos: [],
      companyCb: false,
      bizLine: '',
      brandName: '',
      bizLines: [],
      rbfApply: '',
      rbfLevel: '',
      rbfQuota: '',
      rbfTimes: '1',
      rbfDeposit: '',
      rbfVoucherName: ''
    };

    if (isBdApp && !bdCtx.isCreate && bdCtx.record) {
      var mapped = mapJsonStoreToSt(bdCtx.record);
      Object.keys(mapped).forEach(function (k) {
        st[k] = mapped[k];
      });
    }

    function showRbf() {
      if (isBdApp) return !!(bdCtx && (bdCtx.isCreate || (bdCtx.record && bdCtx.record.rbfCaptured)));
      return !supplementMode;
    }

    function ynRadios(name, current) {
      return (
        '<div class="h5-yn">' +
        ['是', '否']
          .map(function (label) {
            return (
              '<label><input type="radio" name="' +
              name +
              '" value="' +
              label +
              '"' +
              (current === label ? ' checked' : '') +
              '> ' +
              label +
              '</label>'
            );
          })
          .join('') +
        '</div>'
      );
    }

    function secRbf() {
      var levels = ['A', 'B', 'C', 'D']
        .map(function (grade) {
          return (
            '<option value="' +
            grade +
            '"' +
            (st.rbfLevel === grade ? ' selected' : '') +
            '>' +
            grade +
            '</option>'
          );
        })
        .join('');
      var extraOn = st.rbfApply === '是';
      var fileOn = extraOn && st.rbfDeposit === '是';
      return (
        '<section class="h5-sec" id="rbfSec"><div class="h5-sec-head"><span class="h5-sec-ic">R</span><div><h3 class="h5-sec-t">RBF联营</h3>' +
        '<p class="h5-sec-s">是否申请 RBF 联营。选「是」后填写等级、额度和保证金</p></div></div>' +
        '<div class="h5-sec-body">' +
        field('是否申请RBF联营', true, ynRadios('f_rbf_apply', st.rbfApply)) +
        '<div id="rbfExtra"' +
        (extraOn ? '' : ' hidden') +
        '>' +
        field(
          'RBF等级',
          true,
          '<select class="h5-input" id="f_rbf_level"><option value="">请选择</option>' + levels + '</select>'
        ) +
        field(
          '门店额度',
          true,
          '<input type="text" class="h5-input" id="f_rbf_quota" inputmode="decimal" placeholder="请输入门店额度" value="' +
            esc(st.rbfQuota || '') +
            '" />',
          '元，最多两位小数'
        ) +
        field(
          '需求发布次数',
          true,
          '<input type="text" class="h5-input" id="f_rbf_times" inputmode="numeric" placeholder="请输入需求发布次数" value="' +
            esc(st.rbfTimes || '1') +
            '" />',
          '次'
        ) +
        field('保证金是否缴纳', true, ynRadios('f_rbf_deposit', st.rbfDeposit)) +
        '<div id="rbfVoucher"' +
        (fileOn ? '' : ' hidden') +
        '>' +
        field(
          '缴纳凭证',
          true,
          '<input type="file" accept="image/*,.pdf" class="h5-hidden" id="f_rbf_file" />' +
            '<button type="button" class="bd-btn bd-btn-outline h5-up-btn" id="f_rbf_pick">上传凭证</button>' +
            '<span class="h5-hint-r" id="f_rbf_file_name">' +
            esc(st.rbfVoucherName || '支持图片或 PDF，不超过 800KB') +
            '</span>'
        ) +
        '</div></div></div></section>'
      );
    }

    function syncRbfPanels() {
      var extra = document.getElementById('rbfExtra');
      var voucher = document.getElementById('rbfVoucher');
      if (extra) extra.hidden = st.rbfApply !== '是';
      if (voucher) voucher.hidden = !(st.rbfApply === '是' && st.rbfDeposit === '是');
    }

    function policyOn() {
      return !!st.partnerDivision;
    }
    function isFP() {
      return usesFranchiseMaterials(st.partnerDivision);
    }
    function poiListHtml() {
      var list = filterPois(st.mapQuery);
      if (!String(st.mapQuery).trim()) {
        return '<p class="h5-hint">输入关键字展示候选列表；点选一行即可完成地图选点。</p>';
      }
      if (!list.length) {
        return '<p class="h5-poi-empty">未找到匹配项，请更换关键字（演示仅含少量示例数据）</p>';
      }
      return list
        .map(function (p) {
          var active = st.selectedPoiId === p.id ? ' is-active' : '';
          return (
            '<button type="button" class="h5-poi-item' +
            active +
            '" data-poi="' +
            esc(p.id) +
            '">' +
            '<div class="h5-poi-title">' +
            esc(p.displayName) +
            '</div>' +
            '<div class="h5-poi-sub">' +
            esc(p.regionCascade + ' · ' + p.detailAddress) +
            '</div></button>'
          );
        })
        .join('');
    }

    function mapMarkerStyle() {
      if (st.selectedPoiId === 'legacy') return 'left:50%;top:50%;';
      var p = MOCK_POIS.find(function (x) {
        return x.id === st.selectedPoiId;
      });
      if (!p) return '';
      return 'left:' + p.mapX + '%;top:' + p.mapY + '%;';
    }

    function fullRender() {
      var whOpts = BD_WAREHOUSES.slice();
      if (st.warehouse && whOpts.indexOf(st.warehouse) < 0) whOpts.unshift(st.warehouse);
      var pageTitle = supplementMode ? '补充门店资料' : '门店注册';
      var subLbl = supplementMode ? '资料补充' : '扫码注册';
      var heroDesc = supplementMode
        ? '请根据 BD 要求查漏补缺；提交后资料将同步给 BD，仍需等待审核。'
        : '请按实际情况填写门店注册资料，提交后将进入审核流程。';
      if (isBdApp) {
        pageTitle = bdCtx.isCreate ? '添加门店' : '编辑门店';
        subLbl = '门店资料';
        heroDesc =
          '以下内容用于门店入驻审核，须如实填写；资料不全将无法进入审核。加盟店、联营店、直营店均按加盟店资料填写。提交时将提示疑似重复门店，审核人员仍会核实选址。';
      }

      var html =
        '<div class="h5-form-root">' +
        '<div class="h5-head-bar">' +
        '<button type="button" class="h5-back" id="h5HeadBack" aria-label="返回">‹</button>' +
        '<h1>' +
        esc(pageTitle) +
        '</h1></div>' +
        '<div class="h5-hero-card">' +
        '<p class="h5-hero-k">' +
        esc(subLbl) +
        '</p>' +
        '<h2 class="h5-hero-t">' +
        esc(st.name.trim() || '未命名门店') +
        '</h2>' +
        '<p class="h5-hero-d">' +
        esc(heroDesc) +
        '</p></div>' +
        '<div class="h5-sections">' +
        secBuilding() +
        (showRbf() ? secRbf() : '') +
        (window.MdmEntryMaterials ? window.MdmEntryMaterials.h5Section() : '') +
        secDelivery() +
        (!policyOn() ? '<div class="h5-dash-hint">请先选择「门店合作类型」，系统将展示对应的资料项。</div>' : '') +
        (policyOn()
          ? secAddr() +
            secFacade() +
            secContact() +
            secFranchiseMedia() +
            secFranchiseOps() +
            secFranchiseSpecial() +
            secCompany()
          : '') +
        '</div>' +
        '<div class="h5-footer-bar">' +
        (isBdApp
          ? '<button type="button" class="bd-btn bd-btn-ghost" id="h5Cancel">取消</button>' +
            '<button type="button" class="bd-btn bd-btn-outline" id="h5Draft" style="box-shadow:none">保存资料</button>' +
            '<button type="button" class="bd-btn bd-btn-primary" id="h5Submit">保存并提交</button>'
          : '<button type="button" class="bd-btn bd-btn-ghost" id="h5Cancel">取消</button>' +
            '<button type="button" class="bd-btn bd-btn-primary" id="h5Submit">提交申请</button>') +
        '</div></div>';

      root.innerHTML = html;

      if (window.LfArchiveSchema && typeof window.LfArchiveSchema.syncSurface === 'function') {
        var form = root.querySelector('.h5-form-root') || root;
        window.LfArchiveSchema.syncSurface(form, 'subject.store', { mode: 'form' });
        var hero = form.querySelector('.h5-hero-card');
        var tips = form.querySelector('[data-as-surface="tips"]');
        if (tips && hero) hero.insertAdjacentElement('afterend', tips);
        var footer = form.querySelector('.h5-footer-bar');
        form.querySelectorAll('[data-as-surface="fields"]').forEach(function (node) {
          if (footer) form.insertBefore(node, footer);
        });
      }
      bindFormEvents();
      if (window.MdmEntryMaterials) {
        var entrySaved = st.entryMaterials || window.MdmEntryMaterials.load('store', st.name);
        if (entrySaved) window.MdmEntryMaterials.fill(window.MdmEntryMaterials.h5Root(root) || root, entrySaved);
      }
    }

    function secBuilding() {
      return (
        '<section class="h5-sec"><div class="h5-sec-head"><span class="h5-sec-ic">■</span><div><h3 class="h5-sec-t">基础信息</h3>' +
        '<p class="h5-sec-s">名称与负责 BD</p></div></div>' +
        '<div class="h5-sec-body">' +
        field(
          '门店主体',
          true,
          '<input type="text" class="h5-input" id="f_subject" placeholder="请输入门店主体" />',
          '营业执照主体 / 实际经营主体'
        ) +
        field(
          '门店名称',
          true,
          '<input type="text" class="h5-input" id="f_name" placeholder="请输入门店名称" />',
          '尽量以小区、道路或原店铺名为准'
        ) +
        field('门店简称', false, '<input type="text" class="h5-input" id="f_short" placeholder="如：鲜丰-文一西路店" />', '对外简称，≠ 标签') +
        (function () {
          var bdVal = st.boundBd || boundBd;
          var inner;
          var hint;
          if (isBdApp && isSuperAdmin) {
            inner =
              '<select class="h5-input" id="f_boundbd">' +
              BD_NAME_OPTIONS.map(function (n) {
                return (
                  '<option value="' +
                  esc(n) +
                  '"' +
                  (n === bdVal ? ' selected' : '') +
                  '>' +
                  esc(n) +
                  '</option>'
                );
              }).join('') +
              '</select>';
            hint = '超管可指定负责 BD';
          } else if (isBdApp) {
            inner =
              '<input type="text" class="h5-input h5-input-dis" id="f_boundbd" readonly value="' +
              esc(bdVal) +
              '" />';
            hint = bdCtx.isCreate
              ? '默认当前登录 BD，不可更改'
              : '创建该商户/门店的 BD，不可更改';
          } else {
            inner =
              '<input type="text" class="h5-input h5-input-dis" readonly value="' +
              esc(bdVal) +
              '" />';
            hint = supplementMode
              ? '由 BD 转发链接确定，不可更改'
              : '默认当前登录账号，不可更改';
          }
          return field('绑定 BD', true, inner, hint);
        })() +
        (isBdApp ? bizStructureFields() : '') +
        '</div></section>'
      );
    }

    function secDelivery() {
      var whOpts = BD_WAREHOUSES.slice();
      if (st.warehouse && whOpts.indexOf(st.warehouse) < 0) whOpts.unshift(st.warehouse);
      return (
        '<section class="h5-sec"><div class="h5-sec-head"><span class="h5-sec-ic">◆</span><div><h3 class="h5-sec-t">配送与分类</h3>' +
        '<p class="h5-sec-s">配送仓库默认随绑定 BD，可手动调整；门店合作类型与设备归类</p></div></div>' +
        '<div class="h5-sec-body">' +
        field(
          '配送仓库',
          true,
          '<select class="h5-input" id="f_wh">' +
          whOpts
            .map(function (w) {
              return '<option value="' + esc(w) + '">' + esc(w) + '</option>';
            })
            .join('') +
          '</select>',
          '默认：' + esc(defaultWarehouse(boundBd)) + '（与当前 BD 关联）'
        ) +
        field(
          '门店合作类型',
          true,
          '<select class="h5-input" id="f_partner">' +
          partnerChoices(st.partnerDivision)
            .map(function (d) {
              return '<option value="' + esc(d) + '">' + esc(d) + '</option>';
            })
            .join('') +
          '</select>',
          '三类均按加盟店资料填写'
        ) +
        (policyOn()
          ? field(
              '门店类型',
              true,
              '<input type="text" class="h5-input" id="f_storetype" placeholder="请填写实际业态" />',
              '如社区生鲜店、团购自提点等'
            )
          : '') +
        field(
          '有无冷藏柜',
          false,
          '<select class="h5-input" id="f_hasref"><option value="">可选填</option><option value="有">有</option><option value="无">无</option></select>',
          '选填'
        ) +
        field(
          '有无冷冻柜',
          false,
          '<select class="h5-input" id="f_hasfre"><option value="">可选填</option><option value="有">有</option><option value="无">无</option></select>',
          '选填'
        ) +
        refPhotoRow('冷藏柜照片', 'ref', MAX_REF) +
        refPhotoRow('冷冻柜照片', 'fre', MAX_REF) +
        '</div></section>'
      );
    }

    function refPhotoRow(label, kind, max) {
      var count = kind === 'ref' ? st.refPhotos.length : st.frePhotos.length;
      var dis = (kind === 'ref' ? st.hasRef : st.hasFre) !== '有';
      var btnLabel =
        kind === 'ref' ? '上传冷藏柜照片' : kind === 'fre' ? '上传冷冻柜照片' : '上传照片';
      return (
        '<div class="h5-field"><label class="h5-lab">' +
        esc(label) +
        ' <span class="h5-hint-r">最多 ' +
        max +
        ' 张</span></label>' +
        '<input type="file" accept="image/*" multiple class="h5-hidden" id="f_file_' +
        kind +
        '" />' +
        '<div class="h5-up-row">' +
        '<button type="button" class="bd-btn bd-btn-outline h5-up-btn" data-up="' +
        kind +
        '"' +
        (dis ? ' disabled' : '') +
        '>' +
        btnLabel +
        '</button>' +
        '<span class="h5-hint-r">' +
        count +
        '/' +
        max +
        '</span></div>' +
        '<div class="h5-thumb-grid" id="th_' +
        kind +
        '"></div></div>'
      );
    }

    function secAddr() {
      return (
        '<section class="h5-sec">' +
        secHead(
          '📍',
          '地址与定位',
          '搜索选点、省市区与详细地址均为必填。模糊搜索门店名称或地址，选中后自动写入省市区与详细地址。提交时提示疑似重复门店，审核人员仍会核实选址。'
        ) +
        '<div class="h5-sec-body">' +
        '<p class="h5-rule">加盟店、联营店、直营店均按加盟店资料填写。疑似重复会在提交时提示，选址仍由审核人员核实。</p>' +
        field(
          '搜索门店位置',
          false,
          '<input type="text" class="h5-input" id="f_mapq" placeholder="如：鲜丰、武林、山姆、道路或小区名…" />',
          '输入关键字，从下列结果中选点'
        ) +
        '<div class="h5-poi-list" id="poiList">' +
        poiListHtml() +
        '</div>' +
        '<div class="h5-field"><span class="h5-lab">地图落点示意</span>' +
        '<div class="h5-map-mock"><div class="h5-map-pin" id="mapPin" style="' +
        (st.selectedPoiId ? mapMarkerStyle() : 'display:none') +
        '"></div>' +
        (!st.selectedPoiId ? '<span class="h5-map-ph">完成选点后在此显示示意位置</span>' : '') +
        '</div></div>' +
        (st.selectedPoiId === 'legacy'
          ? '<p class="h5-legacy-map-hint">当前为历史资料落点示意；新建门店请在列表中选择 POI。</p>'
          : '') +
        field(
          '归属于城市区域（省 / 市 / 区）',
          true,
          '<select class="h5-input" id="f_region">' +
          REGION_PRESETS.map(function (r) {
            return '<option value="' + esc(r) + '">' + esc(r) + '</option>';
          }).join('') +
          '</select>',
          '选点后自动带出，可再微调'
        ) +
        field(
          '详细地址',
          true,
          '<input type="text" class="h5-input" id="f_detail" placeholder="街道、门牌号等" />',
          '选点后自动带出，可与现场核对修改'
        ) +
        '</div></section>'
      );
    }

    function secHead(ic, title, sub) {
      return (
        '<div class="h5-sec-head"><span class="h5-sec-ic">' +
        ic +
        '</span><div><h3 class="h5-sec-t">' +
        esc(title) +
        '</h3>' +
        (sub ? '<p class="h5-sec-s">' + esc(sub) + '</p>' : '') +
        '</div></div>'
      );
    }

    /** 可收起板块标题；默认配合 section.h5-sec--collapsible.is-collapsed */
    function secHeadToggle(ic, title, sub) {
      return (
        '<button type="button" class="h5-sec-head h5-sec-head--toggle" aria-expanded="false">' +
        '<span class="h5-sec-ic">' +
        ic +
        '</span><div class="h5-sec-head-main"><h3 class="h5-sec-t">' +
        esc(title) +
        '</h3>' +
        (sub ? '<p class="h5-sec-s">' + esc(sub) + '</p>' : '') +
        '</div><span class="h5-sec-chevron" aria-hidden="true"></span></button>'
      );
    }

    function bindCollapsibleSections() {
      var root = document.getElementById('bd-store-form-root');
      if (!root) return;
      root.querySelectorAll('.h5-sec--collapsible > .h5-sec-head--toggle').forEach(function (btn) {
        btn.onclick = function () {
          var sec = btn.closest('.h5-sec--collapsible');
          if (!sec) return;
          var collapsed = sec.classList.toggle('is-collapsed');
          btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        };
      });
    }

    function expandCollapsibleById(fieldId) {
      var node = document.getElementById(fieldId);
      if (!node) return;
      var sec = node.closest('.h5-sec--collapsible');
      if (!sec) return;
      sec.classList.remove('is-collapsed');
      var btn = sec.querySelector('.h5-sec-head--toggle');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    }

    function fieldTa(lab, id, placeholder, hint) {
      return field(
        lab,
        false,
        '<textarea class="h5-ta" id="' + id + '" placeholder="' + esc(placeholder) + '"></textarea>',
        hint || ''
      );
    }

    function secFacade() {
      return (
        '<section class="h5-sec">' +
        secHead('▣', '门头/场地照', '必传。用于便于放货和城管报备。') +
        '<div class="h5-sec-body">' +
        field(
          '门头/场地照',
          true,
          '<div class="h5-facade"><div class="h5-facade-img"></div>' +
            (st.frontPhoto ? '<span class="h5-facade-badge">已上传</span>' : '') +
            '</div>' +
            '<button type="button" class="bd-btn bd-btn-outline" style="width:100%;margin-top:8px" id="f_front">' +
            (st.frontPhoto ? '更换门头/场地照' : '上传门头/场地照') +
            '</button>',
          '需上传清晰的门店正面外观或场地照片'
        ) +
        '</div></section>'
      );
    }

    function secContact() {
      var codeHint = supplementMode ? '店长补充可演示跳过' : '4–6 位';
      return (
        '<section class="h5-sec">' +
        secHead('◎', '老板 / 联系人', '手机号验证与姓名') +
        '<div class="h5-sec-body">' +
        field(
          '老板 / 联系人姓名',
          true,
          '<input type="text" class="h5-input" id="f_cname" placeholder="请输入姓名" />'
        ) +
        '<div class="h5-field"><label class="h5-lab"><span class="req">*</span>老板 / 负责人联系电话</label>' +
        '<div class="h5-row2"><input type="tel" class="h5-input" id="f_phone" placeholder="手机号" />' +
        '<button type="button" class="bd-btn bd-btn-outline" id="f_sms">获取验证码</button></div></div>' +
        field(
          '短信验证码',
          true,
          '<input type="text" class="h5-input" id="f_code" maxlength="6" inputmode="numeric" placeholder="请输入验证码" />',
          codeHint
        ) +
        '</div></section>'
      );
    }

    function vidCell(which) {
      var isF = which === 'f';
      var lbl = isF ? '门店店前左右两分钟（口述介绍）视频' : '门店店内一分钟视频（口述介绍）';
      var bt = isF ? '上传店前视频' : '上传店内视频';
      return (
        '<div class="h5-vid-cell">' +
        '<input type="file" accept="video/*" class="h5-hidden" id="f_vid_' +
        which +
        '" />' +
        '<button type="button" class="bd-btn bd-btn-outline h5-vid-btn" id="btn_vid_' +
        which +
        '">' +
        bt +
        '</button>' +
        '<video class="h5-vid-preview" id="preview_vid_' +
        which +
        '" controls playsinline preload="metadata"></video>' +
        '</div>'
      );
    }

    function secFranchiseMedia() {
      if (!isFP()) return '';
      return (
        '<section class="h5-sec">' +
        secHead('☰', '影像与门店信息', '门店面积、楼层与店前店内口述视频') +
        '<div class="h5-sec-body">' +
        field('门店店前左右两分钟（口述介绍）视频', false, vidCell('f')) +
        field('门店店内一分钟视频（口述介绍）', false, vidCell('i')) +
        field(
          '门店面积（㎡）',
          true,
          '<input type="text" class="h5-input" id="f_area" inputmode="decimal" placeholder="请输入门店面积，如 120" />'
        ) +
        field(
          '门店楼层',
          true,
          '<input type="text" class="h5-input" id="f_floor" placeholder="如：1 层临街" />',
          '与面积对应，如 1F、1–2F'
        ) +
        '</div></section>'
      );
    }

    function secFranchiseOps() {
      if (!isFP()) return '';
      return (
        '<section class="h5-sec h5-sec--collapsible is-collapsed">' +
        secHeadToggle('☰', '门店经营与认知', '门店经营情况与认知说明') +
        '<div class="h5-sec-body">' +
        field(
          '门店方圆五百米的总户数（实际入住户数）',
          false,
          '<input type="text" class="h5-input" id="f_h500" inputmode="numeric" placeholder="按实际入住户数填写" />'
        ) +
        field(
          '门店日均客单量',
          false,
          '<input type="text" class="h5-input" id="f_ordervol" placeholder="如：工作日约 ** 单，周末约 ** 单" />'
        ) +
        field(
          '店内工作人员总数',
          false,
          '<input type="text" class="h5-input" id="f_staff" inputmode="numeric" placeholder="实际在岗人数" />'
        ) +
        fieldTa('实际经营者对直播业务的理解', 'f_liveu', '口述要点整理为文字') +
        fieldTa('门店日常运营的服务理解与配合', 'f_daily', '配送、售后、客服等配合意愿与能力') +
        fieldTa(
          '老板对私域直播投入产出的期望（文字描述）',
          'f_roi',
          '文字描述预期产出周期与可投入精力/费用'
        ) +
        fieldTa(
          '老板了解私域直播或社区团购的程度（文字描述）',
          'f_fam',
          '有无实操经验、是否参加过类似培训等'
        ) +
        fieldTa(
          '店老板对周边小区的描述：（主要是周边小区类型和居住人群的描述）',
          'f_surr',
          '周边小区档次、入住率、年龄段与消费习惯等'
        ) +
        fieldTa('店老板对是否拉到1000人有信心', 'f_conf', '信心来源或顾虑说明') +
        '</div></section>'
      );
    }

    function secFranchiseSpecial() {
      if (!isFP()) return '';
      return (
        '<section class="h5-sec h5-sec--collapsible is-collapsed">' +
        secHeadToggle('☰', '特殊情况说明', '选填。如需提请审核同事留意选址或其他情况，可在此说明。') +
        '<div class="h5-sec-body">' +
        field(
          '说明内容',
          false,
          '<textarea class="h5-ta" id="f_spec" placeholder="如无特殊情况可填写：无"></textarea>',
          '如无特殊情况可填写：无'
        ) +
        specPhotosRow() +
        '</div></section>'
      );
    }

    function specPhotosRow() {
      return (
        '<div class="h5-field"><div class="h5-labrow"><label class="h5-lab">特殊情况配图</label><span class="h5-hint-r">最多 ' +
        MAX_SP +
        ' 张</span></div>' +
        '<input type="file" accept="image/*" multiple class="h5-hidden" id="f_specph" />' +
        '<button type="button" class="bd-btn bd-btn-outline" id="f_specbtn">上传图片</button>' +
        '<div class="h5-thumb-grid" id="th_spec"></div></div>'
      );
    }

    function secCompany() {
      return (
        '<section class="h5-sec h5-sec--company-wrap">' +
        '<div class="h5-company-inner">' +
        '<label class="h5-cb h5-cb-company">' +
        '<input type="checkbox" id="f_company" />' +
        '<span><strong class="req">*</strong> 已知晓需接听公司公务来电（17316440268、17339691157）。</span></label></div></section>'
      );
    }

    function bizStructureFields() {
      var api = window.StoreBizStructure;
      if (!api) return '';
      var lineList = api.lines();
      var brandList = api.brands(st.bizLine);
      var bizOpts = api.bizLines(st.bizLine, st.brandName);
      var picked = api.normalizeBiz(st.bizLines);
      var lineOpts =
        '<option value="">请选择事业线</option>' +
        lineList
          .map(function (n) {
            return '<option value="' + esc(n) + '"' + (n === st.bizLine ? ' selected' : '') + '>' + esc(n) + '</option>';
          })
          .join('');
      var brandOpts =
        '<option value="">' +
        (brandList.length ? '请选择品牌名称' : '请先选择事业线') +
        '</option>' +
        brandList
          .map(function (n) {
            return (
              '<option value="' + esc(n) + '"' + (n === st.brandName ? ' selected' : '') + '>' + esc(n) + '</option>'
            );
          })
          .join('');
      var checks = bizOpts.length
        ? '<div class="h5-biz-checks">' +
          bizOpts
            .map(function (n) {
              return (
                '<label class="h5-cb h5-biz-check"><input type="checkbox" data-biz-item value="' +
                esc(n) +
                '"' +
                (picked.indexOf(n) >= 0 ? ' checked' : '') +
                ' /><span>' +
                esc(n) +
                '</span></label>'
              );
            })
            .join('') +
          '</div>'
        : '<p class="h5-hint">' +
          (st.bizLine ? '请先选择品牌名称' : '请先选择事业线和品牌名称') +
          '</p>';
      return (
        field('事业线', true, '<select class="h5-input" id="f_bizline">' + lineOpts + '</select>', '单选') +
        field(
          '品牌名称',
          true,
          '<select class="h5-input" id="f_brand"' +
            (brandList.length ? '' : ' disabled') +
            '>' +
            brandOpts +
            '</select>',
          '随事业线切换'
        ) +
        field('业务线', true, checks, '可多选，随事业线切换')
      );
    }

    function field(lab, req, inner, hint) {
      return (
        '<div class="h5-field" data-as-bind="' +
        esc(String(lab).replace(/\s/g, '')) +
        '"><div class="h5-labrow"><label class="h5-lab">' +
        (req ? '<span class="req">*</span>' : '') +
        esc(lab) +
        '</label>' +
        (hint ? '<span class="h5-hint-r">' + esc(hint) + '</span>' : '') +
        '</div>' +
        inner +
        '</div>'
      );
    }

    function readFormToState() {
      var el = function (id) {
        return document.getElementById(id);
      };
      if (el('f_subject')) st.storeSubject = el('f_subject').value;
      if (el('f_name')) st.name = el('f_name').value;
      if (el('f_short')) st.shortName = el('f_short').value;
      if (el('f_boundbd')) st.boundBd = el('f_boundbd').value;
      if (el('f_wh')) st.warehouse = el('f_wh').value;
      if (el('f_partner')) st.partnerDivision = el('f_partner').value;
      if (el('f_storetype')) st.storeTypeDetail = el('f_storetype').value;
      if (el('f_hasref')) st.hasRef = el('f_hasref').value;
      if (el('f_hasfre')) st.hasFre = el('f_hasfre').value;
      if (el('f_mapq')) st.mapQuery = el('f_mapq').value;
      if (el('f_region')) st.regionCascade = el('f_region').value;
      if (el('f_detail')) st.detailAddress = el('f_detail').value;
      if (el('f_phone')) st.contactPhone = el('f_phone').value;
      st.archiveExtra = st.archiveExtra || {};
      document.querySelectorAll('[data-as-extra]').forEach(function (node) {
        var input = node.querySelector('[data-as-extra-input]');
        if (!input) return;
        st.archiveExtra[node.getAttribute('data-as-extra')] = input.value;
      });
      if (el('f_code')) st.verifyCode = el('f_code').value;
      if (el('f_cname')) st.contactName = el('f_cname').value;
      if (window.MdmEntryMaterials) {
        var entryRoot = window.MdmEntryMaterials.h5Root(document);
        st.entryMaterials = window.MdmEntryMaterials.read(entryRoot);
        if ((st.name || '').trim()) window.MdmEntryMaterials.save('store', st.name, st.entryMaterials);
      }
      if (el('f_area')) st.storeArea = el('f_area').value;
      if (el('f_floor')) st.storeFloors = el('f_floor').value;
      if (el('f_h500')) st.householdsWithin500m = el('f_h500').value;
      if (el('f_ordervol')) st.dailyOrderVolume = el('f_ordervol').value;
      if (el('f_staff')) st.staffCount = el('f_staff').value;
      if (el('f_liveu')) st.liveCommerceUnderstanding = el('f_liveu').value;
      if (el('f_daily')) st.dailyOpsCooperationNote = el('f_daily').value;
      if (el('f_roi')) st.privateLiveRoiExpectation = el('f_roi').value;
      if (el('f_fam')) st.privateCommerceFamiliarity = el('f_fam').value;
      if (el('f_surr')) st.surroundingCommunityNote = el('f_surr').value;
      if (el('f_conf')) st.confidenceReach1000 = el('f_conf').value;
      if (el('f_spec')) st.specialCircumstancesNote = el('f_spec').value;
      if (el('f_plat')) st.otherPlatforms = el('f_plat').value;
      if (el('f_company')) st.companyCb = el('f_company').checked;
      if (el('f_bizline')) st.bizLine = el('f_bizline').value;
      if (el('f_brand')) st.brandName = el('f_brand').value;
      if (el('f_bizline')) {
        st.bizLines = Array.prototype.map.call(document.querySelectorAll('[data-biz-item]:checked'), function (cb) {
          return cb.value;
        });
      }
      if (el('rbfSec')) {
        var apply = document.querySelector('input[name="f_rbf_apply"]:checked');
        st.rbfApply = apply ? apply.value : '';
        if (el('f_rbf_level')) st.rbfLevel = el('f_rbf_level').value;
        if (el('f_rbf_quota')) st.rbfQuota = el('f_rbf_quota').value;
        if (el('f_rbf_times')) st.rbfTimes = el('f_rbf_times').value;
        var deposit = document.querySelector('input[name="f_rbf_deposit"]:checked');
        st.rbfDeposit = deposit ? deposit.value : '';
      }
    }

    function syncFromDom() {
      readFormToState();
      fullRender();
      fillDomFromState();
    }

    function fillDomFromState() {
      var el = function (id) {
        return document.getElementById(id);
      };
      if (el('f_subject')) el('f_subject').value = st.storeSubject;
      if (el('f_name')) el('f_name').value = st.name;
      if (el('f_short')) el('f_short').value = st.shortName;
      if (el('f_boundbd') && !el('f_boundbd').readOnly) el('f_boundbd').value = st.boundBd || boundBd;
      if (el('f_wh')) el('f_wh').value = st.warehouse;
      if (el('f_partner')) el('f_partner').value = st.partnerDivision;
      if (el('f_storetype')) el('f_storetype').value = st.storeTypeDetail;
      if (el('f_hasref')) el('f_hasref').value = st.hasRef;
      if (el('f_hasfre')) el('f_hasfre').value = st.hasFre;
      if (el('f_mapq')) el('f_mapq').value = st.mapQuery;
      if (el('f_region')) el('f_region').value = st.regionCascade;
      if (el('f_detail')) el('f_detail').value = st.detailAddress;
      if (el('f_phone')) el('f_phone').value = st.contactPhone;
      if (el('f_code')) el('f_code').value = st.verifyCode;
      if (el('f_cname')) el('f_cname').value = st.contactName;
      if (el('f_area')) el('f_area').value = st.storeArea;
      if (el('f_floor')) el('f_floor').value = st.storeFloors;
      if (el('f_h500')) el('f_h500').value = st.householdsWithin500m;
      if (el('f_ordervol')) el('f_ordervol').value = st.dailyOrderVolume;
      if (el('f_staff')) el('f_staff').value = st.staffCount;
      if (el('f_liveu')) el('f_liveu').value = st.liveCommerceUnderstanding;
      if (el('f_daily')) el('f_daily').value = st.dailyOpsCooperationNote;
      if (el('f_roi')) el('f_roi').value = st.privateLiveRoiExpectation;
      if (el('f_fam')) el('f_fam').value = st.privateCommerceFamiliarity;
      if (el('f_surr')) el('f_surr').value = st.surroundingCommunityNote;
      if (el('f_conf')) el('f_conf').value = st.confidenceReach1000;
      if (el('f_spec')) el('f_spec').value = st.specialCircumstancesNote;
      if (el('f_plat')) el('f_plat').value = st.otherPlatforms;
      if (el('f_company')) el('f_company').checked = st.companyCb;
      renderThumbs('th_ref', st.refPhotos);
      renderThumbs('th_fre', st.frePhotos);
      renderThumbs('th_spec', st.specialPhotos);
      renderThumbs('th_broad', st.broadcastPhotos);
      syncVideoPreviews();
    }

    function syncVideoPreviews() {
      ['f', 'i'].forEach(function (w) {
        var key = w === 'f' ? 'vidF' : 'vidI';
        var vel = document.getElementById('preview_vid_' + w);
        if (!vel) return;
        var u = st[key];
        if (u) {
          vel.src = u;
          vel.style.display = 'block';
        } else {
          vel.removeAttribute('src');
          vel.style.display = 'none';
        }
      });
    }

    function renderThumbs(hostId, urls) {
      var host = document.getElementById(hostId);
      if (!host) return;
      host.innerHTML = urls
        .map(function (u, i) {
          return (
            '<div class="h5-thumb"><img src="' +
            esc(u) +
            '" alt=""/>' +
            '<button type="button" class="h5-thumb-x" data-x="' +
            hostId +
            '" data-i="' +
            i +
            '">×</button></div>'
          );
        })
        .join('');
    }

    function mergePhotos(arr, files, max) {
      for (var i = 0; i < files.length && arr.length < max; i++) {
        arr.push(URL.createObjectURL(files[i]));
      }
      return arr;
    }

    function persistBdStore(mode) {
      if (!isBdApp || !bdCtx) return;
      var stores = bdCtx.stores.slice();
      var nm = (st.boundBd || bdCtx.boundBd || loginBd || '李泽峰').trim();
      if (bdCtx.isCreate) {
        var maxId = stores.reduce(function (m, s) {
          return Math.max(m, Number(s.id) || 0);
        }, 0);
        var newId = maxId + 1;
        var rec = {
          id: newId,
          merchantUid: 'MU-DEMO-' + newId,
          onboardingStatus: '待进件',
          deliveryMode: '—',
          storeCategory: '',
          storeTags: [],
          auditHistory: []
        };
        rec = applyStToStoreRecord(st, rec, nm, mode, true);
        stores.push(rec);
        sessionStorage.setItem(BD_STORES_SESSION_KEY, JSON.stringify(stores));
        bdToast &&
          bdToast(
            mode === 'draft' ? '已暂存' : '已提交',
            mode === 'draft'
              ? '草稿已保存，可继续编辑'
              : '门店已创建并提交至 BD 总监审核（演示）'
          );
        location.href = bdStoresPageHref() + '#workspace/' + newId;
        return;
      }
      var idx = stores.findIndex(function (s) {
        return String(s.id) === String(bdCtx.record.id);
      });
      if (idx < 0) return;
      stores[idx] = applyStToStoreRecord(st, Object.assign({}, stores[idx]), nm, mode, false);
      sessionStorage.setItem(BD_STORES_SESSION_KEY, JSON.stringify(stores));
      bdToast && bdToast(mode === 'draft' ? '已暂存' : '已保存', mode === 'draft' ? '草稿已保存' : '门店资料已更新（演示）');
      location.href = bdStoresPageHref() + '#workspace/' + bdCtx.record.id;
    }

    function validate() {
      if (!st.storeSubject.trim()) {
        window.bdToast && bdToast('请填写门店主体');
        return false;
      }
      if (!st.name.trim()) {
        bdToast('请填写门店名称');
        return false;
      }
      if (window.MdmEntryMaterials) {
        var entryErr = window.MdmEntryMaterials.validate(window.MdmEntryMaterials.h5Root(document));
        if (entryErr) {
          bdToast(entryErr);
          return false;
        }
      }
      /* 店长扫码注册不填事业线 / 品牌 / 业务线，仅 BD 添加、编辑必填 */
      if (isBdApp) {
        if (!st.bizLine) {
          bdToast('请选择事业线');
          return false;
        }
        if (!st.brandName) {
          bdToast('请选择品牌名称');
          return false;
        }
        if (!st.bizLines || !st.bizLines.length) {
          bdToast('请选择业务线');
          return false;
        }
      }
      if (!(st.boundBd || '').trim()) {
        bdToast('请填写绑定 BD');
        return false;
      }
      if (!(st.warehouse || '').trim() || st.warehouse === '—') {
        bdToast('请选择配送仓库');
        return false;
      }
      if (!st.partnerDivision) {
        bdToast('请选择门店合作类型');
        return false;
      }
      if (!st.storeTypeDetail.trim()) {
        bdToast('请填写门店类型');
        return false;
      }
      if (!st.regionCascade.trim() || st.regionCascade === '—') {
        bdToast('请选择省市区');
        return false;
      }
      if (!st.detailAddress.trim()) {
        bdToast('请填写详细地址');
        return false;
      }
      var legacyMapOk =
        isBdApp &&
        bdCtx &&
        !bdCtx.isCreate &&
        String(st.regionCascade || '').trim() &&
        String(st.detailAddress || '').trim();
      if ((!st.selectedPoiId || st.selectedPoiId === 'legacy') && !legacyMapOk) {
        bdToast('请完成地图选点', '请在列表中选中 POI');
        return false;
      }
      if (!st.contactPhone.trim()) {
        bdToast('请填写联系电话');
        return false;
      }
      var skipSms = supplementMode;
      if (!skipSms && (!st.verifyCode.trim() || st.verifyCode.length < 4)) {
        bdToast('请填写验证码');
        return false;
      }
      if (!st.contactName.trim()) {
        bdToast('请填写联系人姓名');
        return false;
      }
      if (isFP()) {
        if (!st.storeArea.trim()) {
          bdToast('请填写门店面积');
          return false;
        }
        if (!st.storeFloors.trim()) {
          bdToast('请填写门店楼层');
          return false;
        }
      }
      if (!st.companyCb) {
        bdToast('请勾选知晓公务来电');
        return false;
      }
      if (!st.frontPhoto) {
        bdToast('请上传门头/场地照');
        return false;
      }
      if (document.getElementById('rbfSec')) {
        if (st.rbfApply !== '是' && st.rbfApply !== '否') {
          bdToast('请选择是否申请RBF联营');
          return false;
        }
        if (st.rbfApply === '是') {
          if (!st.rbfLevel) {
            bdToast('请选择RBF等级');
            return false;
          }
          if (!/^\d+(\.\d{1,2})?$/.test(st.rbfQuota) || Number(st.rbfQuota) <= 0) {
            bdToast('门店额度须大于 0，最多两位小数');
            return false;
          }
          if (!/^[1-9]\d*$/.test(st.rbfTimes)) {
            bdToast('需求发布次数须为大于 0 的整数');
            return false;
          }
          if (st.rbfDeposit !== '是' && st.rbfDeposit !== '否') {
            bdToast('请选择保证金是否缴纳');
            return false;
          }
          if (st.rbfDeposit === '是' && !st.rbfVoucherName) {
            bdToast('请上传保证金缴纳凭证');
            return false;
          }
        }
      }
      return true;
    }

    function duplicateText(value) {
      return String(value || '').toLowerCase().replace(/[\s\-—_·,，.。()（）\/\\]/g, '');
    }

    function similarity(left, right) {
      left = duplicateText(left);
      right = duplicateText(right);
      if (!left || !right) return 0;
      var prev = Array.from({ length: right.length + 1 }, function (_, i) { return i; });
      for (var i = 1; i <= left.length; i++) {
        var next = [i];
        for (var j = 1; j <= right.length; j++) {
          next[j] = Math.min(next[j - 1] + 1, prev[j] + 1, prev[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
        }
        prev = next;
      }
      return Math.round((1 - prev[right.length] / Math.max(left.length, right.length)) * 100);
    }

    function duplicateMatches() {
      var demo = window.MdmStoreDuplicateReview;
      if (isBdApp && bdCtx && bdCtx.isCreate && demo) {
        if (demo.demoMode() === 'none') return [];
        if (demo.demoMode() === 'hit') return bdDuplicateDemoMatches();
      }
      var list = isBdApp && bdCtx ? bdCtx.stores : null;
      if (!list) {
        try { list = JSON.parse(sessionStorage.getItem(BD_STORES_SESSION_KEY) || 'null'); } catch (e) {}
      }
      if (!Array.isArray(list)) list = window.__BD_STORE_AUDITS__ || [];
      var currentAddress = (st.regionCascade || '') + (st.detailAddress || '');
      var currentPhone = String(st.contactPhone || '').replace(/\D/g, '');
      return list.filter(function (rec) {
        return rec && String(rec.id) !== String(bdCtx && bdCtx.record ? bdCtx.record.id : (supplementMode ? storeIdRaw : ''));
      }).map(function (rec) {
        var nameScore = similarity(st.name, rec.name);
        var addressScore = similarity(currentAddress, (rec.regionCascade || '') + (rec.detailAddress || rec.address || ''));
        var peerPhone = String(rec.contactPhone || '').replace(/\D/g, '');
        var phoneMatch = /^1\d{10}$/.test(currentPhone) && currentPhone === peerPhone;
        var hits = [];
        if (nameScore >= 60) hits.push('门店名称相似 ' + nameScore + '%');
        if (addressScore >= 60) hits.push('门店地址相似 ' + addressScore + '%');
        if (phoneMatch) hits.push('手机号相同 100%');
        return { rec: rec, hits: hits, score: Math.max(nameScore >= 60 ? nameScore : 0, addressScore >= 60 ? addressScore : 0, phoneMatch ? 100 : 0) };
      }).filter(function (x) { return x.hits.length; }).sort(function (a, b) { return b.score - a.score; });
    }

    function bdDuplicateDemoMatches() {
      var api = window.MdmStoreDuplicateReview;
      var samples = api ? api.demoMatches() : [
        { name: '鲜丰水果文一西路店', code: 'MU20260315001', reasons: ['门店名称相似 92%', '门店地址相似 87%', '手机号相同 100%'] },
        { name: '文一西路鲜丰店', code: 'MU20260509032', reasons: ['门店名称相似 83%', '手机号相同 100%'] },
        { name: '鲜丰水果城西店', code: 'MU20260412018', reasons: ['门店名称相似 89%', '门店地址相似 86%'] },
        { name: '鲜丰水果古墩店', code: 'MU20260618006', reasons: ['门店名称相似 86%'] },
        { name: '鲜丰果园西溪店', code: 'MU20260702011', reasons: ['门店名称相似 81%'] }
      ];
      return samples.map(function (m, i) {
        return { rec: { id: i + 1, merchantUid: m.code, name: m.name }, hits: m.reasons, score: 100 - i };
      });
    }

    function confirmDuplicateSubmission(matches, onConfirm) {
      if (!matches.length) { onConfirm(); return; }
      var existing = document.querySelector('.h5-duplicate-overlay');
      if (existing) existing.remove();
      var overlay = document.createElement('div');
      overlay.className = 'h5-duplicate-overlay';
      overlay.innerHTML = '<div class="h5-duplicate-dialog" role="dialog" aria-modal="true" aria-labelledby="duplicateTitle">' +
        '<h2 id="duplicateTitle">发现疑似重复门店</h2>' +
        '<p>发现 ' + matches.length + ' 家疑似门店，请逐条核对名称、编号与命中依据。</p>' +
        '<div class="h5-duplicate-list">' + matches.slice(0, 3).map(function (x) {
          return '<div class="h5-duplicate-item"><strong>' + esc(x.rec.name || '未命名门店') + '</strong>' +
            '<span>门店编号：' + esc(x.rec.merchantUid || x.rec.storeCode || x.rec.id || '—') + '</span>' +
            '<div class="h5-duplicate-reasons">' + esc(x.hits.join('；')) + '</div></div>';
        }).join('') + '</div>' +
        (matches.length > 3 ? '<p class="h5-duplicate-remaining">另有 ' + (matches.length - 3) + ' 家疑似门店：' +
          matches.slice(3).map(function (x) {
            var code = x.rec.merchantUid || x.rec.storeCode || x.rec.id;
            return esc(x.rec.name || '未命名门店') + (code ? '·' + esc(code) : '');
          }).join('、') + '。</p>' : '') +
        '<p class="h5-duplicate-note">相似度仅供排查参考；继续提交后仍进入原审核流程。</p>' +
        '<div class="h5-duplicate-actions"><button type="button" data-duplicate-back>返回修改</button><button type="button" data-duplicate-confirm>确认，继续提交</button></div></div>';
      (document.querySelector('.bd-mobile-shell') || document.body).appendChild(overlay);
      overlay.querySelector('[data-duplicate-back]').onclick = function () { overlay.remove(); };
      overlay.querySelector('[data-duplicate-confirm]').onclick = function () { overlay.remove(); onConfirm(); };
    }

    window.MdmBdDuplicatePreview = function () {
      confirmDuplicateSubmission(bdDuplicateDemoMatches(), function () { bdToast('界面预览', '示例弹窗不会提交资料'); });
    };

    function bindFormEvents() {
      var el = function (id) {
        return document.getElementById(id);
      };

      bindCollapsibleSections();

      var hb = el('h5HeadBack');
      if (hb) {
        hb.onclick = function () {
          if (isBdApp && bdCtx) {
            if (window.history.length > 1) {
              window.history.back();
              return;
            }
            location.href = bdStoresPageHref() + (bdCtx.isCreate ? '#list' : '#workspace/' + bdCtx.record.id);
            return;
          }
          if (window.history.length > 1) {
            window.history.back();
            return;
          }
          var bp = window.bdPage || function (x) {
            return x;
          };
          window.location.href = bp('mdm_bd_h5.html').split('?')[0] + '#register';
        };
      }

      function onInp(ids, fn) {
        ids.forEach(function (id) {
          var n = el(id);
          if (n) {
            n.oninput = fn;
            n.onchange = fn;
          }
        });
      }
      onInp(
        [
          'f_subject',
          'f_name',
          'f_short',
          'f_boundbd',
          'f_partner',
          'f_storetype',
          'f_hasref',
          'f_hasfre',
          'f_mapq',
          'f_region',
          'f_detail',
          'f_phone',
          'f_code',
          'f_cname',
          'f_area',
          'f_floor',
          'f_h500',
          'f_ordervol',
          'f_staff',
          'f_liveu',
          'f_daily',
          'f_roi',
          'f_fam',
          'f_surr',
          'f_conf',
          'f_spec',
          'f_plat',
          'f_company',
          'f_bizline',
          'f_brand'
        ],
        function () {
          readFormToState();
          if (this && this.id === 'f_bizline') {
            st.brandName = '';
            st.bizLines = [];
            fullRender();
            fillDomFromState();
            return;
          }
          if (this && this.id === 'f_brand') {
            var allowed = window.StoreBizStructure
              ? window.StoreBizStructure.bizLines(st.bizLine, st.brandName)
              : [];
            st.bizLines = (st.bizLines || []).filter(function (n) {
              return allowed.indexOf(n) >= 0;
            });
            fullRender();
            fillDomFromState();
            return;
          }
          if (this && this.id === 'f_mapq') {
            document.getElementById('poiList').innerHTML = poiListHtml();
          }
          if (this && this.id === 'f_partner') {
            syncFromDom();
            return;
          }
          if (this && (this.id === 'f_name' || this.id === 'f_subject')) {
            var h2 = document.querySelector('.h5-hero-t');
            if (h2) h2.textContent = st.name.trim() || '未命名门店';
          }
        }
      );

      if (el('f_wh'))
        el('f_wh').onchange = function () {
          readFormToState();
        };

      Array.prototype.forEach.call(document.querySelectorAll('[data-biz-item]'), function (cb) {
        cb.onchange = function () {
          readFormToState();
        };
      });

      Array.prototype.forEach.call(document.querySelectorAll('input[name="f_rbf_apply"], input[name="f_rbf_deposit"]'), function (radio) {
        radio.onchange = function () {
          readFormToState();
          syncRbfPanels();
        };
      });
      if (el('f_rbf_level')) {
        el('f_rbf_level').onchange = function () {
          readFormToState();
        };
      }
      if (el('f_rbf_quota')) {
        el('f_rbf_quota').oninput = function () {
          var text = String(this.value || '').replace(/[^\d.]/g, '');
          var parts = text.split('.');
          if (parts.length > 2) text = parts[0] + '.' + parts.slice(1).join('');
          parts = text.split('.');
          if (parts[1] && parts[1].length > 2) text = parts[0] + '.' + parts[1].slice(0, 2);
          this.value = text;
          readFormToState();
        };
      }
      if (el('f_rbf_times')) {
        el('f_rbf_times').oninput = function () {
          this.value = String(this.value || '').replace(/\D/g, '').replace(/^0+/, '');
          readFormToState();
        };
      }
      if (el('f_rbf_pick') && el('f_rbf_file')) {
        el('f_rbf_pick').onclick = function () {
          el('f_rbf_file').click();
        };
        el('f_rbf_file').onchange = function () {
          var picked = this.files && this.files[0];
          if (!picked) {
            st.rbfVoucherName = '';
          } else if (picked.size > 800 * 1024) {
            this.value = '';
            st.rbfVoucherName = '';
            bdToast('凭证文件请控制在 800KB 以内');
          } else {
            st.rbfVoucherName = picked.name || '缴纳凭证';
          }
          var nameNode = el('f_rbf_file_name');
          if (nameNode) nameNode.textContent = st.rbfVoucherName || '支持图片或 PDF，不超过 800KB';
        };
      }

      ['f', 'i'].forEach(function (w) {
        var key = w === 'f' ? 'vidF' : 'vidI';
        var inp = el('f_vid_' + w);
        var btn = el('btn_vid_' + w);
        if (btn && inp) {
          btn.onclick = function () {
            inp.click();
          };
        }
        if (inp) {
          inp.onchange = function () {
            var file = inp.files && inp.files[0];
            if (!file) return;
            var prev = st[key];
            if (prev && String(prev).indexOf('blob:') === 0) {
              try {
                URL.revokeObjectURL(prev);
              } catch (eRev) {}
            }
            st[key] = URL.createObjectURL(file);
            syncVideoPreviews();
            window.bdToast && bdToast('已添加视频', file.name);
            inp.value = '';
          };
        }
      });

      document.querySelectorAll('.h5-poi-item').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-poi');
          var p = MOCK_POIS.find(function (x) {
            return x.id === id;
          });
          if (!p) return;
          st.selectedPoiId = p.id;
          st.regionCascade = p.regionCascade;
          st.detailAddress = p.detailAddress;
          st.gaodeTxt = formatCoords(p);
          st.mapQuery = p.displayName;
          readFormToState();
          fullRender();
          fillDomFromState();
          document.getElementById('poiList').innerHTML = poiListHtml();
          var pin = document.getElementById('mapPin');
          if (pin) {
            pin.style.cssText = mapMarkerStyle();
            pin.style.display = 'block';
          }
          bdToast && bdToast('已选点', '省市区与地址已更新');
        };
      });

      ['f_file_ref', 'f_file_fre'].forEach(function (fid, idx) {
        var inp = el(fid);
        if (!inp) return;
        inp.onchange = function () {
          readFormToState();
          var files = inp.files;
          var arr = idx === 0 ? st.refPhotos : st.frePhotos;
          var kind = idx === 0 ? 'ref' : 'fre';
          var max = MAX_REF;
          if (kind === 'ref' && st.hasRef !== '有') return;
          if (kind === 'fre' && st.hasFre !== '有') return;
          mergePhotos(arr, files, max);
          fullRender();
          fillDomFromState();
          inp.value = '';
        };
        var btn = document.querySelector('[data-up="' + (idx === 0 ? 'ref' : 'fre') + '"]');
        if (btn)
          btn.onclick = function () {
            inp.click();
          };
      });

      var fs = el('f_specph');
      if (fs) {
        fs.onchange = function () {
          readFormToState();
          mergePhotos(st.specialPhotos, fs.files, MAX_SP);
          fullRender();
          fillDomFromState();
          fs.value = '';
        };
      }
      var fsp = el('f_specbtn');
      if (fsp)
        fsp.onclick = function () {
          fs && fs.click();
        };

      var fb = el('f_broad');
      if (fb) {
        fb.onchange = function () {
          readFormToState();
          mergePhotos(st.broadcastPhotos, fb.files, MAX_BR);
          fullRender();
          fillDomFromState();
          fb.value = '';
        };
      }
      var fbb = el('f_broadbtn');
      if (fbb)
        fbb.onclick = function () {
          fb && fb.click();
        };

      document.querySelectorAll('.h5-thumb-x').forEach(function (x) {
        x.onclick = function () {
          var hid = x.getAttribute('data-x');
          var i = parseInt(x.getAttribute('data-i'), 10);
          if (hid === 'th_ref') st.refPhotos.splice(i, 1);
          else if (hid === 'th_fre') st.frePhotos.splice(i, 1);
          else if (hid === 'th_spec') st.specialPhotos.splice(i, 1);
          else if (hid === 'th_broad') st.broadcastPhotos.splice(i, 1);
          fullRender();
          fillDomFromState();
        };
      });

      var sms = el('f_sms');
      if (sms)
        sms.onclick = function () {
          bdToast && bdToast('已发送', '演示：短信验证码已发送');
        };

      var front = el('f_front');
      if (front)
        front.onclick = function () {
          st.frontPhoto = true;
          readFormToState();
          fullRender();
          fillDomFromState();
          bdToast && bdToast('已选择文件', '演示：门头/场地照已标记上传');
        };

      var cancel = el('h5Cancel');
      if (cancel)
        cancel.onclick = function () {
          if (isBdApp && bdCtx) {
            if (bdCtx.isCreate) location.href = bdStoresPageHref() + '#list';
            else location.href = bdStoresPageHref() + '#workspace/' + bdCtx.record.id;
            return;
          }
          var p = new URLSearchParams({
            status: 'cancelled',
            bdId: boundBd,
            bdName: resolveBdName(boundBd)
          });
          if (supplementMode) p.set('storeId', storeIdRaw);
          navigateStatus(p);
        };

      var draft = el('h5Draft');
      if (draft)
        draft.onclick = function () {
          readFormToState();
          persistBdStore('draft');
        };

      var sub = el('h5Submit');
      if (sub)
        sub.onclick = function () {
          readFormToState();
          if (!validate()) return;
          confirmDuplicateSubmission(duplicateMatches(), function () {
            if (isBdApp && bdCtx) {
              persistBdStore('submit');
              return;
            }
            var p = new URLSearchParams({
              status: supplementMode ? 'updated' : 'pending',
              storeName: st.name.trim(),
              bdId: boundBd,
              bdName: resolveBdName(boundBd)
            });
            p.set('storeId', supplementMode ? storeIdRaw : String(Math.floor(Math.random() * 90000) + 10000));
            navigateStatus(p);
          });
        };
    }

    st.warehouse = defaultWarehouse(boundBd);
    fullRender();
    fillDomFromState();
    if (q.previewDuplicate === '1') {
      window.MdmBdDuplicatePreview();
    }
  }

  function mount() {
    if (document.body.getAttribute('data-bd-store-form') === '1' && mountBdStoreFormPage()) return;
    var root = document.getElementById('h5-root');
    if (!root) return;
    var hash = (location.hash || '').replace(/^#/, '');
    var q = qsParse();
    if (hash === 'status' || q.status) {
      root.innerHTML = renderStatusPage();
      bindStatus(root);
      return;
    }
    renderForm(root);
  }

  window.addEventListener('hashchange', mount);
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
