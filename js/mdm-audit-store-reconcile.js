/**
 * 售后 · 对账异议
 * 对账确认看全部门店已确认的对账单，点开后是对账单和明细。
 * 异议按扣款或收入选择处理方式。补款当场入账，冻结要等门店确认关闭才解开。
 */
(function () {
  var api = window.StoreReconcileArchive;
  var currentId = '';
  var reviewImages = [];
  var BILL_PAGE = 20;
  var billMode = false;
  var openBillId = '';
  var billView = 'paper';
  var billTab = '全部';
  var billPage = 1;
  var billLineId = '';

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

  function money(n, kind) {
    var sign = kind === 'penalty' ? '-' : '+';
    return sign + '¥' + Number(n || 0).toFixed(2);
  }

  function isOpenStatus(status) {
    return status === 'pending' || status === 'negotiate' || status === 'await_store';
  }

  function statusHtml(status) {
    var text = (api && api.statusLabel ? api.statusLabel(status) : status) || '—';
    if (isOpenStatus(status)) return '<span class="status mdm-rc-status-pending">' + text + '</span>';
    if (status === 'accepted' || status === 'closed' || status === 'rejected') return '<span class="status active">' + text + '</span>';
    return '<span class="status inactive">' + text + '</span>';
  }

  function filtered() {
    var list = api ? api.listCases() : [];
    var status = ($('qStatus') && $('qStatus').value) || '';
    var keyword = ($('qKeyword') && $('qKeyword').value || '').trim();
    return list.filter(function (item) {
      if (status && !(api && api.statusMatches ? api.statusMatches(item.status, status) : item.status === status)) return false;
      if (!keyword) return true;
      var talks = (item.thread || []).map(function (msg) { return msg.text || ''; }).join(' ');
      var blob = [item.id, item.storeName, item.billNo, item.subject, item.text, talks].join(' ');
      return blob.indexOf(keyword) >= 0;
    });
  }

  function netText(n) {
    var num = Math.round(Number(n || 0) * 100) / 100;
    var sign = num < 0 ? '-' : '';
    return sign + '¥' + Math.abs(num).toFixed(2);
  }

  function billDisputeText(bill) {
    var cases = api && api.casesOf ? api.casesOf(bill.id) : [];
    if (!cases.length) return '无异议';
    var open = cases.filter(function (item) { return isOpenStatus(item.status); }).length;
    if (open) return open + ' 笔未结案';
    return '异议已处理';
  }

  function filteredBills() {
    var list = api && api.listBills ? api.listBills() : [];
    var keyword = ($('qBillKeyword') && $('qBillKeyword').value || '').trim();
    return list.filter(function (bill) {
      if (!keyword) return true;
      var blob = [bill.storeName, bill.billNo, bill.merchantNo, bill.cutoff].join(' ');
      return blob.indexOf(keyword) >= 0;
    });
  }

  function renderBills() {
    var stats = $('rcBillStats');
    var body = $('rcBillBody');
    if (!body) return;
    var all = api && api.listBills ? api.listBills() : [];
    var stores = {};
    var pending = 0;
    all.forEach(function (bill) {
      if (bill.storeName) stores[bill.storeName] = 1;
      (api.casesOf(bill.id) || []).forEach(function (item) {
        if (isOpenStatus(item.status)) pending += 1;
      });
    });
    if (stats) {
      stats.innerHTML =
        '<div><span>已确认对账单</span><b>' + all.length + '</b></div>' +
        '<div><span>涉及门店</span><b>' + Object.keys(stores).length + '</b></div>' +
        '<div><span>未结案异议</span><b>' + pending + '</b></div>';
    }
    var rows = filteredBills();
    var total = $('rcBillTotal');
    var empty = $('rcBillEmpty');
    var wrap = $('rcBillWrap');
    if (total) total.textContent = '共 ' + rows.length + ' 条';
    if (!rows.length) {
      body.innerHTML = '';
      if (wrap) wrap.hidden = true;
      if (empty) empty.hidden = false;
      return;
    }
    if (wrap) wrap.hidden = false;
    if (empty) empty.hidden = true;
    body.innerHTML = rows.map(function (bill) {
      var dispute = billDisputeText(bill);
      var disputeCell = dispute === '无异议'
        ? esc(dispute)
        : '<a class="aftersale-link" href="#" data-rc-goto-cases="' + esc(bill.billNo) + '">' + esc(dispute) + '</a>';
      return (
        '<tr>' +
          '<td>' + esc(bill.storeName) + '</td>' +
          '<td><a class="aftersale-link" href="#" data-rc-bill="' + esc(bill.id) + '">' + esc(bill.billNo) + '</a></td>' +
          '<td>' + esc(bill.cutoff) + '</td>' +
          '<td>' + esc(bill.confirmedAt) + '</td>' +
          '<td>' + (bill.lineCount || 0) + '</td>' +
          '<td>' + netText(bill.net) + '</td>' +
          '<td>' + disputeCell + '</td>' +
          '<td class="aftersale-table__td--action"><a class="aftersale-link" href="#" data-rc-bill="' + esc(bill.id) + '">查看对账单</a></td>' +
        '</tr>'
      );
    }).join('');
  }

  function showPanel(name) {
    var buttons = document.querySelectorAll('[data-rc-tab]');
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-rc-tab') === name);
    });
    var panels = document.querySelectorAll('[data-rc-panel]');
    Array.prototype.forEach.call(panels, function (panel) {
      panel.hidden = panel.getAttribute('data-rc-panel') !== name;
    });
  }

  function render() {
    renderBills();
    var body = $('rcTableBody');
    if (!body) return;
    var rows = filtered();
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="9">暂无对账异议</td></tr>';
      return;
    }
    body.innerHTML = rows.map(function (item) {
      var action = item.status === 'pending' ? '处理' : '查看';
      return (
        '<tr>' +
          '<td>' + esc(item.id) + '</td>' +
          '<td>' + esc(item.storeName) + '</td>' +
          '<td>' + esc(item.billNo) + '</td>' +
          '<td class="mdm-rc-left">' + esc(item.subject) + ' · ' + esc(item.title) + '</td>' +
          '<td>' + money(item.amount, item.kind) + '</td>' +
          '<td>' + latestStoreImageCount(item) + ' 张</td>' +
          '<td>' + esc(item.createdAt) + '</td>' +
          '<td>' + statusHtml(item.status) + '</td>' +
          '<td class="action-links"><a href="#" data-rc-open="' + esc(item.id) + '">' + action + '</a></td>' +
        '</tr>'
      );
    }).join('');
  }

  function openViewer(url) {
    var viewer = $('rcViewer');
    var img = $('rcViewerImg');
    if (!viewer || !img) return;
    img.src = url;
    viewer.hidden = false;
  }

  function closeViewer() {
    var viewer = $('rcViewer');
    if (viewer) viewer.hidden = true;
  }

  function latestStoreImageCount(item) {
    var images = item.images || [];
    (item.thread || []).forEach(function (msg) {
      if (msg.role === 'store') images = msg.images || [];
    });
    return images.length;
  }

  function threadHtml(item) {
    var thread = item.thread && item.thread.length ? item.thread : [];
    if (!thread.length) return '';
    return thread.map(function (msg) {
      var pics = (msg.images || []).map(function (img) {
        return '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '" data-rc-zoom="1">';
      }).join('');
      if (msg.role === 'official') {
        var status = (api && api.statusLabel ? api.statusLabel(msg.status) : '') || '';
        var method = msg.methodLabel ? esc(msg.methodLabel) + ' · ' : '';
        return (
          '<div class="mdm-rc-talk is-official">' +
            '<div class="mdm-rc-talk__who">官方处理 · ' + method + esc(status) + '</div>' +
            '<div class="mdm-rc-text">' + esc(msg.text) + '</div>' +
            (pics ? '<div class="mdm-rc-photos">' + pics + '</div>' : '') +
            '<p class="mdm-rc-talk__meta">' + esc(msg.reviewer || '官方') + (msg.at ? ' · ' + esc(msg.at) : '') + '</p>' +
          '</div>'
        );
      }
      return (
        '<div class="mdm-rc-talk">' +
          '<div class="mdm-rc-talk__who">门店</div>' +
          '<div class="mdm-rc-text">' + esc(msg.text) + '</div>' +
          (pics ? '<div class="mdm-rc-photos">' + pics + '</div>' : '<p class="mdm-rc-talk__meta">未上传图片</p>') +
          (msg.at ? '<p class="mdm-rc-talk__meta">' + esc(msg.at) + '</p>' : '') +
        '</div>'
      );
    }).join('');
  }

  function reviewPhotoHtml() {
    return reviewImages.map(function (img, index) {
      return (
        '<span class="mdm-rc-shot">' +
          '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '" data-rc-zoom="1">' +
          '<button type="button" data-rc-rm-review="' + index + '" aria-label="删除图片">×</button>' +
        '</span>'
      );
    }).join('');
  }

  function reviewForm(item, withSubmit) {
    var options = (api && api.methodsFor ? api.methodsFor(item) : []).map(function (row) {
      return '<option value="' + esc(row.id) + '">' + esc(row.label) + '</option>';
    }).join('');
    return (
      '<div class="mdm-rc-review">' +
        '<label>处理方式</label>' +
        '<select class="mdm-rc-method" id="rcMethod">' + options + '</select>' +
        '<p class="mdm-rc-method-hint" id="rcMethodHint"></p>' +
        '<div id="rcAmountWrap" hidden>' +
          '<label>补差金额</label>' +
          '<input class="mdm-rc-method" id="rcAmount" inputmode="decimal" placeholder="补进可提现的金额">' +
        '</div>' +
        '<label>处理说明</label>' +
        '<textarea class="mdm-rc-result" id="rcResult" maxlength="300" placeholder="填写给门店看的处理结果，可附图"></textarea>' +
        '<div class="mdm-rc-shots" id="rcReviewShots">' + reviewPhotoHtml() + '</div>' +
        (reviewImages.length < 3
          ? '<label class="mdm-rc-upload">添加图片<input type="file" id="rcReviewFile" accept="image/*" hidden></label>' +
            '<p class="mdm-rc-upload__tip">说明必填，图片最多 3 张</p>'
          : '') +
        '<p class="mdm-rc-err" id="rcResultErr" hidden>请填写处理说明</p>' +
        (withSubmit ? '<div class="mdm-rc-form-actions"><button type="button" class="btn btn-primary" id="rcSubmit">提交处理</button></div>' : '') +
      '</div>'
    );
  }

  function handledNote(item) {
    var handle = item.handle || {};
    var lines = [];
    if (handle.methodLabel) lines.push('处理方式：' + handle.methodLabel);
    if (item.result) lines.push('处理说明：' + item.result);
    if (item.status === 'negotiate') lines.push('已发给门店沟通。门店回复后，再回到这里处理。');
    else if (item.status === 'await_store') {
      if (handle.credit === 'note') {
        lines.push('仅图文说明，线上资金未变动。');
        if (item.kind !== 'penalty') lines.push('确认关闭后冻结仍保留。');
      } else if (handle.credit === 'full' || handle.credit === 'input') {
        lines.push('已补进可提现 ¥' + Number(handle.amount || 0).toFixed(2) + '。等门店确认关闭后结案。');
      } else if (handle.credit === 'writeoff') {
        lines.push('等门店确认关闭后，这笔 ¥' + Number(handle.amount || 0).toFixed(2) + ' 从可提现冲掉。');
      } else if (item.kind !== 'penalty') {
        lines.push('等门店确认关闭后结案，冻结的可提现会解冻。');
      } else {
        lines.push('等门店确认关闭后结案。');
      }
    } else if (item.status === 'closed') {
      if (handle.credit === 'note') {
        lines.push(item.kind !== 'penalty' ? '门店已确认并关闭。线上资金未变动，冻结仍保留。' : '门店已确认并关闭。线上资金未变动。');
      } else {
        lines.push(handle.release ? '门店已确认并关闭，冻结已解除。' : '门店已确认并关闭。');
      }
    }
    if (!lines.length) return '';
    return '<div class="mdm-rc-handled">' + lines.map(function (line) {
      return '<p>' + esc(line) + '</p>';
    }).join('') + '</div>';
  }

  /** 对账确认单里直接处理门店异议，不离开这张对账单。 */
  function caseAction(item) {
    if (!item) return '';
    if (item.status !== 'pending') return handledNote(item);
    if (currentId === item.id) return reviewForm(item, true);
    return '<p class="mdm-rc-after__act"><button type="button" class="btn btn-primary" data-rc-bill-handle="' + esc(item.id) + '">处理异议</button></p>';
  }

  function currentMethod() {
    var item = api && api.getCase(currentId);
    var select = $('rcMethod');
    var id = select ? select.value : '';
    var list = api && api.methodsFor ? api.methodsFor(item) : [];
    var found = list[0] || null;
    list.forEach(function (row) {
      if (row.id === id) found = row;
    });
    return found;
  }

  function syncMethodUi() {
    var method = currentMethod();
    var hint = $('rcMethodHint');
    var wrap = $('rcAmountWrap');
    if (hint) hint.textContent = method ? method.hint : '';
    if (wrap) wrap.hidden = !method || method.credit !== 'input';
  }

  function openCase(id) {
    var item = api && api.getCase(id);
    if (!item) return;
    currentId = id;
    reviewImages = [];
    billMode = false;
    setWide(false);
    var box = $('rcDrawerBody');
    var foot = $('rcDrawerFoot');
    var title = $('rcDrawerTitle');
    if (title) title.textContent = item.status === 'pending' ? '处理异议' : '异议详情';
    if (box) {
      box.innerHTML =
        '<dl class="mdm-rc-meta">' +
          '<dt>异议单号</dt><dd>' + esc(item.id) + '</dd>' +
          '<dt>门店</dt><dd>' + esc(item.storeName) + '</dd>' +
          '<dt>对账单</dt><dd>' + esc(item.billNo) + '</dd>' +
          '<dt>项目</dt><dd>' + esc(item.subject) + '</dd>' +
          '<dt>明细</dt><dd>' + esc(item.title) + ' ' + money(item.amount, item.kind) + '</dd>' +
          '<dt>单号</dt><dd>' + esc(item.lineNo || item.orderNo || '—') + '</dd>' +
          '<dt>关联订单</dt><dd>' + esc(item.orderNo || '—') + '</dd>' +
          '<dt>状态</dt><dd>' + statusHtml(item.status) + '</dd>' +
        '</dl>' +
        threadHtml(item) +
        (item.status === 'pending' ? reviewForm(item) : handledNote(item));
    }
    if (foot) {
      foot.innerHTML = item.status === 'pending'
        ? '<button type="button" class="btn btn-primary" id="rcSubmit">提交处理</button>'
        : '<button type="button" class="btn btn-secondary" data-rc-close>关闭</button>';
    }
    var drawer = $('rcDrawer');
    if (drawer) drawer.hidden = false;
    if (item.status === 'pending') syncMethodUi();
  }

  function closeDrawer() {
    var drawer = $('rcDrawer');
    if (drawer) drawer.hidden = true;
    currentId = '';
  }

  function readReviewImage(file, done) {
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

  function setWide(on) {
    var panel = document.querySelector('#rcDrawer .mdm-rc-drawer__panel');
    if (panel) panel.classList.toggle('is-wide', !!on);
  }

  function moneyDoc(n) {
    var num = Math.round(Number(n || 0) * 100) / 100;
    var neg = num < 0;
    var parts = Math.abs(num).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + '¥ ' + parts[0] + '.' + parts[1];
  }

  function lineLabel(group) {
    var key = (group && group.key) || '';
    if (key === '全部') return '全部';
    if (key === '直播佣金' || key === '商城佣金' || key === 'POS收入' || key === '佣金回退' || key === '门店承担') return key;
    if (group.kind === 'commission' || key === '平台佣金') return '销售佣金';
    if (key === '履约超时') return '履约扣款';
    if (key === '商品少发') return '少发扣款';
    if (key === '客诉责任') return '客诉扣款';
    if (key.indexOf('扣款') >= 0 || key.indexOf('收入') >= 0 || key.indexOf('佣金') >= 0) return key;
    return key || '其他';
  }

  function subjectRank(key, kind) {
    var order = ['直播佣金', '商城佣金', 'POS收入', '佣金回退', '门店承担'];
    var index = order.indexOf(key);
    if (index >= 0) return index;
    if (kind === 'commission' || kind === 'pos') return 20;
    return 40;
  }

  function signedHtml(kind, amount) {
    var neg = kind === 'penalty' || Number(amount) < 0;
    var cls = neg ? 'is-out' : 'is-in';
    var sign = neg ? '-' : '+';
    return '<b class="mdm-rc-amt ' + cls + '">' + sign + '¥' + Math.abs(Number(amount) || 0).toFixed(2) + '</b>';
  }

  function caseForLine(bill, line) {
    var cases = api && api.casesOf ? api.casesOf(bill.id) : [];
    var i;
    for (i = 0; i < cases.length; i++) {
      var item = cases[i];
      if (line.caseId && line.caseId === item.id) return item;
      if (line.billNo && (line.billNo === item.lineNo || line.billNo === item.orderNo)) return item;
      if (line.orderNo && line.orderNo === item.orderNo && (!line.subject || line.subject === item.subject)) return item;
    }
    return null;
  }

  function billLines(bill) {
    if (api && typeof api.linesOf === 'function') return api.linesOf(bill);
    return (bill && bill.lines) || [];
  }

  function openBill(id) {
    var bill = api && api.getBill(id);
    if (!bill) return;
    openBillId = id;
    billMode = true;
    billView = 'paper';
    billTab = '全部';
    billLineId = '';
    billPage = 1;
    currentId = '';
    reviewImages = [];
    setWide(true);
    showBill();
  }

  function showBill() {
    var bill = api && api.getBill(openBillId);
    var box = $('rcDrawerBody');
    var title = $('rcDrawerTitle');
    var foot = $('rcDrawerFoot');
    var drawer = $('rcDrawer');
    if (!bill || !box) return;
    if (title) {
      title.textContent = billView === 'line' ? '明细详情' : (billView === 'lines' ? lineLabel({ key: billTab }) : '对账单');
    }
    box.innerHTML = billView === 'line' ? renderBillLine(bill) : (billView === 'lines' ? renderBillLines(bill) : renderBillPaper(bill));
    if ($('rcMethod')) syncMethodUi();
    if (foot) {
      foot.innerHTML = billView === 'paper'
        ? '<button type="button" class="btn btn-secondary" data-rc-close>关闭</button>'
        : '<button type="button" class="btn btn-secondary" data-rc-bill-back>' +
          (billView === 'line' ? '返回明细' : '返回对账单') + '</button>';
    }
    if (drawer) drawer.hidden = false;
  }

  function tagBadge(tag) {
    if (tag === '已结款') return '<em class="mdm-rc-st is-ok">已结款</em>';
    return '<em class="mdm-rc-st is-due">待结款</em>';
  }

  function statementOf(bill) {
    if (api && typeof api.statementOf === 'function') return api.statementOf(bill);
    var net = Number(bill && bill.net) || 0;
    return { rows: [], dueGroups: [], projects: [], dueIncome: 0, dueDeduct: 0, dueNet: net, dueCount: 0, settledIncome: 0, settledDeduct: 0, settledCount: 0, confirmIncome: 0, confirmDeduct: 0, confirmNet: net, confirmCount: 0, disputeCount: 0, disputeAmount: 0, disputeIncome: 0, disputeDeduct: 0, period: '' };
  }

  function renderBillPaper(bill) {
    var view = statementOf(bill);
    var day = String(bill.confirmedAt || bill.cutoff || '').slice(0, 10);
    var disputeBox = view.disputeCount
      ? '<div class="mdm-rc-paper__dispute">' +
          '<p><span>异议明细</span><b>' + view.disputeCount + ' 笔</b></p>' +
          '<p><span>异议金额</span><b>' + moneyDoc(view.disputeAmount) + '</b></p>' +
        '</div>'
      : '';
    var note = '本次确认金额为账期内待结款与已结款合计。确认前冻结，确认后可提现。';
    if (view.disputeIncome) note += '收入异议已从确认金额扣除并冻结，结案后解冻。';
    if (view.disputeDeduct) note += '扣款异议不调整确认金额。';
    var period = view.period || (api && api.periodOf ? api.periodOf(bill) : ('截至 ' + (bill.cutoff || '')));
    var summary = (view.projects || view.dueGroups).map(function (row) {
      return (
        '<div class="mdm-rc-paper__line">' +
          '<span>' + esc(lineLabel(row)) + '</span>' +
          '<b>' + moneyDoc(row.kind === 'penalty' ? -row.amount : row.amount) + '</b>' +
        '</div>'
      );
    }).join('');
    var rows = view.rows.map(function (row) {
      var due = moneyDoc(row.kind === 'penalty' ? -row.amount : row.amount);
      return (
        '<tr>' +
          '<td>' + esc(lineLabel(row)) + '</td>' +
          '<td>' + tagBadge(row.tag) + '</td>' +
          '<td>' + row.count + '</td>' +
          '<td>' + (row.kind === 'penalty' ? '—' : moneyDoc(row.amount)) + '</td>' +
          '<td>' + (row.kind === 'penalty' ? moneyDoc(row.amount) : '—') + '</td>' +
          '<td>' + due + '</td>' +
          '<td><a href="#" data-rc-bill-subject="' + esc(row.key) + '">明细</a></td>' +
        '</tr>'
      );
    }).join('');
    var cases = api && api.casesOf ? api.casesOf(bill.id) : [];
    var talks = cases.length
      ? '<section class="mdm-rc-after"><h3>异议与处理结果</h3>' +
        cases.map(function (item) {
          return (
            '<div class="mdm-rc-after__one">' +
              '<div class="mdm-rc-after__head">' + esc(item.subject) + ' · ' + esc(item.title) +
                ' ' + money(item.amount, item.kind) + ' ' + statusHtml(item.status) +
              '</div>' +
              threadHtml(item) +
              caseAction(item) +
            '</div>'
          );
        }).join('') + '</section>'
      : '';
    return (
      '<article class="mdm-rc-paper">' +
        '<h2>对账单</h2>' +
        '<div class="mdm-rc-paper__meta">' +
          '<p><span>对账单号</span><b>' + esc(bill.billNo) + '</b></p>' +
          '<p><span>门店编码</span><b>' + esc(bill.merchantNo || 'HF8886202608001') + '</b></p>' +
          '<p><span>生成日期</span><b>' + esc(day) + '</b></p>' +
          '<p><span>门店名称</span><b>' + esc(bill.storeName) + '</b></p>' +
          '<p><span>账期</span><b>' + esc(period) + '</b></p>' +
          '<p><span>确认时间</span><b>' + esc(bill.confirmedAt) + '</b></p>' +
        '</div>' +
        '<div class="mdm-rc-paper__hero">本次确认金额<span>' + moneyDoc(view.confirmNet) + '</span></div>' +
        disputeBox +
        '<p class="mdm-rc-paper__note">' + esc(note) + '</p>' +
        '<div class="mdm-rc-paper__lines">' + summary +
          '<div class="mdm-rc-paper__line is-total"><span>确认净额</span><b>' + moneyDoc(view.confirmNet) + '</b></div>' +
        '</div>' +
        '<p class="mdm-rc-paper__entry"><a href="#" data-rc-bill-all>查看明细</a></p>' +
        '<table class="mdm-rc-paper__table">' +
          '<thead><tr><th>项目</th><th>状态</th><th>笔数</th><th>收入</th><th>扣款</th><th>确认</th><th></th></tr></thead>' +
          '<tbody>' + rows +
            '<tr class="is-total">' +
              '<td>本次确认</td><td></td><td>' + view.confirmCount + '</td>' +
              '<td>' + moneyDoc(view.confirmIncome) + '</td>' +
              '<td>' + (view.confirmDeduct ? moneyDoc(view.confirmDeduct) : '—') + '</td>' +
              '<td>' + moneyDoc(view.confirmNet) + '</td><td></td>' +
            '</tr>' +
          '</tbody>' +
        '</table>' +
      '</article>' + talks
    );
  }

  function billTabs(lines) {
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
      var rank = subjectRank(a, map[a].kind) - subjectRank(b, map[b].kind);
      if (rank) return rank;
      return a.localeCompare(b, 'zh');
    });
    var tabs = order.map(function (key) { return map[key]; });
    if (tabs.length) tabs.unshift({ key: '全部', kind: '' });
    return tabs;
  }

  function renderBillLines(bill) {
    var all = billLines(bill);
    var tabs = billTabs(all);
    if (!billTab || !tabs.some(function (tab) { return tab.key === billTab; })) billTab = '全部';
    var lines = all.filter(function (line) {
      var key = line.subject || (line.kind === 'commission' ? '平台佣金' : '扣款');
      return billTab === '全部' || key === billTab;
    });
    var pages = Math.max(1, Math.ceil(lines.length / BILL_PAGE));
    if (billPage > pages) billPage = pages;
    if (billPage < 1) billPage = 1;
    var start = (billPage - 1) * BILL_PAGE;
    var slice = lines.slice(start, start + BILL_PAGE);
    var tabHtml = tabs.map(function (tab) {
      var on = tab.key === billTab ? ' is-active' : '';
      return '<button type="button" class="mdm-rc-tab' + on + '" data-rc-bill-tab="' + esc(tab.key) + '">' +
        esc(lineLabel(tab)) + '</button>';
    }).join('');
    var pager = pages > 1
      ? '<div class="mdm-rc-pager">' +
          '<button type="button" data-rc-bill-page="-1"' + (billPage <= 1 ? ' disabled' : '') + '>上一页</button>' +
          '<span>' + billPage + ' / ' + pages + '</span>' +
          '<button type="button" data-rc-bill-page="1"' + (billPage >= pages ? ' disabled' : '') + '>下一页</button>' +
        '</div>'
      : '';
    var rows = slice.map(function (line) {
      var dispute = caseForLine(bill, line);
      return (
        '<button type="button" class="mdm-rc-line" data-rc-bill-line="' + esc(line.id) + '">' +
          '<span><b>' + esc(line.title) + '</b>' +
            (dispute ? '<em>有异议</em>' : '') +
            tagBadge(api && api.settleTagOf ? api.settleTagOf(line) : '待结款') +
            '<small>' + esc(line.time) + '</small></span>' +
          signedHtml(line.kind, line.amount) +
        '</button>'
      );
    }).join('');
    return (
      '<div class="mdm-rc-tabs">' + tabHtml + '</div>' +
      '<p class="mdm-rc-lead">共 ' + lines.length + ' 笔，点一条查看详情。</p>' +
      '<div class="mdm-rc-list">' + (rows || '<p class="mdm-rc-lead">这一项没有明细</p>') + '</div>' +
      pager
    );
  }

  function renderBillLine(bill) {
    var line = null;
    billLines(bill).forEach(function (row) {
      if (row.id === billLineId) line = row;
    });
    if (!line) return '<p class="mdm-rc-lead">找不到这一笔</p>';
    var tag = api && api.settleTagOf ? api.settleTagOf(line) : '待结款';
    var rows = [
      ['项目', esc(lineLabel({ key: line.subject, kind: line.kind }))],
      ['状态', tagBadge(tag)],
      ['金额', signedHtml(line.kind, line.amount)],
      [line.kind === 'penalty' ? ((line.subject === '佣金回退' || line.subject === '门店承担') ? '售后单' : '处罚单') : (line.kind === 'pos' ? '小票' : '订单'), esc(line.billNo || line.orderNo || '—')]
    ];
    if (line.channel) rows.push(['渠道', esc(line.channel)]);
    if (line.kind === 'penalty' && line.orderNo) rows.push(['关联订单', esc(line.orderNo)]);
    if (line.contact) rows.push(['顾客', esc(line.contact)]);
    if (line.kind !== 'penalty' && line.paid) rows.push(['实付', '¥' + Number(line.paid).toFixed(2)]);
    if (line.reason) rows.push(['说明', esc(line.reason)]);
    rows.push(['时间', esc(line.time)]);
    var body = rows.map(function (row) {
      return '<div class="mdm-rc-fact"><span>' + row[0] + '</span><b>' + row[1] + '</b></div>';
    }).join('');
    var dispute = caseForLine(bill, line);
    if (dispute && dispute.status === 'pending') currentId = dispute.id;
    var extra = dispute
      ? '<section class="mdm-rc-after"><h3>异议与处理结果</h3>' + threadHtml(dispute) + caseAction(dispute) + '</section>'
      : '';
    return (
      '<article class="mdm-rc-detail">' +
        '<div class="mdm-rc-detail__top"><b>' + esc(line.title) + '</b>' + signedHtml(line.kind, line.amount) + '</div>' +
        body +
      '</article>' + extra
    );
  }

  function showFormErr(message) {
    var err = $('rcResultErr');
    if (!err) return;
    err.hidden = false;
    err.textContent = message;
  }

  function submitReview() {
    var field = $('rcResult');
    var method = currentMethod();
    var amount = $('rcAmount') ? $('rcAmount').value : '';
    var text = field ? String(field.value || '').trim() : '';
    if (!method) {
      showFormErr('请选择处理方式');
      return;
    }
    if (method.credit === 'input' && !(Number(amount) > 0)) {
      showFormErr('请填写补差金额');
      if ($('rcAmount')) $('rcAmount').focus();
      return;
    }
    if (!text) {
      showFormErr('请填写处理说明');
      if (field) field.focus();
      return;
    }
    var res = api.reviewCase(currentId, {
      method: method.id,
      amount: amount,
      result: text,
      images: reviewImages
    });
    if (!res || !res.ok) {
      window.alert((res && res.message) || '处理失败');
      return;
    }
    reviewImages = [];
    var stay = billMode && openBillId;
    if (stay) {
      currentId = '';
      render();
      showBill();
      return;
    }
    closeDrawer();
    render();
  }

  function bind() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('bill') && $('qBillKeyword')) $('qBillKeyword').value = params.get('bill');
    if ((params.get('tab') === 'cases' || params.get('case')) && $('qKeyword') && params.get('bill')) {
      $('qKeyword').value = params.get('bill');
    }
    render();
    if (params.get('tab') === 'cases' || params.get('case')) showPanel('cases');
    if (params.get('case')) openCase(params.get('case'));
    if (params.get('open')) openBill(params.get('open'));
    var query = $('rcQuery');
    if (query) query.addEventListener('click', render);
    var reset = $('rcReset');
    if (reset) {
      reset.addEventListener('click', function () {
        if ($('qStatus')) $('qStatus').value = '';
        if ($('qKeyword')) $('qKeyword').value = '';
        render();
      });
    }
    var billQuery = $('rcBillQuery');
    if (billQuery) billQuery.addEventListener('click', renderBills);
    var billReset = $('rcBillReset');
    if (billReset) {
      billReset.addEventListener('click', function () {
        if ($('qBillKeyword')) $('qBillKeyword').value = '';
        renderBills();
      });
    }
    document.addEventListener('click', function (e) {
      var tabBtn = e.target.closest('[data-rc-tab]');
      if (tabBtn) {
        showPanel(tabBtn.getAttribute('data-rc-tab'));
        return;
      }
      var gotoCases = e.target.closest('[data-rc-goto-cases]');
      if (gotoCases) {
        e.preventDefault();
        if ($('qKeyword')) $('qKeyword').value = gotoCases.getAttribute('data-rc-goto-cases') || '';
        if ($('qStatus')) $('qStatus').value = '';
        render();
        showPanel('cases');
        return;
      }
      var billBack = e.target.closest('[data-rc-bill-back]');
      if (billBack) {
        if (billView === 'line') billView = 'lines';
        else billView = 'paper';
        showBill();
        return;
      }
      var billTabBtn = e.target.closest('[data-rc-bill-tab]');
      if (billTabBtn) {
        billTab = billTabBtn.getAttribute('data-rc-bill-tab') || '全部';
        billPage = 1;
        billView = 'lines';
        showBill();
        return;
      }
      var billPageBtn = e.target.closest('[data-rc-bill-page]');
      if (billPageBtn && !billPageBtn.disabled) {
        billPage += Number(billPageBtn.getAttribute('data-rc-bill-page')) || 0;
        showBill();
        return;
      }
      var billSubject = e.target.closest('[data-rc-bill-subject]');
      if (billSubject) {
        e.preventDefault();
        billTab = billSubject.getAttribute('data-rc-bill-subject') || '全部';
        billPage = 1;
        billView = 'lines';
        showBill();
        return;
      }
      var billAll = e.target.closest('[data-rc-bill-all]');
      if (billAll) {
        e.preventDefault();
        billTab = '全部';
        billPage = 1;
        billView = 'lines';
        showBill();
        return;
      }
      var billLine = e.target.closest('[data-rc-bill-line]');
      if (billLine) {
        billLineId = billLine.getAttribute('data-rc-bill-line') || '';
        billView = 'line';
        showBill();
        return;
      }
      var billOpen = e.target.closest('[data-rc-bill]');
      if (billOpen) {
        e.preventDefault();
        openBill(billOpen.getAttribute('data-rc-bill'));
        return;
      }
      var billHandle = e.target.closest('[data-rc-bill-handle]');
      if (billHandle) {
        e.preventDefault();
        currentId = billHandle.getAttribute('data-rc-bill-handle') || '';
        reviewImages = [];
        billMode = true;
        showBill();
        return;
      }
      var openBtn = e.target.closest('[data-rc-open]');
      if (openBtn) {
        e.preventDefault();
        openCase(openBtn.getAttribute('data-rc-open'));
        return;
      }
      if (e.target.closest('[data-rc-close]') || e.target.id === 'rcMask') {
        closeDrawer();
        return;
      }
      if (e.target.id === 'rcSubmit') submitReview();
      var removeBtn = e.target.closest('[data-rc-rm-review]');
      if (removeBtn) {
        reviewImages.splice(Number(removeBtn.getAttribute('data-rc-rm-review')), 1);
        var shots = $('rcReviewShots');
        if (shots) shots.innerHTML = reviewPhotoHtml();
        var upload = document.querySelector('.mdm-rc-upload');
        var tip = document.querySelector('.mdm-rc-upload__tip');
        if (upload) upload.hidden = reviewImages.length >= 3;
        if (tip) tip.hidden = reviewImages.length >= 3;
        return;
      }
      var zoom = e.target.closest('[data-rc-zoom]');
      if (zoom && zoom.getAttribute('src')) openViewer(zoom.getAttribute('src'));
      if (e.target.id === 'rcViewer' || e.target.id === 'rcViewerClose') closeViewer();
    });
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'rcMethod') {
        syncMethodUi();
        var errBox = $('rcResultErr');
        if (errBox) errBox.hidden = true;
        return;
      }
      if (!e.target || e.target.id !== 'rcReviewFile' || !e.target.files || !e.target.files[0]) return;
      var file = e.target.files[0];
      e.target.value = '';
      readReviewImage(file, function (err, image) {
        var errBox = $('rcResultErr');
        if (err) {
          if (errBox) {
            errBox.hidden = false;
            errBox.textContent = err;
          }
          return;
        }
        if (reviewImages.length >= 3) return;
        reviewImages.push(image);
        var shots = $('rcReviewShots');
        if (shots) shots.innerHTML = reviewPhotoHtml();
        if (reviewImages.length >= 3) {
          var upload = document.querySelector('.mdm-rc-upload');
          var tip = document.querySelector('.mdm-rc-upload__tip');
          if (upload) upload.hidden = true;
          if (tip) tip.hidden = true;
        }
        if (errBox) errBox.hidden = true;
      });
    });
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'rcResult') {
        var err = $('rcResultErr');
        if (err && String(e.target.value || '').trim()) err.hidden = true;
      }
    });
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
