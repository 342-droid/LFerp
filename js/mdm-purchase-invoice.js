/* 财务代采开票：按开票明细列表处理上传、改资料、导出和批量导入 */
(function () {
  var PI = window.LfPurchaseInvoice;
  if (!PI) return;

  var filter = blankFilter();
  var page = 1;
  var pageSize = 20;
  var selected = {};
  var uploadFiles = [];
  var replaceFiles = [];
  var importNames = [];
  var importRows = [];
  var importDone = false;
  var previewTarget = null;
  var activeLineId = '';
  var activeDetailId = '';
  var previewFileIndex = -1;

  function blankFilter() {
    return { sub: '', store: '', supplier: '', title: '', kind: '', status: '', start: '', end: '' };
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(msg, type) {
    if (typeof window.showToast === 'function') window.showToast(msg, type || 'success');
  }

  function open(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function close(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  function ask(text, onOk) {
    document.getElementById('piConfirmText').textContent = text;
    open('piConfirm');
    document.getElementById('piConfirmOk').onclick = function () {
      close('piConfirm');
      onOk();
    };
  }

  function includes(hay, needle) {
    if (!needle) return true;
    return String(hay || '').toLowerCase().indexOf(String(needle).toLowerCase()) >= 0;
  }

  function filtered() {
    return PI.listLines().filter(function (row) {
      var app = row.app;
      var line = row.line;
      var profile = app.profile || {};
      var day = String(app.appliedAt || '').slice(0, 10);
      if (!includes(app.subOrderNo, filter.sub)) return false;
      if (!includes(app.storeName, filter.store)) return false;
      if (!includes(app.supplierName, filter.supplier)) return false;
      if (!includes(profile.title, filter.title)) return false;
      if (filter.kind && line.kind !== filter.kind) return false;
      if (filter.status && line.status !== filter.status) return false;
      if (filter.start && day && day < filter.start) return false;
      if (filter.end && day && day > filter.end) return false;
      return true;
    });
  }

  function readFilter() {
    return {
      sub: document.getElementById('qSub').value.trim(),
      store: document.getElementById('qStore').value.trim(),
      supplier: document.getElementById('qSupplier').value.trim(),
      title: document.getElementById('qTitle').value.trim(),
      kind: document.getElementById('qKind').value,
      status: document.getElementById('qStatus').value,
      start: document.getElementById('qStart').value,
      end: document.getElementById('qEnd').value
    };
  }

  function badge(status) {
    var done = status === 'invoiced';
    return '<span class="pi-badge ' + (done ? 'pi-badge--done' : 'pi-badge--ing') + '">' +
      esc(PI.statusLabel(done ? 'done' : 'processing')) + '</span>';
  }

  function ops(row) {
    var id = row.line.id;
    var html = '<button type="button" class="pi-pc-link" data-act="detail" data-id="' + esc(id) + '">查看详情</button>';
    if (row.line.status === 'invoiced') {
      html += '<button type="button" class="pi-pc-link" data-act="preview" data-id="' + esc(id) + '">查看发票</button>';
      html += '<button type="button" class="pi-pc-link" data-act="replace" data-id="' + esc(id) + '">重新上传</button>';
    } else {
      html += '<button type="button" class="pi-pc-link" data-act="upload" data-id="' + esc(id) + '">上传发票</button>';
    }
    return html;
  }

  function renderTable() {
    var rows = filtered();
    var pages = Math.max(1, Math.ceil(rows.length / pageSize) || 1);
    if (page > pages) page = pages;
    var start = (page - 1) * pageSize;
    var view = rows.slice(start, start + pageSize);
    var body = document.getElementById('piTbody');
    body.innerHTML = view.map(function (row) {
      var profile = row.app.profile || {};
      var checked = selected[row.line.id] ? ' checked' : '';
      return '<tr>' +
        '<td class="col-check"><input type="checkbox" data-check="' + esc(row.line.id) + '"' + checked + '></td>' +
        '<td>' + proxyOrderLink(row.app.subOrderNo) + '</td>' +
        '<td>' + esc(row.app.storeName) + '</td>' +
        '<td>' + esc(row.app.supplierName) + '</td>' +
        '<td><span class="pi-badge pi-badge--item">' + esc(PI.kindLabel(row.line.kind)) + '</span></td>' +
        '<td class="col-amt">' + esc(PI.formatMoney(row.line.amount)) + '</td>' +
        '<td>' + esc(profile.title || '') + '</td>' +
        '<td>' + esc(profile.taxNo || '') + '</td>' +
        '<td>' + badge(row.line.status) + '</td>' +
        '<td>' + esc(row.app.appliedAt || '—') + '</td>' +
        '<td>' + esc(row.line.uploadedAt || '—') + '</td>' +
        '<td class="aftersale-table__td aftersale-table__td--action"><div class="pi-pc-ops">' + ops(row) + '</div></td>' +
        '</tr>';
    }).join('');
    document.getElementById('piEmpty').hidden = rows.length > 0;
    document.getElementById('piTotal').textContent = '共 ' + rows.length + ' 条';
    renderPager(pages);
    var all = document.getElementById('piCheckAll');
    var boxes = body.querySelectorAll('[data-check]');
    var on = 0;
    boxes.forEach(function (box) { if (box.checked) on += 1; });
    all.checked = boxes.length > 0 && on === boxes.length;
    all.indeterminate = on > 0 && on < boxes.length;
  }

  function renderPager(pages) {
    var html = '';
    var prev = '<button type="button" class="aftersale-page-btn" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>‹</button>';
    var next = '<button type="button" class="aftersale-page-btn" data-page="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>›</button>';
    html += prev;
    for (var i = 1; i <= pages; i++) {
      html += '<button type="button" class="aftersale-page-btn' + (i === page ? ' is-active' : '') + '" data-page="' + i + '">' + i + '</button>';
    }
    html += next;
    document.getElementById('piPages').innerHTML = html;
    document.getElementById('piJump').value = String(page);
  }

  function lineById(id) {
    var found = null;
    PI.listLines().some(function (row) {
      if (row.line.id === id) {
        found = row;
        return true;
      }
      return false;
    });
    return found;
  }

  function metaHtml(row) {
    var profile = row.app.profile || {};
    return '<div class="pi-kv-plain">' +
      '<span>订单号</span><b>' + esc(row.app.subOrderNo) + '</b>' +
      '<span>门店名称</span><b>' + esc(row.app.storeName) + '</b>' +
      '<span>开票项目</span><b>' + esc(PI.kindLabel(row.line.kind)) + '</b>' +
      '<span>开票金额</span><b>' + esc(PI.formatMoney(row.line.amount)) + '</b>' +
      '<span>发票抬头</span><b>' + esc(profile.title || '') + '</b>' +
      '<span>税号</span><b>' + esc(profile.taxNo || '') + '</b>' +
      '</div>';
  }

  function dropHtml(inputId, nameId) {
    return '<div class="pi-drop" data-drop="' + inputId + '">' +
      '<strong>点击上传或将文件拖到此处，可一次选择多张</strong><span>支持 pdf、ofd、png、jpg</span>' +
      '<input id="' + inputId + '" type="file" accept=".pdf,.ofd,.png,.jpg,.jpeg" multiple hidden></div>' +
      '<div class="pi-file-list" id="' + nameId + '"></div>';
  }

  function bindDrop(inputId, nameId, onNames) {
    var drop = document.querySelector('[data-drop="' + inputId + '"]');
    var input = document.getElementById(inputId);
    var nameEl = document.getElementById(nameId);
    var names = [];
    function render() {
      onNames(names.slice());
      nameEl.innerHTML = names.map(function (name, index) {
        return '<div class="pi-file"><span>' + esc(name) + '</span><button type="button" data-clear="' + inputId + '" data-index="' + index + '">移除</button></div>';
      }).join('');
    }
    function add(fileList) {
      Array.prototype.forEach.call(fileList || [], function (file) {
        var name = file && file.name ? file.name : '';
        if (name && names.indexOf(name) < 0) names.push(name);
      });
      input.value = '';
      render();
    }
    drop.addEventListener('click', function (e) {
      if (e.target.closest('[data-clear]')) return;
      input.click();
    });
    input.addEventListener('change', function () { add(input.files); });
    ['dragenter', 'dragover'].forEach(function (type) {
      drop.addEventListener(type, function (e) {
        e.preventDefault();
        drop.classList.add('is-over');
      });
    });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      drop.classList.remove('is-over');
      add(e.dataTransfer && e.dataTransfer.files);
    });
    nameEl.addEventListener('click', function (e) {
      var clear = e.target.closest('[data-clear]');
      if (!clear) return;
      e.stopPropagation();
      names.splice(Number(clear.getAttribute('data-index')), 1);
      render();
    });
    render();
  }

  function existingFilesHtml(line) {
    var files = PI.lineFiles(line);
    if (!files.length) return '';
    return '<div class="pi-file-list" style="margin-top:12px">' + files.map(function (file) {
      return '<div class="pi-file"><span>原文件：' + esc(file.fileName || '—') + '</span></div>';
    }).join('') + '</div>';
  }

  function openUpload(id) {
    var row = lineById(id);
    if (!row) return;
    uploadFiles = [];
    activeLineId = id;
    document.getElementById('piUploadBody').innerHTML = metaHtml(row) + dropHtml('piUploadFile', 'piUploadName');
    open('piUpload');
    bindDrop('piUploadFile', 'piUploadName', function (names) { uploadFiles = names; });
  }

  function openReplace(id) {
    var row = lineById(id);
    if (!row) return;
    replaceFiles = [];
    activeLineId = id;
    document.getElementById('piReplaceBody').innerHTML =
      metaHtml(row) + existingFilesHtml(row.line) + dropHtml('piReplaceFile', 'piReplaceName');
    open('piReplace');
    bindDrop('piReplaceFile', 'piReplaceName', function (names) { replaceFiles = names; });
  }

  function openPreview(id, fileIndex) {
    var row = lineById(id);
    if (!row) return;
    previewTarget = row;
    previewFileIndex = fileIndex == null || fileIndex === '' ? -1 : Number(fileIndex);
    var files = PI.lineFiles(row.line);
    var file = previewFileIndex >= 0 ? files[previewFileIndex] : null;
    document.getElementById('piPreviewTitle').textContent = PI.kindLabel(row.line.kind) + '发票';
    document.getElementById('piPreviewBody').innerHTML = PI.invoicePreviewHtml(row.app, row.line, file);
    open('piPreview');
  }

  function kv(label, value) {
    return '<div class="pi-grid__row"><span>' + esc(label) + '</span><b>' + esc(value || '—') + '</b></div>';
  }

  function proxyOrderLink(sub) {
    return '<a class="pi-pc-link" target="_blank" href="mdm_order_proxy.html?orderId=' +
      encodeURIComponent(sub) + '">' + esc(sub) + '</a>';
  }

  function kindAmountHtml(app, line) {
    var amt = PI.amounts(app);
    if (line.kind === 'freight') {
      return '<div class="pi-amt__row">' +
        kv('运费实付金额', PI.formatMoney(app.freightPaid)) +
        kv('运费成功退款金额', PI.formatMoney(app.freightRefund)) +
        kv('运费开票金额', PI.formatMoney(amt.freight)) +
        '</div>';
    }
    return '<div class="pi-amt__row">' +
      kv('商品实付金额', PI.formatMoney(app.goodsPaid)) +
      kv('商品成功退款金额', PI.formatMoney(app.goodsRefund)) +
      kv('商品开票金额', PI.formatMoney(amt.goods)) +
      '</div>';
  }

  function lineFilesHtml(line) {
    var files = PI.lineFiles(line);
    if (!files.length) {
      return '<div style="margin-top:4px;color:#909399">文件 —　上传 —　—</div>';
    }
    return files.map(function (file, index) {
      var view = line.status === 'invoiced'
        ? '<button type="button" class="pi-pc-link" data-act="preview" data-id="' + esc(line.id) + '" data-file="' + index + '">查看发票</button>'
        : '';
      return '<div class="pi-file"><span>' + esc(file.fileName || '—') +
        '　' + esc(file.uploadedAt || '—') + '　' + esc(file.uploader || '—') + '</span>' + view + '</div>';
    }).join('');
  }

  function openDetail(lineId) {
    var row = lineById(lineId);
    if (!row) return;
    activeDetailId = lineId;
    var app = row.app;
    var line = row.line;
    var profile = app.profile || {};
    var kind = PI.kindLabel(line.kind);
    var actions = line.status === 'invoiced'
      ? '<button type="button" class="pi-pc-link" data-act="replace" data-id="' + esc(line.id) + '">重新上传</button>'
      : '<button type="button" class="pi-pc-link" data-act="upload" data-id="' + esc(line.id) + '">上传发票</button>';
    document.getElementById('piDrawerTitle').textContent = kind + '开票详情';
    document.getElementById('piDrawerBody').innerHTML =
      '<section class="pi-block"><h3>基础信息</h3><div class="pi-grid">' +
      '<div class="pi-grid__row"><span>订单号</span><b>' + proxyOrderLink(app.subOrderNo) + '</b></div>' +
      kv('门店名称', app.storeName) +
      kv('商品供应商', app.supplierName) + kv('对接BD', (app.bdName || '') + (app.bdPhone ? ' ' + app.bdPhone : '')) +
      kv('开票项目', kind) +
      kv('申请时间', app.appliedAt) + kv('开票状态', PI.statusLabel(line.status === 'invoiced' ? 'done' : 'processing')) +
      '</div></section>' +
      '<section class="pi-block"><h3>金额信息</h3><div class="pi-amt">' + kindAmountHtml(app, line) + '</div></section>' +
      '<section class="pi-block"><h3>开票资料</h3><div class="pi-grid">' +
      kv('发票抬头', profile.title) + kv('税号', profile.taxNo) +
      kv('开户银行', profile.bank) + kv('银行账号', profile.account) +
      kv('企业地址', profile.address) + kv('企业电话', profile.phone) +
      '</div></section>' +
      '<section class="pi-block"><h3>开票明细</h3>' +
      '<div class="pi-line"><div><b>' + esc(kind) + '</b>　' + esc(PI.formatMoney(line.amount)) +
      '　' + badge(line.status) + lineFilesHtml(line) + '</div><div>' + actions + '</div></div></section>';
    open('piDrawer');
  }

  function refreshDetail() {
    if (activeDetailId && !document.getElementById('piDrawer').hidden) openDetail(activeDetailId);
  }

  function renderImport() {
    var summary = '';
    if (importDone) {
      var ok = importRows.filter(function (row) { return row.result === 'ok'; }).length;
      var fail = importRows.filter(function (row) { return row.result === 'fail'; }).length;
      var skip = importRows.filter(function (row) { return row.result === 'skip'; }).length;
      summary = '<div class="pi-summary">共选择' + importRows.length + '份文件，成功' + ok + '份，失败' + fail + '份，跳过' + skip + '份。</div>';
    }
    var table = '';
    if (importRows.length) {
      table = '<table class="pi-import-table"><thead><tr><th>文件名称</th><th>匹配订单号</th><th>开票项目</th><th>门店名称</th><th>开票金额</th><th>匹配结果</th><th>失败原因</th></tr></thead><tbody>' +
        importRows.map(function (row, index) {
          var resultText = row.result === 'ok' ? (importDone ? '成功' : '可导入') : row.result === 'skip' ? '跳过' : '失败';
          var cls = row.result === 'ok' ? 'pi-result-ok' : row.result === 'skip' ? 'pi-result-skip' : 'pi-result-fail';
          var remove = importDone ? '' : '<button type="button" class="pi-pc-link" data-import-remove="' + index + '">移除</button>';
          return '<tr><td>' + esc(row.fileName) + (remove ? '<div>' + remove + '</div>' : '') + '</td><td>' + esc(row.subOrderNo || '—') +
            '</td><td>' + esc(row.kindLabel || '—') + '</td><td>' + esc(row.storeName || '—') + '</td><td>' + esc(row.amount || '—') +
            '</td><td class="' + cls + '">' + resultText + '</td><td>' + esc(row.reason || '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    document.getElementById('piImportBody').innerHTML =
      '<div class="pi-rule">文件命名规则：订单号_开票项目.文件后缀。示例：A001_商品.pdf、A001_运费.pdf、A002_商品.pdf。系统按订单号和开票项目匹配，不校验票面金额和抬头。</div>' +
      '<div class="pi-drop" id="piImportDrop"><strong>点击选择多个发票文件，或拖拽到此处</strong>' +
      '<input id="piImportFile" type="file" accept=".pdf,.ofd,.png,.jpg,.jpeg" multiple hidden></div>' +
      summary + table;
    var drop = document.getElementById('piImportDrop');
    var input = document.getElementById('piImportFile');
    function take(fileList) {
      var names = [];
      Array.prototype.forEach.call(fileList || [], function (file) { names.push(file.name); });
      if (!names.length) return;
      importNames = importNames.concat(names);
      importDone = false;
      importRows = PI.previewImport(importNames);
      renderImport();
    }
    drop.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      take(input.files);
    });
    ['dragenter', 'dragover'].forEach(function (type) {
      drop.addEventListener(type, function (e) {
        e.preventDefault();
        drop.classList.add('is-over');
      });
    });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      drop.classList.remove('is-over');
      take(e.dataTransfer && e.dataTransfer.files);
    });
    document.getElementById('piImportOk').disabled = importDone || !importRows.some(function (row) { return row.result === 'ok'; });
  }

  function openImport() {
    importNames = [];
    importRows = [];
    importDone = false;
    open('piImport');
    renderImport();
  }

  function exportRows(rows) {
    if (!rows.length) {
      toast('没有可导出的开票明细', 'error');
      return;
    }
    var headers = ['订单号', '门店名称', '商品供应商', '开票项目', '开票金额', '发票抬头', '税号', '开户银行', '银行账号', '企业地址', '企业电话', '申请时间', '开票状态'];
    var body = rows.map(function (row) {
      var profile = row.app.profile || {};
      return [
        row.app.subOrderNo,
        row.app.storeName,
        row.app.supplierName,
        PI.kindLabel(row.line.kind),
        PI.formatMoney(row.line.amount),
        profile.title || '',
        profile.taxNo || '',
        profile.bank || '',
        profile.account || '',
        profile.address || '',
        profile.phone || '',
        row.app.appliedAt || '',
        PI.statusLabel(row.line.status === 'invoiced' ? 'done' : 'processing')
      ];
    });
    var table = '<table><tr>' + headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' +
      body.map(function (cols) {
        return '<tr>' + cols.map(function (col) {
          return '<td style="mso-number-format:\'\\@\';">' + esc(col) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</table>';
    var html = '<html><head><meta charset="utf-8"></head><body>' + table + '</body></html>';
    var blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '代采开票申请.xls';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('已导出 ' + rows.length + ' 条');
  }

  function onClick(e) {
    var closer = e.target.closest('[data-close]');
    if (closer) {
      close(closer.getAttribute('data-close'));
      return;
    }
    var removeImport = e.target.closest('[data-import-remove]');
    if (removeImport) {
      var index = Number(removeImport.getAttribute('data-import-remove'));
      importNames.splice(index, 1);
      importRows = PI.previewImport(importNames);
      renderImport();
      return;
    }
    var pageBtn = e.target.closest('[data-page]');
    if (pageBtn && !pageBtn.disabled) {
      page = Number(pageBtn.getAttribute('data-page')) || 1;
      renderTable();
      return;
    }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    var type = act.getAttribute('data-act');
    if (type === 'detail') openDetail(act.getAttribute('data-id'));
    else if (type === 'upload') openUpload(act.getAttribute('data-id'));
    else if (type === 'replace') openReplace(act.getAttribute('data-id'));
    else if (type === 'preview') openPreview(act.getAttribute('data-id'), act.getAttribute('data-file'));
  }

  document.getElementById('qQuery').addEventListener('click', function () {
    filter = readFilter();
    page = 1;
    renderTable();
  });
  document.getElementById('qReset').addEventListener('click', function () {
    document.getElementById('piFilter').reset();
    filter = blankFilter();
    page = 1;
    selected = {};
    renderTable();
  });
  document.getElementById('piFilter').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('qQuery').click();
    }
  });
  document.getElementById('piPageSize').addEventListener('change', function () {
    pageSize = Number(this.value) || 20;
    page = 1;
    renderTable();
  });
  document.getElementById('piJump').addEventListener('change', function () {
    var rows = filtered();
    var pages = Math.max(1, Math.ceil(rows.length / pageSize) || 1);
    var next = Number(this.value) || 1;
    page = Math.min(pages, Math.max(1, next));
    renderTable();
  });
  document.getElementById('piCheckAll').addEventListener('change', function () {
    var on = this.checked;
    document.querySelectorAll('#piTbody [data-check]').forEach(function (box) {
      box.checked = on;
      if (on) selected[box.getAttribute('data-check')] = 1;
      else delete selected[box.getAttribute('data-check')];
    });
  });
  document.getElementById('piTbody').addEventListener('change', function (e) {
    var box = e.target.closest('[data-check]');
    if (!box) return;
    if (box.checked) selected[box.getAttribute('data-check')] = 1;
    else delete selected[box.getAttribute('data-check')];
    renderTable();
  });
  document.getElementById('btnExport').addEventListener('click', function () {
    var ids = Object.keys(selected);
    var rows = ids.length
      ? PI.listLines().filter(function (row) { return selected[row.line.id]; })
      : filtered();
    exportRows(rows);
  });
  document.getElementById('btnImport').addEventListener('click', openImport);
  document.getElementById('piUploadOk').addEventListener('click', function () {
    if (!uploadFiles.length) {
      toast('请选择发票文件', 'error');
      return;
    }
    var res = PI.upload(activeLineId, uploadFiles);
    if (!res.ok) {
      toast(res.msg, 'error');
      return;
    }
    close('piUpload');
    toast('已上传 ' + res.count + ' 张发票');
    renderTable();
    refreshDetail();
  });
  document.getElementById('piReplaceOk').addEventListener('click', function () {
    if (!replaceFiles.length) {
      toast('请选择新的发票文件', 'error');
      return;
    }
    var id = activeLineId;
    var names = replaceFiles.slice();
    ask('确认替换该条开票明细的发票文件？本次选择的 ' + names.length + ' 张将替换已上传的发票，门店随后查看和下载最新文件。', function () {
      var res = PI.replace(id, names);
      if (!res.ok) {
        toast(res.msg, 'error');
        return;
      }
      close('piReplace');
      toast('发票已替换');
      renderTable();
      refreshDetail();
    });
  });
  document.getElementById('piImportOk').addEventListener('click', function () {
    if (!importNames.length) {
      toast('请先选择发票文件', 'error');
      return;
    }
    var result = PI.commitImport(importNames);
    importRows = result.rows;
    importDone = true;
    renderImport();
    renderTable();
    toast('导入完成');
  });
  document.getElementById('piPreviewDown').addEventListener('click', function () {
    if (!previewTarget) return;
    var files = PI.lineFiles(previewTarget.line);
    var file = previewFileIndex >= 0 ? files[previewFileIndex] : null;
    PI.downloadInvoiceFile(previewTarget.app, previewTarget.line, file);
  });
  document.getElementById('piConfirmCancel').addEventListener('click', function () { close('piConfirm'); });
  document.getElementById('piDrawerClose').addEventListener('click', function () { close('piDrawer'); });
  document.getElementById('piDrawer').addEventListener('click', function (e) {
    if (e.target.id === 'piDrawer') close('piDrawer');
  });
  document.body.addEventListener('click', onClick);
  window.addEventListener('storage', function (e) {
    if (!e || e.key === PI.KEY) renderTable();
  });
  renderTable();
})();
