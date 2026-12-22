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
    pending: '待平台处理',
    handling: '待处理',
    closed: '已关闭'
  };

  /** 扣款和收入能选的处理方式不同。与门店协商沟通、资料待补充都不结案，交互相同；其他只留图文，不动线上资金。其余给出结果，等门店确认关闭。 */
  var TALK_HINT = '先不结案。门店回复后，再回到这里处理。';
  var TALK_HINT_INCOME = '先不结案。门店回复后，再回到这里处理。冻结继续保留。';
  var HANDLE_METHODS = {
    penalty: [
      { id: 'compensate', label: '手动补款', talk: false, credit: 'adjust', release: true, hint: '扣款不成立。在当前页按钱包调账打款，金额不能大于本次扣款；佣金调账还不能超过 100。门店确认关闭后结案。' },
      { id: 'refund_back', label: '资金原路退回', talk: false, credit: 'full', release: true, hint: '这笔是从余额扣出的，原路退回可提现。门店确认关闭后结案。' },
      { id: 'keep', label: '维持原扣款', talk: false, credit: 'none', release: true, hint: '扣款成立，不补钱。门店确认关闭后结案。' },
      { id: 'negotiate', label: '与门店协商沟通', talk: true, credit: 'none', release: false, hint: TALK_HINT },
      { id: 'supplement', label: '资料待补充', talk: true, credit: 'none', release: false, hint: TALK_HINT },
      { id: 'other', label: '其他', talk: false, credit: 'note', release: false, hint: '只留图文说明，不补款、不冲减、不解冻。线上资金保持原样。' }
    ],
    income: [
      { id: 'keep', label: '维持原入账', talk: false, credit: 'none', release: true, hint: '收入成立。门店确认关闭后，冻结的可提现解冻。' },
      { id: 'topup', label: '手动补差', talk: false, credit: 'input', release: true, hint: '收入少了。补差记入可提现。门店确认关闭后，原来冻住的金额一并解冻。' },
      { id: 'writeoff', label: '冲减这笔收入', talk: false, credit: 'writeoff', release: false, hint: '只冲这笔收入自己冻住的可提现。不够时整笔仍待核，不动货款、不动在途。门店确认关闭后，冻住的金额冲掉，不再回到可提现。' },
      { id: 'negotiate', label: '与门店协商沟通', talk: true, credit: 'none', release: false, hint: TALK_HINT_INCOME },
      { id: 'supplement', label: '资料待补充', talk: true, credit: 'none', release: false, hint: TALK_HINT_INCOME },
      { id: 'other', label: '其他', talk: false, credit: 'note', release: false, hint: '只留图文说明，不补款、不冲减、不解冻。线上资金保持原样。' }
    ]
  };

  var PENALTY_SUBJECTS = [
    '佣金回退', '门店承担', '商品少发', '客诉责任', '履约超时', '履约扣款',
    '少发扣款', '客诉扣款', '售后扣款', '进货支付', '保证金补缴'
  ];

  /** 处理方式跟着项目走。扣款项目和收入项目不是同一组枚举。 */
  function isPenaltyItem(item) {
    if (!item) return false;
    if (PENALTY_SUBJECTS.indexOf(item.subject) >= 0) return true;
    return item.kind === 'penalty';
  }

  function methodsFor(item) {
    return isPenaltyItem(item) ? HANDLE_METHODS.penalty : HANDLE_METHODS.income;
  }

  /**
   * 手动补款走钱包调账。方向和原因按项目收窄，不把整本账变原因都摊开。
   * 佣金类金额还不能超过 100，并且都不能大于这笔扣款。
   */
  function adjustProfile(item) {
    var subject = String((item && item.subject) || '');
    var line = Math.abs(Number(item && item.amount) || 0);
    var commission = subject.indexOf('佣金') >= 0;
    var cap = commission ? Math.min(line, 100) : line;
    if (subject === '保证金补缴') {
      return {
        account: '保证金账户',
        directions: ['增加'],
        reasons: { '增加': ['保证金补缴'] },
        cap: Math.round(cap * 100) / 100,
        line: Math.round(line * 100) / 100,
        commission: false
      };
    }
    return {
      account: '余额账户',
      directions: ['增加'],
      reasons: { '增加': [commission ? '佣金结算' : '退款'] },
      cap: Math.round(cap * 100) / 100,
      line: Math.round(line * 100) / 100,
      commission: commission
    };
  }

  function isTalkMethod(id) {
    return id === 'negotiate' || id === 'supplement';
  }

  function methodOf(item, id) {
    var list = methodsFor(item);
    var found = null;
    list.forEach(function (row) {
      if (row.id === id) found = row;
    });
    return found;
  }

  /** 对外只认三个状态：待平台处理、待处理、已关闭。与门店协商沟通、资料待补充和已给出结果都在待处理里。 */
  function isStoreTurn(status) {
    return status === 'negotiate' || status === 'await_store';
  }

  function statusLabel(status) {
    if (!status) return '';
    if (isStoreTurn(status)) return STATUS_TEXT.handling;
    if (status === 'accepted' || status === 'rejected') return STATUS_TEXT.closed;
    return STATUS_TEXT[status] || status;
  }

  function statusMatches(status, filter) {
    if (!filter) return true;
    if (filter === 'pending') return status === 'pending';
    if (filter === 'handling' || filter === 'negotiate' || filter === 'await_store') return isStoreTurn(status);
    if (filter === 'closed') return status === 'closed' || status === 'accepted' || status === 'rejected';
    return status === filter;
  }

  function holdsFreeze(status) {
    return status === 'pending' || status === 'negotiate' || status === 'await_store';
  }

  /** 收入异议在结案前一直冻着。「其他」只做图文说明，关闭后也不把冻结放回可提现。 */
  function incomeStillHeld(item) {
    if (!item || item.kind === 'penalty') return false;
    if (holdsFreeze(item.status)) return true;
    var handle = item.handle || {};
    return handle.credit === 'note';
  }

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

  var MODERN_SUBJECTS = ['直播佣金', '商城佣金', 'POS收入', '佣金回退', '门店承担'];
  var CONFIRM_ORDER = ['直播佣金', '商城佣金', 'POS收入', '佣金回退', '门店承担', '采购付款'];
  /** 用户自己发起，或只在账户之间划拨，不进对账单。和提现对账同一份。 */
  var SKIP_CONFIRM_SUBJECTS = {
    '充值': true,
    '首次充值': true,
    '退款': true,
    '保证金入账': true,
    '保证金划拨入账': true,
    '保证金补缴': true,
    '保证金补齐': true,
    '进货支付': true,
    '余额支付': true,
    '异议补款': true
  };
  /**
   * 销售佣金就是直播佣金和商城佣金，不再单列。
   * 售后扣款并进门店承担。「其他」开头的账变不进对账单。
   */
  var HIDDEN_CONFIRM_SUBJECTS = {
    '销售佣金': true,
    '平台佣金': true,
    '佣金结算': true,
    '售后扣款': true
  };

  function needsConfirmSubject(subject) {
    var raw = String(subject || '');
    var name = raw.replace(/[()（）]/g, '');
    /* 「其他」开头的账变不是对账单项目。括号有没有都不进单。 */
    if (!name || name.indexOf('其他') === 0) return false;
    if (SKIP_CONFIRM_SUBJECTS[raw] || SKIP_CONFIRM_SUBJECTS[name]) return false;
    if (HIDDEN_CONFIRM_SUBJECTS[raw] || HIDDEN_CONFIRM_SUBJECTS[name]) return false;
    var hidden = false;
    Object.keys(HIDDEN_CONFIRM_SUBJECTS).forEach(function (key) {
      if (String(key).replace(/[()（）]/g, '') === name) hidden = true;
    });
    return !hidden;
  }

  function settleTagOf(line) {
    if (!line) return '待结款';
    if (line.kind === 'rbf') return line.rbfStatus || line.settleTag || '已冻结';
    var tag = String(line.settleTag || '');
    if (tag === '已结款' || tag === '已入账' || tag === '已出账' || tag === '失败' || tag === '待结款') return tag;
    if (line.settleState === 'settled') return '已结款';
    if (line.settleState === 'in') return '已入账';
    if (line.settleState === 'out') return '已出账';
    if (line.settleState === 'failed') return '失败';
    return '待结款';
  }

  /** 对账单上只展示这两个状态，和 PC 对账单确认同一套。已入账、已出账、已扣款、已打款都算已结款；已冻结仍待确认。 */
  function statementStatus(tag) {
    var text = String(tag || '');
    if (text === '已结款' || text === '已入账' || text === '已出账' || text === '已扣款' || text === '已打款') return '已结款';
    return '待结款';
  }

  function clockLabel(text) {
    return String(text || '').slice(5, 16);
  }

  /**
   * 提现对账、对账记录、后台共用这一份汇总。
   * 本次确认金额 = 账期内待结款 + 已结款 − 收入异议。
   * 扣款有异议时，确认金额不减这笔扣款。
   */
  function statementFromLines(lines, cutoff, storedPeriod) {
    var map = {};
    var order = [];
    var start = '';
    var disputeCount = 0;
    var disputeAmount = 0;
    var disputeIncome = 0;
    var disputeDeduct = 0;
    (lines || []).forEach(function (line) {
      if (!line || !needsConfirmSubject(line.subject)) return;
      var key = line.subject || (line.kind === 'pos' ? 'POS收入' : (line.kind === 'commission' ? '直播佣金' : (line.kind === 'rbf' ? '采购付款' : '佣金回退')));
      var tag = line.kind === 'rbf' ? (line.rbfStatus || line.settleTag || '已冻结') : settleTagOf(line);
      var id = key + '|' + tag;
      if (!map[id]) {
        map[id] = { key: key, kind: line.kind, tag: tag, count: 0, amount: 0, signed: 0 };
        order.push(id);
      }
      var face = Math.abs(Number(line.amount) || 0);
      var skip = !!line.skipNet || (line.kind === 'rbf' && tag === '已冻结');
      var asOut = line.kind === 'penalty' || (line.kind === 'rbf' && (tag === '已扣款' || tag === '已打款'));
      map[id].count += 1;
      map[id].amount = Math.round((map[id].amount + face) * 100) / 100;
      map[id].signed = Math.round((map[id].signed + (skip ? 0 : (asOut ? -face : face))) * 100) / 100;
      var time = String(line.time || '');
      if (time && (!start || time < start)) start = time;
      if (!line.disputed || line.kind === 'rbf') return;
      var dAmt = line.disputeHold != null && line.disputeHold !== ''
        ? Math.abs(Number(line.disputeHold) || 0)
        : face;
      disputeCount += 1;
      disputeAmount += dAmt;
      if (line.kind === 'penalty') disputeDeduct += dAmt;
      else disputeIncome += dAmt;
    });
    order.sort(function (a, b) {
      var ga = map[a];
      var gb = map[b];
      var ia = CONFIRM_ORDER.indexOf(ga.key);
      var ib = CONFIRM_ORDER.indexOf(gb.key);
      if (ia < 0) ia = 20;
      if (ib < 0) ib = 20;
      if (ia !== ib) return ia - ib;
      if (ga.tag !== gb.tag) return ga.tag === '待结款' ? -1 : 1;
      return 0;
    });
    var rows = order.map(function (id) { return map[id]; });
    var dueIncome = 0;
    var dueDeduct = 0;
    var dueCount = 0;
    var settledIncome = 0;
    var settledDeduct = 0;
    var settledCount = 0;
    rows.forEach(function (row) {
      var signed = row.signed != null ? row.signed : (row.kind === 'penalty' ? -row.amount : row.amount);
      var partIn = signed > 0 ? signed : 0;
      var partOut = signed < 0 ? -signed : 0;
      if (row.tag === '已结款' || row.tag === '已入账' || row.tag === '已出账') {
        settledCount += row.count;
        settledIncome += partIn;
        settledDeduct += partOut;
      } else {
        dueCount += row.count;
        dueIncome += partIn;
        dueDeduct += partOut;
      }
    });
    dueIncome = Math.round(dueIncome * 100) / 100;
    dueDeduct = Math.round(dueDeduct * 100) / 100;
    settledIncome = Math.round(settledIncome * 100) / 100;
    settledDeduct = Math.round(settledDeduct * 100) / 100;
    var projects = {};
    var projectOrder = [];
    rows.forEach(function (row) {
      if (!projects[row.key]) {
        projects[row.key] = { key: row.key, kind: row.kind, count: 0, amount: 0 };
        projectOrder.push(row.key);
      }
      projects[row.key].count += row.count;
      var projectAdd = row.kind === 'rbf' ? (row.signed || 0) : row.amount;
      projects[row.key].amount = Math.round((projects[row.key].amount + projectAdd) * 100) / 100;
    });
    var confirmIncome = Math.round((dueIncome + settledIncome) * 100) / 100;
    var confirmDeduct = Math.round((dueDeduct + settledDeduct) * 100) / 100;
    var end = cutoff || '';
    var period = storedPeriod || '';
    if (!period && start && end) period = clockLabel(start) + ' 至 ' + clockLabel(end);
    if (!period && end) period = '截至 ' + clockLabel(end);
    return {
      rows: rows,
      dueGroups: rows.filter(function (row) { return row.tag !== '已结款'; }),
      dueIncome: dueIncome,
      dueDeduct: dueDeduct,
      dueNet: Math.round((dueIncome - dueDeduct) * 100) / 100,
      dueCount: dueCount,
      settledIncome: settledIncome,
      settledDeduct: settledDeduct,
      settledCount: settledCount,
      projects: projectOrder.map(function (key) { return projects[key]; }),
      confirmIncome: confirmIncome,
      confirmDeduct: confirmDeduct,
      confirmNet: Math.round((confirmIncome - confirmDeduct - disputeIncome) * 100) / 100,
      confirmCount: dueCount + settledCount,
      disputeCount: disputeCount,
      disputeAmount: Math.round(disputeAmount * 100) / 100,
      disputeIncome: Math.round(disputeIncome * 100) / 100,
      disputeDeduct: Math.round(disputeDeduct * 100) / 100,
      period: period
    };
  }

  function isModernBill(bill) {
    var keys = [];
    (bill.subjects || []).forEach(function (row) { keys.push(row.key); });
    (bill.lines || []).forEach(function (row) { keys.push(row.subject); });
    return keys.some(function (key) { return MODERN_SUBJECTS.indexOf(key) >= 0; });
  }

  /**
   * 已确认对账单与提现对账同一套内容。
   * 含待结款佣金、需要确认的账户出入金和采购付款。
   * 充值、退款、保证金入账、保证金补缴、进货支付、异议补款不进对账单。
   */
  function fillSnapshot(bill, salt) {
    var goods = ['黄瓜 500g', '冰糖橙 2kg', '西兰花 400g', '番茄 500g', '鸡蛋 30枚', '牛奶 1L'];
    var names = ['陈禾', '马文博', '孙宁', '郑兰', '周琪', '李哲'];
    var lines = [];
    var base = parseClock(bill.cutoff) || new Date();
    salt = salt || 1;
    function push(spec) {
      var i;
      for (i = 0; i < spec.count; i++) {
        var at = new Date(base.getTime() - (spec.back + i * 7) * 60 * 60 * 1000);
        var paid = Math.round((spec.paid + i * spec.step) * 100) / 100;
        var amount = spec.rate ? Math.round(paid * spec.rate * 100) / 100 : paid;
        var orderNo = String(spec.orderBase + i);
        lines.push({
          id: bill.id + '-' + spec.prefix + i,
          kind: spec.kind,
          subject: spec.subject,
          channel: spec.channel,
          settleTag: spec.tag,
          title: spec.kind === 'pos' ? 'POS收款' : (spec.kind === 'penalty' ? spec.subject : goods[(i + salt) % goods.length] + ' * 1 共1件商品'),
          amount: amount,
          orderNo: orderNo,
          billNo: spec.kind === 'penalty'
            ? ('SH' + String(bill.cutoff || '').replace(/\D/g, '').slice(0, 8) + spec.prefix + i)
            : orderNo,
          reason: spec.reason || '',
          contact: names[(i + salt) % names.length],
          paid: spec.kind === 'penalty' ? 0 : paid,
          time: formatNow(at)
        });
      }
    }
    push({ count: 3 + salt, prefix: 'LV', kind: 'commission', subject: '直播佣金', channel: '直播', tag: '待结款', paid: 86, rate: 0.1, step: 12, orderBase: 612966100000 + salt * 100, back: 6 });
    push({ count: 2, prefix: 'LVs', kind: 'commission', subject: '直播佣金', channel: '直播', tag: '已结款', paid: 70, rate: 0.08, step: 8, orderBase: 612966200000 + salt * 100, back: 80 });
    push({ count: 2 + (salt % 2), prefix: 'ML', kind: 'commission', subject: '商城佣金', channel: '商城', tag: '待结款', paid: 64, rate: 0.1, step: 10, orderBase: 612966300000 + salt * 100, back: 18 });
    push({ count: 1, prefix: 'MLs', kind: 'commission', subject: '商城佣金', channel: '商城', tag: '已结款', paid: 58, rate: 0.08, step: 0, orderBase: 612966400000 + salt * 100, back: 96 });
    push({ count: 2, prefix: 'POS', kind: 'pos', subject: 'POS收入', channel: 'POS', tag: '待结款', paid: 46 + salt * 6, rate: 0, step: 18, orderBase: 880027000000 + salt * 100, back: 12 });
    push({ count: 1, prefix: 'POSs', kind: 'pos', subject: 'POS收入', channel: 'POS', tag: '已结款', paid: 52, rate: 0, step: 0, orderBase: 880027100000 + salt * 100, back: 110 });
    push({ count: 1, prefix: 'CB', kind: 'penalty', subject: '佣金回退', channel: '直播', tag: '待结款', paid: 28 + salt * 4, rate: 0, step: 0, orderBase: 612966500000 + salt * 100, back: 20, reason: '用户退货退款，回退已经清分的佣金' });
    push({ count: 1, prefix: 'CBs', kind: 'penalty', subject: '佣金回退', channel: '商城', tag: '已结款', paid: 16, rate: 0, step: 0, orderBase: 612966600000 + salt * 100, back: 120, reason: '用户退款，回退已经清分的佣金。确认时已经结款' });
    push({ count: 1, prefix: 'BR', kind: 'penalty', subject: '门店承担', channel: '商城', tag: '待结款', paid: 36 + salt * 6, rate: 0, step: 0, orderBase: 612966700000 + salt * 100, back: 28, reason: '用户退货退款，责任方为门店，由门店承担' });
    push({ count: 1, prefix: 'BRs', kind: 'penalty', subject: '门店承担', channel: '直播', tag: '已结款', paid: 22, rate: 0, step: 0, orderBase: 612966800000 + salt * 100, back: 140, reason: '用户退款，责任方为门店，由门店承担。确认时已经结款' });
    confirmExtras(bill, salt).forEach(function (line) { lines.push(line); });
    lines.sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); });
    var view = statementFromLines(lines, bill.cutoff);
    bill.lines = lines;
    bill.subjects = view.projects.map(function (row) {
      return { key: row.key, kind: row.kind, count: row.count, amount: row.amount };
    });
    bill.net = view.confirmNet;
    bill.lineCount = lines.length;
    bill.period = view.period;
    bill.merchantNo = bill.merchantNo || 'LF-QT-26080001';
    bill.storeName = bill.storeName || '悠悠生鲜超市';
    return bill;
  }

  /**
   * 已确认账单补上当前要确认、而旧样例没有的项目。已有该项目的账单不重复补。
   * 已冻结的还款要确认，但不进确认净额。
   */
  function confirmExtras(bill, salt) {
    salt = salt || 1;
    var base = parseClock(bill.cutoff) || new Date();
    function at(back) {
      return formatNow(new Date(base.getTime() - back * 60 * 60 * 1000));
    }
    return [
      {
        id: bill.id + '-RBF-F',
        kind: 'rbf',
        subject: '采购付款',
        rbfStatus: '已冻结',
        settleTag: '已冻结',
        skipNet: true,
        title: '采购付款',
        amount: 200,
        orderNo: 'RBF-F-' + salt,
        billNo: 'RBF-F-' + salt,
        reason: '还款已冻结，需要确认，确认净额不扣这笔',
        time: at(12)
      },
      {
        id: bill.id + '-RBF-P',
        kind: 'rbf',
        subject: '采购付款',
        rbfStatus: '已扣款',
        settleTag: '已扣款',
        title: '采购付款',
        amount: 120,
        orderNo: 'RBF-P-' + salt,
        billNo: 'RBF-P-' + salt,
        reason: '还款已从对应入金中扣款',
        time: at(24)
      }
    ];
  }

  /* 对账单科目曾用名「RBF还款」。旧账本里的名字改成采购付款，避免和补上的采购付款各占一行。 */
  function renameProcureSubject(parsed) {
    var changed = false;
    function hit(value) {
      return value === 'RBF还款';
    }
    (parsed.bills || []).forEach(function (bill) {
      (bill.lines || []).forEach(function (row) {
        if (!row) return;
        if (hit(row.subject)) {
          row.subject = '采购付款';
          changed = true;
        }
        if (hit(row.title)) {
          row.title = '采购付款';
          changed = true;
        }
      });
      (bill.subjects || []).forEach(function (row) {
        if (row && hit(row.key)) {
          row.key = '采购付款';
          changed = true;
        }
      });
    });
    (parsed.cases || []).forEach(function (item) {
      if (!item) return;
      if (hit(item.subject)) {
        item.subject = '采购付款';
        changed = true;
      }
      if (hit(item.title)) {
        item.title = '采购付款';
        changed = true;
      }
    });
    return changed;
  }

  /** 「请门店先回复」并进「资料待补充」。「与门店协商沟通」单独保留。样例里一笔协商、一笔资料待补充。 */
  function renameTalkLabel(parsed) {
    var changed = false;
    function apply(row, method, label) {
      if (!row) return;
      if (row.method === method && row.methodLabel === label) return;
      row.method = method;
      row.methodLabel = label;
      changed = true;
    }
    (parsed.cases || []).forEach(function (item) {
      if (!item || !item.handle) return;
      var label = item.handle.methodLabel;
      if (label !== '请门店先回复' && label !== '资料待补充' && label !== '与门店协商沟通') return;
      var method = 'supplement';
      var next = '资料待补充';
      if (label === '与门店协商沟通' || (item.id === 'YY-DEMO-TALK-1' && item.status === 'negotiate' && item.handle.method !== 'supplement')) {
        method = 'negotiate';
        next = '与门店协商沟通';
      }
      apply(item.handle, method, next);
      (item.thread || []).forEach(function (row) {
        if (!row || row.role !== 'official') return;
        if (row.methodLabel !== '请门店先回复' && row.methodLabel !== '资料待补充' && row.methodLabel !== '与门店协商沟通') return;
        apply(row, method, next);
      });
    });
    return changed;
  }

  function ensureConfirmSubjects(bill) {
    if (!bill || !bill.lines || !bill.lines.length) return false;
    var salt = 1;
    if (bill.id === 'BILL-SEED-02') salt = 2;
    if (bill.id === 'BILL-SEED-03') salt = 3;
    var have = {};
    bill.lines.forEach(function (row) {
      if (row && row.subject) have[row.subject] = true;
    });
    var added = false;
    confirmExtras(bill, salt).forEach(function (line) {
      if (have[line.subject]) return;
      bill.lines.push(line);
      added = true;
    });
    if (!added) return false;
    var view = statementFromLines(bill.lines, bill.cutoff, bill.period);
    bill.subjects = view.projects.map(function (row) {
      return { key: row.key, kind: row.kind, count: row.count, amount: row.amount };
    });
    bill.net = view.confirmNet;
    bill.lineCount = view.confirmCount;
    return true;
  }

  /**
   * 异议单样例覆盖门店能看到的状态：待平台处理、待处理、已关闭。
   * 都挂在扣款明细上，不额外冻结可提现。已有同号的不覆盖，避免把门店处理过的结果改回去。
   */
  function demoStatusCases() {
    function img(title, line) {
      return [{ name: title + '.jpg', url: shot(title, line) }];
    }
    function talk(text, at, images) {
      return { role: 'store', text: text, images: images || [], at: at };
    }
    function official(text, at, status, method, methodLabel) {
      return {
        role: 'official',
        text: text,
        images: [],
        status: status,
        method: method,
        methodLabel: methodLabel,
        reviewer: '财务 / caiwu',
        at: at
      };
    }
    function row(spec) {
      var images = spec.images || [];
      var thread = [talk(spec.text, spec.createdAt, images)];
      if (spec.result) thread.push(official(spec.result, spec.reviewedAt, spec.status, spec.method, spec.methodLabel));
      return {
        id: spec.id,
        billId: spec.billId,
        billNo: spec.billNo,
        storeName: '悠悠生鲜超市',
        subject: spec.subject,
        title: spec.subject,
        kind: 'penalty',
        amount: 20,
        orderNo: '',
        lineNo: '',
        text: spec.text,
        images: images,
        status: spec.status,
        result: spec.result || '',
        resultImages: [],
        reviewer: spec.result ? '财务 / caiwu' : '',
        reviewedAt: spec.reviewedAt || '',
        createdAt: spec.createdAt,
        handle: spec.handle ? JSON.parse(JSON.stringify(spec.handle)) : undefined,
        thread: thread
      };
    }
    var keep = { method: 'keep', methodLabel: '维持原扣款', credit: 'none', amount: 0, release: true, writtenOff: false };
    var note = { method: 'other', methodLabel: '其他', credit: 'note', amount: 0, release: false, writtenOff: false };
    var talkHandle = { method: 'negotiate', methodLabel: '与门店协商沟通', credit: 'none', amount: 0, release: false, writtenOff: false };
    var supplementHandle = { method: 'supplement', methodLabel: '资料待补充', credit: 'none', amount: 0, release: false, writtenOff: false };
    return [
      row({
        id: 'YY-DEMO-PENDING-1',
        billId: 'BILL-SEED-03',
        billNo: 'RC20261203091500',
        subject: '佣金回退',
        status: 'pending',
        text: '这笔佣金回退和退款单金额对不上，请平台核对。',
        images: img('退款单', '回退金额不一致'),
        createdAt: '2026-12-09 16:20:00'
      }),
      row({
        id: 'YY-DEMO-PENDING-2',
        billId: 'BILL-SEED-02',
        billNo: 'RC20261202114000',
        subject: '门店承担',
        status: 'pending',
        text: '这笔门店承担不是我店责任，短少发生在仓配环节。',
        images: img('收货照片', '到店已短少'),
        createdAt: '2026-12-08 18:20:00'
      }),
      row({
        id: 'YY-DEMO-CONFIRM-1',
        billId: 'BILL-SEED-03',
        billNo: 'RC20261203091500',
        subject: '门店承担',
        status: 'await_store',
        text: '顾客退货原因不是门店造成的，这笔不该由门店承担。',
        images: img('退货说明', '质量问题'),
        result: '已核对退款单，扣款成立，维持原扣款。请确认后关闭。',
        createdAt: '2026-12-09 15:10:00',
        reviewedAt: '2026-12-09 17:06:00',
        method: 'keep',
        methodLabel: '维持原扣款',
        handle: keep
      }),
      row({
        id: 'YY-DEMO-CONFIRM-2',
        billId: 'BILL-SEED-02',
        billNo: 'RC20261202114000',
        subject: '门店承担',
        status: 'await_store',
        text: '这笔承担金额和售后单不一致。',
        result: '已和门店电话沟通，按线下处理。线上不补款、不冲减。请确认后关闭。',
        createdAt: '2026-12-08 11:30:00',
        reviewedAt: '2026-12-09 09:40:00',
        method: 'other',
        methodLabel: '其他',
        handle: note
      }),
      row({
        id: 'YY-DEMO-TALK-1',
        billId: 'BILL-SEED-03',
        billNo: 'RC20261203091500',
        subject: '佣金回退',
        status: 'negotiate',
        text: '顾客只退了一件，回退佣金却按整单计算。',
        images: img('订单明细', '只退 1 件'),
        result: '请补充退货照片和与顾客的沟通记录，补充后再处理。',
        createdAt: '2026-12-09 14:05:00',
        reviewedAt: '2026-12-09 16:12:00',
        method: 'negotiate',
        methodLabel: '与门店协商沟通',
        handle: talkHandle
      }),
      row({
        id: 'YY-DEMO-TALK-2',
        billId: 'BILL-SEED-02',
        billNo: 'RC20261202114000',
        subject: '佣金回退',
        status: 'negotiate',
        text: '退款完成后佣金没有按比例退回。',
        result: '责任方还要和仓库核对，请说明当时的收货情况。',
        createdAt: '2026-12-07 16:40:00',
        reviewedAt: '2026-12-08 10:18:00',
        method: 'supplement',
        methodLabel: '资料待补充',
        handle: supplementHandle
      }),
      row({
        id: 'YY-DEMO-REJECT-1',
        billId: 'BILL-SEED-03',
        billNo: 'RC20261203091500',
        subject: '门店承担',
        status: 'closed',
        text: '这笔门店承担和合同约定的比例不一致。',
        images: img('合同比例', '约定 50%'),
        result: '已核对售后单，扣款与退款一致，异议不成立。',
        createdAt: '2026-12-06 09:15:00',
        reviewedAt: '2026-12-06 15:20:00',
        method: 'keep',
        methodLabel: '维持原扣款',
        handle: keep
      })
    ];
  }

  function ensureDemoCases(parsed) {
    if (!parsed || !Array.isArray(parsed.cases)) return false;
    var have = {};
    parsed.cases.forEach(function (item) {
      if (item && item.id) have[item.id] = true;
    });
    var changed = false;
    demoStatusCases().forEach(function (item) {
      if (have[item.id]) return;
      parsed.cases.push(item);
      changed = true;
    });
    return changed;
  }

  function seed() {
    var bills = [
      fillSnapshot({
        id: 'BILL-SEED-03',
        billNo: 'RC20261203091500',
        storeName: '悠悠生鲜超市',
        cutoff: '2026-12-03 09:15:00',
        confirmedAt: '2026-12-03 09:16:22'
      }, 3),
      fillSnapshot({
        id: 'BILL-SEED-02',
        billNo: 'RC20261202114000',
        storeName: '悠悠生鲜超市',
        cutoff: '2026-12-02 11:40:00',
        confirmedAt: '2026-12-02 11:41:08'
      }, 2),
      fillSnapshot({
        id: 'BILL-SEED-01',
        billNo: 'RC20261128093000',
        storeName: '悠悠生鲜超市',
        cutoff: '2026-11-28 09:30:00',
        confirmedAt: '2026-11-28 09:31:12'
      }, 1)
    ];
    var data = {
      seeded: true,
      bills: bills,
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
          status: 'closed',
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
    ensureDemoCases(data);
    return data;
  }

  function copyAdjustMedia(list) {
    return (list || []).map(function (item) {
      return {
        name: item.name || (item.kind === 'video' ? '视频' : '图片'),
        url: item.url || '',
        kind: item.kind === 'video' ? 'video' : 'image'
      };
    }).filter(function (item) {
      return item.url;
    }).slice(0, 10);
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
        status: 'closed',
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

  var LEGACY_SUBJECT = {
    '平台佣金': '直播佣金',
    '商品少发': '佣金回退',
    '客诉责任': '佣金回退',
    '履约超时': '门店承担'
  };

  function retargetCase(parsed, item) {
    if (!item) return false;
    var bill = null;
    (parsed.bills || []).forEach(function (row) {
      if (row.id === item.billId) bill = row;
    });
    if (!bill || !bill.lines || !bill.lines.length) return false;
    var want = LEGACY_SUBJECT[item.subject] || item.subject;
    var line = null;
    bill.lines.forEach(function (row) {
      if (line) return;
      if (row.caseId === item.id) line = row;
    });
    if (!line) {
      bill.lines.forEach(function (row) {
        if (line || (row.caseId && row.caseId !== item.id)) return;
        if (row.subject === want && row.settleTag !== '已结款' && row.kind === 'penalty') line = row;
      });
    }
    if (!line) {
      bill.lines.forEach(function (row) {
        if (line || (row.caseId && row.caseId !== item.id)) return;
        if (row.subject === want) line = row;
      });
    }
    if (!line) return false;
    var same = item.subject === line.subject && item.lineNo === line.billNo && item.orderNo === line.orderNo && line.caseId === item.id;
    item.subject = line.subject;
    item.title = line.title;
    item.kind = line.kind;
    item.amount = line.amount;
    item.orderNo = line.orderNo;
    item.lineNo = line.billNo;
    line.caseId = item.id;
    return !same;
  }

  /**
   * 门店档案列表里除悠悠生鲜外的店，各补两张已确认对账单。
   * 用门店编码对上档案，已有同号的不覆盖。
   */
  function ensureArchiveStoreBills(parsed) {
    if (!parsed || !Array.isArray(parsed.bills) || !Array.isArray(parsed.cases)) return false;
    var haveBill = {};
    var haveCase = {};
    parsed.bills.forEach(function (bill) {
      if (bill && bill.id) haveBill[bill.id] = true;
    });
    parsed.cases.forEach(function (item) {
      if (item && item.id) haveCase[item.id] = true;
    });
    var changed = false;
    [
      { id: 'BILL-ARCH-01-A', billNo: 'RC20261215101500', storeName: '中心店01', merchantNo: 'LF-LFGT-26080001', cutoff: '2026-12-15 10:15:00', confirmedAt: '2026-12-15 10:16:08', salt: 4 },
      { id: 'BILL-ARCH-01-B', billNo: 'RC20261208142000', storeName: '中心店01', merchantNo: 'LF-LFGT-26080001', cutoff: '2026-12-08 14:20:00', confirmedAt: '2026-12-08 14:21:33', salt: 5 },
      { id: 'BILL-ARCH-02-A', billNo: 'RC20261214113000', storeName: '鲜丰水果文一西路店', merchantNo: 'LF-LFGT-26080002', cutoff: '2026-12-14 11:30:00', confirmedAt: '2026-12-14 11:31:20', salt: 6 },
      { id: 'BILL-ARCH-02-B', billNo: 'RC20261205160000', storeName: '鲜丰水果文一西路店', merchantNo: 'LF-LFGT-26080002', cutoff: '2026-12-05 16:00:00', confirmedAt: '2026-12-05 16:02:11', salt: 7 },
      { id: 'BILL-ARCH-03-A', billNo: 'RC20261212183000', storeName: '测试通知', merchantNo: 'LF-HY-26040001', cutoff: '2026-12-12 18:30:00', confirmedAt: '2026-12-12 18:31:40', salt: 8 },
      { id: 'BILL-ARCH-03-B', billNo: 'RC20261130110000', storeName: '测试通知', merchantNo: 'LF-HY-26040001', cutoff: '2026-11-30 11:00:00', confirmedAt: '2026-11-30 11:01:18', salt: 4 },
      { id: 'BILL-ARCH-04-A', billNo: 'RC20261211100000', storeName: '111', merchantNo: 'LF-LFTX-26040001', cutoff: '2026-12-11 10:00:00', confirmedAt: '2026-12-11 10:01:05', salt: 5 },
      { id: 'BILL-ARCH-04-B', billNo: 'RC20261202150000', storeName: '111', merchantNo: 'LF-LFTX-26040001', cutoff: '2026-12-02 15:00:00', confirmedAt: '2026-12-02 15:02:44', salt: 6 },
      { id: 'BILL-ARCH-05-A', billNo: 'RC20261209164000', storeName: 'DDD', merchantNo: 'LF-LFST-26040001', cutoff: '2026-12-09 16:40:00', confirmedAt: '2026-12-09 16:41:27', salt: 7 },
      { id: 'BILL-ARCH-05-B', billNo: 'RC20261126113000', storeName: 'DDD', merchantNo: 'LF-LFST-26040001', cutoff: '2026-11-26 11:30:00', confirmedAt: '2026-11-26 11:31:09', salt: 8 },
      { id: 'BILL-ARCH-06-A', billNo: 'RC20261207120000', storeName: '张三', merchantNo: 'LF-LFYX-26040001', cutoff: '2026-12-07 12:00:00', confirmedAt: '2026-12-07 12:01:36', salt: 4 },
      { id: 'BILL-ARCH-06-B', billNo: 'RC20261122100000', storeName: '张三', merchantNo: 'LF-LFYX-26040001', cutoff: '2026-11-22 10:00:00', confirmedAt: '2026-11-22 10:02:15', salt: 5 }
    ].forEach(function (spec) {
      if (haveBill[spec.id]) return;
      parsed.bills.push(fillSnapshot({
        id: spec.id,
        billNo: spec.billNo,
        storeName: spec.storeName,
        merchantNo: spec.merchantNo,
        cutoff: spec.cutoff,
        confirmedAt: spec.confirmedAt
      }, spec.salt));
      changed = true;
    });
    [
      { id: 'YY-ARCH-01', billId: 'BILL-ARCH-01-A', billNo: 'RC20261215101500', storeName: '中心店01', merchantNo: 'LF-LFGT-26080001', subject: '佣金回退', status: 'pending', text: '这笔佣金回退和退款单金额对不上，请财务核对。', createdAt: '2026-12-15 10:18:00' },
      { id: 'YY-ARCH-02', billId: 'BILL-ARCH-02-A', billNo: 'RC20261214113000', storeName: '鲜丰水果文一西路店', merchantNo: 'LF-LFGT-26080002', subject: '门店承担', status: 'closed', text: '顾客退货原因不是门店造成的，这笔不该由门店承担。', result: '已核对售后单，扣款与退款一致，异议不成立。', createdAt: '2026-12-14 11:36:00', reviewedAt: '2026-12-14 15:20:00' },
      { id: 'YY-ARCH-03', billId: 'BILL-ARCH-03-A', billNo: 'RC20261212183000', storeName: '测试通知', merchantNo: 'LF-HY-26040001', subject: '门店承担', status: 'pending', text: '这笔门店承担不是我店责任，短少发生在仓配环节。', createdAt: '2026-12-12 18:40:00' },
      { id: 'YY-ARCH-04', billId: 'BILL-ARCH-04-A', billNo: 'RC20261211100000', storeName: '111', merchantNo: 'LF-LFTX-26040001', subject: '佣金回退', status: 'closed', text: '顾客只退了一件，回退佣金却按整单计算。', result: '已按退货件数核对，回退金额无误。', createdAt: '2026-12-11 10:12:00', reviewedAt: '2026-12-11 16:05:00' },
      { id: 'YY-ARCH-05', billId: 'BILL-ARCH-05-A', billNo: 'RC20261209164000', storeName: 'DDD', merchantNo: 'LF-LFST-26040001', subject: '佣金回退', status: 'pending', text: '退款完成后佣金没有按比例退回。', createdAt: '2026-12-09 16:48:00' },
      { id: 'YY-ARCH-06', billId: 'BILL-ARCH-06-A', billNo: 'RC20261207120000', storeName: '张三', merchantNo: 'LF-LFYX-26040001', subject: '门店承担', status: 'closed', text: '这笔承担金额和售后单不一致。', result: '已核对售后单，维持原扣款。', createdAt: '2026-12-07 12:10:00', reviewedAt: '2026-12-07 17:22:00' },
      { id: 'YY-ARCH-06B', billId: 'BILL-ARCH-06-B', billNo: 'RC20261122100000', storeName: '张三', merchantNo: 'LF-LFYX-26040001', subject: '佣金回退', status: 'pending', text: '实收重量和处罚单不一致，请重新核对。', createdAt: '2026-11-22 10:20:00' }
    ].forEach(function (spec) {
      if (haveCase[spec.id]) return;
      parsed.cases.push({
        id: spec.id,
        billId: spec.billId,
        billNo: spec.billNo,
        storeName: spec.storeName,
        merchantNo: spec.merchantNo,
        subject: spec.subject,
        title: spec.subject,
        kind: 'penalty',
        amount: 20,
        orderNo: '',
        lineNo: '',
        text: spec.text,
        images: [],
        status: spec.status,
        result: spec.result || '',
        resultImages: [],
        reviewer: spec.result ? '财务 / caiwu' : '',
        reviewedAt: spec.reviewedAt || '',
        createdAt: spec.createdAt
      });
      changed = true;
    });
    return changed;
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
      if (renameProcureSubject(parsed)) changed = true;
      if (renameTalkLabel(parsed)) changed = true;
      parsed.bills.forEach(function (bill) {
        if (isModernBill(bill)) return;
        var salt = 1;
        if (bill.id === 'BILL-SEED-02') salt = 2;
        if (bill.id === 'BILL-SEED-03') salt = 3;
        fillSnapshot(bill, salt);
        changed = true;
      });
      parsed.bills.forEach(function (bill) {
        if (ensureConfirmSubjects(bill)) changed = true;
      });
      parsed.bills.forEach(function (bill) {
        if (!bill.lines || !bill.lines.length) return;
        var view = statementFromLines(bill.lines, bill.cutoff, bill.period);
        if (bill.net !== view.confirmNet) {
          bill.net = view.confirmNet;
          changed = true;
        }
      });
      if (ensureDemoCases(parsed)) changed = true;
      if (ensureArchiveStoreBills(parsed)) changed = true;
      parsed.cases.forEach(function (item) {
        if (retargetCase(parsed, item)) changed = true;
        if (attachDemoOfficialImage(item)) changed = true;
        if (!item.thread || !item.thread.length) {
          ensureThread(item);
          changed = true;
        }
        if (item.status === 'accepted' || item.status === 'rejected') {
          item.status = 'closed';
          changed = true;
        }
        (item.thread || []).forEach(function (msg) {
          if (msg && (msg.status === 'accepted' || msg.status === 'rejected')) {
            msg.status = 'closed';
            changed = true;
          }
        });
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

  var LINE_GOODS = ['黄瓜 500g', '冰糖橙 2kg', '西兰花 400g', '番茄 500g', '鸡蛋 30枚', '牛奶 1L'];
  var LINE_NAMES = ['陈禾', '马文博', '孙宁', '郑兰', '周琪', '李哲'];

  function parseClock(text) {
    var d = new Date(String(text || '').replace(/-/g, '/'));
    return isNaN(d.getTime()) ? null : d;
  }

  function splitCents(total, count) {
    var out = [];
    if (count <= 0) return out;
    var base = Math.floor(total / count);
    var rest = total - base * count;
    var i;
    for (i = 0; i < count; i++) out.push(base + (i < rest ? 1 : 0));
    return out;
  }

  function penaltyReason(key) {
    if (key === '履约超时') return '订单超时未核销，按加盟合同约定扣款';
    if (key === '商品少发') return '实收短斤，按处罚单扣回差价';
    if (key === '客诉责任') return '商品问题客诉成立，按责任扣款';
    return '按约定扣款';
  }

  function sameStore(a, b) {
    var codeA = String((a && a.merchantNo) || '');
    var codeB = String((b && b.merchantNo) || '');
    if (codeA && codeB && codeA === codeB) return true;
    var nameA = String((a && a.storeName) || '');
    var nameB = String((b && b.storeName) || '');
    return !!(nameA && nameA === nameB);
  }

  /** 账期只在同一门店的已确认对账单之间衔接，门店端和后台用同一段文案。 */
  function periodOf(bill) {
    if (!bill) return '';
    if (bill.period) return bill.period;
    var prev = '';
    listBills().forEach(function (item) {
      if (!item || item.id === bill.id || !sameStore(item, bill)) return;
      var cut = String(item.cutoff || '');
      if (cut && cut < String(bill.cutoff || '') && cut > prev) prev = cut;
    });
    if (prev) return prev.slice(5, 16) + ' 至 ' + String(bill.cutoff || '').slice(5, 16);
    return '截至 ' + (bill.cutoff || '');
  }

  /**
   * 没有落库明细的历史单，按项目金额拆成与门店对账记录相同的明细。
   * 有异议的那一笔用异议单上的单号和金额，避免两边对不上。
   */
  function synthesizeLines(bill) {
    var cases = casesOf(bill.id);
    var used = {};
    var lines = [];
    var base = parseClock(bill.cutoff) || new Date();
    var seq = 0;
    (bill.subjects || []).forEach(function (subject) {
      var related = cases.filter(function (item) {
        return item.subject === subject.key && !used[item.id];
      });
      var count = Number(subject.count) || 0;
      if (count < related.length) count = related.length;
      if (!count) return;
      var relatedCents = 0;
      related.forEach(function (item) {
        relatedCents += Math.round((Number(item.amount) || 0) * 100);
      });
      var remain = Math.round((Number(subject.amount) || 0) * 100) - relatedCents;
      if (remain < 0) remain = 0;
      var filler = count - related.length;
      var parts = splitCents(remain, filler);
      related.forEach(function (item) {
        used[item.id] = true;
        seq += 1;
        var at = new Date(base.getTime() - seq * 4 * 60 * 1000);
        lines.push({
          id: bill.id + '-L' + seq,
          caseId: item.id,
          kind: subject.kind,
          subject: subject.key,
          title: item.title || subject.key,
          amount: Math.round((Number(item.amount) || 0) * 100) / 100,
          orderNo: item.orderNo || '',
          billNo: item.lineNo || item.orderNo || '',
          reason: subject.kind === 'penalty' ? penaltyReason(subject.key) : '',
          contact: '',
          paid: 0,
          time: formatNow(at)
        });
      });
      var i;
      for (i = 0; i < filler; i++) {
        seq += 1;
        var when = new Date(base.getTime() - seq * 4 * 60 * 1000);
        var amount = Math.round(parts[i]) / 100;
        var orderNo = String(612965400000 + seq);
        lines.push({
          id: bill.id + '-L' + seq,
          kind: subject.kind,
          subject: subject.key,
          title: subject.kind === 'commission'
            ? LINE_GOODS[seq % LINE_GOODS.length] + ' * 1 共1件商品'
            : subject.key,
          amount: amount,
          orderNo: orderNo,
          billNo: subject.kind === 'penalty' ? ('CF' + String(bill.cutoff || '').replace(/\D/g, '').slice(0, 8) + pad(seq)) : orderNo,
          reason: subject.kind === 'penalty' ? penaltyReason(subject.key) : '',
          contact: subject.kind === 'commission' ? LINE_NAMES[seq % LINE_NAMES.length] : '',
          paid: subject.kind === 'commission' ? Math.round(amount / 0.08 * 100) / 100 : 0,
          time: formatNow(when)
        });
      }
    });
    lines.sort(function (a, b) {
      return String(b.time).localeCompare(String(a.time));
    });
    return lines;
  }

  function statementOf(bill) {
    if (!bill) return statementFromLines([], '', '');
    return statementFromLines(linesOf(bill), bill.cutoff, bill.period);
  }

  function linesOf(bill) {
    if (!bill) return [];
    var lines = [];
    if (bill.lines && bill.lines.length) {
      lines = bill.lines.filter(function (row) {
        return row && needsConfirmSubject(row.subject);
      });
      return lines.slice().sort(function (a, b) {
        return String(b.time).localeCompare(String(a.time));
      });
    }
    return synthesizeLines(bill).filter(function (row) {
      return row && needsConfirmSubject(row.subject);
    });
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
      period: spec.period || '',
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
          channel: row.channel || '',
          settleTag: row.settleTag || '',
          time: row.time || '',
          disputed: !!row.disputed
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
        lineId: item.lineId || '',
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
    syncDisputeFreeze();
    return { ok: true, billId: billId };
  }

  /**
   * 收入异议在门店确认关闭前一直冻着。
   * 待平台处理、待处理都冻。门店关闭后，除「其他」外才解冻。「其他」只做图文说明，冻结继续留着。扣款异议不冻。已关闭不冻。
   */
  function pendingIncomeDisputeAmount() {
    var data = load();
    var pendingByLine = {};
    var closed = {};
    var orphan = 0;
    (data.cases || []).forEach(function (item) {
      var lineId = item.lineId || '';
      var amt = Math.abs(Number(item.amount) || 0);
      var held = incomeStillHeld(item);
      if (!lineId) {
        if (held) orphan += amt;
        return;
      }
      if (held) pendingByLine[lineId] = amt;
      else if (item.kind !== 'penalty') closed[lineId] = true;
    });
    var sum = orphan;
    Object.keys(pendingByLine).forEach(function (id) { sum += pendingByLine[id]; });
    try {
      var raw = localStorage.getItem('lf_store_wd_reconcile_v1');
      var store = raw ? JSON.parse(raw) : null;
      var records = store && store.records ? store.records : {};
      Object.keys(records).forEach(function (id) {
        var rec = records[id];
        if (!rec || rec.status !== 'dispute' || rec.kind === 'penalty') return;
        if (pendingByLine[id] || closed[id]) return;
        sum += Math.abs(Number(rec.amount) || 0);
      });
    } catch (e) { /* 本地对账记录读不到时，只按已归档异议冻结 */ }
    return Math.round(sum * 100) / 100;
  }

  function syncDisputeFreeze() {
    var amount = pendingIncomeDisputeAmount();
    var wallet = global.StoreWalletDemo;
    if (wallet && typeof wallet.setDisputeFrozen === 'function') {
      wallet.setDisputeFrozen(amount);
      return amount;
    }
    try {
      var key = 'lf_store_wallet_demo_v27';
      var raw = localStorage.getItem(key);
      if (!raw) return amount;
      var saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.ledgers)) return amount;
      saved.disputeFrozen = amount;
      localStorage.setItem(key, JSON.stringify(saved));
    } catch (e) { /* 钱包还没打开过时，下次进提现页会再对一次 */ }
    return amount;
  }

  /**
   * 有资金进出才记账变。扣款补回记收入，冲掉收入记支出。
   * 直播佣金、商城佣金的冲减归入已有的「佣金回退」，其余冲减记「异议冲减」。
   */
  function disputeBizType(found, method, direction) {
    if (direction === '减少') {
      var subject = String((found && found.subject) || '');
      if (subject.indexOf('佣金') >= 0) return '佣金回退';
      return '异议冲减';
    }
    var id = method && method.id;
    if (id === 'refund_back') return '异议退回';
    if (id === 'topup') return '异议补差';
    return '异议补款';
  }

  function adjustBalance(direction, amount, found, method) {
    var wallet = global.StoreWalletDemo;
    if (!wallet || typeof wallet.applyDisputeFund !== 'function') {
      return { ok: false, message: '钱包模块未加载，没法入账' };
    }
    var remark = [
      '异议单 ' + ((found && found.id) || ''),
      '对账单 ' + ((found && found.billNo) || ''),
      (found && found.subject) || '',
      (method && method.label) || ''
    ].filter(Boolean).join(' · ');
    return wallet.applyDisputeFund(direction, amount, {
      bizType: disputeBizType(found, method, direction),
      bizNo: (found && found.id) || '',
      remark: remark.slice(0, 100),
      operator: '财务 / caiwu',
      counterparty: '平台',
      lineCover: Math.abs(Number(found && found.amount) || 0) || amount
    });
  }

  function reviewCase(id, patch) {
    patch = patch || {};
    var result = String(patch.result || '').trim();
    var images = copyImages(patch.images);
    if (!result) return { ok: false, message: '请填写处理说明' };
    var data = load();
    var found = null;
    data.cases.forEach(function (item) {
      if (item.id === id) found = item;
    });
    if (!found) return { ok: false, message: '找不到这张异议' };
    if (found.status !== 'pending' && found.status !== 'negotiate') {
      return { ok: false, message: '这张异议已给出结果。等门店确认时请跟进，不再重复处理。' };
    }
    var method = methodOf(found, patch.method);
    if (!method) return { ok: false, message: '请选择处理方式' };
    var lineAmount = Math.abs(Number(found.amount) || 0);
    var creditAmount = 0;
    var adjustAccount = '';
    var adjustDir = '';
    var adjustReason = '';
    if (method.credit === 'input') {
      creditAmount = Math.round(Number(patch.amount) * 100) / 100;
      if (!(creditAmount > 0)) return { ok: false, message: '请填写补差金额' };
    } else if (method.credit === 'full') {
      creditAmount = lineAmount;
    } else if (method.credit === 'adjust') {
      var profile = adjustProfile(found);
      creditAmount = Math.round(Number(patch.amount) * 100) / 100;
      adjustDir = String(patch.direction || profile.directions[0] || '').trim();
      adjustReason = String(patch.reason || '').trim();
      adjustAccount = profile.account;
      if (!(creditAmount > 0)) return { ok: false, message: '请填写调账金额' };
      if (creditAmount > profile.line + 0.001) return { ok: false, message: '调账金额不能大于本次扣款金额' };
      if (profile.commission && creditAmount > 100.001) return { ok: false, message: '佣金调账金额不能超过 100' };
      if (profile.directions.indexOf(adjustDir) < 0) return { ok: false, message: '调账方向与项目不符' };
      var reasonList = profile.reasons[adjustDir] || [];
      if (!adjustReason) adjustReason = reasonList[0] || '';
      if (reasonList.indexOf(adjustReason) < 0) return { ok: false, message: '调账原因与项目不符' };
      var wallet = global.StoreWalletDemo;
      if (!wallet || typeof wallet.applyManualAdjust !== 'function') {
        return { ok: false, message: '钱包调账不可用' };
      }
      var paid = wallet.applyManualAdjust(adjustAccount, adjustDir, creditAmount, {
        reason: adjustReason,
        remark: result,
        operator: patch.reviewer || '财务 / caiwu',
        media: patch.media || [],
        bizNo: found.id
      });
      if (!paid || !paid.ok) return { ok: false, message: (paid && paid.message) || '调账失败' };
      found.creditedAmount = creditAmount;
    }
    var alreadyCredited = Number(found.creditedAmount) || 0;
    if (method.credit === 'full' || method.credit === 'input') {
      var delta = Math.round((creditAmount - alreadyCredited) * 100) / 100;
      if (delta > 0.009) {
        var pay = adjustBalance('增加', delta, found, method);
        if (!pay || !pay.ok) return { ok: false, message: (pay && pay.message) || '入账失败' };
        found.creditedAmount = Math.round((alreadyCredited + delta) * 100) / 100;
      }
    }
    images = images.concat(copyAdjustMedia(patch.media));
    ensureThread(found);
    var now = formatNow();
    var reviewer = patch.reviewer || '财务 / caiwu';
    var status = method.talk ? 'negotiate' : 'await_store';
    found.handle = {
      method: method.id,
      methodLabel: method.label,
      credit: method.credit,
      amount: method.credit === 'writeoff' ? lineAmount : creditAmount,
      release: !!method.release,
      writtenOff: false,
      account: adjustAccount || ((method.credit === 'full' || method.credit === 'input') ? '余额账户' : ''),
      direction: adjustDir,
      reason: adjustReason
    };
    found.thread.push({
      role: 'official',
      text: result,
      images: images,
      status: status,
      method: method.id,
      methodLabel: method.label,
      reviewer: reviewer,
      at: now
    });
    found.status = status;
    found.result = result;
    found.resultImages = images;
    found.reviewer = reviewer;
    found.reviewedAt = now;
    save(data);
    syncDisputeFreeze();
    return { ok: true, item: found };
  }

  function roundMoney(n) {
    return Math.round(Number(n) * 100) / 100;
  }

  /** 已经打进门店账户的金额记在哪个账户上。原路退回、补差进余额。 */
  function creditedAccount(found) {
    var handle = (found && found.handle) || {};
    if (handle.account) return handle.account;
    if ((Number(found && found.creditedAmount) || 0) > 0) return '余额账户';
    return '';
  }

  function walletMove(found, account, direction, amount, reason, remark, reviewer) {
    var wallet = global.StoreWalletDemo;
    if (!wallet || typeof wallet.applyManualAdjust !== 'function') {
      return { ok: false, message: '钱包调账不可用' };
    }
    if (!(amount > 0.009)) return { ok: true };
    return wallet.applyManualAdjust(account, direction, amount, {
      reason: reason || (account === '保证金账户' ? '保证金补缴' : '退款'),
      remark: remark,
      operator: reviewer || '财务 / caiwu',
      bizNo: found.id
    });
  }

  /**
   * 门店确认前变更处理方式。原操作留着，再记一条变更。
   * 款项按新的处理方式对齐：少了补差额，多了冲回差额，不重复打整笔。
   */
  function changeCase(id, patch) {
    patch = patch || {};
    var result = String(patch.result || '').trim();
    var images = copyImages(patch.images);
    if (!result) return { ok: false, message: '请填写处理说明' };
    var data = load();
    var found = null;
    data.cases.forEach(function (item) {
      if (item.id === id) found = item;
    });
    if (!found) return { ok: false, message: '找不到这张异议' };
    if (found.status !== 'await_store') {
      return { ok: false, message: '只有门店确认前可以变更处理方式' };
    }
    var method = methodOf(found, patch.method);
    if (!method) return { ok: false, message: '请选择处理方式' };
    var lineAmount = Math.abs(Number(found.amount) || 0);
    var creditAmount = 0;
    var adjustAccount = '';
    var adjustDir = '';
    var adjustReason = '';
    if (method.credit === 'input') {
      creditAmount = roundMoney(patch.amount);
      if (!(creditAmount > 0)) return { ok: false, message: '请填写补差金额' };
    } else if (method.credit === 'full') {
      creditAmount = lineAmount;
    } else if (method.credit === 'adjust') {
      var profile = adjustProfile(found);
      creditAmount = roundMoney(patch.amount);
      adjustDir = String(patch.direction || profile.directions[0] || '').trim();
      adjustReason = String(patch.reason || '').trim();
      adjustAccount = profile.account;
      if (!(creditAmount > 0)) return { ok: false, message: '请填写调账金额' };
      if (creditAmount > profile.line + 0.001) return { ok: false, message: '调账金额不能大于本次扣款金额' };
      if (profile.commission && creditAmount > 100.001) return { ok: false, message: '佣金调账金额不能超过 100' };
      if (profile.directions.indexOf(adjustDir) < 0) return { ok: false, message: '调账方向与项目不符' };
      var reasonList = profile.reasons[adjustDir] || [];
      if (!adjustReason) adjustReason = reasonList[0] || '';
      if (reasonList.indexOf(adjustReason) < 0) return { ok: false, message: '调账原因与项目不符' };
    }
    var walletCredit = (method.credit === 'adjust' || method.credit === 'full' || method.credit === 'input') ? creditAmount : 0;
    var newAccount = method.credit === 'adjust'
      ? adjustAccount
      : ((method.credit === 'full' || method.credit === 'input') ? '余额账户' : '');
    var oldAmt = roundMoney(found.creditedAmount);
    var oldAccount = creditedAccount(found) || '余额账户';
    var reviewer = patch.reviewer || '财务 / caiwu';
    var oldHandle = found.handle || {};
    var oldReason = oldHandle.reason || (oldAccount === '保证金账户' ? '保证金补缴' : '退款');
    var split = oldAmt > 0.009 && walletCredit > 0.009 && oldAccount !== newAccount;

    function payNew(amount) {
      if (!(amount > 0.009)) return { ok: true };
      if (method.credit === 'adjust') {
        var wallet = global.StoreWalletDemo;
        if (!wallet || typeof wallet.applyManualAdjust !== 'function') {
          return { ok: false, message: '钱包调账不可用' };
        }
        return wallet.applyManualAdjust(adjustAccount, adjustDir, amount, {
          reason: adjustReason,
          remark: result,
          operator: reviewer,
          media: patch.media || [],
          bizNo: found.id
        });
      }
      return adjustBalance('增加', amount, found, method);
    }

    if (split) {
      var backed = walletMove(found, oldAccount, '减少', oldAmt, oldReason, '变更处理方式，冲回原处理', reviewer);
      if (!backed || !backed.ok) {
        return { ok: false, message: (backed && backed.message) || '原处理的款项冲不回来，处理方式未变更' };
      }
      var repaid = payNew(walletCredit);
      if (!repaid || !repaid.ok) {
        walletMove(found, oldAccount, '增加', oldAmt, oldReason, '变更未完成，退回冲销', reviewer);
        return { ok: false, message: (repaid && repaid.message) || '新处理方式打款失败，处理方式未变更' };
      }
    } else {
      var delta = roundMoney(walletCredit - oldAmt);
      if (delta > 0.009) {
        var up = payNew(delta);
        if (!up || !up.ok) return { ok: false, message: (up && up.message) || '打款失败，处理方式未变更' };
      } else if (delta < -0.009) {
        var down = walletMove(found, oldAccount, '减少', Math.abs(delta), oldReason, '变更处理方式，冲回原处理', reviewer);
        if (!down || !down.ok) {
          return { ok: false, message: (down && down.message) || '原处理的款项冲不回来，处理方式未变更' };
        }
      }
    }

    images = images.concat(copyAdjustMedia(patch.media));
    ensureThread(found);
    var hasOrigin = false;
    (found.thread || []).forEach(function (msg) {
      if (hasOrigin || !msg || msg.role !== 'official') return;
      if (msg.op === 'follow' || msg.op === 'change') return;
      msg.op = 'origin';
      hasOrigin = true;
    });
    var now = formatNow();
    if (!hasOrigin) {
      found.thread.push({
        role: 'official',
        op: 'origin',
        text: found.result || (oldHandle.methodLabel || '原处理'),
        images: copyImages(found.resultImages),
        status: 'await_store',
        method: oldHandle.method || '',
        methodLabel: oldHandle.methodLabel || '',
        reviewer: found.reviewer || reviewer,
        at: found.reviewedAt || now
      });
    }
    var status = method.talk ? 'negotiate' : 'await_store';
    found.thread.push({
      role: 'official',
      op: 'change',
      text: result,
      images: images,
      status: status,
      method: method.id,
      methodLabel: method.label,
      reviewer: reviewer,
      at: now
    });
    found.handle = {
      method: method.id,
      methodLabel: method.label,
      credit: method.credit,
      amount: method.credit === 'writeoff' ? lineAmount : walletCredit,
      release: !!method.release,
      writtenOff: false,
      account: newAccount,
      direction: adjustDir,
      reason: adjustReason
    };
    found.creditedAmount = walletCredit;
    found.status = status;
    found.result = result;
    found.resultImages = images;
    found.reviewer = reviewer;
    found.reviewedAt = now;
    save(data);
    syncDisputeFreeze();
    return { ok: true, item: found };
  }

  /** 结果已经给出、等门店确认时，平台只补充跟进说明，不再打款、不改处理方式。 */
  function followUpCase(id, patch) {
    patch = patch || {};
    var text = String(patch.text || patch.result || '').trim();
    var images = copyImages(patch.images);
    if (!text) return { ok: false, message: '请填写跟进说明' };
    var data = load();
    var found = null;
    data.cases.forEach(function (item) {
      if (item.id === id) found = item;
    });
    if (!found) return { ok: false, message: '找不到这张异议' };
    if (found.status !== 'await_store') return { ok: false, message: '还没给出结果，请先处理' };
    ensureThread(found);
    var now = formatNow();
    var reviewer = patch.reviewer || '财务 / caiwu';
    found.thread.push({
      role: 'official',
      op: 'follow',
      text: text,
      images: images,
      status: 'await_store',
      method: (found.handle && found.handle.method) || '',
      methodLabel: (found.handle && found.handle.methodLabel) || '',
      reviewer: reviewer,
      at: now
    });
    found.result = text;
    found.reviewer = reviewer;
    found.reviewedAt = now;
    save(data);
    return { ok: true, item: found };
  }

  /** 门店确认平台的处理结果并关闭。收入异议在这里解冻；冲减的不再回到可提现。 */
  function closeCase(id) {
    var data = load();
    var found = null;
    data.cases.forEach(function (item) {
      if (item.id === id) found = item;
    });
    if (!found) return { ok: false, message: '找不到这张异议' };
    if (!isStoreTurn(found.status)) return { ok: false, message: '平台处理中，还不能关闭' };
    var handle = found.handle || {};
    var talk = found.status === 'negotiate' || isTalkMethod(handle.method);
    if (talk && found.kind !== 'penalty') {
      handle.release = true;
      found.handle = handle;
    }
    if (!talk && handle.credit === 'writeoff' && !handle.writtenOff) {
      var pay = adjustBalance('减少', handle.amount, found, { id: 'writeoff', label: '冲减这笔收入' });
      if (!pay || !pay.ok) return { ok: false, message: (pay && pay.message) || '冲减失败' };
      handle.writtenOff = true;
      found.handle = handle;
    }
    ensureThread(found);
    var now = formatNow();
    var unfreeze = !!handle.release && found.kind !== 'penalty';
    var noteOnly = handle.credit === 'note';
    var closeText = talk
      ? (unfreeze ? '已确认关闭，按原来的账维持，冻结金额解冻' : '已确认关闭，按原来的账维持')
      : (unfreeze
        ? '已确认处理结果并关闭，冻结金额解冻'
        : (noteOnly ? '已确认处理结果并关闭。线上资金未变动。' : '已确认处理结果并关闭'));
    found.thread.push({
      role: 'store',
      text: closeText,
      at: now
    });
    found.status = 'closed';
    found.closedAt = now;
    save(data);
    syncDisputeFreeze();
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
    if (found.status === 'pending') return { ok: false, message: '平台处理中，暂不能回复' };
    if (found.status === 'closed' || found.status === 'accepted' || found.status === 'rejected') {
      return { ok: false, message: '这张异议已关闭' };
    }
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
    syncDisputeFreeze();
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

  /** 丰银宝只看当前这家店。门店档案里其他店的对账单留在后台。 */
  function appStore() {
    var wallet = global.StoreWalletDemo;
    var snap = wallet && typeof wallet.snapshot === 'function' ? wallet.snapshot() : null;
    return {
      storeName: (snap && snap.storeName) || '悠悠生鲜超市',
      merchantNo: (snap && snap.merchantNo) || ''
    };
  }

  function visibleBills() {
    if (h5Demo() === 'empty') return [];
    var mine = appStore();
    return listBills().filter(function (bill) { return sameStore(bill, mine); });
  }

  function visibleCases() {
    if (h5Demo() === 'empty') return [];
    var mine = appStore();
    return listCases().filter(function (item) { return sameStore(item, mine); });
  }

  global.StoreReconcileArchive = {
    STATUS_TEXT: STATUS_TEXT,
    statusLabel: statusLabel,
    methodsFor: methodsFor,
    adjustProfile: adjustProfile,
    closeCase: closeCase,
    awaitingStoreCount: function () {
      return listCases().filter(function (item) { return item.status === 'await_store'; }).length;
    },
    listBills: listBills,
    listCases: listCases,
    visibleCases: visibleCases,
    casesOf: casesOf,
    getBill: getBill,
    getCase: getCase,
    linesOf: linesOf,
    periodOf: periodOf,
    statementOf: statementOf,
    syncDisputeFreeze: syncDisputeFreeze,
    settleTagOf: settleTagOf,
    statementStatus: statementStatus,
    needsConfirmSubject: needsConfirmSubject,
    addConfirmedBill: addConfirmedBill,
    reviewCase: reviewCase,
    changeCase: changeCase,
    followUpCase: followUpCase,
    replyCase: replyCase,
    h5Demo: h5Demo,
    setH5Demo: setH5Demo,
    visibleBills: visibleBills,
    formatNow: formatNow
  };
})(window);
