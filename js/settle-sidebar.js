/* 财务侧栏：结算中心（策略、清分、结算、回退）与代采开票、对账单确认并列。 */
(function () {
    var wp = window.wmsPath || { page: function (f) { return f; }, asset: function (r) { return r; } };
    var currentPage = String(window.location.pathname.split('/').pop() || '').replace(/\.html$/i, '');
    var onReconcile = currentPage === 'mdm_aftersale_reconcile';
    if (currentPage === 'mdm_settle_fee_config' || currentPage === 'mdm_settle_freight_config') {
        window.location.replace(wp.page('mdm_order_freight_config.html'));
        return;
    }
    var names = {
        policy: '策略管理',
        summary: '清分汇总',
        ledger: '清分台账',
        supplier: '供应商结算',
        carrier: '承运商结算',
        commission: '佣金清算',
        compensation: '补偿结款',
        clawback: '结算后回退'
    };
    var params = new URLSearchParams(window.location.search);
    var view = params.get('view') || 'summary';
    if (!onReconcile && view === 'exception') {
        window.location.replace(wp.page('mdm_settle_index.html') + '?view=ledger&tab=exception');
        return;
    }
    if (!names[view]) view = 'summary';
    var onInvoice = currentPage === 'mdm_settle_purchase_invoice';
    var centerItems = Object.keys(names).map(function (key) {
        return '<li><a' + (!onInvoice && !onReconcile && view === key ? ' class="active"' : '') +
            ' href="' + wp.page('mdm_settle_index.html') + '?view=' + key + '">' +
            names[key] + '</a></li>';
    }).join('');
    var items = '<li class="menu-item">' +
        '<a href="#" class="menu-link" onclick="toggleSubmenu(this); return false;">' +
        '<span>结算中心</span><button type="button" class="menu-toggle">▼</button></a>' +
        '<ul class="submenu expanded">' + centerItems + '</ul></li>' +
        '<li class="menu-item"><a class="menu-link' + (onInvoice ? ' active' : '') +
        '" href="' + wp.page('mdm_settle_purchase_invoice.html') + '">' +
        '<span>代采开票管理</span></a></li>' +
        '<li class="menu-item"><a class="menu-link' + (onReconcile ? ' active' : '') +
        '" href="' + wp.page('mdm_aftersale_reconcile.html') + '">' +
        '<span>对账单确认</span></a></li>';
    var host = document.getElementById('sidebar-container');
    if (!host) return;
    /* 平台/供应商视角改由版头组织切换，侧栏不再放门户互跳入口 */
    try {
        var orgId = localStorage.getItem('lfCurrentOrgId') || '';
        if (String(orgId).indexOf('sup-') === 0) {
            window.location.replace(
                wp.page('mdm_settle_supplier_portal.html') +
                '?view=account&supplier=' + encodeURIComponent(orgId)
            );
            return;
        }
    } catch (e) { /* ignore */ }

    host.innerHTML = '<aside class="sidebar" id="sidebar">' +
        '<div class="sidebar-header"><img src="' + wp.asset('image/冷丰图标.png') +
        '" alt="冷丰结算"><span>冷丰结算</span></div>' +
        '<ul class="sidebar-menu">' + items + '</ul></aside>';
})();
