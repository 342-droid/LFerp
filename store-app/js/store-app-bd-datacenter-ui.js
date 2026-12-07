/**
 * BD 数据中心页面。顶层：门店数据／佣金数据；佣金数据直接进分析，明细从分析页进入。
 */
(function () {
  var page = document.body.getAttribute('data-dc-page') || 'overview';
  var openId = '';
  var api = null;
  var routeParams = new URLSearchParams(location.search);
  var dcGroup = routeParams.get('group') || 'stores';
  var storeListPage = page === 'stores' && routeParams.get('view') === 'list';
  var listStoreFilter = routeParams.get('listStore') || '';
  var listPauseFilter = routeParams.get('listStatus') || '';

  // Each breadcrumb is a local BD page and its own filters, without nested return URLs.
  function trail() {
    return routeParams.getAll('backPage').filter(function (item) {
      return /^biz-bd-(center|store|stores|commission-list)\.html(?:\?[A-Za-z0-9%_&=+.*~-]*)?$/.test(item);
    });
  }

  function withTrail(path, parents) {
    var url = new URL(path, location.href);
    url.searchParams.delete('backPage');
    parents.forEach(function (item) { url.searchParams.append('backPage', item); });
    return url.pathname.split('/').pop() + url.search;
  }

  function childHref(path, patch) {
    var current = new URL(location.href);
    current.searchParams.delete('backPage');
    var snapshot = current.pathname.split('/').pop() + current.search;
    return withTrail(api.href(path, patch), trail().concat(snapshot));
  }

  function backHref(fallback) {
    var parents = trail();
    var previous = parents.pop();
    return previous ? withTrail(previous, parents) : fallback;
  }

  function centerHref(group) {
    var url = new URL(api.href('biz-bd-center.html', { store: '', tab: 'retail' }), location.href);
    url.searchParams.set('group', group);
    return 'biz-bd-center.html' + url.search;
  }

  function K() { return window.StoreAppRoleDc; }
  function D() { return window.StoreAppBdDcData; }
  function st() { return api.get(); }
  function esc(s) { return K().esc(s); }

  function storePaused(storeOrRow) {
    if (!storeOrRow) return false;
    /* 始终读档案停用表，避免行上缓存的 paused 布尔挡住验收开关写入结果 */
    if (D() && typeof D().isStorePaused === 'function') return !!D().isStorePaused(storeOrRow);
    if (typeof storeOrRow.paused === 'boolean') return storeOrRow.paused;
    return false;
  }

  function pauseTagHtml(paused) {
    return paused ? '<span class="bd-store-pause-tag">停用</span>' : '';
  }

  var BACK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 6l-6 6 6 6"/></svg>';
  var HELP_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7.5h.01" stroke-linecap="round"/></svg>';
  var WORKBENCH = '../../MDM/mdm_bd_workbench.html#home';

  function customOf() {
    var s = st();
    return { start: s.start, end: s.end };
  }
  function setCaption(data) {
    var p = document.getElementById('dcPeriod');
    var a = document.getElementById('dcAsOf');
    if (p) p.textContent = K().periodCaption(data.bounds, '');
    if (a) a.hidden = true;
  }
  function paintRanges() {
    api.renderRanges(document.getElementById('dcRanges'), st().range);
  }
  function chips(items, active, attr) {
    return '<div class="sa-dc-chip" role="tablist">' + items.map(function (it) {
      return '<button type="button" class="sa-dc-chip__btn' + (it.id === active ? ' is-active' : '') + '" data-' + attr + '="' + esc(it.id) + '">' + esc(it.name) + '</button>';
    }).join('') + '</div>';
  }
  function mtabs(items, active) {
    return '<div class="sa-dc-mtabs" role="tablist">' + items.map(function (it) {
      var on = it.id === active;
      return '<button type="button" role="tab" class="sa-dc-mtabs__btn' + (on ? ' is-active' : '') + '" aria-selected="' + (on ? 'true' : 'false') + '" data-tab="' + it.id + '">' + esc(it.name) + '</button>';
    }).join('') + '</div>';
  }
  function moneyHero(title, value, delta, label) {
    return K().hero(title, K().moneyFmt(value) + '<span class="sa-dc-hero__unit">元</span>', K().deltaHtml(delta, label));
  }
  function block(title, linkHtml, inner) {
    return '<section class="sa-dc-block">' + (title || linkHtml ? '<div class="sa-dc-block__hd"><h2 class="sa-dc-block__title">' + esc(title) + '</h2>' + (linkHtml || '') + '</div>' : '') + inner + '</section>';
  }
  function rankRows(rank, tab) {
    if (!rank.rows.length) return '<div class="sa-dc-empty">这个时段没有门店数据</div>';
    return rank.rows.map(function (r) {
      var shown = rank.money ? K().moneyFmt(r.value) : K().intFmt(r.value);
      var href = childHref('biz-bd-store.html', { tab: tab, store: r.id });
      if (page === 'stores') href += '&returnTo=stores';
      var paused = storePaused(r);
      return '<a class="sa-dc-list-row' + (paused ? ' is-paused' : '') + '" href="' + href + '"><div class="sa-dc-list-row__main"><div class="sa-dc-list-row__title">' + esc(r.name) + pauseTagHtml(paused) + '</div><div class="sa-dc-list-row__meta">' + esc(rank.label) + ' · 订单 ' + K().intFmt(r.orders) + '</div></div><div><div class="sa-dc-list-amt">' + shown + '</div>' + (r.delta ? K().deltaHtml(r.delta, '') : '') + '</div></a>';
    }).join('');
  }

  function writeBdPauseKeys(storeId, archiveId, name, disabled) {
    var keys = [archiveId, storeId, name].filter(Boolean);
    var apiEd = window.MdmArchiveEnableDisable;
    // setStoreDisabled 只认 { id, name, disabled }，不能把布尔量当第二参数
    if (apiEd && typeof apiEd.setStoreDisabled === 'function') {
      keys.forEach(function (key) {
        apiEd.setStoreDisabled({ id: key, name: name, disabled: !!disabled });
      });
    }
    try {
      var map = JSON.parse(localStorage.getItem('lferp_store_disabled_v1') || '{}') || {};
      var at = new Date().toISOString();
      keys.forEach(function (key) {
        if (disabled) map[key] = { id: storeId || archiveId || key, name: name, disabled: true, at: at };
        else delete map[key];
      });
      localStorage.setItem('lferp_store_disabled_v1', JSON.stringify(map));
    } catch (err) {
      /* ignore */
    }
  }

  function mountBdPauseDemo() {
    if (document.getElementById('sa-bd-pause-demo')) return;
    var list = (D().currentStores ? D().currentStores() : []).filter(function (s) {
      return s && s.scope !== 'history';
    });
    if (!list.length) return;
    var panel = document.createElement('div');
    panel.id = 'sa-bd-pause-demo';
    panel.className = 'sa-lp-demo sa-lp-demo--pause';
    panel.setAttribute('aria-label', 'BD门店停用验收开关');
    panel.innerHTML =
      '<div class="sa-lp-demo__title">停用验收开关</div>' +
      '<p class="sa-lp-demo__hint">勾选模拟档案已停用的负责门店；列表/排行/详情标题显示「停用」标（停用店排行沉底）。BD 仅查看，不在此启停。</p>' +
      list.map(function (s) {
        return (
          '<label class="sa-lp-demo__row" style="justify-content:flex-start;gap:8px">' +
          '<input type="checkbox" data-bd-pause-id="' + esc(s.id) + '" data-bd-pause-name="' + esc(s.name) + '" data-bd-pause-archive="' + esc(s.archiveId || '') + '"' +
          (storePaused(s) ? ' checked' : '') + '> ' + esc(s.name) + '</label>'
        );
      }).join('') +
      '<button type="button" class="sa-lp-demo__apply" data-bd-pause-apply>应用并刷新</button>';
    document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-bd-pause-apply]');
      if (!btn) return;
      e.preventDefault();
      panel.querySelectorAll('[data-bd-pause-id]').forEach(function (input) {
        writeBdPauseKeys(
          input.getAttribute('data-bd-pause-id') || '',
          input.getAttribute('data-bd-pause-archive') || '',
          input.getAttribute('data-bd-pause-name') || '',
          !!input.checked
        );
      });
      /* 完整重载以重读停用表；加时间戳避免同 URL 不跳转 */
      var next = new URL(location.href);
      next.searchParams.set('_pause', String(Date.now()));
      location.replace(next.pathname + next.search + next.hash);
    });
  }

  function head(active) {
    var s = st();
    if (active === 'comm') return '<div class="sa-dc-head__row"><a class="sa-dc-head__back" href="' + api.href('biz-bd-center.html', {store:''}) + '" aria-label="返回总览">' + BACK_SVG + '</a><h1 class="bd-page-title">佣金明细</h1><button type="button" class="sa-dc-tip-btn" data-tip aria-label="指标说明">' + HELP_SVG + '</button></div>' + rangeBlock();
    return '<div class="sa-dc-head__row"><a class="sa-dc-head__back" href="' + WORKBENCH + '" aria-label="返回工作台">' + BACK_SVG + '</a><h1 class="bd-page-title">BD经营</h1><button type="button" class="sa-dc-tip-btn" data-tip aria-label="指标说明">' + HELP_SVG + '</button></div>' + rangeBlock();
  }
  function nav(title, href, opts) {
    var el = document.getElementById('dcNav');
    if (!el) return;
    var extra = opts && opts.paused ? pauseTagHtml(true) : '';
    el.innerHTML =
      '<a class="sa-rpt-nav__back" href="' +
      href +
      '" aria-label="返回">' +
      BACK_SVG +
      '</a><h1 class="sa-rpt-nav__title">' +
      esc(title) +
      extra +
      '</h1><button type="button" class="sa-rpt-nav__link sa-dc-nav-help" data-tip aria-label="指标说明">' +
      HELP_SVG +
      '</button>';
  }
  function rangeBlock() {
    return '<div class="sa-dc-ranges" id="dcRanges"></div><p class="sa-dc-period" id="dcPeriod"></p>';
  }

  function storeCommissionHtml(storeId, tab) {
    if (tab === 'proxy') return '';
    var s = st();
    var source = tab === 'proxy' ? '代采' : '零售';
    var comparison = D().businessCommission(s.range, customOf(), tab, storeId);
    var result = D().commissionList(s.range, customOf(), 'current', 'pay', source, 'all', storeId);
    var href = childHref('biz-bd-commission-list.html', {
      store: storeId,
      scope: 'current',
      source: source,
      settle: 'all',
      dim: 'pay',
      range: s.range,
      start: s.range === 'custom' ? s.start : '',
      end: s.range === 'custom' ? s.end : ''
    });
    return (
      '<a class="bd-store-commission" href="' +
      href +
      '"><span>佣金（元）</span><strong>' +
      K().moneyFmt(result.total) +
      ' <small>查看明细 ›</small></strong>' +
      K().deltaHtml(comparison.delta, comparison.compareLabel) +
      '</a>'
    );
  }

  function storeListHref() {
    return api.href('biz-bd-stores.html', { store: '' }) + '&view=list';
  }

  function renderStoreList() {
    if (st().store) api.update({ store: '' });
    nav('门店列表', api.href('biz-bd-center.html', { store: '' }));
    var s = st();
    var data = D().overview(s.range, customOf());
    var ranked = D().storesView(s.range, customOf(), 'retail', 'paid').rank;
    var c = data.counts;
    var currentStores = D().stores().filter(function (store) {
      return store.scope === 'current' && !K().isTestName(store.name);
    });
    var rows = ranked.rows.filter(function (r) {
      return !listStoreFilter || r.id === listStoreFilter;
    }).map(function (r) {
      var detail = D().storeView(s.range, customOf(), r.id, 'retail');
      var retail = detail.retail;
      var retailComm = D().businessCommission(s.range, customOf(), 'retail', r.id);
      var href = childHref('biz-bd-store.html', { tab: 'retail', store: r.id }) + '&returnTo=store-list';
      var paused = storePaused(r);
      if (listPauseFilter === 'open' && paused) return '';
      if (listPauseFilter === 'paused' && !paused) return '';
      return (
        '<a class="bd-store-card' + (paused ? ' is-paused' : '') + '" href="' + href + '">' +
          '<div class="bd-store-card__head"><strong>' + esc(r.name) + pauseTagHtml(paused) + '</strong><span>查看详情 ›</span></div>' +
          '<div class="bd-store-card__lines">' +
            '<div class="bd-store-card__line">' +
              '<div class="bd-store-card__amount"><span>营业额</span><strong>' + K().moneyFmt(retail.paid) + '<small>元</small></strong></div>' +
              K().deltaHtml(detail.retailDelta.paid, data.compareLabel) +
              '<div class="bd-store-card__metrics"><span>订单数<b>' + K().intFmt(retail.orders) + '</b></span><span>交易人数<b>' + K().intFmt(retail.users) + '</b></span><span>客单价（元）<b>' + K().moneyFmt(retail.aov) + '</b></span></div>' +
              '<div class="bd-store-commission"><span>佣金（元）</span><strong>' + K().moneyFmt(retailComm.total) + '</strong>' + K().deltaHtml(retailComm.delta, data.compareLabel) + '</div>' +
              '<div class="bd-store-card__last">最近成交：' + esc(detail.historyLastRetail || '—') + '（全部历史）</div>' +
            '</div>' +
          '</div>' +
        '</a>'
      );
    }).join('');
    document.getElementById('dcMain').innerHTML =
      rangeBlock() +
      block('负责门店', '',
        '<p class="bd-coverage">当前负责 <strong>' + c.responsible + '</strong> 家门店' +
        (function () {
          var pausedCnt = currentStores.filter(storePaused).length;
          return pausedCnt ? '，其中 <strong class="bd-coverage__paused">' + pausedCnt + '</strong> 家停用' : '';
        })() +
        '</p>' +
        '<div class="bd-compact-filters bd-compact-filters--two">' +
        selectFilter('list-store', listStoreFilter, [['', '全部门店']].concat(currentStores.map(function (store) {
          return [store.id, store.name + (storePaused(store) ? '（停用）' : '')];
        })), '选择门店') +
        selectFilter('list-pause', listPauseFilter, [
          ['', '全部状态'],
          ['open', '启用'],
          ['paused', '停用']
        ], '营业状态') +
        '</div>' +
        (rows || '<div class="sa-dc-empty">当前筛选门店暂无数据</div>'));

    var listUrl = new URL(location.href);
    [['listStore', listStoreFilter], ['listStatus', listPauseFilter]].forEach(function (pair) {
      if (pair[1]) listUrl.searchParams.set(pair[0], pair[1]);
      else listUrl.searchParams.delete(pair[0]);
    });
    history.replaceState(null, '', listUrl.href);

    paintRanges();
    setCaption(data);
  }

  function storesTabOf(raw) {
    if (raw === 'retail') return 'retail';
    return 'overview';
  }

  function renderStores() {
    if (st().store) api.update({ store: '' });
    var s = st();
    var tab = storesTabOf(s.tab);
    nav('门店业务', api.href('biz-bd-center.html', { store: '' }));
    var rankKey = s.rank;
    var lineTab = tab === 'proxy' ? 'proxy' : 'retail';
    if (tab === 'proxy') { tab = 'retail'; lineTab = 'retail'; rankKey = 'paid'; }
    if (tab === 'overview') {
      rankKey = 'paid';
      lineTab = 'retail';
    } else if (tab === 'retail' && (rankKey === 'goods' || rankKey === 'total' || !rankKey)) {
      rankKey = 'paid';
    }
    var data = tab === 'overview' ? D().overview(s.range, customOf()) : D().storesView(s.range, customOf(), lineTab, rankKey === 'commission' ? (tab === 'proxy' ? 'goods' : 'paid') : rankKey);
    var body;
    var note;
    var chartTitle;
    var rankChips;
    var rankLinkTab = lineTab;
    if (tab === 'overview') {
      var c = data.counts;
      var retailComm = D().businessCommission(s.range, customOf(), 'retail');
      note = '';
      body = K().grid([
        { t: '门店总营业额（元）', v: K().moneyFmt(data.retail.paid), f: K().deltaHtml(data.retail.delta, data.compareLabel) },
        { t: '佣金收入（元）', v: K().moneyFmt(retailComm.total), f: K().deltaHtml(retailComm.delta, data.compareLabel) },
        { t: '负责门店（家）', v: K().intFmt(c.responsible) }
      ], 3);
      chartTitle = '营业额趋势（元）';
      rankChips = [];
      var rankedBase = D().storesView(s.range, customOf(), lineTab, rankKey === 'commission' ? 'paid' : rankKey).rank;
      if (rankKey === 'commission') {
        var ranked = rankedBase.rows.map(function (r) {
          var retailC = D().businessCommission(s.range, customOf(), 'retail', r.id);
          var total = null;
          if (retailC.total != null) {
            total = retailC.total;
          }
          return Object.assign({}, r, { value: total, delta: null });
        });
        ranked.sort(function (a, b) {
          if (a.value == null) return b.value == null ? 0 : 1;
          if (b.value == null) return -1;
          return b.value - a.value;
        });
        data.rank = { rows: ranked, key: 'commission', label: '佣金收入', money: true };
        rankLinkTab = 'retail';
      } else {
        data.rank = Object.assign({}, rankedBase, { key: 'paid', label: '营业额' });
        rankLinkTab = 'retail';
      }
    } else if (tab === 'retail') {
      note = '佣金按本期支付订单关联，不含运费。';
      body = K().grid([
        { t: '营业额（元）', v: K().moneyFmt(data.retail.paid), f: K().deltaHtml(data.retailDelta.paid, data.compareLabel) },
        { t: '预计佣金（元）', v: K().moneyFmt(D().businessCommission(s.range, customOf(), 'retail').total), f: K().deltaHtml(D().businessCommission(s.range, customOf(), 'retail').delta, data.compareLabel) },
        { t: '订单数（单）', v: K().intFmt(data.retail.orders), f: K().deltaHtml(data.retailDelta.orders, data.compareLabel, { unit: '单' }) },
        { t: '交易人数（人）', v: K().intFmt(data.retail.users), f: K().deltaHtml(data.retailDelta.users, data.compareLabel, { unit: '人' }) },
        { t: '客单价（元）', v: K().moneyFmt(data.retail.aov), f: K().deltaHtml(data.retailDelta.aov, data.compareLabel) },
        { t: '有成交天数（天）', v: K().intFmt(data.retail.days) },
        { t: '本期最近成交日', v: K().textFmt(data.retail.last) }
      ], 3);
      chartTitle = '营业额趋势（元）';
      rankChips = [{ id: 'paid', name: '营业额' }, { id: 'orders', name: '订单数' }, { id: 'users', name: '交易人数' }, { id: 'commission', name: '佣金' }];
      if (rankKey === 'commission') {
        var retailRanked = data.rank.rows.map(function (r) {
          var c = D().businessCommission(s.range, customOf(), 'retail', r.id);
          return Object.assign({}, r, { value: c.total, delta: c.delta });
        });
        retailRanked.sort(function (a, b) {
          var pa = a.paused ? 1 : 0;
          var pb = b.paused ? 1 : 0;
          if (pa !== pb) return pa - pb;
          if (a.value == null) return b.value == null ? 0 : 1;
          if (b.value == null) return -1;
          return b.value - a.value || String(a.id).localeCompare(String(b.id));
        });
        data.rank = { rows: retailRanked, key: 'commission', label: '佣金', money: true };
      }
    } else {
      note = '佣金按本期支付订单关联，不含运费。';
      body = K().grid([
        { t: '商品支付金额（元）', v: K().moneyFmt(data.proxy.goods), f: K().deltaHtml(data.proxyDelta.goods, data.compareLabel) },
        { t: '代采佣金（元）', v: K().moneyFmt(D().businessCommission(s.range, customOf(), 'proxy').total), f: K().deltaHtml(D().businessCommission(s.range, customOf(), 'proxy').delta, data.compareLabel) },
        { t: '进货支付总额（元）', v: K().moneyFmt(data.proxy.total), f: K().deltaHtml(data.proxyDelta.total, data.compareLabel) },
        { t: '订单数（单）', v: K().intFmt(data.proxy.orders), f: K().deltaHtml(data.proxyDelta.orders, data.compareLabel) },
        { t: '进货天数（天）', v: K().intFmt(data.proxy.days) },
        { t: '平均进货间隔', v: K().intervalFmt(data.proxy.interval) },
        { t: '最近一次进货（全部历史）', v: K().textFmt(data.historyLastPurchase), wide: true }
      ], 3);
      chartTitle = '商品支付金额趋势（元）';
      rankChips = [{ id: 'goods', name: '商品金额' }, { id: 'total', name: '进货总额' }, { id: 'orders', name: '订单数' }, { id: 'commission', name: '佣金' }];
      if (rankKey === 'commission') {
        var proxyRanked = data.rank.rows.map(function (r) {
          var c = D().businessCommission(s.range, customOf(), 'proxy', r.id);
          return Object.assign({}, r, { value: c.total, delta: c.delta });
        });
        proxyRanked.sort(function (a, b) {
          if (a.value == null) return b.value == null ? 0 : 1;
          if (b.value == null) return -1;
          return b.value - a.value;
        });
        data.rank = { rows: proxyRanked, key: 'commission', label: '代采佣金', money: true };
      }
    }
    document.getElementById('dcMain').innerHTML =
      rangeBlock() +
      '' +
      '<section class="sa-dc-panel">' + block('', '', '<p class="sa-dc-note">' + note + '</p>' + body + K().chartBox(chartTitle)) + '</section>' +
      block('门店排行 · ' + data.rank.label, '', (rankChips.length ? chips(rankChips, data.rank.key, 'rank') : '') + rankRows(data.rank, rankLinkTab)) +
      '<a class="bd-business-entry" href="' + storeListHref() + '"><strong>查看门店列表</strong><span aria-hidden="true">›</span></a>';
    paintRanges();
    setCaption(data);
    K().drawChart(tab === 'overview' ? D().storesView(s.range, customOf(), 'retail', 'paid').trend : data.trend);
  }

  function storeBackHref() {
    var ret = routeParams.get('returnTo');
    if (ret === 'stores' || ret === 'store-list') return backHref(api.href('biz-bd-stores.html', { store: '' }));
    return backHref(centerHref('stores'));
  }

  function renderStore() {
    var s = st();
    var tab = 'retail';
    var storeId = s.store;
    if (window.StoreAppBizSession && StoreAppBizSession.canonicalizeStoreId) {
      storeId = StoreAppBizSession.canonicalizeStoreId(storeId) || storeId;
      if (storeId !== s.store) api.update({ store: storeId });
    }
    var data = D().storeView(s.range, customOf(), storeId, tab);
    var title = data.name || (data.blocked === 'missing' || data.blocked === 'unknown' ? '无法查看门店' : '门店');
    var paused = !data.blocked && storePaused(data);
    nav(title, storeBackHref(), { paused: paused });
    if (data.blocked) {
      var hist = childHref('biz-bd-commission-list.html', {
        scope: 'history',
        store: data.blocked === 'history' ? data.id : '',
        tab: '',
        dim: 'pay'
      });
      var msg =
        data.blocked === 'history'
          ? '这家门店已经不在当前负责范围里，不能再看它的完整经营数据。以前记在本人名下的佣金仍可查看。'
          : data.blocked === 'missing'
            ? '未指定门店，无法查看经营数据。'
            : data.blocked === 'unknown'
              ? '无法识别该门店，或不在可查看范围内。'
              : '这家门店不在本人可看的统计范围里。';
      document.getElementById('dcMain').innerHTML =
        '<section class="sa-dc-block"><p class="sa-dc-note">' +
        msg +
        '</p>' +
        (data.blocked === 'history'
          ? '<a class="sa-dc-link" href="' + hist + '">只看本人历史佣金</a><br>'
          : '') +
        '<a class="sa-dc-link" href="' +
        storeBackHref() +
        '">返回门店列表</a></section>';
      setCaption(data);
      return;
    }
    var body = tab === 'retail'
      ? K().grid([
          { t: '营业额（元）', v: K().moneyFmt(data.retail.paid), f: K().deltaHtml(data.retailDelta.paid, data.compareLabel) },
          { t: '订单数（单）', v: K().intFmt(data.retail.orders), f: K().deltaHtml(data.retailDelta.orders, data.compareLabel, { unit: '单' }) },
          { t: '交易人数（人）', v: K().intFmt(data.retail.users), f: K().deltaHtml(data.retailDelta.users, data.compareLabel, { unit: '人' }) },
          { t: '客单价（元）', v: K().moneyFmt(data.retail.aov) },
          { t: '有成交天数（天）', v: K().intFmt(data.retail.days) },
          { t: '本期最近成交日', v: K().textFmt(data.retail.last) },
          { t: '最近一次成交（全部历史）', v: K().textFmt(data.historyLastRetail), wide: true }
        ], 3)
      : K().grid([
          { t: '商品支付金额（元）', v: K().moneyFmt(data.proxy.goods), f: K().deltaHtml(data.proxyDelta.goods, data.compareLabel) },

          { t: '进货支付总额（元）', v: K().moneyFmt(data.proxy.total), f: K().deltaHtml(data.proxyDelta.total, data.compareLabel) },
          { t: '订单数（单）', v: K().intFmt(data.proxy.orders) },

          { t: '进货天数（天）', v: K().intFmt(data.proxy.days) },
          { t: '平均进货间隔', v: K().intervalFmt(data.proxy.interval) },
          { t: '最近一次进货（全部历史）', v: K().textFmt(data.historyLastPurchase), wide: true }
        ], 3);
    document.getElementById('dcMain').innerHTML =
      rangeBlock() +
      '<section class="sa-dc-panel">' + block('', '', storeCommissionHtml(data.id, tab) + body + K().chartBox('营业额趋势（元）')) + '</section>';
    paintRanges();
    setCaption(data);
    K().drawChart(data.trend);
  }

  function renderAnalysis() {
    var s = st();
    var scope = 'all';
    var dim = s.dim === 'settle' ? 'settle' : 'pay';
    nav('佣金分析', api.href('biz-bd-center.html', { store: '' }));
    var data = D().analysis(s.range, customOf(), scope, dim);
    var stores = data.byStore.length
      ? data.byStore.slice(0, 5).map(function (r) {
          return '<div class="sa-dc-list-row"><div class="sa-dc-list-row__main"><div class="sa-dc-list-row__title">' + esc(r.name) + '</div></div><div class="sa-dc-list-amt">' + K().moneyFmt(r.amount) + '</div></div>';
        }).join('')
      : '<div class="sa-dc-empty">这个范围里还没有可计入的佣金</div>';
    var sources = data.bySource.length
      ? '<div class="sa-dc-split">' + data.bySource.map(function (r) {
          return '<div class="sa-dc-split__cell"><span>' + esc(r.name) + '</span><strong>' + K().moneyFmt(r.amount) + '</strong></div>';
        }).join('') + '</div>'
      : '<div class="sa-dc-empty">暂无来源拆分</div>';
    document.getElementById('dcMain').innerHTML =
      rangeBlock() +
      '<section class="sa-dc-block">' +
      moneyHero('佣金收入', data.total, data.delta, data.compareLabel) +
      K().grid([
        { t: '待结算佣金（元）', v: K().moneyFmt(data.pending) },
        { t: '已结算佣金（元）', v: K().moneyFmt(data.settled) }
      ], 2) +
      '</section>' +
      '<div class="sa-dc-entry"><a class="sa-dc-entry__btn" href="' + childHref('biz-bd-commission-list.html', {
        scope: scope,
        dim: dim,
        store: '',
        settle: s.settle || 'all',
        source: s.source || 'all',
        range: s.range,
        start: s.range === 'custom' ? s.start : '',
        end: s.range === 'custom' ? s.end : ''
      }) + '">查看佣金明细<span>查看</span></a></div>' +
      block('门店佣金贡献 · TOP5', '', stores) +
      block('佣金来源', '', sources) +
      block('佣金趋势', '', K().chartBox('单位：元'));
    paintRanges();
    setCaption(data);
    K().drawChart(data.trend);
  }

  function selectFilter(key, value, options, label) {
    return '<select aria-label="' + label + '" data-filter="' + key + '">' + options.map(function(o){return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + '</option>';}).join('') + '</select>';
  }

  function renderComm() {
    document.getElementById('dcHead').innerHTML = head('comm');
    var s = st();
    var scope = 'all';
    var dim = s.dim === 'settle' ? 'settle' : 'pay';
    var data = D().commissionList(s.range, customOf(), scope, dim, s.source, s.settle, s.store);
    var eligibleStores = D().stores().filter(function (store) { return !K().isTestName(store.name); });
    var rows = data.rows.length ? data.rows.map(function (r) {
      var open = openId === r.id;
      var when = dim === 'settle' ? (r.settleAt || '—') : r.pay;
      var detail =
        '<div class="sa-dc-list-row__detail">订单 ' + esc(r.id) + '<br>支付 ' + esc(r.pay) +
        '<br>商品 ' + esc(r.goods) +
        '<br>佣金 ' + K().moneyFmt(r.amount) +
        (r.clawback ? '（原佣金 ' + K().moneyFmt(r.gross) + '，退款冲回 ' + K().moneyFmt(r.clawback) + (r.clawbackAt ? '，冲回时间 ' + esc(r.clawbackAt) : '') + '）' : '') +
        '<br>结算状态 ' + esc(r.settle || '—') +
        '<br>结算单创建 ' + esc(r.settleAt || '—') +
        (r.history
          ? '<br>这是历史佣金对账摘要，不能打开该门店的完整成交。'
          : '<br><a class="sa-dc-link" href="' + childHref('biz-bd-store.html', { store: r.storeId, tab: 'retail' }) + '">查看该店当前业务</a>') +
        '</div>';
      return '<button type="button" class="sa-dc-list-row' + (open ? ' is-open' : '') + '" data-row="' + esc(r.id) + '"><div class="sa-dc-list-row__main"><div class="sa-dc-list-row__title">' + esc(r.storeName) + ' · ' + esc(r.id) + '</div><div class="sa-dc-list-row__meta">' + esc(r.source) + ' · ' + esc(r.settle || '—') + ' · ' + esc(when) + '</div></div><div class="sa-dc-list-amt">' + K().moneyFmt(r.amount) + '</div>' + (open ? detail : '') + '</button>';
    }).join('') : '<div class="sa-dc-empty">当前日期及筛选条件下暂无佣金<br><button type="button" data-reset-commission>查看近30天全部佣金</button></div>';
    document.getElementById('dcMain').innerHTML =
      '' +
      '<section class="sa-dc-block">' + K().grid([
        { t: '合计（元）', v: K().moneyFmt(data.total) },
        { t: '待结算（元）', v: K().moneyFmt(data.pending) },
        { t: '已结算（元）', v: K().moneyFmt(data.settled) }
      ], 3) + '</section>' +
      '<div class="bd-compact-filters bd-compact-filters--status">' +
      selectFilter('settle',s.settle || 'all',[['all','全部状态']].concat(Array.from(new Set(D().commissionList(s.range, customOf(), scope, dim, s.source, 'all', s.store).rows.map(function(r){return r.settle;}).filter(Boolean))).map(function(v){return [v,v];})),'结算状态') +
      selectFilter('store', s.store || '', [['', '全部门店']].concat(eligibleStores.map(function (store) { return [store.id, store.name]; })), '选择门店') + '</div>' +
      '<section class="sa-dc-block">' + rows + '</section>';
    paintRanges();
    setCaption(data);
  }

  function render() {
    if (page === 'overview') {
      var route = new URL(location.href);
      route.searchParams.set('group', dcGroup);
      route.searchParams.delete('section');
      history.replaceState(null, '', route.pathname + route.search + route.hash);
      if (dcGroup === 'commission') renderAnalysis();
      else renderStores();
      var headEl=document.getElementById('dcHead');
      headEl.innerHTML='<div class="sa-dc-head__row"><a class="sa-dc-head__back" href="' + WORKBENCH + '" aria-label="返回工作台">' + BACK_SVG + '</a><h1 class="bd-page-title">BD经营</h1><button class="sa-dc-tip-btn" data-tip aria-label="指标说明">' + HELP_SVG + '</button></div>';
      var main=document.getElementById('dcMain');
      var oldRange=main.querySelector('#dcRanges');
      if(!oldRange) main.insertAdjacentHTML('afterbegin',rangeBlock());
      headEl.insertAdjacentHTML('beforeend','<div class="bd-group-tabs"><button data-group="stores" class="'+(dcGroup==='stores'?'is-active':'')+'">门店数据</button><button data-group="commission" class="'+(dcGroup==='commission'?'is-active':'')+'">佣金数据</button></div>');
      paintRanges();
      var info=D().overview(st().range,customOf()); setCaption(info);
    }
    else if (storeListPage) renderStoreList();
    else if (page === 'stores') renderStores();
    else if (page === 'store') renderStore();
    else if (page === 'analysis') renderAnalysis();
    else { renderComm(); var header=document.getElementById('dcHead'); var main=document.getElementById('dcMain'); ['dcRanges','dcPeriod'].reverse().forEach(function(id){var el=document.getElementById(id);if(el) main.insertBefore(el, main.firstChild);}); }
    addMetricTips();
  }

  function addMetricTips() {
    document.querySelectorAll('#dcMain .sa-dc-metric__t').forEach(function (label) {
      if (label.querySelector('[data-metric-tip]')) return;
      var name = label.textContent.trim();
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sa-dc-metric-tip';
      btn.setAttribute('data-metric-tip', name); btn.setAttribute('aria-label', name + '指标说明'); btn.textContent = 'ⓘ'; label.appendChild(btn);
    });
  }
  function tipText() {
    var t = D().tips;
    if (page === 'analysis' || page === 'comm' || (page === 'overview' && dcGroup === 'commission')) return t.commission;
    if (page === 'stores' || page === 'store' || (page === 'overview' && dcGroup === 'stores')) {
      if (storesTabOf(st().tab) === 'overview') return t.overview + '\n\n' + t.retail;
      return t.retail;
    }
    return t.overview + '\n\n' + t.commission;
  }
  function openCustom() {
    var s = st();
    var sheet = document.getElementById('dcRangeSheet');
    document.getElementById('dcCustomStart').value = s.start || K().DEMO_TODAY;
    document.getElementById('dcCustomEnd').value = s.end || K().DEMO_TODAY;
    document.getElementById('dcCustomStart').max = K().DEMO_TODAY;
    document.getElementById('dcCustomEnd').max = K().DEMO_TODAY;
    document.getElementById('dcCustomErr').hidden = true;
    sheet.hidden = false;
  }

  function bind() {
    document.getElementById('dcRoot').addEventListener('change', function(e){
      var key=e.target.getAttribute('data-filter');
      if(!key) return;
      if (key === 'list-store') { listStoreFilter = e.target.value; render(); return; }
      if (key === 'list-pause') { listPauseFilter = e.target.value; render(); return; }
      if (key === 'store' || key === 'source') { var change = { settle: 'all' }; change[key] = e.target.value; api.update(change); render(); return; }
      var patch={}; patch[key]=e.target.value;
      api.update(patch); render();
    });

    document.getElementById('dcRoot').addEventListener('click', function (e) {
      if (e.target.closest('[data-reset-commission]')) { api.update({range:'30d',settle:'all',source:'all',store:''}); render(); return; }
      var group=e.target.closest('[data-group]');
      if(group){dcGroup=group.getAttribute('data-group');render();return;}
      var range = e.target.closest('[data-range]');
      if (range) {
        var id = range.getAttribute('data-range');
        if (id === 'custom') openCustom();
        else api.update({ range: id });
        render();
        return;
      }
      var tab = e.target.closest('[data-tab]');
      if (tab) {
        var nextTab = tab.getAttribute('data-tab');
        var patch = { tab: nextTab };
        if (nextTab === 'overview') patch.rank = 'commission';
        else if (nextTab === 'retail') patch.rank = 'paid';
        else if (nextTab === 'proxy') patch.rank = 'goods';
        api.update(patch);
        render();
        return;
      }
      var scope = e.target.closest('[data-scope]');
      if (scope) {
        api.update({ scope: scope.getAttribute('data-scope'), store: '', settle: 'all', source: 'all', range: scope.getAttribute('data-scope') === 'history' ? '30d' : st().range });
        render();
        return;
      }
      var dim = e.target.closest('[data-dim]');
      if (dim) {
        api.update({ dim: dim.getAttribute('data-dim') });
        render();
        return;
      }
      var rank = e.target.closest('[data-rank]');
      if (rank) {
        api.update({ rank: rank.getAttribute('data-rank') });
        render();
        return;
      }
      var source = e.target.closest('[data-source]');
      if (source) {
        api.update({ source: source.getAttribute('data-source') });
        render();
        return;
      }
      var settle = e.target.closest('[data-settle]');
      if (settle) {
        api.update({ settle: settle.getAttribute('data-settle') });
        render();
        return;
      }
      var row = e.target.closest('[data-row]');
      if (row && !e.target.closest('a')) {
        var id = row.getAttribute('data-row');
        openId = openId === id ? '' : id;
        render();
        return;
      }
      var metricTip = e.target.closest('[data-metric-tip]');
      if (metricTip) {
        var name = metricTip.getAttribute('data-metric-tip');
        var detail = /客单价/.test(name) ? '营业额 ÷ 交易人数；没有交易人数时显示—。' : /交易人数/.test(name) ? '按消费者去重，同一人跨负责门店只计一次。' : /订单数/.test(name) ? '订单数按支付成功统计并按单去重，子单和包裹不另计。' : /营业额/.test(name) ? D().tips.retail : tipText();
        document.getElementById('dcSheetTitle').textContent = name; document.getElementById('dcSheetBody').textContent = detail; document.getElementById('dcSheet').hidden = false; return;
      }
      if (e.target.closest('[data-tip]')) {
        document.getElementById('dcSheetTitle').textContent = '指标说明';
        document.getElementById('dcSheetBody').textContent = tipText();
        document.getElementById('dcSheet').hidden = false;
        return;
      }
      if (e.target.closest('[data-close-sheet]') || e.target.id === 'dcSheet') document.getElementById('dcSheet').hidden = true;
      if (e.target.closest('[data-close-range]') || e.target.id === 'dcRangeSheet') document.getElementById('dcRangeSheet').hidden = true;
    });
    document.getElementById('dcCustomApply').addEventListener('click', function () {
      var a = document.getElementById('dcCustomStart').value;
      var b = document.getElementById('dcCustomEnd').value;
      var err = document.getElementById('dcCustomErr');
      if (!a || !b || a > b) {
        err.hidden = false;
        err.textContent = '请选择有效的开始和结束日期';
        return;
      }
      api.update({ range: 'custom', start: a, end: b });
      document.getElementById('dcRangeSheet').hidden = true;
      render();
    });
  }

  function sheets() {
    return '<div class="sa-rpt-sheet" id="dcSheet" hidden><div class="sa-rpt-sheet__panel" role="dialog"><div class="sa-rpt-sheet__hd"><strong id="dcSheetTitle">指标说明</strong><button type="button" class="sa-rpt-sheet__close" data-close-sheet aria-label="关闭">×</button></div><div id="dcSheetBody" class="sa-rpt-sheet__body"></div></div></div>' +
      '<div class="sa-rpt-sheet sa-rpt-sheet--time" id="dcRangeSheet" hidden><div class="sa-rpt-sheet__panel" role="dialog"><div class="sa-rpt-sheet__hd"><strong>自定义日期</strong><button type="button" class="sa-rpt-sheet__close" data-close-range aria-label="关闭">×</button></div><div class="sa-rpt-custom"><div class="sa-rpt-custom__row"><label class="sa-rpt-custom__field"><span>开始</span><input type="date" id="dcCustomStart"></label><span class="sa-rpt-custom__sep">至</span><label class="sa-rpt-custom__field"><span>结束</span><input type="date" id="dcCustomEnd"></label></div><p class="sa-rpt-custom__err" id="dcCustomErr" hidden></p><button type="button" class="sa-rpt-custom__btn" id="dcCustomApply">确定</button></div></div></div>';
  }

  function boot() {
    api = K().createState('sa_bd_dc_v1');
    var defaults = { range: 'today', tab: 'retail', scope: 'current', rank: 'paid' };
    if (page === 'comm' || page === 'analysis') defaults.tab = '';
    if (page === 'store') defaults.tab = 'retail';
    api.load(defaults);
    var legacySection = routeParams.get('section');
    if (page === 'overview' && dcGroup === 'stores' && (legacySection === 'retail' || legacySection === 'proxy' || legacySection === 'overview' || legacySection === 'business')) {
      api.update({ tab: legacySection === 'business' ? 'retail' : legacySection });
    }
    /* 门店数据首页默认零售：7 指标 + 排行四项。 */
    if (page === 'overview' && dcGroup === 'stores') {
      var rank = routeParams.get('rank');
      var ranksOk = { paid: 1, orders: 1, users: 1, commission: 1 };
      api.update({
        store: '',
        tab: routeParams.get('tab') === 'overview' ? 'overview' : (routeParams.get('tab') === 'proxy' ? 'proxy' : 'retail'),
        rank: ranksOk[rank] ? rank : 'paid'
      });
    }
    if (page === 'analysis') {
      location.replace(centerHref('commission'));
      return;
    }
    var root = document.getElementById('dcRoot');
    var top = page === 'overview' || page === 'comm';
    root.innerHTML = (top ? '<div class="sa-dc-head" id="dcHead"></div>' : '<header class="sa-rpt-nav" id="dcNav"></header>') + '<div class="sa-rpt-scroll" id="dcMain"></div>' + sheets();
    bind();
    render();
    mountBdPauseDemo();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

window.addEventListener("storage", function(e){ if(e.key === "lferp_store_disabled_v1") window.location.reload(); });
