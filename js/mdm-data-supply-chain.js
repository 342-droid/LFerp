(function () {
  'use strict';

  var root = document.getElementById('sc-root');
  if (!root) return;

  var demo = window.MdmSupplyChainDemo;
  var AS_OF = demo.asOf;
  var moneyFmt = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });

  var storeDivisions = window.StoreBizStructure.lines();
  var divisionByStore = new Map(window.MdmDataBizData.stores.map(function (store) {
    return [store.id, store.line];
  }));
  var unassignedDivision = '未归属事业线';

  function defaultState() {
    return {
      tab: 'overview', period: '2026-11', dataMonth: '2026-11', dateMode: 'month', customRange: null,
      warehouse: '', supplier: '', division: '', deliverMode: '', sku: '',
      fulfillView: 'inbound', stockView: 'ops', feeView: 'month', drawerWide: false
    };
  }

  var state = defaultState();

  /* ========== 演示数据（对齐四个验收场景） ========== */

  // 场景1：同一采购商品 10 件分两批 — 及时 6、超时 4、及时率 60%
  var purchaseLines = [
    {
      id: 'PO-20261120-01',
      supplier: '鲜达食材',
      warehouse: '杭州仓',
      sku: 'A冷鲜牛腱',
      skuCode: 'SKU-A001',
      orderAt: '2026-11-20 09:00',
      deadline: '2026-11-22 09:00',
      qty: 10,
      cancelled: 0,
      batches: [
        {
          pkg: 'PKG-A1', waybill: 'YD11110001', qty: 6,
          pickupAt: '2026-11-21 18:30', status: '及时',
          track: '承运方已揽收 · 发生时间 2026-11-21 18:30'
        },
        {
          pkg: 'PKG-A2', waybill: 'YD11110002', qty: 4,
          pickupAt: '2026-11-22 14:20', status: '超时',
          track: '承运方已揽收 · 发生时间 2026-11-22 14:20（超截止 5h20m）'
        }
      ],
      received: 10,
      shortQty: 0,
      wrongQty: 0,
      pendingTrack: 0,
      confirmDiffAt: ''
    },
    {
      id: 'PO-20261118-08',
      supplier: '浙冷供应',
      warehouse: '杭州仓',
      sku: 'B冻虾仁',
      skuCode: 'SKU-B008',
      orderAt: '2026-11-18 10:00',
      deadline: '2026-11-20 10:00',
      qty: 20,
      cancelled: 0,
      batches: [],
      received: 0,
      shortQty: 0,
      wrongQty: 0,
      pendingTrack: 20,
      confirmDiffAt: ''
    },
    {
      id: 'PO-20261115-03',
      supplier: '鲜达食材',
      warehouse: '武汉仓',
      sku: '积分礼盒·坚果',
      skuCode: 'SKU-P201',
      orderAt: '2026-11-15 11:00',
      deadline: '2026-11-17 11:00',
      qty: 50,
      cancelled: 0,
      batches: [
        {
          pkg: 'PKG-P1', waybill: 'YD22220011', qty: 50,
          pickupAt: '2026-11-16 09:10', status: '及时',
          track: '承运方已揽收 · 发生时间 2026-11-16 09:10'
        }
      ],
      received: 48,
      shortQty: 2,
      wrongQty: 0,
      pendingTrack: 0,
      confirmDiffAt: '2026-11-19'
    }
  ];

  // 场景2：直播会员整单超时 + 少件错件
  var fulfillOrders = [
    {
      id: 'FF-LIVE-1101',
      shippedAt: '2026-11-29',
      type: 'platform',
      storeId: 'ST-SH-01',
      orderType: '直播会员',
      warehouse: '武汉仓',
      supplier: '',
      mode: '快递',
      createdAt: '2026-11-28 20:10',
      readyAt: '2026-11-28 20:15',
      deadline: '2026-11-29 08:00',
      status: '已发货',
      timely: false,
      pendingTrack: false,
      signed: true,
      signStatus: '已签收',
      packages: [
        {
          pkg: 'PKG-L1', waybill: 'YD33330001',
          pickupAt: '2026-11-29 07:50', timely: true,
          signedAt: '2026-11-30 11:20',
          items: [{ sku: 'A冷鲜牛排', qty: 1 }]
        },
        {
          pkg: 'PKG-L2', waybill: 'YD33330002',
          pickupAt: '2026-11-29 08:10', timely: false,
          signedAt: '2026-11-30 11:22',
          items: [{ sku: 'B配菜包', qty: 1 }]
        }
      ],
      short: [],
      wrong: [],
      affected: false
    },
    {
      id: 'FF-LIVE-1108',
      shippedAt: '2026-11-28',
      type: 'platform',
      storeId: 'ST-SH-01',
      orderType: '直播会员',
      warehouse: '武汉仓',
      supplier: '',
      mode: '快递',
      createdAt: '2026-11-27 19:40',
      readyAt: '2026-11-27 19:50',
      deadline: '2026-11-28 08:00',
      status: '已发货',
      timely: true,
      pendingTrack: false,
      signed: true,
      signStatus: '已签收',
      packages: [
        {
          pkg: 'PKG-L8', waybill: 'YD33330088',
          pickupAt: '2026-11-28 07:20', timely: true,
          signedAt: '2026-11-29 10:05',
          items: [{ sku: 'A冷鲜牛排', qty: 10 }]
        }
      ],
      short: [{ sku: 'A冷鲜牛排', qty: 2, confirmAt: '2026-11-30' }],
      wrong: [{ sku: 'B配菜包', qty: 2, confirmAt: '2026-11-30', expectSku: 'A冷鲜牛排' }],
      affected: true
    },
    {
      id: 'FF-DIR-2201',
      shippedAt: '2026-11-25',
      type: 'direct',
      storeId: 'ST-BJ-01',
      warehouse: '',
      supplier: '鲜达食材',
      mode: '送门店',
      createdAt: '2026-11-25 08:00',
      readyAt: '2026-11-25 08:30',
      deadline: '2026-11-27 08:30',
      status: '已发货',
      timely: true,
      pendingTrack: false,
      signed: false,
      signStatus: '在途',
      packages: [
        {
          pkg: 'PKG-D1', waybill: 'SF55001',
          pickupAt: '2026-11-25 16:00', timely: true,
          signedAt: '',
          items: [
            { sku: 'A冷鲜牛腱', qty: 5 },
            { sku: 'C时蔬包', qty: 8 }
          ]
        }
      ],
      short: [],
      wrong: [],
      affected: false
    },
    {
      id: 'FF-DIR-2209',
      shippedAt: '2026-11-26',
      type: 'direct',
      storeId: 'ST-BJ-02',
      warehouse: '',
      supplier: '浙冷供应',
      mode: '送门店',
      createdAt: '2026-11-26 09:00',
      readyAt: '2026-11-26 09:20',
      deadline: '2026-11-28 09:20',
      status: '已发货',
      timely: false,
      pendingTrack: true,
      signed: false,
      signStatus: '暂无签收记录',
      packages: [
        {
          pkg: 'PKG-D9', waybill: '',
          pickupAt: '', timely: false,
          signedAt: '',
          items: [{ sku: 'B冻虾仁', qty: 12 }]
        }
      ],
      short: [],
      wrong: [],
      affected: false
    },
    {
      id: 'FF-PLT-3302',
      shippedAt: '2026-11-29',
      type: 'platform',
      orderType: '积分商城',
      warehouse: '武汉仓',
      supplier: '',
      mode: '快递',
      createdAt: '2026-11-29 14:00',
      readyAt: '2026-11-29 14:10',
      deadline: '',
      status: '已发货',
      timely: null,
      pendingTrack: false,
      signed: false,
      signStatus: '部分签收',
      packages: [
        {
          pkg: 'PKG-P3A', waybill: 'YD4444001',
          pickupAt: '2026-11-29 16:00', timely: null,
          signedAt: '2026-12-01 09:10',
          items: [{ sku: '积分礼盒·坚果', qty: 1 }]
        },
        {
          pkg: 'PKG-P3B', waybill: 'YD4444002',
          pickupAt: '2026-11-29 16:05', timely: null,
          signedAt: '',
          items: [{ sku: '积分周边·保温袋', qty: 1 }]
        }
      ],
      short: [],
      wrong: [],
      affected: false
    }
  ];

  // 场景3：同 SKU 两批次 + 安全库存缺口 30
  var stockOps = [
    { wh: '杭州仓', owner: '冷丰自营', sku: 'A冷鲜牛腱', inboundAt: '2026-11-27', outboundAt: '2026-11-28', inbound: 860, planOut: 900, actualOut: 870, short: 30, billId: 'OUT-HZ-1128' },
    { wh: '武汉仓', owner: '积分商城', sku: '积分礼盒·坚果', inboundAt: '2026-11-29', outboundAt: '2026-11-30', inbound: 520, planOut: 500, actualOut: 500, short: 0, billId: 'OUT-WH-1130' },
    { wh: '杭州仓', owner: '冷丰自营', sku: 'B冻虾仁', inboundAt: '2026-11-28', outboundAt: '2026-11-29', inbound: 300, planOut: 280, actualOut: 260, short: 20, billId: 'OUT-HZ-1129' }
  ];

  var batches = [
    {
      wh: '杭州仓', owner: '冷丰自营', sku: 'A冷鲜牛腱', skuCode: 'SKU-A001',
      lot: 'LOT-A-1101', produce: '2026-09-01', shelfDays: 90,
      expire: '2026-11-30', remain: -2, qty: 40, grade: '已过期', predictLeft: 40
    },
    {
      wh: '杭州仓', owner: '冷丰自营', sku: 'A冷鲜牛腱', skuCode: 'SKU-A001',
      lot: 'LOT-A-1115', produce: '2026-10-01', shelfDays: 90,
      expire: '2026-12-30', remain: 28, qty: 70, grade: '临期', predictLeft: 12
    },
    {
      wh: '武汉仓', owner: '积分商城', sku: '积分礼盒·坚果', skuCode: 'SKU-P201',
      lot: 'LOT-P-1001', produce: '', shelfDays: 180,
      expire: '', remain: null, qty: 120, grade: '效期待核', predictLeft: null
    },
    {
      wh: '武汉仓', owner: '积分商城', sku: '积分周边·保温袋', skuCode: 'SKU-P088',
      lot: 'LOT-P-088', produce: '2026-08-01', shelfDays: 365,
      expire: '2027-08-01', remain: 242, qty: 80, grade: '', predictLeft: 55
    }
  ];

  var safety = [
    { wh: '杭州仓', owner: '冷丰自营', sku: 'A冷鲜牛腱', skuCode: 'SKU-A001', min: 100, available: 70, gap: 30, below: true },
    { wh: '杭州仓', owner: '冷丰自营', sku: 'B冻虾仁', skuCode: 'SKU-B008', min: 50, available: 80, gap: 0, below: false },
    { wh: '武汉仓', owner: '积分商城', sku: '积分礼盒·坚果', skuCode: 'SKU-P201', min: null, available: 120, gap: null, below: false },
    { wh: '武汉仓', owner: '积分商城', sku: '积分周边·保温袋', skuCode: 'SKU-P088', min: 0, available: 80, gap: 0, below: false }
  ];

  var feeModel = window.warehouseFeeData;
  var feeState;
  var wzReimburse;
  var feeDrawer;

  function readFees() {
    feeState = feeModel.readState();
    wzReimburse = feeState.wz.map(function (row) {
      return Object.assign({}, row, { wh: '温州仓', scope: '康美、集团内部', submittedAt: row.at });
    });
  }

  function feeWarehouses() {
    return Object.keys(feeModel.warehouses).filter(function (key) {
      return whMatch(feeModel.warehouses[key].name);
    });
  }

  function feeMonths() {
    return feeWarehouses().map(function (key) {
      return feeModel.monthData(feeState, state.period, key);
    });
  }

  function workbenchHref(view, wh, period, date) {
    var search = new URLSearchParams({ view: view, period: period || state.period });
    if (wh) search.set('wh', wh);
    if (date) search.set('date', date);
    return 'mdm_warehouse_fee.html?' + esc(search.toString());
  }

  function signedMoney(cents) {
    return cents != null && cents > 0 ? '+' + money(cents) : money(cents);
  }

  var settles = [
    {
      supplier: '鲜达食材',
      bills: [
        {
          id: 'ST-1001', orderNos: ['ORD-DEMO-1001', 'ORD-DEMO-1002', 'ORD-DEMO-1003'],
          issuedAt: '2026-11-24', status: '已结款', amount: 5600000, paid: 5600000,
          payAt: '2026-11-28 15:20', expectBank: '2026-12-01'
        },
        {
          id: 'ST-1008', orderNos: ['ORD-DEMO-1008'], issuedAt: '2026-11-15', status: '已结款', amount: 4200000, paid: 4200000,
          payAt: '2026-11-18 11:05', expectBank: '2026-11-19'
        },
        {
          id: 'ST-1015', orderNos: ['ORD-DEMO-1015', 'ORD-DEMO-1016'],
          issuedAt: '2026-11-27', status: '部分结款', amount: 6400000, paid: 3200000,
          payAt: '2026-11-30 17:40', expectBank: '2026-12-01', remain: 3200000
        },
        {
          id: 'ST-1020', orderNos: ['ORD-DEMO-1020', 'ORD-DEMO-1022', 'ORD-DEMO-1023'],
          issuedAt: '2026-11-28', amount: 2800000, paid: 0,
          payAt: '', expectBank: '',
          statusEvents: [{ at: '2026-11-29 10:15', status: '结款异常', reason: '收款账户异常' }]
        },
        {
          id: 'ST-1021', orderNos: ['ORD-DEMO-1021'], issuedAt: '2026-11-30', status: '待结款', amount: 2800000, paid: 0,
          payAt: '', expectBank: ''
        }
      ]
    },
    {
      supplier: '浙冷供应',
      bills: [
        {
          id: 'ST-2001', orderNos: ['ORD-DEMO-2001'], issuedAt: '2026-11-20', status: '已结款', amount: 2100000, paid: 2100000,
          payAt: '2026-11-22 14:00', expectBank: '2026-11-23'
        },
        {
          id: 'ST-2007', orderNos: ['ORD-DEMO-2007', 'ORD-DEMO-2008'], issuedAt: '2026-11-24', amount: 660000, paid: 660000,
          payAt: '2026-11-27 14:30', expectBank: '2026-11-30',
          statusEvents: [
            { at: '2026-11-25 11:10', status: '结款异常', reason: '付款通道返回失败' },
            { at: '2026-11-27 14:30', status: '已结款' }
          ]
        },
        {
          id: 'ST-2011', orderNos: ['ORD-DEMO-2011'], issuedAt: '2026-11-29', status: '待结款', amount: 900000, paid: 0,
          payAt: '', expectBank: ''
        }
      ]
    }
  ];

  purchaseLines = purchaseLines.concat(demo.purchases);
  fulfillOrders = fulfillOrders.concat(demo.fulfillment);
  stockOps = stockOps.concat(demo.operations);
  batches = batches.concat(demo.batches);
  safety = safety.concat(demo.safety);
  demo.settlements.forEach(function (sample) {
    var existing = settles.find(function (row) { return row.supplier === sample.supplier; });
    if (existing) existing.bills = existing.bills.concat(sample.bills);
    else settles.push(sample);
  });

  /* ========== 工具 ========== */

  var els = {
    toolbar: document.getElementById('sc-toolbar'),
    content: document.getElementById('sc-content'),
    notice: document.getElementById('sc-notice'),
    mask: document.getElementById('sc-mask'),
    drawer: document.getElementById('sc-drawer'),
    drawerTitle: document.getElementById('sc-drawer-title'),
    drawerBody: document.getElementById('sc-drawer-body')
  };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function money(cents) {
    if (cents === null || cents === undefined) return '—';
    return moneyFmt.format(cents / 100);
  }

  function num(n) {
    if (n === null || n === undefined) return '—';
    return Number(n).toLocaleString('zh-CN');
  }

  function pct(n, d) {
    if (d === 0 || d == null || n == null) return '—';
    return ((n / d) * 100).toFixed(1) + '%';
  }

  function status(text, kind) {
    return '<span class="sc-status sc-status--' + kind + '">' + esc(text) + '</span>';
  }

  function link(label, action, payload) {
    return '<button type="button" class="sc-link" data-sc-action="' + esc(action) + '" data-sc-payload="' +
      esc(JSON.stringify(payload || {})) + '">' + esc(label) + '</button>';
  }

  function notice(text) {
    els.notice.textContent = text || '';
    els.notice.hidden = !text;
  }

  function whMatch(name) {
    return !state.warehouse || state.warehouse === name;
  }

  function supplierMatch(name) {
    return !state.supplier || state.supplier === name;
  }

  function skuMatch(name, code) {
    if (!state.sku) return true;
    var q = state.sku.trim();
    return String(name).indexOf(q) >= 0 || String(code || '').indexOf(q) >= 0;
  }

  function storeDivision(order) {
    return divisionByStore.get(order.storeId) || unassignedDivision;
  }

  function modeMatch(mode) {
    return !state.deliverMode || state.deliverMode === mode;
  }

  function option(value, label, selected) {
    return '<option value="' + esc(value) + '"' + (value === selected ? ' selected' : '') + '>' + esc(label) + '</option>';
  }

  function table(headers, rows, emptyText) {
    var head = headers.map(function (h) {
      return '<th' + (h.num ? ' class="sc-num"' : '') + '>' + esc(h.label || h) + '</th>';
    }).join('');
    var body = rows.join('') || '<tr><td colspan="' + headers.length + '" style="text-align:center;color:#909399;padding:28px;">' +
      esc(emptyText || '暂无数据') + '</td></tr>';
    return '<div class="sc-table-wrap"><table class="ldb-table"><thead><tr>' + head +
      '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function tr(cells) {
    return '<tr>' + cells.map(function (c) {
      if (Array.isArray(c)) return '<td class="' + c[1] + '">' + c[0] + '</td>';
      return '<td>' + c + '</td>';
    }).join('') + '</tr>';
  }

  function card(title, body, extra) {
    return '<section class="ldb-card sc-section"><div class="ldb-card__head"><h3 class="ldb-card__title">' +
      esc(title) + '</h3>' + (extra || '') + '</div>' + body + '</section>';
  }

  function kpi(opts) {
    var cls = 'ldb-kpi sc-kpi' + (opts.clickable ? ' is-clickable' : '') + (opts.alert ? ' is-alert' : '');
    var tag = opts.tag ? '<span class="sc-kpi__tag">' + esc(opts.tag) + '</span>' : '';
    var actionAttr = opts.action
      ? ' data-sc-action="' + esc(opts.action) + '" data-sc-payload="' + esc(JSON.stringify(opts.payload || {})) + '"'
      : '';
    return '<article class="' + cls + '"' + actionAttr + '>' +
      '<p class="ldb-kpi__label">' + esc(opts.label) + tag + '</p>' +
      '<p class="ldb-kpi__value">' + opts.value + '</p>' +
      (opts.hint ? '<p class="ldb-kpi__hint">' + opts.hint + '</p>' : '') +
      (opts.delta ? '<p class="ldb-kpi__delta">' + opts.delta + '</p>' : '') +
      '</article>';
  }

  /* ========== 口径计算 ========== */

  function dayOf(value) {
    return (value || '').slice(0, 10);
  }

  function shiftDay(day, offset) {
    var date = new Date(day + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function monthRange(month) {
    var from = month + '-01';
    var following = new Date(from + 'T00:00:00Z');
    following.setUTCMonth(following.getUTCMonth() + 1);
    return { from: from, to: shiftDay(dayOf(following.toISOString()), -1) };
  }

  function reportRange() {
    var range = (state.dateMode === 'custom' && state.customRange) || monthRange(state.dataMonth);
    return { from: range.from, to: range.to > AS_OF ? AS_OF : range.to };
  }

  function inDateRange(value, range) {
    var day = dayOf(value);
    return Boolean(day && day >= range.from && day <= range.to);
  }

  function differencesInRange(rows, range) {
    return rows.filter(function (row) { return inDateRange(row.confirmAt, range); });
  }

  function dailyFeeRows() {
    var range = reportRange();
    var months = new Set(feeModel.estimates.concat(feeState.entries).map(function (row) {
      return row.date.slice(0, 7);
    }));
    Object.keys(feeState.bills).forEach(function (key) { months.add(key.slice(0, 7)); });
    var keys = feeWarehouses();
    return Array.from(months).filter(function (month) {
      return month >= range.from.slice(0, 7) && month <= range.to.slice(0, 7);
    }).flatMap(function (month) {
      return keys.flatMap(function (key) { return feeModel.dailyData(feeState, month, key); });
    }).filter(function (row) {
      return inDateRange(row.date, range);
    }).sort(function (left, right) { return right.date.localeCompare(left.date); });
  }

  function inboundStats(rows, range) {
    range = range || reportRange();
    var valid = 0, timely = 0, late = 0, pending = 0, shortQty = 0, wrongQty = 0;
    rows.forEach(function (r) {
      if (inDateRange(r.confirmDiffAt, range)) {
        shortQty += r.shortQty;
        wrongQty += r.wrongQty;
      }
      if (!inDateRange(r.deadline, range)) return;
      valid += r.qty - r.cancelled;
      pending += r.pendingTrack;
      r.batches.forEach(function (b) {
        if (b.status === '及时') timely += b.qty;
        else if (b.status === '超时') late += b.qty;
      });
    });
    return { valid: valid, timely: timely, late: late, pending: pending, shortQty: shortQty, wrongQty: wrongQty, rate: pct(timely, valid) };
  }

  function filteredPurchases(range) {
    range = range || reportRange();
    return purchaseLines.filter(function (r) {
      return whMatch(r.warehouse) && supplierMatch(r.supplier) && skuMatch(r.sku, r.skuCode) &&
        (inDateRange(r.deadline, range) || inDateRange(r.confirmDiffAt, range));
    });
  }

  function filteredFulfill(type) {
    var range = reportRange();
    return fulfillOrders.filter(function (o) {
      if (type && o.type !== type) return false;
      if (o.warehouse && !whMatch(o.warehouse)) return false;
      if (o.supplier && !supplierMatch(o.supplier)) return false;
      if (state.tab === 'fulfill' && state.division && state.division !== storeDivision(o)) return false;
      if (!modeMatch(o.mode)) return false;
      return inDateRange(o.deadline, range) || inDateRange(o.shippedAt, range) ||
        o.short.concat(o.wrong).some(function (row) { return inDateRange(row.confirmAt, range); });
    });
  }

  function fulfillStats(rows) {
    var range = reportRange();
    var due = rows.filter(function (o) { return o.timely !== null && inDateRange(o.deadline, range); });
    var timely = due.filter(function (o) { return o.timely === true; }).length;
    var pending = due.filter(function (o) { return o.pendingTrack; }).length;
    var shipped = rows.filter(function (o) { return o.status === '已发货' && inDateRange(o.shippedAt, range); });
    var signed = shipped.filter(function (o) { return o.signed; }).length;
    var shortQty = 0, wrongQty = 0, affected = 0;
    rows.forEach(function (o) {
      var shorts = differencesInRange(o.short, range);
      var wrongs = differencesInRange(o.wrong, range);
      shorts.forEach(function (s) { shortQty += s.qty; });
      wrongs.forEach(function (w) { wrongQty += w.qty; });
      if (shorts.length || wrongs.length) affected += 1;
    });
    var signBuckets = { '在途': 0, '部分签收': 0, '拒收': 0, '退回': 0, '暂无签收记录': 0, '已签收': 0 };
    shipped.forEach(function (o) {
      signBuckets[o.signStatus] = (signBuckets[o.signStatus] || 0) + 1;
    });
    return {
      due: due.length,
      timely: timely,
      pending: pending,
      rate: pct(timely, due.length),
      shipped: shipped.length,
      signed: signed,
      signRate: pct(signed, shipped.length),
      shortQty: shortQty,
      wrongQty: wrongQty,
      affected: affected,
      signBuckets: signBuckets
    };
  }

  /* ========== 渲染：工具栏 ========== */

  function periodControls() {
    if (state.tab === 'fee' && (state.feeView === 'month' || state.warehouse === '温州仓')) {
      return '<div class="ldb-field"><label for="sc-fee-period">账期</label>' +
        '<input id="sc-fee-period" class="ldb-input" type="month" data-sc-filter="period" value="' + esc(state.period) + '"></div>';
    }
    if (state.tab === 'stock' && state.stockView !== 'ops') {
      return '<div class="ldb-field"><span>库存快照</span><strong>' + AS_OF + '</strong></div>';
    }
    var range = reportRange();
    return '<div class="ldb-field"><label for="sc-date-mode">统计时间</label>' +
      '<select id="sc-date-mode" class="ldb-select" data-sc-filter="dateMode">' +
      option('month', '按月', state.dateMode) + option('custom', '自定义日期', state.dateMode) + '</select></div>' +
      (state.dateMode === 'month'
        ? '<div class="ldb-field"><label for="sc-data-month">统计月份</label>' +
          '<input id="sc-data-month" class="ldb-input" type="month" data-sc-filter="dataMonth" max="' +
          AS_OF.slice(0, 7) + '" value="' + esc(state.dataMonth) + '"></div>'
        : '<div class="ldb-custom is-open">' +
          '<input class="ldb-input" id="sc-from" aria-label="开始日期" type="date" max="' + AS_OF + '" value="' + esc(range.from) + '">' +
          '<span>至</span><input class="ldb-input" id="sc-to" aria-label="结束日期" type="date" max="' + AS_OF + '" value="' +
          esc(range.to) + '"><button class="btn btn-primary" type="button" data-sc-action="apply-range">应用</button></div>');
  }

  function renderToolbar() {
    els.toolbar.className = 'ldb-toolbar is-' + state.tab;
    els.toolbar.innerHTML =
      periodControls() +
      '<div class="ldb-field"><label>仓库</label>' +
      '<select class="ldb-select" data-sc-filter="warehouse">' +
      option('', '全部仓库', state.warehouse) +
      option('杭州仓', '杭州仓', state.warehouse) +
      option('武汉仓', '武汉仓', state.warehouse) +
      option('温州仓', '温州仓', state.warehouse) +
      '</select></div>' +
      '<div class="ldb-field sc-field-extra sc-field-fulfill sc-field-settle"><label>供应商</label>' +
      '<select class="ldb-select" data-sc-filter="supplier">' +
      option('', '全部供应商', state.supplier) +
      settles.map(function (row) {
        return option(row.supplier, row.supplier, state.supplier);
      }).join('') +
      '</select></div>' +
      (state.tab === 'fulfill' && state.fulfillView !== 'inbound'
        ? '<div class="ldb-field"><label for="sc-division">事业线</label>' +
          '<select id="sc-division" class="ldb-select" data-sc-filter="division">' +
          option('', '全部事业线', state.division) +
          storeDivisions.concat(unassignedDivision).map(function (division) {
            return option(division, division, state.division);
          }).join('') +
          '</select></div>'
        : '') +
      '<div class="ldb-field sc-field-extra sc-field-fulfill"><label>配送方式</label>' +
      '<select class="ldb-select" data-sc-filter="deliverMode">' +
      option('', '全部方式', state.deliverMode) +
      option('快递', '快递', state.deliverMode) +
      option('送门店', '送门店', state.deliverMode) +
      '</select></div>' +
      '<div class="ldb-field sc-field-extra sc-field-fulfill sc-field-stock"><label>SKU</label>' +
      '<input class="ldb-input" data-sc-filter="sku" value="' + esc(state.sku) + '" placeholder="名称或编码"></div>' +
      (state.warehouse === '温州仓'
        ? '<div class="ldb-field sc-field-extra sc-field-fee"><label>费用视图</label><span class="sc-muted">月度报销（现有流程）</span></div>'
        : '<div class="ldb-field sc-field-extra sc-field-fee"><label>费用视图</label>' +
          '<div class="ldb-chips">' +
          '<button type="button" class="ldb-chip' + (state.feeView === 'daily' ? ' is-active' : '') + '" data-sc-action="fee-view" data-sc-payload=\'{"view":"daily"}\'>每日费用</button>' +
          '<button type="button" class="ldb-chip' + (state.feeView === 'month' ? ' is-active' : '') + '" data-sc-action="fee-view" data-sc-payload=\'{"view":"month"}\'>月账单</button>' +
          '</div></div>') +
      '<div class="ldb-meta">数据截至 ' + AS_OF + ' · 演示数据</div>';
  }

  /* ========== 总览 ========== */

  function renderOverview() {
    var inbound = inboundStats(filteredPurchases());
    var plat = fulfillStats(filteredFulfill('platform'));
    var direct = fulfillStats(filteredFulfill('direct'));
    var below = safety.filter(function (s) { return whMatch(s.wh) && s.below; }).length;
    var expireRisk = batches.filter(function (b) {
      return whMatch(b.wh) && ['临期', '已过期', '效期待核'].includes(b.grade);
    }).length;
    var bills = feeMonths();
    var wzRows = wzReimburse.filter(function (r) {
      return r.period === state.period && whMatch(r.wh);
    });
    var wzPendingRows = wzReimburse.filter(function (r) {
      return whMatch(r.wh) && (r.status === '待提交' || r.status === '待确认');
    });
    var feeForecast = feeModel.sumCents(bills.map(function (row) { return { amount: row.forecast }; }));
    var feeActual = feeModel.sumCents(bills.map(function (row) { return { amount: row.actual }; }));
    var feeGap = feeModel.sumCents(bills.map(function (row) { return { amount: row.gap }; }));
    var feePending = dailyFeeRows().reduce(function (total, row) { return total + (row.closed ? 0 : row.pending); }, 0);
    var wzAmountParts = wzRows.map(function (r) { return r.amount; }).filter(function (v) { return v != null; });
    var wzAmount = wzAmountParts.length ? wzAmountParts.reduce(function (s, v) { return s + v; }, 0) : null;
    var wzStatus = wzRows.length ? wzRows[0].status : '';
    var settledSuppliers = settlementRows().filter(function (s) { return s.settled.count > 0; }).length;
    var onlyWz = state.warehouse === '温州仓';
    var feeKpiValue = onlyWz
      ? (wzStatus === '待提交' ? '待提交' : money(wzAmount))
      : money(feeActual);
    var feeKpiHint = onlyWz
      ? ('ERP 月度报销 · ' + (wzStatus || '暂无记录') + ' · 企微仅待办通知')
      : ('杭／汉预估 ' + money(feeForecast) + ' · 可比差额 ' + signedMoney(feeGap) +
        (wzAmount != null ? ' · 温州已登记 ' + money(wzAmount) : (wzPendingRows.length ? ' · 温州待提交' : '')));

    var kpis =
      '<div class="sc-kpi-grid">' +
      kpi({
        label: '供应商入仓及时率', tag: '按件', value: inbound.rate,
        hint: '及时 ' + inbound.timely + ' / 有效 ' + inbound.valid + ' · 待核 ' + inbound.pending,
        alert: inbound.pending > 0, clickable: true, action: 'goto',
        payload: { tab: 'fulfill', fulfillView: 'inbound', focus: 'pending-track' }
      }) +
      kpi({
        label: '平台仓配送及时率', tag: '按履约单', value: plat.rate,
        hint: '及时 ' + plat.timely + ' / 已到截止 ' + plat.due + ' · 待核 ' + plat.pending,
        alert: plat.pending > 0, clickable: true, action: 'goto',
        payload: { tab: 'fulfill', fulfillView: 'platform' }
      }) +
      kpi({
        label: '平台仓签收率', tag: '按履约单', value: plat.signRate,
        hint: '已签收 ' + plat.signed + ' / 已发货 ' + plat.shipped,
        clickable: true, action: 'goto',
        payload: { tab: 'fulfill', fulfillView: 'platform' }
      }) +
      kpi({
        label: '已确认少件 / 错件', value: num(plat.shortQty + direct.shortQty) + ' / ' + num(plat.wrongQty + direct.wrongQty),
        hint: '受影响履约单 ' + (plat.affected + direct.affected) + ' · 单位：件',
        clickable: true, action: 'open-diff-list', payload: {}
      }) +
      '</div><div class="sc-kpi-grid" style="margin-top:12px">' +
      kpi({
        label: '效期风险库存批次数', value: num(expireRisk),
        hint: '截至 ' + AS_OF + ' 的库存快照', alert: expireRisk > 0, clickable: true,
        action: 'goto', payload: { tab: 'stock', stockView: 'expire' }
      }) +
      kpi({
        label: '低于安全线商品数', value: num(below),
        hint: '截至 ' + AS_OF + ' 的库存快照', alert: below > 0, clickable: true,
        action: 'goto', payload: { tab: 'stock', stockView: 'safety', focus: 'below' }
      }) +
      kpi({
        label: onlyWz ? '温州仓月度报销' : '仓配费用 · 确认实际',
        value: feeKpiValue,
        hint: state.period + ' 账期 · ' + feeKpiHint,
        clickable: true,
        action: 'goto',
        payload: onlyWz
          ? { tab: 'fee', warehouse: '温州仓' }
          : { tab: 'fee', feeView: 'month' }
      }) +
      kpi({
        label: '已结算供应商', value: num(settledSuppliers) + ' 家',
        hint: '点击查看结款状态及异常', clickable: true,
        action: 'goto', payload: { tab: 'settle' }
      }) +
      '</div>';

    var todos = [];
    if (inbound.pending) {
      todos.push('<li><span>暂无有效轨迹（入仓） <strong>' + inbound.pending + ' 件</strong></span>' +
        link('打开明细', 'goto', { tab: 'fulfill', fulfillView: 'inbound', focus: 'pending-track' }) + '</li>');
    }
    if (plat.pending || direct.pending) {
      todos.push('<li><span>履约待核轨迹 <strong>' + (plat.pending + direct.pending) + ' 单</strong></span>' +
        link('打开明细', 'goto', { tab: 'fulfill', fulfillView: 'direct' }) + '</li>');
    }
    if (below) {
      todos.push('<li><span>低于安全线 <strong>' + below + ' 个商品</strong></span>' +
        link('打开明细', 'goto', { tab: 'stock', stockView: 'safety', focus: 'below' }) + '</li>');
    }
    if (feePending) {
      todos.push('<li><span>费用待核 <strong>' + feePending + ' 笔</strong></span>' +
        link('打开明细', 'goto', { tab: 'fee', feeView: 'daily', focus: 'pending-fee' }) + '</li>');
    }
    if (wzPendingRows.length) {
      todos.push('<li><span>温州仓报销待处理 <strong>' + wzPendingRows.length + ' 笔</strong></span>' +
        link('模拟企微待办 → 去 ERP', 'open-wz-erp', { period: wzPendingRows[0].period }) + '</li>');
    }

    var range = reportRange();
    var firstTrendDay = shiftDay(range.to, -6);
    if (firstTrendDay < range.from) firstTrendDay = range.from;
    var trendValues = [];
    for (var day = firstTrendDay; day <= range.to; day = shiftDay(day, 1)) {
      var dayRange = { from: day, to: day };
      trendValues.push({ date: day, timely: inboundStats(filteredPurchases(dayRange), dayRange).timely });
    }
    var max = Math.max(1, ...trendValues.map(function (row) { return row.timely; }));
    var trend = card('区间末 ' + trendValues.length + ' 日入仓及时件数',
      '<div class="sc-spark">' + trendValues.map(function (row) {
        var height = Math.max(2, Math.round(row.timely / max * 56));
        return '<span style="height:' + height + 'px" title="' + esc(row.date + '：' + row.timely + ' 件') + '"></span>';
      }).join('') + '</div><p class="sc-hint">' + esc(firstTrendDay + ' 至 ' + range.to) + '，按发货截止日</p>');

    var feeOverviewRows = [];
    if (!state.warehouse || state.warehouse === '杭州仓' || state.warehouse === '武汉仓') {
      feeOverviewRows = feeOverviewRows.concat(bills.map(function (b) {
        var warehouse = feeModel.warehouses[b.wh];
        return '<div class="sc-fee-overview-row">' +
          '<div><strong>' + esc(warehouse.name) + '</strong><span class="sc-sub">' + esc(warehouse.scope) + ' · ' +
          status(b.status, b.bill ? 'ok' : 'warn') + '</span></div>' +
          '<div class="sc-num">预估 ' + money(b.forecast) +
          '<span class="sc-sub">日登记 ' + money(b.dailyActual) + ' · 确认实际 ' + money(b.actual) +
          ' · 可比差额 ' + signedMoney(b.gap) + '</span></div>' +
          link('月度明细', 'goto', { tab: 'fee', feeView: 'month', warehouse: warehouse.name }) +
          '</div>';
      }));
    }
    if (!state.warehouse || state.warehouse === '温州仓') {
      var wzShow = state.warehouse === '温州仓'
        ? wzReimburse.filter(function (r) { return whMatch(r.wh); }).slice(0, 3)
        : wzRows.concat(wzPendingRows.filter(function (r) { return r.period !== state.period; })).slice(0, 2);
      if (!wzShow.length && state.period) {
        wzShow = wzRows;
      }
      // 总览默认带上当前账期记录；若当前账期无单则展示最近待办
      if (!state.warehouse) {
        wzShow = wzReimburse.filter(function (r) {
          return r.period === state.period || r.status === '待提交';
        });
      }
      if (wzShow.length) {
        feeOverviewRows = feeOverviewRows.concat(wzShow.map(function (r) {
          var stKind = r.status === '已报销' ? 'ok' : (r.status === '已提交' ? 'ok' : 'warn');
          return '<div class="sc-fee-overview-row">' +
            '<div><strong>温州仓</strong><span class="sc-sub">' + esc(r.period) + ' · ' + esc(r.scope) + ' · ERP 报销 · ' +
            status(r.status, stKind) + '</span></div>' +
            '<div class="sc-num">' + (r.amount == null ? '—' : money(r.amount)) +
            '<span class="sc-sub">' + esc(r.ref || '尚未生成单号') +
            (r.notifiedAt ? ' · 企微已通知 ' + esc(r.notifyTo || '') : '') + '</span></div>' +
            (r.status === '待提交'
              ? link('去 ERP 处理', 'open-wz-erp', { period: r.period })
              : link('查看单据', 'open-wz', { period: r.period })) +
            '</div>';
        }));
      } else if (state.warehouse === '温州仓') {
        feeOverviewRows.push('<p class="sc-hint">本账期暂无温州仓报销记录</p>');
      }
    }

    els.content.innerHTML = kpis +
      card('待办异常', todos.length
        ? '<ul class="sc-todo-list">' + todos.join('') + '</ul>'
        : '<p class="sc-hint">当前筛选范围内暂无待办项。</p>') +
      '<div class="ldb-grid-2">' + trend +
      card('仓配费用速览（' + state.period + ' 账期）',
        (feeOverviewRows.join('') || '<p class="sc-hint">本账期暂无费用</p>') +
        '<p class="sc-hint">杭州／武汉：预估、实际、差额。温州：ERP 月度报销结果只读；企微只发待办，引导回 ERP 处理。</p>') +
      '</div>';
  }

  /* ========== 入仓与配送 ========== */

  function renderFulfill() {
    var sub =
      '<div class="sc-subtabs" role="tablist">' +
      '<button type="button" class="' + (state.fulfillView === 'inbound' ? 'is-active' : '') + '" data-sc-action="fulfill-view" data-sc-payload=\'{"view":"inbound"}\'>供应商发货入仓</button>' +
      '<button type="button" class="' + (state.fulfillView === 'direct' ? 'is-active' : '') + '" data-sc-action="fulfill-view" data-sc-payload=\'{"view":"direct"}\'>供应商直配</button>' +
      '<button type="button" class="' + (state.fulfillView === 'platform' ? 'is-active' : '') + '" data-sc-action="fulfill-view" data-sc-payload=\'{"view":"platform"}\'>平台仓配送</button>' +
      '</div>';

    if (state.fulfillView === 'inbound') {
      var rows = filteredPurchases();
      var st = inboundStats(rows);
      var kpis = '<div class="sc-kpi-grid sc-kpi-grid--5">' +
        kpi({ label: '有效采购件数', tag: '按件', value: num(st.valid) }) +
        kpi({ label: '及时件数', value: num(st.timely) }) +
        kpi({ label: '超时件数', value: num(st.late), alert: st.late > 0 }) +
        kpi({ label: '待核件数', value: num(st.pending), alert: st.pending > 0, clickable: true, action: 'goto', payload: { tab: 'fulfill', fulfillView: 'inbound', focus: 'pending-track' } }) +
        kpi({ label: '及时率', value: st.rate, hint: '少件 ' + st.shortQty + ' · 错件 ' + st.wrongQty }) +
        '</div>';
      var range = reportRange();
      var list = rows.map(function (r) {
        var due = inDateRange(r.deadline, range);
        var confirmed = inDateRange(r.confirmDiffAt, range);
        var timely = r.batches.filter(function (b) { return b.status === '及时'; }).reduce(function (s, b) { return s + b.qty; }, 0);
        var late = r.batches.filter(function (b) { return b.status === '超时'; }).reduce(function (s, b) { return s + b.qty; }, 0);
        var valid = r.qty - r.cancelled;
        return tr([
          esc(r.id), esc(r.supplier), esc(r.warehouse),
          esc(r.sku) + '<span class="sc-sub">' + esc(r.skuCode) + '</span>',
          [num(due ? valid : null), 'sc-num'], [num(due ? timely : null), 'sc-num'], [num(due ? late : null), 'sc-num'],
          [num(due ? r.pendingTrack : null), 'sc-num'], [pct(timely, due ? valid : null), 'sc-num'],
          [num(confirmed ? r.shortQty : null), 'sc-num'], [num(confirmed ? r.wrongQty : null), 'sc-num'],
          link('采购单详情', 'open-po', { id: r.id })
        ]);
      });
      els.content.innerHTML = sub + kpis +
        '<p class="sc-meta-bar">按采购单商品行统计。下单起 48 小时内（含正好 48 小时）的首条有效接货轨迹计及时。分批按每包件数计，待核保留在分母。及时率按发货截止日，少错件按确认日。</p>' +
        card('采购商品行', table(
          ['采购单', '供应商', '收货仓', 'SKU', { label: '有效件数', num: 1 }, { label: '及时', num: 1 }, { label: '超时', num: 1 }, { label: '待核', num: 1 }, { label: '及时率', num: 1 }, { label: '少件', num: 1 }, { label: '错件', num: 1 }, '操作'],
          list
        ));
      return;
    }

    var type = state.fulfillView === 'direct' ? 'direct' : 'platform';
    var rows = filteredFulfill(type);
    var st = fulfillStats(rows);
    var title = type === 'direct' ? '供应商直配' : '平台仓配送';
    var rule = type === 'direct'
      ? '从进入待发货起考核 48 小时；应发商品发齐且全部包裹按时交出才算整单及时。'
      : '直播会员订单以次日 8 点前实际交给物流为准。发货时限按订单类型判断。';

    var buckets = Object.keys(st.signBuckets).filter(function (k) { return st.signBuckets[k] > 0; })
      .map(function (k) { return k + ' ' + st.signBuckets[k]; }).join(' · ') || '—';

    var kpis = '<div class="sc-kpi-grid">' +
      kpi({ label: '及时率', tag: '按履约单', value: st.rate, hint: '及时 ' + st.timely + ' / 已到截止 ' + st.due }) +
      kpi({ label: '待核履约单', value: num(st.pending), alert: st.pending > 0 }) +
      kpi({ label: '签收率', tag: '按履约单', value: st.signRate, hint: '已签收 ' + st.signed + ' / 已发货 ' + st.shipped }) +
      kpi({ label: '少件 / 错件 / 受影响单', value: num(st.shortQty) + ' / ' + num(st.wrongQty) + ' / ' + num(st.affected), clickable: true, action: 'open-diff-list', payload: { type: type } }) +
      '</div>';

    var range = reportRange();
    var list = rows.map(function (o) {
      var timelyText = o.timely === null ? '不考核' : (o.pendingTrack ? '待核' : (o.timely ? '及时' : '超时'));
      var timelyKind = o.timely === null ? 'muted' : (o.pendingTrack ? 'warn' : (o.timely ? 'ok' : 'bad'));
      return tr([
        esc(o.id), esc(storeDivision(o)), esc(o.warehouse || o.supplier || '—'), esc(o.mode),
        esc(o.deadline || '—'), status(timelyText, timelyKind), status(o.signStatus, o.signed ? 'ok' : 'warn'),
        [num(differencesInRange(o.short, range).reduce(function (s, x) { return s + x.qty; }, 0)), 'sc-num'],
        [num(differencesInRange(o.wrong, range).reduce(function (s, x) { return s + x.qty; }, 0)), 'sc-num'],
        link('履约详情', 'open-ff', { id: o.id })
      ]);
    });

    els.content.innerHTML = sub + kpis +
      '<p class="sc-meta-bar">' + esc(rule) + ' 事业线取订单关联门店的档案字段。及时率按发货截止日，签收率按已发货日，少错件按确认日。签收分布：' + esc(buckets) + '</p>' +
      card(title + '履约单', table(
        ['履约单', '事业线', type === 'direct' ? '供应商' : '发货仓', '配送方式', '发货截止', '及时性', '签收', { label: '少件', num: 1 }, { label: '错件', num: 1 }, '操作'],
        list
      ));
  }

  /* ========== 库存 ========== */

  function renderStock() {
    var sub =
      '<div class="sc-subtabs">' +
      '<button type="button" class="' + (state.stockView === 'ops' ? 'is-active' : '') + '" data-sc-action="stock-view" data-sc-payload=\'{"view":"ops"}\'>仓内实绩</button>' +
      '<button type="button" class="' + (state.stockView === 'expire' ? 'is-active' : '') + '" data-sc-action="stock-view" data-sc-payload=\'{"view":"expire"}\'>效期批次</button>' +
      '<button type="button" class="' + (state.stockView === 'safety' ? 'is-active' : '') + '" data-sc-action="stock-view" data-sc-payload=\'{"view":"safety"}\'>安全库存</button>' +
      '</div>';

    if (state.stockView === 'ops') {
      var range = reportRange();
      var rows = stockOps.filter(function (r) {
        return whMatch(r.wh) && skuMatch(r.sku, r.skuCode) &&
          (inDateRange(r.inboundAt, range) || inDateRange(r.outboundAt, range));
      });
      var list = rows.map(function (r) {
        var inbound = inDateRange(r.inboundAt, range);
        var outbound = inDateRange(r.outboundAt, range);
        return tr([
          esc(r.wh), esc(r.owner), esc(r.sku),
          [inbound ? num(r.inbound) + '<span class="sc-sub">' + esc(r.inboundAt) + '</span>' : '—', 'sc-num'],
          [outbound ? num(r.planOut) + '<span class="sc-sub">' + esc(r.outboundAt) + '</span>' : '—', 'sc-num'],
          [num(outbound ? r.actualOut : null), 'sc-num'], [num(outbound ? r.short : null), 'sc-num'],
          outbound ? link('下钻出库单', 'open-stock-bill', { id: r.billId }) : '—'
        ]);
      });
      els.content.innerHTML = sub + card('仓内实绩（只读）', table(
        ['仓库', '货主', 'SKU', { label: '实收入库', num: 1 }, { label: '计划出库', num: 1 }, { label: '实发量', num: 1 }, { label: '短发量', num: 1 }, '操作'],
        list
      ) + '<p class="sc-hint">实收入库按收货日，计划与实发配对到出库日。短发量按商品行取计划量减实发量的正差。</p>');
      return;
    }

    if (state.stockView === 'expire') {
      var rows = batches.filter(function (b) { return whMatch(b.wh) && skuMatch(b.sku, b.skuCode); })
        .slice().sort(function (a, b) {
          if (a.remain == null && b.remain == null) return 0;
          if (a.remain == null) return 1;
          if (b.remain == null) return -1;
          return a.remain - b.remain;
        });
      var list = rows.map(function (b) {
        var grade = b.grade === '效期待核'
          ? status('效期待核', 'warn')
          : (b.grade ? status(b.grade, b.grade === '已过期' ? 'bad' : 'warn') : '—');
        return tr([
          esc(b.wh), esc(b.owner), esc(b.sku) + '<span class="sc-sub">' + esc(b.skuCode) + '</span>',
          esc(b.lot), esc(b.produce || '—'), [b.shelfDays != null ? num(b.shelfDays) : '—', 'sc-num'],
          esc(b.expire || '—'), [b.remain == null ? '—' : num(b.remain), 'sc-num'],
          [num(b.qty), 'sc-num'], grade,
          [b.predictLeft == null ? '—' : num(b.predictLeft), 'sc-num']
        ]);
      });
      els.content.innerHTML = sub +
        '<p class="sc-meta-bar">到期日＝生产日期＋保质期天数；缺分级依据时按剩余天数排序。预计到期剩余量按近 30 天销售出库试算。</p>' +
        card('效期批次', table(
          ['仓库', '货主', 'SKU', '批次', '生产日期', { label: '保质期(天)', num: 1 }, '到期日', { label: '剩余天数', num: 1 }, { label: '库存量', num: 1 }, '等级', { label: '预计到期剩余', num: 1 }],
          list
        ));
      return;
    }

    var rows = safety.filter(function (s) { return whMatch(s.wh) && skuMatch(s.sku, s.skuCode); });
    var list = rows.map(function (s) {
      var minText = s.min === null ? status('未配置', 'muted') : num(s.min);
      return tr([
        esc(s.wh), esc(s.owner), esc(s.sku) + '<span class="sc-sub">' + esc(s.skuCode) + '</span>',
        [minText, 'sc-num'], [num(s.available), 'sc-num'],
        s.min === null ? status('—', 'muted') : status(s.below ? '低于安全线' : '正常', s.below ? 'bad' : 'ok'),
        [s.gap == null ? '—' : num(s.gap), 'sc-num']
      ]);
    });
    els.content.innerHTML = sub +
      '<p class="sc-meta-bar">下限量留空显示「未配置」；配置为 0 时按 0 比较。缺口＝下限量−可用库存。</p>' +
      card('安全库存', table(
        ['仓库', '货主', 'SKU', { label: '下限量', num: 1 }, { label: '可用库存', num: 1 }, '是否低于安全线', { label: '缺口', num: 1 }],
        list
      ));
  }

  /* ========== 仓配费用 ========== */

  function renderWzFee() {
    var rows = wzReimburse.filter(function (r) {
      return whMatch(r.wh);
    });
    var current = rows.filter(function (r) { return r.period === state.period; });
    var pending = current.filter(function (r) { return r.status === '待提交' || r.status === '待确认'; });
    var registered = current.filter(function (r) { return r.amount != null; });
    var amount = registered.reduce(function (s, r) { return s + r.amount; }, 0);
    var kpis = '<div class="sc-kpi-grid sc-kpi-grid--3">' +
      kpi({
        label: '本月报销金额',
        value: registered.length ? money(amount) : '—',
        hint: registered.length ? '来自 ERP 登记' : '尚未在 ERP 登记'
      }) +
      kpi({
        label: 'ERP 处理状态',
        value: current.length ? current[0].status : '—',
        hint: current.length && current[0].ref
          ? (current[0].ref + ' · ' + current[0].submittedAt)
          : (pending.length ? '企微已通知，待回 ERP 处理' : '暂无记录'),
        alert: pending.length > 0
      }) +
      kpi({
        label: '待办（企微已通知）',
        value: num(pending.length) + ' 笔',
        hint: '企微只提醒，不回写报销明细'
      }) +
      '</div>';
    var list = current.map(function (r) {
      var stKind = r.status === '已报销' || r.status === '已提交' ? 'ok' : 'warn';
      return tr([
        esc(r.period), esc(r.scope),
        [money(r.amount), 'sc-num'], esc(r.ref || '—'),
        status(r.status, stKind),
        esc(r.notifiedAt ? ('已通知 ' + (r.notifyTo || '')) : '—'),
        r.status === '待提交'
          ? link('去 ERP 处理', 'open-wz-erp', { period: r.period })
          : link('查看单据', 'open-wz', { period: r.period })
      ]);
    });
    return kpis +
      '<p class="sc-meta-bar">温州仓对应康美／集团内部，费用在 <strong>ERP 工作台</strong>按月登记。数据中台只读单据头；企微发送待办，引导用户回 ERP 处理，不从企微同步明细。</p>' +
      card('温州仓月度报销（ERP 只读）', table(
        ['账期', '服务范围', { label: '报销金额', num: 1 }, 'ERP 单号', '状态', '企微通知', '操作'],
        list, '暂无报销记录'
      )) +
      '<div class="sc-fee-jump"><span>处理入口在工作台；中台不提供报销录入。</span>' +
      '<a href="mdm_warehouse_fee.html?view=wz">打开仓库费用登记 · 温州仓报销 →</a></div>' +
      '<div class="sc-fee-jump" style="background:#f7f8fa;border-color:#ebeef5"><span>需要对照杭州／武汉费用时，切回全部仓库。</span>' +
      link('返回三仓费用总览', 'goto', { tab: 'overview', warehouse: '' }) + '</div>';
  }

  function renderFee() {
    if (state.warehouse === '温州仓') {
      els.content.innerHTML = renderWzFee();
      return;
    }

    var jump = '<div class="sc-fee-jump"><span>杭州／武汉：在工作台做费用补录与月账单。温州：在 ERP 登记月度报销，企微只发待办通知。</span>' +
      '<a href="mdm_warehouse_fee.html">杭州／武汉费用登记 →</a></div>';

    var wzBlock = '';
    if (!state.warehouse && state.feeView === 'month') {
      var wzList = wzReimburse.filter(function (r) { return r.period === state.period; });
      wzBlock = card('温州仓月度报销（ERP 只读）',
        (wzList.length
          ? wzList.map(function (r) {
            var stKind = r.status === '已报销' || r.status === '已提交' ? 'ok' : 'warn';
            return '<div class="sc-fee-overview-row">' +
              '<div><strong>' + esc(r.period) + '</strong><span class="sc-sub">' + esc(r.scope) + ' · ' +
              status(r.status, stKind) + '</span></div>' +
              '<div class="sc-num">' + money(r.amount) +
              '<span class="sc-sub">' + esc(r.ref || '尚未生成单号') +
              (r.notifiedAt ? ' · 企微已通知' : '') + '</span></div>' +
              (r.status === '待提交'
                ? link('去 ERP 处理', 'open-wz-erp', { period: r.period })
                : link('查看单据', 'open-wz', { period: r.period })) +
              '</div>';
          }).join('')
          : '<p class="sc-hint">本账期暂无温州仓报销记录</p>') +
        '<p class="sc-hint">中台不维护报销费目明细；处理请前往 ERP 工作台。</p>' +
        '<div style="margin-top:10px">' +
        link('仅看温州仓', 'goto', { tab: 'fee', warehouse: '温州仓' }) +
        ' · <a class="sc-link" href="mdm_warehouse_fee.html?view=wz">打开仓库费用登记 · 温州仓报销</a>' +
        '</div>');
    }

    if (state.feeView === 'daily') {
      var dailyRows = dailyFeeRows();
      var dailyList = dailyRows.map(function (d) {
        var warehouse = feeModel.warehouses[d.wh];
        return tr([
          esc(d.date), esc(warehouse.name), esc(warehouse.scope),
          [money(d.forecast), 'sc-num'], [money(d.actual), 'sc-num'],
          [signedMoney(d.gap), 'sc-num'], [money(d.separateActual), 'sc-num'],
          [signedMoney(d.adjustmentTotal), 'sc-num'],
          feeReviewStatus(d.review),
          link('日明细', 'open-fee-day', { wh: d.wh, date: d.date })
        ]);
      });
      els.content.innerHTML = jump + card('每日费用（杭州 / 武汉）', table(
        ['费用发生日', '仓库', '服务范围', '预估金额', '核对金额', '可比差额', '额外费用', '归属日调整', '核对状态', '操作'],
        dailyList
      )) + wzBlock;
      return;
    }

    var list = feeMonths().map(function (b) {
      var warehouse = feeModel.warehouses[b.wh];
      return tr([
        esc(b.month), esc(warehouse.name) + '<span class="sc-sub">' + esc(warehouse.scope) + '</span>',
        [money(b.forecast), 'sc-num'], [money(b.dailyActual), 'sc-num'], [money(b.actual), 'sc-num'],
        [signedMoney(b.gap), 'sc-num'],
        status(b.status, b.bill ? 'ok' : 'warn'),
        [money(b.bill?.base), 'sc-num'],
        [signedMoney(feeModel.sumCents(b.adjustments)), 'sc-num'],
        link('账单详情', 'open-fee-bill', { wh: b.wh, period: b.month })
      ]);
    });
    els.content.innerHTML = jump +
      '<p class="sc-meta-bar">杭州按 652 城配、武汉按 639 全国件。确认实际来自工作台月账单，补差归回原费用发生月份。</p>' +
      card('月账单（杭州 / 武汉）', table(
        ['账期', '仓库', '预估', '日核对金额', '确认实际（含调整）', '可比差额', '状态', '原确认金额', '调整合计', '操作'],
        list
      )) + wzBlock;
  }

  /* ========== 供应商结算 ========== */

  function settlementRows() {
    var range = reportRange();
    return settles.filter(function (supplier) {
      return supplierMatch(supplier.supplier);
    }).map(function (supplier) {
      var result = {
        supplier: supplier.supplier,
        settled: { count: 0, amount: 0 },
        processing: { count: 0, amount: 0 },
        pending: { count: 0, amount: 0 },
        exceptions: { count: 0, amount: 0 },
        bills: []
      };
      supplier.bills.forEach(function (bill) {
        if (bill.issuedAt > range.to) return;
        var paidAt = dayOf(bill.payAt);
        var paid = paidAt && paidAt <= range.to ? bill.paid : 0;
        var remain = bill.amount - paid;
        var events = bill.statusEvents || (bill.payAt ? [{ at: bill.payAt, status: bill.status }] : []);
        var lastEvent = events.findLast(function (event) { return dayOf(event.at) <= range.to; });
        var billStatus = lastEvent ? lastEvent.status : '待结款';
        var abnormal = billStatus === '结款异常';
        var paidInRange = inDateRange(paidAt, range);
        if (paidInRange) {
          result.settled.count += 1;
          result.settled.amount += paid;
        }
        if (abnormal) {
          result.exceptions.count += 1;
          result.exceptions.amount += bill.amount;
        } else if (remain > 0) {
          var open = billStatus === '结款中' || billStatus === '部分结款' ? result.processing : result.pending;
          open.count += 1;
          open.amount += remain;
        }
        if (paidInRange || remain > 0 || abnormal) {
          result.bills.push(Object.assign({}, bill, {
            paid: paid, remain: remain,
            status: billStatus,
            exceptionAt: abnormal ? lastEvent.at : '',
            exceptionReason: abnormal ? lastEvent.reason : '',
            payAt: paid ? bill.payAt : '',
            expectBank: paid ? bill.expectBank : ''
          }));
        }
      });
      return result;
    }).filter(function (supplier) { return supplier.bills.length > 0; });
  }

  function renderSettle() {
    var rows = settlementRows();
    var settledCount = rows.filter(function (s) { return s.settled.count > 0; }).length;
    var exceptionCount = rows.reduce(function (sum, supplier) { return sum + supplier.exceptions.count; }, 0);
    var kpis = '<div class="sc-kpi-grid">' +
      kpi({ label: '已结算供应商家数', value: num(settledCount) + ' 家' }) +
      kpi({
        label: '已结款金额', value: money(rows.reduce(function (s, r) { return s + r.settled.amount; }, 0)),
        hint: '按实际付款成功日归属'
      }) +
      kpi({
        label: '结款中 / 待结款金额',
        value: money(rows.reduce(function (s, r) { return s + r.processing.amount; }, 0)) + ' / ' +
          money(rows.reduce(function (s, r) { return s + r.pending.amount; }, 0)),
        hint: '统计期末未付余额'
      }) +
      kpi({
        label: '期末结款异常', value: num(exceptionCount) + ' 单',
        hint: '单据金额 ' + money(rows.reduce(function (sum, supplier) { return sum + supplier.exceptions.amount; }, 0)),
        alert: exceptionCount > 0
      }) +
      '</div>';

    var list = rows.map(function (s) {
      return tr([
        esc(s.supplier),
        [num(s.settled.count), 'sc-num'], [money(s.settled.amount), 'sc-num'],
        [num(s.processing.count), 'sc-num'], [money(s.processing.amount), 'sc-num'],
        [num(s.pending.count), 'sc-num'], [money(s.pending.amount), 'sc-num'],
        [num(s.exceptions.count), 'sc-num'], [money(s.exceptions.amount), 'sc-num'],
        link('查看台账', 'open-settle', { supplier: s.supplier })
      ]);
    });

    els.content.innerHTML = kpis + card('供应商结款概况', table(
      ['供应商', { label: '已结款单数', num: 1 }, { label: '已结款金额', num: 1 }, { label: '结款中单数', num: 1 }, { label: '结款中金额', num: 1 }, { label: '待结款单数', num: 1 }, { label: '待结款金额', num: 1 }, { label: '异常单数', num: 1 }, { label: '异常单据金额', num: 1 }, '操作'],
      list
    ) + '<p class="sc-hint">对账结款单可关联多笔订单。金额、状态及异常单数按结款单统计。部分结款的已付金额计入已结款，剩余未付计入结款中。</p>');
  }

  /* ========== 抽屉详情 ========== */

  function openDrawer(title, html, wide) {
    feeDrawer = null;
    state.drawerWide = !!wide;
    els.drawer.classList.toggle('sc-drawer--wide', !!wide);
    els.drawerTitle.textContent = title;
    els.drawerBody.innerHTML = html;
    els.mask.classList.add('is-open');
    els.drawer.classList.add('is-open');
    els.drawer.setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    feeDrawer = null;
    els.mask.classList.remove('is-open');
    els.drawer.classList.remove('is-open');
    els.drawer.setAttribute('aria-hidden', 'true');
    els.drawerBody.innerHTML = '';
  }

  function openPo(id) {
    var r = purchaseLines.find(function (x) { return x.id === id; });
    if (!r) return;
    var batchRows = r.batches.map(function (b) {
      return tr([
        esc(b.pkg), esc(b.waybill), [num(b.qty), 'sc-num'], esc(b.pickupAt || '—'),
        status(b.status, b.status === '及时' ? 'ok' : 'bad'),
        [esc(b.track), 'sc-break']
      ]);
    });
    openDrawer('采购单 ' + r.id, `
      <dl class="sc-kv">
        <div><dt>供应商</dt><dd>${esc(r.supplier)}</dd></div>
        <div><dt>收货仓</dt><dd>${esc(r.warehouse)}</dd></div>
        <div><dt>SKU</dt><dd>${esc(r.sku)}</dd></div>
        <div><dt>下单时间</dt><dd style="font-size:13px;font-weight:500">${esc(r.orderAt)}</dd></div>
        <div><dt>发货截止</dt><dd style="font-size:13px;font-weight:500">${esc(r.deadline)}</dd></div>
        <div><dt>有效应收</dt><dd>${num(r.qty - r.cancelled)}</dd></div>
        <div><dt>累计实收</dt><dd>${num(r.received)}</dd></div>
        <div><dt>少件 / 错件</dt><dd>${num(r.shortQty)} / ${num(r.wrongQty)}</dd></div>
      </dl>
      <h3 class="sc-block-title">分批发运与首条有效接货轨迹</h3>
      ${table(['包裹', '运单', { label: '件数', num: 1 }, '接货发生时间', '考核', '轨迹说明'], batchRows, '暂无发运批次（待核）')}
      <p class="sc-hint">场景说明：同商品 10 件分两批，6 件及时、4 件超时 → 及时率 60%。差异确认日：${esc(r.confirmDiffAt || '—')}</p>
    `, true);
  }

  function openFf(id) {
    var o = fulfillOrders.find(function (x) { return x.id === id; });
    if (!o) return;
    var pkgRows = o.packages.map(function (p) {
      var items = p.items.map(function (i) { return i.sku + '×' + i.qty; }).join('、');
      var timely = p.timely == null ? '—' : (p.timely ? '按时' : '超时');
      return tr([
        esc(p.pkg), esc(p.waybill || '—'), [esc(items), 'sc-break'],
        esc(p.pickupAt || '暂无有效轨迹'), esc(timely), esc(p.signedAt || o.signStatus)
      ]);
    });
    var shortRows = o.short.map(function (s) {
      return tr([esc(s.sku), [num(s.qty), 'sc-num'], esc(s.confirmAt), '少件']);
    });
    var wrongRows = o.wrong.map(function (w) {
      return tr([
        esc(w.expectSku || '—') + ' → 实收 ' + esc(w.sku),
        [num(w.qty), 'sc-num'], esc(w.confirmAt), '错件'
      ]);
    });
    var timelyText = o.timely === null ? '该订单类型暂无发货时限' : (o.pendingTrack ? '待核（暂无有效轨迹，保留在分母）' : (o.timely ? '整单及时' : '整单超时'));
    openDrawer('履约单 ' + o.id, `
      <dl class="sc-kv">
        <div><dt>类型</dt><dd style="font-size:13px;font-weight:500">${esc(o.type === 'direct' ? '供应商直配' : '平台仓配送')}</dd></div>
        <div><dt>事业线</dt><dd style="font-size:13px;font-weight:500">${esc(storeDivision(o))}</dd></div>
        ${o.orderType ? `<div><dt>订单类型</dt><dd style="font-size:13px;font-weight:500">${esc(o.orderType)}</dd></div>` : ''}
        <div><dt>${o.type === 'direct' ? '供应商' : '发货仓'}</dt><dd style="font-size:13px;font-weight:500">${esc(o.warehouse || o.supplier)}</dd></div>
        <div><dt>配送方式</dt><dd style="font-size:13px;font-weight:500">${esc(o.mode)}</dd></div>
        <div><dt>进入待发货</dt><dd style="font-size:13px;font-weight:500">${esc(o.readyAt)}</dd></div>
        <div><dt>发货截止</dt><dd style="font-size:13px;font-weight:500">${esc(o.deadline || '—')}</dd></div>
        <div><dt>及时性</dt><dd style="font-size:13px;font-weight:500">${esc(timelyText)}</dd></div>
        <div><dt>签收</dt><dd style="font-size:13px;font-weight:500">${esc(o.signStatus)}</dd></div>
      </dl>
      <h3 class="sc-block-title">包裹 / 运单 / 商品</h3>
      ${table(['包裹', '运单', '商品', '首条有效接货时间', '按时', '签收时间'], pkgRows)}
      <h3 class="sc-block-title">已确认客户差异</h3>
      ${table(['SKU / 说明', { label: '确认件数', num: 1 }, '确认日', '类型'], shortRows.concat(wrongRows), '无已确认少件或错件')}
      <p class="sc-hint">${o.id === 'FF-LIVE-1101' ? '场景：两包分别 7:50、8:10 交给物流，任一包裹超时 → 整单超时。' : ''}${o.id === 'FF-LIVE-1108' ? '场景：应收 A 10，确认收 A 8、B 2 → 少 2、错 2、受影响单 1。' : ''}</p>
    `, true);
  }

  function openDiffList(payload) {
    var range = reportRange();
    var rows = filteredFulfill(payload && payload.type);
    var list = [];
    rows.forEach(function (o) {
      differencesInRange(o.short, range).forEach(function (s) {
        list.push(tr([esc(o.id), '少件', esc(s.sku), [num(s.qty), 'sc-num'], esc(s.confirmAt), link('履约详情', 'open-ff', { id: o.id })]));
      });
      differencesInRange(o.wrong, range).forEach(function (w) {
        list.push(tr([
          esc(o.id), '错件',
          esc(w.sku) + '<span class="sc-sub">应收 ' + esc(w.expectSku || '—') + '</span>',
          [num(w.qty), 'sc-num'], esc(w.confirmAt), link('履约详情', 'open-ff', { id: o.id })
        ]));
      });
    });
    openDrawer('已确认少件 / 错件', table(
      ['履约单', '类型', 'SKU', { label: '确认件数', num: 1 }, '确认日', '操作'],
      list
    ) + '<p class="sc-hint">同一履约单多种差异时，受影响单数只计一次。</p>');
  }

  function openStockBill(payload) {
    var row = stockOps.find(function (item) { return item.billId === payload.id; });
    if (!row) return;
    openDrawer('出库单 ' + row.billId, `
      <dl class="sc-kv">
        <div><dt>单据</dt><dd style="font-size:13px;font-weight:500">${esc(payload.id)}</dd></div>
        <div><dt>SKU</dt><dd style="font-size:13px;font-weight:500">${esc(row.sku)}</dd></div>
        <div><dt>出库日</dt><dd style="font-size:13px;font-weight:500">${esc(row.outboundAt)}</dd></div>
      </dl>
      <p class="sc-hint">演示：短发按下钻到原出库单商品行，核对计划量与实发量正差。</p>
      ${table(['商品行', { label: '计划量', num: 1 }, { label: '实发量', num: 1 }, { label: '短发', num: 1 }], [
        tr([esc(row.sku), [num(row.planOut), 'sc-num'], [num(row.actualOut), 'sc-num'], [num(row.short), 'sc-num']])
      ])}
    `);
  }

  function feeAdjustments(adjustments) {
    var rows = adjustments.map(function (a) {
      return tr([
        esc(a.date || '仅归属账期'), esc(a.fee || '—'), esc(a.at), [signedMoney(a.amount), 'sc-num'],
        [esc(a.note), 'sc-break'], esc([a.ref, a.file].filter(Boolean).join(' · ') || '—'), esc(a.by)
      ]);
    });
    return table(['费用发生日', '费目', '调整时间', '金额', '原因', '凭据', '操作人'], rows, '暂无调整');
  }

  function openFeeBill(payload) {
    var warehouse = feeModel.warehouses[payload.wh];
    if (!warehouse) return;
    var b = feeModel.monthData(feeState, payload.period, payload.wh);
    var bill = b.bill;
    var feeRows = warehouse.fees.flatMap(function (fee) {
      var forecasts = b.forecasts.filter(function (row) { return row.fee === fee; });
      var entries = b.rawEntries.filter(function (row) { return row.fee === fee; });
      if (!forecasts.length && !entries.length) return [];
      var data = feeModel.summarize(forecasts, entries, b.includeLegacy);
      return [tr([
        esc(fee), [money(data.forecast), 'sc-num'], [money(data.actual), 'sc-num'],
        [money(data.separateActual), 'sc-num'], [signedMoney(data.gap), 'sc-num']
      ])];
    });
    var dailyRows = b.entries.map(function (entry) {
      return tr([esc(entry.date), esc(entry.fee) + '<span class="sc-sub">' + esc(feeModel.decisionLabel(entry)) + '</span>', [money(entry.amount), 'sc-num'],
        esc(entry.by + ' · ' + entry.at), esc(entry.reason || entry.note || '—'), esc(entry.file || '—')]);
    });
    openDrawer(warehouse.name + ' · ' + b.month + ' 月账单', `
      <p class="sc-hint">${esc(b.status)} · ${esc(warehouse.scope)} · 费率 ${esc(warehouse.rule)}</p>
      <dl class="sc-kv">
        <div><dt>系统预估</dt><dd>${money(b.forecast)}</dd></div>
        <div><dt>日核对金额</dt><dd>${money(b.dailyActual)}</dd></div>
        <div><dt>原确认金额</dt><dd>${money(bill?.base)}</dd></div>
        <div><dt>调整合计</dt><dd>${signedMoney(feeModel.sumCents(b.adjustments))}</dd></div>
        <div><dt>确认实际（含调整）</dt><dd>${money(b.actual)}</dd></div>
        <div><dt>账单可比差额</dt><dd>${signedMoney(b.gap)}</dd></div>
      </dl>
      ${bill ? `<p class="sc-hint">确认人 ${esc(bill.confirmedBy)} · ${esc(bill.confirmedAt)} · ${esc(bill.source)}
        ${esc(bill.ref || '')} · 凭据 ${esc(bill.file || '—')}</p>
        <p class="sc-hint">${esc(bill.note || '')}${bill.source === '仓方月结算单' ? ' 日登记明细供核对，确认实际采用仓方结算单。' : ''}</p>` : ''}
      ${b.legacy ? `<p class="sc-hint">旧版核对记录 ${money(b.legacy.base)} · ${esc(b.legacy.confirmedBy)} · ${esc(b.legacy.confirmedAt)}，需按实际费用重新核对。</p>` : ''}
      <h3 class="sc-block-title">调整明细（归回原费用发生月份）</h3>
      ${feeAdjustments(b.adjustments)}
      <h3 class="sc-block-title">按费目核对</h3>
      ${table(['费目', '系统预估', '日核对金额', '额外费用', '日登记可比差额'], feeRows)}
      <h3 class="sc-block-title">每日登记明细</h3>
      ${table(['费用发生日', '费目', '实际金额', '登记人 / 时间', '说明', '凭据'], dailyRows)}
      <div class="sc-fee-jump" style="margin-top:14px"><span>补录、确认与调整入口</span>
        <a href="${workbenchHref('monthly', b.wh, b.month)}" target="_blank" rel="noopener">仓库费用登记 →</a></div>
    `, true);
    feeDrawer = function () { openFeeBill(payload); };
  }

  function feeReviewStatus(review) {
    var style = { complete: 'ok', pending: 'warn', recorded: 'muted' }[review.kind];
    return status(review.label, style) + (review.kind === 'recorded' && review.pending
      ? '<span class="sc-sub">' + review.pending + ' 笔未逐笔核对</span>' : '');
  }

  function openFeeDay(payload) {
    var warehouse = feeModel.warehouses[payload.wh];
    if (!warehouse) return;
    var period = payload.date.slice(0, 7);
    var d = feeModel.dailyData(feeState, period, payload.wh, { date: payload.date })[0];
    if (!d) {
      closeDrawer();
      return;
    }
    var rows = d.groups.map(function (group) {
      var forecast = group.forecast;
      var entry = group.current || group.entries[0];
      return tr([
        esc(forecast.fee), [money(forecast.amount), 'sc-num'], [money(group.amount), 'sc-num'],
        [signedMoney(group.gap), 'sc-num'], esc(feeModel.decisionLabel(entry)) +
          (forecast.missing ? '<span class="sc-sub">' + esc(forecast.missing) + '</span>' : ''),
        esc(entry?.file || '—')
      ]);
    }).concat(d.separate.map(function (entry) {
      return tr([esc(entry.fee), '—', [money(entry.amount), 'sc-num'], '—', '额外费用', esc(entry.file || '—')]);
    }));
    openDrawer(warehouse.name + ' · ' + d.date + ' 费用', `
      <p class="sc-hint">${feeReviewStatus(d.review)}</p>
      <dl class="sc-kv">
        <div><dt>系统预估</dt><dd>${money(d.forecast)}</dd></div>
        <div><dt>核对金额</dt><dd>${money(d.actual)}</dd></div>
        <div><dt>可比差额</dt><dd>${signedMoney(d.gap)}</dd></div>
        <div><dt>额外费用</dt><dd>${money(d.separateActual)}</dd></div>
      </dl>
      ${table(['费目', '预估', '核对金额', '可比差额', '说明', '凭据'], rows)}
      ${d.adjustments.length ? '<h3 class="sc-block-title">归属该日的账单调整</h3>' + feeAdjustments(d.adjustments) : ''}
      <div class="sc-fee-jump"><span>工作台费用明细</span>
        <a href="${workbenchHref('daily', d.wh, period, d.date)}" target="_blank" rel="noopener">仓库费用登记 →</a></div>
    `, true);
    feeDrawer = function () { openFeeDay(payload); };
  }

  function openWz(payload) {
    var r = wzReimburse.find(function (x) { return x.period === payload.period; });
    if (!r) return;
    openDrawer('温州仓 · ' + r.period + ' · ERP 报销单', `
      <p class="sc-hint">数据来自 <strong>ERP 月度报销登记</strong>。企微只负责通知用户来 ERP 处理，不向中台回写报销明细。</p>
      <dl class="sc-kv">
        <div><dt>服务范围</dt><dd style="font-size:13px;font-weight:500">${esc(r.scope)}</dd></div>
        <div><dt>报销金额</dt><dd>${money(r.amount)}</dd></div>
        <div><dt>ERP 单号</dt><dd style="font-size:13px;font-weight:500">${esc(r.ref || '—')}</dd></div>
        <div><dt>处理状态</dt><dd style="font-size:13px;font-weight:500">${esc(r.status)}</dd></div>
        <div><dt>处理人</dt><dd style="font-size:13px;font-weight:500">${esc(r.by || '—')}</dd></div>
        <div><dt>处理时间</dt><dd style="font-size:13px;font-weight:500">${esc(r.submittedAt || '—')}</dd></div>
      </dl>
      <div class="sc-adjust-summary">
        <div><span>企微通知</span><span>${r.notifiedAt ? esc(r.notifyTo + ' · ' + r.notifiedAt) : '—'}</span></div>
        <div><span>说明</span><span>${esc(r.note || '—')}</span></div>
      </div>
      <p class="sc-hint">报销凭据 ${esc([r.shot, r.source].filter(Boolean).join(' · ') || '—')}</p>
      <div class="sc-fee-jump" style="margin-top:14px">
        <span>处理入口</span>
        <a href="${workbenchHref('wz', '', r.period)}">去 ERP 仓库费用登记处理 →</a>
      </div>
      <div class="sc-fee-jump" style="background:#f7f8fa;border-color:#ebeef5;margin-top:8px">
        <span>返回对照</span>
        ${link('三仓费用总览', 'goto', { tab: 'overview', warehouse: '' })}
      </div>
    `);
  }

  function openWzErp(payload) {
    notice('已模拟企微待办：用户从通知进入 ERP 处理温州仓 ' + (payload.period || '') + ' 月报销。');
    window.location.href = 'mdm_warehouse_fee.html?view=wz&period=' + encodeURIComponent(payload.period || state.period);
  }

  function relatedOrderCell(orderNos) {
    var orders = Array.from(new Set((orderNos || []).filter(Boolean)));
    if (orders.length <= 1) return esc(orders[0] || '—');
    return '<details><summary>查看 ' + orders.length + ' 笔订单</summary>' +
      orders.map(function (orderNo) { return '<span class="sc-sub">' + esc(orderNo) + '</span>'; }).join('') +
      '</details>';
  }

  function openSettle(payload) {
    var s = settlementRows().find(function (x) { return x.supplier === payload.supplier; });
    if (!s) return;
    var rows = s.bills.map(function (b) {
      var kind = { '已结款': 'ok', '结款异常': 'bad', '结款中': 'warn', '部分结款': 'warn' }[b.status] || 'muted';
      var exception = b.exceptionAt
        ? '<span class="sc-sub">' + esc(b.exceptionReason || '异常原因待核') + '</span><span class="sc-sub">' + esc(b.exceptionAt) + '</span>'
        : '—';
      return tr([
        esc(b.id), relatedOrderCell(b.orderNos), status(b.status, kind),
        [money(b.amount), 'sc-num'], [money(b.paid), 'sc-num'], [money(b.remain), 'sc-num'],
        esc(b.payAt || '—'), esc(b.expectBank || '—'), exception
      ]);
    });
    openDrawer(s.supplier + ' · 结款台账', `
      <dl class="sc-kv">
        <div><dt>已结款</dt><dd>${num(s.settled.count)} / ${money(s.settled.amount)}</dd></div>
        <div><dt>结款中</dt><dd>${num(s.processing.count)} / ${money(s.processing.amount)}</dd></div>
        <div><dt>待结款</dt><dd>${num(s.pending.count)} / ${money(s.pending.amount)}</dd></div>
        <div><dt>结款异常</dt><dd>${num(s.exceptions.count)} / ${money(s.exceptions.amount)}</dd></div>
      </dl>
      ${table(['结款单号', '关联订单', '结款状态', { label: '单据金额', num: 1 }, { label: '已付', num: 1 }, { label: '未付', num: 1 }, '结款时间(汇付基本户)', '银行卡预计到账(T+1)', '异常原因 / 时间'], rows)}
      <p class="sc-hint">银行卡预计到账按 T+1（下一工作日）展示，缺少预计日期时留空。</p>
    `, true);
  }

  /* ========== 主渲染 / 事件 ========== */

  function render() {
    root.querySelectorAll('[data-sc-tab]').forEach(function (btn) {
      btn.setAttribute('aria-selected', String(btn.getAttribute('data-sc-tab') === state.tab));
    });
    renderToolbar();
    if (state.tab === 'overview') renderOverview();
    else if (state.tab === 'fulfill') renderFulfill();
    else if (state.tab === 'stock') renderStock();
    else if (state.tab === 'fee') renderFee();
    else renderSettle();
  }

  function parsePayload(btn) {
    try { return JSON.parse(btn.getAttribute('data-sc-payload') || '{}'); }
    catch (e) { return {}; }
  }

  root.addEventListener('click', function (event) {
    var tabBtn = event.target.closest('[data-sc-tab]');
    if (tabBtn) {
      state.tab = tabBtn.getAttribute('data-sc-tab');
      notice('');
      render();
      return;
    }

    var btn = event.target.closest('[data-sc-action]');
    if (!btn || !root.contains(btn)) return;
    var action = btn.getAttribute('data-sc-action');
    var payload = parsePayload(btn);

    if (action === 'apply-range') {
      var from = document.getElementById('sc-from').value;
      var to = document.getElementById('sc-to').value;
      if (!from || !to || from > to || to > AS_OF) {
        notice('请选择有效的开始和结束日期，结束日期最晚为 ' + AS_OF + '。');
        return;
      }
      state.customRange = { from: from, to: to };
      notice('');
      render();
      return;
    }
    if (action === 'reset') {
      state = defaultState();
      closeDrawer();
      notice('已重置筛选到演示默认范围（2026-11）。');
      render();
      return;
    }
    if (action === 'goto') {
      if (payload.tab) state.tab = payload.tab;
      if (Object.prototype.hasOwnProperty.call(payload, 'warehouse')) state.warehouse = payload.warehouse;
      if (payload.fulfillView) state.fulfillView = payload.fulfillView;
      if (payload.stockView) state.stockView = payload.stockView;
      if (payload.feeView) state.feeView = payload.feeView;
      notice(payload.focus === 'pending-track' ? '已定位到待核轨迹相关明细。' :
        payload.focus === 'below' ? '已打开低于安全线商品。' :
        payload.focus === 'pending-fee' ? '已打开费用待核日汇总。' :
        payload.warehouse === '温州仓' ? '已切换到温州仓月度报销。' :
        payload.warehouse === '' ? '已返回全部仓库总览。' : '');
      render();
      if (payload.openWz) openWz({ period: payload.openWz });
      return;
    }
    if (action === 'fulfill-view') { state.fulfillView = payload.view; render(); return; }
    if (action === 'stock-view') { state.stockView = payload.view; render(); return; }
    if (action === 'fee-view') { state.feeView = payload.view; render(); return; }
    if (action === 'open-po') { openPo(payload.id); return; }
    if (action === 'open-ff') { openFf(payload.id); return; }
    if (action === 'open-diff-list') { openDiffList(payload); return; }
    if (action === 'open-stock-bill') { openStockBill(payload); return; }
    if (action === 'open-fee-bill') { openFeeBill(payload); return; }
    if (action === 'open-fee-day') { openFeeDay(payload); return; }
    if (action === 'open-wz') { openWz(payload); return; }
    if (action === 'open-wz-erp') { openWzErp(payload); return; }
    if (action === 'open-settle') { openSettle(payload); return; }
  });

  document.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-sc-action="close-drawer"]');
    if (btn) closeDrawer();
    if (event.target === els.mask) closeDrawer();
    var actionBtn = event.target.closest('#sc-drawer [data-sc-action]');
    if (actionBtn && actionBtn.getAttribute('data-sc-action') !== 'close-drawer') {
      var action = actionBtn.getAttribute('data-sc-action');
      var payload = parsePayload(actionBtn);
      if (action === 'open-ff') openFf(payload.id);
      if (action === 'open-po') openPo(payload.id);
      if (action === 'open-wz') openWz(payload);
      if (action === 'goto') {
        if (payload.tab) state.tab = payload.tab;
        if (Object.prototype.hasOwnProperty.call(payload, 'warehouse')) state.warehouse = payload.warehouse;
        closeDrawer();
        notice(payload.warehouse === '' ? '已返回全部仓库总览。' : '');
        render();
      }
    }
  });

  root.addEventListener('change', function (event) {
    var el = event.target.closest('[data-sc-filter]');
    if (!el) return;
    var field = el.getAttribute('data-sc-filter');
    if (!el.value && (field === 'period' || field === 'dataMonth')) {
      el.value = state[field];
      return;
    }
    if (field === 'dataMonth' && el.value > AS_OF.slice(0, 7)) {
      el.value = state[field];
      notice('统计月份最晚为 ' + AS_OF.slice(0, 7) + '。');
      return;
    }
    state[field] = el.value;
    notice('');
    render();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeDrawer();
  });

  window.addEventListener('storage', function (event) {
    if (event.key !== feeModel.storeKey && event.key !== null) return;
    var openFee = feeDrawer;
    readFees();
    render();
    if (openFee) openFee();
  });

  readFees();
  render();
})();
