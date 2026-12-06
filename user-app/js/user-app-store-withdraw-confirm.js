/**
 * 提现前对账确认
 *
 * 门店每次点提现，生成截至当前时刻的科目对账单和明细单：
 * - 科目对账单按科目汇总（平台佣金、各类处罚），确认一次即可
 * - 明细单按科目点开核对；只对有问题的笔标异议，不用逐笔点「无误」
 * - 确认对账单时，未标异议的明细一并记为已确认
 * 已确认过的下次不再出现。不改清分、不改可提现余额；确认与本次提现金额无关。
 * 一个月内首次提现明细可能有几百笔，仍只确认这张科目对账单。
 */
(function (global) {
  var STORE_KEY = 'lf_store_wd_reconcile_v1';

  var PAGE_SIZE = 20;
  var session = {
    bill: [],
    cutoff: '',
    billNo: '',
    draftId: '',
    draftText: '',
    draftImages: [],
    view: 'subjects',
    subjectKey: '',
    page: 1,
    onPass: null,
    onCancel: null
  };

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function formatNow(d) {
    d = d || new Date();
    return formatDate(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function dayTime(offset, time) {
    var d = new Date();
    d.setDate(d.getDate() + offset);
    return formatDate(d) + ' ' + time;
  }

  function money(n) {
    return Number(n || 0).toFixed(2);
  }

  function moneyDoc(n) {
    var num = Math.round(Number(n || 0) * 100) / 100;
    var neg = num < 0;
    var parts = Math.abs(num).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + '¥ ' + parts[0] + '.' + parts[1];
  }

  function lineLabel(group) {
    var key = group.key || '';
    if (key === '全部') return '全部';
    if (group.kind === 'commission') return '销售佣金';
    if (key === '履约超时') return '履约扣款';
    if (key === '商品少发') return '少发扣款';
    if (key === '客诉责任') return '客诉扣款';
    if (key.indexOf('扣款') >= 0) return key;
    return key ? key + '扣款' : '扣款';
  }

  function storeMeta() {
    var wallet = window.StoreWalletDemo;
    var snap = wallet && typeof wallet.snapshot === 'function' ? wallet.snapshot() : null;
    return {
      name: (snap && snap.storeName) || '悠悠生鲜超市',
      code: (snap && snap.merchantNo) || ''
    };
  }

  function lastConfirmedCutoff() {
    var archive = window.StoreReconcileArchive;
    if (!archive || typeof archive.visibleBills !== 'function') return '';
    var latest = '';
    archive.visibleBills().forEach(function (bill) {
      var cut = String((bill && bill.cutoff) || '');
      if (cut > latest) latest = cut;
    });
    return latest;
  }

  function periodLabel() {
    var cut = lastConfirmedCutoff();
    if (!cut) return '截至当前';
    return cut.slice(5, 16) + ' 之后';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function $(id) {
    return document.getElementById(id);
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return { mode: 'mixed', records: {} };
      return {
        mode: parsed.mode || 'mixed',
        records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {}
      };
    } catch (e) {
      return { mode: 'mixed', records: {} };
    }
  }

  function saveStore(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  /** 处罚单：原型演示数据。清分逻辑不产出处罚，提现确认只读取未确认的单。 */
  function penaltyItems() {
    return [
      {
        id: 'PN-DEMO-01',
        kind: 'penalty',
        settleState: 'posted',
        title: '履约超时',
        amount: 50,
        orderNo: '612965464904',
        billNo: 'CF' + dayTime(-2, '10:16:00').slice(0, 10).replace(/-/g, '') + '001',
        reason: '自提订单超时未核销，按加盟合同约定扣款',
        time: dayTime(-2, '10:16:00')
      },
      {
        id: 'PN-DEMO-02',
        kind: 'penalty',
        settleState: 'posted',
        title: '商品少发',
        amount: 30,
        orderNo: '612965464910',
        billNo: 'CF' + dayTime(-1, '15:42:00').slice(0, 10).replace(/-/g, '') + '002',
        reason: '实收短斤，按处罚单扣回差价',
        time: dayTime(-1, '15:42:00')
      },
      {
        id: 'PN-DEMO-03',
        kind: 'penalty',
        settleState: 'posted',
        title: '客诉责任',
        amount: 80,
        orderNo: '612965464912',
        billNo: 'CF' + dayTime(0, '09:05:00').slice(0, 10).replace(/-/g, '') + '003',
        reason: '商品变质客诉成立，按责任扣款',
        time: dayTime(0, '09:05:00')
      }
    ];
  }

  /** 佣金：只取已结算、金额已锁定的明细。待结算仍有售后，金额还会变，不进对账单。 */
  function commissionItems() {
    var biz = global.StoreAppBizOrders;
    if (!biz || typeof biz.listStoreClearing !== 'function') return [];
    return biz.listStoreClearing().filter(function (order) {
      if (!order || order.settleStatus !== '已结算') return false;
      var amt = typeof biz.earnedCommission === 'function' ? biz.earnedCommission(order) : Number(order.commission) || 0;
      return amt > 0;
    }).map(function (order) {
      var amt = biz.earnedCommission(order);
      return {
        id: 'CM-' + order.id,
        kind: 'commission',
        settleState: 'posted',
        title: order.goods || '佣金明细',
        amount: amt,
        orderNo: order.id,
        billNo: order.id,
        reason: '',
        contact: order.contact || order.nick || '',
        paid: Number(order.paid) || 0,
        refund: Number(order.refund) || 0,
        time: order.settleTime && order.settleTime !== '-' ? order.settleTime : order.payTime || ''
      };
    });
  }

  function sortByTime(items) {
    return items.slice().sort(function (a, b) {
      return String(b.time).localeCompare(String(a.time));
    });
  }

  /**
   * 本月首次提现的演示量：真实清分样例只有几笔，这里另造一个月的未确认明细，
   * 用来验收「几百笔也只确认一张科目对账单」。不写入经营中心订单。
   */
  function monthItems() {
    var goods = ['黄瓜 500g', '冰糖橙 2kg', '西兰花 400g', '车厘子 500g', '番茄 500g', '鸡蛋 30枚', '牛奶 1L', '苹果 3kg'];
    var names = ['陈禾', '马文博', '孙宁', '郑兰', '周琪', '李哲'];
    var list = [];
    var i;
    for (i = 0; i < 186; i++) {
      var seq = String(i + 1);
      while (seq.length < 3) seq = '0' + seq;
      var minute = String(i % 60);
      var second = String((i * 7) % 60);
      if (minute.length < 2) minute = '0' + minute;
      if (second.length < 2) second = '0' + second;
      var paid = Math.round((128 + (i % 19) * 22) * 100) / 100;
      var rate = 0.08 + (i % 5) * 0.01;
      list.push({
        id: 'CM-M-' + seq,
        kind: 'commission',
        subject: '平台佣金',
        settleState: 'posted',
        title: goods[i % goods.length] + ' * 1 共1件商品',
        amount: Math.round(paid * rate * 100) / 100,
        orderNo: String(612965480000 + i),
        billNo: String(612965480000 + i),
        reason: '',
        contact: names[i % names.length],
        paid: paid,
        refund: 0,
        time: dayTime(-(i % 28), '1' + (i % 8) + ':' + minute + ':' + second)
      });
    }
    var penalties = [
      { title: '履约超时', amount: 50, reason: '订单超时未核销，按加盟合同约定扣款' },
      { title: '商品少发', amount: 20, reason: '实收短斤，按处罚单扣回差价' },
      { title: '客诉责任', amount: 80, reason: '商品问题客诉成立，按责任扣款' }
    ];
    for (i = 0; i < 3; i++) {
      var spec = penalties[i % penalties.length];
      var no = String(i + 1);
      if (no.length < 2) no = '0' + no;
      list.push({
        id: 'PN-M-' + no,
        kind: 'penalty',
        subject: spec.title,
        settleState: 'posted',
        title: spec.title,
        amount: spec.amount,
        orderNo: String(612965480000 + i * 15),
        billNo: 'CF' + dayTime(-(i % 20), '09:00:00').slice(0, 10).replace(/-/g, '') + no,
        reason: spec.reason,
        time: dayTime(-(i % 20), '09:' + (no) + ':00')
      });
    }
    return sortByTime(list);
  }

  function baseItems() {
    return sortByTime(commissionItems().map(function (it) {
      it.subject = '平台佣金';
      return it;
    }).concat(penaltyItems().map(function (it) {
      it.subject = it.title || '处罚扣款';
      return it;
    })));
  }

  function itemsForMode(mode) {
    if (mode === 'month') return monthItems();
    var items = baseItems();
    if (mode === 'commission') return items.filter(function (it) { return it.kind === 'commission'; });
    if (mode === 'penalty') return items.filter(function (it) { return it.kind === 'penalty'; });
    return items;
  }

  function sourceItems() {
    return itemsForMode(loadStore().mode);
  }

  function pendingItems() {
    var store = loadStore();
    var records = store.records || {};
    var cut = lastConfirmedCutoff();
    return sourceItems().filter(function (it) {
      if (records[it.id]) return false;
      if (!isPosted(it)) return false;
      if (cut && String(it.time || '') <= cut) return false;
      return true;
    });
  }

  function skippedCount() {
    var store = loadStore();
    var records = store.records || {};
    var onBill = {};
    session.bill.forEach(function (it) {
      onBill[it.id] = true;
    });
    return sourceItems().filter(function (it) {
      return !!records[it.id] && !onBill[it.id];
    }).length;
  }

  function recordOf(id) {
    var store = loadStore();
    return (store.records && store.records[id]) || null;
  }

  function writeRecord(id, status, feedback, images) {
    var store = loadStore();
    store.records[id] = {
      status: status,
      feedback: feedback || '',
      images: (images || []).map(function (img) {
        return { name: img.name || '图片', url: img.url || '' };
      }),
      at: formatNow()
    };
    saveStore(store);
  }

  function photoHtml(images, removable) {
    if (!images || !images.length) return '';
    return '<div class="ua-wd-rc-photos">' + images.map(function (img, index) {
      return (
        '<span class="ua-wd-rc-photo">' +
          '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '">' +
          (removable ? '<button type="button" data-rc-rm-img="' + index + '" aria-label="删除图片">×</button>' : '') +
        '</span>'
      );
    }).join('') + '</div>';
  }

  function readDisputeImage(file, done) {
    if (!file || !/^image\//i.test(file.type)) {
      done('请上传图片');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      done('单张图片不能超过 5MB');
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () { done('图片读取失败'); };
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var edge = Math.max(img.width, img.height) || 1;
        var scale = Math.min(1, 720 / edge);
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        var url = canvas.toDataURL('image/jpeg', 0.6);
        if (url.length > 180000) {
          done('图片太大，请换一张');
          return;
        }
        done(null, { name: file.name || '图片.jpg', url: url });
      };
      img.onerror = function () { done('图片读取失败'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function seedForMode(mode, items) {
    var records = {};
    var now = formatNow();
    if (mode === 'none') {
      items.forEach(function (it) {
        records[it.id] = { status: 'ok', feedback: '', at: now };
      });
    } else if (mode === 'partial') {
      var comm = null;
      var pen = null;
      items.forEach(function (it) {
        if (!comm && it.kind === 'commission') comm = it;
        if (!pen && it.kind === 'penalty') pen = it;
      });
      if (comm) records[comm.id] = { status: 'ok', feedback: '', at: now };
      if (pen) records[pen.id] = { status: 'dispute', feedback: '扣款金额和合同约定不一致', at: now };
    }
    return records;
  }

  function applyDemo(mode) {
    var next = mode || 'mixed';
    saveStore({
      mode: next,
      records: seedForMode(next, itemsForMode(next))
    });
    global.location.reload();
  }

  function subjectKey(it) {
    return it.subject || (it.kind === 'commission' ? '平台佣金' : it.title || '处罚扣款');
  }

  function isPosted(it) {
    return !it || it.settleState !== 'pending';
  }

  function subjectGroups() {
    var map = {};
    var order = [];
    session.bill.forEach(function (it) {
      if (!isPosted(it)) return;
      var key = subjectKey(it);
      if (!map[key]) {
        map[key] = { key: key, kind: it.kind, count: 0, amount: 0, dispute: 0 };
        order.push(key);
      }
      var group = map[key];
      group.count += 1;
      group.amount = Math.round((group.amount + (Number(it.amount) || 0)) * 100) / 100;
      var rec = recordOf(it.id);
      if (rec && rec.status === 'dispute') group.dispute += 1;
    });
    order.sort(function (a, b) {
      var ak = map[a].kind === 'commission' ? 0 : 1;
      var bk = map[b].kind === 'commission' ? 0 : 1;
      if (ak !== bk) return ak - bk;
      return map[b].amount - map[a].amount;
    });
    return order.map(function (key) { return map[key]; });
  }

  function statusGroups() {
    var map = {};
    var order = [];
    session.bill.forEach(function (it) {
      var state = isPosted(it) ? 'posted' : 'pending';
      var id = subjectKey(it) + '|' + state;
      if (!map[id]) {
        map[id] = { key: subjectKey(it), kind: it.kind, state: state, count: 0, amount: 0 };
        order.push(id);
      }
      var group = map[id];
      group.count += 1;
      group.amount = Math.round((group.amount + (Number(it.amount) || 0)) * 100) / 100;
    });
    order.sort(function (a, b) {
      var ga = map[a];
      var gb = map[b];
      var ak = ga.kind === 'commission' ? 0 : 1;
      var bk = gb.kind === 'commission' ? 0 : 1;
      if (ak !== bk) return ak - bk;
      if (ga.state !== gb.state) return ga.state === 'posted' ? -1 : 1;
      return gb.amount - ga.amount;
    });
    return order.map(function (id) { return map[id]; });
  }

  function tabList() {
    var map = {};
    var order = [];
    session.bill.forEach(function (it) {
      var key = subjectKey(it);
      if (!map[key]) {
        map[key] = { key: key, kind: it.kind };
        order.push(key);
      }
    });
    order.sort(function (a, b) {
      var ak = map[a].kind === 'commission' ? 0 : 1;
      var bk = map[b].kind === 'commission' ? 0 : 1;
      if (ak !== bk) return ak - bk;
      return a.localeCompare(b, 'zh');
    });
    var tabs = order.map(function (key) { return map[key]; });
    if (tabs.length) tabs.unshift({ key: '全部', kind: '' });
    return tabs;
  }

  function disputeCount() {
    var n = 0;
    session.bill.forEach(function (it) {
      var rec = recordOf(it.id);
      if (rec && rec.status === 'dispute') n += 1;
    });
    return n;
  }

  function netAmount() {
    var n = 0;
    session.bill.forEach(function (it) {
      if (!isPosted(it)) return;
      var amt = Number(it.amount) || 0;
      n += it.kind === 'penalty' ? -amt : amt;
    });
    return Math.round(n * 100) / 100;
  }

  function signedMoney(kind, amount) {
    var n = Number(amount) || 0;
    if (kind === 'penalty') return '<b class="is-out">-¥' + money(n) + '</b>';
    return '<b class="is-in">+¥' + money(n) + '</b>';
  }

  function renderSubjectRow(group) {
    var dispute = group.dispute
      ? '<em class="ua-wd-rc-sub__dispute">含 ' + group.dispute + ' 笔异议</em>'
      : '';
    return (
      '<button type="button" class="ua-wd-rc-sub" data-rc-subject="' + esc(group.key) + '">' +
        '<span class="ua-wd-rc-sub__main">' +
          '<span class="ua-wd-rc-sub__name">' + esc(group.key) + '</span>' +
          '<span class="ua-wd-rc-sub__meta">' + group.count + ' 笔' + dispute + '</span>' +
        '</span>' +
        signedMoney(group.kind, group.amount) +
        '<span class="ua-wd-rc-sub__go">明细</span>' +
      '</button>'
    );
  }

  function renderSubjects() {
    var groups = subjectGroups();
    var meta = storeMeta();
    var net = netAmount();
    var income = 0;
    var deduct = 0;
    groups.forEach(function (group) {
      if (group.kind === 'penalty') deduct += group.amount;
      else income += group.amount;
    });
    income = Math.round(income * 100) / 100;
    deduct = Math.round(deduct * 100) / 100;
    var day = session.cutoff ? String(session.cutoff).slice(0, 10) : '';
    var disputes = disputeCount();
    var skipped = skippedCount();
    var warn = '生成结算单后、打款前为待结款，金额已锁定，可计入本次应结。待结算仍有售后，不在这张单上。已确认的不会再出现。有问题的，点明细打开那一条写说明。';
    if (disputes) warn += '已标异议 ' + disputes + ' 笔。';
    if (skipped) warn += '已确认过的 ' + skipped + ' 笔不再出现。';
    var lines = groups.map(function (group) {
      return (
        '<div class="ua-wd-ntc__line">' +
          '<span class="ua-wd-ntc__name">' + esc(lineLabel(group)) + '</span>' +
          '<em class="ua-wd-ntc__note"></em>' +
          '<b>' + moneyDoc(group.kind === 'penalty' ? -group.amount : group.amount) + '</b>' +
        '</div>'
      );
    }).join('');
    var rows = statusGroups().filter(function (group) { return group.state === 'posted'; }).map(function (group) {
      var due = moneyDoc(group.kind === 'penalty' ? -group.amount : group.amount);
      return (
        '<tr>' +
          '<td>' + esc(lineLabel(group)) + '</td>' +
          '<td><em class="ua-wd-st is-due">待结款</em></td>' +
          '<td>' + group.count + '</td>' +
          '<td>' + (group.kind === 'penalty' ? '—' : moneyDoc(group.amount)) + '</td>' +
          '<td>' + (group.kind === 'penalty' ? moneyDoc(group.amount) : '—') + '</td>' +
          '<td>' + due + '</td>' +
          '<td><button type="button" class="ua-wd-ntc__more" data-rc-subject="' + esc(group.key) + '">明细</button></td>' +
        '</tr>'
      );
    }).join('');
    return (
      '<article class="ua-wd-ntc">' +
        '<h2 class="ua-wd-ntc__title">对账单</h2>' +
        '<p class="ua-wd-ntc__sub">本周期未对账</p>' +
        '<div class="ua-wd-ntc__meta">' +
          '<div>' +
            '<p><span>对账单号</span><b>' + esc(session.billNo) + '</b></p>' +
            '<p><span>生成日期</span><b>' + esc(day) + '</b></p>' +
            '<p><span>账期</span><b>' + esc(periodLabel()) + '</b></p>' +
          '</div>' +
          '<div>' +
            '<p><span>门店编码</span><b>' + esc(meta.code || '—') + '</b></p>' +
            '<p><span>门店名称</span><b>' + esc(meta.name) + '</b></p>' +
          '</div>' +
        '</div>' +
        '<div class="ua-wd-ntc__hero">本次应结金额<span>' + moneyDoc(net) + '</span></div>' +
        '<p class="ua-wd-ntc__aside">以上为待结款，生成结算单后至打款前，金额可统计。</p>' +
        '<div class="ua-wd-ntc__lines">' +
          lines +
          '<div class="ua-wd-ntc__line is-total">' +
            '<span class="ua-wd-ntc__name">应结净额</span>' +
            '<em class="ua-wd-ntc__note"></em>' +
            '<b>' + moneyDoc(net) + '</b>' +
          '</div>' +
        '</div>' +
        '<div class="ua-wd-ntc__entry"><button type="button" data-rc-open>查看明细</button></div>' +
        '<div class="ua-wd-ntc__table-wrap">' +
        '<table class="ua-wd-ntc__table">' +
          '<thead><tr><th>项目</th><th>状态</th><th>笔数</th><th>收入</th><th>扣款</th><th>应结</th><th></th></tr></thead>' +
          '<tbody>' + rows +
            '<tr class="is-total">' +
              '<td>总计</td>' +
              '<td>待结款</td>' +
              '<td>' + session.bill.filter(isPosted).length + '</td>' +
              '<td>' + moneyDoc(income) + '</td>' +
              '<td>' + (deduct ? moneyDoc(deduct) : '—') + '</td>' +
              '<td>' + moneyDoc(net) + '</td>' +
              '<td></td>' +
            '</tr>' +
          '</tbody>' +
        '</table>' +
        '</div>' +
        '<p class="ua-wd-ntc__warn">' + esc(warn) + '</p>' +
      '</article>'
    );
  }

  function renderLineRow(it) {
    var badge = '<em class="ua-wd-st is-due">待结款</em>';
    var rec = recordOf(it.id);
    var flag = rec && rec.status === 'dispute' ? '<em class="ua-wd-rc-line__flag">有异议</em>' : '';
    return (
      '<button type="button" class="ua-wd-rc-line" data-rc-line="' + esc(it.id) + '">' +
        '<span class="ua-wd-rc-line__main">' +
          '<span class="ua-wd-rc-line__title">' + esc(it.title) + '</span>' +
          '<span class="ua-wd-rc-line__meta">' + badge + flag + esc(it.time) + '</span>' +
        '</span>' +
        signedMoney(it.kind, it.amount) +
      '</button>'
    );
  }

  function renderDetails() {
    var tabs = tabList();
    if (!session.subjectKey || !tabs.some(function (tab) { return tab.key === session.subjectKey; })) {
      session.subjectKey = '全部';
    }
    var lines = session.bill.filter(function (it) {
      if (!isPosted(it)) return false;
      return session.subjectKey === '全部' || subjectKey(it) === session.subjectKey;
    });
    var pages = Math.max(1, Math.ceil(lines.length / PAGE_SIZE));
    if (session.page > pages) session.page = pages;
    if (session.page < 1) session.page = 1;
    var start = (session.page - 1) * PAGE_SIZE;
    var slice = lines.slice(start, start + PAGE_SIZE);
    var tabHtml = tabs.map(function (tab) {
      var on = tab.key === session.subjectKey ? ' is-active' : '';
      return '<button type="button" class="ua-wd-rc-tab' + on + '" data-rc-tab="' + esc(tab.key) + '">' +
        esc(lineLabel(tab)) + '</button>';
    }).join('');
    var pager = pages > 1
      ? '<div class="ua-wd-rc-pager">' +
          '<button type="button" data-rc-page="-1"' + (session.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
          '<span>' + session.page + ' / ' + pages + '</span>' +
          '<button type="button" data-rc-page="1"' + (session.page >= pages ? ' disabled' : '') + '>下一页</button>' +
        '</div>'
      : '';
    return (
      '<div class="ua-wd-rc-tabs">' + tabHtml + '</div>' +
      '<p class="ua-wd-rc__lead">共 ' + lines.length + ' 笔，点一条查看详情。</p>' +
      '<div class="ua-wd-rc-list">' + slice.map(renderLineRow).join('') + '</div>' +
      pager
    );
  }

  function renderLine() {
    var it = null;
    session.bill.forEach(function (row) {
      if (row.id === session.lineId) it = row;
    });
    if (!it) return '<p class="ua-wd-rc__lead">找不到这一笔</p>';
    var rec = recordOf(it.id);
    var badge = '<em class="ua-wd-st is-due">待结款</em>';
    var facts = '<p class="ua-wd-rc__lead">生成结算单后、打款前为待结款，金额已锁定，计入本次应结。</p>';
    var rows = [
      ['状态', badge],
      ['金额', signedMoney(it.kind, it.amount)],
      [it.kind === 'penalty' ? '处罚单' : '订单', esc(it.billNo || it.orderNo)]
    ];
    if (it.kind === 'penalty') rows.push(['关联订单', esc(it.orderNo)]);
    if (it.contact) rows.push(['顾客', esc(it.contact)]);
    if (it.kind !== 'penalty') rows.push(['实付', '¥' + money(it.paid)]);
    if (it.reason) rows.push(['说明', esc(it.reason)]);
    rows.push(['时间', esc(it.time)]);
    var body = rows.map(function (row) {
      return '<div class="ua-wd-rc-fact"><span>' + row[0] + '</span><b>' + row[1] + '</b></div>';
    }).join('');
    var action = '';
    if (rec && rec.status === 'dispute') {
      action =
        '<p class="ua-wd-rc-item__done is-dispute">已提交异议</p>' +
        '<p class="ua-wd-rc-item__quote">' + esc(rec.feedback) + '</p>' +
        photoHtml(rec.images, false) +
        '<p class="ua-wd-rc-item__quote">处理结果可在工作台基础工具的对账记录查看。</p>';
    } else if (session.draftId === it.id) {
      var count = (session.draftImages || []).length;
      action =
        '<div class="ua-wd-rc-item__feedback">' +
          '<textarea id="wdRcFeedback" maxlength="200" placeholder="请说明这笔哪里不对">' + esc(session.draftText || '') + '</textarea>' +
          photoHtml(session.draftImages, true) +
          (count < 3
            ? '<label class="ua-wd-rc-upload">添加图片<input type="file" id="wdRcFile" accept="image/*" hidden></label>' +
              '<p class="ua-wd-rc-upload__tip">可上传凭证，最多 3 张</p>'
            : '') +
          '<p class="ua-wd-rc-item__err" id="wdRcFeedbackErr" hidden>请先填写异议说明</p>' +
          '<button type="button" class="ua-wd-rc-item__submit" data-rc-submit="' + esc(it.id) + '">提交异议</button>' +
        '</div>';
    } else {
      action = '<button type="button" class="ua-wd-rc-item__flag" data-rc-dispute="' + esc(it.id) + '">有异议</button>';
    }
    return (
      '<article class="ua-wd-rc-item">' +
        '<div class="ua-wd-rc-item__top">' +
          '<span class="ua-wd-rc-item__title">' + esc(it.title) + '</span>' +
          signedMoney(it.kind, it.amount) +
        '</div>' +
        facts +
        body +
        action +
      '</article>'
    );
  }

  function render() {
    var host = $('wdRcBody');
    var title = $('wdRcTitle');
    if (title) {
      title.textContent = session.view === 'line' ? '详情' : session.view === 'details' ? '明细' : '';
    }
    var keepTop = host && session.keepScroll ? host.scrollTop : 0;
    if (host) {
      host.innerHTML = session.view === 'line'
        ? renderLine()
        : session.view === 'details' ? renderDetails() : renderSubjects();
    }
    var progress = $('wdRcProgress');
    var next = $('wdRcNext');
    var disputes = disputeCount();
    var postedCount = session.bill.filter(isPosted).length;
    if (progress) {
      progress.hidden = session.view === 'subjects';
      progress.textContent = session.view === 'subjects' ? '' : (disputes
        ? '已标异议 ' + disputes + ' 笔，确认后其余待结款记为无误'
        : '待结款 ' + postedCount + ' 笔，确认后记为无误');
    }
    if (next) {
      next.disabled = !session.bill.filter(isPosted).length;
      next.textContent = session.manual ? '确认对账单' : '确认并继续';
    }
    if (host) host.scrollTop = keepTop;
    session.keepScroll = false;
  }

  function hide() {
    var layer = $('wdReconcile');
    if (layer) layer.hidden = true;
  }

  function show() {
    var layer = $('wdReconcile');
    if (layer) layer.hidden = false;
    render();
  }

  function open(opts) {
    opts = opts || {};
    session.onPass = opts.onPass || null;
    session.onCancel = opts.onCancel || null;
    session.manual = !!opts.manual;
    var pending = pendingItems();
    if (!pending.some(isPosted)) {
      if (session.manual) {
        window.alert('上一周期到现在没有待结款');
        if (session.onCancel) session.onCancel();
        return;
      }
      if (session.onPass) session.onPass();
      return;
    }
    var now = new Date();
    session.bill = pending;
    session.cutoff = formatNow(now);
    session.billNo = 'RC' + formatDate(now).replace(/-/g, '') + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
    session.draftId = '';
    session.draftText = '';
    session.draftImages = [];
    session.view = 'subjects';
    session.subjectKey = '';
    session.lineId = '';
    session.page = 1;
    show();
  }

  function onBack() {
    if (session.view === 'line') {
      session.view = 'details';
      session.draftId = '';
      render();
      return;
    }
    if (session.view === 'details') {
      session.view = 'subjects';
      session.draftId = '';
      session.page = 1;
      render();
      return;
    }
    cancel();
  }

  function cancel() {
    hide();
    if (session.onCancel) session.onCancel();
  }

  function confirmRest() {
    var store = loadStore();
    var now = formatNow();
    session.bill.forEach(function (it) {
      if (!isPosted(it)) return;
      var rec = store.records[it.id];
      if (rec && rec.status === 'dispute') return;
      if (!rec) {
        store.records[it.id] = { status: 'ok', feedback: '', at: now };
      }
    });
    saveStore(store);
    return store;
  }

  function storeName() {
    var wallet = window.StoreWalletDemo;
    if (wallet && typeof wallet.snapshot === 'function') {
      var snap = wallet.snapshot();
      if (snap && snap.storeName) return snap.storeName;
    }
    return '悠悠生鲜超市';
  }

  function publishBill() {
    var archive = window.StoreReconcileArchive;
    if (!archive || typeof archive.addConfirmedBill !== 'function') return;
    var saved = loadStore();
    var disputes = [];
    session.bill.forEach(function (it) {
      var rec = saved.records[it.id];
      if (!rec || rec.status !== 'dispute') return;
      disputes.push({
        subject: subjectKey(it),
        title: it.title,
        kind: it.kind,
        amount: it.amount,
        orderNo: it.orderNo,
        lineNo: it.billNo,
        text: rec.feedback,
        images: rec.images || []
      });
    });
    archive.addConfirmedBill({
      billNo: session.billNo,
      cutoff: session.cutoff,
      storeName: storeName(),
      merchantNo: storeMeta().code,
      confirmedAt: formatNow(),
      lineCount: session.bill.filter(isPosted).length,
      net: netAmount(),
      subjects: subjectGroups().map(function (group) {
        return { key: group.key, kind: group.kind, count: group.count, amount: group.amount };
      }),
      lines: session.bill.filter(isPosted).map(function (it) {
        return {
          id: it.id,
          kind: it.kind,
          subject: subjectKey(it),
          title: it.title,
          amount: it.amount,
          orderNo: it.orderNo,
          billNo: it.billNo,
          reason: it.reason,
          contact: it.contact,
          paid: it.paid,
          time: it.time
        };
      }),
      disputes: disputes
    });
  }

  function pass() {
    if (!session.bill.length) return;
    if (session.draftId) {
      var box = $('wdRcFeedback');
      var text = box ? String(box.value || '').trim() : session.draftText;
      var hasImage = session.draftImages && session.draftImages.length;
      if (text || hasImage) {
        var err = $('wdRcFeedbackErr');
        if (err) {
          err.hidden = false;
          err.textContent = '请先提交这笔异议，或清空说明和图片后再确认对账';
        }
        return;
      }
    }
    confirmRest();
    publishBill();
    renderMine();
    hide();
    if (session.onPass) session.onPass();
  }

  function openViewer(url) {
    var viewer = $('wdRcViewer');
    var img = $('wdRcViewerImg');
    if (!viewer || !img) return;
    img.src = url;
    viewer.hidden = false;
  }

  function onBodyClick(e) {
    if (e.target.id === 'wdRcViewer' || e.target.closest('[data-rc-viewer-close]')) {
      var viewer = $('wdRcViewer');
      if (viewer) viewer.hidden = true;
      return;
    }
    var photo = e.target.closest('.ua-wd-rc-photo img');
    if (photo) {
      openViewer(photo.src);
      return;
    }
    var removeBtn = e.target.closest('[data-rc-rm-img]');
    if (removeBtn) {
      var index = Number(removeBtn.getAttribute('data-rc-rm-img'));
      session.draftImages.splice(index, 1);
      var field = $('wdRcFeedback');
      if (field) session.draftText = field.value;
      session.keepScroll = true;
      render();
      return;
    }
    var openBtn = e.target.closest('[data-rc-open]');
    if (openBtn) {
      session.subjectKey = '全部';
      session.view = 'details';
      session.lineId = '';
      session.page = 1;
      session.draftId = '';
      render();
      return;
    }
    var tabBtn = e.target.closest('[data-rc-tab]');
    if (tabBtn) {
      session.subjectKey = tabBtn.getAttribute('data-rc-tab');
      session.view = 'details';
      session.lineId = '';
      session.page = 1;
      session.draftId = '';
      render();
      return;
    }
    var lineBtn = e.target.closest('[data-rc-line]');
    if (lineBtn) {
      session.lineId = lineBtn.getAttribute('data-rc-line');
      session.view = 'line';
      session.draftId = '';
      render();
      return;
    }
    var subjectBtn = e.target.closest('[data-rc-subject]');
    if (subjectBtn) {
      session.subjectKey = subjectBtn.getAttribute('data-rc-subject');
      session.view = 'details';
      session.lineId = '';
      session.page = 1;
      session.draftId = '';
      render();
      return;
    }
    var pageBtn = e.target.closest('[data-rc-page]');
    if (pageBtn && !pageBtn.disabled) {
      session.page += Number(pageBtn.getAttribute('data-rc-page')) || 0;
      session.draftId = '';
      render();
      return;
    }
    var disputeBtn = e.target.closest('[data-rc-dispute]');
    if (disputeBtn) {
      var nextId = disputeBtn.getAttribute('data-rc-dispute');
      if (session.draftId !== nextId) {
        session.draftText = '';
        session.draftImages = [];
      }
      session.draftId = nextId;
      session.keepScroll = true;
      render();
      var box = $('wdRcFeedback');
      if (box) box.focus();
      return;
    }
    var submitBtn = e.target.closest('[data-rc-submit]');
    if (submitBtn) {
      var note = $('wdRcFeedback');
      var feedback = note ? String(note.value || '').trim() : '';
      var err = $('wdRcFeedbackErr');
      if (!feedback) {
        if (err) err.hidden = false;
        if (note) note.focus();
        return;
      }
      writeRecord(submitBtn.getAttribute('data-rc-submit'), 'dispute', feedback, session.draftImages);
      session.draftId = '';
      session.draftText = '';
      session.draftImages = [];
      session.keepScroll = true;
      render();
    }
  }

  function onFileChange(e) {
    var input = e.target;
    if (!input || input.id !== 'wdRcFile' || !input.files || !input.files[0]) return;
    var file = input.files[0];
    var note = $('wdRcFeedback');
    if (note) session.draftText = note.value;
    if (session.draftImages.length >= 3) return;
    readDisputeImage(file, function (message, image) {
      if (message) {
        var err = $('wdRcFeedbackErr');
        if (err) {
          err.hidden = false;
          err.textContent = message;
        }
        return;
      }
      session.draftImages.push(image);
      session.keepScroll = true;
      render();
    });
  }

  function billsHref(billId) {
    var params = new URLSearchParams(window.location.search);
    var from = params.get('from') || 'store-app';
    var href = 'store-reconcile.html?from=' + encodeURIComponent(from) + '&return=withdraw';
    if (billId) href += '&bill=' + encodeURIComponent(billId);
    return href;
  }

  function renderMine() {
    var host = document.getElementById('wdBills');
    if (!host) return;
    var archive = window.StoreReconcileArchive;
    var bills = archive && typeof archive.visibleBills === 'function' ? archive.visibleBills() : [];
    var cut = lastConfirmedCutoff();
    var note = cut
      ? '已确认到 ' + cut + '。再点提现，或到对账记录生成，都只带这之后还没确认的账。'
      : '还没有已确认的对账单。确认后会出现在这里和对账记录里。';
    var list = bills.slice(0, 3).map(function (bill) {
      var net = Number(bill.net) || 0;
      var sign = net < 0 ? '-' : '';
      return (
        '<a class="ua-wd-bills__item" href="' + billsHref(bill.id) + '">' +
          '<span><b>' + esc(bill.billNo) + '</b><em>已确认 · ' + esc(bill.confirmedAt) + '</em></span>' +
          '<strong>' + sign + '¥' + money(Math.abs(net)) + '</strong>' +
        '</a>'
      );
    }).join('');
    if (!list) list = '<p class="ua-wd-bills__empty">确认后的对账单会出现在这里。</p>';
    host.innerHTML =
      '<div class="ua-wd-bills__head"><span>对账单</span><a href="' + billsHref('') + '">对账记录</a></div>' +
      '<p class="ua-wd-bills__note">' + esc(note) + '</p>' +
      list;
  }

  function mountDemo() {
    if (document.getElementById('wdRcDemo')) return;
    var store = loadStore();
    var panel = document.createElement('div');
    panel.id = 'wdRcDemo';
    panel.className = 'ua-rg-demo ua-wd-rc-demo';
    panel.innerHTML =
      '<div class="ua-rg-demo__title">提现对账验收开关</div>' +
      '<label class="ua-rg-demo__row">待确认范围' +
        '<select id="wdRcDemoMode">' +
          '<option value="mixed">佣金和处罚</option>' +
          '<option value="month">本月首次</option>' +
          '<option value="commission">仅佣金</option>' +
          '<option value="penalty">仅处罚</option>' +
          '<option value="partial">部分已确认</option>' +
          '<option value="none">已全部确认</option>' +
        '</select>' +
      '</label>' +
      '<p class="ua-wd-rc-demo__hint">先出对账单，一次确认。已确认的不再进入下一张。明细只用来核对和标异议。</p>' +
      '<button type="button" class="ua-rg-demo__apply" id="wdRcDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var select = $('wdRcDemoMode');
    if (select) select.value = store.mode || 'mixed';
    var apply = $('wdRcDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        applyDemo(select ? select.value : 'mixed');
      });
    }
  }

  function bind() {
    renderMine();
    mountDemo();
    var back = $('wdRcBack');
    if (back) back.addEventListener('click', onBack);
    var next = $('wdRcNext');
    if (next) next.addEventListener('click', pass);
    var cancelBtn = $('wdRcCancel');
    if (cancelBtn) cancelBtn.addEventListener('click', cancel);
    var body = $('wdRcBody');
    if (body) {
      body.addEventListener('click', onBodyClick);
      body.addEventListener('input', function (e) {
        if (!e.target || e.target.id !== 'wdRcFeedback') return;
        session.draftText = e.target.value;
        var err = $('wdRcFeedbackErr');
        if (err && String(e.target.value || '').trim()) err.hidden = true;
      });
      body.addEventListener('change', onFileChange);
    }
    if (!$('wdRcViewer')) {
      var viewer = document.createElement('div');
      viewer.id = 'wdRcViewer';
      viewer.className = 'ua-wd-rc-viewer';
      viewer.hidden = true;
      viewer.innerHTML = '<button type="button" data-rc-viewer-close aria-label="关闭">×</button><img id="wdRcViewerImg" alt="异议凭证">';
      var shell = document.querySelector('.ua-wd-page');
      (shell || document.body).appendChild(viewer);
      viewer.addEventListener('click', function (e) {
        if (e.target === viewer || e.target.closest('[data-rc-viewer-close]')) viewer.hidden = true;
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }

  global.StoreWithdrawConfirm = {
    open: open,
    pendingCount: function () {
      return pendingItems().length;
    }
  };
})(window);
