/* 需求单管理：展示门店端发布的需求，默认可见待审核等全量状态。 */
(function () {
    var Vue = OctopusPrototype.Vue;
    var ref = Vue.ref;
    var computed = Vue.computed;
    var ElMessage = OctopusPrototype.ElementPlus ? OctopusPrototype.ElementPlus.ElMessage : null;
    var dataApi = window.RbtDemandData;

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
        return {
            list: rows.slice(start, start + size),
            total: rows.length
        };
    }

    function show(value) {
        return blank(value) ? '—' : String(value);
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function statusType(status) {
        if (status === '已完成') return 'success';
        if (status === '已作废' || status === '已取消' || status === '已驳回') return 'info';
        if (status === '待门店确认发布' || status === '待贸易商确认签约' || status === '待平台重新发布' || status === '待付款' || status === '平台履约中') return 'warning';
        if (status === '门店付款中') return 'danger';
        return '';
    }

    OctopusPrototype.mount({
        setup: function () {
            var table = ref(null);
            var slots = { code: 'cell-code', status: 'cell-status', repayperiod: 'cell-repayPeriod' };
            var statusOptions = (dataApi.STATUSES || []).concat(dataApi.CLOSED_STATUSES || []).map(function (name) {
                return { label: name, value: name };
            });

            var columns = [
                { dataIndex: 'code', title: '需求单号', minWidth: 130, search: { control: 'input' } },
                { dataIndex: 'storeName', title: '门店', minWidth: 150, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                {
                    dataIndex: 'status',
                    title: '状态',
                    minWidth: 150,
                    search: { control: 'select', options: statusOptions, placeholder: '请选择状态' }
                },
                { dataIndex: 'installmentName', title: '产品', minWidth: 140, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.installmentName); } },
                { dataIndex: 'repayCycle', title: '结算周期', minWidth: 100, formatter: function (row) { return show(row.repayCycle); } },
                { dataIndex: 'repayMethod', title: '结算方式', minWidth: 100, formatter: function (row) { return show(row.repayMethod); } },
                { dataIndex: 'paymentMethod', title: '付款方式', minWidth: 100, search: { control: 'select', options: [
                    { label: '线上支付', value: '线上支付' },
                    { label: '线下转账', value: '线下转账' }
                ], placeholder: '请选择付款方式' }, formatter: function (row) { return show(row.paymentMethod); } },
                { dataIndex: 'repayPeriod', title: '结算比例', minWidth: 260, align: 'left' },
                { dataIndex: 'storeConfirmedAt', title: '门店确认时间', minWidth: 170, formatter: function (row) { return show(row.storeConfirmedAt); } },
                { dataIndex: 'traderName', title: '贸易商', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.traderName); } },
                { dataIndex: 'providerName', title: '服务商', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' }, formatter: function (row) { return show(row.providerName); } },
                { dataIndex: 'acceptedAt', title: '接单时间', minWidth: 170, formatter: function (row) { return show(row.acceptedAt); } },
                { dataIndex: 'amount', title: '总金额', minWidth: 120, formatter: function (row) { return blank(row.amount) ? '—' : ('¥' + row.amount); } },
                { dataIndex: 'returnReason', title: '退回/撤回原因', minWidth: 180, align: 'left', showOverflowTooltip: true, formatter: function (row) { return show(row.returnReason || row.withdrawReason); } },
                { dataIndex: 'remark', title: '备注', minWidth: 180, align: 'left', showOverflowTooltip: true, formatter: function (row) { return show(row.remark); } },
                { dataIndex: 'creator', title: '创建人', minWidth: 100 },
                { dataIndex: 'createdAt', title: '创建时间', minWidth: 170 },
                { dataIndex: 'updater', title: '更新人', minWidth: 100 },
                { dataIndex: 'updatedAt', title: '更新时间', minWidth: 170 }
            ];

            function requestRows(params) {
                var matched = dataApi.list().filter(function (row) {
                    if (!includesText(row.code, params.code)) return false;
                    if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                    if (!includesText(row.installmentName, params.installmentName) && !includesText(row.installmentCode, params.installmentName)) return false;
                    if (!includesText(row.traderName, params.traderName)) return false;
                    if (!includesText(row.providerName, params.providerName) && !includesText(row.providerId, params.providerName)) return false;
                    if (!blank(params.status) && row.status !== params.status) return false;
                    if (!blank(params.paymentMethod) && row.paymentMethod !== params.paymentMethod) return false;
                    return true;
                });
                return Promise.resolve(paginate(matched, params));
            }

            function refreshTable() {
                var tableVm = table.value;
                if (!tableVm) return;
                if (typeof tableVm.reload === 'function') tableVm.reload();
                else if (typeof tableVm.fetchData === 'function') tableVm.fetchData();
            }

            function hasRatio(row) {
                var ratioApi = window.RbtSettleRatio;
                if (!row || row.repayMethod !== '比例付' || !ratioApi || typeof ratioApi.viewOf !== 'function') return false;
                var view = ratioApi.viewOf(row);
                return !!(row.settleRatioTiers && row.settleRatioTiers.length || view && view.length);
            }

            function closeRatio() {
                document.querySelectorAll('[data-rbt-ratio-modal]').forEach(function (node) {
                    node.remove();
                });
                document.removeEventListener('keydown', onRatioKey);
            }

            function onRatioKey(event) {
                if (event.key !== 'Escape') return;
                event.stopPropagation();
                closeRatio();
            }

            function canEditRatio(row) {
                var item = dataApi.get(row && row.code) || row;
                var ratioApi = window.RbtSettleRatio;
                return !!(ratioApi && typeof ratioApi.canEdit === 'function' && ratioApi.canEdit(item));
            }

            function afterRatioSaved(saved) {
                refreshTable();
                if (saved && window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    var drawer = document.querySelector('[data-rbt-demand-drawer]');
                    if (drawer) window.RbtDemandDetail.open(saved, { manage: true });
                }
            }

            function openEditRatio(row) {
                var item = dataApi.get(row && row.code) || row;
                var ratioApi = window.RbtSettleRatio;
                if (!ratioApi || typeof ratioApi.openEditor !== 'function') return;
                closeRatio();
                ratioApi.openEditor(item, { onSaved: afterRatioSaved });
            }

            function pendingRatioText(row) {
                var item = dataApi.get(row && row.code) || row;
                var ratioApi = window.RbtSettleRatio;
                return ratioApi && typeof ratioApi.pendingText === 'function' ? ratioApi.pendingText(item) : '';
            }

            function openRatio(row) {
                if (!hasRatio(row)) return;
                var item = dataApi.get(row && row.code) || row;
                var ratioApi = window.RbtSettleRatio;
                if (ratioApi && typeof ratioApi.ensureDialogChrome === 'function') ratioApi.ensureDialogChrome();
                var html = ratioApi && typeof ratioApi.rulesHtml === 'function' ? ratioApi.rulesHtml(item) : '';
                if (!html && ratioApi && typeof ratioApi.tableHtml === 'function') html = ratioApi.tableHtml(item);
                if (!html) return;
                closeRatio();
                var editable = canEditRatio(item);
                var mask = document.createElement('div');
                mask.className = 'rbt-demand-contract-mask';
                mask.setAttribute('data-rbt-ratio-modal', '1');
                mask.innerHTML =
                    '<div class="rbt-demand-contract rbt-ratio-dialog" role="dialog" aria-modal="true" aria-label="结算比例详情">' +
                    '<div class="rbt-demand-contract__head">' +
                    '<div><div class="rbt-demand-contract__eyebrow" data-rbt-ratio-eyebrow>结算比例</div>' +
                    '<div class="rbt-demand-contract__title">' + esc(item.code) + '</div>' +
                    '<div class="rbt-demand-contract__meta">' + esc(item.storeName || '') + '</div></div>' +
                    '<button type="button" class="rbt-demand-contract__close" data-rbt-ratio-close aria-label="关闭">&times;</button></div>' +
                    '<div class="rbt-ratio-dialog__body">' + html + '</div>' +
                    '<div class="rbt-review-foot rbt-ratio-foot">' +
                    '<button type="button" class="rbt-demand-contract-link" data-rbt-ratio-history>查看历史比例</button>' +
                    (editable
                        ? '<button type="button" class="btn btn-primary" data-rbt-ratio-edit>修改结算比例</button>'
                        : '') +
                    '</div></div>';
                document.body.appendChild(mask);
                var showingHistory = false;
                function paintRatio() {
                    var body = mask.querySelector('.rbt-ratio-dialog__body');
                    var eyebrow = mask.querySelector('[data-rbt-ratio-eyebrow]');
                    var historyBtn = mask.querySelector('[data-rbt-ratio-history]');
                    if (body) {
                        body.innerHTML = showingHistory && typeof ratioApi.historyHtml === 'function'
                            ? ratioApi.historyHtml(item)
                            : html;
                    }
                    if (eyebrow) eyebrow.textContent = showingHistory ? '历史比例' : '结算比例';
                    if (historyBtn) historyBtn.textContent = showingHistory ? '返回' : '查看历史比例';
                    var editBtn = mask.querySelector('[data-rbt-ratio-edit]');
                    if (editBtn) editBtn.hidden = showingHistory;
                }
                mask.addEventListener('click', function (event) {
                    if (event.target === mask) closeRatio();
                    if (event.target.closest('[data-rbt-ratio-history]')) {
                        showingHistory = !showingHistory;
                        paintRatio();
                        return;
                    }
                    if (event.target.closest('[data-rbt-ratio-edit]')) openEditRatio(item);
                });
                mask.querySelector('[data-rbt-ratio-close]').addEventListener('click', closeRatio);
                document.addEventListener('keydown', onRatioKey);
            }

            function openDetail(row) {
                var item = dataApi.get(row && row.code) || row;
                if (window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    window.RbtDemandDetail.open(item, { manage: true });
                }
            }

            function canGoAudit(row) {
                return !!(row && row.status === '待审核');
            }

            function canGoSign(row) {
                return !!(row && row.status === '待各方签署');
            }

            function canVoid(row) {
                return !!(dataApi.canVoidDemand && dataApi.canVoidDemand(row));
            }

            function canRepublish(row) {
                return !!(dataApi.canRepublishDemand && dataApi.canRepublishDemand(row));
            }

            function voidDemand(row) {
                if (!canVoid(row) || !row.code) return;
                if (!window.confirm('确认作废「' + row.code + '」？作废后释放占用额度。')) return;
                if (dataApi.voidDemand(row.code, '平台')) refreshTable();
            }

            /* 待平台重新发布按退回来源分流：门店退回后再次交门店确认，贸易商撤回后重新开放接单。 */
            function republishDemand(row) {
                if (!canRepublish(row) || !row.code) return;
                var targetStatus = row.returnSource === 'store' ? '待门店确认发布' : '待贸易商接单';
                if (!window.confirm('确认重新发布「' + row.code + '」？发布后需求进入“' + targetStatus + '”。')) return;
                if (dataApi.republishDemand(row.code, '平台')) refreshTable();
            }

            function closeSign() {
                document.querySelectorAll('[data-rbt-sign-modal]').forEach(function (node) {
                    node.remove();
                });
                document.removeEventListener('keydown', onSignKey);
            }

            function onSignKey(event) {
                if (event.key !== 'Escape') return;
                event.stopPropagation();
                closeSign();
            }

            var supplyActor = { role: 'supply', name: '冷丰供应链' };

            function signBody(item) {
                return window.RbtContractSign
                    ? window.RbtContractSign.render(item, supplyActor)
                    : '<div class="rbt-sign-empty">合同签署不可用</div>';
            }

            /* 原型演示：一次把销售合同和采购合同的各方都标成已签署，需求进入待付款。 */
            function signAllDemo(code) {
                var rows = dataApi.list();
                var target = null;
                rows.some(function (row) {
                    if (row && row.code === code) {
                        target = row;
                        return true;
                    }
                    return false;
                });
                if (!target || target.status !== '待各方签署') return null;
                var now = dataApi.nowText();
                var signed = {};
                target.signings = target.signings || [];
                target.signings.forEach(function (row) {
                    if (row && row.key) signed[row.key] = true;
                });
                dataApi.signContracts(target).forEach(function (contract) {
                    (contract.parties || []).forEach(function (party) {
                        if (!party || signed[party.key]) return;
                        target.signings.push({
                            key: party.key,
                            role: party.role,
                            code: party.code || '',
                            name: party.name || '',
                            contractKey: contract.key,
                            signedAt: now
                        });
                    });
                });
                dataApi.save(rows);
                return dataApi.setStatus(code, '待付款', '冷丰供应链');
            }

            /* 待各方签署在当前页查看。采购合同冷丰供应链自动签，门店和贸易商在各自端签署。 */
            function goSign(row) {
                if (!canGoSign(row) || !row.code) return;
                var item = dataApi.get(row.code) || row;
                closeSign();
                var mask = document.createElement('div');
                mask.className = 'rbt-demand-contract-mask';
                mask.setAttribute('data-rbt-sign-modal', '1');
                mask.innerHTML =
                    '<div class="rbt-demand-contract rbt-sign-modal" role="dialog" aria-modal="true" aria-label="合同签署">' +
                    '<div class="rbt-demand-contract__head">' +
                    '<div><div class="rbt-demand-contract__eyebrow">合同签署</div>' +
                    '<div class="rbt-demand-contract__title">' + esc(item.code) + '</div></div>' +
                    '<span class="rbt-sign-modal__tools">' +
                    '<button type="button" class="rbt-sign-demo" data-rbt-sign-all>一键签署</button>' +
                    '<button type="button" class="rbt-demand-contract__close" data-rbt-sign-close aria-label="关闭">&times;</button></span></div>' +
                    '<div class="rbt-sign-modal__body">' + signBody(item) + '</div></div>';
                document.body.appendChild(mask);
                mask.addEventListener('click', function (event) {
                    var signAll = event.target.closest('[data-rbt-sign-all]');
                    if (signAll) {
                        var saved = signAllDemo(row.code);
                        if (saved) {
                            var nextBody = mask.querySelector('.rbt-sign-modal__body');
                            if (nextBody) nextBody.innerHTML = signBody(saved);
                            signAll.hidden = true;
                            refreshTable();
                        }
                        return;
                    }
                    var confirm = event.target.closest('[data-confirm-sign]');
                    if (confirm) {
                        var result = dataApi.signDemand(
                            confirm.getAttribute('data-confirm-sign'),
                            supplyActor,
                            confirm.getAttribute('data-contract-key')
                        );
                        if (result && result.ok) {
                            var fresh = dataApi.get(row.code) || item;
                            var body = mask.querySelector('.rbt-sign-modal__body');
                            if (body) body.innerHTML = signBody(fresh);
                            refreshTable();
                        }
                        return;
                    }
                    if (event.target === mask) closeSign();
                });
                mask.querySelector('[data-rbt-sign-close]').addEventListener('click', closeSign);
                document.addEventListener('keydown', onSignKey);
            }

            function goAudit(row) {
                if (!canGoAudit(row) || !row.code) return;
                var wp = window.wmsPath || {
                    page: function (file) { return '../MDM/' + file; }
                };
                var url = wp.page('mdm_audit_rbt_demand.html');
                var joiner = url.indexOf('?') >= 0 ? '&' : '?';
                window.location.href = url + joiner + 'demandCode=' + encodeURIComponent(row.code);
            }

            var AUDIT_AUTO_KEY = 'rbt_audit_auto_v1';
            var auditOpen = ref(false);
            var auditForm = ref({ first: '是' });

            function readAuditAuto() {
                try {
                    var raw = sessionStorage.getItem(AUDIT_AUTO_KEY);
                    if (!raw) return { first: true };
                    var data = JSON.parse(raw);
                    return { first: !data || data.first !== false };
                } catch (e) {
                    return { first: true };
                }
            }

            function openAuditConfig() {
                var data = readAuditAuto();
                auditForm.value = { first: data.first ? '是' : '否' };
                auditOpen.value = true;
            }

            function saveAuditConfig() {
                var first = auditForm.value.first;
                if (first !== '是' && first !== '否') {
                    if (ElMessage) ElMessage.error('请选择初审是否自动审核');
                    return;
                }
                sessionStorage.setItem(AUDIT_AUTO_KEY, JSON.stringify({ first: first === '是' }));
                auditOpen.value = false;
                if (ElMessage) ElMessage.success('审核配置已保存');
            }

            var ACCEPT_TIMEOUT_KEY = 'rbt_accept_timeout_v1';
            var acceptOpen = ref(false);
            var acceptForm = ref({ minutes: '' });

            function readAcceptMinutes() {
                try {
                    var raw = sessionStorage.getItem(ACCEPT_TIMEOUT_KEY);
                    if (!raw) return '';
                    var data = JSON.parse(raw);
                    var minutes = Number(data && data.minutes);
                    if (!isFinite(minutes) || minutes <= 0 || Math.floor(minutes) !== minutes) return '';
                    return String(minutes);
                } catch (e) {
                    return '';
                }
            }

            function openAcceptTimeout() {
                acceptForm.value = { minutes: readAcceptMinutes() };
                acceptOpen.value = true;
            }

            function onAcceptMinutes(value) {
                acceptForm.value.minutes = String(value == null ? '' : value).replace(/[^\d]/g, '').replace(/^0+(\d)/, '$1');
            }

            function saveAcceptTimeout() {
                var text = String(acceptForm.value.minutes || '').trim();
                var minutes = Number(text);
                if (!/^\d+$/.test(text) || minutes <= 0) {
                    if (ElMessage) ElMessage.error('请填写大于 0 的整数分钟');
                    return;
                }
                sessionStorage.setItem(ACCEPT_TIMEOUT_KEY, JSON.stringify({ minutes: minutes }));
                acceptOpen.value = false;
                if (ElMessage) ElMessage.success('接单时间配置已保存');
                refreshTable();
            }

            var reasonOpen = ref(false);
            var reasonList = ref([]);
            var reasonDraft = ref('');

            function openWithdrawReasons() {
                var api = window.RbtDemandData;
                reasonList.value = api && typeof api.withdrawReasons === 'function' ? api.withdrawReasons().slice() : [];
                reasonDraft.value = '';
                reasonOpen.value = true;
            }

            function addWithdrawReason() {
                var text = String(reasonDraft.value || '').trim();
                if (!text) {
                    if (ElMessage) ElMessage.error('请填写撤回原因');
                    return;
                }
                if (text.length > 30) {
                    if (ElMessage) ElMessage.error('撤回原因不超过 30 个字');
                    return;
                }
                if (reasonList.value.indexOf(text) >= 0) {
                    if (ElMessage) ElMessage.error('该原因已存在');
                    return;
                }
                reasonList.value = reasonList.value.concat([text]);
                reasonDraft.value = '';
            }

            function removeWithdrawReason(index) {
                reasonList.value = reasonList.value.filter(function (_, itemIndex) { return itemIndex !== index; });
            }

            function saveWithdrawReasonConfig() {
                var draft = String(reasonDraft.value || '').trim();
                if (draft.length > 30) {
                    if (ElMessage) ElMessage.error('撤回原因不超过 30 个字');
                    return;
                }
                var next = reasonList.value.slice();
                if (draft && next.indexOf(draft) < 0) next.push(draft);
                var api = window.RbtDemandData;
                if (api && typeof api.saveWithdrawReasons === 'function') api.saveWithdrawReasons(next);
                reasonOpen.value = false;
                if (ElMessage) ElMessage.success('撤回原因已保存');
            }

            /* 平台代门店发布。单据归该门店，按商品金额占额度，发布后等待门店确认。 */
            var createOpen = ref(false);
            var createStoreCode = ref('');
            var createGuarantorStoreCode = ref('');
            var createGuarantorStores = ref([]);
            var createPackageCode = ref('');
            var createLines = ref([]);
            var createCycle = ref('');
            var createMethod = ref('');
            var createPaymentMethod = ref('线上支付');
            var createPeriod = ref('');
            var createStores = ref([]);
            var createPackages = ref([]);
            var createPlans = ref([]);
            var createDemandCount = ref(0);
            var COUNT_SKIP = { '已作废': true, '已驳回': true, '已取消': true };

            function moneyCents(value) {
                var amount = Number(String(value == null ? '' : value).replace(/,/g, '').replace(/^¥/, ''));
                if (!isFinite(amount)) return NaN;
                return Math.round(amount * 100);
            }

            function centsText(cents) {
                var sign = cents < 0 ? '-' : '';
                var abs = Math.abs(Math.round(cents));
                var whole = String(Math.floor(abs / 100));
                whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
                return sign + whole + '.' + String(abs % 100).padStart(2, '0');
            }

            function yuanText(cents) {
                return isFinite(cents) ? ('¥' + centsText(cents)) : '—';
            }

            function packText(unit, spec) {
                var unitText = unit && unit !== '—' ? unit : '';
                var specText = spec && spec !== '—' ? spec : '';
                if (unitText && specText) return '1' + unitText + ' ' + specText;
                return unitText || specText || '—';
            }

            function cleanQty(value) {
                return String(value == null ? '' : value).replace(/[^\d]/g, '').replace(/^0+(\d)/, '$1').slice(0, 3);
            }

            function cleanPrice(value) {
                var text = String(value == null ? '' : value).replace(/[^\d.]/g, '');
                var parts = text.split('.');
                var whole = parts[0].replace(/^0+(\d)/, '$1');
                if (parts.length === 1) return whole;
                return whole + '.' + parts.slice(1).join('').slice(0, 2);
            }

            function qtyNumber(value) {
                if (!/^\d+$/.test(String(value || ''))) return 0;
                var qty = Number(value);
                if (!isFinite(qty) || qty < 1 || qty > 999) return 0;
                return qty;
            }

            function priceNumber(value) {
                var text = String(value == null ? '' : value).trim();
                if (!/^\d+(\.\d{1,2})?$/.test(text)) return 0;
                var amount = Number(text);
                return isFinite(amount) && amount > 0 ? amount : 0;
            }

            function ratePoints(rate) {
                var num = Number(rate);
                if (!isFinite(num)) return null;
                return Math.round(num * 100);
            }

            /* 比例付用产品上的门店、贸易商系数。其他结算方式优先用当前期数上的一对系数。 */
            function ratePairOf(plan, period) {
                if (!plan) return null;
                var store = plan.storeRate;
                var trader = plan.traderRate;
                if (plan.repayMethod !== '比例付') {
                    var pair = (plan.periodRates || {})[String(period || '')];
                    if (pair) {
                        store = pair.store;
                        trader = pair.trader;
                    }
                }
                var storePts = ratePoints(store);
                var traderPts = ratePoints(trader);
                if (storePts == null || traderPts == null || storePts <= 0 || traderPts <= 0) return null;
                /* 冷丰系数 = 1 + 门店系数 − 贸易商系数。货款区间仍按这个系数折算后的商品金额。 */
                return { storePts: storePts, traderPts: traderPts, multPts: 100 + storePts - traderPts };
            }

            /* 货款区间用的折算单价，不含贸易商系数。 */
            function quotedUnitCents(baseText, multPts) {
                var base = priceNumber(baseText);
                if (!base || !(multPts > 0)) return 0;
                return Math.round(Math.round(base * 100) * multPts / 100);
            }

            /* 售卖单价 = 标准售卖单价 ×（1 + 门店系数 − 贸易商系数）× 贸易商系数，四舍五入到分。售卖单价不可手改。 */
            function saleUnitCents(baseText, multPts, traderPts) {
                var base = priceNumber(baseText);
                if (!base || !(multPts > 0) || !(traderPts > 0)) return 0;
                return Math.round(Math.round(base * 100) * multPts * traderPts / 10000);
            }

            /* 标准售卖单价：商品包带出。明细「是否可修改」为是时，用手填值。 */
            function standardText(line) {
                if (!line) return '';
                if (line.priceTouched) return line.priceInput;
                return line.basePrice != null ? line.basePrice : line.priceInput;
            }

            function unitCentsOf(line, multPts) {
                return quotedUnitCents(standardText(line), multPts);
            }

            function saleUnitCentsOf(line, multPts, traderPts) {
                return saleUnitCents(standardText(line), multPts, traderPts);
            }

            /* 商品包金额 = 标准售卖单价 × 数量，不乘结算系数。改了标准售卖单价后按新单价计。 */
            function packageLineCents(line) {
                var qty = qtyNumber(line && line.qtyInput);
                var base = priceNumber(standardText(line));
                if (!qty || !base) return 0;
                return Math.round(base * 100) * qty;
            }

            function lineQuoteCents(line, multPts) {
                var qty = qtyNumber(line && line.qtyInput);
                var unit = unitCentsOf(line, multPts);
                if (!qty || !unit) return 0;
                return unit * qty;
            }

            function quotedGoods(lines, multPts) {
                var packageCents = 0;
                (lines || []).forEach(function (line) {
                    packageCents += packageLineCents(line);
                });
                return Math.round(packageCents * multPts / 100);
            }

            /* 需求总金额按整包测算；SKU 仍按单价到分，二者差额由一条明细承接。 */
            function quoteCreateLines(lines, pair) {
                var packageCents = 0;
                var rows = (lines || []).map(function (line, index) {
                    var qty = qtyNumber(line && line.qtyInput);
                    var standardCents = Math.round(priceNumber(standardText(line)) * 100);
                    var unit = pair && pair.multPts > 0 && pair.traderPts > 0
                        ? saleUnitCentsOf(line, pair.multPts, pair.traderPts)
                        : 0;
                    var original = qty && unit ? unit * qty : 0;
                    packageCents += qty && standardCents ? standardCents * qty : 0;
                    return {
                        index: index,
                        qty: qty,
                        standardCents: standardCents,
                        unit: unit,
                        original: original,
                        adjustment: 0,
                        amount: original
                    };
                });
                var goods = pair && pair.multPts > 0 ? Math.round(packageCents * pair.multPts / 100) : 0;
                var total = pair && pair.traderPts > 0 ? Math.round(goods * pair.traderPts / 100) : 0;
                var originalTotal = rows.reduce(function (sum, row) { return sum + row.original; }, 0);
                var tail = total - originalTotal;
                var carrier = null;
                if (tail) {
                    for (var i = rows.length - 1; i >= 0; i -= 1) {
                        if (rows[i].qty === 1 && rows[i].original + tail >= 1) {
                            carrier = rows[i];
                            break;
                        }
                    }
                    if (!carrier) {
                        rows.forEach(function (row) {
                            if (row.original + tail < 1) return;
                            if (!carrier || row.original > carrier.original || (row.original === carrier.original && row.index > carrier.index)) {
                                carrier = row;
                            }
                        });
                    }
                    if (carrier) {
                        carrier.adjustment = tail;
                        carrier.amount = carrier.original + tail;
                    }
                }
                return {
                    packageCents: packageCents,
                    goods: goods,
                    total: total,
                    originalTotal: originalTotal,
                    tail: tail,
                    carrierFound: !tail || !!carrier,
                    rows: rows
                };
            }

            function linesReady(lines) {
                var ready = false;
                var bad = false;
                (lines || []).forEach(function (line) {
                    var qty = qtyNumber(line && line.qtyInput);
                    if (!qty || !priceNumber(standardText(line))) bad = true;
                    else ready = true;
                });
                return ready && !bad;
            }

            function planCoversPackage(plan, pkg) {
                var names = plan && plan.packages || [];
                return names.indexOf(pkg.name) >= 0 || names.indexOf(pkg.code) >= 0;
            }

            /* 非比例付的系数在期数上。已选期数就用它，否则用该产品的第一个期数。 */
            function matchPeriodOf(plan) {
                var periods = plan && Array.isArray(plan.periods) ? plan.periods.map(String) : [];
                if (periods.indexOf(String(createPeriod.value)) >= 0) return String(createPeriod.value);
                return periods[0] || '';
            }

            function countStoreDemands(storeCode) {
                var count = 0;
                if (!storeCode) return 0;
                dataApi.list().forEach(function (item) {
                    if (!item || item.storeCode !== storeCode || COUNT_SKIP[item.status]) return;
                    count += 1;
                });
                return count;
            }

            function loadCreateStore(code) {
                createStoreCode.value = code || '';
                createGuarantorStoreCode.value = '';
                createPackageCode.value = '';
                createLines.value = [];
                createCycle.value = '';
                createMethod.value = '';
                createPeriod.value = '';
                var packageApi = window.RbtPackageData;
                createPackages.value = code && packageApi && typeof packageApi.forStore === 'function'
                    ? packageApi.forStore(code)
                    : [];
                createDemandCount.value = countStoreDemands(code);
            }

            function quotedPair(plan) {
                return ratePairOf(plan, matchPeriodOf(plan));
            }

            /* 能挂上这个商品包、并且系数算得出售价的产品。不看出不在货款区间。 */
            function quotablePlans(pkg, lines) {
                if (!pkg || !linesReady(lines)) return [];
                return createPlans.value.filter(function (plan) {
                    if (!planCoversPackage(plan, pkg)) return false;
                    var pair = quotedPair(plan);
                    return !!(pair && pair.multPts > 0);
                });
            }

            /* 货款区间对的是折算后的商品金额。每个候选产品先用自己的系数折算，再看是否落在自己的区间里。 */
            function planInRange(plan, lines) {
                var pair = quotedPair(plan);
                if (!pair || !(pair.multPts > 0)) return false;
                var goodsCents = quotedGoods(lines, pair.multPts);
                if (!(goodsCents > 0)) return false;
                var min = moneyCents(plan.amountMin);
                var max = moneyCents(plan.amountMax);
                return isFinite(min) && isFinite(max) && goodsCents >= min && goodsCents <= max;
            }

            function plansForPackage(pkg, lines) {
                return quotablePlans(pkg, lines).filter(function (plan) {
                    return planInRange(plan, lines);
                });
            }

            function plansCoveringPackage(pkg) {
                if (!pkg) return [];
                return createPlans.value.filter(function (plan) {
                    return planCoversPackage(plan, pkg);
                });
            }

            function settleChoice(plans) {
                var cycles = [];
                var seenCycle = {};
                plans.forEach(function (plan) {
                    if (plan.repayCycle && !seenCycle[plan.repayCycle]) {
                        seenCycle[plan.repayCycle] = true;
                        cycles.push(plan.repayCycle);
                    }
                });
                var cycle = cycles.indexOf(createCycle.value) >= 0
                    ? createCycle.value
                    : (cycles.indexOf('日结') >= 0 ? '日结' : (cycles[0] || ''));
                var methods = [];
                var seenMethod = {};
                plans.forEach(function (plan) {
                    if (plan.repayCycle === cycle && plan.repayMethod && !seenMethod[plan.repayMethod]) {
                        seenMethod[plan.repayMethod] = true;
                        methods.push(plan.repayMethod);
                    }
                });
                var method = methods.indexOf(createMethod.value) >= 0 ? createMethod.value : (methods[0] || '');
                var plan = null;
                plans.some(function (item) {
                    if (item.repayCycle === cycle && item.repayMethod === method) {
                        plan = item;
                        return true;
                    }
                    return false;
                });
                var periods = plan && Array.isArray(plan.periods) ? plan.periods.map(String) : [];
                var period = periods.indexOf(String(createPeriod.value)) >= 0 ? String(createPeriod.value) : (periods[0] || '');
                return { cycles: cycles, cycle: cycle, methods: methods, method: method, plan: plan, periods: periods, period: period };
            }

            function channelRatiosOf(plan) {
                var api = window.RbtSettleRatio;
                if (!api || !plan || plan.repayMethod !== '比例付' || typeof api.normalize !== 'function') return null;
                if (plan.settleRatioTiers && plan.settleRatioTiers.length) return null;
                if (plan.settleRatios && plan.settleRatios.length) return api.normalize(plan.settleRatios);
                var fallback = typeof api.parseRatio === 'function' ? api.parseRatio(plan.periodRatio) : '';
                if (!fallback || !api.CHANNELS) return null;
                return api.normalize(api.CHANNELS.map(function (channel) {
                    return { channel: channel, fallback: fallback, rows: [] };
                }));
            }

            var createView = computed(function () {
                var storeApi = window.RbtStoreData;
                var code = createStoreCode.value;
                var store = code && storeApi && typeof storeApi.get === 'function' ? storeApi.get(code) : null;
                var quota = store && typeof storeApi.quotaOf === 'function' ? storeApi.quotaOf(store) : null;
                var paid = store && typeof storeApi.depositPaidOf === 'function' ? storeApi.depositPaidOf(store) : false;
                var limit = store && typeof storeApi.demandLimitOf === 'function' ? storeApi.demandLimitOf(store) : 1;
                var block = '';
                if (store && !paid) block = '保证金未缴纳，无法发布需求';
                else if (store && createDemandCount.value >= limit) block = '需求次数已达上限，无法发布需求';
                else if (store && !(quota && quota.available > 0)) block = '可用额度不足，无法发布需求';
                var pkg = null;
                createPackages.value.some(function (item) {
                    if (item.code === createPackageCode.value) {
                        pkg = item;
                        return true;
                    }
                    return false;
                });
                var pending = false;
                createLines.value.forEach(function (line) {
                    if (!qtyNumber(line.qtyInput) || !priceNumber(standardText(line))) pending = true;
                });
                var quotable = pkg && !pending ? quotablePlans(pkg, createLines.value) : [];
                var matched = quotable.filter(function (plan) { return planInRange(plan, createLines.value); });
                /* 区间外也按候选产品把售价和结算字段算出来，只是不能发布。 */
                var choice = settleChoice(matched.length ? matched : quotable);
                var pair = ratePairOf(choice.plan, choice.period);
                var multPts = pair && pair.multPts > 0 ? pair.multPts : 0;
                var traderPts = pair && pair.traderPts > 0 ? pair.traderPts : 0;
                var quote = quoteCreateLines(createLines.value, pair);
                var lines = createLines.value.map(function (line, index) {
                    var qty = qtyNumber(line.qtyInput);
                    var standard = standardText(line);
                    var standardNum = priceNumber(standard);
                    var quoted = quote.rows[index] || {};
                    var unit = quoted.unit || 0;
                    var cents = quoted.amount || 0;
                    var adjustment = quoted.adjustment || 0;
                    return {
                        code: line.code,
                        name: line.name,
                        pack: line.pack,
                        canEdit: line.canEdit,
                        canDelete: line.canDelete,
                        qtyInput: line.qtyInput,
                        qtyText: qty ? String(qty) : '—',
                        stdValue: line.priceTouched ? String(line.priceInput || '') : (standardNum ? standardNum.toFixed(2) : ''),
                        stdText: standardNum ? standardNum.toFixed(2) : '—',
                        priceText: unit ? (unit / 100).toFixed(2) : '—',
                        adjustmentText: adjustment ? ((adjustment > 0 ? '+' : '') + centsText(adjustment)) : '—',
                        hasAdjustment: !!adjustment,
                        amount: cents ? yuanText(cents) : '—'
                    };
                });
                var packageCents = 0;
                var piece = 0;
                var kind = 0;
                createLines.value.forEach(function (line) {
                    var qty = qtyNumber(line.qtyInput);
                    packageCents += packageLineCents(line);
                    if (!(multPts && traderPts)) return;
                    var cents = saleUnitCentsOf(line, multPts, traderPts) * qty;
                    if (!cents) {
                        pending = true;
                        return;
                    }
                    piece += qty;
                    kind += 1;
                });
                var total = pair && multPts && traderPts && quote.total ? quote.total : NaN;
                var settleTip = '';
                if (pkg && !createLines.value.length) settleTip = '请至少保留一件商品';
                else if (pkg && pending && !multPts) settleTip = '请把商品数量和标准售卖单价填完整';
                else if (pkg && !plansCoveringPackage(pkg).length) settleTip = '商品未关联产品配置';
                else if (pkg && !matched.length && !quotable.length) settleTip = '门店系数与贸易商系数无法算出售价';
                else if (pkg && !matched.length) settleTip = '售价不在产品配置的货款区间内';
                else if (pkg && choice.plan && !multPts) settleTip = '门店系数与贸易商系数无法算出售价';
                else if (pkg && pending) settleTip = '请把商品数量和标准售卖单价填完整';
                else if (pkg && quota && packageCents > moneyCents(quota.available)) settleTip = '商品包金额须小于等于可用额度';
                else if (choice.plan && choice.plan.repayMethod === '比例付' && !(choice.plan.settleRatioTiers || []).length && !channelRatiosOf(choice.plan)) {
                    settleTip = '请先在产品配置中维护各渠道结算比例';
                }
                else if (quote.tail && !quote.carrierFound) settleTip = '尾差无法分配到商品明细';
                return {
                    storeCode: code,
                    stores: createStores.value,
                    requiresGuarantor: !!code && hasStoreTag(code, '需担保门店'),
                    quota: store && quota ? {
                        total: centsText(moneyCents(quota.total)),
                        occupied: centsText(moneyCents(quota.occupied)),
                        available: centsText(moneyCents(quota.available)),
                        count: createDemandCount.value + ' / ' + limit,
                        deposit: paid ? '已缴纳' : '未缴纳'
                    } : null,
                    block: block,
                    packageCode: createPackageCode.value,
                    packageDisabled: !store || !!block,
                    packagePlaceholder: !store ? '请先选择门店' : (createPackages.value.length ? '请选择商品包' : '该门店没有可用商品包'),
                    packages: createPackages.value.map(function (item) {
                        return { code: item.code, label: (item.name || item.code) + '（' + item.code + '）' };
                    }),
                    skus: lines,
                    skuEmpty: pkg ? '该商品包暂无商品' : '请先选择商品包',
                    kind: kind,
                    piece: piece,
                    product: choice.plan ? ((choice.plan.name || choice.plan.code) + '（' + (choice.plan.code || '—') + '）') : '—',
                    cycles: choice.cycles,
                    cycle: choice.cycle,
                    methods: choice.methods,
                    method: choice.method,
                    showPeriod: !!(choice.method && choice.method !== '比例付'),
                    periods: choice.periods,
                    period: choice.period,
                    total: isFinite(total) ? yuanText(total) : '—',
                    settleTip: block ? '' : settleTip
                };
            });

            function hasStoreTag(code, name) {
                var tagStore = window.BusinessTagPrototypeStore;
                var tags = tagStore ? tagStore.tagsFor('RBT_STORE', code) : [];
                return tags.some(function (tag) { return tag.name === name; });
            }

            function createDemand() {
                var storeApi = window.RbtStoreData;
                var stores = storeApi && typeof storeApi.list === 'function' ? storeApi.list() : [];
                var demandStores = [];
                var guarantorStores = [];
                stores.forEach(function (item) {
                    if (!item || !item.code || item.enabled === false) return;
                    var options = hasStoreTag(item.code, '担保门店') ? guarantorStores : demandStores;
                    options.push({ code: item.code, label: (item.name || item.code) + '（' + item.code + '）' });
                });
                createStores.value = demandStores;
                createGuarantorStores.value = guarantorStores;
                var installmentApi = window.RbtInstallmentData;
                createPlans.value = installmentApi && typeof installmentApi.list === 'function' ? installmentApi.list() : [];
                loadCreateStore('');
                createPaymentMethod.value = '线上支付';
                createOpen.value = true;
            }

            function onCreateStore(event) {
                loadCreateStore(event && event.target ? event.target.value : '');
            }

            function onCreatePackage(event) {
                var code = event && event.target ? event.target.value : '';
                createPackageCode.value = code;
                createCycle.value = '';
                createMethod.value = '';
                createPeriod.value = '';
                var pkg = null;
                createPackages.value.some(function (item) {
                    if (item.code === code) {
                        pkg = item;
                        return true;
                    }
                    return false;
                });
                createLines.value = pkg ? (pkg.skus || []).map(function (line) {
                    var base = line.salePrice && line.salePrice !== '—' ? String(line.salePrice).replace(/,/g, '') : '';
                    return {
                        code: line.code,
                        name: line.name || line.code,
                        pack: packText(line.unit, line.spec),
                        canEdit: line.canEdit === '是',
                        canDelete: line.canDelete === '是',
                        qtyInput: line.qty && line.qty !== '—' ? String(line.qty) : '',
                        basePrice: base,
                        priceInput: base,
                        priceTouched: false
                    };
                }) : [];
            }

            function patchCreateLine(code, field, value) {
                createLines.value = createLines.value.map(function (line) {
                    if (line.code !== code) return line;
                    var next = Object.assign({}, line);
                    next[field] = value;
                    return next;
                });
            }

            function onCreateQty(code, event) {
                patchCreateLine(code, 'qtyInput', cleanQty(event && event.target ? event.target.value : ''));
            }

            function onCreateStdPrice(code, event) {
                var next = cleanPrice(event && event.target ? event.target.value : '');
                createLines.value = createLines.value.map(function (line) {
                    if (line.code !== code) return line;
                    return Object.assign({}, line, { priceInput: next, priceTouched: true });
                });
            }

            function onCreateRemove(code) {
                createLines.value = createLines.value.filter(function (line) { return line.code !== code; });
            }

            function onCreateCycle(event) {
                createCycle.value = event && event.target ? event.target.value : '';
                createMethod.value = '';
                createPeriod.value = '';
            }

            function onCreateMethod(event) {
                createMethod.value = event && event.target ? event.target.value : '';
                createPeriod.value = '';
            }

            function onCreatePeriod(event) {
                createPeriod.value = event && event.target ? event.target.value : '';
            }

            function nextDemandCode(rows) {
                var max = 0;
                (rows || []).forEach(function (item) {
                    var matched = String(item && item.code || '').match(/^XQ(\d+)$/);
                    if (matched) max = Math.max(max, parseInt(matched[1], 10));
                });
                return 'XQ' + String(max + 1).padStart(5, '0');
            }

            function publishCreate() {
                var view = createView.value;
                if (!createStoreCode.value) {
                    if (ElMessage) ElMessage.error('请选择门店');
                    return;
                }
                var storeApi = window.RbtStoreData;
                var guarantor = null;
                if (hasStoreTag(createStoreCode.value, '需担保门店')) {
                    if (createGuarantorStoreCode.value && storeApi && typeof storeApi.get === 'function') {
                        guarantor = storeApi.get(createGuarantorStoreCode.value);
                    }
                    if (!guarantor || guarantor.enabled === false || guarantor.code === createStoreCode.value || !hasStoreTag(guarantor.code, '担保门店')) {
                        if (ElMessage) ElMessage.error('请选择有效的担保门店');
                        return;
                    }
                }
                if (view.block) {
                    if (ElMessage) ElMessage.error(view.block);
                    return;
                }
                if (!createPackageCode.value) {
                    if (ElMessage) ElMessage.error('请选择商品包');
                    return;
                }
                if (view.settleTip) {
                    if (ElMessage) ElMessage.error(view.settleTip);
                    return;
                }
                if (!view.cycle || !view.method || (view.showPeriod && !view.period)) {
                    if (ElMessage) ElMessage.error('请补齐结算周期、结算方式和结算期数');
                    return;
                }
                var pkg = null;
                createPackages.value.some(function (item) {
                    if (item.code === createPackageCode.value) {
                        pkg = item;
                        return true;
                    }
                    return false;
                });
                var choice = settleChoice(plansForPackage(pkg, createLines.value));
                var plan = choice.plan;
                var pair = ratePairOf(plan, choice.period);
                if (!pair || pair.multPts <= 0) {
                    if (ElMessage) ElMessage.error('门店系数与贸易商系数无法算出售价');
                    return;
                }
                var quote = quoteCreateLines(createLines.value, pair);
                if (!quote.carrierFound || quote.rows.reduce(function (sum, row) { return sum + row.amount; }, 0) !== quote.total) {
                    if (ElMessage) ElMessage.error('需求单金额计算异常，请刷新金额后重新发布');
                    return;
                }
                var skus = createLines.value.map(function (line, index) {
                    var qty = qtyNumber(line.qtyInput);
                    var quoted = quote.rows[index];
                    return {
                        code: line.code,
                        name: line.name,
                        standardPrice: (quoted.standardCents / 100).toFixed(2),
                        salePrice: (quoted.unit / 100).toFixed(2),
                        qty: qty,
                        originalAmount: centsText(quoted.original).replace(/,/g, ''),
                        roundingAdjustment: centsText(quoted.adjustment).replace(/,/g, ''),
                        amount: centsText(quoted.amount).replace(/,/g, '')
                    };
                });
                var ratios = plan && plan.repayMethod === '比例付' ? channelRatiosOf(plan) : null;
                var store = storeApi && typeof storeApi.get === 'function' ? storeApi.get(createStoreCode.value) : null;
                if (!store || !plan) {
                    if (ElMessage) ElMessage.error('发布信息不完整');
                    return;
                }
                var when = dataApi.nowText();
                var rows = dataApi.list();
                var created = {
                    code: nextDemandCode(rows),
                    storeCode: store.code,
                    storeName: store.name || store.code,
                    packageCode: pkg.code,
                    packageName: pkg.name || pkg.code,
                    packageAmount: centsText(quote.packageCents).replace(/,/g, ''),
                    skus: skus,
                    goodsAmount: centsText(quote.goods).replace(/,/g, ''),
                    serviceFee: centsText(quote.total - quote.goods).replace(/,/g, ''),
                    amount: centsText(quote.total).replace(/,/g, ''),
                    roundingAdjustment: centsText(quote.tail).replace(/,/g, ''),
                    installmentCode: plan.code,
                    installmentName: plan.name || plan.code,
                    repayCycle: choice.cycle,
                    repayMethod: choice.method,
                    paymentMethod: createPaymentMethod.value,
                    repayPeriod: choice.method === '比例付' ? '' : String(choice.period),
                    settleRatios: ratios ? JSON.parse(JSON.stringify(ratios)) : [],
                    settleRatioTiers: JSON.parse(JSON.stringify(plan.settleRatioTiers || [])),
                    dailyAmount: '',
                    status: '待门店确认发布',
                    quotaHeld: false,
                    creator: '平台',
                    createdAt: when,
                    updater: '平台',
                    updatedAt: when,
                    logs: [{ time: when, operator: '平台', content: '平台代门店发布需求，等待门店确认发布' }]
                };
                if (guarantor) {
                    created.guarantorStoreCode = guarantor.code;
                    created.guarantorStoreName = guarantor.name || guarantor.code;
                }
                if (typeof dataApi.occupyDemandQuota === 'function') dataApi.occupyDemandQuota(created);
                rows.unshift(created);
                dataApi.save(rows);
                createOpen.value = false;
                refreshTable();
                if (ElMessage) ElMessage.success('需求已发布，等待门店确认');
            }

            window.addEventListener('rbt-demand-ratio-saved', refreshTable);
            document.addEventListener('visibilitychange', function () {
                if (document.visibilityState === 'visible') refreshTable();
            });
            window.addEventListener('focus', refreshTable);
            window.setInterval(refreshTable, 30000);

            /* 经营数据中心等外链：?demandCode=XQ00028 打开对应需求详情 */
            window.setTimeout(function () {
                try {
                    var q = new URLSearchParams(window.location.search || '');
                    var code = q.get('demandCode') || q.get('code');
                    if (!code) return;
                    var item = dataApi.get(code);
                    if (item) openDetail(item);
                } catch (e) { /* ignore */ }
            }, 0);

            return {
                table: table,
                slots: slots,
                columns: columns,
                requestRows: requestRows,
                statusType: statusType,
                hasRatio: hasRatio,
                pendingRatioText: pendingRatioText,
                canEditRatio: canEditRatio,
                openRatio: openRatio,
                openEditRatio: openEditRatio,
                openDetail: openDetail,
                canGoAudit: canGoAudit,
                goAudit: goAudit,
                canGoSign: canGoSign,
                goSign: goSign,
                canVoid: canVoid,
                voidDemand: voidDemand,
                canRepublish: canRepublish,
                republishDemand: republishDemand,
                refreshTable: refreshTable,
                auditOpen: auditOpen,
                auditForm: auditForm,
                openAuditConfig: openAuditConfig,
                saveAuditConfig: saveAuditConfig,
                acceptOpen: acceptOpen,
                acceptForm: acceptForm,
                openAcceptTimeout: openAcceptTimeout,
                onAcceptMinutes: onAcceptMinutes,
                saveAcceptTimeout: saveAcceptTimeout,
                reasonOpen: reasonOpen,
                reasonList: reasonList,
                reasonDraft: reasonDraft,
                openWithdrawReasons: openWithdrawReasons,
                addWithdrawReason: addWithdrawReason,
                removeWithdrawReason: removeWithdrawReason,
                saveWithdrawReasonConfig: saveWithdrawReasonConfig,
                createOpen: createOpen,
                createView: createView,
                createGuarantorStoreCode: createGuarantorStoreCode,
                createGuarantorStores: createGuarantorStores,
                createPaymentMethod: createPaymentMethod,
                createDemand: createDemand,
                onCreateStore: onCreateStore,
                onCreatePackage: onCreatePackage,
                onCreateQty: onCreateQty,
                onCreateStdPrice: onCreateStdPrice,
                onCreateRemove: onCreateRemove,
                onCreateCycle: onCreateCycle,
                onCreateMethod: onCreateMethod,
                onCreatePeriod: onCreatePeriod,
                publishCreate: publishCreate
            };
        }
    }, '#rbtDemandApp', {
        services: {},
        warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
        permissions: [],
        layoutDensity: 'default'
    });
})();
