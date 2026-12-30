/* 全部门店的每日付款。 */
(function () {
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

    function yuan(value) {
        return blank(value) ? '—' : ('¥' + value);
    }

    var reactive = OctopusPrototype.reactive;
    var ref = OctopusPrototype.ref;
    var computed = OctopusPrototype.computed;

    OctopusPrototype.mount({
        setup: function () {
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
                var demands = window.RbtDemandData && window.RbtDemandData.list ? window.RbtDemandData.list() : [];
                demands.forEach(function (item) { add(item && item.installmentName); });
                return names.map(function (name) { return { label: name, value: name }; });
            }

            function moneyFormatter(row, column, cellValue) {
                return yuan(cellValue);
            }

            function ratioFormatter(row, column, cellValue) {
                return blank(cellValue) ? '—' : cellValue;
            }

            function textFormatter(row, column, cellValue) {
                return blank(cellValue) ? '—' : cellValue;
            }

            function matchDaily(row, params) {
                if (!includesText(row.date, params.date)) return false;
                if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                if (!includesText(row.demandCode, params.demandCode)) return false;
                if (!blank(params.installmentName) && row.installmentName !== params.installmentName) return false;
                if (!blank(params.channel) && row.channel !== params.channel) return false;
                if (!blank(params.settleStatus) && row.settleStatus !== params.settleStatus) return false;
                if (!includesText(row.payNo, params.payNo)) return false;
                if (!includesText(row.channelFlow, params.channelFlow)) return false;
                return true;
            }

            function productOf(code) {
                var api = window.RbtDemandData;
                var item = api && api.get ? api.get(code) : null;
                return {
                    installmentName: item && item.installmentName ? item.installmentName : '',
                    installmentCode: item && item.installmentCode ? item.installmentCode : ''
                };
            }

            /* 担保门店跟需求单走，和付款详情同一口径。没有担保关系时列表和明细都显示 —。 */
            function guarantorOf(code) {
                var api = window.RbtDemandData;
                var item = api && api.get ? api.get(code) : null;
                return {
                    guarantorStoreName: item && item.guarantorStoreName ? item.guarantorStoreName : '',
                    guarantorStoreCode: item && item.guarantorStoreCode ? item.guarantorStoreCode : ''
                };
            }

            function guarantorText(name, code) {
                var value = name || code || '—';
                if (name && code) value += '（' + code + '）';
                return value;
            }

            function collectRows(params) {
                var source = dailyApi && dailyApi.partyRows ? dailyApi.partyRows() : [];
                return source.map(function (row) {
                    var product = productOf(row.demandCode);
                    var guarantor = guarantorOf(row.demandCode);
                    return {
                        id: row.id,
                        date: row.date,
                        storeName: row.storeName,
                        storeCode: row.storeCode,
                        guarantorStoreName: guarantor.guarantorStoreName,
                        guarantorStoreCode: guarantor.guarantorStoreCode,
                        demandCode: row.demandCode,
                        installmentName: product.installmentName,
                        installmentCode: product.installmentCode,
                        payeeRole: row.payeeRole || '',
                        payeeName: row.payeeName || '',
                        channel: row.channel,
                        payWay: row.payWay || row.channel,
                        payAccount: row.payAccount || '',
                        payeeAccount: row.payeeAccount || '',
                        payNo: row.payNo || '',
                        settleStatus: row.settleStatus || '',
                        channelFlow: row.channelFlow || '',
                        turnover: row.turnover,
                        commission: row.commission,
                        incomePos: row.incomePos,
                        incomeLive: row.incomeLive,
                        incomeMall: row.incomeMall,
                        ratioMode: row.ratioMode || '',
                        ratioPos: row.ratioPos,
                        ratioLive: row.ratioLive,
                        ratioMall: row.ratioMall,
                        tierLabel: row.tierLabel || '',
                        dailyMinimum: row.dailyMinimum || '',
                        ratioDue: row.ratioDue || '',
                        settleRatioTiers: row.settleRatioTiers || [],
                        posLines: row.posLines || [],
                        due: row.due,
                        duePos: row.duePos,
                        dueLive: row.dueLive,
                        dueMall: row.dueMall,
                        actual: row.actual,
                        payMethod: row.payMethod || ((dailyApi && dailyApi.autoPayMethod) || '营业收入自动扣款'),
                        settleAmount: row.settleAmount,
                        arrears: row.arrears,
                        kind: row.kind || ''
                    };
                }).filter(function (row) {
                    if (!matchDaily(row, params)) return false;
                    if (!includesText(row.payeeName, params.payeeName)) return false;
                    return true;
                });
            }

            function queryDate() {
                try {
                    var value = new URLSearchParams(window.location.search).get('date');
                    return value ? String(value).trim() : '';
                } catch (err) {
                    return '';
                }
            }

            var query = reactive({
                date: queryDate(),
                storeName: '',
                demandCode: '',
                installmentName: '',
                payeeName: '',
                channel: '',
                settleStatus: '',
                payNo: '',
                channelFlow: ''
            });
            var expanded = ref(false);
            var page = ref(1);
            var pageSize = ref(20);
            var pageSizes = [20, 50, 100, 200];
            var matched = ref(collectRows(query));
            var total = computed(function () { return matched.value.length; });
            var pageRows = computed(function () {
                return paginate(matched.value, { page: page.value, pageSize: pageSize.value }).list;
            });

            function search() {
                page.value = 1;
                matched.value = collectRows(query);
            }

            function reset() {
                query.date = '';
                query.storeName = '';
                query.demandCode = '';
                query.installmentName = '';
                query.payeeName = '';
                query.channel = '';
                query.settleStatus = '';
                query.payNo = '';
                query.channelFlow = '';
                search();
            }

            function toggleSearch() {
                expanded.value = !expanded.value;
            }

            function onPage(next) {
                page.value = next;
            }

            function onSize(next) {
                pageSize.value = next;
                page.value = 1;
            }

            function copyFlow(value) {
                var text = String(value || '').trim();
                if (!text) return;
                function done() {
                    if (typeof window.showToast === 'function') window.showToast('通道流水已复制', 'success');
                }
                function fallback() {
                    var input = document.createElement('textarea');
                    input.value = text;
                    input.setAttribute('readonly', 'readonly');
                    input.style.position = 'fixed';
                    input.style.left = '-9999px';
                    document.body.appendChild(input);
                    input.select();
                    try { document.execCommand('copy'); done(); } catch (e) {}
                    input.remove();
                }
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(done).catch(fallback);
                    return;
                }
                fallback();
            }

            function demandOf(row) {
                var api = window.RbtDemandData;
                return api && api.get ? api.get(row && row.demandCode) : null;
            }

            function openDemand(row) {
                closeDay();
                var item = demandOf(row);
                if (item && window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    window.RbtDemandDetail.open(item);
                }
            }

            function esc(value) {
                return String(value == null || value === '' ? '—' : value)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;');
            }

            function moneyText(value) {
                return blank(value) ? '—' : ('¥' + value);
            }

            function dayOf(row) {
                var id = row && row.id;
                var source = dailyApi && dailyApi.partyRows ? dailyApi.partyRows() : [];
                var detail = (source.filter(function (item) { return item.id === id; })[0]) || row || {};
                var product = productOf(detail.demandCode);
                var guarantor = guarantorOf(detail.demandCode);
                return {
                    id: detail.id || (row && row.id) || '',
                    date: detail.date || '',
                    payNo: detail.payNo || '',
                    settleStatus: detail.settleStatus || '',
                    channelFlow: detail.channelFlow || '',
                    channel: detail.channel || '',
                    payWay: detail.payWay || detail.channel || '',
                    payAccount: detail.payAccount || '',
                    payeeAccount: detail.payeeAccount || '',
                    kind: detail.kind || '',
                    failReason: detail.failReason || '',
                    storeName: detail.storeName || '',
                    storeCode: detail.storeCode || '',
                    guarantorStoreName: guarantor.guarantorStoreName,
                    guarantorStoreCode: guarantor.guarantorStoreCode,
                    demandCode: detail.demandCode || '',
                    installmentName: product.installmentName || '',
                    payeeRole: detail.payeeRole || '',
                    payeeName: detail.payeeName || '',
                    turnover: detail.turnover,
                    commission: detail.commission,
                    incomePos: detail.incomePos,
                    incomeLive: detail.incomeLive,
                    incomeMall: detail.incomeMall,
                    ratioMode: detail.ratioMode || '',
                    ratioPos: detail.ratioPos,
                    ratioLive: detail.ratioLive,
                    ratioMall: detail.ratioMall,
                    tierLabel: detail.tierLabel || '',
                    dailyMinimum: detail.dailyMinimum || '',
                    ratioDue: detail.ratioDue || '',
                    settleRatioTiers: detail.settleRatioTiers || [],
                    posLines: detail.posLines || [],
                    due: detail.due,
                    duePos: detail.duePos,
                    dueLive: detail.dueLive,
                    dueMall: detail.dueMall,
                    actual: detail.actual,
                    payMethod: detail.payMethod || ((dailyApi && dailyApi.autoPayMethod) || '营业收入自动扣款'),
                    settleAmount: detail.settleAmount,
                    arrears: detail.arrears
                };
            }

            function onDayKey(event) {
                if (event.key === 'Escape') closeDay();
            }

            function closeDay() {
                document.querySelectorAll('[data-rbt-day-drawer]').forEach(function (node) {
                    node.remove();
                });
                document.removeEventListener('keydown', onDayKey);
            }

            function field(label, value) {
                return '<div class="supplier-detail-cell"><div class="supplier-detail-cell__label">' + esc(label) +
                    '</div><div class="supplier-detail-cell__body">' + esc(value) + '</div></div>';
            }

            function channelBody(day) {
                if (day.channel !== '自动扣款') return '';
                var lines = [];
                if (day.posLines && day.posLines.length) {
                    day.posLines.forEach(function (line) {
                        lines.push([line.name, line.income, line.ratio, line.due]);
                    });
                } else {
                    lines.push(['POS', day.incomePos, day.ratioPos, day.duePos]);
                }
                lines.push(['直播', day.incomeLive, day.ratioLive, day.dueLive]);
                lines.push(['商城', day.incomeMall, day.ratioMall, day.dueMall]);
                var ratioDue = blank(day.ratioDue) ? day.due : day.ratioDue;
                var extra = '';
                if (day.ratioMode === '金额阶梯') {
                    extra = '<tr><td>比例应付</td><td class="is-money">' + esc(moneyText(day.commission)) +
                        '</td><td class="is-money">—</td><td class="is-money">' + esc(moneyText(ratioDue)) + '</td></tr>';
                    if (!blank(day.dailyMinimum)) {
                        extra += '<tr><td>每日最低还款</td><td class="is-money">—</td><td class="is-money">—</td><td class="is-money">' +
                            esc(moneyText(day.dailyMinimum)) + '</td></tr>';
                    }
                    extra += '<tr><td>当日应付</td><td class="is-money">' + esc(moneyText(day.commission)) +
                        '</td><td class="is-money">—</td><td class="is-money">' + esc(moneyText(day.due)) + '</td></tr>';
                } else {
                    extra = '<tr><td>合计</td><td class="is-money">' + esc(moneyText(day.commission)) +
                        '</td><td class="is-money">—</td><td class="is-money">' + esc(moneyText(day.due)) + '</td></tr>';
                }
                /* 金额阶梯取档后，仍按该档 POS、直播、商城比例拆当天应付。这里展示的是当天计算结果。 */
                return '<div class="supplier-detail-section-title">当日应付计算</div>' +
                    '<table class="rbt-day-table"><thead><tr><th>渠道</th><th class="is-money">所得收入</th><th class="is-money">结算比例</th><th class="is-money">应付</th></tr></thead><tbody>' +
                    lines.map(function (line) {
                        return '<tr><td>' + esc(line[0]) + '</td><td class="is-money">' + esc(moneyText(line[1])) +
                            '</td><td class="is-money">' + esc(blank(line[2]) ? '—' : line[2]) +
                            '</td><td class="is-money">' + esc(moneyText(line[3])) + '</td></tr>';
                    }).join('') +
                    extra +
                    '</tbody></table>';
            }

            function dayNote(day) {
                if (day.failReason === 'freeze-withdraw') {
                    return '当天 11:55 日切后的冻结款被门店提走：汇付商户被改成自动提现，余额转到了门店银行卡，冻结金额归零。这笔每日付款没有还款金额，记结款失败。系统已按原付款子单号末位加一另开一张子单，重新冻结可用余额，并于次日连同当日新的付款子单一起结款。';
                }
                if (day.kind === 'refreeze') {
                    return '上一笔冻结款被提走、结款失败后，按原付款子单号末位加一生成这笔，重新冻结门店可用余额，并与当日新的付款子单一起在次日结款。';
                }
                if (day.settleStatus === '结款失败') return '付款子单已生成。提交汇付时失败，没有通道流水、实付和结款。';
                if (day.settleStatus === '在途') return '付款子单已生成，并据此发起付款申请。钱还在途，到账后才有通道流水、实付和结款。';
                return '';
            }

            /* 查看这一条结款，不打开需求单。 */
            function openDay(row) {
                var day = dayOf(row);
                closeDay();
                var backdrop = document.createElement('div');
                backdrop.className = 'store-drawer-backdrop';
                backdrop.setAttribute('data-rbt-day-drawer', '1');
                var drawer = document.createElement('aside');
                drawer.className = 'store-drawer store-drawer--interactive';
                drawer.setAttribute('data-rbt-day-drawer', '1');
                drawer.setAttribute('role', 'dialog');
                drawer.setAttribute('aria-modal', 'true');
                drawer.setAttribute('aria-label', '付款明细');
                drawer.innerHTML =
                    '<div class="store-drawer__header"><h2 class="store-drawer__title">付款明细</h2>' +
                    '<button type="button" class="store-drawer__close" data-rbt-day-close aria-label="关闭">&times;</button></div>' +
                    '<div class="store-drawer__body"><div class="rbt-day-sheet">' +
                    '<div class="supplier-detail-grid">' +
                    field('日期', day.date) +
                    field('付款子单号', day.payNo) +
                    field('结款状态', day.settleStatus) +
                    field('通道流水', day.channelFlow) +
                    field('角色', day.payeeRole) +
                    field('收款方名称', day.payeeName) +
                    field('收款账户', day.payeeAccount) +
                    field('支付方式', day.payWay || day.channel) +
                    field('付款账户', day.payAccount) +
                    field('门店', (day.storeName || '—') + '（' + (day.storeCode || '—') + '）') +
                    field('担保门店', guarantorText(day.guarantorStoreName, day.guarantorStoreCode)) +
                    field('需求单号', day.demandCode) +
                    field('产品', day.installmentName) +
                    field('结算比例方式', day.ratioMode) +
                    (day.ratioMode === '金额阶梯' ? field('金额区间', day.tierLabel) : '') +
                    field('营业流水', moneyText(day.turnover)) +
                    field('所得收入', moneyText(day.commission)) +
                    field('应付', moneyText(day.due)) +
                    field('实付', moneyText(day.actual)) +
                    field('已结', moneyText(day.settleAmount)) +
                    field('欠款', moneyText(day.arrears)) +
                    '</div>' +
                    channelBody(day) +
                    (dayNote(day) ? '<p class="rbt-day-note">' + esc(dayNote(day)) + '</p>' : '') +
                    '</div></div>';
                document.body.appendChild(backdrop);
                document.body.appendChild(drawer);
                backdrop.addEventListener('click', closeDay);
                drawer.querySelector('[data-rbt-day-close]').addEventListener('click', closeDay);
                document.addEventListener('keydown', onDayKey);
            }

            return {
                query: query,
                expanded: expanded,
                productOptions: productOptions(),
                page: page,
                pageSize: pageSize,
                pageSizes: pageSizes,
                total: total,
                pageRows: pageRows,
                search: search,
                reset: reset,
                toggleSearch: toggleSearch,
                onPage: onPage,
                onSize: onSize,
                copyFlow: copyFlow,
                moneyFormatter: moneyFormatter,
                ratioFormatter: ratioFormatter,
                textFormatter: textFormatter,
                openDemand: openDemand,
                openDay: openDay
            };
        }
    }, '#rbtDailyApp', {
        services: {},
        warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
        permissions: [],
        layoutDensity: 'default'
    });
})();
