/* 付款：贸易商付款完成后的需求。每日付款在付款详情里。 */
(function () {
    var Vue = OctopusPrototype.Vue;
    var ref = Vue.ref;
    var dataApi = window.RbtDemandData;
    var dailyApi = window.RbtDailyFulfill;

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

    function show(value) {
        return blank(value) ? '—' : String(value);
    }

    function phase(status) {
        return dailyApi && dailyApi.phaseLabel ? dailyApi.phaseLabel(status) : (status || '—');
    }

    function statusType(status) {
        if (status === '已完成') return 'success';
        if (status === '门店付款中' || status === '付款中' || status === '还款中') return 'warning';
        return '';
    }

    function yuan(value) {
        return blank(value) ? '—' : ('¥' + value);
    }

    /* 付款单展示当前已生效的结算比例。需求单发布时从产品配置抄过来，改过比例的按已生效版本。 */
    function settleRatioView(row) {
        var api = window.RbtSettleRatio;
        if (!row || row.repayMethod !== '比例付' || !api) {
            return { settleRatios: [], settleRatioTiers: [], hasRatioSubs: false };
        }
        var rules = typeof api.rulesOf === 'function' ? api.rulesOf(row) : null;
        var ratios = rules ? (rules.effectiveRatios || []) : (row.settleRatios || []);
        var tiers = rules ? (rules.effectiveTiers || []) : (row.settleRatioTiers || []);
        if (typeof api.asTiers === 'function') tiers = api.asTiers(ratios, tiers);
        return {
            settleRatios: ratios,
            settleRatioTiers: tiers,
            hasRatioSubs: (ratios || []).some(function (ratio) { return ratio && ratio.subs && ratio.subs.length; })
        };
    }

    /* 与首页付款风险同一口径：已付款金额、剩余付款额 = 总金额 − 已付款金额、日均付款额和等级。 */
    function withRisk(row) {
        var days = dailyApi && typeof dailyApi.daysOf === 'function' ? dailyApi.daysOf(row) : [];
        var risk = window.RbtRisk;
        var base = risk && typeof risk.receivableOf === 'function' ? risk.receivableOf(row) : 0;
        var fact = risk && typeof risk.assessDays === 'function'
            ? risk.assessDays(days, base, row.amount, row)
            : { actual: '', gap: '', progress: '—', baseline: '—', grade: '—' };
        if (dailyApi && typeof dailyApi.performanceFact === 'function') fact = dailyApi.performanceFact(row, fact);
        var ratioView = settleRatioView(row);
        return Object.assign({}, row, {
            fulfilledAmount: fact.actual,
            fulfillGap: fact.gap,
            fulfillProgress: fact.progress,
            fulfillBaseline: fact.baseline || '—',
            riskGrade: fact.grade,
            fulfillPhase: fact.phase || phase(row.status),
            ledgerNo: dailyApi && typeof dailyApi.ledgerNo === 'function' ? dailyApi.ledgerNo(row) : '',
            ledger: dailyApi && typeof dailyApi.ledgerNo === 'function' ? dailyApi.ledgerNo(row) : '',
            settleRatios: ratioView.settleRatios,
            settleRatioTiers: ratioView.settleRatioTiers,
            hasRatioSubs: ratioView.hasRatioSubs,
            guarantorStoreName: row.guarantorStoreName || '',
            guarantorStoreCode: row.guarantorStoreCode || '',
            arrears: fact.arrears || '',
            streak: fact.arrearsDays == null ? '' : fact.arrearsDays,
            triggerText: '',
            guaranteeOverlay: false
        });
    }

    OctopusPrototype.mount({
        setup: function () {
            var table = ref(null);
            /* 页内模板会把 v-slot 表达式转成小写，风险等级的键用 riskgrade。 */
            var slots = {
                code: 'cell-code',
                ledger: 'cell-ledger',
                status: 'cell-status',
                riskgrade: 'cell-riskGrade',
                settleratios: 'cell-settleRatios',
                triggertext: 'cell-triggerText'
            };
            var gradeOptions = [
                { label: '正常', value: '正常' },
                { label: '关注', value: '关注' },
                { label: '预警', value: '预警' },
                { label: '异常', value: '异常' }
            ];

            function productOptions() {
                var names = [];
                function add(name) {
                    var text = String(name || '').trim();
                    if (!text || names.indexOf(text) >= 0) return;
                    names.push(text);
                }
                var stored = [];
                try {
                    var raw = sessionStorage.getItem('rbt_installment_v3');
                    var list = raw ? JSON.parse(raw) : null;
                    if (Array.isArray(list)) stored = list;
                } catch (e) {}
                if (stored.length) {
                    stored.forEach(function (item) {
                        if (item && item.enabled !== false) add(item.name);
                    });
                } else {
                    ['开业铺货日结', '开业铺货加价', '开业铺货轻量', '门店形象日结', '开业运营日结'].forEach(add);
                }
                (dataApi && dataApi.list ? dataApi.list() : []).forEach(function (item) {
                    add(item && item.installmentName);
                });
                return names.map(function (name) { return { label: name, value: name }; });
            }

            var columns = [
                { dataIndex: 'ledger', title: '付款单号', minWidth: 168, search: { control: 'input' } },
                { dataIndex: 'code', title: '需求单号', minWidth: 140, search: { control: 'input' } },
                { dataIndex: 'installmentName', title: '产品', minWidth: 140, align: 'left', showOverflowTooltip: true, search: { control: 'select', options: productOptions(), placeholder: '请选择' }, formatter: function (row) { return show(row.installmentName); } },
                { dataIndex: 'storeCode', title: '门店编码', minWidth: 120 },
                { dataIndex: 'storeName', title: '门店', minWidth: 160, align: 'left', search: { control: 'input' } },
                { dataIndex: 'guarantorStoreName', title: '担保门店', minWidth: 160, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.guarantorStoreName); } },
                { dataIndex: 'traderName', title: '贸易商', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.traderName); } },
                { dataIndex: 'providerName', title: '服务商', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.providerName); } },
                { dataIndex: 'accountNameQuery', title: '收款账户名称', hideInTable: true, search: { control: 'input' } },
                { dataIndex: 'accountNoQuery', title: '收款账户', hideInTable: true, search: { control: 'input' } },
                { dataIndex: 'amount', title: '总金额', minWidth: 120, formatter: function (row) { return blank(row.amount) ? '—' : ('¥' + row.amount); } },
                { dataIndex: 'fulfilledAmount', title: '已付款金额', minWidth: 120, align: 'right', formatter: function (row) { return yuan(row.fulfilledAmount); } },
                { dataIndex: 'fulfillGap', title: '剩余付款额', minWidth: 120, align: 'right', formatter: function (row) { return yuan(row.fulfillGap); } },
                { dataIndex: 'arrears', title: '欠款', minWidth: 110, align: 'right', formatter: function (row) { return yuan(row.arrears); } },
                { dataIndex: 'streak', title: '连续未还清', minWidth: 110, formatter: function (row) { return blank(row.streak) && row.streak !== 0 ? '—' : (row.streak + ' 天'); } },
                {
                    dataIndex: 'triggerText',
                    title: '触发结果',
                    minWidth: 130,
                    slot: 'cell-triggerText',
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: [
                            { label: '未达触发', value: '未达触发' },
                            { label: '已达触发', value: '已达触发' },
                            { label: '已生成代偿单', value: '已生成代偿单' },
                            { label: '代偿单已关闭', value: '代偿单已关闭' }
                        ]
                    }
                },
                { dataIndex: 'fulfillProgress', title: '日均付款额', minWidth: 120 },
                { dataIndex: 'fulfillBaseline', title: '生效基准', minWidth: 180 },
                {
                    dataIndex: 'riskGrade',
                    title: '付款风险等级',
                    minWidth: 120,
                    search: { control: 'select', options: gradeOptions, placeholder: '请选择' }
                },
                { dataIndex: 'repayCycle', title: '结算周期', minWidth: 100, formatter: function (row) { return show(row.repayCycle); } },
                { dataIndex: 'repayMethod', title: '结算方式', minWidth: 100, formatter: function (row) { return show(row.repayMethod); } },
                { dataIndex: 'settleRatios', title: '结算比例', minWidth: 280, align: 'left' },
                {
                    dataIndex: 'status',
                    title: '付款阶段',
                    minWidth: 110,
                    search: {
                        control: 'select',
                        options: [
                            { label: '付款中', value: '门店付款中' },
                            { label: '已完成', value: '已完成' }
                        ],
                        placeholder: '请选择'
                    }
                },
                { dataIndex: 'updatedAt', title: '更新时间', minWidth: 170 }
            ];

            function payeeHit(row, field, query) {
                if (blank(query)) return true;
                var list = window.RbtDemandDetail && typeof window.RbtDemandDetail.payeesOf === 'function'
                    ? window.RbtDemandDetail.payeesOf(row)
                    : [];
                return list.some(function (account) {
                    return includesText(account && account[field], query);
                });
            }

            function overlayRows() {
                var api = window.RbtGuaranteePay;
                return api && typeof api.payListRows === 'function' ? api.payListRows() : [];
            }

            function requestRows(params) {
                var matched = (dataApi && dataApi.list ? dataApi.list() : []).filter(function (row) {
                    if (!row || !dailyApi.inPerformance(row.status)) return false;
                    if (!includesText(row.code, params.code)) return false;
                    if (!blank(params.installmentName) && row.installmentName !== params.installmentName) return false;
                    if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                    if (!includesText(row.traderName, params.traderName)) return false;
                    if (!includesText(row.providerName, params.providerName)) return false;
                    if (!payeeHit(row, 'accountName', params.accountNameQuery)) return false;
                    if (!payeeHit(row, 'accountNo', params.accountNoQuery)) return false;
                    return true;
                }).map(withRisk);
                matched = matched.concat(overlayRows().filter(function (row) {
                    if (!includesText(row.code, params.code)) return false;
                    if (!blank(params.installmentName) && row.installmentName !== params.installmentName) return false;
                    if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                    if (!includesText(row.traderName, params.traderName)) return false;
                    if (!blank(params.providerName)) return false;
                    if (!blank(params.accountNameQuery) || !blank(params.accountNoQuery)) return false;
                    return true;
                }));
                matched = matched.filter(function (row) {
                    if (!blank(params.status)) {
                        var want = params.status === '已完成' ? '已完成' : '付款中';
                        if (row.fulfillPhase !== want) return false;
                    }
                    if (!blank(params.riskGrade) && row.riskGrade !== params.riskGrade) return false;
                    if (!includesText(row.ledger, params.ledger)) return false;
                    if (!includesText(row.guarantorStoreName, params.guarantorStoreName) && !includesText(row.guarantorStoreCode, params.guarantorStoreName)) return false;
                    if (!blank(params.triggerText) && row.triggerText !== params.triggerText) return false;
                    return true;
                });
                return Promise.resolve(paginate(matched, params));
            }

            function triggerType(text) {
                if (text === '未达触发') return 'success';
                if (text === '代偿单已关闭') return 'info';
                return 'warning';
            }

            function demandItem(row) {
                return dataApi && dataApi.get ? (dataApi.get(row && row.code) || row) : row;
            }

            function overlayDemandItem(row) {
                var api = window.RbtGuaranteePay;
                if (api && typeof api.payDemandItem === 'function') {
                    return api.payDemandItem(row && (row.ledger || row.code)) || row;
                }
                return row;
            }

            function openDemand(row) {
                if (row && row.guaranteeOverlay) {
                    openDetail(row);
                    return;
                }
                var item = demandItem(row);
                if (window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    window.RbtDemandDetail.open(item);
                }
            }

            function openDetail(row) {
                var item = row && row.guaranteeOverlay ? overlayDemandItem(row) : demandItem(row);
                if (window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    window.RbtDemandDetail.open(item, { performance: true });
                }
            }

            return {
                table: table,
                slots: slots,
                columns: columns,
                requestRows: requestRows,
                statusType: statusType,
                triggerType: triggerType,
                phase: phase,
                openDemand: openDemand,
                openDetail: openDetail
            };
        }
    }, '#rbtPerfApp', {
        services: {},
        warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
        permissions: [],
        layoutDensity: 'default'
    });
})();
