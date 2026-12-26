/* 担保付款单、担保每日欠款：列表筛选、分页、查看与付款单同一套交互。 */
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

    function ticketType(status) {
        if (status === '已代偿') return 'success';
        if (status === '异常付款' || status === '已驳回') return 'danger';
        if (status === '待审批' || status === '待划款') return 'warning';
        return 'info';
    }

    function settleType(status) {
        if (status === '已结款') return 'success';
        if (status === '结款失败') return 'danger';
        if (status === '在途') return 'warning';
        return '';
    }

    function openPayDetail(row) {
        if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openDetail === 'function') {
            window.RbtGuaranteeUi.openDetail(row && (row.ledger || row.code));
        }
    }

    function openDailyDetail(row) {
        if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.openDailyDetail === 'function') {
            window.RbtGuaranteeUi.openDailyDetail(row);
        }
    }

    function payRows() {
        return api.snapshot().orders.map(function (pack) {
            var order = pack.order;
            var book = pack.book;
            return {
                ledger: order.ledger,
                code: order.code,
                installmentName: order.installmentName,
                storeCode: order.storeCode,
                storeName: order.storeName,
                guarantorStoreCode: order.guarantorStoreCode,
                guarantorStoreName: order.guarantorStoreName,
                traderName: order.traderName,
                repayLabel: order.repayLabel,
                amount: order.amount,
                repaid: book.repaid,
                arrears: book.arrears,
                streak: book.streak,
                ticketStatus: pack.ticket ? pack.ticket.status : ''
            };
        });
    }

    function mountPay() {
        if (!document.getElementById('rbtGuaPayApp')) return;
        OctopusPrototype.mount({
            setup: function () {
                var slots = { ledger: 'cell-ledger', code: 'cell-code', ticket: 'cell-ticket' };
                var columns = [
                    { dataIndex: 'ledger', title: '付款单号', minWidth: 168, slot: 'cell-ledger', search: { control: 'input' } },
                    { dataIndex: 'code', title: '需求单号', minWidth: 140, slot: 'cell-code', search: { control: 'input' } },
                    { dataIndex: 'installmentName', title: '产品', minWidth: 140, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.installmentName); } },
                    { dataIndex: 'storeCode', title: '被担保门店编码', minWidth: 140 },
                    { dataIndex: 'storeName', title: '被担保门店', minWidth: 160, align: 'left', search: { control: 'input' } },
                    { dataIndex: 'guarantorStoreName', title: '担保门店', minWidth: 160, align: 'left', search: { control: 'input' } },
                    { dataIndex: 'traderName', title: '贸易商', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.traderName); } },
                    {
                        dataIndex: 'repayLabel',
                        title: '还款方式',
                        minWidth: 110,
                        search: {
                            control: 'select',
                            placeholder: '请选择',
                            options: [
                                { label: '渠道比例', value: '渠道比例' },
                                { label: '金额阶梯', value: '金额阶梯' }
                            ]
                        }
                    },
                    { dataIndex: 'amount', title: '应付总额', minWidth: 120, align: 'right', formatter: function (row) { return yuan(row.amount); } },
                    { dataIndex: 'repaid', title: '累计还款', minWidth: 120, align: 'right', formatter: function (row) { return yuan(row.repaid); } },
                    { dataIndex: 'arrears', title: '欠款', minWidth: 110, align: 'right', formatter: function (row) { return yuan(row.arrears); } },
                    { dataIndex: 'streak', title: '连续未还清', minWidth: 110, formatter: function (row) { return row.streak + ' 天'; } },
                    {
                        dataIndex: 'ticketStatus',
                        title: '代偿',
                        minWidth: 110,
                        slot: 'cell-ticket',
                        search: {
                            control: 'select',
                            placeholder: '请选择',
                            options: [
                                { label: '未触发', value: '未触发' },
                                { label: '待审批', value: '待审批' },
                                { label: '待划款', value: '待划款' },
                                { label: '已代偿', value: '已代偿' },
                                { label: '已驳回', value: '已驳回' },
                                { label: '异常付款', value: '异常付款' },
                                { label: '已关闭', value: '已关闭' }
                            ]
                        }
                    }
                ];

                function requestRows(params) {
                    var matched = payRows().filter(function (row) {
                        if (!includesText(row.ledger, params.ledger)) return false;
                        if (!includesText(row.code, params.code)) return false;
                        if (!includesText(row.installmentName, params.installmentName)) return false;
                        if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                        if (!includesText(row.guarantorStoreName, params.guarantorStoreName) && !includesText(row.guarantorStoreCode, params.guarantorStoreName)) return false;
                        if (!includesText(row.traderName, params.traderName)) return false;
                        if (!blank(params.repayLabel) && row.repayLabel !== params.repayLabel) return false;
                        if (params.ticketStatus === '未触发') return !row.ticketStatus;
                        if (!blank(params.ticketStatus) && row.ticketStatus !== params.ticketStatus) return false;
                        return true;
                    });
                    return Promise.resolve(paginate(matched, params));
                }

                return {
                    slots: slots,
                    columns: columns,
                    requestRows: requestRows,
                    ticketType: ticketType,
                    openDetail: openPayDetail
                };
            }
        }, '#rbtGuaPayApp', {
            services: {},
            warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
            permissions: [],
            layoutDensity: 'default'
        });
    }

    function mountDaily() {
        if (!document.getElementById('rbtGuaDailyApp')) return;
        OctopusPrototype.mount({
            setup: function () {
                var slots = { ledger: 'cell-ledger', code: 'cell-code', status: 'cell-status' };
                var columns = [
                    { dataIndex: 'date', title: '日期', minWidth: 120, search: { control: 'input' } },
                    { dataIndex: 'storeName', title: '门店', minWidth: 150, align: 'left', search: { control: 'input' } },
                    { dataIndex: 'storeCode', title: '门店编码', minWidth: 120 },
                    { dataIndex: 'guarantorStoreName', title: '担保门店', minWidth: 150, align: 'left', search: { control: 'input' }, formatter: function (row) { return show(row.guarantorStoreName); } },
                    { dataIndex: 'ledger', title: '付款单号', minWidth: 140, slot: 'cell-ledger', search: { control: 'input' } },
                    { dataIndex: 'demandCode', title: '需求单号', minWidth: 120, slot: 'cell-code', search: { control: 'input' } },
                    { dataIndex: 'installmentName', title: '产品', minWidth: 140, align: 'left', showOverflowTooltip: true, formatter: function (row) { return show(row.installmentName); } },
                    { dataIndex: 'payNo', title: '付款子单号', minWidth: 160, search: { control: 'input' } },
                    {
                        dataIndex: 'settleStatus',
                        title: '结款状态',
                        minWidth: 110,
                        slot: 'cell-status',
                        search: {
                            control: 'select',
                            placeholder: '请选择',
                            options: [
                                { label: '在途', value: '在途' },
                                { label: '已结款', value: '已结款' },
                                { label: '结款失败', value: '结款失败' }
                            ]
                        }
                    },
                    { dataIndex: 'payerName', title: '付款方', minWidth: 150, align: 'left', search: { control: 'input' } },
                    { dataIndex: 'payeeName', title: '收款方名称', minWidth: 180, align: 'left', search: { control: 'input' } },
                    {
                        dataIndex: 'payWay',
                        title: '支付方式',
                        minWidth: 110,
                        search: {
                            control: 'select',
                            placeholder: '请选择',
                            options: [
                                { label: '自动扣款', value: '自动扣款' },
                                { label: '手动付款', value: '手动付款' },
                                { label: '担保代偿', value: '担保代偿' }
                            ]
                        }
                    },
                    { dataIndex: 'due', title: '应付', minWidth: 110, align: 'right', formatter: function (row) { return yuan(row.due); } },
                    { dataIndex: 'actual', title: '实付', minWidth: 110, align: 'right', formatter: function (row) { return yuan(row.actual); } },
                    { dataIndex: 'arrears', title: '欠款', minWidth: 110, align: 'right', formatter: function (row) { return yuan(row.arrears); } }
                ];

                function requestRows(params) {
                    var matched = (api.dailyRows() || []).filter(function (row) {
                        if (!includesText(row.date, params.date)) return false;
                        if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                        if (!includesText(row.guarantorStoreName, params.guarantorStoreName) && !includesText(row.guarantorStoreCode, params.guarantorStoreName)) return false;
                        if (!includesText(row.ledger, params.ledger)) return false;
                        if (!includesText(row.demandCode, params.demandCode)) return false;
                        if (!includesText(row.payNo, params.payNo)) return false;
                        if (!blank(params.settleStatus) && row.settleStatus !== params.settleStatus) return false;
                        if (!includesText(row.payerName, params.payerName)) return false;
                        if (!includesText(row.payeeName, params.payeeName)) return false;
                        if (!blank(params.payWay) && row.payWay !== params.payWay) return false;
                        return true;
                    });
                    return Promise.resolve(paginate(matched, params));
                }

                return {
                    slots: slots,
                    columns: columns,
                    requestRows: requestRows,
                    settleType: settleType,
                    openDetail: openPayDetail,
                    openDailyDetail: openDailyDetail
                };
            }
        }, '#rbtGuaDailyApp', {
            services: {},
            warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
            permissions: [],
            layoutDensity: 'default'
        });
    }

    mountPay();
    mountDaily();
})();
