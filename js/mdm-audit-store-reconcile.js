/**
 * 财务 · 对账单确认
 * 对账确认看全部门店已确认的对账单。异议由财务按平台角色处理。
 * 门店确认前可以变更处理方式，原操作和变更操作都留下；跟进只补充说明，不再打款。
 * 手动补款在当前页走钱包调账打款，金额不能大于本次扣款；佣金调账还不能超过 100。
 */
(function () {
  var api = window.StoreReconcileArchive;
  var currentId = '';
  var formMode = '';
  var reviewImages = [];
  var adjustImages = [];
  var adjustVideo = null;
  var IMAGE_MAX = 2 * 1024 * 1024;
  var VIDEO_MAX = 20 * 1024 * 1024;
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
      var action = item.status === 'pending' || item.status === 'negotiate'
        ? '处理'
        : (item.status === 'await_store'
          ? '<a href="#" data-rc-open="' + esc(item.id) + '" data-rc-mode="change">变更</a> <a href="#" data-rc-open="' + esc(item.id) + '" data-rc-mode="follow">跟进</a>'
          : '查看');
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
          '<td class="action-links">' + (item.status === 'await_store' ? action : '<a href="#" data-rc-open="' + esc(item.id) + '">' + action + '</a>') + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  function openViewer(url, kind) {
    var viewer = $('rcViewer');
    var img = $('rcViewerImg');
    var video = $('rcViewerVideo');
    if (!viewer) return;
    if (kind === 'video' && video) {
      if (img) img.hidden = true;
      video.hidden = false;
      video.src = url;
      video.play && video.play().catch(function () {});
    } else if (img) {
      if (video) {
        video.pause && video.pause();
        video.hidden = true;
        video.removeAttribute('src');
      }
      img.hidden = false;
      img.src = url;
    }
    viewer.hidden = false;
  }

  function closeViewer() {
    var viewer = $('rcViewer');
    var video = $('rcViewerVideo');
    if (video) {
      video.pause && video.pause();
      video.removeAttribute('src');
    }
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
        if (img.kind === 'video') {
          return '<video src="' + esc(img.url) + '" controls></video>';
        }
        return '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '凭证') + '" data-rc-zoom="1">';
      }).join('');
      if (msg.role === 'official') {
        var status = (api && api.statusLabel ? api.statusLabel(msg.status) : '') || '';
        var method = msg.methodLabel ? esc(msg.methodLabel) + ' · ' : '';
        var who = msg.op === 'change' ? '变更操作' : (msg.op === 'origin' ? '原操作' : (msg.op === 'follow' ? '跟进' : '官方处理'));
        return (
          '<div class="mdm-rc-talk is-official">' +
            '<div class="mdm-rc-talk__who">' + who + ' · ' + method + esc(status) + '</div>' +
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

  function fileExt(name) {
    var matched = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return matched ? matched[1] : '';
  }

  function isAllowedImage(file) {
    var ext = fileExt(file && file.name);
    return /image\/(jpeg|png|gif|webp)/i.test((file && file.type) || '') || /^(jpe?g|png|gif|webp)$/.test(ext);
  }

  function isAllowedVideo(file) {
    var ext = fileExt(file && file.name);
    return /video\/(mp4|quicktime|x-m4v)/i.test((file && file.type) || '') || /^(mp4|mov|m4v)$/.test(ext);
  }

  function revokeMedia(item) {
    if (item && item.url && String(item.url).indexOf('blob:') === 0) {
      try { URL.revokeObjectURL(item.url); } catch (err) { /* ignore */ }
    }
  }

  function clearAdjustMedia() {
    adjustImages.forEach(revokeMedia);
    revokeMedia(adjustVideo);
    adjustImages = [];
    adjustVideo = null;
  }

  function adjustMediaSnapshot() {
    var list = adjustImages.slice();
    if (adjustVideo) list.push(adjustVideo);
    return list;
  }

  function adjustMediaHtml() {
    var html = adjustImages.map(function (img, index) {
      return (
        '<div class="store-adjust-upload__item" title="点击放大查看">' +
          '<img src="' + esc(img.url) + '" alt="' + esc(img.name || '图片') + '" data-rc-zoom="1">' +
          '<button type="button" class="store-adjust-upload__remove" data-rc-rm-adjust="' + index + '" aria-label="删除图片">×</button>' +
        '</div>'
      );
    }).join('');
    if (adjustVideo) {
      html += (
        '<div class="store-adjust-upload__item is-video" title="点击播放">' +
          '<video src="' + esc(adjustVideo.url) + '" muted data-rc-zoom-video="1"></video>' +
          '<span class="store-adjust-upload__badge">视频</span>' +
          '<button type="button" class="store-adjust-upload__remove" data-rc-rm-adjust-video="1" aria-label="删除视频">×</button>' +
        '</div>'
      );
    }
    html += '<button type="button" class="store-adjust-upload__add" id="rcAdjustAdd"><span>+</span><em>上传</em></button>';
    return html;
  }

  function renderAdjustMedia() {
    var list = $('rcAdjustList');
    var count = $('rcAdjustCount');
    if (list) list.innerHTML = adjustMediaHtml();
    if (count) count.textContent = '图片 ' + adjustImages.length + '/9 · 视频 ' + (adjustVideo ? 1 : 0) + '/1';
  }

  function radioHtml(name, value, label, checked) {
    return (
      '<label class="store-adjust__radio">' +
        '<input type="radio" name="' + esc(name) + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + '>' +
        esc(label) +
      '</label>'
    );
  }

  function adjustFormHtml(item) {
    var profile = api && api.adjustProfile ? api.adjustProfile(item) : null;
    if (!profile) return '';
    var dirs = (profile.directions || []).map(function (dir, index) {
      return radioHtml('rc-adjust-dir', dir, dir, index === 0);
    }).join('');
    var dir = (profile.directions || [])[0] || '增加';
    var reasons = ((profile.reasons || {})[dir] || []).map(function (reason, index) {
      return radioHtml('rc-adjust-reason', reason, reason, index === 0);
    }).join('');
    var capText = '本次扣款 ¥' + Number(profile.line || 0).toFixed(2) + '，调账金额不能大于这笔扣款';
    if (profile.commission) capText += '；佣金调账还不能超过 ¥100';
    return (
      '<div id="rcAdjust" class="mdm-rc-adjust" hidden>' +
        '<p class="mdm-rc-method-hint">在当前页按钱包调账打款。增加由平台基本户划入门店账户。</p>' +
        '<div class="mdm-rc-adjust__row"><div class="mdm-rc-adjust__label"><span class="store-adjust__required">*</span>账户</div>' +
          '<div class="store-adjust__radios">' + radioHtml('rc-adjust-acct', profile.account, profile.account, true) + '</div></div>' +
        '<div class="mdm-rc-adjust__row"><div class="mdm-rc-adjust__label"><span class="store-adjust__required">*</span>调账方向</div>' +
          '<div class="store-adjust__radios">' + dirs + '</div></div>' +
        '<div class="mdm-rc-adjust__row"><div class="mdm-rc-adjust__label"><span class="store-adjust__required">*</span>调账原因</div>' +
          '<div class="store-adjust__radios">' + reasons + '</div></div>' +
        '<div class="mdm-rc-adjust__row"><div class="mdm-rc-adjust__label"><span class="store-adjust__required">*</span>调账金额</div>' +
          '<div class="mdm-rc-adjust__field">' +
            '<div class="store-adjust__amount"><span class="store-adjust__amount-prefix">¥</span>' +
              '<input class="erp-input" id="rcAdjustAmt" type="number" min="0.01" step="0.01" max="' + esc(String(profile.cap)) + '" placeholder="请输入调账金额">' +
            '</div>' +
            '<p class="mdm-rc-upload__tip" id="rcAdjustCap">' + esc(capText) + '</p>' +
          '</div></div>' +
        '<div class="mdm-rc-adjust__row"><div class="mdm-rc-adjust__label">图片/视频</div>' +
          '<div class="store-adjust-upload__list" id="rcAdjustList">' + adjustMediaHtml() + '</div></div>' +
        '<div class="store-adjust-upload__count" id="rcAdjustCount">图片 ' + adjustImages.length + '/9 · 视频 ' + (adjustVideo ? 1 : 0) + '/1</div>' +
        '<div class="store-adjust-upload__tip">图片支持 jpg、png、gif、webp，单张不超过 2MB；视频支持 mp4、mov，不超过 20MB</div>' +
        '<input id="rcAdjustFile" class="store-adjust-upload__file" type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,.jpg,.jpeg,.png,.gif,.webp,.mp4,.mov" multiple hidden>' +
      '</div>'
    );
  }

  function checkedValue(name) {
    var node = document.querySelector('input[name="' + name + '"]:checked');
    return node ? node.value : '';
  }

  function reviewForm(item, withSubmit, lead) {
    var options = (api && api.methodsFor ? api.methodsFor(item) : []).map(function (row) {
      return '<option value="' + esc(row.id) + '">' + esc(row.label) + '</option>';
    }).join('');
    return (
      '<div class="mdm-rc-review">' +
        (lead ? '<p class="mdm-rc-method-hint">' + esc(lead) + '</p>' : '') +
        '<label>处理方式</label>' +
        '<select class="mdm-rc-method" id="rcMethod">' + options + '</select>' +
        '<p class="mdm-rc-method-hint" id="rcMethodHint"></p>' +
        adjustFormHtml(item) +
        '<div id="rcAmountWrap" hidden>' +
          '<label>补差金额</label>' +
          '<input class="mdm-rc-method" id="rcAmount" inputmode="decimal" placeholder="补进可提现的金额">' +
        '</div>' +
        '<label>处理说明</label>' +
        '<textarea class="mdm-rc-result" id="rcResult" maxlength="300" placeholder="填写给门店看的处理结果，可附图"></textarea>' +
        '<div class="mdm-rc-shots" id="rcReviewShots">' + reviewPhotoHtml() + '</div>' +
        (reviewImages.length < 3
          ? '<label class="mdm-rc-upload mdm-rc-upload--note">添加图片<input type="file" id="rcReviewFile" accept="image/*" hidden></label>' +
            '<p class="mdm-rc-upload__tip mdm-rc-upload__tip--note">说明必填，图片最多 3 张</p>'
          : '') +
        '<p class="mdm-rc-err" id="rcResultErr" hidden>请填写处理说明</p>' +
        (withSubmit ? '<div class="mdm-rc-form-actions"><button type="button" class="btn btn-primary" id="rcSubmit">' + (formMode === 'change' ? '提交变更' : '提交处理') + '</button></div>' : '') +
      '</div>'
    );
  }

  function handledNote(item) {
    var handle = item.handle || {};
    var lines = [];
    if (handle.methodLabel) lines.push('处理方式：' + handle.methodLabel);
    if (item.result) lines.push('处理说明：' + item.result);
    if (item.status === 'negotiate') lines.push('已请门店回复，还没结案。门店回复后，再回到这里处理。');
    else if (item.status === 'await_store') {
      if (handle.credit === 'note') {
        lines.push('仅图文说明，线上资金未变动。');
        if (item.kind !== 'penalty') lines.push('确认关闭后冻结仍保留。');
      } else if (handle.credit === 'adjust') {
        lines.push('已按钱包调账打款 ¥' + Number(handle.amount || 0).toFixed(2) +
          (handle.reason ? '（' + handle.account + ' · ' + handle.direction + ' · ' + handle.reason + '）' : '') +
          '。等门店确认关闭后结案。');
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

  function canHandle(item) {
    return !!item && (item.status === 'pending' || item.status === 'negotiate');
  }

  function canFollow(item) {
    return !!item && item.status === 'await_store';
  }

  function followUpForm(withSubmit) {
    return (
      '<div class="mdm-rc-review">' +
        '<p class="mdm-rc-method-hint">结果已给出。这里补充跟进说明，不再打款，也不改处理方式。</p>' +
        '<label>跟进说明</label>' +
        '<textarea class="mdm-rc-result" id="rcResult" maxlength="300" placeholder="补充给门店看的跟进说明，可附图"></textarea>' +
        '<div class="mdm-rc-shots" id="rcReviewShots">' + reviewPhotoHtml() + '</div>' +
        (reviewImages.length < 3
          ? '<label class="mdm-rc-upload mdm-rc-upload--note">添加图片<input type="file" id="rcReviewFile" accept="image/*" hidden></label>' +
            '<p class="mdm-rc-upload__tip mdm-rc-upload__tip--note">说明必填，图片最多 3 张</p>'
          : '') +
        '<p class="mdm-rc-err" id="rcResultErr" hidden>请填写跟进说明</p>' +
        (withSubmit ? '<div class="mdm-rc-form-actions"><button type="button" class="btn btn-primary" id="rcSubmit">提交跟进</button></div>' : '') +
      '</div>'
    );
  }

  var CHANGE_LEAD = '门店确认前可以变更处理方式。提交后原操作保留，再记一条变更，门店两边都能看到。';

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
    var adjust = $('rcAdjust');
    if (hint) {
      var item = api && api.getCase(currentId);
      var profile = api && api.adjustProfile ? api.adjustProfile(item) : null;
      if (method && method.id === 'compensate' && profile && !profile.commission) {
        hint.textContent = '扣款不成立。在当前页按钱包调账打款，金额不能大于本次扣款。门店确认关闭后结案。';
      } else {
        hint.textContent = method ? method.hint : '';
      }
    }
    if (wrap) wrap.hidden = !method || method.credit !== 'input';
    if (adjust) adjust.hidden = !method || method.id !== 'compensate';
    if (!billMode) setWide(!!(method && method.id === 'compensate'));
  }

  function openCase(id, mode) {
    var item = api && api.getCase(id);
    if (!item) return;
    currentId = id;
    formMode = canFollow(item) ? (mode || '') : '';
    reviewImages = [];
    clearAdjustMedia();
    billMode = false;
    setWide(false);
    var box = $('rcDrawerBody');
    var foot = $('rcDrawerFoot');
    var title = $('rcDrawerTitle');
    if (title) {
      title.textContent = canHandle(item)
        ? '处理异议'
        : (formMode === 'change' ? '变更处理方式' : (formMode === 'follow' ? '跟进异议' : '异议详情'));
    }
    if (box) {
      var form = canHandle(item)
        ? reviewForm(item)
        : (formMode === 'change' ? reviewForm(item, false, CHANGE_LEAD) : (formMode === 'follow' ? followUpForm(false) : ''));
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
        handledNote(item) +
        form;
    }
    if (foot) {
      if (canHandle(item)) {
        foot.innerHTML = '<button type="button" class="btn btn-primary" id="rcSubmit">提交处理</button>';
      } else if (formMode === 'change') {
        foot.innerHTML = '<button type="button" class="btn btn-primary" id="rcSubmit">提交变更</button>';
      } else if (formMode === 'follow') {
        foot.innerHTML = '<button type="button" class="btn btn-primary" id="rcSubmit">提交跟进</button>';
      } else if (canFollow(item)) {
        foot.innerHTML =
          '<button type="button" class="btn btn-primary" data-rc-mode-set="change">变更处理方式</button>' +
          '<button type="button" class="btn btn-secondary" data-rc-mode-set="follow">跟进</button>' +
          '<button type="button" class="btn btn-secondary" data-rc-close>关闭</button>';
      } else {
        foot.innerHTML = '<button type="button" class="btn btn-secondary" data-rc-close>关闭</button>';
      }
    }
    var drawer = $('rcDrawer');
    if (drawer) drawer.hidden = false;
    if (canHandle(item) || formMode === 'change') syncMethodUi();
  }

  function closeDrawer() {
    var drawer = $('rcDrawer');
    if (drawer) drawer.hidden = true;
    currentId = '';
    formMode = '';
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
    var text = api && api.statementStatus ? api.statementStatus(tag) : (tag === '已结款' ? '已结款' : '待结款');
    return '<em class="mdm-rc-st ' + (text === '已结款' ? 'is-ok' : 'is-due') + '">' + esc(text) + '</em>';
  }

  function rowMoneyCells(row) {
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
      var cells = rowMoneyCells(row);
      return (
        '<tr>' +
          '<td>' + esc(lineLabel(row)) + '</td>' +
          '<td>' + tagBadge(row.tag) + '</td>' +
          '<td>' + row.count + '</td>' +
          '<td>' + cells.income + '</td>' +
          '<td>' + cells.deduct + '</td>' +
          '<td>' + cells.confirm + '</td>' +
          '<td><a href="#" data-rc-bill-subject="' + esc(row.key) + '">明细</a></td>' +
        '</tr>'
      );
    }).join('');
    return (
      '<article class="mdm-rc-paper">' +
        '<h2>对账单</h2>' +
        '<div class="mdm-rc-paper__meta">' +
          '<p><span>对账单号</span><b>' + esc(bill.billNo) + '</b></p>' +
          '<p><span>门店编码</span><b>' + esc(bill.merchantNo || 'LF-QT-26080001') + '</b></p>' +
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
      '</article>'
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
    return (
      '<article class="mdm-rc-detail">' +
        '<div class="mdm-rc-detail__top"><b>' + esc(line.title) + '</b>' + signedHtml(line.kind, line.amount) + '</div>' +
        body +
      '</article>'
    );
  }

  function showFormErr(message) {
    var err = $('rcResultErr');
    if (!err) return;
    err.hidden = false;
    err.textContent = message;
  }

  function submitFollow() {
    var field = $('rcResult');
    var text = field ? String(field.value || '').trim() : '';
    if (!text) {
      showFormErr('请填写跟进说明');
      if (field) field.focus();
      return;
    }
    var res = api.followUpCase(currentId, { text: text, images: reviewImages });
    if (!res || !res.ok) {
      window.alert((res && res.message) || '跟进失败');
      return;
    }
    reviewImages = [];
    formMode = '';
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

  function submitReview() {
    var openItem = api && api.getCase(currentId);
    if (formMode === 'follow') {
      submitFollow();
      return;
    }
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
    var item = api && api.getCase(currentId);
    var profile = api && api.adjustProfile ? api.adjustProfile(item) : null;
    var direction = '';
    var reason = '';
    var media = [];
    if (method.id === 'compensate') {
      direction = checkedValue('rc-adjust-dir');
      reason = checkedValue('rc-adjust-reason');
      amount = $('rcAdjustAmt') ? $('rcAdjustAmt').value : '';
      var paid = Math.round(Number(amount) * 100) / 100;
      var lineCap = profile ? Number(profile.line) : Math.abs(Number(item && item.amount) || 0);
      if (!(paid > 0)) {
        showFormErr('请填写调账金额');
        if ($('rcAdjustAmt')) $('rcAdjustAmt').focus();
        return;
      }
      if (paid > lineCap + 0.001) {
        showFormErr('调账金额不能大于本次扣款金额');
        if ($('rcAdjustAmt')) $('rcAdjustAmt').focus();
        return;
      }
      if (profile && profile.commission && paid > 100.001) {
        showFormErr('佣金调账金额不能超过 100');
        if ($('rcAdjustAmt')) $('rcAdjustAmt').focus();
        return;
      }
      if (profile && profile.directions.indexOf(direction) < 0) {
        showFormErr('调账方向与项目不符');
        return;
      }
      var reasons = profile && profile.reasons[direction] ? profile.reasons[direction] : [];
      if (reasons.indexOf(reason) < 0) {
        showFormErr('调账原因与项目不符');
        return;
      }
      media = adjustMediaSnapshot();
      amount = paid;
    }
    if (!text) {
      showFormErr('请填写处理说明');
      if (field) field.focus();
      return;
    }
    var payload = {
      method: method.id,
      amount: amount,
      direction: direction,
      reason: reason,
      result: text,
      images: reviewImages,
      media: media
    };
    var res = formMode === 'change' ? api.changeCase(currentId, payload) : api.reviewCase(currentId, payload);
    if (!res || !res.ok) {
      window.alert((res && res.message) || '处理失败');
      return;
    }
    reviewImages = [];
    clearAdjustMedia();
    formMode = '';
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
        formMode = billHandle.getAttribute('data-rc-mode') || '';
        reviewImages = [];
        clearAdjustMedia();
        billMode = true;
        showBill();
        return;
      }
      var modeSet = e.target.closest('[data-rc-mode-set]');
      if (modeSet) {
        e.preventDefault();
        formMode = modeSet.getAttribute('data-rc-mode-set') || '';
        if (billMode && openBillId) showBill();
        else openCase(currentId, formMode);
        return;
      }
      var openBtn = e.target.closest('[data-rc-open]');
      if (openBtn) {
        e.preventDefault();
        openCase(openBtn.getAttribute('data-rc-open'), openBtn.getAttribute('data-rc-mode') || '');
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
        var upload = document.querySelector('.mdm-rc-upload--note');
        var tip = document.querySelector('.mdm-rc-upload__tip--note');
        if (upload) upload.hidden = reviewImages.length >= 3;
        if (tip) tip.hidden = reviewImages.length >= 3;
        return;
      }
      var rmAdjust = e.target.closest('[data-rc-rm-adjust]');
      if (rmAdjust) {
        var removed = adjustImages.splice(Number(rmAdjust.getAttribute('data-rc-rm-adjust')), 1)[0];
        revokeMedia(removed);
        renderAdjustMedia();
        return;
      }
      if (e.target.closest('[data-rc-rm-adjust-video]')) {
        revokeMedia(adjustVideo);
        adjustVideo = null;
        renderAdjustMedia();
        return;
      }
      if (e.target.closest('#rcAdjustAdd')) {
        var picker = $('rcAdjustFile');
        if (picker) picker.click();
        return;
      }
      var zoomVideo = e.target.closest('[data-rc-zoom-video]');
      if (zoomVideo && zoomVideo.getAttribute('src')) {
        openViewer(zoomVideo.getAttribute('src'), 'video');
        return;
      }
      var zoom = e.target.closest('[data-rc-zoom]');
      if (zoom && zoom.getAttribute('src')) openViewer(zoom.getAttribute('src'), 'image');
      if (e.target.id === 'rcViewer' || e.target.id === 'rcViewerClose') closeViewer();
    });
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'rcMethod') {
        syncMethodUi();
        var errBox = $('rcResultErr');
        if (errBox) errBox.hidden = true;
        return;
      }
      if (e.target && e.target.id === 'rcAdjustFile') {
        Array.prototype.forEach.call(e.target.files || [], function (file) {
          if (isAllowedImage(file)) {
            if (adjustImages.length >= 9) {
              showFormErr('图片最多 9 张');
              return;
            }
            if (file.size > IMAGE_MAX) {
              showFormErr('单张图片不能超过 2MB');
              return;
            }
            adjustImages.push({
              kind: 'image',
              name: file.name,
              size: file.size,
              url: URL.createObjectURL(file)
            });
            return;
          }
          if (isAllowedVideo(file)) {
            if (adjustVideo) {
              showFormErr('视频只能上传 1 个');
              return;
            }
            if (file.size > VIDEO_MAX) {
              showFormErr('视频不能超过 20MB');
              return;
            }
            adjustVideo = {
              kind: 'video',
              name: file.name,
              size: file.size,
              url: URL.createObjectURL(file)
            };
            return;
          }
          showFormErr('仅支持 jpg/png/gif/webp 图片或 mp4/mov 视频');
        });
        e.target.value = '';
        renderAdjustMedia();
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
          var upload = document.querySelector('.mdm-rc-upload--note');
          var tip = document.querySelector('.mdm-rc-upload__tip--note');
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
