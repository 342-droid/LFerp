/* 建档配置三个列表和三个编辑页 */
(function () {
    var S = window.LfArchiveSchema;
    if (!S) return;

    function esc(text) {
        return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function toast(message, type) {
        if (typeof showToast === 'function') showToast(message, type || 'success');
    }

    function qs(name) {
        return new URLSearchParams(window.location.search).get(name) || '';
    }

    function fieldLink(id) {
        return 'basic_settings_archive_field_form.html' + (id ? '?id=' + encodeURIComponent(id) : '');
    }

    function metricLink(id) {
        return 'basic_settings_archive_metric_form.html' + (id ? '?id=' + encodeURIComponent(id) : '');
    }

    function templateLink(id) {
        return 'basic_settings_archive_template_form.html?id=' + encodeURIComponent(id);
    }

    function ruleText(field) {
        if (!field || field.kind !== 'derived' || !field.rule) return '—';
        if (field.rule.type === 'math') return '四则运算';
        if (field.rule.type === 'map') return '关系映射';
        if (field.rule.type === 'api') return '关联接口';
        return '—';
    }

    function confirmDelete(title, content) {
        return window.confirm(title + '\n\n' + content);
    }

    function blank(value) {
        return value == null || String(value).trim() === '';
    }

    function paginate(rows, params) {
        var page = Math.max(1, Number(params && params.page) || 1);
        var size = Math.max(1, Number(params && params.pageSize) || 20);
        var start = (page - 1) * size;
        return { list: rows.slice(start, start + size), total: rows.length };
    }

    function reloadTable(table) {
        var vm = table.value;
        if (!vm) return;
        if (typeof vm.reload === 'function') vm.reload();
        else if (typeof vm.fetchData === 'function') vm.fetchData();
    }

    function mountList(selector, setup) {
        var host = window.OctopusPrototype;
        if (!host || typeof host.mount !== 'function') return;
        host.mount({ setup: setup }, selector, {
            services: {},
            warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
            permissions: [],
            layoutDensity: 'default'
        });
    }

    function kindText(field) {
        if (field.origin === 'system') return '系统字段';
        return field.kind === 'derived' ? '衍生字段' : '原生字段';
    }

    function mountFieldList() {
        var Vue = window.OctopusPrototype.Vue;
        mountList('#asFieldApp', function () {
            var table = Vue.ref(null);
            var columns = [
                { dataIndex: 'keyword', title: '字段', hideInTable: true, search: { control: 'input', placeholder: '显示名或字段名' } },
                { dataIndex: 'label', title: '字段显示名', minWidth: 140, align: 'left', showOverflowTooltip: true },
                { dataIndex: 'code', title: '字段名', minWidth: 160, showOverflowTooltip: true },
                {
                    dataIndex: 'kind',
                    title: '分类',
                    minWidth: 110,
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: [
                            { label: '系统字段', value: 'system' },
                            { label: '原生字段', value: 'native' },
                            { label: '衍生字段', value: 'derived' }
                        ]
                    }
                },
                { dataIndex: 'formText', title: '表单 / 规则', minWidth: 140 },
                { dataIndex: 'dataTypeText', title: '数据类型', minWidth: 100 },
                {
                    dataIndex: 'scope',
                    title: '适用',
                    hideInTable: true,
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: S.groups.map(function (group) { return { label: group, value: group }; })
                    }
                },
                { dataIndex: 'scopesText', title: '适用入口', minWidth: 140 }
            ];
            function requestRows(params) {
                var keyword = String(params.keyword || '').trim();
                var rows = S.read().fields.filter(function (field) {
                    if (params.kind === 'system' && field.origin !== 'system') return false;
                    if (params.kind && params.kind !== 'system' && (field.origin === 'system' || field.kind !== params.kind)) return false;
                    if (!blank(params.scope) && (field.scopes || []).indexOf(params.scope) < 0) return false;
                    if (keyword && field.label.indexOf(keyword) < 0 && field.code.indexOf(keyword) < 0) return false;
                    return true;
                }).map(function (field) {
                    return {
                        id: field.id,
                        origin: field.origin,
                        label: field.label,
                        code: field.code,
                        kind: kindText(field),
                        formText: field.kind === 'derived' ? ruleText(field) : (S.formLabel[field.formType] || '—'),
                        dataTypeText: S.typeLabel[field.dataType] || field.dataType || '—',
                        scopesText: (field.scopes || []).join('、') || '—'
                    };
                });
                return Promise.resolve(paginate(rows, params));
            }
            return {
                table: table,
                columns: columns,
                requestRows: requestRows,
                openCreate: function () { window.location.href = fieldLink(); },
                openEdit: function (row) { window.location.href = fieldLink(row.id); },
                removeRow: function (row) {
                    if (row && row.origin === 'system') {
                        toast('系统字段不能删除，只能修改', 'error');
                        return;
                    }
                    if (!confirmDelete('是否确认删除字段', '删除后将无法恢复此字段的相关记录。如果已经被衍生字段、指标或建档模板调用，将无法删除。')) return;
                    var err = S.removeField(row.id);
                    if (err) { toast(err, 'error'); return; }
                    toast('已删除字段');
                    reloadTable(table);
                }
            };
        });
    }

    function mountMetricList() {
        var Vue = window.OctopusPrototype.Vue;
        mountList('#asMetricApp', function () {
            var table = Vue.ref(null);
            var columns = [
                { dataIndex: 'keyword', title: '指标', hideInTable: true, search: { control: 'input', placeholder: '显示名或指标名' } },
                { dataIndex: 'label', title: '指标显示名', minWidth: 160, align: 'left', showOverflowTooltip: true },
                { dataIndex: 'code', title: '指标名', minWidth: 160, showOverflowTooltip: true },
                { dataIndex: 'ruleText', title: '计算规则', minWidth: 120 },
                { dataIndex: 'dataTypeText', title: '结果类型', minWidth: 120 }
            ];
            function requestRows(params) {
                var keyword = String(params.keyword || '').trim();
                var rows = S.read().metrics.filter(function (metric) {
                    return !keyword || metric.label.indexOf(keyword) >= 0 || metric.code.indexOf(keyword) >= 0;
                }).map(function (metric) {
                    return {
                        id: metric.id,
                        label: metric.label,
                        code: metric.code,
                        ruleText: metric.rule && metric.rule.type === 'empty' ? '是否为空' : (metric.rule && metric.rule.type === 'due' ? '日期临期' : '—'),
                        dataTypeText: S.typeLabel[metric.dataType] || metric.dataType || '—'
                    };
                });
                return Promise.resolve(paginate(rows, params));
            }
            return {
                table: table,
                columns: columns,
                requestRows: requestRows,
                openCreate: function () { window.location.href = metricLink(); },
                openEdit: function (row) { window.location.href = metricLink(row.id); },
                removeRow: function (row) {
                    if (!confirmDelete('是否确认删除指标', '删除后将无法恢复此指标。如果已经被其他指标或建档模板调用，将无法删除。')) return;
                    var err = S.removeMetric(row.id);
                    if (err) { toast(err, 'error'); return; }
                    toast('已删除指标');
                    reloadTable(table);
                }
            };
        });
    }

    /* 配置项后面的标：线上方案优先，其次待生效，都没有就是待配置。草稿不改变这个标。 */
    function schemeMark(roleId) {
        var tpl = S.templateOf(roleId);
        var hasLive = !!(tpl && ((tpl.steps && tpl.steps.length) || (tpl.placements && tpl.placements.length) || (tpl.groups && tpl.groups.length)));
        if (hasLive) return { kind: 'live', text: '生效中' };
        if (tpl && tpl.pending && tpl.pending.effectiveAt) return { kind: 'pending', text: '待生效' };
        return { kind: 'empty', text: '待配置' };
    }

    function mountTemplateList() {
        mountList('#asTemplateApp', function () {
            var columns = [
                {
                    dataIndex: 'menu',
                    title: '主菜单',
                    minWidth: 120,
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: (S.menus || []).map(function (menu) { return { label: menu, value: menu }; })
                    }
                },
                {
                    dataIndex: 'name',
                    title: '入口',
                    minWidth: 140,
                    align: 'left',
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: (S.entries || []).map(function (entry) { return { label: entry.name, value: entry.name }; })
                    }
                },
                { dataIndex: 'roles', title: '配置项', minWidth: 720, align: 'left', className: 'as-roles-col' },
                { dataIndex: 'page', title: '对应页面', minWidth: 180, align: 'left' }
            ];
            function requestRows(params) {
                var rows = (S.entries || []).filter(function (entry) {
                    if (!blank(params.menu) && entry.menu !== params.menu) return false;
                    if (!blank(params.name) && entry.name !== params.name) return false;
                    return true;
                }).map(function (entry) {
                    return {
                        id: entry.id,
                        menu: entry.menu,
                        name: entry.name,
                        roles: entry.roles.map(function (role) { return role.name; }).join('、'),
                        roleMarks: entry.roles.map(function (role) {
                            return { id: role.id, name: role.name, mark: schemeMark(role.id) };
                        }),
                        page: entry.page
                    };
                });
                return Promise.resolve(paginate(rows, params));
            }
            return {
                columns: columns,
                requestRows: requestRows,
                openEdit: function (row) {
                    var entry = S.entryOf(row.id);
                    var first = entry && entry.roles[0];
                    window.location.href = 'basic_settings_archive_template_form.html?entry=' + encodeURIComponent(row.id) + (first ? '&id=' + encodeURIComponent(first.id) : '');
                }
            };
        });
    }

    function numberFields(exceptId) {
        return S.read().fields.filter(function (field) {
            return field.id !== exceptId && S.isNumericType(field.dataType);
        });
    }

    function scopeChecks(selected) {
        return S.groups.map(function (group) {
            var on = (selected || []).indexOf(group) >= 0 ? ' checked' : '';
            return '<label class="pts-rule-check-label"><input type="checkbox" name="asScope" value="' + group + '"' + on + '> ' + group + '</label>';
        }).join('');
    }

    function scopeTag(field) {
        return (field.scopes || []).join('、') || '未选入口';
    }

    function labelWithScope(field, list) {
        var dup = (list || []).some(function (item) {
            return item.id !== field.id && item.label === field.label;
        });
        return dup ? field.label + '（' + scopeTag(field) + '）' : field.label;
    }

    function fieldOptions(list, selected, placeholder) {
        var html = '<option value="">' + esc(placeholder || '请选择') + '</option>';
        list.forEach(function (field) {
            html += '<option value="' + esc(field.id) + '"' + (field.id === selected ? ' selected' : '') + '>' + esc(labelWithScope(field, list)) + '</option>';
        });
        return html;
    }

    function setKindPanels(kind) {
        document.querySelectorAll('[data-as-kind]').forEach(function (node) {
            node.hidden = node.getAttribute('data-as-kind') !== kind;
        });
        var prefix = document.getElementById('asPrefix');
        if (prefix) prefix.textContent = kind === 'derived' ? 'complex_' : 'basic_';
    }

    function setRulePanels(type) {
        document.querySelectorAll('[data-as-rule]').forEach(function (node) {
            node.hidden = node.getAttribute('data-as-rule') !== type;
        });
    }

    function renderMath(math) {
        var box = document.getElementById('asMathRows');
        if (!box) return;
        var rows = math && math.length ? math : [{ fieldId: '', op: '' }];
        var fields = numberFields(qs('id'));
        box.innerHTML = rows.map(function (row, index) {
            var op = index === 0 ? '' : '<select class="erp-select as-math-op" data-math-op>' +
                ['+', '-', '*', '/'].map(function (item) {
                    return '<option value="' + item + '"' + (row.op === item ? ' selected' : '') + '>' + item + '</option>';
                }).join('') + '</select>';
            return '<div class="as-math-row">' + op +
                '<select class="erp-select" data-math-field>' + fieldOptions(fields, row.fieldId, '选择数值字段') + '</select>' +
                (index ? '<button type="button" class="erp-btn" data-math-remove>移除</button>' : '') +
                '</div>';
        }).join('');
    }

    function readMath() {
        var box = document.getElementById('asMathRows');
        if (!box) return [];
        return Array.prototype.map.call(box.querySelectorAll('.as-math-row'), function (row, index) {
            var op = row.querySelector('[data-math-op]');
            return {
                fieldId: (row.querySelector('[data-math-field]') || {}).value || '',
                op: index === 0 ? '' : ((op && op.value) || '+')
            };
        });
    }

    function isSelectField(field) {
        return !!(field && (field.formType === 'radio' || field.formType === 'check' || field.formType === 'select'));
    }

    function mapSources() {
        return S.read().fields.filter(function (field) {
            if (!field || field.id === qs('id') || field.kind === 'derived' || field.formType === 'widget') return false;
            return field.kind === 'native' || field.origin === 'system';
        });
    }

    function mapSourceOptions(selected) {
        return '<option value="">选择字段</option>' + mapSources().map(function (field) {
            var kind = isSelectField(field) ? '选择' : '非选择';
            return '<option value="' + esc(field.id) + '"' + (field.id === selected ? ' selected' : '') + '>' + esc(labelWithScope(field, mapSources()) + '（' + kind + '）') + '</option>';
        }).join('');
    }

    function mapTypeOptions(selected) {
        var types = [
            { id: '', label: '选择数据类型' },
            { id: 'string', label: '字符串string' },
            { id: 'int', label: '整数数值int' },
            { id: 'float', label: '小数数值float' }
        ];
        return types.map(function (item) {
            return '<option value="' + item.id + '"' + (item.id === selected ? ' selected' : '') + '>' + item.label + '</option>';
        }).join('');
    }

    function renderMap(rule) {
        var source = document.getElementById('asMapSource');
        var box = document.getElementById('asMapRows');
        var add = document.getElementById('asAddMap');
        var extra = document.getElementById('asMapExtra');
        var tip = document.getElementById('asMapTip');
        var empty = document.getElementById('asMapEmpty');
        if (!source || !box) return;
        rule = rule || {};
        var selected = rule.sourceId || source.value || '';
        source.innerHTML = mapSourceOptions(selected);
        var src = S.fieldOf(source.value);
        var selectLike = isSelectField(src);
        var saved = {};
        (rule.rows || []).forEach(function (row) {
            if (row && row.match) saved[row.match] = row;
        });
        var rows;
        if (selectLike) {
            rows = S.enumOptionsOf(src).map(function (opt) {
                return { match: opt, value: '', result: (saved[opt] && saved[opt].result) || '' };
            });
        } else if (rule.rows && rule.rows.length) {
            rows = rule.rows;
        } else {
            rows = src ? [{ match: '等于', value: '', result: '' }] : [];
        }
        var resultType = rule.resultType === 'string' || rule.resultType === 'int' || rule.resultType === 'float' ? rule.resultType : '';
        box.innerHTML = rows.map(function (row, index) {
            var controls = selectLike
                ? '<input class="erp-input as-map-enum" data-map-match value="' + esc(row.match || '') + '" readonly>'
                : '<select class="erp-select as-map-op" data-map-match>' + S.matches.map(function (item) {
                    return '<option value="' + item + '"' + (row.match === item ? ' selected' : '') + '>' + item + '</option>';
                }).join('') + '</select>' +
                '<input class="erp-input as-map-value" data-map-value placeholder="输入值" value="' + esc(row.value || '') + '"' +
                (row.match === '为空' || row.match === '不为空' ? ' hidden' : '') + '>';
            var type = selectLike
                ? '<select class="erp-select as-map-type" data-map-type>' + mapTypeOptions(resultType) + '</select>'
                : '';
            var remove = !selectLike && rows.length > 1
                ? '<button type="button" class="erp-btn" data-map-remove>移除</button>'
                : '';
            var label = selectLike ? ('选项' + (index + 1)) : (index ? '' : '条件');
            return '<div class="pts-rule-field">' +
                '<div class="pts-rule-field__label">' + label + '</div>' +
                '<div class="pts-rule-field__control"><div class="as-math-row">' + controls +
                '<span class="as-map-then">则 衍生字段=</span>' +
                '<input class="erp-input as-map-result" data-map-result value="' + esc(row.result || '') + '">' +
                type + remove + '</div></div></div>';
        }).join('');
        var noEnum = !!(src && selectLike && !rows.length);
        if (!src || noEnum) box.innerHTML = '';
        if (empty) empty.hidden = !noEnum;
        if (add) add.hidden = !src || selectLike;
        if (extra) extra.hidden = noEnum;
        if (tip) {
            tip.textContent = !src ? '先选择来源字段。选择类会列出枚举；输入类按匹配规则映射。'
                : (selectLike
                    ? '每个枚举填一条映射值。各选项写入同一个衍生字段，数据类型选一次，每一行都会一起变。'
                    : '等于是记录值与输入值相同；不等于是不同；包含是记录值里含有输入值；不包含是记录值里不能有输入值；为空、不为空不用填输入值。结果是字符串。');
        }
    }

    function readMap() {
        var source = document.getElementById('asMapSource');
        var src = S.fieldOf(source && source.value);
        var selectLike = isSelectField(src);
        var typeNode = document.querySelector('#asMapRows [data-map-type]');
        var rows = Array.prototype.map.call(document.querySelectorAll('#asMapRows .as-math-row'), function (row) {
            var matchNode = row.querySelector('[data-map-match]');
            return {
                match: matchNode ? (matchNode.value || '') : '',
                value: selectLike ? '' : ((row.querySelector('[data-map-value]') || {}).value || ''),
                result: (row.querySelector('[data-map-result]') || {}).value || ''
            };
        });
        return {
            sourceId: source ? source.value : '',
            resultType: selectLike && typeNode ? typeNode.value : 'string',
            rows: rows
        };
    }

    function paramOptionHtml(list, selected, exceptId) {
        return (list || []).filter(function (item) { return item.id !== exceptId; }).map(function (item) {
            return '<option value="' + esc(item.id) + '"' + (item.id === selected ? ' selected' : '') + '>' + esc(item.id + '（' + item.name + '）') + '</option>';
        }).join('');
    }

    function apiPickedMap(rule) {
        var picked = {};
        S.apiBindings(rule).forEach(function (item) { picked[item.id] = item.fieldId; });
        (rule && rule.params || []).forEach(function (item) {
            if (item && item.id && item.fieldId) picked[item.id] = item.fieldId;
        });
        return picked;
    }

    function fillApi(rule) {
        var apiSel = document.getElementById('asApi');
        var box = document.getElementById('asApiReq');
        if (!apiSel || !box) return;
        rule = rule || {};
        apiSel.innerHTML = S.apis.map(function (api) {
            return '<option value="' + api.id + '"' + (rule.apiId === api.id ? ' selected' : '') + '>' + esc(api.name) + '</option>';
        }).join('');
        if (rule.apiId) apiSel.value = rule.apiId;
        var api = S.apis.filter(function (item) { return item.id === apiSel.value; })[0] || S.apis[0];
        var natives = S.read().fields.filter(function (field) {
            return field.kind === 'native' && field.formType !== 'widget';
        });
        var picked = apiPickedMap(rule);
        var taken = [];
        (api.req || []).forEach(function (param) {
            if (picked[param.id]) taken.push(picked[param.id]);
        });
        box.innerHTML = (api.req || []).map(function (param, index) {
            var required = S.apiParamRequired(param, index);
            var selected = picked[param.id] || '';
            var options = natives.filter(function (field) {
                return field.id === selected || taken.indexOf(field.id) < 0;
            });
            var star = required ? '<span class="erp-req">*</span>' : '';
            return '<div class="pts-rule-field">' +
                '<div class="pts-rule-field__label as-api-param-label"><span>' + star + esc(param.id + '（' + param.name + '）') + '</span></div>' +
                '<div class="pts-rule-field__control"><select class="erp-select" data-api-param="' + esc(param.id) + '" data-api-required="' + (required ? '1' : '0') + '">' +
                fieldOptions(options, selected, required ? '选择原生字段' : '不选则不传此参数') +
                '</select></div></div>';
        }).join('');
        if (!(api.req || []).length) {
            box.innerHTML = '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control"><p class="pts-rule-tip">这个接口还没有请求参数。</p></div></div>';
        }
        document.getElementById('asApiRes').innerHTML = '<option value="">选择返回参数</option>' + paramOptionHtml(api.res, rule.resParam || '', '');
    }

    function readApiRule() {
        function val(id) {
            var node = document.getElementById(id);
            return node ? node.value : '';
        }
        return {
            apiId: val('asApi'),
            resParam: val('asApiRes'),
            params: Array.prototype.map.call(document.querySelectorAll('#asApiReq [data-api-param]'), function (node) {
                return {
                    id: node.getAttribute('data-api-param'),
                    fieldId: node.value || '',
                    required: node.getAttribute('data-api-required') === '1'
                };
            })
        };
    }

    function bootFieldForm() {
        var id = qs('id');
        var current = id ? S.fieldOf(id) : null;
        if (id && !current) { toast('字段不存在', 'error'); return; }
        var kind = current ? current.kind : 'native';
        document.getElementById('asKindNative').checked = kind === 'native';
        document.getElementById('asKindDerived').checked = kind === 'derived';
        document.getElementById('asLabel').value = current ? current.label : '';
        document.getElementById('asCode').value = current
            ? (current.origin === 'system' ? current.code : current.code.replace(/^basic_|^complex_/, ''))
            : '';
        document.getElementById('asDesc').value = current ? (current.desc || '') : '';
        document.getElementById('asScopes').innerHTML = scopeChecks(current ? current.scopes : ['主体']);
        document.getElementById('asFormType').value = current && current.formType ? current.formType : 'input';
        var dataTypeVal = current && current.dataType ? current.dataType : 'string';
        if (dataTypeVal === 'number') dataTypeVal = 'float';
        document.getElementById('asDataType').value = dataTypeVal;
        var mathResult = document.getElementById('asMathResult');
        if (mathResult) mathResult.value = current && current.kind === 'derived' && current.dataType === 'int' ? 'int' : 'float';
        document.getElementById('asOptions').value = current && current.options ? current.options.join('\n') : '';
        setKindPanels(kind);
        var ruleType = current && current.rule ? current.rule.type : 'math';
        document.getElementById('asRuleType').value = ruleType;
        setRulePanels(ruleType);
        renderMath(current && current.rule && current.rule.math);
        renderMap(current && current.rule && current.rule.type === 'map' ? current.rule : null);
        fillApi(current && current.rule && current.rule.type === 'api' ? current.rule : null);
        syncNativeExtra();

        document.querySelectorAll('input[name="asKind"]').forEach(function (input) {
            input.addEventListener('change', function () {
                setKindPanels(input.value);
                syncRemindPanel();
            });
        });
        document.getElementById('asRuleType').addEventListener('change', function () {
            setRulePanels(this.value);
        });
        document.getElementById('asFormType').addEventListener('change', syncNativeExtra);
        document.getElementById('asDataType').addEventListener('change', syncRemindPanel);
        var requiredYes = document.querySelector('input[name="asRemindRequired"][value="1"]');
        var requiredNo = document.querySelector('input[name="asRemindRequired"][value="0"]');
        if (current && current.remindRequired === false) {
            if (requiredNo) requiredNo.checked = true;
        } else if (requiredYes) requiredYes.checked = true;
        var dueBox = document.getElementById('asRemindDue');
        if (dueBox) dueBox.checked = !(current && current.remindDue === false);
        syncRemindPanel();
        document.getElementById('asAddMath').addEventListener('click', function () {
            var rows = readMath();
            rows.push({ fieldId: '', op: '+' });
            renderMath(rows);
        });
        document.getElementById('asMathRows').addEventListener('click', function (event) {
            if (!event.target.closest('[data-math-remove]')) return;
            var rows = readMath();
            var index = Array.prototype.indexOf.call(document.querySelectorAll('#asMathRows .as-math-row'), event.target.closest('.as-math-row'));
            rows.splice(index, 1);
            renderMath(rows);
        });
        document.getElementById('asMapSource').addEventListener('change', function () {
            renderMap({ sourceId: this.value });
        });
        document.getElementById('asAddMap').addEventListener('click', function () {
            var map = readMap();
            map.rows.push({ match: '等于', value: '', result: '' });
            renderMap(map);
        });
        document.getElementById('asMapRows').addEventListener('click', function (event) {
            if (!event.target.closest('[data-map-remove]')) return;
            var map = readMap();
            var index = Array.prototype.indexOf.call(document.querySelectorAll('#asMapRows .as-math-row'), event.target.closest('.as-math-row'));
            map.rows.splice(index, 1);
            renderMap(map);
        });
        document.getElementById('asMapRows').addEventListener('change', function (event) {
            var type = event.target.closest('[data-map-type]');
            if (type) {
                document.querySelectorAll('#asMapRows [data-map-type]').forEach(function (node) {
                    node.value = type.value;
                });
                return;
            }
            var match = event.target.closest('[data-map-match]');
            if (!match || match.tagName !== 'SELECT') return;
            var value = match.parentNode.querySelector('[data-map-value]');
            if (!value) return;
            var hide = match.value === '为空' || match.value === '不为空';
            value.hidden = hide;
            if (hide) value.value = '';
        });
        document.getElementById('asApi').addEventListener('change', function () {
            fillApi({ apiId: this.value, params: [], resParam: '' });
        });
        document.getElementById('asApiReq').addEventListener('change', function () { fillApi(readApiRule()); });
        document.getElementById('asSave').addEventListener('click', saveFieldForm);
        document.getElementById('asDependField').addEventListener('change', function () {
            renderDepend({ fieldId: this.value, all: this.value ? [{ fieldId: this.value, values: [] }] : null });
        });
        document.getElementById('asDependOptOn').addEventListener('change', function () {
            renderDependOptMap(readDepend() || {});
        });
        document.getElementById('asOptions').addEventListener('input', function () {
            renderDependOptMap(readDepend() || {});
        });
        renderDepend(current && current.depend);
        if (current && current.origin === 'system') {
            document.querySelectorAll('input[name="asKind"]').forEach(function (node) { node.disabled = true; });
            ['asCode', 'asFormType', 'asDataType'].forEach(function (id) {
                var node = document.getElementById(id);
                if (node) node.disabled = true;
            });
            document.querySelectorAll('input[name="asScope"]').forEach(function (node) { node.disabled = true; });
            var prefix = document.getElementById('asPrefix');
            if (prefix) prefix.textContent = '系统字段';
        }
    }

    function dependSource() {
        return S.fieldOf(document.getElementById('asDependField').value);
    }

    function renderDepend(depend) {
        var sel = document.getElementById('asDependField');
        var showWrap = document.getElementById('asDependShowWrap');
        var optWrap = document.getElementById('asDependOptWrap');
        var sysTip = document.getElementById('asDependSysTip');
        var existing = qs('id') ? S.fieldOf(qs('id')) : null;
        var system = !!(existing && existing.origin === 'system');
        if (!sel) return;
        depend = depend || (existing && existing.depend) || {};
        var parentId = depend.fieldId || (depend.all && depend.all[0] && depend.all[0].fieldId) || sel.value || '';
        var sources = S.enumFields(qs('id'));
        sel.innerHTML = '<option value="">不联动，始终显示</option>' + sources.map(function (field) {
            return '<option value="' + esc(field.id) + '"' + (field.id === parentId ? ' selected' : '') + '>' + esc(labelWithScope(field, sources)) + (field.origin === 'system' ? '（系统）' : '') + '</option>';
        }).join('');
        sel.disabled = system;
        if (sysTip) sysTip.hidden = !system || !depend.all;
        if (system && depend.all && depend.all[0]) {
            sel.value = depend.all[0].fieldId || '';
        }
        var parent = S.fieldOf(sel.value);
        var values = (depend.all && depend.all[0] && depend.all[0].values) || depend.values || [];
        var box = document.getElementById('asDependValues');
        if (showWrap) showWrap.hidden = !parent || system;
        if (box && parent) {
            var opts = S.enumOptionsOf(parent);
            box.innerHTML = opts.length
                ? opts.map(function (opt) {
                    var on = !values.length || values.indexOf(opt) >= 0 ? ' checked' : '';
                    /* 有 values 才按勾选；空 values 表示选了上游任意值都显示，这里全勾仅作展示 */
                    if (values.length) on = values.indexOf(opt) >= 0 ? ' checked' : '';
                    return '<label class="pts-rule-check-label"><input type="checkbox" data-depend-val value="' + esc(opt) + '"' + on + '> ' + esc(opt) + '</label>';
                }).join('')
                : '<p class="pts-rule-tip">该上游没有可勾选的枚举，显示条件按它是否已填写判断。</p>';
            if (!values.length && opts.length) {
                box.querySelectorAll('input').forEach(function (input) { input.checked = true; });
            }
        }
        var formType = document.getElementById('asFormType').value;
        var canOpt = !system && !!parent && (formType === 'radio' || formType === 'check');
        if (optWrap) optWrap.hidden = !canOpt;
        var optOn = document.getElementById('asDependOptOn');
        if (optOn) {
            optOn.checked = !!(depend.optionsBy && Object.keys(depend.optionsBy).length);
            optOn.disabled = system;
        }
        renderDependOptMap(depend);
    }

    function renderDependOptMap(depend) {
        var mapBox = document.getElementById('asDependOptMap');
        var optOn = document.getElementById('asDependOptOn');
        if (!mapBox) return;
        if (!optOn || !optOn.checked) {
            mapBox.innerHTML = '';
            mapBox.hidden = true;
            return;
        }
        mapBox.hidden = false;
        var parent = dependSource();
        var mine = document.getElementById('asOptions').value.split(/\n+/).map(function (item) { return item.trim(); }).filter(Boolean);
        var saved = (depend && depend.optionsBy) || {};
        mapBox.innerHTML = S.enumOptionsOf(parent).map(function (up) {
            var picked = saved[up] || mine;
            return '<div class="as-depend-map__row" data-depend-up="' + esc(up) + '"><strong>当上游为「' + esc(up) + '」</strong>' +
                mine.map(function (opt) {
                    var on = picked.indexOf(opt) >= 0 ? ' checked' : '';
                    return '<label class="pts-rule-check-label"><input type="checkbox" data-depend-opt value="' + esc(opt) + '"' + on + '> ' + esc(opt) + '</label>';
                }).join('') + '</div>';
        }).join('') || '<p class="pts-rule-tip">请先给本字段填写选项，并选择有枚举的上游。</p>';
    }

    function readDepend() {
        var fieldId = document.getElementById('asDependField').value;
        if (!fieldId) return null;
        var values = Array.prototype.map.call(document.querySelectorAll('#asDependValues [data-depend-val]:checked'), function (node) {
            return node.value;
        });
        var parentOpts = S.enumOptionsOf(S.fieldOf(fieldId));
        if (parentOpts.length && values.length === parentOpts.length) values = parentOpts.slice();
        var depend = { all: [{ fieldId: fieldId, values: values }], fieldId: fieldId, values: values };
        var optOn = document.getElementById('asDependOptOn');
        if (optOn && optOn.checked) {
            var optionsBy = {};
            document.querySelectorAll('#asDependOptMap [data-depend-up]').forEach(function (row) {
                optionsBy[row.getAttribute('data-depend-up')] = Array.prototype.map.call(row.querySelectorAll('[data-depend-opt]:checked'), function (node) {
                    return node.value;
                });
            });
            depend.optionsBy = optionsBy;
        }
        return depend;
    }

    function syncNativeExtra() {
        var existing = qs('id') ? S.fieldOf(qs('id')) : null;
        var system = !!(existing && existing.origin === 'system');
        var formTypeSel = document.getElementById('asFormType');
        Array.prototype.forEach.call(formTypeSel.options, function (opt) {
            var locked = opt.value === 'select' || opt.value === 'upload' || opt.value === 'sms' || opt.value === 'widget';
            opt.hidden = locked && !system;
            opt.disabled = locked && !system;
        });
        var formType = formTypeSel.value;
        document.getElementById('asOptionsWrap').hidden = formType !== 'radio' && formType !== 'check';
        var dataType = document.getElementById('asDataType');
        Array.prototype.forEach.call(dataType.options, function (opt) {
            if (formType === 'file' || formType === 'radio' || formType === 'check') opt.disabled = opt.value !== 'string';
            else if (formType === 'date') opt.disabled = opt.value !== 'date';
            else if (formType === 'time') opt.disabled = opt.value !== 'time';
            else if (formType === 'datetime') opt.disabled = opt.value !== 'datetime';
            else if (formType === 'input') opt.disabled = opt.value !== 'string' && opt.value !== 'int' && opt.value !== 'float';
            else opt.disabled = false;
        });
        if (formType === 'date') dataType.value = 'date';
        else if (formType === 'time') dataType.value = 'time';
        else if (formType === 'datetime') dataType.value = 'datetime';
        else if (dataType.selectedOptions[0] && dataType.selectedOptions[0].disabled) dataType.value = 'string';
        dataType.disabled = system || formType === 'date' || formType === 'time' || formType === 'datetime' || formType === 'file';
        renderDepend();
        syncRemindPanel();
    }

    function formIsDate() {
        var kind = document.querySelector('input[name="asKind"]:checked');
        if (kind && kind.value === 'derived') return false;
        var formType = document.getElementById('asFormType').value;
        var dataType = document.getElementById('asDataType').value;
        return formType === 'date' || formType === 'datetime' || dataType === 'date' || dataType === 'datetime';
    }

    function syncRemindPanel() {
        var kind = document.querySelector('input[name="asKind"]:checked');
        var derived = !!(kind && kind.value === 'derived');
        var reqWrap = document.getElementById('asRemindRequiredWrap');
        var dueWrap = document.getElementById('asRemindDueWrap');
        if (reqWrap) reqWrap.hidden = false;
        if (dueWrap) dueWrap.hidden = derived || !formIsDate();
    }

    function remindPayload(existing) {
        var kind = document.querySelector('input[name="asKind"]:checked');
        var derived = !!(kind && kind.value === 'derived');
        var picked = document.querySelector('input[name="asRemindRequired"]:checked');
        var due = !derived && formIsDate() && document.getElementById('asRemindDue').checked;
        var label = document.getElementById('asLabel').value.trim();
        var dueLabel = due ? ((existing && existing.dueLabel) || (label.replace(/到期日$/, '') + '是否临期')) : '';
        return {
            remindRequired: !!(picked && picked.value === '1'),
            remindDue: due,
            dueDays: 30,
            dueLabel: dueLabel
        };
    }

    function nativeOptions() {
        return document.getElementById('asOptions').value.split(/\n+/).map(function (item) {
            return item.trim();
        }).filter(Boolean);
    }

    function checkedScopes() {
        return Array.prototype.map.call(document.querySelectorAll('input[name="asScope"]:checked'), function (node) {
            return node.value;
        });
    }

    /* 显示名只在勾选的适用入口里判重。主体和档案可以各有一个「柜体品牌」，枚举各自维护。 */
    function labelClashScopes(label, exceptId, scopes) {
        var names = [];
        S.read().fields.forEach(function (field) {
            if (!field || field.id === exceptId || field.label !== label) return;
            (field.scopes || []).forEach(function (scope) {
                if ((scopes || []).indexOf(scope) >= 0 && names.indexOf(scope) < 0) names.push(scope);
            });
        });
        return names;
    }

    function labelClashMessage(names) {
        return '字段显示名在「' + names.join('、') + '」已存在，同一适用入口不能重复';
    }

    function saveFieldForm() {
        var existing = qs('id') ? S.fieldOf(qs('id')) : null;
        if (existing && existing.origin === 'system') {
            var systemLabel = document.getElementById('asLabel').value.trim();
            if (!systemLabel || systemLabel.length > 20) {
                toast('字段显示名不能为空，最多 20 个字符', 'error');
                return;
            }
            var systemClash = labelClashScopes(systemLabel, existing.id, existing.scopes || []);
            if (systemClash.length) {
                toast(labelClashMessage(systemClash), 'error');
                return;
            }
            existing.label = systemLabel;
            existing.desc = document.getElementById('asDesc').value.trim();
            var systemRemind = remindPayload(existing);
            existing.remindRequired = systemRemind.remindRequired;
            existing.remindDue = systemRemind.remindDue;
            existing.dueDays = systemRemind.dueDays;
            existing.dueLabel = systemRemind.dueLabel;
            S.saveField(existing);
            toast('已更新系统字段');
            window.location.href = 'basic_settings_archive_field.html';
            return;
        }
        var kind = document.querySelector('input[name="asKind"]:checked').value;
        var label = document.getElementById('asLabel').value.trim();
        var suffix = document.getElementById('asCode').value.trim();
        var prefix = kind === 'derived' ? 'complex_' : 'basic_';
        var code = prefix + suffix;
        var scopes = checkedScopes();
        var desc = document.getElementById('asDesc').value.trim();
        if (!/^[\u4e00-\u9fffA-Za-z0-9]{1,20}$/.test(label)) {
            toast('字段显示名只支持中文、英文、数字，最多 20 个字符', 'error');
            return;
        }
        if (!scopes.length) {
            toast('请选择字段适用的新增入口', 'error');
            return;
        }
        var labelClash = labelClashScopes(label, qs('id'), scopes);
        if (labelClash.length) {
            toast(labelClashMessage(labelClash), 'error');
            return;
        }
        if (!/^[A-Za-z][A-Za-z0-9_]{0,13}$/.test(suffix) || code.length > 20) {
            toast('字段名只支持英文、数字、下划线，含前缀最多 20 个字符', 'error');
            return;
        }
        if (desc.length > 200) {
            toast('字段描述最多 200 个字符', 'error');
            return;
        }
        var dup = S.read().fields.some(function (field) {
            return field.code === code && field.id !== qs('id');
        });
        if (dup) {
            toast('字段名已存在，不能重复', 'error');
            return;
        }
        var field = {
            id: qs('id') || ('f_' + Date.now()),
            origin: 'custom',
            kind: kind,
            label: label,
            code: code,
            desc: desc,
            scopes: scopes,
            options: [],
            formType: '',
            dataType: 'string',
            rule: null
        };
        var remind = remindPayload(existing);
        field.remindRequired = remind.remindRequired;
        field.remindDue = remind.remindDue;
        field.dueDays = remind.dueDays;
        field.dueLabel = remind.dueLabel;
        if (kind === 'native') {
            field.formType = document.getElementById('asFormType').value;
            if (field.formType === 'date') field.dataType = 'date';
            else if (field.formType === 'time') field.dataType = 'time';
            else if (field.formType === 'datetime') field.dataType = 'datetime';
            else if (field.formType === 'file') field.dataType = 'string';
            else field.dataType = document.getElementById('asDataType').value;
            if (field.formType === 'radio' || field.formType === 'check') {
                field.options = nativeOptions();
                if (field.options.length < 2) {
                    toast('单选和多选至少填写两个选项', 'error');
                    return;
                }
            }
            field.depend = readDepend();
            if (field.depend && field.depend.fieldId === field.id) {
                toast('不能把字段联动到自己', 'error');
                return;
            }
        } else {
            var ruleType = document.getElementById('asRuleType').value;
            if (ruleType === 'math') {
                var math = readMath().filter(function (row) { return row.fieldId; });
                if (math.length < 2) {
                    toast('四则运算至少选择两个整数或小数字段', 'error');
                    return;
                }
                field.dataType = document.getElementById('asMathResult').value === 'int' ? 'int' : 'float';
                field.rule = { type: 'math', math: math };
            } else if (ruleType === 'map') {
                var map = readMap();
                var mapSrc = S.fieldOf(map.sourceId);
                var mapSelect = isSelectField(mapSrc);
                if (!map.sourceId || !map.rows.length) {
                    toast(mapSelect ? '这个选择字段还没有可列出的枚举' : '请先选择来源字段并增加映射', 'error');
                    return;
                }
                var mapBad = map.rows.some(function (row) {
                    if (!String(row.result || '').trim() || !row.match) return true;
                    if (!mapSelect && row.match !== '为空' && row.match !== '不为空' && !String(row.value || '').trim()) return true;
                    return false;
                });
                if (mapBad) {
                    toast('请把关系映射的条件和结果填完整', 'error');
                    return;
                }
                if (mapSelect && !map.resultType) {
                    toast('请选择数据类型', 'error');
                    return;
                }
                var mapType = mapSelect ? map.resultType : 'string';
                if (mapType === 'int' && map.rows.some(function (row) { return !/^-?\d+$/.test(String(row.result).trim()); })) {
                    toast('整数映射结果只能填整数', 'error');
                    return;
                }
                if (mapType === 'float' && map.rows.some(function (row) { return !isFinite(Number(String(row.result).trim())); })) {
                    toast('小数映射结果只能填数字', 'error');
                    return;
                }
                field.dataType = mapType;
                field.rule = { type: 'map', sourceId: map.sourceId, resultType: mapType, rows: map.rows };
            } else {
                var apiRule = readApiRule();
                if (!apiRule.apiId || !apiRule.resParam) {
                    toast('请选择接口和返回参数', 'error');
                    return;
                }
                if (!apiRule.params.length) {
                    toast('这个接口还没有请求参数', 'error');
                    return;
                }
                if (apiRule.params.some(function (item) { return item.required && !item.fieldId; })) {
                    toast('请为必填请求参数选择原生字段', 'error');
                    return;
                }
                var configured = apiRule.params.filter(function (item) { return item.fieldId; });
                var seen = {};
                if (configured.some(function (item) {
                    if (seen[item.fieldId]) return true;
                    seen[item.fieldId] = true;
                    return false;
                })) {
                    toast('同一个原生字段不能对应两个请求参数', 'error');
                    return;
                }
                field.dataType = 'string';
                field.rule = {
                    type: 'api',
                    apiId: apiRule.apiId,
                    resParam: apiRule.resParam,
                    params: configured.map(function (item) {
                        return { id: item.id, fieldId: item.fieldId };
                    })
                };
            }
        }
        S.saveField(field);
        toast('已保存字段');
        window.location.href = 'basic_settings_archive_field.html';
    }

    function bootMetricForm() {
        var id = qs('id');
        var current = id ? S.metricOf(id) : null;
        if (id && !current) { toast('指标不存在', 'error'); return; }
        document.getElementById('asLabel').value = current ? current.label : '';
        document.getElementById('asCode').value = current ? current.code.replace(/^metric_/, '') : '';
        document.getElementById('asDesc').value = current ? (current.desc || '') : '';
        document.getElementById('asDueDays').value = current && current.rule && current.rule.days ? current.rule.days : 30;
        fillMetricSources(current);
        document.getElementById('asMetricRule').addEventListener('change', function () {
            var picked = this.value;
            fillMetricSources({ rule: { type: picked, fieldId: document.getElementById('asMetricSource').value } });
        });
        document.getElementById('asSave').addEventListener('click', saveMetricForm);
        syncMetricRule();
    }

    function fillMetricSources(current) {
        var rule = document.getElementById('asMetricRule');
        var source = document.getElementById('asMetricSource');
        var type = current && current.rule && (current.rule.type === 'empty' || current.rule.type === 'due') ? current.rule.type : rule.value;
        if (type !== 'due' && type !== 'empty') type = 'due';
        rule.value = type;
        var dates = S.read().fields.filter(function (field) { return field.dataType === 'date' || field.dataType === 'datetime'; });
        var pool = type === 'due' ? dates : S.read().fields;
        source.innerHTML = fieldOptions(pool, current && current.rule && current.rule.fieldId, '选择字段');
        syncMetricRule();
    }

    function syncMetricRule() {
        document.getElementById('asDueWrap').hidden = document.getElementById('asMetricRule').value !== 'due';
    }

    function saveMetricForm() {
        var label = document.getElementById('asLabel').value.trim();
        var suffix = document.getElementById('asCode').value.trim();
        var code = 'metric_' + suffix;
        if (!/^[\u4e00-\u9fffA-Za-z0-9]{1,20}$/.test(label)) {
            toast('指标显示名只支持中文、英文、数字，最多 20 个字符', 'error');
            return;
        }
        if (!/^[A-Za-z][A-Za-z0-9_]{0,12}$/.test(suffix) || code.length > 20) {
            toast('指标名只支持英文、数字、下划线，含前缀最多 20 个字符', 'error');
            return;
        }
        var dup = S.read().metrics.some(function (metric) {
            return metric.code === code && metric.id !== qs('id');
        });
        if (dup) {
            toast('指标名已存在，不能重复', 'error');
            return;
        }
        var type = document.getElementById('asMetricRule').value;
        if (type !== 'due' && type !== 'empty') {
            toast('请选择计算规则', 'error');
            return;
        }
        var left = document.getElementById('asMetricSource').value;
        if (!left) {
            toast('请选择来源字段', 'error');
            return;
        }
        var rule = { type: type, fieldId: left };
        if (type === 'due') rule.days = Math.max(1, Number(document.getElementById('asDueDays').value) || 30);
        S.saveMetric({
            id: qs('id') || ('m_' + Date.now()),
            label: label,
            code: code,
            via: 'field',
            dataType: 'string',
            desc: document.getElementById('asDesc').value.trim(),
            rule: rule
        });
        toast('已保存指标');
        window.location.href = 'basic_settings_archive_metric.html';
    }

    function bootTemplateForm() {
        var scene = S.sceneOf(qs('id'));
        var tpl = S.templateOf(qs('id'));
        if (!scene || !tpl) { toast('建档入口不存在', 'error'); return; }
        document.getElementById('asSceneName').textContent = scene.group + ' / ' + scene.name;
        document.getElementById('asSceneEntry').textContent = scene.entry;
        var stepTitles = (tpl.steps && tpl.steps.length ? tpl.steps : (scene.steps || []).map(function (title) { return { title: title }; }));
        var section = document.getElementById('asSection');
        section.innerHTML = (scene.sections || []).map(function (name) {
            return '<option value="' + esc(name) + '">' + esc(name) + '</option>';
        }).join('');
        var pickStep = document.getElementById('asPickStep');
        pickStep.innerHTML = stepTitles.map(function (step, index) {
            return '<option value="' + index + '">步骤 ' + (index + 1) + ' ' + esc(step.title) + '</option>';
        }).join('');
        var picker = document.getElementById('asPickField');
        var list = document.getElementById('asPlaceList');
        list.innerHTML = stepTitles.map(function (step, index) {
            return stepCard(index, step.title);
        }).join('');
        (tpl.placements || []).forEach(function (row) {
            var field = S.fieldOf(row.fieldId);
            if (!field) return;
            var host = list.querySelector('[data-step-rows="' + (row.step || 0) + '"]') || list.querySelector('[data-step-rows]');
            if (host) host.insertAdjacentHTML('beforeend', placeRow(field, row.section, row.required, row.step || 0));
        });
        (tpl.notices || []).forEach(function (notice) {
            var tip = S.tipOf(notice.tipId);
            if (!tip) return;
            var host = list.querySelector('[data-step-notices="' + (notice.step || 0) + '"]') || list.querySelector('[data-step-notices]');
            if (host) host.insertAdjacentHTML('beforeend', noticeRow(tip, notice.hidden));
        });
        var surfaceNote = document.getElementById('asSurfaceNote');
        if (surfaceNote) {
            var names = S.surfacesOf(scene.id);
            surfaceNote.textContent = names.length
                ? ('本入口的字段和提示语同时用于' + names.join('、') + '。审核里已经生成的申请单保留原填写值，详情和编辑按当前配置显示。')
                : '';
        }
        function refill() {
            var used = {};
            document.querySelectorAll('[data-place-id]').forEach(function (row) { used[row.getAttribute('data-place-id')] = true; });
            var fields = S.read().fields.filter(function (field) {
                return !used[field.id] && (field.scopes || []).indexOf(scene.group) >= 0;
            });
            picker.innerHTML = fieldOptions(fields, '', '选择字段');
        }
        var listName = document.getElementById('asListPageName');
        if (listName) listName.textContent = S.listPageLabel(scene.id);
        var filterBox = document.getElementById('asFilterList');
        var filterPick = document.getElementById('asPickFilter');
        function filterRow(row) {
            var kind = row.kind === 'field' ? '字段' : '系统';
            return '<div class="pts-rule-field as-place" data-filter-id="' + esc(row.id) + '" data-filter-kind="' + esc(row.kind || 'sys') + '">' +
                '<div class="pts-rule-field__label">' + esc(S.filterLabel(scene.id, row)) + '</div>' +
                '<div class="pts-rule-field__control as-place-line">' +
                '<span class="as-place-tag">' + kind + '</span>' +
                '<button type="button" class="erp-btn" data-filter-up>上移</button>' +
                '<button type="button" class="erp-btn" data-filter-down>下移</button>' +
                '<button type="button" class="erp-btn" data-filter-remove>移出筛选</button></div></div>';
        }
        function refillFilters() {
            if (!filterPick) return;
            var used = {};
            (filterBox ? filterBox.querySelectorAll('[data-filter-id]') : []).forEach(function (row) {
                used[row.getAttribute('data-filter-id')] = true;
            });
            var opts = [];
            S.sysFiltersOf(scene.id).forEach(function (item) {
                if (used[item.id]) return;
                opts.push('<option value="sys:' + esc(item.id) + '">系统 · ' + esc(S.filterLabel(scene.id, item)) + '</option>');
            });
            (tpl.placements || []).concat(Array.prototype.map.call(list.querySelectorAll('[data-place-id]'), function (row) {
                return { fieldId: row.getAttribute('data-place-id') };
            })).forEach(function (row) {
                var field = S.fieldOf(row.fieldId);
                if (!field || used[field.id] || field.formType === 'widget' || field.formType === 'file' || field.formType === 'sms' || field.formType === 'upload') return;
                used[field.id] = true;
                opts.push('<option value="field:' + esc(field.id) + '">字段 · ' + esc(field.label) + '</option>');
            });
            filterPick.innerHTML = opts.join('') || '<option value="">没有可挂的筛选项</option>';
        }
        if (filterBox) {
            filterBox.innerHTML = (S.filtersOf(scene.id) || []).map(filterRow).join('');
            refillFilters();
        }
        var metricBox = document.getElementById('asMetricPicks');
        metricBox.innerHTML = S.read().metrics.map(function (metric) {
            var on = (tpl.metrics || []).indexOf(metric.id) >= 0 ? ' checked' : '';
            return '<label class="pts-rule-check-label"><input type="checkbox" value="' + esc(metric.id) + '"' + on + '> ' + esc(metric.label) + '</label>';
        }).join('') || '<span style="color:#999;">还没有指标</span>';
        refill();
        document.getElementById('asAddPlace').addEventListener('click', function () {
            var field = S.fieldOf(picker.value);
            if (!field) { toast('请选择要挂上的字段', 'error'); return; }
            var host = list.querySelector('[data-step-rows="' + pickStep.value + '"]');
            if (!host) return;
            host.insertAdjacentHTML('beforeend', placeRow(field, section.value, field.origin === 'system' ? null : false, pickStep.value));
            refill();
            refillFilters();
            renderPreview();
        });
        var tipPicker = document.getElementById('asPickTip');
        function refillTips() {
            if (!tipPicker) return;
            var used = {};
            list.querySelectorAll('[data-notice-id]').forEach(function (row) { used[row.getAttribute('data-notice-id')] = true; });
            var tips = (S.read().tips || []).filter(function (tip) { return !used[tip.id]; });
            tipPicker.innerHTML = tips.map(function (tip) {
                var text = tip.text.length > 28 ? tip.text.slice(0, 28) + '…' : tip.text;
                return '<option value="' + esc(tip.id) + '">' + esc(text) + '</option>';
            }).join('') || '<option value="">没有可挂的提示语</option>';
        }
        refillTips();
        document.getElementById('asAddFilter') && document.getElementById('asAddFilter').addEventListener('click', function () {
            var raw = filterPick && filterPick.value;
            if (!raw) { toast('请选择筛选项', 'error'); return; }
            var kind = raw.indexOf('field:') === 0 ? 'field' : 'sys';
            var id = raw.replace(/^(sys|field):/, '');
            if (!id) { toast('请选择筛选项', 'error'); return; }
            if (filterBox.querySelector('[data-filter-id="' + id + '"]')) { toast('已经挂上了', 'error'); return; }
            filterBox.insertAdjacentHTML('beforeend', filterRow({ id: id, kind: kind }));
            refillFilters();
            renderPreview();
        });
        document.getElementById('asAddNotice').addEventListener('click', function () {
            var tip = S.tipOf(tipPicker.value);
            if (!tip) { toast('请先到提示语里新建', 'error'); return; }
            var host = list.querySelector('[data-step-notices="' + pickStep.value + '"]');
            if (!host) return;
            host.insertAdjacentHTML('beforeend', noticeRow(tip, false));
            refillTips();
            renderPreview();
        });
        document.getElementById('asAddStep').addEventListener('click', function () {
            var count = list.querySelectorAll('[data-step-card]').length;
            if (count >= 12) { toast('最多 12 步', 'error'); return; }
            list.insertAdjacentHTML('beforeend', stepCard(count, '新步骤'));
            reindexSteps();
        });
        list.addEventListener('click', function (event) {
            if (event.target.getAttribute('data-step-remove') != null) {
                var cards = list.querySelectorAll('[data-step-card]');
                if (cards.length <= 1) { toast('至少保留一步', 'error'); return; }
                var card = event.target.closest('[data-step-card]');
                var index = Array.prototype.indexOf.call(cards, card);
                var neighbor = cards[index === 0 ? 1 : index - 1];
                var host = neighbor.querySelector('[data-step-rows]');
                var noticeHost = neighbor.querySelector('[data-step-notices]');
                var moved = card.querySelectorAll('[data-place-id]').length;
                card.querySelectorAll('[data-place-id]').forEach(function (row) {
                    host.appendChild(row);
                });
                card.querySelectorAll('[data-notice-id]').forEach(function (row) {
                    if (noticeHost) noticeHost.appendChild(row);
                });
                card.remove();
                reindexSteps();
                if (moved) toast('这一步里的字段已挪到相邻步骤');
                return;
            }
            var notice = event.target.closest('[data-notice-id]');
            if (notice && event.target.getAttribute('data-notice-toggle') != null) {
                var hidden = notice.getAttribute('data-notice-hidden') === '1';
                notice.setAttribute('data-notice-hidden', hidden ? '0' : '1');
                event.target.textContent = hidden ? '隐藏' : '显示';
                renderPreview();
                return;
            }
            if (notice && event.target.getAttribute('data-notice-remove') != null) {
                notice.remove();
                refillTips();
                renderPreview();
                return;
            }
            var row = event.target.closest('[data-place-id]');
            if (!row) return;
            if (event.target.getAttribute('data-place-remove') != null) {
                row.remove();
                refill();
                refillFilters();
                renderPreview();
                return;
            }
            var box = row.parentNode;
            if (event.target.getAttribute('data-place-up') != null && row.previousElementSibling) {
                box.insertBefore(row, row.previousElementSibling);
                renderPreview();
            }
            if (event.target.getAttribute('data-place-down') != null && row.nextElementSibling) {
                box.insertBefore(row.nextElementSibling, row);
                renderPreview();
            }
        });
        list.addEventListener('change', function (event) {
            var stepSel = event.target.closest && event.target.closest('[data-place-step]');
            if (stepSel) {
                var moving = stepSel.closest('[data-place-id]');
                var host = list.querySelector('[data-step-rows="' + stepSel.value + '"]');
                if (moving && host && moving.parentNode !== host) host.appendChild(moving);
            }
            renderPreview();
        });
        list.addEventListener('input', function (event) {
            if (event.target && event.target.hasAttribute('data-step-title')) refreshStepNames();
            renderPreview();
        });
        if (filterBox) {
            filterBox.addEventListener('click', function (event) {
                var row = event.target.closest('[data-filter-id]');
                if (!row) return;
                if (event.target.getAttribute('data-filter-remove') != null) {
                    row.remove();
                    refillFilters();
                    renderPreview();
                    return;
                }
                if (event.target.getAttribute('data-filter-up') != null && row.previousElementSibling) {
                    filterBox.insertBefore(row, row.previousElementSibling);
                    renderPreview();
                }
                if (event.target.getAttribute('data-filter-down') != null && row.nextElementSibling) {
                    filterBox.insertBefore(row.nextElementSibling, row);
                    renderPreview();
                }
            });
        }
        renderPreview();
        document.getElementById('asSave').addEventListener('click', function () {
            var steps = Array.prototype.map.call(list.querySelectorAll('[data-step-title]'), function (input) {
                return { title: input.value.trim() || '未命名步骤' };
            });
            var placements = [];
            list.querySelectorAll('[data-step-card]').forEach(function (card) {
                var stepIndex = Number(card.getAttribute('data-step-card'));
                card.querySelectorAll('[data-place-id]').forEach(function (row) {
                    var mode = row.querySelector('[data-place-required]').value;
                    placements.push({
                        fieldId: row.getAttribute('data-place-id'),
                        step: stepIndex,
                        section: row.querySelector('[data-place-section]').value,
                        required: mode === 'on' ? true : mode === 'off' ? false : null
                    });
                });
            });
            var notices = [];
            list.querySelectorAll('[data-step-card]').forEach(function (card) {
                var stepIndex = Number(card.getAttribute('data-step-card'));
                card.querySelectorAll('[data-notice-id]').forEach(function (row) {
                    notices.push({
                        tipId: row.getAttribute('data-notice-id'),
                        step: stepIndex,
                        hidden: row.getAttribute('data-notice-hidden') === '1'
                    });
                });
            });
            var metrics = Array.prototype.map.call(metricBox.querySelectorAll('input:checked'), function (node) {
                return node.value;
            });
            var filters = [];
            (filterBox ? filterBox.querySelectorAll('[data-filter-id]') : []).forEach(function (row) {
                filters.push({
                    id: row.getAttribute('data-filter-id'),
                    kind: row.getAttribute('data-filter-kind') === 'field' ? 'field' : 'sys'
                });
            });
            var gaps = sourceGaps(placements);
            if (gaps.length) {
                toast(gaps[0] + (gaps.length > 1 ? '；等 ' + gaps.length + ' 处来源没有挂在这个入口' : '，请先挂上来源字段'), 'error');
                return;
            }
            S.saveTemplate({ id: scene.id, steps: steps, placements: placements, notices: notices, metrics: metrics, filters: filters });
            toast('已保存建档模板');
            window.location.href = 'basic_settings_archive_template.html';
        });
    }

    function stepCard(index, title) {
        return '<section class="as-step" data-step-card="' + index + '">' +
            '<div class="pts-rule-field"><div class="pts-rule-field__label" data-step-name>步骤 ' + (index + 1) + '</div>' +
            '<div class="pts-rule-field__control as-place-line as-step-line">' +
            '<input class="erp-input" data-step-title value="' + esc(title || '') + '">' +
            '<button type="button" class="erp-btn" data-step-remove>删除步骤</button></div></div>' +
            '<div data-step-notices="' + index + '"></div>' +
            '<div data-step-rows="' + index + '"></div></section>';
    }

    function reindexSteps() {
        var list = document.getElementById('asPlaceList');
        if (!list) return;
        list.querySelectorAll('[data-step-card]').forEach(function (card, index) {
            card.setAttribute('data-step-card', String(index));
            var rows = card.querySelector('[data-step-rows]');
            if (rows) rows.setAttribute('data-step-rows', String(index));
            var name = card.querySelector('[data-step-name]');
            if (name) name.textContent = '步骤 ' + (index + 1);
        });
        refreshStepNames();
        renderPreview();
    }

    function stepOptions(selected) {
        var html = '';
        document.querySelectorAll('[data-step-card]').forEach(function (card) {
            var index = card.getAttribute('data-step-card');
            var title = (card.querySelector('[data-step-title]') || {}).value || '';
            html += '<option value="' + index + '"' + (String(index) === String(selected) ? ' selected' : '') + '>步骤 ' + (Number(index) + 1) + ' ' + esc(title) + '</option>';
        });
        return html;
    }

    function refreshStepNames() {
        var count = document.querySelectorAll('[data-step-card]').length;
        document.querySelectorAll('[data-place-step]').forEach(function (sel) {
            var card = sel.closest('[data-step-card]');
            var current = card ? card.getAttribute('data-step-card') : sel.value;
            sel.innerHTML = stepOptions(current);
        });
        var pick = document.getElementById('asPickStep');
        if (!pick) return;
        var currentPick = pick.value;
        if (Number(currentPick) >= count) currentPick = String(Math.max(0, count - 1));
        pick.innerHTML = stepOptions(currentPick);
    }

    function sourceGaps(placements) {
        var ids = {};
        placements.forEach(function (row) { ids[row.fieldId] = true; });
        var gaps = [];
        placements.forEach(function (row) {
            var field = S.fieldOf(row.fieldId);
            if (!field || !field.rule) return;
            var need = [];
            if (field.rule.type === 'math') {
                (field.rule.math || []).forEach(function (step) { if (step.fieldId) need.push(step.fieldId); });
            } else if (field.rule.type === 'map' && field.rule.sourceId) need.push(field.rule.sourceId);
            else if (field.rule.type === 'api') {
                S.apiBindings(field.rule).forEach(function (item) { need.push(item.fieldId); });
            }
            need.forEach(function (id) {
                if (ids[id]) return;
                var src = S.fieldOf(id);
                gaps.push('「' + field.label + '」缺少来源「' + (src ? src.label : id) + '」');
            });
        });
        return gaps;
    }

    function placeRow(field, section, required, stepIndex) {
        var scene = S.sceneOf(qs('id'));
        var options = (scene ? scene.sections : []).map(function (name) {
            return '<option value="' + esc(name) + '"' + (name === section ? ' selected' : '') + '>' + esc(name) + '</option>';
        }).join('');
        var mode = required === true ? 'on' : required === false ? 'off' : 'keep';
        var requiredSelect = field.kind === 'derived'
            ? '<select class="erp-select" data-place-required disabled><option value="off">自动生成</option></select>'
            : '<select class="erp-select" data-place-required>' +
                '<option value="keep"' + (mode === 'keep' ? ' selected' : '') + '>沿用原页面</option>' +
                '<option value="on"' + (mode === 'on' ? ' selected' : '') + '>必填</option>' +
                '<option value="off"' + (mode === 'off' ? ' selected' : '') + '>选填</option></select>';
        var tag = field.origin === 'system' ? '系统' : (field.kind === 'derived' ? '衍生' : '自定义');
        return '<div class="pts-rule-field as-place" data-place-id="' + esc(field.id) + '">' +
            '<div class="pts-rule-field__label">' + esc(field.label) + '</div>' +
            '<div class="pts-rule-field__control as-place-line">' +
            '<span class="as-place-tag">' + esc(tag) + '</span>' +
            '<select class="erp-select" data-place-step>' + stepOptions(stepIndex) + '</select>' +
            '<select class="erp-select" data-place-section>' + options + '</select>' +
            requiredSelect +
            '<button type="button" class="erp-btn" data-place-up>上移</button>' +
            '<button type="button" class="erp-btn" data-place-down>下移</button>' +
            '<button type="button" class="erp-btn" data-place-remove>移出流程</button></div></div>';
    }

    function renderPreview() {
        var box = document.getElementById('asPreview');
        if (!box) return;
        var scene = S.sceneOf(qs('id'));
        var html = '';
        document.querySelectorAll('[data-step-card]').forEach(function (card, index) {
            var title = card.querySelector('[data-step-title]').value || scene.steps[index];
            html += '<div class="as-preview-sec">步骤 ' + (index + 1) + ' ' + esc(title) + '</div>';
            card.querySelectorAll('[data-notice-id]').forEach(function (notice) {
                var text = (notice.querySelector('.as-notice-text') || {}).textContent || '';
                var hidden = notice.getAttribute('data-notice-hidden') === '1';
                html += '<div class="as-preview-row"><span>' + esc(text) + '</span><em>' + (hidden ? '已隐藏' : '提示语') + '</em></div>';
            });
            var rows = card.querySelectorAll('[data-place-id]');
            if (!rows.length) {
                html += '<div class="as-preview-row"><span>这一步没有字段</span><em></em></div>';
                return;
            }
            var last = '';
            Array.prototype.forEach.call(rows, function (row) {
                var field = S.fieldOf(row.getAttribute('data-place-id'));
                if (!field) return;
                var sectionName = row.querySelector('[data-place-section]').value;
                if (sectionName !== last) {
                    last = sectionName;
                    html += '<div class="as-preview-row"><span>' + esc(sectionName) + '</span><em>分组</em></div>';
                }
                var mode = row.querySelector('[data-place-required]').value;
                var mark = mode === 'on' ? '<i>*</i>' : '';
                var how = mode === 'on' ? '必填' : mode === 'off' ? '选填' : (field.origin === 'system' ? '沿用原页面' : '选填');
                html += '<div class="as-preview-row"><span>' + mark + esc(field.label) + '</span><em>' + how + '</em></div>';
            });
        });
        var filterHost = document.getElementById('asFilterList');
        if (filterHost) {
            html += '<div class="as-preview-sec">' + esc(S.listPageLabel(scene.id)) + '</div>';
            var filterRows = filterHost.querySelectorAll('[data-filter-id]');
            if (!filterRows.length) html += '<div class="as-preview-row"><span>列表上不展示筛选项</span><em></em></div>';
            Array.prototype.forEach.call(filterRows, function (row) {
                html += '<div class="as-preview-row"><span>' + esc(row.querySelector('.pts-rule-field__label').textContent) + '</span><em>' + (row.getAttribute('data-filter-kind') === 'field' ? '字段筛选' : '系统筛选') + '</em></div>';
            });
        }
        box.innerHTML = html || '<p class="as-muted">还没有步骤。</p>';
    }

    function noticeRow(tip, hidden) {
        return '<div class="pts-rule-field as-notice" data-notice-id="' + esc(tip.id) + '" data-notice-hidden="' + (hidden ? '1' : '0') + '">' +
            '<div class="pts-rule-field__label">提示语</div>' +
            '<div class="pts-rule-field__control as-place-line">' +
            '<span class="as-notice-text">' + esc(tip.text) + '</span>' +
            '<button type="button" class="erp-btn" data-notice-toggle>' + (hidden ? '显示' : '隐藏') + '</button>' +
            '<button type="button" class="erp-btn" data-notice-remove>从本页移除</button>' +
            '<a class="erp-btn" href="basic_settings_archive_tip_form.html?id=' + encodeURIComponent(tip.id) + '">改文案</a>' +
            '</div></div>';
    }

    function tipLink(id) {
        return 'basic_settings_archive_tip_form.html' + (id ? '?id=' + encodeURIComponent(id) : '');
    }

    function mountTipList() {
        var Vue = window.OctopusPrototype.Vue;
        mountList('#asTipApp', function () {
            var table = Vue.ref(null);
            var columns = [
                { dataIndex: 'keyword', title: '提示语', hideInTable: true, search: { control: 'input', placeholder: '提示语内容' } },
                { dataIndex: 'text', title: '提示语', minWidth: 280, align: 'left', showOverflowTooltip: true },
                { dataIndex: 'pages', title: '出现页面', minWidth: 220, showOverflowTooltip: true },
                { dataIndex: 'createdAt', title: '创建时间', minWidth: 150 }
            ];
            function requestRows(params) {
                var keyword = String(params.keyword || '').trim();
                var rows = (S.read().tips || []).filter(function (tip) {
                    return !keyword || tip.text.indexOf(keyword) >= 0;
                }).map(function (tip) {
                    var uses = S.tipUsages(tip.id);
                    var pages = uses.map(function (use) {
                        var scene = S.sceneOf(use.sceneId);
                        var tpl = S.templateOf(use.sceneId);
                        var step = tpl && tpl.steps && tpl.steps[use.step] ? tpl.steps[use.step].title : '';
                        return (scene ? scene.name : use.sceneId) + (step ? ' / ' + step : '') + (use.hidden ? '（隐藏）' : '');
                    });
                    return {
                        id: tip.id,
                        text: tip.text,
                        pages: pages.join('、') || '未挂到页面',
                        createdAt: tip.createdAt || '—'
                    };
                });
                return Promise.resolve(paginate(rows, params));
            }
            return {
                table: table,
                columns: columns,
                requestRows: requestRows,
                openCreate: function () { window.location.href = tipLink(); },
                openEdit: function (row) { window.location.href = tipLink(row.id); },
                removeRow: function (row) {
                    if (!confirmDelete('是否确认删除提示语', '删除后，所有挂了这句提示的页面都不再显示。')) return;
                    S.removeTip(row.id);
                    toast('已删除提示语');
                    reloadTable(table);
                }
            };
        });
    }

    function bootTipForm() {
        var id = qs('id');
        var current = id ? S.tipOf(id) : null;
        if (id && !current) { toast('提示语不存在', 'error'); return; }
        var text = document.getElementById('asTipText');
        var strong = document.getElementById('asTipStrong');
        var uses = document.getElementById('asTipUses');
        text.value = current ? current.text : '';
        strong.value = current ? (current.strong || '') : '';
        var saved = {};
        if (current) S.tipUsages(current.id).forEach(function (use) { saved[use.sceneId] = use; });
        uses.innerHTML = S.scenes.map(function (scene) {
            var use = saved[scene.id];
            var tpl = S.templateOf(scene.id);
            var titles = tpl && tpl.steps && tpl.steps.length ? tpl.steps.map(function (step) { return step.title; }) : (scene.steps || ['信息']);
            var steps = titles.map(function (title, index) {
                var on = use && (use.step || 0) === index ? ' selected' : '';
                return '<option value="' + index + '"' + on + '>' + esc(title) + '</option>';
            }).join('');
            return '<div class="pts-rule-field" data-tip-scene="' + esc(scene.id) + '">' +
                '<div class="pts-rule-field__label">' + esc(scene.name) + '</div>' +
                '<div class="pts-rule-field__control as-place-line">' +
                '<label class="pts-rule-check-label"><input type="checkbox" data-tip-on' + (use ? ' checked' : '') + '> 挂到此页</label>' +
                '<select class="erp-select" data-tip-step>' + steps + '</select>' +
                '<label class="pts-rule-check-label"><input type="checkbox" data-tip-hide' + (use && use.hidden ? ' checked' : '') + '> 隐藏</label>' +
                '</div></div>';
        }).join('');
        document.getElementById('asSave').addEventListener('click', function () {
            var body = text.value.trim();
            if (!body) { toast('请填写提示语', 'error'); return; }
            var mark = strong.value.trim();
            if (mark && body.indexOf(mark) < 0) { toast('强调词需要出现在提示语里', 'error'); return; }
            var usages = [];
            uses.querySelectorAll('[data-tip-scene]').forEach(function (row) {
                if (!row.querySelector('[data-tip-on]').checked) return;
                usages.push({
                    sceneId: row.getAttribute('data-tip-scene'),
                    step: row.querySelector('[data-tip-step]').value,
                    hidden: row.querySelector('[data-tip-hide]').checked
                });
            });
            S.saveTip({
                id: current ? current.id : ('tip_' + Date.now()),
                text: body,
                strong: mark,
                createdAt: current ? current.createdAt : ''
            }, usages);
            toast('已保存提示语');
            window.location.href = 'basic_settings_archive_tip.html';
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        var page = document.body.getAttribute('data-as-page');
        if (page === 'metric' || page === 'metric-form') {
            window.location.replace('basic_settings_archive_field.html');
            return;
        }
        if (page === 'field') mountFieldList();
        if (page === 'template') mountTemplateList();
        if (page === 'field-form') bootFieldForm();
        if (page === 'template-form') return;
        if (page === 'tip' || page === 'tip-form') {
            window.location.replace('basic_settings_archive_template.html');
            return;
        }
    });
})();
