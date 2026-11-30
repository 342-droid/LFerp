/* 丰银宝 · 供应商结算中心
 * PC：清分台账全量筛 / 供应商结算对账；App：本商家归集，时间+状态快捷，结款/清分详情可跳转 */
(function () {
  if (!window.FybOrg || !window.FybOrg.ensureSupplierModeOrRedirect()) return;
  if (!window.FybSupplierSettle || !window.FybSupplierFilters) return;

  var F = window.FybSupplierFilters;
  var org = window.FybOrg.current();
  var initTab = new URLSearchParams(location.search).get('tab');
  var state = {
    tab: initTab === 'ledger' || initTab === 'bills' || initTab === 'account' ? initTab : 'account',
    time: 'all',
    settleStatus: '全部',
    billStatus: '全部'
  };

  function displayStatus(value) {
    return String(value || '').replace(/待结算/g, '待结款').replace(/结算中/g, '结款中').replace(/已结算/g, '已结款').replace(/结算失败/g, '结款失败');
  }

  function money(v) {
    var n = Number(v);
    return isNaN(n) ? '¥' + v : '¥' + n.toFixed(2);
  }

  function tagClass(status) {
    if (status === '结算关闭') return '';
    if (/已结款|已清分|已入账/.test(status) && !/部分|异常/.test(status)) return 'is-ok';
    if (/异常|失败/.test(status)) return 'is-bad';
    return 'is-wait';
  }

  function mineLedger() {
    return window.FybSupplierSettle.listLedgerBySupplier(org.name).filter(function (x) {
      if (state.settleStatus !== '全部' && x.settleStatus !== state.settleStatus) return false;
      return F.matchTime(x.time, state.time);
    });
  }

  function mineBills() {
    return window.FybSupplierSettle.listBillsBySupplier(org.name).filter(function (x) {
      if (state.billStatus !== '全部' && x.status !== state.billStatus) return false;
      return F.matchTime(x.created, state.time);
    });
  }

  function allLedger() {
    return window.FybSupplierSettle.listLedgerBySupplier(org.name);
  }

  function renderAccount() {
    var ledger = allLedger();
    var bills = window.FybSupplierSettle.listBillsBySupplier(org.name);
    var billedLedgerIds = {};
    var pending = 0;
    var settled = 0;
    var settling = 0;
    bills.forEach(function (bill) {
      (bill.lines || []).forEach(function (line) {
        if (line.ledgerId) billedLedgerIds[String(line.ledgerId)] = true;
      });
      var paid = Number(bill.paid) || 0;
      var unpaid = Number(bill.unpaid) || 0;
      settled += paid;
      if (/部分结款|结款中|结款异常|结款失败|结算中|结算失败/.test(bill.status)) settling += unpaid;
      else if (!/结算关闭|已结款|已结算/.test(bill.status)) pending += unpaid;
    });
    ledger.forEach(function (x) {
      if (billedLedgerIds[String(x.id)] || x.billId) return;
      var n = Number(x.net) || 0;
      if (x.settleStatus === '结算关闭' || n <= 0) return;
      if (/已结款|已结算/.test(x.settleStatus)) settled += n;
      else if (/结款中|结算中|结款异常|结款失败|结算失败/.test(x.settleStatus)) settling += n;
      else pending += n;
    });
    var expected = pending + settling + settled;
    var acc = window.FybSupplierSettle.accounts[org.id] || { accountName: '—', accountNo: '—' };
    return (
      '<div class="sa-sup-summary">' +
      '<div class="sa-sup-summary__item"><span>预计结款</span><strong>' +
      money(expected) +
      '</strong></div>' +
      '<div class="sa-sup-summary__item"><span>累计已结款</span><strong>' +
      money(settled) +
      '</strong></div>' +
      '<div class="sa-sup-summary__item"><span>待结款</span><strong>' +
      money(pending) +
      '</strong></div>' +
      '<div class="sa-sup-summary__item"><span>结款中</span><strong>' +
      money(settling) +
      '</strong></div></div>' +
      '<article class="sa-sup-card">' +
      '<h3 class="sa-sup-card__name">收款账户</h3>' +
      '<div class="sa-sup-card__meta">账户名称 ' +
      acc.accountName +
      '<br>商户号 ' +
      acc.accountNo +
      '</div></article>' +
      '<article class="sa-sup-card">' +
      '<h3 class="sa-sup-card__name">结款信息</h3>' +
      '<div class="sa-sup-card__meta">起算节点与周期以供应商档案配置为准；平台改默认后，跟随平台的配置会自动同步。<br>已生成清分不变，新增清分按新配置。<br>· 订单履约确认后：整单完成日 + 结款周期；商品售后期只影响用户售后，与结款无关。<br>· 售后期结束：整单履约后取各商品售后期最大值再进结款周期，同单各行可结款时点一致。</div></article>'
    );
  }

  function filterBar(kind) {
    var html = F.timeRowHtml(state.time);
    if (kind === 'ledger') {
      html +=
        '<div class="sa-sup-filter__l2" role="tablist" aria-label="结款状态">' +
        ['全部']
          .concat(F.SETTLE_STATUSES)
          .map(function (s) {
            return F.chip(s, state.settleStatus === s, 'data-settle', displayStatus(s));
          })
          .join('') +
        '</div>';
    } else if (kind === 'bills') {
      html +=
        '<div class="sa-sup-filter__l2" role="tablist" aria-label="结款状态">' +
        ['全部']
          .concat(F.BILL_STATUSES)
          .map(function (s) {
            return F.chip(s, state.billStatus === s, 'data-bill-status');
          })
          .join('') +
        '</div>';
    }
    return '<div class="sa-sup-filter" id="saSupSettleFilter">' + html + '</div>';
  }

  function renderLedger() {
    var list = mineLedger();
    var bar = filterBar('ledger');
    if (!list.length) return bar + '<div class="sa-sup-empty">暂无清分明细</div>';
    return (
      bar +
      list
        .map(function (x) {
          return (
            '<article class="sa-sup-card sa-sup-card--tap" data-ledger-id="' +
            x.id +
            '">' +
            '<div class="sa-sup-card__row"><div class="sa-sup-card__no">' +
            '<a class="sa-sup-link" href="supplier-order-detail.html?orderNo=' +
            encodeURIComponent(x.orderNo) +
            '&from=settle" data-act="order">' +
            x.orderNo +
            '</a>' +
            '</div><span class="sa-sup-tag ' +
            tagClass(x.settleStatus) +
            '">' +
            displayStatus(x.settleStatus) +
            '</span></div>' +
            '<div class="sa-sup-card__row"><h3 class="sa-sup-card__name">' +
            x.product +
            '</h3><div class="sa-sup-card__amt">' +
            money(x.net) +
            '</div></div>' +
            '<div class="sa-sup-card__actions"><span class="sa-sup-card__time">' +
            (x.time || '—') +
            '</span><button type="button" class="sa-sup-card__act" data-act="detail">查看详情</button></div>' +
            '</article>'
          );
        })
        .join('')
    );
  }

  function renderBills() {
    var list = mineBills();
    var bar = filterBar('bills');
    if (!list.length) return bar + '<div class="sa-sup-empty">暂无结款单</div>';
    return (
      bar +
      list
        .map(function (x) {
          return (
            '<article class="sa-sup-card sa-sup-card--tap" data-bill-id="' +
            x.id +
            '">' +
            '<div class="sa-sup-card__row"><div class="sa-sup-card__no">' +
            x.id +
            '</div><span class="sa-sup-tag ' +
            tagClass(x.status) +
            '">' +
            displayStatus(x.status) +
            '</span></div>' +
            '<div class="sa-sup-card__row"><div class="sa-sup-card__meta">账期 ' +
            x.cycle +
            '<br>创建 ' +
            x.created +
            ' · ' +
            x.orders +
            ' 单' +
            (x.unpaid != null ? '<br>未付金额 ' + money(x.unpaid) : '') +
            '</div><div class="sa-sup-card__amt">' +
            money(x.net) +
            '</div></div>' +
            '<div class="sa-sup-card__actions"><button type="button" class="sa-sup-card__act" data-act="bill-detail">结款详情</button></div>' +
            '</article>'
          );
        })
        .join('')
    );
  }

  function goLedgerDetail(id) {
    window.location.href =
      'supplier-settle-ledger-detail.html?id=' + encodeURIComponent(id || '');
  }

  function goBillDetail(id) {
    window.location.href =
      'supplier-settle-bill-detail.html?id=' + encodeURIComponent(id || '');
  }

  function render() {
    var body = document.getElementById('saSupSettleBody');
    if (!body) return;
    if (state.tab === 'ledger') body.innerHTML = renderLedger();
    else if (state.tab === 'bills') body.innerHTML = renderBills();
    else body.innerHTML = renderAccount();
  }

  document.querySelector('.sa-sup-tabs').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-tab]');
    if (!btn) return;
    state.tab = btn.getAttribute('data-tab');
    document.querySelectorAll('.sa-sup-tabs__btn').forEach(function (b) {
      b.classList.toggle('is-active', b === btn);
    });
    render();
  });

  document.getElementById('saSupSettleBody').addEventListener('click', function (e) {
    var filterHost = e.target.closest('#saSupSettleFilter');
    if (filterHost) {
      var timeBtn = e.target.closest('[data-time]');
      if (timeBtn) {
        state.time = timeBtn.getAttribute('data-time');
        render();
        return;
      }
      var settleBtn = e.target.closest('[data-settle]');
      if (settleBtn) {
        state.settleStatus = settleBtn.getAttribute('data-settle');
        render();
        return;
      }
      var billStatusBtn = e.target.closest('[data-bill-status]');
      if (billStatusBtn) {
        state.billStatus = billStatusBtn.getAttribute('data-bill-status');
        render();
        return;
      }
      return;
    }
    var orderLink = e.target.closest('[data-act="order"]');
    if (orderLink) return;
    var billCard = e.target.closest('[data-bill-id]');
    if (billCard) {
      e.preventDefault();
      goBillDetail(billCard.getAttribute('data-bill-id'));
      return;
    }
    var card = e.target.closest('[data-ledger-id]');
    if (!card) return;
    e.preventDefault();
    goLedgerDetail(card.getAttribute('data-ledger-id'));
  });

  document.querySelectorAll('.sa-sup-tabs__btn').forEach(function (b) {
    b.classList.toggle('is-active', b.getAttribute('data-tab') === state.tab);
  });
  render();
})();
