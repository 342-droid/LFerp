/* 基础设置 · 建档配置
   字段库：可复用的原生字段和衍生字段。
   指标库：保存后才计算的监测值，不进填报表单。
   建档模板：把字段和指标挂到主体、商家档案、人员的新增入口。
   各新增页原有系统字段不在这里重做。 */
(function (global) {
    var KEY = 'lf_archive_schema_v2';
    var GROUPS = ['主体', '档案', '人员'];
    var SCENES = [
        { id: 'subject.store', group: '主体', name: '门店主体', entry: '所有主体 · 新增门店', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.supplier', group: '主体', name: '供应商主体', entry: '所有主体 · 新增供应商', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.warehouse', group: '主体', name: '仓库主体', entry: '所有主体 · 新增仓库', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.trader', group: '主体', name: '贸易商主体', entry: '所有主体 · 新增贸易商', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.provider', group: '主体', name: '服务商主体', entry: '所有主体 · 新增服务商', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'archive.store', group: '档案', name: '门店档案', entry: '商家列表 · 门店档案', sections: ['基础信息', 'RBF联营', '地址与位置', '门店设施', '运营与评估'] },
        { id: 'archive.supplier', group: '档案', name: '供应商档案', entry: '商家列表 · 供应商档案', sections: ['基础信息', '地址与仓库', '结算方式'] },
        { id: 'archive.warehouse', group: '档案', name: '仓库档案', entry: '商家列表 · 仓库档案', sections: ['基础信息', '地址与面积'] },
        { id: 'archive.trader', group: '档案', name: '贸易商档案', entry: '商家列表 · 贸易商档案', sections: ['基础信息', '地址'] },
        { id: 'archive.provider', group: '档案', name: '服务商档案', entry: '商家列表 · 服务商档案', sections: ['基础信息', '地址'] },
        { id: 'people.bd', group: '人员', name: 'BD', entry: '人员中心 · BD', sections: ['基本信息'] },
        { id: 'people.purchaser', group: '人员', name: '采购员', entry: '人员中心 · 采购员', sections: ['基本信息'] },
        { id: 'people.driver', group: '人员', name: '司机', entry: '人员中心 · 司机', sections: ['基本信息'] },
        { id: 'people.anchor', group: '人员', name: '主播', entry: '人员中心 · 主播', sections: ['基本信息'] }
    ];
    var APIS = [
        {
            id: 'license_check',
            name: '证照核验',
            req: [{ id: 'credit_code', name: '统一社会信用代码' }],
            res: [{ id: 'status', name: '核验状态' }, { id: 'company_name', name: '企业名称' }]
        },
        {
            id: 'subject_dup',
            name: '主体查重',
            req: [{ id: 'name', name: '主体名称' }, { id: 'phone', name: '手机号码' }],
            res: [{ id: 'exists', name: '是否已存在' }]
        }
    ];
    var FORM_LABEL = { input: '输入', radio: '单选', check: '多选', file: '文件', widget: '原控件' };
    var ALIAS = { '联系手机号': '手机号码', '店长手机号': '手机号码' };
    /* 现有新增流程。label 对应页面上已经有的控件；fieldId 是后加的自定义字段。 */
    var FLOW = {
        'subject.store': [
            { title: '主体信息', items: [
                { sec: '基础信息' }, { label: '主体名称' },
                { sec: '联系信息' }, { label: '绑定BD' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '证照与结算' }, { materials: true }, { fieldId: 'f_license_end', required: true }
            ] },
            { title: '门店信息', items: [
                { sec: '基础信息' }, { label: '门店名称' }, { label: '门店简称' }, { label: '门店合作类型' }, { label: '门店类型' }, { label: '事业线' }, { label: '品牌名称' }, { label: '业务线' },
                { sec: 'RBF联营' }, { label: '是否申请RBF联营' }, { label: 'RBF等级' }, { label: '门店额度' }, { label: '需求发布次数' }, { label: '保证金是否缴纳' }, { label: '缴纳凭证' },
                { sec: '地址与位置' }, { label: '配送仓库' }, { label: '门店编码' }, { label: '门店地址' }, { label: '详细地址' }, { map: true },
                { sec: '门店设施' }, { label: '门头/场地照' }, { label: '有无冷藏柜' }, { label: '冷藏柜照片' }, { label: '有无冷冻柜' }, { label: '冷冻柜照片' }, { label: '门店面积' }, { label: '门店楼层' }, { label: '店门口口述视频' }, { label: '店内口述视频' },
                { sec: '运营与评估' }, { collapse: '门店经营与认知' }, { collapse: '特殊情况说明' }
            ] }
        ],
        'subject.supplier': [
            { title: '主体信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '供应商别名' },
                { sec: '联系信息' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '证照与结算' }, { materials: true }
            ] },
            { title: '供应商信息', items: [
                { sec: '基础信息' }, { label: '供应商名称' }, { label: '供应商类型' },
                { sec: '地址与仓库' }, { label: '供应商地址' }, { label: '入库仓库' }, { label: '详细地址' }, { map: true },
                { sec: '结算方式' }, { label: '结款方式' }, { label: '结算类型' }, { label: '零售结算策略' }, { label: '零售起算节点' }, { label: '零售结算周期' }, { label: '代采结算策略' }, { label: '代采起算节点' }, { label: '代采结算周期' }
            ] }
        ],
        'subject.warehouse': [
            { title: '主体信息', items: [
                { sec: '基础信息' }, { label: '主体名称' },
                { sec: '联系信息' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '证照与结算' }, { materials: true }
            ] },
            { title: '仓库信息', items: [
                { sec: '基础信息' }, { label: '仓库名称' }, { label: '仓库类型' }, { label: '仓库级别' }, { label: '仓库管理员' },
                { sec: '地址与面积' }, { label: '仓库地址' }, { label: '详细地址' }, { map: true }, { label: '仓库面积（m²）' }
            ] }
        ],
        'subject.trader': [
            { title: '主体信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '主体类型' },
                { sec: '联系信息' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '证照与结算' }, { materials: true }
            ] },
            { title: '贸易商信息', items: [
                { sec: '基础信息' }, { label: '贸易商名称' }, { label: '贸易商简称' }, { label: '牌照类型' }, { label: '业务范围' }, { label: '贸易商状态' },
                { sec: '地址' }, { label: '贸易商地址' }, { label: '详细地址' }, { map: true }
            ] }
        ],
        'subject.provider': [
            { title: '主体信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '主体类型' },
                { sec: '联系信息' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '证照与结算' }, { materials: true }
            ] },
            { title: '服务商信息', items: [
                { sec: '基础信息' }, { label: '服务商名称' }, { label: '服务商简称' }, { label: '服务商类型' }, { label: '服务商状态' },
                { sec: '地址' }, { label: '服务商地址' }, { label: '详细地址' }, { map: true }
            ] }
        ],
        'archive.store': [
            { title: '门店信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '门店名称' }, { label: '门店简称' }, { label: '门店合作类型' }, { label: '门店类型' }, { label: '事业线' }, { label: '品牌名称' }, { label: '业务线' }, { label: '绑定BD' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { fieldId: 'f_rent' }, { fieldId: 'f_area' }, { fieldId: 'f_rent_sqm' },
                { sec: 'RBF联营' }, { label: '是否申请RBF联营' }, { label: 'RBF等级' }, { label: '门店额度' }, { label: '需求发布次数' }, { label: '保证金是否缴纳' }, { label: '缴纳凭证' },
                { sec: '证照与结算' }, { materials: true }
            ] },
            { title: '地址与位置', items: [
                { sec: '地址与位置' }, { label: '配送仓库' }, { label: '门店编码' }, { label: '门店地址' }, { label: '详细地址' }, { map: true }
            ] },
            { title: '门店设施', items: [
                { sec: '门店设施' }, { label: '门头/场地照' }, { label: '有无冷藏柜' }, { label: '冷藏柜照片' }, { label: '有无冷冻柜' }, { label: '冷冻柜照片' }, { label: '门店面积' }, { label: '门店楼层' }, { label: '店门口口述视频' }, { label: '店内口述视频' }
            ] },
            { title: '运营与评估', items: [
                { sec: '运营与评估' }, { collapse: '门店经营与认知' }, { collapse: '特殊情况说明' }
            ] }
        ],
        'archive.supplier': [
            { title: '供应商信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '供应商名称' }, { label: '供应商别名' }, { label: '供应商类型' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '证照与结算' }, { materials: true }
            ] },
            { title: '地址与仓库', items: [
                { sec: '地址与仓库' }, { label: '供应商地址' }, { label: '入库仓库' }, { label: '详细地址' }, { map: true }
            ] },
            { title: '结算方式', items: [
                { sec: '结算方式' }, { label: '结款方式' }, { label: '结算类型' }, { label: '零售结算策略' }, { label: '零售起算节点' }, { label: '零售结算周期' }, { label: '代采结算策略' }, { label: '代采起算节点' }, { label: '代采结算周期' }
            ] }
        ],
        'archive.warehouse': [
            { title: '仓库信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '仓库名称' }, { label: '仓库类型' }, { label: '仓库级别' }, { label: '仓库管理员' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '证照与结算' }, { materials: true }
            ] },
            { title: '地址与面积', items: [
                { sec: '地址与面积' }, { label: '仓库地址' }, { label: '详细地址' }, { map: true }, { label: '仓库面积（m²）' }
            ] }
        ],
        'archive.trader': [
            { title: '贸易商信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '主体类型' }, { label: '贸易商名称' }, { label: '贸易商简称' }, { label: '绑定服务商' }, { label: '牌照类型' }, { label: '业务范围' }, { label: '贸易商状态' }, { label: '联系人姓名' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '地址' }, { label: '贸易商地址' }, { label: '详细地址' }, { map: true }
            ] },
            { title: '证照与结算', items: [ { sec: '证照与结算' }, { materials: true } ] }
        ],
        'archive.provider': [
            { title: '服务商信息', items: [
                { sec: '基础信息' }, { label: '主体名称' }, { label: '主体类型' }, { label: '服务商名称' }, { label: '服务商简称' }, { label: '服务商类型' }, { label: '服务商状态' }, { label: '联系人姓名' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '地址' }, { label: '服务商地址' }, { label: '详细地址' }, { map: true }
            ] },
            { title: '证照与结算', items: [ { sec: '证照与结算' }, { materials: true } ] }
        ],
        'people.bd': [
            { title: '基本信息', items: [
                { sec: '基本信息' }, { label: 'BD姓名' }, { label: 'BD手机' }, { label: '验证码' }, { label: 'BD分类' }, { label: 'BD身份' }, { label: 'BD上级' },
                { fieldId: 'f_city', required: true }
            ] }
        ],
        'people.purchaser': [
            { title: '基本信息', items: [ { sec: '基本信息' }, { label: '采购员姓名' }, { label: '手机号码' }, { label: '验证码' } ] }
        ],
        'people.driver': [
            { title: '基本信息', items: [ { sec: '基本信息' }, { label: '姓名' }, { label: '手机号码' }, { label: '验证码' } ] }
        ],
        'people.anchor': [
            { title: '基本信息', items: [ { sec: '基本信息' }, { label: '姓名' }, { label: '手机号码' }, { label: '验证码' } ] }
        ]
    };

    function itemLabel(item) {
        if (item.label) return item.label;
        if (item.collapse) return item.collapse;
        if (item.materials) return '证照材料';
        if (item.map) return '地图定位';
        return '';
    }

    function syncSceneMeta() {
        SCENES.forEach(function (scene) {
            var flow = FLOW[scene.id] || [];
            scene.steps = flow.map(function (step) { return step.title; });
            var sections = [];
            flow.forEach(function (step) {
                var section = step.title;
                (step.items || []).forEach(function (item) {
                    if (item.sec) section = item.sec;
                    if (sections.indexOf(section) < 0) sections.push(section);
                });
            });
            if (sections.length) scene.sections = sections;
        });
    }
    syncSceneMeta();
    var TYPE_LABEL = { string: '字符串', number: '数值', date: '日期', time: '时间' };
    var MATCHES = ['等于', '不等于', '包含', '不包含', '为空', '不为空'];

    function nowText() {
        var d = new Date();
        function p(n) { return n < 10 ? '0' + n : String(n); }
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }

    function systemFields() {
        var map = {};
        SCENES.forEach(function (scene) {
            (FLOW[scene.id] || []).forEach(function (step) {
                (step.items || []).forEach(function (item) {
                    var label = itemLabel(item);
                    if (!label || item.fieldId) return;
                    var id = 'sys:' + label;
                    if (!map[id]) {
                        var widget = !!(item.materials || item.map || item.collapse);
                        map[id] = {
                            id: id,
                            origin: 'system',
                            kind: 'native',
                            label: label,
                            code: 'sys_' + label,
                            formType: widget ? 'widget' : 'input',
                            dataType: 'string',
                            options: [],
                            desc: '现有新增页上的字段。显示名在字段库改；出现在哪一步、是否必填，在建档模板改。',
                            scopes: [],
                            rule: null,
                            createdAt: '2026-11-30 10:00'
                        };
                    }
                    if (map[id].scopes.indexOf(scene.group) < 0) map[id].scopes.push(scene.group);
                    if (item.materials || item.map || item.collapse) map[id].formType = 'widget';
                });
            });
        });
        return Object.keys(map).map(function (key) { return map[key]; });
    }

    function blankTemplates() {
        return SCENES.map(function (scene) {
            var flow = FLOW[scene.id] || [];
            var section = scene.name;
            var placements = [];
            flow.forEach(function (step, stepIndex) {
                section = step.title;
                (step.items || []).forEach(function (item) {
                    if (item.sec) {
                        section = item.sec;
                        return;
                    }
                    var fieldId = item.fieldId || (itemLabel(item) ? ('sys:' + itemLabel(item)) : '');
                    if (!fieldId) return;
                    placements.push({
                        fieldId: fieldId,
                        step: stepIndex,
                        section: section,
                        required: item.required == null ? null : !!item.required
                    });
                });
            });
            return {
                id: scene.id,
                steps: flow.map(function (step) { return { title: step.title }; }),
                placements: placements,
                metrics: []
            };
        });
    }

    function seed() {
        return {
            version: 2,
            fields: systemFields().concat([
                {
                    id: 'f_license_end',
                    origin: 'custom',
                    kind: 'native',
                    label: '证照到期日',
                    code: 'basic_license_end',
                    formType: 'input',
                    dataType: 'date',
                    options: [],
                    desc: '营业执照或许可证到期日，供临期判断使用。',
                    scopes: ['主体', '档案'],
                    rule: null,
                    createdAt: '2026-11-30 10:00'
                },
                {
                    id: 'f_rent',
                    origin: 'custom',
                    kind: 'native',
                    label: '月租金',
                    code: 'basic_rent',
                    formType: 'input',
                    dataType: 'number',
                    options: [],
                    desc: '',
                    scopes: ['档案'],
                    rule: null,
                    createdAt: '2026-11-30 10:00'
                },
                {
                    id: 'f_area',
                    origin: 'custom',
                    kind: 'native',
                    label: '合同面积',
                    code: 'basic_contract_area',
                    formType: 'input',
                    dataType: 'number',
                    options: [],
                    desc: '',
                    scopes: ['档案'],
                    rule: null,
                    createdAt: '2026-11-30 10:00'
                },
                {
                    id: 'f_city',
                    origin: 'custom',
                    kind: 'native',
                    label: '负责城市',
                    code: 'basic_city',
                    formType: 'input',
                    dataType: 'string',
                    options: [],
                    desc: '',
                    scopes: ['人员'],
                    rule: null,
                    createdAt: '2026-11-30 10:00'
                },
                {
                    id: 'f_rent_sqm',
                    origin: 'custom',
                    kind: 'derived',
                    label: '租金坪效',
                    code: 'complex_rent_sqm',
                    formType: '',
                    dataType: 'number',
                    options: [],
                    desc: '月租金 ÷ 合同面积，从左到右计算。',
                    scopes: ['档案'],
                    rule: {
                        type: 'math',
                        math: [
                            { fieldId: 'f_rent', op: '' },
                            { fieldId: 'f_area', op: '/' }
                        ]
                    },
                    createdAt: '2026-11-30 10:05'
                }
            ]),
            metrics: [
                {
                    id: 'm_license_due',
                    label: '证照是否临期',
                    code: 'metric_license_due',
                    via: 'field',
                    dataType: 'string',
                    desc: '证照到期日距今天不足 30 天为临期。',
                    rule: { type: 'due', fieldId: 'f_license_end', days: 30 },
                    createdAt: '2026-11-30 10:08'
                }
            ],
            templates: blankTemplates()
        };
    }

    function decorateSeed(data) {
        data.templates.forEach(function (tpl) {
            if (tpl.id === 'subject.store') tpl.metrics = ['m_license_due'];
        });
        return data;
    }

    function read() {
        try {
            var raw = global.localStorage.getItem(KEY);
            if (!raw) {
                var fresh = decorateSeed(seed());
                write(fresh);
                return fresh;
            }
            var data = JSON.parse(raw);
            if (!data || data.version !== 2 || !Array.isArray(data.fields) || !Array.isArray(data.metrics)) throw new Error('bad');
            var have = {};
            (data.templates || []).forEach(function (tpl) { if (tpl && tpl.id) have[tpl.id] = tpl; });
            data.templates = SCENES.map(function (scene) {
                var old = have[scene.id] || { id: scene.id, placements: [], metrics: [] };
                old.placements = Array.isArray(old.placements) ? old.placements : [];
                old.metrics = Array.isArray(old.metrics) ? old.metrics : [];
                return old;
            });
            return data;
        } catch (e) {
            var again = decorateSeed(seed());
            write(again);
            return again;
        }
    }

    function write(data) {
        global.localStorage.setItem(KEY, JSON.stringify(data));
    }

    function sceneOf(id) {
        var i;
        for (i = 0; i < SCENES.length; i++) if (SCENES[i].id === id) return SCENES[i];
        return null;
    }

    function fieldOf(id) {
        var data = read();
        var i;
        for (i = 0; i < data.fields.length; i++) if (data.fields[i].id === id) return data.fields[i];
        return null;
    }

    function metricOf(id) {
        var data = read();
        var i;
        for (i = 0; i < data.metrics.length; i++) if (data.metrics[i].id === id) return data.metrics[i];
        return null;
    }

    function templateOf(id) {
        var data = read();
        var i;
        for (i = 0; i < data.templates.length; i++) if (data.templates[i].id === id) return data.templates[i];
        return null;
    }

    function usedBy(fieldId) {
        var data = read();
        var hits = [];
        data.fields.forEach(function (field) {
            if (!field.rule || field.id === fieldId) return;
            var text = JSON.stringify(field.rule);
            if (text.indexOf(fieldId) >= 0) hits.push('衍生字段「' + field.label + '」');
        });
        data.metrics.forEach(function (metric) {
            if (JSON.stringify(metric.rule || {}).indexOf(fieldId) >= 0) hits.push('指标「' + metric.label + '」');
        });
        data.templates.forEach(function (tpl) {
            var scene = sceneOf(tpl.id);
            (tpl.placements || []).forEach(function (row) {
                if (row.fieldId === fieldId) hits.push('建档模板「' + (scene ? scene.name : tpl.id) + '」');
            });
        });
        return hits;
    }

    function metricUsedBy(metricId) {
        var data = read();
        var hits = [];
        data.metrics.forEach(function (metric) {
            if (metric.id === metricId) return;
            if (JSON.stringify(metric.rule || {}).indexOf(metricId) >= 0) hits.push('指标「' + metric.label + '」');
        });
        data.templates.forEach(function (tpl) {
            var scene = sceneOf(tpl.id);
            if ((tpl.metrics || []).indexOf(metricId) >= 0) hits.push('建档模板「' + (scene ? scene.name : tpl.id) + '」');
        });
        return hits;
    }

    function saveField(field) {
        var data = read();
        var i;
        for (i = 0; i < data.fields.length; i++) {
            if (data.fields[i].id === field.id) {
                field.createdAt = data.fields[i].createdAt;
                data.fields[i] = field;
                write(data);
                return;
            }
        }
        if (!field.createdAt) field.createdAt = nowText();
        data.fields.unshift(field);
        write(data);
    }

    function removeField(id) {
        var current = fieldOf(id);
        if (current && current.origin === 'system') return '系统字段不能删除。可在建档模板里把它从新增流程拿掉，或只改显示名。';
        var hits = usedBy(id);
        if (hits.length) return '该字段已被调用，无法删除：' + hits.join('、');
        var data = read();
        data.fields = data.fields.filter(function (field) { return field.id !== id; });
        write(data);
        return '';
    }

    function saveMetric(metric) {
        var data = read();
        var i;
        for (i = 0; i < data.metrics.length; i++) {
            if (data.metrics[i].id === metric.id) {
                metric.createdAt = data.metrics[i].createdAt;
                data.metrics[i] = metric;
                write(data);
                return;
            }
        }
        if (!metric.createdAt) metric.createdAt = nowText();
        data.metrics.unshift(metric);
        write(data);
    }

    function removeMetric(id) {
        var hits = metricUsedBy(id);
        if (hits.length) return '该指标已被调用，无法删除：' + hits.join('、');
        var data = read();
        data.metrics = data.metrics.filter(function (metric) { return metric.id !== id; });
        write(data);
        return '';
    }

    function saveTemplate(tpl) {
        var data = read();
        var i;
        for (i = 0; i < data.templates.length; i++) {
            if (data.templates[i].id === tpl.id) {
                data.templates[i] = tpl;
                write(data);
                return;
            }
        }
    }

    function fieldsForScene(sceneId) {
        var scene = sceneOf(sceneId);
        var tpl = templateOf(sceneId);
        if (!scene || !tpl) return [];
        return (tpl.placements || []).map(function (row) {
            var field = fieldOf(row.fieldId);
            if (!field) return null;
            return { field: field, section: row.section, required: !!row.required };
        }).filter(Boolean);
    }

    function esc(text) {
        return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function controlHtml(field, required, name) {
        var req = required ? ' data-as-required="1"' : '';
        var ph = '请输入' + field.label;
        if (field.kind === 'derived') {
            return '<input class="erp-input" data-as-derived="' + esc(field.id) + '" value="" placeholder="按规则自动生成，不用填写" disabled>';
        }
        if (field.formType === 'file') {
            return '<input type="file" data-as-file="1"' + req + '>';
        }
        if (field.formType === 'radio' || field.formType === 'check') {
            var type = field.formType === 'radio' ? 'radio' : 'checkbox';
            return '<div class="as-options"' + (required ? ' data-as-required="1"' : '') + '>' +
                (field.options || []).map(function (opt) {
                    return '<label><input type="' + type + '" name="' + esc(name) + '" value="' + esc(opt) + '"> ' + esc(opt) + '</label>';
                }).join('') + '</div>';
        }
        var inputType = field.dataType === 'number' ? 'number' : field.dataType === 'date' ? 'date' : field.dataType === 'time' ? 'time' : 'text';
        return '<input class="erp-input" type="' + inputType + '" placeholder="' + esc(ph) + '" data-as-input="' + esc(field.id) + '"' + req + '>';
    }

    function rowHtml(item, mode) {
        var field = item.field;
        var star = item.required && field.kind !== 'derived' ? '<span class="store-form__req">*</span>' : '';
        var control = controlHtml(field, item.required && field.kind !== 'derived', 'as_' + field.id);
        if (mode === 'people') {
            return '<div class="modal-form-group" style="width:100%" data-as-row="1" data-as-section="' + esc(item.section) + '">' +
                '<label>' + star + esc(field.label) + '</label>' +
                '<div class="mdm-people-control">' + control + '</div></div>';
        }
        return '<div class="store-form__row subj-wiz__span" data-as-row="1" data-as-section="' + esc(item.section) + '">' +
            '<div class="store-form__label">' + star + esc(field.label) + '</div>' +
            '<div class="store-form__control">' + control + '</div></div>';
    }

    function groupedHtml(items, mode) {
        var html = '';
        var last = '';
        items.forEach(function (item) {
            if (item.section !== last) {
                last = item.section;
                html += mode === 'people'
                    ? '<div class="modal-form-group" style="width:100%"><label style="font-weight:600">' + esc(item.section) + '</label></div>'
                    : '<div class="subj-wiz__sec subj-wiz__span">' + esc(item.section) + '</div>';
            }
            html += rowHtml(item, mode);
        });
        return html;
    }

    function bindLive(root) {
        function num(id) {
            var input = root.querySelector('[data-as-input="' + id + '"]');
            if (!input) return null;
            var value = Number(input.value);
            return isFinite(value) ? value : null;
        }
        function refresh() {
            root.querySelectorAll('[data-as-derived]').forEach(function (box) {
                var field = fieldOf(box.getAttribute('data-as-derived'));
                if (!field || !field.rule || field.rule.type !== 'math') return;
                var acc = null;
                var ok = true;
                (field.rule.math || []).forEach(function (step, index) {
                    var value = num(step.fieldId);
                    if (value == null) { ok = false; return; }
                    if (index === 0) acc = value;
                    else if (step.op === '+') acc += value;
                    else if (step.op === '-') acc -= value;
                    else if (step.op === '*') acc *= value;
                    else if (step.op === '/' && value) acc = acc / value;
                    else ok = false;
                });
                box.value = ok && acc != null ? String(Math.round(acc * 100) / 100) : '';
            });
        }
        if (!root.getAttribute('data-as-live')) {
            root.setAttribute('data-as-live', '1');
            root.addEventListener('input', refresh);
        }
        refresh();
    }

    function labelText(node) {
        if (!node) return '';
        if (node.classList && node.classList.contains('store-form__collapse')) {
            var title = node.querySelector('.store-form__collapse-title');
            return title ? title.textContent.replace(/\s+/g, '') : '';
        }
        var lab = node.querySelector('.store-form__label') || node.querySelector('label');
        if (!lab) return '';
        return lab.textContent.replace(/\*/g, '').replace(/\s+/g, '').trim();
    }

    function stampWidgets(root) {
        root.querySelectorAll('[data-entry-materials]').forEach(function (node) {
            if (!node.getAttribute('data-as-widget')) node.setAttribute('data-as-widget', 'sys:证照材料');
        });
        root.querySelectorAll('.store-form__row, .modal-form-group, .store-form__collapse').forEach(function (node) {
            if (node.getAttribute('data-as-widget')) return;
            if (node.closest('[data-entry-materials]')) return;
            if (node.querySelector('.store-archive__map-mock')) {
                if (!findWidget(root, 'sys:地图定位')) node.setAttribute('data-as-widget', 'sys:地图定位');
                return;
            }
            var lab = labelText(node);
            if (ALIAS[lab]) lab = ALIAS[lab];
            var id = 'sys:' + lab;
            if (!fieldOf(id)) return;
            if (findWidget(root, id)) return;
            node.setAttribute('data-as-widget', id);
        });
    }

    function findWidget(root, fieldId) {
        var list = root.querySelectorAll('[data-as-widget]');
        var i;
        for (i = 0; i < list.length; i++) {
            if (list[i].getAttribute('data-as-widget') === fieldId) return list[i];
        }
        return null;
    }

    function applyLabelAndRequired(node, field, placement) {
        if (node.classList && node.classList.contains('store-form__collapse')) {
            var title = node.querySelector('.store-form__collapse-title');
            if (title) title.textContent = field.label;
            return;
        }
        var lab = node.querySelector('.store-form__label') || node.querySelector('label');
        var hadStar = !!(lab && (lab.querySelector('.store-form__req, .mdm-people-req, .mdm-bd-req') || lab.textContent.indexOf('*') >= 0));
        var required = placement.required == null ? hadStar : (placement.required === true && field.kind !== 'derived');
        if (lab) {
            var star = required
                ? (node.classList.contains('modal-form-group')
                    ? '<span class="mdm-people-req mdm-bd-req">*</span>'
                    : '<span class="store-form__req">*</span>')
                : '';
            lab.innerHTML = star + field.label;
        }
        node.setAttribute('data-as-required-flag', required ? '1' : '0');
        if (placement.required == null) return;
        var target = null;
        node.querySelectorAll('input, select, textarea').forEach(function (input) {
            if (!target && input.type !== 'hidden') target = input;
        });
        if (placement.required === true) {
            if (target && target.getAttribute('data-as-req-off') === '1') {
                target.setAttribute('data-required-msg', target.getAttribute('data-as-req-backup') || ('请填写' + field.label));
                target.removeAttribute('data-as-req-off');
            } else if (target && !target.getAttribute('data-required-msg') && !target.getAttribute('data-upload-required-msg')) {
                target.setAttribute('data-required-msg', '请填写' + field.label);
            }
        } else {
            node.querySelectorAll('[data-required-msg], [data-upload-required-msg]').forEach(function (input) {
                var key = input.hasAttribute('data-upload-required-msg') ? 'data-upload-required-msg' : 'data-required-msg';
                input.setAttribute('data-as-req-backup', input.getAttribute(key) || '');
                input.removeAttribute(key);
                input.setAttribute('data-as-req-off', '1');
            });
        }
    }

    function widgetNode(root, fieldId) {
        return findWidget(root, fieldId);
    }

    function flowFieldIds(sceneId) {
        var ids = {};
        (FLOW[sceneId] || []).forEach(function (step) {
            (step.items || []).forEach(function (item) {
                var id = item.fieldId || (itemLabel(item) ? ('sys:' + itemLabel(item)) : '');
                if (id) ids[id] = true;
            });
        });
        return ids;
    }

    function paintStepTitles(modal, tpl) {
        var buttons = modal.querySelectorAll('.subj-wiz__step');
        (tpl.steps || []).forEach(function (step, index) {
            var btn = buttons[index];
            if (!btn || !step || !step.title) return;
            var last = btn.lastChild;
            if (last && last.nodeType === 3) last.nodeValue = step.title;
        });
    }

    function layoutWizard(modal, sceneId) {
        if (!modal) return;
        var tpl = templateOf(sceneId);
        if (!tpl) return;
        var panels = modal.querySelectorAll('.subj-wiz__panel');
        if (!panels.length) return;
        var grids = [];
        var i;
        for (i = 0; i < panels.length; i++) grids.push(panels[i].querySelector('.subj-wiz__grid'));
        var sink = modal.querySelector('.subj-wiz__sink');
        var keeps = [];
        grids.forEach(function (grid) {
            if (!grid) return;
            Array.prototype.slice.call(grid.children).forEach(function (child) {
                if (child.classList && child.classList.contains('mdm-biz-tip') && !child.hasAttribute('data-as-mounted')) keeps.push(child);
            });
        });
        modal.querySelectorAll('[data-as-row], [data-as-layout], [data-as-mounted], .subj-wiz__sec').forEach(function (node) {
            node.remove();
        });
        stampWidgets(modal);
        var placed = {};
        var lastSection = {};
        var noteDone = false;
        (tpl.placements || []).forEach(function (placement) {
            var step = placement.step || 0;
            if (step >= grids.length) step = grids.length - 1;
            if (step < 0) step = 0;
            var grid = grids[step];
            var field = fieldOf(placement.fieldId);
            if (!grid || !field) return;
            if (!noteDone) {
                var note = document.createElement('div');
                note.className = 'mdm-biz-tip subj-wiz__span';
                note.setAttribute('data-as-mounted', sceneId);
                note.innerHTML = '本页字段、步骤和必填都来自<strong>基础设置 / 建档配置</strong>。系统原控件仍按原交互填写。';
                grid.appendChild(note);
                noteDone = true;
            }
            if (placement.section && lastSection[step] !== placement.section) {
                var sec = document.createElement('div');
                sec.className = 'subj-wiz__sec';
                sec.setAttribute('data-as-layout', '1');
                sec.textContent = placement.section;
                grid.appendChild(sec);
                lastSection[step] = placement.section;
            }
            var node = widgetNode(modal, placement.fieldId);
            if (node) {
                applyLabelAndRequired(node, field, placement);
                node.style.display = '';
                node.removeAttribute('data-as-off');
                grid.appendChild(node);
                placed[placement.fieldId] = true;
            } else if (field.origin !== 'system') {
                grid.insertAdjacentHTML('beforeend', rowHtml({
                    field: field,
                    section: placement.section,
                    required: placement.required === true
                }, 'wizard'));
                placed[placement.fieldId] = true;
            }
        });
        var inFlow = flowFieldIds(sceneId);
        var extras = [];
        modal.querySelectorAll('[data-as-widget]').forEach(function (node) {
            var id = node.getAttribute('data-as-widget');
            if (placed[id]) return;
            if (!inFlow[id]) {
                if (!node.closest('.subj-wiz__sink')) extras.push(node);
                return;
            }
            node.setAttribute('data-as-off', '1');
            node.setAttribute('data-as-required-flag', '0');
            if (sink) sink.appendChild(node);
            else node.style.display = 'none';
        });
        var lastGrid = grids[grids.length - 1];
        extras.forEach(function (node) {
            node.removeAttribute('data-as-off');
            node.style.display = '';
            if (lastGrid) lastGrid.appendChild(node);
        });
        if (keeps.length && grids[0]) {
            keeps.forEach(function (node) { grids[0].insertBefore(node, grids[0].firstChild); });
        }
        paintStepTitles(modal, tpl);
        bindLive(modal);
    }

    function layoutPeople(form, sceneId) {
        if (!form) return;
        var tpl = templateOf(sceneId);
        if (!tpl) return;
        form.querySelectorAll('[data-as-row], [data-as-layout], [data-as-mounted]').forEach(function (node) { node.remove(); });
        stampWidgets(form);
        var placed = {};
        var note = document.createElement('div');
        note.className = 'mdm-biz-tip';
        note.setAttribute('data-as-mounted', sceneId);
        note.innerHTML = '以下字段来自<strong>基础设置 / 建档配置</strong>，含本页原有字段。';
        form.appendChild(note);
        (tpl.placements || []).forEach(function (placement) {
            var field = fieldOf(placement.fieldId);
            if (!field) return;
            var node = widgetNode(form, placement.fieldId);
            if (node) {
                applyLabelAndRequired(node, field, placement);
                node.style.display = '';
                node.removeAttribute('data-as-off');
                form.appendChild(node);
                placed[placement.fieldId] = true;
            } else if (field.origin !== 'system') {
                form.insertAdjacentHTML('beforeend', rowHtml({
                    field: field,
                    section: placement.section,
                    required: placement.required === true
                }, 'people'));
                placed[placement.fieldId] = true;
            }
        });
        var inFlow = flowFieldIds(sceneId);
        form.querySelectorAll('[data-as-widget]').forEach(function (node) {
            var id = node.getAttribute('data-as-widget');
            if (placed[id] || !inFlow[id]) return;
            node.setAttribute('data-as-off', '1');
            node.setAttribute('data-as-required-flag', '0');
            node.style.display = 'none';
        });
        bindLive(form);
        var footer = form.parentNode && form.parentNode.querySelector('.modal-footer');
        if (footer && !footer.getAttribute('data-as-guard')) {
            footer.setAttribute('data-as-guard', '1');
            footer.addEventListener('click', function (event) {
                var btn = event.target.closest && event.target.closest('button');
                if (!btn || btn.className.indexOf('primary') < 0) return;
                if (!validateHost(form)) {
                    event.preventDefault();
                    event.stopPropagation();
                }
            }, true);
        }
    }

    function mountWizard(grid, sceneId) {
        if (!grid || grid.querySelector('[data-as-mounted]')) return;
        var items = fieldsForScene(sceneId);
        if (!items.length) return;
        var note = document.createElement('div');
        note.className = 'mdm-biz-tip subj-wiz__span';
        note.setAttribute('data-as-mounted', sceneId);
        note.innerHTML = '以下字段来自<strong>基础设置 / 建档配置</strong>，挂在本步末尾。系统原字段仍按原位置填写。';
        grid.appendChild(note);
        var wrap = document.createElement('div');
        wrap.innerHTML = groupedHtml(items, 'wizard');
        while (wrap.firstChild) grid.appendChild(wrap.firstChild);
        bindLive(grid);
    }

    function mountPeople(form, sceneId) {
        layoutPeople(form, sceneId);
    }

    function validateHost(root) {
        if (!root) return true;
        root.querySelectorAll('[data-as-err]').forEach(function (node) { node.remove(); });
        var ok = true;
        var wizardPanel = root.classList && root.classList.contains('subj-wiz__panel');
        if (!wizardPanel) root.querySelectorAll('[data-as-required-flag="1"]').forEach(function (row) {
            if (row.getAttribute('data-as-row') === '1') return;
            if (row.style && row.style.display === 'none') return;
            if (row.getAttribute('data-as-off') === '1') return;
            var input = null;
            row.querySelectorAll('input, select, textarea').forEach(function (node) {
                if (!input && node.type !== 'hidden' && !node.disabled) input = node;
            });
            if (!input || String(input.value || '').trim()) return;
            ok = false;
            row.classList.add('is-error');
            var tip = document.createElement('div');
            tip.className = 'subj-wiz__err';
            tip.setAttribute('data-as-err', '1');
            tip.textContent = '请填写' + ((row.querySelector('label, .store-form__label') || {}).textContent || '').replace(/\*/g, '').trim();
            var host = row.querySelector('.mdm-people-control, .store-form__control, .mdm-bd-control') || row;
            host.appendChild(tip);
        });
        root.querySelectorAll('[data-as-required="1"]').forEach(function (node) {
            var row = node.closest('[data-as-row]') || node.parentNode;
            if (row && row.style && row.style.display === 'none') return;
            var empty = false;
            if (node.getAttribute('data-as-file') === '1' || node.type === 'file') empty = !node.files || !node.files.length;
            else if (node.classList && node.classList.contains('as-options')) empty = !node.querySelector('input:checked');
            else empty = !String(node.value || '').trim();
            if (!empty) return;
            ok = false;
            if (row) row.classList.add('is-error');
            var tip = document.createElement('div');
            tip.className = 'subj-wiz__err';
            tip.setAttribute('data-as-err', '1');
            tip.textContent = '请填写' + ((row && row.querySelector('label, .store-form__label') || {}).textContent || '').replace(/\*/g, '').trim();
            var host = (row && row.querySelector('.mdm-people-control, .store-form__control')) || row || root;
            host.appendChild(tip);
        });
        if (!ok && typeof global.showToast === 'function') global.showToast('请先补全建档配置里的必填字段', 'error');
        return ok;
    }

    global.LfArchiveSchema = {
        groups: GROUPS,
        scenes: SCENES,
        apis: APIS,
        matches: MATCHES,
        formLabel: FORM_LABEL,
        typeLabel: TYPE_LABEL,
        read: read,
        sceneOf: sceneOf,
        fieldOf: fieldOf,
        metricOf: metricOf,
        templateOf: templateOf,
        saveField: saveField,
        removeField: removeField,
        saveMetric: saveMetric,
        removeMetric: removeMetric,
        saveTemplate: saveTemplate,
        fieldsForScene: fieldsForScene,
        mountWizard: mountWizard,
        mountPeople: mountPeople,
        layoutWizard: layoutWizard,
        layoutPeople: layoutPeople,
        validateHost: validateHost,
        reset: function () {
            write(decorateSeed(seed()));
        }
    };
})(window);
