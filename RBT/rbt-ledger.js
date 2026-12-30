/* RBT 结款台账：一笔结款一条，同时记付款方和收款方。
   贸易商把货款付给冷丰供应链；冷丰把货款付给具体供应商；冷丰把服务费付给服务商。
   两笔货款靠付款方、收款方区分。门店按日还给贸易商的付款记在付款单、每日付款，不进本台账。
   发货金额超过总金额时，门店补缴凭证上传成功后，才作为货款补缴进本台账。补缴凭证在需求单上传。
   贸易商付给冷丰的货款金额按付款详情的贸易商实付。
   结款状态为待结款、结款中、已结款、结款失败。线上支付不用付款凭证；结款失败或一直卡在结款中时，可转线下转账并上传付款凭证。线下转账待结款可在操作栏上传凭证。
   冷丰付给供应商：线上采购按采购单生成台账，不用付款凭证。
   冷丰向真实供应商线下支付的结款，等业务侧先创建采购付款数据后再入账，当前先不记入本台账。
   冷丰付服务商付款凭证也在结款台账上传。 */
(function (global) {
    var LENGFENG = '冷丰供应链';
    var REAL_SUPPLIER = '真实供应商';

    function blank(value) {
        return value == null || String(value).trim() === '';
    }

    function moneyText(value) {
        if (blank(value) && value !== 0) return '';
        var num = Number(value);
        if (!isFinite(num)) return '';
        return num.toFixed(2);
    }

    function hasPayOrder(status) {
        return status === '平台履约中' || status === '门店付款中' || status === '还款中' || status === '已完成';
    }

    function serialOf(code) {
        var digits = String(code || '').replace(/\D/g, '');
        if (!digits) return '';
        while (digits.length < 5) digits = '0' + digits;
        return digits.slice(-5);
    }

    function payNoOf(demandCode) {
        var api = global.RbtDailyFulfill;
        if (api && typeof api.ledgerNo === 'function') return api.ledgerNo({ code: demandCode }) || '';
        var serial = serialOf(demandCode);
        return serial ? ('FK' + serial) : '';
    }

    function isOffline(item) {
        var api = global.RbtDemandData;
        if (api && typeof api.isOfflinePay === 'function') return api.isOfflinePay(item);
        return !!(item && item.paymentMethod === '线下转账');
    }

    function traderVoucher(item) {
        if (!item) return null;
        if (item.paymentVoucher && String(item.paymentVoucher.name || '').trim()) return item.paymentVoucher;
        if (item.payVoucher && String(item.payVoucher.name || '').trim()) return item.payVoucher;
        return null;
    }

    function collectVoucher(item, role) {
        if (!item) return null;
        var voucher = role === 'provider' ? item.providerCollectVoucher : item.lengfengCollectVoucher;
        return voucher && String(voucher.name || '').trim() ? voucher : null;
    }

    function purchasePaysOf(item) {
        var api = global.RbtDemandData;
        if (item && item.code && api && typeof api.purchasePaysOf === 'function') {
            return api.purchasePaysOf(item.code) || [];
        }
        if (item && Array.isArray(item.purchasePays) && item.purchasePays.length) return item.purchasePays;
        var voucher = collectVoucher(item, 'lengfeng');
        return voucher ? [{ id: '1', supplierName: REAL_SUPPLIER, amount: '', voucher: voucher }] : [];
    }

    function payAmountSum(pays) {
        var cents = 0;
        var hasAmount = false;
        (pays || []).forEach(function (pay) {
            var num = Number(pay && pay.amount);
            if (!isFinite(num) || num <= 0) return;
            hasAmount = true;
            cents += Math.round(num * 100);
        });
        return hasAmount ? (cents / 100).toFixed(2) : '';
    }

    function namedSupplier(name) {
        var text = String(name || '').trim();
        return text && text !== REAL_SUPPLIER ? text : '';
    }

    function settledPurchasePays(pays) {
        return (pays || []).filter(function (pay) {
            return namedSupplier(pay && pay.supplierName) && pay.voucher && String(pay.voucher.name || '').trim();
        });
    }

    function payeeOfPays(pays) {
        var names = [];
        (pays || []).forEach(function (pay) {
            var name = namedSupplier(pay && pay.supplierName);
            if (name && names.indexOf(name) < 0) names.push(name);
        });
        return names[0] || '';
    }

    function lastPayTime(pays, fallback) {
        var time = '';
        (pays || []).forEach(function (pay) {
            var stamp = pay && pay.voucher && pay.voucher.uploadedAt ? String(pay.voucher.uploadedAt) : '';
            if (stamp && stamp > time) time = stamp;
        });
        return time || fallback || '';
    }

    function hasPurchaseVoucher(pays) {
        return (pays || []).some(function (pay) {
            return pay && pay.voucher && String(pay.voucher.name || '').trim();
        });
    }

    function upstreamArrived(item) {
        var api = global.RbtDemandData;
        if (api && typeof api.upstreamArrived === 'function') return api.upstreamArrived(item);
        if (!isOffline(item)) return true;
        return !!traderVoucher(item);
    }

    function packOf(item) {
        var api = global.RbtDemandData;
        return api && typeof api.deductSettlement === 'function' ? api.deductSettlement(item) : null;
    }

    function stampOf(item, voucher) {
        if (voucher && voucher.uploadedAt) return String(voucher.uploadedAt);
        return String((item && (item.paidAt || item.updatedAt || item.acceptedAt)) || '');
    }

    function accountOf(name) {
        var api = global.RbtHuifuAccount;
        return api && typeof api.ofParty === 'function' ? api.ofParty(name) : { accountName: '', accountNo: '' };
    }

    function hop(item, spec) {
        var time = spec.time || '';
        var payer = accountOf(spec.payerName);
        var payee = accountOf(spec.payeeName);
        var demandCode = spec.demandCode != null ? spec.demandCode : (item && item.code) || '';
        return {
            id: spec.id || ((item && item.code) + ':' + spec.kind),
            code: spec.code || ('JK' + serialOf(item && item.code) + spec.suffix),
            kind: spec.kind || '',
            bizType: spec.bizType,
            payerName: spec.payerName || '',
            payerAccountName: payer.accountName || '',
            payerAccount: payer.accountNo || '',
            payeeName: spec.payeeName || '',
            payeeAccountName: payee.accountName || spec.payeeAccountName || '',
            payeeAccount: payee.accountNo || '',
            amount: spec.amount || '',
            payWay: spec.payWay || '',
            status: spec.status || '待结款',
            remark: spec.remark || '',
            time: time,
            date: time ? time.slice(0, 10) : '',
            demandCode: demandCode,
            payNo: payNoOf(demandCode),
            poNo: spec.poNo || '',
            source: spec.source || '线下采购',
            storeName: (item && item.storeName) || spec.storeName || '',
            storeCode: (item && item.storeCode) || spec.storeCode || '',
            installmentName: (item && item.installmentName) || spec.installmentName || '',
            voucherTitle: spec.voucherTitle || '',
            voucher: spec.voucher || null,
            vouchers: spec.vouchers || [],
            needVoucher: !!spec.needVoucher,
            canUpload: !!spec.canUpload,
            purchaseId: spec.purchaseId || ''
        };
    }

    function purchaseHop(item, spec) {
        var pays = spec.pays || [];
        var lastVoucher = null;
        pays.forEach(function (pay) {
            if (pay && pay.voucher && pay.voucher.name) lastVoucher = pay.voucher;
        });
        return hop(item, {
            id: spec.id,
            code: spec.code,
            kind: 'purchase',
            suffix: 'CG',
            bizType: '货款',
            payerName: LENGFENG,
            payeeName: payeeOfPays(pays),
            amount: payAmountSum(pays),
            payWay: '线下支付',
            status: '已结款',
            time: lastPayTime(pays, spec.time),
            demandCode: spec.demandCode || (item && item.code) || '',
            source: spec.source || '线下采购',
            voucherTitle: '冷丰采购付款凭证',
            voucher: lastVoucher,
            vouchers: pays,
            needVoucher: true,
            canUpload: false,
            purchaseId: spec.purchaseId || '',
            purchaseKind: spec.purchaseKind || (spec.purchaseId ? 'offline' : 'demand'),
            storeName: spec.storeName,
            storeCode: spec.storeCode,
            installmentName: spec.installmentName
        });
    }

    /* 一家已确定的供应商一条。收款方未定时不入账。 */
    function purchaseRows(item, spec) {
        var pays = settledPurchasePays(spec.pays);
        return pays.map(function (pay, index) {
            return purchaseHop(item, {
                id: spec.id + ':' + (pay.id || String(index + 1)),
                code: pays.length > 1 ? (spec.code + '-' + (index + 1)) : spec.code,
                pays: [pay],
                demandCode: spec.demandCode,
                source: spec.source,
                time: spec.time,
                purchaseId: spec.purchaseId,
                storeName: spec.storeName,
                purchaseKind: spec.purchaseKind || (spec.purchaseId ? 'offline' : 'demand'),
                storeName: spec.storeName,
                storeCode: spec.storeCode,
                installmentName: spec.installmentName
            });
        });
    }

    function centsOf(value) {
        var num = Number(value);
        if (!isFinite(num)) return 0;
        return Math.round(num * 100);
    }

    function shippedCents(item) {
        var cents = 0;
        (item && item.shipments || []).forEach(function (row) {
            cents += centsOf(row && row.amount);
        });
        return cents;
    }

    function supplementVoucherOf(item) {
        var voucher = item && item.supplementVoucher;
        return voucher && String(voucher.name || '').trim() ? voucher : null;
    }

    /* 发货完成后，发货金额大于总金额，并且补缴凭证已上传成功，才记货款补缴。凭证仍在需求单上传，台账只看已上传结果。 */
    function supplementHop(item) {
        if (!item || (item.status !== '门店付款中' && item.status !== '已完成')) return null;
        if (!item.shipments || !item.shipments.length) return null;
        var shipped = shippedCents(item);
        var total = centsOf(item.amount);
        if (shipped <= total) return null;
        var voucher = supplementVoucherOf(item);
        if (!voucher) return null;
        var time = voucher.uploadedAt ? String(voucher.uploadedAt) : '';
        return hop(item, {
            kind: 'supplement',
            suffix: 'BJ',
            bizType: '货款补缴',
            payerName: item.storeName || '',
            payeeName: item.traderName || '',
            amount: ((shipped - total) / 100).toFixed(2),
            payWay: '线下转账',
            status: '已结款',
            time: time,
            voucherTitle: '补缴凭证',
            voucher: voucher,
            needVoucher: true,
            canUpload: false
        });
    }

    function onlinePurchasesOf(demandCode) {
        var api = global.RbtDemandData;
        if (api && typeof api.listOnlinePurchases === 'function') return api.listOnlinePurchases(demandCode) || [];
        return [];
    }

    function onlinePurchaseOf(poNo) {
        var api = global.RbtDemandData;
        if (api && typeof api.getOnlinePurchase === 'function') return api.getOnlinePurchase(poNo);
        var no = String(poNo || '').trim();
        if (!no) return null;
        return onlinePurchasesOf().filter(function (row) { return row && row.poNo === no; })[0] || null;
    }

    function onlinePurchaseHop(item, po, index, total) {
        var settled = po && po.payStatus === '已结款';
        var time = settled ? (po.paidAt || po.createdAt || '') : (po.createdAt || '');
        return hop(item, {
            id: (item && item.code ? item.code : '') + ':online:' + (po.poNo || index),
            code: total > 1 ? ('JK' + serialOf(item && item.code) + 'XS-' + (index + 1)) : ('JK' + serialOf(item && item.code) + 'XS'),
            kind: 'purchase',
            suffix: 'XS',
            bizType: '货款',
            payerName: LENGFENG,
            payeeName: po.supplierName || '',
            amount: moneyText(po.amount),
            payWay: '线上支付',
            status: settled ? '已结款' : '待结款',
            time: time,
            demandCode: (item && item.code) || po.demandCode || '',
            source: '线上采购',
            voucherTitle: '',
            voucher: null,
            vouchers: [],
            needVoucher: false,
            canUpload: false,
            poNo: po.poNo || '',
            storeName: item && item.storeName,
            storeCode: item && item.storeCode,
            installmentName: item && item.installmentName
        });
    }

    function onlinePurchaseRows(item) {
        var list = onlinePurchasesOf(item && item.code);
        return list.map(function (po, index) {
            return onlinePurchaseHop(item, po, index, list.length);
        });
    }

    /* 进入平台履约中后生成贸易商付给冷丰、冷丰付给服务商的结款。线上支付不用凭证。线下货款等贸易商付款凭证；线下服务费等冷丰付服务商付款凭证。冷丰付给供应商：线上按采购单入账。冷丰向真实供应商线下支付暂不入账。 */
    function hopsOf(item) {
        if (!item || !hasPayOrder(item.status)) return [];
        var pack = packOf(item) || {};
        var offline = isOffline(item);
        var payWay = offline ? '线下转账' : '线上支付';
        var traderPay = traderVoucher(item);
        var arrived = upstreamArrived(item);
        var goodsTime = stampOf(item, offline ? traderPay : null);
        var rows = [
            hop(item, {
                kind: 'goods',
                suffix: 'HK',
                bizType: '货款',
                payerName: item.traderName || '',
                payeeName: LENGFENG,
                amount: moneyText(pack.traderPaid),
                payWay: payWay,
                status: arrived ? '已结款' : '待结款',
                time: arrived ? goodsTime : '',
                voucherTitle: offline ? '贸易商付款凭证' : '',
                voucher: offline ? traderPay : null,
                needVoucher: offline,
                canUpload: offline && !arrived
            })
        ].concat(onlinePurchaseRows(item));
        if (Number(pack.provider) > 0 && String(item.providerName || '').trim()) {
            var providerPay = collectVoucher(item, 'provider');
            var feeDone = offline ? !!providerPay : arrived;
            rows.push(hop(item, {
                kind: 'fee',
                suffix: 'FW',
                bizType: '服务费',
                payerName: LENGFENG,
                payeeName: item.providerName || '',
                amount: moneyText(pack.provider),
                payWay: payWay,
                status: feeDone ? '已结款' : '待结款',
                time: feeDone ? stampOf(item, offline ? providerPay : null) : '',
                voucherTitle: offline ? '冷丰付服务商付款凭证' : '',
                voucher: offline ? providerPay : null,
                needVoucher: offline,
                canUpload: offline && !feeDone
            }));
        }
        var supplement = supplementHop(item);
        if (supplement) rows.push(supplement);
        return rows;
    }

    function demandOf(code) {
        var api = global.RbtDemandData;
        return code && api && typeof api.get === 'function' ? api.get(code) : null;
    }

    function offlineHops() {
        var api = global.RbtDemandData;
        var list = api && typeof api.listOfflinePurchases === 'function' ? api.listOfflinePurchases() : [];
        var out = [];
        (list || []).forEach(function (row) {
            var demand = demandOf(row.demandCode);
            out = out.concat(purchaseRows(demand, {
                id: 'offline:' + row.id,
                code: 'JKCG' + serialOf(row.id),
                pays: row.pays || [],
                demandCode: row.demandCode || '',
                source: '线下采购',
                time: row.createdAt || '',
                purchaseId: row.id,
                purchaseKind: 'offline',
                storeCode: demand && demand.storeCode,
                installmentName: demand && demand.installmentName
            }));
        });
        return out;
    }

    var SETTLE_KEY = 'rbt_ledger_settle_v1';
    /* 演示：线上采购卡在结款中，线上服务费结款失败，便于验收转线下转账。 */
    var SETTLE_SEEDS = {
        'XQ00026:online:PO202612180026': { status: '结款中' },
        'XQ00027:fee': { status: '结款失败' }
    };

    function readSettleOverlay() {
        try {
            var raw = sessionStorage.getItem(SETTLE_KEY);
            var data = raw ? JSON.parse(raw) : null;
            return data && typeof data === 'object' ? data : {};
        } catch (e) {
            return {};
        }
    }

    function writeSettleOverlay(data) {
        sessionStorage.setItem(SETTLE_KEY, JSON.stringify(data || {}));
    }

    function settlePatchOf(row) {
        var overlay = readSettleOverlay();
        var saved = overlay[row.id] || overlay[row.code] || null;
        var seed = SETTLE_SEEDS[row.id] || SETTLE_SEEDS[row.code] || null;
        return saved || seed;
    }

    function applySettleOverlay(row) {
        if (!row) return row;
        if (row.status === '待付款') row.status = '待结款';
        var patch = settlePatchOf(row);
        if (!patch) {
            if (row.status !== '待结款') row.canUpload = false;
            return row;
        }
        if (patch.status) row.status = patch.status;
        if (patch.payWay) row.payWay = patch.payWay;
        if (patch.time) {
            row.time = patch.time;
            row.date = String(patch.time).slice(0, 10);
        }
        if (patch.remark) row.remark = patch.remark;
        if (patch.vouchers && patch.vouchers.length) {
            row.vouchers = patch.vouchers;
            row.voucher = patch.vouchers[0];
            row.needVoucher = true;
            row.voucherTitle = row.voucherTitle || '付款凭证';
        } else if (patch.voucher && patch.voucher.name) {
            row.voucher = patch.voucher;
            row.needVoucher = true;
        }
        if (patch.converted) {
            row.payWay = '线下转账';
            row.status = '已结款';
            row.needVoucher = true;
        }
        if (row.status !== '待结款') row.canUpload = false;
        return row;
    }

    function saveManualSettle(id, spec) {
        var row = get(id);
        if (!row) return { ok: false, reason: '结款单不存在' };
        var vouchers = (spec && spec.vouchers) || [];
        if (!vouchers.length) return { ok: false, reason: '请上传付款凭证' };
        var convert = !!(spec && spec.convert);
        if (convert) {
            if (row.payWay !== '线上支付' || (row.status !== '结款失败' && row.status !== '结款中')) {
                return { ok: false, reason: '当前结款不能转线下转账' };
            }
        } else if (!(row.payWay === '线下转账' && row.status === '待结款' && row.needVoucher && row.kind !== 'supplement')) {
            return { ok: false, reason: '当前结款不能上传凭证' };
        }
        var overlay = readSettleOverlay();
        overlay[row.id] = {
            converted: convert,
            payWay: convert ? '线下转账' : row.payWay,
            status: '已结款',
            time: vouchers[0].uploadedAt || '',
            remark: String((spec && spec.remark) || '').trim(),
            vouchers: vouchers,
            voucher: vouchers[0]
        };
        writeSettleOverlay(overlay);
        return { ok: true, row: get(row.id) };
    }

    function list() {
        var demo = global.RbtDemoTables;
        var out = [];
        if (demo && typeof demo.ledgerRows === 'function') {
            out = demo.ledgerRows();
        } else {
            var api = global.RbtDemandData;
            var demands = api && typeof api.list === 'function' ? api.list() : [];
            (demands || []).forEach(function (item) {
                out = out.concat(hopsOf(item));
            });
        }
        out = out.map(applySettleOverlay);
        out.sort(function (a, b) {
            var left = String(a.time || a.date || '');
            var right = String(b.time || b.date || '');
            if (left !== right) return left < right ? 1 : -1;
            if (a.demandCode !== b.demandCode) return a.demandCode < b.demandCode ? -1 : 1;
            return String(a.code || '') < String(b.code || '') ? -1 : 1;
        });
        return out;
    }

    function get(id) {
        var key = String(id || '');
        return list().filter(function (row) { return row && (row.id === key || row.code === key); })[0] || null;
    }

    function demandOptions() {
        var api = global.RbtDemandData;
        var demands = api && typeof api.list === 'function' ? api.list() : [];
        return (demands || []).filter(function (item) {
            return item && hasPayOrder(item.status);
        }).map(function (item) {
            return {
                code: item.code,
                label: item.code + ' · ' + (item.storeName || '—')
            };
        });
    }

    /* 付款详情每日付款汇总：冷丰收款看贸易商付给冷丰的货款已结款，服务商收款看服务费已结款。冷丰付给真实供应商的货款不计入冷丰收款。 */
    function settledHops(demandCode) {
        var code = String(demandCode || '');
        var lengfeng = 0;
        var provider = 0;
        list().forEach(function (row) {
            if (!row || row.demandCode !== code || row.status !== '已结款') return;
            var cents = Math.round((Number(row.amount) || 0) * 100);
            if (row.kind === 'goods') lengfeng += cents;
            if (row.kind === 'fee' || row.bizType === '服务费') provider += cents;
        });
        return {
            lengfeng: (lengfeng / 100).toFixed(2),
            provider: (provider / 100).toFixed(2)
        };
    }

    global.RbtLedger = {
        list: list,
        get: get,
        settledHops: settledHops,
        demandOptions: demandOptions,
        onlinePurchasesOf: onlinePurchasesOf,
        onlinePurchaseOf: onlinePurchaseOf,
        saveManualSettle: saveManualSettle
    };
})(window);
