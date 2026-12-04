/**
 * BD 门店模块单页：对齐 bd-guanli-main /leads 及子路由交互
 * 数据：../js/mdm-bd-store-audits.json
 */
(function () {
  var CURRENT_BD = '李泽峰';
  var AUDIT_ROLE = 'bd';

  try {
    sessionStorage.setItem('mdmBdCurrentBd', CURRENT_BD);
    sessionStorage.setItem('mdmBdAccountRole', AUDIT_ROLE === 'super' ? 'super' : 'bd');
  } catch (e) {}

  var BIZ_STATUS_OPTIONS = ['全部', '停用', '启用'];
  var AUDIT_STATUS_OPTIONS = ['全部', '待提交', '待审核', '待总监审核', '审核成功'];
  var stores = [];
  var statusFilter = '全部';
  var bizStatusFilter = '全部';
  var searchQuery = '';
  var route = { name: 'list', id: null, sub: null };

  function isStorePaused(store) {
    if (!store) return false;
    var api = window.MdmArchiveEnableDisable;
    var keys = [store.merchantUid, store.storeCode, store.id, store.name].filter(function (x) {
      return x != null && String(x).trim() !== '';
    });
    if (api && typeof api.isStoreDisabledByMeta === 'function') {
      for (var i = 0; i < keys.length; i++) {
        if (
          api.isStoreDisabledByMeta({
            id: String(keys[i]),
            storeId: String(keys[i]),
            name: store.name
          })
        ) {
          return true;
        }
      }
    }
    try {
      var map = JSON.parse(localStorage.getItem('lferp_store_disabled_v1') || '{}') || {};
      for (var j = 0; j < keys.length; j++) {
        var k = String(keys[j]);
        if (map[k] && map[k].disabled) return true;
      }
      if (store.name && map[store.name] && map[store.name].disabled) return true;
    } catch (e) {
      /* ignore */
    }
    return false;
  }

  function qs(sel) {
    return document.querySelector(sel);
  }

  function getPhaseDisplay(phase) {
    switch (phase) {
      case 'draft':
        return '待提交';
      case 'approved':
        return '审核成功';
      case 'rejected':
        return '审核失败';
      case 'awaiting_leader':
        return '待总监审核';
      default:
        return '待审核';
    }
  }

  function accountDisplayStatus(store) {
    if (store.phase === 'awaiting_leader' && AUDIT_ROLE === 'leader') return '待审核';
    return getPhaseDisplay(store.phase);
  }

  function onboardingDisplay(store) {
    if (store.phase === 'awaiting_bd') return '待进件';
    return store.onboardingStatus || '—';
  }

  function onboardingDisplayBySummary(store, summary) {
    if (store.phase === 'awaiting_bd') return '待进件';
    var s = summary || {};
    if (s.auditStatus === '审核成功') return '进件成功';
    if (s.auditStatus === '审核失败') return '进件失败';
    if (s.status === 'submitted') return '进件中';
    if (s.status === 'draft') return '待进件';
    return store.onboardingStatus || '—';
  }

  function buildStoreOnboardingPayload(store, summary) {
    var s = summary || resolveStoreOnboardingSummary(store);
    var onbShortName =
      (s.fields && s.fields.short_name) || store.shortName || store.name || '';
    var fields = Object.assign({}, s.fields || {});
    if (!fields.bind_type) fields.bind_type = '门店';
    if (!fields.bind_store_id && store.id != null) fields.bind_store_id = String(store.id);
    return {
      name: store.name || '',
      shortName: onbShortName || '',
      merchantNo: store.merchantUid || '',
      phone: store.contactPhone || '',
      address: store.detailAddress || store.address || '',
      storeId: store.id,
      storeSubject: store.storeSubject || '',
      onboardingStatus: s.status || '',
      onboardingAuditStatus: s.auditStatus || '',
      onboardingNextAuditNode: s.nextAuditNode || '',
      onboardingSubmittedAt: s.submittedAt || '',
      onboardingFields: fields,
    };
  }

  function navigateMerchantOnboarding(payload, isNew) {
    var encoded = encodeURIComponent(JSON.stringify(payload || {}));
    var hash = (isNew ? 'onboarding-by-payload/' : 'detail-by-payload/') + encoded;
    location.href = (window.bdPage || function (x) {
      return x;
    })('mdm_bd_merchants.html#' + hash);
  }

  function canSee(store) {
    if (AUDIT_ROLE === 'leader' && store.phase === 'awaiting_bd') return false;
    return true;
  }

  function canAudit(store) {
    if (store.phase === 'awaiting_bd')
      return AUDIT_ROLE === 'bd' && (!CURRENT_BD || store.boundBd === CURRENT_BD);
    if (store.phase === 'awaiting_leader') return AUDIT_ROLE === 'leader';
    return false;
  }

  function canShare(store) {
    if (AUDIT_ROLE !== 'bd') return false;
    if (store.phase !== 'draft' && store.phase !== 'awaiting_bd') return false;
    return !CURRENT_BD || store.boundBd === CURRENT_BD;
  }

  function dash(v) {
    var t = (v || '').toString().trim();
    return !t || t === '—' ? '—' : t;
  }

  function fmtTs() {
    var now = new Date();
    var p = function (n) {
      return String(n).padStart(2, '0');
    };
    return now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate()) + ' ' + p(now.getHours()) + ':' + p(now.getMinutes());
  }

  function formatTsFromAny(v) {
    if (!v) return '—';
    var d = new Date(v);
    if (isNaN(d.getTime())) return archiveText(v);
    var p = function (n) {
      return String(n).padStart(2, '0');
    };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function onboardingStatusText(st) {
    if (st === 'submitted') return '已提交';
    if (st === 'draft') return '未提交';
    return st || '未发起';
  }

  function onboardingCardInfoText(card) {
    var c = card || {};
    var parts = [];
    if (c.account_name) parts.push(c.account_name);
    if (c.card_no) parts.push(c.card_no);
    if (c.bank_name) parts.push(c.bank_name);
    if (c.bank_branch) parts.push(c.bank_branch);
    return parts.length ? parts.join(' / ') : '—';
  }

  function onboardingUploadText(v) {
    return v ? '已上传' : '—';
  }

  function resolveStoreOnboardingSummary(store) {
    var fallback = {
      short_name: store.shortName || store.name || '',
      receipt_name: store.shortName || store.name || '',
      detail_addr: store.detailAddress || store.address || '',
      legal_mobile_no: '',
      contact_mobile_no: store.contactPhone || '',
      contact_email: '',
      card_info: { account_name: '', card_no: '', bank_name: '', bank_branch: '' },
      license_pic: false,
      legal_cert_front_pic: false,
      legal_cert_back_pic: false,
      store_header_pic: !!store.frontPhotoUploaded,
      store_indoor_pic: false,
      store_cashier_desk_pic: false,
    };
    var summary = {
      status: store.onboardingStatus || '',
      auditStatus: '',
      nextAuditNode: '',
      submittedAt: store.onboardingSubmittedAt || '',
      updatedAt: store.onboardingUpdatedAt || '',
      fields: fallback,
    };
    var keys = [
      'bdapp::merchant::' + String(store.merchantUid || ''),
      'bdapp::merchant::' + String(store.id || ''),
      'archive::store::' + String(store.merchantUid || ''),
      'archive::store::' + String(store.id || ''),
      'subject::store::' + String(store.storeSubject || ''),
    ];

    function applySummary(got) {
      if (!got || !got.status) return false;
      summary.status = got.status;
      summary.auditStatus = got.auditStatus || summary.auditStatus || '';
      summary.nextAuditNode = got.nextAuditNode || summary.nextAuditNode || '';
      summary.submittedAt = got.submittedAt;
      summary.updatedAt = got.updatedAt;
      summary.fields = Object.assign({}, fallback, got.fields || {});
      summary.fields.card_info = Object.assign(
        {},
        fallback.card_info,
        ((got.fields || {}).card_info || {})
      );
      return true;
    }

    if (
      window.MdmUnifiedOnboardingUi &&
      typeof window.MdmUnifiedOnboardingUi.getSummary === 'function'
    ) {
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!k || k.endsWith('::')) continue;
        if (applySummary(window.MdmUnifiedOnboardingUi.getSummary(k, fallback))) {
          return summary;
        }
      }
    }

    // 兜底：页面未加载 unified-onboarding-ui.js 时，直接读本地进件记录。
    try {
      var raw = localStorage.getItem('mdm_unified_onboarding_records_v1');
      var all = raw ? JSON.parse(raw) : {};
      // 先按 key 精确命中
      for (var j = 0; j < keys.length; j++) {
        var exact = all[keys[j]];
        if (applySummary(exact)) return summary;
      }
      // 再按 short_name / merchantShortName 做匹配，取最近提交记录
      var wantedA = String(store.shortName || '').trim();
      var wantedB = String(store.name || '').trim();
      var picked = null;
      Object.keys(all || {}).forEach(function (rk) {
        var one = all[rk];
        if (!one || one.status !== 'submitted') return;
        var s1 = String(((one.fields || {}).short_name || '')).trim();
        var s2 = String(one.merchantShortName || '').trim();
        var ok = (wantedA && (s1 === wantedA || s2 === wantedA)) || (wantedB && (s1 === wantedB || s2 === wantedB));
        if (!ok) return;
        if (!picked || Number(one.submittedAt || 0) > Number(picked.submittedAt || 0)) picked = one;
      });
      if (applySummary(picked)) return summary;
    } catch (e) {}

    return summary;
  }

  function getStore(id) {
    return stores.find(function (s) {
      return String(s.id) === String(id);
    });
  }

  function badgeClass(status) {
    if (status === '审核成功') return 'background:rgba(16,185,129,.15);color:#047857';
    if (status === '审核失败') return 'background:rgba(220,38,38,.12);color:#dc2626';
    if (status === '待总监审核' || status === '审核中') return 'background:rgba(245,158,11,.15);color:#b45309';
    if (status === '待提交') return 'background:rgba(14,165,233,.12);color:#0369a1';
    return 'background:rgba(100,116,139,.12);color:#334155';
  }

  function chipsHTML(store) {
    var out = [];
    if (store.partnerDivision) {
      var partnerLabel = normalizePartnerDivision(store.partnerDivision);
      out.push(
        '<span class="bd-chip-partner">' +
          escapeHtml(partnerLabel) +
          '</span>'
      );
    }
    if (store.storeType && store.storeType !== '—') {
      out.push('<span class="bd-chip-storetype">' + escapeHtml(store.storeType) + '</span>');
    }
    return out.length
      ? out.join('')
      : '<span style="font-size:10px;color:var(--bd-muted)">暂无类型信息</span>';
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  function detailRow(label, val) {
    return (
      '<div style="display:flex;gap:10px;padding:12px 0;border-bottom:1px solid rgba(229,231,235,.6)">' +
      '<span style="width:6.8rem;flex-shrink:0;font-size:12px;color:var(--bd-muted);padding-top:2px">' +
      escapeHtml(label) +
      '</span>' +
      '<div style="flex:1;text-align:right;font-size:13px;font-weight:600;line-height:1.4;word-break:break-word">' +
      escapeHtml(val == null || val === '' ? '—' : val) +
      '</div></div>'
    );
  }

  function renderAuditRecordCard(fields) {
    return (
      '<div class="bd-archive-card" style="margin-bottom:12px">' +
      '<div style="padding:0 14px 6px">' +
      detailRow('审核环节', fields.node) +
      detailRow('审核人', fields.reviewer) +
      detailRow('审核时间', fields.time) +
      detailRow('审核结果', fields.result) +
      detailRow('原因', fields.reason) +
      '</div></div>'
    );
  }

  function visibleList() {
    return stores.filter(canSee);
  }

  function matchesSearch(store) {
    var q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    var blob = [store.name, store.boundBd, store.storeSubject, store.address, store.regionCascade, store.detailAddress]
      .map(function (x) {
        return (x || '').toString().toLowerCase();
      })
      .join('\n');
    return blob.indexOf(q) >= 0;
  }

  function agreementStatusLabel(store) {
    var st = store.companyAgreementStatus || '';
    if (!isStorePaused(store)) return st;
    if (st === '待签署') return '已撤销';
    if (st === '已签署') return '作废中';
    return st;
  }

  function filteredStores() {
    var list = visibleList().filter(function (s) {
      if (statusFilter !== '全部' && accountDisplayStatus(s) !== statusFilter) return false;
      if (bizStatusFilter === '停用' && !isStorePaused(s)) return false;
      if (bizStatusFilter === '启用' && isStorePaused(s)) return false;
      return true;
    });
    list = list.filter(matchesSearch);
    list.sort(function (a, b) {
      var pa = isStorePaused(a) ? 1 : 0;
      var pb = isStorePaused(b) ? 1 : 0;
      if (pa !== pb) return pa - pb; /* 停用门店沉底 */
      function rank(s) {
        var d = accountDisplayStatus(s);
        if (d === '待提交') return 0;
        if (d === '待审核') return 1;
        if (d === '待总监审核') return 2;
        return 3;
      }
      var ra = rank(a);
      var rb = rank(b);
      if (ra !== rb) return ra - rb;
      return (b.submittedAt || '').localeCompare(a.submittedAt || '');
    });
    return { list: list };
  }

  function filterSelectHtml(id, label, options, value) {
    return (
      '<label class="bd-list-filter">' +
      '<span class="bd-list-filter__label">' +
      escapeHtml(label) +
      '</span>' +
      '<select id="' +
      id +
      '" aria-label="' +
      escapeHtml(label) +
      '">' +
      options
        .map(function (opt) {
          return (
            '<option value="' +
            escapeHtml(opt) +
            '"' +
            (opt === value ? ' selected' : '') +
            '>' +
            escapeHtml(opt) +
            '</option>'
          );
        })
        .join('') +
      '</select></label>'
    );
  }

  function renderList() {
    var fr = filteredStores();

    var cards = fr.list
      .map(function (store) {
        var d = accountDisplayStatus(store);
        var onbSummary = resolveStoreOnboardingSummary(store);
        var showAudit = canAudit(store);
        var paused = isStorePaused(store);
        var whClass = store.warehouseNeedsAttention ? ' style="color:var(--bd-destructive);font-weight:700"' : '';
        return (
          '<article class="bd-store-card' +
          (paused ? ' is-paused' : '') +
          '" data-id="' +
          store.id +
          '">' +
          '<div class="bd-store-head">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">' +
          '<div style="min-width:0"><h3 style="margin:0;font-size:16px;font-weight:800">' +
          escapeHtml((store.name || '').trim() || '未命名门店') +
          (paused ? ' <span class="bd-chip-paused">停用</span>' : '') +
          '</h3>' +
          '<p style="margin:6px 0 0;font-size:10px;color:var(--bd-muted);font-variant-numeric:tabular-nums">门店编号 ' +
          escapeHtml(store.merchantUid || '') +
          '</p>' +
          (store.phase === 'approved' && ensureStoreCode(store)
            ? '<p style="margin:4px 0 0;font-size:10px;color:var(--bd-muted);font-variant-numeric:tabular-nums">门店编码 ' +
              escapeHtml(store.storeCode) +
              '</p>'
            : '') +
          '</div>' +
          '<span class="bd-store-badge" style="' +
          badgeClass(d) +
          '">' +
          escapeHtml(d) +
          '</span></div>' +
          '<div class="bd-chip-row">' +
          chipsHTML(store) +
          '</div></div>' +
          '<div class="bd-info-grid">' +
          (store.phase === 'approved'
            ? cell('营业状态', paused ? '停用' : '启用')
            : '') +
          cell('进件状态', onboardingDisplayBySummary(store, onbSummary)) +
          cell('门店联系人', dash(store.contact)) +
          cell('绑定 BD', dash(store.boundBd)) +
          cell('门店主体', dash(store.storeSubject)) +
          '<div class="bd-info-cell" style="grid-column:1/-1"><span class="l">配送仓库</span><div class="v"' +
          whClass +
          '>' +
          escapeHtml(dash(store.warehouse)) +
          '</div></div>' +
          '<div class="bd-info-cell" style="grid-column:1/-1"><span class="l">可提现手机</span><div class="v">' +
          (!store.withdrawPhone || !String(store.withdrawPhone).trim()
            ? '<span style="color:var(--bd-primary);font-weight:700">待添加</span>'
            : escapeHtml(store.withdrawPhone)) +
          '</div></div>' +
          '<div class="bd-info-cell" style="grid-column:1/-1"><span class="l">门店地址</span><div class="v" style="font-weight:400;opacity:.9;line-height:1.35">' +
          escapeHtml(dash(store.address)) +
          '</div></div>' +
          '</div>' +
          (showAudit
            ? '<div style="border-top:1px solid rgba(229,231,235,.6);background:rgba(37,99,235,.06);padding:10px" data-stop="1">' +
              '<button type="button" class="bd-btn bd-btn-primary" style="width:100%;box-shadow:none;border-radius:12px" data-audit="' +
              store.id +
              '">审核资料</button></div>'
            : '') +
          '</article>'
        );
      })
      .join('');

    if (!fr.list.length) {
      cards =
        '<div class="bd-empty"><p style="margin:0 0 8px;font-weight:700">暂无门店</p><p style="margin:0;font-size:12px;color:var(--bd-muted)">点击右下角添加门店或切换筛选</p></div>';
    }

    return (
      '<div class="bd-page-bar"><button type="button" class="bd-back" data-back-wb>‹</button><h1>门店管理</h1></div>' +
      '<div class="bd-search-wrap"><input type="search" placeholder="搜索门店名称、BD名称" id="bdLeadSearch" value="' +
      escapeHtml(searchQuery) +
      '"/></div>' +
      '<div class="bd-list-filters" id="bdListFilters">' +
      filterSelectHtml('bdBizStatusFilter', '营业状态', BIZ_STATUS_OPTIONS, bizStatusFilter) +
      filterSelectHtml('bdAuditStatusFilter', '审核状态', AUDIT_STATUS_OPTIONS, statusFilter) +
      '</div>' +
      '<div class="bd-store-card-list">' +
      cards +
      '</div>' +
      '<div class="bd-fab-row">' +
      '<button type="button" class="bd-btn bd-btn-outline" id="bdBtnQr"><span>▦</span> 门店入驻码</button>' +
      '<button type="button" class="bd-btn bd-btn-primary" id="bdBtnAdd"><span>+</span> 添加门店</button>' +
      '</div>' +
      '<div style="height:28px"></div>'
    );
  }

  function cell(label, val) {
    return (
      '<div class="bd-info-cell"><span class="l">' +
      escapeHtml(label) +
      '</span><div class="v">' +
      escapeHtml(val) +
      '</div></div>'
    );
  }

  function agreementSectionHTML(store, always) {
    var show =
      always ||
      store.phase === 'awaiting_leader' ||
      store.companyAgreementStatus === '待签署' ||
      store.companyAgreementStatus === '已签署';
    if (!show) return '';
    var statusDisplay =
      store.phase === 'awaiting_leader' && !store.companyAgreementStatus
        ? '待终审完成后自动生成'
        : dash(agreementStatusLabel(store) || store.companyAgreementStatus);
    return (
      archiveCard(
        '📄',
        '门店与公司协议',
        '按门店合作类型生成该场景下的全部协议，签署与合同查阅',
        fieldBlock('协议名称', agreementTitle(store.partnerDivision)) +
          fieldBlock('协议状态', statusDisplay) +
          fieldBlock('协议编号', dash(store.companyAgreementNo)) +
          fieldBlock('生成时间', dash(store.companyAgreementGeneratedAt)) +
          fieldBlock('签署完成时间', dash(store.companyAgreementSignedAt)) +
          fieldBlock(
            '在线签署',
            store.companyAgreementSignUrl
              ? '<a href="' +
                escapeHtml(store.companyAgreementSignUrl) +
                '" target="_blank" rel="noopener" style="color:var(--bd-primary)">打开三方签署页（演示）</a>'
              : '—'
          ) +
          fieldBlock(
            '已签署合同',
            store.companyAgreementPdfUrl
              ? '<a href="' +
                escapeHtml(store.companyAgreementPdfUrl) +
                '" target="_blank" rel="noopener" style="color:var(--bd-primary)">查看 PDF（演示）</a>'
              : '—'
          )
      )
    );
  }

  function archiveCard(emoji, title, desc, fields) {
    return (
      '<div class="bd-archive-card"><div class="bd-archive-head">' +
      '<div style="width:40px;height:40px;border-radius:12px;background:var(--bd-primary-soft);display:flex;align-items:center;justify-content:center;font-size:20px">' +
      emoji +
      '</div><div style="min-width:0">' +
      '<h2>' +
      escapeHtml(title) +
      '</h2>' +
      (desc ? '<p>' + escapeHtml(desc) + '</p>' : '') +
      '</div></div><div class="bd-archive-fields">' +
      fields +
      '</div></div>'
    );
  }

  function rbfArchiveCard(store) {
    var quota = archiveText(store.rbfQuota);
    var times = archiveText(store.rbfTimes);
    var fields = fieldBlock('是否申请RBF联营', archiveText(store.rbfApply), 'rbfApply', store);
    if (store.rbfApply === '是') {
      fields +=
        fieldBlock('RBF等级', archiveText(store.rbfLevel), 'rbfLevel', store) +
        fieldBlock('门店额度', quota === '—' ? '—' : quota + ' 元', 'rbfQuota', store) +
        fieldBlock('需求发布次数', times === '—' ? '—' : times + ' 次', 'rbfTimes', store) +
        fieldBlock('保证金是否缴纳', archiveText(store.rbfDeposit), 'rbfDeposit', store);
      if (store.rbfDeposit === '是') {
        fields += fieldBlock('缴纳凭证', archiveText(store.rbfVoucherName), 'rbfVoucherName', store);
      }
    }
    return archiveCard('R', 'RBF联营', '申请时填写的等级、额度和保证金', fields);
  }

  function mapPreview(store) {
    var ok = dash(store.regionCascade) !== '—' && dash(store.detailAddress) !== '—';
    if (!ok) {
      return '<div class="bd-map-preview" style="display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--bd-muted)">暂无地址信息，无法展示落点示意</div>';
    }
    return '<div class="bd-map-preview"><span class="bd-map-marker"></span></div>';
  }

  function archiveBody(store, appendAgreement) {
    var div = normalizePartnerDivision(store.partnerDivision);
    var policy =
      div === '加盟店' ||
      div === '联营店' ||
      div === '直营店' ||
      div === '合作店' ||
      div === '生鲜店';
    var fr = div === '加盟店' || div === '联营店' || div === '直营店' || div === '合作店' || div === '生鲜店';
    var parts = [];

    parts.push(
      archiveCard(
        '🏢',
        '基础信息',
        '名称与负责 BD',
        fieldBlock('门店主体', archiveText(store.storeSubject), 'storeSubject', store) +
          (store.phase === 'approved'
            ? fieldBlock('门店编码', '<span style="font-family:monospace;font-size:12px">' + archiveText(ensureStoreCode(store)) + '</span>')
            : '') +
          fieldBlock('门店名称', archiveText(store.name), 'name', store) +
          fieldBlock('门店简称', archiveText(store.shortName)) +
          fieldBlock('绑定 BD', archiveText(store.boundBd), 'boundBd', store) +
          fieldBlock('门店编号', '<span style="font-family:monospace;font-size:12px">' + archiveText(store.merchantUid) + '</span>') +
          fieldBlock('审核通过时间', archiveText(store.approvedAt))
      )
    );

    parts.push(rbfArchiveCard(store));

    if (window.MdmEntryMaterials && typeof window.MdmEntryMaterials.groupSummary === 'function') {
      var entryData = store.entryMaterials || window.MdmEntryMaterials.load('store', store.name);
      [
        ['📄', '营业执照', '证照照片、名称与有效期', 'license'],
        ['🪪', '法人身份证', '证件照片与身份信息', 'legal'],
        ['📞', '法人实名电话', '与证件实名一致的手机号', 'phone'],
        ['🏦', '结算信息', '开户许可证与收款账户', 'settle']
      ].forEach(function (group) {
        parts.push(
          archiveCard(
            group[0],
            group[1],
            group[2],
            window.MdmEntryMaterials.groupSummary(entryData, group[3], function (label, value) {
              return fieldBlock(label, archiveText(value));
            })
          )
        );
      });
    }

    var whStyle = store.warehouseNeedsAttention ? ' style="color:var(--bd-destructive);font-weight:700"' : '';
    parts.push(
      archiveCard(
        '📦',
        '配送与分类',
        '配送仓库默认随绑定 BD，可手动调整；门店合作类型与设备归类',
        fieldBlock('配送仓库', '<span' + whStyle + '>' + archiveText(store.warehouse) + '</span>', 'warehouse', store) +
          fieldBlock('门店合作类型', archiveText(div), 'partnerDivision', store) +
          (policy ? fieldBlock('门店类型', archiveText(store.storeType), 'storeType', store) : '') +
          fieldBlock('有无冷藏柜', archiveText(store.hasRefrigeratedCabinet)) +
          fieldBlock('有无冷冻柜', archiveText(store.hasFreezerCabinet)) +
          fieldBlock('冷藏柜照片', archiveText(store.refrigeratedPhotoUploaded ? '已上传' : '—')) +
          fieldBlock('冷冻柜照片', archiveText(store.freezerPhotoUploaded ? '已上传' : '—'))
      )
    );

    if (policy) {
      parts.push(
        archiveCard(
          '📍',
          '地址与定位',
          '城市区域、详细地址与地图落点示意',
          fieldBlock('归属于城市区域（省 / 市 / 区）', archiveText(store.regionCascade), 'regionCascade', store) +
            fieldBlock('详细地址', archiveText(store.detailAddress), 'detailAddress', store) +
            '<div class="bd-field"><span class="lab">地图落点示意</span><div class="val" style="margin-top:6px">' +
            mapPreview(store) +
            '</div></div>'
        )
      );

      parts.push(
        archiveCard(
          '🖼',
          '门头/场地照',
          '必传。用于便于放货和城管报备。',
          fieldBlock(
            '门头/场地照',
            '<img class="bd-storefront-photo" alt="门头示意" src="data:image/svg+xml,' +
              encodeURIComponent(
                '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="160"><rect fill="#e5e7eb" width="100%" height="100%"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#64748b" font-size="14">门头示意</text></svg>'
              ) +
              '"/>' +
              (store.frontPhotoUploaded
                ? '<span style="display:inline-block;margin-top:6px;font-size:10px;font-weight:700;color:var(--bd-success)">已上传</span>'
                : ''),
            'frontPhoto',
            store
          )
        )
      );

      parts.push(
        archiveCard(
          '👤',
          '老板 / 联系人',
          '手机号验证与姓名（档案不落验证码）',
          fieldBlock('老板 / 联系人姓名', archiveText(store.contactName), 'contactName', store) +
            fieldBlock('老板 / 负责人联系电话', archiveText(store.contactPhone), 'contactPhone', store)
        )
      );

      if (fr) {
        parts.push(
          archiveCard(
            '📋',
            '影像与门店信息',
            '门店面积、楼层与店前店内口述视频',
            fieldBlock('门店店前左右两分钟（口述介绍）视频', archiveText(store.videoStorefrontIntroUrl ? '（视频）' : store.videoStorefrontIntroDone ? '已提交' : '—')) +
              fieldBlock('门店店内一分钟视频（口述介绍）', archiveText(store.videoInteriorIntroUrl ? '（视频）' : store.videoInteriorIntroDone ? '已提交' : '—')) +
              fieldBlock(
                '门店面积（㎡）',
                archiveText(store.storeArea && store.storeArea !== '—' ? store.storeArea + ' ㎡' : '—'),
                'storeArea',
                store
              ) +
              fieldBlock('门店楼层', archiveText(store.storeFloors), 'storeFloors', store)
          )
        );
        parts.push(
          archiveCard(
            '📋',
            '门店经营与认知',
            '门店经营情况与认知说明',
            fieldBlock('门店方圆五百米的总户数（实际入住户数）', archiveText(store.householdsWithin500m)) +
              fieldBlock('门店日均客单量', archiveText(store.dailyOrderVolume)) +
              fieldBlock('店内工作人员总数', archiveText(store.staffCount)) +
              fieldBlock('实际经营者对直播业务的理解', archiveText(store.liveCommerceUnderstanding)) +
              fieldBlock('门店日常运营的服务理解与配合', archiveText(store.dailyOpsCooperationNote)) +
              fieldBlock('老板对私域直播投入产出的期望（文字描述）', archiveText(store.privateLiveRoiExpectation)) +
              fieldBlock('老板了解私域直播或社区团购的程度（文字描述）', archiveText(store.privateCommerceFamiliarity)) +
              fieldBlock('店老板对周边小区的描述：（主要是周边小区类型和居住人群的描述）', archiveText(store.surroundingCommunityNote)) +
              fieldBlock('店老板对是否拉到1000人有信心', archiveText(store.confidenceReach1000))
          )
        );
        parts.push(
          archiveCard(
            '📋',
            '特殊情况说明',
            '选填。如需提请审核同事留意选址或其他情况，可在此说明。',
            fieldBlock('说明内容', archiveText(store.specialCircumstancesNote)) + fieldBlock('配图', '—')
          )
        );
      }
    }

    var tail = appendAgreement ? agreementSectionHTML(store, false) : '';
    return '<div class="bd-archive-stack" style="padding:12px 12px 100px">' + parts.join('') + tail + '</div>';
  }

  function archiveText(v) {
    var t = (v || '').toString().trim();
    return !t || t === '—' ? '—' : t;
  }

  /** 与 mdm-bd-h5-store-register validate() / field(, true) 对齐；审核档案不展示验证码 */
  function isBdArchiveFieldRequired(fieldKey, store) {
    var div = normalizePartnerDivision((store && store.partnerDivision) || '');
    var policy =
      div === '加盟店' ||
      div === '联营店' ||
      div === '直营店' ||
      div === '合作店' ||
      div === '生鲜店';
    var fr = div === '加盟店' || div === '联营店' || div === '直营店' || div === '合作店' || div === '生鲜店';
    var common = {
      storeSubject: true,
      name: true,
      boundBd: true,
      warehouse: true,
      partnerDivision: true
    };
    if (common[fieldKey]) return true;
    if (!policy) return false;
    var policyReq = {
      storeType: true,
      regionCascade: true,
      detailAddress: true,
      frontPhoto: true,
      contactPhone: true,
      contactName: true
    };
    if (policyReq[fieldKey]) return true;
    if (fr && (fieldKey === 'storeArea' || fieldKey === 'storeFloors')) return true;
    if (fieldKey === 'rbfApply') return true;
    if (store && store.rbfApply === '是') {
      if (fieldKey === 'rbfLevel' || fieldKey === 'rbfQuota' || fieldKey === 'rbfTimes' || fieldKey === 'rbfDeposit') return true;
      if (fieldKey === 'rbfVoucherName' && store.rbfDeposit === '是') return true;
    }
    return false;
  }

  function fieldBlock(label, val, reqOrKey, store) {
    var req = false;
    if (typeof reqOrKey === 'boolean') req = reqOrKey;
    else if (typeof reqOrKey === 'string' && store) req = isBdArchiveFieldRequired(reqOrKey, store);
    return (
      '<div class="bd-field"><div class="row"><span class="lab">' +
      (req ? '<span class="req">*</span>' : '') +
      escapeHtml(label) +
      '</span></div><div class="val">' +
      (typeof val === 'string' && val.indexOf('<') >= 0 ? val : escapeHtml(String(val))) +
      '</div></div>'
    );
  }

  function renderWorkspace(id) {
    var store = getStore(id);
    if (!store) return '<p class="bd-empty">门店不存在</p>';
    var d = accountDisplayStatus(store);
    var onboardingSummary = resolveStoreOnboardingSummary(store);
    var onb = onboardingDisplayBySummary(store, onboardingSummary);
    var auditApproved = d === '审核成功';
    var alerts = '';
    if (store.phase === 'approved' && store.onboardingStatus === '待进件') {
      var bannerPayload = escapeHtml(JSON.stringify(buildStoreOnboardingPayload(store, onboardingSummary)));
      alerts +=
        '<div class="bd-audit-banner blue" style="margin:10px 12px">门店<strong>资料审核已通过</strong>，当前尚未发起<strong>商户进件</strong>。请尽快引导商户完成进件。<button type="button" style="margin-left:6px;border:none;background:none;color:var(--bd-primary);font-weight:700;cursor:pointer;text-decoration:underline" data-go-onboard-new><span class="bd-onboard-payload" style="display:none">' +
        bannerPayload +
        '</span>去进件</button></div>';
    }
    if (store.phase === 'draft') {
      alerts +=
        '<div class="bd-audit-banner blue" style="margin:10px 12px">当前为草稿（待提交），尚未进入审核流程。请点右上角「编辑资料」完善后使用「保存并提交」。</div>';
    }
    if (store.phase === 'awaiting_bd') {
      alerts +=
        '<div class="bd-audit-banner blue" style="margin:10px 12px">该门店待您 <strong>BD 初审</strong>。' +
        (canAudit(store)
          ? '<button type="button" style="margin-left:6px;border:none;background:none;color:var(--bd-primary);font-weight:700;cursor:pointer;text-decoration:underline" data-go-audit>去审核</button>'
          : '') +
        '</div>';
    }
    if (store.phase === 'awaiting_leader') {
      alerts +=
        '<div class="bd-audit-banner amber" style="margin:10px 12px">该门店处于 <strong>BD 总监终审</strong>，资料不可修改。' +
        (canAudit(store)
          ? '<button type="button" style="margin-left:6px;border:none;background:none;color:#b45309;font-weight:700;cursor:pointer;text-decoration:underline" data-go-audit>去审核</button>'
          : '') +
        '</div>';
    }

    var topBtns = '';
    if (canShare(store)) {
      topBtns +=
        '<button type="button" class="bd-btn bd-btn-outline" style="padding:6px 10px;font-size:12px;border-radius:8px" data-share>转发</button>';
    }
    topBtns +=
      '<button type="button" class="bd-btn bd-btn-outline" style="padding:6px 10px;font-size:12px;border-radius:8px"' +
      (store.phase === 'awaiting_leader' ? ' disabled' : '') +
      ' data-edit>编辑资料</button>';

    var created = store.approvedAt && store.approvedAt.trim() ? store.approvedAt : '—';

    var agreementCard = '';
    if (
      auditApproved &&
      (store.companyAgreementStatus === '待签署' || store.companyAgreementStatus === '已签署')
    ) {
      ensureBdStoreContract(store);
      var agreementLabel = store.companyAgreementName || agreementTitle(store.partnerDivision);
      agreementCard =
        '<div style="margin:0 12px 12px;padding:14px;border-radius:16px;border:1px solid rgba(229,231,235,.7);background:#fff">' +
        '<h3 style="margin:0 0 10px;font-size:14px;font-weight:700">门店协议</h3>' +
        '<div style="font-size:12px;margin-bottom:6px"><span style="color:var(--bd-muted)">协议名称 </span>' +
        '<span style="font-weight:700">' +
        escapeHtml(agreementLabel) +
        '</span></div>' +
        '<div style="font-size:12px"><span style="color:var(--bd-muted)">协议状态 </span>' +
        '<span style="font-weight:700">' +
        escapeHtml(agreementStatusLabel(store)) +
        '</span></div>' +
        (store.companyAgreementNo
          ? '<button type="button" style="margin-top:10px;width:100%;text-align:left;padding:10px;border-radius:10px;border:1px solid var(--bd-border);background:rgba(249,250,251,.8);cursor:pointer" data-open-contract><span style="font-size:11px;color:var(--bd-muted);display:block">协议编号</span><span style="font-family:monospace;color:var(--bd-primary);font-weight:700">' +
            escapeHtml(store.companyAgreementNo) +
            '</span><span style="font-size:10px;color:var(--bd-muted)">点击查看合同</span></button>' +
            '<button type="button" data-copy-contract style="margin-top:8px;width:100%;height:36px;border-radius:10px;border:1px solid var(--bd-primary);background:#fff;color:var(--bd-primary);font-weight:700;cursor:pointer">复制合同链接</button>'
          : '') +
        '</div>';
    }

    var statsBlock = '';
    if (auditApproved) {
      statsBlock =
        '<div style="margin:0 12px 14px;padding:14px;border-radius:16px;border:1px solid rgba(229,231,235,.6);background:#fff">' +
        '<h3 style="margin:0 0 12px;font-size:14px;font-weight:700">门店数据</h3>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
        statTile('累计交易金额', '¥125.7万') +
        statTile('累计交易笔数', '8,520') +
        statTile('累计使用次数', '365') +
        statTile('商户产生订单', '9,200') +
        '</div>' +
        '<div style="margin-top:12px;border-radius:12px;border:1px solid rgba(229,231,235,.55);padding:12px;background:rgba(249,250,251,.35)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:11px;color:var(--bd-muted);font-weight:600">交易趋势</span>' +
        '<span style="font-size:11px;border-radius:8px;background:rgba(229,231,235,.5);padding:3px"><b style="padding:4px 8px;background:#fff;border-radius:7px;display:inline-block">日</b> <span style="opacity:.5">月</span></span></div>' +
        '<div style="display:flex;align-items:flex-end;gap:4px;height:120px;margin-top:10px">' +
        [40, 55, 35, 62, 48, 70]
          .map(function (h) {
            return (
              '<div style="flex:1;border-radius:4px 4px 0 0;background:rgba(37,99,235,.28);height:' +
              h +
              '%"></div>'
            );
          })
          .join('') +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--bd-muted);margin-top:6px;font-variant-numeric:tabular-nums">' +
        ['03-20', '03-22', '03-24', '03-26', '03-28', '03-31'].map(function (d) {
          return '<span>' + d + '</span>';
        }).join('') +
        '</div></div>' +
        '</div>';
    }

    var onbSuccess =
      onb === '进件成功' || onboardingSummary.auditStatus === '审核成功';
    var onbPayloadEscaped = escapeHtml(
      JSON.stringify(buildStoreOnboardingPayload(store, onboardingSummary))
    );
    var canOnboardNav =
      onb === '待进件' || onb === '进件中' || onb === '进件成功' || onb === '进件失败';
    var onbChip;
    if (canOnboardNav) {
      var isPendingOnboard = onb === '待进件';
      var onbChipStyle = isPendingOnboard
        ? 'background:rgba(100,116,139,.08);color:#475569'
        : onb === '进件中'
          ? badgeClass('审核中')
          : onbSuccess
            ? badgeClass('审核成功')
            : badgeClass('审核失败');
      onbChip =
        '<button type="button" data-' +
        (isPendingOnboard ? 'go-onboard-new' : 'go-onboard-detail') +
        ' style="border:none;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;text-decoration:underline;text-underline-offset:2px;' +
        onbChipStyle +
        '">进件 · ' +
        escapeHtml(onb) +
        '<span class="bd-onboard-payload" style="display:none">' +
        onbPayloadEscaped +
        '</span></button>';
    } else {
      onbChip =
        '<span style="border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;background:rgba(100,116,139,.08);color:#475569">进件 · ' +
        escapeHtml(onb) +
        '</span>';
    }

    return (
      '<div class="bd-page-bar"><button type="button" class="bd-back" data-back-list>‹</button><h1>门店档案</h1>' +
      '<button type="button" style="margin-left:auto;border:none;background:none;font-size:12px;color:var(--bd-muted);cursor:pointer" data-open-history="' +
      store.id +
      '">审核记录</button></div>' +
      '<div style="margin:12px">' +
      alerts +
      '<div style="border-radius:16px;padding:16px;background:#fff;box-shadow:0 2px 16px rgba(15,23,42,.08);border:1px solid rgba(229,231,235,.55)">' +
      '<div style="display:flex;justify-content:space-between;gap:8px">' +
      '<h2 style="margin:0;font-size:17px;font-weight:800;line-height:1.3">' +
      escapeHtml(store.name) +
      (isStorePaused(store) ? ' <span class="bd-chip-paused">停用</span>' : '') +
      '</h2><div style="display:flex;flex-wrap:wrap;gap:6px">' +
      topBtns +
      '</div></div>' +
      '<div style="margin-top:14px;font-size:13px;display:flex;flex-direction:column;gap:12px">' +
      '<div><span style="color:var(--bd-muted);font-size:12px">创建时间：</span><span style="font-weight:600;font-variant-numeric:tabular-nums">' +
      escapeHtml(created) +
      '</span></div>' +
      (store.phase === 'approved' && ensureStoreCode(store)
        ? '<div><span style="color:var(--bd-muted);font-size:12px">门店编码：</span><span style="font-weight:700;font-family:monospace">' +
          escapeHtml(store.storeCode) +
          '</span></div>'
        : '') +
      (store.phase === 'approved'
        ? '<div><span style="color:var(--bd-muted);font-size:12px">营业状态：</span><span style="font-weight:700">' +
          (isStorePaused(store) ? '停用' : '启用') +
          '</span></div>'
        : '') +
      '<div><div style="font-size:11px;font-weight:600;color:var(--bd-muted);margin-bottom:8px">当前状态</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" data-open-history="' +
      store.id +
      '" style="border:none;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;' +
      badgeClass(d) +
      '">资料审核 · ' +
      escapeHtml(d) +
      '</button>' +
      onbChip +
      '</div></div></div></div>' +
      agreementCard +
      statsBlock +
      archiveBody(store, false) +
      '</div>'
    );
  }

  function statTile(label, val) {
    return (
      '<div style="display:flex;gap:10px;padding:12px;border-radius:14px;border:1px solid rgba(229,231,235,.45)">' +
      '<div style="width:38px;height:38px;border-radius:50%;background:var(--bd-primary-soft)"></div>' +
      '<div style="min-width:0">' +
      '<div style="font-size:11px;color:var(--bd-muted)">' +
      escapeHtml(label) +
      '</div>' +
      '<div style="font-size:13px;font-weight:700;margin-top:4px">' +
      escapeHtml(val) +
      '</div></div></div>'
    );
  }

  function renderAudit(id) {
    var store = getStore(id);
    if (!store) return '<p class="bd-empty">门店不存在</p>';
    var bdStage = store.phase === 'awaiting_bd';
    var leaderStage = store.phase === 'awaiting_leader';
    var showActions = canAudit(store);
    var duplicateNotice = '';
    var duplicateApi = window.MdmStoreDuplicateReview;
    if (duplicateApi && (bdStage || leaderStage)) {
      var storedMatches = [];
      try {
        var saved = JSON.parse(localStorage.getItem('mdm_unified_onboarding_records_v1') || '{}');
        var storeRecord = saved['storeapp::store::' + String(store.merchantUid || '')];
        if (storeRecord) storedMatches = storeRecord.duplicateMatches || [];
      } catch (e) {}
      var duplicateBanner = duplicateApi.banner(duplicateApi.reviewMatches(storedMatches), true);
      if (duplicateBanner) duplicateNotice = '<div style="margin:0 12px">' + duplicateBanner.outerHTML + '</div>';
    }
    var banner = '';
    if (bdStage) {
      banner =
        '<div class="bd-audit-banner blue" style="margin:10px 12px"><strong>当前环节：BD 初审</strong><span style="color:var(--bd-muted)">（可在底部「编辑资料」修改门店信息后提交；或使用驳回/审核通过）</span></div>';
    }
    if (leaderStage) {
      banner =
        '<div class="bd-audit-banner amber" style="margin:10px 12px"><strong>当前环节：BD 总监终审</strong><span style="display:block;margin-top:6px">资料不可修改；请根据 BD 提交资料完成终审。</span></div>';
    }
    var rejectBox = '';
    if (store.rejectReason) {
      rejectBox =
        '<div style="margin:10px 12px;padding:12px;border-radius:12px;border:1px solid rgba(220,38,38,.25);background:rgba(220,38,38,.05)">' +
        '<p style="margin:0;font-size:12px;font-weight:700;color:var(--bd-destructive)">最新驳回原因</p>' +
        '<p style="margin:8px 0 0;font-size:14px">' +
        escapeHtml(store.rejectReason) +
        '</p>' +
        (store.systemFailureDetail
          ? '<button type="button" style="margin-top:10px;width:100%;padding:8px;border-radius:8px;border:1px solid var(--bd-border);background:#fff;cursor:pointer;font-size:12px" data-sysfail>查看系统失败详情</button>'
          : '') +
        '</div>';
    }
    var actions = '';
    if (showActions) {
      if (bdStage && canShare(store)) {
        actions =
          '<div class="bd-audit-actions grid-2">' +
          '<button type="button" class="bd-btn bd-btn-outline" style="border-radius:12px;box-shadow:none" data-ed>编辑资料</button>' +
          '<button type="button" class="bd-btn bd-btn-outline" style="border-radius:12px;box-shadow:none" data-fw>转发</button>' +
          '<button type="button" class="bd-btn bd-btn-outline" style="border-radius:12px;box-shadow:none" data-rej>驳回</button>' +
          '<button type="button" class="bd-btn bd-btn-primary" style="border-radius:12px" data-apr>审核通过</button>' +
          '</div>';
      } else if (bdStage) {
        actions =
          '<div class="bd-audit-actions" style="grid-template-columns:1fr 1fr 1fr;display:grid;gap:8px">' +
          '<button type="button" class="bd-btn bd-btn-outline" style="border-radius:12px;box-shadow:none" data-ed>编辑资料</button>' +
          '<button type="button" class="bd-btn bd-btn-outline" style="border-radius:12px;box-shadow:none" data-rej>驳回</button>' +
          '<button type="button" class="bd-btn bd-btn-primary" style="border-radius:12px" data-apr>审核通过</button>' +
          '</div>';
      } else {
        actions =
          '<div class="bd-audit-actions" style="display:flex;gap:8px">' +
          '<button type="button" class="bd-btn bd-btn-outline" style="flex:1;border-radius:12px;box-shadow:none" data-rej>驳回</button>' +
          '<button type="button" class="bd-btn bd-btn-primary" style="flex:1;border-radius:12px" data-apr>审核通过</button>' +
          '</div>';
      }
    }
    return (
      '<div class="bd-page-bar"><button type="button" class="bd-back" data-back-ws>‹</button><h1>审核资料</h1></div>' +
      duplicateNotice +
      banner +
      rejectBox +
      '<div style="margin:8px 10px 100px;border-radius:12px;border:1px solid rgba(229,231,235,.75);background:#fff;padding:6px">' +
      archiveBody(store, true) +
      '</div>' +
      actions
    );
  }

  function renderHistory(id) {
    var store = getStore(id);
    if (!store) return '<p class="bd-empty">门店不存在</p>';
    var cards = (store.auditHistory || [])
      .map(function (h) {
        return renderAuditRecordCard({
          node: h.stage,
          reviewer: h.auditorLabel,
          time: h.auditedAt,
          result: h.result,
          reason: h.remark,
        });
      })
      .join('');
    if (!cards) cards = '<div class="bd-empty" style="margin:12px">暂无审核记录</div>';
    return (
      '<div class="bd-page-bar"><button type="button" class="bd-back" data-back-ws>‹</button><h1>资料审核记录</h1></div>' +
      '<div style="padding:12px">' +
      cards +
      '</div>'
    );
  }

  function renderAgreements() {
    var rel = stores.filter(function (s) {
      return s.companyAgreementStatus === '待签署' || s.companyAgreementStatus === '已签署';
    });
    var tab = route.sub || '全部';
    var filtered = rel.filter(function (s) {
      if (tab === '全部') return true;
      return s.companyAgreementStatus === tab;
    });
    var cAll = rel.length;
    var cP = rel.filter(function (s) {
      return s.companyAgreementStatus === '待签署';
    }).length;
    var cS = rel.filter(function (s) {
      return s.companyAgreementStatus === '已签署';
    }).length;
    var tabs =
      ['全部', '待签署', '已签署']
        .map(function (t) {
          var n = t === '全部' ? cAll : t === '待签署' ? cP : cS;
          return (
            '<button type="button" class="bd-status-tab' +
            (tab === t ? ' bd-active' : '') +
            '" data-ag-tab="' +
            t +
            '">' +
            t +
            '<span class="c">' +
            n +
            '</span></button>'
          );
        })
        .join('');
    var cards = filtered
      .map(function (s) {
        return (
          '<div class="bd-store-card" style="cursor:default;margin-bottom:10px" data-id="' +
          s.id +
          '">' +
          '<div style="padding:14px;display:flex;gap:10px">' +
          '<div style="width:40px;height:40px;border-radius:10px;background:var(--bd-primary-soft);display:flex;align-items:center;justify-content:center">🏢</div>' +
          '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:700">' +
          escapeHtml(s.name) +
          '</div>' +
          '<div style="font-size:11px;color:var(--bd-muted);margin-top:4px">' +
          escapeHtml(s.merchantUid) +
          '</div>' +
          '<div style="margin-top:8px"><span class="bd-store-badge" style="' +
          badgeClass(s.companyAgreementStatus === '已签署' ? '审核成功' : '待提交') +
          '">' +
          escapeHtml(s.companyAgreementStatus) +
          '</span></div></div>' +
          '<button type="button" class="bd-btn bd-btn-outline" style="padding:8px 12px;font-size:12px;align-self:center;border-radius:10px;box-shadow:none" data-open-ws="' +
          s.id +
          '">档案</button></div></div>'
        );
      })
      .join('');
    if (!cards) cards = '<div class="bd-empty" style="margin:12px">暂无协议门店</div>';
    return (
      '<div class="bd-page-bar"><button type="button" class="bd-back" data-back-wb>‹</button><h1>协议管理</h1></div>' +
      '<div class="bd-status-tabs" style="margin-top:8px">' +
      tabs +
      '</div>' +
      '<div style="padding:12px 12px 40px">' +
      cards +
      '</div>'
    );
  }

  function mountBdPauseDemo() {
    if (document.getElementById('sa-bd-mgmt-pause-demo')) return;
    var approved = stores.filter(function (s) {
      return s && s.phase === 'approved';
    });
    if (!approved.length) return;
    var panel = document.createElement('div');
    panel.id = 'sa-bd-mgmt-pause-demo';
    panel.className = 'bd-pause-demo';
    panel.setAttribute('aria-label', 'BD门店停用验收开关');
    panel.innerHTML =
      '<div class="bd-pause-demo__title">停用验收开关</div>' +
      '<p class="bd-pause-demo__hint">勾选模拟档案已停用的门店；列表店名旁显示「停用」标。BD 仅查看，不在此启停。</p>' +
      approved
        .map(function (s) {
          return (
            '<label class="bd-pause-demo__row"><input type="checkbox" data-bd-mgmt-pause-id="' +
            escapeHtml(String(s.merchantUid || s.storeCode || s.id)) +
            '" data-bd-mgmt-pause-name="' +
            escapeHtml(s.name || '') +
            '"' +
            (isStorePaused(s) ? ' checked' : '') +
            '> ' +
            escapeHtml(s.name || '未命名') +
            '</label>'
          );
        })
        .join('') +
      '<button type="button" class="bd-pause-demo__apply" id="bdMgmtPauseDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var apply = document.getElementById('bdMgmtPauseDemoApply');
    if (!apply) return;
    apply.addEventListener('click', function () {
      var apiEd = window.MdmArchiveEnableDisable;
      approved.forEach(function (s) {
        var key = String(s.merchantUid || s.storeCode || s.id);
        var el = panel.querySelector('[data-bd-mgmt-pause-id="' + key + '"]');
        var on = !!(el && el.checked);
        if (apiEd && typeof apiEd.setStoreDisabled === 'function') {
          apiEd.setStoreDisabled({ id: key, name: s.name, disabled: on });
          if (s.storeCode && String(s.storeCode) !== key) {
            apiEd.setStoreDisabled({ id: String(s.storeCode), name: s.name, disabled: on });
          }
          if (s.name) apiEd.setStoreDisabled({ id: s.name, name: s.name, disabled: on });
        }
        if (on && window.LfContract && typeof window.LfContract.deactivateArchive === 'function') {
          try {
            window.LfContract.deactivateArchive(
              {
                kind: 'store',
                id: String(s.storeCode || s.merchantUid || s.id || ''),
                name: s.name || ''
              },
              'DEMO-BD-STORE-DISABLE'
            );
          } catch (err) {
            /* ignore */
          }
        }
      });
      location.reload();
    });
  }

  function mount() {
    var root = qs('#bd-stores-root');
    if (!root) return;
    var html = '';
    if (route.name === 'list') html = renderList();
    else if (route.name === 'workspace') html = renderWorkspace(route.id);
    else if (route.name === 'audit') html = renderAudit(route.id);
    else if (route.name === 'history') html = renderHistory(route.id);
    else if (route.name === 'agreements') html = renderAgreements();
    root.innerHTML = html;
    wire();
    mountBdPauseDemo();
  }

  function wire() {
    var root = qs('#bd-stores-root');
    root.querySelectorAll('[data-back-list]').forEach(function (b) {
      b.onclick = function () {
        route = { name: 'list' };
        mount();
      };
    });
    root.querySelectorAll('[data-back-ws]').forEach(function (b) {
      b.onclick = function () {
        route = { name: 'workspace', id: route.id };
        mount();
      };
    });
    root.querySelectorAll('[data-back-wb]').forEach(function (b) {
      b.onclick = function () {
        location.href = (window.bdPage || function (x) {
          return x;
        })('mdm_bd_workbench.html');
      };
    });
    var search = qs('#bdLeadSearch');
    if (search) {
      search.oninput = function () {
        searchQuery = search.value;
      };
      search.onkeydown = function (e) {
        if (e.key === 'Enter') mount();
      };
    }
    var bizSel = qs('#bdBizStatusFilter');
    if (bizSel) {
      bizSel.onchange = function () {
        bizStatusFilter = bizSel.value || '全部';
        mount();
      };
    }
    var auditSel = qs('#bdAuditStatusFilter');
    if (auditSel) {
      auditSel.onchange = function () {
        statusFilter = auditSel.value || '全部';
        mount();
      };
    }
    var tabs = qs('#bdStatusTabs');
    if (tabs) {
      tabs.querySelectorAll('.bd-status-tab').forEach(function (btn) {
        btn.onclick = function () {
          statusFilter = btn.getAttribute('data-tab') || '全部';
          mount();
        };
      });
    }
    root.querySelectorAll('.bd-store-card').forEach(function (card) {
      if (card.getAttribute('data-stop')) return;
      card.onclick = function (e) {
        if ((e.target && e.target.closest && e.target.closest('[data-stop]')) || (e.target && e.target.closest('[data-audit]')))
          return;
        var id = card.getAttribute('data-id');
        if (id) {
          route = { name: 'workspace', id: Number(id) };
          mount();
        }
      };
    });
    root.querySelectorAll('[data-audit]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        route = { name: 'audit', id: Number(b.getAttribute('data-audit')) };
        mount();
      };
    });
    var btnQr = qs('#bdBtnQr');
    if (btnQr) {
      btnQr.onclick = function () {
        location.href = (window.bdPage || function (x) {
          return x;
        })('mdm_bd_personal.html#store-qr');
      };
    }
    var btnAdd = qs('#bdBtnAdd');
    if (btnAdd) {
      btnAdd.onclick = function () {
        location.href = (window.bdPage || function (x) {
          return x;
        })('mdm_bd_store_form.html#new');
      };
    }
    root.querySelectorAll('[data-go-audit]').forEach(function (b) {
      b.onclick = function () {
        route = { name: 'audit', id: route.name === 'workspace' ? route.id : route.id };
        mount();
      };
    });
    root.querySelectorAll('[data-go-onboard]').forEach(function (b) {
      b.onclick = function () {
        location.href = (window.bdPage || function (x) {
          return x;
        })('mdm_bd_merchants.html#onboarding');
      };
    });
    function openMerchantOnboardingFromBtn(b, isNew) {
      var payloadEl = b.querySelector('.bd-onboard-payload');
      var payloadText = payloadEl ? payloadEl.textContent || '' : '';
      var payload = {};
      try {
        payload = JSON.parse(payloadText || '{}');
      } catch (e) {
        payload = {};
      }
      navigateMerchantOnboarding(payload, isNew);
    }
    root.querySelectorAll('[data-go-onboard-new]').forEach(function (b) {
      b.onclick = function () {
        openMerchantOnboardingFromBtn(b, true);
      };
    });
    root.querySelectorAll('[data-go-onboard-detail]').forEach(function (b) {
      b.onclick = function () {
        openMerchantOnboardingFromBtn(b, false);
      };
    });
    root.querySelectorAll('[data-go-onboard-list]').forEach(function (b) {
      b.onclick = function (e) {
        e.preventDefault();
        location.href = (window.bdPage || function (x) {
          return x;
        })('mdm_bd_merchants.html');
      };
    });
    root.querySelectorAll('[data-open-history]').forEach(function (b) {
      b.onclick = function () {
        var sid = Number(b.getAttribute('data-open-history'));
        route = { name: 'history', id: sid || route.id };
        mount();
      };
    });
    root.querySelectorAll('[data-edit],[data-ed]').forEach(function (b) {
      b.onclick = function () {
        location.href =
          (window.bdPage || function (x) {
            return x;
          })('mdm_bd_store_form.html#edit/' + route.id);
      };
    });
    root.querySelectorAll('[data-share],[data-fw]').forEach(function (b) {
      b.onclick = function () {
        window.bdToast && window.bdToast('已复制补充资料链接（演示）');
      };
    });
    root.querySelectorAll('[data-open-contract]').forEach(function (b) {
      b.onclick = function () {
        var store = getStore(route.id);
        if (store && store.companyAgreementSignUrl && store.companyAgreementSignUrl.indexOf('contract_sign.html') >= 0) {
          window.open(store.companyAgreementSignUrl, '_blank');
        } else if (store && store.companyAgreementPdfUrl) window.open(store.companyAgreementPdfUrl, '_blank');
        else if (store && store.companyAgreementSignUrl) window.open(store.companyAgreementSignUrl, '_blank');
        else window.bdToast && window.bdToast('暂无可查看的合同链接');
      };
    });
    root.querySelectorAll('[data-copy-contract]').forEach(function (b) {
      b.onclick = function () {
        var store = getStore(route.id);
        var url = store && store.companyAgreementSignUrl;
        if (!url || !window.LfContract) {
          window.bdToast && window.bdToast('暂无可复制的合同链接');
          return;
        }
        window.LfContract.copyText(url).then(function () {
          window.bdToast && window.bdToast('合同链接已复制，可转发给门店');
        });
      };
    });
    root.querySelectorAll('[data-sysfail]').forEach(function (b) {
      b.onclick = function () {
        var store = getStore(route.id);
        alert(store && store.systemFailureDetail ? store.systemFailureDetail : '—');
      };
    });
    root.querySelectorAll('[data-rej]').forEach(function (b) {
      b.onclick = function () {
        qs('#bdModalReject').classList.add('bd-show');
      };
    });
    root.querySelectorAll('[data-apr]').forEach(function (b) {
      b.onclick = function () {
        qs('#bdModalApprove').classList.add('bd-show');
      };
    });
    root.querySelectorAll('[data-ag-tab]').forEach(function (b) {
      b.onclick = function () {
        route = { name: 'agreements', sub: b.getAttribute('data-ag-tab') };
        mount();
      };
    });
    root.querySelectorAll('[data-open-ws]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        route = { name: 'workspace', id: Number(b.getAttribute('data-open-ws')) };
        mount();
      };
    });
  }

  function openModalClose() {
    ['#bdModalReject', '#bdModalApprove'].forEach(function (sel) {
      var m = qs(sel);
      if (m) {
        m.classList.remove('bd-show');
        var ta = m.querySelector('textarea');
        if (ta) ta.value = '';
      }
    });
  }

  function confirmReject() {
    var store = getStore(route.id);
    var ta = qs('#bdRejectTa');
    if (!store || !ta || !ta.value.trim()) {
      window.bdToast && window.bdToast('请填写驳回说明');
      return;
    }
    var rejectRemark = ta.value.trim().slice(0, 100);
    if (!store.auditHistory) store.auditHistory = [];
    store.auditHistory.push({
      id: 'h' + Date.now(),
      stage: store.phase === 'awaiting_leader' ? 'BD总监终审' : 'BD初审',
      auditorLabel: store.phase === 'awaiting_leader' ? 'BD 总监 · 李敏' : 'BD · ' + (store.boundBd || CURRENT_BD),
      auditedAt: fmtTs(),
      result: '驳回',
      remark: rejectRemark,
    });
    store.phase = 'rejected';
    store.rejectReason = rejectRemark;
    store.systemFailureDetail = undefined;
    openModalClose();
    try {
      sessionStorage.setItem('lf_bd_stores_v1', JSON.stringify(stores));
    } catch (e) {}
    window.bdToast && window.bdToast('已驳回');
    route = { name: 'list' };
    mount();
  }

  function ensureBdStoreContract(store) {
    if (!store || store.phase !== 'approved') return null;
    if (store.companyAgreementStatus !== '待签署' && store.companyAgreementStatus !== '已签署') return null;
    var api = window.LfContract;
    if (!api) return null;
    var task = api.generateCoopTask({
      scene: 'store',
      bizRef: 'bd-store:' + store.id,
      name: store.name,
      partnerType: normalizePartnerDivision(store.partnerDivision) || '加盟店',
      bizLine: store.bizLine || '',
      brandName: store.brandName || '',
      trigger: 'audit',
      contact: store.contact || '',
      address: store.detailAddress || store.address || '',
      initiator: '门店入驻审核',
      status: store.companyAgreementStatus === '已签署' ? 'sign_completed' : 'sign_progress'
    });
    if (!task) return null;
    if (task.status === 'sign_completed') store.companyAgreementStatus = '已签署';
    store.companyAgreementTaskId = task.id;
    store.companyAgreementSignUrl = task.signUrl;
    store.companyAgreementName = task.agreementNames || store.companyAgreementName || agreementTitle(store.partnerDivision);
    store.companyAgreementNo = task.id;
    return task;
  }

  function confirmApprove() {
    var store = getStore(route.id);
    var ta = qs('#bdApproveTa');
    if (!store) return;
    if (window.MdmEntryMaterials) {
      var entryData = store.entryMaterials || window.MdmEntryMaterials.load('store', store.name);
      var holder = document.createElement('div');
      var entryRoot = window.MdmEntryMaterials.mount(holder, { skin: 'pc', value: entryData || null });
      var entryErr = window.MdmEntryMaterials.validate(entryRoot);
      if (entryErr) {
        window.bdToast && window.bdToast(entryErr);
        return;
      }
    }
    var remark = ta ? ta.value.trim().slice(0, 100) : '';
    var at = fmtTs();
    if (!store.auditHistory) store.auditHistory = [];
    if (store.phase === 'awaiting_bd') {
      store.phase = 'awaiting_leader';
      store.bdApprovedAt = at;
      store.auditHistory.push({
        id: 'h' + Date.now(),
        stage: 'BD初审',
        auditorLabel: 'BD · ' + store.boundBd,
        auditedAt: at,
        result: '通过',
        remark: remark || '—',
      });
      window.bdToast && window.bdToast('审核通过', '已进入 BD 总监审核');
    } else if (store.phase === 'awaiting_leader') {
      store.phase = 'approved';
      store.approvedAt = at;
      ensureStoreCode(store);
      store.companyAgreementStatus = '待签署';
      store.companyAgreementName = agreementTitle(store.partnerDivision);
      store.companyAgreementGeneratedAt = at;
      var task = ensureBdStoreContract(store);
      store.auditHistory.push({
        id: 'h' + Date.now(),
        stage: 'BD总监终审',
        auditorLabel: 'BD 总监 · 李敏',
        auditedAt: at,
        result: '通过',
        remark: remark || '—',
      });
      if (task && window.LfContract) {
        window.LfContract.copyText(task.signUrl);
        window.bdToast && window.bdToast('审核完成', '已生成' + (task.agreementNames || store.companyAgreementName) + '，签署链接已复制');
      } else {
        store.companyAgreementNo = store.companyAgreementNo || ('HT-DEMO-' + store.id);
        window.bdToast && window.bdToast('审核完成', '已生成' + agreementTitle(store.partnerDivision));
      }
    }
    openModalClose();
    try {
      sessionStorage.setItem('lf_bd_stores_v1', JSON.stringify(stores));
    } catch (e) {}
    route = { name: 'workspace', id: store.id };
    mount();
  }

  function parseHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h === 'agreements') route = { name: 'agreements', sub: '全部' };
    else if (h === 'list' || !h) route = { name: 'list' };
    else if (h.indexOf('workspace/') === 0) route = { name: 'workspace', id: Number(h.split('/')[1]) };
    else if (h.indexOf('audit/') === 0) route = { name: 'audit', id: Number(h.split('/')[1]) };
    else if (h.indexOf('history/') === 0) route = { name: 'history', id: Number(h.split('/')[1]) };
  }

  function ensureStoreCode(store) {
    if (!store || store.phase !== 'approved') return '';
    if (store.storeCode) return store.storeCode;
    var api = window.MdmStoreCode;
    var code = api && typeof api.allocateNextCode === 'function' ? api.allocateNextCode(store.regionCascade || '') : '';
    if (code) store.storeCode = code;
    return store.storeCode || '';
  }

  function normalizePartnerDivision(v) {
    var t = String(v || '').trim();
    if (t === '生鲜店' || t === '同行店') return '加盟店';
    if (t === '合作店') return '联营店';
    return t;
  }

  function agreementTitle(partner) {
    var type = normalizePartnerDivision(partner) || '加盟店';
    var fallback = {
      加盟店: '冷丰品牌合作合同、冷丰加盟门店资金清分结算合同',
      联营店: '冷丰品牌合作合同',
      直营店: '冷丰品牌合作合同'
    };
    try {
      var raw = localStorage.getItem('lf_contract_proto_v1');
      if (raw) {
        var data = JSON.parse(raw);
        if (data.catalogVersion !== 'real-20261026') return fallback[type] || fallback['加盟店'];
        var names = (data.templates || []).filter(function (tpl) {
          if (tpl.scene !== 'store' || tpl.status !== 'on') return false;
          var types = Array.isArray(tpl.storePartnerTypes) ? tpl.storePartnerTypes.slice() : [];
          if (!types.length && tpl.storePartnerType) types = String(tpl.storePartnerType).split(/[、,，]/);
          return types.indexOf('全部') >= 0 || types.indexOf(type) >= 0;
        }).map(function (tpl) { return tpl.name; });
        if (names.length) return names.join('、');
      }
    } catch (e) {}
    return fallback[type] || fallback['加盟店'];
  }

  function migrateFreshPartner(list) {
    var changed = false;
    (list || []).forEach(function (s) {
      if (!s || !s.partnerDivision) return;
      var next = normalizePartnerDivision(s.partnerDivision);
      if (next !== s.partnerDivision) {
        s.partnerDivision = next;
        changed = true;
      }
    });
    return changed;
  }

  function fillDemoRbf(list) {
    var demo = {
      1: { rbfApply: '是', rbfLevel: 'A', rbfQuota: '80000.00', rbfTimes: '1', rbfDeposit: '是', rbfVoucherName: '保证金缴纳凭证.pdf' },
      2: { rbfApply: '是', rbfLevel: 'B', rbfQuota: '50000.00', rbfTimes: '2', rbfDeposit: '否' },
      3: { rbfApply: '是', rbfLevel: 'C', rbfQuota: '20000.00', rbfTimes: '1', rbfDeposit: '是', rbfVoucherName: '悦读保证金回单.jpg' },
      4: { rbfApply: '是', rbfLevel: 'A', rbfQuota: '15000.00', rbfTimes: '1', rbfDeposit: '否' },
      5: { rbfApply: '否' },
      6: { rbfApply: '是', rbfLevel: 'D', rbfQuota: '10000.00', rbfTimes: '3', rbfDeposit: '是', rbfVoucherName: '茶语保证金回单.pdf' },
      7: { rbfApply: '否' }
    };
    var changed = false;
    (list || []).forEach(function (s) {
      if (!s || s.rbfApply === '是' || s.rbfApply === '否') return;
      var row = demo[s.id];
      if (!row) return;
      Object.keys(row).forEach(function (k) {
        s[k] = row[k];
      });
      changed = true;
    });
    return changed;
  }

  function init() {
    function bootstrap(data) {
      var raw = sessionStorage.getItem('lf_bd_stores_v1');
      if (raw) {
        try {
          var o = JSON.parse(raw);
          if (Array.isArray(o) && o.length) {
            stores = JSON.parse(JSON.stringify(o));
            var coded = false;
            stores.forEach(function (s) {
              if (s.phase === 'approved' && !s.storeCode && ensureStoreCode(s)) coded = true;
            });
            if (migrateFreshPartner(stores) || coded || fillDemoRbf(stores)) {
              try {
                sessionStorage.setItem('lf_bd_stores_v1', JSON.stringify(stores));
              } catch (e2) {}
            }
            parseHash();
            mount();
            return;
          }
        } catch (e) {}
      }
      stores = JSON.parse(JSON.stringify(Array.isArray(data) ? data : []));
      migrateFreshPartner(stores);
      fillDemoRbf(stores);
      stores.forEach(function (s) {
        ensureStoreCode(s);
      });
      parseHash();
      mount();
      window.addEventListener('hashchange', function () {
        parseHash();
        mount();
      });
    }
    if (window.__BD_STORE_AUDITS__) {
      bootstrap(window.__BD_STORE_AUDITS__);
    } else {
      fetch(
        (document.body.getAttribute('data-json-stores') || '').trim() ||
          new URL('../js/mdm-bd-store-audits.json', location.href).toString()
      )
        .then(function (r) {
          return r.json();
        })
        .then(bootstrap)
        .catch(function () {
          qs('#bd-stores-root').innerHTML = '<p class="bd-empty">无法加载门店数据</p>';
        });
    }

    var rej = qs('#bdModalReject');
    if (rej) {
      rej.querySelectorAll('[data-close]').forEach(function (b) {
        b.onclick = openModalClose;
      });
      qs('#bdConfirmReject').onclick = confirmReject;
    }
    var apr = qs('#bdModalApprove');
    if (apr) {
      apr.querySelectorAll('[data-close]').forEach(function (b) {
        b.onclick = openModalClose;
      });
      qs('#bdConfirmApprove').onclick = confirmApprove;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

window.addEventListener("storage", function(e){ if(e.key === "lferp_store_disabled_v1") window.location.reload(); });
