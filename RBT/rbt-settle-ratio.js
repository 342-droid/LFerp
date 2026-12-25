/* 产品配置和需求单都按渠道维护默认比例。POS 可再加堂食、外卖、团购，各自单独比例。不再按商品类目配置。 */
(function () {
    var CHANNELS = ['POS', '直播', '商城'];
    var POS_SUBS = ['堂食', '外卖', '团购'];
    var CATEGORIES = ['新鲜蔬菜', '时令水果', '粮油调味', '肉禽蛋品'];
    var SKU_CATEGORY = {
        SKU10001: '时令水果',
        SKU10002: '新鲜蔬菜',
        SKU10003: '肉禽蛋品',
        SKU10004: '新鲜蔬菜',
        SKU10005: '时令水果',
        SKU10006: '时令水果',
        SKU10007: '肉禽蛋品',
        SKU10008: '新鲜蔬菜',
        SKU10009: '粮油调味',
        SKU10010: '新鲜蔬菜',
        SKU10011: '肉禽蛋品',
        SKU10012: '新鲜蔬菜'
    };

    function parseRatio(value) {
        var text = String(value == null ? '' : value).replace(/%/g, '').trim();
        if (!text) return '';
        if (!/^\d+(\.\d+)?$/.test(text)) return '';
        var num = Number(text);
        if (!isFinite(num) || num <= 0 || num > 100) return '';
        return num.toFixed(2);
    }

    function categoryOfSku(skuOrCode) {
        if (skuOrCode && typeof skuOrCode === 'object') {
            var named = String(skuOrCode.category || '').trim();
            if (named) return named;
            return SKU_CATEGORY[skuOrCode.code] || '';
        }
        return SKU_CATEGORY[skuOrCode] || '';
    }

    function categoriesOfDemand(demand) {
        var seen = {};
        var list = [];
        ((demand && demand.skus) || []).forEach(function (sku) {
            var name = categoryOfSku(sku);
            if (!name || seen[name]) return;
            seen[name] = true;
            list.push(name);
        });
        return list;
    }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /* 按渠道展示默认比例。只有 POS 可以带堂食、外卖、团购。 */
    function viewOf(item) {
        if (!item || item.repayMethod !== '比例付' || !item.settleRatios || !item.settleRatios.length) return null;
        return item.settleRatios.map(function (channel) {
            return {
                channel: channel.channel,
                fallback: channel.fallback,
                subs: copySubs(channel.channel, channel.subs)
            };
        });
    }

    function textLines(item) {
        var view = viewOf(item);
        if (!view) return '';
        return view.map(function (channel) {
            var subs = channel.subs.map(function (sub) {
                return sub.name + ' ' + sub.ratio + '%';
            }).join('，');
            return channel.channel + '：默认比例 ' + channel.fallback + '%' + (subs ? '，' + subs : '');
        }).join('\n');
    }

    function tableHtml(item) {
        var view = viewOf(item);
        if (!view || !view.length) return '';
        var head = '<tr><th>渠道</th><th class="is-money">默认比例</th><th>二级渠道</th><th class="is-money">二级渠道比例</th></tr>';
        var body = view.map(function (channel) {
            var subs = channel.subs || [];
            if (!subs.length) {
                return '<tr><td>' + esc(channel.channel) + '</td><td class="is-money">' + esc(channel.fallback) + '%</td><td>—</td><td class="is-money">—</td></tr>';
            }
            return subs.map(function (sub, index) {
                var lead = index === 0
                    ? '<td rowspan="' + subs.length + '">' + esc(channel.channel) + '</td><td class="is-money" rowspan="' + subs.length + '">' + esc(channel.fallback) + '%</td>'
                    : '';
                return '<tr>' + lead + '<td>' + esc(sub.name) + '</td><td class="is-money">' + esc(sub.ratio) + '%</td></tr>';
            }).join('');
        }).join('');
        return '<div class="rbt-demand-table-wrap"><table class="rbt-demand-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
    }

    function amountCents(value) {
        var text = String(value == null ? '' : value).trim();
        if (!/^\d+(\.\d{1,2})?$/.test(text)) return NaN;
        var cents = Math.round(Number(text) * 100);
        return Number.isSafeInteger(cents) ? cents : NaN;
    }

    function collectTiers(drafts) {
        if (!drafts || !drafts.length) return { error: '请至少添加一个金额阶梯' };
        var tiers = [];
        for (var draft of drafts) {
            var min = amountCents(draft.min);
            var max = String(draft.max).trim() === '∞' ? Infinity : amountCents(draft.max);
            if (!Number.isFinite(min) || Number.isNaN(max) || min >= max) {
                return { error: '请输入有效的金额区间，金额最多两位小数，上限须大于下限' };
            }
            var ratios = normalize(draft.ratios);
            if (!ratios) return { error: '每个金额阶梯都要填写各渠道的比例，比例须大于 0 且不超过 100' };
            if (draft.posSubs) {
                var subs = takenSubs('POS', draft.posSubs);
                if (subs.length !== draft.posSubs.length) return { error: 'POS 二级渠道比例须大于 0 且不超过 100' };
                ratios.find(function (ratio) { return ratio.channel === 'POS'; }).subs = subs;
            }
            var minimum = String(draft.dailyMinimum == null ? '' : draft.dailyMinimum).trim();
            var cents = amountCents(minimum);
            if (minimum && !Number.isFinite(cents)) return { error: '每日最低还款须为非负金额，最多两位小数' };
            tiers.push({
                min: min,
                max: max === Infinity ? null : max,
                dailyMinimum: minimum ? (cents / 100).toFixed(2) : '',
                ratios: ratios
            });
        }
        if (tiers[0].min !== 0 || tiers[tiers.length - 1].max !== null || tiers.some(function (tier, index) {
            return index > 0 && tiers[index - 1].max !== tier.min;
        })) {
            return { error: '金额阶梯须从 0 开始、连续衔接，且最后一阶无上限' };
        }
        return { tiers: tiers };
    }

    function tierLabel(tier) {
        var range = (tier.min / 100).toFixed(2) + '–' + (tier.max === null ? '∞' : (tier.max / 100).toFixed(2)) + ' 元';
        return tier.dailyMinimum ? range + ' · 每日最低还款 ' + tier.dailyMinimum + ' 元' : range;
    }

    function ratiosForAmount(tiers, cents) {
        var tier = (tiers || []).find(function (item, index, list) {
            var next = list[index + 1];
            return cents >= item.min && (item.max === null || cents <= item.max) && !(next && cents === next.min);
        });
        return tier ? normalize(tier.ratios) : null;
    }

    function configSummary(ratios, tiers) {
        return tiers && tiers.length ? tiers.map(function (tier) {
            return tierLabel(tier) + ' ' + summary(tier.ratios);
        }).join('；') : summary(ratios);
    }

    function configTable(ratios, tiers) {
        if (!tiers || !tiers.length) return tableHtml({ repayMethod: '比例付', settleRatios: ratios });
        return tiers.map(function (tier) {
            return '<section class="rbt-ratio-rule"><div class="rbt-ratio-rule__title">' + esc(tierLabel(tier)) + '</div>' +
                tableHtml({ repayMethod: '比例付', settleRatios: tier.ratios }) + '</section>';
        }).join('');
    }

    function bindTierEditor(host, tiers) {
        var rows = tiers.map(function (tier) {
            return { dailyMinimum: tier.dailyMinimum, max: tier.max === null ? '' : (tier.max / 100).toFixed(2), draft: draftFrom({ settleRatios: tier.ratios }) };
        });
        function sync() {
            host.querySelectorAll('[data-tier-minimum]').forEach(function (input, index) {
                rows[index].dailyMinimum = input.value;
            });
            host.querySelectorAll('[data-tier-channels]').forEach(function (node, index) {
                syncEditor(node, rows[index].draft);
            });
        }
        function render() {
            host.innerHTML = rows.map(function (row, index) {
                var last = index === rows.length - 1;
                return '<section class="rbt-ratio-rule"><div class="rbt-ratio-rule__title">金额区间</div>' +
                    '<div class="rbt-ratio-tier-range"><input aria-label="金额下限" data-tier-min readonly value="' + esc(index ? rows[index - 1].max : '0') + '"> 至 ' +
                    '<input aria-label="金额上限" data-tier-max value="' + esc(last ? '∞' : row.max) + '"' + (last ? ' readonly' : '') + '> 元' +
                    (rows.length > 1 ? ' <button type="button" class="rbt-demand-contract-link" data-tier-remove="' + index + '">删除阶梯</button>' : '') +
                    '</div><label class="rbt-ratio-tier-range">每日最低还款' +
                    '<input data-tier-minimum inputmode="decimal" placeholder="请输入" value="' + esc(row.dailyMinimum || '') + '"> 元</label>' +
                    '<div data-tier-channels></div></section>';
            }).join('') + '<button type="button" class="btn btn-secondary" data-tier-add>添加金额阶梯</button>';
            host.querySelectorAll('[data-tier-channels]').forEach(function (node, index) {
                renderEditor(node, rows[index].draft);
                bindEditor(node, function () { return rows[index].draft; }, toast);
            });
        }
        host.addEventListener('input', function (event) {
            if (!event.target.matches('[data-tier-max]')) return;
            var ends = Array.from(host.querySelectorAll('[data-tier-max]'));
            var index = ends.indexOf(event.target);
            if (index < 0 || index === rows.length - 1) return;
            rows[index].max = event.target.value;
            host.querySelectorAll('[data-tier-min]')[index + 1].value = event.target.value;
        });
        host.addEventListener('click', function (event) {
            var remove = event.target.closest('[data-tier-remove]');
            var add = event.target.closest('[data-tier-add]');
            if (!remove && !add) return;
            sync();
            if (remove) rows.splice(Number(remove.getAttribute('data-tier-remove')), 1);
            else {
                rows[rows.length - 1].max = '';
                rows.push({ max: '', draft: emptyDraft() });
            }
            render();
        });
        render();
        return function () {
            sync();
            return collectTiers(rows.map(function (row, index) {
                return { dailyMinimum: row.dailyMinimum, min: index ? rows[index - 1].max : '0', max: index === rows.length - 1 ? '∞' : row.max, ratios: collectDraft(row.draft) };
            }));
        };
    }

    function renderHtml(item) {
        if (!item || item.repayMethod !== '比例付' || !item.settleRatios || !item.settleRatios.length) return '';
        ensureStyle();
        var plain = item.settleRatios.map(function (channel) {
            var subs = copySubs(channel.channel, channel.subs).map(function (sub) {
                return esc(sub.name) + ' ' + esc(sub.ratio) + '%';
            }).join('；');
            var ratio = esc(channel.fallback) + '%' + (subs ? '；' + subs : '');
            return '<tr><td>' + esc(channel.channel) + '</td><td>' + ratio + '</td></tr>';
        }).join('');
        return '<table class="rbt-ratio"><thead><tr><th>渠道</th><th>结算比例</th></tr></thead><tbody>' + plain + '</tbody></table>';
    }

    function ensureStyle() {
        if (document.getElementById('rbt-ratio-style')) return;
        var style = document.createElement('style');
        style.id = 'rbt-ratio-style';
        style.textContent = [
            '.rbt-ratio{width:100%;border-collapse:collapse;font-size:12px;line-height:1.45;background:transparent;}',
            '.rbt-ratio th{padding:0 10px 4px 0;font-weight:500;color:#909399;text-align:left;white-space:nowrap;}',
            '.rbt-ratio td{padding:3px 10px 3px 0;vertical-align:top;color:#303133;white-space:normal;}',
            '.rbt-ratio td:first-child{font-weight:600;color:#606266;white-space:nowrap;}',
            '.rbt-ratio td:nth-child(2){white-space:nowrap;}',
            '.rbt-ratio__cat{display:inline-flex;align-items:center;margin:0 8px 4px 0;padding:0 8px;height:22px;border-radius:4px;background:#f5f7fa;white-space:nowrap;}',
            '.rbt-ratio__cat b{margin-right:4px;font-weight:500;color:#606266;}',
            '.el-table .cell:has(.rbt-ratio){overflow:visible;text-overflow:clip;white-space:normal;line-height:normal;}'
        ].join('');
        document.head.appendChild(style);
    }

    /* 只保留三个渠道的默认比例。POS 可带二级渠道，不再写入商品类目比例。 */
    function normalize(list) {
        if (!Array.isArray(list)) return null;
        var next = [];
        var ok = CHANNELS.every(function (channel) {
            var found = null;
            list.some(function (item) {
                if (item && item.channel === channel) {
                    found = item;
                    return true;
                }
                return false;
            });
            var fallback = parseRatio(found && found.fallback);
            if (!fallback) return false;
            next.push({ channel: channel, fallback: fallback, rows: [], subs: copySubs(channel, found && found.subs) });
            return true;
        });
        return ok ? next : null;
    }

    /* 发布需求时从产品配置抄到需求单。没有这份比例时不展示。 */
    function textOf(item) {
        if (!item || item.repayMethod !== '比例付') return '';
        if (!item.settleRatios || !item.settleRatios.length) return '';
        return summary(item.settleRatios);
    }

    function summary(list) {
        if (!list || !list.length) return '';
        return list.map(function (channel) {
            var parts = ['默认比例 ' + channel.fallback + '%'];
            copySubs(channel.channel, channel.subs).forEach(function (sub) {
                parts.push(sub.name + ' ' + sub.ratio + '%');
            });
            return channel.channel + ' ' + parts.join('，');
        }).join('；');
    }

    var EDITABLE_STATUSES = ['待门店确认发布', '待贸易商接单', '待贸易商确认签约', '待各方签署', '平台履约中', '门店付款中'];

    function canEdit(item) {
        return !!(item && EDITABLE_STATUSES.indexOf(item.status) >= 0);
    }

    function padDate(value) {
        return value < 10 ? '0' + value : String(value);
    }

    function formatDate(date) {
        return date.getFullYear() + '-' + padDate(date.getMonth() + 1) + '-' + padDate(date.getDate());
    }

    /* 当天按操作人所在自然日的 0 点。只比较日期。 */
    function todayText() {
        var now = new Date();
        return formatDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    }

    /* 最早可选次日。今天 12-01 时，最早是 12-02，当天不能选。 */
    function minEffectiveDate() {
        var now = new Date();
        var day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        day.setDate(day.getDate() + 1);
        return formatDate(day);
    }

    function isAllowedEffectiveDate(value) {
        var text = String(value == null ? '' : value).trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
        var parts = text.split('-');
        var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (isNaN(date.getTime()) || formatDate(date) !== text) return false;
        return text >= minEffectiveDate();
    }

    /* 已生效：生效日为空，或生效日早于、等于今天，取最后一条。待生效：生效日晚于今天，同时只认最后一条。 */
    function hasConfig(version) {
        return !!(version && ((version.ratios || []).length || (version.tiers || []).length));
    }

    function rulesOf(item) {
        var today = todayText();
        var versions = item && Array.isArray(item.settleRatioVersions) ? item.settleRatioVersions : [];
        var effectiveVersion = null;
        var pendingVersion = null;
        versions.forEach(function (version) {
            if (!hasConfig(version)) return;
            var from = String(version.effectiveFrom || '');
            if (!from || from <= today) effectiveVersion = version;
            else pendingVersion = version;
        });
        return {
            today: today,
            effectiveVersion: effectiveVersion,
            effectiveRatios: effectiveVersion ? effectiveVersion.ratios || [] : ((item && item.settleRatios) || []),
            effectiveTiers: effectiveVersion ? effectiveVersion.tiers || [] : ((item && item.settleRatioTiers) || []),
            effectiveFrom: effectiveVersion ? String(effectiveVersion.effectiveFrom || '') : '',
            pendingVersion: pendingVersion
        };
    }

    function pendingText(item) {
        var pending = rulesOf(item).pendingVersion;
        if (!pending || !pending.effectiveFrom) return '';
        return '待生效 ' + pending.effectiveFrom;
    }

    function versionMeta(version) {
        var parts = [];
        if (version && version.effectiveFrom) parts.push('生效日期 ' + version.effectiveFrom);
        if (version && version.operator) parts.push(version.operator);
        if (version && version.createdAt) parts.push(version.createdAt);
        if (version && version.reason) parts.push('原因：' + version.reason);
        return parts.join(' · ');
    }

    function rulesHtml(item) {
        var rules = rulesOf(item);
        if (!rules.effectiveRatios.length && !rules.effectiveTiers.length) return '';
        var effectiveMeta = rules.effectiveFrom ? ('生效日期 ' + rules.effectiveFrom) : '自本单起';
        var html = '<section class="rbt-ratio-rule"><div class="rbt-ratio-rule__title">已生效<span>' + esc(effectiveMeta) + '</span></div>' +
            configTable(rules.effectiveRatios, rules.effectiveTiers) + '</section>';
        if (rules.pendingVersion) {
            html += '<section class="rbt-ratio-rule is-pending"><div class="rbt-ratio-rule__title">待生效<span>' + esc(versionMeta(rules.pendingVersion)) + '</span></div>' +
                configTable(rules.pendingVersion.ratios, rules.pendingVersion.tiers) + '</section>';
        } else {
            html += '<section class="rbt-ratio-rule is-empty"><div class="rbt-ratio-rule__title">待生效<span>暂无待生效规则</span></div></section>';
        }
        return html;
    }

    function shiftDate(text, days) {
        var parts = String(text || '').split('-');
        if (parts.length < 3) return '';
        var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (isNaN(date.getTime())) return '';
        date.setDate(date.getDate() + days);
        return formatDate(date);
    }

    /* 已过期：早于当前已生效的版本。待生效不算历史。从近到远排列。 */
    function historyOf(item) {
        var rules = rulesOf(item);
        var versions = item && Array.isArray(item.settleRatioVersions) ? item.settleRatioVersions : [];
        var past = [];
        versions.forEach(function (version) {
            if (!hasConfig(version)) return;
            if (version === rules.effectiveVersion || version === rules.pendingVersion) return;
            var from = String(version.effectiveFrom || '');
            if (from && from > rules.today) return;
            past.push(version);
        });
        past.sort(function (a, b) {
            var left = String(a.effectiveFrom || '');
            var right = String(b.effectiveFrom || '');
            if (left === right) return 0;
            if (!left) return -1;
            if (!right) return 1;
            return left < right ? -1 : 1;
        });
        var chain = past.slice();
        if (rules.effectiveVersion) chain.push(rules.effectiveVersion);
        return past.map(function (version, index) {
            var next = chain[index + 1];
            return {
                version: version,
                start: String(version.effectiveFrom || ''),
                end: next && next.effectiveFrom ? shiftDate(next.effectiveFrom, -1) : ''
            };
        }).reverse();
    }

    function historyRange(row) {
        if (!row) return '';
        if (!row.start && row.end) return '自本单起至 ' + row.end;
        if (row.start && row.end) return row.start + ' 至 ' + row.end;
        if (row.start) return '生效日期 ' + row.start;
        return '自本单起';
    }

    function historyHtml(item) {
        var rows = historyOf(item);
        if (!rows.length) {
            return '<p class="rbt-ratio-history-note">这里只看已经换下去的比例。当前正在用的和还没到生效日的，仍在结算比例详情里。</p>' +
                '<section class="rbt-ratio-rule is-empty"><div class="rbt-ratio-rule__title">历史比例<span>暂无已过期的结算比例</span></div></section>';
        }
        return '<p class="rbt-ratio-history-note">已过期的比例按结束日期从近到远排列。每一段用到生效日的前一天，从生效日当天起改用下一版。</p>' +
            rows.map(function (row) {
                var extra = [];
                if (row.version.operator) extra.push(row.version.operator);
                if (row.version.createdAt) extra.push(row.version.createdAt);
                if (row.version.reason) extra.push('原因：' + row.version.reason);
                var meta = historyRange(row) + (extra.length ? ' · ' + extra.join(' · ') : '');
                return '<section class="rbt-ratio-rule"><div class="rbt-ratio-rule__title">已过期<span>' + esc(meta) + '</span></div>' +
                    configTable(row.version.ratios, row.version.tiers) + '</section>';
            }).join('');
    }

    function emptyDraft() {
        var draft = {};
        CHANNELS.forEach(function (channel) {
            draft[channel] = { fallback: '', rows: [], subs: [] };
        });
        return draft;
    }

    function draftFrom(item) {
        var draft = emptyDraft();
        ((item && item.settleRatios) || []).forEach(function (channel) {
            if (!channel || !draft[channel.channel]) return;
            draft[channel.channel] = {
                fallback: channel.fallback || '',
                rows: [],
                subs: channel.channel === 'POS' ? copySubs('POS', channel.subs) : []
            };
        });
        return draft;
    }

    function syncEditor(host, draft) {
        if (!host || !draft) return;
        CHANNELS.forEach(function (channel) {
            if (!draft[channel]) draft[channel] = { fallback: '', rows: [], subs: [] };
            var fallback = host.querySelector('[data-pass-fallback="' + channel + '"]');
            if (fallback) draft[channel].fallback = fallback.value;
        });
        if (!draft.POS) draft.POS = { fallback: '', rows: [], subs: [] };
        host.querySelectorAll('[data-pass-sub]').forEach(function (input) {
            var index = Number(input.getAttribute('data-index'));
            if (draft.POS.subs[index]) draft.POS.subs[index].ratio = input.value;
        });
    }

    function renderEditor(host, draft) {
        if (!host || !draft) return;
        var used = {};
        ((draft.POS && draft.POS.subs) || []).forEach(function (row) {
            if (row && row.name) used[row.name] = true;
        });
        var options = '<option value="">请选择</option>' + POS_SUBS.filter(function (name) {
            return !used[name];
        }).map(function (name) {
            return '<option value="' + esc(name) + '">' + esc(name) + '</option>';
        }).join('');
        host.innerHTML = CHANNELS.map(function (channel) {
            var item = draft[channel] || { fallback: '', subs: [] };
            var pos = '';
            if (channel === 'POS') {
                var rows = (item.subs || []).map(function (row, index) {
                    return '<div class="rbt-pass-field"><span class="rbt-pass-label">' + esc(row.name) + '</span><input data-pass-sub="1" data-index="' + index + '" value="' + esc(row.ratio) + '" inputmode="decimal" placeholder="请输入"><span>%</span><button type="button" class="rbt-pass-del" data-pass-del="' + index + '">删除</button></div>';
                }).join('');
                pos = '<div class="rbt-pass-field"><span class="rbt-pass-label">二级渠道</span><select data-pass-pick>' + options + '</select><input data-pass-new inputmode="decimal" placeholder="请输入"><span>%</span><button type="button" class="btn btn-secondary" data-pass-add>添加</button></div>' +
                    rows +
                    '<div class="rbt-review-note">堂食、外卖、团购需要单独比例时再添加。没单独配置的金额用 POS 默认比例。同一二级渠道只加一条。</div>';
            }
            return '<div class="rbt-pass-channel"><h3>' + esc(channel) + '</h3>' +
                '<div class="rbt-pass-field"><span class="rbt-pass-label">默认比例</span><input data-pass-fallback="' + esc(channel) + '" value="' + esc(item.fallback) + '" inputmode="decimal" placeholder="请输入"><span>%</span></div>' +
                pos + '</div>';
        }).join('');
    }

    function addPosSub(host, draft, toastFn) {
        syncEditor(host, draft);
        if (!draft.POS) draft.POS = { fallback: '', rows: [], subs: [] };
        var pick = host.querySelector('[data-pass-pick]');
        var ratioInput = host.querySelector('[data-pass-new]');
        var name = pick ? pick.value : '';
        var ratio = parseRatio(ratioInput && ratioInput.value);
        if (!name) {
            if (toastFn) toastFn('请选择二级渠道', 'error');
            return;
        }
        if ((draft.POS.subs || []).some(function (row) { return row.name === name; })) {
            if (toastFn) toastFn('该二级渠道已添加', 'error');
            return;
        }
        if (!ratio) {
            if (toastFn) toastFn('二级渠道比例须大于 0 且不超过 100', 'error');
            return;
        }
        draft.POS.subs.push({ name: name, ratio: ratio });
        renderEditor(host, draft);
    }

    function removePosSub(host, draft, index) {
        syncEditor(host, draft);
        if (draft.POS && draft.POS.subs) draft.POS.subs.splice(index, 1);
        renderEditor(host, draft);
    }

    /* 产品配置表单直接改草稿，不经过审核弹窗里的输入框。 */
    function collectDraft(draft) {
        if (!draft) return null;
        var invalid = false;
        var list = CHANNELS.map(function (channel) {
            var item = draft[channel] || { fallback: '', rows: [], subs: [] };
            var fallback = parseRatio(item.fallback);
            if (!fallback) invalid = true;
            return { channel: channel, fallback: fallback, rows: [], subs: takenSubs(channel, item.subs, function () { invalid = true; }) };
        });
        if (invalid) return null;
        return normalize(list);
    }

    function collectEditor(host, draft) {
        if (!draft) return null;
        syncEditor(host, draft);
        var invalid = false;
        var list = CHANNELS.map(function (channel) {
            var item = draft[channel] || { fallback: '', rows: [], subs: [] };
            var fallback = parseRatio(item.fallback);
            if (String(item.fallback || '').trim() && !fallback) invalid = true;
            if (!fallback) invalid = true;
            return { channel: channel, fallback: fallback, rows: [], subs: takenSubs(channel, item.subs, function () { invalid = true; }) };
        });
        if (invalid) return null;
        return normalize(list);
    }

    /* POS 二级渠道只收堂食、外卖、团购。同一名称只留一条，比例不合法的丢掉。 */
    function copySubs(channel, list) {
        if (channel !== 'POS' || !Array.isArray(list)) return [];
        var seen = {};
        var subs = [];
        list.forEach(function (row) {
            var name = String(row && row.name || '').trim();
            var ratio = parseRatio(row && row.ratio);
            if (POS_SUBS.indexOf(name) < 0 || !ratio || seen[name]) return;
            seen[name] = true;
            subs.push({ name: name, ratio: ratio });
        });
        return subs;
    }

    function takenSubs(channel, list, onInvalid) {
        if (channel !== 'POS') return [];
        var seen = {};
        var subs = [];
        (list || []).forEach(function (row) {
            var name = String(row && row.name || '').trim();
            var ratio = parseRatio(row && row.ratio);
            if (POS_SUBS.indexOf(name) < 0 || !ratio || seen[name]) {
                if (onInvalid) onInvalid();
                return;
            }
            seen[name] = true;
            subs.push({ name: name, ratio: ratio });
        });
        return subs;
    }

    function bindEditor(host, getDraft, toastFn) {
        if (!host || host.getAttribute('data-rbt-ratio-editor') === '1') return;
        host.setAttribute('data-rbt-ratio-editor', '1');
        host.addEventListener('click', function (event) {
            var draft = getDraft && getDraft();
            if (!draft) return;
            var add = event.target.closest('[data-pass-add]');
            var del = event.target.closest('[data-pass-del]');
            if (add) addPosSub(host, draft, toastFn);
            if (del) removePosSub(host, draft, Number(del.getAttribute('data-pass-del')));
        });
    }

    function statusText(item) {
        var daily = window.RbtDailyFulfill;
        if (daily && typeof daily.phaseLabel === 'function' && item && (item.status === '还款中' || item.status === '已完成')) {
            return daily.phaseLabel(item.status);
        }
        return (item && item.status) || '';
    }

    function toast(message, type) {
        if (typeof window.showToast === 'function') {
            window.showToast(message, type || 'success');
            return;
        }
        window.alert(message);
    }

    function closeEditor() {
        document.querySelectorAll('[data-rbt-ratio-edit-modal]').forEach(function (node) {
            node.remove();
        });
        document.removeEventListener('keydown', onEditorKey);
    }

    function onEditorKey(event) {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        closeEditor();
    }

    function openEditor(item, options) {
        var dataApi = window.RbtDemandData;
        var demand = dataApi && item && item.code && typeof dataApi.get === 'function' ? dataApi.get(item.code) : item;
        if (!canEdit(demand)) {
            toast('当前状态不可修改结算比例', 'error');
            return;
        }
        ensureEditorStyle();
        closeEditor();
        var rules = rulesOf(demand);
        var pending = rules.pendingVersion;
        var ratios = pending ? pending.ratios || [] : rules.effectiveRatios;
        var tiers = pending ? pending.tiers || [] : rules.effectiveTiers;
        var draft = draftFrom({ settleRatios: tiers.length ? [] : ratios });
        var dateValue = pending && isAllowedEffectiveDate(pending.effectiveFrom) ? pending.effectiveFrom : '';
        var mask = document.createElement('div');
        mask.className = 'rbt-demand-contract-mask';
        mask.setAttribute('data-rbt-ratio-edit-modal', '1');
        mask.innerHTML =
            '<div class="rbt-demand-contract rbt-ratio-dialog" role="dialog" aria-modal="true" aria-label="修改结算比例">' +
            '<div class="rbt-demand-contract__head">' +
            '<div><div class="rbt-demand-contract__eyebrow" data-rbt-ratio-eyebrow>修改结算比例</div>' +
            '<div class="rbt-demand-contract__title">' + esc(demand.code) + '</div>' +
            '<div class="rbt-demand-contract__meta">' + esc(demand.storeName || '') + ' · ' + esc(statusText(demand)) + '</div></div>' +
            '<button type="button" class="rbt-demand-contract__close" data-rbt-ratio-edit-close aria-label="关闭">&times;</button></div>' +
            '<div class="rbt-ratio-dialog__body rbt-review-body">' +
            '<div data-rbt-ratio-edit-pane>' +
            rulesHtml(demand) +
            '<p class="rbt-review-note">下方保存的是待生效规则。已生效比例到生效日当天再切换。同一张单同时只保留一条待生效。</p>' +
            '<div class="rbt-ratio-mode" role="group" aria-label="配置方式" data-rbt-ratio-mode>' +
            '<span>配置方式</span>' +
            '<label><input type="radio" name="rbt-settle-ratio-mode" value="channel"' + (tiers.length ? '' : ' checked') + '>渠道比例</label>' +
            '<label><input type="radio" name="rbt-settle-ratio-mode" value="tiers"' + (tiers.length ? ' checked' : '') + '>金额阶梯</label></div>' +
            '<div data-rbt-ratio-edit-form></div><div data-rbt-ratio-tier-form></div>' +
            '<label class="rbt-ratio-date"><span class="rbt-ratio-reason__label"><i>*</i>生效日期</span>' +
            '<span class="rbt-ratio-date__box">' +
            '<input type="date" class="' + (dateValue ? '' : 'is-empty') + '" data-rbt-ratio-date min="' + esc(minEffectiveDate()) + '" value="' + esc(dateValue) + '">' +
            '</span>' +
            '<span class="rbt-review-note">最早可选次日，当天不能选。生效日前仍按已生效比例执行。</span></label>' +
            '<label class="rbt-ratio-reason"><span class="rbt-ratio-reason__label"><i>*</i>修改原因</span>' +
            '<textarea data-rbt-ratio-reason maxlength="100" placeholder="请填写修改原因">' + esc(pending && pending.reason || '') + '</textarea></label></div>' +
            '<div data-rbt-ratio-history-pane hidden>' + historyHtml(demand) + '</div></div>' +
            '<div class="rbt-review-foot rbt-ratio-foot">' +
            '<button type="button" class="rbt-demand-contract-link" data-rbt-ratio-history>查看历史比例</button>' +
            '<div class="rbt-ratio-edit-actions">' +
            (pending ? '<button type="button" class="btn btn-secondary" data-rbt-ratio-revoke>撤销待生效</button>' : '') +
            '<button type="button" class="btn btn-secondary" data-rbt-ratio-edit-close>取消</button>' +
            '<button type="button" class="btn btn-primary" data-rbt-ratio-edit-save>保存</button></div></div></div>';
        document.body.appendChild(mask);
        var host = mask.querySelector('[data-rbt-ratio-edit-form]');
        var tierHost = mask.querySelector('[data-rbt-ratio-tier-form]');
        var modeInput = mask.querySelector('[data-rbt-ratio-mode]');
        function usesTiers() {
            return modeInput.querySelector('input:checked').value === 'tiers';
        }
        renderEditor(host, draft);
        bindEditor(host, function () { return draft; }, toast);
        var collectTierEditor = bindTierEditor(tierHost, tiers.length ? tiers : [{ min: 0, max: null, ratios: [] }]);
        function paintMode() {
            host.hidden = usesTiers();
            tierHost.hidden = !host.hidden;
        }
        modeInput.addEventListener('change', paintMode);
        paintMode();
        var dateInput = mask.querySelector('[data-rbt-ratio-date]');
        function paintDate() {
            if (!dateInput) return;
            dateInput.classList.toggle('is-empty', !String(dateInput.value || '').trim());
        }
        if (dateInput) {
            dateInput.addEventListener('input', paintDate);
            dateInput.addEventListener('change', paintDate);
        }
        var showingHistory = false;
        function paintEditorHistory() {
            var editPane = mask.querySelector('[data-rbt-ratio-edit-pane]');
            var historyPane = mask.querySelector('[data-rbt-ratio-history-pane]');
            var eyebrow = mask.querySelector('[data-rbt-ratio-eyebrow]');
            var historyBtn = mask.querySelector('[data-rbt-ratio-history]');
            var actions = mask.querySelector('.rbt-ratio-edit-actions');
            var dialog = mask.querySelector('[role="dialog"]');
            if (editPane) editPane.hidden = showingHistory;
            if (historyPane) historyPane.hidden = !showingHistory;
            if (eyebrow) eyebrow.textContent = showingHistory ? '历史比例' : '修改结算比例';
            if (historyBtn) historyBtn.textContent = showingHistory ? '返回' : '查看历史比例';
            if (actions) actions.hidden = showingHistory;
            if (dialog) dialog.setAttribute('aria-label', showingHistory ? '历史比例' : '修改结算比例');
        }
        function finish(saved, message) {
            closeEditor();
            toast(message);
            try {
                window.dispatchEvent(new CustomEvent('rbt-demand-ratio-saved'));
            } catch (e) { /* ignore */ }
            if (options && typeof options.onSaved === 'function') options.onSaved(saved);
        }
        mask.addEventListener('click', function (event) {
            if (event.target.closest('[data-rbt-ratio-history]')) {
                showingHistory = !showingHistory;
                paintEditorHistory();
                return;
            }
            if (event.target === mask || event.target.closest('[data-rbt-ratio-edit-close]')) {
                closeEditor();
                return;
            }
            var revoke = event.target.closest('[data-rbt-ratio-revoke]');
            if (revoke) {
                if (!window.confirm('确认撤销待生效的结算比例？撤销后仍按已生效比例执行。')) return;
                var revoked = dataApi && typeof dataApi.revokePendingSettleRatio === 'function'
                    ? dataApi.revokePendingSettleRatio(demand.code, '王丽')
                    : null;
                if (!revoked) {
                    toast('没有可撤销的待生效规则', 'error');
                    return;
                }
                finish(revoked, '待生效结算比例已撤销');
                return;
            }
            var save = event.target.closest('[data-rbt-ratio-edit-save]');
            if (!save) return;
            var tierResult = usesTiers() ? collectTierEditor() : null;
            if (tierResult && tierResult.error) {
                toast(tierResult.error, 'error');
                return;
            }
            var nextTiers = tierResult ? tierResult.tiers : [];
            var settleRatios = tierResult ? [] : collectEditor(host, draft);
            if (!settleRatios) {
                toast('每个渠道都要填写默认比例；已填的二级渠道比例须大于 0 且不超过 100', 'error');
                return;
            }
            var reasonInput = mask.querySelector('[data-rbt-ratio-reason]');
            var reason = reasonInput ? String(reasonInput.value || '').trim() : '';
            if (!reason) {
                toast('请填写修改原因', 'error');
                if (reasonInput) reasonInput.focus();
                return;
            }
            if (reason.length > 100) {
                toast('修改原因不超过 100 个字', 'error');
                return;
            }
            var dateInput = mask.querySelector('[data-rbt-ratio-date]');
            var effectiveFrom = dateInput ? String(dateInput.value || '').trim() : '';
            if (!effectiveFrom) {
                toast('请选择生效日期', 'error');
                if (dateInput) dateInput.focus();
                return;
            }
            if (!isAllowedEffectiveDate(effectiveFrom)) {
                toast('生效日期最早只能选次日', 'error');
                if (dateInput) dateInput.focus();
                return;
            }
            var fresh = dataApi && typeof dataApi.get === 'function' ? dataApi.get(demand.code) : demand;
            var currentRules = rulesOf(fresh || demand);
            var currentPending = currentRules.pendingVersion;
            var nextText = configSummary(settleRatios, nextTiers);
            var effectiveText = configSummary(currentRules.effectiveRatios, currentRules.effectiveTiers);
            if (nextText === effectiveText) {
                toast(currentPending ? '与已生效比例相同，请撤销待生效规则' : '结算比例没有变化', 'error');
                return;
            }
            if (currentPending && configSummary(currentPending.ratios, currentPending.tiers) === nextText && currentPending.effectiveFrom === effectiveFrom && String(currentPending.reason || '') === reason) {
                toast('待生效规则没有变化', 'error');
                return;
            }
            var saved = dataApi && typeof dataApi.updateSettleRatios === 'function'
                ? dataApi.updateSettleRatios(demand.code, settleRatios, '王丽', reason, effectiveFrom, nextTiers)
                : null;
            if (!saved) {
                toast('保存失败', 'error');
                return;
            }
            finish(saved, currentPending ? '待生效结算比例已更新' : '待生效结算比例已保存');
        });
        document.addEventListener('keydown', onEditorKey);
    }

    function categoryOptions() {
        var names = [];
        var seen = {};
        function push(name) {
            name = String(name || '').trim();
            if (!name || seen[name]) return;
            seen[name] = true;
            names.push(name);
        }
        var catalog = window.MdmProductCatalog;
        if (catalog && typeof catalog.getCategories === 'function') {
            catalog.getCategories().forEach(function (item) {
                push(item && (item.name || item.id));
            });
        }
        if (!names.length) CATEGORIES.forEach(push);
        return names;
    }

    function ensureDialogChrome() {
        if (document.getElementById('rbt-ratio-dialog-style')) return;
        var style = document.createElement('style');
        style.id = 'rbt-ratio-dialog-style';
        style.textContent = [
            '.rbt-demand-contract-link{border:0;padding:0;background:transparent;color:#1677ff;cursor:pointer;font:inherit;text-align:left;}',
            '.rbt-demand-contract-link:hover{text-decoration:underline;}',
            '.rbt-demand-contract-mask{position:fixed;inset:0;z-index:2400;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:24px;}',
            '.rbt-demand-contract{width:min(760px,96vw);max-height:min(86vh,920px);background:#fff;border-radius:10px;box-shadow:0 16px 48px rgba(0,0,0,.18);display:flex;flex-direction:column;overflow:hidden;}',
            '.rbt-demand-contract__head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:18px 20px 14px;border-bottom:1px solid #ebeef5;}',
            '.rbt-demand-contract__eyebrow{color:#909399;font-size:12px;margin-bottom:4px;}',
            '.rbt-demand-contract__title{font-size:18px;font-weight:600;color:#303133;line-height:1.4;}',
            '.rbt-demand-contract__meta{margin-top:4px;color:#606266;font-size:13px;}',
            '.rbt-demand-contract__close{border:0;background:transparent;color:#909399;font-size:24px;line-height:1;cursor:pointer;padding:0 2px;}',
            '.rbt-demand-contract__close:hover{color:#303133;}',
            '.rbt-ratio-dialog{width:min(840px,96vw);}',
            '.rbt-ratio-dialog__body{padding:16px 20px 20px;overflow:auto;}',
            '.supplier-detail-section-title .rbt-demand-contract-link{margin-left:12px;font-weight:400;font-size:13px;}',
            '.rbt-ratio-rule{padding:12px;border:1px solid #ebeef5;border-radius:8px;background:#fafafa;}',
            '.rbt-ratio-rule+.rbt-ratio-rule{margin-top:12px;}',
            '.rbt-ratio-mode{display:flex;align-items:center;gap:10px;margin:12px 0;font-weight:600;}',
            '.rbt-ratio-mode label{display:inline-flex;align-items:center;gap:6px;color:#606266;font-weight:400;cursor:pointer;}',
            '.rbt-ratio-mode input{margin:0;accent-color:#409eff;}',
            '.rbt-ratio-tier-range{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;}',
            '.rbt-ratio-tier-range input{box-sizing:border-box;width:110px;padding:6px 8px;border:1px solid #dcdfe6;border-radius:4px;}',
            '.rbt-ratio-tier-range input[readonly]{background:#f4f6f9;color:#606266;}',
            '[data-tier-add]{margin-top:8px;}',
            '.rbt-ratio-rule__title{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;font-size:14px;font-weight:600;color:#303133;}',
            '.rbt-ratio-rule__title span{font-weight:400;font-size:12px;color:#909399;}',
            '.rbt-ratio-rule.is-pending{border-color:#ffe7ba;background:#fffbe6;}',
            '.rbt-ratio-rule.is-pending .rbt-ratio-rule__title,.rbt-ratio-rule.is-pending .rbt-ratio-rule__title span{color:#d46b08;}',
            '.rbt-ratio-rule.is-empty .rbt-ratio-rule__title{margin-bottom:0;}',
            '.rbt-ratio-history-note{margin:0 0 12px;color:#909399;font-size:12px;line-height:1.6;}',
            '.rbt-ratio-foot{justify-content:space-between;align-items:center;}'
        ].join('');
        document.head.appendChild(style);
    }

    function ensureEditorStyle() {
        ensureDialogChrome();
        if (document.getElementById('rbt-ratio-editor-style')) return;
        var style = document.createElement('style');
        style.id = 'rbt-ratio-editor-style';
        style.textContent = [
            '.rbt-pass-channel{margin-top:14px;padding-top:12px;border-top:1px solid #f0f0f0;}',
            '.rbt-pass-channel:first-child{margin-top:0;padding-top:0;border-top:0;}',
            '.rbt-pass-channel h3{margin:0 0 8px;font-size:14px;color:#303133;}',
            '.rbt-pass-field{display:flex;align-items:center;gap:8px;margin-top:8px;}',
            '.rbt-pass-field input,.rbt-pass-field select{height:36px;border:1px solid #dcdfe6;border-radius:4px;padding:0 10px;font:inherit;font-size:13px;background:#fff;}',
            '.rbt-pass-field input{width:120px;}',
            '.rbt-pass-field select{width:160px;}',
            '.rbt-pass-label{width:88px;text-align:right;color:#333;font-size:13px;}',
            '.rbt-pass-del{border:0;background:transparent;color:#cf1322;cursor:pointer;font-size:13px;padding:0;}',
            '.rbt-review-note{margin-top:6px;color:#909399;font-size:12px;}',
            '.rbt-ratio-date{display:block;margin-top:16px;}',
            '.rbt-ratio-date__box{position:relative;display:inline-flex;align-items:center;width:240px;max-width:100%;height:36px;box-sizing:border-box;border:1px solid #dcdfe6;border-radius:4px;background:#fff;transition:border-color .15s,box-shadow .15s;}',
            '.rbt-ratio-date__box:hover{border-color:#c0c4cc;}',
            '.rbt-ratio-date__box:focus-within{border-color:#409eff;box-shadow:0 0 0 2px rgba(64,158,255,.12);}',
            '.rbt-ratio-date input{position:relative;width:100%;height:34px;margin:0;border:0;outline:none;background:transparent;padding:0 36px 0 12px;box-sizing:border-box;font:inherit;font-size:13px;color:#303133;color-scheme:light;}',
            '.rbt-ratio-date input::-webkit-datetime-edit{padding:0;line-height:34px;}',
            '.rbt-ratio-date input::-webkit-datetime-edit-fields-wrapper{padding:0;}',
            '.rbt-ratio-date input::-webkit-datetime-edit-text{padding:0 2px;}',
            '.rbt-ratio-date input::-webkit-datetime-edit-year-field,.rbt-ratio-date input::-webkit-datetime-edit-month-field,.rbt-ratio-date input::-webkit-datetime-edit-day-field{padding:0 1px;}',
            '.rbt-ratio-date input.is-empty::-webkit-datetime-edit,.rbt-ratio-date input.is-empty::-webkit-datetime-edit-text,.rbt-ratio-date input.is-empty::-webkit-datetime-edit-year-field,.rbt-ratio-date input.is-empty::-webkit-datetime-edit-month-field,.rbt-ratio-date input.is-empty::-webkit-datetime-edit-day-field{color:#c0c4cc;}',
            '.rbt-ratio-date input::-webkit-calendar-picker-indicator{position:absolute;right:8px;top:0;width:28px;height:100%;margin:0;padding:0;opacity:0;cursor:pointer;}',
            '.rbt-ratio-date__box::after{content:"";position:absolute;right:12px;width:16px;height:16px;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 16 16\' fill=\'none\' stroke=\'%23909399\' stroke-width=\'1.4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Crect x=\'2\' y=\'3\' width=\'12\' height=\'11\' rx=\'1.5\'/%3E%3Cpath d=\'M2 6.5h12M5.5 2v2.5M10.5 2v2.5\'/%3E%3C/svg%3E") center/16px no-repeat;}',
            '.rbt-ratio-reason{display:block;margin-top:16px;padding-top:14px;border-top:1px solid #f0f0f0;}',
            '.rbt-ratio-reason__label{display:block;margin-bottom:8px;color:#303133;font-size:13px;}',
            '.rbt-ratio-reason__label i{margin-right:4px;color:#f56c6c;font-style:normal;}',
            '.rbt-ratio-reason textarea{width:100%;min-height:72px;box-sizing:border-box;border:1px solid #dcdfe6;border-radius:4px;padding:8px 10px;font:inherit;font-size:13px;line-height:1.5;resize:vertical;}',
            '.rbt-ratio-dialog .rbt-review-note{display:block;margin-top:8px;}',
            '.rbt-review-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px;border-top:1px solid #ebeef5;}',
            '.rbt-review-foot.rbt-ratio-foot{justify-content:space-between;align-items:center;}',
            '.rbt-ratio-edit-actions{display:flex;gap:8px;}',
            '.rbt-ratio-edit-actions[hidden]{display:none;}',
            '.supplier-detail-section-title .rbt-demand-contract-link{margin-left:12px;font-weight:400;font-size:13px;}'
        ].join('');
        document.head.appendChild(style);
    }

    window.RbtSettleRatio = {
        CHANNELS: CHANNELS.slice(),
        POS_SUBS: POS_SUBS.slice(),
        CATEGORIES: CATEGORIES.slice(),
        EDITABLE_STATUSES: EDITABLE_STATUSES.slice(),
        parseRatio: parseRatio,
        categoryOfSku: categoryOfSku,
        categoriesOfDemand: categoriesOfDemand,
        normalize: normalize,
        collectTiers: collectTiers,
        configSummary: configSummary,
        configTable: configTable,
        amountCents: amountCents,
        tierLabel: tierLabel,
        ratiosForAmount: ratiosForAmount,
        summary: summary,
        textOf: textOf,
        viewOf: viewOf,
        textLines: textLines,
        tableHtml: tableHtml,
        canEdit: canEdit,
        todayText: todayText,
        minEffectiveDate: minEffectiveDate,
        isAllowedEffectiveDate: isAllowedEffectiveDate,
        rulesOf: rulesOf,
        hasConfig: hasConfig,
        rulesHtml: rulesHtml,
        historyHtml: historyHtml,
        pendingText: pendingText,
        emptyDraft: emptyDraft,
        draftFrom: draftFrom,
        renderEditor: renderEditor,
        collectDraft: collectDraft,
        collectEditor: collectEditor,
        bindEditor: bindEditor,
        openEditor: openEditor,
        closeEditor: closeEditor,
        ensureDialogChrome: ensureDialogChrome,
        renderHtml: function (item) {
            ensureStyle();
            return renderHtml(item);
        },
        categoryOptions: categoryOptions
    };
})();
