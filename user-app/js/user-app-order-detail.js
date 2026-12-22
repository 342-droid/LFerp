(function () {
  var STATUS_CONFIG = {
    unpaid: {
      title: '等待买家付款',
      sub: '逾期未支付订单将自动关闭',
      showLogistics: false,
      showPoints: true,
      showPayMethod: false,
      itemActions: 'none',
      footer: [
        { label: '取消订单', type: 'ghost', action: 'cancel' },
        { label: '立即付款', type: 'primary', action: 'pay' }
      ]
    },
    pending_accept: {
      title: '待接单',
      sub: '买家已付款，等待商家接单',
      showLogistics: false,
      showPoints: false,
      showPayMethod: true,
      itemActions: 'refund',
      footer: [{ label: '取消订单', type: 'ghost', action: 'cancel', single: true }]
    },
    shipping: {
      title: '待发货',
      sub: '买家已付款，商家正在备货',
      showLogistics: false,
      showPoints: false,
      showPayMethod: true,
      itemActions: 'refund',
      footer: []
    },
    /*
     * 零售自提·门店待收货（后台零售订单「待收货」）：
     * 用户侧展示为「待发货」；门店收货入仓后变为「待自提」
     */
    to_store: {
      title: '待发货',
      sub: '商品配送至自提门店途中，门店收货入仓后即可到店自提',
      showLogistics: false,
      showStoreDelivery: true,
      showPoints: false,
      showPayMethod: true,
      itemActions: 'refund_only',
      footer: []
    },
    /* 零售：用户待自提 */
    pickup: {
      title: '待自提',
      sub: '商品已到提货点，请尽快提货',
      showLogistics: false,
      showStoreDelivery: false,
      showPoints: false,
      showPayMethod: true,
      itemActions: 'refund',
      footer: []
    },
    receipt: {
      title: '商家已发货',
      sub: '还剩14天23小时自动确认收货',
      showLogistics: false,
      showStoreDelivery: true,
      showPoints: false,
      showPayMethod: true,
      itemActions: 'refund',
      footer: [{ label: '确认收货', type: 'primary', action: 'confirm', single: true }]
    },
    completed: {
      title: '交易完成',
      sub: '',
      showLogistics: false,
      showPoints: false,
      showPayMethod: true,
      itemActions: 'aftersale',
      footer: [
        { label: '删除订单', type: 'ghost', action: 'delete' },
        { label: '加入购物车', type: 'primary', action: 'cart' }
      ]
    },
    closed: {
      title: '已取消',
      sub: '订单已取消，欢迎下次光临',
      showLogistics: false,
      showPoints: false,
      showPayMethod: false,
      itemActions: 'none',
      footer: [
        { label: '删除订单', type: 'ghost', action: 'delete' },
        { label: '重新购买', type: 'primary', action: 'rebuy' }
      ]
    }
  };

  var CLOSED_REASONS = {
    system: { title: '订单已关闭', sub: '订单已关闭，请重新选购' },
    cancel: {
      title: '已取消',
      sub: '订单已取消，欢迎下次光临'
    },
    timeout: {
      title: '已关闭',
      sub: '超时未支付，订单已自动关闭'
    },
    refund: {
      title: '已取消',
      sub: '订单商品已全部退款，订单已取消'
    }
  };

  var RESTOCK_STATUS_OVERRIDES = {
    unpaid: {
      title: '等待付款',
      sub: '逾期未支付订单将自动关闭',
      showStoreDelivery: false
    },
    pending_accept: {
      title: '待接单',
      sub: '已付款，等待供应商接单',
      showStoreDelivery: false
    },
    shipping: {
      title: '待发货',
      sub: '供应商正在备货，将配送到门店',
      showStoreDelivery: false
    },
    receipt: {
      title: '配送到门店',
      sub: '还剩14天23小时自动确认收货',
      showStoreDelivery: true,
      footer: [{ label: '确认收货', type: 'primary', action: 'confirm', single: true }]
    },
    completed: {
      title: '交易完成',
      sub: '商品已送达门店',
      showStoreDelivery: false
    },
    closed: {
      title: '订单已关闭',
      showStoreDelivery: false
    }
  };

  var INVOICE_TYPES = {
    company: '公司',
    sole: '个体工商户'
  };

  function getInvoiceTypeLabel() {
    var key = (getParams().get('invoice') || 'company').trim();
    return INVOICE_TYPES[key] || INVOICE_TYPES.company;
  }

  function applyInvoiceType() {
    var row = document.getElementById('orderInvoiceRow');
    var detailRow = document.getElementById('orderInvoiceDetailRow');
    var invoiceTypeEl = document.getElementById('orderInvoiceType');
    if (!row || !invoiceTypeEl) return;
    row.hidden = true;
    if (detailRow) detailRow.hidden = true;
    var no = getParams().get('orderNo') || '';
    var PI = window.LfPurchaseInvoice;
    var app = isRestockHostPage() && PI && typeof PI.get === 'function' ? PI.get(no) : null;
    if (app && (app.reserved || app.submitted)) {
      invoiceTypeEl.textContent = (app.profile || {}).title || '未完善开票抬头';
      row.hidden = false;
      return;
    }
    var order = getStoredDemoOrder();
    var invoice = order && order.invoice;
    if (!invoice) return;
    invoiceTypeEl.textContent = invoice.type === 'electronic' ? invoice.title || '未完善开票抬头' : '不开发票';
    row.hidden = false;
  }

  function getClosedReason() {
    var saved = getStoredDemoOrder();
    var reason = (saved && saved.closedReason || getParams().get('reason') || 'cancel').trim();
    return CLOSED_REASONS[reason] ? reason : 'cancel';
  }

  function applyClosedReason(config) {
    if (getStatus() !== 'closed') return config;
    var order = getStoredDemoOrder();
    if (order && order.refundState === 'pending') return Object.assign({},config,{title:'退款处理中',sub:'本订单无法继续履约，正在为你办理退款'});
    var reasonCfg = CLOSED_REASONS[getClosedReason()];
    if (!reasonCfg) return config;
    var patch = {};
    if (reasonCfg.title) patch.title = reasonCfg.title;
    if (reasonCfg.sub) patch.sub = reasonCfg.sub;
    return Object.keys(patch).length ? Object.assign({}, config, patch) : config;
  }

  function getParams() {
    return new URLSearchParams(window.location.search);
  }

  function getStoredDemoOrder() {
    var orderNo = getParams().get('orderNo');
    if (!orderNo || !window.UaOrdersStore || typeof window.UaOrdersStore.getByNo !== 'function') {
      return null;
    }
    return window.UaOrdersStore.getByNo(orderNo);
  }

  function isRestockHostPage() {
    return !!(
      window.LfAppShell &&
      typeof window.LfAppShell.isRestockDetailPage === 'function' &&
      window.LfAppShell.isRestockDetailPage()
    );
  }

  function uaPage(href) {
    return window.LfAppShell && typeof window.LfAppShell.userAppPage === 'function'
      ? window.LfAppShell.userAppPage(href)
      : href;
  }

  function resolveUaAsset(src) {
    return window.LfAppShell && typeof window.LfAppShell.resolveAsset === 'function'
      ? window.LfAppShell.resolveAsset(src)
      : src || '../assets/order-product-1.svg';
  }

  function isFromRestock() {
    if (isRestockHostPage()) return true;
    if (getParams().get('from') === 'restock.html') return true;
    var order = getStoredDemoOrder();
    return !!(order && (order.from === 'restock.html' || order.fulfillType || order.splitKind));
  }

  function isOdDeliveryOrder(order) {
    order = order || getStoredDemoOrder();
    if (order && window.UaOrdersStore && typeof window.UaOrdersStore.isRestockDelivery === 'function') {
      return window.UaOrdersStore.isRestockDelivery(order);
    }
    if (order) {
      return order.fulfillType === 'delivery' || order.splitKind === 'delivery' || !!order.warehouse;
    }
    var delivery = (getParams().get('delivery') || '').trim();
    return delivery === 'warehouse' || (!delivery && isFromRestock());
  }

  function isOdExpressOrder(order) {
    order = order || getStoredDemoOrder();
    if (!order) {
      var delivery = (getParams().get('delivery') || '').trim();
      return delivery === 'express' || delivery === 'store';
    }
    if (isOdDeliveryOrder(order)) return false;
    return order.fulfillType === 'express' || order.splitKind === 'express';
  }

  function odFreightFulfill(order) {
    return isOdExpressOrder(order) ? 'express' : 'platform';
  }

  function getDeliveryType() {
    var order = getStoredDemoOrder();
    if (order) {
      if (isOdDeliveryOrder(order)) return 'warehouse';
      if (order.fulfillType === 'express' || order.splitKind === 'express') return 'store';
    }
    var delivery = (getParams().get('delivery') || '').trim();
    if (delivery === 'express') delivery = 'store';
    if (delivery === 'store' || delivery === 'warehouse' || delivery === 'pickup') {
      return delivery;
    }
    /* 零售默认快递；进货默认配送 */
    return isFromRestock() ? 'warehouse' : 'store';
  }

  function isStoreDirectDelivery() {
    return getDeliveryType() === 'store';
  }

  function isPickupFulfillment() {
    return getDeliveryType() === 'pickup';
  }

  /* 用户 APP 快递单：供应商直发到家（delivery=store）；补货场景仍为快递到店 */
  function isUserAppExpressHome() {
    return !isFromRestock() && isStoreDirectDelivery();
  }

  var DEMO_HOME_ADDRESS = {
    name: '武者',
    phone: '181****4215',
    text: '四川省成都市武侯区天府大道中段666号天府软件园A区'
  };
  var DEMO_RESTOCK_EXPRESS_ADDRESS = {
    name: '张店长',
    phone: '138****6688',
    text: '浙江省杭州市萧山区建设一路88号 悠悠生鲜超市'
  };
  var ORDER_DETAIL_ADDR_KEY = 'ua_order_detail_shipping_address';

  function maskOrderPhone(phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (digits.length >= 7) {
      return digits.slice(0, 3) + '****' + digits.slice(-4);
    }
    return String(phone || '');
  }

  function orderAddrStorageKey() {
    var orderNo = getParams().get('orderNo') || '';
    return orderNo ? ORDER_DETAIL_ADDR_KEY + '_' + orderNo : ORDER_DETAIL_ADDR_KEY;
  }

  function readOrderShippingAddress() {
    try {
      var raw = sessionStorage.getItem(orderAddrStorageKey());
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.text) {
          return {
            name: parsed.name || DEMO_HOME_ADDRESS.name,
            phone: parsed.phone || DEMO_HOME_ADDRESS.phone,
            text: parsed.text
          };
        }
      }
    } catch (e) {
      /* ignore */
    }
    return isFromRestock() ? DEMO_RESTOCK_EXPRESS_ADDRESS : DEMO_HOME_ADDRESS;
  }

  function writeOrderShippingAddress(addr) {
    if (!addr || !addr.text) return;
    try {
      sessionStorage.setItem(
        orderAddrStorageKey(),
        JSON.stringify({
          name: addr.name || DEMO_HOME_ADDRESS.name,
          phone: addr.phone || DEMO_HOME_ADDRESS.phone,
          text: addr.text
        })
      );
    } catch (e) {
      /* ignore */
    }
  }

  function applyPickedOrderAddress() {
    try {
      var raw = sessionStorage.getItem('ua_refund_picked_address');
      if (!raw) return;
      var picked = JSON.parse(raw);
      sessionStorage.removeItem('ua_refund_picked_address');
      if (!picked || !(picked.full || picked.label)) return;
      writeOrderShippingAddress({
        name: picked.contact || DEMO_HOME_ADDRESS.name,
        phone: maskOrderPhone(picked.phone) || DEMO_HOME_ADDRESS.phone,
        text: picked.full || picked.label
      });
    } catch (e) {
      /* ignore */
    }
  }

  function isRestockExpress() {
    return isFromRestock() && isStoreDirectDelivery();
  }

  /* 零售快递到家全程展示地址；进货快递单在待付款/待接单展示可改地址 */
  function shouldShowShippingAddressCard(status) {
    if (isUserAppExpressHome()) return true;
    return isRestockExpress() && (status === 'unpaid' || status === 'pending_accept');
  }

  function canEditOrderAddress(status) {
    return shouldShowShippingAddressCard(status) && (status === 'unpaid' || status === 'pending_accept');
  }

  function buildOrderEditAddressHref() {
    var returnTo = 'order-detail.html' + (window.location.search || '');
    return (
      'order-edit-address.html?from=' + encodeURIComponent(returnTo)
    );
  }

  function goEditOrderAddress() {
    try {
      var addr = readOrderShippingAddress();
      var digits = String(addr.phone || '').replace(/\D/g, '');
      if (digits.length !== 11) {
        digits = isFromRestock() ? '13866886688' : '18142154215';
      }
      sessionStorage.setItem(
        'ua_order_edit_address_origin',
        JSON.stringify({
          name: addr.name,
          phone: digits,
          text: addr.text
        })
      );
    } catch (e) {
      /* ignore */
    }
    window.location.href = buildOrderEditAddressHref();
  }

  function buildLogisticsHref(pkgIndex) {
    var params = getParams();
    var href = uaPage('order-logistics.html?');
    var qs = [];
    if (params.get('from')) qs.push('from=' + encodeURIComponent(params.get('from')));
    else if (isFromRestock()) qs.push('from=restock.html');
    if (params.get('orderNo')) qs.push('orderNo=' + encodeURIComponent(params.get('orderNo')));
    qs.push('status=' + encodeURIComponent(getStatus()));
    if (params.get('supplier')) qs.push('supplier=' + encodeURIComponent(params.get('supplier')));
    if (params.get('delivery')) qs.push('delivery=' + encodeURIComponent(params.get('delivery')));
    if (params.get('cutoff')) qs.push('cutoff=' + encodeURIComponent(params.get('cutoff')));
    if (params.get('reason')) qs.push('reason=' + encodeURIComponent(params.get('reason')));
    if (pkgIndex != null) qs.push('pkg=' + encodeURIComponent(String(pkgIndex)));
    return href + qs.join('&');
  }

  var DEMO_EXPRESS_PACKAGES = [
    {
      status: '运输中',
      courier: '申通快递',
      trackingNo: '773075059702651',
      text: '【杭州市】快件已到达 杭州萧山转运中心'
    },
    {
      status: '派送中',
      courier: '中通快递',
      trackingNo: '788012345678901',
      text: '【杭州市】快件正在派送中，派送员：李师傅'
    }
  ];

  function getReceiptPackages() {
    var pkgs = getParams().get('pkgs');
    if (pkgs === '1') return DEMO_EXPRESS_PACKAGES.slice(0, 1);
    return DEMO_EXPRESS_PACKAGES;
  }

  function applyPendingLogisticsCard(status) {
    var pendingCard = document.getElementById('orderLogisticsPendingCard');
    if (!pendingCard) return;
    var show = isFromRestock() && status === 'shipping';
    pendingCard.hidden = !show;
  }

  function renderReceiptLogisticsTrack(status) {
    var wrap = document.getElementById('orderLogisticsTrackWrap');
    var scroll = document.getElementById('orderLogisticsTrackScroll');
    var dots = document.getElementById('orderLogisticsTrackDots');
    if (!wrap || !scroll) return;

    /* 仅快递配送到店展示物流；配送到门店不展示物流信息 */
    var show = isFromRestock() && status === 'receipt' && isStoreDirectDelivery();

    wrap.hidden = !show;
    if (!show) {
      scroll.innerHTML = '';
      if (dots) {
        dots.innerHTML = '';
        dots.hidden = true;
      }
      return;
    }

    var packages = getReceiptPackages();
    var chevron =
      '<svg class="ua-od-logistics__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';

    scroll.innerHTML = packages
      .map(function (pkg, idx) {
        return (
          '<button type="button" class="ua-od-logistics-track__card" data-pkg-index="' +
          idx +
          '">' +
          '<span class="ua-od-logistics__icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="8" width="13" height="9" rx="1"/><path d="M15 10h4l3 4v3h-7V10z"/><circle cx="7" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/></svg>' +
          '</span>' +
          '<div class="ua-od-logistics-track__body">' +
          '<div class="ua-od-logistics-track__head">' +
          '<span class="ua-od-logistics-track__status">' +
          pkg.status +
          '</span></div>' +
          '<div class="ua-od-logistics-track__courier">' +
          pkg.courier +
          ' ' +
          pkg.trackingNo +
          '</div>' +
          '<div class="ua-od-logistics-track__text">' +
          pkg.text +
          '</div></div>' +
          chevron +
          '</button>'
        );
      })
      .join('');

    if (dots) {
      if (packages.length > 1) {
        dots.hidden = false;
        dots.innerHTML = packages
          .map(function (_, idx) {
            return (
              '<span class="ua-od-logistics-track__dot' +
              (idx === 0 ? ' is-active' : '') +
              '" data-dot-index="' +
              idx +
              '"></span>'
            );
          })
          .join('');
      } else {
        dots.hidden = true;
        dots.innerHTML = '';
      }
    }

    var expressCard = document.getElementById('orderExpressCard');
    if (expressCard) expressCard.hidden = true;
  }

  function applyStoreExpressCard(status) {
    var expressCard = document.getElementById('orderExpressCard');
    var logisticsBtn = document.getElementById('orderExpressLogisticsBtn');
    if (!expressCard) return;

    /* 进货场景改用横向物流卡；用户 APP 快递到家保留物流单卡 */
    var showExpress =
      !isFromRestock() && status === 'receipt' && isStoreDirectDelivery();
    expressCard.hidden = !showExpress;

    if (showExpress) {
      var statusEl = document.getElementById('orderExpressStatus');
      var textEl = document.getElementById('orderExpressText');
      if (statusEl) statusEl.textContent = '派送中';
      if (textEl) {
        textEl.textContent =
          '【杭州市】快件正在派送中，派送员：李师傅，请保持电话畅通';
      }
      if (logisticsBtn) logisticsBtn.setAttribute('href', buildLogisticsHref(0));
    }
  }

  /* 快递单地址卡片：零售到家全程展示；进货待付款/待接单可改址 */
  function applyUserAppExpressLayout(status, config) {
    var addressCard = document.getElementById('orderAddressCard');
    var storeCard = document.getElementById('orderStoreCard');
    var addrEdit = document.getElementById('orderAddrEdit');
    var isExpressHome = isUserAppExpressHome();
    var showAddr = shouldShowShippingAddressCard(status);

    if (addressCard) {
      addressCard.hidden = !showAddr;
      if (showAddr) {
        applyPickedOrderAddress();
        var addr = readOrderShippingAddress();
        var nameEl = document.getElementById('orderAddrName');
        var phoneEl = document.getElementById('orderAddrPhone');
        var textEl = document.getElementById('orderAddrText');
        if (nameEl) nameEl.textContent = addr.name;
        if (phoneEl) phoneEl.textContent = addr.phone;
        if (textEl) textEl.textContent = addr.text;
      }
    }

    if (storeCard) {
      /* 展示地址卡片时不再叠配送门店 */
      if (showAddr) storeCard.hidden = true;
      else if (isExpressHome) storeCard.hidden = true;
    }

    if (addrEdit) {
      addrEdit.hidden = !canEditOrderAddress(status);
    }

    if (!showAddr && !isExpressHome) return config;

    config = Object.assign({}, config);
    config.showStoreDelivery = false;
    if (isExpressHome && status === 'receipt') {
      config.title = '商家已发货';
      config.sub = '快递配送到家，还剩14天23小时自动确认收货';
    } else if (status === 'pending_accept') {
      config.sub = isFromRestock()
        ? '已付款，等待供应商接单后发货'
        : '已付款，等待商家接单后发货';
      config.footer = [
        { label: '修改地址', type: 'ghost', action: 'edit_address' },
        { label: '取消订单', type: 'ghost', action: 'cancel' }
      ];
    } else if (isExpressHome && status === 'shipping') {
      config.sub = '供应商正在备货，将快递配送到家';
    }

    return config;
  }

  function applyDeliveryMode(status, config) {
    if (!isFromRestock() || status !== 'receipt') return config;

    config = Object.assign({}, config);

    if (isStoreDirectDelivery()) {
      config.showStoreDelivery = false;
      config.title = '快递配送到店';
      config.sub = '还剩14天23小时自动确认收货';
    } else {
      config.showStoreDelivery = true;
      config.title = '配送到门店';
      config.sub = '还剩14天23小时自动确认收货';
    }

    return config;
  }

  function getStatus() {
    /* 有演示订单号时，以本地订单存储状态为准，避免列表已支付详情仍显示待付款 */
    var orderNo = getParams().get('orderNo');
    if (orderNo && window.UaOrdersStore && window.UaOrdersStore.getByNo) {
      var order = window.UaOrdersStore.getByNo(orderNo);
      if (order && order.status && STATUS_CONFIG[order.status]) {
        return order.status;
      }
    }
    var status = (getParams().get('status') || 'unpaid').trim();
    return STATUS_CONFIG[status] ? status : 'unpaid';
  }

  function isPlatformCutoffPassed() {
    var cutoff = (getParams().get('cutoff') || 'before').trim();
    return cutoff === 'after';
  }

  function applyShippingFooter(status, config) {
    if (status !== 'shipping') return config;
    config = Object.assign({}, config);
    if (!isPlatformCutoffPassed()) {
      config.footer = [{ label: '取消订单', type: 'ghost', action: 'cancel', single: true }];
    } else {
      config.footer = [];
    }
    return config;
  }

  function buildRefundQuery(itemIndex) {
    var p = getParams();
    var qs = [];
    qs.push('status=' + encodeURIComponent(getStatus()));
    if (p.get('from')) qs.push('from=' + encodeURIComponent(p.get('from')));
    else if (isFromRestock()) qs.push('from=restock.html');
    if (p.get('supplier')) qs.push('supplier=' + encodeURIComponent(p.get('supplier')));
    var delivery = p.get('delivery');
    if (!delivery && !isFromRestock()) {
      delivery = getStatus() === 'pickup' || isPickupFulfillment() ? 'pickup' : getDeliveryType();
    }
    if (delivery) qs.push('delivery=' + encodeURIComponent(delivery));
    if (p.get('cutoff')) qs.push('cutoff=' + encodeURIComponent(p.get('cutoff')));
    if (p.get('reason')) qs.push('reason=' + encodeURIComponent(p.get('reason')));
    if (p.get('orderNo')) qs.push('orderNo=' + encodeURIComponent(p.get('orderNo')));
    if (p.get('pointsItem')) qs.push('pointsItem=' + encodeURIComponent(p.get('pointsItem')));
    qs.push('item=' + encodeURIComponent(String(itemIndex == null ? 0 : itemIndex)));
    return qs.join('&');
  }

  function getRefundScene() {
    var status = getStatus();
    if (status === 'pending_accept' || status === 'shipping') return 'pre_ship';
    /* 零售发货后到门店待收货：仅退款 */
    if (status === 'to_store' && !isFromRestock()) return 'to_store';
    if (status === 'completed') return 'aftersale';
    /* pickup / receipt → 仅退款、退货退款、补货 */
    return 'post_ship';
  }

  function buildPreShipHref(itemIndex) {
    return uaPage('order-refund-pre-ship.html?' + buildRefundQuery(itemIndex));
  }

  function buildOnlyRefundHref(itemIndex) {
    return uaPage(
      'order-refund-only.html?scene=' +
        encodeURIComponent(getRefundScene()) +
        '&' +
        buildRefundQuery(itemIndex)
    );
  }

  function buildItemRefundHref(itemIndex) {
    var scene = getRefundScene();
    if (scene === 'pre_ship') {
      return buildPreShipHref(itemIndex);
    }
    /* 零售·门店待收货：直达仅退款，不进类型选择 */
    if (scene === 'to_store' && !isFromRestock()) {
      return buildOnlyRefundHref(itemIndex);
    }
    var query = buildRefundQuery(itemIndex);
    /* 零售默认带上履约方式，避免售后误走进货仓配 */
    if (!isFromRestock() && !getParams().get('delivery')) {
      var delivery = getStatus() === 'pickup' ? 'pickup' : getDeliveryType();
      query += '&delivery=' + encodeURIComponent(delivery);
    }
    return uaPage('order-refund-select.html?scene=' + encodeURIComponent(scene) + '&' + query);
  }

  function hasOpenAftersaleBlockingCancel() {
    var api = window.UaOrderRefund;
    if (!api || typeof api.hasOpenAftersaleBlockingCancel !== 'function') return false;
    return api.hasOpenAftersaleBlockingCancel(currentOrderNo());
  }

  function openCancelBlockModal() {
    var modal = document.getElementById('orderCancelBlockModal');
    if (modal) modal.hidden = false;
  }

  function closeCancelBlockModal() {
    var modal = document.getElementById('orderCancelBlockModal');
    if (modal) modal.hidden = true;
  }

  function openCancelModal() {
    if (hasOpenAftersaleBlockingCancel()) {
      openCancelBlockModal();
      return;
    }
    var modal = document.getElementById('orderCancelModal');
    if (modal) modal.hidden = false;
  }

  function closeCancelModal() {
    var modal = document.getElementById('orderCancelModal');
    if (modal) modal.hidden = true;
  }

  function confirmCancelOrder() {
    closeCancelModal();
    var p = getParams();
    var orderNo = p.get('orderNo');
    if (orderNo && window.UaOrdersStore) {
      var order = window.UaOrdersStore.getByNo(orderNo);
      var extra = { closedReason: 'cancel' };
      if (order && Number(order.freight) > 0) {
        extra.freightRefunded = Number(order.freight);
      }
      window.UaOrdersStore.updateStatus(orderNo, 'closed', extra);
    }
    if (isStoreAppPort() && window.LfAppShell && window.LfAppShell.restockDetailHref) {
      window.location.href = window.LfAppShell.restockDetailHref(orderNo || '');
      return;
    }
    var href =
      'order-detail.html?status=closed&reason=cancel' +
      (orderNo ? '&orderNo=' + encodeURIComponent(orderNo) : '') +
      (p.get('pointsItem') ? '&pointsItem=' + encodeURIComponent(p.get('pointsItem')) : '') +
      (p.get('from') ? '&from=' + encodeURIComponent(p.get('from')) : '') +
      (p.get('supplier') ? '&supplier=' + encodeURIComponent(p.get('supplier')) : '') +
      (p.get('delivery') ? '&delivery=' + encodeURIComponent(p.get('delivery')) : '');
    window.location.href = href;
  }

  function openConfirmReceiptModal() {
    var modal = document.getElementById('orderConfirmReceiptModal');
    if (modal) modal.hidden = false;
  }

  function closeConfirmReceiptModal() {
    var modal = document.getElementById('orderConfirmReceiptModal');
    if (modal) modal.hidden = true;
  }

  /** 确认收货 → 交易完成（保留履约/入口参数）；写入 completedAt 作为售后期起算 */
  function confirmReceiptOrder() {
    closeConfirmReceiptModal();
    var p = getParams();
    var completedAt =
      window.UaOrdersStore && typeof window.UaOrdersStore.nowText === 'function'
        ? window.UaOrdersStore.nowText()
        : '';
    if (isStoreAppPort() && window.LfAppShell && window.LfAppShell.restockDetailHref) {
      var recNo = p.get('orderNo') || '';
      if (recNo && window.UaOrdersStore && window.UaOrdersStore.updateStatus) {
        window.UaOrdersStore.updateStatus(recNo, 'completed', {
          completedAt: completedAt
        });
      }
      window.location.href = window.LfAppShell.restockDetailHref(recNo);
      return;
    }
    if (p.get('orderNo') && window.UaOrdersStore && window.UaOrdersStore.updateStatus) {
      window.UaOrdersStore.updateStatus(p.get('orderNo'), 'completed', {
        completedAt: completedAt
      });
    }
    var href = 'order-detail.html?status=completed';
    if (p.get('from')) href += '&from=' + encodeURIComponent(p.get('from'));
    if (p.get('supplier')) href += '&supplier=' + encodeURIComponent(p.get('supplier'));
    if (p.get('delivery')) href += '&delivery=' + encodeURIComponent(p.get('delivery'));
    else if (!isFromRestock()) href += '&delivery=store';
    if (p.get('orderNo')) href += '&orderNo=' + encodeURIComponent(p.get('orderNo'));
    if (p.get('pointsItem')) href += '&pointsItem=' + encodeURIComponent(p.get('pointsItem'));
    if (completedAt) href += '&completedAt=' + encodeURIComponent(completedAt);
    window.location.href = href;
  }

  function getUnpaidPayable() {
    var p = getParams();
    var orderNo = p.get('orderNo');
    var order =
      (orderNo && window.UaOrdersStore && window.UaOrdersStore.getByNo(orderNo)) ||
      (window.UaOrdersStore && window.UaOrdersStore.getLatest());
    if (order && order.payable != null) return Math.max(0, Number(order.payable) || 0);
    var el = document.getElementById('orderPayTotal');
    var n = Number(el ? String(el.textContent || '').replace(/[^\d.]/g, '') : '');
    return n > 0 ? n : 60.99;
  }

  function openOrderPaySheet() {
    if (!window.UaOrderPaySheet) {
      payDemoOrder();
      return;
    }
    window.UaOrderPaySheet.open({
      orderNo: getParams().get('orderNo') || '',
      isRestock: isFromRestock(),
      getPayable: getUnpaidPayable,
      onPaid: function (extra) {
        var paid = persistUnpaidPay(extra);
        return {
          orderHref: buildPaidDetailHref(paid),
          homeHref: isFromRestock()
            ? isStoreAppPort()
              ? uaPage('restock.html?from=store-app')
              : 'restock.html'
            : 'home.html',
          unpaidHref: isFromRestock()
            ? isStoreAppPort() && window.LfAppShell
              ? window.LfAppShell.restockOrdersHref() + '?tab=unpaid'
              : 'orders.html?from=restock.html&tab=unpaid'
            : 'orders.html?tab=unpaid'
        };
      }
    });
  }

  function bindOrderPaySheet() {
    if (window.UaOrderPaySheet && isFromRestock() && getStatus() === 'unpaid') {
      window.UaOrderPaySheet.mountDemoPanel(true);
    }
  }

  function persistUnpaidPay(extra) {
    extra = extra || {};
    var p = getParams();
    var orderNo = p.get('orderNo');
    var order =
      (orderNo && window.UaOrdersStore && window.UaOrdersStore.getByNo(orderNo)) ||
      (window.UaOrdersStore && window.UaOrdersStore.getLatest());
    var nextStatus = isFromRestock() ? 'pending_accept' : 'shipping';
    var paid = null;
    if (order && window.UaOrdersStore) {
      paid = window.UaOrdersStore.updateStatus(order.orderNo, nextStatus, extra);
    }
    if (!paid && order) {
      paid = Object.assign({}, order, { status: nextStatus }, extra);
      if (window.UaOrdersStore) paid = window.UaOrdersStore.upsert(paid);
    }
    return paid;
  }

  function buildPaidDetailHref(paid) {
    var p = getParams();
    var orderNo = p.get('orderNo');
    var nextStatus = isFromRestock() ? 'pending_accept' : 'shipping';
    var href =
      window.UaOrdersStore && paid
        ? window.UaOrdersStore.buildDetailHref(paid)
        : 'order-detail.html?status=' +
          encodeURIComponent(nextStatus) +
          (orderNo ? '&orderNo=' + encodeURIComponent(orderNo) : '') +
          (p.get('pointsItem') ? '&pointsItem=' + encodeURIComponent(p.get('pointsItem')) : '');
    ['from', 'supplier', 'delivery'].forEach(function (key) {
      if (!p.get(key)) return;
      if (href.indexOf(key + '=') >= 0) return;
      href += (href.indexOf('?') >= 0 ? '&' : '?') + key + '=' + encodeURIComponent(p.get(key));
    });
    return href;
  }

  function payDemoOrder(extra) {
    var paid = persistUnpaidPay(extra);
    window.location.replace(buildPaidDetailHref(paid));
  }

  function escapeOdText(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pointsExchangeTagHtml() {
    return '<span class="ua-cart-item__tag">积分兑换</span>';
  }

  function applyPointsExchangeNameTags() {
    document.querySelectorAll('.ua-od-item[data-points-exchange="1"]').forEach(function (el) {
      var nameEl = el.querySelector('.ua-od-item__name');
      if (!nameEl) return;
      if (nameEl.querySelector('.ua-cart-item__tag')) return;
      nameEl.innerHTML = pointsExchangeTagHtml() + nameEl.innerHTML;
    });
  }

  /** 用演示订单快照覆盖详情商品与金额 */
  function applyDemoOrderSnapshot() {
    var p = getParams();
    var orderNo = p.get('orderNo');
    if (!orderNo || !window.UaOrdersStore) return null;
    var order = window.UaOrdersStore.getByNo(orderNo);
    if (!order) return null;

    var noEl = document.getElementById('orderNoText');
    if (noEl) noEl.textContent = order.orderNo;
    var createdAtEl = document.getElementById('orderCreatedAtValue');
    if (createdAtEl && order.createdAt) createdAtEl.textContent = order.createdAt;
    var payTimeEl = document.getElementById('orderPayTimeValue');
    if (payTimeEl) payTimeEl.textContent = order.paidAt || '-';

    var items = order.items || [];
    document.querySelectorAll('.ua-od-item').forEach(function (el, idx) {
      var it = items[idx];
      if (!it) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      el.setAttribute('data-item-index', String(idx));
      if (it.isPointsExchange) el.setAttribute('data-points-exchange', '1');
      else el.removeAttribute('data-points-exchange');
      if (it.code || it.spuId || it.goodsId || it.sku) {
        el.setAttribute(
          'data-product-code',
          String(it.code || it.spuId || it.goodsId || it.sku)
        );
      }
      if (it.categoryId || it.category_l3_id) {
        el.setAttribute('data-category-id', String(it.categoryId || it.category_l3_id));
      }
      if (it.aftersaleDays != null && it.aftersaleDays !== '') {
        el.setAttribute('data-aftersale-days', String(it.aftersaleDays));
      } else if (window.LFAftersaleGuaranteeStore) {
        var resolved = window.LFAftersaleGuaranteeStore.resolveDays(
          window.LFAftersaleGuaranteeStore.load(),
          {
            productKey: it.code || it.spuId || it.goodsId || it.sku || '',
            categoryId: it.categoryId || it.category_l3_id || ''
          }
        );
        el.setAttribute('data-aftersale-days', String(resolved));
        it.aftersaleDays = resolved;
      }
      var img = el.querySelector('.ua-od-item__img');
      if (img && it.img) img.setAttribute('src', resolveUaAsset(it.img));
      var nameEl = el.querySelector('.ua-od-item__name');
      if (nameEl) {
        nameEl.innerHTML =
          (it.isPointsExchange ? pointsExchangeTagHtml() : '') + escapeOdText(it.name || '');
      }
      var specEl = el.querySelector('.ua-od-item__spec');
      if (specEl) specEl.textContent = it.spec ? '规格：' + it.spec : '';
      var qtyEl = el.querySelector('.ua-od-item__qty');
      if (qtyEl) qtyEl.textContent = '× ' + (it.qty || 1);
      var saleEl = el.querySelector('.ua-od-item__sale');
      if (saleEl) {
        saleEl.innerHTML = it.isPointsExchange
          ? '<em>兑换</em>' +
            (Number(it.points) || 0) +
            '积分' +
            (Number(it.money) > 0 ? '+¥' + Number(it.money).toFixed(2) : '')
          : '<em>售价</em>¥' + Number(it.price || 0).toFixed(2);
      }
      var paidEl = el.querySelector('.ua-od-item__paid');
      if (paidEl) {
        paidEl.innerHTML = it.isPointsExchange
          ? '<em>实付</em>' +
            (Number(it.points) || 0) +
            '积分' +
            (Number(it.money) > 0 ? '+¥' + Number(it.money).toFixed(2) : '')
          : '<em>实付</em>¥' + Number(it.price || 0).toFixed(2);
      }
    });

    var goodsTotal = Number(order.goodsTotal || 0);
    var payable = Number(order.payable || 0);
    var goodsTotalEl = document.getElementById('orderGoodsTotal');
    if (goodsTotalEl) goodsTotalEl.textContent = '¥' + goodsTotal.toFixed(2);
    applyUserAppFreeFreight();
    applyUserAppDiscountRows(order);
    var payTotalEl = document.getElementById('orderPayTotal');
    if (payTotalEl) {
      payTotalEl.textContent = order.payLabel || '¥' + payable.toFixed(2);
    }
    applyOrderPayDisplay(order);
    applyRetailExpressSupplierName(order);
    return order;
  }

  /** 混合支付：支付方式透出名称；实付旁展开收起明细（默认收起）；单一支付不展示图标 */
  function applyOrderPayDisplay(order) {
    var legs = (order && Array.isArray(order.payLegs) ? order.payLegs : []).filter(function (leg) {
      return leg && leg.name && Number(leg.amount) > 0;
    });
    var methodEl = document.getElementById('orderPayMethodValue');
    var legsEl = document.getElementById('orderPayLegs');
    var toggle = document.getElementById('orderPayLegsToggle');
    var methodNames =
      (order && order.payMethod) ||
      legs
        .map(function (leg) {
          return leg.name;
        })
        .join('、');

    if (methodEl) {
      if (methodNames) methodEl.textContent = methodNames;
    }

    var payNoEl = document.getElementById('orderPayNoValue');
    if (payNoEl) {
      var payNo = (order && order.payNo) || '';
      if (!payNo && window.UaOrdersStore && typeof window.UaOrdersStore.demoPayNo === 'function') {
        payNo = window.UaOrdersStore.demoPayNo(
          (order && order.orderNo) || (document.getElementById('orderNoText') || {}).textContent,
          methodNames || (order && order.payMethod)
        );
      }
      if (payNo) payNoEl.textContent = payNo;
    }

    if (!legsEl) return;
    if (legs.length >= 2) {
      legsEl.hidden = true;
      legsEl.innerHTML = legs
        .map(function (leg) {
          return (
            '<div class="ua-od-price__pay-leg-row">' +
            '<span class="ua-od-price__pay-leg-name">' +
            leg.name +
            '</span>' +
            '<span class="ua-od-price__pay-leg-amount">-¥' +
            Number(leg.amount).toFixed(2) +
            '</span>' +
            '</div>'
          );
        })
        .join('');
      if (toggle) {
        toggle.hidden = false;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', '展开支付明细');
        toggle.classList.remove('is-expanded');
        if (!toggle._boundPayLegs) {
          toggle._boundPayLegs = true;
          toggle.addEventListener('click', function () {
            var expanded = toggle.getAttribute('aria-expanded') === 'true';
            var next = !expanded;
            toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
            toggle.setAttribute('aria-label', next ? '收起支付明细' : '展开支付明细');
            toggle.classList.toggle('is-expanded', next);
            legsEl.hidden = !next;
          });
        }
      }
    } else {
      legsEl.hidden = true;
      legsEl.innerHTML = '';
      if (toggle) {
        toggle.hidden = true;
        toggle.classList.remove('is-expanded');
        toggle.setAttribute('aria-expanded', 'false');
      }
    }
  }

  function toast(msg) {
    window.alert(msg + '（演示）');
  }

  function parseDemoDateMs(text) {
    if (!text) return NaN;
    var s = String(text).trim();
    if (!s || s === '-') return NaN;
    var ms = Date.parse(s.replace(/-/g, '/'));
    if (!isNaN(ms)) return ms;
    return Date.parse(s);
  }

  function readPositiveDays(v) {
    if (v == null || v === '') return null;
    var n = Number(v);
    if (isNaN(n) || n < 0) return null;
    return Math.floor(n);
  }

  /**
   * C 端申请售后用的售后期天数（按商品）。
   * 与结算起算无关：结算选「履约确认后」时不读售后期；选「售后期结束」时结算另取整单 max。
   * 优先级：订单行快照 > DOM 商品属性 > 销售域商品配置 > 类目默认 > 平台兜底
   */
  function resolveItemAftersaleDays(itemIndex) {
    var order = getStoredDemoOrder();
    var orderItem =
      order && Array.isArray(order.items) ? order.items[itemIndex] || null : null;
    var fromOrder = readPositiveDays(orderItem && orderItem.aftersaleDays);
    if (fromOrder != null) return fromOrder;

    var itemEl = document.querySelector(
      '.ua-od-item[data-item-index="' + String(itemIndex) + '"]'
    );
    var fromDom = readPositiveDays(itemEl && itemEl.getAttribute('data-aftersale-days'));
    if (fromDom != null) return fromDom;

    var store = window.LFAftersaleGuaranteeStore;
    if (store && typeof store.resolveDays === 'function') {
      var code =
        (orderItem && (orderItem.code || orderItem.spuId || orderItem.goodsId || orderItem.sku)) ||
        (itemEl &&
          (itemEl.getAttribute('data-product-code') ||
            itemEl.getAttribute('data-spu') ||
            itemEl.getAttribute('data-goods-id'))) ||
        '';
      var catId =
        (orderItem && (orderItem.categoryId || orderItem.category_l3_id)) ||
        (itemEl && itemEl.getAttribute('data-category-id')) ||
        '';
      var productDays = readPositiveDays(orderItem && orderItem.aftersaleDays);
      var days = store.resolveDays(store.load(), {
        productKey: code,
        productDays: productDays,
        categoryId: catId
      });
      var n = readPositiveDays(days);
      if (n != null) return n;
      return readPositiveDays(store.load().platformDays) || 0;
    }

    /* 演示验收可临时覆盖；正式口径仍以后台售后期为准 */
    var urlDays = readPositiveDays(getParams().get('aftersaleDays'));
    if (urlDays != null) return urlDays;
    return 0;
  }

  /** 把后台生效售后期写到商品行，供弹窗与置灰共用 */
  function hydrateItemAftersaleDaysAttrs() {
    var order = getStoredDemoOrder();
    var store = window.LFAftersaleGuaranteeStore;
    document.querySelectorAll('.ua-od-item').forEach(function (el, idx) {
      var itemIndex = parseInt(el.getAttribute('data-item-index') || String(idx), 10);
      var orderItem =
        order && Array.isArray(order.items) ? order.items[itemIndex] || null : null;
      if (orderItem) {
        var code = orderItem.code || orderItem.spuId || orderItem.goodsId || orderItem.sku;
        if (code) el.setAttribute('data-product-code', String(code));
        if (orderItem.categoryId || orderItem.category_l3_id) {
          el.setAttribute(
            'data-category-id',
            String(orderItem.categoryId || orderItem.category_l3_id)
          );
        }
      }
      var days = resolveItemAftersaleDays(itemIndex);
      el.setAttribute('data-aftersale-days', String(days));
      /* 无订单行快照时，把当前后台生效值回写到内存订单，便于后续跳转仍一致 */
      if (orderItem && readPositiveDays(orderItem.aftersaleDays) == null && store) {
        orderItem.aftersaleDays = days;
      }
    });
  }

  /**
   * 订单完成时点：确认收货 / 核销完成时间。
   * 演示：?aftersaleWithin=1 视为刚完成；?aftersaleExpire=1 视为早已过期。
   */
  function getOrderCompletedAtMs() {
    var p = getParams();
    if (p.get('aftersaleWithin') === '1') return Date.now();
    if (p.get('aftersaleExpire') === '1') return Date.now() - 40 * 86400000;
    if (p.get('completedAt')) {
      var fromUrl = parseDemoDateMs(p.get('completedAt'));
      if (!isNaN(fromUrl)) return fromUrl;
    }
    var order = getStoredDemoOrder();
    if (order && order.completedAt) {
      var fromOrder = parseDemoDateMs(order.completedAt);
      if (!isNaN(fromOrder)) return fromOrder;
    }
    var payEl = document.getElementById('orderPayTimeValue');
    var createdEl = document.getElementById('orderCreatedAtValue');
    var fromDom = parseDemoDateMs(
      (payEl && payEl.textContent) || (createdEl && createdEl.textContent) || ''
    );
    if (!isNaN(fromDom)) return fromDom;
    if (order && (order.paidAt || order.createdAt)) {
      var fromStore = parseDemoDateMs(order.paidAt || order.createdAt);
      if (!isNaN(fromStore)) return fromStore;
    }
    /* 交易完成但无时间戳：演示按已过售后期处理 */
    if (getStatus() === 'completed') return Date.now() - 40 * 86400000;
    return NaN;
  }

  /** 售后期是否已结束（仅交易完成态生效） */
  function isAftersaleWindowExpired(itemIndex) {
    if (getStatus() !== 'completed') return false;
    var completedAt = getOrderCompletedAtMs();
    if (isNaN(completedAt)) return false;
    var days = resolveItemAftersaleDays(itemIndex);
    return Date.now() > completedAt + days * 86400000;
  }

  function openAftersaleExpireModal(itemIndex) {
    var days = resolveItemAftersaleDays(itemIndex);
    var textEl = document.getElementById('orderAftersaleExpireText');
    if (textEl) {
      textEl.textContent =
        '订单完成后' +
        days +
        '天内可申请退款，现已超过' +
        days +
        '天，如有售后需求，请联系客服';
    }
    var modal = document.getElementById('orderAftersaleExpireModal');
    if (modal) modal.hidden = false;
  }

  function closeAftersaleExpireModal() {
    var modal = document.getElementById('orderAftersaleExpireModal');
    if (modal) modal.hidden = true;
  }

  function renderItemActions(mode) {
    var actionWraps = document.querySelectorAll('.ua-od-item__actions');
    if (!actionWraps.length) return;

    function makeBtn(label, itemIndex, actionMode, expired) {
      return (
        '<button type="button" class="ua-od-item__btn' +
        (expired ? ' is-disabled' : '') +
        '" data-item-action="' +
        (actionMode || (mode === 'aftersale' ? 'aftersale' : 'refund')) +
        '" data-item-index="' +
        itemIndex +
        '"' +
        (expired ? ' aria-disabled="true" data-aftersale-expired="1"' : '') +
        '>' +
        label +
        '</button>'
      );
    }

    var api = getAftersaleApi();
    var orderNo = typeof getDemoOrderNo === 'function' ? getDemoOrderNo() : '';
    actionWraps.forEach(function (wrap, index) {
      var itemEl = wrap.closest('.ua-od-item');
      var itemIndex = itemEl
        ? parseInt(itemEl.getAttribute('data-item-index') || String(index), 10)
        : index;
      /* 积分兑换未勾选支持售后：只隐藏 C 端申请入口 */
      if (isPointsExchangeOrderItem(itemIndex) && !isCEndPointsAftersaleOpen()) {
        wrap.innerHTML = '';
        return;
      }
      /* 可退与可补均耗尽：隐藏申请入口 */
      if (
        api &&
        typeof api.canShowAftersaleEntry === 'function' &&
        !api.canShowAftersaleEntry(itemIndex, orderNo)
      ) {
        wrap.innerHTML = '';
        return;
      }
      if (mode === 'refund' || mode === 'refund_only') {
        wrap.innerHTML = makeBtn('申请退款', itemIndex, 'refund', false);
        return;
      }
      if (mode === 'aftersale') {
        wrap.innerHTML = makeBtn(
          '申请售后',
          itemIndex,
          'aftersale',
          isAftersaleWindowExpired(itemIndex)
        );
        return;
      }
      wrap.innerHTML = '';
    });
  }

  function getAftersaleApi() {
    return window.UAOrderRefund || null;
  }

  function escapeOdHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getAftersaleBarIcon(kind) {
    if (kind === 'closed') {
      return (
        '<span class="ua-od-as-bar__icon" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M7 7l10 10M17 7L7 17"/></svg>' +
        '</span>'
      );
    }
    if (kind === 'success') {
      return (
        '<span class="ua-od-as-bar__icon ua-od-as-bar__icon--success" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L19 7"/></svg>' +
        '</span>'
      );
    }
    return (
      '<span class="ua-od-as-bar__icon ua-od-as-bar__icon--progress" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 10-14h-7l1-6z"/></svg>' +
      '</span>'
    );
  }

  function getDemoOrderNo() {
    var fromUrl = getParams().get('orderNo');
    if (fromUrl) return String(fromUrl).trim();
    var el = document.getElementById('orderNoText');
    return (el && el.textContent && el.textContent.trim()) || '1089765423471123';
  }

  function buildAftersaleListFromDetailHref(itemIndex, extra) {
    var api = getAftersaleApi();
    var p = getParams();
    extra = extra || {};
    var payload = {
      fromDetail: '1',
      from: p.get('from') || 'restock.html',
      status: getStatus(),
      supplier: p.get('supplier') || '',
      delivery: p.get('delivery') || '',
      asItem: itemIndex != null ? String(itemIndex) : '',
      asFilter: extra.asFilter || 'all'
    };
    if (extra.asIds) payload.asIds = extra.asIds;
    if (api && api.buildAftersaleListHref) {
      return api.buildAftersaleListHref(payload);
    }
    var qs = [];
    Object.keys(payload).forEach(function (key) {
      if (payload[key] !== '' && payload[key] != null) {
        qs.push(key + '=' + encodeURIComponent(payload[key]));
      }
    });
    return uaPage('order-aftersale-list.html?' + qs.join('&'));
  }

  function canShowItemAftersale(status) {
    /* 待付款/已关闭：仅取消等订单操作，不展示售后进度与申请入口 */
    return status !== 'unpaid' && status !== 'closed';
  }

  function filterAftersaleBarsForStatus(bars, status) {
    var list = bars || [];
    /* 待发货 / 零售门店待收货：仅支持仅退款 */
    if (status === 'pending_accept' || status === 'shipping' || (status === 'to_store' && !isFromRestock())) {
      return list.filter(function (bar) {
        return bar.group === 'refund' && (!bar.record || bar.record.type !== 'return');
      });
    }
    /* 零售：不展示换货进度 */
    if (!isFromRestock()) {
      return list.filter(function (bar) {
        return bar.group !== 'exchange';
      });
    }
    return list;
  }

  function renderItemAftersaleBars() {
    var status = getStatus();
    if (!canShowItemAftersale(status)) {
      [0, 1, 2].forEach(function (itemIndex) {
        var wrap = document.getElementById('orderItemAsBars' + itemIndex);
        if (wrap) wrap.innerHTML = '';
      });
      return;
    }

    var api = getAftersaleApi();
    if (!api || !api.getAftersaleProgressView) return;
    var orderNo = getDemoOrderNo();

    [0, 1, 2].forEach(function (itemIndex) {
      var wrap = document.getElementById('orderItemAsBars' + itemIndex);
      if (!wrap) return;
      var bars = filterAftersaleBarsForStatus(
        api.getAftersaleDisplayBars
          ? api.getAftersaleDisplayBars(itemIndex, orderNo)
          : [],
        status
      );
      if (!bars.length) {
        wrap.innerHTML = '';
        return;
      }

      wrap.innerHTML = bars
        .map(function (bar) {
          var rec = bar.record;
          var view = api.getAftersaleProgressView(rec);
          var asIds = (bar.records || [rec])
            .map(function (r) {
              return r.id;
            })
            .filter(Boolean)
            .join(',');
          var descHtml = '';

          if (bar.kind === 'merged_refund_success') {
            view.icon = 'success';
            view.title = '退款成功';
            view.showAmount = true;
            view.desc = '金额';
            view.amountText = '¥' + Number(bar.amount || 0).toFixed(2);
          }

          if (view.showAmount) {
            descHtml =
              escapeOdHtml(view.desc) +
              '<em class="ua-od-as-bar__amount">' +
              escapeOdHtml(view.amountText) +
              '</em>';
          } else if (view.desc) {
            descHtml = escapeOdHtml(view.desc);
          }

          return (
            '<button type="button" class="ua-od-as-bar" data-as-id="' +
            escapeOdHtml(rec.id) +
            '" data-as-kind="' +
            escapeOdHtml(bar.kind || 'single') +
            '" data-as-ids="' +
            escapeOdHtml(asIds) +
            '" data-item-index="' +
            itemIndex +
            '">' +
            getAftersaleBarIcon(view.icon) +
            '<span class="ua-od-as-bar__title">' +
            escapeOdHtml(view.title) +
            '</span>' +
            (descHtml
              ? '<span class="ua-od-as-bar__divider" aria-hidden="true"></span>' +
                '<span class="ua-od-as-bar__desc">' +
                descHtml +
                '</span>'
              : '<span class="ua-od-as-bar__desc"></span>') +
            '<svg class="ua-od-as-bar__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>' +
            '</button>'
          );
        })
        .join('');
    });
  }

  function openAftersaleFromBar(asId, itemIndex, asKind, asIds) {
    var api = getAftersaleApi();
    if (!api) return;
    var orderNo = getDemoOrderNo();
    var p = getParams();
    var detailExtra = {
      from: p.get('from') || 'restock.html',
      status: getStatus(),
      supplier: p.get('supplier') || '',
      delivery: p.get('delivery') || 'warehouse',
      scene: getRefundScene()
    };

    /* 多笔成功退款合并：进列表，仅展示对应售后。门店 APP 无独立列表时直达详情 */
    if (asKind === 'merged_refund_success') {
      if (
        window.LfAppShell &&
        typeof window.LfAppShell.isStoreApp === 'function' &&
        window.LfAppShell.isStoreApp()
      ) {
        var mergedRec = (api.getAftersaleRecordsByItem
          ? api.getAftersaleRecordsByItem(itemIndex, orderNo)
          : []
        ).find(function (r) {
          return r && r.id === asId;
        });
        if (mergedRec && api.buildAftersaleDetailHref) {
          window.location.href = api.buildAftersaleDetailHref(mergedRec, detailExtra);
          return;
        }
      }
      window.location.href = buildAftersaleListFromDetailHref(itemIndex, {
        asFilter: 'done',
        asIds: asIds || asId
      });
      return;
    }

    var bars = filterAftersaleBarsForStatus(
      api.getAftersaleDisplayBars
        ? api.getAftersaleDisplayBars(itemIndex, orderNo)
        : [],
      getStatus()
    );
    var bar =
      bars.find(function (b) {
        return b.record && b.record.id === asId;
      }) || bars[0];
    var rec = bar && bar.record;
    if (!rec) {
      var records = api.getAftersaleRecordsByItem
        ? api.getAftersaleRecordsByItem(itemIndex, orderNo)
        : [];
      rec = records.find(function (r) {
        return r.id === asId;
      });
    }
    if (!rec) return;

    /* 仅对应一次申请：直达详情 */
    window.location.href = api.buildAftersaleDetailHref(rec, detailExtra);
  }

  function isPointsExchangeOrderItem(itemIndex) {
    var api = getAftersaleApi();
    if (api && typeof api.isPointsExchangeByIndex === 'function') {
      return !!api.isPointsExchangeByIndex(itemIndex);
    }
    var el =
      document.querySelector('.ua-od-item[data-item-index="' + String(itemIndex) + '"]') ||
      document.querySelector('.ua-od-product[data-item-index="' + String(itemIndex) + '"]');
    if (el && el.getAttribute('data-points-exchange') === '1') return true;
    try {
      var raw = sessionStorage.getItem('ua_last_order_items_v1');
      if (!raw) return false;
      var list = JSON.parse(raw);
      return !!(Array.isArray(list) && list[itemIndex] && list[itemIndex].isPointsExchange);
    } catch (e) {
      return false;
    }
  }

  function isCEndPointsAftersaleOpen() {
    if (window.UAOrderRefund && typeof window.UAOrderRefund.isCEndPointsAftersaleOpen === 'function') {
      return window.UAOrderRefund.isCEndPointsAftersaleOpen();
    }
    var cfg = window.MdmPointsMallConfig;
    if (cfg && typeof cfg.isExchangeRefundEnabled === 'function') {
      return !!cfg.isExchangeRefundEnabled();
    }
    return true;
  }

  function canStartAftersaleForItem(itemIndex, actionMode) {
    /* 未勾选支持售后：C 端不展示入口，也不弹「暂不支持售后」 */
    if (isPointsExchangeOrderItem(itemIndex) && !isCEndPointsAftersaleOpen()) {
      return { ok: false, silent: true };
    }
    /* 交易完成后超过售后期：入口置灰，点击弹窗提示 */
    if (actionMode === 'aftersale' && isAftersaleWindowExpired(itemIndex)) {
      return { ok: false, aftersaleExpired: true };
    }
    var api = getAftersaleApi();
    var orderNo = typeof getDemoOrderNo === 'function' ? getDemoOrderNo() : '';
    if (
      api &&
      typeof api.canShowAftersaleEntry === 'function' &&
      !api.canShowAftersaleEntry(itemIndex, orderNo)
    ) {
      return { ok: false, msg: '该商品可售后数量已用完，无法再申请售后' };
    }
    if (!api || !api.hasOpenAftersaleOfGroup) return { ok: true };
    /* 申请退款：同类型（退款/退货）进行中不可再发起 */
    if (actionMode === 'refund') {
      if (api.hasOpenAftersaleOfGroup(itemIndex, 'refund', orderNo)) {
        return { ok: false, msg: '该商品已有进行中的退款/退货售后，请先处理完成后再申请' };
      }
    }
    return { ok: true };
  }

  /** 把上次结算写入的积分兑换行标记回订单详情商品卡（演示） */
  function applyLastOrderPointsFlags() {
    try {
      var raw = sessionStorage.getItem('ua_last_order_items_v1');
      if (!raw) return;
      var list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      list.forEach(function (it, idx) {
        if (!it || !it.isPointsExchange) return;
        var el = document.querySelector(
          '.ua-od-item[data-item-index="' + String(idx) + '"]'
        );
        if (el) el.setAttribute('data-points-exchange', '1');
      });
    } catch (e) { /* ignore */ }
  }

  function restockPurchaseBlocked() {
    var fromRestock = isRestockHostPage() || getParams().get('from') === 'restock.html';
    if (!fromRestock) return false;
    if (getParams().get('purchaseBlocked') === '1') return true;
    try {
      var pause = JSON.parse(localStorage.getItem('sa_store_pause_demo_v1') || 'null');
      return !!(pause && pause.paused);
    } catch (e) {
      return false;
    }
  }

  function renderFooter(actions) {
    var footer = document.getElementById('orderDetailFooter');
    if (!footer) return;
    if (restockPurchaseBlocked() && actions && actions.length) {
      actions = actions.filter(function (item) {
        return item.action !== 'cart';
      });
    }

    if (!actions || !actions.length) {
      footer.innerHTML = '';
      return;
    }

    footer.innerHTML = actions
      .map(function (item) {
        var cls =
          'ua-od-footer__btn ua-od-footer__btn--' +
          (item.type === 'primary' ? 'primary' : 'ghost') +
          (item.single ? ' ua-od-footer__btn--single' : '');
        return (
          '<button type="button" class="' +
          cls +
          '" data-footer-action="' +
          item.action +
          '">' +
          item.label +
          '</button>'
        );
      })
      .join('');
  }

  /** 用户 APP：订单优惠 + 积分抵扣 + 运费（一律免运费）。门店进货详情不走本页。 */
  function applyUserAppFreeFreight() {
    var totalRow = document.getElementById('orderFreightRow');
    var totalEl = document.getElementById('orderFreight');
    var legsEl = document.getElementById('orderFreightLegs');
    var toggle = document.getElementById('orderFreightToggle');
    if (totalRow) totalRow.hidden = false;
    if (totalEl) totalEl.textContent = '免运费';
    if (legsEl) {
      legsEl.innerHTML = '';
      legsEl.hidden = true;
    }
    if (toggle) toggle.hidden = true;
  }

  function applyUserAppDiscountRows(order) {
    var goodsTotal = Number((order && order.goodsTotal) || 0);
    var payable = Number((order && order.payable) || 0);
    var deduct = Number((order && order.deductAmount) || 0);
    var discountRow = document.getElementById('orderDiscountRow');
    var discountEl = document.getElementById('orderDiscount');
    var deductRow = document.getElementById('orderPointsDeductRow');
    var deductEl = document.getElementById('orderPointsDeduct');
    if (discountRow) discountRow.hidden = false;
    if (deductRow) deductRow.hidden = false;
    if (order && discountEl) {
      var discount = Math.round((goodsTotal - deduct - payable) * 100) / 100;
      if (discount < 0) discount = 0;
      discountEl.textContent = '-¥' + discount.toFixed(2);
    }
    if (deductEl) {
      deductEl.textContent = '-¥' + (deduct > 0 ? deduct : 0).toFixed(2);
    }
  }

  function applyRestockPriceLayout() {
    document.querySelectorAll('[data-price-layout="user"]').forEach(function (el) {
      el.hidden = false;
    });
    document.querySelectorAll('[data-price-layout="restock"]').forEach(function (el) {
      if (el.id === 'orderFreightRow') return;
      el.hidden = true;
    });
    applyUserAppFreeFreight();
    applyUserAppDiscountRows(getStoredDemoOrder());
  }

  function parseOdMoney(text) {
    var m = String(text || '').replace(/,/g, '').match(/¥\s*([\d.]+)/);
    return m ? Number(m[1]) : 0;
  }

  function parseOdQty(text) {
    var m = String(text || '').match(/(\d+)/);
    return m ? Number(m[1]) : 1;
  }

  function collectDetailFreightItems(order) {
    if (order && order.items && order.items.length) {
      return order.items.map(function (it) {
        return {
          id: it.id || '',
          title: it.name || it.title || '',
          priceNum: it.price != null ? it.price : it.priceNum,
          qty: it.qty || 1,
          tempLayer: it.tempLayer || '',
          spuId: it.spuId || '',
          fulfillmentMethod: it.fulfillmentMethod || it.deliveryMode || ''
        };
      });
    }
    var items = [];
    document.querySelectorAll('.ua-od-item').forEach(function (el) {
      if (el.hidden) return;
      var nameEl = el.querySelector('.ua-od-item__name');
      var qtyEl = el.querySelector('.ua-od-item__qty');
      var saleEl = el.querySelector('.ua-od-item__sale');
      items.push({
        id: el.getAttribute('data-item-index') || '',
        title: nameEl ? nameEl.textContent.replace(/\s+/g, ' ').trim() : '',
        priceNum: parseOdMoney(saleEl && saleEl.textContent),
        qty: parseOdQty(qtyEl && qtyEl.textContent),
        tempLayer: el.getAttribute('data-temp-layer') || '',
        fulfillmentMethod: el.getAttribute('data-fulfillment') || ''
      });
    });
    return items;
  }

  function formatOdFreight(num) {
    var n = Math.round((Number(num) || 0) * 100) / 100;
    return n > 0 ? '¥' + n.toFixed(2) : '免运费';
  }

  function readOdUpstairsPref() {
    try {
      var raw = localStorage.getItem('ua_checkout_upstairs_v1');
      if (raw) {
        var pref = JSON.parse(raw);
        return {
          hasElevator: !pref || pref.hasElevator !== false,
          floor: pref && pref.floor != null && pref.floor !== '' ? pref.floor : 2
        };
      }
    } catch (e) {
      /* ignore */
    }
    return { hasElevator: true, floor: 2 };
  }

  function persistOdQuotedFreight(order, info) {
    if (!order || !order.orderNo || !window.UaOrdersStore || !info) return;
    var oldFreight = Number(order.freight) || 0;
    var delta = Math.round(((Number(info.total) || 0) - oldFreight) * 100) / 100;
    var payable = Math.round((Number(order.payable || 0) + delta) * 100) / 100;
    if (payable < 0) payable = 0;
    order.freight = info.total;
    order.ambientFee = info.ambient;
    order.coldFee = info.cold;
    order.insureFee = info.insure;
    order.deliverFee = info.deliver;
    order.upstairsFee = info.upstairs;
    order.payable = payable;
    order.payLabel = '¥' + payable.toFixed(2);
    if (typeof window.UaOrdersStore.updateStatus === 'function') {
      window.UaOrdersStore.updateStatus(order.orderNo, order.status, {
        freight: info.total,
        ambientFee: info.ambient,
        coldFee: info.cold,
        insureFee: info.insure,
        deliverFee: info.deliver,
        upstairsFee: info.upstairs,
        payable: payable,
        payLabel: order.payLabel,
        fulfillType: 'delivery',
        splitKind: 'delivery',
        warehouse: order.warehouse || 'W002 嘉兴仓'
      });
    }
  }

  function resolveOdFreightBreakdown(order) {
    if (order && !isOdDeliveryOrder(order)) {
      return {
        total: 0,
        ambient: 0,
        cold: 0,
        insure: 0,
        deliver: 0,
        upstairs: 0,
        hasAmbient: false,
        hasCold: false,
        quoted: false
      };
    }
    var savedParts =
      (Number(order && order.ambientFee) || 0) +
      (Number(order && order.coldFee) || 0) +
      (Number(order && order.insureFee) || 0) +
      (Number(order && order.deliverFee) || 0) +
      (Number(order && order.upstairsFee) || 0);
    var savedTotal = order && order.freight != null ? Number(order.freight) : null;
    var hasPaidFreight = savedTotal != null && savedTotal > 0;
    var hasSavedExtras = !!(order && (
      order.insureFee != null || order.deliverFee != null || order.upstairsFee != null
    ));
    var ambient = order && order.ambientFee != null ? Number(order.ambientFee) : null;
    var cold = order && order.coldFee != null ? Number(order.coldFee) : null;
    var insure = hasSavedExtras ? Number(order.insureFee) || 0 : null;
    var deliver = hasSavedExtras ? Number(order.deliverFee) || 0 : null;
    var upstairs = hasSavedExtras ? Number(order.upstairsFee) || 0 : null;
    var hasAmbient = ambient != null && ambient >= 0;
    var hasCold = cold != null && cold >= 0;
    if (!hasPaidFreight && (ambient == null || cold == null || !hasSavedExtras || savedTotal === 0)) {
      var api = window.TmsLogisticsRate;
      if (api && typeof api.quoteOrder === 'function') {
        var addrEl = document.getElementById('orderStoreAddr');
        var quote = api.quoteOrder({
          channel: api.CHANNEL_PROXY,
          fulfill: odFreightFulfill(order),
          address: (addrEl && addrEl.textContent) || '浙江省杭州市萧山区建设一路88号',
          items: collectDetailFreightItems(order),
          payable: order && order.goodsTotal != null ? Number(order.goodsTotal) : undefined,
          services: { insure: true, deliver: true, upstairs: true },
          upstairs: (order && order.upstairs) || readOdUpstairsPref()
        });
        var summary = quote.serviceSummary || {};
        var overwrite = savedTotal === 0 || ambient == null || cold == null;
        if (overwrite || ambient == null) ambient = quote.ambient.amount || 0;
        if (overwrite || cold == null) cold = quote.cold.amount || 0;
        hasAmbient = !quote.ambient.empty;
        hasCold = !quote.cold.empty;
        if (overwrite || insure == null) {
          insure = summary.insure && summary.insure.available ? summary.insure.amount : 0;
        }
        if (overwrite || deliver == null) {
          deliver = summary.deliver && summary.deliver.available ? summary.deliver.amount : 0;
        }
        if (overwrite || upstairs == null) {
          upstairs = summary.upstairs && summary.upstairs.available ? summary.upstairs.amount : 0;
        }
        if (order) {
          order.ambientFee = ambient;
          order.coldFee = cold;
          order.insureFee = insure;
          order.deliverFee = deliver;
          order.upstairsFee = upstairs;
          order.freight = quote.total;
        }
      }
    }
    ambient = Number(ambient) || 0;
    cold = Number(cold) || 0;
    insure = Number(insure) || 0;
    deliver = Number(deliver) || 0;
    upstairs = Number(upstairs) || 0;
    var result;
    if (hasPaidFreight) {
      result = {
        total: Number(order.freight) || 0,
        ambient: ambient,
        cold: cold,
        insure: insure,
        deliver: deliver,
        upstairs: upstairs,
        hasAmbient: hasAmbient,
        hasCold: hasCold
      };
    } else {
      var typed = collectDetailFreightItems(order);
      if (typed.length && window.TmsLogisticsRate) {
        hasAmbient = typed.some(function (it) {
          return window.TmsLogisticsRate.logisticsTypeFromTemp(
            window.TmsLogisticsRate.resolveTempLayer(it)
          ) !== '冷链';
        });
        hasCold = typed.some(function (it) {
          return window.TmsLogisticsRate.logisticsTypeFromTemp(
            window.TmsLogisticsRate.resolveTempLayer(it)
          ) === '冷链';
        });
      }
      result = {
        total:
          order && order.freight != null && Number(order.freight) > 0
            ? Number(order.freight)
            : Math.round((ambient + cold + insure + deliver + upstairs) * 100) / 100,
        ambient: ambient,
        cold: cold,
        insure: insure,
        deliver: deliver,
        upstairs: upstairs,
        hasAmbient: hasAmbient,
        hasCold: hasCold
      };
      if (order && result.total > 0 && !hasPaidFreight && !(Number(order.freightRefunded) > 0)) {
        persistOdQuotedFreight(order, result);
      }
    }
    return result;
  }

  function applyRestockFreightRows(order) {
    if (!isFromRestock()) return;
    var totalRow = document.getElementById('orderFreightRow');
    var totalEl = document.getElementById('orderFreight');
    var legsEl = document.getElementById('orderFreightLegs');
    var toggle = document.getElementById('orderFreightToggle');
    var charged = isOdDeliveryOrder(order) || isOdExpressOrder(order);
    var paidFreight =
      order && order.freight != null && Number(order.freight) >= 0 ? Number(order.freight) : null;
    var info = charged
      ? resolveOdFreightBreakdown(order)
      : { total: 0, ambient: 0, cold: 0, insure: 0, deliver: 0, upstairs: 0 };
    var extra = Math.round(((info.insure || 0) + (info.deliver || 0) + (info.upstairs || 0)) * 100) / 100;
    var original = paidFreight != null ? paidFreight : Number(info.total) || 0;
    var refunded = Math.max(0, Number(order && order.freightRefunded) || 0);
    var net = Math.max(0, Math.round((original - refunded) * 100) / 100);
    var ratio = original > 0 ? net / original : 0;
    function scaleFreight(n) {
      return Math.round((Number(n) || 0) * ratio * 100) / 100;
    }
    var lines = [];
    if (charged) {
      if (info.ambient > 0) lines.push({ name: '常温基础运费', amount: scaleFreight(info.ambient) });
      if (info.cold > 0) lines.push({ name: '冷链基础运费', amount: scaleFreight(info.cold) });
      if (extra > 0) {
        lines.push({
          name: isOdDeliveryOrder(order) ? '增值 / 上楼' : '增值服务',
          amount: scaleFreight(extra)
        });
      }
    }
    if (totalEl) totalEl.textContent = charged ? formatOdFreight(net) : '免运费';
    if (totalRow) {
      totalRow.hidden = false;
    }
    if (legsEl) {
      legsEl.innerHTML = lines
        .map(function (line) {
          return (
            '<div class="ua-od-price__freight-leg-row">' +
            '<span class="ua-od-price__freight-leg-name">' +
            line.name +
            '</span>' +
            '<span class="ua-od-price__freight-leg-amount">' +
            formatOdFreight(line.amount) +
            '</span></div>'
          );
        })
        .join('');
      legsEl.hidden = true;
    }
    if (toggle) {
      var canExpand = lines.length > 0 && info.total > 0;
      toggle.hidden = !canExpand;
      toggle.classList.remove('is-expanded');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '展开运费明细');
      if (canExpand && !toggle._boundFreightLegs) {
        toggle._boundFreightLegs = true;
        toggle.addEventListener('click', function () {
          var expanded = toggle.getAttribute('aria-expanded') === 'true';
          var next = !expanded;
          toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
          toggle.setAttribute('aria-label', next ? '收起运费明细' : '展开运费明细');
          toggle.classList.toggle('is-expanded', next);
          if (legsEl) legsEl.hidden = !next;
        });
      }
    }
  }

  function applyRestockMode(status, config) {
    if (!isFromRestock()) return config;

    document.body.classList.add('ua-order-detail-from-restock');
    var noLabel = document.getElementById('orderNoLabel');
    if (noLabel) noLabel.textContent = '履约单号';

    var override = RESTOCK_STATUS_OVERRIDES[status] || {};
    config = Object.assign({}, config, override);

    var shopNameEl = document.getElementById('orderShopName');
    if (shopNameEl) {
      var stored = getStoredDemoOrder();
      var shopName = '';
      if (stored && window.UaOrdersStore && typeof window.UaOrdersStore.restockShopTitle === 'function') {
        shopName = window.UaOrdersStore.restockShopTitle(stored);
      } else {
        shopName =
          getParams().get('supplier') ||
          shopNameEl.getAttribute('data-supplier-name') ||
          '冷丰优选供应链';
        if (isOdDeliveryOrder(stored) && window.UaOrdersStore && window.UaOrdersStore.isWarehouseShopName) {
          /* 配送单用仓名，不走供应商别名 */
        } else if (
          window.MdmSupplierArchiveStore &&
          typeof window.MdmSupplierArchiveStore.getDisplayName === 'function'
        ) {
          shopName = window.MdmSupplierArchiveStore.getDisplayName({ name: shopName });
        }
        if (shopName === '华东冷链' || shopName === '华东冷链仓') {
          shopName = isOdDeliveryOrder(stored) ? '华东冷链仓' : '华东冷链供应商';
        }
      }
      shopNameEl.textContent = shopName;
    }

    var logisticsCard = document.getElementById('orderLogisticsCard');
    if (logisticsCard) logisticsCard.hidden = true;

    var storeDeliveryCard = document.getElementById('orderStoreDeliveryCard');
    if (storeDeliveryCard) {
      storeDeliveryCard.hidden = !config.showStoreDelivery;
      if (config.showStoreDelivery) {
        var statusEl = document.getElementById('orderStoreDeliveryStatus');
        var textEl = document.getElementById('orderStoreDeliveryText');
        var timeEl = document.getElementById('orderStoreDeliveryTime');
        if (statusEl) statusEl.textContent = '订单配送中';
        if (textEl) textEl.textContent = '商品正在配送到门店，请耐心等待';
        if (timeEl) timeEl.textContent = '预计 2026-03-09 18:00 前送达门店';
      }
    }

    applyPendingLogisticsCard(status);
    renderReceiptLogisticsTrack(status);
    applyStoreExpressCard(status);
    applyRestockPriceLayout();
    applyRestockFreightRows(getStoredDemoOrder());

    var backEl = document.getElementById('orderDetailBack');
    if (backEl) {
      if (isStoreAppPort()) {
        backEl.setAttribute(
          'href',
          window.LfAppShell && window.LfAppShell.restockOrdersHref
            ? window.LfAppShell.restockOrdersHref()
            : '../../store-app/h5/restock-orders.html'
        );
      } else {
        var href = 'orders.html?from=restock.html';
        if (status !== 'unpaid') href += '&tab=' + encodeURIComponent(mapStatusToTab(status));
        backEl.setAttribute('href', href);
      }
    }

    return config;
  }

  function mapStatusToTab(status) {
    /*
     * 用户 APP：
     * - to_store（门店待收货）→ 待发货
     * - pickup / receipt → 待自提/待收货
     * 补货入口 receipt 仍用 review（展示为待收货）
     */
    if (status === 'to_store') {
      return isFromRestock() ? 'review' : 'shipping';
    }
    if (status === 'receipt' || status === 'pickup') {
      return isFromRestock() ? 'review' : 'pickup';
    }
    if (status === 'closed') return 'all';
    return status;
  }

  var DEMO_PICKUP_STORE = {
    name: '悠悠生鲜超市',
    contact: '张店长',
    phone: '138****6688',
    addr: '浙江省杭州市萧山区建设一路88号'
  };

  /** 零售快递：订单门店区展示供应商别名（有别名用别名，否则供应商名称） */
  function applyRetailExpressSupplierName(order) {
    if (isFromRestock() || isPickupFulfillment()) return;
    var orderIsExpress =
      !!(order && (order.fulfillType === 'express' || order.splitKind === 'express'));
    if (order && !orderIsExpress) return;
    if (!order && !isUserAppExpressHome() && !getParams().get('supplier')) return;
    var shopNameEl = document.getElementById('orderShopName');
    if (!shopNameEl) return;
    var raw =
      (order && (order.supplierName || order.merchantName)) ||
      getParams().get('supplier') ||
      shopNameEl.getAttribute('data-supplier-name') ||
      '';
    raw = String(raw || '').trim();
    if (!raw) return;
    var display = raw;
    if (
      window.MdmSupplierArchiveStore &&
      typeof window.MdmSupplierArchiveStore.getDisplayName === 'function'
    ) {
      display = window.MdmSupplierArchiveStore.getDisplayName({
        id: (order && (order.supplierId || order.merchantId)) || '',
        name: raw
      });
    }
    shopNameEl.setAttribute('data-supplier-name', raw);
    shopNameEl.textContent = display || raw;
  }

  /** 零售自提：订单门店 / 自提门店均为悠悠生鲜，不用「线上商城」 */
  function applyRetailPickupStore(status) {
    if (isFromRestock() || !isPickupFulfillment()) return;

    var shopNameEl = document.getElementById('orderShopName');
    if (shopNameEl) {
      shopNameEl.setAttribute('data-store-name', DEMO_PICKUP_STORE.name);
      shopNameEl.textContent = DEMO_PICKUP_STORE.name;
    }

    var storeCard = document.getElementById('orderStoreCard');
    if (storeCard) {
      storeCard.hidden = false;
      var labelEl = storeCard.querySelector('.ua-od-store-info__label');
      if (labelEl) labelEl.textContent = '自提门店';
      var nameEl = document.getElementById('orderStoreName');
      var contactEl = document.getElementById('orderStoreContact');
      var phoneEl = document.getElementById('orderStorePhone');
      var addrEl = document.getElementById('orderStoreAddr');
      if (nameEl) nameEl.textContent = DEMO_PICKUP_STORE.name;
      if (contactEl) contactEl.textContent = DEMO_PICKUP_STORE.contact;
      if (phoneEl) phoneEl.textContent = DEMO_PICKUP_STORE.phone;
      if (addrEl) addrEl.textContent = DEMO_PICKUP_STORE.addr;
    }

    /* 自提待发货阶段：配送中提示指向自提门店 */
    if (status === 'to_store') {
      var statusEl = document.getElementById('orderStoreDeliveryStatus');
      var textEl = document.getElementById('orderStoreDeliveryText');
      var timeEl = document.getElementById('orderStoreDeliveryTime');
      if (statusEl) statusEl.textContent = '配送至自提门店';
      if (textEl) {
        textEl.textContent =
          '商品正在配送至' + DEMO_PICKUP_STORE.name + '，门店收货入仓后可到店自提';
      }
      if (timeEl) timeEl.textContent = '预计 2026-03-09 18:00 前到达门店';
    }
  }

  function bindEvents() {
    var addrEdit = document.getElementById('orderAddrEdit');
    if (addrEdit && !addrEdit._boundEditAddr) {
      addrEdit._boundEditAddr = true;
      addrEdit.addEventListener('click', goEditOrderAddress);
    }

    var copyBtn = document.getElementById('orderCopyBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = (document.getElementById('orderNoText') || {}).textContent || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            function () {
              toast(isFromRestock() ? '已复制履约单号' : '已复制订单编号');
            },
            function () {
              toast(isFromRestock() ? '已复制履约单号' : '已复制订单编号');
            }
          );
        } else {
          toast(isFromRestock() ? '已复制履约单号' : '已复制订单编号');
        }
      });
    }

    var logisticsLink = document.getElementById('orderLogisticsLink');
    if (logisticsLink) {
      logisticsLink.addEventListener('click', function (e) {
        e.preventDefault();
        toast('查看物流');
      });
    }

    var trackScroll = document.getElementById('orderLogisticsTrackScroll');
    if (trackScroll) {
      trackScroll.addEventListener('click', function (e) {
        var card = e.target.closest('[data-pkg-index]');
        if (!card) return;
        var idx = parseInt(card.getAttribute('data-pkg-index'), 10) || 0;
        window.location.href = buildLogisticsHref(idx);
      });
      trackScroll.addEventListener('scroll', function () {
        var dots = document.getElementById('orderLogisticsTrackDots');
        if (!dots || dots.hidden) return;
        var card = trackScroll.querySelector('.ua-od-logistics-track__card');
        if (!card) return;
        var idx = Math.round(trackScroll.scrollLeft / (card.offsetWidth + 10));
        dots.querySelectorAll('.ua-od-logistics-track__dot').forEach(function (dot, i) {
          dot.classList.toggle('is-active', i === idx);
        });
      });
    }

    document.getElementById('orderDetailFooter') &&
      document.getElementById('orderDetailFooter').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-footer-action]');
        if (!btn) return;
        var action = btn.getAttribute('data-footer-action');
        if (action === 'edit_address') {
          goEditOrderAddress();
          return;
        }
        if (action === 'cancel') {
          openCancelModal();
          return;
        }
        if (action === 'confirm') {
          openConfirmReceiptModal();
          return;
        }
        if (action === 'pay') {
          openOrderPaySheet();
          return;
        }
        var map = {
          pay: '立即付款',
          refund: '申请退款',
          logistics: '查看物流',
          delete: '删除订单',
          cart: '加入购物车',
          rebuy: '重新购买'
        };
        toast(map[action] || '操作');
      });

    document.querySelectorAll('.ua-od-item__actions').forEach(function (wrap) {
      wrap.addEventListener('click', function (e) {
        var btn = e.target.closest('.ua-od-item__btn');
        if (!btn) return;
        var itemIndex = parseInt(btn.getAttribute('data-item-index') || '0', 10);
        var actionMode = btn.getAttribute('data-item-action') || 'refund';
        var check = canStartAftersaleForItem(itemIndex, actionMode);
        if (!check.ok) {
          if (check.aftersaleExpired) {
            openAftersaleExpireModal(itemIndex);
            return;
          }
          if (check.msg) window.alert(check.msg);
          return;
        }
        window.location.href = buildItemRefundHref(itemIndex);
      });
    });

    document.querySelectorAll('.ua-od-as-bars').forEach(function (wrap) {
      wrap.addEventListener('click', function (e) {
        var bar = e.target.closest('.ua-od-as-bar');
        if (!bar) return;
        openAftersaleFromBar(
          bar.getAttribute('data-as-id'),
          parseInt(bar.getAttribute('data-item-index') || '0', 10),
          bar.getAttribute('data-as-kind') || 'single',
          bar.getAttribute('data-as-ids') || ''
        );
      });
    });

    document.getElementById('orderCancelModalDismiss') &&
      document.getElementById('orderCancelModalDismiss').addEventListener('click', closeCancelModal);
    document.getElementById('orderCancelModalMask') &&
      document.getElementById('orderCancelModalMask').addEventListener('click', closeCancelModal);
    document.getElementById('orderCancelModalConfirm') &&
      document.getElementById('orderCancelModalConfirm').addEventListener('click', confirmCancelOrder);

    document.getElementById('orderCancelBlockOk') &&
      document.getElementById('orderCancelBlockOk').addEventListener('click', closeCancelBlockModal);
    document.getElementById('orderCancelBlockModalMask') &&
      document.getElementById('orderCancelBlockModalMask').addEventListener('click', closeCancelBlockModal);

    document.getElementById('orderConfirmReceiptDismiss') &&
      document.getElementById('orderConfirmReceiptDismiss').addEventListener(
        'click',
        closeConfirmReceiptModal
      );
    document.getElementById('orderConfirmReceiptModalMask') &&
      document.getElementById('orderConfirmReceiptModalMask').addEventListener(
        'click',
        closeConfirmReceiptModal
      );
    document.getElementById('orderConfirmReceiptConfirm') &&
      document.getElementById('orderConfirmReceiptConfirm').addEventListener(
        'click',
        confirmReceiptOrder
      );

    document.getElementById('orderAftersaleExpireOk') &&
      document.getElementById('orderAftersaleExpireOk').addEventListener(
        'click',
        closeAftersaleExpireModal
      );
    document.getElementById('orderAftersaleExpireModalMask') &&
      document.getElementById('orderAftersaleExpireModalMask').addEventListener(
        'click',
        closeAftersaleExpireModal
      );
  }

  /**
   * 快递待收货：按售后成功退款推导订单态
   * 全额退→已取消；仍有待收→待收货；剩余均已收→已完成
   */
  function applyRetailExpressFulfillment(status) {
    if (isFromRestock() || status !== 'receipt' || !isUserAppExpressHome()) {
      return status;
    }
    var api = window.UAOrderRefund;
    if (!api || !api.resolveRetailOrderFulfillmentStatus) return status;

    var orderNoEl = document.getElementById('orderNoText');
    var orderNo =
      (orderNoEl && orderNoEl.textContent && orderNoEl.textContent.trim()) ||
      api.DEMO_ORDER_NO ||
      '';
    var items = [];
    document.querySelectorAll('.ua-od-item[data-item-index]').forEach(function (el) {
      var idx = parseInt(el.getAttribute('data-item-index') || '0', 10);
      var qtyEl = el.querySelector('.ua-od-item__qty');
      var orderQty = 1;
      if (qtyEl) {
        var m = String(qtyEl.textContent || '').match(/(\d+)/);
        if (m) orderQty = parseInt(m[1], 10) || 1;
      }
      items.push({ itemIndex: idx, orderQty: orderQty, pickedQty: 0 });
    });
    if (!items.length) return status;

    var next = api.resolveRetailOrderFulfillmentStatus(items, orderNo, 'express');
    if (next === 'closed') {
      window.location.replace(
        'order-detail.html?status=closed&reason=refund&delivery=store'
      );
      return null;
    }
    if (next === 'completed') {
      window.location.replace('order-detail.html?status=completed&delivery=store');
      return null;
    }
    return status;
  }

  function mountPointsAftersaleDemoPanel() {
    var api = getAftersaleApi();
    if (api && typeof api.mountPointsAftersaleDemoPanel === 'function') {
      api.mountPointsAftersaleDemoPanel();
    }
  }

  function isStoreAppPort() {
    if (window.LfAppShell && typeof window.LfAppShell.isStoreApp === 'function') {
      return window.LfAppShell.isStoreApp();
    }
    var p = new URLSearchParams(window.location.search);
    return p.get('port') === 'store-app' || p.get('from') === 'store-app';
  }

  function init() {
    if (isStoreAppPort() && !isRestockHostPage()) {
      var no = getParams().get('orderNo') || '';
      window.location.replace(
        window.LfAppShell && window.LfAppShell.restockDetailHref
          ? window.LfAppShell.restockDetailHref(no)
          : '../../store-app/h5/restock-order-detail.html' +
            (no ? '?orderNo=' + encodeURIComponent(no) : '')
      );
      return;
    }
    if (
      isFromRestock() &&
      window.UaOrdersStore &&
      typeof window.UaOrdersStore.ensureRestockDemo === 'function'
    ) {
      window.UaOrdersStore.ensureRestockDemo(getParams().get('orderNo') || '9550747005504');
    }
    if (!isFromRestock() && window.UaOrderSource && window.UaOrdersStore) {
      var requestedOrder = getParams().get('orderNo');
      if ((requestedOrder && !window.UaOrdersStore.canView(requestedOrder)) ||
          (!requestedOrder && window.UaOrderSource.mode() !== 'app')) {
        window.location.replace('orders.html');
        return;
      }
    }
    mountPointsAftersaleDemoPanel();
    var demoOrder = applyDemoOrderSnapshot();
    var status = getStatus();
    /* URL 与存储不一致时，校正地址栏，避免刷新后又变回待付款 */
    if (demoOrder && demoOrder.status && demoOrder.status !== (getParams().get('status') || '')) {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set('status', demoOrder.status);
        if (demoOrder.orderNo) url.searchParams.set('orderNo', demoOrder.orderNo);
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      } catch (e) { /* ignore */ }
      status = demoOrder.status;
    }
    status = applyRetailExpressFulfillment(status);
    if (status == null) return;

    var config = STATUS_CONFIG[status] || STATUS_CONFIG.unpaid;
    applyLastOrderPointsFlags();
    var refundApi = getAftersaleApi();
    if (refundApi && typeof refundApi.applyPointsExchangeDemoFlags === 'function') {
      refundApi.applyPointsExchangeDemoFlags();
    }
    applyPointsExchangeNameTags();

    document.getElementById('orderDetailShell') &&
      document.getElementById('orderDetailShell').setAttribute('data-order-status', status);

    if (status === 'shipping') {
      document.getElementById('orderDetailShell') &&
        document.getElementById('orderDetailShell').setAttribute(
          'data-cutoff-passed',
          isPlatformCutoffPassed() ? 'true' : 'false'
        );
    }

    var supplier = getParams().get('supplier');
    if (supplier) {
      var shopNameEl = document.getElementById('orderShopName');
      if (shopNameEl) shopNameEl.setAttribute('data-supplier-name', supplier);
    }

    if (isFromRestock()) {
      config = applyRestockMode(status, config);
      config = applyDeliveryMode(status, config);
      config = applyUserAppExpressLayout(status, config);
    } else {
      config = applyUserAppExpressLayout(status, config);
      applyRetailPickupStore(status);
      applyRetailExpressSupplierName(demoOrder);
    }

    config = applyClosedReason(config);
    config = applyShippingFooter(status, config);

    var titleEl = document.getElementById('orderStatusTitle');
    var subEl = document.getElementById('orderStatusSub');
    if (titleEl) titleEl.textContent = config.title;
    if (subEl) {
      if (config.sub) {
        subEl.textContent = config.sub;
        subEl.hidden = false;
      } else {
        subEl.textContent = '';
        subEl.hidden = true;
      }
    }

    var logisticsCard = document.getElementById('orderLogisticsCard');
    if (logisticsCard) logisticsCard.hidden = true;

    var storeDeliveryCard = document.getElementById('orderStoreDeliveryCard');
    if (storeDeliveryCard) {
      storeDeliveryCard.hidden = !config.showStoreDelivery;
      if (config.showStoreDelivery && !isFromRestock() && !isPickupFulfillment()) {
        var statusEl = document.getElementById('orderStoreDeliveryStatus');
        var textEl = document.getElementById('orderStoreDeliveryText');
        var timeEl = document.getElementById('orderStoreDeliveryTime');
        if (statusEl) statusEl.textContent = '订单配送中';
        if (textEl) textEl.textContent = '商品正在配送到门店，请耐心等待';
        if (timeEl) timeEl.textContent = '预计 2026-03-09 18:00 前到达门店';
      }
    }

    applyPendingLogisticsCard(status);
    renderReceiptLogisticsTrack(status);
    applyStoreExpressCard(status);

    var pointsCard = document.getElementById('orderPointsCard');
    if (pointsCard) pointsCard.hidden = !config.showPoints;

    applyRestockPriceLayout();
    if (isFromRestock()) applyRestockFreightRows(getStoredDemoOrder());
    var payTimeRow = document.getElementById('orderPayTimeRow');
    if (payTimeRow) {
      /* 进货详情不加付款时间；用户端待支付/已取消与支付方式一同隐藏 */
      payTimeRow.hidden = isFromRestock() || !config.showPayMethod;
    }
    var payMethodRow = document.getElementById('orderPayMethodRow');
    if (payMethodRow) payMethodRow.hidden = !config.showPayMethod;
    var payNoRow = document.getElementById('orderPayNoRow');
    if (payNoRow) payNoRow.hidden = !config.showPayMethod;

    hydrateItemAftersaleDaysAttrs();
    renderItemActions(canShowItemAftersale(status) ? config.itemActions : 'none');
    renderItemAftersaleBars();
    renderFooter(config.footer);
    applyInvoiceType();
    bindOrderPaySheet();

    var backEl = document.getElementById('orderDetailBack');
    if (backEl && !isFromRestock()) {
      var tab = mapStatusToTab(status);
      backEl.setAttribute('href', tab === 'all' ? 'orders.html' : 'orders.html?tab=' + encodeURIComponent(tab));
    }

    bindEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
