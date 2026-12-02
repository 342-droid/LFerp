(function () {
    'use strict';

    const root = document.getElementById('warehouse-fee');
    if (!root) return;

    const moneyFmt = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
    const bizDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' });
    const bizTime = new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false
    });

    const model = window.warehouseFeeData;
    const { storeKey, warehouses, estimates, readState, demoState, monthKey, sumCents } = model;

    const els = {
        notice: document.getElementById('wf-notice'),
        summary: document.getElementById('wf-summary'),
        content: document.getElementById('wf-content'),
        filterDaily: document.getElementById('wf-filter-daily'),
        filterMonthly: document.getElementById('wf-filter-monthly'),
        warehouse: document.getElementById('wf-warehouse'),
        dailyPeriod: document.getElementById('wf-daily-period'),
        date: document.getElementById('wf-date'),
        fee: document.getElementById('wf-fee'),
        billWarehouse: document.getElementById('wf-bill-warehouse'),
        period: document.getElementById('wf-period'),
        backdrop: document.getElementById('wf-backdrop'),
        drawer: document.getElementById('wf-drawer'),
        drawerTitle: document.getElementById('wf-drawer-title'),
        drawerBody: document.getElementById('wf-drawer-body')
    };

    let view = 'daily';
    let expandedKey = 'hz|2026-11-28';
    let recentEntryId = '';

    let state = readState();

    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
    const money = (cents) => (cents === null || cents === undefined) ? '—' : moneyFmt.format(cents / 100);
    const deltaText = (cents) => {
        if (cents === null || cents === undefined) return '—';
        if (cents === 0) return money(0);
        return (cents > 0 ? '+' : '') + money(cents);
    };
    const today = () => bizDate.format(new Date());
    const nowText = () => bizTime.format(new Date()).replace(/\//g, '-');
    const uid = (prefix) => prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const option = (value, label, selected) => (
        '<option value="' + esc(value) + '"' + (value === selected ? ' selected' : '') + '>' + esc(label) + '</option>'
    );
    const status = (label, kind) => '<span class="wf-status wf-status--' + kind + '">' + esc(label) + '</span>';
    const fileTag = (name) => name
        ? '<span class="wf-file" title="' + esc(name) + '">📎 ' + esc(name) + '</span>'
        : '—';

    function allFees() {
        return Array.from(new Set(Object.values(warehouses).flatMap((w) => w.fees)));
    }

    function fillFeeSelect() {
        const wh = els.warehouse.value;
        const fees = wh ? warehouses[wh].fees : allFees();
        const current = els.fee.value;
        els.fee.innerHTML = option('', '全部费目') + fees.map((f) => option(f, f, current)).join('');
        if (current && !fees.includes(current)) els.fee.value = '';
    }

    function persist(next) {
        try {
            localStorage.setItem(storeKey, JSON.stringify(next));
            state = next;
            return true;
        } catch (e) {
            return false;
        }
    }

    function showNotice(text) {
        els.notice.textContent = text;
        els.notice.hidden = !text;
    }

    function selectedWarehouses(selectEl) {
        return selectEl.value ? [selectEl.value] : Object.keys(warehouses);
    }

    function dayGroups() {
        const date = els.date.value;
        const month = date ? date.slice(0, 7) : els.dailyPeriod.value || today().slice(0, 7);
        return selectedWarehouses(els.warehouse)
            .flatMap((wh) => model.dailyData(state, month, wh, { date, fee: els.fee.value }))
            .sort((a, b) => b.date.localeCompare(a.date) || a.wh.localeCompare(b.wh));
    }

    function monthData(month, wh) {
        return model.monthData(state, month, wh);
    }

    function renderTiles(list, monthly) {
        const add = (key) => {
            const vals = list.map((r) => r[key]).filter((v) => v !== null && v !== undefined);
            return vals.length ? vals.reduce((t, v) => t + v, 0) : null;
        };
        const pendingMonthly = list.filter((r) => {
            if (r.kind === 'wz') {
                const st = (r.wz && r.wz.status) || '待提交';
                return st === '待提交' || st === '待确认';
            }
            return !r.bill;
        }).length;
        // 已确认的账期不计入日常待核对数量
        const pendingBasisOpen = monthly
            ? 0
            : list.reduce((n, r) => {
                const closed = r.closed;
                return closed ? n : n + r.review.pending;
            }, 0);
        const onlyWz = monthly && list.every((row) => row.kind === 'wz');
        const actuals = monthly && !onlyWz ? list.filter((row) => row.kind !== 'wz') : list;
        const actual = sumCents(actuals.map((row) => ({ amount: row.actual })));
        const actualLabel = onlyWz ? '报销金额' : monthly ? '杭州／武汉确认实际' : '日核对金额合计';
        const tiles = [
            ['预估合计', money(add('forecast'))],
            [actualLabel, money(actual)],
            [monthly ? '账单可比差额合计' : '可比差额合计', deltaText(add('gap'))],
            [monthly ? '待确认／待报销' : '待核对预估', monthly
                ? pendingMonthly + ' 张'
                : pendingBasisOpen + ' 笔']
        ];
        els.summary.innerHTML = tiles.map(([label, value], i) => (
            '<article class="wf-tile"><span>' + label + '</span><strong' +
            (i === 3 ? ' class="wf-waiting"' : '') + '>' + value + '</strong></article>'
        )).join('');
    }

    function wzMonthRow(month) {
        const found = (state.wz || []).find((r) => r.period === month);
        const wz = found || {
            period: month,
            amount: null,
            ref: '',
            status: '待提交',
            by: '',
            at: '',
            note: '本账期尚未登记'
        };
        return {
            kind: 'wz',
            wh: 'wz',
            month,
            forecast: null,
            actual: wz.amount,
            gap: null,
            bill: null,
            pending: 0,
            wz
        };
    }

    function monthlyRows(month) {
        const filter = els.billWarehouse.value;
        const keys = filter ? [filter] : ['hz', 'wh', 'wz'];
        return keys.map((wh) => (wh === 'wz' ? wzMonthRow(month) : Object.assign(monthData(month, wh), { kind: 'ops' })));
    }

    function estimateAmountCell(f) {
        if (!f) return '—';
        if (f.amount === null) {
            return '<span class="wf-missing">—<span class="wf-sub">' + esc(f.missing || '计费依据不足') + '</span></span>';
        }
        return money(f.amount);
    }

    function renderDayDetail(group) {
        const rowAttrs = (entry, rowClass) => {
            const saved = entry?.id === recentEntryId;
            return (entry ? ' id="wf-entry-' + esc(entry.id) + '"' : '') +
                ' class="' + rowClass + (saved ? ' wf-recent-entry' : '') + '"' + (saved ? ' tabindex="-1"' : '');
        };
        const savedNote = (entry) => entry?.id === recentEntryId
            ? '<span class="wf-sub wf-saved-label">刚刚保存</span>' : '';
        const byCell = (entry) => entry ? esc(entry.by) + '<span class="wf-sub">' + esc(entry.at) + '</span>' : '—';
        const noteText = (entry) => entry?.reason || entry?.note || '';
        const forecasts = group.groups.map(({ forecast, current, history, entries, amount, gap }) => {
            const id = esc(forecast.id);
            const result = current || entries[0];
            return `<tr${rowAttrs(result, 'wf-estimate-row')} data-estimate-row="${id}">
                <td>${esc(forecast.fee)}<span class="wf-sub">${esc(model.decisionLabel(result))}</span>
                    ${noteText(result) ? '<span class="wf-sub">' + esc(noteText(result)) + '</span>' : ''}${savedNote(result)}
                    ${history.length ? `<details><summary>旧版登记 ${history.length} 笔</summary>
                        ${entries.length && !current ? '<span class="wf-sub">已确认账期的历史记录</span>' : '<span class="wf-sub">历史参考，按当前核对结果取数</span>'}
                        ${history.map((entry) => '<span class="wf-sub">' + money(entry.amount) + ' · ' + esc(entry.at) +
                            (noteText(entry) ? ' · ' + esc(noteText(entry)) : '') + '</span>').join('')}</details>` : ''}
                </td>
                <td class="wf-number">${estimateAmountCell(forecast)}
                    ${forecast.qty == null ? '' : '<span class="wf-sub">' + esc(forecast.qty) + ' ' + esc(forecast.unit) + '</span>'}</td>
                <td class="wf-number">${money(amount)}</td><td>${byCell(result)}</td>
                <td class="wf-breakable">${fileTag(result?.file)}</td><td class="wf-number">${deltaText(gap)}</td>
                <td class="wf-row-actions">
                    <button type="button" class="wf-link" data-action="view-rate" data-estimate-id="${id}">查看费率</button>
                    ${group.closed || current || forecast.amount == null ? '' : `<button type="button" class="wf-link"
                        data-action="fill-actual" data-estimate-id="${id}" data-decision="accept">同意预估</button>`}
                    ${group.closed || current ? '' : `<button type="button" class="wf-link" data-action="fill-actual"
                        data-estimate-id="${id}" data-decision="correct">纠正预估</button>`}
                </td></tr>`;
        }).join('');
        const separate = group.separate.map((entry) => `<tr${rowAttrs(entry, '')}>
            <td>${esc(entry.fee)}<span class="wf-sub">额外费用${noteText(entry) ? ' · ' + esc(noteText(entry)) : ''}</span>${savedNote(entry)}</td>
            <td>—</td><td class="wf-number">${money(entry.amount)}</td><td>${byCell(entry)}</td>
            <td class="wf-breakable">${fileTag(entry.file)}</td><td>—</td>
            <td>${group.closed ? '—' : '<button type="button" class="wf-link" data-action="edit-entry" data-entry-id="' + esc(entry.id) + '">修改</button>'}</td>
        </tr>`).join('');
        return `<div class="wf-detail-box">
            <h3>当日明细 · ${esc(warehouses[group.wh].scope)} · 费率 ${esc(warehouses[group.wh].rule)}</h3>
            <div class="wf-table-wrap"><table class="wf-table"><thead><tr>
                <th>费目</th><th>系统预估</th><th>核对金额</th><th>处理人 / 时间</th><th>凭据</th><th>可比差额</th><th>操作</th>
            </tr></thead><tbody>${forecasts + separate || '<tr><td colspan="7" class="wf-empty">暂无日登记或预估</td></tr>'}</tbody></table></div>
            ${group.adjustments.length ? '<h3>归属该日的账单调整</h3>' + adjustmentTable(group.adjustments) : ''}
            <div class="wf-detail-actions">
                ${group.closed
                    ? '<button type="button" class="btn wf-secondary" data-action="bill" data-wh="' + esc(group.wh) +
                        '" data-date="' + esc(group.date.slice(0, 7)) + '">查看月账单</button>'
                    : '<button type="button" class="btn wf-primary" data-action="new-entry" data-wh="' + esc(group.wh) +
                        '" data-date="' + esc(group.date) + '">新增额外费用</button>'}
            </div></div>`;
    }

    function renderDaily() {
        const list = dayGroups();
        renderTiles(list, false);
        const body = list.map((g) => {
            const key = g.wh + '|' + g.date;
            const open = expandedKey === key;
            return '<tr class="wf-day-row' + (open ? ' is-open' : '') + '" data-action="toggle-day" data-key="' +
                esc(key) + '" data-wh="' + esc(g.wh) + '" data-date="' + esc(g.date) + '">' +
                '<td class="wf-expand-cell">' + (open ? '▾' : '▸') + '</td>' +
                '<td>' + esc(g.date) + '</td>' +
                '<td>' + esc(warehouses[g.wh].name) + '</td>' +
                '<td class="wf-number">' + money(g.forecast) + '</td>' +
                '<td class="wf-number">' + money(g.actual) + '</td>' +
                '<td class="wf-number">' + deltaText(g.gap) + '</td>' +
                '<td class="wf-number">' + money(g.separateActual) + '</td>' +
                '<td class="wf-number">' + deltaText(g.adjustmentTotal) + '</td>' +
                '<td>' + dailyReviewCell(g.review) + '</td>' +
                '<td class="wf-row-actions"><button type="button" class="wf-link" data-action="toggle-day" data-key="' +
                    esc(key) + '">' + (open ? '收起' : '展开明细') + '</button></td>' +
                '</tr>' +
                (open
                    ? '<tr class="wf-detail-row"><td colspan="10">' + renderDayDetail(g) + '</td></tr>'
                    : '');
        }).join('');

        els.content.innerHTML =
            '<header class="wf-panel-heading"><div><h2>每日费用汇总</h2>' +
            '<p>日核对金额按已同意、已纠正和额外费用汇总。可比差额只比较原有费目。</p>' +
            '</div></header>' +
            '<div class="wf-table-wrap"><table class="wf-table"><thead><tr>' +
            '<th></th><th>费用发生日</th><th>仓库</th><th>预估金额</th><th>核对金额</th><th>可比差额</th><th>额外费用</th><th>归属日调整</th>' +
            '<th>核对状态</th><th>操作</th></tr></thead><tbody>' +
            (body || '<tr><td class="wf-empty" colspan="10">当前筛选暂无费用</td></tr>') +
            '</tbody></table></div>';
    }


    function dailyReviewCell(review) {
        const style = { complete: 'confirmed', pending: 'pending', recorded: 'neutral' }[review.kind];
        return status(review.label, style) + (review.kind === 'recorded' && review.pending
            ? '<span class="wf-sub">' + review.pending + ' 笔未逐笔核对</span>' : '');
    }

    function basisSubLabel(pending, closed) {
        if (!pending) return '';
        if (closed) {
            return '<span class="wf-sub">' + pending + ' 笔未逐笔核对（账单已确认）</span>';
        }
        return '<span class="wf-sub">' + pending + ' 笔待核对</span>';
    }

    function renderMonthly() {
        const month = els.period.value || today().slice(0, 7);
        const list = monthlyRows(month);
        renderTiles(list, true);
        const body = list.map((row) => {
            if (row.kind === 'wz') {
                const wz = row.wz;
                const done = wz.status === '已报销' || wz.status === '已提交';
                const stKind = done ? 'confirmed' : 'waiting';
                const actions = done
                    ? '<button type="button" class="wf-link" data-action="view-wz" data-period="' + esc(month) + '">报销详情</button>' +
                      '<button type="button" class="wf-link" data-action="new-wz" data-period="' + esc(month) + '">修改登记</button>'
                    : '<button type="button" class="wf-link" data-action="new-wz" data-period="' + esc(month) + '">登记报销</button>';
                return '<tr>' +
                    '<td>' + esc(month) + '</td>' +
                    '<td>温州仓<span class="wf-sub">康美、集团内部 · 月度报销</span></td>' +
                    '<td class="wf-number">—<span class="wf-sub">不按日预估</span></td>' +
                    '<td class="wf-number">—</td>' +
                    '<td class="wf-number">' + money(wz.amount) + '<span class="wf-sub">月度报销</span></td>' +
                    '<td class="wf-number">—</td>' +
                    '<td>' + status(wz.status || '待提交', stKind) + '</td>' +
                    '<td>' + (wz.by ? esc(wz.by) : '—') +
                        (wz.at ? '<span class="wf-sub">' + esc(wz.at) + '</span>' : '') + '</td>' +
                    '<td class="wf-row-actions">' + actions + '</td>' +
                    '</tr>';
            }

            const st = row.bill
                ? status('已确认', 'confirmed')
                : status(row.status, 'waiting');
            const actions = row.bill
                ? '<button type="button" class="wf-link" data-action="bill" data-wh="' + esc(row.wh) +
                    '" data-date="' + esc(row.month) + '">账单详情</button>' +
                  '<button type="button" class="wf-link" data-action="adjust" data-wh="' + esc(row.wh) +
                    '" data-date="' + esc(row.month) + '">新增调整</button>'
                : '<button type="button" class="wf-link" data-action="bill" data-wh="' + esc(row.wh) +
                    '" data-date="' + esc(row.month) + '">账单详情</button>' +
                  '<button type="button" class="wf-link" data-action="confirm" data-wh="' + esc(row.wh) +
                    '" data-date="' + esc(row.month) + '">核对并确认</button>';
            return '<tr>' +
                '<td>' + esc(row.month) + '</td>' +
                '<td>' + esc(warehouses[row.wh].name) +
                    '<span class="wf-sub">' + esc(warehouses[row.wh].scope) + '</span></td>' +
                '<td class="wf-number">' + money(row.forecast) + '</td>' +
                '<td class="wf-number">' + money(row.dailyActual) + '</td>' +
                '<td class="wf-number">' + money(row.actual) + '</td>' +
                '<td class="wf-number">' + deltaText(row.gap) + '</td>' +
                '<td>' + st + '</td>' +
                '<td>' + (row.bill ? esc(row.bill.confirmedBy) : '—') +
                    (row.bill ? '<span class="wf-sub">' + esc(row.bill.confirmedAt) + '</span>' : '') + '</td>' +
                '<td class="wf-row-actions">' + actions + '</td>' +
                '</tr>';
        }).join('');

        els.content.innerHTML =
            '<header class="wf-panel-heading"><div><h2>月账单</h2>' +
            '<p>杭州／武汉按完整的日核对金额或仓方月结算单确认。已确认账单的调整归回费用发生月份。温州仓按月报销。</p>' +

            '</div></header>' +
            '<div class="wf-table-wrap"><table class="wf-table"><thead><tr>' +
            '<th>账期</th><th>仓库</th><th>预估金额</th><th>日核对金额</th><th>确认实际／报销</th><th>可比差额</th>' +
            '<th>账单状态</th><th>确认人 / 时间</th><th>操作</th></tr></thead><tbody>' +
            (body || '<tr><td class="wf-empty" colspan="9">当前账期暂无账单</td></tr>') +
            '</tbody></table></div>';
    }

    function renderWz() {
        const rows = (state.wz || []).slice().sort((a, b) => b.period.localeCompare(a.period));
        const pending = rows.filter((r) => r.status === '待提交' || r.status === '待确认');
        const current = rows.find((r) => r.period === (els.period.value || els.dailyPeriod.value));
        const tiles = [
            ['本月报销金额', current && current.amount != null ? money(current.amount) : '—'],
            ['处理状态', current ? current.status : '—'],
            ['企微待办未关闭', pending.length + ' 笔'],
            ['已登记账期', rows.filter((r) => r.amount != null).length + ' 个']
        ];
        els.summary.innerHTML = tiles.map(([label, value], i) =>
            '<article class="wf-tile"><span>' + label + '</span><strong' +
            (i === 2 && pending.length ? ' class="wf-waiting"' : '') + '>' + value + '</strong></article>'
        ).join('');

        const body = rows.map((r) => {
            const stKind = r.status === '已报销' || r.status === '已提交' ? 'confirmed' : 'waiting';
            const action = r.status === '待提交'
                ? '<button type="button" class="wf-link" data-action="new-wz" data-period="' + esc(r.period) + '">在本页登记</button>'
                : '<button type="button" class="wf-link" data-action="view-wz" data-period="' + esc(r.period) + '">查看</button>';
            return '<tr>' +
                '<td>' + esc(r.period) + '</td>' +
                '<td>康美、集团内部</td>' +
                '<td class="wf-number">' + money(r.amount) + '</td>' +
                '<td>' + esc(r.ref || '—') + '</td>' +
                '<td>' + status(r.status, stKind) + '</td>' +
                '<td class="wf-breakable">' +
                    (r.shot || r.source
                        ? [r.shot ? fileTag(r.shot) : '', r.source ? fileTag(r.source) : ''].filter(Boolean).join(' ')
                        : '—') + '</td>' +
                '<td>' + (r.notifiedAt ? esc((r.notifyTo || '') + ' · ' + r.notifiedAt) : '—') + '</td>' +
                '<td>' + esc(r.by || '—') +
                    (r.at ? '<span class="wf-sub">' + esc(r.at) + '</span>' : '') + '</td>' +
                '<td class="wf-row-actions">' + action + '</td></tr>';
        }).join('');

        els.content.innerHTML =
            '<header class="wf-panel-heading"><div><h2>温州仓月度报销</h2>' +
            '<p>企微只发待办；金额、单号与凭据（报销截图＋明细源档）在本页登记，完成后同步进「月账单」。</p></div></header>' +
            '<div class="wf-guide" style="margin:0 16px 12px"><strong>企微待办示例</strong>：【冷丰 ERP】温州仓 2026-12 月报销待提交，请前往工作台 · 仓库费用登记处理，并上传报销截图与费用明细。</div>' +
            '<div class="wf-table-wrap"><table class="wf-table"><thead><tr>' +
            '<th>账期</th><th>服务范围</th><th>报销金额</th><th>ERP 单号</th><th>状态</th><th>凭据</th><th>企微通知</th><th>处理人</th><th>操作</th>' +
            '</tr></thead><tbody>' +
            (body || '<tr><td class="wf-empty" colspan="9">暂无报销记录</td></tr>') +
            '</tbody></table></div>';
    }

    function render() {
        root.querySelectorAll('[data-view]').forEach((btn) => {
            btn.setAttribute('aria-selected', String(btn.dataset.view === view));
        });
        root.querySelectorAll('[data-daily-only]').forEach((btn) => {
            btn.hidden = view !== 'daily';
        });
        root.querySelectorAll('[data-wz-only]').forEach((btn) => {
            btn.hidden = view !== 'wz';
        });
        els.filterDaily.hidden = view !== 'daily';
        els.filterMonthly.hidden = view !== 'monthly';
        if (view === 'daily') renderDaily();
        else if (view === 'monthly') renderMonthly();
        else renderWz();
    }

    function wzRefNo(period) {
        return 'BX-WZ-' + String(period || '').replace('-', '');
    }

    function showWzForm(period) {
        const suggestion = period || els.period.value || els.dailyPeriod.value || '2026-12';
        const existed = (state.wz || []).find((r) => r.period === suggestion);
        const refPreview = (existed && existed.ref) || wzRefNo(suggestion);
        const needShot = !(existed && existed.shot);
        const needSource = !(existed && existed.source);
        openDrawer('登记温州仓月度报销', `
            <form class="wf-form" data-form="wz">
                <p class="wf-meta">服务范围：康美、集团内部 · 企微仅通知待办；金额与凭据在本页落库</p>
                <div class="wf-fields">
                    <label>${fieldCaption('账期', true)}<input name="period" type="month" value="${esc(suggestion)}" required></label>
                    <label>${fieldCaption('报销金额（元）', true)}<input name="amount" type="number" min="0" step="0.01" required
                        value="${existed && existed.amount != null ? (existed.amount / 100).toFixed(2) : ''}" placeholder="例如 12800"></label>
                    <div class="wf-static-field">
                        <span class="wf-static-field__label">ERP 单号</span>
                        <p class="wf-static-field__value" data-wz-ref role="text">${esc(refPreview)}</p>
                    </div>
                    <label>${fieldCaption('状态', true)}<select name="status" required>
                        ${option('已提交', '已提交', (existed && existed.status) || '已提交')}
                        ${option('已报销', '已报销', existed && existed.status)}
                    </select></label>
                </div>
                <label>${fieldCaption('企微报销截图', true)}<input name="shot" type="file" accept=".jpg,.jpeg,.png,.pdf" ${needShot ? 'required' : ''}></label>
                ${existed && existed.shot ? '<p class="wf-hint">已有截图：' + esc(existed.shot) + '（重新选择文件可替换）</p>' : ''}
                <label>${fieldCaption('费用明细源档', true)}<input name="source" type="file" accept=".xlsx,.xls,.csv,.pdf" ${needSource ? 'required' : ''}></label>
                ${existed && existed.source ? '<p class="wf-hint">已有源档：' + esc(existed.source) + '（重新选择文件可替换）</p>' : ''}
                <label>${fieldCaption('备注', false)}<textarea name="note" placeholder="说明本月康美／集团内部费用归属">${esc(existed && existed.note || '')}</textarea></label>
                <p class="wf-hint">ERP 单号按账期自动生成（同账期再次保存沿用原单号，不另开新单）。企微侧已报销仍须在此上传截图与明细源档，作为 ERP 存档依据。</p>
                ${formFooter('保存')}
            </form>`);
        const periodInput = els.drawerBody.querySelector('input[name="period"]');
        const refView = els.drawerBody.querySelector('[data-wz-ref]');
        if (periodInput && refView) {
            periodInput.addEventListener('change', () => {
                const existedRef = (state.wz || []).find((r) => r.period === periodInput.value);
                refView.textContent = (existedRef && existedRef.ref) || wzRefNo(periodInput.value);
            });
        }
    }

    function showWzDetail(period) {
        const r = (state.wz || []).find((x) => x.period === period);
        if (!r) return;
        openDrawer('温州仓 · ' + period + ' 报销单', `
            <dl class="wf-kv">
                <div><dt>服务范围</dt><dd style="font-size:13px;font-weight:500">康美、集团内部</dd></div>
                <div><dt>报销金额</dt><dd>${money(r.amount)}</dd></div>
                <div><dt>ERP 单号</dt><dd style="font-size:13px;font-weight:500">${esc(r.ref || '—')}</dd></div>
                <div><dt>状态</dt><dd style="font-size:13px;font-weight:500">${esc(r.status)}</dd></div>
                <div><dt>企微报销截图</dt><dd>${fileTag(r.shot)}</dd></div>
                <div><dt>费用明细源档</dt><dd>${fileTag(r.source)}</dd></div>
                <div><dt>处理人</dt><dd style="font-size:13px;font-weight:500">${esc(r.by || '—')}</dd></div>
                <div><dt>处理时间</dt><dd style="font-size:13px;font-weight:500">${esc(r.at || '—')}</dd></div>
            </dl>
            <p class="wf-hint">企微通知：${esc(r.notifiedAt ? ((r.notifyTo || '') + ' · ' + r.notifiedAt) : '—')}。${esc(r.note || '')}</p>
            <div class="wf-form-actions">
                <button type="button" class="btn wf-secondary" data-action="close">关闭</button>
                <button type="button" class="btn wf-primary" data-action="new-wz" data-period="${esc(period)}">修改登记</button>
            </div>`);
    }

    function saveWz(draft, values, form) {
        const amount = formAmount(values.amount);
        if (!/^\d{4}-\d{2}$/.test(values.period) || amount === null || amount < 0) {
            return '请填写账期和有效报销金额。';
        }
        const prev = Array.isArray(draft.wz) ? draft.wz.find((r) => r.period === values.period) : null;
        const shot = fileName(form, 'shot') || (prev && prev.shot) || '';
        const source = fileName(form, 'source') || (prev && prev.source) || '';
        if (!shot || !source) {
            return '请上传企微报销截图和费用明细源档。';
        }
        const list = Array.isArray(draft.wz) ? draft.wz.filter((r) => r.period !== values.period) : [];
        list.push({
            period: values.period,
            amount,
            // 单号系统生成；同账期已有单号则沿用，不新开单
            ref: (prev && prev.ref) || wzRefNo(values.period),
            status: values.status || '已提交',
            by: '财务-陈敏',
            at: nowText(),
            notifyTo: '财务-陈敏',
            notifiedAt: (prev && prev.notifiedAt) || nowText(),
            note: (values.note || '').trim(),
            shot,
            source
        });
        draft.wz = list;
        return '';
    }

    function openDrawer(title, markup, wide) {
        els.drawerTitle.textContent = title;
        els.drawerBody.innerHTML = markup;
        els.drawer.classList.toggle('wf-drawer--wide', Boolean(wide));
        els.drawer.hidden = false;
        els.drawer.setAttribute('aria-hidden', 'false');
        els.backdrop.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
        els.drawer.hidden = true;
        els.drawer.setAttribute('aria-hidden', 'true');
        els.backdrop.hidden = true;
        els.drawerBody.innerHTML = '';
        document.body.style.overflow = '';
    }

    /** 必填星号紧贴文案；须包在 wf-field-caption 里，否则会被 label 的 grid 拆成单独一行 */
    function reqMark() {
        return '<span class="erp-req" title="必填" aria-hidden="true">*</span>';
    }
    function fieldCaption(text, required) {
        return '<span class="wf-field-caption">' + text + (required ? reqMark() : '') + '</span>';
    }

    function formFooter(label) {
        return '<p class="wf-error" data-error role="alert" hidden></p>' +
            '<div class="wf-form-actions">' +
            '<button type="button" class="btn wf-secondary" data-action="close">取消</button>' +
            '<button type="submit" class="btn wf-primary">' + label + '</button></div>';
    }

    function findEstimate(id) {
        return estimates.find((e) => e.id === id) || null;
    }

    const hasReview = (entries, estimateId) =>
        entries.some((entry) => entry.estimateId === estimateId && model.isDecision(entry));

    function showRate(estimateId) {
        const f = findEstimate(estimateId);
        if (!f) return;
        const locked = hasReview(state.entries, f.id);
        const canReview = !locked && !model.isConfirmed(state.bills[monthKey(f.date.slice(0, 7), f.wh)]);
        openDrawer('计费依据 · ' + f.fee, `
            <div class="wf-rate-box">
                <div><strong>仓库</strong>：${esc(warehouses[f.wh].name)}（${esc(warehouses[f.wh].rule)}）</div>
                <div><strong>费用发生日</strong>：${esc(f.date)}</div>
                <div><strong>计费数量</strong>：${f.qty === null ? '—' : esc(f.qty) + ' ' + esc(f.unit)}</div>
                <div><strong>适用费率</strong>：${f.rate === null ? '—' : money(f.rate) + '／' + esc(f.unit || '单位')}</div>
                <div><strong>规则版本</strong>：${esc(f.ruleVer)}</div>
                <div><strong>预估金额</strong>：${estimateAmountCell(f)}</div>
                <div><strong>计费说明</strong>：${esc(f.basis || f.missing || '—')}</div>
            </div>
            <p class="wf-hint">${locked ? '该笔核对结果已锁定。' : '缺计费依据时，预估金额显示为「—」。'}</p>
            <div class="wf-form-actions">
                <button type="button" class="btn wf-secondary" data-action="close">关闭</button>
                ${!canReview ? '' :
                    '<button type="button" class="btn wf-primary" data-action="fill-actual" data-estimate-id="' +
                    esc(f.id) + '" data-decision="correct">纠正预估</button>'}
            </div>`);
    }

    function showEntryForm(opts) {
        const wh = opts.wh || els.warehouse.value || 'hz';
        const scopeMonth = els.dailyPeriod.value || els.period.value || today().slice(0, 7);
        const date = opts.date || els.date.value || (
            today().startsWith(scopeMonth) ? today() : scopeMonth + '-01'
        );
        const fee = opts.fee || '';
        const estimateId = opts.estimateId || '';
        const f = estimateId ? findEstimate(estimateId) : null;
        const decision = opts.decision || '';
        const accepted = decision === 'accept';
        if (f && hasReview(state.entries, f.id)) {
            showNotice('该笔预估已完成核对，结果已锁定。');
            render();
            return;
        }
        const existed = state.entries.find((entry) => !entry.estimateId && entry.id === opts.entryId);
        const month = (existed && existed.date ? existed.date : date).slice(0, 7);
        if (model.isConfirmed(state.bills[monthKey(month, wh)])) {
            showNotice('该账期已确认，请到月账单中新增调整。');
            view = 'monthly';
            els.period.value = month;
            els.billWarehouse.value = wh;
            render();
            showBill(wh, month);
            return;
        }
        const amountVal = existed && existed.amount != null
            ? (existed.amount / 100).toFixed(2)
            : '';
        const title = f ? (accepted ? '同意预估' : '纠正预估') : (existed ? '修改额外费用' : '新增额外费用');
        openDrawer(title, `
            <form class="wf-form" data-form="entry">
                ${f ? '<p class="wf-meta">关联预估：' + esc(f.fee) + ' · ' + money(f.amount) +
                    (f.missing ? '（' + esc(f.missing) + '）' : '') + '</p>' : ''}
                <input type="hidden" name="estimateId" value="${esc(estimateId)}">
                <input type="hidden" name="decision" value="${esc(decision)}">
                <input type="hidden" name="entryId" value="${esc(existed?.id)}">
                <div class="wf-fields">
                    ${f ? `
                        <div class="wf-static-field">
                            <span class="wf-static-field__label">仓库</span>
                            <p class="wf-static-field__value">${esc(warehouses[f.wh].name)}</p>
                            <input type="hidden" name="wh" value="${esc(f.wh)}">
                        </div>
                        <div class="wf-static-field">
                            <span class="wf-static-field__label">费用发生日</span>
                            <p class="wf-static-field__value">${esc(f.date)}</p>
                            <input type="hidden" name="date" value="${esc(f.date)}">
                        </div>
                        <div class="wf-static-field">
                            <span class="wf-static-field__label">费目</span>
                            <p class="wf-static-field__value">${esc(f.fee)}</p>
                            <input type="hidden" name="fee" value="${esc(f.fee)}">
                        </div>` : `
                        <label>${fieldCaption('仓库', true)}<select name="wh" required>${
                            Object.entries(warehouses).map(([key, item]) => option(key, item.name, wh)).join('')
                        }</select></label>
                        <label>${fieldCaption('费用发生日', true)}<input name="date" type="date" value="${esc(date)}" required></label>
                        <label>${fieldCaption('费目', true)}<select name="fee" required></select></label>`}
                    ${accepted ? `<div class="wf-static-field">
                        <span class="wf-static-field__label">确认金额</span><p class="wf-static-field__value">${money(f.amount)}</p>
                    </div>` : `<label>${fieldCaption(f ? '纠正后完整金额（元）' : '额外费用金额（元）', true)}
                        <input name="amount" type="number" min="0" step="0.01" required placeholder="例如 112" value="${esc(amountVal)}">
                    </label>`}
                </div>
                <p class="wf-hint">${f ? (accepted ? '确认后，这笔费用按原预估金额计入。' : '请填这笔费用核实后的完整金额。') : '加班、转运等额外费用按全额另计。'}</p>
                <label>${fieldCaption('核对说明', false)}<input name="reason" type="text" placeholder="例如核对金额差异、加班或转运" value="${esc(existed?.reason || '')}"></label>
                <label>${fieldCaption('备注', false)}<textarea name="note" placeholder="选填">${esc(existed && existed.note || '')}</textarea></label>
                <label>${fieldCaption('上传凭据', false)}<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls"></label>
                ${existed && existed.file ? '<p class="wf-hint">已有凭据：' + esc(existed.file) + '（重选文件可替换）</p>' : ''}
                <p class="wf-hint">${f ? '确认后计入当日核对金额，结果锁定。' : '保存后计入当日核对金额。'}</p>
                ${formFooter(accepted ? '确认同意' : '保存')}
            </form>`);
        if (!f) populateFees(els.drawerBody.querySelector('form'), fee);
    }

    function populateFees(form, selected) {
        const wh = form.elements.wh.value;
        const feeEl = form.elements.fee;
        if (!feeEl || !warehouses[wh]) return;
        feeEl.innerHTML = option('', '请选择费目') +
            warehouses[wh].fees.map((feeName) => option(feeName, feeName, selected)).join('');
        if (selected) feeEl.value = selected;
    }

    function feeGroupRows(data) {
        return warehouses[data.wh].fees.flatMap((fee) => {
            const forecasts = data.forecasts.filter((row) => row.fee === fee);
            const entries = data.rawEntries.filter((row) => row.fee === fee);
            if (!forecasts.length && !entries.length) return [];
            const subtotal = model.summarize(forecasts, entries, data.includeLegacy);
            return [`<tr><td>${esc(fee)}</td>
                <td class="wf-number">${money(subtotal.forecast)}${basisSubLabel(subtotal.pending, Boolean(data.bill))}</td>
                <td class="wf-number">${money(subtotal.actual)}</td>
                <td class="wf-number">${money(subtotal.separateActual)}</td>
                <td class="wf-number">${deltaText(subtotal.gap)}</td></tr>`];
        }).join('');
    }

    function entryRows(entries) {
        if (!entries.length) {
            return '<tr><td class="wf-empty" colspan="6">暂无核对明细</td></tr>';
        }
        return entries.map((e) => '<tr>' +
            '<td>' + esc(e.date) + '</td>' +
            '<td>' + esc(e.fee) + '<span class="wf-sub">' + esc(model.decisionLabel(e)) + '</span></td>' +
            '<td class="wf-number">' + money(e.amount) + '</td>' +
            '<td>' + esc(e.by) + '<span class="wf-sub">' + esc(e.at) + '</span></td>' +
            '<td class="wf-breakable">' + esc(e.reason || e.note || '—') + '</td>' +
            '<td class="wf-breakable">' + fileTag(e.file) + '</td>' +
            '</tr>').join('');
    }

    function adjustmentTable(adjustments) {
        const rows = adjustments.map((a) => `<tr>
            <td>${esc(a.date || '仅归属账期')}</td><td>${esc(a.fee || '—')}</td><td>${esc(a.at)}</td>
            <td class="wf-number">${deltaText(a.amount)}</td><td class="wf-breakable">${esc(a.note)}</td>
            <td class="wf-breakable">${fileTag(a.file)}${a.ref ? '<span class="wf-sub">' + esc(a.ref) + '</span>' : ''}</td>
            <td>${esc(a.by)}</td></tr>`).join('');
        return `<div class="wf-table-wrap"><table class="wf-table"><thead><tr>
            <th>费用发生日</th><th>费目</th><th>调整时间</th><th>调整金额</th><th>原因</th><th>凭据</th><th>操作人</th>
        </tr></thead><tbody>${rows || '<tr><td class="wf-empty" colspan="7">暂无调整</td></tr>'}</tbody></table></div>`;
    }

    function showBill(wh, month) {
        const data = monthData(month, wh);
        const { bill, legacy, adjustments } = data;
        const action = bill ? 'adjust' : 'confirm';
        const actionName = bill ? '新增调整' : '核对并确认';
        const compareHint = bill && ['日登记实际汇总', '日核对金额汇总'].includes(bill.source)
            ? '账单可比差额按原有费目核对结果计算，账单调整单列。'
            : bill?.compareForecast != null
                ? '账单可比差额按确认时的同范围金额计算，账单调整单列。'
                : '仓方账单范围与预估范围经核实一致后，才显示账单可比差额。';
        openDrawer(warehouses[wh].name + ' · ' + month + ' 月账单', `
            <p class="wf-meta">${esc(data.status)} · ${esc(warehouses[wh].scope)} · 费率 ${esc(warehouses[wh].rule)}</p>
            <dl class="wf-kv">
                <div><dt>系统预估</dt><dd>${money(data.forecast)}</dd></div>
                <div><dt>日核对金额</dt><dd>${money(data.dailyActual)}</dd></div>
                <div><dt>原确认金额</dt><dd>${money(bill?.base)}</dd></div>
                <div><dt>调整合计</dt><dd>${deltaText(sumCents(adjustments))}</dd></div>
                <div><dt>确认实际（含调整）</dt><dd>${money(data.actual)}</dd></div>
                <div><dt>账单可比差额</dt><dd>${deltaText(data.gap)}</dd></div>
            </dl>
            ${bill ? `<div class="wf-adjust-summary">
                <div><span>确认人</span><span>${esc(bill.confirmedBy)} · ${esc(bill.confirmedAt)}</span></div>
                <div><span>金额来源</span><span>${esc(bill.source)}${bill.ref ? ' · ' + esc(bill.ref) : ''}</span></div>
                <div><span>原账单凭据</span><span>${fileTag(bill.file)}</span></div>
                <div><span>核对说明</span><span>${esc(bill.note || '—')}</span></div>
            </div><p class="wf-hint">${compareHint}</p>` : '<p class="wf-hint">核对完成后，按完整的日核对金额或仓方月结算单总额确认。</p>'}
            ${legacy ? `<p class="wf-hint">旧版核对记录 ${money(legacy.base)} · ${esc(legacy.confirmedBy)} · ${esc(legacy.confirmedAt)}。旧版金额包含预估口径，请按实际费用重新核对。</p>` : ''}
            <div class="wf-form-actions" style="margin:12px 0 4px">
                <button type="button" class="btn wf-primary" data-action="${action}" data-wh="${esc(wh)}" data-date="${esc(month)}">${actionName}</button>
            </div>
            ${bill || adjustments.length ? '<h3>调整记录</h3>' + adjustmentTable(adjustments) : ''}
            <h3>按费目核对</h3>
            <p class="wf-hint">费目可比差额按同意或纠正后的金额与原预估比较。${bill?.source === '仓方月结算单' ? '日登记明细供核对，确认实际采用已登记的仓方月结算单。' : ''}</p>
            <div class="wf-table-wrap"><table class="wf-table"><thead><tr>
                <th>费目</th><th>系统预估</th><th>日核对金额</th><th>额外费用</th><th>日登记可比差额</th>
            </tr></thead><tbody>
                ${feeGroupRows(data) || '<tr><td class="wf-empty" colspan="5">暂无费目明细</td></tr>'}
            </tbody></table></div>
            <h3>每日登记明细</h3>
            <div class="wf-table-wrap"><table class="wf-table"><thead><tr>
                <th>费用发生日</th><th>费目 / 核对结果</th><th>计入金额</th><th>处理人</th><th>说明</th><th>凭据</th>
            </tr></thead><tbody>${entryRows(data.entries)}</tbody></table></div>
        `, true);
    }

    function showConfirm(wh, month) {
        const data = monthData(month, wh);
        const hasDaily = data.dailyActual !== null && !data.pending;
        const canCompareBill = data.forecast !== null && !data.missingBasis;
        openDrawer('确认月账单', `
            <form class="wf-form" data-form="confirm" data-wh="${esc(wh)}" data-month="${esc(month)}">
                <p class="wf-meta">${esc(warehouses[wh].name)} · ${esc(month)} · 确认人 大海</p>
                <p class="wf-hint">系统预估 ${money(data.forecast)} · 日核对金额 ${money(data.dailyActual)}</p>
                <div class="wf-fields">
                    <label>${fieldCaption('实际金额来源', true)}
                        <select name="source" required>
                            <option value="">请选择来源</option>
                            ${hasDaily ? option('daily', '按完整日核对金额确认 · ' + money(data.dailyActual)) : '<option value="daily" disabled>按完整日核对金额确认（' + (data.pending ? '还有 ' + data.pending + ' 笔待核对' : '暂无核对金额') + '）</option>'}
                            ${option('bill', '填写仓方月结算单总额')}
                        </select>
                    </label>
                    <label data-month-amount hidden>${fieldCaption('仓方实际总额（元）', true)}
                        <input name="amount" type="number" min="0" step="0.01" placeholder="例如 8400">
                    </label>
                    <label>${fieldCaption('账单凭据编号', false)}<input name="ref" type="text" placeholder="例如 WH-202611"></label>
                </div>
                <label data-daily-complete hidden><span><input type="checkbox" name="complete" value="yes"> 已核对，本月费用完整</span></label>
                ${canCompareBill ? '<label data-compare-bill hidden><span><input type="checkbox" name="comparable" value="yes"> 已核实仓方账单与系统预估包含相同日期、范围和费目</span></label>' : ''}
                <label>${fieldCaption('核对说明', false)}<textarea name="note" placeholder="选填"></textarea></label>
                <label data-bill-file>${fieldCaption('上传仓方结算单', false)}<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls"></label>
                <p class="wf-hint">采用仓方月结算单总额时，保留日登记明细供查阅，确认金额以该结算单为准。</p>
                ${formFooter('确认账单')}
            </form>`);
        updateMonthAmount(els.drawerBody.querySelector('form'));
    }

    function updateMonthAmount(form) {
        const source = form.elements.source.value;
        const byBill = source === 'bill';
        const byDaily = source === 'daily';
        const fileWrap = form.querySelector('[data-bill-file]');
        form.querySelector('[data-month-amount]').hidden = !byBill;
        form.querySelector('[data-daily-complete]').hidden = !byDaily;
        const comparison = form.querySelector('[data-compare-bill]');
        if (comparison) {
            comparison.hidden = !byBill;
            form.elements.comparable.disabled = !byBill;
        }
        const mark = fileWrap.querySelector('.erp-req');
        if (byBill && !mark) fileWrap.querySelector('.wf-field-caption').insertAdjacentHTML('beforeend', reqMark());
        if (!byBill && mark) mark.remove();
        form.elements.file.required = byBill;
        form.elements.complete.required = byDaily;
        form.elements.complete.disabled = !byDaily;
        form.elements.amount.required = byBill;
        form.elements.amount.disabled = !byBill;
    }

    function showAdjust(wh, month) {
        openDrawer('新增调整', `
            <form class="wf-form" data-form="adjust" data-wh="${esc(wh)}" data-month="${esc(month)}">
                <p class="wf-meta">${esc(warehouses[wh].name)} · 归属原费用账期 ${esc(month)} · 原确认记录保留</p>
                <div class="wf-fields">
                    <label>${fieldCaption('调整金额（元）', true)}
                        <input name="amount" type="number" step="0.01" required placeholder="漏录填正数，如 200；冲减填负数">
                    </label>
                    <label>${fieldCaption('费用发生日', false)}
                        <input name="date" type="date" min="${esc(month)}-01" max="${esc(month)}-${new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()}">
                    </label>
                    <label>${fieldCaption('费目', false)}<select name="fee">${option('', '请选择费目')}${warehouses[wh].fees.map((name) => option(name, name)).join('')}</select></label>
                    <label>${fieldCaption('凭据编号', false)}<input name="ref" type="text" placeholder="选填"></label>
                </div>
                <label>${fieldCaption('调整原因', true)}<textarea name="note" required placeholder="说明漏录、错录或仓方调整"></textarea></label>
                <label>${fieldCaption('上传凭据', true)}<input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls"></label>
                <p class="wf-hint">有具体费用发生日的调整也会显示在该日明细。</p>
                ${formFooter('保存调整')}
            </form>`);
    }

    function formAmount(raw) {
        if (raw === null || raw === undefined || raw === '') return null;
        const n = Number(raw);
        if (!Number.isFinite(n)) return null;
        return Math.round(n * 100);
    }

    function fileName(form, field) {
        const input = form.elements[field || 'file'];
        if (input && input.files && input.files[0]) return input.files[0].name;
        return '';
    }

    function saveEntry(draft, values, form) {
        const { wh, date, fee } = values;
        const estimateId = values.estimateId || '';
        const forecast = estimateId ? findEstimate(estimateId) : null;
        const decision = values.decision || '';
        if (estimateId && (!forecast || forecast.wh !== wh || forecast.date !== date || forecast.fee !== fee ||
            !model.isDecision({ decision }))) return '请核对预估明细和处理方式。';
        const amount = decision === 'accept' ? forecast?.amount : formAmount(values.amount);
        if (estimateId && hasReview(draft.entries, estimateId)) return '该笔预估已完成核对，结果已锁定。';
        const existing = estimateId ? null : draft.entries.find((entry) => !entry.estimateId && entry.id === values.entryId);
        if (!warehouses[wh]?.fees.includes(fee) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || amount == null || amount < 0) {
            return '请填写仓库、费用发生日、费目和有效金额。';
        }
        if (values.entryId && !existing) return '该笔费用已变更，请刷新后再试。';
        if (model.isConfirmed(draft.bills[monthKey(date.slice(0, 7), wh)]) ||
            (existing && model.isConfirmed(draft.bills[monthKey(existing.date.slice(0, 7), existing.wh)]))) {
            return '该账期已确认，请在月账单中新增调整。';
        }
        const entry = {
            id: existing?.id || uid('e'),
            estimateId, wh, date, fee, amount, ...(estimateId ? { decision } : {}),
            note: (values.note || '').trim(),
            reason: (values.reason || '').trim(),
            file: fileName(form) || existing?.file || '',
            by: '大海',
            at: nowText()
        };
        if (existing) draft.entries[draft.entries.indexOf(existing)] = entry;
        else draft.entries.push(entry);
        values.savedId = entry.id;
        return '';
    }

    function confirmBill(draft, form, values) {
        const { wh, month } = form.dataset;
        const key = monthKey(month, wh);
        if (model.isConfirmed(draft.bills[key])) return '该账单已确认。';
        const data = model.monthData(draft, month, wh);
        const file = fileName(form);
        const { source } = values;
        let amount;
        if (source === 'daily') {
            if (data.pending) return '本月仍有预估待核对，请完成核对或按仓方结算单确认。';
            if (data.dailyActual == null) return '本月暂无核对金额，请填写仓方月结算单。';
            if (values.complete !== 'yes') return '请确认本月费用完整。';
            amount = data.dailyActual;
        } else if (source === 'bill') {
            amount = formAmount(values.amount);
            if (amount == null || amount < 0) return '请填写有效的仓方实际总额。';
            if (!file) return '请上传仓方月结算单。';
        } else {
            return '请选择实际金额来源。';
        }
        draft.bills[key] = {
            base: amount,
            confirmedAt: nowText(),
            confirmedBy: '大海',
            source: source === 'daily' ? '日核对金额汇总' : '仓方月结算单',
            ref: (values.ref || '').trim(),
            note: (values.note || '').trim(),
            file,
            compareForecast: source === 'bill' && values.comparable === 'yes' && !data.missingBasis ? data.forecast : null,
            legacy: data.legacy,
            adjustments: data.adjustments
        };
        return '';
    }

    function adjustBill(draft, form, values) {
        const { month, wh } = form.dataset;
        const bill = draft.bills[monthKey(month, wh)];
        const amount = formAmount(values.amount);
        const note = (values.note || '').trim();
        const file = fileName(form);
        const date = values.date || '';
        const fee = values.fee || '';
        if (!model.isConfirmed(bill)) return '账单尚未确认。';
        if (amount === null || amount === 0) return '请填写非零调整金额。';
        if (!note || !file) return '请填写调整原因并上传凭据。';
        if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 7) !== month)) {
            return '费用发生日须属于原账单月份。';
        }
        if (fee && !warehouses[wh].fees.includes(fee)) return '请选择该仓库的费目。';
        bill.adjustments.push({
            amount, date, fee, at: nowText(), note, file,
            ref: (values.ref || '').trim(), by: '大海'
        });
        return '';
    }

    const submitters = {
        entry: (draft, form, values) => saveEntry(draft, values, form),
        confirm: confirmBill,
        adjust: adjustBill,
        wz: (draft, form, values) => saveWz(draft, values, form)
    };

    function resetDemo() {
        localStorage.removeItem(storeKey);
        state = demoState();
        persist(state);
        expandedKey = 'hz|2026-11-28';
        recentEntryId = '';
        view = 'daily';
        els.warehouse.value = '';
        els.dailyPeriod.value = '2026-11';
        els.date.value = '';
        els.fee.value = '';
        els.billWarehouse.value = '';
        els.period.value = '2026-11';
        fillFeeSelect();
        closeDrawer();
        showNotice('已恢复演示数据：杭州 11-28 场景已就绪；武汉 11 月账单待确认。');
        render();
    }

    root.addEventListener('click', (event) => {
        const btn = event.target.closest('button,[data-action]');
        if (!btn || !root.contains(btn)) return;

        if (btn.dataset.view) {
            view = btn.dataset.view;
            showNotice('');
            render();
            return;
        }

        const action = btn.dataset.action;
        if (!action) return;

        if (action === 'toggle-day') {
            const key = btn.dataset.key || (btn.dataset.wh + '|' + btn.dataset.date);
            expandedKey = expandedKey === key ? '' : key;
            render();
            return;
        }
        if (action === 'apply-filter') {
            showNotice('');
            render();
            return;
        }
        if (action === 'reset-filter') {
            if (view === 'daily') {
                els.warehouse.value = '';
                els.dailyPeriod.value = '2026-11';
                els.date.value = '';
                els.fee.value = '';
                fillFeeSelect();
            } else {
                els.billWarehouse.value = '';
                els.period.value = '2026-11';
            }
            showNotice('');
            render();
            return;
        }
        if (action === 'reset-demo') {
            resetDemo();
            return;
        }
        if (action === 'close') {
            closeDrawer();
            return;
        }
        if (action === 'new-entry') {
            showEntryForm({ wh: btn.dataset.wh, date: btn.dataset.date });
            return;
        }
        if (action === 'edit-entry') {
            const entry = state.entries.find((row) => row.id === btn.dataset.entryId);
            if (entry) showEntryForm({ ...entry, entryId: entry.id });
            return;
        }
        if (action === 'fill-actual') {
            const f = findEstimate(btn.dataset.estimateId);
            if (!f) return;
            showEntryForm({ wh: f.wh, date: f.date, fee: f.fee, estimateId: f.id, decision: btn.dataset.decision });
            return;
        }
        if (action === 'view-rate') {
            showRate(btn.dataset.estimateId);
            return;
        }
        if (action === 'bill') {
            showBill(btn.dataset.wh, btn.dataset.date);
            return;
        }
        if (action === 'confirm') {
            showConfirm(btn.dataset.wh, btn.dataset.date);
            return;
        }
        if (action === 'adjust') {
            showAdjust(btn.dataset.wh, btn.dataset.date);
            return;
        }
        if (action === 'new-wz') {
            showWzForm(btn.dataset.period);
            return;
        }
        if (action === 'view-wz') {
            showWzDetail(btn.dataset.period);
            return;
        }
    });

    root.addEventListener('change', (event) => {
        const t = event.target;
        if (t === els.warehouse) {
            fillFeeSelect();
        }
        if (t === els.warehouse || t === els.dailyPeriod || t === els.date || t === els.fee ||
            t === els.billWarehouse || t === els.period) {
            if (t === els.period && !els.period.value) els.period.value = today().slice(0, 7);
            if (t === els.dailyPeriod && !els.dailyPeriod.value) els.dailyPeriod.value = today().slice(0, 7);
            if (t === els.dailyPeriod && els.date.value && !els.date.value.startsWith(els.dailyPeriod.value)) {
                els.date.value = '';
            }
            showNotice('');
            render();
        }
        if (t.name === 'wh' && t.form && t.form.dataset.form === 'entry') {
            populateFees(t.form, '');
        }
        if (t.name === 'source' && t.form && t.form.dataset.form === 'confirm') {
            updateMonthAmount(t.form);
        }
    });

    els.drawerBody.addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.target;
        if (!form.dataset.form) return;
        const type = form.dataset.form;
        const values = Object.fromEntries(new FormData(form).entries());
        const draft = readState();
        const error = form.querySelector('[data-error]');
        const message = submitters[type](draft, form, values);
        if (message) {
            error.textContent = message;
            error.hidden = false;
            return;
        }
        if (!persist(draft)) {
            error.textContent = '当前浏览器无法保存记录，请检查本机存储后重试。';
            error.hidden = false;
            return;
        }
        const messages = {
            entry: { accept: '已同意预估，按原金额计入。', correct: '已纠正，按完整金额计入。' }[values.decision] ||
                '额外费用已保存并单独计入。',
            confirm: '月账单已按所选来源确认。',
            adjust: '调整已归入原费用发生月份，原确认记录保留。',
            wz: '温州仓月度报销已保存；可关闭对应企微待办。'
        };
        showNotice(messages[type]);
        if (type === 'entry') {
            if (els.date.value && els.date.value !== values.date) els.date.value = values.date;
            if (els.warehouse.value && els.warehouse.value !== values.wh) {
                els.warehouse.value = values.wh;
                fillFeeSelect();
            }
            if (els.fee.value && els.fee.value !== values.fee) els.fee.value = '';
            els.dailyPeriod.value = values.date.slice(0, 7);
            els.period.value = values.date.slice(0, 7);
            expandedKey = values.wh + '|' + values.date;
            recentEntryId = values.savedId;
            view = 'daily';
            closeDrawer();
            render();
            const savedRow = document.getElementById('wf-entry-' + recentEntryId);
            savedRow?.focus({ preventScroll: true });
            savedRow?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        } else if (type === 'wz') {
            view = 'wz';
            els.period.value = values.period;
            closeDrawer();
            render();
        } else {
            showBill(form.dataset.wh, form.dataset.month);
            view = 'monthly';
            els.period.value = form.dataset.month;
            els.billWarehouse.value = form.dataset.wh;
            render();
        }
    });

    els.backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !els.drawer.hidden) closeDrawer();
    });

    window.addEventListener('storage', (event) => {
        if (event.key === storeKey || event.key === null) {
            state = readState();
            render();
        }
    });

    // 支持 ?view=wz 从旧入口 / 中台跳转直接打开温州仓报销
    const params = new URLSearchParams(window.location.search);
    const bootView = params.get('view');
    const bootPeriod = params.get('period');
    const bootWarehouse = params.get('wh');
    if (/^\d{4}-\d{2}$/.test(bootPeriod || '')) {
        els.period.value = bootPeriod;
        els.dailyPeriod.value = bootPeriod;
    }
    if (warehouses[bootWarehouse]) {
        els.warehouse.value = bootWarehouse;
        els.billWarehouse.value = bootWarehouse;
    }
    const bootDate = params.get('date');
    if (/^\d{4}-\d{2}-\d{2}$/.test(bootDate || '') && warehouses[bootWarehouse]) {
        els.date.value = bootDate;
        expandedKey = bootWarehouse + '|' + bootDate;
    }
    if (bootView === 'wz' || bootView === 'monthly' || bootView === 'daily') view = bootView;

    fillFeeSelect();
    render();
})();
