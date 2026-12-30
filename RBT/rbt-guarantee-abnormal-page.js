/* 异常付款数据 · 担保代偿审批：独立页签，筛选、分页和操作按钮与付款单同一套交互。 */
(function () {
    var Vue = OctopusPrototype.Vue;
    var api = window.RbtGuaranteePay;

    function blank(value) {
        return value == null || String(value).trim() === '';
    }

    function includesText(value, query) {
        if (blank(query)) return true;
        return String(value == null ? '' : value).toLowerCase().indexOf(String(query).trim().toLowerCase()) >= 0;
    }

    function paginate(rows, params) {
        var page = Math.max(1, Number(params && params.page) || 1);
        var size = Math.max(1, Number(params && params.pageSize) || 20);
        var start = (page - 1) * size;
        return { list: rows.slice(start, start + size), total: rows.length };
    }

    function yuan(value) {
        return blank(value) && value !== 0 ? '—' : ('¥' + value);
    }

    function show(value) {
        return blank(value) ? '—' : String(value);
    }

    function currentTab() {
        var params = new URLSearchParams(window.location.search || '');
        if (params.get('tab') === 'compensate') return 'compensate';
        if ((window.location.hash || '').replace('#', '') === 'compensate') return 'compensate';
        return 'abnormal';
    }

    function applyTab(tab) {
        var abnormalPane = document.getElementById('rbtAbnormalPane');
        var approvePane = document.getElementById('rbtGuaApprovePane');
        var tabs = document.querySelectorAll('#rbtAbnormalTabs [data-abn-tab]');
        if (!abnormalPane || !approvePane) return;
        abnormalPane.hidden = tab !== 'abnormal';
        approvePane.hidden = tab !== 'compensate';
        tabs.forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-abn-tab') === tab);
        });
        window.dispatchEvent(new Event('resize'));
    }

    function bindTabs() {
        var tabs = document.getElementById('rbtAbnormalTabs');
        if (!tabs || tabs._guaBound) return;
        tabs._guaBound = true;
        tabs.addEventListener('click', function (event) {
            var btn = event.target.closest('[data-abn-tab]');
            if (!btn) return;
            var tab = btn.getAttribute('data-abn-tab') === 'compensate' ? 'compensate' : 'abnormal';
            applyTab(tab);
            var params = new URLSearchParams(window.location.search || '');
            if (tab === 'compensate') params.set('tab', 'compensate');
            else params.delete('tab');
            var query = params.toString();
            var next = query ? ('?' + query) : window.location.pathname;
            if (window.history && window.history.replaceState) {
                window.history.replaceState(null, '', next);
            }
        });
        applyTab(currentTab());
    }

    function ticketRows() {
        var snap = api.snapshot();
        var orderMap = {};
        snap.orders.forEach(function (pack) { orderMap[pack.order.ledger] = pack.order; });
        return snap.tickets.filter(function (ticket) {
            return !!ticket;
        }).map(function (ticket) {
            var order = orderMap[ticket.ledger] || {};
            return {
                id: ticket.id,
                ledger: ticket.ledger,
                demandCode: ticket.demandCode,
                storeName: order.storeName || '',
                storeCode: order.storeCode || '',
                guarantorStoreName: order.guarantorStoreName || '',
                guarantorStoreCode: order.guarantorStoreCode || '',
                amount: ticket.amount,
                streak: ticket.streak,
                status: ticket.status,
                arrearsDate: ticket.arrearsDate || '',
                createdAt: ticket.createdAt || '',
                paidAt: ticket.paidAt || '',
                approver: ticket.approver === '系统自动审批' ? '系统审批' : (ticket.approver || ''),
                payResult: ticket.rejectReason || ticket.failReason || ticket.closeReason || ticket.payResult || ''
            };
        });
    }

    function toast(text, type) {
        if (typeof window.showToast === 'function') window.showToast(text, type || 'success');
    }

    bindTabs();

    if (!document.getElementById('rbtGuaApproveApp')) return;

    OctopusPrototype.mount({
        setup: function () {
            var table = Vue.ref(null);
            var slots = {
                ticketno: 'cell-ticketno',
                ledger: 'cell-ledger',
                demand: 'cell-demand',
                status: 'cell-status'
            };
            var columns = [
                { dataIndex: 'id', title: '代偿单号', minWidth: 140, slot: 'cell-ticketno', search: { control: 'input' } },
                { dataIndex: 'ledger', title: '付款单号', minWidth: 140, slot: 'cell-ledger', search: { control: 'input' } },
                { dataIndex: 'demandCode', title: '需求单号', minWidth: 120, slot: 'cell-demand', search: { control: 'input' } },
                { dataIndex: 'storeName', title: '被担保门店', minWidth: 160, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                { dataIndex: 'guarantorStoreName', title: '担保门店', minWidth: 160, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                { dataIndex: 'amount', title: '代偿金额', minWidth: 110, align: 'right', formatter: function (row) { return yuan(row.amount); } },
                { dataIndex: 'streak', title: '连续未还清', minWidth: 110, formatter: function (row) { return row.streak + ' 天'; } },
                {
                    dataIndex: 'status',
                    title: '状态',
                    minWidth: 120,
                    slot: 'cell-status',
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: [
                            { label: '待审批', value: '待审批' },
                            { label: '待结款', value: '待结款' },
                            { label: '已代偿', value: '已代偿' },
                            { label: '已驳回', value: '已驳回' },
                            { label: '异常付款', value: '异常付款' },
                            { label: '已关闭', value: '已关闭' }
                        ]
                    }
                },
                { dataIndex: 'arrearsDate', title: '欠款所属日', minWidth: 120, formatter: function (row) { return show(row.arrearsDate); } },
                { dataIndex: 'createdAt', title: '申请日', minWidth: 160, formatter: function (row) { return show(row.createdAt); } },
                { dataIndex: 'paidAt', title: '成功日', minWidth: 160, formatter: function (row) { return show(row.paidAt); } },
                { dataIndex: 'approver', title: '审批记录', minWidth: 110, formatter: function (row) { return show(row.approver); } },
                { dataIndex: 'payResult', title: '划款结果', minWidth: 160, formatter: function (row) { return show(row.payResult); } }
            ];

            function requestRows(params) {
                var matched = ticketRows().filter(function (row) {
                    if (!includesText(row.id, params.id)) return false;
                    if (!includesText(row.ledger, params.ledger)) return false;
                    if (!includesText(row.demandCode, params.demandCode)) return false;
                    if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                    if (!includesText(row.guarantorStoreName, params.guarantorStoreName) && !includesText(row.guarantorStoreCode, params.guarantorStoreName)) return false;
                    if (!blank(params.status) && row.status !== params.status) return false;
                    return true;
                });
                return Promise.resolve(paginate(matched, params));
            }

            function ticketType(status) {
                if (status === '已代偿') return 'success';
                if (status === '异常付款' || status === '已驳回') return 'danger';
                if (status === '待审批' || status === '待结款') return 'warning';
                return 'info';
            }

            /* 待审批显示审核；异常付款显示划给贸易商；已代偿、已驳回、已关闭只查看。审批通过后系统自动结款。 */
            function canApprove(row) {
                return !!(row && row.status === '待审批');
            }

            function canPay(row) {
                return !!(row && row.status === '异常付款');
            }

            function refreshTable() {
                var tableVm = table.value;
                if (!tableVm) return;
                if (typeof tableVm.fetchData === 'function') tableVm.fetchData();
                else if (typeof tableVm.reload === 'function') tableVm.reload();
            }

            function openPayDetail(row) {
                if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openDetail === 'function') {
                    window.RbtGuaranteeUi.openDetail(row && (row.ledger || row.demandCode));
                }
            }

            function openTicket(row) {
                if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openTicketDetail === 'function') {
                    window.RbtGuaranteeUi.openTicketDetail(row && row.id, { approve: true, onDone: refreshTable });
                }
            }

            function audit(row) {
                if (!canApprove(row)) return;
                if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openAudit === 'function') {
                    window.RbtGuaranteeUi.openAudit(row && row.id, refreshTable);
                }
            }

            function pay(row) {
                if (!canPay(row)) return;
                if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openConfirm === 'function') {
                    window.RbtGuaranteeUi.openConfirm('pay', row && row.id, refreshTable);
                    return;
                }
                var issue = api.payTicket(row && row.id);
                toast(issue || '代偿已结款给贸易商', issue ? 'error' : 'success');
                refreshTable();
            }

            return {
                table: table,
                slots: slots,
                columns: columns,
                requestRows: requestRows,
                ticketType: ticketType,
                canApprove: canApprove,
                canPay: canPay,
                openDetail: openPayDetail,
                openTicket: openTicket,
                audit: audit,
                pay: pay
            };
        }
    }, '#rbtGuaApproveApp', {
        services: {},
        warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
        permissions: [],
        layoutDensity: 'default'
    });
})();
