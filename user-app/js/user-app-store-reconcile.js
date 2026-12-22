/**
 * 丰银宝 · 已确认提现对账
 * 已确认的对账单和提现页、PC 对账单确认同一套科目和状态：待结款、已结款。
 * 异议和官方处理结果放在对账单下面。官方处理后门店还可以继续回复。
 */
(function () {
  var api = window.StoreReconcileArchive;
  var PAGE_SIZE = 20;
  var GOODS = ['黄瓜 500g', '冰糖橙 2kg', '西兰花 400g', '番茄 500g', '鸡蛋 30枚', '牛奶 1L'];
  var NAMES = ['陈禾', '马文博', '孙宁', '郑兰', '周琪', '李哲'];
  var view = 'list';
  var listTab = 'bills';
  var caseId = '';
  var caseFilter = '';
  var billFrom = '';
  var billId = '';
  var tabKey = '全部';
  var lineId = '';
  var page = 1;
  var keepScroll = false;
  var replyDraft = {};
  var rangeStart = '';
  var rangeEnd = '';
  var rangeNote = '';
  var calField = '';
  var calCursor = null;

  function $(id) {
    return document.getElementById(id);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  function signed(kind, amount) {
    var neg = kind === 'penalty' || Number(amount) < 0;
    var cls = neg ? 'is-out' : 'is-in';
    var sign = neg ? '-' : '+';
    return '<b class="' + cls + '">' + sign + '¥' + money(Math.abs(amount)) + '</b>';
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatTime(d) {
    return (
      d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
    );
  }

  function parseTime(text) {
    var d = new Date(String(text || '').replace(/-/g, '/'));
    return isNaN(d.getTime()) ? null : d;
  }

  function startOfToday() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function ymd(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function parseYmd(text) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ''));
    if (!m) return null;
    var year = Number(m[1]);
    var month = Number(m[2]) - 1;
    var day = Number(m[3]);
    var d = new Date(year, month, day);
    if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) return null;
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function addMonths(d, count) {
    return new Date(d.getFullYear(), d.getMonth() + count, d.getDate());
  }

  /** 开始日往后满一个月的前一天。9 月 10 日开始，最晚到 10 月 9 日。 */
  function maxEndFor(start) {
    var limit = addMonths(start, 1);
    limit.setDate(limit.getDate() - 1);
    limit.setHours(0, 0, 0, 0);
    var today = startOfToday();
    return limit.getTime() > today.getTime() ? today : limit;
  }

  function minStartFor(end) {
    var limit = addMonths(end, -1);
    limit.setDate(limit.getDate() + 1);
    limit.setHours(0, 0, 0, 0);
    return limit;
  }

  function cnMonthDay(d) {
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function initRange() {
    var today = startOfToday();
    rangeEnd = ymd(today);
    rangeStart = ymd(minStartFor(today));
    rangeNote = '';
  }

  function commitRange(which, startRaw, endRaw) {
    var today = startOfToday();
    var start = parseYmd(startRaw);
    var end = parseYmd(endRaw);
    var note = '';
    if (!start || !end) {
      rangeNote = '请选择开始和结束日期';
      render();
      return;
    }
    if (start.getTime() > today.getTime()) {
      start = today;
      note = '开始日期不能晚于今天';
    }
    if (end.getTime() > today.getTime()) {
      end = today;
      note = note || '截止日期不能晚于今天';
    }
    if (start.getTime() > end.getTime()) {
      if (which === 'end') start = new Date(end.getTime());
      else end = new Date(start.getTime());
    }
    var limit = maxEndFor(start);
    if (end.getTime() > limit.getTime()) {
      end = limit;
      note = note || ('一次最多选择一个月，结束日期已改为' + cnMonthDay(limit));
    }
    rangeStart = ymd(start);
    rangeEnd = ymd(end);
    rangeNote = note;
    render();
  }

  function previousCutoff(bill) {
    var prev = '';
    api.visibleBills().forEach(function (item) {
      if (!item || item.id === bill.id) return;
      var cut = String(item.cutoff || '');
      if (cut && cut < String(bill.cutoff || '') && cut > prev) prev = cut;
    });
    return prev;
  }

  /** 对账单账期和所选日期有交集才展示。最早一张没有上一段时，只看截止日是否落在区间里。 */
  function billInRange(bill) {
    var start = parseYmd(rangeStart);
    var end = parseYmd(rangeEnd);
    if (!start || !end) return false;
    var cutoff = parseTime(bill && bill.cutoff);
    if (!cutoff) return false;
    var rangeTo = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999);
    if (cutoff.getTime() < start.getTime()) return false;
    var prev = previousCutoff(bill);
    if (!prev) {
      var day = new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate());
      return day.getTime() >= start.getTime() && day.getTime() <= end.getTime();
    }
    var prevAt = parseTime(prev);
    return !prevAt || prevAt.getTime() < rangeTo.getTime();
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
    var order = ['直播佣金', '商城佣金', 'POS收入', '佣金回退', '门店承担', '采购付款'];
    var index = order.indexOf(key);
    if (index >= 0) return index;
    if (kind === 'commission' || kind === 'pos') return 20;
    return 40;
  }

  function penaltyReason(key) {
    if (key === '履约超时') return '订单超时未核销，按加盟合同约定扣款';
    if (key === '商品少发') return '实收短斤，按处罚单扣回差价';
    if (key === '客诉责任') return '商品问题客诉成立，按责任扣款';
    return '按约定扣款';
  }

  function workbenchHref() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('return') === 'withdraw') {
      return 'store-withdraw.html?from=' + encodeURIComponent(params.get('from') || 'store-app');
    }
    return '../../store-app/h5/home.html';
  }

  function caseSummary(bill) {
    var cases = api.casesOf(bill.id);
    if (!cases.length) return '<span class="ua-rc-tag is-none">无异议</span>';
    var platform = cases.filter(function (item) { return item.status === 'pending'; }).length;
    var turn = cases.filter(function (item) { return item.status === 'negotiate' || item.status === 'await_store'; }).length;
    if (turn) return '<span class="ua-rc-tag is-pending">' + turn + ' 笔待处理</span>';
    if (platform) return '<span class="ua-rc-tag is-pending">' + platform + ' 笔待平台处理</span>';
    return '<span class="ua-rc-tag is-accepted">异议已处理</span>';
  }

  function photos(images) {
    if (!images || !images.length) return '';
    return '<div class="ua-rc-photos">' + images.map(function (img) {
      return '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '">';
    }).join('') + '</div>';
  }

  function latestCutoff() {
    var latest = '';
    api.visibleBills().forEach(function (bill) {
      var cut = String((bill && bill.cutoff) || '');
      if (cut > latest) latest = cut;
    });
    return latest;
  }

  function periodLabel(bill) {
    if (api && typeof api.periodOf === 'function') return api.periodOf(bill);
    var prev = '';
    api.visibleBills().forEach(function (item) {
      var cut = String((item && item.cutoff) || '');
      if (item.id === bill.id) return;
      if (cut && cut < String(bill.cutoff) && cut > prev) prev = cut;
    });
    if (prev) return prev.slice(5, 16) + ' 至 ' + String(bill.cutoff).slice(5, 16);
    return '截至 ' + (bill.cutoff || '');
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

  function caseForLine(bill, line) {
    var cases = api.casesOf(bill.id);
    var i;
    for (i = 0; i < cases.length; i++) {
      var item = cases[i];
      if (line.caseId && line.caseId === item.id) return item;
      if (line.billNo && (line.billNo === item.lineNo || line.billNo === item.orderNo)) return item;
      if (line.orderNo && line.orderNo === item.orderNo && (!line.subject || line.subject === item.subject)) return item;
    }
    return null;
  }

  function synthesizeLines(bill) {
    var cases = api.casesOf(bill.id);
    var used = {};
    var lines = [];
    var base = parseTime(bill.cutoff) || new Date();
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
          time: formatTime(at)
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
            ? GOODS[seq % GOODS.length] + ' * 1 共1件商品'
            : subject.key,
          amount: amount,
          orderNo: orderNo,
          billNo: subject.kind === 'penalty' ? ('CF' + String(bill.cutoff || '').replace(/\D/g, '').slice(0, 8) + pad(seq)) : orderNo,
          reason: subject.kind === 'penalty' ? penaltyReason(subject.key) : '',
          contact: subject.kind === 'commission' ? NAMES[seq % NAMES.length] : '',
          paid: subject.kind === 'commission' ? Math.round(amount / 0.08 * 100) / 100 : 0,
          time: formatTime(when)
        });
      }
    });
    lines.sort(function (a, b) {
      return String(b.time).localeCompare(String(a.time));
    });
    return lines;
  }

  function billLines(bill) {
    var lines;
    if (bill.lines && bill.lines.length) {
      lines = bill.lines.slice().sort(function (a, b) {
        return String(b.time).localeCompare(String(a.time));
      });
    } else {
      lines = synthesizeLines(bill);
    }
    return lines.filter(function (line) {
      return !api || typeof api.needsConfirmSubject !== 'function' || api.needsConfirmSubject(line && line.subject);
    });
  }

  function renderMake() {
    var cut = latestCutoff();
    var tip = cut
      ? '上一张已确认到 ' + cut + '。可以把这之后到现在还没对过的账，生成一张对账单并确认。'
      : '还没有已确认的对账单。可以把当前未对账的内容生成第一张。';
    return (
      '<section class="ua-rc-make">' +
        '<p>' + esc(tip) + '</p>' +
        '<button type="button" data-rc-make>生成对账单</button>' +
      '</section>'
    );
  }

  /** 结束日期：开始日当天到其后满一个月的前一天，且不晚于今天。超出的日期置灰。 */
  function dayAllowed(field, date) {
    var today = startOfToday();
    if (date.getTime() > today.getTime()) return false;
    if (field === 'start') return true;
    var start = parseYmd(rangeStart);
    if (!start || date.getTime() < start.getTime()) return false;
    return date.getTime() <= maxEndFor(start).getTime();
  }

  function renderCalendar() {
    if (!calField || !calCursor) return '';
    var year = calCursor.getFullYear();
    var month = calCursor.getMonth();
    var first = new Date(year, month, 1);
    var lead = (first.getDay() + 6) % 7;
    var count = new Date(year, month + 1, 0).getDate();
    var cells = '';
    var i;
    for (i = 0; i < lead; i++) cells += '<span class="ua-rc-cal__pad"></span>';
    for (i = 1; i <= count; i++) {
      var date = new Date(year, month, i);
      var key = ymd(date);
      var allowed = dayAllowed(calField, date);
      var picked = key === (calField === 'start' ? rangeStart : rangeEnd);
      cells += '<button type="button" class="ua-rc-cal__day' + (picked ? ' is-on' : '') + '"' +
        (allowed ? ' data-rc-cal-day="' + key + '"' : ' disabled') + '>' + i + '</button>';
    }
    return (
      '<div class="ua-rc-cal">' +
        '<div class="ua-rc-cal__bar">' +
          '<button type="button" class="ua-rc-cal__nav" data-rc-cal-nav="-1" aria-label="上个月">‹</button>' +
          '<b>' + year + '年' + (month + 1) + '月</b>' +
          '<button type="button" class="ua-rc-cal__nav" data-rc-cal-nav="1" aria-label="下个月">›</button>' +
        '</div>' +
        '<div class="ua-rc-cal__week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>' +
        '<div class="ua-rc-cal__grid">' + cells + '</div>' +
      '</div>'
    );
  }

  function renderRange() {
    return (
      '<div class="ua-rc-range">' +
        '<div class="ua-rc-range__row">' +
          '<label class="ua-rc-range__field"><span>开始日期</span>' +
            '<button type="button" class="ua-rc-range__date' + (calField === 'start' ? ' is-open' : '') + '" data-rc-cal="start">' + esc(rangeStart) + '</button>' +
          '</label>' +
          '<span class="ua-rc-range__sep">至</span>' +
          '<label class="ua-rc-range__field"><span>结束日期</span>' +
            '<button type="button" class="ua-rc-range__date' + (calField === 'end' ? ' is-open' : '') + '" data-rc-cal="end">' + esc(rangeEnd) + '</button>' +
          '</label>' +
        '</div>' +
        renderCalendar() +
        (rangeNote ? '<p class="ua-rc-range__err">' + esc(rangeNote) + '</p>' : '') +
        '<button type="button" data-rc-range-query>查询</button>' +
      '</div>'
    );
  }

  function renderBills() {
    var all = api.visibleBills();
    var bills = all.filter(billInRange);
    if (!all.length) return '<p class="ua-rc-empty">暂无已确认的对账单</p>';
    if (!bills.length) return '<p class="ua-rc-empty">这个时间段没有已确认的对账单</p>';
    return bills.map(function (bill) {
        var netCls = Number(bill.net) < 0 ? 'is-out' : 'is-in';
        var netSign = Number(bill.net) < 0 ? '-' : '+';
        return (
          '<button type="button" class="ua-rc-bill" data-rc-bill="' + esc(bill.id) + '">' +
            '<div class="ua-rc-bill__top">' +
              '<span class="ua-rc-bill__no">' + esc(bill.billNo) + '</span>' +
              '<span class="ua-rc-bill__net ' + netCls + '">' + netSign + '¥' + money(Math.abs(bill.net)) + '</span>' +
            '</div>' +
            '<div class="ua-rc-bill__meta">截止 ' + esc(bill.cutoff) + '<br>确认于 ' + esc(bill.confirmedAt) + ' · ' + bill.lineCount + ' 笔</div>' +
            caseSummary(bill) +
          '</button>'
        );
      }).join('');
  }

  function storeStatusText(status) {
    if (!status) return '';
    if (status === 'pending') return '待平台处理';
    if (status === 'await_store' || status === 'negotiate') return '待处理';
    if (status === 'closed' || status === 'accepted' || status === 'rejected') return '已关闭';
    return api && api.statusLabel ? api.statusLabel(status) : status;
  }

  function storeStatusTag(status) {
    if (status === 'closed' || status === 'accepted' || status === 'rejected') return 'is-accepted';
    return 'is-pending';
  }

  function storeCases() {
    if (api.h5Demo && api.h5Demo() === 'empty') return [];
    if (api.visibleCases) return api.visibleCases();
    return api.listCases ? api.listCases() : [];
  }

  function caseInFilter(item) {
    if (!caseFilter) return true;
    if (caseFilter === 'pending') return item.status === 'pending';
    if (caseFilter === 'handling' || caseFilter === 'negotiate' || caseFilter === 'await_store') {
      return item.status === 'negotiate' || item.status === 'await_store';
    }
    if (caseFilter === 'closed') return item.status === 'closed' || item.status === 'accepted' || item.status === 'rejected';
    return item.status === caseFilter;
  }

  function renderMainTabs() {
    return (
      '<div class="ua-rc-tabs" role="tablist">' +
        '<button type="button" role="tab" data-rc-main="bills"' + (listTab === 'bills' ? ' class="is-on" aria-selected="true"' : ' aria-selected="false"') + '>确认单</button>' +
        '<button type="button" role="tab" data-rc-main="cases"' + (listTab === 'cases' ? ' class="is-on" aria-selected="true"' : ' aria-selected="false"') + '>异议单</button>' +
      '</div>'
    );
  }

  function renderBillHome() {
    return renderMake() +
      '<section class="ua-rc-history">' +
        '<h2 class="ua-rc-history__title">历史对账单</h2>' +
        renderRange() +
        '<div class="ua-rc-history__list">' + renderBills() + '</div>' +
      '</section>';
  }

  function renderCaseList() {
    var filters = [
      { id: '', label: '全部' },
      { id: 'pending', label: '待平台处理' },
      { id: 'handling', label: '待处理' },
      { id: 'closed', label: '已关闭' }
    ];
    var chips = filters.map(function (row) {
      return '<button type="button" data-rc-case-filter="' + row.id + '"' + (caseFilter === row.id ? ' class="is-on"' : '') + '>' + row.label + '</button>';
    }).join('');
    var rows = storeCases().filter(caseInFilter);
    var list = rows.length
      ? rows.map(function (item) {
        var text = String(item.text || '').replace(/\s+/g, ' ');
        if (text.length > 36) text = text.slice(0, 36) + '…';
        return (
          '<button type="button" class="ua-rc-bill" data-rc-case="' + esc(item.id) + '">' +
            '<div class="ua-rc-bill__top">' +
              '<span class="ua-rc-bill__no">' + esc(lineLabel({ key: item.subject, kind: item.kind })) + '</span>' +
              signed(item.kind, item.amount) +
            '</div>' +
            '<div class="ua-rc-bill__meta">' + esc(item.billNo || '') + (item.createdAt ? ' · ' + esc(item.createdAt) : '') +
              (text ? '<br>' + esc(text) : '') +
            '</div>' +
            '<span class="ua-rc-tag ' + storeStatusTag(item.status) + '">' + esc(storeStatusText(item.status)) + '</span>' +
          '</button>'
        );
      }).join('')
      : '<p class="ua-rc-empty">' + (caseFilter ? '这个状态下没有异议单' : '暂无异议单') + '</p>';
    return '<div class="ua-rc-filters">' + chips + '</div>' + list;
  }

  function renderList() {
    return renderMainTabs() + (listTab === 'cases' ? renderCaseList() : renderBillHome());
  }

  function renderCasePage() {
    var item = api.getCase ? api.getCase(caseId) : null;
    if (!item) return '<p class="ua-rc-empty">找不到这张异议</p>';
    var billLink = item.billId
      ? '<button type="button" class="ua-rc-case__bill" data-rc-bill="' + esc(item.billId) + '" data-rc-from-case="1">查看对账单 ' + esc(item.billNo || '') + '</button>'
      : '';
    return (
      '<article class="ua-rc-case">' +
        '<div class="ua-rc-case__title">' + esc(lineLabel({ key: item.subject, kind: item.kind })) + ' ' + signed(item.kind, item.amount) + '</div>' +
        '<div class="ua-rc-sub">' + esc(item.lineNo || item.orderNo || '') + (item.title ? ' · ' + esc(item.title) : '') + '</div>' +
        billLink +
        caseTalk(item) +
      '</article>'
    );
  }

  function shownTag(tag) {
    if (api && typeof api.statementStatus === 'function') return api.statementStatus(tag);
    return tag === '已结款' ? '已结款' : '待结款';
  }

  function statusBadge(tag) {
    var label = shownTag(tag);
    return '<em class="ua-wd-st ' + (label === '已结款' ? 'is-posted' : 'is-due') + '">' + esc(label) + '</em>';
  }

  function rowCells(row) {
    var signed = row.signed != null ? row.signed : (row.kind === 'penalty' ? -row.amount : row.amount);
    var income = '—';
    var deduct = '—';
    var confirm = '—';
    if (row.tag === '已冻结' || (row.kind === 'rbf' && !signed)) {
      deduct = moneyDoc(row.amount);
    } else if (signed > 0) {
      income = moneyDoc(signed);
      confirm = moneyDoc(signed);
    } else if (signed < 0) {
      deduct = moneyDoc(-signed);
      confirm = moneyDoc(signed);
    } else if (row.kind === 'penalty') {
      deduct = moneyDoc(row.amount);
    } else if (row.amount) {
      income = moneyDoc(row.amount);
    }
    return { income: income, deduct: deduct, confirm: confirm };
  }

  function statementOf(bill) {
    if (api && typeof api.statementOf === 'function') return api.statementOf(bill);
    var net = Number(bill && bill.net) || 0;
    return { rows: [], dueGroups: [], projects: [], dueIncome: 0, dueDeduct: 0, dueNet: net, dueCount: 0, settledIncome: 0, settledDeduct: 0, settledCount: 0, confirmIncome: 0, confirmDeduct: 0, confirmNet: net, confirmCount: 0, disputeCount: 0, disputeAmount: 0, disputeIncome: 0, disputeDeduct: 0, period: '' };
  }

  function renderPaper(bill) {
    var view = statementOf(bill);
    var day = String(bill.confirmedAt || bill.cutoff || '').slice(0, 10);
    var disputeBox = view.disputeCount
      ? '<div class="ua-wd-ntc__dispute">' +
          '<p><span>异议明细</span><b>' + view.disputeCount + ' 笔</b></p>' +
          '<p><span>异议金额</span><b>' + moneyDoc(view.disputeAmount) + '</b></p>' +
        '</div>'
      : '';
    var lines = (view.projects || view.dueGroups).map(function (row) {
      return (
        '<div class="ua-wd-ntc__line">' +
          '<span class="ua-wd-ntc__name">' + esc(lineLabel(row)) + '</span>' +
          '<em class="ua-wd-ntc__note"></em>' +
          '<b>' + moneyDoc(row.kind === 'rbf' ? (row.signed != null ? row.signed : row.amount) : (row.kind === 'penalty' ? -row.amount : row.amount)) + '</b>' +
        '</div>'
      );
    }).join('');
    var rows = (view.rows || []).map(function (row) {
      var cells = rowCells(row);
      return (
        '<tr>' +
          '<td>' + esc(lineLabel(row)) + '</td>' +
          '<td>' + statusBadge(row.tag) + '</td>' +
          '<td>' + row.count + '</td>' +
          '<td>' + cells.income + '</td>' +
          '<td>' + cells.deduct + '</td>' +
          '<td>' + cells.confirm + '</td>' +
          '<td><button type="button" class="ua-wd-ntc__more" data-rc-subject="' + esc(row.key) + '">明细</button></td>' +
        '</tr>'
      );
    }).join('');
    return (
      '<article class="ua-wd-ntc">' +
        '<h2 class="ua-wd-ntc__title">对账单</h2>' +
        '<p class="ua-wd-ntc__sub">已确认</p>' +
        '<div class="ua-wd-ntc__meta">' +
          '<div>' +
            '<p><span>对账单号</span><b>' + esc(bill.billNo) + '</b></p>' +
            '<p><span>生成日期</span><b>' + esc(day) + '</b></p>' +
          '</div>' +
          '<div>' +
            '<p><span>门店编码</span><b>' + esc(bill.merchantNo || 'LF-QT-26080001') + '</b></p>' +
            '<p><span>门店名称</span><b>' + esc(bill.storeName) + '</b></p>' +
          '</div>' +
          '<p class="ua-wd-ntc__period"><span>账期</span><b>' + esc(view.period || periodLabel(bill)) + '</b></p>' +
        '</div>' +
        '<div class="ua-wd-ntc__hero">本次确认金额<span>' + moneyDoc(view.confirmNet) + '</span></div>' +
        disputeBox +
        '<div class="ua-wd-ntc__lines">' +
          lines +
          '<div class="ua-wd-ntc__line is-total">' +
            '<span class="ua-wd-ntc__name">确认净额</span>' +
            '<em class="ua-wd-ntc__note"></em>' +
            '<b>' + moneyDoc(view.confirmNet) + '</b>' +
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
                '<td>' + view.confirmCount + '</td>' +
                '<td>' + moneyDoc(view.confirmIncome) + '</td>' +
                '<td>' + (view.confirmDeduct ? moneyDoc(view.confirmDeduct) : '—') + '</td>' +
                '<td>' + moneyDoc(view.confirmNet) + '</td>' +
                '<td></td>' +
              '</tr>' +
          '</tbody>' +
          '</table>' +
        '</div>' +
      '</article>'
    );
  }

  function draftOf(id) {
    if (!replyDraft[id]) replyDraft[id] = { text: '', images: [] };
    return replyDraft[id];
  }

  function threadHtml(item) {
    var thread = item.thread && item.thread.length ? item.thread : [];
    var storeNo = 0;
    if (!thread.length) {
      return '<p class="ua-rc-lead">处理中，完成后会显示在这里。</p>';
    }
    return thread.map(function (msg) {
      if (msg.role === 'official') {
        var status = storeStatusText(msg.status);
        var method = msg.methodLabel ? esc(msg.methodLabel) + ' · ' : '';
        var title = msg.op === 'change' ? '变更操作' : (msg.op === 'origin' ? '原操作' : (msg.op === 'follow' ? '跟进' : '官方处理'));
        return (
          '<div class="ua-rc-official">' +
            '<div class="ua-rc-official__title">' + title + '</div>' +
            '<p>' + esc(msg.text) + '</p>' +
            photos(msg.images) +
            '<p class="ua-rc-sub">' + method + esc(status) + ' · ' + esc(msg.reviewer || '官方') + (msg.at ? ' · ' + esc(msg.at) : '') + '</p>' +
          '</div>'
        );
      }
      storeNo += 1;
      return (
        '<div class="ua-rc-storemsg">' +
          '<p class="ua-rc-case__label">' + (storeNo === 1 ? '门店说明' : '门店回复') + '</p>' +
          '<p class="ua-rc-case__text">' + esc(msg.text) + '</p>' +
          photos(msg.images) +
          (msg.at ? '<p class="ua-rc-sub">' + esc(msg.at) + '</p>' : '') +
        '</div>'
      );
    }).join('');
  }

  function handleCard(item) {
    var handle = item.handle || {};
    if (!handle.methodLabel && !item.result) return '';
    var extra = '';
    var closed = item.status === 'closed';
    if (handle.credit === 'full' || handle.credit === 'input') {
      extra = '<p>已补进可提现 ¥' + Number(handle.amount || 0).toFixed(2) + '。</p>';
    } else if (handle.credit === 'writeoff') {
      extra = closed
        ? '<p>这笔 ¥' + Number(handle.amount || 0).toFixed(2) + ' 已从可提现冲掉。</p>'
        : '<p>确认关闭后，这笔 ¥' + Number(handle.amount || 0).toFixed(2) + ' 不再回到可提现。</p>';
    } else if (handle.credit === 'note') {
      extra = '<p>仅图文说明，线上资金未变动。</p>';
      if (item.kind !== 'penalty') extra += '<p>' + (closed ? '冻结仍保留。' : '确认关闭后，冻结仍保留。') + '</p>';
    } else if (!closed && handle.release && item.kind !== 'penalty') {
      extra = '<p>确认关闭后，冻结的提现金额会解冻。</p>';
    }
    return (
      '<div class="ua-rc-handle">' +
        (handle.methodLabel ? '<p>处理方式：' + esc(handle.methodLabel) + '</p>' : '') +
        (item.result ? '<p>处理说明：' + esc(item.result) + '</p>' : '') +
        extra +
      '</div>'
    );
  }

  function replyFields(item, label, placeholder) {
    var draft = draftOf(item.id);
    var count = draft.images.length;
    var pics = draft.images.map(function (img, index) {
      return (
        '<span class="ua-wd-rc-photo">' +
          '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '">' +
          '<button type="button" data-rc-reply-rm="' + esc(item.id) + '" data-rc-reply-index="' + index + '" aria-label="删除图片">×</button>' +
        '</span>'
      );
    }).join('');
    return (
      '<div class="ua-rc-reply">' +
        '<p class="ua-rc-case__label">' + esc(label) + '</p>' +
        '<textarea data-rc-reply-text="' + esc(item.id) + '" maxlength="200" placeholder="' + esc(placeholder) + '">' + esc(draft.text) + '</textarea>' +
        (pics ? '<div class="ua-wd-rc-photos">' + pics + '</div>' : '') +
        (count < 3
          ? '<label class="ua-wd-rc-upload">添加图片<input type="file" data-rc-reply-file="' + esc(item.id) + '" accept="image/*" hidden></label>' +
            '<p class="ua-wd-rc-upload__tip">可上传凭证，最多 3 张</p>'
          : '') +
        '<p class="ua-rc-reply__err" data-rc-reply-err="' + esc(item.id) + '" hidden>请先填写回复</p>' +
        '<button type="button" data-rc-reply="' + esc(item.id) + '">回复</button>' +
      '</div>'
    );
  }

  function replyForm(item) {
    if (item.status === 'pending') {
      var answered = (item.thread || []).some(function (msg) { return msg.role === 'official'; });
      return '<p class="ua-rc-lead">' + (answered
        ? '已回复，等待平台再次处理。冻结继续保留。'
        : '平台处理中。平台处理后，可以确认并关闭或继续回复。冻结要等确认并关闭才解开。') + '</p>';
    }
    if (item.status === 'closed' || item.status === 'accepted' || item.status === 'rejected') {
      var done = item.status === 'closed'
        ? ((item.handle && (item.handle.method === 'negotiate' || item.handle.method === 'supplement'))
          ? (item.kind !== 'penalty' ? '已确认关闭，按原来的账维持，冻结已解除。' : '已确认关闭，按原来的账维持。')
          : ((item.handle && item.handle.credit === 'note')
          ? (item.kind !== 'penalty' ? '已确认并关闭。线上资金未变动，冻结仍保留。' : '已确认并关闭。线上资金未变动。')
          : ((item.handle && item.handle.release && item.kind !== 'penalty') ? '已确认并关闭，冻结已解除。' : '已确认并关闭。')))
        : '这笔已按当时的结果处理。';
      return handleCard(item) + '<p class="ua-rc-lead">' + done + '</p>';
    }
    var talk = item.status === 'negotiate' || (item.handle && (item.handle.method === 'negotiate' || item.handle.method === 'supplement'));
    return handleCard(item) +
      '<p class="ua-rc-lead">' + (talk
        ? '可以确认关闭，或继续回复。确认关闭后按原来的账维持。继续回复后重新进入待平台处理。'
        : '平台已给出结果。可以确认关闭，或继续回复。继续回复后重新进入待平台处理。') + '</p>' +
      '<p class="ua-rc-reply__err" data-rc-reply-err="' + esc(item.id) + '" hidden></p>' +
      '<button type="button" class="ua-rc-close" data-rc-close-case="' + esc(item.id) + '">确认并关闭</button>' +
      replyFields(item, '继续处理', '回复后重新交给平台');
  }

  function caseTalk(item) {
    var status = storeStatusText(item.status);
    var tag = storeStatusTag(item.status);
    return (
      '<div style="margin-top:8px"><span class="ua-rc-tag ' + tag + '">' + esc(status) + '</span></div>' +
      threadHtml(item) +
      replyForm(item)
    );
  }

  function renderCases(bill) {
    var cases = api.casesOf(bill.id);
    if (!cases.length) {
      return '<section class="ua-rc-after"><h3 class="ua-rc-after__title">异议与处理结果</h3><p class="ua-rc-lead">这张对账单没有异议。</p></section>';
    }
    var cards = cases.map(function (item) {
      return (
        '<article class="ua-rc-case">' +
          '<div class="ua-rc-case__title">' + esc(lineLabel({ key: item.subject, kind: item.kind })) + ' ' + signed(item.kind, item.amount) + '</div>' +
          '<div class="ua-rc-sub">' + esc(item.lineNo || item.orderNo) + ' · ' + esc(item.title || '') + '</div>' +
          caseTalk(item) +
        '</article>'
      );
    }).join('');
    return '<section class="ua-rc-after"><h3 class="ua-rc-after__title">异议与处理结果</h3><p class="ua-rc-lead">异议由平台处理，这里不能代平台处理。给出结果后可以确认关闭，或继续回复。</p>' + cards + '</section>';
  }

  function tabList(lines) {
    var map = {};
    var order = [];
    lines.forEach(function (line) {
      var key = line.subject || (line.kind === 'commission' ? '平台佣金' : '扣款');
      if (!map[key]) {
        map[key] = { key: key, kind: line.kind };
        order.push(key);
      }
    });
    order.sort(function (a, b) {
      var ak = map[a].kind === 'commission' ? 0 : 1;
      var rank = subjectRank(a, map[a].kind) - subjectRank(b, map[b].kind);
      if (rank) return rank;
    });
    var tabs = order.map(function (key) { return map[key]; });
    if (tabs.length) tabs.unshift({ key: '全部', kind: '' });
    return tabs;
  }

  function renderLineRow(bill, line) {
    var dispute = caseForLine(bill, line);
    var flag = dispute ? '<em class="ua-wd-rc-line__flag">有异议</em>' : '';
    var tag = api && api.settleTagOf ? api.settleTagOf(line) : (line.settleTag || '待结款');
    return (
      '<button type="button" class="ua-wd-rc-line" data-rc-line="' + esc(line.id) + '">' +
        '<span class="ua-wd-rc-line__main">' +
          '<span class="ua-wd-rc-line__title">' + esc(line.title) + '</span>' +
          '<span class="ua-wd-rc-line__meta">' + statusBadge(tag) + flag + esc(line.time) + '</span>' +
        '</span>' +
        signed(line.kind, line.amount) +
      '</button>'
    );
  }

  function renderLines(bill) {
    var all = billLines(bill);
    var tabs = tabList(all);
    if (!tabKey || !tabs.some(function (tab) { return tab.key === tabKey; })) tabKey = '全部';
    var lines = all.filter(function (line) {
      var key = line.subject || (line.kind === 'commission' ? '平台佣金' : '扣款');
      return tabKey === '全部' || key === tabKey;
    });
    var pages = Math.max(1, Math.ceil(lines.length / PAGE_SIZE));
    if (page > pages) page = pages;
    if (page < 1) page = 1;
    var start = (page - 1) * PAGE_SIZE;
    var slice = lines.slice(start, start + PAGE_SIZE);
    var tabHtml = tabs.map(function (tab) {
      var on = tab.key === tabKey ? ' is-active' : '';
      return '<button type="button" class="ua-wd-rc-tab' + on + '" data-rc-tab="' + esc(tab.key) + '">' +
        esc(lineLabel(tab)) + '</button>';
    }).join('');
    var pager = pages > 1
      ? '<div class="ua-wd-rc-pager">' +
          '<button type="button" data-rc-page="-1"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>' +
          '<span>' + page + ' / ' + pages + '</span>' +
          '<button type="button" data-rc-page="1"' + (page >= pages ? ' disabled' : '') + '>下一页</button>' +
        '</div>'
      : '';
    return (
      '<div class="ua-wd-rc-tabs">' + tabHtml + '</div>' +
      '<p class="ua-wd-rc__lead">共 ' + lines.length + ' 笔，点一条查看详情。</p>' +
      '<div class="ua-wd-rc-list">' + slice.map(function (line) { return renderLineRow(bill, line); }).join('') + '</div>' +
      pager
    );
  }

  function renderOne(bill) {
    var line = null;
    billLines(bill).forEach(function (row) {
      if (row.id === lineId) line = row;
    });
    if (!line) return '<p class="ua-rc-empty">找不到这一笔</p>';
    var tag = api && api.settleTagOf ? api.settleTagOf(line) : (line.settleTag || '待结款');
    var rows = [
      ['项目', esc(lineLabel({ key: line.subject, kind: line.kind }))],
      ['状态', statusBadge(tag)],
      [line.kind === 'rbf' ? '还款单' : (line.kind === 'penalty' ? ((line.subject === '佣金回退' || line.subject === '门店承担') ? '售后单' : '处罚单') : (line.kind === 'pos' ? '小票' : '订单')), esc(line.billNo || line.orderNo)]
    ];
    if (line.channel) rows.push(['渠道', esc(line.channel)]);
    if (line.contact) rows.push(['顾客', esc(line.contact)]);
    if (line.kind !== 'penalty' && line.paid) rows.push(['实付', '¥' + money(line.paid)]);
    if (line.reason) rows.push(['说明', esc(line.reason)]);
    rows.push(['时间', esc(line.time)]);
    var body = rows.map(function (row) {
      return '<div class="ua-wd-rc-fact"><span>' + row[0] + '</span><b>' + row[1] + '</b></div>';
    }).join('');
    var dispute = caseForLine(bill, line);
    var extra = '';
    if (dispute) extra = caseTalk(dispute);
    return (
      '<article class="ua-wd-rc-item">' +
        '<div class="ua-wd-rc-item__top">' +
          '<span class="ua-wd-rc-item__title">' + esc(line.title) + '</span>' +
          signed(line.kind, line.amount) +
        '</div>' +
        body +
        '<p class="ua-wd-rc__lead">计入本次确认金额。</p>' +
        extra +
      '</article>'
    );
  }

  function renderDetail() {
    var bill = api.getBill(billId);
    if (!bill) return '<p class="ua-rc-empty">找不到这张对账单</p>';
    if (view === 'line') return renderOne(bill);
    if (view === 'lines') return renderLines(bill);
    return renderPaper(bill) + renderCases(bill);
  }

  function render() {
    var title = $('rcTitle');
    var body = $('rcBody');
    if (title) {
      title.textContent = view === 'line' ? '详情' : view === 'lines' ? '明细' : view === 'detail' ? '对账单' : view === 'case' ? '异议详情' : '对账记录';
    }
    var scroller = document.querySelector('.ua-rc-scroll');
    var top = keepScroll && scroller ? scroller.scrollTop : 0;
    if (body) body.innerHTML = view === 'list' ? renderList() : view === 'case' ? renderCasePage() : renderDetail();
    if (keepScroll && scroller) scroller.scrollTop = top;
    keepScroll = false;
  }

  function openBill(id, from) {
    billId = id;
    billFrom = from || 'list';
    view = 'detail';
    tabKey = '全部';
    lineId = '';
    page = 1;
    render();
  }

  function openCase(id) {
    caseId = id;
    view = 'case';
    render();
  }

  function mountDemo() {
    if (document.getElementById('rcDemo')) return;
    var panel = document.createElement('div');
    panel.id = 'rcDemo';
    panel.className = 'ua-rg-demo ua-rc-demo';
    panel.innerHTML =
      '<div class="ua-rg-demo__title">对账记录验收开关</div>' +
      '<label class="ua-rg-demo__row">记录<select id="rcDemoMode">' +
        '<option value="show">有对账记录</option>' +
        '<option value="empty">暂无记录</option>' +
      '</select></label>' +
      '<p class="ua-rc-demo__hint">已确认的对账单都在这里。异议处理后刷新本页即可看到结果。</p>' +
      '<button type="button" class="ua-rg-demo__apply" id="rcDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var select = $('rcDemoMode');
    if (select) select.value = api.h5Demo();
    var apply = $('rcDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        api.setH5Demo(select ? select.value : 'show');
        window.location.reload();
      });
    }
  }

  function syncReplyDrafts() {
    var fields = document.querySelectorAll('[data-rc-reply-text]');
    Array.prototype.forEach.call(fields, function (field) {
      var id = field.getAttribute('data-rc-reply-text');
      draftOf(id).text = field.value;
    });
  }

  function readReplyImage(file, done) {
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

  function showReplyErr(id, message) {
    var err = document.querySelector('[data-rc-reply-err="' + id + '"]');
    if (!err) return;
    err.hidden = false;
    err.textContent = message;
  }

  function submitClose(id) {
    var res = api.closeCase(id);
    if (!res || !res.ok) {
      showReplyErr(id, (res && res.message) || '关闭失败');
      return;
    }
    keepScroll = true;
    render();
    if (window.StoreWithdrawPage && typeof window.StoreWithdrawPage.refreshBalance === 'function') {
      window.StoreWithdrawPage.refreshBalance();
    }
  }

  function submitReply(id) {
    syncReplyDrafts();
    var draft = draftOf(id);
    var text = String(draft.text || '').trim();
    if (!text) {
      showReplyErr(id, '请先填写回复');
      var field = document.querySelector('[data-rc-reply-text="' + id + '"]');
      if (field) field.focus();
      return;
    }
    var res = api.replyCase(id, { text: text, images: draft.images });
    if (!res || !res.ok) {
      showReplyErr(id, (res && res.message) || '回复失败');
      return;
    }
    delete replyDraft[id];
    keepScroll = true;
    render();
  }

  function bind() {
    if (!api) return;
    var preset = new URLSearchParams(window.location.search).get('bill');
    if (preset && api.getBill(preset)) {
      billId = preset;
      view = 'detail';
    }
    initRange();
    mountDemo();
    render();
    var back = $('rcBack');
    if (back) {
      back.addEventListener('click', function () {
        if (view === 'line') {
          view = 'lines';
          lineId = '';
          render();
          return;
        }
        if (view === 'lines') {
          view = 'detail';
          page = 1;
          render();
          return;
        }
        if (view === 'detail') {
          if (billFrom === 'case' && caseId) {
            view = 'case';
            billFrom = '';
            render();
            return;
          }
          view = 'list';
          listTab = 'bills';
          billId = '';
          billFrom = '';
          render();
          return;
        }
        if (view === 'case') {
          view = 'list';
          listTab = 'cases';
          render();
          return;
        }
        window.location.href = workbenchHref();
      });
    }
    var body = $('rcBody');
    if (body) {
      body.addEventListener('click', function (e) {
        var calNav = e.target.closest('[data-rc-cal-nav]');
        if (calNav && calCursor) {
          calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + (Number(calNav.getAttribute('data-rc-cal-nav')) || 0), 1);
          keepScroll = true;
          render();
          return;
        }
        var calDay = e.target.closest('[data-rc-cal-day]');
        if (calDay) {
          var picked = calDay.getAttribute('data-rc-cal-day');
          var field = calField === 'start' ? 'start' : 'end';
          calField = '';
          calCursor = null;
          commitRange(field, field === 'start' ? picked : rangeStart, field === 'end' ? picked : rangeEnd);
          return;
        }
        var calBtn = e.target.closest('[data-rc-cal]');
        if (calBtn) {
          var next = calBtn.getAttribute('data-rc-cal');
          if (calField === next) {
            calField = '';
            calCursor = null;
          } else {
            calField = next === 'start' ? 'start' : 'end';
            var base = parseYmd(calField === 'start' ? rangeStart : rangeEnd) || startOfToday();
            calCursor = new Date(base.getFullYear(), base.getMonth(), 1);
          }
          keepScroll = true;
          render();
          return;
        }
        var queryBtn = e.target.closest('[data-rc-range-query]');
        if (queryBtn) {
          calField = '';
          calCursor = null;
          commitRange('end', rangeStart, rangeEnd);
          return;
        }
        var makeBtn = e.target.closest('[data-rc-make]');
        if (makeBtn) {
          var from = new URLSearchParams(window.location.search).get('from') || 'store-app';
          window.location.href = 'store-withdraw.html?from=' + encodeURIComponent(from) + '&reconcile=1';
          return;
        }
        var mainTab = e.target.closest('[data-rc-main]');
        if (mainTab) {
          listTab = mainTab.getAttribute('data-rc-main') === 'cases' ? 'cases' : 'bills';
          calField = '';
          calCursor = null;
          render();
          return;
        }
        var caseFilterBtn = e.target.closest('[data-rc-case-filter]');
        if (caseFilterBtn) {
          caseFilter = caseFilterBtn.getAttribute('data-rc-case-filter') || '';
          render();
          return;
        }
        var caseBtn = e.target.closest('[data-rc-case]');
        if (caseBtn) {
          openCase(caseBtn.getAttribute('data-rc-case'));
          return;
        }
        var billBtn = e.target.closest('[data-rc-bill]');
        if (billBtn) {
          openBill(billBtn.getAttribute('data-rc-bill'), billBtn.hasAttribute('data-rc-from-case') ? 'case' : 'list');
          return;
        }
        var openBtn = e.target.closest('[data-rc-open]');
        if (openBtn) {
          tabKey = '全部';
          page = 1;
          view = 'lines';
          render();
          return;
        }
        var subjectBtn = e.target.closest('[data-rc-subject]');
        if (subjectBtn) {
          tabKey = subjectBtn.getAttribute('data-rc-subject');
          page = 1;
          view = 'lines';
          render();
          return;
        }
        var tabBtn = e.target.closest('[data-rc-tab]');
        if (tabBtn) {
          tabKey = tabBtn.getAttribute('data-rc-tab');
          page = 1;
          render();
          return;
        }
        var pageBtn = e.target.closest('[data-rc-page]');
        if (pageBtn && !pageBtn.disabled) {
          page += Number(pageBtn.getAttribute('data-rc-page')) || 0;
          render();
          return;
        }
        var lineBtn = e.target.closest('[data-rc-line]');
        if (lineBtn) {
          lineId = lineBtn.getAttribute('data-rc-line');
          view = 'line';
          render();
          return;
        }
        var closeCaseBtn = e.target.closest('[data-rc-close-case]');
        if (closeCaseBtn) {
          submitClose(closeCaseBtn.getAttribute('data-rc-close-case'));
          return;
        }
        var replyBtn = e.target.closest('[data-rc-reply]');
        if (replyBtn) {
          submitReply(replyBtn.getAttribute('data-rc-reply'));
          return;
        }
        var removeReply = e.target.closest('[data-rc-reply-rm]');
        if (removeReply) {
          var rid = removeReply.getAttribute('data-rc-reply-rm');
          var index = Number(removeReply.getAttribute('data-rc-reply-index'));
          syncReplyDrafts();
          draftOf(rid).images.splice(index, 1);
          keepScroll = true;
          render();
          return;
        }
        var img = e.target.closest('.ua-rc-photos img, .ua-wd-rc-photo img');
        if (img) {
          var viewer = $('rcViewer');
          var viewImg = $('rcViewerImg');
          if (viewImg) viewImg.src = img.src;
          if (viewer) viewer.hidden = false;
        }
      });
      body.addEventListener('change', function (e) {
        var input = e.target.closest('[data-rc-reply-file]');
        if (!input || !input.files || !input.files[0]) return;
        var id = input.getAttribute('data-rc-reply-file');
        var file = input.files[0];
        input.value = '';
        syncReplyDrafts();
        var draft = draftOf(id);
        if (draft.images.length >= 3) return;
        readReplyImage(file, function (err, image) {
          if (err) {
            showReplyErr(id, err);
            return;
          }
          draftOf(id).images.push(image);
          keepScroll = true;
          render();
        });
      });
    }
    var viewer = $('rcViewer');
    if (viewer) {
      viewer.addEventListener('click', function () {
        viewer.hidden = true;
      });
    }
    window.addEventListener('storage', function (e) {
      if (e.key === 'lf_store_reconcile_archive_v1') render();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
