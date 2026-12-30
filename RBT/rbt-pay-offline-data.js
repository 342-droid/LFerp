/* 付款侧线下转账：只挂在付款相关页，读取需求单已有的付款方式和付款凭证，不改需求单、交易单方案。 */
(function () {
    var api = window.RbtDemandData;
    if (!api || typeof api.list !== 'function' || typeof api.get !== 'function') return;

    var KEY = 'rbt_pay_offline_v1';
    var OFFLINE_PURCHASE_KEY = 'rbt_ledger_offline_purchase_v2';
    var rawList = api.list.bind(api);
    var rawGet = api.get.bind(api);
    var rawSavePaymentVoucher = typeof api.savePaymentVoucher === 'function' ? api.savePaymentVoucher.bind(api) : null;
    /* 线下采购演示：两家已确定供应商，各记一条结款，并挂原始需求单。 */
    var OFFLINE_PURCHASE_SEEDS = [
        {
            id: 'CG00002',
            demandCode: 'XQ00026',
            createdAt: '2026-12-18 15:06:00',
            pays: [
                {
                    id: '1',
                    supplierName: '杭州鲜品供应链有限公司',
                    amount: '18600.00',
                    voucher: { name: '鲜品采购付款凭证.png', type: 'image/png', data: '', uploadedAt: '2026-12-18 15:06:00', uploadedBy: '王丽' }
                }
            ]
        },
        {
            id: 'CG00003',
            demandCode: 'XQ00016',
            createdAt: '2026-12-18 15:18:22',
            pays: [
                {
                    id: '1',
                    supplierName: '宁波海产冻品有限公司',
                    amount: '9200.00',
                    voucher: { name: '海产采购付款凭证.png', type: 'image/png', data: '', uploadedAt: '2026-12-18 15:18:22', uploadedBy: '王丽' }
                }
            ]
        }
    ];

    function nowText() {
        return typeof api.nowText === 'function' ? api.nowText() : '';
    }

    function readOverlay() {
        try {
            var raw = sessionStorage.getItem(KEY);
            var data = raw ? JSON.parse(raw) : null;
            return data && typeof data === 'object' ? data : {};
        } catch (e) {
            return {};
        }
    }

    function writeOverlay(data) {
        sessionStorage.setItem(KEY, JSON.stringify(data || {}));
    }

    function paymentMethodOf(item, extra) {
        var method = extra && extra.paymentMethod ? extra.paymentMethod : (item && item.paymentMethod);
        return method === '线下转账' ? '线下转账' : '线上支付';
    }

    function traderVoucherOf(item, extra) {
        if (item && item.paymentVoucher && String(item.paymentVoucher.name || '').trim()) return item.paymentVoucher;
        if (extra && extra.payVoucher && String(extra.payVoucher.name || '').trim()) return extra.payVoucher;
        return item && item.payVoucher ? item.payVoucher : null;
    }

    /* 付款侧演示金额阶梯。只挂在付款相关页，不改需求单管理里的结算比例。 */
    function demoTier(min, max, pos, live, shop, minimum, subs) {
        return {
            min: min,
            max: max,
            dailyMinimum: minimum,
            ratios: [
                { channel: 'POS', fallback: pos, rows: [], subs: subs || [] },
                { channel: '直播', fallback: live, rows: [] },
                { channel: '商城', fallback: shop, rows: [] }
            ]
        };
    }

    var PAY_TIER_DEMOS = {
        XQ00026: [
            demoTier(0, 1000000, '8.00', '10.00', '9.00', '80.00', [{ name: '堂食', ratio: '7.00' }]),
            demoTier(1000000, 2000000, '10.00', '12.00', '11.00', '100.00', [{ name: '外卖', ratio: '11.00' }]),
            demoTier(2000000, null, '12.00', '15.00', '13.00', '150.00', [{ name: '团购', ratio: '10.00' }])
        ],
        XQ00027: [
            demoTier(0, 1000000, '8.00', '10.00', '9.00', '80.00', [{ name: '堂食', ratio: '7.00' }]),
            demoTier(1000000, 2000000, '10.00', '12.00', '11.00', '100.00', [{ name: '外卖', ratio: '11.00' }]),
            demoTier(2000000, null, '12.00', '15.00', '13.00', '150.00', [{ name: '团购', ratio: '10.00' }])
        ],
        /* 门店付款中。命中档配了堂食、团购，外卖未单独配置，每日付款按二级渠道拆开计算。 */
        XQ00016: [
            demoTier(0, 1000000, '8.00', '10.00', '9.00', '80.00', [{ name: '堂食', ratio: '7.00' }]),
            demoTier(1000000, 2000000, '10.00', '12.00', '11.00', '100.00', [{ name: '外卖', ratio: '11.00' }]),
            demoTier(2000000, null, '12.00', '15.00', '13.00', '150.00', [{ name: '堂食', ratio: '9.00' }, { name: '团购', ratio: '10.00' }])
        ]
    };

    function repaidCentsOf(item) {
        var daily = window.RbtDailyFulfill;
        if (!daily || typeof daily.daysOf !== 'function') return 0;
        var repaid = 0;
        daily.daysOf(item).forEach(function (row) {
            if (!row || row.fundStatus === 'failed' || row.fundStatus === 'inflight') return;
            if (row.actual === '' || row.actual == null) return;
            repaid += Math.round((Number(row.actual) || 0) * 100);
        });
        return repaid;
    }

    function applyTierDemo(item) {
        var tiers = item && PAY_TIER_DEMOS[item.code];
        if (!tiers) return item;
        var ratioApi = window.RbtSettleRatio;
        var first = (tiers[0] && tiers[0].ratios) || [];
        item.settleRatioTiers = JSON.parse(JSON.stringify(tiers));
        item.settleRatios = JSON.parse(JSON.stringify(first));
        item.settleRatioVersions = [{
            effectiveFrom: '',
            ratios: JSON.parse(JSON.stringify(first)),
            tiers: JSON.parse(JSON.stringify(tiers)),
            reason: '',
            operator: '',
            createdAt: item.createdAt || ''
        }];
        /* 当前比例按累计已还取档，日付款仍按每天计算前的累计已还取档。 */
        var picked = ratioApi && typeof ratioApi.ratiosForAmount === 'function'
            ? ratioApi.ratiosForAmount(tiers, repaidCentsOf(item))
            : first;
        item.settleRatios = JSON.parse(JSON.stringify(picked || first));
        item.settleRatioVersions[0].ratios = JSON.parse(JSON.stringify(picked || first));
        return item;
    }

    function merge(item) {
        if (!item) return item;
        ensurePayOfflineSeeds();
        var extra = readOverlay()[item.code] || {};
        var next = applyTierDemo(Object.assign({}, item));
        next.paymentMethod = paymentMethodOf(item, extra);
        var traderVoucher = traderVoucherOf(item, extra);
        if (traderVoucher) {
            next.paymentVoucher = cloneVoucher(traderVoucher);
            next.payVoucher = next.paymentVoucher;
        }
        if (extra.lengfengCollectVoucher) next.lengfengCollectVoucher = cloneVoucher(extra.lengfengCollectVoucher);
        if (extra.providerCollectVoucher) next.providerCollectVoucher = cloneVoucher(extra.providerCollectVoucher);
        if (extra.purchasePays) next.purchasePays = extra.purchasePays;
        if (extra.supplementVoucher) next.supplementVoucher = cloneVoucher(extra.supplementVoucher);
        else if (!(next.supplementVoucher && String(next.supplementVoucher.name || '').trim()) && SUPPLEMENT_DEMOS[next.code]) {
            next.supplementVoucher = cloneVoucher(SUPPLEMENT_DEMOS[next.code]);
        }
        return next;
    }

    function payWayOf(item) {
        var row = item && item.code ? merge(rawGet(item.code) || item) : item;
        return paymentMethodOf(row);
    }

    function isOfflinePay(item) {
        return payWayOf(item) === '线下转账';
    }

    function hasPayVoucher(item) {
        var row = item && item.code ? merge(rawGet(item.code) || item) : item;
        return !!(row && traderVoucherOf(row, readOverlay()[row.code] || {}));
    }

    /* 线上支付在进入平台履约中时视为上游已到账。线下转账要等贸易商付款凭证上传。 */
    function upstreamArrived(item) {
        if (!item) return false;
        if (isOfflinePay(item)) return hasPayVoucher(item);
        return true;
    }

    function voucherPayload(file, operator) {
        return {
            name: String(file && file.name || '').trim(),
            type: file && file.type || '',
            data: file && file.data || '',
            uploadedAt: nowText(),
            uploadedBy: operator || '王丽'
        };
    }

    function saveOverlayField(code, key, file, operator, emptyReason) {
        var demand = rawGet(code);
        if (!demand) return { ok: false, reason: '需求单不存在' };
        var current = merge(demand);
        if (!isOfflinePay(current)) return { ok: false, reason: '当前不是线下转账' };
        if (current.status !== '平台履约中' && current.status !== '门店付款中' && current.status !== '已完成') {
            return { ok: false, reason: '当前不能上传付款凭证' };
        }
        var payload = voucherPayload(file, operator);
        if (!payload.name) return { ok: false, reason: emptyReason };
        var data = readOverlay();
        var row = data[code] || {};
        row[key] = payload;
        if (key === 'lengfengCollectVoucher') {
            var pays = Array.isArray(row.purchasePays) ? row.purchasePays.slice() : [];
            if (pays.length <= 1) {
                pays = [{
                    id: (pays[0] && pays[0].id) || '1',
                    supplierName: (pays[0] && pays[0].supplierName) || '真实供应商',
                    amount: (pays[0] && pays[0].amount) || '',
                    voucher: payload
                }];
            } else {
                pays[pays.length - 1] = Object.assign({}, pays[pays.length - 1], { voucher: payload });
            }
            row.purchasePays = pays;
        }
        data[code] = row;
        writeOverlay(data);
        return { ok: true, demand: merge(rawGet(code) || demand) };
    }

    var OVERLAY_KEYS = ['payVoucher', 'lengfengCollectVoucher', 'providerCollectVoucher', 'purchasePays'];

    function stripOverlayFields(item) {
        if (!item) return item;
        var next = Object.assign({}, item);
        OVERLAY_KEYS.forEach(function (key) { delete next[key]; });
        return next;
    }

    api.list = function () {
        return rawList().map(merge);
    };
    api.get = function (code) {
        return merge(rawGet(code));
    };
    if (typeof api.save === 'function') {
        var rawSave = api.save.bind(api);
        api.save = function (list) {
            return rawSave((list || []).map(stripOverlayFields));
        };
    }
    api.payWayOf = payWayOf;
    api.isOfflinePay = isOfflinePay;
    api.hasPayVoucher = hasPayVoucher;
    api.upstreamArrived = upstreamArrived;
    api.savePayVoucher = function (code, file, operator) {
        if (rawSavePaymentVoucher) {
            var saved = rawSavePaymentVoucher(code, file, operator);
            if (saved && saved.ok) return { ok: true, demand: merge(rawGet(code) || saved.demand) };
            if (saved && saved.reason && saved.reason !== '当前需求单不能上传付款凭证') return saved;
        }
        return saveOverlayField(code, 'payVoucher', file, operator, '请选择贸易商付款凭证');
    };
    /* 结款台账上传贸易商付款凭证只记付款侧，不回写需求单。 */
    api.saveLedgerPayVoucher = function (code, file, operator) {
        return saveOverlayField(code, 'payVoucher', file, operator, '请选择贸易商付款凭证');
    };
    api.saveCollectVoucher = function (code, role, file, operator) {
        var key = role === 'provider' ? 'providerCollectVoucher' : (role === 'lengfeng' ? 'lengfengCollectVoucher' : '');
        if (!key) return { ok: false, reason: '付款凭证类型不正确' };
        /* 冷丰采购付给真实供应商始终是转账，线上支付的需求单也可以上传采购凭证。 */
        if (role === 'lengfeng') return savePurchaseVoucher(code, file, operator);
        return saveOverlayField(code, key, file, operator, '请选择付款凭证');
    };

    function moneyText(value) {
        var num = Number(value);
        if (!isFinite(num) || num <= 0) return '';
        return num.toFixed(2);
    }

    function demoVoucherData(name) {
        var title = String(name || '付款凭证').replace(/[<>&]/g, '');
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480">' +
            '<rect width="720" height="480" fill="#fffaf3"/>' +
            '<rect x="28" y="28" width="664" height="424" rx="12" fill="#ffffff" stroke="#e6c9a0"/>' +
            '<text x="56" y="96" font-size="32" font-family="sans-serif" fill="#303133">付款凭证</text>' +
            '<text x="56" y="150" font-size="22" font-family="sans-serif" fill="#606266">' + title + '</text>' +
            '</svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    function cloneVoucher(voucher) {
        if (!voucher) return null;
        var next = Object.assign({}, voucher);
        var name = String(next.name || '').trim();
        if (name && !String(next.data || '').trim() && /\.(png|jpe?g|gif|webp)$/i.test(name)) {
            next.data = demoVoucherData(name);
            next.type = next.type || 'image/svg+xml';
        }
        return next;
    }

    /* 结款台账演示：XQ00023 已在需求单上传补缴凭证，台账才出现货款补缴。不改需求单管理里的待补缴状态。 */
    var SUPPLEMENT_DEMOS = {
        XQ00023: { name: '门店补缴凭证.png', type: 'image/png', data: '', uploadedAt: '2026-11-03 09:16:40', uploadedBy: '喻巧' }
    };

    /* 付款页演示：已有服务商服务费的付款单改成线下转账，方便验收冷丰付服务商付款凭证。不改需求单管理里的付款方式。 */
    var PAY_OFFLINE_SEEDS = {
        XQ00023: {
            paymentMethod: '线下转账',
            payVoucher: { name: '贸易商付款凭证.png', type: 'image/png', data: '', uploadedAt: '2026-11-02 10:20:16', uploadedBy: '王丽' }
        },
        XQ00024: {
            paymentMethod: '线下转账',
            payVoucher: { name: '贸易商付款凭证.png', type: 'image/png', data: '', uploadedAt: '2025-12-18 16:20:08', uploadedBy: '王丽' },
            providerCollectVoucher: { name: '冷丰付服务商付款凭证.png', type: 'image/png', data: '', uploadedAt: '2025-12-18 17:08:26', uploadedBy: '王丽' }
        },
        XQ00016: {
            paymentMethod: '线下转账',
            payVoucher: { name: '贸易商付款凭证.png', type: 'image/png', data: '', uploadedAt: '2026-11-07 09:30:05', uploadedBy: '王丽' }
        }
    };

    var payOfflineSeeded = false;

    function ensurePayOfflineSeeds() {
        if (payOfflineSeeded) return;
        payOfflineSeeded = true;
        var data = readOverlay();
        var changed = false;
        Object.keys(PAY_OFFLINE_SEEDS).forEach(function (code) {
            if (!rawGet(code)) return;
            var seed = PAY_OFFLINE_SEEDS[code];
            var row = data[code] || {};
            if (row.paymentMethod) return;
            data[code] = Object.assign({}, seed, row, { paymentMethod: '线下转账' });
            changed = true;
        });
        if (changed) writeOverlay(data);
    }

    function clonePays(pays) {
        return (pays || []).map(function (pay) {
            return {
                id: String(pay && pay.id || ''),
                supplierName: String(pay && pay.supplierName || '').trim(),
                amount: pay && pay.amount ? String(pay.amount) : '',
                voucher: cloneVoucher(pay && pay.voucher)
            };
        });
    }

    function cloneOffline(row) {
        return {
            id: String(row && row.id || ''),
            demandCode: String(row && row.demandCode || '').trim(),
            createdAt: String(row && row.createdAt || ''),
            pays: clonePays(row && row.pays)
        };
    }

    /* 线上采购演示：采购单已确定供应商和金额，台账按采购单生成，不上传付款凭证。 */
    var ONLINE_PURCHASE_SEEDS = [
        {
            poNo: 'PO202612180027',
            demandCode: 'XQ00027',
            supplierName: '上海鲜达供应链',
            amount: '44800.00',
            docStatus: '已完成',
            payStatus: '已结款',
            createdAt: '2026-11-02 10:18:00',
            paidAt: '2026-11-03 10:12:00'
        },
        {
            poNo: 'PO202612180026',
            demandCode: 'XQ00026',
            supplierName: '浙北农产品合作社',
            amount: '12000.00',
            docStatus: '部分收货',
            payStatus: '待付款',
            createdAt: '2026-12-18 11:20:00',
            paidAt: ''
        }
    ];

    function cloneOnline(row) {
        return {
            poNo: String(row && row.poNo || '').trim(),
            demandCode: String(row && row.demandCode || '').trim(),
            supplierName: String(row && row.supplierName || '').trim(),
            amount: row && row.amount ? String(row.amount) : '',
            docStatus: String(row && row.docStatus || '').trim(),
            payStatus: row && row.payStatus === '已结款' ? '已结款' : '待付款',
            createdAt: String(row && row.createdAt || ''),
            paidAt: String(row && row.paidAt || '')
        };
    }

    function listOnlinePurchases(demandCode) {
        var code = String(demandCode || '').trim();
        return ONLINE_PURCHASE_SEEDS.map(cloneOnline).filter(function (row) {
            if (!row.poNo || !row.supplierName) return false;
            if (row.docStatus === '待审核' || row.docStatus === '已驳回' || row.docStatus === '已取消') return false;
            return !code || row.demandCode === code;
        });
    }

    function getOnlinePurchase(poNo) {
        var no = String(poNo || '').trim();
        if (!no) return null;
        return listOnlinePurchases().filter(function (row) { return row.poNo === no; })[0] || null;
    }

    function readOfflinePurchases() {
        try {
            var raw = sessionStorage.getItem(OFFLINE_PURCHASE_KEY);
            var data = raw ? JSON.parse(raw) : null;
            if (Array.isArray(data) && data.length) return data.map(cloneOffline);
        } catch (e) {}
        return OFFLINE_PURCHASE_SEEDS.map(cloneOffline);
    }

    function writeOfflinePurchases(list) {
        sessionStorage.setItem(OFFLINE_PURCHASE_KEY, JSON.stringify((list || []).map(cloneOffline)));
    }

    function nextPayId(pays) {
        var max = 0;
        (pays || []).forEach(function (pay) {
            var num = Number(pay && pay.id);
            if (isFinite(num) && num > max) max = num;
        });
        return String(max + 1);
    }

    function nextOfflineId(list) {
        var max = 0;
        (list || []).forEach(function (row) {
            var digits = String(row && row.id || '').replace(/\D/g, '');
            var num = Number(digits);
            if (isFinite(num) && num > max) max = num;
        });
        var next = String(max + 1);
        while (next.length < 5) next = '0' + next;
        return 'CG' + next;
    }

    function purchasePaysOfDemand(code) {
        var demand = merge(rawGet(code));
        if (!demand) return [];
        if (Array.isArray(demand.purchasePays) && demand.purchasePays.length) return clonePays(demand.purchasePays);
        if (demand.lengfengCollectVoucher && String(demand.lengfengCollectVoucher.name || '').trim()) {
            return [{
                id: '1',
                supplierName: '真实供应商',
                amount: '',
                voucher: Object.assign({}, demand.lengfengCollectVoucher)
            }];
        }
        return [];
    }

    function writeDemandPays(code, pays) {
        var data = readOverlay();
        var row = data[code] || {};
        row.purchasePays = clonePays(pays);
        var last = row.purchasePays.length ? row.purchasePays[row.purchasePays.length - 1] : null;
        if (last && last.voucher) row.lengfengCollectVoucher = last.voucher;
        data[code] = row;
        writeOverlay(data);
    }

    function savePurchaseVoucher(code, file, operator) {
        var demand = rawGet(code);
        if (!demand) return { ok: false, reason: '需求单不存在' };
        var current = merge(demand);
        if (current.status !== '平台履约中' && current.status !== '门店付款中' && current.status !== '已完成') {
            return { ok: false, reason: '当前不能上传付款凭证' };
        }
        var payload = voucherPayload(file, operator);
        if (!payload.name) return { ok: false, reason: '请选择付款凭证' };
        var pays = purchasePaysOfDemand(code);
        if (!pays.length) {
            pays = [{ id: '1', supplierName: '真实供应商', amount: '', voucher: payload }];
        } else {
            pays[pays.length - 1] = Object.assign({}, pays[pays.length - 1], { voucher: payload });
        }
        writeDemandPays(code, pays);
        return { ok: true, demand: merge(rawGet(code) || demand) };
    }

    function savePurchasePay(target, spec, operator) {
        var supplierName = String(spec && spec.supplierName || '').trim();
        var amount = moneyText(spec && spec.amount);
        var payload = voucherPayload(spec && spec.file, operator);
        var payId = String(spec && spec.payId || '').trim();
        if (!supplierName) return { ok: false, reason: '请填写供应商名称' };
        if (supplierName === '真实供应商') return { ok: false, reason: '请填写供应商名称' };
        if (!amount && !payId) return { ok: false, reason: '请填写付款金额' };
        if (!payload.name) return { ok: false, reason: '请选择付款凭证' };
        if (target && target.kind === 'offline') {
            var list = readOfflinePurchases();
            var row = list.filter(function (item) { return item.id === target.id; })[0];
            if (!row) return { ok: false, reason: '采购结款不存在' };
            if (payId) {
                var found = false;
                row.pays = row.pays.map(function (pay) {
                    if (pay.id !== payId) return pay;
                    found = true;
                    return { id: pay.id, supplierName: supplierName, amount: amount || pay.amount, voucher: payload };
                });
                if (!found) return { ok: false, reason: '付款凭证不存在' };
            } else {
                row.pays.push({ id: nextPayId(row.pays), supplierName: supplierName, amount: amount, voucher: payload });
            }
            writeOfflinePurchases(list);
            return { ok: true };
        }
        var code = target && target.demandCode;
        var demand = rawGet(code);
        if (!demand) return { ok: false, reason: '需求单不存在' };
        var current = merge(demand);
        if (current.status !== '平台履约中' && current.status !== '门店付款中' && current.status !== '已完成') {
            return { ok: false, reason: '当前不能上传付款凭证' };
        }
        var pays = purchasePaysOfDemand(code);
        if (payId) {
            var hit = false;
            pays = pays.map(function (pay) {
                if (pay.id !== payId) return pay;
                hit = true;
                return { id: pay.id, supplierName: supplierName, amount: amount || pay.amount, voucher: payload };
            });
            if (!hit) return { ok: false, reason: '付款凭证不存在' };
        } else {
            pays.push({ id: nextPayId(pays), supplierName: supplierName, amount: amount, voucher: payload });
        }
        writeDemandPays(code, pays);
        return { ok: true, demand: merge(rawGet(code) || demand) };
    }

    function providerFeeAmount(item) {
        var pack = typeof api.deductSettlement === 'function' ? api.deductSettlement(item) : null;
        var num = Number(pack && pack.provider);
        return isFinite(num) ? num : 0;
    }

    function saveFeeVoucher(code, file, operator) {
        var demand = merge(rawGet(code));
        if (!demand) return { ok: false, reason: '需求单不存在' };
        if (!String(demand.providerName || '').trim() || !(providerFeeAmount(demand) > 0)) {
            return { ok: false, reason: '当前需求单没有服务商服务费' };
        }
        return saveOverlayField(code, 'providerCollectVoucher', file, operator, '请选择付款凭证');
    }

    api.purchasePaysOf = purchasePaysOfDemand;
    api.listOfflinePurchases = readOfflinePurchases;
    api.listOnlinePurchases = listOnlinePurchases;
    api.getOnlinePurchase = getOnlinePurchase;
    api.savePurchasePay = savePurchasePay;
    api.saveFeeVoucher = saveFeeVoucher;
    api.createOfflinePurchase = function (demandCode) {
        var code = String(demandCode || '').trim();
        if (code) {
            var demand = rawGet(code);
            if (!demand) return { ok: false, reason: '需求单不存在' };
        }
        var list = readOfflinePurchases();
        var row = { id: nextOfflineId(list), demandCode: code, createdAt: nowText(), pays: [] };
        list.unshift(row);
        writeOfflinePurchases(list);
        return { ok: true, purchase: cloneOffline(row) };
    };
    api.linkOfflinePurchase = function (id, demandCode) {
        var list = readOfflinePurchases();
        var row = list.filter(function (item) { return item.id === String(id || ''); })[0];
        if (!row) return { ok: false, reason: '采购结款不存在' };
        var code = String(demandCode || '').trim();
        if (code && !rawGet(code)) return { ok: false, reason: '需求单不存在' };
        row.demandCode = code;
        writeOfflinePurchases(list);
        return { ok: true, purchase: cloneOffline(row) };
    };
})();
