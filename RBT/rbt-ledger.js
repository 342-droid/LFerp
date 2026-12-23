/* RBT 结款台账：一笔结款一条，同时记付款方和收款方。
   贸易商把货款付给冷丰供应链；冷丰把货款付给具体供应商；冷丰把服务费付给服务商。
   两笔货款靠付款方、收款方区分。门店还给贸易商的付款记在付款单、每日付款，不进本台账。
   贸易商付给冷丰的货款金额按付款详情的贸易商实付。
   线上支付不用付款凭证。线下转账的货款、服务费要等对应付款凭证。
   冷丰付给供应商可能走线下支付，也可能走线上采购单。
   线下采购要上传凭证，确定供应商并保存后一家一条。线上采购按采购单生成台账，不用付款凭证。 */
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
            status: spec.status || '待付款',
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
            poNo: '',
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
                storeCode: spec.storeCode,
                installmentName: spec.installmentName
            });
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
            status: settled ? '已结款' : '待付款',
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

    /* 进入平台履约中后生成贸易商付给冷丰、冷丰付给服务商的结款。线上支付不用凭证。线下货款等贸易商付款凭证；线下服务费等冷丰付服务商付款凭证。冷丰付给供应商：线上按采购单入账，线下等确定供应商并保存凭证。 */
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
                status: arrived ? '已结款' : '待付款',
                time: arrived ? goodsTime : '',
                voucherTitle: offline ? '贸易商付款凭证' : '',
                voucher: offline ? traderPay : null,
                needVoucher: offline,
                canUpload: false
            })
        ].concat(onlinePurchaseRows(item)).concat(purchaseRows(item, {
            id: item.code + ':purchase',
            code: 'JK' + serialOf(item.code) + 'CG',
            pays: purchasePaysOf(item),
            demandCode: item.code,
            source: '线下采购',
            time: stampOf(item, null)
        }));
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
                status: feeDone ? '已结款' : '待付款',
                time: feeDone ? stampOf(item, offline ? providerPay : null) : '',
                voucherTitle: offline ? '冷丰付服务商付款凭证' : '',
                voucher: offline ? providerPay : null,
                needVoucher: offline,
                canUpload: false
            }));
        }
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
                storeName: demand && demand.storeName,
                storeCode: demand && demand.storeCode,
                installmentName: demand && demand.installmentName
            }));
        });
        return out;
    }

    function list() {
        var api = global.RbtDemandData;
        var demands = api && typeof api.list === 'function' ? api.list() : [];
        var out = [];
        (demands || []).forEach(function (item) {
            out = out.concat(hopsOf(item));
        });
        out = out.concat(offlineHops());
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
        onlinePurchaseOf: onlinePurchaseOf
    };
})(window);
