/**
 * 丰银宝 · 已确认提现对账
 * 每张确认过的科目对账单都在这里。异议的后台处理结果也挂在对应对账单下。
 */
(function () {
  var api = window.StoreReconcileArchive;
  var view = 'list';
  var billId = '';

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

  function signed(kind, amount) {
    var neg = kind === 'penalty' || Number(amount) < 0;
    var cls = neg ? 'is-out' : 'is-in';
    var sign = neg ? '-' : '+';
    return '<b class="' + cls + '">' + sign + '¥' + money(Math.abs(amount)) + '</b>';
  }

  function workbenchHref() {
    return '../../store-app/h5/home.html';
  }

  function caseSummary(bill) {
    var cases = api.casesOf(bill.id);
    if (!cases.length) return '<span class="ua-rc-tag is-none">无异议</span>';
    var pending = cases.filter(function (item) { return item.status === 'pending'; }).length;
    if (pending) return '<span class="ua-rc-tag is-pending">' + pending + ' 笔待处理</span>';
    return '<span class="ua-rc-tag is-accepted">异议已处理</span>';
  }

  function photos(images) {
    if (!images || !images.length) return '';
    return '<div class="ua-rc-photos">' + images.map(function (img) {
      return '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '">';
    }).join('') + '</div>';
  }

  function renderList() {
    var bills = api.visibleBills();
    if (!bills.length) {
      return '<p class="ua-rc-empty">暂无已确认的对账单</p>';
    }
    return (
      '<p class="ua-rc-lead">这里是本店已确认的提现对账。有异议的，处理后的结果会显示在对应对账单里。</p>' +
      bills.map(function (bill) {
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
      }).join('')
    );
  }

  function renderDetail() {
    var bill = api.getBill(billId);
    if (!bill) return '<p class="ua-rc-empty">找不到这张对账单</p>';
    var subjects = (bill.subjects || []).map(function (row) {
      return (
        '<div class="ua-rc-row">' +
          '<span>' + esc(row.key) + ' · ' + row.count + ' 笔</span>' +
          signed(row.kind, row.amount) +
        '</div>'
      );
    }).join('');
    var cases = api.casesOf(bill.id).map(function (item) {
      var status = api.STATUS_TEXT[item.status] || item.status;
      var tag = item.status === 'pending' ? 'is-pending' : item.status === 'accepted' ? 'is-accepted' : 'is-rejected';
      var result = item.status === 'pending'
        ? '<p class="ua-rc-case__result">后台处理中，处理完成后会显示在这里。</p>'
        : '<p class="ua-rc-case__result"><strong>' + esc(status) + '</strong> ' + esc(item.result) +
          '<br><span class="ua-rc-sub">' + esc(item.reviewer) + ' · ' + esc(item.reviewedAt) + '</span></p>';
      return (
        '<article class="ua-rc-case">' +
          '<div class="ua-rc-case__title">' + esc(item.subject) + ' ' + signed(item.kind, item.amount) + '</div>' +
          '<div class="ua-rc-sub">' + esc(item.lineNo || item.orderNo) + '</div>' +
          '<p class="ua-rc-case__text">' + esc(item.text) + '</p>' +
          photos(item.images) +
          '<div style="margin-top:8px"><span class="ua-rc-tag ' + tag + '">' + esc(status) + '</span></div>' +
          result +
        '</article>'
      );
    }).join('');
    return (
      '<p class="ua-rc-lead">' + esc(bill.storeName) + ' · 截止 ' + esc(bill.cutoff) + '</p>' +
      '<section class="ua-rc-card" style="cursor:default">' +
        '<div class="ua-rc-bill__top"><span class="ua-rc-bill__no">' + esc(bill.billNo) + '</span>' + signed('', bill.net) + '</div>' +
        '<div class="ua-rc-sub">确认于 ' + esc(bill.confirmedAt) + ' · 共 ' + bill.lineCount + ' 笔</div>' +
        '<div class="ua-rc-section">科目对账单</div>' +
        subjects +
      '</section>' +
      (cases ? '<div class="ua-rc-section">异议与处理结果</div>' + cases : '<p class="ua-rc-lead">这张对账单没有异议。</p>')
    );
  }

  function render() {
    var title = $('rcTitle');
    var body = $('rcBody');
    if (title) title.textContent = view === 'detail' ? '对账单' : '对账记录';
    if (body) body.innerHTML = view === 'detail' ? renderDetail() : renderList();
  }

  function mountDemo() {
    if (document.getElementById('rcDemo')) return;
    var panel = document.createElement('div');
    panel.id = 'rcDemo';
    panel.className = 'ua-rg-demo';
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

  function bind() {
    if (!api) return;
    mountDemo();
    render();
    var back = $('rcBack');
    if (back) {
      back.addEventListener('click', function () {
        if (view === 'detail') {
          view = 'list';
          billId = '';
          render();
          return;
        }
        window.location.href = workbenchHref();
      });
    }
    var body = $('rcBody');
    if (body) {
      body.addEventListener('click', function (e) {
        var billBtn = e.target.closest('[data-rc-bill]');
        if (billBtn) {
          billId = billBtn.getAttribute('data-rc-bill');
          view = 'detail';
          render();
          return;
        }
        var img = e.target.closest('.ua-rc-photos img');
        if (img) {
          var viewer = $('rcViewer');
          var viewImg = $('rcViewerImg');
          if (viewImg) viewImg.src = img.src;
          if (viewer) viewer.hidden = false;
        }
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
