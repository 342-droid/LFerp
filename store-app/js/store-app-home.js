(function () {
  function toast(msg) {
    var el = document.getElementById('saToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'saToast';
      el.className = 'sa-toast';
      var shell = document.querySelector('.sa-shell');
      (shell || document.body).appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () {
      el.hidden = true;
    }, 1600);
  }

  function currentStoreDisabled() {
    var api = window.SaLivePromoSession;
    return !!(api && typeof api.isCurrentStoreDisabled === 'function' && api.isCurrentStoreDisabled());
  }

  function goRestock() {
    var extra = currentStoreDisabled() ? '&purchaseBlocked=1' : '';
    window.location.href = '../../user-app/h5/restock.html?from=store-app' + extra;
  }

  function goInvoice() {
    window.location.href = 'invoice-manage.html';
  }

  function goWallet() {
    window.location.href = '../../user-app/h5/store-wallet.html?from=store-app';
  }

  function goCoupons() {
    window.location.href = 'freight-coupon-wallet.html?tab=usable';
  }

  function goReconcile() {
    window.location.href = '../../user-app/h5/store-reconcile.html?from=store-app';
  }

  function goBizCenter() {
    if (isSupplierMode()) {
      window.location.href = 'biz-supplier-home.html';
      return;
    }
    var api = window.SaLivePromoSession;
    var info = api && typeof api.identity === 'function' ? api.identity() : null;
    /* BD 切店后：进该店数据中心下钻（顶栏店名，返回多店）；店长/员工：本店总览 */
    if (info && info.role === 'bd') {
      var map = {
        'LF-LFGT-26080001': 'S-XX',
        'LF-HY-26040001': 'S-BJ',
        'LF-LFTX-26040001': 'S-CN',
        'LF-LFST-26040001': 'S-HP',
        'LF-LFYX-26040001': 'S-CN'
      };
      var sid = map[info.storeId] || '';
      if (!sid) {
        window.location.href = 'biz-bd-center.html?from=bd-app&role=bd';
        return;
      }
      window.location.href =
        'biz-bd-store.html?role=bd&from=bd-app&storeId=' + encodeURIComponent(sid) + '&returnTo=center';
      return;
    }
    window.location.href = 'biz-commission.html?from=store-app';
  }

  function goVerify(mode) {
    var qs = [];
    if (mode) qs.push('mode=' + encodeURIComponent(mode));
    window.location.href = 'verify.html' + (qs.length ? '?' + qs.join('&') : '');
  }

  function goOrders() {
    window.location.href = 'store-orders.html';
  }

  function currentOrg() {
    return (window.FybOrg && window.FybOrg.current()) || {
      id: 'store-lengfeng',
      role: 'store',
      name: '冷丰生鲜超市',
      short: '店'
    };
  }

  function isSupplierMode() {
    return !!(window.FybOrg && window.FybOrg.isSupplier());
  }

  function bindActions() {
    document
      .querySelectorAll(
        '[data-sa-action]:not([data-sa-action="queueCode"]):not([data-sa-action="promoCode"])'
      )
      .forEach(function (btn) {
        btn.addEventListener('click', function () {
          var action = btn.getAttribute('data-sa-action');
          if (action === 'restock') {
            goRestock();
            return;
          }
          if (action === 'invoice') {
            goInvoice();
            return;
          }
          if (action === 'wallet') {
            goWallet();
            return;
          }
          if (action === 'coupons') {
            goCoupons();
            return;
          }
          if (action === 'reconcile') {
            goReconcile();
            return;
          }
          if (action === 'bizCenter') {
            goBizCenter();
            return;
          }
          if (action === 'bizData') {
            var bizApi = window.SaLivePromoSession;
            var bizInfo = bizApi && typeof bizApi.identity === 'function' ? bizApi.identity() : null;
            if (bizInfo && bizInfo.role === 'bd') {
              goBizCenter();
              return;
            }
            window.location.href = 'biz-center.html';
            return;
          }
          if (action === 'scan') {
            if (window.LFScan && window.LFScan.open) {
              window.LFScan.open();
            }
            return;
          }
          if (action === 'code' || action === 'pending') {
            goVerify();
            return;
          }
          if (action === 'more') {
            window.location.href = 'more.html';
            return;
          }
          if (action === 'onboarding') {
            window.location.href = 'onboarding.html';
            return;
          }
          if (action === 'contracts' || action === 'supplierContracts') {
            window.location.href = 'contracts.html';
            return;
          }
          if (action === 'orders') {
            goOrders();
            return;
          }
          if (action === 'supplierBiz') {
            window.location.href = 'biz-supplier-home.html';
            return;
          }
          if (action === 'supplierOrders') {
            window.location.href = 'supplier-orders.html';
            return;
          }
          if (action === 'supplierSettle') {
            window.location.href = 'supplier-settle.html';
            return;
          }
          if (action === 'supplierAftersale') {
            window.location.href = 'supplier-aftersale.html';
            return;
          }
          if (action === 'livePromo') {
            var href =
              window.SaLivePromoSession && window.SaLivePromoSession.livePromoHref
                ? window.SaLivePromoSession.livePromoHref()
                : 'live-promo.html';
            window.location.href = href;
            return;
          }
          var labels = {
            aftersaleQuick: '售后',
            memberCode: '门店会员码',
            promoCode: '门店推广码',
            livePromo: '直播推广',
            orders: '客户订单',
            receive: '收货',
            inventory: '库存查询',
            aftersale: '售后',
            settings: '设置',
            ai: 'AI'
          };
          toast((labels[action] || '功能') + '（演示）');
        });
      });
  }

  /** 未进件 / 草稿 / 驳回时显示红点；进件中或成功则隐藏 */
  function syncOnboardingDot() {
    var btn = document.querySelector('[data-sa-action="onboarding"]');
    if (!btn) return;
    var dot = btn.querySelector('.sa-tool__dot');
    var show = true;
    try {
      var all = JSON.parse(localStorage.getItem('mdm_unified_onboarding_records_v1') || '{}') || {};
      var rec = all['storeapp::store::MU20260315001'];
      if (rec) {
        if (rec.auditStatus === '审核成功' || rec.status === 'approved') show = false;
        else if (
          rec.status === 'submitted' &&
          rec.auditStatus &&
          rec.auditStatus !== '审核失败'
        ) {
          show = false;
        }
      }
    } catch (e) {
      /* ignore */
    }
    if (dot) dot.hidden = !show;
    else if (show) {
      var label = btn.querySelector('.sa-tool__label');
      if (label && !label.querySelector('.sa-tool__dot')) {
        var span = document.createElement('span');
        span.className = 'sa-tool__dot';
        span.setAttribute('aria-hidden', 'true');
        label.appendChild(span);
      }
    }
  }

  function currentStoreName() {
    var api = window.SaLivePromoSession;
    var info = api && typeof api.identity === 'function' ? api.identity() : null;
    return (info && info.storeName) || '冷丰生鲜超市';
  }

  /** 本店还有待签署，或还没有合同任务时，工作台显示红点。停用后门店合同已撤销/作废，不打红点。 */
  function syncContractDot() {
    var dot = document.getElementById('saContractDot');
    if (!dot) return;
    var storeName = currentStoreName();
    var show = true;
    try {
      if (window.SaLivePromoSession && window.SaLivePromoSession.isCurrentStoreDisabled()) {
        dot.hidden = true;
        return;
      }
      if (window.LfContract && window.LfContract.listStoreTasks) {
        var rows = window.LfContract.listStoreTasks(storeName);
        if (rows && rows.length) {
          show = rows.some(function (t) {
            return t.status === 'sign_progress';
          });
        }
      } else {
        var data = JSON.parse(localStorage.getItem('lf_contract_proto_v1') || 'null');
        var parties = {};
        ((data && data.parties) || []).forEach(function (p) {
          parties[p.id] = p;
        });
        var mine = ((data && data.tasks) || []).filter(function (t) {
          if (!t || t.scene !== 'store') return false;
          var party = parties[t.partyId];
          return (
            party &&
            party.name === storeName &&
            t.status !== 'cancelled' &&
            t.status !== 'rejected' &&
            t.status !== 'terminated' &&
            t.status !== 'voided' &&
            t.status !== 'voiding'
          );
        });
        if (mine.length) {
          show = mine.some(function (t) {
            return t.status === 'sign_progress';
          });
        }
      }
    } catch (e) {}
    dot.hidden = !show;
  }

  function syncSupplierContractDot() {
    var dot = document.getElementById('saSupContractDot');
    if (!dot) return;
    var org = currentOrg();
    var show = false;
    try {
      if (window.LfContract && window.LfContract.listSupplierTasks) {
        var rows = window.LfContract.listSupplierTasks(org.name);
        show = (rows || []).some(function (t) {
          return t.status === 'sign_progress';
        });
        if (!(rows && rows.length)) show = true;
      }
    } catch (e) {}
    dot.hidden = !show;
  }

  function syncDisabledStoreChrome(info, disabled) {
    var home = document.querySelector('.sa-home');
    var header = document.querySelector('.sa-header');
    var nameEl = document.getElementById('saHomeStoreName');
    var ban = document.getElementById('saStoreDisabledBanner');
    if (home) home.classList.toggle('is-store-disabled', !!disabled);
    if (header) header.classList.toggle('is-store-disabled', !!disabled);
    if (nameEl) {
      /* textContent 会清掉子节点，先取店名再重建标签 */
      var baseName =
        (info && (info.storeName || info.name)) ||
        String(nameEl.childNodes[0] && nameEl.childNodes[0].nodeType === 3
          ? nameEl.childNodes[0].textContent
          : nameEl.textContent || '')
          .replace(/\s*停用\s*$/, '')
          .trim();
      nameEl.textContent = '';
      nameEl.appendChild(document.createTextNode(baseName || '门店'));
      if (disabled) {
        var tag = document.createElement('span');
        tag.className = 'sa-store-disabled-tag';
        tag.textContent = '停用';
        nameEl.appendChild(tag);
      }
    }
    if (ban) ban.remove();
    /* 暂停：禁直播与推广。进货可进入查看，不可加购、购买、下单 */
    var blockActions = ['livePromo', 'promoCode'];
    document.querySelectorAll('#saStoreWorkspace [data-sa-action]').forEach(function(el) {
      var blocked = disabled && blockActions.indexOf(el.getAttribute('data-sa-action')) >= 0;
      if (blocked) { el.setAttribute('data-service-blocked','1'); el.setAttribute('aria-disabled','true'); }
      else { el.removeAttribute('data-service-blocked'); el.removeAttribute('aria-disabled'); }
    });
    if (!disabled || !header || !header.parentNode) return;
    var copy =
      window.MdmArchiveEnableDisable && typeof window.MdmArchiveEnableDisable.userFacingDisabledCopy === 'function'
        ? window.MdmArchiveEnableDisable.userFacingDisabledCopy(info && info.storeName)
        : null;
    var text =
      info && info.role === 'bd'
        ? (copy && copy.bdBanner) || '当前切入的门店已停用，请切换到其他启用的门店。'
        : (copy && copy.staffBanner) ||
          '本门店已停用：不可开直播；可进入进货查看历史订单，不可加购、购买和下单。';
    ban = document.createElement('div');
    ban.id = 'saStoreDisabledBanner';
    ban.className = 'sa-store-disabled-banner';
    ban.setAttribute('role', 'status');
    ban.textContent = text;
    header.insertAdjacentElement('afterend', ban);
  }

  document.addEventListener('click', function(e) {
    var el = e.target.closest('[data-service-blocked="1"]');
    if (!el) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (typeof showToast === 'function') showToast('本门店已停用，暂不可开展该业务');
  }, true);

  function syncHeader() {
    var org = currentOrg();
    var avatar = document.getElementById('saHomeAvatar');
    var nameEl = document.getElementById('saHomeStoreName');
    var roleEl = document.getElementById('saHomeRole');
    if (avatar) avatar.textContent = org.short || org.name.slice(0, 1);
    if (nameEl) nameEl.textContent = org.name;
    var arrivalEntry = document.getElementById('saArrivalEntry');
    if (roleEl) {
      roleEl.hidden = false;
      roleEl.textContent = org.role === 'supplier' ? '供应商 · 点击切换组织' : '门店 · 点击切换组织';
    }

    /* 门店视角仍可叠加 BD 切店提示；停用门店展示灰态与横幅 */
    if (org.role === 'store') {
      var api = window.SaLivePromoSession;
      if (api && typeof api.applyUrlHints === 'function') api.applyUrlHints();
      var info = api && typeof api.identity === 'function' ? api.identity() : null;
      if (info) {
        if (avatar) avatar.textContent = (info.staffName || org.short || '店').slice(0, 1);
        if (nameEl) nameEl.textContent = info.storeName || org.name;
        if (roleEl && info.role === 'bd') {
          roleEl.hidden = false;
          roleEl.textContent = 'BD · ' + info.staffName + ' · 已切到该店';
        }
      }
      var disabled = api && typeof api.isCurrentStoreDisabled === 'function' ? !!api.isCurrentStoreDisabled() : false;
      syncDisabledStoreChrome(info, disabled);
      if (api && typeof api.mountPauseDemoPanel === 'function') api.mountPauseDemoPanel();
      if (api && typeof api.mountDemoPanel === 'function') api.mountDemoPanel();
    } else {
      syncDisabledStoreChrome(null, false);
    }
    if (arrivalEntry && window.LfArrival) {
      var staff = window.LfArrival.staff();
      arrivalEntry.hidden = !staff || !window.LfArrival.enabled(staff.storeId);
    }
  }

  function syncWorkspace() {
    var storeWs = document.getElementById('saStoreWorkspace');
    var supWs = document.getElementById('saSupplierWorkspace');
    var supplier = isSupplierMode();
    if (storeWs) storeWs.hidden = !!supplier;
    if (supWs) supWs.hidden = !supplier;
    document.body.setAttribute('data-fyb-role', supplier ? 'supplier' : 'store');
    /* 供应商基础工具已有数据中心；底栏 Tab 取消，避免跳进门店视角 */
    var tabbar = document.querySelector('.sa-tabbar');
    if (tabbar) tabbar.classList.toggle('sa-tabbar--no-biz', !!supplier);
    document.querySelectorAll('[data-tab-biz], #saTabBiz').forEach(function (el) {
      el.hidden = !!supplier;
      if (supplier) {
        el.setAttribute('aria-hidden', 'true');
        el.style.display = 'none';
      } else {
        el.removeAttribute('aria-hidden');
        el.style.display = '';
      }
    });
    syncHeader();
    if (supplier) syncSupplierContractDot();
    else {
      syncOnboardingDot();
      syncContractDot();
    }
  }

  function bindOrgSwitch() {
    var btn = document.getElementById('saOrgSwitch');
    if (!btn || !window.FybOrg) return;
    btn.addEventListener('click', function () {
      window.FybOrg.openSwitcher({
        onSelect: function (next, prev) {
          if (!prev || next.id !== prev.id) {
            toast('已切换到' + (next.role === 'supplier' ? '供应商' : '门店') + '：' + next.name);
          }
          syncWorkspace();
        }
      });
    });
  }

  bindActions();
  bindOrgSwitch();
  syncWorkspace();

  if (window.LFScan && window.LFMockData) {
    window.LFScan.init(window.LFMockData, {
      openButton: document.querySelector('[data-sa-action="scan"]'),
      modal: document.getElementById('scan-modal'),
      simulateButton: document.getElementById('btn-scan-simulate'),
      cancelButton: document.getElementById('btn-scan-cancel')
    });
  }

  if (window.LFQRCode && window.LFMockData) {
    var store = window.LFMockData.store || {};
    window.LFQRCode.init(window.LFMockData, {
      openButton: document.getElementById('btn-queue-qr-open'),
      modal: document.getElementById('queue-qr-modal'),
      closeButton: document.getElementById('btn-queue-qr-close'),
      shareButton: document.getElementById('btn-queue-qr-share'),
      saveButton: document.getElementById('btn-queue-qr-save'),
      qrMount: document.getElementById('queue-qr-code-mount'),
      avatarEl: document.getElementById('queue-qr-avatar'),
      nameEl: document.getElementById('queue-qr-store-name'),
      qrUrl: store.queueCodeUrl,
      shareTitle: (store.companyName || '门店') + '排队码',
      shareText: '扫码在' + (store.companyName || '门店') + '排队取号',
      downloadSuffix: '_排队码'
    });
    window.LFQRCode.init(window.LFMockData, {
      openButton: document.getElementById('btn-promo-qr-open'),
      modal: document.getElementById('promo-qr-modal'),
      closeButton: document.getElementById('btn-promo-qr-close'),
      shareButton: document.getElementById('btn-promo-qr-share'),
      saveButton: document.getElementById('btn-promo-qr-save'),
      qrMount: document.getElementById('promo-qr-code-mount'),
      avatarEl: document.getElementById('promo-qr-avatar'),
      nameEl: document.getElementById('promo-qr-store-name'),
      qrUrl: store.promoCodeUrl || 'lengfeng-store:' + (store.storeId || 'ONS-CENTER-01'),
      shareTitle: (store.companyName || '门店') + '推广码',
      shareText: '扫码进入' + (store.companyName || '门店'),
      downloadSuffix: '_门店推广码'
    });
  }
})();
