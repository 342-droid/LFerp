/* RBT 需求单详情：在当前页弹出，展示需求基础信息、门店额度、商品明细与关联合同。 */
(function () {
    function esc(value) {
        return String(value == null || value === '' ? '—' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function escAttr(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function blank(value) {
        return value == null || String(value).trim() === '';
    }

    function show(value) {
        return blank(value) ? '—' : String(value);
    }

    function receivableOf(item, key) {
        var api = window.RbtDemandData;
        var pack = api && typeof api.deductSettlement === 'function' ? api.deductSettlement(item) : null;
        return pack && pack[key];
    }

    function money(value) {
        if (blank(value) && value !== 0) return '—';
        var num = Number(String(value).replace(/^¥/, ''));
        if (!isFinite(num)) return '—';
        return '¥' + num.toLocaleString('zh-CN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function statusKind(status) {
        if (status === '已完成' || status === '已签署') return 'success';
        if (status === '已作废' || status === '已取消' || status === '已驳回') return 'neutral';
        if (status === '待门店确认发布' || status === '待贸易商确认签约' || status === '待平台重新发布' || status === '待各方签署' || status === '待付款' || status === '平台履约中') return 'warning';
        if (status === '门店付款中') return 'danger';
        return 'neutral';
    }

    function storeByCode(code) {
        var api = window.RbtStoreData;
        if (!api || typeof api.get !== 'function' || blank(code)) return null;
        return api.get(code) || null;
    }

    function quotaOf(store) {
        var api = window.RbtStoreData;
        if (!api || typeof api.quotaOf !== 'function' || !store) {
            return { total: null, occupied: null, available: null };
        }
        return api.quotaOf(store);
    }

    function cell(label, valueHtml) {
        return (
            '<div class="supplier-detail-cell"><div class="supplier-detail-cell__label">' +
            esc(label) +
            '</div><div class="supplier-detail-cell__body">' +
            valueHtml +
            '</div></div>'
        );
    }

    function textCell(label, value) {
        return cell(label, esc(value));
    }

    function statusCell(label, value, text) {
        return cell(
            label,
            '<span class="mdm-detail-tag mdm-detail-tag--' +
                statusKind(value) +
                '">' +
                esc(text || value || '—') +
                '</span>'
        );
    }

    function periodLabel(item) {
        return item && item.repayMethod === '比例付' ? '结算比例' : '结算期数';
    }

    function periodValue(item) {
        if (!item) return '—';
        var ratioApi = window.RbtSettleRatio;
        if (item.repayMethod === '比例付') {
            var lines = ratioApi && typeof ratioApi.textLines === 'function' ? ratioApi.textLines(item) : '';
            return lines || '—';
        }
        if (blank(item.repayPeriod)) return '—';
        return String(item.repayPeriod).indexOf('期') >= 0
            ? String(item.repayPeriod)
            : String(item.repayPeriod) + '期';
    }

    function settleRatioSection(item, performance) {
        var ratioApi = window.RbtSettleRatio;
        if (ratioApi && typeof ratioApi.ensureDialogChrome === 'function') ratioApi.ensureDialogChrome();
        var html = ratioApi && typeof ratioApi.rulesHtml === 'function' ? ratioApi.rulesHtml(item) : '';
        if (!html && ratioApi && typeof ratioApi.tableHtml === 'function') html = ratioApi.tableHtml(item);
        if (!html) return '';
        /* 付款详情不提供修改入口。已生效和待生效仍在这里看。 */
        var edit = !performance && ratioApi && typeof ratioApi.canEdit === 'function' && ratioApi.canEdit(item)
            ? '<button type="button" class="rbt-demand-contract-link" data-rbt-ratio-edit>修改结算比例</button>'
            : '';
        return '<div class="supplier-detail-section-title">结算比例' + edit + '</div>' + html;
    }

    function storeQuotaSection(item) {
        var store = storeByCode(item && item.storeCode);
        var quota = quotaOf(store);
        return (
            '<div class="supplier-detail-section-title">门店额度</div><div class="supplier-detail-grid">' +
            textCell('门店总额度', money(quota.total)) +
            textCell('已占用', money(quota.occupied)) +
            textCell('可用额度', money(quota.available)) +
            '</div>'
        );
    }

    function skuTable(items) {
        var head = '<tr><th>商品编码</th><th>商品名称</th><th class="is-money">售卖单价</th><th>商品数量</th><th class="is-money">尾差调整</th><th class="is-money">售卖金额</th></tr>';
        var body = !items || !items.length
            ? '<tr><td class="is-empty" colspan="6">暂无商品</td></tr>'
            : items.map(function (item) {
                var qty = Number(item && item.qty);
                if (!isFinite(qty) || qty < 1) qty = 1;
                var price = Number(String(item && item.salePrice || '').replace(/^¥/, ''));
                var savedAmount = Number(String(item && item.amount || '').replace(/^¥/, ''));
                var amount = isFinite(savedAmount) ? savedAmount : (isFinite(price) ? price * qty : NaN);
                var adjustment = Number(String(item && item.roundingAdjustment || '').replace(/^¥/, ''));
                var adjustmentText = isFinite(adjustment) && adjustment !== 0
                    ? ((adjustment > 0 ? '+' : '') + adjustment.toFixed(2))
                    : '—';
                var adjustmentTitle = adjustmentText === '—'
                    ? ''
                    : '因明细单价四舍五入产生差异，本行已进行尾差调整，以保证明细合计与需求单总金额一致。';
                var adjustmentHtml = adjustmentText === '—'
                    ? '—'
                    : '<span class="rbt-tail-adjustment"><span>' + esc(adjustmentText) + '</span><span class="rbt-tail-adjustment__tag">尾差调整</span></span>';
                return '<tr><td>' + esc(item && item.code) + '</td><td>' + esc(item && item.name) +
                    '</td><td class="is-money">' + esc(money(item && item.salePrice)) +
                    '</td><td>' + esc(qty) +
                    '</td><td class="is-money" title="' + esc(adjustmentTitle) + '">' + adjustmentHtml +
                    '</td><td class="is-money">' + esc(isFinite(amount) ? money(amount) : '—') + '</td></tr>';
            }).join('');
        return '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
    }

    /* 付款详情里同一角色的应收、已结款合成一组：上面角色名，下面左应收、右已结款。 */
    /* 付款详情的表跟打开它的页面走。异常付款页原先没有这套表样式，这里随详情带上，和付款页一致。 */
    function ensureAmountGroupStyle() {
        var node = document.createElement('style');
        node.id = 'rbtAmountGroupStyle';
        node.textContent =
            '.rbt-demand-table-wrap{width:100%;overflow-x:auto;}' +
            '.rbt-demand-table{width:100%;border-collapse:collapse;font-size:13px;}' +
            '.rbt-demand-table th,.rbt-demand-table td{border:1px solid #e5e7eb;padding:8px 10px;text-align:left;white-space:nowrap;}' +
            '.rbt-demand-table th{background:#f7f8fa;font-weight:600;color:#303133;}' +
            '.rbt-demand-table td.is-money,.rbt-demand-table th.is-money{text-align:right;}' +
            '.rbt-demand-table td.is-empty{text-align:center;color:#909399;}' +
            '.rbt-tail-adjustment{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}' +
            '.rbt-tail-adjustment__tag{display:inline-block;padding:1px 6px;border:1px solid #f5dab1;border-radius:3px;background:#fdf6ec;color:#e6a23c;font-size:12px;line-height:18px;}' +
            '.rbt-demand-table th.rbt-amount-group{text-align:center;}' +
            '.rbt-demand-table thead th[rowspan]{vertical-align:middle;}' +
            '.rbt-daily-flow{display:inline-flex;align-items:center;gap:4px;max-width:100%;}' +
            '.rbt-daily-flow__text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
            '.rbt-daily-flow__copy{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;padding:0;border:0;background:transparent;color:#909399;cursor:pointer;}' +
            '.rbt-daily-flow__copy:hover{color:#155bd4;}' +
            '.rbt-risk-record-tip{margin:0 0 10px;color:#909399;font-size:12px;line-height:1.5;}' +
            '.rbt-demand-table td.rbt-cell-wrap{white-space:normal;min-width:160px;max-width:280px;}' +
            '.rbt-risk-tag{display:inline-block;padding:0 8px;border-radius:4px;line-height:22px;font-size:12px;}' +
            '.rbt-risk-tag.is-正常{color:#389e0d;background:#f6ffed;}' +
            '.rbt-risk-tag.is-关注{color:#d48806;background:#fffbe6;}' +
            '.rbt-risk-tag.is-预警{color:#d46b08;background:#fff7e6;}' +
            '.rbt-risk-tag.is-异常{color:#cf1322;background:#fff1f0;}';
        if (document.getElementById('rbtAmountGroupStyle')) {
            document.getElementById('rbtAmountGroupStyle').textContent = node.textContent;
            return;
        }
        document.head.appendChild(node);
    }

    function ensureVoucherPreviewStyle() {
        if (document.getElementById('rbtVoucherPreviewStyle')) return;
        var node = document.createElement('style');
        node.id = 'rbtVoucherPreviewStyle';
        node.textContent =
            '.rbt-supplement__preview-btn{flex:0 0 auto;padding:0;border:0;background:transparent;cursor:zoom-in;line-height:0;}' +
            '.rbt-supplement__preview-btn .rbt-supplement__preview{display:block;}' +
            '.rbt-supplement__file-link{display:inline;padding:0;border:0;background:transparent;color:#155bd4;cursor:pointer;font:inherit;text-align:left;word-break:break-all;}' +
            '.rbt-supplement__file-link:hover{text-decoration:underline;}' +
            '.rbt-supplement__actions{display:flex;flex-direction:column;align-items:stretch;gap:8px;flex:0 0 auto;}' +
            '.rbt-supplement__add,.rbt-supplement__del,.rbt-supplement__save{height:32px;padding:0 14px;border-radius:4px;background:#fff;font-size:13px;line-height:30px;cursor:pointer;}' +
            '.rbt-supplement__add,.rbt-supplement__save{border:1px solid #e6a23c;color:#e6a23c;}' +
            '.rbt-supplement__add:hover,.rbt-supplement__save:hover{background:#fdf6ec;}' +
            '.rbt-supplement__del{border:1px solid #dcdfe6;color:#606266;}' +
            '.rbt-supplement__del:hover{background:#f5f7fa;}';
        document.head.appendChild(node);
    }

    function shippedCents(item) {
        var cents = 0;
        (item && item.shipments || []).forEach(function (row) {
            cents += plainCents(row && row.amount);
        });
        return cents;
    }

    function packageAmountOf(item) {
        var api = window.RbtDemandData;
        if (api && typeof api.packageAmountOf === 'function') return api.packageAmountOf(item);
        return '';
    }

    function amountTable(item, performance, manage) {
        /* 需求单详情与需求单管理一致，只留总金额、已发货金额。付款详情仍展示实付和三方应收。 */
        if (!performance) {
            var demandHead = '<tr><th class="is-money">总金额</th><th class="is-money">已发货金额</th></tr>';
            var demandCells = [money(item && item.amount), money(plainYuan(shippedCents(item)))];
            var demandBody = '<tr>' + demandCells.map(function (value) {
                return '<td class="is-money">' + esc(value) + '</td>';
            }).join('') + '</tr>';
            return '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + demandHead + '</thead><tbody>' + demandBody + '</tbody></table></div>';
        }
        var settled = settledOf(item);
        var roles = [
            ['贸易商', 'trader'],
            ['冷丰', 'lengfeng'],
            ['服务商', 'provider']
        ];
        var feeLabel = performance ? '贸易商收益' : '服务费';
        var cells = [
            money(item && item.goodsAmount),
            money(plainYuan(shippedCents(item))),
            money(item && item.serviceFee),
            money(item && item.amount)
        ];
        cells.unshift(money(packageAmountOf(item)));
        cells.push(money(receivableOf(item, 'traderPaid')));
        var head;
        var packHead = performance ? '<th class="is-money" rowspan="2">商品包金额</th>' : '';
        var packHeadFlat = performance ? '<th class="is-money">商品包金额</th>' : '';
        if (settled) {
            ensureAmountGroupStyle();
            head = '<tr>' +
                packHead +
                '<th class="is-money" rowspan="2">商品金额</th>' +
                '<th class="is-money" rowspan="2">已发货金额</th>' +
                '<th class="is-money" rowspan="2">' + feeLabel + '</th>' +
                '<th class="is-money" rowspan="2">总金额</th>' +
                '<th class="is-money" rowspan="2">贸易商实付</th>' +
                roles.map(function (role) {
                    return '<th class="rbt-amount-group" colspan="2">' + role[0] + '</th>';
                }).join('') +
                '</tr><tr>' +
                roles.map(function () {
                    return '<th class="is-money">应收</th><th class="is-money">已结款</th>';
                }).join('') +
                '</tr>';
            roles.forEach(function (role) {
                cells.push(money(receivableOf(item, role[1])));
                cells.push(money(settled[role[1]]));
            });
        } else {
            head = '<tr>' + packHeadFlat +
                '<th class="is-money">商品金额</th><th class="is-money">已发货金额</th><th class="is-money">' + feeLabel + '</th><th class="is-money">总金额</th>' +
                '<th class="is-money">贸易商实付</th><th class="is-money">贸易商应收</th><th class="is-money">冷丰应收</th><th class="is-money">服务商应收</th></tr>';
            roles.forEach(function (role) {
                cells.push(money(receivableOf(item, role[1])));
            });
        }
        var body = '<tr>' + cells.map(function (value) {
            return '<td class="is-money">' + esc(value) + '</td>';
        }).join('') + '</tr>';
        return '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
    }

    /* 收款方是主体。收款账户名称、收款账户用汇付商户号，提现才到银行卡。没有指定服务商时这三列留空。 */
    function payeeAccount(name, fallback) {
        var api = window.RbtHuifuAccount;
        if (api && typeof api.ofParty === 'function') {
            var hit = api.ofParty(name);
            if (hit && hit.accountNo) return hit;
        }
        return fallback || { party: '', accountName: '', accountNo: '' };
    }

    function settledOf(item) {
        /* 门店回款整笔记给贸易商。冷丰、服务商在贸易商划转时一次结清，已结款等于应收。 */
        var demo = window.RbtDemoTables && typeof window.RbtDemoTables.payOf === 'function'
            ? window.RbtDemoTables.payOf(item && (item.ledger || item.code))
            : null;
        var pool = demo ? (Number(demo.fulfilledAmount) || 0) : 0;
        function sameAsReceivable(key) {
            var value = receivableOf(item, key);
            if (value == null || String(value).trim() === '') return '';
            var num = Number(value);
            return isFinite(num) ? num.toFixed(2) : '';
        }
        return {
            trader: pool.toFixed(2),
            lengfeng: sameAsReceivable('lengfeng'),
            provider: sameAsReceivable('provider')
        };
    }

    function payeesOf(item) {
        return [
            payeeAccount(item && item.traderName),
            payeeAccount('冷丰供应链'),
            payeeAccount(item && item.providerName)
        ];
    }
    function payeeSection(item) {
        var body = payeesOf(item).map(function (account, index) {
            var role = ['贸易商', '冷丰', '服务商'][index];
            return '<tr><td>' + esc(role) + '</td><td>' + esc(account.party) + '</td><td>' + esc(account.accountName) +
                '</td><td>' + esc(account.accountNo) + '</td></tr>';
        }).join('');
        return '<div class="supplier-detail-section-title">收款账户</div>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead><tr>' +
            '<th>角色</th><th>收款方名称</th><th>收款账户名称</th><th>收款账户</th>' +
            '</tr></thead><tbody>' + body + '</tbody></table></div>';
    }

    function canShowContract(item) {
        if (item && item.contractsVoided) return true;
        var api = window.RbtDemandData;
        if (api && typeof api.hasContractStatus === 'function') {
            return api.hasContractStatus(item && item.status);
        }
        return ['待各方签署', '待付款', '平台履约中', '门店付款中', '已完成'].indexOf(item && item.status) >= 0;
    }

    function resolveSignStatus(item, contract) {
        if (contract && contract.signStatus) return contract.signStatus;
        var api = window.RbtDemandData;
        if (api && typeof api.contractSignStatus === 'function') {
            return api.contractSignStatus(item && item.status) || '—';
        }
        return item && item.status === '待各方签署' ? '待签署' : '已签署';
    }

    function agreementPartyLine(party, contract) {
        var name = party && party.name ? party.name : (party && party.role === 'trader' ? '待贸易商接单' : '—');
        var extra = party && party.code && party.role !== 'trader' && party.role !== 'supply' ? '（' + party.code + '）' : '';
        var state = party && party.signedAt
            ? ((party.signMode === 'auto' ? '已自动签署 ' : '已签署 ') + party.signedAt)
            : (party && party.role === 'trader' && !party.name ? '待贸易商接单' : (party && party.signMode === 'auto' ? '待自动签' : '待签署'));
        if (contract && contract.signStatus === '已作废') state = '已作废';
        return (party && party.roleLabel ? party.roleLabel : '签署方') + '：' + name + extra + '，' + state;
    }

    function contractBody(item, contract) {
        var skuLines = (item.skus || []).map(function (row, index) {
            var qty = Number(row && row.qty);
            if (!isFinite(qty) || qty < 1) qty = 1;
            var price = Number(String(row && row.salePrice || '').replace(/^¥/, ''));
            var savedAmount = Number(String(row && row.amount || '').replace(/^¥/, ''));
            var amount = isFinite(savedAmount) ? money(savedAmount) : (isFinite(price) ? money(price * qty) : '—');
            return (index + 1) + '. ' + show(row && row.name) + '（' + show(row && row.code) + '）×' + qty +
                '，售卖单价 ' + money(row && row.salePrice) + '，售卖金额 ' + amount;
        }).join('\n') || '无';
        var parties = (contract && contract.parties || []).map(function (party) {
            return agreementPartyLine(party, contract);
        });
        var signed = resolveSignStatus(item, contract) === '已签署';
        return [
            contract.name || '协议',
            '',
            '合同编号：' + show(contract.code),
            '关联需求单：' + show(item.code),
            '签署状态：' + resolveSignStatus(item, contract),
            '',
            '签署方：'
        ].concat(parties.length ? parties : ['无']).concat([
            '',
            '商品包：' + show(item.packageName) + '（' + show(item.packageCode) + '）',
            '商品金额：' + money(item.goodsAmount),
            '服务费：' + money(item.serviceFee),
            '总金额：' + money(item.amount),
            '结算周期：' + show(item.repayCycle),
            '结算方式：' + show(item.repayMethod),
            periodLabel(item) + '：' + (String(periodValue(item)).indexOf('\n') >= 0 ? '\n' + periodValue(item) : periodValue(item)),
            '',
            '商品明细：',
            skuLines,
            '',
            resolveSignStatus(item, contract) === '已作废'
                ? '本合同已作废。'
                : (signed ? '本合同已完成签署。' : '本合同待双方签署后生效。'),
            '',
            '创建人：' + show(item.creator),
            '创建时间：' + show(item.createdAt)
        ]).filter(function (line, index, arr) {
            return !(line === '' && arr[index - 1] === '');
        }).join('\n');
    }

    function closePreview() {
        document.querySelectorAll('[data-rbt-demand-contract-preview]').forEach(function (node) {
            node.remove();
        });
        document.removeEventListener('keydown', onPreviewKey);
    }

    function cnDate(raw) {
        var matched = String(raw || '').match(/(\d{4})-(\d{2})-(\d{2})/);
        return matched ? (matched[1] + '年' + matched[2] + '月' + matched[3] + '日') : '';
    }

    function sealMark(name, index) {
        var uid = 'rbtSealArc' + index + String(Math.random()).slice(2, 8);
        return '<span class="ct-seal' + (index > 1 ? ' ct-seal--next' : '') + '" aria-label="已盖章">' +
            '<svg viewBox="0 0 120 120" width="112" height="112">' +
            '<circle cx="60" cy="60" r="56" fill="rgba(255,255,255,0.55)" stroke="#c41e1e" stroke-width="3"/>' +
            '<circle cx="60" cy="60" r="51" fill="none" stroke="#c41e1e" stroke-width="1"/>' +
            '<defs><path id="' + uid + '" d="M14,66 A46,46 0 0,1 106,66"/></defs>' +
            '<text fill="#c41e1e" font-size="10" font-weight="700">' +
            '<textPath href="#' + uid + '" startOffset="50%" text-anchor="middle">' + esc(name) + '</textPath></text>' +
            '<text x="60" y="66" text-anchor="middle" fill="#c41e1e" font-size="18">★</text>' +
            '<text x="60" y="86" text-anchor="middle" fill="#c41e1e" font-size="13" font-weight="700">合同专用章</text>' +
            '</svg></span>';
    }

    function sealPaper(text, seal) {
        var lines = String(text || '').split('\n');
        var inPage = false;
        var dateSlot = 0;
        var sealIndex = 0;
        return lines.map(function (raw) {
            var trimmed = raw.trim();
            if (trimmed.indexOf('以下无正文') >= 0) inPage = true;
            if (inPage && trimmed.indexOf('附件') === 0) inPage = false;
            if (!inPage || trimmed.indexOf('以下无正文') >= 0) return esc(raw);
            if (/甲方/.test(trimmed) && /盖章/.test(trimmed)) {
                sealIndex += 1;
                return '<span class="ct-signline">' + esc(raw) + (seal.partyA ? sealMark(seal.partyA, sealIndex) : '') + '</span>';
            }
            if (/乙方/.test(trimmed) && /盖章|签字/.test(trimmed)) {
                var shown = raw;
                if (seal.partyB && /：\s*[_＿\s　]*$/.test(trimmed)) {
                    shown = raw.replace(/：\s*[_＿\s　]*$/, '：' + seal.partyB);
                }
                sealIndex += 1;
                return '<span class="ct-signline">' + esc(shown) + (seal.partyB ? sealMark(seal.partyB, sealIndex) : '') + '</span>';
            }
            if (/^日期/.test(trimmed)) {
                dateSlot += 1;
                var date = dateSlot === 1 ? seal.dateA : seal.dateB;
                var filled = date && /年/.test(trimmed) ? raw.replace(/：.*/, '：' + date) : raw;
                return esc(filled);
            }
            return esc(raw);
        }).join('\n');
    }

    function contractReadBody(item, contract) {
        var api = window.LfContract;
        var tplId = contract && contract.key === 'purchase' ? 'TPL004' : 'TPL001';
        var tplName = contract && contract.key === 'purchase' ? '冷丰平台供应商资金清分结算合同' : '冷丰品牌合作合同';
        var party = null;
        (contract && contract.parties || []).some(function (row) {
            if (row && row.role !== 'supply' && row.role !== 'trader' && row.name) {
                party = row;
                return true;
            }
            return false;
        });
        if (!party) {
            (contract && contract.parties || []).some(function (row) {
                if (row && row.role !== 'supply' && row.name) {
                    party = row;
                    return true;
                }
                return false;
            });
        }
        var body = api && typeof api.contractBodyOf === 'function'
            ? api.contractBodyOf({ id: tplId, name: tplName })
            : '';
        if (body && api && typeof api.fillContractParty === 'function' && party) {
            body = api.fillContractParty(body, { name: party.name, contact: '', identNo: '', address: item.storeName || '' });
        }
        if (!body) body = contractBody(item, contract);
        var signed = resolveSignStatus(item, contract) === '已签署';
        var partyA = (String(body || '').match(/甲方(?:（[^）]*）)?：\s*([^\n_＿]+)/) || [])[1];
        partyA = partyA ? partyA.trim() : (contract && contract.key === 'purchase' ? '上海冷丰德本信息科技有限公司' : '上海冷丰道善信息科技有限公司');
        var partyB = party && party.name ? party.name : '';
        var signedAt = '';
        (contract && contract.parties || []).some(function (row) {
            if (row && row.signedAt) {
                signedAt = row.signedAt;
                return true;
            }
            return false;
        });
        return {
            body: body,
            seal: signed ? {
                partyA: partyA,
                partyB: partyB,
                dateA: cnDate(item.createdAt),
                dateB: cnDate(signedAt || item.updatedAt)
            } : null
        };
    }

    function sideLine(label, value, extra) {
        return '<div class="ct-side-line"><span>' + esc(label) + '</span><b>' + esc(value || '—') + (extra || '') + '</b></div>';
    }

    function signerCard(name, stateLabel, doneAt) {
        var done = stateLabel === '已签署' || stateLabel === '已自动签署';
        return '<section class="ct-side-sign">' +
            '<div class="ct-side-sign__top"><span>签署</span><span>顺序签署</span></div>' +
            '<div class="ct-side-sign__who"><span>' + esc(name || '—') + '</span>' +
            '<em class="' + (done ? 'is-done' : '') + '">' + esc(stateLabel) + '</em></div>' +
            sideLine('完成时间', doneAt || '—') +
            sideLine('IP属地', '上海') +
            '</section>';
    }

    function contractSide(item, contract) {
        var status = resolveSignStatus(item, contract);
        var dot = status === '已签署' ? 'is-ok' : (status === '已作废' ? 'is-bad' : 'is-warn');
        var parties = contract.parties || [];
        var cards = parties.map(function (party) {
            var state = party.signedAt
                ? (party.signMode === 'auto' ? '已自动签署' : '已签署')
                : (status === '已作废' ? '已作废' : (party.signMode === 'auto' ? '待自动签' : '待签署'));
            return signerCard(party.name || party.roleLabel, state, party.signedAt || '');
        }).join('');
        return sideLine('主题', contract.name) +
            '<div class="ct-side-line"><span>状态</span><b><i class="ct-side-dot ' + dot + '"></i>' + esc(status) + '</b></div>' +
            sideLine('合同编号', contract.code, '<button type="button" class="ct-side-copy" data-rbt-copy="' + esc(contract.code) + '">复制</button>') +
            sideLine('发件人', '上海冷丰道善信息科技有限公司') +
            sideLine('创建者', item.creator) +
            sideLine('发起时间', item.createdAt) +
            sideLine('关联需求', item.code) +
            sideLine('定稿方式', '自动定稿') +
            cards;
    }

    function closeContractRead() {
        document.querySelectorAll('[data-rbt-contract-read]').forEach(function (node) {
            node.remove();
        });
        document.removeEventListener('keydown', onContractReadKey);
    }

    function onContractReadKey(event) {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        closeContractRead();
    }

    function openContractRead(item, contract, contracts) {
        if (!item || !contract) return;
        closeContractRead();
        var docs = (contracts && contracts.length ? contracts : [contract]);
        var mask = document.createElement('div');
        mask.className = 'ct-doc-mask';
        mask.setAttribute('data-rbt-contract-read', '1');
        mask.innerHTML =
            '<div class="ct-doc ct-doc--with-side" role="dialog" aria-modal="true" aria-label="查看合同">' +
            '<div class="ct-doc__head"><div><div class="ct-doc__eyebrow" data-rbt-read-eyebrow></div>' +
            '<div class="ct-doc__title" data-rbt-read-title></div><div class="ct-doc__meta" data-rbt-read-meta></div></div>' +
            '<button type="button" class="ct-doc__close" data-rbt-read-close>关闭</button></div>' +
            '<div class="ct-doc__tabs" data-rbt-read-tabs></div>' +
            '<div class="ct-doc__layout"><div class="ct-doc__paper" data-rbt-read-paper></div>' +
            '<aside class="ct-doc__side"><div class="ct-doc__side-title">详情</div><div data-rbt-read-side></div></aside></div></div>';
        document.body.appendChild(mask);
        var index = 0;
        docs.some(function (row, i) {
            if (row.key === contract.key) {
                index = i;
                return true;
            }
            return false;
        });
        function show(i) {
            index = i;
            var current = docs[i] || contract;
            var paper = contractReadBody(item, current);
            mask.querySelector('[data-rbt-read-eyebrow]').textContent = '签署任务 · ' + current.code;
            mask.querySelector('[data-rbt-read-title]').textContent = current.name || '合同';
            mask.querySelector('[data-rbt-read-meta]').textContent = [item.storeName, resolveSignStatus(item, current)].filter(Boolean).join(' · ');
            var tabs = mask.querySelector('[data-rbt-read-tabs]');
            tabs.innerHTML = docs.length > 1 ? docs.map(function (row, n) {
                return '<button type="button" class="ct-doc__tab' + (n === i ? ' is-active' : '') + '" data-rbt-read-tab="' + n + '">' + esc(row.name) + '</button>';
            }).join('') : '';
            var sheet = mask.querySelector('[data-rbt-read-paper]');
            var paperApi = window.LfContract;
            sheet.classList.add('is-laid');
            sheet.style.whiteSpace = 'normal';
            if (paper.seal && paperApi && typeof paperApi.renderSealedContractPaper === 'function') {
                sheet.innerHTML = paperApi.renderSealedContractPaper(paper.body, current.code, paper.seal);
            } else if (paperApi && typeof paperApi.renderContractPaper === 'function') {
                sheet.innerHTML = paperApi.renderContractPaper(paper.body, current.code);
            } else {
                sheet.innerHTML = paper.seal ? sealPaper(paper.body, paper.seal) : esc(paper.body);
            }
            sheet.scrollTop = 0;
            mask.querySelector('[data-rbt-read-side]').innerHTML = contractSide(item, current);
        }
        mask.addEventListener('click', function (event) {
            if (event.target === mask || event.target.closest('[data-rbt-read-close]')) closeContractRead();
            var tab = event.target.closest('[data-rbt-read-tab]');
            if (tab) show(Number(tab.getAttribute('data-rbt-read-tab')) || 0);
            var copy = event.target.closest('[data-rbt-copy]');
            if (copy && navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(copy.getAttribute('data-rbt-copy') || '').then(function () {
                    if (typeof window.showToast === 'function') window.showToast('合同编号已复制', 'success');
                });
            }
        });
        document.addEventListener('keydown', onContractReadKey);
        show(index);
    }

    function onPreviewKey(event) {
        if (event.key === 'Escape') {
            event.stopPropagation();
            closePreview();
        }
    }

    function openPreview(item, contract) {
        if (!item || !contract) return;
        closePreview();
        var mask = document.createElement('div');
        mask.className = 'rbt-demand-contract-mask';
        mask.setAttribute('data-rbt-demand-contract-preview', '1');
        var paperApi = window.LfContract;
        var laid = !!(paperApi && typeof paperApi.renderContractPaper === 'function');
        var paperHtml = laid
            ? paperApi.renderContractPaper(contractBody(item, contract), contract.code)
            : esc(contractBody(item, contract));
        mask.innerHTML =
            '<div class="rbt-demand-contract" role="dialog" aria-modal="true" aria-label="合同预览">' +
            '<div class="rbt-demand-contract__head">' +
            '<div><div class="rbt-demand-contract__eyebrow">合同预览</div>' +
            '<div class="rbt-demand-contract__title">' + esc(contract.name) + '</div>' +
            '<div class="rbt-demand-contract__meta">' + esc(contract.code) + ' · ' + esc(resolveSignStatus(item, contract)) + '</div></div>' +
            '<button type="button" class="rbt-demand-contract__close" data-rbt-demand-contract-close aria-label="关闭">&times;</button></div>' +
            '<div class="rbt-demand-contract__paper' + (laid ? ' is-laid' : '') + '">' + paperHtml + '</div></div>';
        document.body.appendChild(mask);
        mask.addEventListener('click', function (event) {
            if (event.target === mask) closePreview();
        });
        mask.querySelector('[data-rbt-demand-contract-close]').addEventListener('click', closePreview);
        document.addEventListener('keydown', onPreviewKey);
    }

    function agreementContracts(item) {
        var api = window.RbtDemandData;
        if (!canShowContract(item) || !api || typeof api.signContracts !== 'function') return [];
        return api.signContracts(item);
    }

    function contractSection(item, performance) {
        var contracts = agreementContracts(item);
        var head = '<tr><th>协议</th><th>编号</th><th>签署方</th><th>签署状态</th></tr>';
        var body = contracts.map(function (contract) {
            var parties = (contract.parties || []).map(function (party) {
                var name = party.name || (party.role === 'trader' ? '待贸易商接单' : '—');
                return esc(party.roleLabel) + ' ' + esc(name);
            }).join('、');
            var nameCell = performance
                ? esc(contract.name)
                : '<button type="button" class="rbt-demand-contract-link" data-rbt-demand-contract-open="' + esc(contract.key) + '">' + esc(contract.name) + '</button>';
            var codeCell = performance
                ? '<button type="button" class="rbt-demand-contract-link" data-rbt-demand-contract-read="' + esc(contract.key) + '">' + esc(contract.code) + '</button>'
                : esc(contract.code);
            return '<tr><td>' + nameCell + '</td><td>' + codeCell + '</td><td>' + parties +
                '</td><td>' + esc(contract.signStatus || '待签署') + '</td></tr>';
        }).join('');
        var inner = contracts.length
            ? '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>'
            : '<div class="rbt-demand-empty">暂无关联合同</div>';
        return '<div class="supplier-detail-section-title">关联合同</div>' + inner;
    }

    function depositView(item) {
        var storeApi = window.RbtStoreData;
        var store = storeApi && item && typeof storeApi.get === 'function' ? storeApi.get(item.storeCode) : null;
        if (store && (store.depositPaid === true || store.depositPaid === false)) {
            if (store.depositPaid !== true) return { paid: false };
            var file = store.depositVoucher || {};
            return {
                paid: true,
                voucherName: file.name || '缴纳凭证',
                voucherType: file.type || '',
                voucherData: file.data || '',
                uploadedBy: file.uploadedBy || '',
                uploadedAt: file.uploadedAt || ''
            };
        }
        return item && item.guaranteeDeposit;
    }

    function voucherSection(item) {
        var voucher = depositView(item);
        var title = '<div class="supplier-detail-section-title">保证金缴纳凭证</div>';
        if (voucher && voucher.paid === false) {
            return title + '<div class="supplier-detail-grid">' + textCell('缴纳状态', '未缴纳') + '</div>';
        }
        if (!voucher || (!voucher.voucherData && !voucher.auto)) {
            return title + '<div class="rbt-demand-empty">暂无保证金缴纳凭证</div>';
        }
        if (voucher.auto && !voucher.voucherData) {
            return title +
                '<div class="supplier-detail-grid">' +
                textCell('缴纳状态', '已缴纳') +
                textCell('凭证文件', voucher.voucherName || '系统自动审核') +
                textCell('上传人', voucher.uploadedBy || '系统') +
                textCell('上传时间', voucher.uploadedAt) +
                '</div>';
        }
        var isImage = String(voucher.voucherType || '').indexOf('image/') === 0 || /^data:image\//.test(String(voucher.voucherData || ''));
        var preview = isImage
            ? '<img src="' + esc(voucher.voucherData) + '" alt="保证金缴纳凭证" style="display:block;max-width:280px;margin-top:8px;border:1px solid #eee;border-radius:6px;">'
            : '<div style="margin-top:8px;"><a href="' + esc(voucher.voucherData) + '" target="_blank" rel="noopener">查看凭证</a></div>';
        return title +
            '<div class="supplier-detail-grid">' +
            textCell('缴纳状态', voucher.paid ? '已缴纳' : '未缴纳') +
            textCell('凭证文件', voucher.voucherName) +
            textCell('上传人', voucher.uploadedBy) +
            textCell('上传时间', voucher.uploadedAt) +
            '</div>' + preview;
    }

    function relatedDocsSection(item) {
        var api = window.RbtTradeDocs;
        var docs = api && typeof api.docsOfDemand === 'function' ? api.docsOfDemand(item && item.code) : [];
        if ((!docs || !docs.length) && item && item.status !== '门店付款中' && item.status !== '已完成') return '';
        var title = '<div class="supplier-detail-section-title">关联交易单</div>';
        if (!docs || !docs.length) {
            return title + '<div class="rbt-demand-empty">暂无关联交易单</div>';
        }
        var head = '<tr><th>单号</th><th>付款方</th><th>收款方</th><th>收货方</th><th class="is-money">总金额</th><th>状态</th></tr>';
        var body = docs.map(function (row) {
            return '<tr><td><button type="button" class="rbt-demand-contract-link" data-rbt-trade-open="' +
                esc(row.code) + '">' + esc(row.code) + '</button></td><td>' +
                esc(row.buyerName || '—') + '</td><td>' +
                esc(row.sellerName || '—') + '</td><td>' +
                esc(row.receiveName || '—') + '</td><td class="is-money">' +
                money(row.amount) + '</td><td>' + esc(row.status) + '</td></tr>';
        }).join('');
        return title + '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + head +
            '</thead><tbody>' + body + '</tbody></table></div>';
    }

    function logPanel(item) {
        var latest = window.RbtDemandData && typeof window.RbtDemandData.get === 'function'
            ? window.RbtDemandData.get(item.code) || item
            : item;
        var logs = latest.logs || [];
        var rows = logs.length
            ? logs.map(function (row) {
                return (
                    '<tr><td>' + esc(row.content) + '</td><td class="rbt-store-log__who">' +
                    esc(row.operator) + '</td><td class="rbt-store-log__time">' +
                    esc(row.time) + '</td></tr>'
                );
            }).join('')
            : '<tr><td colspan="3" class="rbt-store-log__empty">暂无操作记录</td></tr>';
        return (
            '<div class="supplier-detail-tab"><table class="rbt-store-log"><thead><tr>' +
            '<th>变更内容</th><th class="rbt-store-log__who">变更人</th><th class="rbt-store-log__time">变更时间</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table></div>'
        );
    }

    function demoPayOf(item) {
        var demo = window.RbtDemoTables;
        if (!demo || typeof demo.payOf !== 'function' || !item) return null;
        return demo.payOf(item.ledger || item.code);
    }

    function displayStatus(item, performance) {
        var demo = demoPayOf(item);
        if (performance && demo && demo.fulfillPhase) return demo.fulfillPhase;
        var status = item && item.status;
        var daily = window.RbtDailyFulfill;
        if (performance && daily && typeof daily.phaseLabel === 'function') return daily.phaseLabel(status);
        return status || '—';
    }

    function dailyPanel(item) {
        var demo = window.RbtDemoTables;
        var gua = window.RbtGuaranteePay;
        var rows = item && item.guaranteeOverlay && gua && typeof gua.payDailyRows === 'function'
            ? gua.payDailyRows(item.ledger || item.code)
            : (demo && typeof demo.dailyOf === 'function'
                ? demo.dailyOf(item && item.code)
                : []);
        var days = rows;
        var partyCents = { trader: 0, lengfeng: 0, provider: 0 };
        var hops = window.RbtLedger && typeof window.RbtLedger.settledHops === 'function'
            ? window.RbtLedger.settledHops(item && item.code)
            : null;
        if (hops) {
            partyCents.lengfeng = Math.round((Number(hops.lengfeng) || 0) * 100);
            partyCents.provider = Math.round((Number(hops.provider) || 0) * 100);
        }
        var demoPay = demoPayOf(item);
        if (demoPay) {
            var inflight = 0;
            rows.forEach(function (row) {
                if (row && row.settleStatus === '在途') inflight += Number(row.due) || 0;
            });
            partyCents.trader = Math.round(Math.max(0, (Number(demoPay.fulfilledAmount) || 0) - inflight) * 100);
        }
        var channels = [
            { key: 'Pos', label: 'POS' },
            { key: 'Live', label: '直播' },
            { key: 'Mall', label: '商城' }
        ];
        function addCents(key, value) {
            partyCents[key] += Math.round((Number(value) || 0) * 100);
        }
        function flowCell(value) {
            var text = String(value || '').trim();
            if (!text) return '<td>—</td>';
            return '<td><span class="rbt-daily-flow"><span class="rbt-daily-flow__text" title="' + esc(text) + '">' + esc(text) +
                '</span><button type="button" class="rbt-daily-flow__copy" data-rbt-flow-copy="' + esc(text) + '" aria-label="复制通道流水">' +
                '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">' +
                '<rect x="5.2" y="5.2" width="8" height="8" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.2"></rect>' +
                '<path d="M3.2 10.6H2.8A1.2 1.2 0 0 1 1.6 9.4V2.8A1.2 1.2 0 0 1 2.8 1.6H9.4A1.2 1.2 0 0 1 10.6 2.8V3.4" fill="none" stroke="currentColor" stroke-width="1.2"></path>' +
                '</svg></button></span></td>';
        }
        function moneyCells(values) {
            return values.map(function (value) {
                return '<td class="is-money">' + money(value) + '</td>';
            }).join('');
        }
        var body = rows.length
            ? rows.map(function (row) {
                if (row.settleStatus === '已结款' && !demoPay) addCents('trader', row.settleAmount);
                return (
                    '<tr><td>' + esc(row.date) +
                    '</td><td>' + esc(row.payNo || '—') +
                    '</td><td>' + esc(row.settleStatus || '—') +
                    '</td>' + flowCell(row.channelFlow) +
                    '<td>' + esc(row.payeeRole || '—') +
                    '</td><td>' + esc(row.payeeName || '—') +
                    '</td><td>' + esc(row.payWay || row.channel || '—') +
                    '</td><td>' + esc(row.payAccount || '—') +
                    '</td><td class="is-money">' + money(row.turnover) +
                    '</td>' + moneyCells([row.commission, row.incomePos, row.incomeLive, row.incomeMall]) +
                    '<td>' + esc(row.ratioMode || '—') + '</td>' +
                    channels.map(function (channel) {
                        return '<td>' + esc(row['ratio' + channel.key] || '—') + '</td>';
                    }).join('') +
                    moneyCells([row.due, row.duePos, row.dueLive, row.dueMall]) +
                    '<td class="is-money">' + money(row.actual) +
                    '</td><td class="is-money">' + money(row.settleAmount) +
                    '</td><td class="is-money">' + money(row.arrears) +
                    '</tr>'
                );
            }).join('')
            : '<tr><td class="is-empty" colspan="24">暂无已发生的付款。</td></tr>';
        ensureAmountGroupStyle();
        return (
            '<div class="supplier-detail-tab">' +
            dailySummary(item, days, partyCents) +
            '<div class="supplier-detail-section-title">付款明细</div>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' +
            '<tr>' +
            '<th rowspan="2">日期</th><th rowspan="2">付款子单号</th><th rowspan="2">结款状态</th><th rowspan="2">通道流水</th>' +
            '<th rowspan="2">角色</th><th rowspan="2">收款方名称</th><th rowspan="2">支付方式</th><th rowspan="2">付款账户</th>' +
            '<th class="is-money" rowspan="2">营业流水</th>' +
            '<th class="rbt-amount-group" colspan="4">所得收入</th>' +
            '<th class="rbt-amount-group" colspan="4">结算比例</th>' +
            '<th class="rbt-amount-group" colspan="4">应付款</th>' +
            '<th class="is-money" rowspan="2">实付</th>' +
            '<th class="is-money" rowspan="2">已结</th>' +
            '<th class="is-money" rowspan="2">欠款</th>' +
            '</tr><tr>' +
            '<th class="is-money">总额</th>' +
            channels.map(function (channel) { return '<th class="is-money">' + esc(channel.label) + '</th>'; }).join('') +
            '<th>方式</th>' +
            channels.map(function (channel) { return '<th>' + esc(channel.label) + '</th>'; }).join('') +
            '<th class="is-money">应付</th>' +
            channels.map(function (channel) { return '<th class="is-money">' + esc(channel.label) + '</th>'; }).join('') +
            '</tr></thead><tbody>' + body + '</tbody></table></div></div>'
        );
    }

    /* 付款汇总与付款列表、首页同一口径：剩余付款额 = 总金额 − 已付款金额。日均付款额 = 累计付款额 ÷ 已付款天数。 */
    function dailySummary(item, rows, partyCents) {
        var demo = demoPayOf(item);
        var live = null;
        if (item && item.guaranteeOverlay && window.RbtRisk && typeof window.RbtRisk.assessDays === 'function') {
            var liveDays = window.RbtDailyFulfill && typeof window.RbtDailyFulfill.daysOf === 'function'
                ? window.RbtDailyFulfill.daysOf(item)
                : [];
            live = window.RbtRisk.assessDays(liveDays, window.RbtRisk.receivableOf(item), item.amount, item);
        }
        var fact = demo
            ? {
                due: demo.fulfilledAmount,
                actual: demo.fulfilledAmount,
                gap: demo.fulfillGap,
                progress: live && live.progress ? live.progress : demo.fulfillProgress,
                baseline: demo.fulfillBaseline,
                grade: live && live.grade ? live.grade : demo.riskGrade
            }
            : { due: '0.00', actual: '0.00', gap: '0.00', progress: '—', baseline: '—', grade: '—' };
        var grades = { '正常': 1, '关注': 1, '预警': 1, '异常': 1 };
        var grade = fact.grade && grades[fact.grade]
            ? '<span class="rbt-risk-tag is-' + fact.grade + '">' + esc(fact.grade) + '</span>'
            : esc(fact.grade || '—');
        /* 已付款只计结给贸易商、并且已经结款的金额。冷丰收款、服务商收款看结款台账里已结款的货款和服务费。 */
        ensureAmountGroupStyle();
        var cells = [
            { text: money(item && item.amount), money: true },
            { text: money(fact.due), money: true },
            { text: money(fact.actual), money: true },
            { text: money(fact.gap), money: true },
            { text: fact.progress || '—', money: false },
            { text: fact.baseline || '—', money: false },
            { html: grade, money: false },
            { text: money(partyCents.trader / 100), money: true },
            { text: money(partyCents.lengfeng / 100), money: true },
            { text: money(partyCents.provider / 100), money: true }
        ];
        var head = '<tr>' +
            '<th class="is-money">总金额</th>' +
            '<th class="is-money">应付款</th>' +
            '<th class="is-money">已付款</th>' +
            '<th class="is-money">剩余付款额</th>' +
            '<th>日均付款额</th>' +
            '<th>生效基准</th>' +
            '<th>付款风险等级</th>' +
            '<th class="is-money">贸易商收款</th>' +
            '<th class="is-money">冷丰收款</th>' +
            '<th class="is-money">服务商收款</th>' +
            '</tr>';
        var body = '<tr>' + cells.map(function (cell) {
            if (cell.html) return '<td>' + cell.html + '</td>';
            return '<td' + (cell.money ? ' class="is-money"' : '') + '>' + esc(cell.text) + '</td>';
        }).join('') + '</tr>';
        return '<div class="supplier-detail-section-title">付款汇总</div>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + head +
            '</thead><tbody>' + body + '</tbody></table></div>';
    }

    function gradeTag(grade) {
        var grades = { '正常': 1, '关注': 1, '预警': 1, '异常': 1 };
        if (!grades[grade]) return esc(grade || '—');
        return '<span class="rbt-risk-tag is-' + grade + '">' + esc(grade) + '</span>';
    }

    function ticketClock(value) {
        if (!value) return '—';
        return String(value).replace('T', ' ').slice(0, 19);
    }

    /* 付款单上的风险记录：历史预警按每日付款回放，处理工单与异常付款数据里提交的是同一批。 */
    function riskPanel(item) {
        var risk = window.RbtRisk;
        var demo = demoPayOf(item);
        var now = { grade: demo && demo.riskGrade ? demo.riskGrade : '—' };
        if (item && item.guaranteeOverlay && risk && typeof risk.assessDays === 'function') {
            var liveDays = window.RbtDailyFulfill && typeof window.RbtDailyFulfill.daysOf === 'function'
                ? window.RbtDailyFulfill.daysOf(item)
                : [];
            var liveFact = risk.assessDays(liveDays, risk.receivableOf(item), item.amount, item);
            if (liveFact && liveFact.grade) now.grade = liveFact.grade;
        }
        var episodes = risk && typeof risk.alertHistory === 'function' ? risk.alertHistory(item) : [];
        var tickets = risk && typeof risk.handleHistory === 'function'
            ? risk.handleHistory('ledger:' + (item && item.code ? item.code : '')).slice().reverse()
            : [];
        var episodeRows = episodes.length
            ? episodes.map(function (row) {
                return '<tr><td>' + esc(row.start) + '</td><td>' + esc(row.end) + '</td><td>' + gradeTag(row.grade) +
                    '</td><td>' + esc(row.streak) + '</td><td>' + esc(row.progress || '—') +
                    '</td><td class="is-money">' + esc(money(row.gap)) + '</td></tr>';
            }).join('')
            : '<tr><td class="is-empty" colspan="6">还没有出现过关注、预警或异常。</td></tr>';
        var ticketRows = tickets.length
            ? tickets.map(function (ticket) {
                return '<tr><td>' + esc(ticket.no || '—') + '</td><td>' + esc(ticketClock(ticket.at)) +
                    '</td><td>' + esc(ticket.status || '—') + '</td><td>' + gradeTag(ticket.grade) +
                    '</td><td>' + esc(ticket.streak === '' || ticket.streak == null ? '—' : ticket.streak) +
                    '</td><td class="is-money">' + esc(money(ticket.gap)) +
                    '</td><td class="rbt-cell-wrap">' + esc(ticket.measure || '—') +
                    '</td><td class="rbt-cell-wrap">' + esc(ticket.result || '—') +
                    '</td><td>' + esc(ticket.handler || '—') +
                    '</td><td class="rbt-cell-wrap">' + esc(ticket.note || '—') + '</td></tr>';
            }).join('')
            : '<tr><td class="is-empty" colspan="10">还没有处理工单。</td></tr>';
        var currentText = now.grade && now.grade !== '—'
            ? ('当前付款风险等级 ' + gradeTag(now.grade) + '。')
            : '这笔付款已结束，不再评级。';
        ensureAmountGroupStyle();
        return '<div class="supplier-detail-tab">' +
            '<div class="supplier-detail-section-title">历史预警</div>' +
            '<p class="rbt-risk-record-tip">按这张付款单的每日付款逐日回放。连续几天是同一等级就并成一段；等级变了，或回到正常，就另起一段。信号回落后，连续好转满治愈观察天数才降级。' +
            currentText + '</p>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead><tr>' +
            '<th>开始日期</th><th>结束日期</th><th>付款风险等级</th><th>连续未付款天数</th><th>日均付款额</th><th class="is-money">剩余应付</th>' +
            '</tr></thead><tbody>' + episodeRows + '</tbody></table></div>' +
            '<div class="supplier-detail-section-title">处理工单</div>' +
            '<p class="rbt-risk-record-tip">在异常付款数据里提交的工单记在这张付款单上。等级恢复正常、异常列表里看不到这条之后，这里仍可回看。</p>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead><tr>' +
            '<th>工单号</th><th>提交时间</th><th>工单状态</th><th>当时等级</th><th>连续未付款天数</th><th class="is-money">剩余应付</th>' +
            '<th>处置措施</th><th>处置结果</th><th>处理人</th><th>说明</th>' +
            '</tr></thead><tbody>' + ticketRows + '</tbody></table></div></div>';
    }

    function plainCents(value) {
        var num = Number(String(value == null ? '' : value).replace(/[¥,\s]/g, ''));
        if (!isFinite(num)) return 0;
        return Math.round(num * 100);
    }

    function plainYuan(cents) {
        var abs = Math.abs(Math.round(cents));
        return (cents < 0 ? '-' : '') + Math.floor(abs / 100) + '.' + String(abs % 100).padStart(2, '0');
    }

    function shippedBySku(item) {
        var map = {};
        (item.shipments || []).forEach(function (row) {
            if (!row || !row.skuCode) return;
            if (!map[row.skuCode]) map[row.skuCode] = { qty: 0, amount: 0 };
            map[row.skuCode].qty += Number(row.qty) || 0;
            map[row.skuCode].amount += plainCents(row.amount);
        });
        return map;
    }

    function shipSection(item) {
        if (!item || (item.status !== '平台履约中' && !(item.shipments && item.shipments.length))) return '';
        /* 付款相关页只读查看发货记录，新增商品、发货、发货完成和删除仍在需求单管理操作。 */
        var records = (item.shipments || []).map(function (row) {
            var confirmQty = row.confirmed ? (row.confirmQty || row.qty) : '—';
            return '<tr><td>' + esc(row.name) + '</td><td>' + esc(row.skuCode) + '</td><td>' + esc(row.qty) + '</td>' +
                '<td class="is-money">¥' + esc(row.amount) + '</td><td>' + esc(row.logisticsNo || '—') + '</td>' +
                '<td>' + esc(confirmQty) + '</td></tr>';
        }).join('');
        var table = records
            ? '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead><tr><th>商品</th><th>商品编码</th><th>发货数量</th><th class="is-money">发货金额</th><th>物流单号</th><th>确认数量</th></tr></thead><tbody>' +
                records + '</tbody></table></div>'
            : '<div class="rbt-demand-empty">还没有发货记录</div>';
        return '<div class="supplier-detail-section-title">发货信息</div>' + table;
    }

    function voucherIsImage(voucher) {
        return !!(voucher && (String(voucher.type || '').indexOf('image/') === 0 || /^data:image\//.test(String(voucher.data || ''))));
    }

    function closeVoucherPreview() {
        document.querySelectorAll('[data-rbt-voucher-lightbox]').forEach(function (node) {
            node.remove();
        });
        document.removeEventListener('keydown', onVoucherPreviewKey);
    }

    function onVoucherPreviewKey(event) {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        closeVoucherPreview();
    }

    function openVoucherPreview(src, title, kind) {
        if (!src) return;
        if (kind !== 'image') {
            window.open(src, '_blank', 'noopener');
            return;
        }
        closeVoucherPreview();
        ensureVoucherPreviewStyle();
        var mask = document.createElement('div');
        mask.className = 'erp-modal-backdrop erp-modal-backdrop--over-drawer mdm-photo-lightbox';
        mask.setAttribute('data-rbt-voucher-lightbox', '1');
        mask.innerHTML =
            '<div class="mdm-photo-lightbox__box" role="dialog" aria-modal="true" aria-label="' + esc(title || '查看大图') + '">' +
            '<div class="mdm-photo-lightbox__head">' +
            '<div class="mdm-photo-lightbox__title">' + esc(title || '查看大图') + '</div>' +
            '<button type="button" class="erp-modal__header-btn" data-rbt-voucher-lightbox-close aria-label="关闭">&times;</button></div>' +
            '<img class="mdm-photo-lightbox__img" src="' + esc(src) + '" alt="' + esc(title || '付款凭证') + '"></div>';
        document.body.appendChild(mask);
        mask.addEventListener('click', function (event) {
            if (event.target === mask || event.target.closest('[data-rbt-voucher-lightbox-close]')) closeVoucherPreview();
        });
        document.addEventListener('keydown', onVoucherPreviewKey);
    }

    function bindVoucherPreview(root) {
        if (!root) return;
        root.querySelectorAll('[data-rbt-voucher-preview]').forEach(function (node) {
            node.addEventListener('click', function (event) {
                event.preventDefault();
                var img = node.tagName === 'IMG' ? node : node.querySelector('img');
                var src = (img && img.getAttribute('src')) || node.getAttribute('data-rbt-voucher-src') || '';
                var title = node.getAttribute('data-rbt-voucher-title') || (img && img.getAttribute('alt')) || '付款凭证';
                var kind = node.getAttribute('data-rbt-voucher-preview') || 'image';
                openVoucherPreview(src, title, kind);
            });
        });
    }

    function voucherUploadSection(voucher, title, pendingLabel, inputAttr, description, readonly, actionsHtml) {
        var uploaded = !!(voucher && voucher.name);
        var isImage = uploaded && voucherIsImage(voucher);
        var canPreview = uploaded && !!voucher.data;
        ensureVoucherPreviewStyle();
        var preview = isImage
            ? '<button type="button" class="rbt-supplement__preview-btn" data-rbt-voucher-preview="image" data-rbt-voucher-title="' + esc(title) + '" aria-label="查看' + esc(title) + '大图">' +
                '<img class="rbt-supplement__preview" src="' + esc(voucher.data) + '" alt="' + esc(title) + '"></button>'
            : '';
        var fileHtml = canPreview
            ? '<button type="button" class="rbt-supplement__file-link" data-rbt-voucher-preview="' + (isImage ? 'image' : 'file') + '" data-rbt-voucher-src="' + esc(voucher.data) + '" data-rbt-voucher-title="' + esc(title) + '">' + esc(voucher.name) + '</button>'
            : esc(voucher && voucher.name);
        var meta = uploaded
            ? '<p class="rbt-supplement__file">' + fileHtml + '</p>' +
                '<p class="rbt-supplement__meta">' + esc(voucher.uploadedBy || '—') + ' · ' + esc(voucher.uploadedAt || '—') + '</p>'
            : '<p class="rbt-supplement__meta">' + (readonly ? '还没有凭证。' : '还没有凭证，支持 jpg、png、pdf 格式。') + '</p>';
        var upload = readonly
            ? ''
            : '<label class="rbt-supplement__upload">' + (uploaded ? '重新上传' : '上传凭证') +
                '<input type="file" accept="image/*,.pdf" ' + inputAttr + ' hidden></label>';
        return '<div class="rbt-supplement">' +
            preview +
            '<div class="rbt-supplement__main">' +
            '<div class="rbt-supplement__head"><span>' + esc(title) + '</span>' +
            '<em class="rbt-supplement__tag' + (uploaded ? ' is-done' : '') + '">' + (uploaded ? '已上传' : esc(pendingLabel)) + '</em></div>' +
            (description ? '<p class="rbt-supplement__gap">' + esc(description) + '</p>' : '') +
            meta +
            '</div>' +
            (actionsHtml || upload) + '</div>';
    }

    function supplementSection(item) {
        if (!item || (item.status !== '门店付款中' && item.status !== '已完成')) return '';
        var shipped = shippedCents(item);
        var total = plainCents(item.amount);
        if (!item.shipments || !item.shipments.length || shipped <= total) return '';
        return voucherUploadSection(item.supplementVoucher, '补缴凭证', '待补缴', 'data-rbt-supplement',
            '发货金额 ' + money(plainYuan(shipped)) + '，超出总金额 ' + money(plainYuan(shipped - total)));
    }

    function paymentVoucherSection(item) {
        if (!item || item.paymentMethod !== '线下转账' || item.status !== '平台履约中') return '';
        return voucherUploadSection(item.paymentVoucher, '付款凭证', '待上传', 'data-rbt-payment-voucher');
    }

    function payWayText(item) {
        var api = window.RbtDemandData;
        if (api && typeof api.payWayOf === 'function') return api.payWayOf(item);
        return item && item.paymentMethod === '线下转账' ? '线下转账' : '线上支付';
    }

    function traderVoucherOf(item) {
        if (!item) return null;
        if (item.paymentVoucher && item.paymentVoucher.name) return item.paymentVoucher;
        return item.payVoucher || null;
    }

    function payVoucherCard(title, voucher, inputAttr, readonly) {
        return voucherUploadSection(voucher, title, '待上传', inputAttr, '', readonly);
    }

    function payVoucherSection(item) {
        if (!item || payWayText(item) !== '线下转账') return '';
        if (item.status !== '平台履约中' && item.status !== '门店付款中' && item.status !== '已完成') return '';
        /* 付款单只读查看贸易商付款凭证，上传仍在需求单管理。 */
        return payVoucherCard('贸易商付款凭证', traderVoucherOf(item), 'data-rbt-pay-voucher', true);
    }

    function collectVoucherOf(item, role) {
        if (!item) return null;
        return role === 'provider' ? item.providerCollectVoucher : item.lengfengCollectVoucher;
    }

    var providerPendingByCode = {};

    function providerPendingFile(item) {
        var pending = item && item.code ? providerPendingByCode[item.code] : null;
        return pending && pending.file && pending.file.name ? pending.file : null;
    }

    function collectVoucherCard(item, role) {
        var title = role === 'provider' ? '冷丰付服务商付款凭证' : '冷丰采购付款凭证';
        if (role !== 'provider') {
            return payVoucherCard(title, collectVoucherOf(item, role), 'data-rbt-collect-voucher="' + role + '"');
        }
        /* 冷丰付服务商付款凭证：上传或重新上传后先预览，点保存才写入。 */
        ensureVoucherPreviewStyle();
        var saved = collectVoucherOf(item, role);
        var pendingFile = providerPendingFile(item);
        var voucher = pendingFile || saved;
        var uploaded = !!(voucher && voucher.name);
        var waitingSave = !!pendingFile;
        var isImage = uploaded && voucherIsImage(voucher);
        var canPreview = uploaded && !!voucher.data;
        var preview = isImage && canPreview
            ? '<button type="button" class="rbt-supplement__preview-btn" data-rbt-voucher-preview="image" data-rbt-voucher-title="' + esc(title) + '" aria-label="查看' + esc(title) + '大图">' +
                '<img class="rbt-supplement__preview" src="' + esc(voucher.data) + '" alt="' + esc(title) + '"></button>'
            : '';
        var fileHtml = canPreview
            ? '<button type="button" class="rbt-supplement__file-link" data-rbt-voucher-preview="' + (isImage ? 'image' : 'file') + '" data-rbt-voucher-src="' + esc(voucher.data) + '" data-rbt-voucher-title="' + esc(title) + '">' + esc(voucher.name) + '</button>'
            : esc(voucher && voucher.name);
        var meta = waitingSave
            ? '<p class="rbt-supplement__file">' + fileHtml + '</p>' +
                '<p class="rbt-supplement__meta">请确认后保存。</p>'
            : (uploaded
                ? '<p class="rbt-supplement__file">' + fileHtml + '</p>' +
                    '<p class="rbt-supplement__meta">' + esc(voucher.uploadedBy || '—') + ' · ' + esc(voucher.uploadedAt || '—') + '</p>'
                : '<p class="rbt-supplement__meta">还没有凭证，支持 jpg、png、pdf 格式。</p>');
        var status = waitingSave ? '待保存' : (uploaded ? '已上传' : '待上传');
        var save = (!uploaded || waitingSave)
            ? '<button type="button" class="rbt-supplement__save" data-rbt-provider-save>保存</button>'
            : '';
        return '<div class="rbt-supplement" data-rbt-provider-form>' +
            preview +
            '<div class="rbt-supplement__main">' +
            '<div class="rbt-supplement__head"><span>' + esc(title) + '</span>' +
            '<em class="rbt-supplement__tag' + (uploaded && !waitingSave ? ' is-done' : '') + '">' + status + '</em></div>' +
            meta +
            '</div>' +
            '<div class="rbt-supplement__actions">' +
            '<label class="rbt-supplement__upload">' + (uploaded ? '重新上传' : '上传凭证') +
            '<input type="file" accept="image/*,.pdf" data-rbt-provider-file hidden></label>' +
            save +
            '</div></div>';
    }

    function providerFeeAmount(item) {
        var pack = window.RbtDemandData && typeof window.RbtDemandData.deductSettlement === 'function'
            ? window.RbtDemandData.deductSettlement(item)
            : null;
        var num = Number(pack && pack.provider);
        return isFinite(num) ? num : 0;
    }

    function needsProviderVoucher(item) {
        /* 线下转账且需求单写了给服务商的服务费，才上传冷丰付服务商付款凭证。没有服务费金额则隐藏这一栏。 */
        return payWayText(item) === '线下转账' &&
            !!(item && String(item.providerName || '').trim()) &&
            providerFeeAmount(item) > 0;
    }

    function canShowPayDetailVoucher(item) {
        return !!(item && (item.status === '平台履约中' || item.status === '门店付款中' || item.status === '已完成'));
    }

    function purchasePaysOf(item) {
        var api = window.RbtDemandData;
        if (item && item.code && api && typeof api.purchasePaysOf === 'function') return api.purchasePaysOf(item.code) || [];
        return item && Array.isArray(item.purchasePays) ? item.purchasePays : [];
    }

    function namedPurchasePays(item) {
        return purchasePaysOf(item).filter(function (pay) {
            var name = String(pay && pay.supplierName || '').trim();
            return name && name !== '真实供应商' && pay.voucher && String(pay.voucher.name || '').trim();
        });
    }

    var purchaseDraftByCode = {};
    var purchasePendingByCode = {};

    function purchaseDraftOpen(item) {
        return !!(item && item.code && purchaseDraftByCode[item.code]);
    }

    function purchasePendingOf(item) {
        return item && item.code ? purchasePendingByCode[item.code] : null;
    }

    function purchasePendingFile(item) {
        var pending = purchasePendingOf(item);
        return pending && pending.file && pending.file.name ? pending.file : null;
    }

    function purchasePayCard(pay, showAdd) {
        var amount = pay && pay.amount ? ('¥' + pay.amount) : '—';
        var replaceAttr = 'data-rbt-purchase-replace="' + esc(pay && pay.id || '') + '"';
        var actions = '<div class="rbt-supplement__actions">' +
            '<label class="rbt-supplement__upload">重新上传<input type="file" accept="image/*,.pdf" ' + replaceAttr + ' hidden></label>' +
            (showAdd ? '<button type="button" class="rbt-supplement__add" data-rbt-purchase-add>新增凭证</button>' : '') +
            '</div>';
        return voucherUploadSection(
            pay && pay.voucher,
            '冷丰采购付款凭证',
            '待上传',
            replaceAttr,
            '供应商 ' + ((pay && pay.supplierName) || '—') + ' · 付款金额 ' + amount,
            false,
            actions
        );
    }

    function purchasePayFormHtml(item, draft) {
        ensureVoucherPreviewStyle();
        var pending = purchasePendingOf(item) || {};
        var file = purchasePendingFile(item);
        var uploaded = !!file;
        var isImage = uploaded && voucherIsImage(file);
        var preview = isImage && file.data
            ? '<button type="button" class="rbt-supplement__preview-btn" data-rbt-voucher-preview="image" data-rbt-voucher-title="冷丰采购付款凭证" aria-label="查看冷丰采购付款凭证大图">' +
                '<img class="rbt-supplement__preview" src="' + esc(file.data) + '" alt="冷丰采购付款凭证"></button>'
            : '';
        var fileHtml = uploaded && file.data
            ? '<button type="button" class="rbt-supplement__file-link" data-rbt-voucher-preview="' + (isImage ? 'image' : 'file') + '" data-rbt-voucher-src="' + esc(file.data) + '" data-rbt-voucher-title="冷丰采购付款凭证">' + esc(file.name) + '</button>'
            : (uploaded ? esc(file.name) : '');
        var fields = '<div class="rbt-pay-payform">' +
            '<label>供应商名称<input type="text" data-rbt-purchase-supplier placeholder="填写供应商名称" value="' + escAttr(pending.supplierName || '') + '"></label>' +
            '<label>付款金额<input type="text" inputmode="decimal" data-rbt-purchase-amount placeholder="0.00" value="' + escAttr(pending.amount || '') + '"></label>' +
            '</div>' +
            (uploaded
                ? '<p class="rbt-supplement__file">' + fileHtml + '</p>' +
                    '<p class="rbt-supplement__meta">请填写供应商名称和付款金额。</p>'
                : '<p class="rbt-supplement__meta">还没有凭证，支持 jpg、png、pdf 格式。</p>');
        var del = draft
            ? '<button type="button" class="rbt-supplement__del" data-rbt-purchase-draft-del>删除</button>'
            : '';
        var save = '<button type="button" class="rbt-supplement__save" data-rbt-purchase-save>保存</button>';
        return '<div class="rbt-supplement" data-rbt-purchase-form' + (draft ? ' data-rbt-purchase-draft="1"' : '') + '>' +
            preview +
            '<div class="rbt-supplement__main">' +
            '<div class="rbt-supplement__head"><span>冷丰采购付款凭证</span>' +
            '<em class="rbt-supplement__tag' + (uploaded ? ' is-done' : '') + '">' + (uploaded ? '待填写' : '待上传') + '</em></div>' +
            fields +
            '</div>' +
            '<div class="rbt-supplement__actions">' +
            '<label class="rbt-supplement__upload">' + (uploaded ? '重新上传' : '上传凭证') +
            '<input type="file" accept="image/*,.pdf" data-rbt-purchase-file hidden></label>' +
            save +
            del +
            '</div></div>';
    }

    function onlinePurchasesOf(item) {
        var api = window.RbtDemandData;
        if (item && item.code && api && typeof api.listOnlinePurchases === 'function') {
            return api.listOnlinePurchases(item.code) || [];
        }
        return [];
    }

    function onlinePurchaseSection(item) {
        if (!canShowPayDetailVoucher(item)) return '';
        var rows = onlinePurchasesOf(item);
        if (!rows.length) return '';
        /* 线上采购按采购单入账，付款详情只看采购单，不上传付款凭证。 */
        return rows.map(function (po) {
            var settled = po.payStatus === '已结款';
            var account = payeeAccount(po.supplierName);
            return '<div class="rbt-supplement">' +
                '<div class="rbt-supplement__main">' +
                '<div class="rbt-supplement__head"><span>线上采购单</span>' +
                '<em class="rbt-supplement__tag' + (settled ? ' is-done' : '') + '">' + esc(po.payStatus || '待付款') + '</em></div>' +
                '<p class="rbt-supplement__gap">采购单号 ' + esc(po.poNo || '—') +
                ' · 供应商 ' + esc(po.supplierName || '—') +
                ' · 收款账户 ' + esc(account.accountNo || '—') +
                ' · 付款金额 ' + money(po.amount) + '</p>' +
                '<p class="rbt-supplement__meta">' + esc(po.docStatus || '—') +
                (po.paidAt ? ' · ' + esc(po.paidAt) : (po.createdAt ? ' · ' + esc(po.createdAt) : '')) + '</p>' +
                '</div></div>';
        }).join('');
    }

    function hasOfflinePurchase(item) {
        if (namedPurchasePays(item).length) return true;
        var api = window.RbtDemandData;
        var list = api && typeof api.listOfflinePurchases === 'function' ? api.listOfflinePurchases() : [];
        return (list || []).some(function (row) {
            return row && item && row.demandCode === item.code && (row.pays || []).some(function (pay) {
                var name = String(pay && pay.supplierName || '').trim();
                return name && name !== '真实供应商' && pay.voucher && String(pay.voucher.name || '').trim();
            });
        });
    }

    function needsOfflinePurchaseVoucher(item) {
        if (!onlinePurchasesOf(item).length) return true;
        return hasOfflinePurchase(item);
    }

    function purchaseVoucherSection(item) {
        if (!canShowPayDetailVoucher(item)) return '';
        if (!needsOfflinePurchaseVoucher(item)) return '';
        /* 线下采购才上传冷丰采购付款凭证。卡片上始终显示供应商名称和付款金额，未填写也可先上传凭证。确定后结款台账按一家供应商记一条。下一张操作卡片要点新增凭证才出现。 */
        var pays = namedPurchasePays(item);
        var draft = purchaseDraftOpen(item);
        var pending = !!purchasePendingFile(item);
        var pendingState = purchasePendingOf(item) || {};
        var replaceId = pendingState.payId || '';
        var html = pays.map(function (pay, index) {
            if (replaceId && pay && pay.id === replaceId && pending) return purchasePayFormHtml(item, false);
            return purchasePayCard(pay, index === pays.length - 1 && !draft && !pending);
        }).join('');
        if (!pays.length) html += purchasePayFormHtml(item, false);
        else if ((draft || pending) && !replaceId) html += purchasePayFormHtml(item, true);
        return html;
    }

    function offlineVoucherSection(item, performance) {
        if (!performance || !canShowPayDetailVoucher(item)) return '';
        var offline = payWayText(item) === '线下转账';
        var onlineHtml = onlinePurchaseSection(item);
        var html = '';
        if (offline) html += payVoucherSection(item);
        html += purchaseVoucherSection(item);
        if (needsProviderVoucher(item)) html += collectVoucherCard(item, 'provider');
        var out = '';
        if (onlineHtml) out += '<div class="supplier-detail-section-title">线上采购单</div>' + onlineHtml;
        if (html) out += '<div class="supplier-detail-section-title">付款凭证</div>' + html;
        /* 付款详情上传线下采购、冷丰付服务商付款凭证。线上采购单只读。贸易商付款凭证只读。需求单详情仍走原来的付款凭证。 */
        return out;
    }

    function bindPayFile(root, selector, save, onSaved) {
        var input = root && root.querySelector(selector);
        if (!input) return;
        input.addEventListener('change', function () {
            var file = input.files && input.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function () {
                var result = save && save({
                    name: file.name,
                    type: file.type,
                    data: reader.result
                });
                if (!result || !result.ok) {
                    window.alert((result && result.reason) || '上传失败');
                    return;
                }
                if (typeof onSaved === 'function') onSaved(result.demand);
                else reopenDemand(root && root.getAttribute && root.getAttribute('data-demand-code'));
            };
            reader.readAsDataURL(file);
        });
    }

    function itemCode(root) {
        var drawer = root && root.closest ? root.closest('[data-rbt-demand-drawer]') : root;
        var meta = drawer && drawer.querySelector('.store-drawer__meta');
        var text = meta ? meta.textContent : '';
        var matched = String(text || '').match(/XQ\d+/);
        return matched ? matched[0] : '';
    }

    function bindPayVoucher(root, item) {
        if (root && item && item.code) root.setAttribute('data-demand-code', item.code);
        bindVoucherPreview(root);
    }

    function bindCollectVoucher(root, item) {
        if (!root || !item) return;
        var input = root.querySelector('[data-rbt-provider-file]');
        if (input) {
            input.addEventListener('change', function () {
                var file = input.files && input.files[0];
                if (!file) return;
                var reader = new FileReader();
                reader.onload = function () {
                    providerPendingByCode[item.code] = {
                        file: { name: file.name, type: file.type, data: reader.result }
                    };
                    reopenDemand(item.code);
                };
                reader.readAsDataURL(file);
            });
        }
        var saveBtn = root.querySelector('[data-rbt-provider-save]');
        if (saveBtn) {
            saveBtn.addEventListener('click', function () {
                var file = providerPendingFile(item);
                if (!file) {
                    window.alert('请先上传付款凭证');
                    return;
                }
                var api = window.RbtDemandData;
                var result = api && api.saveCollectVoucher ? api.saveCollectVoucher(item.code, 'provider', file, '王丽') : null;
                if (!result || !result.ok) {
                    window.alert((result && result.reason) || '上传失败');
                    return;
                }
                delete providerPendingByCode[item.code];
                reopenDemand(item.code);
                window.dispatchEvent(new Event('focus'));
            });
        }
    }

    function savePurchaseFromDetail(item, spec) {
        var api = window.RbtDemandData;
        var result = api && api.savePurchasePay ? api.savePurchasePay(
            { kind: 'demand', demandCode: item.code },
            spec,
            '王丽'
        ) : null;
        if (!result || !result.ok) {
            window.alert((result && result.reason) || '上传失败');
            return false;
        }
        if (item && item.code) {
            delete purchaseDraftByCode[item.code];
            delete purchasePendingByCode[item.code];
        }
        reopenDemand(item.code);
        window.dispatchEvent(new Event('focus'));
        return true;
    }

    function bindPurchaseVoucher(root, item) {
        if (!root || !item) return;
        var addBtn = root.querySelector('[data-rbt-purchase-add]');
        if (addBtn) {
            addBtn.addEventListener('click', function () {
                purchaseDraftByCode[item.code] = true;
                reopenDemand(item.code);
            });
        }
        var delBtn = root.querySelector('[data-rbt-purchase-draft-del]');
        var form = root.querySelector('[data-rbt-purchase-form]');
        function rememberPendingFields() {
            if (!form || !item.code) return;
            var pending = purchasePendingByCode[item.code] || {};
            var supplier = form.querySelector('[data-rbt-purchase-supplier]');
            var amount = form.querySelector('[data-rbt-purchase-amount]');
            pending.supplierName = supplier ? supplier.value : (pending.supplierName || '');
            pending.amount = amount ? amount.value : (pending.amount || '');
            purchasePendingByCode[item.code] = pending;
        }
        function draftOperated() {
            if (!form) return false;
            var supplier = form.querySelector('[data-rbt-purchase-supplier]');
            var amount = form.querySelector('[data-rbt-purchase-amount]');
            return !!(supplier && String(supplier.value || '').trim()) || !!(amount && String(amount.value || '').trim());
        }
        function syncDraftDelete() {
            if (delBtn) delBtn.hidden = draftOperated();
        }
        if (delBtn) {
            delBtn.addEventListener('click', function () {
                if (draftOperated()) return;
                delete purchaseDraftByCode[item.code];
                delete purchasePendingByCode[item.code];
                reopenDemand(item.code);
            });
            syncDraftDelete();
        }
        if (form) {
            form.querySelectorAll('[data-rbt-purchase-supplier], [data-rbt-purchase-amount]').forEach(function (input) {
                input.addEventListener('input', function () {
                    rememberPendingFields();
                    syncDraftDelete();
                });
            });
        }
        var saveBtn = form && form.querySelector('[data-rbt-purchase-save]');
        if (saveBtn) {
            saveBtn.addEventListener('click', function () {
                rememberPendingFields();
                var pending = purchasePendingOf(item) || {};
                var file = purchasePendingFile(item);
                if (!file) {
                    window.alert('请先上传付款凭证');
                    return;
                }
                savePurchaseFromDetail(item, {
                    payId: pending.payId || '',
                    supplierName: pending.supplierName || '',
                    amount: pending.amount || '',
                    file: file
                });
            });
        }
        var addInput = form && form.querySelector('[data-rbt-purchase-file]');
        if (addInput) {
            addInput.addEventListener('change', function () {
                var file = addInput.files && addInput.files[0];
                if (!file) return;
                rememberPendingFields();
                var reader = new FileReader();
                reader.onload = function () {
                    var pending = purchasePendingByCode[item.code] || {};
                    pending.file = { name: file.name, type: file.type, data: reader.result };
                    purchasePendingByCode[item.code] = pending;
                    if (namedPurchasePays(item).length) purchaseDraftByCode[item.code] = true;
                    reopenDemand(item.code);
                };
                reader.readAsDataURL(file);
            });
        }
        root.querySelectorAll('[data-rbt-purchase-replace]').forEach(function (input) {
            input.addEventListener('change', function () {
                var file = input.files && input.files[0];
                if (!file) return;
                var payId = input.getAttribute('data-rbt-purchase-replace');
                var pay = namedPurchasePays(item).filter(function (row) { return row && row.id === payId; })[0] || {};
                var reader = new FileReader();
                reader.onload = function () {
                    purchasePendingByCode[item.code] = {
                        payId: payId,
                        supplierName: pay.supplierName || '',
                        amount: pay.amount || '',
                        file: { name: file.name, type: file.type, data: reader.result }
                    };
                    reopenDemand(item.code);
                };
                reader.readAsDataURL(file);
            });
        });
    }

    var manageView = false;
    var performanceView = false;

    function currentDemandDrawer() {
        var nodes = document.querySelectorAll('aside.store-drawer[data-rbt-demand-drawer]');
        return nodes.length ? nodes[nodes.length - 1] : null;
    }

    function refreshDemandDrawer(item) {
        var drawer = currentDemandDrawer();
        var body = drawer && drawer.querySelector('#rbtDemandBody');
        var tabs = drawer && drawer.querySelector('#rbtDemandTabs');
        if (!drawer || !body || !tabs || !item) return false;
        var active = tabs.querySelector('.store-drawer__tab.is-active');
        var tabId = active ? active.getAttribute('data-tab') : 'base';
        var scrollTop = body.scrollTop;
        if (tabId === 'logs') body.innerHTML = logPanel(item);
        else if (tabId === 'daily') body.innerHTML = dailyPanel(item);
        else if (tabId === 'risk') body.innerHTML = riskPanel(item);
        else {
            body.innerHTML = basePanel(item, performanceView, manageView);
            bindBaseEvents(drawer, item, { manage: manageView, performance: performanceView });
        }
        body.scrollTop = scrollTop;
        return true;
    }

    function reopenDemand(code) {
        var api = window.RbtDemandData;
        var fresh = api && typeof api.get === 'function' ? api.get(code) : null;
        if (!fresh) return;
        /* 凭证操作只刷新当前抽屉内容，不关掉再重新滑出。 */
        if (refreshDemandDrawer(fresh)) return;
        open(fresh, { manage: manageView, performance: performanceView });
    }

    function closeFloat(flag) {
        document.querySelectorAll('[' + flag + ']').forEach(function (node) {
            node.remove();
        });
    }

    function skuThumb(code) {
        var src = typeof getWmsSkuImage === 'function' ? getWmsSkuImage(code) : '';
        if (!src) return '<span class="rbt-sku-thumb rbt-sku-thumb--empty">无图</span>';
        return '<img class="rbt-sku-thumb" src="' + esc(src) + '" alt="">';
    }

    function mountFloat(flag, label, title, body, onConfirm, okText) {
        closeFloat(flag);
        var mask = document.createElement('div');
        mask.className = 'rbt-demand-contract-mask';
        mask.setAttribute(flag, '1');
        mask.innerHTML =
            '<div class="rbt-ship-dialog" role="dialog" aria-modal="true" aria-label="' + esc(label) + '">' +
            '<div class="rbt-ship-dialog__head"><h3>' + esc(title) + '</h3>' +
            '<button type="button" class="rbt-demand-contract__close" data-rbt-float-close aria-label="关闭">&times;</button></div>' +
            '<div class="rbt-ship-dialog__body">' + body + '</div>' +
            '<div class="rbt-ship-dialog__foot">' +
            '<button type="button" class="btn" data-rbt-float-close>取消</button>' +
            '<button type="button" class="btn btn-primary" data-rbt-float-ok>' + esc(okText || '确认') + '</button></div></div>';
        document.body.appendChild(mask);
        mask.addEventListener('click', function (event) {
            if (event.target === mask || event.target.closest('[data-rbt-float-close]')) closeFloat(flag);
        });
        mask.querySelector('[data-rbt-float-ok]').addEventListener('click', function () {
            onConfirm(mask);
        });
        return mask;
    }

    function thisShipAmount(price, qty) {
        var count = Number(qty);
        if (!isFinite(count) || count <= 0) return { text: '—', plain: '' };
        var plain = plainYuan(plainCents(price) * count);
        return { text: money(plain), plain: plain };
    }

    function confirmShippingWithoutVoucher(item) {
        var api = window.RbtDemandData;
        var current = api && api.get(item.code);
        return !api || !api.missingPaymentVoucher(current || item) ||
            window.confirm('贸易商付款凭证还未上传，是否执行后续发货操作？');
    }

    function openShipDialog(item) {
        if (!confirmShippingWithoutVoucher(item)) return;
        var shipped = shippedBySku(item);
        var rows = (item.skus || []).map(function (sku) {
            var done = shipped[sku.code] || { qty: 0, amount: 0 };
            var left = (Number(sku.qty) || 0) - done.qty;
            var qty = left > 0 ? left : 1;
            var savedSale = plainCents(sku.amount);
            var sale = savedSale || (plainCents(sku.salePrice) * (Number(sku.qty) || 0));
            var current = thisShipAmount(sku.salePrice, qty);
            return '<tr data-ship-row="' + esc(sku.code) + '" data-sale-price="' + esc(sku.salePrice) + '">' +
                '<td><input type="checkbox" data-ship-check aria-label="选择' + esc(sku.name) + '"></td>' +
                '<td>' + esc(sku.code) + '</td><td>' + esc(sku.name) + '</td>' +
                '<td>' + esc(sku.qty) + '</td><td class="is-money">' + esc(money(sku.salePrice)) + '</td>' +
                '<td class="is-money">' + esc(money(plainYuan(sale))) + '</td>' +
                '<td>' + esc(done.qty) + '</td><td class="is-money">' + esc(money(plainYuan(done.amount))) + '</td>' +
                '<td><input type="number" min="1" max="999" value="' + qty + '" data-ship-qty aria-label="本次发货数量"></td>' +
                '<td class="is-money"><span class="rbt-ship-auto" data-ship-amount data-amount="' + esc(current.plain) + '">' + esc(current.text) + '</span></td>' +
                '<td><input type="text" data-ship-no placeholder="可不填" aria-label="物流单号"></td></tr>';
        }).join('');
        var body = '<p class="rbt-ship-note">勾选本次要发的商品，填写本次发货数量和物流单号。本次发货金额按本次发货数量 × 售卖单价自动计算。确认后按勾选行各生成一条发货记录。</p>' +
            (rows
                ? '<div class="rbt-sku-actions"><button type="button" class="btn" data-ship-check-all>全选</button>' +
                    '<button type="button" class="btn" data-ship-check-none>反全选</button></div>'
                : '') +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead><tr>' +
            '<th></th><th>商品编码</th><th>商品名称</th><th>需求数量</th><th class="is-money">售卖单价</th><th class="is-money">售卖金额</th>' +
            '<th>已发货数量</th><th class="is-money">已发货金额</th><th>本次发货数量</th><th class="is-money">本次发货金额</th><th>物流单号</th></tr></thead><tbody>' +
            (rows || '<tr><td class="is-empty" colspan="11">暂无商品</td></tr>') +
            '</tbody></table></div>';
        var mask = mountFloat('data-rbt-ship-dialog', '发货确认', '发货确认', body, function (dialog) {
            var picked = Array.prototype.slice.call(dialog.querySelectorAll('[data-ship-row]')).filter(function (row) {
                var box = row.querySelector('[data-ship-check]');
                return box && box.checked;
            });
            if (!picked.length) {
                window.alert('请勾选要发货的商品');
                return;
            }
            var api = window.RbtDemandData;
            var warns = [];
            var failed = '';
            var saved = 0;
            picked.some(function (row) {
                var amountNode = row.querySelector('[data-ship-amount]');
                var result = api && api.shipLine(item.code, {
                    skuCode: row.getAttribute('data-ship-row'),
                    qty: row.querySelector('[data-ship-qty]').value,
                    amount: amountNode ? amountNode.getAttribute('data-amount') : '',
                    logisticsNo: row.querySelector('[data-ship-no]').value
                }, '王丽');
                if (!result || !result.ok) {
                    failed = (result && result.reason) || '发货失败';
                    return true;
                }
                saved += 1;
                if (result.warn) warns.push(result.warn);
                return false;
            });
            if (!saved) {
                window.alert(failed || '发货失败');
                return;
            }
            if (failed) window.alert(failed);
            else if (warns.length) window.alert(warns.join('；') + '。本次发货已保存。');
            closeFloat('data-rbt-ship-dialog');
            reopenDemand(item.code);
        });
        function shipChecks() {
            return Array.prototype.slice.call(mask.querySelectorAll('[data-ship-check]'));
        }
        var checkAll = mask.querySelector('[data-ship-check-all]');
        var checkNone = mask.querySelector('[data-ship-check-none]');
        if (checkAll) checkAll.addEventListener('click', function () {
            shipChecks().forEach(function (box) { box.checked = true; });
        });
        if (checkNone) checkNone.addEventListener('click', function () {
            shipChecks().forEach(function (box) { box.checked = false; });
        });
        mask.querySelectorAll('[data-ship-row]').forEach(function (row) {
            var qtyInput = row.querySelector('[data-ship-qty]');
            qtyInput.addEventListener('input', function () {
                var next = thisShipAmount(row.getAttribute('data-sale-price'), qtyInput.value);
                var amountNode = row.querySelector('[data-ship-amount]');
                if (!amountNode) return;
                amountNode.textContent = next.text;
                amountNode.setAttribute('data-amount', next.plain);
            });
        });
    }

    function addSkuRows(list) {
        return list.map(function (sku) {
            var amount = money(Number(sku.salePrice) || 0);
            return '<tr data-add-row="' + esc(sku.code) + '" data-code="' + esc(sku.code) + '" data-name="' + esc(sku.name) + '" data-category="' + esc(sku.category) + '">' +
                '<td><input type="checkbox" data-add-check aria-label="选择' + esc(sku.name) + '"></td>' +
                '<td>' + skuThumb(sku.code) + '</td>' +
                '<td>' + esc(sku.code) + '</td><td>' + esc(sku.name) + '</td>' +
                '<td>' + esc(sku.barcode) + '</td><td>' + esc(sku.unit) + '</td><td>' + esc(sku.spec) + '</td>' +
                '<td class="is-money">' + esc(money(sku.purchasePrice)) + '</td>' +
                '<td><input type="number" min="1" max="999" value="1" data-add-qty aria-label="商品数量"></td>' +
                '<td><input type="number" min="0" step="0.01" value="' + esc(sku.salePrice) + '" data-add-price aria-label="售卖单价"></td>' +
                '<td class="is-money" data-add-amount>' + esc(amount) + '</td>' +
                '<td><input type="text" data-add-no placeholder="可不填" aria-label="物流单号"></td></tr>';
        }).join('');
    }

    function openAddSkuDialog(item) {
        if (!confirmShippingWithoutVoucher(item)) return;
        var api = window.RbtDemandData;
        var catalog = api && typeof api.shipCatalog === 'function' ? api.shipCatalog() : [];
        var used = {};
        (item.skus || []).forEach(function (sku) { if (sku && sku.code) used[sku.code] = true; });
        var available = catalog.filter(function (sku) { return !used[sku.code]; });
        var categories = [];
        available.forEach(function (sku) {
            if (sku.category && categories.indexOf(sku.category) < 0) categories.push(sku.category);
        });
        var options = '<option value="">请选择</option>' + categories.map(function (name) {
            return '<option value="' + esc(name) + '">' + esc(name) + '</option>';
        }).join('');
        var body = '<p class="rbt-ship-note">只列出不在需求商品明细里的商品。确认后直接生成发货记录，不加入商品明细。可填写物流单号。</p>' +
            '<div class="rbt-sku-query">' +
            '<label>商品编码 <input type="text" data-add-q-code placeholder="请输入"></label>' +
            '<label>商品名称 <input type="text" data-add-q-name placeholder="请输入"></label>' +
            '<label>商品类目 <select data-add-q-category>' + options + '</select></label>' +
            '<button type="button" class="btn btn-primary" data-add-search>查询</button>' +
            '<button type="button" class="btn" data-add-reset>重置</button></div>' +
            '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead><tr>' +
            '<th></th><th>商品图片</th><th>商品编码</th><th>商品名称</th><th>商品条码</th><th>商品单位</th><th>商品规格</th>' +
            '<th class="is-money">采购价</th><th>商品数量</th><th>售卖单价</th><th class="is-money">售卖金额</th><th>物流单号</th>' +
            '</tr></thead><tbody data-add-body>' +
            (addSkuRows(available) || '<tr data-add-empty><td class="is-empty" colspan="12">暂无数据</td></tr>') +
            '</tbody></table></div>';
        var mask = mountFloat('data-rbt-add-sku-dialog', '新增商品', '新增商品', body, function (dialog) {
            var picked = Array.prototype.slice.call(dialog.querySelectorAll('[data-add-row]')).filter(function (row) {
                var box = row.querySelector('[data-add-check]');
                return box && box.checked && !row.hidden;
            });
            if (!picked.length) {
                window.alert('请勾选要新增的商品');
                return;
            }
            var saved = 0;
            var failed = '';
            picked.some(function (row) {
                var result = api && api.addShipSku(item.code, {
                    skuCode: row.getAttribute('data-add-row'),
                    qty: row.querySelector('[data-add-qty]').value,
                    salePrice: row.querySelector('[data-add-price]').value,
                    logisticsNo: row.querySelector('[data-add-no]').value
                }, '王丽');
                if (!result || !result.ok) {
                    failed = (result && result.reason) || '不能新增';
                    return true;
                }
                saved += 1;
                return false;
            });
            if (!saved) {
                window.alert(failed || '不能新增');
                return;
            }
            if (failed) window.alert(failed);
            closeFloat('data-rbt-add-sku-dialog');
            reopenDemand(item.code);
        }, '添加');
        function syncAmount(row) {
            var qty = Number(row.querySelector('[data-add-qty]').value);
            var price = Number(row.querySelector('[data-add-price]').value);
            var cell = row.querySelector('[data-add-amount]');
            if (cell) cell.textContent = isFinite(qty) && isFinite(price) ? money(qty * price) : '—';
        }
        mask.querySelectorAll('[data-add-row]').forEach(function (row) {
            row.querySelector('[data-add-qty]').addEventListener('input', function () { syncAmount(row); });
            row.querySelector('[data-add-price]').addEventListener('input', function () { syncAmount(row); });
        });
        function applyFilter() {
            var code = mask.querySelector('[data-add-q-code]').value.trim().toLowerCase();
            var name = mask.querySelector('[data-add-q-name]').value.trim().toLowerCase();
            var category = mask.querySelector('[data-add-q-category]').value;
            var visible = 0;
            mask.querySelectorAll('[data-add-row]').forEach(function (row) {
                var hit = (!code || String(row.getAttribute('data-code') || '').toLowerCase().indexOf(code) >= 0) &&
                    (!name || String(row.getAttribute('data-name') || '').toLowerCase().indexOf(name) >= 0) &&
                    (!category || row.getAttribute('data-category') === category);
                row.hidden = !hit;
                if (hit) visible += 1;
            });
            var empty = mask.querySelector('[data-add-empty]');
            if (!visible && !empty) {
                var tbody = mask.querySelector('[data-add-body]');
                tbody.insertAdjacentHTML('beforeend', '<tr data-add-empty><td class="is-empty" colspan="12">暂无数据</td></tr>');
            } else if (visible && empty) {
                empty.remove();
            }
        }
        mask.querySelector('[data-add-search]').addEventListener('click', applyFilter);
        mask.querySelector('[data-add-reset]').addEventListener('click', function () {
            mask.querySelector('[data-add-q-code]').value = '';
            mask.querySelector('[data-add-q-name]').value = '';
            mask.querySelector('[data-add-q-category]').value = '';
            applyFilter();
        });
    }

    function openFinishDialog(item) {
        var api = window.RbtDemandData;
        var check = api && typeof api.finishShip === 'function' ? api.finishShip(item.code, false, '王丽') : null;
        if (check && check.paymentVoucherMissing) {
            window.alert(check.reason);
            return;
        }
        var blocked = !check || (!check.ok && !check.needAck);
        var lines = check && check.reason ? check.reason.split('；').filter(Boolean) : [];
        var body = blocked
            ? '<p class="rbt-ship-note">还有这些条件没满足，不能发货完成。</p><ul class="rbt-ship-blocks">' +
                lines.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>'
            : (lines.length
                ? '<p class="rbt-ship-note">以下只是提示，确定后仍进入门店付款中，并按需求单明细生成交易单。</p><ul class="rbt-ship-blocks">' +
                    lines.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>'
                : '<p class="rbt-ship-note">商品已发完，门店已确认。确认后进入门店付款中，并按需求单明细生成交易单。</p>');
        var mask = mountFloat('data-rbt-finish-dialog', '发货完成', '发货完成', body, function () {
            if (blocked) {
                closeFloat('data-rbt-finish-dialog');
                return;
            }
            var done = api.finishShip(item.code, true, '王丽');
            if (!done || !done.ok) {
                if (done && done.paymentVoucherMissing) {
                    closeFloat('data-rbt-finish-dialog');
                    window.alert(done.reason);
                }
                return;
            }
            closeFloat('data-rbt-finish-dialog');
            reopenDemand(item.code);
            window.dispatchEvent(new Event('focus'));
        }, blocked ? '关闭' : '确认');
        if (blocked && mask) {
            var cancel = mask.querySelector('.rbt-ship-dialog__foot .btn:not(.btn-primary)');
            if (cancel) cancel.hidden = true;
        }
    }

    function guarantorStoreText(item) {
        var value = (item && (item.guarantorStoreName || item.guarantorStoreCode)) || '—';
        if (item && item.guarantorStoreName && item.guarantorStoreCode) {
            value += '（' + item.guarantorStoreCode + '）';
        }
        return value;
    }

    /* 付款详情担保代偿独立页签。没有担保门店、也没有代偿单时，汇总和明细为空。 */
    function guaranteePanel(item) {
        if (window.RbtGuaranteeUi && typeof window.RbtGuaranteeUi.guaranteePanelHtml === 'function') {
            return window.RbtGuaranteeUi.guaranteePanelHtml(item);
        }
        return '<div class="supplier-detail-tab"><div class="supplier-detail-section-title">代偿汇总</div>' +
            '<div class="rbt-demand-empty">暂无代偿记录</div>' +
            '<div class="supplier-detail-section-title">代偿明细</div>' +
            '<div class="rbt-demand-empty">暂无代偿记录</div></div>';
    }

    function basePanel(item, performance, manage) {
        var statusText = displayStatus(item, performance);
        return (
            '<div class="supplier-detail-tab">' +
            storeQuotaSection(item) +
            '<div class="supplier-detail-section-title">基础信息</div><div class="supplier-detail-grid">' +
            textCell('需求单号', item.code) +
            statusCell('状态', item.status, statusText) +
            textCell('门店', show(item.storeName) + '（' + show(item.storeCode) + '）') +
            (performance ? textCell('担保门店', guarantorStoreText(item)) : '') +
            textCell('产品', show(item.installmentName) + '（' + show(item.installmentCode) + '）') +
            textCell('商品包', show(item.packageName) + '（' + show(item.packageCode) + '）') +
            textCell('结算周期', item.repayCycle) +
            textCell('结算方式', item.repayMethod) +
            textCell('付款方式', item.paymentMethod) +
            (performance || (item.repayMethod === '比例付' && ((item.settleRatioTiers && item.settleRatioTiers.length) || (item.settleRatios && item.settleRatios.length))) ? '' : textCell(periodLabel(item), periodValue(item))) +
            textCell('接单贸易商', item.traderName || '—') +
            textCell('服务商', item.providerName || '—') +
            textCell('接单时间', item.acceptedAt) +
            textCell('门店确认人', item.storeConfirmedBy || '—') +
            textCell('门店确认时间', item.storeConfirmedAt || '—') +
            textCell('退回来源', item.returnSource === 'store' ? '门店' : (item.returnSource === 'trader' ? '贸易商' : '—')) +
            textCell('退回/撤回原因', item.returnReason || item.withdrawReason || '—') +
            textCell('退回人', item.returnedBy || '—') +
            textCell('退回时间', item.returnedAt || '—') +
            textCell('备注', item.remark || '—') +
            textCell('创建人', item.creator) +
            textCell('创建时间', item.createdAt) +
            textCell('更新人', item.updater) +
            textCell('更新时间', item.updatedAt) +
            '</div>' +
            '<div class="supplier-detail-section-title">金额信息</div>' +
            amountTable(item, performance, manage) +
            (performance ? payeeSection(item) : '') +
            '<div class="supplier-detail-section-title">商品明细</div>' +
            skuTable(item.skus) +
            (performance ? '' : shipSection(item)) +
            settleRatioSection(item, performance) +
            contractSection(item, performance) +
            (performance ? '' : voucherSection(item)) +
            relatedDocsSection(item) +
            '</div>'
        );
    }

    function bindBaseEvents(drawer, item, options) {
        var editRatio = drawer.querySelector('[data-rbt-ratio-edit]');
        if (editRatio) {
            editRatio.addEventListener('click', function () {
                var ratioApi = window.RbtSettleRatio;
                if (!ratioApi || typeof ratioApi.openEditor !== 'function') return;
                ratioApi.openEditor(item, {
                    onSaved: function (saved) {
                        open(saved, {
                            keepAudit: true,
                            performance: !!(options && options.performance),
                            manage: !!(options && options.manage)
                        });
                    }
                });
            });
        }
        var agreements = agreementContracts(item);
        drawer.querySelectorAll('[data-rbt-demand-contract-open]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var key = btn.getAttribute('data-rbt-demand-contract-open');
                var found = null;
                agreements.some(function (row) {
                    if (row.key === key) {
                        found = row;
                        return true;
                    }
                    return false;
                });
                if (found) openPreview(item, found);
            });
        });
        drawer.querySelectorAll('[data-rbt-demand-contract-read]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var key = btn.getAttribute('data-rbt-demand-contract-read');
                var found = null;
                agreements.some(function (row) {
                    if (row.key === key) {
                        found = row;
                        return true;
                    }
                    return false;
                });
                if (found) openContractRead(item, found, agreements);
            });
        });
        var api = window.RbtDemandData;
        var shipOpen = drawer.querySelector('[data-rbt-ship-open]');
        if (shipOpen) shipOpen.addEventListener('click', function () { openShipDialog(item); });
        var addOpen = drawer.querySelector('[data-rbt-add-open]');
        if (addOpen) addOpen.addEventListener('click', function () { openAddSkuDialog(item); });
        drawer.querySelectorAll('[data-rbt-ship-del]').forEach(function (button) {
            button.addEventListener('click', function () {
                if (!window.confirm('删除这条发货记录？')) return;
                var result = api && api.deleteShipment(item.code, button.getAttribute('data-rbt-ship-del'), '王丽');
                if (!result || !result.ok) {
                    window.alert((result && result.reason) || '不能删除');
                    return;
                }
                reopenDemand(item.code);
            });
        });
        var finish = drawer.querySelector('[data-rbt-ship-finish]');
        if (finish) finish.addEventListener('click', function () { openFinishDialog(item); });
        function bindVoucherUpload(selector, save) {
            var input = drawer.querySelector(selector);
            if (!input) return;
            input.addEventListener('change', function () {
                var file = input.files && input.files[0];
                if (!file) return;
                var reader = new FileReader();
                reader.onload = function () {
                    var result = save && save(item.code, {
                        name: file.name,
                        type: file.type,
                        data: reader.result
                    }, '王丽');
                    if (!result || !result.ok) {
                        window.alert((result && result.reason) || '上传失败');
                        input.value = '';
                        return;
                    }
                    reopenDemand(item.code);
                };
                reader.onerror = function () {
                    window.alert('读取凭证失败，请重新上传');
                    input.value = '';
                };
                reader.readAsDataURL(file);
            });
        }
        bindVoucherUpload('[data-rbt-supplement]', api && api.saveSupplement);
        bindVoucherUpload('[data-rbt-payment-voucher]', api && api.savePaymentVoucher);
        bindPayVoucher(drawer, item);
        bindCollectVoucher(drawer, item);
        bindPurchaseVoucher(drawer, item);
        drawer.querySelectorAll('[data-rbt-trade-open]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var code = btn.getAttribute('data-rbt-trade-open');
                var tradeApi = window.RbtTradeDetail;
                if (!tradeApi || typeof tradeApi.openByCode !== 'function') return;
                closeDrawer();
                tradeApi.openByCode(code);
            });
        });
    }

    function closeDrawer() {
        closeContractRead();
        closePreview();
        closeVoucherPreview();
        closeFloat('data-rbt-ship-dialog');
        closeFloat('data-rbt-add-sku-dialog');
        closeFloat('data-rbt-finish-dialog');
        document.querySelectorAll('[data-rbt-demand-drawer]').forEach(function (node) {
            node.remove();
        });
        document.removeEventListener('keydown', onDrawerKey);
    }

    function onDrawerKey(event) {
        if (event.key !== 'Escape') return;
        if (document.querySelector('[data-rbt-contract-read]')) {
            closeContractRead();
            return;
        }
        if (document.querySelector('[data-rbt-voucher-lightbox]')) {
            closeVoucherPreview();
            return;
        }
        if (document.querySelector('[data-rbt-demand-contract-preview]')) {
            closePreview();
            return;
        }
        if (document.querySelector('[data-rbt-ship-dialog]')) {
            closeFloat('data-rbt-ship-dialog');
            return;
        }
        if (document.querySelector('[data-rbt-add-sku-dialog]')) {
            closeFloat('data-rbt-add-sku-dialog');
            return;
        }
        if (document.querySelector('[data-rbt-finish-dialog]')) {
            closeFloat('data-rbt-finish-dialog');
            return;
        }
        closeDrawer();
    }

    var auditSession = null;

    function auditFooter() {
        return (
            '<div class="store-drawer__footer rbt-audit-foot">' +
            '<label class="rbt-audit-foot__reason">驳回原因<textarea data-rbt-audit-opinion placeholder="驳回时必填"></textarea></label>' +
            '<div class="rbt-audit-foot__actions">' +
            '<button type="button" class="btn is-danger" data-rbt-audit-reject>审核驳回</button>' +
            '<button type="button" class="btn btn-primary" data-rbt-audit-pass>审核通过</button>' +
            '</div></div>'
        );
    }

    function bindAuditFooter(drawer) {
        if (!auditSession) return;
        var passBtn = drawer.querySelector('[data-rbt-audit-pass]');
        var rejectBtn = drawer.querySelector('[data-rbt-audit-reject]');
        if (passBtn) {
            passBtn.addEventListener('click', function () {
                var done = auditSession.onPass && auditSession.onPass();
                if (done !== false) closeDrawer();
            });
        }
        if (rejectBtn) {
            rejectBtn.addEventListener('click', function () {
                var opinionNode = drawer.querySelector('[data-rbt-audit-opinion]');
                var opinion = opinionNode ? String(opinionNode.value || '').trim() : '';
                if (!opinion) {
                    if (typeof window.showToast === 'function') window.showToast('驳回原因必填', 'error');
                    else window.alert('驳回原因必填');
                    return;
                }
                var done = auditSession.onReject && auditSession.onReject(opinion);
                if (done !== false) closeDrawer();
            });
        }
    }

    function copyChannelFlow(value) {
        var text = String(value || '').trim();
        if (!text) return;
        function done() {
            if (typeof window.showToast === 'function') window.showToast('通道流水已复制', 'success');
        }
        function fallback() {
            var input = document.createElement('textarea');
            input.value = text;
            input.setAttribute('readonly', 'readonly');
            input.style.position = 'fixed';
            input.style.left = '-9999px';
            document.body.appendChild(input);
            input.select();
            try { document.execCommand('copy'); done(); } catch (error) {}
            input.remove();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(fallback);
            return;
        }
        fallback();
    }

    function open(item, options) {
        if (!item) return;
        if (!(options && options.keepAudit)) {
            auditSession = options && options.audit ? options.audit : null;
        }
        var performance = !!(options && options.performance);
        var manage = !!(options && options.manage);
        manageView = manage;
        performanceView = performance;
        ensureAmountGroupStyle();
        var title = performance ? '付款详情' : '需求单详情';
        var dailyApi = window.RbtDailyFulfill;
        var headNo = performance
            ? (item.ledger || (dailyApi && typeof dailyApi.ledgerNo === 'function' ? dailyApi.ledgerNo(item) : '') || item.code)
            : item.code;
        var statusText = displayStatus(item, performance);
        closeDrawer();
        var backdrop = document.createElement('div');
        backdrop.className = 'store-drawer-backdrop';
        backdrop.setAttribute('data-rbt-demand-drawer', '1');
        var drawer = document.createElement('aside');
        drawer.className = 'store-drawer store-drawer--interactive store-drawer--store-wide';
        drawer.setAttribute('data-rbt-demand-drawer', '1');
        drawer.setAttribute('role', 'dialog');
        drawer.setAttribute('aria-modal', 'true');
        drawer.setAttribute('aria-label', title);
        drawer.innerHTML =
            '<div class="store-drawer__header"><h2 class="store-drawer__title">' + esc(title) + '</h2>' +
            '<button type="button" class="store-drawer__close" data-rbt-demand-close aria-label="关闭">&times;</button></div>' +
            '<div class="store-drawer__hero store-drawer__hero--elevated">' +
            '<div class="store-drawer__name-row"><span class="store-drawer__name">' + esc(headNo) + '</span>' +
            '<span class="mdm-detail-tag mdm-detail-tag--' + statusKind(item.status) + '">' + esc(statusText) + '</span></div>' +
            (performance ? '<div class="store-drawer__meta">需求单号：' + esc(item.code) + '</div>' : '') +
            '<div class="store-drawer__meta">门店：' + esc(item.storeName) + '（' + esc(item.storeCode) + '）</div>' +
            '<div class="store-drawer__meta">商品包：' + esc(item.packageName) + '（' + esc(item.packageCode) + '）</div></div>' +
            '<div class="store-drawer__tabs store-drawer__tabs--sticky" id="rbtDemandTabs">' +
            '<button type="button" class="store-drawer__tab is-active" data-tab="base">基础信息</button>' +
            (performance ? '<button type="button" class="store-drawer__tab" data-tab="daily">每日付款</button>' : '') +
            (performance ? '<button type="button" class="store-drawer__tab" data-tab="compensate">担保代偿</button>' : '') +
            (performance ? '<button type="button" class="store-drawer__tab" data-tab="risk">风险记录</button>' : '') +
            (performance ? '' : '<button type="button" class="store-drawer__tab" data-tab="logs">操作记录</button>') +
            '</div>' +
            '<div class="store-drawer__body" id="rbtDemandBody"></div>' +
            (auditSession ? auditFooter() : '');
        document.body.appendChild(backdrop);
        document.body.appendChild(drawer);
        backdrop.addEventListener('click', closeDrawer);
        drawer.querySelector('[data-rbt-demand-close]').addEventListener('click', closeDrawer);
        document.addEventListener('keydown', onDrawerKey);
        var tabs = document.getElementById('rbtDemandTabs');
        var body = document.getElementById('rbtDemandBody');
        function show(id) {
            tabs.querySelectorAll('.store-drawer__tab').forEach(function (button) {
                button.classList.toggle('is-active', button.getAttribute('data-tab') === id);
            });
            if (id === 'logs') body.innerHTML = logPanel(item);
            else if (id === 'daily') body.innerHTML = dailyPanel(item);
            else if (id === 'compensate') body.innerHTML = guaranteePanel(item);
            else if (id === 'risk') body.innerHTML = riskPanel(item);
            else {
                body.innerHTML = basePanel(item, performance, manage);
                bindBaseEvents(drawer, item, options);
            }
        }
        tabs.addEventListener('click', function (event) {
            var button = event.target.closest('[data-tab]');
            if (!button) return;
            show(button.getAttribute('data-tab'));
        });
        body.addEventListener('click', function (event) {
            var copy = event.target.closest('[data-rbt-flow-copy]');
            if (!copy) return;
            copyChannelFlow(copy.getAttribute('data-rbt-flow-copy') || '');
        });
        show('base');
        if (auditSession) bindAuditFooter(drawer);
    }

    window.RbtDemandDetail = {
        open: open,
        close: closeDrawer,
        payeesOf: payeesOf,
        payVoucherHtml: payVoucherSection,
        bindPayVoucher: bindPayVoucher
    };
    window.RbtPayDemandDetail = window.RbtDemandDetail;
})();
