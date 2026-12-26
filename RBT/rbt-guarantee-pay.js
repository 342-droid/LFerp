/* 担保还款演示：按远端比例付下的渠道比例、金额阶梯计算当日应还。
   金额阶梯取档后先算该档渠道比例；该档若填写每日最低还款，当日应还取两者较高值。
   不改需求单、交易单、产品配置。付款页用独立演示单跑闭环。 */
(function (global) {
    var STATE_KEY = 'rbt_guarantee_pay_v6';
    var CONFIG_KEY = 'rbt_guarantee_risk_v1';
    var COMMISSION_RATE = 0.1;
    var POS_FEE_RATE = 0.1;
    var TRADER = '杭州鲜达贸易有限公司';
    /* 原型内部演示余额，不进风控配置。划款按此余额扣减，不够则报异常。 */
    var DEMO_GUARANTOR_BALANCE = 400;

    function money(value) {
        var num = Number(value);
        if (!isFinite(num)) return '0.00';
        return num.toFixed(2);
    }

    function cents(value) {
        return Math.round((Number(value) || 0) * 100);
    }

    function fromCents(value) {
        return money((Number(value) || 0) / 100);
    }

    function readJson(key, fallback) {
        try {
            var raw = global.localStorage.getItem(key);
            var data = raw ? JSON.parse(raw) : null;
            return data && typeof data === 'object' ? data : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function writeJson(key, value) {
        global.localStorage.setItem(key, JSON.stringify(value));
    }

    function defaultConfig() {
        return {
            streakDays: 3,
            autoAmount: 300,
            autoDays: 3
        };
    }

    function readConfig() {
        var saved = readJson(CONFIG_KEY, null);
        var next = defaultConfig();
        if (!saved) return next;
        ['streakDays', 'autoAmount', 'autoDays'].forEach(function (key) {
            var num = Number(saved[key]);
            if (isFinite(num) && num >= 0) next[key] = key === 'autoAmount' ? num : Math.round(num);
        });
        if (next.streakDays < 1) next.streakDays = 1;
        if (next.autoDays < 1) next.autoDays = 1;
        return next;
    }

    function saveConfig(cfg) {
        var next = defaultConfig();
        var src = cfg || {};
        next.streakDays = Math.max(1, Math.round(Number(src.streakDays) || 3));
        next.autoDays = Math.max(1, Math.round(Number(src.autoDays) || 3));
        next.autoAmount = Math.max(0, Number(src.autoAmount) || 0);
        writeJson(CONFIG_KEY, next);
        return next;
    }

    function postedBase(channel, turnover) {
        var amount = Number(turnover) || 0;
        if (channel === 'POS') return Math.round((amount - amount * POS_FEE_RATE) * 100) / 100;
        return Math.round(amount * COMMISSION_RATE * 100) / 100;
    }

    function basesOf(day) {
        return {
            POS: postedBase('POS', day.POS),
            '直播': postedBase('直播', day['直播']),
            '商城': postedBase('商城', day['商城'])
        };
    }

    function sumBases(bases) {
        return Math.round((bases.POS + bases['直播'] + bases['商城']) * 100) / 100;
    }

    function ratioDue(ratios, bases) {
        ratios = ratios || {};
        return Math.round((
            bases.POS * (Number(ratios.POS) || 0) / 100 +
            bases['直播'] * (Number(ratios['直播']) || 0) / 100 +
            bases['商城'] * (Number(ratios['商城']) || 0) / 100
        ) * 100) / 100;
    }

    /* 远端金额阶梯按金额区间取档。区间右端与下一档左端重合时，归入下一档。 */
    function tierOf(order) {
        var amountCents = cents(order && order.amount);
        var tiers = (order && order.tiers) || [];
        var picked = null;
        tiers.forEach(function (tier, index) {
            var next = tiers[index + 1];
            var max = tier.max == null ? null : Number(tier.max);
            if (amountCents >= Number(tier.min) && (max == null || amountCents <= max) && !(next && amountCents === Number(next.min))) {
                picked = tier;
            }
        });
        return picked;
    }

    function tierLabel(tier) {
        if (!tier) return '金额阶梯';
        var maxText = tier.max == null ? '∞' : (Number(tier.max) / 100).toFixed(2);
        var range = (Number(tier.min) / 100).toFixed(2) + '–' + maxText + ' 元';
        var minimum = dailyMinimumOf(tier);
        return minimum > 0 ? (range + ' · 每日最低还款 ' + money(minimum) + ' 元') : range;
    }

    function dailyMinimumOf(tier) {
        var minimum = Number(tier && tier.dailyMinimum);
        return isFinite(minimum) && minimum > 0 ? Math.round(minimum * 100) / 100 : 0;
    }

    function ratiosOf(order) {
        if (order && order.repayKind === 'tier') {
            var tier = tierOf(order);
            return (tier && tier.ratios) || order.ratios || {};
        }
        return (order && order.ratios) || {};
    }

    /* 当日应还沿用远端比例付：渠道比例或金额阶梯取档后的渠道比例。
       金额阶梯该档若填写每日最低还款，当日应还取比例应还与每日最低还款的较高值，且不超过剩余应付。 */
    function dueOf(order, day, repaid) {
        var bases = basesOf(day);
        var base = sumBases(bases);
        var remain = Math.max(0, Number(order.amount) - Number(repaid));
        var due = ratioDue(ratiosOf(order), bases);
        var stage = '渠道比例';
        if (order && order.repayKind === 'tier') {
            var tier = tierOf(order);
            var minimum = dailyMinimumOf(tier);
            stage = '金额阶梯 ' + tierLabel(tier);
            if (minimum > 0) due = Math.max(due, minimum);
        }
        due = Math.min(remain, Math.round(due * 100) / 100);
        return { bases: bases, base: base, due: due, minGap: 0, stage: stage, remain: remain };
    }

    /* 金额区间对齐远端 FQ00006，每档补上每日最低还款，便于验收取高规则。 */
    function demoTiers() {
        return [
            { min: 0, max: 1000000, dailyMinimum: '80.00', ratios: { POS: 8, '直播': 10, '商城': 9 } },
            { min: 1000000, max: 2000000, dailyMinimum: '100.00', ratios: { POS: 10, '直播': 12, '商城': 11 } },
            { min: 2000000, max: null, dailyMinimum: '150.00', ratios: { POS: 12, '直播': 15, '商城': 13 } }
        ];
    }

    function demoOrder(cfg) {
        return {
            code: cfg.code,
            ledger: cfg.ledger,
            installmentName: '金额阶梯日结示例',
            storeCode: cfg.storeCode,
            storeName: cfg.storeName,
            guarantorStoreCode: 'ONS00006',
            guarantorStoreName: '滨江星光生鲜店',
            traderName: TRADER,
            amount: cfg.amount,
            repayKind: 'tier',
            repayLabel: '金额阶梯',
            scene: cfg.scene,
            tiers: demoTiers(),
            ratios: { POS: 12, '直播': 15, '商城': 13 },
            status: '门店付款中',
            agreement: { guaranteed: true, guarantor: true, signedAt: cfg.signedAt || '2026-11-06 16:20:00' },
            days: cfg.days
        };
    }

    function seedOrders() {
        return [
            demoOrder({
                code: 'XQDB04',
                ledger: 'FKDB04',
                storeCode: 'ONS00007',
                storeName: '拱墅运河生鲜店',
                amount: '8000.00',
                scene: '第一档按日还清，未触发代偿',
                signedAt: '2026-11-06 16:10:00',
                days: [
                    { date: '2026-11-07', POS: 800, '直播': 300, '商城': 200, available: 80 },
                    { date: '2026-11-08', POS: 800, '直播': 300, '商城': 200, available: 80 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 80 },
                    { date: '2026-11-10', POS: 1000, '直播': 500, '商城': 400, available: 90 },
                    { date: '2026-11-11', POS: 800, '直播': 300, '商城': 200, available: 80, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB05',
                ledger: 'FKDB05',
                storeCode: 'ONS00008',
                storeName: '上城钱江生鲜店',
                amount: '15000.00',
                scene: '第二档欠款滚动 2 天，未达代偿触发',
                signedAt: '2026-11-06 16:20:00',
                days: [
                    { date: '2026-11-07', POS: 800, '直播': 300, '商城': 200, available: 100 },
                    { date: '2026-11-08', POS: 800, '直播': 300, '商城': 200, available: 40 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 30 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 100, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB01',
                ledger: 'FKDB01',
                storeCode: 'ONS00007',
                storeName: '拱墅运河生鲜店',
                amount: '8000.00',
                scene: '第一档连续未还清 3 天，自动审批待划款',
                signedAt: '2026-11-06 16:30:00',
                days: [
                    { date: '2026-11-07', POS: 800, '直播': 300, '商城': 200, available: 80 },
                    { date: '2026-11-08', POS: 800, '直播': 300, '商城': 200, available: 40 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 20 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 10 },
                    { date: '2026-11-11', POS: 800, '直播': 300, '商城': 200, available: 80, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB02',
                ledger: 'FKDB02',
                storeCode: 'ONS00008',
                storeName: '上城钱江生鲜店',
                amount: '20000.00',
                scene: '第三档最低还款取高，连续 4 天待人工审批',
                signedAt: '2026-11-06 16:40:00',
                days: [
                    { date: '2026-11-07', POS: 1000, '直播': 500, '商城': 400, available: 150 },
                    { date: '2026-11-08', POS: 1000, '直播': 500, '商城': 400, available: 40 },
                    { date: '2026-11-09', POS: 900, '直播': 400, '商城': 300, available: 0 },
                    { date: '2026-11-10', POS: 800, '直播': 400, '商城': 300, available: 50 },
                    { date: '2026-11-11', POS: 800, '直播': 400, '商城': 300, available: 80 },
                    { date: '2026-11-12', POS: 1000, '直播': 500, '商城': 400, available: 150, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB06',
                ledger: 'FKDB06',
                storeCode: 'ONS00009',
                storeName: '萧山市心生鲜店',
                amount: '8000.00',
                scene: '第一档代偿已划给贸易商',
                signedAt: '2026-11-06 16:50:00',
                days: [
                    { date: '2026-11-07', POS: 800, '直播': 300, '商城': 200, available: 80 },
                    { date: '2026-11-08', POS: 800, '直播': 300, '商城': 200, available: 40 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 20 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 10 },
                    { date: '2026-11-11', POS: 800, '直播': 300, '商城': 200, available: 80, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB07',
                ledger: 'FKDB07',
                storeCode: 'ONS00009',
                storeName: '萧山市心生鲜店',
                amount: '20000.00',
                scene: '第三档代偿已驳回，欠款仍留在付款单',
                signedAt: '2026-11-06 17:00:00',
                days: [
                    { date: '2026-11-07', POS: 1000, '直播': 500, '商城': 400, available: 150 },
                    { date: '2026-11-08', POS: 1000, '直播': 500, '商城': 400, available: 40 },
                    { date: '2026-11-09', POS: 900, '直播': 400, '商城': 300, available: 0 },
                    { date: '2026-11-10', POS: 800, '直播': 400, '商城': 300, available: 50 },
                    { date: '2026-11-11', POS: 800, '直播': 400, '商城': 300, available: 80 },
                    { date: '2026-11-12', POS: 1000, '直播': 500, '商城': 400, available: 150, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB03',
                ledger: 'FKDB03',
                storeCode: 'ONS00009',
                storeName: '萧山市心生鲜店',
                amount: '20000.00',
                scene: '第三档划款时担保门店余额不足，记异常付款',
                signedAt: '2026-11-06 17:10:00',
                days: [
                    { date: '2026-11-07', POS: 1000, '直播': 500, '商城': 400, available: 150 },
                    { date: '2026-11-08', POS: 1000, '直播': 500, '商城': 400, available: 20 },
                    { date: '2026-11-09', POS: 900, '直播': 400, '商城': 300, available: 0 },
                    { date: '2026-11-10', POS: 800, '直播': 400, '商城': 300, available: 10 },
                    { date: '2026-11-11', POS: 800, '直播': 400, '商城': 300, available: 80, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB08',
                ledger: 'FKDB08',
                storeCode: 'ONS00007',
                storeName: '拱墅运河生鲜店',
                amount: '8000.00',
                scene: '代偿触发后被担保门店手动还清，代偿单关闭',
                signedAt: '2026-11-06 17:20:00',
                days: [
                    { date: '2026-11-07', POS: 800, '直播': 300, '商城': 200, available: 80 },
                    { date: '2026-11-08', POS: 800, '直播': 300, '商城': 200, available: 40 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 20 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 10 },
                    { date: '2026-11-11', POS: 800, '直播': 300, '商城': 200, available: 80, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB09',
                ledger: 'FKDB09',
                storeCode: 'ONS00008',
                storeName: '上城钱江生鲜店',
                amount: '20000.00',
                scene: '第三档营业额高，当日应还走比例应还',
                signedAt: '2026-11-06 17:30:00',
                days: [
                    { date: '2026-11-07', POS: 2000, '直播': 1200, '商城': 900, available: 400 },
                    { date: '2026-11-08', POS: 2200, '直播': 1300, '商城': 1000, available: 420 },
                    { date: '2026-11-09', POS: 1800, '直播': 1100, '商城': 800, available: 360 },
                    { date: '2026-11-10', POS: 2000, '直播': 1200, '商城': 900, available: 400, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB10',
                ledger: 'FKDB10',
                storeCode: 'ONS00007',
                storeName: '拱墅运河生鲜店',
                amount: '20000.00',
                scene: '第三档连续 4 天待人工审批',
                signedAt: '2026-11-06 17:40:00',
                days: [
                    { date: '2026-11-07', POS: 1000, '直播': 500, '商城': 400, available: 150 },
                    { date: '2026-11-08', POS: 1000, '直播': 500, '商城': 400, available: 30 },
                    { date: '2026-11-09', POS: 900, '直播': 400, '商城': 300, available: 10 },
                    { date: '2026-11-10', POS: 800, '直播': 400, '商城': 300, available: 20 },
                    { date: '2026-11-11', POS: 800, '直播': 400, '商城': 300, available: 40 },
                    { date: '2026-11-12', POS: 1000, '直播': 500, '商城': 400, available: 150, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB11',
                ledger: 'FKDB11',
                storeCode: 'ONS00008',
                storeName: '上城钱江生鲜店',
                amount: '20000.00',
                scene: '第三档连续未还清，待人工审批',
                signedAt: '2026-11-06 17:50:00',
                days: [
                    { date: '2026-11-07', POS: 1200, '直播': 600, '商城': 500, available: 150 },
                    { date: '2026-11-08', POS: 1100, '直播': 500, '商城': 400, available: 20 },
                    { date: '2026-11-09', POS: 900, '直播': 400, '商城': 300, available: 0 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 0 },
                    { date: '2026-11-11', POS: 800, '直播': 400, '商城': 300, available: 60 },
                    { date: '2026-11-12', POS: 1000, '直播': 500, '商城': 400, available: 150, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB12',
                ledger: 'FKDB12',
                storeCode: 'ONS00009',
                storeName: '萧山市心生鲜店',
                amount: '15000.00',
                scene: '第二档连续 4 天待人工审批',
                signedAt: '2026-11-06 18:00:00',
                days: [
                    { date: '2026-11-07', POS: 900, '直播': 400, '商城': 300, available: 100 },
                    { date: '2026-11-08', POS: 900, '直播': 400, '商城': 300, available: 20 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 0 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 10 },
                    { date: '2026-11-11', POS: 800, '直播': 300, '商城': 200, available: 30 },
                    { date: '2026-11-12', POS: 900, '直播': 400, '商城': 300, available: 100, inflight: true }
                ]
            })
        ];
    }

    function seedTicket(cfg) {
        return {
            id: cfg.id,
            demandCode: cfg.demandCode,
            ledger: cfg.ledger,
            amount: cfg.amount,
            streak: cfg.streak,
            status: cfg.status,
            auto: !!cfg.auto,
            createdAt: '2026-11-11 09:00:00',
            approvedAt: cfg.approvedAt || '',
            approver: cfg.approver || '',
            payResult: cfg.payResult || '',
            failReason: cfg.failReason || '',
            closeReason: cfg.closeReason || '',
            rejectReason: cfg.rejectReason || '',
            passReason: cfg.passReason || '',
            auditLogs: Array.isArray(cfg.auditLogs) ? cfg.auditLogs.slice() : [],
            paidAt: cfg.paidAt || ''
        };
    }

    function seedAuditLog(reviewer, time, result, reason) {
        return {
            node: '担保代偿审批',
            reviewer: reviewer,
            time: time,
            result: result,
            reason: reason || ''
        };
    }

    /* 代偿处理结果预置在演示状态里，打开页面就能看到不同场景，不必先点一遍审批。 */
    function seedTickets() {
        return {
            DC01: seedTicket({
                id: 'DC01', demandCode: 'XQDB01', ledger: 'FKDB01', amount: '170.00', streak: 3,
                status: '待划款', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC02: seedTicket({
                id: 'DC02', demandCode: 'XQDB02', ledger: 'FKDB02', amount: '430.00', streak: 4,
                status: '待审批'
            }),
            DC06: seedTicket({
                id: 'DC06', demandCode: 'XQDB06', ledger: 'FKDB06', amount: '170.00', streak: 3,
                status: '已代偿', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-11 11:20:00',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC07: seedTicket({
                id: 'DC07', demandCode: 'XQDB07', ledger: 'FKDB07', amount: '430.00', streak: 4,
                status: '已驳回', approvedAt: '2026-11-11 11:00:00', approver: '风控岗',
                rejectReason: '欠款可由被担保门店继续按日偿还，本次不代偿',
                auditLogs: [seedAuditLog('风控岗', '2026-11-11 11:00:00', '驳回', '欠款可由被担保门店继续按日偿还，本次不代偿')]
            }),
            DC03: seedTicket({
                id: 'DC03', demandCode: 'XQDB03', ledger: 'FKDB03', amount: '420.00', streak: 3,
                status: '异常付款', approvedAt: '2026-11-11 11:00:00', approver: '风控岗',
                payResult: '失败', failReason: '担保门店余额不足',
                auditLogs: [seedAuditLog('风控岗', '2026-11-11 11:00:00', '通过', '')]
            }),
            DC08: seedTicket({
                id: 'DC08', demandCode: 'XQDB08', ledger: 'FKDB08', amount: '170.00', streak: 3,
                status: '已关闭', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                closeReason: '欠款已还清',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC10: seedTicket({
                id: 'DC10', demandCode: 'XQDB10', ledger: 'FKDB10', amount: '500.00', streak: 4,
                status: '待审批'
            }),
            DC11: seedTicket({
                id: 'DC11', demandCode: 'XQDB11', ledger: 'FKDB11', amount: '520.00', streak: 4,
                status: '待审批'
            }),
            DC12: seedTicket({
                id: 'DC12', demandCode: 'XQDB12', ledger: 'FKDB12', amount: '340.00', streak: 4,
                status: '待审批'
            })
        };
    }

    function defaultState() {
        return {
            agreements: {},
            tickets: seedTickets(),
            manuals: {
                FKDB08: [{ date: '2026-11-11', amount: '170.00' }]
            },
            paidComp: {
                FKDB06: '170.00'
            }
        };
    }

    function readState() {
        var saved = readJson(STATE_KEY, null);
        var next = defaultState();
        if (!saved) return next;
        next.agreements = saved.agreements || {};
        next.tickets = saved.tickets || {};
        next.manuals = saved.manuals || {};
        next.paidComp = saved.paidComp || {};
        var seeded = seedTickets();
        Object.keys(seeded).forEach(function (id) {
            if (!next.tickets[id]) next.tickets[id] = seeded[id];
            else if (next.tickets[id]) {
                if (seeded[id].rejectReason && !next.tickets[id].rejectReason) {
                    next.tickets[id].rejectReason = seeded[id].rejectReason;
                }
                if (seeded[id].auditLogs && seeded[id].auditLogs.length && !(next.tickets[id].auditLogs && next.tickets[id].auditLogs.length)) {
                    next.tickets[id].auditLogs = seeded[id].auditLogs.slice();
                }
            }
        });
        Object.keys(next.tickets).forEach(function (id) {
            var ticket = next.tickets[id];
            if (ticket && ticket.approver === '系统自动审批') ticket.approver = '系统审批';
        });
        return next;
    }

    function writeState(state) {
        writeJson(STATE_KEY, state);
    }

    function payKey(order) {
        return order && (order.ledger || order.code) || '';
    }

    function agreementOf(order, state) {
        var over = (state.agreements || {})[payKey(order)] || (state.agreements || {})[order.code] || {};
        return {
            guaranteed: over.guaranteed != null ? !!over.guaranteed : !!(order.agreement && order.agreement.guaranteed),
            guarantor: over.guarantor != null ? !!over.guarantor : !!(order.agreement && order.agreement.guarantor),
            signedAt: over.signedAt || (order.agreement && order.agreement.signedAt) || ''
        };
    }

    function agreementDone(order, state) {
        var row = agreementOf(order, state);
        return row.guaranteed && row.guarantor;
    }

    function orders() {
        return seedOrders();
    }

    function orderOf(code) {
        var found = null;
        orders().some(function (item) {
            if (item.code === code || item.ledger === code) {
                found = item;
                return true;
            }
            return false;
        });
        return found;
    }

    function manualsOf(code, state) {
        return ((state.manuals || {})[code] || []).slice();
    }

    /* 每天先扣当日应还，余量再补历史欠款。在途日不计入连续未还清。
       能进入付款单的需求，担保协议已在发布前签完。 */
    function ledgerOf(order, state) {
        state = state || readState();
        var repaid = 0;
        var arrears = 0;
        var streak = 0;
        var rows = [];
        (order.days || []).forEach(function (day) {
            var calc = dueOf(order, day, repaid);
            if (day.inflight) {
                rows.push({
                    date: day.date,
                    inflight: true,
                    bases: calc.bases,
                    base: calc.base,
                    due: money(calc.due),
                    minGap: '0.00',
                    actual: '',
                    arrears: money(arrears),
                    repaid: money(repaid),
                    stage: calc.stage + ' · 在途',
                    unpaid: false,
                    streak: streak
                });
                return;
            }
            var available = Number(day.available) || 0;
            var takeDue = Math.min(available, calc.due);
            var left = Math.max(0, available - takeDue);
            var takeArrears = Math.min(left, arrears);
            var actual = Math.round((takeDue + takeArrears) * 100) / 100;
            var dayGap = Math.round((calc.due - takeDue + calc.minGap) * 100) / 100;
            arrears = Math.round((arrears - takeArrears + dayGap) * 100) / 100;
            repaid = Math.round((repaid + actual) * 100) / 100;
            streak = arrears > 0 ? streak + 1 : 0;
            rows.push({
                date: day.date,
                inflight: false,
                bases: calc.bases,
                base: calc.base,
                due: money(calc.due),
                minGap: money(calc.minGap),
                actual: money(actual),
                arrears: money(arrears),
                repaid: money(repaid),
                stage: calc.stage,
                unpaid: arrears > 0,
                streak: streak
            });
        });
        manualsOf(payKey(order), state).forEach(function (pay) {
            var amount = Number(pay.amount) || 0;
            var useDue = Math.min(amount, arrears);
            arrears = Math.round((arrears - useDue) * 100) / 100;
            repaid = Math.round((repaid + amount) * 100) / 100;
            if (arrears <= 0) streak = 0;
            rows.push({
                date: pay.date,
                manual: true,
                due: '0.00',
                actual: money(amount),
                arrears: money(arrears),
                repaid: money(repaid),
                stage: '手动付款',
                unpaid: arrears > 0,
                streak: streak
            });
        });
        var comp = Number((state.paidComp || {})[payKey(order)]) || 0;
        if (comp > 0) {
            var useComp = Math.min(comp, arrears);
            arrears = Math.round((arrears - useComp) * 100) / 100;
            repaid = Math.round((repaid + comp) * 100) / 100;
            if (arrears <= 0) streak = 0;
            rows.push({
                date: '2026-11-11',
                compensate: true,
                due: money(comp),
                actual: money(comp),
                arrears: money(arrears),
                repaid: money(repaid),
                stage: '担保代偿',
                unpaid: arrears > 0,
                streak: streak
            });
        }
        var lastSettled = null;
        rows.forEach(function (row) {
            if (!row.inflight && !row.manual) lastSettled = row;
        });
        return {
            rows: rows,
            repaid: money(repaid),
            arrears: money(arrears),
            remain: money(Math.max(0, Number(order.amount) - repaid)),
            streak: streak,
            signed: true,
            lastSettled: lastSettled,
            stage: lastSettled ? lastSettled.stage : '待起扣'
        };
    }

    function ticketId(ledger) {
        return 'DC' + String(ledger || '').replace(/\D/g, '');
    }

    /* 代偿单挂在付款单上。这张付款单连续未还清达到配置天数后才生成。 */
    function ensureTickets(state) {
        var cfg = readConfig();
        var changed = false;
        orders().forEach(function (order) {
            var book = ledgerOf(order, state);
            var id = ticketId(order.ledger);
            var current = state.tickets[id];
            if (Number(book.arrears) <= 0) {
                if (current && (current.status === '待审批' || current.status === '待划款')) {
                    current.status = '已关闭';
                    current.closeReason = '欠款已还清';
                    changed = true;
                }
                return;
            }
            if (book.streak < cfg.streakDays) return;
            if (current && current.status !== '已关闭') return;
            var amount = Number(book.arrears);
            var auto = amount <= cfg.autoAmount && book.streak <= cfg.autoDays;
            state.tickets[id] = {
                id: id,
                demandCode: order.code,
                ledger: order.ledger,
                amount: money(amount),
                streak: book.streak,
                status: auto ? '待划款' : '待审批',
                auto: auto,
                createdAt: '2026-11-11 09:00:00',
                approvedAt: auto ? '2026-11-11 09:00:00' : '',
                approver: auto ? '系统审批' : '',
                payResult: '',
                failReason: '',
                rejectReason: '',
                passReason: '',
                auditLogs: auto ? [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')] : []
            };
            changed = true;
        });
        if (changed) writeState(state);
        return state;
    }

    /* 有担保门店的付款单都算在保。是否触发代偿看日终欠款和连续未还清，不另做在保清单。 */
    function triggerOf(pack, streakDays) {
        var book = pack.book;
        var ticket = pack.ticket;
        var hasTicket = ticket && ticket.status !== '已关闭';
        var closedTicket = ticket && ticket.status === '已关闭';
        var reached = book.streak >= streakDays && Number(book.arrears) > 0;
        if (hasTicket) return '已生成代偿单';
        if (closedTicket) return '代偿单已关闭';
        if (reached) return '已达触发';
        return '未达触发';
    }

    /* 付款单列表用。演示单不写入需求单数据，只在付款列表并入展示。 */
    function payListRows() {
        var snap = snapshot();
        return snap.orders.map(function (pack) {
            var order = pack.order;
            var book = pack.book;
            return {
                guaranteeOverlay: true,
                ledger: order.ledger,
                code: order.code,
                installmentName: order.installmentName,
                storeCode: order.storeCode,
                storeName: order.storeName,
                guarantorStoreCode: order.guarantorStoreCode,
                guarantorStoreName: order.guarantorStoreName,
                traderName: order.traderName,
                providerName: '',
                amount: order.amount,
                fulfilledAmount: book.repaid,
                fulfillGap: book.remain,
                fulfillProgress: '—',
                fulfillBaseline: '—',
                riskGrade: '—',
                repayCycle: '按日',
                repayMethod: '比例付',
                settleRatios: [],
                settleRatioTiers: order.tiers || [],
                hasRatioSubs: false,
                status: '门店付款中',
                fulfillPhase: '付款中',
                updatedAt: order.agreement && order.agreement.signedAt ? order.agreement.signedAt : '',
                arrears: book.arrears,
                streak: book.streak,
                triggerText: triggerOf(pack, snap.config.streakDays),
                ticketStatus: pack.ticket ? pack.ticket.status : ''
            };
        });
    }

    function snapshot() {
        var state = ensureTickets(readState());
        var cfg = readConfig();
        return {
            config: cfg,
            orders: orders().map(function (order) {
                var book = ledgerOf(order, state);
                var ticket = state.tickets[ticketId(order.ledger)] || null;
                return {
                    order: order,
                    book: book,
                    agreement: agreementOf(order, state),
                    ticket: ticket
                };
            }),
            tickets: Object.keys(state.tickets).map(function (id) { return state.tickets[id]; }),
            balance: guarantorBalance(state)
        };
    }

    function guarantorBalance(state) {
        var used = 0;
        Object.keys(state.paidComp || {}).forEach(function (code) {
            used += Number(state.paidComp[code]) || 0;
        });
        return money(Math.max(0, DEMO_GUARANTOR_BALANCE - used));
    }

    function signAgreement(code, role) {
        var order = orderOf(code);
        if (!order) return '找不到担保付款单';
        var state = readState();
        var current = agreementOf(order, state);
        if (role === 'guarantor') current.guarantor = true;
        else current.guaranteed = true;
        if (current.guaranteed && current.guarantor && !current.signedAt) {
            current.signedAt = '2026-11-11 10:00:00';
        }
        state.agreements[payKey(order)] = current;
        writeState(state);
        return '';
    }

    function approveTicket(id, pass, reason) {
        var state = ensureTickets(readState());
        var ticket = state.tickets[id];
        if (!ticket) return '找不到代偿单';
        if (ticket.status !== '待审批') return '当前状态不能审批';
        var opinion = String(reason || '').trim().slice(0, 100);
        if (!pass) {
            if (!opinion) return '请填写驳回原因';
            ticket.status = '已驳回';
            ticket.approvedAt = '2026-11-11 11:00:00';
            ticket.approver = '风控岗';
            ticket.rejectReason = opinion;
        } else {
            ticket.status = '待划款';
            ticket.approvedAt = '2026-11-11 11:00:00';
            ticket.approver = '风控岗';
            ticket.passReason = opinion;
        }
        if (!Array.isArray(ticket.auditLogs)) ticket.auditLogs = [];
        ticket.auditLogs.push(seedAuditLog('风控岗', '2026-11-11 11:00:00', pass ? '通过' : '驳回', opinion));
        writeState(state);
        return '';
    }

    function payTicket(id) {
        var state = ensureTickets(readState());
        var ticket = state.tickets[id];
        if (!ticket) return '找不到代偿单';
        if (ticket.status !== '待划款' && ticket.status !== '异常付款') return '当前状态不能划款';
        var book = ledgerOf(orderOf(ticket.ledger), state);
        if (Number(book.arrears) <= 0) {
            ticket.status = '已关闭';
            ticket.closeReason = '欠款已还清';
            writeState(state);
            return '欠款已还清，代偿单已关闭';
        }
        var amount = Math.min(Number(ticket.amount), Number(book.arrears));
        var balance = Number(guarantorBalance(state));
        if (balance < amount) {
            ticket.status = '异常付款';
            ticket.payResult = '失败';
            ticket.failReason = '担保门店余额不足';
            writeState(state);
            return '担保门店余额不足，已报异常';
        }
        state.paidComp[ticket.ledger] = money((Number(state.paidComp[ticket.ledger]) || 0) + amount);
        ticket.amount = money(amount);
        ticket.status = '已代偿';
        ticket.payResult = '成功';
        ticket.failReason = '';
        ticket.paidAt = '2026-11-11 11:20:00';
        writeState(state);
        return '';
    }

    function addManual(code, amount) {
        var order = orderOf(code);
        if (!order) return '找不到担保付款单';
        var num = Number(amount);
        if (!(num > 0)) return '请输入付款金额';
        var state = readState();
        var key = payKey(order);
        if (!state.manuals[key]) state.manuals[key] = [];
        state.manuals[key].push({ date: '2026-11-11', amount: money(num) });
        writeState(state);
        ensureTickets(readState());
        return '';
    }

    function dailyRows() {
        var snap = snapshot();
        var rows = [];
        snap.orders.forEach(function (pack) {
            var order = pack.order;
            pack.book.rows.forEach(function (day, index) {
                if (day.compensate) {
                    rows.push({
                        id: order.code + ':comp',
                        date: day.date,
                        storeName: order.guarantorStoreName,
                        storeCode: order.guarantorStoreCode,
                        guarantorStoreName: order.guarantorStoreName,
                        guarantorStoreCode: order.guarantorStoreCode,
                        ledger: order.ledger,
                        demandCode: order.code,
                        installmentName: order.installmentName,
                        payNo: ticketId(order.ledger),
                        settleStatus: '已结款',
                        channelFlow: '',
                        payeeRole: '贸易商',
                        payeeName: order.traderName,
                        payWay: '担保代偿',
                        payerName: order.guarantorStoreName,
                        due: day.due,
                        actual: day.actual,
                        arrears: day.arrears,
                        repayLabel: order.repayLabel,
                        stage: '担保代偿',
                        kind: 'compensate'
                    });
                    return;
                }
                if (day.manual) {
                    rows.push({
                        id: order.code + ':manual:' + index,
                        date: day.date,
                        storeName: order.storeName,
                        storeCode: order.storeCode,
                        guarantorStoreName: order.guarantorStoreName,
                        guarantorStoreCode: order.guarantorStoreCode,
                        ledger: order.ledger,
                        demandCode: order.code,
                        installmentName: order.installmentName,
                        payNo: order.ledger + 'M' + index,
                        settleStatus: '已结款',
                        channelFlow: '',
                        payeeRole: '贸易商',
                        payeeName: order.traderName,
                        payWay: '手动付款',
                        payerName: order.storeName,
                        due: day.due,
                        actual: day.actual,
                        arrears: day.arrears,
                        repayLabel: order.repayLabel,
                        stage: day.stage,
                        kind: 'guarantee'
                    });
                    return;
                }
                rows.push({
                    id: order.code + ':' + day.date,
                    date: day.date,
                    storeName: order.storeName,
                    storeCode: order.storeCode,
                    guarantorStoreName: order.guarantorStoreName,
                    guarantorStoreCode: order.guarantorStoreCode,
                    ledger: order.ledger,
                    demandCode: order.code,
                    installmentName: order.installmentName,
                    payNo: order.ledger + String(day.date).replace(/-/g, '').slice(2) + '1',
                    settleStatus: day.inflight ? '在途' : (Number(day.actual) > 0 ? '已结款' : '结款失败'),
                    channelFlow: '',
                    payeeRole: '贸易商',
                    payeeName: order.traderName,
                    payWay: '自动扣款',
                    payerName: order.storeName,
                    due: day.due,
                    actual: day.actual,
                    arrears: day.arrears,
                    repayLabel: order.repayLabel,
                    stage: day.stage,
                    kind: 'guarantee'
                });
            });
        });
        return rows;
    }

    function ledgerRows() {
        var snap = snapshot();
        return snap.orders.filter(function (pack) {
            return pack.ticket && pack.ticket.status === '已代偿';
        }).map(function (pack) {
            return {
                id: pack.ticket.id,
                code: pack.ticket.id,
                ledger: pack.order.ledger,
                demandCode: pack.order.code,
                date: '2026-11-11',
                time: pack.ticket.paidAt || '2026-11-11 11:20:00',
                payerName: pack.order.guarantorStoreName,
                payeeName: pack.order.traderName,
                amount: pack.ticket.amount,
                status: '已结款',
                payWay: '担保代偿',
                storeName: pack.order.storeName,
                installmentName: pack.order.installmentName
            };
        });
    }

    function resetDemo() {
        global.localStorage.removeItem(STATE_KEY);
        ensureTickets(readState());
    }

    global.RbtGuaranteePay = {
        snapshot: snapshot,
        triggerOf: triggerOf,
        payListRows: payListRows,
        orders: orders,
        orderOf: orderOf,
        readConfig: readConfig,
        saveConfig: saveConfig,
        signAgreement: signAgreement,
        approveTicket: approveTicket,
        payTicket: payTicket,
        addManual: addManual,
        dailyRows: dailyRows,
        ledgerRows: ledgerRows,
        resetDemo: resetDemo,
        payKey: payKey,
        defaultConfig: defaultConfig,
        money: money
    };
})(window);
