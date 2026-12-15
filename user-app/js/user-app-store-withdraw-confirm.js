/**
 * 提现前对账确认
 *
 * 门店每次点提现，生成截至当前时刻的对账单和明细：
 * - 全部待结款佣金，以及需要确认的账户出入金（不含提现）
 * - 充值、退款、保证金入账、保证金补缴、进货支付、异议补款不进对账单：用户自己发起，或只是账户之间划拨
 * - 收入：直播佣金、商城佣金、POS收入；退货退款回退已经清分的佣金
 * - 佣金或收入结款入金后，RBF 按这笔收入生成还款单并冻结。已冻结、已扣款都要确认
 * - 同一笔确认过后，状态再变也不再确认。例如冻结时确认过，打款后不再出现
 * - 本次确认金额 = 待结款佣金 + 入金 − 出金 − 收入异议。已冻结的还款单只确认，不进净额
 * - RBF 还款单任何状态都不能异议。可对对应的收入或佣金异议
 * - 收入异议的冻结 = 这笔收入 − 对应 RBF 还款。可提 = 收入/佣金 − 还款冻结
 * - 扣款有异议时，确认金额不减这笔扣款
 * - 只有自提单经过门店，门店不发货，没有少发扣款
 * 确认一次即可。只对有问题的笔标异议。不改清分。
 * 收入异议，以及还没确认的对账单金额，都从可提现里冻结。确认对账单后，未确认的那部分才解冻。
 * 同一张单、同一范围、同一金额，当天点提现只提示一次：先提示几秒，再进入对账单。
 * 确认后提示「对账单确认完毕，将返回提现页」，几秒后回到提现页，不立刻进入支付密码。
 * 取消不生成对账单，也不出现在对账记录里。下一周期内容变了，或换了一天，再提示一次。
 * 当天已提示过的，用可提现下方的「去确认」继续对账。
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
    onCancel: null,
    manual: false,
    guide: false,
    stay: false,
    openedKey: ''
  };
  var guideTimer = 0;
  var GUIDE_SECONDS = 3;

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

  /** 演示时间不能晚于当前，否则账期会标到还没到的钟点。 */
  function occurredAt(offset, clock) {
    var text = dayTime(offset, clock);
    var now = formatNow();
    if (text > now) text = dayTime(offset - 1, clock);
    if (text > now) return now;
    return text;
  }

  function clockLabel(text) {
    return String(text || '').slice(5, 16);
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
    if (key === '直播佣金' || key === '商城佣金' || key === 'POS收入' || key === '佣金回退' || key === '门店承担') return key;
    if (key === '履约超时') return '履约扣款';
    if (key === '商品少发') return '少发扣款';
    if (key === '客诉责任') return '客诉扣款';
    if (key.indexOf('扣款') >= 0 || key.indexOf('收入') >= 0 || key.indexOf('佣金') >= 0) return key;
    return key || '其他';
  }

  function subjectRank(key, kind) {
    var order = ['直播佣金', '商城佣金', 'POS收入', '佣金回退', '门店承担', 'RBF还款'];
    var index = order.indexOf(key);
    if (index >= 0) return index;
    if (kind === 'commission' || kind === 'pos') return 20;
    return 40;
  }

  function storeMeta() {
    var wallet = window.StoreWalletDemo;
    var snap = wallet && typeof wallet.snapshot === 'function' ? wallet.snapshot() : null;
    return {
      name: (snap && snap.storeName) || '悠悠生鲜超市',
      code: (snap && snap.merchantNo) || ''
    };
  }

  /** 账期取这张单上最早一笔，到生成对账单的时刻。 */
  function periodLabel() {
    var start = '';
    var end = String(session.cutoff || '');
    (session.bill || []).forEach(function (it) {
      var time = String((it && it.time) || '');
      if (!time) return;
      if (!start || time < start) start = time;
      if (time > end) end = time;
    });
    if (start && end) return clockLabel(start) + ' 至 ' + clockLabel(end);
    if (end) return '截至 ' + clockLabel(end);
    return '截至当前';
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
      if (!parsed || typeof parsed !== 'object') return { mode: 'due', records: {}, seen: null };
      var mode = parsed.mode === 'none' ? 'none' : 'due';
      var records = parsed.records && typeof parsed.records === 'object' ? parsed.records : {};
      var seen = parsed.seen && typeof parsed.seen === 'object' ? parsed.seen : null;
      if (parsed.mode !== 'none' && parsed.mode !== 'due') {
        records = {};
        seen = null;
        saveStore({ mode: mode, records: records, seen: null });
      }
      return { mode: mode, records: records, seen: seen };
    } catch (e) {
      return { mode: 'due', records: {}, seen: null };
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
   * 待确认对账单的演示明细。门店只经手自提，不发货，所以没有少发。
   * 收入是直播佣金、商城佣金和 POS 收款。
   * 退货退款会回退已经清分的佣金；责任方是门店时，由门店承担。
   * 不写入经营中心订单。
   */
  function monthItems() {
    var goods = ['黄瓜 500g', '冰糖橙 2kg', '西兰花 400g', '车厘子 500g', '番茄 500g', '鸡蛋 30枚', '牛奶 1L', '苹果 3kg'];
    var names = ['陈禾', '马文博', '孙宁', '郑兰', '周琪', '李哲'];
    var list = [];
    function pushIncome(spec) {
      var i;
      for (i = 0; i < spec.count; i++) {
        var minute = String(i % 60);
        var second = String((i * 7) % 60);
        if (minute.length < 2) minute = '0' + minute;
        if (second.length < 2) second = '0' + second;
        var paid = Math.round((spec.paidBase + (i % spec.paidMod) * spec.paidInc) * 100) / 100;
        var amount = spec.rate
          ? Math.round(paid * (spec.rate + (i % 4) * 0.01) * 100) / 100
          : paid;
        var seq = String(i + 1);
        while (seq.length < 3) seq = '0' + seq;
        list.push({
          id: spec.prefix + seq,
          kind: spec.kind,
          subject: spec.subject,
          channel: spec.channel,
          settleState: spec.settleState || 'posted',
          title: spec.kind === 'pos' ? 'POS收款' : goods[i % goods.length] + ' * 1 共1件商品',
          amount: amount,
          orderNo: String(spec.orderBase + i),
          billNo: String(spec.orderBase + i),
          reason: '',
          contact: names[i % names.length],
          paid: paid,
          refund: 0,
          time: occurredAt(-(i % 28), spec.hour + ':' + minute + ':' + second)
        });
      }
    }
    pushIncome({
      count: 72, prefix: 'LV-', kind: 'commission', subject: '直播佣金', channel: '直播',
      paidBase: 96, paidMod: 15, paidInc: 18, rate: 0.08, orderBase: 612965510000, hour: '19'
    });
    pushIncome({
      count: 48, prefix: 'ML-', kind: 'commission', subject: '商城佣金', channel: '商城',
      paidBase: 72, paidMod: 13, paidInc: 14, rate: 0.08, orderBase: 612965520000, hour: '14'
    });
    pushIncome({
      count: 20, prefix: 'POS-', kind: 'pos', subject: 'POS收入', channel: 'POS',
      paidBase: 46, paidMod: 11, paidInc: 12, rate: 0, orderBase: 880026000000, hour: '11'
    });
    var backs = [
      { subject: '佣金回退', amount: 36.8, channel: '直播', reason: '用户退货退款，回退已经清分的佣金' },
      { subject: '佣金回退', amount: 22.4, channel: '商城', reason: '用户退款，回退已经清分的佣金' },
      { subject: '佣金回退', amount: 18.6, channel: '商城', reason: '用户退货退款，回退已经清分的佣金' },
      { subject: '门店承担', amount: 68, channel: '直播', reason: '用户退货退款，责任方为门店，由门店承担' },
      { subject: '门店承担', amount: 42.5, channel: '商城', reason: '用户退款，责任方为门店，由门店承担' }
    ];
    backs.forEach(function (spec, i) {
      var no = String(i + 1);
      if (no.length < 2) no = '0' + no;
      list.push({
        id: (spec.subject === '佣金回退' ? 'CB-' : 'BR-') + no,
        kind: 'penalty',
        subject: spec.subject,
        channel: spec.channel,
        settleState: 'posted',
        title: spec.subject,
        amount: spec.amount,
        orderNo: String(612965530000 + i * 17),
        billNo: 'SH' + occurredAt(-(i + 1), '10:00:00').slice(0, 10).replace(/-/g, '') + no,
        reason: spec.reason,
        contact: names[i % names.length],
        paid: 0,
        time: occurredAt(-(i + 1), '10:' + no + ':00')
      });
    });
    pushIncome({
      count: 6, prefix: 'LV-S-', kind: 'commission', subject: '直播佣金', channel: '直播',
      paidBase: 80, paidMod: 5, paidInc: 10, rate: 0.08, orderBase: 612965540000, hour: '20',
      settleState: 'settled'
    });
    pushIncome({
      count: 4, prefix: 'ML-S-', kind: 'commission', subject: '商城佣金', channel: '商城',
      paidBase: 64, paidMod: 4, paidInc: 8, rate: 0.08, orderBase: 612965550000, hour: '16',
      settleState: 'settled'
    });
    pushIncome({
      count: 3, prefix: 'POS-S-', kind: 'pos', subject: 'POS收入', channel: 'POS',
      paidBase: 58, paidMod: 3, paidInc: 14, rate: 0, orderBase: 880026100000, hour: '09',
      settleState: 'settled'
    });
    list.push({
      id: 'CB-S-01',
      kind: 'penalty',
      subject: '佣金回退',
      channel: '直播',
      settleState: 'settled',
      title: '佣金回退',
      amount: 15.2,
      orderNo: '612965560000',
      billNo: 'SH' + occurredAt(-6, '10:00:00').slice(0, 10).replace(/-/g, '') + '11',
      reason: '用户退货退款，回退已经清分的佣金。这笔已经结款，尚未确认',
      contact: names[0],
      paid: 0,
      time: occurredAt(-6, '10:20:00')
    });
    list.push({
      id: 'BR-S-01',
      kind: 'penalty',
      subject: '门店承担',
      channel: '商城',
      settleState: 'settled',
      title: '门店承担',
      amount: 26,
      orderNo: '612965560017',
      billNo: 'SH' + occurredAt(-8, '10:00:00').slice(0, 10).replace(/-/g, '') + '12',
      reason: '用户退款，责任方为门店，由门店承担。这笔已经结款，尚未确认',
      contact: names[1],
      paid: 0,
      time: occurredAt(-8, '10:40:00')
    });
    return sortByTime(list);
  }

  /** 用户自己发起，或只在门店账户之间划拨，不需要确认。 */
  var SKIP_CONFIRM_SUBJECTS = {
    '充值': true,
    '退款': true,
    '保证金入账': true,
    '保证金补缴': true,
    '进货支付': true,
    '异议补款': true
  };
  /** 销售佣金并进直播、商城；售后扣款并进门店承担；店庆补贴暂不确认。 */
  var HIDDEN_CONFIRM_SUBJECTS = {
    '销售佣金': true,
    '平台佣金': true,
    '佣金结算': true,
    '售后扣款': true,
    '其他(店庆补贴)': true
  };

  function needsConfirmSubject(subject) {
    var raw = String(subject || '');
    var name = raw.replace(/[()（）]/g, '');
    /* 店庆补贴等「其他」不是对账单科目，和 PC 对账单确认同一份名单。 */
    if (!name || name.indexOf('其他') === 0) return false;
    if (SKIP_CONFIRM_SUBJECTS[raw] || SKIP_CONFIRM_SUBJECTS[name]) return false;
    if (HIDDEN_CONFIRM_SUBJECTS[raw] || HIDDEN_CONFIRM_SUBJECTS[name]) return false;
    var hidden = false;
    Object.keys(HIDDEN_CONFIRM_SUBJECTS).forEach(function (key) {
      if (String(key).replace(/[()（）]/g, '') === name) hidden = true;
    });
    return !hidden;
  }

  /** 账户明细里需要确认的入金、出金。提现不进对账单，保证金锁定也不是出金入金。 */
  function ledgerSubject(type) {
    var map = {
      '余额支付': '进货支付',
      '售后/责任类扣款': '门店承担',
      '售后赔付': '门店承担',
      '保证金补齐': '保证金补缴',
      '保证金划拨入账': '保证金入账',
      '首次充值': '充值'
    };
    return map[type] || type || '其他';
  }

  function ledgerItems() {
    var wallet = global.StoreWalletDemo;
    if (!wallet || typeof wallet.snapshot !== 'function') return [];
    var rows = (wallet.snapshot().ledgers) || [];
    var list = [];
    rows.forEach(function (row) {
      if (!row) return;
      var type = String(row.type || '');
      if (row.withdrawStatus || type === '提现申请' || type === '提现') return;
      if (row.dir !== 'in' && row.dir !== 'out') return;
      var incoming = row.dir === 'in';
      var failed = row.ledgerStatus === '失败';
      var due = row.settleTag === '待结款';
      var subject = ledgerSubject(type);
      if (!needsConfirmSubject(subject)) return;
      list.push({
        id: 'LG-' + row.id,
        kind: incoming ? (type.indexOf('佣金') >= 0 ? 'commission' : 'income') : 'penalty',
        subject: subject,
        settleState: due ? 'due' : (incoming ? 'in' : 'out'),
        skipNet: !!failed,
        title: subject,
        amount: Math.abs(Number(row.amount) || 0),
        orderNo: row.bizNo || row.id,
        billNo: row.bizNo || row.id,
        reason: row.remark || '',
        time: row.time || '',
        statusText: failed ? '失败' : (due ? '待结款' : (incoming ? '已入账' : '已出账'))
      });
    });
    return list;
  }

  /**
   * 结款入金之后，RBF 按这笔收入生成还款单。
   * 单号不变。已冻结、已扣款、已打款只是状态。确认记在单号上，状态变了也不再确认。
   */
  function rbfItems() {
    return [
      {
        id: 'RBF-L006',
        kind: 'rbf',
        subject: 'RBF还款',
        rbfStatus: '已冻结',
        title: 'RBF还款',
        amount: 200,
        sourceId: 'LG-L006',
        sourceTitle: '佣金结算',
        sourceAmount: 860.5,
        orderNo: 'CM-20260801-1102',
        billNo: 'RBF-L006',
        reason: '佣金结款入金后生成还款单，并按还款金额冻结',
        time: '2026-08-01 09:20:00'
      },
      {
        id: 'RBF-L019',
        kind: 'rbf',
        subject: 'RBF还款',
        rbfStatus: '已扣款',
        title: 'RBF还款',
        amount: 120,
        sourceId: 'LG-L019',
        sourceTitle: '佣金结算',
        sourceAmount: 428.6,
        orderNo: 'CM-20261207-1028',
        billNo: 'RBF-L019',
        reason: '还款单已从对应佣金入金中扣款',
        time: '2026-12-07 09:30:00'
      },
      {
        id: 'RBF-L007B',
        kind: 'rbf',
        subject: 'RBF还款',
        rbfStatus: '已打款',
        title: 'RBF还款',
        amount: 80,
        sourceId: 'LG-L007B',
        sourceTitle: '佣金结算',
        sourceAmount: 320,
        orderNo: 'CM-20260803-3301',
        billNo: 'RBF-L007B',
        reason: '还款已打款。冻结时已确认，本次不再列出',
        alreadyConfirmed: true,
        time: '2026-08-03 15:00:00'
      }
    ];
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
    if (mode === 'none') return [];
    return sortByTime(monthItems().concat(ledgerItems(), rbfItems()));
  }

  function sourceItems() {
    return itemsForMode(loadStore().mode);
  }

  /**
   * 待确认：待结款佣金、账户出入金、尚未确认的 RBF 还款。
   * 同一笔确认过后就不再出现。状态从已冻结变成已扣款或已打款，单号不变，也不再确认。
   */
  function pendingItems() {
    if (loadStore().mode === 'none') return [];
    return sourceItems().filter(function (it) {
      return isOnBill(it) && !isConfirmed(it) && needsConfirmSubject(it.subject);
    });
  }

  function skippedCount() {
    return 0;
  }

  function recordOf(id) {
    var store = loadStore();
    return (store.records && store.records[id]) || null;
  }

  /** 确认记在单号上。还款单状态变了，单号还是这一笔。 */
  function isConfirmed(it) {
    if (it && it.alreadyConfirmed) return true;
    var rec = it && recordOf(it.id);
    return !!(rec && (rec.status === 'ok' || rec.status === 'dispute'));
  }

  function rbfHoldOf(it) {
    if (!it || it.kind === 'rbf' || it.kind === 'penalty' || it.skipNet) return 0;
    var sum = 0;
    rbfItems().forEach(function (row) {
      if (row.sourceId !== it.id) return;
      sum += Math.abs(Number(row.amount) || 0);
    });
    return roundMoney(Math.min(Math.abs(Number(it.amount) || 0), sum));
  }

  /** 收入异议只冻还能提的部分。可提 = 收入/佣金 − 还款冻结。 */
  function disputeHold(it) {
    if (!it || it.kind === 'rbf' || it.kind === 'penalty' || it.skipNet) return 0;
    return roundMoney(Math.max(0, Math.abs(Number(it.amount) || 0) - rbfHoldOf(it)));
  }

  function lineConfirmEffect(it) {
    if (!it || !isOnBill(it) || it.skipNet) return 0;
    if (it.kind === 'rbf' && it.rbfStatus === '已冻结') return 0;
    var amt = Math.abs(Number(it.amount) || 0);
    if (it.kind === 'penalty' || (it.kind === 'rbf' && (it.rbfStatus === '已扣款' || it.rbfStatus === '已打款'))) return -amt;
    return amt;
  }

  function syncFreeze() {
    var archive = global.StoreReconcileArchive;
    if (archive && typeof archive.syncDisputeFreeze === 'function') archive.syncDisputeFreeze();
    var hold = pendingHold();
    var wallet = global.StoreWalletDemo;
    if (wallet && typeof wallet.setBillFrozen === 'function') wallet.setBillFrozen(hold.amount);
    if (global.StoreWithdrawPage && typeof global.StoreWithdrawPage.refreshBalance === 'function') {
      global.StoreWithdrawPage.refreshBalance();
    }
  }

  function writeRecord(id, status, feedback, images) {
    var store = loadStore();
    var it = null;
    session.bill.forEach(function (row) {
      if (row.id === id) it = row;
    });
    if (it && it.kind === 'rbf') return;
    var held = 0;
    if (it) held = it.kind === 'penalty' ? Math.abs(Number(it.amount) || 0) : disputeHold(it);
    store.records[id] = {
      status: status,
      feedback: feedback || '',
      images: (images || []).map(function (img) {
        return { name: img.name || '图片', url: img.url || '' };
      }),
      at: formatNow(),
      amount: held,
      kind: it ? it.kind : '',
      subject: it ? subjectKey(it) : ''
    };
    saveStore(store);
    syncFreeze();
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

  function applyDemo(mode) {
    var next = mode === 'none' ? 'none' : 'due';
    saveStore({
      mode: next,
      records: {},
      seen: null
    });
    syncFreeze();
    global.location.reload();
  }

  function subjectKey(it) {
    return it.subject || (it.kind === 'commission' ? '平台佣金' : it.title || '处罚扣款');
  }

  function billState(it) {
    if (!it || it.settleState === 'pending') return 'pending';
    if (it.kind === 'rbf') return it.rbfStatus || '已冻结';
    if (it.skipNet) return 'failed';
    if (it.settleState === 'settled') return 'settled';
    if (it.settleState === 'in') return 'in';
    if (it.settleState === 'out') return 'out';
    return 'due';
  }

  function isDue(it) {
    return billState(it) === 'due';
  }

  /** 待结算仍有售后，不进单。待结款、已入账、已出账、失败和 RBF 还款都要确认。 */
  function isOnBill(it) {
    return billState(it) !== 'pending';
  }

  /** 明细内部状态。对账单展示时再收成待结款、已结款。 */
  function rawTag(it) {
    var state = billState(it);
    if (state === 'settled') return '已结款';
    if (state === 'in') return '已入账';
    if (state === 'out') return '已出账';
    if (state === 'failed') return '失败';
    if (state === '已冻结' || state === '已扣款' || state === '已打款') return state;
    return '待结款';
  }

  function shownTag(it) {
    var api = global.StoreReconcileArchive;
    var raw = rawTag(it);
    if (api && typeof api.statementStatus === 'function') return api.statementStatus(raw);
    if (raw === '已结款' || raw === '已入账' || raw === '已出账' || raw === '已扣款' || raw === '已打款') return '已结款';
    return '待结款';
  }

  function statusBadge(text) {
    var label = text === '已结款' ? '已结款' : '待结款';
    return '<em class="ua-wd-st ' + (label === '已结款' ? 'is-posted' : 'is-due') + '">' + label + '</em>';
  }

  function settleBadge(it) {
    return statusBadge(shownTag(it));
  }

  function subjectGroups() {
    var map = {};
    var order = [];
    session.bill.forEach(function (it) {
      if (!isOnBill(it)) return;
      var key = subjectKey(it);
      if (!map[key]) {
        map[key] = { key: key, kind: it.kind, count: 0, amount: 0, dispute: 0, confirm: 0, freeze: 0 };
        order.push(key);
      }
      var group = map[key];
      group.count += 1;
      group.amount = Math.round((group.amount + (Number(it.amount) || 0)) * 100) / 100;
      group.confirm = roundMoney(group.confirm + lineConfirmEffect(it));
      if (it.kind === 'rbf' && it.rbfStatus === '已冻结') {
        group.freeze = roundMoney(group.freeze + Math.abs(Number(it.amount) || 0));
      }
      var rec = recordOf(it.id);
      if (rec && rec.status === 'dispute') group.dispute += 1;
    });
    order.sort(function (a, b) {
      return subjectRank(a, map[a].kind) - subjectRank(b, map[b].kind);
    });
    return order.map(function (key) { return map[key]; });
  }

  function statusGroups() {
    var map = {};
    var order = [];
    session.bill.forEach(function (it) {
      if (!isOnBill(it)) return;
      var label = shownTag(it);
      var id = subjectKey(it) + '|' + label;
      if (!map[id]) {
        map[id] = { key: subjectKey(it), kind: it.kind, state: label, statusText: label, count: 0, amount: 0, confirm: 0, hold: 0 };
        order.push(id);
      }
      var group = map[id];
      var face = Math.abs(Number(it.amount) || 0);
      group.count += 1;
      group.amount = Math.round((group.amount + face) * 100) / 100;
      group.confirm = roundMoney(group.confirm + lineConfirmEffect(it));
      if (billState(it) === '已冻结') group.hold = roundMoney(group.hold + face);
    });
    order.sort(function (a, b) {
      var ga = map[a];
      var gb = map[b];
      var rank = subjectRank(ga.key, ga.kind) - subjectRank(gb.key, gb.kind);
      if (rank) return rank;
      if (ga.state !== gb.state) return ga.state === '待结款' ? -1 : 1;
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
      return subjectRank(a, map[a].kind) - subjectRank(b, map[b].kind);
    });
    var tabs = order.map(function (key) { return map[key]; });
    if (tabs.length) tabs.unshift({ key: '全部', kind: '' });
    return tabs;
  }

  function roundMoney(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function isDisputed(it) {
    var rec = recordOf(it.id);
    return !!(rec && rec.status === 'dispute');
  }

  /** 异议笔数、异议金额，以及其中要从确认金额里扣除的收入。 */
  function disputeSummary() {
    var count = 0;
    var amount = 0;
    var income = 0;
    var deduct = 0;
    session.bill.forEach(function (it) {
      if (!isOnBill(it) || !isDisputed(it) || it.kind === 'rbf') return;
      var amt = it.kind === 'penalty' ? Math.abs(Number(it.amount) || 0) : disputeHold(it);
      count += 1;
      amount += amt;
      if (it.kind === 'penalty') deduct += amt;
      else income += amt;
    });
    return {
      count: count,
      amount: roundMoney(amount),
      income: roundMoney(income),
      deduct: roundMoney(deduct)
    };
  }

  function disputeCount() {
    return disputeSummary().count;
  }

  function grossAmount() {
    var n = 0;
    session.bill.forEach(function (it) {
      if (!isOnBill(it)) return;
      var amt = Number(it.amount) || 0;
      n += it.kind === 'penalty' ? -amt : amt;
    });
    return roundMoney(n);
  }

  function netAmount() {
    return lineNet(session.bill);
  }

  /** 本次确认金额：入金和待结款减去出金，再减去收入异议的可提部分。已冻结的还款不进净额。 */
  function lineNet(lines) {
    var gross = 0;
    var income = 0;
    (lines || []).forEach(function (it) {
      if (!isOnBill(it)) return;
      gross += lineConfirmEffect(it);
      if (isDisputed(it) && it.kind !== 'penalty' && it.kind !== 'rbf') income += disputeHold(it);
    });
    return roundMoney(gross - income);
  }

  /**
   * 同一张单、同一范围、同一金额。不用生成出来的单号和截止时间，那每次打开都会变。
   */
  function statementKey(lines) {
    var ids = [];
    var start = '';
    var end = '';
    (lines || []).forEach(function (it) {
      if (!isOnBill(it)) return;
      ids.push(String(it.id));
      var time = String(it.time || '');
      if (time && (!start || time < start)) start = time;
      if (time > end) end = time;
    });
    ids.sort();
    return ids.join(',') + '|' + start + '|' + end + '|' + lineNet(lines).toFixed(2);
  }

  function todayStr() {
    return formatDate(new Date());
  }

  function readSeen() {
    var seen = loadStore().seen;
    if (!seen || typeof seen !== 'object') return null;
    return seen;
  }

  function writeSeen(seen) {
    var store = loadStore();
    store.seen = {
      day: seen.day,
      key: seen.key,
      prompted: !!seen.prompted,
      confirmed: !!seen.confirmed
    };
    saveStore(store);
  }

  /** 今天这张未确认单还冻着多少。确认过的当天不再冻账单金额，收入异议另算。 */
  function pendingHold() {
    var lines = pendingItems().filter(isOnBill);
    if (!lines.length) {
      return { amount: 0, key: '', lines: [], confirmed: false, prompted: false };
    }
    var key = statementKey(lines);
    var seen = readSeen();
    var same = !!(seen && seen.day === todayStr() && seen.key === key);
    var confirmed = !!(same && seen.confirmed);
    return {
      amount: confirmed ? 0 : lineNet(lines),
      key: key,
      lines: lines,
      confirmed: confirmed,
      prompted: !!(same && seen.prompted)
    };
  }

  function signedMoney(kind, amount, it) {
    var n = Number(amount) || 0;
    if (it && it.kind === 'rbf' && it.rbfStatus === '已冻结') return '<b class="is-out">冻¥' + money(n) + '</b>';
    if (kind === 'penalty' || (it && it.kind === 'rbf')) return '<b class="is-out">-¥' + money(n) + '</b>';
    if (it && it.skipNet) return '<b>¥' + money(n) + '</b>';
    return '<b class="is-in">+¥' + money(n) + '</b>';
  }

  function renderSubjectRow(group) {
    var dispute = group.dispute
      ? '<em class="ua-wd-rc-sub__dispute">含 ' + group.dispute + ' 笔异议</em>'
      : '';
    var freeze = group.kind === 'rbf' && group.freeze
      ? '<em class="ua-wd-rc-sub__dispute">含冻结 ¥' + money(group.freeze) + '</em>'
      : '';
    var amountHtml = group.kind === 'rbf'
      ? (group.confirm ? signedMoney('penalty', Math.abs(group.confirm)) : signedMoney('rbf', group.freeze || group.amount, { kind: 'rbf', rbfStatus: '已冻结' }))
      : signedMoney(group.kind, group.amount);
    return (
      '<button type="button" class="ua-wd-rc-sub" data-rc-subject="' + esc(group.key) + '">' +
        '<span class="ua-wd-rc-sub__main">' +
          '<span class="ua-wd-rc-sub__name">' + esc(group.key) + '</span>' +
          '<span class="ua-wd-rc-sub__meta">' + group.count + ' 笔' + dispute + freeze + '</span>' +
        '</span>' +
        amountHtml +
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
      if (group.confirm < 0) deduct += Math.abs(group.confirm);
      else income += group.confirm;
    });
    income = Math.round(income * 100) / 100;
    deduct = Math.round(deduct * 100) / 100;
    var day = session.cutoff ? String(session.cutoff).slice(0, 10) : '';
    var ds = disputeSummary();
    var skipped = skippedCount();
    var warn = skipped ? ('已确认过的 ' + skipped + ' 笔不再出现。') : '';
    var disputeBox = ds.count
      ? '<div class="ua-wd-ntc__dispute">' +
          '<p><span>异议明细</span><b>' + ds.count + ' 笔</b></p>' +
          '<p><span>异议金额</span><b>' + moneyDoc(ds.amount) + '</b></p>' +
        '</div>'
      : '';
    var lines = groups.map(function (group) {
      return (
        '<div class="ua-wd-ntc__line">' +
          '<span class="ua-wd-ntc__name">' + esc(lineLabel(group)) + '</span>' +
          '<em class="ua-wd-ntc__note"></em>' +
          '<b>' + moneyDoc(group.kind === 'rbf' ? group.confirm : (group.kind === 'penalty' ? -group.amount : group.amount)) + '</b>' +
        '</div>'
      );
    }).join('');
    var rows = statusGroups().map(function (group) {
      var incomeCell = group.confirm > 0 ? moneyDoc(group.confirm) : '—';
      var deductCell = '—';
      if (group.confirm < 0) deductCell = moneyDoc(Math.abs(group.confirm));
      else if (!group.confirm && group.hold) deductCell = moneyDoc(group.hold);
      else if (!group.confirm && group.kind === 'penalty') deductCell = moneyDoc(group.amount);
      else if (!group.confirm && group.amount) incomeCell = moneyDoc(group.amount);
      var confirmCell = group.confirm === 0 ? '—' : moneyDoc(group.confirm);
      return (
        '<tr>' +
          '<td>' + esc(lineLabel(group)) + '</td>' +
          '<td>' + statusBadge(group.statusText) + '</td>' +
          '<td>' + group.count + '</td>' +
          '<td>' + incomeCell + '</td>' +
          '<td>' + deductCell + '</td>' +
          '<td>' + confirmCell + '</td>' +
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
        '<div class="ua-wd-ntc__hero">本次确认金额<span>' + moneyDoc(net) + '</span></div>' +
        disputeBox +
        '<div class="ua-wd-ntc__lines">' +
          lines +
          '<div class="ua-wd-ntc__line is-total">' +
            '<span class="ua-wd-ntc__name">确认净额</span>' +
            '<em class="ua-wd-ntc__note"></em>' +
            '<b>' + moneyDoc(net) + '</b>' +
          '</div>' +
        '</div>' +
        '<div class="ua-wd-ntc__entry"><button type="button" data-rc-open>查看明细</button></div>' +
        '<div class="ua-wd-ntc__table-wrap">' +
        '<table class="ua-wd-ntc__table">' +
          '<thead><tr><th>项目</th><th>状态</th><th>笔数</th><th>收入</th><th>扣款</th><th>确认</th><th></th></tr></thead>' +
          '<tbody>' + rows +
            '<tr class="is-total">' +
              '<td>本次确认</td>' +
              '<td></td>' +
              '<td>' + session.bill.filter(isOnBill).length + '</td>' +
              '<td>' + moneyDoc(income) + '</td>' +
              '<td>' + (deduct ? moneyDoc(deduct) : '—') + '</td>' +
              '<td>' + moneyDoc(net) + '</td>' +
              '<td></td>' +
            '</tr>' +
          '</tbody>' +
        '</table>' +
        '</div>' +
        (warn ? '<p class="ua-wd-ntc__warn">' + esc(warn) + '</p>' : '') +
      '</article>'
    );
  }

  function renderLineRow(it) {
    var badge = settleBadge(it);
    var rec = recordOf(it.id);
    var flag = rec && rec.status === 'dispute' ? '<em class="ua-wd-rc-line__flag">有异议</em>' : '';
    return (
      '<button type="button" class="ua-wd-rc-line" data-rc-line="' + esc(it.id) + '">' +
        '<span class="ua-wd-rc-line__main">' +
          '<span class="ua-wd-rc-line__title">' + esc(it.title) + '</span>' +
          '<span class="ua-wd-rc-line__meta">' + badge + flag + esc(it.time) + '</span>' +
        '</span>' +
        signedMoney(it.kind, it.amount, it) +
      '</button>'
    );
  }

  function renderDetails() {
    var tabs = tabList();
    if (!session.subjectKey || !tabs.some(function (tab) { return tab.key === session.subjectKey; })) {
      session.subjectKey = '全部';
    }
    var lines = session.bill.filter(function (it) {
      if (!isOnBill(it)) return false;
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
    var state = billState(it);
    var badge = settleBadge(it);
    var hold = disputeHold(it);
    var repay = rbfHoldOf(it);
    var facts = '';
    if (it.kind === 'rbf') {
      facts = '<p class="ua-wd-rc__lead">这笔是 RBF 还款，不能提出异议。可对对应的收入或佣金发起异议。确认过后，状态变成已扣款或已打款也不会再次要求确认。</p>';
    } else if (rec && rec.status === 'dispute') {
      facts = it.kind === 'penalty'
        ? '<p class="ua-wd-rc__lead">这笔扣款已提出异议，本次确认金额不变。</p>'
        : '<p class="ua-wd-rc__lead">这笔收入已提出异议，冻结 ¥' + money(hold) +
          (repay ? '（收入 ¥' + money(it.amount) + ' − RBF还款 ¥' + money(repay) + '）' : '') +
          '。可提＝收入－还款冻结。</p>';
    } else if (repay) {
      facts = '<p class="ua-wd-rc__lead">对应 RBF 还款 ¥' + money(repay) + '。若提出异议，冻结金额为 ¥' + money(hold) + '，即收入减去还款。可提＝收入－还款冻结。</p>';
    } else if (state === 'settled' || state === 'in') {
      facts = '<p class="ua-wd-rc__lead">这笔已经入账，计入本次确认金额。</p>';
    } else if (state === 'out') {
      facts = '<p class="ua-wd-rc__lead">这笔是账户出金，从本次确认金额中扣除。</p>';
    } else if (state === 'failed') {
      facts = '<p class="ua-wd-rc__lead">这笔入账失败，需要确认，但不计入本次确认金额。</p>';
    } else if (state === '已冻结') {
      facts = '<p class="ua-wd-rc__lead">还款已冻结，需要确认。确认净额不扣这笔，钱还在账户里。</p>';
    } else if (state === '已扣款' || state === '已打款') {
      facts = '<p class="ua-wd-rc__lead">这笔还款已经扣出，计入本次确认金额的扣款。</p>';
    } else {
      facts = '<p class="ua-wd-rc__lead">生成结算单后、打款前为待结款，金额已锁定，计入本次确认金额。</p>';
    }
    var docLabel = '订单';
    if (it.kind === 'rbf') docLabel = '还款单';
    else if (it.kind === 'penalty') docLabel = '业务单';
    else if (it.kind === 'pos') docLabel = '小票';
    else if (String(it.id || '').indexOf('LG-') === 0) docLabel = '业务单';
    var rows = [
      ['状态', badge],
      ['金额', signedMoney(it.kind, it.amount, it)],
      [docLabel, esc(it.billNo || it.orderNo)]
    ];
    if (it.kind === 'rbf') {
      rows.push(['对应收入', esc((it.sourceTitle || '收入') + ' ¥' + money(it.sourceAmount || 0))]);
    }
    if (repay) rows.push(['RBF还款', '¥' + money(repay)]);
    if (it.channel) rows.push(['渠道', esc(it.channel)]);
    if (it.kind === 'penalty') rows.push(['关联订单', esc(it.orderNo)]);
    if (it.contact) rows.push(['顾客', esc(it.contact)]);
    if (it.kind !== 'penalty' && it.kind !== 'rbf' && it.paid) rows.push(['实付', '¥' + money(it.paid)]);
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
    } else if (it.kind === 'rbf') {
      action = '<p class="ua-wd-rc-item__done">还款单不能提出异议</p>';
    } else {
      action = '<button type="button" class="ua-wd-rc-item__flag" data-rc-dispute="' + esc(it.id) + '">有异议</button>';
    }
    return (
      '<article class="ua-wd-rc-item">' +
        '<div class="ua-wd-rc-item__top">' +
          '<span class="ua-wd-rc-item__title">' + esc(it.title) + '</span>' +
          signedMoney(it.kind, it.amount, it) +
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
    var dsFoot = disputeSummary();
    var dueCount = session.bill.filter(isDue).length;
    var flowCount = session.bill.filter(function (it) {
      var state = billState(it);
      return state === 'in' || state === 'out' || state === 'settled' || state === 'failed';
    }).length;
    var rbfCount = session.bill.filter(function (it) { return it.kind === 'rbf'; }).length;
    if (progress) {
      progress.hidden = session.view === 'subjects';
      progress.textContent = session.view === 'subjects' ? '' : (dsFoot.count
        ? '已标异议 ' + dsFoot.count + ' 笔，冻结 ' + moneyDoc(dsFoot.amount) + '。收入异议按收入减去还款后的可提部分冻结'
        : '待结款 ' + dueCount + ' 笔，账户出入金 ' + flowCount + ' 笔，RBF还款 ' + rbfCount + ' 笔');
    }
    if (next) {
      next.disabled = !session.bill.filter(isOnBill).length;
      next.textContent = '确认对账单';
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

  function clearGuideTimer() {
    if (guideTimer) {
      clearInterval(guideTimer);
      guideTimer = 0;
    }
  }

  function hideBridge() {
    var layer = $('wdRcBridge');
    if (layer) layer.hidden = true;
  }

  /** 居中过渡：倒计时结束后进入对账单，或回到提现页。 */
  function showBridge(opts) {
    var layer = $('wdRcBridge');
    var card = $('wdRcBridgeCard');
    var title = $('wdRcBridgeTitle');
    var text = $('wdRcBridgeText');
    var count = $('wdRcBridgeCount');
    var mark = $('wdRcBridgeMark');
    var bar = $('wdRcBridgeBar');
    if (!layer) {
      if (opts.onDone) opts.onDone();
      return;
    }
    if (title) title.textContent = opts.title;
    if (text) {
      text.hidden = !opts.text;
      text.textContent = opts.text || '';
    }
    if (mark) {
      mark.textContent = opts.done ? '✓' : '账';
      mark.classList.toggle('is-done', !!opts.done);
    }
    if (card) {
      card.classList.remove('is-in');
      void card.offsetWidth;
      card.classList.add('is-in');
    }
    if (bar) {
      bar.classList.remove('is-run');
      bar.style.animationDuration = GUIDE_SECONDS + 's';
      void bar.offsetWidth;
      bar.classList.add('is-run');
    }
    layer.hidden = false;
    var left = GUIDE_SECONDS;
    function paint() {
      if (count) count.textContent = left + ' 秒后' + opts.action;
    }
    paint();
    clearGuideTimer();
    guideTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearGuideTimer();
        hideBridge();
        if (opts.onDone) opts.onDone();
        return;
      }
      paint();
    }, 1000);
  }

  function fillBill(pending) {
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
  }

  function open(opts) {
    opts = opts || {};
    session.onPass = opts.onPass || null;
    session.onCancel = opts.onCancel || null;
    session.manual = !!opts.manual;
    session.stay = !!opts.stay;
    session.guide = !!opts.guide && !session.manual;
    session.openedKey = '';
    clearGuideTimer();
    hideBridge();
    var hold = pendingHold();
    if (!hold.lines.length) {
      if (session.manual) {
        window.alert('上一周期到现在没有待确认的账');
        if (session.onCancel) session.onCancel();
        return;
      }
      if (session.onPass) session.onPass();
      return;
    }
    if (hold.confirmed) {
      if (session.manual) {
        window.alert('这张对账单今天已经确认过了');
        if (session.onCancel) session.onCancel();
        return;
      }
      if (session.onPass) session.onPass();
      return;
    }
    /* 同一张单、同一范围、同一金额，当天不再弹出两次提示。未确认的金额仍冻结。 */
    if (!session.manual && hold.prompted) {
      if (session.onPass) session.onPass();
      return;
    }
    fillBill(hold.lines);
    session.openedKey = hold.key;
    if (session.guide) {
      writeSeen({ day: todayStr(), key: hold.key, prompted: true, confirmed: false });
      showBridge({
        title: '还有对账单未确认',
        text: '提现前需要先完成对账，即将进入对账单。',
        action: '进入对账单',
        done: false,
        onDone: function () { show(); }
      });
      return;
    }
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
    clearGuideTimer();
    hideBridge();
    hide();
    /* 取消不入账、不进对账记录。内容没变时记成今天已提示，避免再弹两次。 */
    if (session.openedKey && session.bill && session.bill.length) {
      var key = statementKey(session.bill.filter(isOnBill));
      if (key === session.openedKey) {
        var seen = readSeen();
        var already = seen && seen.day === todayStr() && seen.key === key && seen.confirmed;
        if (!already) {
          writeSeen({ day: todayStr(), key: key, prompted: true, confirmed: false });
        }
      }
    }
    session.openedKey = '';
    syncFreeze();
    if (session.onCancel) session.onCancel();
  }

  function confirmRest() {
    var store = loadStore();
    var now = formatNow();
    session.bill.forEach(function (it) {
      if (!isOnBill(it)) return;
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
        lineId: it.id,
        subject: subjectKey(it),
        title: it.title,
        kind: it.kind,
        amount: it.kind === 'penalty' ? it.amount : disputeHold(it),
        orderNo: it.orderNo,
        lineNo: it.billNo,
        text: rec.feedback,
        images: rec.images || []
      });
    });
    archive.addConfirmedBill({
      billNo: session.billNo,
      cutoff: session.cutoff,
      period: periodLabel(),
      storeName: storeName(),
      merchantNo: storeMeta().code,
      confirmedAt: formatNow(),
      lineCount: session.bill.filter(isOnBill).length,
      net: netAmount(),
      subjects: subjectGroups().map(function (group) {
        return { key: group.key, kind: group.kind, count: group.count, amount: group.amount };
      }),
      lines: session.bill.filter(isOnBill).map(function (it) {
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
          channel: it.channel || '',
          settleTag: it.statusText || (it.kind === 'rbf' ? (it.rbfStatus || '已冻结') : (billState(it) === 'settled' ? '已结款' : billState(it) === 'in' ? '已入账' : billState(it) === 'out' ? '已出账' : billState(it) === 'failed' ? '失败' : '待结款')),
          skipNet: !!it.skipNet,
          rbfStatus: it.rbfStatus || '',
          sourceId: it.sourceId || '',
          disputeHold: (saved.records[it.id] && saved.records[it.id].status === 'dispute' && it.kind !== 'penalty' && it.kind !== 'rbf') ? disputeHold(it) : undefined,
          time: it.time,
          disputed: !!(saved.records[it.id] && saved.records[it.id].status === 'dispute')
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
    var key = statementKey(session.bill.filter(isOnBill));
    writeSeen({ day: todayStr(), key: key, prompted: true, confirmed: true });
    session.openedKey = '';
    syncFreeze();
    hide();
    if (session.guide || session.stay) {
      showBridge({
        title: '对账单确认完毕，将返回提现页',
        text: '',
        action: '返回提现页',
        done: true,
        onDone: function () {}
      });
      return;
    }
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
      var disputeLine = null;
      session.bill.forEach(function (row) {
        if (row.id === nextId) disputeLine = row;
      });
      if (disputeLine && disputeLine.kind === 'rbf') return;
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
      '<label class="ua-rg-demo__row">待确认对账单' +
        '<select id="wdRcDemoMode">' +
          '<option value="due">有待确认</option>' +
          '<option value="none">无需确认</option>' +
        '</select>' +
      '</label>' +
      '<p class="ua-wd-rc-demo__hint">有待确认时，未确认金额从可提现里冻结，确认后才解冻。已确认的账即使状态变了也不再出现。同一张单当天点提现只提示一次，也可点金额下方的「去确认」。要重新看这张单，先切到无需确认再切回有待确认。</p>' +
      '<button type="button" class="ua-rg-demo__apply" id="wdRcDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var select = $('wdRcDemoMode');
    if (select) select.value = store.mode === 'none' ? 'none' : 'due';
    var apply = $('wdRcDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        applyDemo(select ? select.value : 'mixed');
      });
    }
  }

  function bind() {
    syncFreeze();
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
    },
    holdState: pendingHold,
    syncHold: syncFreeze
  };
})(window);
