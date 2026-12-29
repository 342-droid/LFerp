/* 代偿管理：代偿单、担保代偿台账。是否在保、是否触发代偿看付款单。 */
(function () {
    var Vue = OctopusPrototype.Vue;
    var ref = Vue.ref;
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
        var tab = params.get('tab') || (window.location.hash || '').replace('#', '');
        if (tab === 'ledger') return 'ledger';
        return 'ticket';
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
                auto: !!ticket.auto,
                arrearsDate: ticket.arrearsDate || '',
                createdAt: ticket.createdAt || '',
                paidAt: ticket.paidAt || '',
                approver: ticket.approver || '',
                payResult: ticket.rejectReason || ticket.failReason || ticket.closeReason || ticket.payResult || ''
            };
        });
    }

    function ledgerRows() {
        return (api.ledgerRows() || []).map(function (row) {
            return {
                id: row.id,
                code: row.code,
                ledger: row.ledger,
                demandCode: row.demandCode,
                payerName: row.payerName,
                payeeName: row.payeeName,
                amount: row.amount,
                payWay: row.payWay,
                status: row.status,
                storeName: row.storeName
            };
        });
    }

    OctopusPrototype.mount({
        setup: function () {
            var tab = ref(currentTab());
            var slots = {
                ledger: 'cell-ledger',
                ticketno: 'cell-ticketno',
                demand: 'cell-demand',
                status: 'cell-status',
                ledgerno: 'cell-ledgerno',
                ledgerstatus: 'cell-ledgerstatus'
            };

            var ticketColumns = [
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
                { dataIndex: 'approver', title: '审批记录', minWidth: 110, formatter: function (row) { return show(row.approver === '系统自动审批' ? '系统审批' : row.approver); } },
                { dataIndex: 'payResult', title: '划款结果', minWidth: 160, formatter: function (row) { return show(row.payResult); } }
            ];

            var ledgerColumns = [
                { dataIndex: 'code', title: '台账号', minWidth: 140, slot: 'cell-ledgerno', search: { control: 'input' } },
                { dataIndex: 'ledger', title: '付款单号', minWidth: 140, slot: 'cell-ledger', search: { control: 'input' } },
                { dataIndex: 'demandCode', title: '需求单号', minWidth: 120, slot: 'cell-demand', search: { control: 'input' } },
                { dataIndex: 'payerName', title: '付款方', minWidth: 160, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                { dataIndex: 'payeeName', title: '收款方', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                { dataIndex: 'amount', title: '金额', minWidth: 110, align: 'right', formatter: function (row) { return yuan(row.amount); } },
                { dataIndex: 'payWay', title: '方式', minWidth: 110 },
                {
                    dataIndex: 'status',
                    title: '状态',
                    minWidth: 100,
                    slot: 'cell-ledgerstatus',
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: [
                            { label: '已结款', value: '已结款' }
                        ]
                    }
                }
            ];

            function requestTicket(params) {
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

            function requestLedger(params) {
                var matched = ledgerRows().filter(function (row) {
                    if (!includesText(row.code, params.code)) return false;
                    if (!includesText(row.ledger, params.ledger)) return false;
                    if (!includesText(row.demandCode, params.demandCode)) return false;
                    if (!includesText(row.payerName, params.payerName)) return false;
                    if (!includesText(row.payeeName, params.payeeName)) return false;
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

            function openPayDetail(row) {
                if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openDetail === 'function') {
                    window.RbtGuaranteeUi.openDetail(row && (row.ledger || row.demandCode || row.code));
                }
            }

            function openTicket(row) {
                if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openTicketDetail === 'function') {
                    window.RbtGuaranteeUi.openTicketDetail(row && (row.id || row.code));
                    return;
                }
                openPayDetail(row);
            }

            function setTab(next) {
                tab.value = next === 'ledger' ? 'ledger' : 'ticket';
                var url = tab.value === 'ticket' ? window.location.pathname : ('?tab=' + tab.value);
                if (window.history && window.history.replaceState) {
                    window.history.replaceState(null, '', url);
                }
            }

            return {
                tab: tab,
                slots: slots,
                ticketColumns: ticketColumns,
                ledgerColumns: ledgerColumns,
                requestTicket: requestTicket,
                requestLedger: requestLedger,
                ticketType: ticketType,
                openDetail: openPayDetail,
                openTicket: openTicket,
                setTab: setTab
            };
        }
    }, '#rbtGuaManageApp', {
        services: {},
        warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
        permissions: [],
        layoutDensity: 'default'
    });
})();
