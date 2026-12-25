/* 合同签署：销售合同、采购合同由各自双方确认。 */
(function () {
    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function show(value) {
        return value == null || String(value).trim() === '' ? '—' : String(value);
    }

    function money(value) {
        return value == null || String(value).trim() === '' ? '—' : '¥' + value;
    }

    function periodLine(item) {
        if (!item) return '';
        if (item.repayMethod === '比例付') {
            var ratioApi = window.RbtSettleRatio;
            var ratioText = ratioApi && typeof ratioApi.textLines === 'function' ? ratioApi.textLines(item) : '';
            return ratioText ? '结算比例：\n' + ratioText : '';
        }
        if (!item.repayPeriod) return '';
        var text = String(item.repayPeriod).indexOf('期') >= 0 ? String(item.repayPeriod) : String(item.repayPeriod) + '期';
        return '结算期数：' + text;
    }

    function partyMatches(party, actor) {
        if (!party || !actor) return false;
        if (party.role === 'trader') return actor.role === 'trader' && !!party.name && party.name === (actor.name || '');
        if (party.role === 'supply') return actor.role === 'supply';
        if (actor.role === 'trader' || actor.role === 'supply') return false;
        return !!actor.code && party.code === actor.code && (party.role === 'store' || party.role === 'guarantor');
    }

    function partyName(party) {
        if (party && party.name) return party.name;
        if (party && party.role === 'trader') return '待贸易商接单';
        return '—';
    }

    function partyState(party) {
        if (party && party.signMode === 'auto') {
            return party.signedAt
                ? { text: '已自动签署 ' + party.signedAt, done: true }
                : { text: '待自动签', done: false };
        }
        if (party && party.signedAt) return { text: '已签署 ' + party.signedAt, done: true };
        if (party && party.role === 'trader' && !party.name) return { text: '未接单', done: false };
        return { text: '待签署', done: false };
    }

    function render(item, actor, options) {
        if (options && options.layout === 'trader') return renderTrader(item, actor, options);
        if (!item) return '<div class="rbt-sign-empty">需求单不存在</div>';
        var api = window.RbtDemandData;
        var contracts = api && typeof api.signContracts === 'function' ? api.signContracts(item) : [];
        var awaitingGuarantee = item.status === '待签署担保协议';
        var actorParties = [];
        var cards = contracts.map(function (contract) {
            var canSign = false;
            var rows = (contract.parties || []).map(function (party) {
                var state = partyState(party);
                var extra = party.code && party.role !== 'trader' && party.role !== 'supply'
                    ? '（' + esc(party.code) + '）' : '';
                if ((item.status === '待各方签署' || awaitingGuarantee && contract.key === 'guarantee') && party.signMode !== 'auto' && partyMatches(party, actor) && !party.signedAt) canSign = true;
                if (partyMatches(party, actor)) actorParties.push(party);
                return '<div class="rbt-sign-party">' +
                    '<div><b>' + esc(party.roleLabel) + '</b><span>' + esc(partyName(party)) + extra + '</span></div>' +
                    '<em class="' + (state.done ? 'is-done' : '') + '">' + esc(state.text) + '</em>' +
                    '</div>';
            }).join('');
            var action = canSign
                ? '<button type="button" class="rbt-sign-submit" data-confirm-sign="' + esc(item.code) + '" data-contract-key="' + esc(contract.key) + '">确认签署</button>'
                : '';
            return '<section class="rbt-sign-card">' +
                '<h2>' + esc(contract.name) + '</h2>' +
                '<p>合同编号：' + esc(contract.code) + '</p>' +
                rows + action +
                '</section>';
        }).join('');
        var pending = actorParties.some(function (party) { return !party.signedAt; });
        var allDone = contracts.length && contracts.every(function (contract) { return contract.signStatus === '已签署'; });
        var tip = '';
        if (allDone || item.status !== '待各方签署' && !awaitingGuarantee) {
            tip = '<p class="rbt-sign-tip">各方已完成签署，需求状态为' + esc(item.status || '—') + '。</p>';
        } else if (actor && actorParties.length && !pending) {
            tip = '<p class="rbt-sign-tip">你已签署，待其他方完成签署。</p>';
        } else if (!actor) {
            tip = '<p class="rbt-sign-tip">销售合同由需求门店与贸易商签署，采购合同由贸易商签署，冷丰供应链自动签。</p>';
        }
        return '<section class="rbt-sign-card">' +
            '<h2>需求单 ' + esc(item.code) + '</h2>' +
            '<p>需求门店：' + esc(show(item.storeName)) + '（' + esc(show(item.storeCode)) + '）</p>' +
            '<p>商品金额：' + money(item.goodsAmount) + '</p>' +
            '<p>服务费：' + money(item.serviceFee) + '</p>' +
            '<p>总金额：' + money(item.amount) + '</p>' +
            '<p>结算周期：' + esc(show(item.repayCycle)) + '</p>' +
            '<p>结算方式：' + esc(show(item.repayMethod)) + '</p>' +
            (periodLine(item) ? '<p>' + esc(periodLine(item)) + '</p>' : '') +
            '</section>' +
            cards +
            (tip ? '<section class="rbt-sign-card">' + tip + '</section>' : '');
    }

    function yuan(value) {
        var text = String(value == null ? '' : value).trim();
        if (!text || text === '—') return '—';
        return text.charAt(0) === '¥' ? text : '¥' + text;
    }

    function partyLabel(party) {
        if (party && party.role === 'trader') return '我方';
        return (party && party.roleLabel) || '—';
    }

    function partyView(party) {
        if (party && party.signMode === 'auto') {
            return party.signedAt
                ? { text: '已自动签署', time: party.signedAt, done: true }
                : { text: '待自动签', time: '', done: false };
        }
        if (party && party.signedAt) return { text: '已签署', time: party.signedAt, done: true };
        if (party && party.role === 'trader' && !party.name) return { text: '未接单', time: '', done: false };
        return { text: '待签署', time: '', done: false };
    }

    /* 贸易商端签署页的需求单信息与需求大厅卡片同一套字段和样式。合同里己方显示为「我方」。 */
    function renderTrader(item, actor, options) {
        if (!item) return '<div class="rbt-sign-empty">需求单不存在</div>';
        var api = window.RbtDemandData;
        var contracts = api && typeof api.signContracts === 'function' ? api.signContracts(item) : [];
        var amounts = options.amounts || {};
        var actorParties = [];
        var cards = contracts.map(function (contract) {
            var canSign = false;
            var rows = (contract.parties || []).map(function (party) {
                var state = partyView(party);
                if (item.status === '待各方签署' && party.signMode !== 'auto' && partyMatches(party, actor) && !party.signedAt) canSign = true;
                if (partyMatches(party, actor)) actorParties.push(party);
                return '<div class="rbt-sign-party">' +
                    '<div><b>' + esc(partyLabel(party)) + '</b><span>' + esc(partyName(party)) + '</span></div>' +
                    '<div class="rbt-sign-party__state' + (state.done ? ' is-done' : '') + '">' +
                    '<em>' + esc(state.text) + '</em>' +
                    (state.time ? '<i>' + esc(state.time) + '</i>' : '') +
                    '</div></div>';
            }).join('');
            var action = canSign
                ? '<button type="button" class="rbt-sign-submit" data-confirm-sign="' + esc(item.code) + '" data-contract-key="' + esc(contract.key) + '">确认签署（我方）</button>'
                : '';
            return '<section class="rbt-sign-card">' +
                '<h2>' + esc(contract.name) + ' <span>' + esc(contract.code) + '</span></h2>' +
                rows + action +
                '</section>';
        }).join('');
        var selfPending = actorParties.some(function (party) { return !party.signedAt; });
        var allDone = contracts.length && contracts.every(function (contract) { return contract.signStatus === '已签署'; });
        var banner = item.status === '待各方签署' && actorParties.length && !selfPending && !allDone
            ? '<div class="rbt-sign-banner" role="status"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 7.2V11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="5" r="0.8" fill="currentColor"/></svg><span>您已完成签署，待其他方完成签署</span></div>'
            : '';
        var status = item.status || '待各方签署';
        var statusClass = status === '已完成' ? ' is-done' : (status === '已作废' || status === '已驳回' ? ' is-off' : '');
        var demand = '<article class="rbt-hall-card">' +
            '<div class="rbt-hall-card__top"><h2 class="rbt-hall-card__name">' + esc(show(item.storeName)) + '</h2>' +
            '<span class="rbt-hall-card__status' + statusClass + '">' + esc(status) + '</span></div>' +
            '<p class="rbt-hall-card__meta">' + esc(show(item.code)) + ' · ' + esc(show(item.packageName)) + ' ' + esc(show(item.packageCode)) + '</p>' +
            '<div class="rbt-hall-card__total"><span>收益</span><b>' + esc(yuan(amounts.profit)) + '</b></div>' +
            '<div class="rbt-hall-card__grid">' +
            '<div class="rbt-hall-card__cell"><span>应付</span><b>' + esc(yuan(amounts.paid)) + '</b></div>' +
            '<div class="rbt-hall-card__cell"><span>应收</span><b>' + esc(yuan(amounts.total)) + '</b></div>' +
            '<div class="rbt-hall-card__cell"><span>结算周期</span><b>' + esc(show(item.repayCycle)) + '</b></div>' +
            '<div class="rbt-hall-card__cell"><span>结算方式</span><b>' + esc(show(item.repayMethod)) + '</b></div>' +
            '</div></article>';
        return banner + demand + cards;
    }

    function guaranteePaper(contract, item) {
        return '<h2>担保协议</h2><p>协议编号：' + esc(contract.code) + '</p><p>关联需求单：' + esc(item.code) + '</p>' +
            contract.parties.map(function (party) {
                return '<p>' + esc(party.roleLabel) + '：' + esc(party.name) + '（' + esc(party.code) + '）</p>';
            }).join('');
    }

    window.RbtContractSign = { render: render, guaranteePaper: guaranteePaper };
})();
