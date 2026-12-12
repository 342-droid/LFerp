/* 丰银宝代采开票：发票管理、申请、资料、详情 */
(function () {
  var PI = window.LfPurchaseInvoice;
  if (!PI) return;
  var page = document.body.getAttribute('data-pi-page') || 'manage';
  var shell = document.getElementById('piShell');
  var params = new URLSearchParams(window.location.search);
  var sub = params.get('sub') || '';
  var from = params.get('from') || 'manage';
  var toastTimer = 0;
  var tab = params.get('tab') || 'pending';
  if (tab !== 'processing' && tab !== 'done') tab = 'pending';
  var keyword = '';
  var foldMap = {};
  var PROFILE_CASE_KEY = 'lf_pi_profile_demo_case';
  var profileCase = readProfileCase();

  function readProfileCase() {
    try {
      var saved = localStorage.getItem(PROFILE_CASE_KEY);
      if (saved === 'missing' || saved === 'missing-title' || saved === 'missing-tax' || saved === 'missing-both') return 'missing';
    } catch (e) { /* ignore */ }
    return 'complete';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function q(name) {
    return shell.querySelector(name);
  }

  function toast(msg) {
    var el = q('.pi-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2000);
  }

  function statusBar() {
    return (
      '<div class="pi-status" aria-hidden="true"><span>9:41</span><span class="pi-status__icons">' +
      '<svg width="17" height="11" viewBox="0 0 17 11" fill="#111"><path d="M1 7h2v4H1V7zm4-2h2v6H5V5zm4-3h2v9H9V2zm4 5h2v4h-2V7z"/></svg>' +
      '<svg width="16" height="12" viewBox="0 0 16 12" fill="#111"><path d="M8 2.4C10.8 2.4 13.2 3.6 15 5.6L1 5.6C2.8 3.6 5.2 2.4 8 2.4z"/></svg>' +
      '<svg width="25" height="12" viewBox="0 0 25 12" fill="none"><rect x=".5" y=".5" width="20" height="11" rx="2.5" stroke="#111" opacity=".35"/><rect x="2" y="2" width="16" height="8" rx="1.5" fill="#111"/></svg>' +
      '</span></div>'
    );
  }

  function nav(title, back) {
    return (
      '<header class="pi-head"><div class="pi-nav">' +
      '<a class="pi-back" href="' + esc(back) + '" aria-label="返回"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg></a>' +
      '<h1 class="pi-nav__title">' + esc(title) + '</h1></div></header>'
    );
  }

  function backHref() {
    if (from === 'order') return 'restock-order-detail.html?orderNo=' + encodeURIComponent(sub) + '&status=completed';
    if (from === 'apply') return 'invoice-apply.html?sub=' + encodeURIComponent(sub) + '&from=' + encodeURIComponent(params.get('src') || 'manage');
    return 'invoice-manage.html';
  }

  function manageBack() {
    return 'home.html';
  }

  function modal() {
    return (
      '<div class="pi-modal" id="piModal"><div class="pi-dialog" role="dialog">' +
      '<h3 class="pi-dialog__title" id="piModalTitle"></h3>' +
      '<p class="pi-dialog__text" id="piModalText"></p>' +
      '<div class="pi-dialog__actions"><button type="button" id="piModalCancel">取消</button><button type="button" id="piModalOk">确认提交</button></div>' +
      '</div></div>' +
      '<div class="pi-modal" id="piSheet"><div class="pi-sheet" role="dialog">' +
      '<h3 id="piSheetTitle">发票</h3><div id="piSheetText"></div>' +
      '<div class="pi-sheet__bar"><button type="button" class="pi-btn pi-btn--ghost" id="piSheetClose">关闭</button>' +
      '<button type="button" class="pi-btn" id="piSheetDown">下载发票</button></div></div></div>' +
      '<div class="pi-toast" id="piToast"></div>'
    );
  }

  function goodsItem(row) {
    var price = Number(row.price || 0).toFixed(2);
    return (
      '<article class="ua-od-item">' +
      '<img class="ua-od-item__img" src="' + esc(PI.asset(row.img)) + '" alt="">' +
      '<div class="ua-od-item__body">' +
      '<div class="ua-od-item__name">' + esc(row.name) + '</div>' +
      '<div class="ua-od-item__spec">' + (row.spec ? '规格：' + esc(row.spec) : '') + '</div>' +
      '<div class="ua-od-item__meta"><div class="ua-od-item__prices">' +
      '<span class="ua-od-item__sale"><em>售价</em>¥' + price + '</span>' +
      '<span class="ua-od-item__paid"><em>实付</em>¥' + price + '</span>' +
      '</div><span class="ua-od-item__qty">× ' + esc(row.qty) + '</span></div></div></article>'
    );
  }

  function goodsHtml(app, folded) {
    var items = app.items || [];
    var show = folded && items.length > 1 ? items.slice(0, 1) : items;
    var html = show.map(goodsItem).join('');
    if (items.length > 1) {
      html += '<button type="button" class="pi-fold" data-fold="' + esc(app.subOrderNo) + '">' +
        (folded ? '展开其余' + (items.length - 1) + '件' : '收起') + '</button>';
    }
    return html;
  }

  function orderGoods(app) {
    return (app.items || []).map(goodsItem).join('');
  }

  function profileLines(profile) {
    if (!profile) return '';
    var rows = ['税号 ' + (profile.taxNo || '未完善')];
    if (profile.bank) rows.push('开户银行 ' + profile.bank);
    if (profile.account) rows.push('银行账号 ' + profile.account);
    if (profile.address) rows.push('企业地址 ' + profile.address);
    if (profile.phone) rows.push('企业电话 ' + profile.phone);
    return rows.map(esc).join('<br>');
  }

  function renderManage() {
    PI.activateReservations();
    var apps = PI.apps(PI.currentStoreId()).filter(function (app) {
      if (keyword && app.subOrderNo.toLowerCase().indexOf(keyword.toLowerCase()) < 0) return false;
      var state = PI.overall(app);
      if (tab === 'pending') return state === 'pending' && PI.canApply(app);
      return state === tab;
    });
    var emptyText = keyword
      ? '未找到相关订单'
      : (tab === 'pending' ? '暂无待开票订单' : tab === 'processing' ? '暂无开票中的申请' : '暂无已开票记录');
    var cards = apps.map(function (app) {
      var amt = PI.amounts(app);
      var state = PI.overall(app);
      var tag = state === 'done' ? 'is-done' : state === 'pending' ? 'is-wait' : '';
      var extra = '';
      var action = '';
      if (state === 'pending') {
        action = '<a class="pi-btn" href="invoice-apply.html?sub=' + encodeURIComponent(app.subOrderNo) + '&from=manage">申请开票</a>';
      } else if (state === 'processing') {
        var prog = PI.progress(app);
        extra =
          '<div class="pi-meta">发票抬头　<b>' + esc((app.profile || {}).title || '') + '</b><br>' +
          '申请时间　' + esc(app.appliedAt || '') + '<br>开票进度　' + esc(prog.text) + '</div>';
        action = '<a class="pi-btn pi-btn--ghost" href="invoice-detail.html?sub=' + encodeURIComponent(app.subOrderNo) + '&from=manage">查看详情</a>';
      } else {
        extra =
          '<div class="pi-meta">发票抬头　<b>' + esc((app.profile || {}).title || '') + '</b><br>' +
          '发票数量　' + esc((app.lines || []).length) + '　张<br>回传完成　' + esc(PI.finishedAt(app)) + '</div>';
        action = '<a class="pi-btn pi-btn--ghost" href="invoice-detail.html?sub=' + encodeURIComponent(app.subOrderNo) + '&from=manage">查看发票</a>';
      }
      return (
        '<article class="pi-card"><div class="pi-card__head"><span class="pi-card__shop">' + esc(app.supplierName) +
        '</span><span class="pi-status-tag ' + tag + '">' + esc(PI.statusLabel(state)) + '</span></div>' +
        '<div class="pi-card__no">订单号 ' + esc(app.subOrderNo) +
        '<button type="button" class="pi-copy" data-copy="' + esc(app.subOrderNo) + '">复制</button></div>' +
        goodsHtml(app, !foldMap[app.subOrderNo]) + extra +
        '<div class="pi-card__foot"><div><div class="pi-amt-inline">开票金额 <strong>' + esc(PI.yuan(amt.total)) +
        '</strong></div><div class="pi-meta" style="padding:2px 0 0">完成 ' + esc(app.completedAt) + '</div></div>' +
        action + '</div></article>'
      );
    }).join('');
    if (!cards) {
      cards = '<div class="pi-empty"><div class="pi-empty__icon"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h9l3 3v15H6z"/><path d="M9 11h6M9 15h4"/></svg></div>' + esc(emptyText) + '</div>';
    }
    shell.innerHTML =
      '<div class="ua-scroll pi-scroll">' + statusBar() + nav('发票管理', manageBack()) +
      '<div class="pi-tabs">' +
      '<button type="button" class="pi-tab' + (tab === 'pending' ? ' is-on' : '') + '" data-tab="pending">待开票</button>' +
      '<button type="button" class="pi-tab' + (tab === 'processing' ? ' is-on' : '') + '" data-tab="processing">开票中</button>' +
      '<button type="button" class="pi-tab' + (tab === 'done' ? ' is-on' : '') + '" data-tab="done">已开票</button>' +
      '</div><label class="pi-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3-3"/></svg>' +
      '<input id="piSearch" placeholder="搜索订单号" value="' + esc(keyword) + '"></label>' +
      '<div class="pi-list">' + cards + '</div></div>' + modal();
  }

  function renderApply() {
    PI.activateReservations();
    var app = PI.get(sub);
    if (!app) {
      shell.innerHTML = '<div class="ua-scroll pi-scroll">' + statusBar() + nav('申请开票', 'invoice-manage.html') +
        '<div class="pi-empty">未找到订单</div></div>';
      return;
    }
    if (app.submitted || app.reserved) {
      location.replace('invoice-detail.html?sub=' + encodeURIComponent(sub) + '&from=' + encodeURIComponent(from));
      return;
    }
    var amt = PI.amounts(app);
    var blocked = !PI.canApply(app);
    var amountRows = '';
    if (amt.goods > 0) amountRows += '<div class="pi-amt__sub"><span>商品金额</span><b>' + esc(PI.yuan(amt.goods)) + '</b></div>';
    if (amt.freight > 0) amountRows += '<div class="pi-amt__sub"><span>运费金额</span><b>' + esc(PI.yuan(amt.freight)) + '</b></div>';
    var tip = amt.goods > 0 && amt.freight > 0 ? '<p class="pi-tip">商品与运费将分别开具发票。</p>' : '';
    var profile = PI.storeProfile(app.storeId, profileCase);
    var profileMissing = !profile.title || !profile.taxNo;
    var blockTip = blocked ? '<p class="pi-tip">' + esc(PI.blockMessage(app) || '当前订单不可申请开票') + '</p>' : '';
    var missingRows = ['发票抬头', '税号', '开户银行', '银行账号', '企业地址', '企业电话'].map(function (label) {
      return esc(label) + ' 未完善';
    }).join('<br>');
    var profileHtml = blocked
      ? blockTip
      : profileMissing
        ? '<div class="pi-profile"><div class="pi-profile__sub">' + missingRows + '</div></div>' +
          '<p class="pi-tip pi-tip--error">请先在<a href="onboarding.html">商户进件</a>中提交材料，再提交开票申请。</p>'
        : '<div class="pi-profile"><div class="pi-profile__title">' + esc(profile.title) + '</div><div class="pi-profile__sub">' +
          profileLines(profile) + '</div></div>';
    shell.innerHTML =
      '<div class="ua-scroll pi-scroll">' + statusBar() + nav('申请开票', backHref()) +
      '<section class="pi-section"><h2 class="pi-section__title">订单信息</h2>' +
      '<div class="pi-kv"><span>供应商</span><b>' + esc(app.supplierName) + '</b></div>' +
      '<div class="pi-kv"><span>订单号</span><b>' + esc(app.subOrderNo) + '</b></div>' +
      orderGoods(app) +
      '<div class="pi-kv"><span>完成时间</span><b>' + esc(app.completedAt) + '</b></div></section>' +
      '<section class="pi-section"><div class="pi-amt__total"><span>开票金额</span><b>' + esc(PI.yuan(amt.total)) + '</b></div>' +
      amountRows + tip + '</section>' +
      '<section class="pi-section"><h2 class="pi-section__title">开票资料</h2>' + profileHtml + '</section>' +
      '<div class="pi-pad"></div></div>' +
      (blocked ? '' : '<div class="pi-footer"><button type="button" class="pi-submit" id="piSubmit">提交申请</button></div>') +
      modal();
  }

  function renderProfile() {
    location.replace('invoice-apply.html?sub=' + encodeURIComponent(sub) + '&from=' + encodeURIComponent(params.get('src') || from));
  }

  function renderDetail() {
    PI.activateReservations();
    var app = PI.get(sub);
    if (app && app.reserved && !app.submitted) {
      var waitingAmount = PI.amounts(app);
      shell.innerHTML = '<div class="ua-scroll pi-scroll">' + statusBar() + nav('开票详情', backHref()) +
        '<section class="pi-hero"><div class="pi-hero__status">开票需求已记录</div><div class="pi-hero__amt"><span>¥</span>' + esc(PI.formatMoney(waitingAmount.total)) + '</div></section>' +
        '<section class="pi-section"><h2 class="pi-section__title">开票进度</h2>' +
        '<p class="pi-tip">下单时已选择开票。待该子订单完成且整体售后期结束后，系统自动提交开票申请，无需再次操作。</p>' +
        '<div class="pi-kv"><span>订单号</span><b>' + esc(app.subOrderNo) + '</b></div>' +
        '<div class="pi-kv"><span>供应商</span><b>' + esc(app.supplierName) + '</b></div>' +
        '<div class="pi-kv"><span>选择时间</span><b>' + esc(app.reservedAt || '') + '</b></div></section>' +
        '<section class="pi-section"><h2 class="pi-section__title">开票资料快照</h2><div class="pi-profile"><div class="pi-profile__title">' +
        esc((app.profile || {}).title || '') + '</div><div class="pi-profile__sub">' + profileLines(app.profile) + '</div></div></section></div>' + modal();
      return;
    }
    if (!app || !app.submitted) {
      shell.innerHTML = '<div class="ua-scroll pi-scroll">' + statusBar() + nav('开票详情', 'invoice-manage.html') +
        '<div class="pi-empty">暂无开票申请</div></div>';
      return;
    }
    var state = PI.overall(app);
    var amt = PI.amounts(app);
    var profile = app.profile || {};
    var lines = (app.lines || []).map(function (row) {
      var done = row.status === 'invoiced';
      var files = PI.lineFiles(row);
      var ops = done && files.length
        ? files.map(function (file, index) {
          return '<div class="pi-inv__file"><span>' + esc(file.fileName) + '</span>' +
            '<div class="pi-inv__ops"><button type="button" class="pi-btn pi-btn--ghost" data-view="' + esc(row.id) + '" data-file="' + index + '">查看发票</button>' +
            '<button type="button" class="pi-btn" data-down="' + esc(row.id) + '" data-file="' + index + '">下载发票</button></div></div>';
        }).join('')
        : '<p class="pi-inv__wait">发票正在处理中，请耐心等待。</p>';
      return '<section class="pi-inv"><div class="pi-inv__hd"><span>' + esc(PI.kindLabel(row.kind)) + '发票</span>' +
        '<span class="pi-status-tag' + (done ? ' is-done' : '') + '">' + esc(PI.statusLabel(row.status)) + '</span></div>' +
        '<div class="pi-inv__amt">金额：' + esc(PI.yuan(row.amount)) + '</div>' + ops + '</section>';
    }).join('');
    shell.innerHTML =
      '<div class="ua-scroll pi-scroll">' + statusBar() + nav('开票详情', backHref()) +
      '<section class="pi-hero"><div class="pi-hero__status' + (state === 'done' ? ' is-done' : '') + '">' + esc(PI.statusLabel(state)) +
      '</div><div class="pi-hero__amt"><span>¥</span>' + esc(PI.formatMoney(amt.total)) + '</div></section>' +
      '<section class="pi-section"><h2 class="pi-section__title">订单信息</h2>' +
      '<div class="pi-kv"><span>订单号</span><b>' + esc(app.subOrderNo) +
      ' <button type="button" class="pi-copy" data-copy="' + esc(app.subOrderNo) + '">复制</button></b></div>' +
      '<div class="pi-kv"><span>供应商</span><b>' + esc(app.supplierName) + '</b></div>' +
      '<div class="pi-kv"><span>申请时间</span><b>' + esc(app.appliedAt) + '</b></div>' +
      '<div class="pi-kv"><span>开票总金额</span><b>' + esc(PI.yuan(amt.total)) + '</b></div></section>' +
      '<section class="pi-section"><h2 class="pi-section__title">开票资料</h2><div class="pi-profile"><div class="pi-profile__title">' +
      esc(profile.title || '') + '</div><div class="pi-profile__sub">' + profileLines(profile) + '</div></div></section>' +
      '<h2 class="pi-section__title" style="padding:12px 12px 0">发票明细</h2>' + lines +
      '</div>' + modal();
    var pendingToast = '';
    try {
      pendingToast = sessionStorage.getItem('lf_pi_toast') || '';
      if (pendingToast) sessionStorage.removeItem('lf_pi_toast');
    } catch (e) { pendingToast = ''; }
    if (pendingToast) toast(pendingToast);
  }

  function render() {
    if (page === 'manage') renderManage();
    else if (page === 'apply') renderApply();
    else if (page === 'profile') renderProfile();
    else renderDetail();
    bind();
  }

  function openModal(title, text, okText, onOk) {
    q('#piModalTitle').textContent = title;
    q('#piModalText').textContent = text;
    q('#piModalOk').textContent = okText || '确认提交';
    q('#piModal').classList.add('is-open');
    q('#piModalOk').onclick = function () {
      q('#piModal').classList.remove('is-open');
      onOk();
    };
  }

  function bind() {
    shell.onclick = function (e) {
      var tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        tab = tabBtn.getAttribute('data-tab');
        render();
        return;
      }
      var copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        var text = copyBtn.getAttribute('data-copy');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { toast('订单号已复制'); }, function () { toast('订单号已复制'); });
        } else toast('订单号已复制');
        return;
      }
      var fold = e.target.closest('[data-fold]');
      if (fold) {
        var key = fold.getAttribute('data-fold');
        foldMap[key] = !foldMap[key];
        render();
        return;
      }
      if (e.target.id === 'piSubmit') {
        var current = PI.get(sub);
        var currentProfile = current && PI.storeProfile(current.storeId, profileCase);
        if (currentProfile && !currentProfile.title && !currentProfile.taxNo) {
          toast('请先在商户进件中提交材料');
          return;
        }
        openModal(
          '确认提交开票申请？',
          '将使用本店主体开票资料提交申请。',
          '确认提交',
          function () {
            var res = PI.submit(sub, profileCase);
            if (!res.ok) {
              toast(res.msg);
              return;
            }
            try { sessionStorage.setItem('lf_pi_toast', '开票申请已提交'); } catch (err) { /* ignore */ }
            location.href = 'invoice-detail.html?sub=' + encodeURIComponent(sub) + '&from=' + encodeURIComponent(from);
          }
        );
        return;
      }
      function lineFile(node, attr) {
        var appNow = PI.get(sub);
        var lineNow = appNow && (appNow.lines || []).filter(function (row) { return row.id === node.getAttribute(attr); })[0];
        if (!lineNow) return null;
        var files = PI.lineFiles(lineNow);
        var index = Number(node.getAttribute('data-file'));
        return { app: appNow, line: lineNow, file: files[index] || null };
      }
      var view = e.target.closest('[data-view]');
      if (view) {
        var viewed = lineFile(view, 'data-view');
        if (!viewed) return;
        q('#piSheetTitle').textContent = PI.kindLabel(viewed.line.kind) + '发票';
        q('#piSheetText').innerHTML = PI.invoicePreviewHtml(viewed.app, viewed.line, viewed.file);
        q('#piSheet').classList.add('is-open');
        q('#piSheetDown').onclick = function () { PI.downloadInvoiceFile(viewed.app, viewed.line, viewed.file); };
        return;
      }
      var down = e.target.closest('[data-down]');
      if (down) {
        var downloaded = lineFile(down, 'data-down');
        if (!downloaded) return;
        PI.downloadInvoiceFile(downloaded.app, downloaded.line, downloaded.file);
        toast('已开始下载');
      }
    };
    var cancel = q('#piModalCancel');
    if (cancel) cancel.onclick = function () { q('#piModal').classList.remove('is-open'); };
    var sheetClose = q('#piSheetClose');
    if (sheetClose) sheetClose.onclick = function () { q('#piSheet').classList.remove('is-open'); };
    var search = q('#piSearch');
    if (search) {
      search.addEventListener('input', function () {
        var pos = search.selectionStart || search.value.length;
        keyword = search.value.trim();
        render();
        var next = q('#piSearch');
        if (!next) return;
        next.focus();
        try { next.setSelectionRange(Math.min(pos, next.value.length), Math.min(pos, next.value.length)); } catch (err) { /* ignore */ }
      });
    }
  }

  function mountProfileDemo() {
    if (page !== 'apply' || document.getElementById('piProfileDemo')) return;
    var panel = document.createElement('div');
    panel.id = 'piProfileDemo';
    panel.className = 'sa-lp-demo';
    panel.setAttribute('aria-label', '开票资料验收开关');
    panel.innerHTML =
      '<div class="sa-lp-demo__title">开票资料验收开关</div>' +
      '<label class="sa-lp-demo__row">开票资料<select id="piProfileCase" aria-label="开票资料">' +
      '<option value="complete">资料完整</option>' +
      '<option value="missing">资料缺失</option>' +
      '</select></label>' +
      '<button type="button" class="sa-lp-demo__apply" id="piProfileDemoApply">应用并刷新</button>';
    panel.querySelector('#piProfileCase').value = profileCase;
    panel.querySelector('#piProfileDemoApply').addEventListener('click', function () {
      var next = panel.querySelector('#piProfileCase').value;
      try { localStorage.setItem(PROFILE_CASE_KEY, next); } catch (e) { /* ignore */ }
      location.reload();
    });
    document.body.appendChild(panel);
    if (window.LfAppDemoPanels) window.LfAppDemoPanels.refresh();
  }

  render();
  mountProfileDemo();
  window.addEventListener('storage', function (e) {
    if (!e || e.key === PI.KEY) render();
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) render();
  });
})();
