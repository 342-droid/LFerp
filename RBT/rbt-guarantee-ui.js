/* 把担保还款演示挂到允许改动的页面。需求单、交易单、产品配置、准入、商品包不接入。 */
(function () {
    var api = window.RbtGuaranteePay;
    if (!api) return;

    function pageName() {
        var path = (window.location.pathname || '').replace(/\\/g, '/');
        return ((path.split('/').pop() || '').split('?')[0] || '').replace(/\.html$/i, '');
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function yuan(value) {
        return value == null || value === '' ? '—' : ('¥' + value);
    }

    function tag(text, tone) {
        return '<span class="rbt-gua-tag' + (tone ? ' is-' + tone : '') + '">' + esc(text) + '</span>';
    }

    function ticketTone(status) {
        if (status === '已代偿') return 'ok';
        if (status === '异常付款' || status === '已驳回') return 'bad';
        if (status === '待审批' || status === '待结款') return 'warn';
        return '';
    }

    function ensureCss() {
        if (document.getElementById('rbtGuaCss')) return;
        var link = document.createElement('link');
        link.id = 'rbtGuaCss';
        link.rel = 'stylesheet';
        link.href = '../css/lf-rbt-guarantee.css?v=20261228-gua-align';
        document.head.appendChild(link);
    }

    function hostMain() {
        return document.querySelector('main.main-content') || document.querySelector('.main-content');
    }

    function insertPanel(html) {
        var main = hostMain();
        if (!main) return null;
        var old = document.getElementById('rbtGuaPanel');
        if (old) old.remove();
        var wrap = document.createElement('div');
        wrap.id = 'rbtGuaPanel';
        wrap.innerHTML = html;
        var divider = main.querySelector('.content-divider');
        if (divider && divider.nextSibling) main.insertBefore(wrap, divider.nextSibling);
        else main.insertBefore(wrap, main.firstChild);
        return wrap;
    }

    function field(label, value) {
        return '<div class="supplier-detail-cell"><div class="supplier-detail-cell__label">' + esc(label) +
            '</div><div class="supplier-detail-cell__body">' + esc(value) + '</div></div>';
    }

    function closeDrawer() {
        document.querySelectorAll('[data-rbt-gua-drawer]').forEach(function (node) { node.remove(); });
    }

    function openDrawer(title, bodyHtml, footHtml) {
        closeDrawer();
        ensureCss();
        var backdrop = document.createElement('div');
        backdrop.className = 'store-drawer-backdrop';
        backdrop.setAttribute('data-rbt-gua-drawer', '1');
        backdrop.setAttribute('data-gua-close', '1');
        var drawer = document.createElement('aside');
        drawer.className = 'store-drawer store-drawer--interactive';
        drawer.setAttribute('data-rbt-gua-drawer', '1');
        drawer.setAttribute('role', 'dialog');
        drawer.setAttribute('aria-modal', 'true');
        drawer.setAttribute('aria-label', title);
        drawer.innerHTML =
            '<div class="store-drawer__header"><h2 class="store-drawer__title">' + esc(title) + '</h2>' +
            '<button type="button" class="store-drawer__close" data-gua-close aria-label="关闭">&times;</button></div>' +
            '<div class="store-drawer__body"><div class="rbt-day-sheet">' + bodyHtml + '</div></div>' +
            (footHtml ? '<div class="store-drawer__footer">' + footHtml + '</div>' : '');
        document.body.appendChild(backdrop);
        document.body.appendChild(drawer);
        backdrop.addEventListener('click', closeDrawer);
        drawer.querySelectorAll('[data-gua-close]').forEach(function (btn) {
            btn.addEventListener('click', closeDrawer);
        });
        return drawer;
    }

    function packOf(code) {
        if (!code) return null;
        return api.snapshot().orders.filter(function (item) {
            return item.order.code === code || item.order.ledger === code;
        })[0] || null;
    }

    function ticketPack(id) {
        if (!id) return null;
        var snap = api.snapshot();
        var ticket = (snap.tickets || []).filter(function (item) { return item && item.id === id; })[0];
        if (ticket) {
            var pack = packOf(ticket.ledger) || packOf(ticket.demandCode);
            if (pack) pack.ticket = ticket;
            return pack;
        }
        return packOf(id);
    }

    function toast(text, type) {
        if (typeof window.showToast === 'function') window.showToast(text, type || 'success');
    }

    function ticketFactsHtml(pack) {
        var order = pack.order;
        var ticket = pack.ticket || {};
        var book = pack.book || {};
        return '<div class="supplier-detail-grid">' +
            field('代偿单号', ticket.id) +
            field('状态', ticket.status) +
            field('付款单号', order.ledger) +
            field('需求单号', order.code) +
            field('被担保门店', (order.storeName || '—') + '（' + (order.storeCode || '—') + '）') +
            field('担保门店', (order.guarantorStoreName || '—') + '（' + (order.guarantorStoreCode || '—') + '）') +
            field('贸易商', order.traderName) +
            field('代偿金额', yuan(ticket.amount)) +
            field('连续未还清', (ticket.streak != null ? ticket.streak : book.streak) + ' 天') +
            field('当前欠款', yuan(book.arrears)) +
            field('审批记录', showText(ticket.approver)) +
            field('审批时间', showText(ticket.approvedAt)) +
            field('驳回理由', showText(ticket.rejectReason)) +
            field('划款结果', showText(ticket.failReason || ticket.closeReason || ticket.payResult)) +
            field('生成时间', showText(ticket.createdAt)) +
            '</div>';
    }

    /* 代偿单详情单独打开。付款详情仍从付款单号进入。 */
    function openTicketDetail(id, options) {
        var pack = ticketPack(id);
        if (!pack || !pack.ticket) return;
        var ticket = pack.ticket;
        var approve = !!(options && options.approve);
        var foot = '';
        /* 审批页详情按状态出按钮：待审批进审核，异常付款可再结款，终态只关闭。 */
        if (approve && ticket.status === '待审批') {
            foot = '<button type="button" class="btn btn-secondary" data-gua-close>关闭</button>' +
                '<button type="button" class="btn btn-primary" data-gua-audit="' + esc(ticket.id) + '">审核</button>';
        } else if (approve && ticket.status === '异常付款') {
            foot = '<button type="button" class="btn btn-secondary" data-gua-close>关闭</button>' +
                '<button type="button" class="btn btn-primary" data-gua-pay="' + esc(ticket.id) + '">划给贸易商</button>';
        } else if (approve) {
            foot = '<button type="button" class="btn btn-secondary" data-gua-close>关闭</button>';
        }
        var drawer = openDrawer('代偿单详情',
            '<div class="supplier-detail-section-title">代偿单</div>' +
            ticketFactsHtml(pack) +
            '<div class="supplier-detail-section-title">关联付款</div>' +
            '<div class="supplier-detail-grid">' +
            field('应付总额', yuan(pack.order.amount)) +
            field('累计还款', yuan(pack.book.repaid)) +
            field('剩余应付', yuan(pack.book.remain)) +
            field('触发结果', typeof api.triggerOf === 'function' ? api.triggerOf(pack, api.readConfig()) : '—') +
            field('偿还情况', repaySituation(pack)) +
            '</div>' +
            '<p class="rbt-gua-panel__tip"><button type="button" class="rbt-gua-btn" data-gua-pay-detail="' + esc(pack.order.ledger) + '">查看付款详情</button></p>' +
            auditPanelHtml(ticket, false),
            foot);
        var payBtn = drawer.querySelector('[data-gua-pay-detail]');
        if (payBtn) {
            payBtn.addEventListener('click', function () {
                openDetail(payBtn.getAttribute('data-gua-pay-detail'));
            });
        }
        var auditBtn = drawer.querySelector('[data-gua-audit]');
        var payTicketBtn = drawer.querySelector('[data-gua-pay]');
        if (auditBtn) auditBtn.addEventListener('click', function () {
            openAudit(ticket.id, options && options.onDone);
        });
        if (payTicketBtn) payTicketBtn.addEventListener('click', function () {
            openConfirm('pay', ticket.id, options && options.onDone);
        });
    }

    /* 待审批进入审核页，页内操作取消、通过、驳回。驳回原因必填，通过原因选填，最多100字。 */
    function openAudit(id, onDone) {
        var pack = ticketPack(id);
        if (!pack || !pack.ticket) return;
        if (pack.ticket.status !== '待审批') {
            toast('当前状态不能审批', 'error');
            return;
        }
        var drawer = openDrawer('审核',
            '<div class="mdm-biz-tip" role="note">通过后自动结款给贸易商。余额不足时整笔失败，记异常付款。驳回后欠款仍留在付款单，本次不结款。</div>' +
            '<div class="supplier-detail-section-title">代偿单</div>' +
            ticketFactsHtml(pack) +
            auditPanelHtml(pack.ticket, true),
            '<button type="button" class="btn btn-secondary" data-gua-close>取消</button>' +
            '<button type="button" class="btn is-danger" data-gua-reject>驳回</button>' +
            '<button type="button" class="btn btn-primary" data-gua-pass>通过</button>');
        drawer.querySelector('[data-gua-pass]').addEventListener('click', function () {
            var issue = api.approveTicket(id, true, readAuditOpinion(drawer));
            if (issue) {
                toast(issue, 'error');
                return;
            }
            var passToast = passSettleToast(id);
            toast(passToast.text, passToast.type);
            closeDrawer();
            if (typeof onDone === 'function') onDone();
        });
        drawer.querySelector('[data-gua-reject]').addEventListener('click', function () {
            var reason = readAuditOpinion(drawer);
            if (!reason) {
                toast('请填写驳回原因', 'error');
                var reasonNode = drawer.querySelector('[data-audit-opinion]');
                if (reasonNode) reasonNode.focus();
                return;
            }
            var issue = api.approveTicket(id, false, reason);
            if (issue) {
                toast(issue, 'error');
                return;
            }
            toast('已驳回', 'success');
            closeDrawer();
            if (typeof onDone === 'function') onDone();
        });
    }

    function auditLogsOf(ticket) {
        if (ticket && Array.isArray(ticket.auditLogs) && ticket.auditLogs.length) return ticket.auditLogs;
        if (!ticket || ticket.status === '待审批' || (!ticket.approver && !ticket.approvedAt)) return [];
        return [{
            node: '担保代偿审批',
            reviewer: ticket.approver || '—',
            time: ticket.approvedAt || '—',
            result: ticket.status === '已驳回' ? '驳回' : '通过',
            reason: ticket.rejectReason || ticket.passReason || ''
        }];
    }

    /* 审核记录和审核意见对齐审核中心：驳回原因必填，通过原因选填，最多100字。 */
    function auditPanelHtml(ticket, editable) {
        var logs = auditLogsOf(ticket);
        var body = '';
        if (!logs.length) {
            body = '<div class="audit-empty-note">暂无审核记录</div>';
        } else {
            body = '<table class="audit-log-table"><thead><tr><th>审核环节</th><th>审核人</th><th>审核时间</th><th>审核结果</th><th>原因</th></tr></thead><tbody>' +
                logs.map(function (log) {
                    return '<tr><td>' + esc(log.node || '—') + '</td><td>' + esc(log.reviewer || '—') +
                        '</td><td>' + esc(log.time || '—') + '</td><td>' + esc(log.result || '—') +
                        '</td><td>' + esc(log.reason || '—') + '</td></tr>';
                }).join('') +
                '</tbody></table>';
        }
        var html = '<div class="supplier-detail-section-title">审核记录</div>' + body;
        if (editable) {
            html += '<div class="supplier-detail-section-title">审核意见</div>' +
                '<p class="audit-reason-hint">驳回原因必填，通过原因选填，最多100字</p>' +
                '<textarea class="erp-textarea" data-audit-opinion maxlength="100" rows="3" placeholder="驳回时必填；通过时选填，最多100字"></textarea>';
        }
        return html;
    }

    function readAuditOpinion(root) {
        var node = root && root.querySelector('[data-audit-opinion]');
        return node ? String(node.value || '').trim().slice(0, 100) : '';
    }

    function passSettleToast(id) {
        var pack = ticketPack(id);
        var ticket = pack && pack.ticket;
        if (ticket && ticket.status === '已代偿') return { text: '已通过，已结款给贸易商', type: 'success' };
        if (ticket && ticket.status === '异常付款') {
            return { text: '已通过，' + (ticket.failReason || '结款失败') + '，已报异常', type: 'error' };
        }
        return { text: '已通过', type: 'success' };
    }

    function confirmCopy(kind) {
        if (kind === 'pass') {
            return { title: '确认通过', action: '确认通过', tip: '通过后自动结款给贸易商。余额不足时整笔失败，记异常付款。' };
        }
        if (kind === 'reject') {
            return { title: '确认驳回', action: '确认驳回', tip: '驳回后欠款仍留在付款单，本次不结款。' };
        }
        return { title: '确认划给贸易商', action: '确认结款', tip: '确认后由担保门店付给贸易商。余额不足时整笔失败，记异常付款。' };
    }

    /* 通过、驳回、划款都先进入确认页，确认后才改代偿单状态。 */
    function openConfirm(kind, id, onDone) {
        var pack = ticketPack(id);
        if (!pack || !pack.ticket) return;
        var copy = confirmCopy(kind);
        var drawer = openDrawer(copy.title,
            '<div class="mdm-biz-tip" role="note">' + copy.tip + '</div>' +
            '<div class="supplier-detail-section-title">代偿单</div>' +
            ticketFactsHtml(pack),
            '<button type="button" class="btn btn-secondary" data-gua-close>取消</button>' +
            '<button type="button" class="btn btn-primary" data-gua-confirm>' + copy.action + '</button>');
        drawer.querySelector('[data-gua-confirm]').addEventListener('click', function () {
            var issue = '';
            if (kind === 'pay') issue = api.payTicket(id);
            else issue = api.approveTicket(id, kind === 'pass');
            if (issue) {
                toast(issue, 'error');
                return;
            }
            if (kind === 'pass') {
                var passToast = passSettleToast(id);
                toast(passToast.text, passToast.type);
            } else {
                toast(kind === 'pay' ? '代偿已结款给贸易商' : '已驳回', 'success');
            }
            closeDrawer();
            if (typeof onDone === 'function') onDone();
        });
    }

    function showText(value) {
        return value == null || String(value).trim() === '' ? '—' : String(value);
    }

    /* 偿还情况看担保门店有没有把这张付款单的欠款付给贸易商。追偿不在平台划回。 */
    function repaySituation(pack) {
        var ticket = pack && pack.ticket;
        if (!ticket) return '尚未代偿';
        if (ticket.status === '已代偿') return '担保门店已偿还欠款 ' + yuan(ticket.amount);
        if (ticket.status === '已关闭') return (ticket.closeReason || '代偿单已关闭') + '，未发生代偿偿还';
        if (ticket.status === '已驳回') return '代偿已驳回' + (ticket.rejectReason ? '：' + ticket.rejectReason : '') + '，欠款仍留在付款单';
        if (ticket.status === '异常付款') return (ticket.failReason || '偿还失败') + '，欠款不变';
        return '待担保门店偿还欠款';
    }

    function effectiveCfg(item, pack) {
        var target = (pack && pack.order) || item;
        if (api && typeof api.configFor === 'function') return api.configFor(target);
        return api.readConfig();
    }

    function sourceLabel(cfg) {
        if (cfg && cfg.source === '独立') return (cfg.productName || '该产品') + '独立';
        return '通用阈值';
    }

    function guaranteeSectionHtml(item) {
        var code = '';
        var ledger = '';
        var guarantorName = '';
        var guarantorCode = '';
        if (typeof item === 'string') {
            code = item;
        } else if (item) {
            code = item.code || '';
            ledger = item.ledger || '';
            guarantorName = item.guarantorStoreName || '';
            guarantorCode = item.guarantorStoreCode || '';
        }
        var pack = packOf(ledger) || packOf(code);
        if (pack) {
            guarantorName = pack.order.guarantorStoreName || guarantorName;
            guarantorCode = pack.order.guarantorStoreCode || guarantorCode;
        }
        var cfg = effectiveCfg(typeof item === 'string' ? { code: item, ledger: ledger, installmentCode: pack && pack.order && pack.order.installmentCode } : item, pack);
        var ticket = pack && pack.ticket;
        var book = pack && pack.book;
        var hasGuarantee = !!(pack || guarantorName || guarantorCode);
        var trigger = pack && typeof api.triggerOf === 'function'
            ? api.triggerOf(pack, api.readConfig())
            : '—';
        /* 付款详情始终带担保代偿。没有担保门店、也没有代偿单时，字段留空。 */
        return '<div class="supplier-detail-section-title">担保代偿</div>' +
            '<div class="supplier-detail-grid">' +
            field('生效规则', hasGuarantee ? sourceLabel(cfg) : '—') +
            field('连续未还清天数', hasGuarantee ? (cfg.streakDays + ' 天') : '—') +
            field('欠款金额', hasGuarantee ? yuan(api.money ? api.money(cfg.triggerAmount) : Number(cfg.triggerAmount).toFixed(2)) : '—') +
            field('条件关系', hasGuarantee ? (cfg.triggerJoin || '或') : '—') +
            field('连续自动代偿后人工审核', hasGuarantee ? (cfg.manualAfterAuto ? '开' : '关') : '—') +
            field('连续自动代偿次数', hasGuarantee ? (cfg.manualAfterAuto ? (cfg.autoTimes + ' 次') : '—') : '—') +
            field('当前连续未还清', book ? (book.streak + ' 天') : '—') +
            field('当前欠款', book ? yuan(book.arrears) : '—') +
            field('触发结果', hasGuarantee ? trigger : '—') +
            field('代偿单号', ticket ? ticket.id : (hasGuarantee ? '未生成' : '—')) +
            field('代偿单状态', ticket ? ticket.status : '—') +
            field('代偿金额', ticket ? yuan(ticket.amount) : '—') +
            field('审批记录', ticket ? showText(ticket.approver) : '—') +
            field('驳回理由', ticket ? showText(ticket.rejectReason) : '—') +
            field('划款结果', ticket ? showText(ticket.failReason || ticket.closeReason || ticket.payResult) : '—') +
            field('偿还情况', pack ? repaySituation(pack) : '—') +
            '</div>';
    }

    function ticketResultText(ticket) {
        if (!ticket) return '—';
        return showText(ticket.failReason || ticket.closeReason || ticket.payResult);
    }

    function paidAmountOf(tickets) {
        var total = 0;
        (tickets || []).forEach(function (ticket) {
            if (ticket && ticket.status === '已代偿') total += Number(ticket.amount) || 0;
        });
        return total;
    }

    /* 付款详情独立页签：代偿汇总看整张付款单，代偿明细列出每一次代偿记录。 */
    function guaranteePanelHtml(item) {
        var code = '';
        var ledger = '';
        var guarantorName = '';
        var guarantorCode = '';
        if (item) {
            code = item.code || '';
            ledger = item.ledger || '';
            guarantorName = item.guarantorStoreName || '';
            guarantorCode = item.guarantorStoreCode || '';
        }
        var pack = packOf(ledger) || packOf(code);
        if (pack) {
            guarantorName = pack.order.guarantorStoreName || guarantorName;
            guarantorCode = pack.order.guarantorStoreCode || guarantorCode;
        }
        var cfg = effectiveCfg(item, pack);
        var book = pack && pack.book;
        var tickets = (pack && pack.tickets) || [];
        var hasGuarantee = !!(pack || guarantorName || guarantorCode);
        var trigger = pack && typeof api.triggerOf === 'function'
            ? api.triggerOf(pack, api.readConfig())
            : '—';
        var pending = tickets.filter(function (ticket) {
            return ticket && (ticket.status === '待审批' || ticket.status === '待结款' || ticket.status === '异常付款');
        }).length;
        var summaryHead = '<tr>' +
            '<th>担保门店</th><th class="is-money">当前欠款</th><th>当前连续未还清</th><th>触发结果</th>' +
            '<th>代偿笔数</th><th class="is-money">已代偿金额</th><th>待处理笔数</th>' +
            '<th>生效规则</th><th>连续未还清天数</th><th class="is-money">欠款金额</th><th>条件关系</th><th>连续自动代偿后人工审核</th><th>连续自动代偿次数</th>' +
            '</tr>';
        var summaryBody = '<tr>' +
            '<td>' + esc(hasGuarantee ? ((guarantorName || '—') + (guarantorCode ? '（' + guarantorCode + '）' : '')) : '—') + '</td>' +
            '<td class="is-money">' + (book ? yuan(book.arrears) : '—') + '</td>' +
            '<td>' + (book ? (book.streak + ' 天') : '—') + '</td>' +
            '<td>' + esc(hasGuarantee ? trigger : '—') + '</td>' +
            '<td>' + (hasGuarantee ? String(tickets.length) : '—') + '</td>' +
            '<td class="is-money">' + (hasGuarantee ? yuan(api.money ? api.money(paidAmountOf(tickets)) : paidAmountOf(tickets).toFixed(2)) : '—') + '</td>' +
            '<td>' + (hasGuarantee ? String(pending) : '—') + '</td>' +
            '<td>' + (hasGuarantee ? esc(sourceLabel(cfg)) : '—') + '</td>' +
            '<td>' + (hasGuarantee ? (cfg.streakDays + ' 天') : '—') + '</td>' +
            '<td class="is-money">' + (hasGuarantee ? yuan(api.money ? api.money(cfg.triggerAmount) : Number(cfg.triggerAmount).toFixed(2)) : '—') + '</td>' +
            '<td>' + (hasGuarantee ? esc(cfg.triggerJoin || '或') : '—') + '</td>' +
            '<td>' + (hasGuarantee ? (cfg.manualAfterAuto ? '开' : '关') : '—') + '</td>' +
            '<td>' + (hasGuarantee ? (cfg.manualAfterAuto ? (cfg.autoTimes + ' 次') : '—') : '—') + '</td>' +
            '</tr>';
        var detailHead = '<tr>' +
            '<th>代偿单号</th><th>状态</th><th class="is-money">代偿金额</th><th>连续未还清</th>' +
            '<th>生成时间</th><th>审批记录</th><th>驳回理由</th><th>划款结果</th>' +
            '</tr>';
        var detailBody = tickets.length
            ? tickets.map(function (ticket) {
                return '<tr>' +
                    '<td>' + esc(ticket.id) + '</td>' +
                    '<td>' + esc(ticket.status || '—') + '</td>' +
                    '<td class="is-money">' + yuan(ticket.amount) + '</td>' +
                    '<td>' + (ticket.streak != null ? ticket.streak + ' 天' : '—') + '</td>' +
                    '<td>' + esc(showText(ticket.createdAt)) + '</td>' +
                    '<td>' + esc(showText(ticket.approver)) + '</td>' +
                    '<td>' + esc(showText(ticket.rejectReason)) + '</td>' +
                    '<td>' + esc(ticketResultText(ticket)) + '</td>' +
                    '</tr>';
            }).join('')
            : '<tr><td class="is-empty" colspan="8">暂无代偿记录</td></tr>';
        return '<div class="supplier-detail-tab">' +
            '<div class="supplier-detail-section-title">代偿汇总</div>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + summaryHead +
            '</thead><tbody>' + summaryBody + '</tbody></table></div>' +
            '<div class="supplier-detail-section-title">代偿明细</div>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + detailHead +
            '</thead><tbody>' + detailBody + '</tbody></table></div>' +
            '</div>';
    }

    function openDetail(code) {
        var item = typeof api.payDemandItem === 'function' ? api.payDemandItem(code) : null;
        if (!item) return;
        if (window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
            window.RbtDemandDetail.open(item, { performance: true });
        }
    }

    function openDailyDetail(row) {
        if (!row) return;
        openDrawer('付款明细',
            '<div class="supplier-detail-grid">' +
            field('日期', row.date) +
            field('付款子单号', row.payNo) +
            field('结款状态', row.settleStatus) +
            field('付款单号', row.ledger) +
            field('需求单号', row.demandCode) +
            field('产品', row.installmentName) +
            field('门店', (row.storeName || '—') + '（' + (row.storeCode || '—') + '）') +
            field('担保门店', (row.guarantorStoreName || row.guarantorStoreCode || '—') + (row.guarantorStoreName && row.guarantorStoreCode ? '（' + row.guarantorStoreCode + '）' : '')) +
            field('付款方', row.payerName) +
            field('收款方名称', row.payeeName) +
            field('支付方式', row.payWay) +
            field('还款方式', row.repayLabel) +
            field('应付', yuan(row.due)) +
            field('实付', yuan(row.actual)) +
            field('欠款', yuan(row.arrears)) +
            '</div>');
    }

    var payFilter = { ledger: '', code: '', storeName: '', ticketStatus: '' };

    function includesText(value, query) {
        if (!query) return true;
        return String(value == null ? '' : value).toLowerCase().indexOf(String(query).trim().toLowerCase()) >= 0;
    }

    function matchPayFilter(pack) {
        var order = pack.order;
        var ticket = pack.ticket;
        if (!includesText(order.ledger, payFilter.ledger)) return false;
        if (!includesText(order.code, payFilter.code)) return false;
        if (!includesText(order.storeName, payFilter.storeName) && !includesText(order.storeCode, payFilter.storeName) &&
            !includesText(order.guarantorStoreName, payFilter.storeName) && !includesText(order.guarantorStoreCode, payFilter.storeName)) return false;
        if (payFilter.ticketStatus === '未触发') return !ticket;
        if (payFilter.ticketStatus) return !!(ticket && ticket.status === payFilter.ticketStatus);
        return true;
    }

    function orderTable(snap) {
        var list = snap.orders.filter(matchPayFilter);
        var rows = list.map(function (pack) {
            var order = pack.order;
            var book = pack.book;
            var ticket = pack.ticket;
            return '<tr>' +
                '<td><button type="button" class="rbt-gua-btn" data-gua-detail="' + esc(order.ledger) + '">' + esc(order.ledger) + '</button></td>' +
                '<td>' + esc(order.code) + '</td>' +
                '<td>' + esc(order.storeName) + '</td>' +
                '<td>' + esc(order.guarantorStoreName) + '</td>' +
                '<td>' + esc(order.repayLabel) + '</td>' +
                '<td>' + esc(order.scene || '—') + '</td>' +
                '<td class="is-money">' + yuan(order.amount) + '</td>' +
                '<td class="is-money">' + yuan(book.repaid) + '</td>' +
                '<td class="is-money">' + yuan(book.arrears) + '</td>' +
                '<td>' + book.streak + ' 天</td>' +
                '<td>' + (ticket ? tag(ticket.status, ticketTone(ticket.status)) : '—') + '</td>' +
                '</tr>';
        }).join('');
        if (!rows) rows = '<tr><td class="is-empty" colspan="11">暂无担保付款单</td></tr>';
        return '<table class="rbt-gua-table"><thead><tr>' +
            '<th>付款单号</th><th>需求单号</th><th>被担保门店</th><th>担保门店</th><th>还款方式</th><th>演示场景</th>' +
            '<th>应付总额</th><th>累计还款</th><th>欠款</th><th>连续未还清</th><th>代偿</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table>';
    }

    function payFilterHtml() {
        var statuses = ['未触发', '待审批', '待结款', '已代偿', '已驳回', '异常付款', '已关闭'];
        return '<div class="rbt-gua-search">' +
            '<label>付款单号<input class="erp-input" id="guaPayLedger" value="' + esc(payFilter.ledger) + '" placeholder="请输入"></label>' +
            '<label>需求单号<input class="erp-input" id="guaPayCode" value="' + esc(payFilter.code) + '" placeholder="请输入"></label>' +
            '<label>门店<input class="erp-input" id="guaPayStore" value="' + esc(payFilter.storeName) + '" placeholder="请输入"></label>' +
            '<label>代偿<select class="erp-select" id="guaPayTicket"><option value="">请选择</option>' +
            statuses.map(function (status) {
                return '<option value="' + esc(status) + '"' + (payFilter.ticketStatus === status ? ' selected' : '') + '>' + esc(status) + '</option>';
            }).join('') +
            '</select></label>' +
            '<div class="rbt-gua-ops"><button type="button" class="rbt-gua-btn is-primary" data-gua-search>查询</button>' +
            '<button type="button" class="rbt-gua-btn" data-gua-search-reset>重置</button></div></div>';
    }

    function readPayFilter() {
        payFilter.ledger = ((document.getElementById('guaPayLedger') || {}).value || '').trim();
        payFilter.code = ((document.getElementById('guaPayCode') || {}).value || '').trim();
        payFilter.storeName = ((document.getElementById('guaPayStore') || {}).value || '').trim();
        payFilter.ticketStatus = ((document.getElementById('guaPayTicket') || {}).value || '').trim();
    }

    function currentPayTab() {
        var params = new URLSearchParams(window.location.search || '');
        if (params.get('tab') === 'guarantee') return 'guarantee';
        if ((window.location.hash || '').replace('#', '') === 'guarantee') return 'guarantee';
        return 'pay';
    }

    function applyPayTab(tab) {
        var payPane = document.getElementById('rbtPerfApp');
        var guaPane = document.getElementById('rbtGuaPayPane');
        var tabs = document.querySelectorAll('#rbtPayTabs [data-pay-tab]');
        if (!payPane || !guaPane) return;
        payPane.hidden = tab !== 'pay';
        guaPane.hidden = tab !== 'guarantee';
        tabs.forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-pay-tab') === tab);
        });
        if (tab === 'guarantee') window.dispatchEvent(new Event('resize'));
    }

    function bindPayTabs() {
        var tabs = document.getElementById('rbtPayTabs');
        if (!tabs || tabs._guaBound) return;
        tabs._guaBound = true;
        tabs.addEventListener('click', function (event) {
            var btn = event.target.closest('[data-pay-tab]');
            if (!btn) return;
            var tab = btn.getAttribute('data-pay-tab');
            applyPayTab(tab);
            var next = tab === 'guarantee' ? '?tab=guarantee' : window.location.pathname;
            if (window.history && window.history.replaceState) {
                window.history.replaceState(null, '', next);
            }
        });
    }

    function currentDailyTab() {
        var params = new URLSearchParams(window.location.search || '');
        if (params.get('tab') === 'guarantee') return 'guarantee';
        if ((window.location.hash || '').replace('#', '') === 'guarantee') return 'guarantee';
        return 'daily';
    }

    function applyDailyTab(tab) {
        var dailyPane = document.getElementById('rbtDailyPane');
        var guaPane = document.getElementById('rbtGuaDailyPane');
        var tabs = document.querySelectorAll('#rbtDailyTabs [data-daily-tab]');
        if (!dailyPane || !guaPane) return;
        dailyPane.hidden = tab !== 'daily';
        guaPane.hidden = tab !== 'guarantee';
        tabs.forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-daily-tab') === tab);
        });
        if (tab === 'guarantee') window.dispatchEvent(new Event('resize'));
    }

    function bindDailyTabs() {
        var tabs = document.getElementById('rbtDailyTabs');
        if (!tabs || tabs._guaBound) return;
        tabs._guaBound = true;
        tabs.addEventListener('click', function (event) {
            var btn = event.target.closest('[data-daily-tab]');
            if (!btn) return;
            var tab = btn.getAttribute('data-daily-tab');
            applyDailyTab(tab);
            var next = tab === 'guarantee' ? '?tab=guarantee' : window.location.pathname;
            if (window.history && window.history.replaceState) {
                window.history.replaceState(null, '', next);
            }
        });
    }

    function ticketTable(snap, withOps, showClosed) {
        var rows = snap.tickets.filter(function (ticket) {
            return ticket && (showClosed || ticket.status !== '已关闭');
        }).map(function (ticket) {
            var ops = '';
            if (withOps && ticket.status === '待审批') {
                ops = '<div class="rbt-gua-ops"><button type="button" class="rbt-gua-btn is-primary" data-gua-approve="' + esc(ticket.id) + '">通过</button>' +
                    '<button type="button" class="rbt-gua-btn is-danger" data-gua-reject="' + esc(ticket.id) + '">驳回</button></div>';
            } else if (withOps && ticket.status === '异常付款') {
                ops = '<div class="rbt-gua-ops"><button type="button" class="rbt-gua-btn is-primary" data-gua-pay="' + esc(ticket.id) + '">划给贸易商</button></div>';
            }
            return '<tr><td>' + esc(ticket.id) + '</td><td>' + esc(ticket.ledger) + '</td><td>' + esc(ticket.demandCode) +
                '</td><td class="is-money">' + yuan(ticket.amount) + '</td><td>' + ticket.streak + ' 天</td><td>' +
                tag(ticket.status, ticketTone(ticket.status)) +
                '</td><td>' + esc(ticket.failReason || ticket.approver || '—') + '</td><td>' + ops + '</td></tr>';
        }).join('');
        if (!rows) rows = '<tr><td class="is-empty" colspan="8">暂无代偿单</td></tr>';
        return '<table class="rbt-gua-table"><thead><tr><th>代偿单号</th><th>付款单号</th><th>需求单号</th><th>代偿金额</th><th>连续未还清</th><th>状态</th><th>说明</th><th>操作</th></tr></thead><tbody>' +
            rows + '</tbody></table>';
    }

    function dailyTable(snap) {
        var rows = api.dailyRows().map(function (row) {
            return '<tr><td>' + esc(row.date) + '</td><td>' + esc(row.ledger) + '</td><td>' + esc(row.demandCode) + '</td><td>' + esc(row.payerName) +
                '</td><td>' + esc(row.payeeName) + '</td><td>' + esc(row.repayLabel) + '</td><td>' + esc(row.payWay) +
                '</td><td>' + esc(row.stage) + '</td><td class="is-money">' + yuan(row.due) +
                '</td><td class="is-money">' + yuan(row.actual) + '</td><td class="is-money">' + yuan(row.arrears) +
                '</td><td>' + esc(row.settleStatus) + '</td></tr>';
        }).join('');
        return '<table class="rbt-gua-table"><thead><tr><th>日期</th><th>付款单号</th><th>需求单号</th><th>付款方</th><th>收款方</th><th>还款方式</th><th>支付方式</th><th>阶段</th><th>应还</th><th>实还</th><th>欠款</th><th>结款状态</th></tr></thead><tbody>' +
            rows + '</tbody></table>';
    }

    function ledgerTable() {
        var rows = api.ledgerRows().map(function (row) {
            return '<tr><td>' + esc(row.code) + '</td><td>' + esc(row.ledger) + '</td><td>' + esc(row.demandCode) + '</td><td>' + esc(row.payerName) +
                '</td><td>' + esc(row.payeeName) + '</td><td class="is-money">' + yuan(row.amount) +
                '</td><td>' + esc(row.payWay) + '</td><td>' + esc(row.status) + '</td></tr>';
        }).join('');
        if (!rows) rows = '<tr><td class="is-empty" colspan="8">还没有代偿入账。审批通过并结款成功后，付款方记担保门店，收款方记贸易商。</td></tr>';
        return '<table class="rbt-gua-table"><thead><tr><th>台账号</th><th>付款单号</th><th>需求单号</th><th>付款方</th><th>收款方</th><th>金额</th><th>方式</th><th>状态</th></tr></thead><tbody>' +
            rows + '</tbody></table>';
    }

    function bindPanel(root) {
        if (!root) return;
        root.addEventListener('click', function (event) {
            var detail = event.target.closest('[data-gua-detail]');
            if (detail) {
                openDetail(detail.getAttribute('data-gua-detail'));
                return;
            }
            var approve = event.target.closest('[data-gua-approve]');
            if (approve) {
                api.approveTicket(approve.getAttribute('data-gua-approve'), true);
                render();
                return;
            }
            var reject = event.target.closest('[data-gua-reject]');
            if (reject) {
                api.approveTicket(reject.getAttribute('data-gua-reject'), false);
                render();
                return;
            }
            var pay = event.target.closest('[data-gua-pay]');
            if (pay) {
                var issue = api.payTicket(pay.getAttribute('data-gua-pay'));
                if (typeof window.showToast === 'function') {
                    window.showToast(issue || '代偿已结款给贸易商', issue ? 'error' : 'success');
                }
                render();
                return;
            }
            if (event.target.closest('[data-gua-reset]')) {
                api.resetDemo();
                render();
            }
            if (event.target.closest('[data-gua-search]')) {
                readPayFilter();
                render();
                return;
            }
            if (event.target.closest('[data-gua-search-reset]')) {
                payFilter = { ledger: '', code: '', storeName: '', ticketStatus: '' };
                render();
                return;
            }
            var manualSwitch = event.target.closest('[data-gua-manual-switch]');
            if (manualSwitch) {
                var on = manualSwitch.getAttribute('aria-pressed') !== 'true';
                setManualAfterAuto(on);
                return;
            }
            if (event.target.closest('[data-gua-cancel-config]')) {
                window.location.href = 'rbt_risk_abnormal.html';
                return;
            }
            var scopeBtn = event.target.closest('[data-gua-scope]');
            if (scopeBtn) {
                var nextScope = scopeBtn.getAttribute('data-gua-scope');
                if (nextScope === guaEditing) return;
                commitGuaEditing();
                guaEditing = nextScope;
                renderRiskConfig(api.snapshot());
                return;
            }
            if (event.target.closest('[data-gua-own]')) {
                if (guaEditing === '*') return;
                commitGuaEditing();
                var draftOwn = ensureGuaDraft();
                if (draftOwn.productRules[guaEditing]) delete draftOwn.productRules[guaEditing];
                else draftOwn.productRules[guaEditing] = {
                    streakDays: draftOwn.streakDays,
                    triggerAmount: draftOwn.triggerAmount,
                    triggerJoin: draftOwn.triggerJoin
                };
                renderRiskConfig(api.snapshot());
                return;
            }
            if (event.target.closest('[data-gua-save-config]')) {
                commitGuaEditing();
                var draft = ensureGuaDraft();
                var issue = triggerIssue(draft, '通用阈值：');
                if (!issue) {
                    var codes = Object.keys(draft.productRules || {});
                    for (var i = 0; i < codes.length; i++) {
                        issue = triggerIssue(draft.productRules[codes[i]], productTitle(codes[i]) + '：');
                        if (issue) break;
                    }
                }
                var switchBtn = document.getElementById('guaManualAfterAuto');
                var manualOn = !!(switchBtn && switchBtn.getAttribute('aria-pressed') === 'true');
                var timesInput = document.getElementById('guaAutoTimes');
                if (!issue && manualOn && (!timesInput || !/^\d+$/.test(String(timesInput.value).trim()) || Number(timesInput.value) < 1)) {
                    issue = '请填写连续自动代偿次数，须为大于 0 的整数';
                }
                if (issue) {
                    if (typeof window.showToast === 'function') window.showToast(issue, 'error');
                    return;
                }
                api.saveConfig({
                    streakDays: draft.streakDays,
                    triggerAmount: draft.triggerAmount,
                    triggerJoin: draft.triggerJoin,
                    manualAfterAuto: manualOn,
                    autoTimes: timesInput ? timesInput.value : draft.autoTimes,
                    productRules: draft.productRules
                });
                guaDraft = cloneGuaCfg(api.readConfig());
                if (typeof window.showToast === 'function') window.showToast('担保代偿配置已保存', 'success');
                render();
            }
        });
    }

    function watchTable(snap) {
        var rows = snap.orders.map(function (pack) {
            var order = pack.order;
            var book = pack.book;
            var hasTicket = pack.ticket && pack.ticket.status !== '已关闭';
            var closedTicket = pack.ticket && pack.ticket.status === '已关闭';
            var rule = typeof api.configFor === 'function' ? api.configFor(order, snap.config) : snap.config;
            var reached = typeof api.reachedTrigger === 'function' ? api.reachedTrigger(book, rule) : (book.streak >= rule.streakDays && Number(book.arrears) > 0);
            var triggerText = hasTicket ? '已生成代偿单' : (closedTicket ? '代偿单已关闭' : (reached ? '已达触发' : '未达触发'));
            var triggerTone = hasTicket || reached || closedTicket ? 'warn' : '';
            return '<tr>' +
                '<td>' + esc(order.ledger) + '</td>' +
                '<td>' + esc(order.code) + '</td>' +
                '<td>' + esc(order.storeName) + '</td>' +
                '<td>' + esc(order.guarantorStoreName) + '</td>' +
                '<td>' + esc(order.repayLabel) + '</td>' +
                '<td>' + esc(order.scene || '—') + '</td>' +
                '<td class="is-money">' + yuan(book.arrears) + '</td>' +
                '<td>' + book.streak + ' 天</td>' +
                '<td>' + tag(triggerText, triggerTone) + '</td>' +
                '<td>' + (pack.ticket ? tag(pack.ticket.status, ticketTone(pack.ticket.status)) : '—') + '</td>' +
                '</tr>';
        }).join('');
        return '<table class="rbt-gua-table"><thead><tr>' +
            '<th>付款单号</th><th>需求单号</th><th>被担保门店</th><th>担保门店</th><th>还款方式</th><th>演示场景</th>' +
            '<th>欠款</th><th>连续未还清</th><th>触发结果</th><th>代偿单</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table>';
    }

    function triggerTicketTable(snap) {
        var orderMap = {};
        snap.orders.forEach(function (pack) { orderMap[pack.order.ledger] = pack.order; });
        var rows = snap.tickets.filter(function (ticket) {
            return !!ticket;
        }).map(function (ticket) {
            var order = orderMap[ticket.ledger] || {};
            return '<tr><td>' + esc(ticket.id) + '</td><td>' + esc(ticket.ledger) + '</td><td>' + esc(ticket.demandCode) +
                '</td><td>' + esc(order.storeName || '—') + '</td><td>' + esc(order.guarantorStoreName || '—') +
                '</td><td class="is-money">' + yuan(ticket.amount) + '</td><td>' + ticket.streak + ' 天</td><td>' +
                tag(ticket.status, ticketTone(ticket.status)) +
                '</td><td>' + esc(ticket.approver || '—') + '</td><td>' + esc(ticket.failReason || ticket.closeReason || ticket.payResult || '—') + '</td></tr>';
        }).join('');
        if (!rows) rows = '<tr><td class="is-empty" colspan="10">暂无代偿单</td></tr>';
        return '<table class="rbt-gua-table"><thead><tr><th>代偿单号</th><th>付款单号</th><th>需求单号</th><th>被担保门店</th><th>担保门店</th><th>代偿金额</th><th>连续未还清</th><th>状态</th><th>审批记录</th><th>划款结果</th></tr></thead><tbody>' +
            rows + '</tbody></table>';
    }

    function currentRiskTab() {
        var params = new URLSearchParams(window.location.search || '');
        if (params.get('tab') === 'compensate') return 'compensate';
        if ((window.location.hash || '').replace('#', '') === 'compensate') return 'compensate';
        return 'origin';
    }

    function applyRiskTab(tab) {
        var origin = document.getElementById('rbtRiskOriginPane');
        var trigger = document.getElementById('rbtGuaTriggerPane');
        var tabs = document.querySelectorAll('#rbtRiskTabs [data-risk-tab]');
        if (!origin || !trigger) return;
        origin.hidden = tab !== 'origin';
        trigger.hidden = tab !== 'compensate';
        tabs.forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-risk-tab') === tab);
        });
    }

    function bindRiskTabs() {
        var tabs = document.getElementById('rbtRiskTabs');
        if (!tabs || tabs._guaBound) return;
        tabs._guaBound = true;
        tabs.addEventListener('click', function (event) {
            var btn = event.target.closest('[data-risk-tab]');
            if (!btn) return;
            var tab = btn.getAttribute('data-risk-tab');
            applyRiskTab(tab);
            var next = tab === 'compensate' ? '?tab=compensate' : window.location.pathname;
            if (window.history && window.history.replaceState) {
                window.history.replaceState(null, '', next);
            }
        });
    }

    function setManualAfterAuto(on) {
        var btn = document.getElementById('guaManualAfterAuto');
        var text = document.getElementById('guaManualAfterAutoText');
        var timesField = document.getElementById('guaAutoTimesField');
        if (btn) {
            btn.classList.toggle('is-on', !!on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        }
        if (text) text.textContent = on ? '开' : '关';
        if (timesField) timesField.hidden = !on;
    }

    var guaEditing = '*';
    var guaDraft = null;

    function cloneGuaCfg(cfg) {
        return JSON.parse(JSON.stringify(cfg || api.readConfig()));
    }

    function ensureGuaDraft() {
        if (!guaDraft) guaDraft = cloneGuaCfg(api.readConfig());
        if (!guaDraft.productRules) guaDraft.productRules = {};
        return guaDraft;
    }

    function guaProducts() {
        var map = {};
        var order = [];
        function add(code, name) {
            code = String(code || '');
            if (!code || map[code]) return;
            map[code] = { code: code, name: name || code };
            order.push(code);
        }
        var risk = window.RbtRisk;
        if (risk && typeof risk.products === 'function') {
            risk.products().forEach(function (item) {
                if (item) add(item.code, item.name);
            });
        }
        (typeof api.orders === 'function' ? api.orders() : []).forEach(function (item) {
            if (item) add(item.installmentCode, item.installmentName);
        });
        return order.map(function (code) { return map[code]; });
    }

    function productTitle(code) {
        var name = code;
        guaProducts().some(function (item) {
            if (item.code === code) {
                name = item.name;
                return true;
            }
            return false;
        });
        return name || code;
    }

    function triggerIssue(pack, prefix) {
        prefix = prefix || '';
        if (!pack || !/^\d+$/.test(String(pack.streakDays).trim()) || Number(pack.streakDays) < 1) {
            return prefix + '请填写连续未还清天数，须为大于 0 的整数';
        }
        var amountRaw = pack.triggerAmount == null ? '' : String(pack.triggerAmount).trim();
        if (!/^\d+(\.\d{1,2})?$/.test(amountRaw) || Number(amountRaw) <= 0) {
            return prefix + '请填写欠款金额，须大于 0，最多两位小数';
        }
        if (pack.triggerJoin !== '或' && pack.triggerJoin !== '且') {
            return prefix + '请选择条件关系';
        }
        return '';
    }

    function commitGuaEditing() {
        var draft = ensureGuaDraft();
        var daysInput = document.getElementById('guaStreakDays');
        if (daysInput) {
            var pack = {
                streakDays: daysInput.value,
                triggerAmount: (document.getElementById('guaTriggerAmount') || {}).value,
                triggerJoin: (document.getElementById('guaTriggerJoin') || {}).value
            };
            if (guaEditing === '*') {
                draft.streakDays = pack.streakDays;
                draft.triggerAmount = pack.triggerAmount;
                draft.triggerJoin = pack.triggerJoin;
            } else if (draft.productRules[guaEditing]) {
                draft.productRules[guaEditing] = pack;
            }
        }
        var switchBtn = document.getElementById('guaManualAfterAuto');
        if (switchBtn) draft.manualAfterAuto = switchBtn.getAttribute('aria-pressed') === 'true';
        var timesInput = document.getElementById('guaAutoTimes');
        if (timesInput) draft.autoTimes = timesInput.value;
    }

    function guaNavHtml(draft) {
        var items = [{ id: '*', name: '通用阈值', meta: '默认', own: false }];
        guaProducts().forEach(function (product) {
            var own = !!(draft.productRules && draft.productRules[product.code]);
            items.push({ id: product.code, name: product.name, meta: own ? '独立' : '通用', own: own });
        });
        return items.map(function (item) {
            return '<button type="button" class="rbt-risk-nav__item' + (item.id === guaEditing ? ' is-active' : '') + '" data-gua-scope="' + esc(item.id) + '">' +
                '<span>' + esc(item.name) + '</span><span class="rbt-risk-nav__meta' + (item.own ? ' is-own' : '') + '">' + item.meta + '</span></button>';
        }).join('');
    }

    function triggerTableHtml(rule) {
        var join = rule.triggerJoin === '且' ? '且' : '或';
        var amountText = api.money ? api.money(rule.triggerAmount) : Number(rule.triggerAmount || 300).toFixed(2);
        return '<table class="rbt-gua-trigger">' +
            '<thead><tr><th>连续未还清天数</th><th>条件关系</th><th>欠款金额</th></tr></thead>' +
            '<tbody><tr>' +
            '<td><div class="rbt-gua-trigger__unit"><input class="erp-input" id="guaStreakDays" type="number" min="1" step="1" value="' + esc(rule.streakDays) + '" aria-label="连续未还清天数"><span>天</span></div></td>' +
            '<td><div class="rbt-gua-trigger__unit"><select class="erp-select" id="guaTriggerJoin" aria-label="条件关系">' +
            '<option value="或"' + (join === '或' ? ' selected' : '') + '>或</option>' +
            '<option value="且"' + (join === '且' ? ' selected' : '') + '>且</option>' +
            '</select></div></td>' +
            '<td><div class="rbt-gua-trigger__unit"><input class="erp-input" id="guaTriggerAmount" type="number" min="0.01" step="0.01" value="' + esc(amountText) + '" aria-label="欠款金额"><span>元</span></div></td>' +
            '</tr></tbody></table>';
    }

    function riskConfigHtml(snap) {
        var cfg = ensureGuaDraft();
        var manualOn = cfg.manualAfterAuto !== false;
        var own = guaEditing !== '*' && !!(cfg.productRules && cfg.productRules[guaEditing]);
        var showForm = guaEditing === '*' || own;
        var rule = own ? cfg.productRules[guaEditing] : cfg;
        var title = guaEditing === '*' ? '' : productTitle(guaEditing);
        var tip = guaEditing === '*'
            ? '通用阈值。标记「通用」的产品均用这套。某产品独配，先点产品，再点「独立配置」。'
            : (own
                ? '正在配置' + title + '。保存后只影响这一产品的付款单。'
                : title + '还没有独立触发条件，付款单按通用阈值判断。支持产品独立配置。');
        var ownBtn = guaEditing === '*'
            ? ''
            : '<button type="button" class="btn ' + (own ? 'btn-secondary' : 'btn-primary') + '" data-gua-own>' + (own ? '改回通用' : '独立配置') + '</button>';
        return '<div class="pts-rule-card">' +
            '<div class="pts-rule-card__title">代偿触发条件</div>' +
            '<div class="pts-rule-card__body">' +
            '<div class="pts-rule-field">' +
            '<label class="pts-rule-field__label">配置对象</label>' +
            '<div class="pts-rule-field__control">' +
            '<nav class="rbt-risk-nav rbt-gua-product-nav" id="guaTriggerNav" aria-label="配置对象">' + guaNavHtml(cfg) + '</nav>' +
            '<div class="rbt-risk-pane__bar" id="guaTriggerScopeBar">' +
            '<p id="guaTriggerScopeTip">' + esc(tip) + '</p>' + ownBtn +
            '</div></div></div>' +
            '<div id="guaTriggerForm"' + (showForm ? '' : ' hidden') + '>' +
            '<div class="pts-rule-field rbt-gua-trigger-field">' +
            '<label class="pts-rule-field__label">触发条件</label>' +
            '<div class="pts-rule-field__control">' +
            '<div class="pts-rule-tip rbt-gua-trigger-tip">付款单日终欠款大于 0 后，连续未还清天数和欠款金额按条件关系判断是否生成代偿单。<strong>或</strong>是满足一个就触发，<strong>且</strong>是两个都要满足。</div>' +
            triggerTableHtml(rule) +
            '</div></div></div></div></div>' +
            '<div class="pts-rule-card">' +
            '<div class="pts-rule-card__title">人工审核开关</div>' +
            '<div class="pts-rule-card__body">' +
            '<div class="pts-rule-field"><label class="pts-rule-field__label">连续自动代偿后人工审核</label>' +
            '<div class="pts-rule-field__control"><div class="pts-rule-switch-row">' +
            '<button type="button" class="pts-rule-switch' + (manualOn ? ' is-on' : '') + '" id="guaManualAfterAuto" data-gua-manual-switch aria-pressed="' + (manualOn ? 'true' : 'false') + '" aria-label="连续自动代偿后人工审核"></button>' +
            '<span class="pts-rule-switch__text" id="guaManualAfterAutoText">' + (manualOn ? '开' : '关') + '</span></div>' +
            '<div class="pts-rule-tip">打开后，同一付款单连续自动代偿达到下方次数，下一笔需人工审核。关闭后一直自动触发代偿。系统审批或人工审核通过后，都自动结款给贸易商。全产品共用。</div></div></div>' +
            '<div class="pts-rule-field" id="guaAutoTimesField"' + (manualOn ? '' : ' hidden') + '><label class="pts-rule-field__label" for="guaAutoTimes">连续自动代偿次数</label>' +
            '<div class="pts-rule-field__control"><div class="pts-rule-unit"><input class="erp-input" id="guaAutoTimes" type="number" min="1" step="1" value="' + esc(cfg.autoTimes) + '"><span>次</span></div>' +
            '<div class="pts-rule-tip">例如填 1，第 1 次自动代偿后，下一笔改人工审核。</div></div></div>' +
            '</div></div>' +
            '<div class="mdm-edit-page__footer">' +
            '<button type="button" class="btn btn-secondary" data-gua-cancel-config>取消</button>' +
            '<button type="button" class="btn btn-primary" data-gua-save-config>保存</button></div>';
    }

    function manageHtml(snap) {
        return '<section class="rbt-gua-panel">' +
            '<div class="mdm-biz-tip" role="note">这里查看<strong>代偿单</strong>和<strong>担保代偿台账</strong>。有担保门店的付款单都在保，是否触发代偿在<a href="rbt_performance.html">付款单</a>查看。代偿单按付款单生成。审批在<a href="rbt_risk_abnormal.html?tab=compensate">异常付款数据 · 担保代偿审批</a>处理，通过后自动结款给贸易商。代偿入账后，台账记担保门店付给贸易商。</div>' +
            '<div class="pts-rule-card"><div class="pts-rule-card__title">代偿单</div><div class="pts-rule-card__body" id="guaTicketHost">' + triggerTicketTable(snap) + '</div></div>' +
            '<div class="pts-rule-card"><div class="pts-rule-card__title">担保代偿台账</div><div class="pts-rule-card__body" id="guaLedgerHost">' + ledgerTable() + '</div></div>' +
            '</section>';
    }

    function renderRiskConfig(snap) {
        var pane = document.getElementById('rbtGuaTriggerPane');
        if (!pane) return;
        if (!guaDraft) guaDraft = cloneGuaCfg(snap && snap.config ? snap.config : api.readConfig());
        pane.innerHTML = riskConfigHtml(snap);
        if (!pane._guaBound) {
            bindPanel(pane);
            pane._guaBound = true;
        }
        bindRiskTabs();
        applyRiskTab(currentRiskTab());
    }

    function renderDailyPage() {
        if (!document.getElementById('rbtGuaDailyPane')) return;
        bindDailyTabs();
        applyDailyTab(currentDailyTab());
    }

    function renderPayPage() {
        if (!document.getElementById('rbtGuaPayPane')) return;
        bindPayTabs();
        applyPayTab(currentPayTab());
    }

    function renderPc() {
        var page = pageName();
        var snap = api.snapshot();
        var html = '';
        if (page === 'rbt_index') {
            html = '<section class="rbt-gua-panel"><h3>担保代偿待处理</h3>' +
                '<p class="rbt-gua-panel__tip">付款单按连续未还清天数和欠款金额的条件关系触发后，按付款单生成代偿单。担保门店余额 <strong>' + yuan(snap.balance) + '</strong>。</p>' +
                ticketTable(snap, false) +
                '<p class="rbt-gua-panel__tip"><a href="rbt_guarantee_manage.html">去代偿管理</a>　<a href="rbt_risk_config.html?tab=compensate">去代偿触发配置</a>　<a href="rbt_risk_abnormal.html?tab=compensate">去异常付款数据审批和划款</a></p></section>';
        } else if (page === 'rbt_performance') {
            renderPayPage();
            return;
        } else if (page === 'rbt_daily_fulfill') {
            renderDailyPage();
            return;
        } else if (page === 'rbt_risk_config') {
            renderRiskConfig(snap);
            return;
        } else if (page === 'rbt_guarantee_manage') {
            return;
        } else if (page === 'rbt_risk_abnormal') {
            return;
        }
        if (!html) return;
        var panel = insertPanel(html);
        bindPanel(panel);
    }

    function storeCode() {
        try {
            var raw = sessionStorage.getItem('rbt_h5_store_session');
            var session = raw ? JSON.parse(raw) : null;
            return session && session.code ? session.code : '';
        } catch (e) {
            return '';
        }
    }

    function renderStoreH5() {
        var scroll = document.getElementById('rbtH5Scroll');
        if (!scroll) return;
        var old = scroll.querySelector('.rbt-gua-h5');
        if (old) old.remove();
        var code = storeCode();
        if (!code) return;
        var snap = api.snapshot();
        var mine = snap.orders.filter(function (pack) {
            return pack.order.storeCode === code || pack.order.guarantorStoreCode === code;
        });
        if (!mine.length) return;
        var isGuarantor = code === 'ONS00006';
        var html = '<section class="rbt-gua-h5"><h3>' + (isGuarantor ? '我担保的还款' : '担保还款') + '</h3>';
        mine.forEach(function (pack) {
            var order = pack.order;
            var book = pack.book;
            html += '<p><strong>' + esc(order.ledger) + '</strong> · ' + esc(order.repayLabel) +
                '<br>需求单 ' + esc(order.code) +
                '<br>被担保门店 ' + esc(order.storeName) +
                '<br>累计还款 ' + yuan(book.repaid) + ' · 欠款 ' + yuan(book.arrears) +
                (pack.ticket ? '<br>代偿 ' + esc(pack.ticket.status) + ' ' + yuan(pack.ticket.amount) : '') +
                '</p>';
            if (!isGuarantor && Number(book.arrears) > 0) {
                html += '<button type="button" data-gua-manual="' + esc(order.ledger) + '">手动补还欠款</button>';
            }
        });
        if (isGuarantor) html += '<p>担保门店余额 ' + yuan(snap.balance) + '。代偿由平台审批后自动结款给贸易商。</p>';
        html += '</section>';
        scroll.insertAdjacentHTML('afterbegin', html);
        scroll.querySelectorAll('[data-gua-manual]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var pack = api.snapshot().orders.filter(function (item) {
                    return item.order.ledger === btn.getAttribute('data-gua-manual') || item.order.code === btn.getAttribute('data-gua-manual');
                })[0];
                if (!pack) return;
                api.addManual(pack.order.ledger, pack.book.arrears);
                renderStoreH5();
            });
        });
    }

    function traderLoggedIn() {
        var phone = document.getElementById('rbtH5Phone');
        return !!(phone && phone.classList.contains('is-app'));
    }

    function selfPaid(pack) {
        var repaid = Number(pack.book.repaid) || 0;
        var comp = pack.ticket && pack.ticket.status === '已代偿' ? Number(pack.ticket.amount) || 0 : 0;
        return api.money(Math.max(0, repaid - comp));
    }

    function renderTraderH5() {
        var scroll = document.getElementById('rbtH5Scroll') || document.querySelector('.rbt-h5-scroll');
        if (!scroll) return;
        var old = scroll.querySelector('.rbt-gua-h5');
        if (old) old.remove();
        if (!traderLoggedIn()) return;
        var snap = api.snapshot();
        var html = '<section class="rbt-gua-h5"><h3>担保相关收款</h3>';
        snap.orders.forEach(function (pack) {
            html += '<p><strong>' + esc(pack.order.ledger) + '</strong> · ' + esc(pack.order.storeName) +
                '<br>自付累计 ' + yuan(selfPaid(pack)) +
                (pack.ticket && pack.ticket.status === '已代偿' ? '<br>担保代偿 ' + yuan(pack.ticket.amount) : '') +
                '</p>';
        });
        html += '</section>';
        scroll.insertAdjacentHTML('afterbegin', html);
    }

    function render() {
        painting = true;
        ensureCss();
        var page = pageName();
        if (page === 'rbt_h5_store') renderStoreH5();
        else if (page === 'rbt_h5_trader') renderTraderH5();
        else renderPc();
        painting = false;
    }

    var painting = false;

    function watchH5() {
        var scroll = document.getElementById('rbtH5Scroll') || document.querySelector('.rbt-h5-scroll');
        if (!scroll || scroll._guaWatch) return;
        scroll._guaWatch = true;
        var timer = null;
        var observer = new MutationObserver(function () {
            if (painting) return;
            clearTimeout(timer);
            timer = setTimeout(render, 30);
        });
        observer.observe(scroll, { childList: true });
    }

    window.RbtGuaranteeUi = {
        openDetail: openDetail,
        openTicketDetail: openTicketDetail,
        openAudit: openAudit,
        openConfirm: openConfirm,
        openDailyDetail: openDailyDetail,
        guaranteeSectionHtml: guaranteeSectionHtml,
        guaranteePanelHtml: guaranteePanelHtml
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            render();
            watchH5();
        });
    } else {
        render();
        watchH5();
    }
})();
