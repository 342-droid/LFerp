/* 应用档案、变更日志和订单来源快照。AppID 标识实际客户端。 */
(function (global) {
    'use strict';
    var storageKey = 'lf_application_registry_v1';
    var defaultApplications = [
        { appId: 'wx0000000000000001', name: '冷丰特选', type: '小程序' },
        { packageName: 'com.lengfeng.demo.retail', name: '冷丰app', type: 'APP' },
        { appId: 'wx0000000000000003', name: '育峻贸易', type: '小程序' },
        { packageName: 'com.lengfeng.demo.fengyinbao', name: '丰银宝', type: 'APP' }
    ];
    var legacyIds = ['wx0000000000000001', 'wx0000000000000002', 'wx0000000000000003', 'wx0000000000000004'];
    var legacyNames = ['冷丰特选小程序', '冷丰特选app', '育峻贸易', '丰银宝app'];
    var labels = { create: '新增应用', update: '编辑应用', delete: '删除应用' };
    var fields = { name: '应用名称', type: '应用类型', appId: '应用AppID', packageName: 'APP包名' };

    function identifier(app) {
        return app.type === 'APP' ? app.packageName : app.appId;
    }
    function normalizeApplication(app) {
        var index = legacyIds.indexOf(app.appId);
        if (index < 0 && app.packageName) index = defaultApplications.findIndex(function (item) { return item.packageName === app.packageName; });
        var initial = index >= 0 ? defaultApplications[index] : null;
        var record = {
            name: initial && (app.name === legacyNames[index] || (index === 1 && app.name === '冷丰特选')) ? initial.name : app.name,
            type: app.type || (initial ? initial.type : '')
        };
        if (record.type === 'APP') {
            record.packageName = app.packageName || (initial && initial.packageName) || '';
        } else {
            record.appId = app.appId || '';
        }
        return record;
    }
    function state() {
        var saved;
        try { saved = JSON.parse(global.localStorage.getItem(storageKey) || 'null'); } catch (err) { /* 使用演示初始数据 */ }
        if (saved && Array.isArray(saved.applications)) {
            return {
                applications: saved.applications.map(normalizeApplication),
                logs: saved.logs || [],
                archived: (saved.archived || []).map(normalizeApplication)
            };
        }
        var apps = Array.isArray(saved) ? saved.map(normalizeApplication) : defaultApplications.map(function (app) { return Object.assign({}, app); });
        return { applications: apps, logs: [], archived: [] };
    }

    function list() { return state().applications; }
    function logs() { return state().logs; }
    function timestamp() {
        var d = new Date();
        function pad(n) { return String(n).padStart(2, '0'); }
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    function persist(data, action, before, after) {
        var changes = Object.keys(fields).filter(function (key) {
            return (before && before[key] || '') !== (after && after[key] || '');
        }).map(function (key) {
            return { field: fields[key], before: before && before[key] || '—', after: after && after[key] || '—' };
        });
        if (changes.length) {
            var app = after || before;
            data.logs.unshift({
                id: 'application-' + Date.now() + '-' + data.logs.length,
                action: 'application.' + action, actionLabel: labels[action],
                timestamp: timestamp(), operator: '超级管理员', resourceName: app.name,
                resourceId: identifier(app), success: true, changes: changes,
                service: '—', httpMethod: '—', requestUri: '—', clientIp: '—', elapsedMs: '—', traceId: '—',
                requestParams: JSON.stringify({ before: before, after: after }, null, 2)
            });
        }
        global.localStorage.setItem(storageKey, JSON.stringify(data));
    }
    function save(previousAppId, application) {
        var record = {
            name: String(application.name || '').trim(),
            type: String(application.type || '').trim(),
            appId: application.type === '小程序' ? String(application.appId || '').trim() : '',
            packageName: application.type === 'APP' ? String(application.packageName || '').trim() : ''
        };
        if (!record.name || !['APP', '小程序'].includes(record.type) || !identifier(record)) {
            throw new Error('请填写应用名称、应用类型及对应的唯一标识');
        }
        var data = state();
        var index = previousAppId ? data.applications.findIndex(function (app) { return identifier(app) === previousAppId; }) : -1;
        if (previousAppId && index < 0) throw new Error('应用信息已变更，请刷新页面');
        if (data.applications.some(function (app, i) { return i !== index && identifier(app) === identifier(record) && app.type === record.type; })) {
            throw new Error('该应用标识已存在');
        }
        var before = index < 0 ? null : data.applications[index];
        if (before && (identifier(before) !== identifier(record) || before.type !== record.type)) data.archived.unshift(before);
        if (index < 0) data.applications.push(record);
        else data.applications[index] = record;
        persist(data, before ? 'update' : 'create', before, record);
        return record;
    }
    function remove(appId) {
        var data = state();
        var index = data.applications.findIndex(function (app) { return identifier(app) === appId; });
        if (index < 0) throw new Error('应用信息已变更，请刷新页面');
        var before = data.applications.splice(index, 1)[0];
        data.archived.unshift(before);
        persist(data, 'delete', before, null);
    }
    function nameFor(appId, fallback) {
        var data = state();
        var app = data.applications.concat(data.archived).find(function (item) { return item.appId === appId; });
        return app ? app.name : (fallback || '—');
    }
    /* 售后矩阵使用同一笔原订单来源快照，直接打开演示售后详情也可还原。 */
    function demoAftersaleOrder(ticketId, orderSource) {
        var match = /^AS-(RT|PX)(\d{15})$/.exec(ticketId || '');
        if (!match) return { appName: '', payRoute: '', orderNo: '' };
        var seq = Math.round((Number(match[2]) - 300000000000000) / 117);
        var app = orderSource === '代采' ? defaultApplications[3] :
            (seq % 3 === 1 ? defaultApplications[2] : (seq % 3 === 2 ? defaultApplications[1] : defaultApplications[0]));
        return {
            appName: app.name,
            payRoute: app === defaultApplications[2] ? '微信' : '汇付',
            orderNo: 'ORD-3212689' + String(200000 + seq).padStart(7, '0')
        };
    }
    global.LFApplicationStore = {
        list: list, logs: logs, save: save, remove: remove, nameFor: nameFor, identifier: identifier, demoAftersaleOrder: demoAftersaleOrder,
        legacyApp: Object.assign({}, defaultApplications[0]),
        legacyMobileApp: Object.assign({}, defaultApplications[1]),
        directApp: Object.assign({}, defaultApplications[2]),
        proxyApp: Object.assign({}, defaultApplications[3])
    };
})(window);
