/**
 * 门店提现对账档案（丰银宝与后台共用）
 *
 * 门店确认科目对账单后写入一张已确认对账单。
 * 明细上的图文异议写成待处理案件，后台审核后把处理结果写回，丰银宝对账记录可见。
 */
(function (global) {
  var KEY = 'lf_store_reconcile_archive_v1';
  var H5_DEMO_KEY = 'lf_store_reconcile_h5_demo_v1';

  var STATUS_TEXT = {
    pending: '待处理',
    accepted: '已采纳',
    rejected: '已驳回'
  };

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatNow(d) {
    d = d || new Date();
    return (
      d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
    );
  }

  function shot(title, line) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200">' +
      '<rect width="100%" height="100%" fill="#fff7ef"/>' +
      '<rect x="16" y="16" width="288" height="168" rx="8" fill="#fff" stroke="#ffd7b8"/>' +
      '<text x="32" y="64" font-size="18" fill="#222" font-family="sans-serif">' + title + '</text>' +
      '<text x="32" y="104" font-size="14" fill="#888" font-family="sans-serif">' + line + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function seed() {
    return {
      seeded: true,
      bills: [
        {
          id: 'BILL-SEED-03',
          billNo: 'RC20261203091500',
          storeName: '悠悠生鲜超市',
          cutoff: '2026-12-03 09:15:00',
          confirmedAt: '2026-12-03 09:16:22',
          lineCount: 26,
          net: 418.6,
          subjects: [
            { key: '平台佣金', kind: 'commission', count: 26, amount: 418.6 }
          ]
        },
        {
          id: 'BILL-SEED-02',
          billNo: 'RC20261202114000',
          storeName: '悠悠生鲜超市',
          cutoff: '2026-12-02 11:40:00',
          confirmedAt: '2026-12-02 11:41:08',
          lineCount: 31,
          net: 186.4,
          subjects: [
            { key: '平台佣金', kind: 'commission', count: 28, amount: 266.4 },
            { key: '履约超时', kind: 'penalty', count: 2, amount: 50 },
            { key: '商品少发', kind: 'penalty', count: 1, amount: 30 }
          ]
        },
        {
          id: 'BILL-SEED-01',
          billNo: 'RC20261128093000',
          storeName: '悠悠生鲜超市',
          cutoff: '2026-11-28 09:30:00',
          confirmedAt: '2026-11-28 09:31:12',
          lineCount: 42,
          net: 860.5,
          subjects: [
            { key: '平台佣金', kind: 'commission', count: 40, amount: 960.5 },
            { key: '客诉责任', kind: 'penalty', count: 2, amount: 100 }
          ]
        }
      ],
      cases: [
        {
          id: 'YY20261202001',
          billId: 'BILL-SEED-02',
          billNo: 'RC20261202114000',
          storeName: '悠悠生鲜超市',
          subject: '商品少发',
          title: '商品少发',
          kind: 'penalty',
          amount: 30,
          orderNo: '612965464910',
          lineNo: 'CF20261201002',
          text: '实收重量和处罚单不一致，附现场称重照片。',
          images: [
            { name: '称重照片.jpg', url: shot('称重照片', '实收 380g') }
          ],
          status: 'pending',
          result: '',
          reviewer: '',
          reviewedAt: '',
          createdAt: '2026-12-02 11:41:08'
        },
        {
          id: 'YY20261128001',
          billId: 'BILL-SEED-01',
          billNo: 'RC20261128093000',
          storeName: '悠悠生鲜超市',
          subject: '客诉责任',
          title: '客诉责任',
          kind: 'penalty',
          amount: 80,
          orderNo: '612965464912',
          lineNo: 'CF20261120003',
          text: '扣款金额和合同约定不一致。',
          images: [
            { name: '合同条款.jpg', url: shot('合同条款', '约定扣款 50 元') }
          ],
          status: 'accepted',
          result: '已核对合同，本笔多扣 30 元，将在下一结算周期冲回。',
          resultImages: [
            { name: '合同核对.jpg', url: shot('合同核对', '多扣 30 元') }
          ],
          reviewer: '财务 / caiwu',
          reviewedAt: '2026-11-29 11:20:00',
          createdAt: '2026-11-28 09:31:12'
        }
      ]
    };
  }

  function copyImages(list) {
    return (list || []).map(function (img) {
      return { name: img.name || '图片', url: img.url || '' };
    }).filter(function (img) {
      return img.url;
    }).slice(0, 3);
  }

  function ensureThread(item) {
    if (!item) return item;
    if (item.thread && item.thread.length) return item;
    var thread = [{
      role: 'store',
      text: item.text || '',
      images: copyImages(item.images),
      at: item.createdAt || ''
    }];
    if (item.result) {
      thread.push({
        role: 'official',
        text: item.result,
        images: copyImages(item.resultImages),
        status: item.status === 'rejected' ? 'rejected' : 'accepted',
        reviewer: item.reviewer || '',
        at: item.reviewedAt || ''
      });
    }
    item.thread = thread;
    return item;
  }

  function attachDemoOfficialImage(item) {
    if (!item || item.id !== 'YY20261128001') return false;
    if (item.result !== '已核对合同，本笔多扣 30 元，将在下一结算周期冲回。') return false;
    var demo = [{ name: '合同核对.jpg', url: shot('合同核对', '多扣 30 元') }];
    var threadHas = item.thread && item.thread.some(function (msg) {
      return msg.role === 'official' && msg.images && msg.images.length;
    });
    if ((item.resultImages && item.resultImages.length) || threadHas) return false;
    item.resultImages = demo;
    if (item.thread) {
      item.thread.forEach(function (msg) {
        if (msg.role === 'official' && msg.text === item.result && !(msg.images && msg.images.length)) {
          msg.images = demo.slice();
        }
      });
    }
    return true;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || !parsed.seeded || !Array.isArray(parsed.bills) || !Array.isArray(parsed.cases)) {
        parsed = seed();
        localStorage.setItem(KEY, JSON.stringify(parsed));
      }
      var changed = false;
      parsed.cases.forEach(function (item) {
        if (attachDemoOfficialImage(item)) changed = true;
        if (!item.thread || !item.thread.length) {
          ensureThread(item);
          changed = true;
        }
      });
      if (changed) localStorage.setItem(KEY, JSON.stringify(parsed));
      return parsed;
    } catch (e) {
      return seed();
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function byTimeDesc(list, field) {
    return list.slice().sort(function (a, b) {
      return String(b[field] || '').localeCompare(String(a[field] || ''));
    });
  }

  function listBills() {
    return byTimeDesc(load().bills, 'confirmedAt');
  }

  function listCases() {
    return byTimeDesc(load().cases, 'createdAt');
  }

  function casesOf(billId) {
    return listCases().filter(function (item) {
      return item.billId === billId;
    });
  }

  function getBill(id) {
    var bills = load().bills;
    for (var i = 0; i < bills.length; i++) {
      if (bills[i].id === id) return bills[i];
    }
    return null;
  }

  function getCase(id) {
    var cases = load().cases;
    for (var i = 0; i < cases.length; i++) {
      if (cases[i].id === id) return cases[i];
    }
    return null;
  }

  function addConfirmedBill(spec) {
    spec = spec || {};
    var data = load();
    var exists = data.bills.some(function (bill) { return bill.billNo === spec.billNo; });
    if (exists) return { ok: false, message: '这张对账单已保存' };
    var billId = 'BILL-' + Date.now();
    var now = spec.confirmedAt || formatNow();
    data.bills.unshift({
      id: billId,
      billNo: spec.billNo || '',
      storeName: spec.storeName || '门店',
      cutoff: spec.cutoff || now,
      confirmedAt: now,
      lineCount: Number(spec.lineCount) || 0,
      net: Math.round((Number(spec.net) || 0) * 100) / 100,
      merchantNo: spec.merchantNo || '',
      subjects: (spec.subjects || []).map(function (row) {
        return {
          key: row.key,
          kind: row.kind,
          count: Number(row.count) || 0,
          amount: Math.round((Number(row.amount) || 0) * 100) / 100
        };
      }),
      lines: (spec.lines || []).map(function (row) {
        return {
          id: row.id || '',
          kind: row.kind || '',
          subject: row.subject || '',
          title: row.title || '',
          amount: Math.round((Number(row.amount) || 0) * 100) / 100,
          orderNo: row.orderNo || '',
          billNo: row.billNo || '',
          reason: row.reason || '',
          contact: row.contact || '',
          paid: Math.round((Number(row.paid) || 0) * 100) / 100,
          time: row.time || ''
        };
      })
    });
    (spec.disputes || []).forEach(function (item, index) {
      var seq = String(data.cases.length + 1);
      while (seq.length < 3) seq = '0' + seq;
      data.cases.unshift({
        id: 'YY' + now.replace(/\D/g, '').slice(0, 8) + seq + index,
        billId: billId,
        billNo: spec.billNo || '',
        storeName: spec.storeName || '门店',
        subject: item.subject || '',
        title: item.title || '',
        kind: item.kind || '',
        amount: Math.round((Number(item.amount) || 0) * 100) / 100,
        orderNo: item.orderNo || '',
        lineNo: item.lineNo || '',
        text: item.text || '',
        images: (item.images || []).map(function (img) {
          return { name: img.name || '图片', url: img.url || '' };
        }),
        status: 'pending',
        result: '',
        resultImages: [],
        reviewer: '',
        reviewedAt: '',
        createdAt: now,
        thread: [{
          role: 'store',
          text: item.text || '',
          images: (item.images || []).map(function (img) {
            return { name: img.name || '图片', url: img.url || '' };
          }).filter(function (img) { return img.url; }),
          at: now
        }]
      });
    });
    save(data);
    return { ok: true, billId: billId };
  }

  function reviewCase(id, patch) {
    patch = patch || {};
    var status = patch.status === 'rejected' ? 'rejected' : 'accepted';
    var result = String(patch.result || '').trim();
    var images = copyImages(patch.images);
    if (!result) return { ok: false, message: '请填写处理说明' };
    var data = load();
    var found = null;
    data.cases.forEach(function (item) {
      if (item.id === id) found = item;
    });
    if (!found) return { ok: false, message: '找不到这张异议' };
    if (found.status !== 'pending') return { ok: false, message: '这张异议已处理，等门店回复后再处理' };
    ensureThread(found);
    var now = formatNow();
    var reviewer = patch.reviewer || '财务 / caiwu';
    found.thread.push({
      role: 'official',
      text: result,
      images: images,
      status: status,
      reviewer: reviewer,
      at: now
    });
    found.status = status;
    found.result = result;
    found.resultImages = images;
    found.reviewer = reviewer;
    found.reviewedAt = now;
    save(data);
    return { ok: true, item: found };
  }

  function replyCase(id, patch) {
    patch = patch || {};
    var text = String(patch.text || '').trim();
    var images = copyImages(patch.images);
    if (!text) return { ok: false, message: '请填写回复' };
    var data = load();
    var found = null;
    data.cases.forEach(function (item) {
      if (item.id === id) found = item;
    });
    if (!found) return { ok: false, message: '找不到这张异议' };
    if (found.status === 'pending') return { ok: false, message: '官方处理中，暂不能回复' };
    ensureThread(found);
    var now = formatNow();
    found.thread.push({
      role: 'store',
      text: text,
      images: images,
      at: now
    });
    found.status = 'pending';
    found.text = text;
    found.images = images;
    save(data);
    return { ok: true, item: found };
  }

  function h5Demo() {
    try {
      return localStorage.getItem(H5_DEMO_KEY) === 'empty' ? 'empty' : 'show';
    } catch (e) {
      return 'show';
    }
  }

  function setH5Demo(mode) {
    localStorage.setItem(H5_DEMO_KEY, mode === 'empty' ? 'empty' : 'show');
  }

  function visibleBills() {
    if (h5Demo() === 'empty') return [];
    return listBills();
  }

  global.StoreReconcileArchive = {
    STATUS_TEXT: STATUS_TEXT,
    listBills: listBills,
    listCases: listCases,
    casesOf: casesOf,
    getBill: getBill,
    getCase: getCase,
    addConfirmedBill: addConfirmedBill,
    reviewCase: reviewCase,
    replyCase: replyCase,
    h5Demo: h5Demo,
    setH5Demo: setH5Demo,
    visibleBills: visibleBills,
    formatNow: formatNow
  };
})(window);
