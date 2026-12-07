/**
 * 售后 · 提现对账
 * 对账确认看全部门店已确认的对账单。异议由售后统一处理，说明可附图。
 * 门店收到结果后可以继续回复，回复后重新进入待处理。
 */
(function () {
  var api = window.StoreReconcileArchive;
  var currentId = '';
  var reviewImages = [];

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
    var pending = cases.filter(function (item) { return item.status === 'pending'; }).length;
    if (pending) return pending + ' 笔待处理';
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
        if (item.status === 'pending') pending += 1;
      });
    });
    if (stats) {
      stats.innerHTML =
        '<div><span>已确认对账单</span><b>' + all.length + '</b></div>' +
        '<div><span>涉及门店</span><b>' + Object.keys(stores).length + '</b></div>' +
        '<div><span>待处理异议</span><b>' + pending + '</b></div>';
    }
    var rows = filteredBills();
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="7">暂无已确认的对账单</td></tr>';
      return;
    }
    body.innerHTML = rows.map(function (bill) {
      var dispute = billDisputeText(bill);
      var disputeCell = dispute === '无异议'
        ? esc(dispute)
        : '<a href="#" data-rc-goto-cases="' + esc(bill.billNo) + '">' + esc(dispute) + '</a>';
      return (
        '<tr>' +
          '<td>' + esc(bill.storeName) + '</td>' +
          '<td>' + esc(bill.billNo) + '</td>' +
          '<td>' + esc(bill.cutoff) + '</td>' +
          '<td>' + esc(bill.confirmedAt) + '</td>' +
          '<td>' + (bill.lineCount || 0) + '</td>' +
          '<td>' + netText(bill.net) + '</td>' +
          '<td>' + disputeCell + '</td>' +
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
        var status = (api && api.STATUS_TEXT[msg.status]) || '';
        return (
          '<div class="mdm-rc-talk is-official">' +
            '<div class="mdm-rc-talk__who">官方处理 · ' + esc(status) + '</div>' +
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

  function reviewForm() {
    return (
      '<label>处理说明</label>' +
      '<textarea class="mdm-rc-result" id="rcResult" maxlength="300" placeholder="填写给门店看的处理结果，可附图"></textarea>' +
      '<div class="mdm-rc-shots" id="rcReviewShots">' + reviewPhotoHtml() + '</div>' +
      (reviewImages.length < 3
        ? '<label class="mdm-rc-upload">添加图片<input type="file" id="rcReviewFile" accept="image/*" hidden></label>' +
          '<p class="mdm-rc-upload__tip">说明必填，图片最多 3 张</p>'
        : '') +
      '<p class="mdm-rc-err" id="rcResultErr" hidden>请填写处理说明</p>'
    );
  }

  function openCase(id) {
    var item = api && api.getCase(id);
    if (!item) return;
    currentId = id;
    reviewImages = [];
    var box = $('rcDrawerBody');
    var title = $('rcDrawerTitle');
    var foot = $('rcDrawerFoot');
    if (title) title.textContent = item.status === 'pending' ? '处理异议' : '异议详情';
    var handledNote = item.status === 'pending'
      ? ''
      : '<p class="mdm-rc-upload__tip">门店可以继续回复。回复后这张异议会回到待处理。</p>';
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
        (item.status === 'pending' ? reviewForm() : handledNote);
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

  function submitReview(status) {
    var field = $('rcResult');
    var err = $('rcResultErr');
    var text = field ? String(field.value || '').trim() : '';
    if (!text) {
      if (err) err.hidden = false;
      if (field) field.focus();
      return;
    }
    var res = api.reviewCase(currentId, { status: status, result: text, images: reviewImages });
    if (!res || !res.ok) {
      window.alert((res && res.message) || '处理失败');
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
