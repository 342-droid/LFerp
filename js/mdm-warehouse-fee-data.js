(function () {
    'use strict';

    const storeKey = 'lferp-workbench-warehouse-fee-v4';

    const warehouses = {
        hz: {
            name: '杭州仓',
            rule: '652 · 城配',
            scope: '餐饮事业线',
            fees: [
                '入库费', '冻货板费', '干货板费', '包材板费', '南京转仓加班费', '上海转仓加班费',
                '市区分拣费', '市区配送费', '外围分拣费', '泡沫箱', '外围垫付运费', '加班费', '转运费'
            ]
        },
        wh: {
            name: '武汉仓',
            rule: '639 · 全国件',
            scope: '积分商品',
            fees: [
                '韵达快递费', '入库操作费', '出库操作费', '订单处理／分拣费',
                '打包基础费', '单品多件附加费', '多品附加费', '拦截费', '加班费', '转运费'
            ]
        }
    };

    /** 预估明细：amount 为分；null 表示计费依据不足 */
    function estimate(id, wh, date, fee, qty, unit, rateCents, amount, basis, missing, ruleVer) {
        return {
            id, wh, date, fee, qty, unit,
            rate: rateCents, amount, basis, missing: missing || '',
            ruleVer: ruleVer || (wh === 'hz' ? '杭州城配 652 / 2026-Q4' : '武汉全国件 639 / 2026-Q4')
        };
    }

    const estimates = [
        // 场景 1：杭州 11-28 入库费预估 100 元
        estimate('hz-1128-in', 'hz', '2026-11-28', '入库费', 100, '箱', 100, 10000, '100 个核实计费箱 × ¥1／箱', ''),
        // 场景 4：缺计费配送点数
        estimate('hz-1128-del', 'hz', '2026-11-28', '市区配送费', null, '点', null, null, '', '缺计费配送点数'),
        estimate('hz-1130-sort', 'hz', '2026-11-30', '市区分拣费', 24, '单', 2000, 48000, '24 张计费作业单 × ¥20／单', ''),
        estimate('hz-1130-in', 'hz', '2026-11-30', '入库费', 86, '箱', 100, 8600, '86 个核实计费箱 × ¥1／箱', ''),
        estimate('hz-1129-board', 'hz', '2026-11-29', '冻货板费', null, '板天', null, null, '', '缺实际占板记录与板天'),
        estimate('hz-1129-sort', 'hz', '2026-11-29', '市区分拣费', 17, '单', 2000, 34000, '17 张计费作业单 × ¥20／单', ''),
        // 武汉 11 月预估，供月账单对账
        estimate('wh-1130-yd', 'wh', '2026-11-30', '韵达快递费', 96, '单', 155, 14880, '96 笔湖北单 SKU，毛重 0.40kg、15×12×10cm，≤0.5kg 档 × ¥1.55', ''),
        estimate('wh-1130-pack', 'wh', '2026-11-30', '打包基础费', 96, '单', 40, 3840, '96 笔可识别打包订单 × ¥0.40／单', ''),
        estimate('wh-1130-block', 'wh', '2026-11-30', '拦截费', null, '单', null, null, '', '缺仓方拦截记录'),
        estimate('wh-1129-yd', 'wh', '2026-11-29', '韵达快递费', 70, '单', 155, 10850, '70 笔湖北单 SKU，毛重 0.40kg、15×12×10cm，≤0.5kg 档 × ¥1.55', ''),
        estimate('wh-1129-out', 'wh', '2026-11-29', '出库操作费', null, '单', null, null, '', '缺计费档与实际出库量'),
        estimate('wh-1128-pack', 'wh', '2026-11-28', '打包基础费', 46, '单', 40, 1840, '46 笔可识别打包订单 × ¥0.40／单', ''),
        estimate('hz-1031-sort', 'hz', '2026-10-31', '市区分拣费', 22, '单', 2000, 44000, '22 张计费作业单 × ¥20／单', '')
    ];

    // 补齐历史账期中的系统预估。人工核对与月账单仍读取浏览器里的原记录。
    const priorEstimateDays = [
        '2026-09-08', '2026-09-17', '2026-09-23', '2026-09-29',
        '2026-10-05', '2026-10-11', '2026-10-17', '2026-10-23', '2026-10-27', '2026-10-29',
        '2026-12-01', '2026-12-02'
    ];
    priorEstimateDays.forEach((date, index) => {
        const boxes = 39 + index * 4;
        const parcels = 36 + index * 5;
        const suffix = date.slice(5);
        estimates.push(estimate('hz-demo-' + suffix + '-in', 'hz', date, '入库费',
            boxes, '箱', 100, boxes * 100, boxes + ' 个计费箱 × ¥1／箱', ''));
        estimates.push(estimate('wh-demo-' + suffix + '-pack', 'wh', date, '打包基础费',
            parcels, '单', 40, parcels * 40, parcels + ' 笔可识别打包订单 × ¥0.40／单', ''));
        if (index % 3 === 1) {
            estimates.push(estimate('hz-demo-' + suffix + '-points', 'hz', date, '市区配送费',
                null, '点', null, null, '', '缺计费配送点数'));
        }
    });

    function demoState() {
        return {
            entries: [
                // 场景 1：预估 100 → 实际 112，差额 12；另独立新增 20
                {
                    id: 'e-hz-1128-1', estimateId: 'hz-1128-in', wh: 'hz', date: '2026-11-28',
                    fee: '入库费', decision: 'correct', amount: 11200, note: '仓方日结算多出 12 元，按实收核对',
                    reason: '仓方计费箱数与系统核实差 12 箱对应金额',
                    file: '杭州仓-1128入库结算单.pdf', by: '大海', at: '2026-11-29 09:18'
                },
                {
                    id: 'e-hz-1128-2', estimateId: '', wh: 'hz', date: '2026-11-28',
                    fee: '外围垫付运费', amount: 2000, note: '外围配送垫付，仓方当日凭证',
                    reason: '', file: '杭州仓-1128垫付运费.jpg', by: '大海', at: '2026-11-29 09:26'
                },
                {
                    id: 'e-hz-1130-1', estimateId: 'hz-1130-sort', wh: 'hz', date: '2026-11-30',
                    fee: '市区分拣费', decision: 'accept', amount: 48000, note: '与预估一致', reason: '',
                    file: '', by: '大海', at: '2026-12-01 10:05'
                }
                // 场景 4：11-28「市区配送费」预估缺计费点数，故意不预置实际，留给「录入实际」走通
            ],
            bills: {
                // 杭州 10 月已确认，作对照
                '2026-10:hz': {
                    base: 52000,
                    confirmedAt: '2026-11-02 16:20',
                    confirmedBy: '大海',
                    source: '仓方月结算单',
                    ref: 'HZ-202610',
                    note: '按仓方结算单确认',
                    file: '杭州仓-202610月账单.pdf',
                    adjustments: []
                }
                // 武汉 2026-11 故意不预置，留给场景 2/3 走通确认与调整
            },
            // 温州仓月度报销：ERP 登记；企微只通知待办
            wz: [
                {
                    period: '2026-12', amount: null, ref: '', status: '待提交',
                    by: '', at: '', notifyTo: '财务-陈敏', notifiedAt: '2026-12-02 09:10',
                    note: '企微已通知待办，需在本页登记并上传凭据',
                    shot: '', source: ''
                },
                {
                    period: '2026-11', amount: 1568000, ref: 'BX-WZ-202611', status: '已提交',
                    by: '财务-陈敏', at: '2026-12-01 14:20', notifyTo: '财务-陈敏', notifiedAt: '2026-12-01 09:00',
                    note: '康美／集团内部月度报销合计',
                    shot: '温州仓-202611-企微报销截图.png',
                    source: '温州仓-202611-费用明细.xlsx'
                },
                {
                    period: '2026-10', amount: 1420000, ref: 'BX-WZ-202610', status: '已报销',
                    by: '财务-陈敏', at: '2026-11-03 10:05', notifyTo: '财务-陈敏', notifiedAt: '2026-11-01 09:00',
                    note: '已完成打款',
                    shot: '温州仓-202610-企微报销截图.png',
                    source: '温州仓-202610-费用明细.xlsx'
                }
            ]
        };
    }

    function readState() {
        try {
            const saved = JSON.parse(localStorage.getItem(storeKey));
            if (saved && Array.isArray(saved.entries) && saved.bills && Array.isArray(saved.wz)) return saved;
        } catch (e) { /* 预览环境可能限制存储 */ }
        return demoState();
    }

    const monthKey = (month, wh) => month + ':' + wh;
    const sumCents = (rows) => {
        const known = rows.filter((row) => row.amount != null);
        return known.length ? known.reduce((total, row) => total + row.amount, 0) : null;
    };
    const diff = (actual, forecast) => actual == null || forecast == null ? null : actual - forecast;
    const forMonth = (rows, month, wh) => rows.filter((row) => row.wh === wh && row.date.slice(0, 7) === month);
    const isConfirmed = (bill) => Boolean(bill && bill.source !== '核对后合计');

    function isDecision(entry) {
        return entry.decision === 'accept' || entry.decision === 'correct';
    }

    function decisionLabel(entry) {
        if (!entry) return '待核对';
        if (!entry.estimateId) return '额外费用';
        if (entry.decision === 'accept') return '已同意';
        if (entry.decision === 'correct') return '已纠正';
        return '旧版登记';
    }

    function summarize(forecasts, rawEntries, includeLegacy = false) {
        const groups = forecasts.map((forecast) => {
            const linked = rawEntries.filter((entry) => entry.estimateId === forecast.id &&
                entry.wh === forecast.wh && entry.date === forecast.date && entry.fee === forecast.fee);
            const current = linked.find(isDecision);
            const history = linked.filter((entry) => !isDecision(entry));
            const entries = current ? [current] : includeLegacy ? history : [];
            return {
                forecast, current, history, entries,
                amount: sumCents(entries),
                gap: diff(sumCents(entries), forecast.amount)
            };
        });
        const separate = rawEntries.filter((entry) => !entry.estimateId);
        const entries = [...groups.flatMap((group) => group.entries), ...separate];
        return {
            forecasts, entries, groups, separate,
            forecast: sumCents(forecasts),
            actual: sumCents(entries),
            separateActual: sumCents(separate),
            gap: sumCents(groups.map((group) => ({ amount: group.gap }))),
            missingBasis: forecasts.filter((forecast) => forecast.amount == null).length,
            pending: groups.filter((group) => !group.entries.length).length
        };
    }

    function monthData(state, month, wh) {
        const saved = state.bills[monthKey(month, wh)];
        const bill = isConfirmed(saved) ? saved : null;
        const rawEntries = forMonth(state.entries, month, wh);
        const includeLegacy = bill?.source === '日登记实际汇总';
        const data = summarize(forMonth(estimates, month, wh), rawEntries, includeLegacy);
        const adjustments = saved?.adjustments || [];
        const comparison = bill && ['日登记实际汇总', '日核对金额汇总'].includes(bill.source)
            ? data.gap
            : bill?.compareForecast == null ? null : diff(bill.base, bill.compareForecast);
        return {
            ...data, wh, month, bill, adjustments, rawEntries, includeLegacy,
            legacy: saved && !bill ? saved : bill?.legacy || null,
            status: bill ? '已确认' : saved ? '待重新核对' : '待确认',
            dailyActual: data.actual,
            actual: bill ? bill.base + (sumCents(adjustments) ?? 0) : null,
            gap: comparison
        };
    }

    function dailyReview(monthly, day) {
        const groups = monthly.groups.filter((group) => group.forecast.date === day);
        const pending = groups.filter((group) => !group.entries.length).length;
        if (pending) {
            return monthly.bill
                ? { label: '已按月账单确认', kind: 'recorded', pending }
                : { label: pending + ' 笔待核对', kind: 'pending', pending };
        }
        if (groups.length) return { label: '已完成核对', kind: 'complete', pending };
        const hasExtra = monthly.separate.some((entry) => entry.date === day);
        return { label: hasExtra ? '额外费用已登记' : '仅账单调整', kind: 'recorded', pending };
    }

    function dailyData(state, month, wh, { date = '', fee = '' } = {}) {
        const monthly = monthData(state, month, wh);
        const match = (row) => (!date || row.date === date) && (!fee || row.fee === fee);
        const forecasts = monthly.forecasts.filter(match);
        const entries = monthly.rawEntries.filter(match);
        const adjustments = monthly.adjustments.filter((row) => row.date && match(row));
        const dates = new Set([...forecasts, ...entries, ...adjustments].map((row) => row.date));
        return [...dates].sort((a, b) => b.localeCompare(a)).map((day) => {
            const onDay = (row) => row.date === day;
            const dayAdjustments = adjustments.filter(onDay);
            return {
                ...summarize(forecasts.filter(onDay), entries.filter(onDay), monthly.includeLegacy),
                wh, date: day, closed: Boolean(monthly.bill), review: dailyReview(monthly, day),
                adjustments: dayAdjustments,
                adjustmentTotal: sumCents(dayAdjustments)
            };
        });
    }

    window.warehouseFeeData = { storeKey, warehouses, estimates, demoState, readState,
        monthKey, sumCents, isConfirmed, isDecision, decisionLabel, summarize, monthData, dailyData };
})();
