/* 门店端担保代偿。
   担保门店看本店担保的在保付款、代偿单和担保门店余额。
   被担保门店仍走现有付款页，付款明细补上欠款和代偿状态。
   状态、单号、金额与 PC 代偿单一致。担保门店只查看，不审批、不划款。 */
(function (global) {
    function payApi() {
        return global.RbtGuaranteePay;
    }

    function snapshot() {
        var api = payApi();
        return api && typeof api.snapshot === 'function' ? api.snapshot() : null;
    }

    function money(value) {
        var num = Number(value);
        if (!isFinite(num)) return '0.00';
        return num.toFixed(2);
    }

    function yuan(value) {
        return '¥' + money(value);
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function storeOf(code) {
        var api = global.RbtStoreData;
        return api && typeof api.get === 'function' ? api.get(code) : null;
    }

    function demandList() {
        var api = global.RbtDemandData;
        return api && typeof api.list === 'function' ? api.list() : [];
    }

    function hasGuarantorTag(code) {
        var tags = global.BusinessTagPrototypeStore;
        if (!tags || typeof tags.getBinding !== 'function' || !code) return false;
        return (tags.getBinding('RBT_STORE', code) || []).indexOf('rbt-guarantor-store') >= 0;
    }

    function overlayPacks() {
        var snap = snapshot();
        return snap && Array.isArray(snap.orders) ? snap.orders : [];
    }

    function isGuarantorStore(account) {
        if (!account || !account.code) return false;
        if (hasGuarantorTag(account.code)) return true;
        if (overlayPacks().some(function (pack) {
            return pack && pack.order && pack.order.guarantorStoreCode === account.code;
        })) return true;
        return demandList().some(function (item) {
            return item && item.guarantorStoreCode === account.code;
        });
    }

    function isGuaranteedStore(account) {
        if (!account || !account.code) return false;
        var store = storeOf(account.code);
        if (store && store.guarantorStoreCode) return true;
        if (overlayPacks().some(function (pack) {
            return pack && pack.order && pack.order.storeCode === account.code;
        })) return true;
        return demandList().some(function (item) {
            return item && item.storeCode === account.code && item.guarantorStoreCode;
        });
    }

    function roleText(account) {
        var guarantor = isGuarantorStore(account);
        var guaranteed = isGuaranteedStore(account);
        if (guarantor && guaranteed) return '担保门店、被担保门店';
        if (guarantor) return '担保门店';
        if (guaranteed) return '被担保门店';
        return '';
    }

    function ticketStatus(pack) {
        if (pack && pack.ticket && pack.ticket.status) return pack.ticket.status;
        return '';
    }

    function statusText(pack) {
        var status = ticketStatus(pack);
        if (status) return status;
        var api = payApi();
        var snap = snapshot();
        if (api && typeof api.triggerOf === 'function' && snap) return api.triggerOf(pack, snap.config);
        return '未达触发';
    }

    function statusClass(text) {
        if (text === '已代偿' || text === '已关闭' || text === '已完成') return ' is-done';
        if (text === '异常付款' || text === '已驳回') return ' is-bad';
        return '';
    }

    function demandPhase(status) {
        if (status === '门店付款中' || status === '还款中') return '付款中';
        return status || '—';
    }

    function resultText(ticket) {
        if (!ticket) return '代偿单未生成';
        if (ticket.status === '已代偿') return '担保门店已付给贸易商';
        if (ticket.status === '异常付款') return ticket.failReason || '担保门店余额不足';
        if (ticket.status === '已驳回') return ticket.rejectReason || '本次未代偿';
        if (ticket.status === '已关闭') return ticket.closeReason || '代偿单已关闭';
        if (ticket.status === '待审批') return '待平台审批';
        if (ticket.status === '待结款') return '待结款给贸易商';
        return ticket.status || '—';
    }

    function paidAmount(packs) {
        var total = 0;
        (packs || []).forEach(function (pack) {
            (pack.tickets || []).forEach(function (ticket) {
                if (ticket && ticket.status === '已代偿') total += Number(ticket.amount) || 0;
            });
        });
        return total;
    }

    function pendingCount(packs) {
        var count = 0;
        (packs || []).forEach(function (pack) {
            (pack.tickets || []).forEach(function (ticket) {
                if (!ticket) return;
                if (ticket.status === '待审批' || ticket.status === '待结款' || ticket.status === '异常付款') count += 1;
            });
        });
        return count;
    }

    function guarantorPacks(account) {
        if (!account) return [];
        return overlayPacks().filter(function (pack) {
            return pack && pack.order && pack.order.guarantorStoreCode === account.code;
        });
    }

    function guaranteedPacks(account) {
        if (!account) return [];
        return overlayPacks().filter(function (pack) {
            return pack && pack.order && pack.order.storeCode === account.code;
        });
    }

    function overlayCodes() {
        var map = {};
        overlayPacks().forEach(function (pack) {
            if (pack && pack.order && pack.order.code) map[pack.order.code] = true;
        });
        return map;
    }

    /* 还没进入付款演示账的在保需求，担保门店也能看到担保关系。 */
    function guarantorDemands(account) {
        if (!account) return [];
        var seen = overlayCodes();
        return demandList().filter(function (item) {
            return item && item.guarantorStoreCode === account.code && !seen[item.code];
        });
    }

    function packOf(code) {
        var api = payApi();
        if (api && typeof api.payDemandItem === 'function') {
            var found = overlayPacks().filter(function (pack) {
                return pack && pack.order && (pack.order.ledger === code || pack.order.code === code);
            })[0];
            if (found) return found;
        }
        return overlayPacks().filter(function (pack) {
            return pack && pack.order && (pack.order.ledger === code || pack.order.code === code);
        })[0] || null;
    }

    function chevron() {
        return '<span class="rbt-pay__chevron" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    }

    function guarantorTickets(account) {
        var rows = [];
        guarantorPacks(account).forEach(function (pack) {
            (pack.tickets || []).forEach(function (ticket) {
                if (ticket) rows.push({ pack: pack, ticket: ticket });
            });
        });
        return rows.sort(function (a, b) {
            var left = String((a.ticket && a.ticket.createdAt) || '') + String((a.ticket && a.ticket.id) || '');
            var right = String((b.ticket && b.ticket.createdAt) || '') + String((b.ticket && b.ticket.id) || '');
            if (left === right) return 0;
            return left < right ? 1 : -1;
        });
    }

    function ticketOf(account, id) {
        var found = null;
        guarantorTickets(account).some(function (row) {
            if (row.ticket && row.ticket.id === id) {
                found = row;
                return true;
            }
            return false;
        });
        return found;
    }

    function demandOf(code) {
        var api = global.RbtDemandData;
        return api && typeof api.get === 'function' ? api.get(code) : null;
    }

    function viewTabs(view) {
        function tab(id, label) {
            return '<button type="button" data-gua-view="' + id + '"' + (view === id ? ' class="is-on"' : '') + '>' + label + '</button>';
        }
        return '<div class="rbt-bill-tabs rbt-pay__tabs" role="tablist">' +
            tab('demand', '在保需求') + tab('result', '代偿结果') +
            '</div>';
    }

    function renderDemandRows(account) {
        var packs = guarantorPacks(account);
        var rows = packs.map(function (pack) {
            var order = pack.order;
            var book = pack.book || {};
            var phase = demandPhase(order.status);
            var state = statusText(pack);
            return '<button type="button" class="rbt-pay__row" data-gua-demand="' + esc(order.ledger) + '">' +
                '<span class="rbt-pay__main">' +
                '<span class="rbt-pay__head"><span class="rbt-pay__title">' + esc(order.code || order.ledger) + ' · ' + esc(order.storeName || '—') + '</span>' +
                '<span class="rbt-pay__phase' + statusClass(phase) + '">' + esc(phase) + '</span></span>' +
                '<span class="rbt-pay__sum">被担保门店 ' + esc(order.storeName || '—') + '（' + esc(order.storeCode || '—') + '）</span>' +
                '<span class="rbt-pay__sum">应付总额 ' + yuan(order.amount) + ' · 当前欠款 ' + yuan(book.arrears) + '</span>' +
                '<span class="rbt-pay__latest">付款单号 ' + esc(order.ledger || '—') + ' · 代偿状态 ' + esc(state) + '</span>' +
                '</span>' + chevron() + '</button>';
        }).join('');
        var demandRows = guarantorDemands(account).map(function (item) {
            var phase = demandPhase(item.status);
            return '<button type="button" class="rbt-pay__row" data-gua-demand="' + esc(item.code) + '">' +
                '<span class="rbt-pay__main">' +
                '<span class="rbt-pay__head"><span class="rbt-pay__title">' + esc(item.code) + ' · ' + esc(item.storeName || '—') + '</span>' +
                '<span class="rbt-pay__phase' + statusClass(phase) + '">' + esc(phase) + '</span></span>' +
                '<span class="rbt-pay__sum">被担保门店 ' + esc(item.storeName || '—') + '（' + esc(item.storeCode || '—') + '）</span>' +
                '<span class="rbt-pay__sum">应付总额 ' + yuan(item.amount) + '</span>' +
                '<span class="rbt-pay__latest">代偿状态 代偿单未生成</span>' +
                '</span>' + chevron() + '</button>';
        }).join('');
        return rows || demandRows ? rows + demandRows : '<div class="rbt-pay__empty">暂无在保需求</div>';
    }

    function renderResultRows(account) {
        var rows = guarantorTickets(account);
        if (!rows.length) return '<div class="rbt-pay__empty">暂无代偿结果</div>';
        return rows.map(function (row) {
            var order = row.pack.order || {};
            var ticket = row.ticket;
            return '<button type="button" class="rbt-pay__row" data-gua-ticket="' + esc(ticket.id) + '">' +
                '<span class="rbt-pay__main">' +
                '<span class="rbt-pay__head"><span class="rbt-pay__title">' + esc(ticket.id) + ' · ' + esc(order.storeName || '—') + '</span>' +
                '<span class="rbt-pay__phase' + statusClass(ticket.status) + '">' + esc(ticket.status || '—') + '</span></span>' +
                '<span class="rbt-pay__sum">代偿金额 ' + yuan(ticket.amount) + '</span>' +
                '<span class="rbt-pay__latest">付款单号 ' + esc(order.ledger || '—') + ' · 需求单号 ' + esc(order.code || ticket.demandCode || '—') + '</span>' +
                '<span class="rbt-pay__latest">' + esc(resultText(ticket)) + '</span>' +
                '</span>' + chevron() + '</button>';
        }).join('');
    }

    function renderGuarantorHome(account, view) {
        var packs = guarantorPacks(account);
        var snap = snapshot();
        var balance = snap && snap.balance != null ? snap.balance : '0.00';
        var current = view === 'result' ? 'result' : 'demand';
        return '<section class="rbt-pay__hero">' +
            '<p class="rbt-pay__label">担保门店余额</p>' +
            '<p class="rbt-pay__amt">' + money(balance) + '</p>' +
            '<div class="rbt-pay__pair">' +
            '<div><span>已代偿金额</span><b>' + yuan(paidAmount(packs)) + '</b></div>' +
            '<div><span>待处理代偿</span><b>' + pendingCount(packs) + ' 笔</b></div>' +
            '</div>' +
            '<p class="rbt-pay__note">被担保门店欠款达到代偿条件后，由本店付给贸易商。审批和结款由平台处理。</p>' +
            '</section>' +
            viewTabs(current) +
            '<div class="rbt-pay__list">' +
            (current === 'result' ? renderResultRows(account) : renderDemandRows(account)) +
            '</div>';
    }

    function ticketLines(ticket) {
        if (!ticket) {
            return '<div class="rbt-bill__line"><span>代偿单号</span><b>未生成</b></div>';
        }
        var lines = [
            ['代偿单号', ticket.id],
            ['代偿单状态', ticket.status],
            ['代偿金额', yuan(ticket.amount)],
            ['连续未还清', (ticket.streak || 0) + ' 天']
        ];
        if (ticket.failReason) lines.push(['失败原因', ticket.failReason]);
        if (ticket.rejectReason) lines.push(['驳回原因', ticket.rejectReason]);
        if (ticket.closeReason) lines.push(['关闭原因', ticket.closeReason]);
        if (ticket.arrearsDate) lines.push(['欠款所属日', ticket.arrearsDate]);
        if (ticket.createdAt) lines.push(['申请日', ticket.createdAt]);
        if (ticket.paidAt) lines.push(['成功日', ticket.paidAt]);
        return lines.map(function (line) {
            return '<div class="rbt-bill__line"><span>' + esc(line[0]) + '</span><b>' + esc(line[1]) + '</b></div>';
        }).join('');
    }

    function renderGuarantorDemand(account, code) {
        var pack = packOf(code);
        if (pack && account && pack.order.guarantorStoreCode === account.code) {
            return renderGuarantorDetail(account, pack.order.ledger);
        }
        var item = demandOf(code);
        if (!item || !account || item.guarantorStoreCode !== account.code) {
            return '<div class="rbt-h5-empty">在保需求不存在</div>';
        }
        var phase = demandPhase(item.status);
        return '<section class="rbt-bill__head">' +
            '<div class="rbt-bill__top"><span class="rbt-bill__code">' + esc(item.code) + '</span><span class="rbt-bill__tag">' + esc(phase) + '</span></div>' +
            '<p class="rbt-bill__label">应付总额</p>' +
            '<p class="rbt-bill__amt">' + money(item.amount) + '</p>' +
            '<div class="rbt-bill__stats">' +
            '<div><span>被担保门店</span><b>' + esc(item.storeName || '—') + '</b></div>' +
            '<div><span>代偿状态</span><b>代偿单未生成</b></div>' +
            '</div></section>' +
            '<section class="rbt-bill__sheet">' +
            '<div class="rbt-bill__line"><span>被担保门店</span><b>' + esc((item.storeName || '—') + '（' + (item.storeCode || '—') + '）') + '</b></div>' +
            '<div class="rbt-bill__line"><span>担保门店</span><b>' + esc((item.guarantorStoreName || '—') + '（' + (item.guarantorStoreCode || '—') + '）') + '</b></div>' +
            '<div class="rbt-bill__line"><span>贸易商</span><b>' + esc(item.traderName || '—') + '</b></div>' +
            '<div class="rbt-bill__line"><span>需求状态</span><b>' + esc(phase) + '</b></div>' +
            '<div class="rbt-bill__line"><span>代偿单号</span><b>未生成</b></div>' +
            '</section>';
    }

    function renderGuarantorTicket(account, id) {
        var hit = ticketOf(account, id);
        if (!hit) return '<div class="rbt-h5-empty">代偿结果不存在</div>';
        var order = hit.pack.order || {};
        var ticket = hit.ticket;
        var lines = [
            ['代偿单号', ticket.id],
            ['代偿单状态', ticket.status],
            ['代偿金额', yuan(ticket.amount)],
            ['被担保门店', (order.storeName || '—') + '（' + (order.storeCode || '—') + '）'],
            ['担保门店', (order.guarantorStoreName || '—') + '（' + (order.guarantorStoreCode || '—') + '）'],
            ['需求单号', order.code || ticket.demandCode || '—'],
            ['付款单号', order.ledger || ticket.ledger || '—'],
            ['贸易商', order.traderName || '—'],
            ['连续未还清', (ticket.streak || 0) + ' 天'],
            ['结款结果', resultText(ticket)]
        ];
        if (ticket.arrearsDate) lines.push(['欠款所属日', ticket.arrearsDate]);
        if (ticket.createdAt) lines.push(['申请日', ticket.createdAt]);
        if (ticket.paidAt) lines.push(['成功日', ticket.paidAt]);
        if (ticket.failReason) lines.push(['失败原因', ticket.failReason]);
        if (ticket.rejectReason) lines.push(['驳回原因', ticket.rejectReason]);
        if (ticket.closeReason) lines.push(['关闭原因', ticket.closeReason]);
        return '<section class="rbt-bill__head">' +
            '<div class="rbt-bill__top"><span class="rbt-bill__code">' + esc(ticket.id) + '</span><span class="rbt-bill__tag">' + esc(ticket.status || '—') + '</span></div>' +
            '<p class="rbt-bill__label">代偿金额</p>' +
            '<p class="rbt-bill__amt">' + money(ticket.amount) + '</p>' +
            '<div class="rbt-bill__stats">' +
            '<div><span>被担保门店</span><b>' + esc(order.storeName || '—') + '</b></div>' +
            '<div><span>结款结果</span><b>' + esc(resultText(ticket)) + '</b></div>' +
            '</div></section>' +
            '<section class="rbt-bill__sheet">' +
            lines.map(function (line) {
                return '<div class="rbt-bill__line"><span>' + esc(line[0]) + '</span><b>' + esc(line[1]) + '</b></div>';
            }).join('') +
            '</section>';
    }

    function renderGuarantorDetail(account, ledger) {
        var pack = packOf(ledger);
        if (!pack || !account || pack.order.guarantorStoreCode !== account.code) {
            return '<div class="rbt-h5-empty">在保需求不存在</div>';
        }
        var order = pack.order;
        var book = pack.book || {};
        var status = statusText(pack);
        var tickets = (pack.tickets || []).slice().reverse();
        var daily = payApi() && typeof payApi().payDailyRows === 'function' ? payApi().payDailyRows(order.ledger) : [];
        var compensateRows = daily.filter(function (row) { return row && row.kind === 'compensate'; });
        return '<section class="rbt-bill__head">' +
            '<div class="rbt-bill__top"><span class="rbt-bill__code">' + esc(order.ledger) + '</span><span class="rbt-bill__tag">' + esc(status) + '</span></div>' +
            '<p class="rbt-bill__label">当前欠款</p>' +
            '<p class="rbt-bill__amt">' + money(book.arrears) + '</p>' +
            '<div class="rbt-bill__stats">' +
            '<div><span>累计还款</span><b>' + yuan(book.repaid) + '</b></div>' +
            '<div><span>连续未还清</span><b>' + esc(String(book.streak || 0)) + ' 天</b></div>' +
            '</div></section>' +
            '<section class="rbt-bill__sheet">' +
            '<div class="rbt-bill__line"><span>被担保门店</span><b>' + esc((order.storeName || '—') + '（' + (order.storeCode || '—') + '）') + '</b></div>' +
            '<div class="rbt-bill__line"><span>担保门店</span><b>' + esc((order.guarantorStoreName || '—') + '（' + (order.guarantorStoreCode || '—') + '）') + '</b></div>' +
            '<div class="rbt-bill__line"><span>需求单号</span><b>' + esc(order.code || '—') + '</b></div>' +
            '<div class="rbt-bill__line"><span>贸易商</span><b>' + esc(order.traderName || '—') + '</b></div>' +
            '<div class="rbt-bill__line"><span>应付总额</span><b>' + yuan(order.amount) + '</b></div>' +
            '<div class="rbt-bill__line"><span>剩余应付金额</span><b>' + yuan(book.remain) + '</b></div>' +
            '</section>' +
            '<section class="rbt-bill__sheet">' +
            '<div class="rbt-bill__line"><span>当前代偿单</span><b>' + esc(pack.ticket ? pack.ticket.id : '未生成') + '</b></div>' +
            ticketLines(pack.ticket) +
            '</section>' +
            '<section class="rbt-bill__sheet">' +
            (tickets.length
                ? tickets.map(function (ticket) {
                    return '<div class="rbt-bill__line"><span>' + esc(ticket.id) + '</span><b>' + esc(ticket.status) + ' · ' + yuan(ticket.amount) + '</b></div>';
                }).join('')
                : '<p class="rbt-bill__empty">暂无代偿记录</p>') +
            '</section>' +
            (compensateRows.length
                ? '<section class="rbt-bill__sheet">' + compensateRows.map(function (row) {
                    return '<div class="rbt-bill__line"><span>' + esc(row.date) + ' 担保代偿</span><b>' + yuan(row.actual) + '</b></div>';
                }).join('') + '</section>'
                : '');
    }

    function packForDemand(item) {
        if (!item) return null;
        return packOf(item.ledger || item.code);
    }

    function guaranteedPayRows(account) {
        return guaranteedPacks(account).map(function (pack) {
            var order = pack.order;
            var book = pack.book || {};
            return {
                overlay: true,
                code: order.code,
                ledger: order.ledger,
                storeName: order.storeName,
                amount: order.amount,
                repaid: book.repaid,
                remain: book.remain,
                arrears: book.arrears,
                streak: book.streak,
                status: statusText(pack),
                ticketId: pack.ticket ? pack.ticket.id : ''
            };
        });
    }

    function renderGuaranteedPayRows(account) {
        return guaranteedPayRows(account).map(function (row) {
            return '<button type="button" class="rbt-pay__row" data-gua-pay="' + esc(row.ledger) + '">' +
                '<span class="rbt-pay__main">' +
                '<span class="rbt-pay__head"><span class="rbt-pay__title">' + esc(row.ledger) + ' · ' + esc(row.code) + '</span>' +
                '<span class="rbt-pay__phase' + statusClass(row.status) + '">' + esc(row.status) + '</span></span>' +
                '<span class="rbt-pay__sum">累计还款 ' + yuan(row.repaid) + ' · 欠款 ' + yuan(row.arrears) + '</span>' +
                '<span class="rbt-pay__sum">剩余应付金额 ' + yuan(row.remain) + ' · 连续未还清 ' + esc(String(row.streak || 0)) + ' 天</span>' +
                (row.ticketId ? '<span class="rbt-pay__latest">代偿单号 ' + esc(row.ticketId) + '</span>' : '') +
                '</span>' + chevron() + '</button>';
        }).join('');
    }

    function renderGuaranteedBill(account, ledger) {
        var pack = packOf(ledger);
        if (!pack || !account || pack.order.storeCode !== account.code) {
            return '<div class="rbt-h5-empty">付款明细不存在</div>';
        }
        var order = pack.order;
        var book = pack.book || {};
        var status = statusText(pack);
        var daily = payApi() && typeof payApi().payDailyRows === 'function' ? payApi().payDailyRows(order.ledger) : [];
        return '<section class="rbt-bill__head">' +
            '<div class="rbt-bill__top"><span class="rbt-bill__code">' + esc(order.ledger) + '</span><span class="rbt-bill__tag">' + esc(status) + '</span></div>' +
            '<p class="rbt-bill__label">欠款</p>' +
            '<p class="rbt-bill__amt">' + money(book.arrears) + '</p>' +
            '<div class="rbt-bill__stats">' +
            '<div><span>累计还款</span><b>' + yuan(book.repaid) + '</b></div>' +
            '<div><span>剩余应付金额</span><b>' + yuan(book.remain) + '</b></div>' +
            '</div></section>' +
            '<section class="rbt-bill__sheet">' +
            '<div class="rbt-bill__line"><span>需求单号</span><b>' + esc(order.code || '—') + '</b></div>' +
            '<div class="rbt-bill__line"><span>担保门店</span><b>' + esc((order.guarantorStoreName || '—') + '（' + (order.guarantorStoreCode || '—') + '）') + '</b></div>' +
            '<div class="rbt-bill__line"><span>贸易商</span><b>' + esc(order.traderName || '—') + '</b></div>' +
            '<div class="rbt-bill__line"><span>应付总额</span><b>' + yuan(order.amount) + '</b></div>' +
            '<div class="rbt-bill__line"><span>连续未还清</span><b>' + esc(String(book.streak || 0)) + ' 天</b></div>' +
            '<div class="rbt-bill__line"><span>代偿状态</span><b>' + esc(status) + '</b></div>' +
            ticketLines(pack.ticket) +
            '</section>' +
            '<section class="rbt-bill__sheet">' +
            (daily.length
                ? daily.map(function (row) {
                    var payWay = row.payWay || '自动扣款';
                    return '<div class="rbt-bill__line"><span>' + esc(row.date) + ' · ' + esc(payWay) + '</span><b>应付 ' + yuan(row.due) + ' · 实付 ' + (row.actual === '' || row.actual == null ? '—' : yuan(row.actual)) + '</b></div>';
                }).join('')
                : '<p class="rbt-bill__empty">暂无每日付款</p>') +
            '</section>';
    }

    function guaranteedLines(item) {
        if (!item || !item.guarantorStoreCode) return [];
        var pack = packForDemand(item);
        var lines = [
            ['担保门店', (item.guarantorStoreName || '—') + '（' + item.guarantorStoreCode + '）']
        ];
        if (pack) {
            lines.push(['欠款', yuan(pack.book && pack.book.arrears)]);
            lines.push(['连续未还清', String((pack.book && pack.book.streak) || 0) + ' 天']);
            lines.push(['代偿状态', statusText(pack)]);
            if (pack.ticket) {
                lines.push(['代偿单号', pack.ticket.id]);
                lines.push(['代偿金额', yuan(pack.ticket.amount)]);
            }
        } else {
            lines.push(['代偿状态', '未生成']);
        }
        return lines;
    }

    global.RbtH5StoreGuarantee = {
        isGuarantorStore: isGuarantorStore,
        isGuaranteedStore: isGuaranteedStore,
        roleText: roleText,
        renderGuarantorHome: renderGuarantorHome,
        renderGuarantorDemand: renderGuarantorDemand,
        renderGuarantorTicket: renderGuarantorTicket,
        renderGuarantorDetail: renderGuarantorDetail,
        renderGuaranteedPayRows: renderGuaranteedPayRows,
        renderGuaranteedBill: renderGuaranteedBill,
        guaranteedPayRows: guaranteedPayRows,
        guaranteedLines: guaranteedLines
    };
})(window);
