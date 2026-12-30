/* 每日付款：每天一条。POS、直播、商城的收入各自乘结算比例得到还款额，再汇总成这一条。
   次日按这一条结款，只产生一条通道流水。
   商城、直播应付 = 已入账佣金 × 结算比例。POS 应付 =（经营流水 − 平台服务费）× 结算比例。
   结算比例统一按金额阶梯。旧单只有渠道比例时，收成 0 到无上限的一档，每日最低还款按 0。金额阶梯按当日计算前的累计已还取档，再用该档渠道比例和每日最低还款。
   POS 若配置了堂食、外卖、团购，已配置的二级渠道用自己的比例，没单独配置的金额用 POS 默认比例。
   该档填写每日最低还款时，当日应付取比例应付与每日最低还款的较高值。当日新增应付先扣掉欠款，再不超过剩余应付。实还保持核销成功金额，不随应付改写。
   扣率：门店按日只还给贸易商。平台服务费、服务商服务费在贸易商划转时一次结清，不从每日付款里拆。 */
(function (global) {
    /* 每个营业日都带齐三个渠道。原来落在某一渠道上的流水保留，另外两个渠道补上当天收入。 */
    var SPAN_DEMO_DAYS = [
        { date: '2025-12-20', POS: 540, '直播': 270, '商城': 180 },
        { date: '2025-12-24', POS: 720, '直播': 360, '商城': 240 },
        { date: '2025-12-28', POS: 840, '直播': 360, '商城': 280 },
        { date: '2025-12-31', POS: 610, '直播': 300, '商城': 200 },
        { date: '2026-01-03', POS: 780, '直播': 390, '商城': 260 },
        { date: '2026-01-08', POS: 750, '直播': 360, '商城': 250 },
        { date: '2026-01-12', POS: 700, '直播': 350, '商城': 230 },
        { date: '2026-10-22', POS: 640, '直播': 320, '商城': 210 },
        { date: '2026-10-25', POS: 820, '直播': 410, '商城': 270 },
        { date: '2026-10-28', POS: 880, '直播': 420, '商城': 300 },
        { date: '2026-10-31', POS: 760, '直播': 380, '商城': 250 }
    ];
    var DEMO_DAYS = [
        { date: '2026-11-07', POS: 860, '直播': 420, '商城': 310 },
        { date: '2026-11-08', POS: 840, '直播': 420, '商城': 280 },
        { date: '2026-11-09', POS: 910, '直播': 440, '商城': 310 },
        { date: '2026-11-10', POS: 980, '直播': 470, '商城': 330 },
        { date: '2026-11-11', POS: 1120, '直播': 560, '商城': 380 },
        { date: '2026-11-12', POS: 710, '直播': 340, '商城': 240 },
        /* 签完合同后继续发生的营业日，便于贸易商按时段／单日查看 */
        { date: '2026-11-13', POS: 720, '直播': 350, '商城': 240 },
        { date: '2026-11-14', POS: 760, '直播': 380, '商城': 260 },
        { date: '2026-11-15', POS: 850, '直播': 410, '商城': 290 },
        { date: '2026-11-16', POS: 850, '直播': 410, '商城': 290 },
        { date: '2026-11-18', POS: 820, '直播': 410, '商城': 280 },
        { date: '2026-11-20', POS: 780, '直播': 370, '商城': 265 },
        { date: '2026-11-22', POS: 690, '直播': 330, '商城': 230 }
    ];
    var SPAN_DEMO_FACTS = expandChannelFacts(SPAN_DEMO_DAYS);
    var FACTS = expandChannelFacts(DEMO_DAYS);

    function expandChannelFacts(days) {
        var out = [];
        (days || []).forEach(function (day) {
            ['POS', '直播', '商城'].forEach(function (channel) {
                var turnover = Number(day && day[channel]) || 0;
                if (!(turnover > 0)) return;
                out.push({ date: day.date, channel: channel, turnover: turnover });
            });
        });
        return out;
    }
    /* 演示：商城、直播已入账佣金 = 当日营业流水 × 10%。POS 平台服务费同样按经营流水的 10% 扣除。 */
    var COMMISSION_RATE = 0.1;
    var POS_PLATFORM_FEE_RATE = 0.1;
    /* 每日付款从营业收入里扣，支付方式固定为这一句。计算来源仍说明金额怎么算，不改成支付方式。 */
    var AUTO_PAY_METHOD = '营业收入自动扣款';

    function phaseLabel(status) {
        if (status === '门店付款中' || status === '还款中') return '付款中';
        return status || '—';
    }

    /* 手动付款按笔记录。不再读旧的汇总金额，那笔汇总会把两张原型需求都结成已完成。 */
    var MANUAL_ROW_KEY = 'rbt_h5_store_manual_rows_v1';
    var SETTLED_KEY = 'rbt_fulfill_settled_v1';

    function readJson(key) {
        try {
            var raw = global.localStorage.getItem(key);
            var map = raw ? JSON.parse(raw) : {};
            return map && typeof map === 'object' ? map : {};
        } catch (e) {
            return {};
        }
    }

    function amountOf(value) {
        var num = Number(String(value == null ? '' : value).replace(/,/g, '').replace(/^¥/, ''));
        return isFinite(num) ? num : 0;
    }

    function manualKey(storeCode, code) {
        return String(storeCode || '') + '|' + String(code || '');
    }

    /* 一笔提交汇付失败的手动付款。付款子单已经生成，钱没有划出，不进已付款。 */
    var DEMO_FAILED = {
        code: 'XQ00023',
        at: '2026-11-23 10:06:18',
        cents: 5000,
        channel: '支付宝'
    };

    function failedRows(item) {
        if (!item || item.code !== DEMO_FAILED.code) return [];
        var amount = (DEMO_FAILED.cents / 100).toFixed(2);
        return [{
            id: item.code + ':zfail:huifu',
            date: String(DEMO_FAILED.at).slice(0, 10),
            time: DEMO_FAILED.at,
            storeCode: item.storeCode || '',
            storeName: item.storeName || '',
            demandCode: item.code,
            channel: '手动付款',
            kind: 'manual',
            turnover: '',
            commission: '',
            ratio: '',
            due: amount,
            actual: '',
            payMethod: DEMO_FAILED.channel,
            source: '手动付款',
            fundStatus: 'failed',
            traderName: item.traderName || ''
        }];
    }

    /* 门店原型固定带一笔已支付成功的提前支付，每日付款打开就能看到。按支付时间认这笔，不重复补。 */
    var DEMO_MANUAL = {
        storeCode: 'ONS00001',
        code: 'XQ00023',
        at: '2026-11-23 09:18:26',
        cents: 10000,
        channel: '支付宝'
    };

    function ensureDemoManual() {
        var map = readJson(MANUAL_ROW_KEY);
        var key = manualKey(DEMO_MANUAL.storeCode, DEMO_MANUAL.code);
        var list = Array.isArray(map[key]) ? map[key].filter(Boolean) : [];
        var has = list.some(function (row) {
            return row && row.at === DEMO_MANUAL.at && Math.round(Number(row.cents)) === DEMO_MANUAL.cents;
        });
        if (has) return;
        list.push({
            at: DEMO_MANUAL.at,
            cents: DEMO_MANUAL.cents,
            channel: DEMO_MANUAL.channel
        });
        map[key] = list;
        try { global.localStorage.setItem(MANUAL_ROW_KEY, JSON.stringify(map)); } catch (e) {}
    }

    function manualRowsOf(storeCode, code) {
        ensureDemoManual();
        var list = readJson(MANUAL_ROW_KEY)[manualKey(storeCode, code)];
        return Array.isArray(list) ? list.filter(Boolean) : [];
    }

    function manualCents(storeCode, code) {
        return manualRowsOf(storeCode, code).reduce(function (sum, row) {
            var cents = Math.round(Number(row && row.cents));
            return sum + (isFinite(cents) ? cents : 0);
        }, 0);
    }

    function appendManual(storeCode, code, record) {
        if (!code || !record) return;
        var cents = Math.round(Number(record.cents));
        if (!isFinite(cents) || cents <= 0) return;
        var map = readJson(MANUAL_ROW_KEY);
        var key = manualKey(storeCode, code);
        var list = Array.isArray(map[key]) ? map[key].slice() : [];
        list.push({
            at: record.at || '',
            cents: cents,
            channel: record.channel || '支付宝'
        });
        map[key] = list;
        try { global.localStorage.setItem(MANUAL_ROW_KEY, JSON.stringify(map)); } catch (e) {}
    }

    function manualLedgerRows(item) {
        if (!item) return [];
        return manualRowsOf(item.storeCode, item.code).map(function (row, index) {
            var cents = Math.round(Number(row.cents)) || 0;
            var amount = (cents / 100).toFixed(2);
            return {
                id: item.code + ':manual:' + index + ':' + (row.at || ''),
                date: String(row.at || '').slice(0, 10),
                time: row.at || '',
                storeCode: item.storeCode || '',
                storeName: item.storeName || '',
                demandCode: item.code,
                channel: '手动付款',
                turnover: '',
                commission: '',
                ratio: '—',
                due: amount,
                actual: amount,
                payMethod: row.channel || '支付宝',
                source: '手动付款',
                kind: 'manual'
            };
        });
    }

    function isSettled(code) {
        return !!readJson(SETTLED_KEY)[code];
    }

    function markSettled(code, done) {
        if (!code) return;
        var map = readJson(SETTLED_KEY);
        var next = !!done;
        if (!!map[code] === next) return;
        if (next) map[code] = 1;
        else delete map[code];
        try { global.localStorage.setItem(SETTLED_KEY, JSON.stringify(map)); } catch (e) {}
    }

    /* 剩余付款额为 0，或门店端已把这笔结清：付款阶段为已完成。 */
    function phaseOf(item, remain) {
        if (!item) return '—';
        if (item.status === '已完成') return '已完成';
        if (item.status === '平台履约中' || item.status === '门店付款中' || item.status === '还款中') {
            if (remain != null && amountOf(remain) <= 0) return '已完成';
            if ((remain == null || amountOf(remain) <= 0) && isSettled(item.code)) return '已完成';
            return '付款中';
        }
        return phaseLabel(item.status);
    }

    /* 已付款加上门店手动支付。结清后剩余付款额为 0，已付款金额等于总金额。 */
    function performanceFact(item, fact) {
        var base = fact || {};
        var total = amountOf(item && item.amount);
        var actual = amountOf(base.actual);
        var gap = Math.max(0, Math.round((total - actual) * 100) / 100);
        if (item && isSettled(item.code) && gap > 0) markSettled(item.code, false);
        var settled = !!(item && (item.status === '已完成' || gap <= 0));
        if (settled) {
            return {
                due: base.due || '0.00',
                actual: money(total),
                gap: '0.00',
                progress: '—',
                baseline: '—',
                grade: '—',
                phase: '已完成'
            };
        }
        return {
            due: base.due || '0.00',
            actual: money(actual),
            gap: money(gap),
            progress: base.progress || '—',
            baseline: base.baseline || '—',
            grade: base.grade || '—',
            phase: phaseOf(item, gap)
        };
    }

    /* 付款单在自动划款进入发货中时就有。按日自动扣款仍从门店付款中开始。 */
    function hasPayOrder(status) {
        return status === '平台履约中' || status === '门店付款中' || status === '还款中' || status === '已完成';
    }

    function inDailyPay(status) {
        return status === '门店付款中' || status === '还款中' || status === '已完成';
    }

    function inPerformance(status) {
        return hasPayOrder(status);
    }

    function money(value) {
        var num = Number(value);
        if (!isFinite(num)) return '—';
        return num.toFixed(2);
    }

    /* 没改过比例时整单用当前配置。改过之后，生效日之前的子单用旧配置，生效日起用新配置。 */
    function versionForDate(item, date) {
        var versions = item && item.settleRatioVersions;
        if (!Array.isArray(versions) || !versions.length) return null;
        var chosen = versions[0];
        versions.forEach(function (version) {
            if (!version) return;
            var from = version.effectiveFrom || '';
            if (!from || String(date || '') >= from) chosen = version;
        });
        return chosen;
    }

    function asAmountTiers(ratios, tiers) {
        var api = global.RbtSettleRatio;
        if (api && typeof api.asTiers === 'function') return api.asTiers(ratios, tiers) || [];
        return (tiers && tiers.length) ? tiers : [];
    }

    function tiersForDate(item, date) {
        var version = versionForDate(item, date);
        if (version) return asAmountTiers(version.ratios, version.tiers);
        return asAmountTiers(item && item.settleRatios, item && item.settleRatioTiers);
    }

    /* 金额阶梯按当日计算前的累计已还取档。区间右端与下一档左端重合时，归入下一档。最后一档没有上限。 */
    function pickTier(item, date, repaid) {
        var tiers = tiersForDate(item, date);
        if (!tiers.length) return null;
        var amountCents = Math.round(amountOf(repaid) * 100);
        var picked = null;
        tiers.forEach(function (tier, index) {
            if (!tier) return;
            var next = tiers[index + 1];
            var max = tier.max == null || tier.max === '' ? null : Number(tier.max);
            if (amountCents >= Number(tier.min) && (max == null || amountCents <= max) && !(next && amountCents === Number(next.min))) {
                picked = tier;
            }
        });
        return picked;
    }

    function dailyMinimumOf(tier) {
        var minimum = Number(tier && tier.dailyMinimum);
        return isFinite(minimum) && minimum > 0 ? Math.round(minimum * 100) / 100 : 0;
    }

    function tierLabel(tier) {
        if (!tier) return '';
        var maxText = tier.max == null || tier.max === '' ? '∞' : (Number(tier.max) / 100).toFixed(2);
        var range = (Number(tier.min) / 100).toFixed(2) + '–' + maxText + ' 元';
        var minimum = dailyMinimumOf(tier);
        return minimum > 0 ? (range + ' · 每日最低还款 ' + money(minimum) + ' 元') : range;
    }

    function ratioModeOf(item, date, repaid) {
        return pickTier(item, date, repaid) ? '金额阶梯' : '';
    }

    function ratioMeta(item, date, repaid) {
        var tier = pickTier(item, date, repaid);
        var minimum = dailyMinimumOf(tier);
        return {
            ratioMode: tier ? '金额阶梯' : '',
            tierLabel: tier ? tierLabel(tier) : '',
            dailyMinimum: minimum > 0 ? money(minimum) : '',
            settleRatioTiers: tiersForDate(item, date)
        };
    }

    function ratiosForDate(item, date, repaid) {
        var tier = pickTier(item, date, repaid);
        if (tier && tier.ratios && tier.ratios.length) return tier.ratios;
        var version = versionForDate(item, date);
        if (version) return (version.ratios && version.ratios.length) ? version.ratios : (item && item.settleRatios);
        return item && item.settleRatios;
    }

    function channelRatio(item, channel, date, repaid) {
        var list = (date ? ratiosForDate(item, date, repaid) : (item && item.settleRatios)) || [];
        var fallback = 0;
        var i;
        for (i = 0; i < list.length; i++) {
            var value = Number(String(list[i].fallback || '').replace('%', ''));
            if (!isFinite(value) || value <= 0) continue;
            if (!fallback) fallback = value;
            if (list[i].channel === channel) return value;
        }
        return fallback || 10;
    }

    function posChannelOf(item, date, repaid) {
        var list = (date ? ratiosForDate(item, date, repaid) : (item && item.settleRatios)) || [];
        var found = null;
        list.forEach(function (row) {
            if (row && row.channel === 'POS') found = row;
        });
        return found;
    }

    function posSubsOf(item, date, repaid) {
        var channel = posChannelOf(item, date, repaid);
        return ((channel && channel.subs) || []).filter(function (sub) {
            var ratio = Number(String(sub && sub.ratio || '').replace('%', ''));
            return sub && sub.name && isFinite(ratio) && ratio > 0;
        });
    }

    function ratioNumber(value) {
        var num = Number(String(value == null ? '' : value).replace('%', ''));
        return isFinite(num) && num > 0 ? num : 0;
    }

    function posRatioText(defaultRatio, subs) {
        var text = Number(defaultRatio).toFixed(2) + '%';
        if (!subs || !subs.length) return text;
        return text + '（' + subs.map(function (sub) {
            return sub.name + ' ' + ratioNumber(sub.ratio).toFixed(2) + '%';
        }).join('、') + '）';
    }

    /* 演示把当日 POS 所得按堂食 50%、外卖 30%、团购 20% 拆开。真实营业按各二级渠道实际到账。 */
    var POS_SUB_ORDER = ['堂食', '外卖', '团购'];

    function splitPosIncome(commission) {
        var total = cents(commission);
        var dine = Math.round(total * 50 / 100);
        var takeout = Math.round(total * 30 / 100);
        return { '堂食': dine, '外卖': takeout, '团购': total - dine - takeout };
    }

    /* 已配置比例的堂食、外卖、团购按各自比例计算，并从 POS 所得里拆出。没单独配置的金额用 POS 默认比例。 */
    function posSettle(item, date, turnover, repaid) {
        var commission = postedBase('POS', turnover);
        var defaultRatio = channelRatio(item, 'POS', date, repaid);
        var subs = posSubsOf(item, date, repaid);
        if (!subs.length) {
            return {
                commission: money(commission),
                ratioText: defaultRatio.toFixed(2) + '%',
                due: money(Math.round(commission * defaultRatio) / 100),
                lines: null
            };
        }
        var configured = {};
        subs.forEach(function (sub) {
            configured[sub.name] = ratioNumber(sub.ratio);
        });
        var shares = splitPosIncome(commission);
        var lines = [];
        var restCents = 0;
        var dueCents = 0;
        POS_SUB_ORDER.forEach(function (name) {
            var incomeCents = shares[name] || 0;
            if (configured[name] > 0) {
                var due = Math.round(incomeCents * configured[name] / 100);
                dueCents += due;
                lines.push({
                    name: 'POS · ' + name,
                    income: (incomeCents / 100).toFixed(2),
                    ratio: configured[name].toFixed(2) + '%',
                    due: (due / 100).toFixed(2)
                });
                return;
            }
            restCents += incomeCents;
        });
        if (restCents > 0) {
            var restDue = Math.round(restCents * defaultRatio / 100);
            dueCents += restDue;
            lines.push({
                name: 'POS',
                income: (restCents / 100).toFixed(2),
                ratio: defaultRatio.toFixed(2) + '%',
                due: (restDue / 100).toFixed(2)
            });
        }
        return {
            commission: money(commission),
            ratioText: posRatioText(defaultRatio, subs),
            due: (dueCents / 100).toFixed(2),
            lines: lines
        };
    }

    /* 同一门店两张需求单用单号错开流水，避免两行数字完全一样。 */
    function scaleOf(code) {
        var text = String(code || '');
        var n = 0;
        var i;
        for (i = 0; i < text.length; i++) n += text.charCodeAt(i);
        return 0.82 + (n % 6) * 0.06;
    }

    /* 商城、直播：已入账佣金。POS：经营流水扣除平台服务费。再各自乘渠道结算比例。 */
    function postedBase(channel, turnover) {
        var amount = Number(turnover) || 0;
        if (channel === 'POS') {
            var fee = Math.round(amount * POS_PLATFORM_FEE_RATE * 100) / 100;
            return Math.round((amount - fee) * 100) / 100;
        }
        return Math.round(amount * COMMISSION_RATE * 100) / 100;
    }

    function payableFact(fact) {
        return fact && !fact.missing;
    }

    /* 结款时间取成功凭据上的真实时间。演示按入账日次日生成，时分秒随这笔变化，不固定 08:00。 */
    function settledAt(date, seed) {
        var parts = String(date || '').split('-');
        if (parts.length < 3) return '';
        var day = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (isNaN(day.getTime())) return '';
        day.setDate(day.getDate() + 1);
        var text = String(seed || date);
        var x = 2166136261;
        var i;
        for (i = 0; i < text.length; i++) {
            x ^= text.charCodeAt(i);
            x = Math.imul(x, 16777619);
        }
        x = x >>> 0;
        var hour = 9 + (x % 10);
        var minute = (x >>> 8) % 60;
        var second = (x >>> 16) % 60;
        function pad(n) { return n < 10 ? '0' + n : String(n); }
        return day.getFullYear() + '-' + pad(day.getMonth() + 1) + '-' + pad(day.getDate()) +
            ' ' + pad(hour) + ':' + pad(minute) + ':' + pad(second);
    }

    /* 最近一个入账日已日切冻结，次日批次还没到账，不能记成已付款，也不能当成 0 元未付款。 */
    function arrivedManualRows(item) {
        return manualLedgerRows(item).map(function (row) {
            row.fundStatus = 'arrived';
            return row;
        });
    }

    /* 发货中已有付款单，只挂手动付款。按日自动扣款从门店付款中才开始。 */
    function daysOf(item) {
        if (!item || !hasPayOrder(item.status) || item.repayMethod !== '比例付') return [];
        /* 担保演示单不走获准营业事实，日账与付款详情每日付款同一套。 */
        if (item.guaranteeOverlay) {
            var gua = global.RbtGuaranteePay;
            return gua && typeof gua.payDaysOf === 'function' ? gua.payDaysOf(item) : [];
        }
        if (!inDailyPay(item.status)) return arrivedManualRows(item);
        var scale = scaleOf(item.code);
        var facts = FACTS;
        if (item.code === 'XQ00024') {
            var start = String(item.paidAt || item.createdAt || '').slice(0, 10);
            var end = item.status === '已完成' ? String(item.updatedAt || '').slice(0, 10) : '';
            facts = SPAN_DEMO_FACTS.concat(FACTS).filter(function (fact) {
                return (!start || fact.date >= start) && (!end || fact.date <= end);
            });
        }
        /* 已完成的原型单只保留结清日之前的营业日，避免把后续付款中的流水算进来。 */
        if (item.code === 'XQ00027') {
            var doneOn = String(item.updatedAt || '').slice(0, 10);
            facts = FACTS.filter(function (fact) {
                return fact && (!doneOn || fact.date <= doneOn);
            });
        }
        facts = facts.filter(payableFact);
        var latest = '';
        facts.forEach(function (fact) {
            if (fact.date > latest) latest = fact.date;
        });
        var auto = facts.map(function (fact) {
            var turnover = Math.round(fact.turnover * scale * 100) / 100;
            var posPack = fact.channel === 'POS' ? posSettle(item, fact.date, turnover, 0) : null;
            var commission = posPack ? Number(posPack.commission) : postedBase(fact.channel, turnover);
            var ratio = channelRatio(item, fact.channel, fact.date, 0);
            var due = posPack ? Number(posPack.due) : Math.round(commission * ratio) / 100;
            /* 需求已完成时，结清日前的批次都已到账，不再留一个在途日。 */
            var inflight = item.status !== '已完成' && fact.date === latest;
            return {
                id: item.code + ':' + fact.date + ':' + fact.channel,
                date: fact.date,
                postDate: fact.postDate || fact.date,
                storeCode: item.storeCode || '',
                storeName: item.storeName || '',
                demandCode: item.code,
                channel: fact.channel,
                turnover: money(turnover),
                commission: posPack ? posPack.commission : money(commission),
                ratio: posPack ? posPack.ratioText : (ratio.toFixed(2) + '%'),
                due: money(due),
                actual: inflight ? '' : money(due),
                time: inflight ? '' : settledAt(fact.date, item.code + ':' + fact.date),
                fundStatus: inflight ? 'inflight' : 'arrived',
                payMethod: AUTO_PAY_METHOD,
                source: '获准营业事实',
                posLines: posPack && posPack.lines ? posPack.lines : null
            };
        });
        return applyDailyMinimum(item, applyFreezeWithdraw(item, auto)).concat(arrivedManualRows(item));
    }

    function dayGroupKey(row) {
        if (!row) return '';
        if (row.kind === 'refreeze') return 'refreeze:' + row.date;
        if (row.fundStatus === 'failed') return 'failed:' + row.date;
        return 'day:' + row.date;
    }

    function setGroupDue(list, targetCents) {
        var current = 0;
        (list || []).forEach(function (row) {
            current += cents(row && row.due);
        });
        var extra = targetCents - current;
        var i;
        if (!list || !list.length || extra === 0) return;
        if (extra > 0) {
            var last = list[list.length - 1];
            last.due = money((cents(last.due) + extra) / 100);
            return;
        }
        for (i = list.length - 1; i >= 0 && extra < 0; i--) {
            var row = list[i];
            var have = cents(row.due);
            var cut = Math.min(have, -extra);
            row.due = money((have - cut) / 100);
            extra += cut;
        }
    }

    function hasAmountTiers(item) {
        if (tiersForDate(item).length) return true;
        var versions = item && item.settleRatioVersions;
        return Array.isArray(versions) && versions.some(function (version) {
            return version && asAmountTiers(version.ratios, version.tiers).length;
        });
    }

    function stampTier(row, tier) {
        if (!row) return;
        var minimum = dailyMinimumOf(tier);
        row.ratioMode = tier ? '金额阶梯' : '';
        row.tierLabel = tier ? tierLabel(tier) : '';
        row.dailyMinimum = minimum > 0 ? money(minimum) : '';
    }

    /* 按当日累计已还重算该档渠道比例应付。在途和结款失败不改实付。 */
    function recomputeRowDue(item, row, repaid) {
        if (!row) return;
        var turnover = amountOf(row.turnover);
        if (row.channel === 'POS') {
            var posPack = posSettle(item, row.date, turnover, repaid);
            row.commission = posPack.commission;
            row.ratio = posPack.ratioText;
            row.due = posPack.due;
            row.posLines = posPack.lines;
        } else {
            var commission = postedBase(row.channel, turnover);
            var ratio = channelRatio(item, row.channel, row.date, repaid);
            row.commission = money(commission);
            row.ratio = ratio.toFixed(2) + '%';
            row.due = money(Math.round(commission * ratio) / 100);
        }
        row.ratioDue = row.due;
    }

    function arrivedCents(list) {
        var arrived = (list || []).every(function (row) {
            return row && row.fundStatus === 'arrived' && row.actual !== '' && row.actual != null;
        });
        if (!arrived) return 0;
        var total = 0;
        (list || []).forEach(function (row) {
            total += cents(row.actual);
        });
        return total;
    }

    /* 金额阶梯按当日计算前的累计已还取档，再用该档渠道比例。
       填写了每日最低还款时，当日应付取较高值，且不超过剩余应付。
       同一天的自动扣款和重新冻结共用当天开始时的累计已还；手动付款计入之后各日。 */
    function applyDailyMinimum(item, rows) {
        (rows || []).forEach(function (row) {
            if (row && row.kind !== 'manual') row.ratioDue = row.due;
        });
        if (!hasAmountTiers(item)) return rows;
        var groups = {};
        var order = [];
        (rows || []).forEach(function (row) {
            if (!row || row.kind === 'manual') return;
            var key = dayGroupKey(row);
            if (!groups[key]) {
                groups[key] = [];
                order.push(key);
            }
            groups[key].push(row);
        });
        order.sort(function (a, b) {
            var left = (groups[a][0] && groups[a][0].date) || '';
            var right = (groups[b][0] && groups[b][0].date) || '';
            if (left !== right) return left < right ? -1 : 1;
            return a < b ? -1 : 1;
        });
        var manuals = manualLedgerRows(item).slice().sort(function (a, b) {
            var left = (a && a.date) || '';
            var right = (b && b.date) || '';
            if (left !== right) return left < right ? -1 : 1;
            return 0;
        });
        var manualIndex = 0;
        var repaidCents = 0;
        var remainCents = Math.round(amountOf(item && item.amount) * 100);
        var arrearsCents = 0;
        function takeManuals(date, inclusive) {
            while (manualIndex < manuals.length) {
                var manual = manuals[manualIndex];
                var manualDate = (manual && manual.date) || '';
                if (inclusive ? manualDate > date : manualDate >= date) break;
                var pay = cents(manual && manual.actual);
                repaidCents += pay;
                remainCents = Math.max(0, remainCents - pay);
                arrearsCents = Math.max(0, arrearsCents - pay);
                manualIndex += 1;
            }
        }
        function groupTurnover(list) {
            var total = 0;
            (list || []).forEach(function (row) {
                total += amountOf(row && row.turnover);
            });
            return total;
        }
        function groupPaused(list) {
            return (list || []).some(function (row) {
                return row && (row.fundStatus === 'inflight' || row.fundStatus === 'failed' || row.fundStatus === 'frozen' || row.fundStatus === 'missing' || row.fundStatus === 'pending_freeze');
            });
        }
        var dates = [];
        var byDate = {};
        order.forEach(function (key) {
            var date = (groups[key][0] && groups[key][0].date) || '';
            if (!byDate[date]) {
                byDate[date] = [];
                dates.push(date);
            }
            byDate[date].push(key);
        });
        dates.forEach(function (date) {
            takeManuals(date, false);
            var repaid = repaidCents / 100;
            var tier = pickTier(item, date, repaid);
            var added = 0;
            byDate[date].forEach(function (key) {
                var list = groups[key];
                list.forEach(function (row) {
                    recomputeRowDue(item, row, repaid);
                    stampTier(row, tier);
                });
                var ratioDueCents = 0;
                list.forEach(function (row) {
                    ratioDueCents += cents(row.ratioDue);
                });
                var target = ratioDueCents;
                var minimum = dailyMinimumOf(tier);
                var paused = groupPaused(list);
                if (!paused && groupTurnover(list) <= 0) target = 0;
                else if (minimum > 0) target = Math.max(target, Math.round(minimum * 100));
                var openCents = Math.max(0, remainCents - arrearsCents);
                if (openCents >= 0) target = Math.min(target, openCents);
                setGroupDue(list, target);
                var paid = arrivedCents(list);
                if (!paused) {
                    var takeDue = Math.min(paid, target);
                    var takeArrears = Math.min(Math.max(0, paid - takeDue), arrearsCents);
                    arrearsCents = Math.max(0, arrearsCents - takeArrears + Math.max(0, target - takeDue));
                }
                if (paid > 0) {
                    added += paid;
                    remainCents = Math.max(0, remainCents - paid);
                }
            });
            repaidCents += added;
            takeManuals(date, true);
        });
        return rows;
    }

    /* 演示：11 月 15 日收入按结算比例冻结，当天 11:55 日切，本应在 16 日汇总打给贸易商。
       门店汇付被改成自动提现，冻结款转到银行卡，冻结金额归零，16 日这笔付款子单没有还款金额，记结款失败。
       再按原付款子单号末位加一生成一张新子单，重新冻结可用余额，并与 16 日新的付款子单一起在 17 日结款。 */
    function applyFreezeWithdraw(item, auto) {
        if (!item || item.code !== 'XQ00027') return auto || [];
        var incomeDate = '2026-11-15';
        var failDate = '2026-11-16';
        var retryDate = '2026-11-17';
        var frozen = [];
        var born = [];
        var rest = [];
        (auto || []).forEach(function (row) {
            if (!row) return;
            if (row.date === incomeDate) frozen.push(row);
            else if (row.date === failDate) born.push(row);
            else rest.push(row);
        });
        if (!frozen.length || !born.length) return auto || [];
        var failed = frozen.map(function (row) {
            return Object.assign({}, row, {
                id: item.code + ':freeze-fail:' + row.channel,
                date: failDate,
                time: failDate + ' 09:10:00',
                actual: '',
                fundStatus: 'failed',
                failReason: 'freeze-withdraw',
                source: '冻结款被提走'
            });
        });
        var retry = frozen.map(function (row) {
            return Object.assign({}, row, {
                id: item.code + ':freeze-retry:' + row.channel,
                date: retryDate,
                time: settledAt(failDate, item.code + ':freeze-retry:' + row.channel),
                actual: row.due,
                fundStatus: 'arrived',
                kind: 'refreeze',
                seqBaseId: item.code + ':day:' + failDate,
                source: '冻结失败后重新冻结'
            });
        });
        var moved = born.map(function (row) {
            return Object.assign({}, row, {
                date: retryDate,
                time: settledAt(failDate, item.code + ':born:' + row.channel)
            });
        });
        return rest.concat(failed, moved, retry);
    }

    function rows(onlyActive) {
        var api = global.RbtDemandData;
        var list = api && typeof api.list === 'function' ? api.list() : [];
        var out = [];
        list.forEach(function (item) {
            if (!item) return;
            if (onlyActive && item.status !== '门店付款中' && item.status !== '还款中') return;
            if (!onlyActive && !inPerformance(item.status)) return;
            daysOf(item).forEach(function (row) { out.push(row); });
        });
        out.sort(function (a, b) {
            if (a.date !== b.date) return a.date < b.date ? 1 : -1;
            if (a.storeName !== b.storeName) return a.storeName < b.storeName ? -1 : 1;
            return a.demandCode < b.demandCode ? -1 : 1;
        });
        return out;
    }

    function sumDue(list) {
        return (list || []).reduce(function (total, row) {
            return total + Number(row.due || 0);
        }, 0);
    }

    function cents(value) {
        var num = Number(value);
        if (!isFinite(num)) return 0;
        return Math.round(num * 100);
    }

    /* 扣率之后，每日付款整笔记给贸易商。平台服务费、服务商服务费不从这一笔里拆。 */
    function allocateShares(item, days) {
        return (days || []).map(function (row) {
            var base = row && row.due != null && row.due !== '' ? row.due : (row && row.actual);
            var actual = Math.max(0, cents(base));
            return {
                id: row && row.id,
                date: row && row.date,
                time: (row && row.time) || '',
                channel: row && row.channel,
                kind: (row && row.kind) || '',
                trader: (actual / 100).toFixed(2),
                lengfeng: '0.00',
                provider: '0.00'
            };
        });
    }

    /* 贸易商收到的钱全部记货款，不拆服务费。已结仍是这笔金额。 */
    function settledParts(item, amount) {
        var total = cents(amount);
        if (!(total > 0)) return { goods: '', fee: '' };
        return { goods: (total / 100).toFixed(2), fee: '' };
    }

    function sumField(rows, field) {
        var total = 0;
        var any = false;
        (rows || []).forEach(function (row) {
            if (!row || row[field] == null || row[field] === '') return;
            any = true;
            total += cents(row[field]);
        });
        return any ? (total / 100).toFixed(2) : '';
    }

    function channelsOf(item) {
        var channels = ((item && item.settleRatios) || []).map(function (row) {
            return row && row.channel;
        }).filter(Boolean);
        if (!channels.length) channels = ['POS', '直播', '商城'];
        return channels;
    }

    function ratioText(item, channel) {
        var found = '';
        ((item && item.settleRatios) || []).some(function (row) {
            if (!row || row.channel !== channel || row.fallback == null || row.fallback === '') return false;
            found = row.fallback;
            return true;
        });
        if (!found) {
            var ratio = channelRatio(item, channel);
            return ratio ? Number(ratio).toFixed(2) + '%' : '';
        }
        var num = Number(String(found).replace('%', ''));
        return isFinite(num) ? num.toFixed(2) + '%' : String(found);
    }

    /* 自动扣款才按渠道拆所得、比例、应付。手动付款没有渠道营业。 */
    function channelFields(item, list, daily) {
        var income = {};
        var due = {};
        var ratio = {};
        channelsOf(item).forEach(function (channel) {
            if (!daily) {
                income[channel] = '';
                due[channel] = '';
                ratio[channel] = '';
                return;
            }
            var incomeCents = 0;
            var dueCents = 0;
            var hit = false;
            (list || []).forEach(function (row) {
                if (!row || row.channel !== channel) return;
                hit = true;
                incomeCents += cents(row.commission);
                dueCents += cents(row.ratioDue != null && row.ratioDue !== '' ? row.ratioDue : row.due);
            });
            income[channel] = hit ? (incomeCents / 100).toFixed(2) : '';
            due[channel] = hit ? (dueCents / 100).toFixed(2) : '';
            var used = '';
            (list || []).forEach(function (row) {
                if (row && row.channel === channel && row.ratio) used = row.ratio;
            });
            ratio[channel] = used || (daily ? ratioText(item, channel) : '');
        });
        var date = '';
        var posLines = [];
        (list || []).forEach(function (row) {
            if (!row) return;
            if (!date && row.date) date = row.date;
            if (row.channel === 'POS' && row.posLines && row.posLines.length) posLines = row.posLines;
        });
        var stamped = null;
        (list || []).some(function (row) {
            if (row && row.tierLabel) {
                stamped = row;
                return true;
            }
            return false;
        });
        var meta = daily
            ? (stamped
                ? {
                    ratioMode: stamped.ratioMode || '金额阶梯',
                    tierLabel: stamped.tierLabel,
                    dailyMinimum: stamped.dailyMinimum || '',
                    settleRatioTiers: tiersForDate(item, date)
                }
                : ratioMeta(item, date, 0))
            : { ratioMode: '', tierLabel: '', dailyMinimum: '', settleRatioTiers: [] };
        var ratioDue = '';
        if (daily) {
            var ratioDueCents = 0;
            var hitDue = false;
            (list || []).forEach(function (row) {
                if (!row) return;
                hitDue = true;
                ratioDueCents += cents(row.ratioDue != null && row.ratioDue !== '' ? row.ratioDue : row.due);
            });
            ratioDue = hitDue ? (ratioDueCents / 100).toFixed(2) : '';
        }
        return {
            incomePos: income.POS || '',
            incomeLive: income['直播'] || '',
            incomeMall: income['商城'] || '',
            ratioPos: ratio.POS || '',
            ratioLive: ratio['直播'] || '',
            ratioMall: ratio['商城'] || '',
            duePos: due.POS || '',
            dueLive: due['直播'] || '',
            dueMall: due['商城'] || '',
            ratioMode: meta.ratioMode,
            tierLabel: meta.tierLabel,
            dailyMinimum: meta.dailyMinimum,
            ratioDue: ratioDue,
            settleRatioTiers: meta.settleRatioTiers,
            posLines: posLines
        };
    }

    /* 同一天的 POS、直播、商城合成一条，次日只按这一条结款，一条通道流水。手动付款、重新冻结各单独成行。 */
    function repaidBefore(rows, date) {
        var total = 0;
        (rows || []).forEach(function (row) {
            if (!row || !row.date || row.date >= date) return;
            if (row.fundStatus === 'failed' || row.fundStatus === 'inflight') return;
            if (row.actual === '' || row.actual == null) return;
            total += cents(row.actual);
        });
        return total / 100;
    }

    function traderDayRows(item) {
        var groups = {};
        var order = [];
        var manuals = [];
        var refreezeGroups = {};
        var refreezeOrder = [];
        var days = daysOf(item);
        days.forEach(function (row) {
            if (!row) return;
            if (row.kind === 'manual') {
                manuals.push(row);
                return;
            }
            if (row.kind === 'refreeze') {
                if (!refreezeGroups[row.date]) {
                    refreezeGroups[row.date] = [];
                    refreezeOrder.push(row.date);
                }
                refreezeGroups[row.date].push(row);
                return;
            }
            if (!groups[row.date]) {
                groups[row.date] = [];
                order.push(row.date);
            }
            groups[row.date].push(row);
        });
        /* 在途也生成一条。付款子单号当时就有，结款、实付和通道流水到账后再写。 */
        var daily = [];
        order.forEach(function (date) {
            var list = groups[date];
            var failedOnly = list.length && list.every(function (row) {
                return row.fundStatus === 'failed';
            });
            if (failedOnly) {
                daily.push(Object.assign({
                    id: item.code + ':day:' + date,
                    date: date,
                    time: (list[0] && list[0].time) || '',
                    storeCode: item.storeCode || '',
                    storeName: item.storeName || '',
                    demandCode: item.code,
                    channel: '自动扣款',
                    kind: '',
                    turnover: sumField(list, 'turnover'),
                    commission: sumField(list, 'commission'),
                    ratio: '',
                    due: sumField(list, 'due'),
                    actual: '',
                    payMethod: AUTO_PAY_METHOD,
                    source: (list[0] && list[0].source) || '冻结款被提走',
                    fundStatus: 'failed',
                    failReason: (list[0] && list[0].failReason) || '',
                    traderName: item.traderName || '',
                    traderPay: '',
                    goodsPay: '',
                    feePay: '',
                    lengfengPay: '',
                    providerName: item.providerName || '',
                    providerPay: ''
                }, channelFields(item, list, true)));
                return;
            }
            var arrived = list.filter(function (row) {
                return row.fundStatus !== 'inflight' && row.actual !== '';
            });
            var pending = !arrived.length;
            var basis = pending ? list : arrived;
            var actual = pending ? '' : sumField(basis, 'actual');
            var parts = pending ? { goods: '', fee: '' } : settledParts(item, actual);
            var ratios = [];
            basis.forEach(function (row) {
                if (row.ratio && ratios.indexOf(row.ratio) < 0) ratios.push(row.ratio);
            });
            daily.push(Object.assign({
                id: item.code + ':day:' + date,
                date: date,
                time: pending ? '' : ((basis[0] && basis[0].time) || settledAt(date, item.code + ':' + date)),
                storeCode: item.storeCode || '',
                storeName: item.storeName || '',
                demandCode: item.code,
                channel: '自动扣款',
                kind: '',
                turnover: sumField(basis, 'turnover'),
                commission: sumField(basis, 'commission'),
                ratio: ratios.length === 1 ? ratios[0] : '',
                due: sumField(basis, 'due'),
                actual: actual,
                payMethod: AUTO_PAY_METHOD,
                source: '获准营业事实',
                fundStatus: pending ? 'inflight' : 'arrived',
                traderName: item.traderName || '',
                traderPay: actual,
                goodsPay: parts.goods,
                feePay: parts.fee,
                lengfengPay: '',
                providerName: item.providerName || '',
                providerPay: ''
            }, channelFields(item, basis, true)));
        });
        refreezeOrder.forEach(function (date) {
            var list = refreezeGroups[date];
            var actual = sumField(list, 'actual');
            var parts = settledParts(item, actual);
            var ratios = [];
            list.forEach(function (row) {
                if (row.ratio && ratios.indexOf(row.ratio) < 0) ratios.push(row.ratio);
            });
            daily.push(Object.assign({
                id: item.code + ':refreeze:' + date,
                date: date,
                time: (list[0] && list[0].time) || '',
                seqBaseId: (list[0] && list[0].seqBaseId) || '',
                storeCode: item.storeCode || '',
                storeName: item.storeName || '',
                demandCode: item.code,
                channel: '自动扣款',
                kind: 'refreeze',
                turnover: sumField(list, 'turnover'),
                commission: sumField(list, 'commission'),
                ratio: ratios.length === 1 ? ratios[0] : '',
                due: sumField(list, 'due'),
                actual: actual,
                payMethod: AUTO_PAY_METHOD,
                source: '冻结失败后重新冻结',
                fundStatus: 'arrived',
                traderName: item.traderName || '',
                traderPay: actual,
                goodsPay: parts.goods,
                feePay: parts.fee,
                lengfengPay: '',
                providerName: item.providerName || '',
                providerPay: ''
            }, channelFields(item, list, true)));
        });
        failedRows(item).forEach(function (row) { manuals.push(row); });
        return daily.concat(manuals.map(function (row) {
            var failed = row.fundStatus === 'failed';
            var amount = failed ? '' : (row.actual || row.due || '');
            var parts = failed ? { goods: '', fee: '' } : settledParts(item, amount);
            return {
                id: row.id,
                date: row.date,
                time: row.time || '',
                storeCode: row.storeCode,
                storeName: row.storeName,
                demandCode: row.demandCode,
                channel: '手动付款',
                kind: 'manual',
                turnover: '',
                commission: '',
                ratio: '',
                due: row.due,
                actual: failed ? '' : row.actual,
                payMethod: row.payMethod || '',
                source: row.source || '手动付款',
                fundStatus: failed ? 'failed' : 'arrived',
                traderName: item.traderName || '',
                traderPay: amount,
                goodsPay: parts.goods,
                feePay: parts.fee,
                lengfengPay: '',
                providerName: item.providerName || '',
                providerPay: ''
            };
        }).map(function (row) {
            return Object.assign(row, channelFields(item, [], false), ratioMeta(item, row.date, repaidBefore(days, row.date)), { ratioDue: '' });
        }));
    }

    function paidRow(row) {
        return row && row.actual != null && String(row.actual).trim() !== '';
    }

    /* 结款失败：提交时平台或汇付出错，或冻结款被提走导致没有还款金额。已结款才有通道流水和实付。 */
    function settleStatus(row) {
        if (row && row.fundStatus === 'failed') return '结款失败';
        return paidRow(row) ? '已结款' : '在途';
    }

    function hashDigits(seed, length) {
        var text = String(seed || '');
        var x = 2166136261;
        var i;
        for (i = 0; i < text.length; i++) {
            x ^= text.charCodeAt(i);
            x = Math.imul(x, 16777619);
        }
        var digits = '';
        x = x >>> 0;
        while (digits.length < length) {
            x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
            digits += String(100000000 + (x % 100000000)).slice(1);
        }
        return digits.slice(0, length);
    }

    /* 付款单号 FK 加 5 位编码，中间不带横杠。付款子单号再接日期和当天序号，同样连成一串数字。 */
    function paySerial(item) {
        var code = String((item && (item.code || item.demandCode)) || '').replace(/\D/g, '');
        if (!code) return '';
        while (code.length < 5) code = '0' + code;
        return code.slice(-5);
    }

    /* 门店收入比例从门店汇付商户号转到贸易商汇付商户号。支付方式仍区分自动扣款、手动付款。 */
    function storeAccountOf(storeCode) {
        var api = global.RbtHuifuAccount;
        return api && typeof api.ofStore === 'function' ? api.ofStore(storeCode) : { accountName: '', accountNo: '' };
    }

    function partyAccountOf(name) {
        var api = global.RbtHuifuAccount;
        return api && typeof api.ofParty === 'function' ? api.ofParty(name) : { accountName: '', accountNo: '' };
    }

    function payAccountText(channel, payMethod, storeCode) {
        var account = storeAccountOf(storeCode);
        return account.accountNo || '';
    }

    function ledgerNo(item) {
        var serial = paySerial(item);
        return serial ? ('FK' + serial) : '';
    }

    /* 同一张付款单、同一天的子单从 1 往下排。 */
    function subIndex(row, rows) {
        var mates = (rows || []).filter(function (item) {
            return item.demandCode === row.demandCode && item.date === row.date;
        }).sort(function (a, b) {
            var left = String(a.id || '');
            var right = String(b.id || '');
            if (left === right) return 0;
            return left < right ? -1 : 1;
        });
        var index = 1;
        mates.forEach(function (item, i) {
            if (item.id === row.id) index = i + 1;
        });
        return index > 9 ? 9 : index;
    }

    function payDoc(row, rows) {
        var serial = paySerial(row);
        var day = String(row.date || '').replace(/\D/g, '');
        var short = day.length >= 8 ? day.slice(2, 8) : day;
        return {
            payNo: serial && short ? ('FK' + serial + short + subIndex(row, rows)) : '',
            channelFlow: paidRow(row) && row.channel !== '线下转账' ? ('003100TOP3B' + hashDigits(row.id + ':flow', 18)) : ''
        };
    }

    /* 在途还没出结款结果，欠款先空着。已结款、结款失败按应付减已结。 */
    function arrearsOf(row) {
        if (!row || row.settleStatus === '在途') return '';
        var gap = cents(row.due) - cents(row.settleAmount || row.actual);
        return ((gap > 0 ? gap : 0) / 100).toFixed(2);
    }

    /* 每日付款只记门店还给贸易商。货款、采购、服务费进结款台账。 */
    function partyRows() {
        var demo = global.RbtDemoTables;
        if (demo && typeof demo.dailyRows === 'function') return demo.dailyRows();
        var rows = detailRows();
        var mapped = rows.map(function (row) {
            var doc = payDoc(row, rows);
            var next = Object.assign({}, row, {
                payeeRole: '贸易商',
                payeeName: row.traderName || '',
                settleAmount: row.traderPay || '',
                goodsPay: row.goodsPay || '',
                feePay: row.feePay || '',
                payNo: doc.payNo,
                channelFlow: doc.channelFlow,
                payWay: row.channel || '',
                payAccount: payAccountText(row.channel, row.payMethod, row.storeCode),
                payeeAccount: partyAccountOf(row.traderName).accountNo || '',
                settleStatus: settleStatus(row)
            });
            next.arrears = arrearsOf(next);
            return next;
        });
        var byId = {};
        mapped.forEach(function (row) {
            if (row && row.id) byId[row.id] = row;
        });
        mapped.forEach(function (row) {
            if (!row || !row.seqBaseId) return;
            var base = byId[row.seqBaseId];
            if (base && base.payNo) row.payNo = bumpPaySeq(base.payNo);
        });
        return mapped;
    }

    /* 重新冻结的子单沿用失败那张的编号，只把最后一位序列加一。 */
    function bumpPaySeq(payNo) {
        var text = String(payNo || '');
        var digit = text.slice(-1);
        if (!/^[0-8]$/.test(digit)) return text;
        return text.slice(0, -1) + String(Number(digit) + 1);
    }

    /* 营业流水按原口径整段拆。一键付款单独按结算系数拆，不把尾差挤进这笔手动付款。 */
    function payeeSplit(item) {
        var days = daysOf(item);
        var auto = [];
        var manual = [];
        days.forEach(function (row) {
            if (row && row.kind === 'manual') manual.push(row);
            else auto.push(row);
        });
        var autoShares = allocateShares(item, auto);
        var manualShares = manual.map(function (row) { return allocateShares(item, [row])[0]; });
        var autoIndex = 0;
        var manualIndex = 0;
        return days.map(function (row) {
            if (row && row.kind === 'manual') return manualShares[manualIndex++];
            return autoShares[autoIndex++];
        });
    }

    /* 付款明细：贸易商按日一条。冷丰货款、采购、服务商服务费不进每日付款。 */
    function detailRows() {
        var api = global.RbtDemandData;
        var list = api && typeof api.list === 'function' ? api.list() : [];
        var out = [];
        list.forEach(function (item) {
            if (!item || !inPerformance(item.status)) return;
            out = out.concat(traderDayRows(item));
        });
        out.sort(function (a, b) {
            if (a.date !== b.date) return a.date < b.date ? 1 : -1;
            if (a.storeName !== b.storeName) return a.storeName < b.storeName ? -1 : 1;
            if (a.demandCode !== b.demandCode) return a.demandCode < b.demandCode ? -1 : 1;
            return a.channel < b.channel ? -1 : 1;
        });
        return out;
    }

    /* 门店经营用营业额，含 POS。不生成应付。 */
    function opsFacts(item) {
        if (!item || (item.status !== '门店付款中' && item.status !== '还款中' && item.status !== '已完成')) return [];
        var scale = scaleOf(item.code);
        var doneOn = item.status === '已完成' ? String(item.updatedAt || '').slice(0, 10) : '';
        return FACTS.filter(function (fact) {
            return fact && fact.date && fact.channel && !fact.missing && (!doneOn || fact.date <= doneOn);
        }).map(function (fact) {
            return {
                date: fact.date,
                channel: fact.channel,
                turnover: Math.round(fact.turnover * scale * 100) / 100
            };
        });
    }

    /* 已发生的营收事实，供门店流水演示。 */
    function revenueFacts() {
        return FACTS.map(function (fact) {
            return { date: fact.date, channel: fact.channel, turnover: fact.turnover };
        });
    }

    global.RbtDailyFulfill = {
        autoPayMethod: AUTO_PAY_METHOD,
        revenueFacts: revenueFacts,
        opsFacts: opsFacts,
        commissionRate: COMMISSION_RATE,
        posPlatformFeeRate: POS_PLATFORM_FEE_RATE,
        postedBase: postedBase,
        manualCents: manualCents,
        manualRows: manualLedgerRows,
        failedRows: failedRows,
        appendManual: appendManual,
        phaseLabel: phaseLabel,
        phaseOf: phaseOf,
        isSettled: isSettled,
        markSettled: markSettled,
        performanceFact: performanceFact,
        inPerformance: inPerformance,
        money: money,
        settledAt: settledAt,
        daysOf: daysOf,
        rows: rows,
        detailRows: detailRows,
        partyRows: partyRows,
        ledgerNo: ledgerNo,
        payAccountText: payAccountText,
        settledParts: settledParts,
        sumDue: sumDue,
        payeeSplit: payeeSplit
    };
})(window);
