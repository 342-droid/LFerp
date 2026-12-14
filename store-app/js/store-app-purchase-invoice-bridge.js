/* 进货订单列表 / 详情上的开票入口。只处理开票演示子订单，不改原有订单按钮。 */
(function () {
  var PI = window.LfPurchaseInvoice;
  if (!PI) return;

  var toastTimer = 0;

  function toast(msg) {
    var host = document.querySelector('.ua-mobile-shell') || document.body;
    var el = document.getElementById('piBridgeToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'piBridgeToast';
      el.className = 'pi-toast';
      host.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2200);
  }

  function pageHref(file) {
    return file;
  }

  function requestLabel(app) {
    var order = window.UaOrdersStore && window.UaOrdersStore.getByNo(app.subOrderNo);
    var status = order ? order.status : app.orderStatus;
    return ['pending_accept', 'shipping', 'receipt', 'receiving'].indexOf(status) >= 0
      ? '查看开票进度' : '查看发票';
  }

  function buttonFor(app) {
    if (!app) return '';
    var sub = encodeURIComponent(app.subOrderNo);
    if (app.reserved && !app.submitted) {
      return '<a class="ua-order-btn ua-order-btn--outline" data-pi-act="go" href="' +
        pageHref('invoice-detail.html?sub=' + sub + '&from=order') + '">' + requestLabel(app) + '</a>';
    }
    if (PI.canApply(app)) {
      return '<a class="ua-order-btn ua-order-btn--primary" data-pi-act="go" href="' +
        pageHref('invoice-apply.html?sub=' + sub + '&from=order') + '">申请开票</a>';
    }
    var msg = PI.blockMessage(app);
    if (msg) {
      return '<button type="button" class="ua-order-btn ua-order-btn--outline pi-btn-off" data-pi-act="tip" data-pi-msg="' +
        msg.replace(/"/g, '&quot;') + '">申请开票</button>';
    }
    if (app.submitted) {
      return '<a class="ua-order-btn ua-order-btn--outline" data-pi-act="go" href="' +
        pageHref('invoice-detail.html?sub=' + sub + '&from=order') + '">查看发票</a>';
    }
    return '';
  }

  function footerButton(app) {
    if (!app) return '';
    var sub = encodeURIComponent(app.subOrderNo);
    if (app.reserved && !app.submitted) {
      return '<a class="ua-od-footer__btn ua-od-footer__btn--primary" data-pi-act="go" href="' +
        pageHref('invoice-detail.html?sub=' + sub + '&from=order') + '">' + requestLabel(app) + '</a>';
    }
    if (PI.canApply(app)) {
      return '<a class="ua-od-footer__btn ua-od-footer__btn--primary" data-pi-act="go" href="' +
        pageHref('invoice-apply.html?sub=' + sub + '&from=order') + '">申请开票</a>';
    }
    var msg = PI.blockMessage(app);
    if (msg) {
      return '<button type="button" class="ua-od-footer__btn ua-od-footer__btn--ghost pi-btn-off" data-pi-act="tip" data-pi-msg="' +
        msg.replace(/"/g, '&quot;') + '">申请开票</button>';
    }
    if (app.submitted) {
      return '<a class="ua-od-footer__btn ua-od-footer__btn--primary" data-pi-act="go" href="' +
        pageHref('invoice-detail.html?sub=' + sub + '&from=order') + '">查看发票</a>';
    }
    return '';
  }

  function decorateList() {
    var current = PI.currentStoreId();
    document.querySelectorAll('.ua-order-card[data-order-no]').forEach(function (card) {
      var no = card.getAttribute('data-order-no') || '';
      var app = PI.get(no);
      var old = card.querySelector('[data-pi-act]');
      if (old) old.remove();
      if (!app) return;
      if (app.storeId !== current) {
        card.remove();
        return;
      }
      var html = buttonFor(app);
      if (!html) return;
      var actions = card.querySelector('.ua-order-actions');
      if (!actions) return;
      actions.insertAdjacentHTML('beforeend', html);
    });
    // Invoice actions decorate the shared order list without changing its date order.
    if (typeof window.__uaOrdersRefilter === 'function') window.__uaOrdersRefilter();
  }

  function decorateDetail() {
    var footer = document.getElementById('orderDetailFooter');
    if (!footer) return;
    var no = '';
    try {
      no = new URLSearchParams(window.location.search).get('orderNo') || '';
    } catch (e) {
      no = '';
    }
    var old = footer.querySelector('[data-pi-act]');
    if (old) old.remove();
    var app = PI.get(no);
    var invoiceRow = document.getElementById('orderInvoiceRow');
    var hasInvoiceRequest = !!(app && (app.submitted || app.reserved));
    if (invoiceRow) {
      invoiceRow.hidden = !hasInvoiceRequest;
      invoiceRow.style.display = hasInvoiceRequest ? '' : 'none';
    }
    var title = document.getElementById('orderInvoiceTitle');
    if (title && hasInvoiceRequest) title.textContent = app.profile && app.profile.title || '未完善开票抬头';
    var html = footerButton(app);
    if (!html) {
      if (!footer.children.length) footer.innerHTML = '';
      return;
    }
    footer.insertAdjacentHTML('beforeend', html);
  }

  function decorate() {
    PI.activateReservations();
    decorateList();
    decorateDetail();
  }

  document.addEventListener('click', function (e) {
    var tip = e.target.closest('[data-pi-act="tip"]');
    if (!tip) return;
    e.preventDefault();
    e.stopPropagation();
    toast(tip.getAttribute('data-pi-msg') || '');
  });

  if (!document.getElementById('piBridgeStyle')) {
    var link = document.createElement('link');
    link.id = 'piBridgeStyle';
    link.rel = 'stylesheet';
    link.href = '../css/store-app-invoice.css?v=20261209-pi';
    document.head.appendChild(link);
  }

  function boot() {
    setTimeout(decorate, 0);
    setTimeout(decorate, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('pageshow', decorate);
  document.addEventListener('ua-orders-rendered', decorate);
  window.addEventListener('storage', function (e) {
    if (!e || e.key === PI.KEY) decorate();
  });
})();
