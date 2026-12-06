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
        title: '客诉责任',
        amount: 80,
        orderNo: '612965464912',
        billNo: 'CF' + dayTime(0, '09:05:00').slice(0, 10).replace(/-/g, '') + '003',
        reason: '商品变质客诉成立，按责任扣款',
        time: dayTime(0, '09:05:00')
      }
    ];
  }

  /** 佣金：只取已清分入账（已结算）的门店明细，待结算金额还会变，不进本次确认。 */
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
      list.push({
        id: 'CM-M-' + seq,
        kind: 'commission',
        subject: '平台佣金',
        title: goods[i % goods.length] + ' * 1 共1件商品',
        amount: Math.round((1.2 + (i % 17) * 0.35) * 100) / 100,
        orderNo: String(612965480000 + i),
        billNo: String(612965480000 + i),
        reason: '',
        contact: names[i % names.length],
        paid: Math.round((12 + (i % 23) * 3.5) * 100) / 100,
        refund: 0,
        time: dayTime(-(i % 28), '1' + (i % 8) + ':' + minute + ':' + second)
      });
    }
    var penalties = [
      { title: '履约超时', amount: 50, reason: '订单超时未核销，按加盟合同约定扣款' },
      { title: '商品少发', amount: 20, reason: '实收短斤，按处罚单扣回差价' },
      { title: '客诉责任', amount: 80, reason: '商品问题客诉成立，按责任扣款' }
    ];
    for (i = 0; i < 12; i++) {
      var spec = penalties[i % penalties.length];
      var no = String(i + 1);
      if (no.length < 2) no = '0' + no;
      list.push({
        id: 'PN-M-' + no,
        kind: 'penalty',
        subject: spec.title,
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
    return sourceItems().filter(function (it) {
      return !records[it.id];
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

  function subjectGroups() {
    var map = {};
    var order = [];
    session.bill.forEach(function (it) {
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
    var net = netAmount();
    var netClass = net < 0 ? 'is-out' : 'is-in';
    var netSign = net < 0 ? '-' : '+';
    var skipped = skippedCount();
    var disputes = disputeCount();
    return (
      '<p class="ua-wd-rc__lead">截至当前未确认的账按科目汇总。确认这张对账单即可，不用逐笔点。某一笔有问题，点进明细单写说明并上传图片。确认后可在工作台基础工具的对账记录查看。</p>' +
      '<section class="ua-wd-rc-sum">' +
        '<div class="ua-wd-rc-sum__title">科目对账单</div>' +
        '<div class="ua-wd-rc-sum__no">' + esc(session.billNo) + '</div>' +
        '<div class="ua-wd-rc-sum__row"><span>截止时间</span><b>' + esc(session.cutoff) + '</b></div>' +
        '<div class="ua-wd-rc-sum__row"><span>未确认</span><b>' + session.bill.length + ' 笔</b></div>' +
        '<div class="ua-wd-rc-sum__row"><span>合计</span><b class="' + netClass + '">' + netSign + '¥' + money(Math.abs(net)) + '</b></div>' +
        (skipped ? '<p class="ua-wd-rc-sum__skip">已确认过的 ' + skipped + ' 笔不再出现。</p>' : '') +
        (disputes ? '<p class="ua-wd-rc-sum__skip">已标异议 ' + disputes + ' 笔，确认时其余明细一并记为无误。</p>' : '') +
      '</section>' +
      '<div class="ua-wd-rc-subs">' +
        '<div class="ua-wd-rc-subs__head"><span>科目</span><span>金额</span></div>' +
        groups.map(renderSubjectRow).join('') +
      '</div>'
    );
  }

  function renderDetailItem(it) {
    var rec = recordOf(it.id);
    var isPenalty = it.kind === 'penalty';
    var meta = isPenalty
      ? '处罚单 ' + esc(it.billNo) + '<br>关联订单 ' + esc(it.orderNo) + '<br>' + esc(it.reason) + '<br>' + esc(it.time)
      : '订单 ' + esc(it.orderNo) + (it.contact ? ' · ' + esc(it.contact) : '') +
        '<br>实付 ¥' + money(it.paid) + '<br>清分入账 ' + esc(it.time);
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
        '<div class="ua-wd-rc-item__meta">' + meta + '</div>' +
        action +
      '</article>'
    );
  }

  function renderDetails() {
    var lines = session.bill.filter(function (it) { return subjectKey(it) === session.subjectKey; });
    var pages = Math.max(1, Math.ceil(lines.length / PAGE_SIZE));
    if (session.page > pages) session.page = pages;
    if (session.page < 1) session.page = 1;
    var start = (session.page - 1) * PAGE_SIZE;
    var slice = lines.slice(start, start + PAGE_SIZE);
    var amount = 0;
    var kind = lines[0] ? lines[0].kind : 'commission';
    lines.forEach(function (it) { amount += Number(it.amount) || 0; });
    amount = Math.round(amount * 100) / 100;
    var pager = pages > 1
      ? '<div class="ua-wd-rc-pager">' +
          '<button type="button" data-rc-page="-1"' + (session.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
          '<span>' + session.page + ' / ' + pages + '</span>' +
          '<button type="button" data-rc-page="1"' + (session.page >= pages ? ' disabled' : '') + '>下一页</button>' +
        '</div>'
      : '';
    return (
      '<p class="ua-wd-rc__lead">' + esc(session.subjectKey) + '明细单，共 ' + lines.length + ' 笔。只标有问题的笔，其余跟科目对账单一起确认。</p>' +
      '<section class="ua-wd-rc-sum">' +
        '<div class="ua-wd-rc-sum__row"><span>' + esc(session.subjectKey) + '</span>' + signedMoney(kind, amount) + '</div>' +
        '<div class="ua-wd-rc-sum__row"><span>本页</span><b>' + (start + 1) + '-' + (start + slice.length) + ' / ' + lines.length + '</b></div>' +
      '</section>' +
      '<div class="ua-wd-rc-list">' + slice.map(renderDetailItem).join('') + '</div>' +
      pager
    );
  }

  function render() {
    var host = $('wdRcBody');
    var title = $('wdRcTitle');
    if (title) title.textContent = session.view === 'details' ? '明细单' : '科目对账单';
    var keepTop = host && session.keepScroll ? host.scrollTop : 0;
    if (host) host.innerHTML = session.view === 'details' ? renderDetails() : renderSubjects();
    var progress = $('wdRcProgress');
    var next = $('wdRcNext');
    var disputes = disputeCount();
    if (progress) {
      progress.textContent = disputes
        ? '已标异议 ' + disputes + ' 笔，确认后其余 ' + (session.bill.length - disputes) + ' 笔记为无误'
        : '共 ' + session.bill.length + ' 笔，确认后全部记为无误';
    }
    if (next) next.disabled = !session.bill.length;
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
    var pending = pendingItems();
    if (!pending.length) {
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
    session.page = 1;
    show();
  }

  function onBack() {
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
      confirmedAt: formatNow(),
      lineCount: session.bill.length,
      net: netAmount(),
      subjects: subjectGroups().map(function (group) {
        return { key: group.key, kind: group.kind, count: group.count, amount: group.amount };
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
    var subjectBtn = e.target.closest('[data-rc-subject]');
    if (subjectBtn) {
      session.subjectKey = subjectBtn.getAttribute('data-rc-subject');
      session.view = 'details';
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
      '<p class="ua-wd-rc-demo__hint">先出科目对账单，一次确认。明细单只用来核对和标异议。本月首次含约两百笔。</p>' +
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
    mountDemo();
    var back = $('wdRcBack');
    if (back) back.addEventListener('click', onBack);
    var next = $('wdRcNext');
    if (next) next.addEventListener('click', pass);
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
