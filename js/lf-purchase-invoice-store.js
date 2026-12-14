/**
 * 门店代采开票原型数据。
 * 下单选开票时按子订单记录预约并自动提交；未选择开票的新旧订单在售后期结束后均可补申请。
 * 门店状态只有待开票 / 开票中 / 已开票。开票资料取门店主体材料，提交时写入申请，线上不支持修改。
 * APP 与 PC 共用 localStorage，刷新后仍保留操作结果。
 */
(function (global) {
  var KEY = 'lf_purchase_invoice_v1';
  var SEED_VER = 2;
  var USCC_CHARS = '0123456789ABCDEFGHJKLMNPQRTUWXY';
  var USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];
  var CURRENT_STORE = 'st-hz';
  var OPERATOR = '林晓雯';

  var BLOCK_MSG = {
    period: '该订单售后期尚未结束，售后期结束后可申请开票。',
    aftersale: '该订单存在处理中的售后，请在售后完成后申请开票。'
  };

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function formatMoney(n) {
    var v = round2(n);
    var sign = v < 0 ? '-' : '';
    var parts = Math.abs(v).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + parts[0] + '.' + parts[1];
  }

  function yuan(n) {
    return '¥' + formatMoney(n);
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function nowText() {
    var d = new Date();
    return (
      d.getFullYear() +
      '-' +
      pad(d.getMonth() + 1) +
      '-' +
      pad(d.getDate()) +
      ' ' +
      pad(d.getHours()) +
      ':' +
      pad(d.getMinutes()) +
      ':' +
      pad(d.getSeconds())
    );
  }

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function item(name, spec, qty, price, img) {
    return { name: name, spec: spec, qty: qty, price: price, img: img };
  }

  function line(sub, kind, amount, status, fileName, uploadedAt) {
    return {
      id: sub + '-' + kind,
      kind: kind,
      amount: round2(amount),
      status: status || 'processing',
      fileName: fileName || '',
      uploadedAt: uploadedAt || '',
      uploader: uploadedAt ? OPERATOR : ''
    };
  }

  var HZ = {
    storeId: 'st-hz',
    storeName: '冷丰小栈杭州店',
    bdName: '周启明',
    bdPhone: '13817482016'
  };

  var PROFILE_HZ = {
    title: '杭州冷丰小栈餐饮管理有限公司',
    taxNo: '91330106MA2H7K8X3F',
    address: '杭州市西湖区文三路138号',
    phone: '0571-88886666',
    bank: '中国工商银行杭州西湖支行',
    account: '1202022209000123456'
  };

  var PROFILE_BJ = {
    title: '杭州滨江冷丰餐饮有限公司',
    taxNo: '91330108MA2B9N6T2G',
    address: '杭州市滨江区网商路599号',
    phone: '0571-86667777',
    bank: '招商银行杭州滨江支行',
    account: '571908827310801'
  };

  function seed() {
    return {
      seedVer: SEED_VER,
      operator: OPERATOR,
      currentStoreId: CURRENT_STORE,
      apps: [
        /* 下单已选择开票：待接单、待发货、待收货均有固定示例。 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH2026121204792', parentOrderNo: 'PO2026121204792',
          supplierName: '冷丰优选', orderStatus: 'pending_accept',
          orderedAt: '2026-12-12 14:18:24', paidAt: '2026-12-12 14:18:24',
          completedAt: '', block: 'period',
          reserved: true, reservedAt: '2026-12-12 14:18:24', profile: clone(PROFILE_HZ),
          goodsPaid: 47.92, goodsRefund: 0, freightPaid: 0, freightRefund: 0,
          items: [item('可口可乐', '罐装', 1, 47.92, 'restock/product-cola.svg')]
        }),
        Object.assign({}, HZ, {
          subOrderNo: 'JH2026121204793', parentOrderNo: 'PO2026121204793',
          supplierName: '冷丰优选', orderStatus: 'shipping',
          orderedAt: '2026-12-12 14:20:24', paidAt: '2026-12-12 14:20:24',
          completedAt: '', block: 'period',
          reserved: true, reservedAt: '2026-12-12 14:20:24', profile: clone(PROFILE_HZ),
          goodsPaid: 95.84, goodsRefund: 0, freightPaid: 0, freightRefund: 0,
          items: [item('可口可乐', '罐装', 2, 47.92, 'restock/product-cola.svg')]
        }),
        Object.assign({}, HZ, {
          subOrderNo: '7057245568105', parentOrderNo: 'PO7057245568105',
          supplierName: 'W002 嘉兴仓', orderStatus: 'receipt',
          orderedAt: '2026-12-12 14:34:05', paidAt: '2026-12-12 14:34:05',
          completedAt: '', block: 'period',
          reserved: true, reservedAt: '2026-12-12 14:34:05', profile: clone(PROFILE_HZ),
          goodsPaid: 66.30, goodsRefund: 0, freightPaid: 0, freightRefund: 0,
          items: [item('新鲜蔬菜组合', '组合装', 3, 22.10, 'order-product-2.svg')]
        }),
        /* 1 已完成，售后期未结束 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261208011',
          parentOrderNo: 'PO20261208011',
          supplierName: '杭州鲜品供应链',
          orderedAt: '2026-12-05 10:16:08',
          paidAt: '2026-12-05 10:16:40',
          completedAt: '2026-12-06 19:20:11',
          block: 'period',
          goodsPaid: 860,
          goodsRefund: 0,
          freightPaid: 18,
          freightRefund: 0,
          items: [item('智利车厘子 JJ级', '2.5kg / 礼盒', 2, 280, 'order-product-1.svg'), item('红颜草莓', '500g', 6, 50, 'order-product-2.svg')]
        }),
        /* 2 已过售后期，退款处理中 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261205012',
          parentOrderNo: 'PO20261205012',
          supplierName: '嘉兴冻品仓配',
          orderedAt: '2026-11-18 08:22:10',
          paidAt: '2026-11-18 08:22:36',
          completedAt: '2026-11-20 17:05:44',
          block: 'aftersale',
          goodsPaid: 430,
          goodsRefund: 0,
          freightPaid: 12,
          freightRefund: 0,
          items: [item('冷藏鲜牛奶', '1L × 12盒', 2, 168, 'restock/product-water.svg'), item('原味酸奶', '100g × 8', 2, 47, 'restock/product-tea.svg')]
        }),
        /* 3 同一主订单，两个供应商都可开票 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261128021',
          parentOrderNo: 'PO20261128088',
          supplierName: '杭州鲜品供应链',
          orderedAt: '2026-11-26 09:02:18',
          paidAt: '2026-11-26 09:02:51',
          completedAt: '2026-11-28 16:40:02',
          block: '',
          submitted: true,
          appliedAt: '2026-12-06 09:02:18',
          profile: clone(PROFILE_HZ),
          lines: [line('JH20261128021', 'goods', 680, 'processing'), line('JH20261128021', 'freight', 18, 'processing')],
          goodsPaid: 680,
          goodsRefund: 0,
          freightPaid: 18,
          freightRefund: 0,
          items: [item('冷鲜猪五花', '5kg', 4, 120, 'restock/product-root.svg'), item('猪排骨', '2kg', 4, 50, 'order-product-4.svg')]
        }),
        /* 6 同主订单另一供应商，免运费，只开商品发票 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261128022',
          parentOrderNo: 'PO20261128088',
          supplierName: '宁波海鲜直供',
          orderedAt: '2026-11-26 09:02:18',
          paidAt: '2026-11-26 09:02:51',
          completedAt: '2026-11-28 18:12:33',
          block: '',
          submitted: true,
          appliedAt: '2026-12-06 09:02:18',
          profile: clone(PROFILE_HZ),
          lines: [line('JH20261128022', 'goods', 420, 'processing')],
          goodsPaid: 420,
          goodsRefund: 0,
          freightPaid: 0,
          freightRefund: 0,
          items: [item('东海带鱼段', '500g', 6, 42, 'order-product-3.svg'), item('冷冻虾仁', '300g', 4, 42, 'restock/product-eggplant-round.svg')]
        }),
        /* 4 商品 + 运费，待申请 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261115031',
          parentOrderNo: 'PO20261115031',
          supplierName: '杭州鲜品供应链',
          orderedAt: '2026-11-12 11:20:06',
          paidAt: '2026-11-12 11:20:28',
          completedAt: '2026-11-15 15:08:19',
          block: '',
          goodsPaid: 1000,
          goodsRefund: 0,
          freightPaid: 20,
          freightRefund: 0,
          items: [item('冷鲜猪五花', '5kg', 10, 80, 'restock/product-root.svg'), item('土鸡蛋', '30枚', 4, 50, 'restock/product-egg.svg')]
        }),
        /* 5 部分退款后按剩余金额开票 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261110041',
          parentOrderNo: 'PO20261110041',
          supplierName: '上海食品供应链',
          orderedAt: '2026-11-06 14:08:22',
          paidAt: '2026-11-06 14:08:49',
          completedAt: '2026-11-10 19:26:05',
          block: '',
          goodsPaid: 860,
          goodsRefund: 280,
          freightPaid: 16,
          freightRefund: 0,
          items: [
            item('鲜切牛腩', '2kg', 4, 120, 'order-product-4.svg'),
            item('基围虾', '500g', 6, 40, 'order-product-2.svg'),
            item('生菜', '份', 10, 14, 'restock/product-leaf.svg')
          ]
        }),
        /* 7 商品已全退，运费未退，只开运费发票 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261105051',
          parentOrderNo: 'PO20261105051',
          supplierName: '杭州鲜品供应链',
          orderedAt: '2026-11-01 09:40:12',
          paidAt: '2026-11-01 09:40:33',
          completedAt: '2026-11-05 11:18:40',
          block: '',
          goodsPaid: 640,
          goodsRefund: 640,
          freightPaid: 25,
          freightRefund: 0,
          items: [item('安井鱼豆腐', '2.5kg', 8, 80, 'restock/product-eggplant-long.svg')]
        }),
        /* 8 商品和运费都已全额退款，不能申请 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261101061',
          parentOrderNo: 'PO20261101061',
          supplierName: '宁波海鲜直供',
          orderedAt: '2026-10-26 16:02:18',
          paidAt: '2026-10-26 16:02:44',
          completedAt: '2026-11-01 10:22:07',
          block: 'zero',
          goodsPaid: 210,
          goodsRefund: 210,
          freightPaid: 15,
          freightRefund: 15,
          items: [item('冷冻鲍鱼', '6只', 1, 210, 'order-product-3.svg')]
        }),
        /* 9 / 13 / 14 已申请，两张都未回传，资料可改，不依赖导出即可上传 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261028071',
          parentOrderNo: 'PO20261028071',
          supplierName: '杭州鲜品供应链',
          orderedAt: '2026-10-24 08:16:02',
          paidAt: '2026-10-24 08:16:20',
          completedAt: '2026-10-28 18:42:11',
          block: '',
          submitted: true,
          appliedAt: '2026-11-28 16:40:02',
          profile: clone(PROFILE_HZ),
          goodsPaid: 920,
          goodsRefund: 0,
          freightPaid: 16,
          freightRefund: 0,
          items: [item('猪蹄', '2只装', 8, 78, 'restock/product-root.svg'), item('千页豆腐', '400g', 10, 29.6, 'restock/product-eggplant-long.svg')],
          lines: [line('JH20261028071', 'goods', 920, 'processing'), line('JH20261028071', 'freight', 16, 'processing')]
        }),
        /* 10 / 15 商品发票已回传，运费未回传，资料锁定 */
        Object.assign({}, HZ, {
          subOrderNo: 'A001',
          parentOrderNo: 'PO20261020001',
          supplierName: '杭州鲜品供应链',
          orderedAt: '2026-10-16 13:08:26',
          paidAt: '2026-10-16 13:08:51',
          completedAt: '2026-10-20 18:06:22',
          block: '',
          submitted: true,
          appliedAt: '2026-11-02 09:18:06',
          profile: clone(PROFILE_HZ),
          goodsPaid: 1000,
          goodsRefund: 0,
          freightPaid: 20,
          freightRefund: 0,
          items: [item('冷鲜猪五花', '5kg', 10, 80, 'restock/product-root.svg'), item('土鸡蛋', '30枚', 4, 50, 'restock/product-egg.svg')],
          lines: [
            line('A001', 'goods', 1000, 'invoiced', 'A001_商品.pdf', '2026-11-03 14:22:11'),
            line('A001', 'freight', 20, 'processing')
          ]
        }),
        /* 11 运费已回传，商品未回传 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261018081',
          parentOrderNo: 'PO20261018081',
          supplierName: '上海食品供应链',
          orderedAt: '2026-10-14 15:26:40',
          paidAt: '2026-10-14 15:27:02',
          completedAt: '2026-10-18 20:11:36',
          block: '',
          submitted: true,
          appliedAt: '2026-11-06 10:05:18',
          profile: clone(PROFILE_HZ),
          goodsPaid: 760,
          goodsRefund: 0,
          freightPaid: 30,
          freightRefund: 0,
          items: [item('安井锁鲜装鱼豆腐', '2.5kg', 8, 70, 'restock/product-eggplant-long.svg'), item('手抓饼', '20片', 4, 50, 'restock/product-leaf.svg')],
          lines: [
            line('JH20261018081', 'goods', 760, 'processing'),
            line('JH20261018081', 'freight', 30, 'invoiced', 'JH20261018081_运费.pdf', '2026-12-01 10:12:08')
          ]
        }),
        /* 12 / 17 应开发票都已回传，可重新上传替换 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261012091',
          parentOrderNo: 'PO20261012091',
          supplierName: '杭州鲜品供应链',
          orderedAt: '2026-10-08 09:12:16',
          paidAt: '2026-10-08 09:12:44',
          completedAt: '2026-10-12 17:36:20',
          block: '',
          submitted: true,
          appliedAt: '2026-10-20 11:08:33',
          profile: clone(PROFILE_HZ),
          goodsPaid: 1280,
          goodsRefund: 0,
          freightPaid: 22,
          freightRefund: 0,
          items: [item('牛腩块', '2kg', 8, 130, 'order-product-4.svg'), item('番茄', '2.5kg', 6, 40, 'restock/product-tomato.svg')],
          lines: [
            line('JH20261012091', 'goods', 1280, 'invoiced', 'JH20261012091_商品.pdf', '2026-11-20 09:00:00'),
            line('JH20261012091', 'freight', 22, 'invoiced', 'JH20261012091_运费.pdf', '2026-11-21 15:30:22')
          ]
        }),
        /* 仅运费应开，且已回传，整单已开票 */
        Object.assign({}, HZ, {
          subOrderNo: 'JH20261008095',
          parentOrderNo: 'PO20261008095',
          supplierName: '嘉兴冻品仓配',
          orderedAt: '2026-10-03 18:20:11',
          paidAt: '2026-10-03 18:20:40',
          completedAt: '2026-10-08 12:16:09',
          block: '',
          submitted: true,
          appliedAt: '2026-10-16 09:40:12',
          profile: clone(PROFILE_HZ),
          goodsPaid: 300,
          goodsRefund: 300,
          freightPaid: 18,
          freightRefund: 0,
          items: [item('鸡翅中', '2kg', 3, 100, 'restock/product-root.svg')],
          lines: [line('JH20261008095', 'freight', 18, 'invoiced', 'JH20261008095_运费.pdf', '2026-10-18 16:08:44')]
        }),
        /* 滨江店，仅 PC 列表可见；商品开票中 */
        {
          subOrderNo: 'A002',
          parentOrderNo: 'PO20261118002',
          storeId: 'st-bj',
          storeName: '冷丰小栈滨江店',
          supplierName: '上海食品供应链',
          bdName: '陈思远',
          bdPhone: '13764550921',
          orderedAt: '2026-11-14 10:12:08',
          paidAt: '2026-11-14 10:12:36',
          completedAt: '2026-11-18 19:02:17',
          block: '',
          submitted: true,
          appliedAt: '2026-11-18 11:06:40',
          profile: clone(PROFILE_BJ),
          goodsPaid: 580,
          goodsRefund: 0,
          freightPaid: 0,
          freightRefund: 0,
          items: [item('安井锁鲜装鱼豆腐', '2.5kg', 8, 72.5, 'restock/product-eggplant-long.svg')],
          lines: [line('A002', 'goods', 580, 'processing')]
        }
      ]
    };
  }

  function save(data) {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      /* ignore */
    }
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && data.seedVer === SEED_VER && Array.isArray(data.apps)) {
          /* 旧演示数据补齐下单时已选开票的两个供应商子订单，保留其他操作记录。 */
          ['JH20261128021', 'JH20261128022'].forEach(function (no) {
            var row = findApp(data, no);
            if (!row || row.submitted || row.reserved) return;
            row.submitted = true;
            row.appliedAt = '2026-12-06 09:02:18';
            row.profile = clone(PROFILE_HZ);
            row.lines = buildLines(row);
            save(data);
          });
          var changed = false;
          data.apps.forEach(function (app) {
            if (app.subOrderNo === 'JH2026121204792' && app.reserved && !app.submitted && app.orderStatus === 'completed') {
              app.orderStatus = 'pending_accept';
              app.completedAt = '';
              changed = true;
            }
          });
          seed().apps.forEach(function (example) {
            if (data.apps.some(function (app) { return app.subOrderNo === example.subOrderNo; })) return;
            data.apps.push(example);
            changed = true;
          });
          if (changed) save(data);
          return data;
        }
      }
    } catch (e) {
      /* reseed */
    }
    var fresh = seed();
    save(fresh);
    return fresh;
  }

  function amounts(app) {
    var goods = round2((app.goodsPaid || 0) - (app.goodsRefund || 0));
    var freight = round2((app.freightPaid || 0) - (app.freightRefund || 0));
    if (goods < 0) goods = 0;
    if (freight < 0) freight = 0;
    return { goods: goods, freight: freight, total: round2(goods + freight) };
  }

  function overall(app) {
    if (!app || !app.submitted) return 'pending';
    var lines = app.lines || [];
    if (lines.length && lines.every(function (row) { return row.status === 'invoiced'; })) return 'done';
    return 'processing';
  }

  function locked(app) {
    return !!app && (app.lines || []).some(function (row) { return row.status === 'invoiced'; });
  }

  function progress(app) {
    var lines = (app && app.lines) || [];
    var done = lines.filter(function (row) { return row.status === 'invoiced'; }).length;
    return { done: done, total: lines.length, text: '已开票 ' + done + '/' + lines.length };
  }

  function finishedAt(app) {
    if (overall(app) !== 'done') return '';
    var times = (app.lines || []).map(function (row) { return row.uploadedAt || ''; }).filter(Boolean).sort();
    return times.length ? times[times.length - 1] : '';
  }

  function kindLabel(kind) {
    return kind === 'freight' ? '运费' : '商品';
  }

  function statusLabel(code) {
    if (code === 'done' || code === 'invoiced') return '已开票';
    if (code === 'processing') return '开票中';
    return '待开票';
  }

  function findApp(data, sub) {
    sub = String(sub || '');
    for (var i = 0; i < data.apps.length; i++) {
      if (data.apps[i].subOrderNo === sub) return data.apps[i];
    }
    return null;
  }

  function findLine(data, lineId) {
    for (var i = 0; i < data.apps.length; i++) {
      var lines = data.apps[i].lines || [];
      for (var j = 0; j < lines.length; j++) {
        if (lines[j].id === lineId) return { app: data.apps[i], line: lines[j] };
      }
    }
    return null;
  }

  function normalizeProfile(profile) {
    profile = profile || {};
    return {
      title: String(profile.title || '').trim(),
      taxNo: String(profile.taxNo || '').replace(/\s+/g, '').toUpperCase(),
      address: String(profile.address || '').trim(),
      phone: String(profile.phone || '').trim(),
      bank: String(profile.bank || '').trim(),
      account: String(profile.account || '').replace(/\s+/g, '')
    };
  }

  function usccOk(code) {
    if (!/^[0-9A-HJ-NPQRTUWXY]{18}$/.test(code)) return false;
    var sum = 0;
    for (var i = 0; i < 17; i++) {
      sum += USCC_CHARS.indexOf(code.charAt(i)) * USCC_WEIGHTS[i];
    }
    var check = (31 - (sum % 31)) % 31;
    return code.charAt(17) === USCC_CHARS.charAt(check);
  }

  function validateProfile(profile) {
    var next = normalizeProfile(profile);
    if (!next.title) return '请填写发票抬头';
    if (!next.taxNo) return '请填写税号';
    if (!/^[0-9A-Z]{15}$|^[0-9A-Z]{18}$|^[0-9A-Z]{20}$/.test(next.taxNo)) {
      return '税号须为15位、18位或20位数字或大写字母';
    }
    if (next.taxNo.length === 18 && !usccOk(next.taxNo)) {
      return '税号校验未通过，请核对统一社会信用代码';
    }
    return '';
  }

  function buildLines(app) {
    var amt = amounts(app);
    var lines = [];
    if (amt.goods > 0) lines.push(line(app.subOrderNo, 'goods', amt.goods, 'processing'));
    if (amt.freight > 0) lines.push(line(app.subOrderNo, 'freight', amt.freight, 'processing'));
    return lines;
  }

  function get(sub) {
    var app = findApp(load(), sub);
    return app ? clone(app) : null;
  }

  function apps(storeId) {
    return load().apps.filter(function (app) {
      return !storeId || app.storeId === storeId;
    }).map(clone);
  }

  function blockMessage(app) {
    if (!app || !app.block || app.block === 'zero') return '';
    return BLOCK_MSG[app.block] || '';
  }

  function canApply(app) {
    if (!app || app.submitted || app.reserved || app.block) return false;
    return amounts(app).total > 0;
  }

  function storeProfile(storeId, demoCase) {
    var profile = clone(storeId === 'st-bj' ? PROFILE_BJ : PROFILE_HZ);
    /* 仅用于原型验收：未在商户进件提交材料时，整套开票资料都没有，不改档案数据。 */
    if (demoCase === 'missing' || demoCase === 'missing-title' || demoCase === 'missing-tax' || demoCase === 'missing-both') {
      profile.title = '';
      profile.taxNo = '';
      profile.address = '';
      profile.phone = '';
      profile.bank = '';
      profile.account = '';
    }
    return profile;
  }

  function submit(sub, demoCase) {
    var data = load();
    var app = findApp(data, sub);
    if (!app) return { ok: false, msg: '订单不存在' };
    if (app.submitted) return { ok: false, msg: '该订单已提交开票申请' };
    if (app.reserved) return { ok: false, msg: '下单时已记录开票需求，无需重复提交' };
    if (app.block && BLOCK_MSG[app.block]) return { ok: false, msg: BLOCK_MSG[app.block] };
    if (amounts(app).total <= 0) return { ok: false, msg: '开票金额为0，无法申请' };
    var profile = storeProfile(app.storeId, demoCase);
    var err = validateProfile(profile);
    if (err) return { ok: false, msg: '请先在商户进件中提交材料' };
    app.profile = normalizeProfile(profile);
    app.draft = null;
    app.submitted = true;
    app.appliedAt = nowText();
    app.lines = buildLines(app);
    save(data);
    return { ok: true };
  }

  function reserveFromCheckout(orders, profile, email, selected) {
    var data = load();
    var needsInvoice = selected !== false;
    var snapshot = needsInvoice ? normalizeProfile(profile) : null;
    if (needsInvoice && validateProfile(snapshot)) return { ok: false, msg: '请先在商户进件中完善开票抬头和税号' };
    (orders || []).forEach(function (order) {
      if (!order || !order.orderNo || findApp(data, order.orderNo)) return;
      var paid = round2(order.payable);
      if (paid <= 0) return;
      var freight = Math.min(paid, Math.max(0, round2(order.freight) - round2(order.freightCouponDiscount)));
      data.apps.push({
        subOrderNo: order.orderNo,
        parentOrderNo: order.splitGroupId || order.orderNo,
        storeId: CURRENT_STORE,
        storeName: order.store && order.store.name || HZ.storeName,
        supplierName: order.supplierName || order.warehouse || '进货供应商',
        orderedAt: order.createdAt || nowText(),
        paidAt: order.paidAt || nowText(),
        completedAt: order.completedAt || '',
        checkoutOrder: true,
        block: 'period',
        reserved: needsInvoice,
        reservedAt: needsInvoice ? (order.paidAt || nowText()) : '',
        profile: snapshot ? clone(snapshot) : null,
        email: needsInvoice ? String(email || '').trim() : '',
        goodsPaid: round2(paid - freight),
        goodsRefund: 0,
        freightPaid: freight,
        freightRefund: 0,
        items: clone(order.items || []),
        lines: []
      });
    });
    save(data);
    return { ok: true };
  }

  function activateReservations() {
    if (!global.UaOrdersStore || !global.UaOrdersStore.getByNo) return;
    var data = load();
    var changed = false;
    data.apps.forEach(function (app) {
      if (!app.checkoutOrder || app.submitted) return;
      var order = global.UaOrdersStore.getByNo(app.subOrderNo);
      if (!order) return;
      if (order.refundState === 'pending') {
        if (app.block !== 'aftersale') { app.block = 'aftersale'; changed = true; }
        return;
      }
      if (order.status !== 'completed' || !order.completedAt) {
        if (app.block !== 'period') { app.block = 'period'; changed = true; }
        return;
      }
      var completed = new Date(String(order.completedAt).replace(/-/g, '/')).getTime();
      if (!isFinite(completed)) return;
      var guarantee = global.LFAftersaleGuaranteeStore;
      if (!guarantee) return;
      var config = guarantee.load();
      var days = Math.max.apply(Math, (order.items || []).map(function (item) {
        return guarantee.resolveDays(config, {
          productKey: item.code || item.spuId || item.goodsId || item.sku || '',
          productDays: item.aftersaleDays,
          categoryId: item.categoryId || item.category_l3_id || ''
        });
      }).concat([0]));
      if (Date.now() < completed + days * 86400000) {
        if (app.block !== 'period') { app.block = 'period'; changed = true; }
        return;
      }
      var nextBlock = amounts(app).total > 0 ? '' : 'zero';
      if (app.block !== nextBlock) { app.block = nextBlock; changed = true; }
      if (!app.reserved || nextBlock) return;
      app.reserved = false;
      app.submitted = true;
      app.appliedAt = nowText();
      app.completedAt = order.completedAt;
      app.lines = buildLines(app);
      changed = true;
    });
    if (changed) save(data);
  }

  function normalizeNames(fileName) {
    var list = Array.isArray(fileName) ? fileName : [fileName];
    var seen = {};
    var names = [];
    list.forEach(function (name) {
      name = String(name || '').trim();
      if (!name || seen[name]) return;
      seen[name] = 1;
      names.push(name);
    });
    return names;
  }

  function lineFiles(itemLine) {
    if (!itemLine) return [];
    if (Array.isArray(itemLine.files) && itemLine.files.length) return itemLine.files;
    if (itemLine.fileName) {
      return [{
        fileName: itemLine.fileName,
        uploadedAt: itemLine.uploadedAt || '',
        uploader: itemLine.uploader || ''
      }];
    }
    return [];
  }

  function applyFiles(line, names, operator) {
    var stamp = nowText();
    line.files = names.map(function (name) {
      return { fileName: name, uploadedAt: stamp, uploader: operator };
    });
    line.fileName = names[0];
    line.uploadedAt = stamp;
    line.uploader = operator;
    line.status = 'invoiced';
  }

  function setLineFile(lineId, fileName, mode) {
    var names = normalizeNames(fileName);
    if (!names.length) return { ok: false, msg: '请选择发票文件' };
    var data = load();
    var found = findLine(data, lineId);
    if (!found) return { ok: false, msg: '未找到开票明细' };
    if (mode === 'replace') {
      if (found.line.status !== 'invoiced') return { ok: false, msg: '该明细尚未开票' };
    } else if (found.line.status === 'invoiced') {
      return { ok: false, msg: '该明细已开票，请使用重新上传' };
    }
    applyFiles(found.line, names, data.operator || OPERATOR);
    save(data);
    return { ok: true, app: clone(found.app), count: names.length };
  }

  function parseFileName(name) {
    var base = String(name || '').split(/[/\\]/).pop();
    var matched = base.match(/^(.+)_(商品|运费)\.([^.]+)$/i);
    if (!matched || !matched[1]) {
      return { fileName: base, ok: false, reason: '文件命名不符合规则' };
    }
    return {
      fileName: base,
      ok: true,
      subOrderNo: matched[1],
      kind: matched[2] === '运费' ? 'freight' : 'goods'
    };
  }

  function previewImport(fileNames) {
    var data = load();
    var parsed = (fileNames || []).map(parseFileName);
    return parsed.map(function (row) {
      var view = {
        fileName: row.fileName,
        subOrderNo: row.ok ? row.subOrderNo : '',
        kind: row.ok ? row.kind : '',
        kindLabel: row.ok ? kindLabel(row.kind) : '',
        storeName: '',
        amount: '',
        result: 'fail',
        reason: row.reason || ''
      };
      if (!row.ok) return view;
      var app = findApp(data, row.subOrderNo);
      if (!app) {
        view.reason = '订单号不存在';
        return view;
      }
      view.storeName = app.storeName;
      if (!app.submitted) {
        view.reason = '未找到对应开票申请';
        return view;
      }
      var target = (app.lines || []).filter(function (itemLine) { return itemLine.kind === row.kind; })[0];
      if (!target) {
        view.reason = '开票项目不存在';
        return view;
      }
      view.amount = formatMoney(target.amount);
      view.lineId = target.id;
      if (target.status === 'invoiced') {
        view.result = 'skip';
        view.reason = '对应明细已开票，请通过重新上传进行替换';
        return view;
      }
      view.result = 'ok';
      view.reason = '';
      return view;
    });
  }

  function commitImport(fileNames) {
    var rows = previewImport(fileNames);
    var data = load();
    var ok = 0;
    var fail = 0;
    var skip = 0;
    var grouped = {};
    rows.forEach(function (row) {
      if (row.result === 'skip') {
        skip += 1;
        return;
      }
      if (row.result !== 'ok') {
        fail += 1;
        return;
      }
      if (!grouped[row.lineId]) grouped[row.lineId] = [];
      grouped[row.lineId].push(row);
    });
    Object.keys(grouped).forEach(function (lineId) {
      var batch = grouped[lineId];
      var found = findLine(data, lineId);
      if (!found || found.line.status === 'invoiced') {
        batch.forEach(function (row) {
          row.result = 'skip';
          row.reason = '对应明细已开票，请通过重新上传进行替换';
          skip += 1;
        });
        return;
      }
      applyFiles(found.line, batch.map(function (row) { return row.fileName; }), data.operator || OPERATOR);
      ok += batch.length;
    });
    save(data);
    return { total: rows.length, ok: ok, fail: fail, skip: skip, rows: rows };
  }

  function listLines() {
    var rows = [];
    load().apps.forEach(function (app) {
      if (!app.submitted) return;
      (app.lines || []).forEach(function (itemLine) {
        rows.push({ app: clone(app), line: clone(itemLine) });
      });
    });
    return rows;
  }

  function escHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function invoiceFileName(app, itemLine, file) {
    if (file && file.fileName) return file.fileName;
    if (itemLine && itemLine.fileName) return itemLine.fileName;
    return ((app && app.subOrderNo) || 'invoice') + '_' + kindLabel(itemLine && itemLine.kind) + '.pdf';
  }

  function invoiceText(app, itemLine, file) {
    return [
      '发票文件占位',
      '开票项目：' + kindLabel(itemLine && itemLine.kind),
      '文件名称：' + invoiceFileName(app, itemLine, file)
    ].join('\n');
  }

  function previewFiles(itemLine, file) {
    if (file) return [file];
    var files = lineFiles(itemLine);
    if (files.length) return files;
    return [{ fileName: '' }];
  }

  function invoicePreviewHtml(app, itemLine, file) {
    var kind = kindLabel(itemLine && itemLine.kind);
    return previewFiles(itemLine, file).map(function (item) {
      var name = invoiceFileName(app, itemLine, item.fileName ? item : null);
      return (
        '<div class="pi-file-ph">' +
        '<div class="pi-file-ph__paper" aria-hidden="true"><b>发票</b><span>' + escHtml(kind) + '</span></div>' +
        '<div class="pi-file-ph__name">' + escHtml(name) + '</div>' +
        '<p class="pi-file-ph__note">此处预览财务上传的' + escHtml(kind) + '发票。当前为占位，不含真实发票文件。</p>' +
        '</div>'
      );
    }).join('');
  }

  function downloadOne(app, itemLine, file) {
    var blob = new Blob(['\ufeff' + invoiceText(app, itemLine, file)], { type: 'text/plain;charset=utf-8' });
    var a = global.document.createElement('a');
    var name = invoiceFileName(app, itemLine, file).replace(/\.[^.]+$/, '') + '.txt';
    a.href = URL.createObjectURL(blob);
    a.download = name;
    global.document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function downloadInvoiceFile(app, itemLine, file) {
    var files = previewFiles(itemLine, file);
    files.forEach(function (item, index) {
      setTimeout(function () { downloadOne(app, itemLine, item.fileName ? item : null); }, index * 250);
    });
  }

  function asset(file) {
    var path = (global.location && global.location.pathname) || '';
    if (/\/store-app\//i.test(path)) return '../../user-app/assets/' + file;
    if (/\/MDM\//i.test(path)) return '../user-app/assets/' + file;
    if (/\/user-app\//i.test(path)) return '../assets/' + file;
    return '../user-app/assets/' + file;
  }

  function toUaOrder(app) {
    var payable = round2((app.goodsPaid || 0) + (app.freightPaid || 0));
    return {
      orderNo: app.subOrderNo,
      status: app.orderStatus || 'completed',
      createdAt: app.orderedAt || app.completedAt,
      paidAt: app.paidAt || app.completedAt,
      completedAt: app.completedAt,
      goodsTotal: app.goodsPaid,
      freight: app.freightPaid,
      freightRefunded: app.freightRefund,
      payable: payable,
      payLabel: '¥' + payable.toFixed(2),
      payMethod: '微信支付',
      from: 'restock.html',
      fulfillType: 'express',
      splitKind: 'express',
      supplierName: app.supplierName,
      storeId: app.storeId,
      invoiceDemo: true,
      invoice: app.profile && (app.reserved || app.submitted) ? {
        type: 'electronic', title: app.profile.title, email: app.email || ''
      } : { type: 'none', title: '', email: '' },
      splitGroupId: app.parentOrderNo || '',
      items: (app.items || []).map(function (row) {
        return {
          name: row.name,
          spec: row.spec,
          qty: row.qty,
          price: row.price,
          img: '../assets/' + row.img
        };
      })
    };
  }

  function ensureUaOrders() {
    if (!global.UaOrdersStore || !global.UaOrdersStore.upsert || !global.UaOrdersStore.list) return;
    var path = (global.location && global.location.pathname) || '';
    var onList = /restock-orders\.html/i.test(path);
    var onDetail = /restock-order-detail\.html/i.test(path);
    if (!onList && !onDetail) return;
    var queryNo = '';
    try {
      queryNo = new URLSearchParams(global.location.search).get('orderNo') || '';
    } catch (e) {
      queryNo = '';
    }
    var have = {};
    (global.UaOrdersStore.list() || []).forEach(function (order) {
      if (order && order.orderNo) have[order.orderNo] = order;
    });
    load().apps.slice().reverse().forEach(function (app) {
      var existing = have[app.subOrderNo];
      if (existing) {
        // Correct only the previously generated fixture, preserving subsequent order operations.
        if (app.subOrderNo === 'JH2026121204792' && existing.invoiceDemo &&
            existing.status === 'completed' && existing.completedAt === '2026-12-12 16:18:24') {
          global.UaOrdersStore.upsert(Object.assign({}, existing, {
            status: 'pending_accept', completedAt: '',
            invoice: { type: 'electronic', title: app.profile.title, email: app.email || '' }
          }));
        }
        return;
      }
      if (onList && app.storeId !== CURRENT_STORE) return;
      if (!onList && app.storeId !== CURRENT_STORE && app.subOrderNo !== queryNo) return;
      global.UaOrdersStore.upsert(toUaOrder(app));
      have[app.subOrderNo] = 1;
    });
  }

  function reset() {
    try {
      global.localStorage.removeItem(KEY);
    } catch (e) {
      /* ignore */
    }
    return load();
  }

  global.LfPurchaseInvoice = {
    KEY: KEY,
    currentStoreId: function () { return CURRENT_STORE; },
    operator: function () { return (load().operator || OPERATOR); },
    load: load,
    get: get,
    apps: apps,
    amounts: amounts,
    overall: overall,
    locked: locked,
    progress: progress,
    finishedAt: finishedAt,
    kindLabel: kindLabel,
    statusLabel: statusLabel,
    blockMessage: blockMessage,
    canApply: canApply,
    validateProfile: validateProfile,
    storeProfile: storeProfile,
    submit: submit,
    reserveFromCheckout: reserveFromCheckout,
    activateReservations: activateReservations,
    lineFiles: lineFiles,
    upload: function (lineId, fileName) { return setLineFile(lineId, fileName, 'upload'); },
    replace: function (lineId, fileName) { return setLineFile(lineId, fileName, 'replace'); },
    previewImport: previewImport,
    commitImport: commitImport,
    listLines: listLines,
    invoiceText: invoiceText,
    invoicePreviewHtml: invoicePreviewHtml,
    downloadInvoiceFile: downloadInvoiceFile,
    asset: asset,
    formatMoney: formatMoney,
    yuan: yuan,
    ensureUaOrders: ensureUaOrders,
    reset: reset
  };

  ensureUaOrders();
})(window);
