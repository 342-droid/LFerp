/* 建档模板可视化编排：分组标题可改，字段和筛选在画布上拖拽 */
(function () {
    var S = window.LfArchiveSchema;
    if (!S || document.body.getAttribute('data-as-page') !== 'template-form') return;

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

    var entry = S.entryOf(qs('entry') || qs('id'));
    var sceneId = qs('id') || (entry && entry.roles[0] && entry.roles[0].id) || '';
    var scene = S.sceneOf(sceneId);
    var stored = S.templateOf(sceneId);
    /* 有草稿时先看线上方案，再从「查看草稿」切过去。 */
    var openOnLive = !!(stored && stored.draft);
    var saved = openOnLive ? S.templateLive(sceneId) : S.templateForEdit(sceneId);
    if (!scene || !saved) {
        toast('建档入口不存在', 'error');
        return;
    }

    var uid = 0;
    function nextId(prefix) {
        uid += 1;
        return prefix + uid;
    }

    function buildState() {
        var steps = (saved.steps && saved.steps.length ? saved.steps : [{ title: '信息' }]).map(function (step) {
            return { title: step.title || '未命名步骤' };
        });
        var groups = [];
        var seen = {};
        if (Array.isArray(saved.groups) && saved.groups.length) {
            saved.groups.forEach(function (row) {
                var name = String(row.name || '').trim() || '未分组';
                var step = row.step || 0;
                var key = step + '\t' + name;
                if (seen[key]) return;
                seen[key] = true;
                groups.push({
                    id: nextId('g'),
                    step: step,
                    name: name,
                    link: row.link || '',
                    own: row.link ? false : row.own !== false
                });
            });
        }
        (saved.placements || []).forEach(function (row) {
            var name = String(row.section || '').trim() || '未分组';
            var step = row.step || 0;
            var key = step + '\t' + name;
            if (seen[key]) return;
            seen[key] = true;
            groups.push({ id: nextId('g'), step: step, name: name, link: '', own: true });
        });
        if (!groups.length) {
            (scene.sections || ['基础信息']).forEach(function (name) {
                groups.push({ id: nextId('g'), step: 0, name: name, link: '', own: true });
            });
        }
        function groupId(step, name) {
            var i;
            for (i = 0; i < groups.length; i++) {
                if (groups[i].step === step && groups[i].name === name) return groups[i].id;
            }
            var g = { id: nextId('g'), step: step, name: name || '未分组', link: '', own: true };
            groups.push(g);
            return g.id;
        }
        var placements = (saved.placements || []).map(function (row) {
            return {
                fieldId: row.fieldId,
                groupId: groupId(row.step || 0, String(row.section || '').trim() || '未分组'),
                required: row.required
            };
        }).filter(function (row) {
            var host = null;
            groups.forEach(function (g) { if (g.id === row.groupId) host = g; });
            return host && !host.link && S.fieldOf(row.fieldId);
        });
        return {
            steps: steps,
            groups: groups,
            placements: placements,
            notices: (saved.notices || []).map(function (row, index) {
                return {
                    id: row.id || row.tipId || ('n' + (index + 1)),
                    step: row.step || 0,
                    text: String(row.text || ''),
                    strong: String(row.strong || ''),
                    hidden: !!row.hidden
                };
            }),
            filters: (saved.filters || S.defaultFilters(scene.id)).map(function (row) {
                return { id: row.id, kind: row.kind === 'field' ? 'field' : 'sys' };
            }),
            columns: (saved.columns || S.defaultColumns(scene.id)).map(function (row) {
                return { id: row.id, kind: row.kind === 'field' ? 'field' : 'sys' };
            }),
            metrics: (saved.metrics || []).slice()
        };
    }

    var state = buildState();
    var ui = { tab: 'form', step: 0, selected: null };

    function groupOf(id) {
        var i;
        for (i = 0; i < state.groups.length; i++) if (state.groups[i].id === id) return state.groups[i];
        return null;
    }
    function groupsOfStep(step) {
        return state.groups.filter(function (g) { return g.step === step; });
    }
    function fieldsOfGroup(groupId) {
        return state.placements.filter(function (row) { return row.groupId === groupId; });
    }
    function usedFieldIds() {
        var used = {};
        state.placements.forEach(function (row) { used[row.fieldId] = true; });
        state.groups.forEach(function (g) {
            if (!g.link) return;
            S.groupFields(g.link, g.name).forEach(function (item) {
                if (item.field) used[item.field.id] = true;
            });
        });
        return used;
    }
    function unusedFields() {
        var used = usedFieldIds();
        return S.read().fields.filter(function (field) {
            return !used[field.id] && (field.scopes || []).indexOf(scene.group) >= 0;
        });
    }
    function noticeOf(id) {
        var i;
        for (i = 0; i < state.notices.length; i++) if (state.notices[i].id === id) return state.notices[i];
        return null;
    }
    function unusedColumns() {
        var used = {};
        state.columns.forEach(function (row) { used[row.id] = true; });
        var opts = [];
        S.sysColumnsOf(scene.id).forEach(function (item) {
            if (used[item.id]) return;
            opts.push({ id: item.id, kind: 'sys', label: item.label });
        });
        state.placements.forEach(function (row) {
            var field = S.fieldOf(row.fieldId);
            if (!field || used[field.id] || field.formType === 'widget' || field.formType === 'file' || field.formType === 'sms' || field.formType === 'upload') return;
            used[field.id] = true;
            opts.push({ id: field.id, kind: 'field', label: field.label });
        });
        return opts;
    }
    function unusedFilters() {
        var used = {};
        state.filters.forEach(function (row) { used[row.id] = true; });
        var opts = [];
        S.sysFiltersOf(scene.id).forEach(function (item) {
            if (used[item.id]) return;
            opts.push({ id: item.id, kind: 'sys', label: S.filterLabel(scene.id, item) });
        });
        state.placements.forEach(function (row) {
            var field = S.fieldOf(row.fieldId);
            if (!field || used[field.id] || field.formType === 'widget' || field.formType === 'file' || field.formType === 'sms' || field.formType === 'upload') return;
            used[field.id] = true;
            opts.push({ id: field.id, kind: 'field', label: field.label });
        });
        return opts;
    }
    function currentGroup() {
        var list = groupsOfStep(ui.step);
        if (ui.selected && ui.selected.type === 'group') {
            var g = groupOf(ui.selected.id);
            if (g && g.step === ui.step && !g.link) return g;
        }
        var i;
        for (i = list.length - 1; i >= 0; i--) if (!list[i].link) return list[i];
        return null;
    }

    function select(type, id) {
        ui.selected = type ? { type: type, id: id } : null;
        paint();
    }

    function addGroup() {
        var n = groupsOfStep(ui.step).length + 1;
        var g = { id: nextId('g'), step: ui.step, name: '新分组' + n, link: '', own: true };
        state.groups.push(g);
        select('group', g.id);
    }
    function addStep() {
        if (state.steps.length >= 12) { toast('最多 12 步', 'error'); return; }
        state.steps.push({ title: '新步骤' });
        var g = { id: nextId('g'), step: state.steps.length - 1, name: '基础信息', link: '', own: true };
        state.groups.push(g);
        ui.step = state.steps.length - 1;
        select('group', g.id);
    }
    function removeStep(index) {
        if (state.steps.length <= 1) { toast('至少保留一步', 'error'); return; }
        var dropGroups = {};
        state.groups.forEach(function (g) {
            if (g.step === index) dropGroups[g.id] = true;
        });
        var dropped = 0;
        state.placements = state.placements.filter(function (row) {
            if (!dropGroups[row.groupId]) return true;
            dropped += 1;
            return false;
        });
        state.groups = state.groups.filter(function (g) { return g.step !== index; });
        state.notices = state.notices.filter(function (row) { return row.step !== index; });
        state.groups.forEach(function (g) {
            if (g.step > index) g.step -= 1;
        });
        state.notices.forEach(function (row) {
            if (row.step > index) row.step -= 1;
        });
        state.steps.splice(index, 1);
        if (ui.step >= state.steps.length) ui.step = state.steps.length - 1;
        ui.selected = null;
        paint();
        toast(dropped ? ('已删除该步骤，并从模板拿掉 ' + dropped + ' 个字段') : '已删除该步骤');
    }
    function removeGroup(id) {
        var g = groupOf(id);
        if (!g) return;
        var siblings = groupsOfStep(g.step);
        if (g.link) {
            state.groups = state.groups.filter(function (row) { return row.id !== id; });
            if (!groupsOfStep(g.step).length) {
                var fresh = { id: nextId('g'), step: g.step, name: '新分组1', link: '', own: true };
                state.groups.push(fresh);
                select('group', fresh.id);
            } else {
                select('group', groupsOfStep(g.step)[0].id);
            }
            toast('已取消关联');
            return;
        }
        if (siblings.length <= 1) { toast('每一步至少保留一个分组', 'error'); return; }
        var neighbor = siblings[0].id === id ? siblings[1] : siblings[0];
        state.placements.forEach(function (row) {
            if (row.groupId === id) row.groupId = neighbor.id;
        });
        state.groups = state.groups.filter(function (row) { return row.id !== id; });
        select('group', neighbor.id);
    }
    function linkKind(link) {
        var id = String(link || '');
        if (id.indexOf('subject.') === 0) return '主体';
        if (id.indexOf('archive.') === 0) return '档案';
        return '关联';
    }
    function addLinkedGroup(sourceId, name) {
        sourceId = String(sourceId || '').trim();
        name = String(name || '').trim();
        if (!sourceId || !name) return;
        if (state.groups.some(function (g) { return g.link === sourceId && g.name === name; })) {
            toast('这一组已经关联', 'error');
            return;
        }
        var g = { id: nextId('g'), step: ui.step, name: name, link: sourceId, own: false };
        state.groups.push(g);
        select('group', g.id);
    }
    function dependParentIds(field) {
        var ids = [];
        function add(id) {
            if (id && ids.indexOf(id) < 0) ids.push(id);
        }
        var depend = field && field.depend;
        if (depend) {
            add(depend.fieldId);
            (depend.all || []).forEach(function (clause) { add(clause && clause.fieldId); });
        }
        return ids;
    }
    function derivedSourceIds(field) {
        var rule = field && field.rule;
        if (!rule) return [];
        var ids = [];
        (rule.math || rule.terms || []).forEach(function (step) {
            if (step && (step.fieldId || step.id)) ids.push(step.fieldId || step.id);
        });
        if (rule.sourceId) ids.push(rule.sourceId);
        S.apiBindings(rule).forEach(function (item) { ids.push(item.fieldId); });
        return ids;
    }
    function inboundIds(field) {
        return dependParentIds(field).concat(derivedSourceIds(field));
    }
    function dependChildIds(fieldId) {
        return S.read().fields.filter(function (field) {
            return inboundIds(field).indexOf(fieldId) >= 0;
        }).map(function (field) { return field.id; });
    }
    function relatedFieldIds(startId) {
        var related = [];
        var seen = {};
        seen[startId] = true;
        function walkUp(id) {
            inboundIds(S.fieldOf(id)).forEach(function (pid) {
                if (!pid || seen[pid]) return;
                seen[pid] = true;
                walkUp(pid);
                related.push(pid);
            });
        }
        function walkDown(id) {
            dependChildIds(id).forEach(function (cid) {
                if (!cid || seen[cid]) return;
                seen[cid] = true;
                related.push(cid);
                walkDown(cid);
            });
        }
        walkUp(startId);
        walkDown(startId);
        return related;
    }
    function insertPlacement(fieldId, groupId, beforeId) {
        var field = S.fieldOf(fieldId);
        if (!field || usedFieldIds()[fieldId]) return false;
        if ((field.scopes || []).indexOf(scene.group) < 0) return false;
        var g = groupOf(groupId);
        if (!g || g.link) return false;
        var row = { fieldId: fieldId, groupId: g.id, required: field.origin === 'system' ? null : false };
        if (beforeId) {
            var i;
            for (i = 0; i < state.placements.length; i++) {
                if (state.placements[i].fieldId === beforeId) {
                    state.placements.splice(i, 0, row);
                    return true;
                }
            }
        }
        var last = -1;
        state.placements.forEach(function (item, index) {
            if (item.groupId === g.id) last = index;
        });
        if (last >= 0) state.placements.splice(last + 1, 0, row);
        else state.placements.push(row);
        return true;
    }
    function addField(fieldId, groupId, beforeId) {
        var field = S.fieldOf(fieldId);
        if (!field) return;
        if (usedFieldIds()[fieldId]) { toast('已经挂上了', 'error'); return; }
        var g = groupOf(groupId) || currentGroup();
        if (!g) { toast('请先新建分组', 'error'); return; }
        if (g.link) { toast('这一组来自商家档案，字段请到对应档案模板里改', 'error'); return; }
        if (!insertPlacement(fieldId, g.id, beforeId)) return;
        var ancestors = {};
        inboundIds(field).forEach(function mark(id) {
            if (!id || ancestors[id]) return;
            ancestors[id] = true;
            inboundIds(S.fieldOf(id)).forEach(mark);
        });
        var extras = [];
        relatedFieldIds(fieldId).forEach(function (id) {
            var placed = insertPlacement(id, g.id, ancestors[id] ? fieldId : '');
            if (!placed) return;
            var extra = S.fieldOf(id);
            extras.push(extra ? extra.label : id);
        });
        select('field', fieldId);
        if (extras.length) toast('已同时带上联动字段：' + extras.join('、'));
    }
    function moveField(fieldId, groupId, beforeId) {
        var target = groupOf(groupId);
        if (target && target.link) { toast('这一组来自商家档案，不能把字段拖进来', 'error'); return; }
        var row;
        state.placements = state.placements.filter(function (item) {
            if (item.fieldId === fieldId) { row = item; return false; }
            return true;
        });
        if (!row) return;
        var g = groupOf(groupId);
        if (g) row.groupId = g.id;
        if (beforeId && beforeId !== fieldId) {
            var i;
            for (i = 0; i < state.placements.length; i++) {
                if (state.placements[i].fieldId === beforeId) {
                    state.placements.splice(i, 0, row);
                    paint();
                    return;
                }
            }
        }
        state.placements.push(row);
        paint();
    }
    function addNotice() {
        var n = { id: nextId('n'), step: ui.step, text: '', strong: '', hidden: false };
        state.notices.push(n);
        select('tip', n.id);
    }
    function addColumn(id, kind) {
        if (state.columns.some(function (row) { return row.id === id; })) { toast('已经挂上了', 'error'); return; }
        state.columns.push({ id: id, kind: kind });
        select('column', id);
    }
    function moveColumn(id, beforeId) {
        var row;
        state.columns = state.columns.filter(function (item) {
            if (item.id === id) { row = item; return false; }
            return true;
        });
        if (!row) return;
        if (beforeId && beforeId !== id) {
            var i;
            for (i = 0; i < state.columns.length; i++) {
                if (state.columns[i].id === beforeId) {
                    state.columns.splice(i, 0, row);
                    paint();
                    return;
                }
            }
        }
        state.columns.push(row);
        paint();
    }
    function addFilter(id, kind) {
        if (state.filters.some(function (row) { return row.id === id; })) { toast('已经挂上了', 'error'); return; }
        state.filters.push({ id: id, kind: kind });
        select('filter', id);
    }
    function moveFilter(id, beforeId) {
        var row;
        state.filters = state.filters.filter(function (item) {
            if (item.id === id) { row = item; return false; }
            return true;
        });
        if (!row) return;
        if (beforeId && beforeId !== id) {
            var i;
            for (i = 0; i < state.filters.length; i++) {
                if (state.filters[i].id === beforeId) {
                    state.filters.splice(i, 0, row);
                    paint();
                    return;
                }
            }
        }
        state.filters.push(row);
        paint();
    }

    function sourceGaps() {
        var ids = {};
        var gaps = [];
        var mounted = usedFieldIds();
        Object.keys(mounted).forEach(function (id) { ids[id] = true; });
        state.placements.forEach(function (row) {
            var field = S.fieldOf(row.fieldId);
            if (!field || field.kind !== 'derived' || !field.rule) return;
            var need = [];
            if (field.rule.type === 'math') (field.rule.terms || []).forEach(function (term) { if (term.id) need.push(term.id); });
            else if (field.rule.type === 'map' && field.rule.sourceId) need.push(field.rule.sourceId);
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

    function fieldMark(field) {
        if (!field) return '';
        var depend = field.depend;
        var clauses = depend && Array.isArray(depend.all) && depend.all.length
            ? depend.all
            : (depend && depend.fieldId ? [{ fieldId: depend.fieldId, values: depend.values || [] }] : []);
        if (!clauses.length) return '';
        return clauses.map(function (clause) {
            var parent = S.fieldOf(clause.fieldId);
            var name = parent ? parent.label : (clause.fieldId || '');
            var vals = clause.values || [];
            return name + (vals.length ? '＝' + vals.join('/') : '＝已选');
        }).join('；');
    }

    function labelCounts() {
        var counts = {};
        S.read().fields.forEach(function (field) {
            if ((field.scopes || []).indexOf(scene.group) < 0) return;
            counts[field.label] = (counts[field.label] || 0) + 1;
        });
        return counts;
    }
    function paletteHtml(field, counts) {
        var mark = fieldMark(field);
        if (!mark && counts[field.label] > 1) mark = field.code;
        return '<button type="button" class="as-palette__item" draggable="true" data-drag="field:' + esc(field.id) + '" title="' + esc(field.label + (mark ? ' · ' + mark : '')) + '">' +
            '<span class="as-palette__name">' + esc(field.label) + '</span>' +
            (mark ? '<span class="as-palette__mark">' + esc(mark) + '</span>' : '') +
            '</button>';
    }
    function paintPalette() {
        var box = document.getElementById('asPalette');
        if (!box) return;
        var html = '';
        if (ui.tab === 'form') {
            var counts = labelCounts();
            html += '<button type="button" class="as-palette__item" draggable="true" data-drag="notice-new"><span class="as-palette__name">提示语</span></button>';
            unusedFields().forEach(function (field) {
                html += paletteHtml(field, counts);
            });
        } else {
            html += '<p class="as-palette__sec">列表字段</p>';
            unusedColumns().forEach(function (item) {
                html += '<button type="button" class="as-palette__item" draggable="true" data-drag="column:' + esc(item.kind) + ':' + esc(item.id) + '">' + esc(item.label) + '</button>';
            });
            html += '<p class="as-palette__sec">筛选项</p>';
            unusedFilters().forEach(function (item) {
                html += '<button type="button" class="as-palette__item" draggable="true" data-drag="filter:' + esc(item.kind) + ':' + esc(item.id) + '">' + esc(item.label) + '</button>';
            });
        }
        box.innerHTML = html || '<p class="as-muted">没有可添加的项</p>';
    }

    function paintStruct() {
        var box = document.getElementById('asStruct');
        if (!box) return;
        var html = '';
        if (ui.tab === 'form') {
            state.steps.forEach(function (step, index) {
                html += '<li class="as-struct__item' + (ui.step === index && (!ui.selected || ui.selected.type === 'step') ? ' is-on' : '') + '" data-sel="step:' + index + '"><span class="as-struct__idx">' + (index + 1) + '</span>步骤 ' + (index + 1) + ' ' + esc(step.title) + '</li>';
                groupsOfStep(index).forEach(function (g) {
                    var on = ui.selected && ui.selected.type === 'group' && ui.selected.id === g.id;
                    html += '<li class="as-struct__item is-child' + (on ? ' is-on' : '') + '" data-sel="group:' + esc(g.id) + '">' + esc(g.name) + (g.link ? (' · ' + linkKind(g.link)) : '') + '</li>';
                });
            });
        } else {
            html += '<li class="as-struct__item as-struct__sec">数据列表</li>';
            state.columns.forEach(function (row, index) {
                var on = ui.selected && ui.selected.type === 'column' && ui.selected.id === row.id;
                html += '<li class="as-struct__item' + (on ? ' is-on' : '') + '" data-sel="column:' + esc(row.id) + '"><span class="as-struct__idx">' + (index + 1) + '</span>' + esc(S.columnLabel(scene.id, row)) + '</li>';
            });
            html += '<li class="as-struct__item as-struct__sec">筛选区</li>';
            state.filters.forEach(function (row, index) {
                var on = ui.selected && ui.selected.type === 'filter' && ui.selected.id === row.id;
                html += '<li class="as-struct__item' + (on ? ' is-on' : '') + '" data-sel="filter:' + esc(row.id) + '"><span class="as-struct__idx">' + (index + 1) + '</span>' + esc(S.filterLabel(scene.id, row)) + '</li>';
            });
        }
        box.innerHTML = html || '<li class="as-muted">还没有内容</li>';
    }

    function paintCanvas() {
        var box = document.getElementById('asCanvas');
        if (!box) return;
        if (ui.tab === 'filter') {
            var columns = state.columns.map(function (row) {
                var on = ui.selected && ui.selected.type === 'column' && ui.selected.id === row.id;
                return '<div class="as-canvas-filter' + (on ? ' is-on' : '') + '" draggable="true" data-drag="column-item:' + esc(row.id) + '" data-drop="before-column:' + esc(row.id) + '" data-sel="column:' + esc(row.id) + '">' +
                    '<span class="as-handle">::</span><span class="as-canvas-field__label">' + esc(S.columnLabel(scene.id, row)) + '</span>' +
                    '<span class="as-canvas-filter__ctl"></span></div>';
            }).join('');
            var filters = state.filters.map(function (row) {
                var on = ui.selected && ui.selected.type === 'filter' && ui.selected.id === row.id;
                return '<div class="as-canvas-filter' + (on ? ' is-on' : '') + '" draggable="true" data-drag="filter-item:' + esc(row.id) + '" data-drop="before-filter:' + esc(row.id) + '" data-sel="filter:' + esc(row.id) + '">' +
                    '<span class="as-handle">::</span><span class="as-canvas-field__label">' + esc(S.filterLabel(scene.id, row)) + '</span>' +
                    '<span class="as-canvas-filter__ctl"></span></div>';
            }).join('');
            box.innerHTML = '<div class="as-canvas-paper">' +
                '<div class="as-canvas-sec">数据列表字段</div><div class="as-canvas-filters" data-drop="columns">' +
                (columns || '<div class="as-canvas-group__empty">把左侧列表字段拖到这里，或点一下添加。操作列固定在最后。</div>') +
                '</div><div class="as-canvas-sec">筛选区字段</div><div class="as-canvas-filters" data-drop="filters">' +
                (filters || '<div class="as-canvas-group__empty">把左侧筛选项拖到这里。查询时按这些字段筛列表数据。</div>') +
                '</div></div>';
            return;
        }
        var steps = state.steps.map(function (step, index) {
            return '<button type="button" class="' + (ui.step === index ? 'is-on' : '') + '" data-step="' + index + '">步骤 ' + (index + 1) + ' ' + esc(step.title) + '</button>';
        }).join('');
        var body = '';
        state.notices.filter(function (row) { return row.step === ui.step; }).forEach(function (row) {
            var on = ui.selected && ui.selected.type === 'tip' && ui.selected.id === row.id;
            body += '<div class="as-canvas-tip' + (on ? ' is-on' : '') + (row.hidden ? ' as-muted' : '') + '" data-sel="tip:' + esc(row.id) + '" data-drop="step-notice">' +
                esc(row.text || '请填写提示语') + (row.hidden ? '（已隐藏）' : '') + '</div>';
        });
        groupsOfStep(ui.step).forEach(function (g) {
            var on = ui.selected && ui.selected.type === 'group' && ui.selected.id === g.id;
            var rows = '';
            if (g.link) {
                rows = S.groupFields(g.link, g.name).map(function (item) {
                    var field = item.field;
                    var star = S.fieldIsRequired(field, item.required) ? '<i>*</i>' : '';
                    var mark = fieldMark(field);
                    return '<div class="as-canvas-field is-locked">' +
                        '<span class="as-canvas-field__label">' + star + esc(field.label) + '</span>' +
                        '<span class="as-canvas-field__ctl">' + esc(field.origin === 'system' ? '原控件' : (S.formLabel[field.formType] || '输入')) +
                        (mark ? '<em>' + esc(mark) + '</em>' : '') + '</span></div>';
                }).join('');
            } else {
                rows = fieldsOfGroup(g.id).map(function (row) {
                    var field = S.fieldOf(row.fieldId);
                    if (!field) return '';
                    var star = S.fieldIsRequired(field, row.required) ? '<i>*</i>' : '';
                    var fon = ui.selected && ui.selected.type === 'field' && ui.selected.id === row.fieldId;
                    var mark = fieldMark(field);
                    return '<div class="as-canvas-field' + (fon ? ' is-on' : '') + '" draggable="true" data-drag="place:' + esc(row.fieldId) + '" data-drop="before-field:' + esc(row.fieldId) + '" data-sel="field:' + esc(row.fieldId) + '">' +
                        '<span class="as-handle">::</span><span class="as-canvas-field__label">' + star + esc(field.label) + '</span>' +
                        '<span class="as-canvas-field__ctl">' + esc(field.origin === 'system' ? '原控件' : (S.formLabel[field.formType] || '输入')) +
                        (mark ? '<em>' + esc(mark) + '</em>' : '') +
                        (String(scene.id).indexOf('audit.') === 0 ? '<em>系统填入</em>' : '') + '</span></div>';
                }).join('');
            }
            var arch = g.link ? S.sceneOf(g.link) : null;
            body += '<section class="as-canvas-group' + (on ? ' is-on' : '') + (g.link ? ' is-link' : '') + '" draggable="true" data-drag="group:' + esc(g.id) + '" data-drop="group:' + esc(g.id) + '" data-sel="group:' + esc(g.id) + '">' +
                '<div class="as-canvas-group__hd"><span class="as-handle">::</span>' +
                (g.link ? '<span class="as-link-tag">' + linkKind(g.link) + '</span>' : '') +
                '<input class="erp-input" draggable="false" data-group-title="' + esc(g.id) + '" value="' + esc(g.name) + '" placeholder="分组标题"' + (g.link ? ' readonly' : '') + '>' +
                '<button type="button" class="erp-btn" draggable="false" data-group-del="' + esc(g.id) + '">' + (g.link ? '取消关联' : '删除分组') + '</button></div>' +
                '<div class="as-canvas-group__body" data-drop="group:' + esc(g.id) + '">' +
                (rows || '<div class="as-canvas-group__empty">' + (g.link ? ('「' + esc(arch ? arch.name : '商家档案') + '」这一组还没有字段') : (String(scene.id).indexOf('audit.') === 0 ? '把左侧字段拖到这个分组，审核时从系统填入' : '把左侧字段拖到这个分组')) + '</div>') +
                '</div></section>';
        });
        box.innerHTML = '<div class="as-canvas-steps">' + steps + '</div><div class="as-canvas-paper">' +
            (body || '<div class="as-canvas-group__empty">点左侧「新建分组」，再拖入字段</div>') + '</div>';
    }

    function paintSettings() {
        var box = document.getElementById('asSettings');
        var actions = document.getElementById('asStudioActions');
        if (!box) return;
        var html = '';
        var sel = ui.selected;
        if (ui.tab === 'form' && sel && sel.type === 'field') {
            var row = null;
            state.placements.forEach(function (item) { if (item.fieldId === sel.id) row = item; });
            var field = S.fieldOf(sel.id);
            if (row && field) {
                var stepOpts = state.steps.map(function (step, index) {
                    var g = groupOf(row.groupId);
                    return '<option value="' + index + '"' + (g && g.step === index ? ' selected' : '') + '>步骤 ' + (index + 1) + ' ' + esc(step.title) + '</option>';
                }).join('');
                var depend = field.depend || {};
                var parentId = depend.fieldId || (depend.all && depend.all[0] && depend.all[0].fieldId) || '';
                var parentField = parentId ? S.fieldOf(parentId) : null;
                var dependVals = (depend.all && depend.all[0] && depend.all[0].values) || depend.values || [];
                var dependHint = parentField
                    ? '<p class="as-settings-empty">「' + esc(parentField.label) + '」为「' + esc(dependVals.length ? dependVals.join('、') : '已选任意项') + '」时带出，规则在字段库配置。</p>'
                    : '';
                var requiredText = S.fieldIsRequired(field, row.required) ? '是，字段前显示红星' : '否，可以不填';
                var auditOwn = String(scene.id).indexOf('audit.') === 0;
                html = '<div class="pts-rule-field"><div class="pts-rule-field__label">字段</div><div class="pts-rule-field__control">' + esc(field.label) + (fieldMark(field) ? '<p class="as-settings-empty">' + esc(fieldMark(field)) + '</p>' : '') +
                    (auditOwn ? '<p class="as-settings-empty">审核时从系统中填入，审核人不用填。</p>' : '') + '</div></div>' +
                    '<div class="pts-rule-field"><div class="pts-rule-field__label">是否必填</div><div class="pts-rule-field__control">' + esc(requiredText) + '<p class="as-settings-empty">在字段库里改。</p></div></div>' +
                    '<div class="pts-rule-field"><div class="pts-rule-field__label">所在步骤</div><div class="pts-rule-field__control"><select class="erp-select" id="asSetStep">' + stepOpts + '</select></div></div>' +
                    '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control"><button type="button" class="erp-btn" id="asSetRemove">移出流程</button></div></div>' +
                    dependHint;
            }
        } else if (ui.tab === 'form' && sel && sel.type === 'group') {
            var g = groupOf(sel.id);
            if (g && g.link) {
                var archScene = S.sceneOf(g.link);
                var fromName = archScene ? archScene.name : '来源模板';
                var linkNote = String(scene.id).indexOf('audit.') === 0
                    ? ('来自' + fromName + '。审核页只读带出申请人在这一组已经填写的字段和参数，审核人不用再填。来源模板增加、删除或调整字段后，审核页跟着变，不用再保存审核模板。')
                    : ('来自' + fromName + '的新增分组。档案模板里增加、删除或调整这一组的字段后，主体模板和主体新增会一起变，不用再保存主体模板。主体编辑页不显示。和主体里已经有的字段不会在新增页重复出现。');
                html = '<div class="pts-rule-field"><div class="pts-rule-field__label">分组</div><div class="pts-rule-field__control">' + esc(g.name) +
                    '<p class="as-settings-empty">' + esc(linkNote) + '</p></div></div>' +
                    '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control"><button type="button" class="erp-btn" id="asSetUnlink">取消关联</button></div></div>';
            } else {
                html = g ? '<div class="pts-rule-field"><div class="pts-rule-field__label">分组标题</div><div class="pts-rule-field__control"><input class="erp-input" id="asSetGroupName" value="' + esc(g.name) + '"></div></div>' +
                    '<p class="as-settings-empty">' + (String(scene.id).indexOf('audit.') === 0
                        ? '分组标题会出现在审核页这一步里。拖进这一组的字段，审核时从系统中填入，审核人不用填。'
                        : '分组标题会出现在新增页这一步里。可直接在中间画布改名，或把字段拖进这一组。同一步骤里拖动分组卡片可调整顺序。') + '</p>' : '';
            }
        } else if (ui.tab === 'form' && sel && sel.type === 'link-pick') {
            var sources = S.linkSourcesOf(scene.id);
            var taken = {};
            state.groups.forEach(function (row) {
                if (row.link) taken[row.link + '\t' + row.name] = true;
            });
            var auditPick = String(scene.id).indexOf('audit.') === 0;
            html = auditPick
                ? ''
                : '<p class="as-settings-empty">把商家档案的新增分组挂到当前步骤。挂上后主体新增会带出，主体编辑不显示。</p>';
            sources.forEach(function (src) {
                var srcScene = S.sceneOf(src.id);
                var picks = S.groupNamesOf(src.id).map(function (name) {
                    var used = !!taken[src.id + '\t' + name];
                    return '<button type="button" class="erp-btn" data-link-source="' + esc(src.id) + '" data-link-name="' + esc(name) + '"' + (used ? ' disabled' : '') + '>' + esc(name) + (used ? '（已关联）' : '') + '</button>';
                }).join('');
                html += '<p class="as-settings-empty">' + esc(src.kind) + ' · ' + esc(srcScene ? srcScene.name : src.id) + '</p>' +
                    '<div class="as-link-list">' + (picks || '<p class="as-settings-empty">还没有分组</p>') + '</div>';
            });
        } else if (ui.tab === 'form' && sel && sel.type === 'tip') {
            var notice = noticeOf(sel.id);
            var stepOpts = state.steps.map(function (step, index) {
                return '<option value="' + index + '"' + (notice && notice.step === index ? ' selected' : '') + '>步骤 ' + (index + 1) + ' ' + esc(step.title) + '</option>';
            }).join('');
            html = notice ? '<div class="pts-rule-field"><div class="pts-rule-field__label">提示语</div><div class="pts-rule-field__control"><textarea class="erp-input as-tip-text" id="asSetTipText" rows="5" placeholder="写在这一步顶部的说明">' + esc(notice.text) + '</textarea></div></div>' +
                '<div class="pts-rule-field"><div class="pts-rule-field__label">强调词</div><div class="pts-rule-field__control"><input class="erp-input" id="asSetTipStrong" maxlength="20" value="' + esc(notice.strong) + '" placeholder="文案里要标橙的一段，可空"></div></div>' +
                '<div class="pts-rule-field"><div class="pts-rule-field__label">所在步骤</div><div class="pts-rule-field__control"><select class="erp-select" id="asSetTipStep">' + stepOpts + '</select></div></div>' +
                '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control pts-rule-check-row"><label class="pts-rule-check-label"><input type="checkbox" id="asSetTipHide"' + (notice.hidden ? ' checked' : '') + '> 在此步隐藏</label></div></div>' +
                '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control"><button type="button" class="erp-btn" id="asSetTipRemove">删除提示语</button></div></div>' : '';
        } else if (ui.tab === 'form' && sel && sel.type === 'step') {
            var step = state.steps[Number(sel.id)];
            html = step ? '<div class="pts-rule-field"><div class="pts-rule-field__label">步骤名</div><div class="pts-rule-field__control"><input class="erp-input" id="asSetStepTitle" value="' + esc(step.title) + '"></div></div>' +
                '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control"><button type="button" class="erp-btn" id="asSetStepRemove">删除步骤</button></div></div>' : '';
        } else if (ui.tab === 'filter' && sel && sel.type === 'column') {
            html = '<div class="pts-rule-field"><div class="pts-rule-field__label">列表字段</div><div class="pts-rule-field__control">' + esc(S.columnLabel(scene.id, state.columns.filter(function (row) { return row.id === sel.id; })[0] || { id: sel.id })) + '</div></div>' +
                '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control"><button type="button" class="erp-btn" id="asSetColumnRemove">移出列表</button></div></div>';
        } else if (ui.tab === 'filter' && sel && sel.type === 'filter') {
            html = '<div class="pts-rule-field"><div class="pts-rule-field__label">筛选项</div><div class="pts-rule-field__control">' + esc(S.filterLabel(scene.id, { id: sel.id, kind: (state.filters.filter(function (row) { return row.id === sel.id; })[0] || {}).kind })) + '</div></div>' +
                '<p class="as-settings-empty">查询时按这个字段筛列表里的数据。</p>' +
                '<div class="pts-rule-field"><div class="pts-rule-field__label"></div><div class="pts-rule-field__control"><button type="button" class="erp-btn" id="asSetFilterRemove">移出筛选</button></div></div>';
        } else if (ui.tab === 'filter') {
            html = '<p class="as-settings-empty">数据列表决定列表上显示哪些列。筛选区的字段点查询后会筛列表数据。操作列固定在最后。</p>';
        } else {
            html = '<p class="as-settings-empty">左侧把「提示语」或字段拖进中间画布。点选后可在右侧改文案和分组标题。是否必填在字段库里改。</p>';
        }
        box.innerHTML = html;
        if (actions) actions.hidden = !(sel && (sel.type === 'field' || sel.type === 'filter' || sel.type === 'column' || sel.type === 'group'));
    }

    function paint() {
        paintPalette();
        paintStruct();
        paintCanvas();
        paintSettings();
        var formBtns = document.getElementById('asFormOnlyActions');
        if (formBtns) formBtns.hidden = ui.tab !== 'form';
    }

    function parseDrag(raw) {
        if (!raw) return null;
        var parts = raw.split(':');
        return { kind: parts[0], rest: parts.slice(1).join(':'), parts: parts };
    }

    function groupIdFromZone(zone) {
        if (!zone) return '';
        if (zone.kind === 'group') return zone.rest;
        if (zone.kind === 'before-field') {
            var row = state.placements.filter(function (item) { return item.fieldId === zone.rest; })[0];
            return row ? row.groupId : '';
        }
        return '';
    }

    function reorderGroups(movingId, targetId, after) {
        var moving = groupOf(movingId);
        var target = groupOf(targetId);
        if (!moving || !target || moving.id === target.id || moving.step !== target.step) return;
        var list = [];
        state.groups.forEach(function (g) {
            if (g.step === moving.step && g.id !== moving.id) list.push(g);
        });
        var at = list.length;
        list.forEach(function (g, i) { if (g.id === target.id) at = i; });
        list.splice(after ? at + 1 : at, 0, moving);
        var rebuilt = [];
        var inserted = false;
        state.groups.forEach(function (g) {
            if (g.step !== moving.step) {
                rebuilt.push(g);
                return;
            }
            if (!inserted) {
                list.forEach(function (item) { rebuilt.push(item); });
                inserted = true;
            }
        });
        state.groups = rebuilt;
        paint();
    }

    function onDrop(raw, drop, zoneEl, clientY) {
        var drag = parseDrag(raw);
        var zone = parseDrag(drop);
        if (!drag || !zone) return;
        if (drag.kind === 'group') {
            var targetId = groupIdFromZone(zone);
            if (!targetId || targetId === drag.rest) return;
            var card = zoneEl && zoneEl.closest ? (zoneEl.classList.contains('as-canvas-group') ? zoneEl : zoneEl.closest('.as-canvas-group')) : null;
            var after = false;
            if (card && typeof clientY === 'number') {
                var rect = card.getBoundingClientRect();
                after = clientY > rect.top + rect.height / 2;
            }
            reorderGroups(drag.rest, targetId, after);
            return;
        }
        if (drag.kind === 'field' && (zone.kind === 'group' || zone.kind === 'before-field')) {
            addField(drag.rest, zone.kind === 'group' ? zone.rest : (function () {
                var row = state.placements.filter(function (item) { return item.fieldId === zone.rest; })[0];
                return row ? row.groupId : '';
            })(), zone.kind === 'before-field' ? zone.rest : '');
            return;
        }
        if (drag.kind === 'place' && (zone.kind === 'group' || zone.kind === 'before-field')) {
            moveField(drag.rest, zone.kind === 'group' ? zone.rest : (function () {
                var row = state.placements.filter(function (item) { return item.fieldId === zone.rest; })[0];
                return row ? row.groupId : '';
            })(), zone.kind === 'before-field' ? zone.rest : '');
            return;
        }
        if (drag.kind === 'notice-new') {
            addNotice();
            return;
        }
        if (drag.kind === 'column' && drag.parts.length >= 3) {
            addColumn(drag.parts.slice(2).join(':'), drag.parts[1]);
            return;
        }
        if (drag.kind === 'column-item' && (zone.kind === 'before-column' || zone.kind === 'columns')) {
            moveColumn(drag.rest, zone.kind === 'before-column' ? zone.rest : '');
            return;
        }
        if (drag.kind === 'filter' && drag.parts.length >= 3) {
            addFilter(drag.parts.slice(2).join(':'), drag.parts[1]);
            return;
        }
        if (drag.kind === 'filter-item' && (zone.kind === 'before-filter' || zone.kind === 'filters')) {
            moveFilter(drag.rest, zone.kind === 'before-filter' ? zone.rest : '');
        }
    }

    function bind() {
        document.getElementById('asTabForm').addEventListener('click', function () {
            ui.tab = 'form';
            this.classList.add('is-on');
            document.getElementById('asTabFilter').classList.remove('is-on');
            paint();
        });
        document.getElementById('asTabFilter').addEventListener('click', function () {
            ui.tab = 'filter';
            this.classList.add('is-on');
            document.getElementById('asTabForm').classList.remove('is-on');
            paint();
        });
        document.getElementById('asAddGroup').addEventListener('click', addGroup);
        document.getElementById('asAddStep').addEventListener('click', addStep);
        var linkBtn = document.getElementById('asLinkGroup');
        if (linkBtn) linkBtn.addEventListener('click', function () {
            if (!S.linkSourcesOf(scene.id).length) return;
            select('link-pick', 'sources');
        });
        var root = document.getElementById('asStudio');
        var dragToken = '';
        root.addEventListener('click', function (event) {
            var tab = event.target.closest('[data-step]');
            if (tab && event.target.tagName === 'BUTTON') {
                ui.step = Number(tab.getAttribute('data-step'));
                select('step', String(ui.step));
                return;
            }
            var add = event.target.closest('[data-drag]');
            if (add && add.classList.contains('as-palette__item') && event.type === 'click') {
                var d = parseDrag(add.getAttribute('data-drag'));
                if (d.kind === 'field') addField(d.rest, currentGroup() && currentGroup().id);
                else if (d.kind === 'notice-new') addNotice();
                else if (d.kind === 'column' && d.parts.length >= 3) addColumn(d.parts.slice(2).join(':'), d.parts[1]);
                else if (d.kind === 'filter' && d.parts.length >= 3) addFilter(d.parts.slice(2).join(':'), d.parts[1]);
                return;
            }
            var del = event.target.getAttribute('data-group-del');
            if (del) { event.stopPropagation(); removeGroup(del); return; }
            var sel = event.target.closest('[data-sel]');
            if (sel) {
                var p = parseDrag(sel.getAttribute('data-sel'));
                if (p.kind === 'step') ui.step = Number(p.rest);
                select(p.kind, p.rest);
            }
        });
        root.addEventListener('input', function (event) {
            if (event.target.hasAttribute('data-group-title')) {
                var g = groupOf(event.target.getAttribute('data-group-title'));
                if (g && !g.link) g.name = event.target.value.trim() || '未命名分组';
            }
        });
        root.addEventListener('dragstart', function (event) {
            var item = event.target.closest('[data-drag]');
            if (!item) return;
            var token = item.getAttribute('data-drag') || '';
            if (token.indexOf('group:') === 0 && event.target.closest('input, textarea, button, .as-canvas-field, a')) {
                event.preventDefault();
                return;
            }
            dragToken = token;
            event.dataTransfer.setData('text/plain', token);
            event.dataTransfer.effectAllowed = token.indexOf('group:') === 0 ? 'move' : 'copyMove';
            if (token.indexOf('group:') === 0) item.classList.add('is-dragging');
        });
        root.addEventListener('dragend', function () {
            dragToken = '';
            root.querySelectorAll('.is-dragging, .is-over, .is-before, .is-after').forEach(function (node) {
                node.classList.remove('is-dragging', 'is-over', 'is-before', 'is-after');
            });
        });
        root.addEventListener('dragover', function (event) {
            var zone = event.target.closest('[data-drop]');
            if (!zone) return;
            event.preventDefault();
            if (dragToken.indexOf('group:') === 0) {
                var card = zone.closest('.as-canvas-group') || zone;
                root.querySelectorAll('.as-canvas-group.is-over, .as-canvas-group.is-before, .as-canvas-group.is-after').forEach(function (node) {
                    if (node !== card) node.classList.remove('is-over', 'is-before', 'is-after');
                });
                var rect = card.getBoundingClientRect();
                var after = event.clientY > rect.top + rect.height / 2;
                card.classList.add('is-over');
                card.classList.toggle('is-before', !after);
                card.classList.toggle('is-after', after);
                return;
            }
            zone.classList.add('is-over');
        });
        root.addEventListener('dragleave', function (event) {
            var zone = event.target.closest('[data-drop]');
            if (zone) zone.classList.remove('is-over', 'is-before', 'is-after');
        });
        root.addEventListener('drop', function (event) {
            var zone = event.target.closest('[data-drop]');
            if (!zone) return;
            event.preventDefault();
            root.querySelectorAll('.is-over, .is-before, .is-after').forEach(function (node) {
                node.classList.remove('is-over', 'is-before', 'is-after');
            });
            onDrop(event.dataTransfer.getData('text/plain') || dragToken, zone.getAttribute('data-drop'), zone, event.clientY);
        });
        document.getElementById('asSettings').addEventListener('change', function (event) {
            if (event.target.id === 'asSetStep' && ui.selected && ui.selected.type === 'field') {
                var step = Number(event.target.value);
                var g = null;
                groupsOfStep(step).forEach(function (item) { if (!g && !item.link) g = item; });
                if (!g) {
                    g = { id: nextId('g'), step: step, name: '基础信息', link: '', own: true };
                    state.groups.push(g);
                }
                state.placements.forEach(function (row) {
                    if (row.fieldId === ui.selected.id) row.groupId = g.id;
                });
                ui.step = step;
                paint();
            }
            if (event.target.id === 'asSetTipHide' && ui.selected && ui.selected.type === 'tip') {
                var hide = noticeOf(ui.selected.id);
                if (hide) hide.hidden = event.target.checked;
                paint();
            }
            if (event.target.id === 'asSetTipStep' && ui.selected && ui.selected.type === 'tip') {
                var moving = noticeOf(ui.selected.id);
                if (moving) {
                    moving.step = Number(event.target.value) || 0;
                    ui.step = moving.step;
                }
                paint();
            }
        });
        document.getElementById('asSettings').addEventListener('input', function (event) {
            if (event.target.id === 'asSetGroupName' && ui.selected && ui.selected.type === 'group') {
                var g = groupOf(ui.selected.id);
                if (!g || g.link) return;
                g.name = event.target.value.trim() || '未命名分组';
                paintStruct();
                var canvas = document.querySelector('[data-group-title="' + g.id + '"]');
                if (canvas && canvas !== event.target) canvas.value = g.name;
            }
            if (event.target.id === 'asSetStepTitle' && ui.selected && ui.selected.type === 'step') {
                var step = state.steps[Number(ui.selected.id)];
                if (step) step.title = event.target.value.trim() || '未命名步骤';
                paintStruct();
                paintCanvas();
            }
            if (event.target.id === 'asSetTipText' && ui.selected && ui.selected.type === 'tip') {
                var editing = noticeOf(ui.selected.id);
                if (editing) editing.text = event.target.value;
                var preview = document.querySelector('[data-sel="tip:' + ui.selected.id + '"]');
                if (preview) preview.textContent = (editing.text || '请填写提示语') + (editing.hidden ? '（已隐藏）' : '');
            }
            if (event.target.id === 'asSetTipStrong' && ui.selected && ui.selected.type === 'tip') {
                var marked = noticeOf(ui.selected.id);
                if (marked) marked.strong = event.target.value.trim();
            }
        });
        document.getElementById('asSettings').addEventListener('click', function (event) {
            if (event.target.id === 'asSetRemove' && ui.selected && ui.selected.type === 'field') {
                state.placements = state.placements.filter(function (row) { return row.fieldId !== ui.selected.id; });
                ui.selected = null;
                paint();
            }
            if (event.target.id === 'asSetTipRemove' && ui.selected && ui.selected.type === 'tip') {
                state.notices = state.notices.filter(function (row) { return row.id !== ui.selected.id; });
                ui.selected = null;
                paint();
            }
            if (event.target.id === 'asSetStepRemove' && ui.selected && ui.selected.type === 'step') {
                removeStep(Number(ui.selected.id));
            }
            if (event.target.id === 'asSetUnlink' && ui.selected && ui.selected.type === 'group') {
                removeGroup(ui.selected.id);
                return;
            }
            var linkName = event.target.getAttribute && event.target.getAttribute('data-link-name');
            if (linkName) addLinkedGroup(event.target.getAttribute('data-link-source') || '', linkName);
            if (event.target.id === 'asSetFilterRemove' && ui.selected && ui.selected.type === 'filter') {
                state.filters = state.filters.filter(function (row) { return row.id !== ui.selected.id; });
                ui.selected = null;
                paint();
            }
            if (event.target.id === 'asSetColumnRemove' && ui.selected && ui.selected.type === 'column') {
                state.columns = state.columns.filter(function (row) { return row.id !== ui.selected.id; });
                ui.selected = null;
                paint();
            }
        });
        document.getElementById('asSave').addEventListener('click', function () {
            if (!persistDraft(false)) return;
        });
        var publishBtn = document.getElementById('asPublish');
        if (publishBtn) publishBtn.addEventListener('click', function () {
            if (!persistDraft(true)) return;
            var when = document.getElementById('asEffectiveAt');
            var err = S.publishTemplate(scene.id, when ? when.value : '');
            if (err) { toast(err, 'error'); return; }
            var at = when && when.value ? Date.parse(when.value) : 0;
            toast(at && at > Date.now() ? '已设为待生效，到点前线上不变' : '已生效');
            paintEffect();
        });
    }

    function collectPayload(checkGaps) {
        var usedNames = {};
        var groups = state.groups.map(function (g) {
            var name = g.name || '未命名分组';
            var key = g.step + '\t' + name;
            if (!g.link && usedNames[key]) {
                var n = 2;
                while (usedNames[g.step + '\t' + name + ' ' + n]) n += 1;
                name = name + ' ' + n;
            }
            usedNames[g.step + '\t' + name] = true;
            return { step: g.step, name: name, id: g.id, link: g.link || '', own: !g.link };
        });
        var nameOf = {};
        groups.forEach(function (g) { nameOf[g.id] = g.name; });
        var placements = [];
        state.groups.forEach(function (g) {
            if (g.link) return;
            fieldsOfGroup(g.id).forEach(function (row) {
                placements.push({
                    fieldId: row.fieldId,
                    step: g.step,
                    section: nameOf[g.id] || g.name,
                    required: row.required
                });
            });
        });
        if (checkGaps !== false) {
            var gaps = sourceGaps();
            if (gaps.length) {
                toast(gaps[0] + (gaps.length > 1 ? '；等 ' + gaps.length + ' 处来源没有挂在这个入口' : '，请先挂上来源字段'), 'error');
                return null;
            }
        }
        return {
            id: scene.id,
            steps: state.steps.map(function (step) { return { title: step.title || '未命名步骤' }; }),
            groups: groups.map(function (g) { return { step: g.step, name: g.name, link: g.link || '', own: !g.link }; }),
            placements: placements,
            notices: state.notices,
            metrics: [],
            filters: state.filters,
            columns: state.columns
        };
    }

    function payloadText(payload) {
        return JSON.stringify(payload || null);
    }

    var baseline = '';
    var viewingLive = openOnLive;

    function applyEditor(source) {
        saved = source;
        var next = buildState();
        state.steps = next.steps;
        state.groups = next.groups;
        state.placements = next.placements;
        state.notices = next.notices;
        state.filters = next.filters;
        state.columns = next.columns;
        state.metrics = next.metrics;
        ui.selected = null;
        ui.step = 0;
        paint();
        baseline = payloadText(collectPayload(false));
        paintEffect();
    }

    function persistDraft(silent) {
        if (viewingLive) {
            toast('这是线上方案，不能在这里改', 'error');
            return false;
        }
        var payload = collectPayload();
        if (!payload) return false;
        S.saveTemplate(payload);
        baseline = payloadText(payload);
        if (!silent) toast('已保存草稿，线上方案未变');
        paintEffect();
        return true;
    }

    function paintEffect() {
        var box = document.getElementById('asEffect');
        var tpl = S.templateOf(scene.id);
        if (!box || !tpl) return;
        var hasNew = !!(tpl.draft || (tpl.pending && tpl.pending.effectiveAt));
        var viewBtn = document.getElementById('asViewLive');
        var backBtn = document.getElementById('asBackDraft');
        var saveBtn = document.getElementById('asSave');
        var publishBtn = document.getElementById('asPublish');
        var timeInput = document.getElementById('asEffectiveAt');
        var editActions = document.getElementById('asEditActions');
        var cancelBtn = document.getElementById('asCancel');
        var lockLive = viewingLive && !!tpl.draft;
        if (viewBtn) viewBtn.hidden = viewingLive || !hasNew;
        if (backBtn) backBtn.hidden = !viewingLive || !tpl.draft;
        if (cancelBtn) cancelBtn.textContent = tpl.draft ? '取消' : '返回';
        if (editActions) editActions.hidden = lockLive;
        if (saveBtn) saveBtn.disabled = viewingLive;
        if (publishBtn) publishBtn.disabled = viewingLive;
        if (timeInput) timeInput.disabled = viewingLive;
        var studio = document.getElementById('asStudio');
        if (studio) studio.classList.toggle('is-live', viewingLive);
        if (viewingLive) {
            box.textContent = '这是线上方案，不能在这里改';
            return;
        }
        if (tpl.pending && tpl.pending.effectiveAt) {
            var pendingBody = {
                steps: tpl.pending.steps || [],
                groups: tpl.pending.groups || [],
                placements: tpl.pending.placements || [],
                notices: tpl.pending.notices || [],
                filters: tpl.pending.filters || [],
                columns: tpl.pending.columns || [],
                metrics: tpl.pending.metrics || []
            };
            var draftBody = tpl.draft ? {
                steps: tpl.draft.steps || [],
                groups: tpl.draft.groups || [],
                placements: tpl.draft.placements || [],
                notices: tpl.draft.notices || [],
                filters: tpl.draft.filters || [],
                columns: tpl.draft.columns || [],
                metrics: tpl.draft.metrics || []
            } : null;
            var newer = draftBody && JSON.stringify(draftBody) !== JSON.stringify(pendingBody);
            box.textContent = '已发布，' + String(tpl.pending.effectiveAt).replace('T', ' ') + ' 起替换线上方案。在此之前线上不变' + (newer ? '。草稿又改过，需要再次发布才会换上' : '');
        } else if (tpl.draft) {
            box.textContent = '这是草稿，线上方案未变。发布后才会替换线上方案';
        } else {
            box.textContent = '';
        }
        var input = document.getElementById('asEffectiveAt');
        if (input && tpl.pending && tpl.pending.effectiveAt && !input.value) {
            input.value = String(tpl.pending.effectiveAt).slice(0, 16);
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        var name = document.getElementById('asSceneName');
        var entryText = document.getElementById('asSceneEntry');
        var roleEntry = S.entryOf(scene.id);
        var roleName = scene.name;
        if (roleEntry) {
            roleEntry.roles.forEach(function (role) {
                if (role.id === scene.id) roleName = role.name;
            });
        }
        if (name) name.textContent = (roleEntry ? roleEntry.name : scene.group) + ' / ' + roleName;
        if (entryText) entryText.textContent = scene.entry;
        var rolebar = document.getElementById('asRolebar');
        if (rolebar && roleEntry) {
            rolebar.innerHTML = roleEntry.roles.map(function (role) {
                var on = role.id === scene.id ? ' is-on' : '';
                return '<a class="' + on + '" href="basic_settings_archive_template_form.html?entry=' + encodeURIComponent(roleEntry.id) + '&id=' + encodeURIComponent(role.id) + '">' + esc(role.name) + '</a>';
            }).join('');
            rolebar.addEventListener('click', function (event) {
                var link = event.target.closest ? event.target.closest('a') : null;
                if (!link || link.classList.contains('is-on')) return;
                event.preventDefault();
                if (!viewingLive) {
                    var payload = collectPayload();
                    if (!payload) return;
                    if (payloadText(payload) !== baseline) S.saveTemplate(payload);
                }
                window.location.href = link.getAttribute('href');
            });
        }
        var surfaceNote = document.getElementById('asSurfaceNote');
        var auditScene = String(scene.id).indexOf('audit.') === 0;
        if (auditScene) {
            var formTab = document.getElementById('asTabForm');
            var filterTab = document.getElementById('asTabFilter');
            var listHint = document.getElementById('asListHint');
            if (formTab) formTab.textContent = '审核页排版';
            if (filterTab) filterTab.hidden = true;
            if (listHint) listHint.hidden = true;
        }
        if (surfaceNote) {
            if (auditScene) {
                surfaceNote.textContent = '只读带出申请人已填的字段和参数，自己拖进的字段由系统填入。已经生成的审核单不变。';
            } else if (S.archiveSceneOf(scene.id)) {
                surfaceNote.textContent = '关联的档案分组在新增和进件审核里带出，主体编辑页不显示。模板变更后，已有数据的编辑页按新模板显示；已经生成的审核单不变。';
            } else {
                surfaceNote.textContent = '模板变更后，已有数据的编辑页按新模板显示；已经生成的审核单不变。';
            }
        }
        var linkBtn = document.getElementById('asLinkGroup');
        if (linkBtn) {
            var sources = S.linkSourcesOf(scene.id);
            linkBtn.hidden = !sources.length;
            if (sources.length && String(scene.id).indexOf('audit.') === 0) linkBtn.textContent = '关联分组';
        }
        var listName = document.getElementById('asListPageName');
        if (listName) listName.textContent = S.listPageLabel(scene.id);
        bind();
        paint();
        paintEffect();
        baseline = payloadText(collectPayload(false));
        var viewBtn = document.getElementById('asViewLive');
        var backBtn = document.getElementById('asBackDraft');
        var cancelBtn = document.getElementById('asCancel');
        if (viewBtn) viewBtn.addEventListener('click', function () {
            viewingLive = true;
            applyEditor(S.templateLive(scene.id));
        });
        if (backBtn) backBtn.addEventListener('click', function () {
            viewingLive = false;
            applyEditor(S.templateForEdit(scene.id));
        });
        if (cancelBtn) cancelBtn.addEventListener('click', function () {
            var tpl = S.templateOf(scene.id);
            var hasDraft = !!(tpl && tpl.draft);
            var dirty = !viewingLive && payloadText(collectPayload(false)) !== baseline;
            if (!hasDraft) {
                if (dirty && !window.confirm('返回后，这次还没保存的改动不要了。')) return;
                window.location.href = 'basic_settings_archive_template.html';
                return;
            }
            if (!window.confirm('取消后，当前这份配置不要了，回到线上方案。草稿和已发布未到点的方案都会删除，可以继续改线上这一版。')) return;
            S.discardScheme(scene.id);
            viewingLive = false;
            var timeInput = document.getElementById('asEffectiveAt');
            if (timeInput) timeInput.value = '';
            applyEditor(S.templateForEdit(scene.id));
            toast('已回到线上方案');
        });
    });
})();
