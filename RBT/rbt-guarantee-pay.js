/* 担保还款演示：按金额阶梯计算当日应还。
   每日按当日计算前的累计已还取档，再算该档渠道比例；该档若填写每日最低还款，当日应还取两者较高值。
   当日新增应还先扣掉欠款，再不超过剩余应付。先冻结当日应还，余额充足时再扣欠款。
   没有流水的日子不新增最低额，欠款保持，欠款仍大于 0 就继续连续计数。
   代偿按成功日冲减欠款。当天应还按昨天收入测算，当天代偿不改当天应还，次日取档才计入这笔代偿。
   不改需求单、交易单、产品配置。付款页用独立演示单跑闭环。 */
(function (global) {
    var STATE_KEY = 'rbt_guarantee_pay_v14';
    var CONFIG_KEY = 'rbt_guarantee_risk_v2';
    var COMMISSION_RATE = 0.1;
    var POS_FEE_RATE = 0.1;
    var TRADER = '杭州鲜达贸易有限公司';
    /* 原型内部演示余额，不进风控配置。结款按此余额扣减，不够则报异常。
       余额要够演示自动结款成功，同时让 DC03 仍因余额不足记异常付款。 */
    var DEMO_GUARANTOR_BALANCE = 2000;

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
            /* 付款单当前欠款达到该金额后，可按条件关系触发代偿。 */
            triggerAmount: 300,
            /* 或：天数或金额满足一个就触发。且：两个都要满足。 */
            triggerJoin: '或',
            /* 打开后，同一付款单连续自动代偿达到次数，下一笔改人工审核。关闭后一直自动触发。 */
            manualAfterAuto: true,
            autoTimes: 1,
            /* 产品独立触发条件。没有写入的产品跟通用阈值走。 */
            productRules: {}
        };
    }

    function triggerFields(src, fallback) {
        var next = {
            streakDays: fallback.streakDays,
            triggerAmount: fallback.triggerAmount,
            triggerJoin: fallback.triggerJoin
        };
        if (!src) return next;
        var streakDays = Number(src.streakDays);
        if (isFinite(streakDays) && streakDays >= 1) next.streakDays = Math.round(streakDays);
        var triggerAmount = Number(src.triggerAmount);
        if (isFinite(triggerAmount) && triggerAmount > 0) next.triggerAmount = Math.round(triggerAmount * 100) / 100;
        if (src.triggerJoin === '且' || src.triggerJoin === '或') next.triggerJoin = src.triggerJoin;
        return next;
    }

    function readProductRules(raw, fallback) {
        var rules = {};
        var src = raw && typeof raw === 'object' ? raw : {};
        Object.keys(src).forEach(function (code) {
            if (!code) return;
            rules[code] = triggerFields(src[code], fallback);
        });
        return rules;
    }

    function readConfig() {
        var saved = readJson(CONFIG_KEY, null);
        var next = defaultConfig();
        if (!saved) return next;
        var generic = triggerFields(saved, next);
        next.streakDays = generic.streakDays;
        next.triggerAmount = generic.triggerAmount;
        next.triggerJoin = generic.triggerJoin;
        if (saved.manualAfterAuto === false) next.manualAfterAuto = false;
        var autoTimes = Number(saved.autoTimes);
        if (isFinite(autoTimes) && autoTimes >= 1) next.autoTimes = Math.round(autoTimes);
        next.productRules = readProductRules(saved.productRules, generic);
        return next;
    }

    function saveConfig(cfg) {
        var next = defaultConfig();
        var src = cfg || {};
        var generic = triggerFields({
            streakDays: Math.max(1, Math.round(Number(src.streakDays) || 3)),
            triggerAmount: src.triggerAmount,
            triggerJoin: src.triggerJoin
        }, next);
        next.streakDays = generic.streakDays;
        next.triggerAmount = generic.triggerAmount;
        next.triggerJoin = src.triggerJoin === '且' ? '且' : '或';
        next.manualAfterAuto = src.manualAfterAuto !== false && src.manualAfterAuto !== 'false' && src.manualAfterAuto !== 0 && src.manualAfterAuto !== '0';
        next.autoTimes = Math.max(1, Math.round(Number(src.autoTimes) || 1));
        next.productRules = readProductRules(src.productRules, generic);
        writeJson(CONFIG_KEY, next);
        return next;
    }

    function productCodeOf(item) {
        if (!item) return '';
        if (typeof item === 'string') return item;
        return String(item.installmentCode || item.productCode || '');
    }

    function productNameOf(code) {
        if (!code) return '';
        var risk = global.RbtRisk;
        var name = '';
        if (risk && typeof risk.products === 'function') {
            risk.products().some(function (item) {
                if (item && item.code === code) {
                    name = item.name || '';
                    return true;
                }
                return false;
            });
        }
        if (name) return name;
        orders().some(function (order) {
            if (order && order.installmentCode === code) {
                name = order.installmentName || '';
                return true;
            }
            return false;
        });
        return name || code;
    }

    /* 付款单先看产品有没有独立触发条件，没有就用通用阈值。人工审核开关全产品共用。 */
    function configFor(item, cfg) {
        cfg = cfg && typeof cfg === 'object' ? cfg : readConfig();
        var code = productCodeOf(item);
        var extra = cfg.productRules && code ? cfg.productRules[code] : null;
        var rule = extra || cfg;
        return {
            streakDays: rule.streakDays,
            triggerAmount: rule.triggerAmount,
            triggerJoin: rule.triggerJoin === '且' ? '且' : '或',
            manualAfterAuto: cfg.manualAfterAuto !== false,
            autoTimes: cfg.autoTimes,
            source: extra ? '独立' : '通用',
            productCode: code,
            productName: productNameOf(code)
        };
    }

    /* 日终欠款大于 0 后，按连续未还清天数和欠款金额，用或/且判断是否触发代偿。 */
    function reachedTrigger(book, cfg) {
        cfg = cfg && cfg.streakDays != null ? cfg : configFor(null, cfg);
        var arrearsCents = cents(book && book.arrears);
        if (arrearsCents <= 0) return false;
        var dayHit = (Number(book && book.streak) || 0) >= cfg.streakDays;
        var amountHit = arrearsCents >= cents(cfg.triggerAmount);
        if (cfg.triggerJoin === '且') return dayHit && amountHit;
        return dayHit || amountHit;
    }

    /* 从最近一笔往前数连续自动代偿。人工审核、驳回或欠款还清关闭后重新计数。 */
    function consecutiveAutoCount(tickets) {
        var count = 0;
        for (var i = (tickets || []).length - 1; i >= 0; i--) {
            var ticket = tickets[i];
            if (!ticket) continue;
            if (ticket.status === '已关闭' || !ticket.auto) break;
            count += 1;
        }
        return count;
    }

    function shouldAutoApprove(cfg, tickets) {
        if (!cfg || !cfg.manualAfterAuto) return true;
        return consecutiveAutoCount(tickets) < cfg.autoTimes;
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

    /* 金额阶梯按当日计算前的累计已还取档。区间右端与下一档左端重合时，归入下一档。最后一档没有上限。 */
    function tierOf(order, repaid) {
        var amountCents = cents(repaid);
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

    function ratiosOf(order, repaid) {
        if (order && order.repayKind === 'tier') {
            var tier = tierOf(order, repaid);
            return (tier && tier.ratios) || order.ratios || {};
        }
        return (order && order.ratios) || {};
    }

    function shiftIso(iso, days) {
        var parts = String(iso || '').split('-');
        if (parts.length < 3) return '';
        var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
        if (isNaN(date.getTime())) return '';
        date.setUTCDate(date.getUTCDate() + Number(days) || 0);
        var month = date.getUTCMonth() + 1;
        var day = date.getUTCDate();
        return date.getUTCFullYear() + '-' + (month < 10 ? '0' : '') + month + '-' + (day < 10 ? '0' : '') + day;
    }

    function dayTurnover(day) {
        if (!day) return 0;
        return (Number(day.POS) || 0) + (Number(day['直播']) || 0) + (Number(day['商城']) || 0);
    }

    /* 已确认无流水：三个渠道收入都是 0，且不是在途、缺报、冻结。 */
    function isNoFlow(day) {
        if (!day || day.inflight) return false;
        if (day.missing || day.frozen || day.fundStatus === 'missing' || day.fundStatus === 'frozen' || day.fundStatus === 'pending_freeze') {
            return false;
        }
        return dayTurnover(day) <= 0;
    }

    function isPausedDay(day) {
        return !!(day && (day.inflight || day.missing || day.frozen || day.fundStatus === 'missing' || day.fundStatus === 'frozen' || day.fundStatus === 'pending_freeze' || day.fundStatus === 'inflight'));
    }

    function lastSettledDate(order) {
        var last = '';
        (order && order.days || []).forEach(function (day) {
            if (day && day.date && !day.inflight && (!last || day.date > last)) last = day.date;
        });
        return last;
    }

    /* 演示日账按日历补齐。缺行按已确认无流水处理，避免少一行就不计连续未还清。 */
    function calendarDays(order) {
        var source = ((order && order.days) || []).slice().sort(function (a, b) {
            return String(a && a.date || '').localeCompare(String(b && b.date || ''));
        });
        if (!source.length) return [];
        var byDate = {};
        source.forEach(function (day) {
            if (day && day.date) byDate[day.date] = day;
        });
        var start = source[0].date;
        var end = source[source.length - 1].date;
        var filled = [];
        var cursor = start;
        var guard = 0;
        while (cursor && cursor <= end && guard < 400) {
            filled.push(byDate[cursor] || { date: cursor, POS: 0, '直播': 0, '商城': 0, available: 0 });
            cursor = shiftIso(cursor, 1);
            guard += 1;
        }
        return filled;
    }

    /* 当日应还按当日计算前的累计已还取档，再用该档渠道比例。
       该档若填写每日最低还款，当日应还取比例应还与每日最低还款的较高值。
       当日新增应还不超过剩余应付减去欠款。没有流水的日子当日应还为 0。 */
    function dueOf(order, day, repaid, arrears) {
        var bases = basesOf(day || {});
        var base = sumBases(bases);
        var remain = Math.max(0, Number(order.amount) - Number(repaid));
        var open = Math.max(0, Math.round((remain - (Number(arrears) || 0)) * 100) / 100);
        var ratios = ratiosOf(order, repaid);
        var ratioAmount = ratioDue(ratios, bases);
        var due = ratioAmount;
        var tier = order && order.repayKind === 'tier' ? tierOf(order, repaid) : null;
        var stage = tier ? ('金额阶梯 ' + tierLabel(tier)) : '金额阶梯';
        var minimum = dailyMinimumOf(tier);
        if (isNoFlow(day)) {
            due = 0;
            stage = '无流水';
        } else if (minimum > 0) {
            due = Math.max(due, minimum);
        }
        due = Math.min(open, Math.round(due * 100) / 100);
        return {
            bases: bases,
            base: base,
            due: due,
            minGap: 0,
            stage: stage,
            remain: remain,
            open: open,
            ratios: ratios,
            tierLabel: tier ? tierLabel(tier) : '',
            dailyMinimum: minimum > 0 ? money(minimum) : '',
            ratioDue: money(Math.min(open, ratioAmount)),
            noFlow: isNoFlow(day)
        };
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
            installmentCode: 'FQ00006',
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
            tiers: cfg.tiers || demoTiers(),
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
                scene: '按日还清，未触发代偿',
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
                scene: '欠款滚动 2 天，未达代偿触发',
                signedAt: '2026-11-06 16:20:00',
                days: [
                    { date: '2026-11-07', POS: 800, '直播': 300, '商城': 200, available: 100 },
                    { date: '2026-11-08', POS: 800, '直播': 300, '商城': 200, available: 40 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 30 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 100, inflight: true }
                ]
            }),
            /* 连续未还清未到天数，但欠款已到配置金额，默认或关系下仍触发代偿。 */
            demoOrder({
                code: 'XQDB14',
                ledger: 'FKDB14',
                storeCode: 'ONS00010',
                storeName: '临平银泰生鲜店',
                amount: '20000.00',
                scene: '欠款达到 300、连续未还清 2 天，按或触发并自动结款',
                signedAt: '2026-11-06 16:25:00',
                days: [
                    { date: '2026-11-07', POS: 2000, '直播': 800, '商城': 600, available: 160 },
                    { date: '2026-11-08', POS: 2000, '直播': 800, '商城': 600, available: 0 },
                    { date: '2026-11-09', POS: 2000, '直播': 800, '商城': 600, available: 0 },
                    { date: '2026-11-10', POS: 2000, '直播': 800, '商城': 600, available: 160, inflight: true }
                ]
            }),
            demoOrder({
                code: 'XQDB01',
                ledger: 'FKDB01',
                storeCode: 'ONS00007',
                storeName: '拱墅运河生鲜店',
                amount: '8000.00',
                scene: '连续未还清 3 天，自动审批并结款',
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
                scene: '最低还款取高，连续 4 天自动审批并结款',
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
                scene: '代偿已结款给贸易商',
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
                scene: '代偿已驳回，欠款仍留在付款单',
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
                scene: '结款时担保门店余额不足，记异常付款',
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
                scene: '营业额高，当日应还走比例应还',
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
                scene: '连续 4 天自动审批并结款',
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
                scene: '连续未还清，自动审批并结款',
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
                scene: '连续 4 天自动审批并结款',
                signedAt: '2026-11-06 18:00:00',
                days: [
                    { date: '2026-11-07', POS: 900, '直播': 400, '商城': 300, available: 100 },
                    { date: '2026-11-08', POS: 900, '直播': 400, '商城': 300, available: 20 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 0 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 10 },
                    { date: '2026-11-11', POS: 800, '直播': 300, '商城': 200, available: 30 },
                    { date: '2026-11-12', POS: 900, '直播': 400, '商城': 300, available: 100, inflight: true }
                ]
            }),
            /* 同一付款单先代偿一笔，欠款再次连续未还清后再生成第二笔。 */
            demoOrder({
                code: 'XQDB13',
                ledger: 'FKDB13',
                storeCode: 'ONS00007',
                storeName: '拱墅运河生鲜店',
                amount: '8000.00',
                scene: '同一付款单连续自动代偿 1 次后，第二笔待人工审核',
                signedAt: '2026-11-06 18:10:00',
                days: [
                    { date: '2026-11-07', POS: 800, '直播': 300, '商城': 200, available: 40 },
                    { date: '2026-11-08', POS: 800, '直播': 300, '商城': 200, available: 20 },
                    { date: '2026-11-09', POS: 800, '直播': 300, '商城': 200, available: 10 },
                    { date: '2026-11-10', POS: 800, '直播': 300, '商城': 200, available: 80 },
                    { date: '2026-11-11', POS: 800, '直播': 300, '商城': 200, available: 20 },
                    { date: '2026-11-12', POS: 800, '直播': 300, '商城': 200, available: 10 },
                    { date: '2026-11-13', POS: 800, '直播': 300, '商城': 200, available: 0 },
                    { date: '2026-11-14', POS: 800, '直播': 300, '商城': 200, available: 80, inflight: true }
                ]
            }),
            /* 5 万货款。0–2 万第一档，2–3 万第二档，3 万以上第三档。累计已还跨过 2 万后改按第二档算应还。 */
            demoOrder({
                code: 'XQDB15',
                ledger: 'FKDB15',
                storeCode: 'ONS00010',
                storeName: '临平银泰生鲜店',
                amount: '50000.00',
                scene: '累计已还跨过 2 万后，按第二档比例和最低还款计算应还',
                signedAt: '2026-11-06 18:20:00',
                tiers: [
                    { min: 0, max: 2000000, dailyMinimum: '80.00', ratios: { POS: 8, '直播': 10, '商城': 9 } },
                    { min: 2000000, max: 3000000, dailyMinimum: '100.00', ratios: { POS: 10, '直播': 12, '商城': 11 } },
                    { min: 3000000, max: null, dailyMinimum: '150.00', ratios: { POS: 12, '直播': 15, '商城': 13 } }
                ],
                days: [
                    { date: '2026-11-07', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-08', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-09', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-10', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-11', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-12', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-13', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-14', POS: 40000, '直播': 10000, '商城': 8000, available: 5000 },
                    { date: '2026-11-15', POS: 40000, '直播': 10000, '商城': 8000, available: 5000, inflight: true }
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
            createdAt: cfg.createdAt || '2026-11-11 09:00:00',
            arrearsDate: cfg.arrearsDate || '',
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
                status: '已代偿', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-11 11:20:00', arrearsDate: '2026-11-10',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC02: seedTicket({
                id: 'DC02', demandCode: 'XQDB02', ledger: 'FKDB02', amount: '150.60', streak: 4,
                status: '已代偿', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-11 11:20:00', arrearsDate: '2026-11-11',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC06: seedTicket({
                id: 'DC06', demandCode: 'XQDB06', ledger: 'FKDB06', amount: '170.00', streak: 3,
                status: '已代偿', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-11 11:20:00',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC07: seedTicket({
                id: 'DC07', demandCode: 'XQDB07', ledger: 'FKDB07', amount: '150.60', streak: 4,
                status: '已驳回', approvedAt: '2026-11-11 11:00:00', approver: '风控岗',
                rejectReason: '欠款可由被担保门店继续按日偿还，本次不代偿',
                auditLogs: [seedAuditLog('风控岗', '2026-11-11 11:00:00', '驳回', '欠款可由被担保门店继续按日偿还，本次不代偿')]
            }),
            DC03: seedTicket({
                id: 'DC03', demandCode: 'XQDB03', ledger: 'FKDB03', amount: '210.60', streak: 3,
                status: '异常付款', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '失败', failReason: '担保门店余额不足',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC08: seedTicket({
                id: 'DC08', demandCode: 'XQDB08', ledger: 'FKDB08', amount: '170.00', streak: 3,
                status: '已关闭', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                closeReason: '欠款已还清',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC10: seedTicket({
                id: 'DC10', demandCode: 'XQDB10', ledger: 'FKDB10', amount: '220.60', streak: 4,
                status: '已代偿', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-11 11:20:00',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC11: seedTicket({
                id: 'DC11', demandCode: 'XQDB11', ledger: 'FKDB11', amount: '247.80', streak: 4,
                status: '已代偿', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-11 11:20:00',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC12: seedTicket({
                id: 'DC12', demandCode: 'XQDB12', ledger: 'FKDB12', amount: '260.00', streak: 4,
                status: '已代偿', auto: true, approvedAt: '2026-11-11 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-11 11:20:00',
                auditLogs: [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')]
            }),
            DC13: seedTicket({
                id: 'DC13', demandCode: 'XQDB13', ledger: 'FKDB13', amount: '170.00', streak: 3,
                status: '已代偿', auto: true, createdAt: '2026-11-09 09:00:00',
                approvedAt: '2026-11-09 09:00:00', approver: '系统审批',
                payResult: '成功', paidAt: '2026-11-09 11:20:00', arrearsDate: '2026-11-09',
                auditLogs: [seedAuditLog('系统审批', '2026-11-09 09:00:00', '通过', '')]
            }),
            'DC13-2': seedTicket({
                id: 'DC13-2', demandCode: 'XQDB13', ledger: 'FKDB13', amount: '210.00', streak: 3,
                status: '待审批', createdAt: '2026-11-13 09:00:00', arrearsDate: '2026-11-13'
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
                FKDB01: '170.00',
                FKDB02: '150.60',
                FKDB06: '170.00',
                FKDB10: '220.60',
                FKDB11: '247.80',
                FKDB12: '260.00',
                FKDB13: '170.00'
            },
            rejectHold: { FKDB07: true }
        };
    }

    function readState() {
        var saved = readJson(STATE_KEY, null);
        var next = defaultState();
        if (!saved) return fillTicketDates(next);
        next.agreements = saved.agreements || {};
        next.tickets = saved.tickets || {};
        next.manuals = saved.manuals || {};
        next.paidComp = saved.paidComp || {};
        next.rejectHold = saved.rejectHold || {};
        if (!saved.rejectHold && next.tickets.DC07 && next.tickets.DC07.status === '已驳回') {
            next.rejectHold.FKDB07 = true;
        }
        if (next.tickets['DC07-2'] && next.tickets.DC07 && next.tickets.DC07.status === '已驳回') {
            delete next.tickets['DC07-2'];
        }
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
                if (seeded[id].arrearsDate && !next.tickets[id].arrearsDate) {
                    next.tickets[id].arrearsDate = seeded[id].arrearsDate;
                }
                if (seeded[id].paidAt && !next.tickets[id].paidAt) {
                    next.tickets[id].paidAt = seeded[id].paidAt;
                }
            }
        });
        return fillTicketDates(next);
    }

    function fillTicketDates(state) {
        Object.keys((state && state.tickets) || {}).forEach(function (id) {
            var ticket = state.tickets[id];
            if (ticket && ticket.approver === '系统自动审批') ticket.approver = '系统审批';
            if (ticket && ticket.status === '待划款') ticket.status = '待结款';
            if (ticket && !ticket.arrearsDate) {
                ticket.arrearsDate = lastSettledDate(orderOf(ticket.ledger)) || String(ticket.createdAt || '').slice(0, 10);
            }
        });
        return state;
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

    function ticketId(ledger) {
        return 'DC' + String(ledger || '').replace(/\D/g, '');
    }

    function isOpenTicket(ticket) {
        return !!(ticket && (ticket.status === '待审批' || ticket.status === '待结款' || ticket.status === '异常付款'));
    }

    function ticketsOfLedger(state, ledger) {
        return Object.keys((state && state.tickets) || {}).map(function (id) {
            return state.tickets[id];
        }).filter(function (ticket) {
            return ticket && ticket.ledger === ledger;
        }).sort(function (a, b) {
            var left = String(a.createdAt || '') + String(a.id || '');
            var right = String(b.createdAt || '') + String(b.id || '');
            if (left === right) return 0;
            return left < right ? -1 : 1;
        });
    }

    function currentTicket(tickets) {
        var open = null;
        (tickets || []).forEach(function (ticket) {
            if (isOpenTicket(ticket)) open = ticket;
        });
        if (open) return open;
        return tickets && tickets.length ? tickets[tickets.length - 1] : null;
    }

    function nextTicketId(ledger, tickets) {
        var base = ticketId(ledger);
        if (!tickets || !tickets.length) return base;
        var n = tickets.length + 1;
        var id = base + '-' + n;
        var used = {};
        tickets.forEach(function (ticket) { if (ticket && ticket.id) used[ticket.id] = true; });
        while (used[id]) {
            n += 1;
            id = base + '-' + n;
        }
        return id;
    }

    /* 每天先扣当日应还，余量再补历史欠款。在途日不计入连续未还清。
       能进入付款单的需求，担保协议已在发布前签完。 */
    function ledgerOf(order, state) {
        state = state || readState();
        var repaid = 0;
        var arrears = 0;
        var streak = 0;
        var rows = [];
        function applyCompensate(amount, date, id) {
            var pay = Number(amount) || 0;
            if (!(pay > 0)) return;
            var useComp = Math.min(pay, arrears);
            arrears = Math.round((arrears - useComp) * 100) / 100;
            repaid = Math.round((repaid + pay) * 100) / 100;
            if (arrears <= 0) streak = 0;
            var ticket = id && state.tickets ? state.tickets[id] : null;
            rows.push({
                date: date || '2026-11-11',
                time: (ticket && ticket.paidAt) || ((date || '2026-11-11') + ' 11:20:00'),
                compensate: true,
                ticketId: id || '',
                due: money(pay),
                actual: money(pay),
                arrears: money(arrears),
                repaid: money(repaid),
                stage: '担保代偿',
                unpaid: arrears > 0,
                streak: streak
            });
        }
        var manuals = manualsOf(payKey(order), state).slice().sort(function (a, b) {
            var left = (a && a.date) || '';
            var right = (b && b.date) || '';
            if (left !== right) return left < right ? -1 : 1;
            return 0;
        });
        var manualIndex = 0;
        function applyManual(pay) {
            var amount = Number(pay && pay.amount) || 0;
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
        }
        function takeManuals(date, inclusive) {
            while (manualIndex < manuals.length) {
                var pay = manuals[manualIndex];
                var payDate = (pay && pay.date) || '';
                if (inclusive ? payDate > date : payDate >= date) break;
                applyManual(pay);
                manualIndex += 1;
            }
        }
        calendarDays(order).forEach(function (day) {
            takeManuals(day.date, false);
            var calc = dueOf(order, day, repaid, arrears);
            if (isPausedDay(day)) {
                rows.push({
                    date: day.date,
                    inflight: !!day.inflight,
                    bases: calc.bases,
                    base: calc.base,
                    due: money(calc.due),
                    minGap: '0.00',
                    actual: '',
                    arrears: money(arrears),
                    repaid: money(repaid),
                    stage: calc.stage + (day.inflight ? ' · 在途' : ' · 暂缓'),
                    unpaid: false,
                    streak: streak,
                    ratios: calc.ratios,
                    tierLabel: calc.tierLabel,
                    dailyMinimum: calc.dailyMinimum,
                    ratioDue: calc.ratioDue
                });
                takeManuals(day.date, true);
                return;
            }
            /* 先冻结并扣当日应还，余额充足时再扣欠款。 */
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
                streak: streak,
                ratios: calc.ratios,
                tierLabel: calc.tierLabel,
                dailyMinimum: calc.noFlow ? '' : calc.dailyMinimum,
                ratioDue: calc.ratioDue,
                noFlow: !!calc.noFlow
            });
            ticketsOfLedger(state, order.ledger).forEach(function (ticket) {
                if (!ticket || ticket.status !== '已代偿') return;
                if (String(ticket.paidAt || '').slice(0, 10) !== day.date) return;
                applyCompensate(ticket.amount, day.date, ticket.id);
            });
            takeManuals(day.date, true);
        });
        while (manualIndex < manuals.length) {
            applyManual(manuals[manualIndex]);
            manualIndex += 1;
        }
        var applied = {};
        rows.forEach(function (row) {
            if (row && row.compensate && row.ticketId) applied[row.ticketId] = true;
        });
        ticketsOfLedger(state, order.ledger).forEach(function (ticket) {
            if (!ticket || ticket.status !== '已代偿' || applied[ticket.id]) return;
            applied[ticket.id] = true;
            applyCompensate(ticket.amount, String(ticket.paidAt || '').slice(0, 10), ticket.id);
        });
        if (!Object.keys(applied).length) {
            var comp = Number((state.paidComp || {})[payKey(order)]) || 0;
            if (comp > 0) applyCompensate(comp, '2026-11-11', ticketId(order.ledger));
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

    /* 代偿单挂在付款单上。同一付款单同时只保留一张未关闭代偿单；再次达到触发条件时另开一笔，旧单留作记录。 */
    function ensureTickets(state) {
        var changed = false;
        if (!state.rejectHold) state.rejectHold = {};
        orders().forEach(function (order) {
            if (!order || (!order.guarantorStoreCode && !order.guarantorStoreName)) return;
            var cfg = configFor(order);
            var book = ledgerOf(order, state);
            var list = ticketsOfLedger(state, order.ledger);
            var key = payKey(order);
            if (Number(book.arrears) <= 0) {
                list.forEach(function (current) {
                    if (current && (current.status === '待审批' || current.status === '待结款')) {
                        current.status = '已关闭';
                        current.closeReason = '欠款已还清';
                        changed = true;
                    }
                });
                if (state.rejectHold[key]) {
                    delete state.rejectHold[key];
                    changed = true;
                }
                return;
            }
            if (!reachedTrigger(book, cfg)) return;
            if (list.some(isOpenTicket)) return;
            if (state.rejectHold[key]) return;
            var amount = Number(book.arrears);
            var auto = shouldAutoApprove(cfg, list);
            var id = nextTicketId(order.ledger, list);
            state.tickets[id] = {
                id: id,
                demandCode: order.code,
                ledger: order.ledger,
                amount: money(amount),
                streak: book.streak,
                status: auto ? '待结款' : '待审批',
                auto: auto,
                createdAt: '2026-11-11 09:00:00',
                arrearsDate: lastSettledDate(order) || '2026-11-10',
                approvedAt: auto ? '2026-11-11 09:00:00' : '',
                approver: auto ? '系统审批' : '',
                payResult: '',
                failReason: '',
                rejectReason: '',
                passReason: '',
                auditLogs: auto ? [seedAuditLog('系统审批', '2026-11-11 09:00:00', '通过', '')] : []
            };
            /* 系统审批通过后立刻结款，不再停在待结款等人划。 */
            if (auto) settleTicket(state, state.tickets[id]);
            changed = true;
        });
        if (settlePending(state)) changed = true;
        if (changed) writeState(state);
        return state;
    }

    /* 有担保门店的付款单都算在保。是否触发代偿看日终欠款、连续未还清和欠款金额，不另做在保清单。 */
    function triggerOf(pack, cfg) {
        var book = pack.book;
        var ticket = pack.ticket;
        var open = ticket && isOpenTicket(ticket);
        var closedTicket = ticket && ticket.status === '已关闭';
        var rule = pack && pack.order ? configFor(pack.order, cfg && cfg.productRules ? cfg : null) : (cfg && cfg.streakDays != null ? cfg : configFor(null, cfg));
        var reached = reachedTrigger(book, rule);
        if (open || (ticket && ticket.status !== '已关闭' && !reached)) return '已生成代偿单';
        if (ticket && ticket.status !== '已关闭') return '已生成代偿单';
        if (closedTicket) return '代偿单已关闭';
        if (reached) return '已达触发';
        return '未达触发';
    }

    function packOfCode(code) {
        if (!code) return null;
        return snapshot().orders.filter(function (item) {
            return item && item.order && (item.order.code === code || item.order.ledger === code);
        })[0] || null;
    }

    function ratioListOf(ratios) {
        ratios = ratios || {};
        return ['POS', '直播', '商城'].map(function (channel) {
            var value = Number(ratios[channel]);
            return {
                channel: channel,
                fallback: isFinite(value) ? value.toFixed(2) : '',
                subs: []
            };
        });
    }

    function settleTiersOf(order) {
        return ((order && order.tiers) || []).map(function (tier) {
            return {
                min: tier.min,
                max: tier.max,
                dailyMinimum: tier.dailyMinimum || '',
                ratios: ratioListOf(tier.ratios)
            };
        });
    }

    /* 演示付款单只给付款详情看，不写入需求单数据。 */
    function payDemandItem(code) {
        var pack = packOfCode(code);
        if (!pack) return null;
        var order = pack.order;
        var book = pack.book;
        var signedAt = order.agreement && order.agreement.signedAt ? order.agreement.signedAt : '';
        return {
            guaranteeOverlay: true,
            ledger: order.ledger,
            code: order.code,
            installmentName: order.installmentName,
            installmentCode: order.installmentCode || 'FQ00006',
            packageName: '',
            packageCode: '',
            storeCode: order.storeCode,
            storeName: order.storeName,
            guarantorStoreCode: order.guarantorStoreCode,
            guarantorStoreName: order.guarantorStoreName,
            traderName: order.traderName,
            providerName: '',
            amount: order.amount,
            goodsAmount: '',
            serviceFee: '',
            packageAmount: '',
            repayCycle: '日结',
            repayMethod: '比例付',
            paymentMethod: '线上支付',
            settleRatios: [],
            settleRatioTiers: settleTiersOf(order),
            status: order.status || '门店付款中',
            acceptedAt: signedAt,
            createdAt: signedAt,
            updatedAt: signedAt,
            creator: '—',
            updater: '—',
            skus: [],
            remark: order.scene || '',
            fulfilledAmount: book && book.repaid,
            fulfillGap: book && book.remain
        };
    }

    function dayFactOf(order, date) {
        return ((order && order.days) || []).filter(function (day) {
            return day && day.date === date;
        })[0] || null;
    }

    function payAccountOf(storeCode) {
        var daily = global.RbtDailyFulfill;
        if (daily && typeof daily.payAccountText === 'function') {
            return daily.payAccountText('', '', storeCode) || '';
        }
        var huifu = global.RbtHuifuAccount;
        var account = huifu && typeof huifu.ofStore === 'function' ? huifu.ofStore(storeCode) : null;
        return account && account.accountNo ? account.accountNo : '';
    }

    /* 付款详情每日付款页签用演示账，字段对齐标准付款明细表。 */
    function payDailyRows(code) {
        var pack = packOfCode(code);
        if (!pack) return [];
        var order = pack.order;
        return (pack.book.rows || []).map(function (day, index) {
            var fact = dayFactOf(order, day.date);
            var bases = day.bases || (fact ? basesOf(fact) : { POS: 0, '直播': 0, '商城': 0 });
            var ratios = day.ratios || ratiosOf(order, 0);
            var turnover = fact
                ? (Number(fact.POS) || 0) + (Number(fact['直播']) || 0) + (Number(fact['商城']) || 0)
                : '';
            var payWay = day.compensate ? '担保代偿' : (day.manual ? '手动付款' : '自动扣款');
            var settleStatus = day.inflight ? '在途' : '已结款';
            var payNo = day.compensate
                ? (day.ticketId || ticketId(order.ledger))
                : (day.manual
                    ? (order.ledger + 'M' + index)
                    : (order.ledger + String(day.date || '').replace(/-/g, '').slice(2) + '1'));
            function dueOfChannel(channel) {
                if (day.manual || day.compensate) return '';
                return money((Number(bases[channel]) || 0) * (Number(ratios[channel]) || 0) / 100);
            }
            return {
                id: order.code + ':' + (day.date || index) + ':' + index,
                date: day.date,
                time: day.time || '',
                demandCode: order.code,
                payNo: payNo,
                settleStatus: settleStatus,
                channelFlow: '',
                payeeRole: '贸易商',
                payeeName: order.traderName,
                payWay: payWay,
                payAccount: payAccountOf(day.compensate ? order.guarantorStoreCode : order.storeCode),
                turnover: day.manual || day.compensate || turnover === '' ? '' : money(turnover),
                commission: day.manual || day.compensate ? '' : money(sumBases(bases)),
                incomePos: day.manual || day.compensate ? '' : money(bases.POS),
                incomeLive: day.manual || day.compensate ? '' : money(bases['直播']),
                incomeMall: day.manual || day.compensate ? '' : money(bases['商城']),
                ratioMode: day.manual || day.compensate ? '—' : '金额阶梯',
                ratioPos: day.manual || day.compensate ? '' : ((Number(ratios.POS) || 0).toFixed(2) + '%'),
                ratioLive: day.manual || day.compensate ? '' : ((Number(ratios['直播']) || 0).toFixed(2) + '%'),
                ratioMall: day.manual || day.compensate ? '' : ((Number(ratios['商城']) || 0).toFixed(2) + '%'),
                tierLabel: day.manual || day.compensate ? '' : (day.tierLabel || ''),
                dailyMinimum: day.manual || day.compensate ? '' : (day.dailyMinimum || ''),
                ratioDue: day.manual || day.compensate ? '' : (day.ratioDue || ''),
                due: day.due,
                duePos: dueOfChannel('POS'),
                dueLive: dueOfChannel('直播'),
                dueMall: dueOfChannel('商城'),
                actual: day.actual,
                settleAmount: day.inflight ? '' : day.actual,
                arrears: day.inflight ? '' : day.arrears,
                streak: day.inflight ? '' : day.streak,
                kind: day.manual ? 'manual' : (day.compensate ? 'compensate' : ''),
                fundStatus: day.inflight ? 'inflight' : 'arrived'
            };
        });
    }

    function payDaysOf(item) {
        var code = item && (item.ledger || item.code);
        return payDailyRows(code).map(function (row) {
            return {
                date: row.date,
                due: row.due,
                actual: row.actual,
                arrears: row.arrears,
                streak: row.streak,
                kind: row.kind === 'manual' ? 'manual' : (row.kind === 'compensate' ? 'compensate' : ''),
                fundStatus: row.fundStatus
            };
        });
    }

    function overlayRiskGrade(order) {
        var demo = global.RbtDemoTables;
        if (demo && typeof demo.gradeOf === 'function') {
            return demo.gradeOf(order && (order.ledger || order.code));
        }
        return '—';
    }

    /* 付款单列表用。演示单不写入需求单数据，只在付款列表并入展示。 */
    function payListRows() {
        var demo = global.RbtDemoTables;
        if (demo && typeof demo.payRows === 'function') {
            return demo.payRows().filter(function (row) { return row && row.guaranteeOverlay; });
        }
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
                riskGrade: overlayRiskGrade(order),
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
                triggerText: triggerOf(pack, snap.config),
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
                var tickets = ticketsOfLedger(state, order.ledger);
                return {
                    order: order,
                    book: book,
                    agreement: agreementOf(order, state),
                    ticket: currentTicket(tickets),
                    tickets: tickets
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
            if (!state.rejectHold) state.rejectHold = {};
            state.rejectHold[ticket.ledger] = true;
        } else {
            ticket.status = '待结款';
            ticket.approvedAt = '2026-11-11 11:00:00';
            ticket.approver = '风控岗';
            ticket.passReason = opinion;
        }
        if (!Array.isArray(ticket.auditLogs)) ticket.auditLogs = [];
        ticket.auditLogs.push(seedAuditLog('风控岗', '2026-11-11 11:00:00', pass ? '通过' : '驳回', opinion));
        /* 人工审核通过后同样立刻结款，和系统审批走同一条路。 */
        if (pass) settleTicket(state, ticket);
        writeState(state);
        return '';
    }

    /* 审批通过后从担保门店结款给贸易商。余额不足整笔失败，记异常付款，欠款仍留在付款单。 */
    function settleTicket(state, ticket) {
        if (!ticket) return '找不到代偿单';
        if (ticket.status !== '待结款' && ticket.status !== '异常付款') return '当前状态不能结款';
        var retry = ticket.status === '异常付款';
        var book = ledgerOf(orderOf(ticket.ledger), state);
        if (Number(book.arrears) <= 0) {
            ticket.status = '已关闭';
            ticket.closeReason = '欠款已还清';
            return '欠款已还清，代偿单已关闭';
        }
        var amount = Math.min(Number(ticket.amount), Number(book.arrears));
        var balance = Number(guarantorBalance(state));
        if (balance < amount) {
            ticket.status = '异常付款';
            ticket.payResult = '失败';
            ticket.failReason = '担保门店余额不足';
            return '担保门店余额不足，已报异常';
        }
        state.paidComp[ticket.ledger] = money((Number(state.paidComp[ticket.ledger]) || 0) + amount);
        ticket.amount = money(amount);
        ticket.status = '已代偿';
        ticket.payResult = '成功';
        ticket.failReason = '';
        /* 按成功日冲减欠款。当天应还已按昨天收入测算，当天代偿不改当天应还。 */
        if (retry) ticket.paidAt = '2026-11-12 11:20:00';
        else if (ticket.approvedAt) ticket.paidAt = String(ticket.approvedAt).slice(0, 10) + ' 11:20:00';
        else ticket.paidAt = '2026-11-11 11:20:00';
        return '';
    }

    /* 旧数据若还停在待结款，打开页面时按审批通过后的规则补结。 */
    function settlePending(state) {
        var changed = false;
        Object.keys((state && state.tickets) || {}).forEach(function (id) {
            var ticket = state.tickets[id];
            if (ticket && ticket.status === '待结款') {
                settleTicket(state, ticket);
                changed = true;
            }
        });
        return changed;
    }

    function payTicket(id) {
        var state = ensureTickets(readState());
        var ticket = state.tickets[id];
        if (!ticket) return '找不到代偿单';
        var issue = settleTicket(state, ticket);
        writeState(state);
        return issue;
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
                        id: order.code + ':comp:' + (day.ticketId || index),
                        date: day.date,
                        storeName: order.guarantorStoreName,
                        storeCode: order.guarantorStoreCode,
                        guarantorStoreName: order.guarantorStoreName,
                        guarantorStoreCode: order.guarantorStoreCode,
                        ledger: order.ledger,
                        demandCode: order.code,
                        installmentName: order.installmentName,
                        payNo: day.ticketId || ticketId(order.ledger),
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
        var orderMap = {};
        snap.orders.forEach(function (pack) { orderMap[pack.order.ledger] = pack.order; });
        return (snap.tickets || []).filter(function (ticket) {
            return ticket && ticket.status === '已代偿';
        }).map(function (ticket) {
            var order = orderMap[ticket.ledger] || {};
            return {
                id: ticket.id,
                code: ticket.id,
                ledger: ticket.ledger,
                demandCode: ticket.demandCode,
                date: String(ticket.paidAt || '2026-11-11').slice(0, 10),
                time: ticket.paidAt || '2026-11-11 11:20:00',
                payerName: order.guarantorStoreName,
                payeeName: order.traderName,
                amount: ticket.amount,
                status: '已结款',
                payWay: '担保代偿',
                storeName: order.storeName,
                installmentName: order.installmentName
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
        reachedTrigger: reachedTrigger,
        payListRows: payListRows,
        payDemandItem: payDemandItem,
        payDailyRows: payDailyRows,
        payDaysOf: payDaysOf,
        orders: orders,
        orderOf: orderOf,
        readConfig: readConfig,
        saveConfig: saveConfig,
        configFor: configFor,
        productNameOf: productNameOf,
        consecutiveAutoCount: consecutiveAutoCount,
        shouldAutoApprove: shouldAutoApprove,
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
