/**
 * 审核中心 · 提现对账异议
 * 门店在丰银宝提交的图文异议在这里查看并处理。处理结果写回同一份档案，门店在对账记录可见。
 */
(function () {
  var api = window.StoreReconcileArchive;
  var currentId = '';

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

  function statusHtml(status) {
    var text = (api && api.STATUS_TEXT[status]) || status || '—';
    if (status === 'pending') return '<span class="status mdm-rc-status-pending">' + text + '</span>';
    if (status === 'accepted') return '<span class="status active">' + text + '</span>';
    return '<span class="status inactive">' + text + '</span>';
  }

  function filtered() {
    var list = api ? api.listCases() : [];
    var status = ($('qStatus') && $('qStatus').value) || '';
    var keyword = ($('qKeyword') && $('qKeyword').value || '').trim();
    return list.filter(function (item) {
      if (status && item.status !== status) return false;
      if (!keyword) return true;
      var blob = [item.id, item.storeName, item.billNo, item.subject, item.text].join(' ');
      return blob.indexOf(keyword) >= 0;
    });
  }

  function render() {
    var body = $('rcTableBody');
    if (!body) return;
    var rows = filtered();
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="9">暂无提现对账异议</td></tr>';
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
          '<td>' + ((item.images && item.images.length) || 0) + ' 张</td>' +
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

  function openCase(id) {
    var item = api && api.getCase(id);
    if (!item) return;
    currentId = id;
    var box = $('rcDrawerBody');
    var title = $('rcDrawerTitle');
    var foot = $('rcDrawerFoot');
    if (title) title.textContent = item.status === 'pending' ? '处理异议' : '异议详情';
    var photos = (item.images || []).map(function (img) {
      return '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '" data-rc-zoom="1">';
    }).join('');
    var resultBlock = item.status === 'pending'
      ? '<label>处理说明</label>' +
        '<textarea class="mdm-rc-result" id="rcResult" maxlength="300" placeholder="填写给门店看的处理结果"></textarea>' +
        '<p class="mdm-rc-err" id="rcResultErr" hidden>请填写处理说明</p>'
      : '<label>处理说明</label><div class="mdm-rc-text">' + esc(item.result) + '</div>' +
        '<p style="margin:0;color:#888;font-size:12px;">' + esc(item.reviewer) + ' · ' + esc(item.reviewedAt) + '</p>';
    if (box) {
      box.innerHTML =
        '<dl class="mdm-rc-meta">' +
          '<dt>异议单号</dt><dd>' + esc(item.id) + '</dd>' +
          '<dt>门店</dt><dd>' + esc(item.storeName) + '</dd>' +
          '<dt>对账单</dt><dd>' + esc(item.billNo) + '</dd>' +
          '<dt>科目</dt><dd>' + esc(item.subject) + '</dd>' +
          '<dt>明细</dt><dd>' + esc(item.title) + ' ' + money(item.amount, item.kind) + '</dd>' +
          '<dt>单号</dt><dd>' + esc(item.lineNo || item.orderNo || '—') + '</dd>' +
          '<dt>关联订单</dt><dd>' + esc(item.orderNo || '—') + '</dd>' +
          '<dt>状态</dt><dd>' + statusHtml(item.status) + '</dd>' +
        '</dl>' +
        '<div class="mdm-rc-text">' + esc(item.text) + '</div>' +
        (photos ? '<div class="mdm-rc-photos">' + photos + '</div>' : '<p style="color:#999;font-size:13px;">未上传图片</p>') +
        resultBlock;
    }
    if (foot) {
      foot.innerHTML = item.status === 'pending'
        ? '<button type="button" class="btn btn-secondary" id="rcReject">驳回</button>' +
          '<button type="button" class="btn btn-primary" id="rcAccept">采纳</button>'
        : '<button type="button" class="btn btn-secondary" data-rc-close>关闭</button>';
    }
    var drawer = $('rcDrawer');
    if (drawer) drawer.hidden = false;
  }

  function closeDrawer() {
    var drawer = $('rcDrawer');
    if (drawer) drawer.hidden = true;
    currentId = '';
  }

  function submitReview(status) {
    var field = $('rcResult');
    var err = $('rcResultErr');
    var text = field ? String(field.value || '').trim() : '';
    if (!text) {
      if (err) err.hidden = false;
      if (field) field.focus();
      return;
    }
    var res = api.reviewCase(currentId, { status: status, result: text });
    if (!res || !res.ok) {
      window.alert((res && res.message) || '处理失败');
      return;
    }
    closeDrawer();
    render();
  }

  function bind() {
    render();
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
    document.addEventListener('click', function (e) {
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
      if (e.target.id === 'rcAccept') submitReview('accepted');
      if (e.target.id === 'rcReject') submitReview('rejected');
      var zoom = e.target.closest('[data-rc-zoom]');
      if (zoom && zoom.getAttribute('src')) openViewer(zoom.getAttribute('src'));
      if (e.target.id === 'rcViewer' || e.target.id === 'rcViewerClose') closeViewer();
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
