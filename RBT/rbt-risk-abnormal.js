/* 异常付款数据：当前台账里不是正常的需求，加上不回写每日付款的持续未付款样例。 */
(function () {
    var Vue = OctopusPrototype.Vue;
    var ref = Vue.ref;
    var onMounted = Vue.onMounted;
    var api = window.RbtRisk;
    var current = null;

    function blank(value) {
        return value == null || String(value).trim() === '';
    }

    function includesText(value, query) {
        if (blank(query)) return true;
        return String(value == null ? '' : value).toLowerCase().indexOf(String(query).trim().toLowerCase()) >= 0;
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

    function closeHandle() {
        current = null;
        document.getElementById('rbtHandle').hidden = true;
    }

    OctopusPrototype.mount({
        setup: function () {
            var table = ref(null);
            var gradeOptions = [
                { label: '关注', value: '关注' },
                { label: '预警', value: '预警' },
                { label: '异常', value: '异常' }
            ];
            var sourceOptions = [
                { label: '当前台账', value: '当前台账' },
                { label: '持续未付款样例', value: '持续未付款样例' }
            ];
            var handleOptions = api.handleStatuses.map(function (status) {
                return { label: status, value: status };
            });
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

            var presetRaw = '';
            try { presetRaw = new URLSearchParams(location.search).get('handle') || ''; } catch (e) {}
            var preset = presetRaw === '待处理' || presetRaw === '待处置' ? '待处置' : presetRaw;
            if (api.handleStatuses.indexOf(preset) < 0) preset = '';
            var presetConsumed = false;

            var columns = [
                { dataIndex: 'storeName', title: '门店', minWidth: 140, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                { dataIndex: 'ledger', title: '付款单号', minWidth: 168, search: { control: 'input' } },
                { dataIndex: 'demand', title: '需求单号', minWidth: 128, search: { control: 'input' } },
                { dataIndex: 'installmentName', title: '产品', minWidth: 140, align: 'left', showOverflowTooltip: true, search: { control: 'select', options: productOptions(), placeholder: '请选择' }, formatter: function (row) { return blank(row.installmentName) ? '—' : row.installmentName; } },
                { dataIndex: 'streak', title: '连续未付款天数', minWidth: 120 },
                { dataIndex: 'arrearsDays', title: '连续欠款天数', minWidth: 120, formatter: function (row) { return row.arrearsDays == null || row.arrearsDays === '' ? '—' : row.arrearsDays; } },
                { dataIndex: 'arrears', title: '欠款', minWidth: 110, formatter: function (row) { return yuan(row.arrears); } },
                { dataIndex: 'firstHit', title: '首次命中日', minWidth: 120, formatter: function (row) { return blank(row.firstHit) ? '—' : row.firstHit; } },
                { dataIndex: 'gradeSince', title: '本档开始日', minWidth: 120, formatter: function (row) { return blank(row.gradeSince) ? '—' : row.gradeSince; } },
                { dataIndex: 'gap', title: '剩余应付金额', minWidth: 120, formatter: function (row) { return yuan(row.gap); } },
                { dataIndex: 'progress', title: '日均付款额', minWidth: 120 },
                { dataIndex: 'baseline', title: '生效基准', minWidth: 180 },
                { dataIndex: 'grade', title: '付款风险等级', minWidth: 120, search: { control: 'select', options: gradeOptions, placeholder: '请选择' } },
                { dataIndex: 'source', title: '数据来源', minWidth: 140, search: { control: 'select', options: sourceOptions, placeholder: '请选择' } },
                { dataIndex: 'handleStatus', title: '工单状态', minWidth: 120, search: { control: 'select', options: handleOptions, placeholder: '请选择' } },
                { dataIndex: 'handleCount', title: '工单条数', minWidth: 90, formatter: function (row) { return (row.handleCount || 0) + ' 条'; } },
                { dataIndex: 'handleHandler', title: '处理人', minWidth: 100 }
            ];

            function productOf(code) {
                var dataApi = window.RbtDemandData;
                var item = dataApi && dataApi.get ? dataApi.get(code) : null;
                return {
                    installmentName: item && item.installmentName ? item.installmentName : '',
                    installmentCode: item && item.installmentCode ? item.installmentCode : ''
                };
            }

            function requestRows(params) {
                var daily = window.RbtDailyFulfill;
                var dataApi = window.RbtDemandData;
                var matched = api.exceptionRows().map(function (row) {
                    var item = demandItem(row);
                    var ledger = row.ledger || (daily && typeof daily.ledgerNo === 'function'
                        ? daily.ledgerNo(item || { code: row.demandCode })
                        : '');
                    var product = productOf(row.demandCode);
                    if (!product.installmentName && item && item.installmentName) product.installmentName = item.installmentName;
                    return Object.assign({}, row, { demand: row.demandCode, ledger: ledger, ledgerNo: ledger }, product);
                }).filter(function (row) {
                    if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                    if (!includesText(row.ledger, params.ledger)) return false;
                    if (!includesText(row.demandCode, params.demand)) return false;
                    if (!blank(params.installmentName) && row.installmentName !== params.installmentName) return false;
                    if (!blank(params.grade) && row.grade !== params.grade) return false;
                    if (!blank(params.source) && row.source !== params.source) return false;
                    var handle = params.handleStatus;
                    if (preset && !presetConsumed && blank(handle)) handle = preset;
                    if (!blank(handle) && row.handleStatus !== handle) return false;
                    return true;
                });
                matched.sort(function (a, b) {
                    var left = a.gradeSince || '9999-99-99';
                    var right = b.gradeSince || '9999-99-99';
                    if (left !== right) return left < right ? -1 : 1;
                    var firstLeft = a.firstHit || '9999-99-99';
                    var firstRight = b.firstHit || '9999-99-99';
                    if (firstLeft !== firstRight) return firstLeft < firstRight ? -1 : 1;
                    return String(a.demandCode || '').localeCompare(String(b.demandCode || ''));
                });
                return Promise.resolve(paginate(matched, params));
            }

            function refreshTable() {
                var tableVm = table.value;
                if (!tableVm) return;
                if (typeof tableVm.reload === 'function') tableVm.reload();
                else if (typeof tableVm.fetchData === 'function') tableVm.fetchData();
            }

            function demandItem(row) {
                var dataApi = window.RbtDemandData;
                var item = dataApi && dataApi.get ? dataApi.get(row && row.demandCode) : null;
                if (item) return item;
                var gua = window.RbtGuaranteePay;
                return gua && typeof gua.payDemandItem === 'function'
                    ? gua.payDemandItem((row && (row.ledger || row.demandCode)) || '')
                    : null;
            }

            function openLedger(row) {
                var item = demandItem(row);
                if (item && window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    window.RbtDemandDetail.open(item, { performance: true });
                }
            }

            function openDemand(row) {
                var item = demandItem(row);
                if (item && window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    window.RbtDemandDetail.open(item);
                }
            }

            function clock(value) {
                if (!value) return '—';
                return String(value).replace('T', ' ').slice(0, 19);
            }

            function paintHistory(id) {
                var box = document.getElementById('rbtHandleHistory');
                var list = (api.handleHistory ? api.handleHistory(id) : []).slice().reverse();
                if (!list.length) {
                    box.innerHTML = '<p class="rbt-handle__tip">还没有工单。</p>';
                    return;
                }
                box.innerHTML = list.map(function (ticket) {
                    var lines = [
                        ['工单状态', ticket.status],
                        ['当时等级', ticket.grade || '—'],
                        ['连续未付款天数', ticket.streak === '' ? '—' : ticket.streak],
                        ['剩余应付金额', ticket.gap === '' ? '—' : yuan(ticket.gap)],
                        ['处置措施', ticket.measure || '—'],
                        ['处置结果', ticket.result || '—'],
                        ['处理人', ticket.handler || '—'],
                        ['建议暂停新需求', ticket.pauseNew ? '是' : '否'],
                        ['说明', ticket.note || '—']
                    ];
                    return '<article class="rbt-handle__ticket"><h3>' + esc(ticket.no || '工单') + ' · ' + esc(clock(ticket.at)) + '</h3>' +
                        lines.map(function (pair) {
                            return '<p><span>' + esc(pair[0]) + '</span> ' + esc(pair[1]) + '</p>';
                        }).join('') + '</article>';
                }).join('');
            }

            function resetTicketForm(status) {
                document.getElementById('rbtHandleStatus').value = status || '待处置';
                document.getElementById('rbtHandleMeasure').value = '';
                document.getElementById('rbtHandleResult').value = '';
                document.getElementById('rbtHandleNote').value = '';
                document.getElementById('rbtHandleHandler').value = '';
                document.getElementById('rbtHandlePause').checked = false;
            }

            function openHandle(row) {
                current = row;
                var fact = [
                    ['门店', (row.storeName || '—') + (row.storeCode ? '（' + row.storeCode + '）' : '')],
                    ['付款单号', row.ledgerNo || '—'],
                    ['需求单号', row.demandCode || '—'],
                    ['数据来源', row.scene || row.source || '—'],
                    ['连续未付款天数', row.streak],
                    ['最近未付款日期', row.lastMiss || '—'],
                    ['首次命中日', row.firstHit || '—'],
                    ['本档开始日', row.gradeSince || '—'],
                    ['应付款', yuan(row.due)],
                    ['实际付款', yuan(row.actual)],
                    ['剩余应付金额', yuan(row.gap)],
                    ['处理人', row.handleHandler || '—'],
                    ['处理时间', row.handleAt ? String(row.handleAt).replace('T', ' ').slice(0, 19) : '—'],
                    ['建议暂停新需求', row.handlePause ? '是' : '否'],
                    ['日均付款额', row.progress || '—'],
                    ['生效基准', row.baseline || '—'],
                    ['付款风险等级', row.grade || '—'],
                    ['异常提醒', row.alert || '—']
                ];
                document.getElementById('rbtHandleFact').innerHTML = fact.map(function (pair) {
                    return '<tr><th>' + esc(pair[0]) + '</th><td>' + esc(pair[1]) + '</td></tr>';
                }).join('');
                var select = document.getElementById('rbtHandleStatus');
                select.innerHTML = api.handleStatuses.map(function (status) {
                    return '<option value="' + esc(status) + '">' + esc(status) + '</option>';
                }).join('');
                resetTicketForm(row.handleStatus || '待处置');
                paintHistory(row.handleId || row.id);
                document.getElementById('rbtHandle').hidden = false;
            }

            document.getElementById('rbtHandleMask').addEventListener('click', closeHandle);
            document.getElementById('rbtHandleClose').addEventListener('click', closeHandle);
            document.getElementById('rbtHandleCancel').addEventListener('click', closeHandle);
            document.getElementById('rbtHandleSave').addEventListener('click', function () {
                if (!current) return;
                var saved = api.saveHandle(current.handleId || current.id, {
                    status: document.getElementById('rbtHandleStatus').value,
                    measure: document.getElementById('rbtHandleMeasure').value,
                    result: document.getElementById('rbtHandleResult').value,
                    note: document.getElementById('rbtHandleNote').value,
                    handler: document.getElementById('rbtHandleHandler').value,
                    pauseNew: document.getElementById('rbtHandlePause').checked,
                    grade: current.grade,
                    streak: current.streak,
                    gap: current.gap
                });
                current.handleStatus = saved ? saved.status : current.handleStatus;
                current.handleCount = (api.handleHistory(current.handleId || current.id) || []).length;
                paintHistory(current.handleId || current.id);
                resetTicketForm(current.handleStatus);
                refreshTable();
                if (typeof window.showToast === 'function') window.showToast('已记下一条工单', 'success');
            });
            onMounted(function () {
                if (!preset) return;
                var vm = table.value;
                if (vm && typeof vm.patchSearch === 'function') vm.patchSearch({ handleStatus: preset });
                if (vm && typeof vm.queryData === 'function') vm.queryData();
                presetConsumed = true;
            });
            return {
                table: table,
                columns: columns,
                requestRows: requestRows,
                openLedger: openLedger,
                openDemand: openDemand,
                openHandle: openHandle
            };
        }
    }, '#rbtAbnormalApp', {
        services: {},
        warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
        permissions: [],
        layoutDensity: 'default'
    });
})();
