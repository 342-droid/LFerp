/* 基础设置 · 建档配置
   字段库：可复用的原生字段和衍生字段。系统字段只改显示名，控件沿用新增页上的原控件。
   保存后提醒写在字段上：未填写提示必填。日期提前 30 天只提示临期，不拦截；过了日期提示已过期，并拦住下一步和保存。
   建档模板：把字段和列表筛选挂到主体、入驻审核、商家档案、人员入口。入驻审核按门店、供应商、贸易商、服务商分开配。
   系统控件第一次按原标签对上后，把字段编号写在控件上，之后只认编号。 */
(function (global) {
    var KEY = 'lf_archive_schema_v2';
    var GROUPS = ['主体', '入驻审核', '档案', '人员'];
    var SCENES = [
        { id: 'subject.store', group: '主体', name: '门店主体', entry: '所有主体 · 新增门店', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.supplier', group: '主体', name: '供应商主体', entry: '所有主体 · 新增供应商', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.warehouse', group: '主体', name: '仓库主体', entry: '所有主体 · 新增仓库', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.trader', group: '主体', name: '贸易商主体', entry: '所有主体 · 新增贸易商', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'subject.provider', group: '主体', name: '服务商主体', entry: '所有主体 · 新增服务商', sections: ['基础信息', '联系信息', '证照与结算'] },
        { id: 'audit.store', group: '入驻审核', name: '门店入驻审核', entry: '审核中心 · 入驻审核（门店）', sections: ['主体字段', '门店档案字段', 'RBF联营', '地址与场地', '老板 / 联系人', '加盟店资料'] },
        { id: 'audit.supplier', group: '入驻审核', name: '供应商入驻审核', entry: '审核中心 · 入驻审核（供应商）', sections: ['供应商商家字段'] },
        { id: 'audit.trader', group: '入驻审核', name: '贸易商入驻审核', entry: '审核中心 · 入驻审核（贸易商）', sections: ['贸易商商家字段'] },
        { id: 'audit.provider', group: '入驻审核', name: '服务商入驻审核', entry: '审核中心 · 入驻审核（服务商）', sections: ['服务商商家字段'] },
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
    /* 各业务伙伴列表现有筛选项。模板里可显隐、排序，也可把已挂字段加成筛选项。五个主体入口共用所有主体列表。 */
    var LIST_PAGES = {
        'mdm_party_all': 'subject.store',
        'mdm_archive_store': 'archive.store',
        'mdm_archive_supplier': 'archive.supplier',
        'mdm_archive_warehouse': 'archive.warehouse',
        'mdm_archive_trader': 'archive.trader',
        'mdm_archive_provider': 'archive.provider',
        'mdm_people_bd': 'people.bd',
        'mdm_people_purchaser': 'people.purchaser',
        'mdm_people_driver': 'people.driver',
        'mdm_people_anchor': 'people.anchor'
    };
    var LIST_FILTERS = {
        subject: [
            { id: 'qSubjectName', label: '商家名称', sysName: '主体名称' },
            { id: 'qStatus', label: '商家状态' }
        ],
        'archive.store': [
            { id: 'qStoreCode', label: '门店编码', sysName: '门店编码' },
            { id: 'qSubjectName', label: '主体名称', sysName: '主体名称' },
            { id: 'qStoreName', label: '门店名称', sysName: '门店名称' },
            { id: 'qStoreOpStatus', label: '运营状态' },
            { id: 'qStoreOnboardStatus', label: '进件状态' },
            { id: 'qStoreContractStatus', label: '合同签署状态' },
            { id: 'qStoreCommerceStatus', label: '经营限制状态' },
            { id: 'qStoreBalancePay', label: '余额支付' },
            { id: 'qStoreSplit', label: '分账服务' },
            { id: 'qStoreStatus', label: '门店状态' },
            { id: 'qStoreServiceStatus', label: '业务启停' }
        ],
        'archive.supplier': [
            { id: 'qSubjectName', label: '主体名称', sysName: '主体名称' },
            { id: 'qResourceName', label: '供应商名称', sysName: '供应商名称' },
            { id: 'qSupOnboardStatus', label: '进件状态' },
            { id: 'qSupContractStatus', label: '合同签署状态' },
            { id: 'qSupBalancePay', label: '余额支付' },
            { id: 'qResStatus', label: '供应商状态' }
        ],
        'archive.warehouse': [
            { id: 'qSubjectName', label: '主体名称', sysName: '主体名称' },
            { id: 'qResourceName', label: '仓库名称', sysName: '仓库名称' },
            { id: 'qWhType', label: '仓库级别', sysName: '仓库级别' },
            { id: 'qWhStatus', label: '状态' }
        ],
        'archive.trader': [
            { id: 'qTraderBoundProvider', label: '绑定服务商', sysName: '绑定服务商' },
            { id: 'qTraderContact', label: '联系人姓名', sysName: '联系人' },
            { id: 'qTraderPhone', label: '联系人手机号', sysName: '手机号码' },
            { id: 'qResourceName', label: '贸易商名称', sysName: '贸易商名称' },
            { id: 'qTraderOnboardStatus', label: '进件状态' },
            { id: 'qResStatus', label: '贸易商状态', sysName: '贸易商状态' }
        ],
        'archive.provider': [
            { id: 'qProviderType', label: '服务商类型', sysName: '服务商类型' },
            { id: 'qProviderContact', label: '联系人姓名', sysName: '联系人' },
            { id: 'qProviderPhone', label: '联系人手机号', sysName: '手机号码' },
            { id: 'qResourceName', label: '服务商名称', sysName: '服务商名称' },
            { id: 'qProviderOnboardStatus', label: '进件状态' },
            { id: 'qResStatus', label: '服务商状态', sysName: '服务商状态' }
        ],
        'people.bd': [
            { id: 'qPersonName', label: 'BD姓名', sysName: 'BD姓名' },
            { id: 'qPhone', label: '手机号码', sysName: '手机号码' },
            { id: 'qBdCategory', label: 'BD分类', sysName: 'BD分类' },
            { id: 'qBdIdentity', label: 'BD身份', sysName: 'BD身份' },
            { id: 'qEnabled', label: '状态' }
        ],
        'people.purchaser': [
            { id: 'qPersonName', label: '采购员姓名', sysName: '采购员姓名' },
            { id: 'qPhone', label: '手机号码', sysName: '手机号码' },
            { id: 'qEnabled', label: '状态' }
        ],
        'people.driver': [
            { id: 'qPersonName', label: '姓名', sysName: '姓名' },
            { id: 'qPhone', label: '手机号码', sysName: '手机号码' },
            { id: 'qDept', label: '所属车队' },
            { id: 'qJobStatus', label: '岗位状态' },
            { id: 'qEnabled', label: '状态' }
        ],
        'people.anchor': [
            { id: 'qPersonName', label: '姓名', sysName: '姓名' },
            { id: 'qPhone', label: '手机号码', sysName: '手机号码' },
            { id: 'qDept', label: '所属组别' },
            { id: 'qJobStatus', label: '岗位状态' },
            { id: 'qEnabled', label: '状态' }
        ]
    };
    /* 各列表当前的数据列，不含序号和操作。操作列固定留在最后。 */
    var LIST_COLUMNS = {
        subject: ['商家ID', '商家名称', '绑定BD名称', '商家类型', '商家联系人', '商家手机号码', '商家登录账号', '创建时间', '最后操作人', '商家状态'],
        'archive.store': ['门店编码', '主体名称', '门店名称', '门店合作类型', '门店类型', '绑定BD', '联系人', '手机号码', '配送仓库', '运营状态', '营业时间', '进件状态', '余额支付', '结算类型', '门店状态', '创建时间'],
        'archive.supplier': ['供应商ID', '主体名称', '供应商名称', '供应商别名', '供应商地址', '供应商详细地址', '供应商类型', '负责人姓名', '手机号码', '创建时间', '供应商商品数量', '结算信息', '可提现手机号', '配送方式', '进件状态', '余额支付', '供应商状态'],
        'archive.warehouse': ['仓库编号', '主体名称', '仓库名称', '仓库类型', '仓库级别', '仓库管理员', '手机号码', '可提现手机号', '仓库位置', '仓库面积', '创建时间', '状态'],
        'archive.trader': ['贸易商名称', '贸易商简称', '贸易商地址', '贸易商详细地址', '绑定服务商', '联系人姓名', '手机号码', '进件渠道', '进件状态', '余额支付', '贸易商状态', '创建人', '创建时间', '更新人', '更新时间'],
        'archive.provider': ['服务商名称', '服务商简称', '服务商地址', '服务商详细地址', '服务商类型', '联系人姓名', '手机号码', '进件渠道', '进件状态', '余额支付', '服务商状态', '创建人', '创建时间', '更新人', '更新时间'],
        'people.bd': ['BD推广员ID', 'BD姓名', '手机号码', 'BD分类', 'BD身份', 'BD上级', '推广门店数量', '总分佣金额', '总提现金额', '结算信息', '可提现手机号', '创建时间', '状态'],
        'people.purchaser': ['采购员ID', '采购员姓名', '手机号码', '关联组织', '创建时间', '状态'],
        'people.driver': ['司机ID', '姓名', '手机号码', '所属车队', '岗位状态', '绑定组织', '可提现手机号', '最近更新', '状态'],
        'people.anchor': ['主播ID', '姓名', '手机号码', '所属组别', '岗位状态', '绑定组织', '可提现手机号', '最近更新', '状态']
    };
    /* 请求参数是接口自己的固定清单。required 缺省时第一项必填，其余可选。页面按清单逐行带出。 */
    var APIS = [
        {
            id: 'license_check',
            name: '证照核验',
            req: [{ id: 'credit_code', name: '统一社会信用代码', required: true }],
            res: [{ id: 'status', name: '核验状态' }, { id: 'company_name', name: '企业名称' }]
        },
        {
            id: 'subject_dup',
            name: '主体查重',
            req: [
                { id: 'name', name: '主体名称', required: true },
                { id: 'phone', name: '手机号码', required: false }
            ],
            res: [{ id: 'exists', name: '是否已存在' }]
        }
    ];
    var FORM_LABEL = {
        input: '输入',
        date: '日期选择',
        time: '时间选择',
        datetime: '日期时间',
        radio: '单选',
        check: '多选',
        file: '文件',
        select: '下拉',
        upload: '上传',
        sms: '验证码',
        widget: '整块原控件'
    };
    /* 系统字段的控件种类只作说明。页面上仍是原来的下拉、上传、验证码和整块控件，不能在字段库里改成别的控件。 */
    var SYSTEM_CONTROL = {
        '验证码': 'sms',
        '绑定BD': 'select',
        '门店合作类型': 'select',
        '门店类型': 'select',
        '事业线': 'select',
        '品牌名称': 'select',
        '业务线': 'select',
        '是否申请RBF联营': 'select',
        'RBF等级': 'select',
        '保证金是否缴纳': 'select',
        '缴纳凭证': 'upload',
        '配送仓库': 'select',
        '有无冷藏柜': 'select',
        '冷藏柜照片': 'upload',
        '有无冷冻柜': 'select',
        '冷冻柜照片': 'upload',
        '门头/场地照': 'upload',
        '店门口口述视频': 'upload',
        '店内口述视频': 'upload',
        '供应商类型': 'select',
        '结款方式': 'select',
        '结算类型': 'select',
        '零售结算策略': 'select',
        '零售起算节点': 'select',
        '零售结算周期': 'select',
        '代采结算策略': 'select',
        '代采起算节点': 'select',
        '代采结算周期': 'select',
        '入库仓库': 'select',
        '仓库类型': 'select',
        '仓库级别': 'select',
        '仓库管理员': 'select',
        '主体类型': 'select',
        '牌照类型': 'select',
        '业务范围': 'select',
        '贸易商状态': 'select',
        '绑定服务商': 'select',
        '服务商类型': 'select',
        '服务商状态': 'select',
        'BD分类': 'select',
        'BD身份': 'select',
        'BD上级': 'select'
    };
    /* 业务伙伴现有：上游枚举决定下游是否出现。模板排版后仍按这张表带出。 */
    var SYSTEM_ENUM = {
        'sys:是否申请RBF联营': ['是', '否'],
        'sys:保证金是否缴纳': ['是', '否'],
        'sys:有无冷藏柜': ['有', '无'],
        'sys:有无冷冻柜': ['有', '无'],
        'sys:门店合作类型': ['加盟店', '联营店', '直营店'],
        'sys:零售结算策略': ['跟随平台', '独立配置'],
        'sys:代采结算策略': ['跟随平台', '独立配置']
    };
    function dependWhen(fieldId, values) {
        return { all: [{ fieldId: fieldId, values: values }] };
    }
    var SYSTEM_DEPEND = {};
    ['RBF等级', '门店额度', '需求发布次数', '保证金是否缴纳'].forEach(function (name) {
        SYSTEM_DEPEND['sys:' + name] = dependWhen('sys:是否申请RBF联营', ['是']);
    });
    SYSTEM_DEPEND['sys:缴纳凭证'] = {
        all: [
            { fieldId: 'sys:是否申请RBF联营', values: ['是'] },
            { fieldId: 'sys:保证金是否缴纳', values: ['是'] }
        ],
        fieldId: 'sys:保证金是否缴纳',
        values: ['是']
    };
    SYSTEM_DEPEND['sys:冷藏柜照片'] = dependWhen('sys:有无冷藏柜', ['有']);
    SYSTEM_DEPEND['sys:冷冻柜照片'] = dependWhen('sys:有无冷冻柜', ['有']);
    ['门店面积', '门店楼层', '店门口口述视频', '店内口述视频', '门店经营与认知', '特殊情况说明'].forEach(function (name) {
        SYSTEM_DEPEND['sys:' + name] = dependWhen('sys:门店合作类型', ['franchise', 'joint', 'direct', '加盟店', '联营店', '直营店']);
    });
    SYSTEM_DEPEND['sys:零售起算节点'] = dependWhen('sys:零售结算策略', ['override', '独立配置']);
    SYSTEM_DEPEND['sys:零售结算周期'] = dependWhen('sys:零售结算策略', ['override', '独立配置']);
    SYSTEM_DEPEND['sys:代采起算节点'] = dependWhen('sys:代采结算策略', ['override', '独立配置']);
    SYSTEM_DEPEND['sys:代采结算周期'] = dependWhen('sys:代采结算策略', ['override', '独立配置']);
    var NAME_LABELS = ['主体名称', '门店名称', '供应商名称', '仓库名称', '贸易商名称', '服务商名称', 'BD姓名', '采购员姓名', '姓名'];
    var SNAP_KEY = 'lf_archive_metric_snap_v1';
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
        'audit.store': [
            { title: '入驻资料', items: [
                { sec: '主体字段' }, { label: '主体名称' }, { label: '绑定BD' }, { label: '主体类型' }, { materials: true },
                { sec: '门店档案字段' }, { label: '门店编码' }, { label: '门店名称' }, { label: '门店简称' }, { label: '门店合作类型' }, { label: '门店类型' }, { label: '事业线' }, { label: '品牌名称' }, { label: '业务线' },
                { sec: 'RBF联营' }, { label: '是否申请RBF联营' }, { label: 'RBF等级' }, { label: '门店额度' }, { label: '需求发布次数' }, { label: '保证金是否缴纳' }, { label: '缴纳凭证' },
                { sec: '地址与场地' }, { label: '配送仓库' }, { label: '详细地址' }, { label: '门头/场地照' }, { label: '有无冷藏柜' }, { label: '冷藏柜照片' }, { label: '有无冷冻柜' }, { label: '冷冻柜照片' },
                { sec: '老板 / 联系人' }, { label: '联系人' }, { label: '手机号码' }, { label: '验证码' },
                { sec: '加盟店资料' }, { label: '门店楼层' }, { label: '店门口口述视频' }, { label: '店内口述视频' }, { collapse: '特殊情况说明' }
            ] }
        ],
        'audit.supplier': [
            { title: '入驻资料', items: [
                { sec: '供应商商家字段' }, { label: '主体名称' }, { label: '主体类型' }, { materials: true }, { label: '联系人' }, { label: '手机号码' }
            ] }
        ],
        'audit.trader': [
            { title: '入驻资料', items: [
                { sec: '贸易商商家字段' }, { label: '主体名称' }, { label: '主体类型' }, { materials: true }, { label: '门店名称' }, { label: '联系人' }, { label: '手机号码' }
            ] }
        ],
        'audit.provider': [
            { title: '入驻资料', items: [
                { sec: '服务商商家字段' }, { label: '主体名称' }, { label: '主体类型' }, { materials: true }, { label: '门店名称' }, { label: '联系人' }, { label: '手机号码' }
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
    var TYPE_LABEL = { string: '字符串', int: '整数', float: '小数', number: '小数', date: '日期', time: '时间', datetime: '日期时间' };
    var MATCHES = ['等于', '不等于', '包含', '不包含', '为空', '不为空'];

    function isNumericType(type) {
        return type === 'int' || type === 'float' || type === 'number';
    }

    function formatNumeric(value, dataType) {
        if (value == null || !isFinite(value)) return '';
        if (dataType === 'int') return String(Math.round(value));
        return String(Math.round(value * 100) / 100);
    }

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
                            formType: widget ? 'widget' : (SYSTEM_CONTROL[label] || 'input'),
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
                notices: defaultNotices(scene.id),
                metrics: [],
                filters: defaultFilters(scene.id),
                columns: defaultColumns(scene.id)
            };
        });
    }

    function seedTips() {
        return [
            {
                id: 'tip_contract',
                text: '所填信息为合同签约的控件填充字段，请谨慎填写！',
                strong: '请谨慎填写',
                createdAt: '2026-11-30 10:00'
            },
            {
                id: 'tip_first_store',
                text: '以下为首个门店，和主体一起提交。这里只填这家实际业务自己的信息，创建后只在门店档案查看和编辑。联系人、手机取上方主体信息。营业执照、法人身份证、法人实名电话、整套结算信息写在下方主体资料里，保存后可在主体详情修改，并默认同步到这一家。',
                strong: '首个门店',
                createdAt: '2026-11-30 10:00'
            },
            {
                id: 'tip_first_supplier',
                text: '以下为首个供应商，和主体一起提交。这里只填这家实际业务自己的信息，创建后只在供应商档案查看和编辑。联系人、手机取上方主体信息。营业执照、法人身份证、法人实名电话、整套结算信息写在下方主体资料里，保存后可在主体详情修改，并默认同步到这一家。',
                strong: '首个供应商',
                createdAt: '2026-11-30 10:00'
            }
        ];
    }

    function defaultNotices(sceneId) {
        if (String(sceneId || '').indexOf('subject.') !== 0) return [];
        var list = [{
            id: 'n_contract',
            step: 0,
            text: '所填信息为合同签约的控件填充字段，请谨慎填写！',
            strong: '请谨慎填写',
            hidden: false
        }];
        if (sceneId === 'subject.store') {
            list.push({
                id: 'n_first_store',
                step: 1,
                text: '以下为首个门店，和主体一起提交。这里只填这家实际业务自己的信息，创建后只在门店档案查看和编辑。联系人、手机取上方主体信息。营业执照、法人身份证、法人实名电话、整套结算信息写在下方主体资料里，保存后可在主体详情修改，并默认同步到这一家。',
                strong: '首个门店',
                hidden: false
            });
        }
        if (sceneId === 'subject.supplier') {
            list.push({
                id: 'n_first_supplier',
                step: 1,
                text: '以下为首个供应商，和主体一起提交。这里只填这家实际业务自己的信息，创建后只在供应商档案查看和编辑。联系人、手机取上方主体信息。营业执照、法人身份证、法人实名电话、整套结算信息写在下方主体资料里，保存后可在主体详情修改，并默认同步到这一家。',
                strong: '首个供应商',
                hidden: false
            });
        }
        return list;
    }

    function inlineNotice(notice, catalog) {
        if (!notice) return null;
        if (notice.text != null && notice.id && !notice.tipId) {
            return {
                id: notice.id,
                step: notice.step || 0,
                text: String(notice.text || ''),
                strong: String(notice.strong || ''),
                hidden: !!notice.hidden
            };
        }
        var tip = notice.tipId && catalog ? catalog[notice.tipId] : null;
        return {
            id: notice.id || notice.tipId || ('n_' + String(notice.step || 0) + '_' + String((notice.text || '').length)),
            step: notice.step || 0,
            text: String(notice.text || (tip && tip.text) || ''),
            strong: String(notice.strong || (tip && tip.strong) || ''),
            hidden: !!notice.hidden
        };
    }

    function listKeyOf(sceneId) {
        return String(sceneId || '').indexOf('subject.') === 0 ? 'subject' : sceneId;
    }

    function sysFiltersOf(sceneId) {
        return (LIST_FILTERS[listKeyOf(sceneId)] || []).map(function (item) {
            return { id: item.id, label: item.label, sysName: item.sysName || '', kind: 'sys' };
        });
    }

    function defaultFilters(sceneId) {
        return sysFiltersOf(sceneId).map(function (item) {
            return { id: item.id, kind: 'sys' };
        });
    }

    function sysColumnsOf(sceneId) {
        return (LIST_COLUMNS[listKeyOf(sceneId)] || []).map(function (label) {
            return { id: 'col:' + label, label: label, kind: 'sys' };
        });
    }

    function defaultColumns(sceneId) {
        return sysColumnsOf(sceneId).map(function (item) {
            return { id: item.id, kind: 'sys' };
        });
    }

    function columnsOf(sceneId) {
        var tpl = templateOf(sceneId);
        if (tpl && Array.isArray(tpl.columns)) return tpl.columns;
        return defaultColumns(sceneId);
    }

    function columnLabel(sceneId, row) {
        if (!row) return '';
        if (row.kind === 'field') {
            var field = fieldOf(row.id);
            return field ? field.label : row.id;
        }
        var list = sysColumnsOf(sceneId);
        var i;
        for (i = 0; i < list.length; i++) {
            if (list[i].id === row.id) return list[i].label;
        }
        return String(row.id || '').replace(/^col:/, '');
    }

    function listPageLabel(sceneId) {
        if (listKeyOf(sceneId) === 'subject') return '所有主体列表（五个主体入口共用）';
        var scene = sceneOf(sceneId);
        return scene ? (scene.entry.split(' · ')[0] + ' · ' + scene.name + '列表') : '列表';
    }

    function shareSubjectFilters(data, preferId) {
        if (!preferId || String(preferId).indexOf('subject.') !== 0) return;
        var shared = null;
        (data.templates || []).forEach(function (tpl) {
            if (tpl.id === preferId && Array.isArray(tpl.filters)) shared = tpl.filters;
        });
        if (shared) {
            var copy = JSON.parse(JSON.stringify(shared));
            (data.templates || []).forEach(function (tpl) {
                if (String(tpl.id).indexOf('subject.') === 0) tpl.filters = JSON.parse(JSON.stringify(copy));
            });
        }
        var sharedCols = null;
        (data.templates || []).forEach(function (tpl) {
            if (tpl.id === preferId && Array.isArray(tpl.columns)) sharedCols = tpl.columns;
        });
        if (!sharedCols) return;
        var colCopy = JSON.parse(JSON.stringify(sharedCols));
        (data.templates || []).forEach(function (tpl) {
            if (String(tpl.id).indexOf('subject.') === 0) tpl.columns = JSON.parse(JSON.stringify(colCopy));
        });
    }

    function repairSubjectFilters(tpl) {
        if (!tpl || String(tpl.id).indexOf('subject.') !== 0 || !Array.isArray(tpl.filters)) return;
        var own = {};
        sysFiltersOf('subject').forEach(function (item) { own[item.id] = true; });
        var foreign = false;
        tpl.filters.forEach(function (row) {
            if (row.kind === 'field') return;
            if (row.id && !own[row.id]) foreign = true;
        });
        if (foreign) tpl.filters = defaultFilters(tpl.id);
    }

    function filtersOf(sceneId) {
        var tpl = templateOf(sceneId);
        if (tpl && Array.isArray(tpl.filters)) return tpl.filters;
        return defaultFilters(sceneId);
    }

    function filterLabel(sceneId, row) {
        if (!row) return '';
        if (row.kind === 'field') {
            var field = fieldOf(row.id);
            return field ? field.label : row.id;
        }
        var i;
        var list = sysFiltersOf(sceneId);
        for (i = 0; i < list.length; i++) {
            if (list[i].id === row.id) {
                if (list[i].sysName) {
                    var sys = fieldOf('sys:' + list[i].sysName);
                    if (sys) return sys.label;
                }
                return list[i].label;
            }
        }
        return row.id;
    }

    function seed() {
        return {
            version: 2,
            tips: seedTips(),
            fields: systemFields().concat([
                {
                    id: 'f_license_end',
                    origin: 'custom',
                    kind: 'native',
                    label: '证照到期日',
                    code: 'basic_license_end',
                    formType: 'date',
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
                    dataType: 'float',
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
                    dataType: 'float',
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
                    dataType: 'float',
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
                    desc: '进入提前天数提示证照已临期，过了到期日提示证照已过期。',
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
        data.fields.forEach(function (field) {
            if (field.id !== 'f_license_end') return;
            field.remindDue = true;
            field.dueDays = 30;
            field.dueLabel = '证照是否临期';
        });
        return data;
    }

    function read() {
        try {
            var raw = global.localStorage.getItem(KEY);
            if (!raw) {
                var fresh = decorateSeed(seed());
                ensureSubjectArchiveLinks(fresh.templates);
                ensureAuditSourceLinks(fresh);
                write(fresh);
                return fresh;
            }
            var data = JSON.parse(raw);
            if (!data || data.version !== 2 || !Array.isArray(data.fields) || !Array.isArray(data.metrics)) throw new Error('bad');
            var have = {};
            var repaired = false;
            (data.templates || []).forEach(function (tpl) { if (tpl && tpl.id) have[tpl.id] = tpl; });
            var blanks = {};
            blankTemplates().forEach(function (tpl) { blanks[tpl.id] = tpl; });
            data.templates = SCENES.map(function (scene) {
                var old = have[scene.id];
                if (!old) {
                    repaired = true;
                    return blanks[scene.id];
                }
                old.placements = Array.isArray(old.placements) ? old.placements : [];
                old.metrics = Array.isArray(old.metrics) ? old.metrics : [];
                return old;
            });
            var catalog = {};
            systemFields().forEach(function (field) { catalog[field.id] = field; });
            data.fields.forEach(function (field) {
                if (field.origin === 'system' && catalog[field.id]) {
                    field.formType = catalog[field.id].formType;
                    var nextScopes = field.scopes || [];
                    (catalog[field.id].scopes || []).forEach(function (scope) {
                        if (nextScopes.indexOf(scope) < 0) {
                            nextScopes.push(scope);
                            repaired = true;
                        }
                    });
                    field.scopes = nextScopes;
                }
                if (field.origin === 'system' && SYSTEM_DEPEND[field.id]) field.depend = SYSTEM_DEPEND[field.id];
                if (field.dataType === 'number') {
                    field.dataType = 'float';
                    repaired = true;
                }
                if (field.optionLinks) {
                    delete field.optionLinks;
                    repaired = true;
                }
                if (field.origin !== 'system' && field.kind === 'native') {
                    if (field.dataType === 'date' && (!field.formType || field.formType === 'input')) field.formType = 'date';
                    if (field.dataType === 'time' && (!field.formType || field.formType === 'input')) field.formType = 'time';
                    if (field.dataType === 'datetime' && (!field.formType || field.formType === 'input')) field.formType = 'datetime';
                }
            });
            (data.metrics || []).forEach(function (metric) {
                if (metric.dataType === 'number') {
                    metric.dataType = 'float';
                    repaired = true;
                }
                var rule = metric.rule || {};
                if (!rule.fieldId) return;
                var field = null;
                data.fields.forEach(function (item) { if (item.id === rule.fieldId) field = item; });
                if (!field) return;
                if (rule.type === 'empty' && field.remindRequired == null) {
                    field.remindRequired = true;
                    repaired = true;
                }
                if (rule.type === 'due' && field.remindDue == null) {
                    field.remindDue = true;
                    field.dueDays = Number(rule.days) || 30;
                    field.dueLabel = metric.label || '';
                    repaired = true;
                }
            });
            (data.templates || []).forEach(function (tpl) {
                (tpl.placements || []).forEach(function (row) {
                    if (!row || row.required !== true) return;
                    var placed = null;
                    data.fields.forEach(function (item) { if (item.id === row.fieldId) placed = item; });
                    if (placed && placed.remindRequired == null && placed.kind !== 'derived') {
                        placed.remindRequired = true;
                        repaired = true;
                    }
                });
            });
            if (!Array.isArray(data.tips)) data.tips = seedTips();
            var tipCatalog = {};
            (data.tips || []).concat(seedTips()).forEach(function (tip) {
                if (tip && tip.id) tipCatalog[tip.id] = tip;
            });
            data.templates.forEach(function (tpl) {
                if (!Array.isArray(tpl.notices)) tpl.notices = defaultNotices(tpl.id);
                var beforeNotice = JSON.stringify(tpl.notices || []);
                tpl.notices = (tpl.notices || []).map(function (notice) {
                    return inlineNotice(notice, tipCatalog);
                }).filter(Boolean);
                if (JSON.stringify(tpl.notices) !== beforeNotice) repaired = true;
                if (!Array.isArray(tpl.filters)) tpl.filters = defaultFilters(tpl.id);
                var before = JSON.stringify(tpl.filters || []);
                repairSubjectFilters(tpl);
                if (JSON.stringify(tpl.filters || []) !== before) repaired = true;
                if (!Array.isArray(tpl.columns)) {
                    tpl.columns = defaultColumns(tpl.id);
                    repaired = true;
                }
            });
            if (ensureSubjectArchiveLinks(data.templates)) repaired = true;
            if (fillAuditSeed(data)) repaired = true;
            if (ensureAuditSourceLinks(data)) repaired = true;
            if (promoteDue(data)) repaired = true;
            if (repaired) write(data);
            return data;
        } catch (e) {
            var again = decorateSeed(seed());
            ensureSubjectArchiveLinks(again.templates);
            ensureAuditSourceLinks(again);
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
            if (field.id === fieldId) return;
            if (field.rule && JSON.stringify(field.rule).indexOf(fieldId) >= 0) hits.push('衍生字段「' + field.label + '」');
            if (field.depend && JSON.stringify(field.depend).indexOf(fieldId) >= 0) hits.push('字段「' + field.label + '」的联动');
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

    var MENUS = ['业务伙伴', '商品', '审核中心', '合同'];

    var ENTRIES = [
        {
            id: 'subject',
            name: '所有主体',
            menu: '业务伙伴',
            page: '所有主体',
            roles: [
                { id: 'subject.store', name: '新增门店主体' },
                { id: 'subject.supplier', name: '新增供应商主体' },
                { id: 'subject.warehouse', name: '新增仓库主体' },
                { id: 'subject.trader', name: '新增贸易商主体' },
                { id: 'subject.provider', name: '新增服务商主体' }
            ]
        },
        {
            id: 'audit',
            name: '入驻审核',
            menu: '审核中心',
            page: '审核中心 · 入驻审核',
            roles: [
                { id: 'audit.store', name: '门店' },
                { id: 'audit.supplier', name: '供应商' },
                { id: 'audit.trader', name: '贸易商' },
                { id: 'audit.provider', name: '服务商' }
            ]
        },
        {
            id: 'archive',
            name: '档案',
            menu: '业务伙伴',
            page: '商家列表',
            roles: [
                { id: 'archive.store', name: '门店档案' },
                { id: 'archive.supplier', name: '供应商档案' },
                { id: 'archive.warehouse', name: '仓库档案' },
                { id: 'archive.trader', name: '贸易商档案' },
                { id: 'archive.provider', name: '服务商档案' }
            ]
        },
        {
            id: 'people',
            name: '人员',
            menu: '业务伙伴',
            page: '人员中心',
            roles: [
                { id: 'people.bd', name: 'BD' },
                { id: 'people.purchaser', name: '采购员' },
                { id: 'people.driver', name: '司机' },
                { id: 'people.anchor', name: '主播' }
            ]
        }
    ];

    function entryOf(id) {
        var key = String(id || '');
        var i;
        var j;
        for (i = 0; i < ENTRIES.length; i++) {
            if (ENTRIES[i].id === key) return ENTRIES[i];
            for (j = 0; j < ENTRIES[i].roles.length; j++) {
                if (ENTRIES[i].roles[j].id === key) return ENTRIES[i];
            }
        }
        return null;
    }

    function bodyOf(tpl) {
        return {
            steps: tpl.steps || [],
            groups: tpl.groups || [],
            placements: tpl.placements || [],
            notices: tpl.notices || [],
            filters: tpl.filters || [],
            columns: tpl.columns || [],
            metrics: tpl.metrics || []
        };
    }

    function applyBody(tpl, body) {
        tpl.steps = body.steps || [];
        tpl.groups = body.groups || [];
        tpl.placements = body.placements || [];
        tpl.notices = body.notices || [];
        tpl.filters = body.filters || [];
        if (Array.isArray(body.columns)) tpl.columns = body.columns;
        if (body.metrics) tpl.metrics = body.metrics;
    }

    /* 到了生效时间，待生效方案换成线上正在用的那一版。 */
    function promoteDue(data) {
        var now = Date.now();
        var changed = false;
        (data.templates || []).forEach(function (tpl) {
            if (!tpl || !tpl.pending || !tpl.pending.effectiveAt) return;
            var at = Date.parse(tpl.pending.effectiveAt);
            if (!isFinite(at) || at > now) return;
            applyBody(tpl, tpl.pending);
            tpl.pending = null;
            if (String(tpl.id).indexOf('subject.') === 0) shareSubjectFilters(data, tpl.id);
            changed = true;
        });
        return changed;
    }

    function templateForEdit(id) {
        var data = read();
        var live = findTemplate(data, id);
        if (!live) return null;
        var copy = JSON.parse(JSON.stringify(live));
        if (live.draft) {
            applyBody(copy, live.draft);
            return copy;
        }
        if (String(id).indexOf('subject.') !== 0) return copy;
        var shared = null;
        var sharedCols = null;
        (data.templates || []).forEach(function (item) {
            if (item.id === id || String(item.id).indexOf('subject.') !== 0 || !item.draft) return;
            if (item.draft.filters) shared = item.draft.filters;
            if (item.draft.columns) sharedCols = item.draft.columns;
        });
        if (shared) copy.filters = JSON.parse(JSON.stringify(shared));
        if (sharedCols) copy.columns = JSON.parse(JSON.stringify(sharedCols));
        return copy;
    }

    /* 正在生效的那一版，不带草稿、不带待生效。 */
    function templateLive(id) {
        var data = read();
        var live = findTemplate(data, id);
        if (!live) return null;
        var copy = JSON.parse(JSON.stringify(live));
        copy.draft = null;
        copy.pending = null;
        return copy;
    }

    /* 删掉这一角色的草稿和待生效，正在生效的方案不动。 */
    function discardScheme(id) {
        var data = read();
        var cur = findTemplate(data, id);
        if (!cur) return;
        cur.draft = null;
        cur.pending = null;
        write(data);
    }

    function findTemplate(data, id) {
        var i;
        for (i = 0; i < (data.templates || []).length; i++) {
            if (data.templates[i].id === id) return data.templates[i];
        }
        return null;
    }

    function shareDraftFilters(data, sourceId, filters, columns) {
        if (String(sourceId).indexOf('subject.') !== 0) return;
        var copy = JSON.parse(JSON.stringify(filters || []));
        var colCopy = JSON.parse(JSON.stringify(columns || []));
        (data.templates || []).forEach(function (item) {
            if (String(item.id).indexOf('subject.') !== 0 || item.id === sourceId) return;
            if (!item.draft) return;
            item.draft.filters = JSON.parse(JSON.stringify(copy));
            item.draft.columns = JSON.parse(JSON.stringify(colCopy));
        });
    }

    /* 保存只写草稿，不替换线上正在用的方案。 */
    function saveTemplate(tpl) {
        var data = read();
        var cur = findTemplate(data, tpl && tpl.id);
        if (!cur) return;
        cur.draft = bodyOf(tpl);
        if (!Array.isArray(cur.draft.notices)) cur.draft.notices = cur.notices || [];
        if (!Array.isArray(cur.draft.filters)) cur.draft.filters = cur.filters || defaultFilters(cur.id);
        if (!Array.isArray(cur.draft.columns)) cur.draft.columns = cur.columns || defaultColumns(cur.id);
        cur.draft.savedAt = nowText();
        shareDraftFilters(data, cur.id, cur.draft.filters, cur.draft.columns);
        write(data);
    }

    /* 同一角色同时只留一版待生效。到点之前线上仍用生效中的方案。 */
    function publishTemplate(id, effectiveAt) {
        var data = read();
        var cur = findTemplate(data, id);
        if (!cur) return '模板不存在';
        var at = Date.parse(effectiveAt);
        if (!effectiveAt || !isFinite(at)) return '请填写生效时间';
        var body = JSON.parse(JSON.stringify(cur.draft || bodyOf(cur)));
        body.effectiveAt = effectiveAt;
        if (at <= Date.now()) {
            applyBody(cur, body);
            cur.pending = null;
            cur.draft = null;
            shareSubjectFilters(data, id);
            write(data);
            return '';
        }
        cur.pending = body;
        write(data);
        return '';
    }

    function fieldsForScene(sceneId) {
        var scene = sceneOf(sceneId);
        var tpl = templateOf(sceneId);
        if (!scene || !tpl) return [];
        return placementsFor(sceneId, 'create').map(function (row) {
            var field = fieldOf(row.fieldId);
            if (!field) return null;
            return { field: field, section: row.section, required: fieldIsRequired(field, row.required) };
        }).filter(Boolean);
    }

    function esc(text) {
        return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function derivedPlaceholder(field) {
        var type = field.rule && field.rule.type;
        if (type === 'map') return '按映射自动生成，不用填写';
        if (type === 'api') return '已配置，离开来源字段后给出示例结果';
        return '按规则自动生成，不用填写';
    }

    function controlHtml(field, required, name) {
        var req = required ? ' data-as-required="1"' : '';
        var ph = (field.formType === 'date' || field.formType === 'time' || field.formType === 'datetime' ? '请选择' : '请输入') + field.label;
        if (field.kind === 'derived') {
            return '<input class="erp-input" data-as-derived="' + esc(field.id) + '" value="" placeholder="' + esc(derivedPlaceholder(field)) + '"' + req + ' disabled>';
        }
        if (field.formType === 'file') {
            return '<input type="file" data-as-file="1"' + req + '>';
        }
        if (field.formType === 'radio' || field.formType === 'check') {
            var type = field.formType === 'radio' ? 'radio' : 'checkbox';
            return '<div class="as-options"' + (required ? ' data-as-required="1"' : '') + '>' +
                (field.options || []).map(function (opt) {
                    return '<label data-as-opt="' + esc(opt) + '"><input type="' + type + '" name="' + esc(name) + '" value="' + esc(opt) + '"> ' + esc(opt) + '</label>';
                }).join('') + '</div>';
        }
        var inputType = 'text';
        var extra = '';
        if (field.formType === 'date' || field.dataType === 'date') inputType = 'date';
        else if (field.formType === 'time' || field.dataType === 'time') inputType = 'time';
        else if (field.formType === 'datetime' || field.dataType === 'datetime') {
            inputType = 'datetime-local';
            extra = ' step="60"';
        }
        else if (isNumericType(field.dataType)) {
            inputType = 'number';
            extra = field.dataType === 'int' ? ' step="1" data-as-int="1"' : ' step="0.01" data-as-float="1"';
        }
        return '<input class="erp-input" type="' + inputType + '" placeholder="' + esc(ph) + '" data-as-input="' + esc(field.id) + '"' + req + extra + '>';
    }

    function rowHtml(item, mode) {
        var field = item.field;
        var star = item.required ? '<span class="store-form__req">*</span>' : '';
        var control = controlHtml(field, item.required, 'as_' + field.id);
        if (mode === 'people') {
            return '<div class="modal-form-group" style="width:100%" data-as-row="1" data-as-field="' + esc(field.id) + '" data-as-section="' + esc(item.section) + '">' +
                '<label>' + star + esc(field.label) + '</label>' +
                '<div class="mdm-people-control">' + control + '</div></div>';
        }
        return '<div class="store-form__row subj-wiz__span" data-as-row="1" data-as-field="' + esc(field.id) + '" data-as-section="' + esc(item.section) + '">' +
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

    function byAttr(root, name, value) {
        var list = root.querySelectorAll('[' + name + ']');
        var i;
        for (i = 0; i < list.length; i++) {
            if (list[i].getAttribute(name) === value) return list[i];
        }
        return null;
    }

    function widgetValue(node) {
        if (!node) return '';
        var sel = node.querySelector('select');
        if (sel) return sel.value || '';
        var checks = node.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked');
        if (checks.length) {
            return Array.prototype.map.call(checks, function (input) {
                return input.value || (input.parentNode ? input.parentNode.textContent : '');
            }).join(',').trim();
        }
        var file = node.querySelector('input[type="file"]');
        if (file) return file.files && file.files.length ? file.files[0].name : '';
        var input = null;
        node.querySelectorAll('input, textarea').forEach(function (item) {
            if (!input && item.type !== 'hidden' && item.type !== 'file' && item.type !== 'radio' && item.type !== 'checkbox') input = item;
        });
        return input ? String(input.value || '') : '';
    }

    function readControlValue(root, fieldId) {
        var input = byAttr(root, 'data-as-input', fieldId);
        if (input) return String(input.value || '');
        var derived = byAttr(root, 'data-as-derived', fieldId);
        if (derived) return String(derived.value || '');
        var picked = [];
        root.querySelectorAll('input[name="as_' + fieldId + '"]:checked').forEach(function (node) {
            picked.push(node.value);
        });
        if (picked.length) return picked.join(',');
        return widgetValue(fieldRow(root, fieldId));
    }

    function numOf(root, fieldId) {
        var text = String(readControlValue(root, fieldId) || '').replace(/,/g, '').replace(/^¥/, '');
        if (!text.trim()) return null;
        var value = Number(text);
        return isFinite(value) ? value : null;
    }

    function mapResult(rule, raw) {
        var text = String(raw || '').trim();
        var rows = (rule && rule.rows) || [];
        var src = rule && fieldOf(rule.sourceId);
        var selectLike = src && (src.formType === 'radio' || src.formType === 'check' || src.formType === 'select');
        var tokens = text.split(/[,，]/).map(function (part) { return part.trim(); }).filter(Boolean);
        var i;
        for (i = 0; i < rows.length; i++) {
            var row = rows[i];
            var match = row.match;
            var sample = String(row.value || '').trim();
            var ok = false;
            if (selectLike) ok = tokens.indexOf(match) >= 0 || text === match;
            else if (match === '为空') ok = !text;
            else if (match === '不为空') ok = !!text;
            else if (match === '等于') ok = text === sample;
            else if (match === '不等于') ok = text !== sample;
            else if (match === '包含') ok = !!sample && text.indexOf(sample) >= 0;
            else if (match === '不包含') ok = !!sample && text.indexOf(sample) < 0;
            else ok = text === match;
            if (ok) return row.result || '';
        }
        return '';
    }

    function apiParamRequired(param, index) {
        if (param && param.required === true) return true;
        if (param && param.required === false) return false;
        return index === 0;
    }

    function apiBindings(rule) {
        if (!rule) return [];
        var list = Array.isArray(rule.params) ? rule.params.slice() : [];
        if (!list.length) {
            if (rule.param1 && rule.field1) list.push({ id: rule.param1, fieldId: rule.field1 });
            if (rule.param2 && rule.field2) list.push({ id: rule.param2, fieldId: rule.field2 });
        }
        return list.filter(function (item) {
            return item && item.id && item.fieldId;
        }).map(function (item) {
            return { id: item.id, fieldId: item.fieldId };
        });
    }

    function apiLookup(rule, root) {
        var bindings = apiBindings(rule);
        if (!bindings.length) return { pending: true };
        var values = bindings.map(function (item) {
            return String(readControlValue(root, item.fieldId) || '').trim();
        });
        if (values.some(function (value) { return !value; })) return { pending: true };
        if (values.some(function (value) { return value === '无'; })) return { miss: true };
        var first = values[0];
        var value = '示例结果';
        if (rule.apiId === 'license_check' && rule.resParam === 'company_name') value = '示例商户（' + first + '）';
        else if (rule.apiId === 'license_check') value = '核验通过';
        else if (rule.apiId === 'subject_dup') value = '未重复';
        return { value: value };
    }

    function cssAttr(value) {
        return String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    }

    function fieldRow(root, fieldId) {
        if (!root || !fieldId) return null;
        var widget = findWidget(root, fieldId);
        if (widget) return widget;
        return root.querySelector('[data-as-field="' + cssAttr(fieldId) + '"]') ||
            root.querySelector('[data-as-extra="' + cssAttr(fieldId) + '"]');
    }

    function uniqueTexts(list) {
        var out = [];
        (list || []).forEach(function (item) {
            var text = String(item || '').trim();
            if (text && out.indexOf(text) < 0) out.push(text);
        });
        return out;
    }

    function enumOptionsOf(field) {
        if (!field) return [];
        if (field.options && field.options.length) return field.options.slice();
        if (SYSTEM_ENUM[field.id]) return SYSTEM_ENUM[field.id].slice();
        if (field.id === 'sys:事业线' && global.StoreBizStructure && typeof global.StoreBizStructure.lines === 'function') {
            return global.StoreBizStructure.lines();
        }
        return [];
    }

    function enumFields(exceptId) {
        return read().fields.filter(function (field) {
            if (field.id === exceptId || field.kind === 'derived') return false;
            return (field.formType === 'radio' || field.formType === 'check' || field.formType === 'select') ||
                !!SYSTEM_ENUM[field.id] || field.id === 'sys:事业线';
        });
    }

    function valueTokens(root, fieldId) {
        var tokens = [];
        String(readControlValue(root, fieldId) || '').split(/[,，]/).forEach(function (part) {
            if (String(part || '').trim()) tokens.push(String(part).trim());
        });
        var row = fieldRow(root, fieldId);
        if (row) {
            var sel = row.querySelector('select');
            if (sel) {
                tokens.push(String(sel.value || '').trim());
                if (sel.selectedOptions && sel.selectedOptions[0]) tokens.push(String(sel.selectedOptions[0].textContent || '').trim());
            }
            row.querySelectorAll('input[type="radio"]:checked, input[type="checkbox"]:checked').forEach(function (input) {
                tokens.push(String(input.value || '').trim());
                var host = input.parentNode;
                if (host) tokens.push(String(host.textContent || '').replace(/\s+/g, ' ').trim());
            });
        }
        return uniqueTexts(tokens);
    }

    function rowIsOff(row) {
        if (!row) return true;
        if (row.getAttribute('data-as-off') === '1') return true;
        if (row.closest && row.closest('.subj-wiz__sink')) return true;
        return false;
    }

    function dependOf(field) {
        return field && field.depend && typeof field.depend === 'object' ? field.depend : null;
    }

    function clauseHit(root, clause) {
        if (!clause || !clause.fieldId) return false;
        var parent = fieldRow(root, clause.fieldId);
        if (parent && (rowIsOff(parent) || parent.getAttribute('data-as-depend-hide') === '1')) return false;
        var want = clause.values || [];
        var tokens = valueTokens(root, clause.fieldId);
        if (!want.length) return tokens.length > 0;
        var i;
        for (i = 0; i < want.length; i++) {
            if (tokens.indexOf(String(want[i])) >= 0) return true;
        }
        return false;
    }

    function dependVisible(root, field) {
        var depend = dependOf(field);
        var rules = depend && Array.isArray(depend.all) ? depend.all : [];
        if (!rules.length && depend && depend.fieldId) rules = [{ fieldId: depend.fieldId, values: depend.values || [] }];
        if (!rules.length) return true;
        var i;
        for (i = 0; i < rules.length; i++) {
            if (!clauseHit(root, rules[i])) return false;
        }
        return true;
    }

    function allowedByTokens(tokens, optionsBy) {
        var allow = [];
        (tokens || []).forEach(function (token) {
            (optionsBy[token] || []).forEach(function (opt) {
                if (allow.indexOf(opt) < 0) allow.push(opt);
            });
        });
        return allow;
    }

    function applyFieldOptions(row, field, root) {
        var depend = dependOf(field);
        var optionsBy = depend && depend.optionsBy;
        if (!optionsBy || !row) return false;
        var parentId = depend.fieldId || (depend.all && depend.all[0] && depend.all[0].fieldId) || '';
        if (!parentId) return false;
        var allow = allowedByTokens(valueTokens(root, parentId), optionsBy);
        var cleared = false;
        row.querySelectorAll('[data-as-opt]').forEach(function (lab) {
            var opt = lab.getAttribute('data-as-opt');
            var on = allow.indexOf(opt) >= 0;
            lab.style.display = on ? '' : 'none';
            if (!on) {
                lab.querySelectorAll('input').forEach(function (input) {
                    if (input.checked) cleared = true;
                    input.checked = false;
                });
            }
        });
        var sel = row.querySelector('select');
        if (sel && field.origin !== 'system') {
            Array.prototype.forEach.call(sel.options, function (opt) {
                if (!opt.value) return;
                opt.hidden = allow.indexOf(opt.value) < 0 && allow.indexOf(opt.textContent.trim()) < 0;
            });
            if (sel.value && sel.selectedOptions[0] && sel.selectedOptions[0].hidden) {
                sel.value = '';
                cleared = true;
            }
        }
        return cleared;
    }

    function applyDepends(root) {
        if (!root) return;
        var pass;
        for (pass = 0; pass < 8; pass++) {
            var changed = false;
            read().fields.forEach(function (field) {
                var row = fieldRow(root, field.id);
                if (!row || rowIsOff(row)) return;
                var depend = dependOf(field);
                if (!depend) return;
                if (!depend.all && !depend.fieldId) {
                    if (depend.optionsBy && applyFieldOptions(row, field, root)) changed = true;
                    return;
                }
                var show = dependVisible(root, field);
                if (show) {
                    if (applyFieldOptions(row, field, root)) changed = true;
                }
                if (show) {
                    if (row.getAttribute('data-as-depend-hide') === '1' || row.style.display === 'none') {
                        row.style.display = '';
                        row.removeAttribute('data-as-depend-hide');
                        changed = true;
                    }
                } else if (row.style.display !== 'none') {
                    row.style.display = 'none';
                    row.setAttribute('data-as-depend-hide', '1');
                    changed = true;
                }
            });
            if (!changed) break;
        }
    }

    function bindLive(root) {
        function fillDerived(reason, target) {
            root.querySelectorAll('[data-as-derived]').forEach(function (box) {
                var field = fieldOf(box.getAttribute('data-as-derived'));
                if (!field || !field.rule) return;
                if (field.rule.type === 'math') {
                    var acc = null;
                    var ok = true;
                    (field.rule.math || []).forEach(function (step, index) {
                        var value = numOf(root, step.fieldId);
                        if (value == null) { ok = false; return; }
                        if (index === 0) acc = value;
                        else if (step.op === '+') acc += value;
                        else if (step.op === '-') acc -= value;
                        else if (step.op === '*') acc *= value;
                        else if (step.op === '/' && value) acc = acc / value;
                        else ok = false;
                    });
                    box.value = ok && acc != null ? formatNumeric(acc, field.dataType) : '';
                    return;
                }
                if (field.rule.type === 'map') {
                    var mapped = mapResult(field.rule, readControlValue(root, field.rule.sourceId));
                    if ((field.dataType === 'int' || field.dataType === 'float') && mapped !== '') {
                        var numeric = Number(String(mapped).replace(/,/g, ''));
                        box.value = isFinite(numeric) ? formatNumeric(numeric, field.dataType) : '';
                    } else box.value = mapped;
                    return;
                }
                if (field.rule.type === 'api') {
                    if (reason !== 'blur') return;
                    var bindings = apiBindings(field.rule);
                    var hit = target && bindings.some(function (item) {
                        var row = fieldRow(root, item.fieldId);
                        return row && row.contains(target);
                    });
                    if (!hit) return;
                    var looked = apiLookup(field.rule, root);
                    if (looked.pending) return;
                    if (looked.miss) {
                        box.value = '';
                        if (typeof global.showToast === 'function') global.showToast('暂未查询到相关数据记录，请核实输入值后再试。', 'error');
                        return;
                    }
                    box.value = looked.value || '';
                }
            });
        }
        if (!root.getAttribute('data-as-live')) {
            root.setAttribute('data-as-live', '1');
            root.addEventListener('input', function () {
                applyDepends(root);
                fillDerived('input');
                if (root.getAttribute('data-as-scene')) paintMetricHints(root);
            });
            root.addEventListener('change', function (event) {
                applyDepends(root);
                fillDerived('input');
                var node = event.target;
                if (node && (node.tagName === 'SELECT' || node.type === 'radio' || node.type === 'checkbox')) fillDerived('blur', node);
                if (root.getAttribute('data-as-scene')) paintMetricHints(root);
            });
            root.addEventListener('focusout', function (event) { fillDerived('blur', event.target); });
        }
        applyDepends(root);
        fillDerived('input');
        if (root.getAttribute('data-as-scene')) paintMetricHints(root);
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

    /* 第一次用页面上的原标签对上系统字段，把字段编号写在控件上。显示名改过之后，再次套模板只认这个编号。 */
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

    /* 字段上的「是否必填」优先，原生和衍生一样。是：红星并按未填提醒；否：可以空着。没配过的系统字段仍沿用页面上原来的星号。 */
    function fieldIsRequired(field, placementRequired) {
        if (!field) return false;
        if (field.remindRequired === true) return true;
        if (field.remindRequired === false) return false;
        return placementRequired === true;
    }

    function applyLabelAndRequired(node, field, placement) {
        if (node.classList && node.classList.contains('store-form__collapse')) {
            var title = node.querySelector('.store-form__collapse-title');
            if (title) title.textContent = field.label;
            return;
        }
        var lab = node.querySelector('.store-form__label') || node.querySelector('label');
        var hadStar = !!(lab && (lab.querySelector('.store-form__req, .mdm-people-req, .mdm-bd-req') || lab.textContent.indexOf('*') >= 0));
        var chosen = field && (field.remindRequired === true || field.remindRequired === false);
        var required = chosen ? field.remindRequired === true : (placement.required == null ? hadStar : placement.required === true);
        if (lab) {
            var star = required
                ? (node.classList.contains('modal-form-group')
                    ? '<span class="mdm-people-req mdm-bd-req">*</span>'
                    : '<span class="store-form__req">*</span>')
                : '';
            lab.innerHTML = star + field.label;
        }
        node.setAttribute('data-as-required-flag', required ? '1' : '0');
        if (!chosen && placement.required == null) return;
        var target = null;
        node.querySelectorAll('input, select, textarea').forEach(function (input) {
            if (!target && input.type !== 'hidden') target = input;
        });
        if (required) {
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

    /* 入驻审核模板第一次补齐预置字段。之后用户移出的字段不再自动加回。 */
    function fillAuditSeed(data) {
        if (!data || data.auditSeed) return false;
        if (data.auditSourceLink === 1) {
            data.auditSeed = 1;
            return true;
        }
        var blanks = {};
        blankTemplates().forEach(function (tpl) {
            if (tpl && String(tpl.id).indexOf('audit.') === 0) blanks[tpl.id] = tpl;
        });
        (data.templates || []).forEach(function (tpl) {
            var blank = blanks[tpl.id];
            if (!blank) return;
            var have = {};
            tpl.placements = Array.isArray(tpl.placements) ? tpl.placements : [];
            tpl.placements.forEach(function (row) { if (row && row.fieldId) have[row.fieldId] = true; });
            (blank.placements || []).forEach(function (row) {
                if (!row || !row.fieldId || have[row.fieldId]) return;
                tpl.placements.push(JSON.parse(JSON.stringify(row)));
            });
            if (!Array.isArray(tpl.groups) || !tpl.groups.length) tpl.groups = deriveGroups(tpl);
        });
        data.auditSeed = 1;
        return true;
    }

    function archiveSceneOf(subjectId) {
        var id = String(subjectId || '');
        if (id.indexOf('subject.') !== 0) return '';
        return 'archive.' + id.slice('subject.'.length);
    }

    /* 主体只挂档案分组。入驻审核挂本角色的主体分组和档案分组，审核页只读带出已填内容。 */
    function linkSourcesOf(sceneId) {
        var id = String(sceneId || '');
        if (id.indexOf('subject.') === 0) {
            var archiveId = archiveSceneOf(id);
            return archiveId ? [{ id: archiveId, kind: '档案' }] : [];
        }
        if (id.indexOf('audit.') === 0) {
            var role = id.slice('audit.'.length);
            return [
                { id: 'subject.' + role, kind: '主体' },
                { id: 'archive.' + role, kind: '档案' }
            ];
        }
        return [];
    }

    function ownGroupNames(tpl) {
        var names = [];
        var seen = {};
        var groups = tpl && tpl.groups;
        if (Array.isArray(groups) && groups.some(function (g) { return g && !g.link; })) {
            groups.forEach(function (g) {
                if (!g || g.link) return;
                var name = String(g.name || '').trim();
                if (!name || seen[name]) return;
                seen[name] = true;
                names.push(name);
            });
            return names;
        }
        return sectionNamesOf(tpl);
    }

    function sectionNamesOf(tpl) {
        var names = [];
        var seen = {};
        function add(name) {
            name = String(name || '').trim();
            if (!name || seen[name]) return;
            seen[name] = true;
            names.push(name);
        }
        if (tpl && Array.isArray(tpl.groups) && tpl.groups.length) {
            tpl.groups.forEach(function (g) { add(g && g.name); });
            return names;
        }
        (tpl && tpl.placements || []).forEach(function (row) { add(row && row.section); });
        return names;
    }

    function deriveGroups(tpl) {
        var groups = [];
        var seen = {};
        (tpl && tpl.placements || []).forEach(function (row) {
            if (!row) return;
            var name = String(row.section || '').trim() || '未分组';
            var step = row.step || 0;
            var key = step + '\t' + name;
            if (seen[key]) return;
            seen[key] = true;
            groups.push({ step: step, name: name });
        });
        return groups;
    }

    /* 主体第 2 步起、和商家档案同名的分组，视为档案新增分组。主体自己的分组标 own，取消关联后不再自动挂上。 */
    function ensureSubjectArchiveLinks(templates) {
        var byId = {};
        (templates || []).forEach(function (tpl) { if (tpl && tpl.id) byId[tpl.id] = tpl; });
        var changed = false;
        (templates || []).forEach(function (tpl) {
            var archiveId = archiveSceneOf(tpl && tpl.id);
            if (!archiveId || !byId[archiveId]) return;
            var archiveNames = {};
            sectionNamesOf(byId[archiveId]).forEach(function (name) { archiveNames[name] = true; });
            if (!Array.isArray(tpl.groups) || !tpl.groups.length) {
                tpl.groups = deriveGroups(tpl);
                changed = true;
            }
            tpl.groups.forEach(function (g) {
                if (!g || g.own || g.link) return;
                if ((g.step || 0) > 0 && archiveNames[String(g.name || '').trim()]) {
                    g.link = archiveId;
                    changed = true;
                }
            });
            /* 关联分组不在主体模板里另存字段。档案里增删改之后，主体按档案模板现读。 */
            var linkedAt = {};
            tpl.groups.forEach(function (g) {
                if (g && g.link && String(g.name || '').trim()) {
                    linkedAt[(g.step || 0) + '\t' + String(g.name).trim()] = true;
                }
            });
            var kept = (tpl.placements || []).filter(function (row) {
                if (!row) return false;
                return !linkedAt[(row.step || 0) + '\t' + String(row.section || '').trim()];
            });
            if (kept.length !== (tpl.placements || []).length) {
                tpl.placements = kept;
                changed = true;
            }
        });
        return changed;
    }

    /* 入驻审核第一次改成关联主体、档案分组。之后运营自己取消或再挂，不再覆盖。 */
    function ensureAuditSourceLinks(data) {
        if (!data || data.auditSourceLink === 1) return false;
        var byId = {};
        (data.templates || []).forEach(function (tpl) { if (tpl && tpl.id) byId[tpl.id] = tpl; });
        (data.templates || []).forEach(function (tpl) {
            if (!tpl || String(tpl.id).indexOf('audit.') !== 0) return;
            var role = tpl.id.slice('audit.'.length);
            var steps = [];
            var groups = [];
            function take(sourceId, title) {
                var source = byId[sourceId];
                var names = ownGroupNames(source);
                if (!names.length) return;
                var step = steps.length;
                steps.push({ title: title });
                names.forEach(function (name) {
                    groups.push({ step: step, name: name, link: sourceId, own: false });
                });
            }
            take('subject.' + role, '主体资料');
            take('archive.' + role, '档案资料');
            if (!groups.length) return;
            tpl.steps = steps;
            tpl.groups = groups;
            tpl.placements = [];
        });
        data.auditSourceLink = 1;
        data.auditSeed = 1;
        return true;
    }

    function groupFields(sceneId, name) {
        var tpl = templateOf(sceneId);
        var want = String(name || '').trim();
        if (!tpl || !want) return [];
        return (tpl.placements || []).filter(function (row) {
            return row && String(row.section || '').trim() === want;
        }).map(function (row) {
            var field = fieldOf(row.fieldId);
            return field ? { field: field, required: row.required } : null;
        }).filter(Boolean);
    }

    /* 主体编辑只留主体自己的分组。新增、进件、审核把关联的档案分组按主体步骤带出，已在主体分组里的字段不重复。 */
    function placementsFor(sceneId, mode) {
        var tpl = templateOf(sceneId);
        if (!tpl) return [];
        var links = (tpl.groups || []).filter(function (g) { return g && g.link && String(g.name || '').trim(); });
        if (!links.length) return (tpl.placements || []).slice();
        var linkedAt = {};
        links.forEach(function (g) {
            linkedAt[(g.step || 0) + '\t' + String(g.name).trim()] = g;
        });
        var own = (tpl.placements || []).filter(function (row) {
            if (!row) return false;
            return !linkedAt[(row.step || 0) + '\t' + String(row.section || '').trim()];
        });
        if (mode === 'edit') return own;
        var byKey = {};
        own.forEach(function (row) {
            var key = (row.step || 0) + '\t' + String(row.section || '').trim();
            if (!byKey[key]) byKey[key] = [];
            byKey[key].push(row);
        });
        var seen = {};
        var out = [];
        function pushRow(row) {
            if (!row || !row.fieldId || seen[row.fieldId]) return;
            seen[row.fieldId] = true;
            out.push(row);
        }
        (tpl.groups || []).forEach(function (g) {
            if (!g) return;
            if (g.link) {
                var arch = templateOf(g.link);
                (arch && arch.placements || []).forEach(function (row) {
                    if (!row || String(row.section || '').trim() !== String(g.name).trim()) return;
                    pushRow({
                        fieldId: row.fieldId,
                        step: g.step || 0,
                        section: g.name,
                        required: row.required,
                        linked: true
                    });
                });
                return;
            }
            var key = (g.step || 0) + '\t' + String(g.name || '').trim();
            (byKey[key] || []).forEach(pushRow);
        });
        own.forEach(pushRow);
        return out;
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
        modal.setAttribute('data-as-scene', sceneId);
        modal.setAttribute('data-as-no-metric', '1');
        var titles = (tpl.steps || []).map(function (step) {
            return step && step.title ? step.title : '未命名步骤';
        });
        if (!titles.length) titles = ['信息'];
        if (typeof modal.__subjWizSyncSteps === 'function') modal.__subjWizSyncSteps(titles);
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
                if (child.classList && child.classList.contains('mdm-biz-tip') && !child.hasAttribute('data-as-mounted')) {
                    if (managedTip(child)) child.remove();
                    else keeps.push(child);
                }
            });
        });
        modal.querySelectorAll('[data-as-row], [data-as-layout], [data-as-mounted], [data-as-tip], .subj-wiz__sec').forEach(function (node) {
            node.remove();
        });
        stampWidgets(modal);
        var placed = {};
        var lastSection = {};
        placementsFor(sceneId, 'create').forEach(function (placement) {
            var step = placement.step || 0;
            if (step >= grids.length) step = grids.length - 1;
            if (step < 0) step = 0;
            var grid = grids[step];
            var field = fieldOf(placement.fieldId);
            if (!grid || !field) return;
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
                node.setAttribute('data-as-field', placement.fieldId);
                node.style.display = '';
                node.removeAttribute('data-as-off');
                node.removeAttribute('data-as-depend-hide');
                grid.appendChild(node);
                placed[placement.fieldId] = true;
            } else if (field.formType !== 'widget') {
                grid.insertAdjacentHTML('beforeend', rowHtml({
                    field: field,
                    section: placement.section,
                    required: fieldIsRequired(field, placement.required)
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
        grids.forEach(function (grid, stepIndex) { paintStepNotices(grid, sceneId, stepIndex); });
        paintStepTitles(modal, tpl);
        bindLive(modal);
    }

    function layoutPeople(form, sceneId) {
        if (!form) return;
        var tpl = templateOf(sceneId);
        if (!tpl) return;
        form.setAttribute('data-as-scene', sceneId);
        form.setAttribute('data-as-no-metric', '1');
        form.querySelectorAll('[data-as-row], [data-as-layout], [data-as-mounted], [data-as-tip]').forEach(function (node) { node.remove(); });
        stampWidgets(form);
        form.insertAdjacentHTML('beforeend', noticesHtml(sceneId));
        var placed = {};
        var note = document.createElement('div');
        note.className = 'mdm-biz-tip';
        note.setAttribute('data-as-mounted', sceneId);
        note.innerHTML = '以下字段来自<strong>基础设置 / 建档配置</strong>，含本页原有字段。';
        form.appendChild(note);
        var lastPeopleStep = -1;
        (tpl.placements || []).forEach(function (placement) {
            var stepIndex = placement.step || 0;
            if ((tpl.steps || []).length > 1 && stepIndex !== lastPeopleStep) {
                lastPeopleStep = stepIndex;
                var stepTitle = document.createElement('div');
                stepTitle.className = 'subj-wiz__sec';
                stepTitle.setAttribute('data-as-layout', '1');
                stepTitle.textContent = (tpl.steps[stepIndex] && tpl.steps[stepIndex].title) || ('步骤 ' + (stepIndex + 1));
                form.appendChild(stepTitle);
            }
            var field = fieldOf(placement.fieldId);
            if (!field) return;
            var node = widgetNode(form, placement.fieldId);
            if (node) {
                applyLabelAndRequired(node, field, placement);
                node.setAttribute('data-as-field', placement.fieldId);
                node.style.display = '';
                node.removeAttribute('data-as-off');
                node.removeAttribute('data-as-depend-hide');
                form.appendChild(node);
                placed[placement.fieldId] = true;
            } else if (field.origin !== 'system') {
                form.insertAdjacentHTML('beforeend', rowHtml({
                    field: field,
                    section: placement.section,
                    required: fieldIsRequired(field, placement.required)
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
                    return;
                }
                capture(form, sceneId);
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
            if (row.getAttribute('data-as-depend-hide') === '1') return;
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
            if (row && row.getAttribute('data-as-depend-hide') === '1') return;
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
        root.querySelectorAll('[data-as-int="1"], [data-as-float="1"]').forEach(function (node) {
            var row = node.closest('[data-as-row]') || node.parentNode;
            if (row && row.style && row.style.display === 'none') return;
            if (row && row.getAttribute('data-as-depend-hide') === '1') return;
            var raw = String(node.value || '').trim();
            if (!raw) return;
            var intOnly = node.getAttribute('data-as-int') === '1';
            var bad = intOnly ? !/^-?\d+$/.test(raw) : !isFinite(Number(raw));
            if (!bad) return;
            ok = false;
            if (row) row.classList.add('is-error');
            var tip = document.createElement('div');
            tip.className = 'subj-wiz__err';
            tip.setAttribute('data-as-err', '1');
            tip.textContent = intOnly ? '请填写整数，不要带小数' : '请填写数字';
            var host = (row && row.querySelector('.mdm-people-control, .store-form__control')) || row || root;
            host.appendChild(tip);
        });
        var fieldError = !ok;
        var expiredMsg = markExpired(root);
        if (expiredMsg) ok = false;
        if (!ok && typeof global.showToast === 'function') {
            global.showToast(fieldError ? '请先补全建档配置里的必填字段' : expiredMsg, 'error');
        }
        return ok;
    }

    /* 临期只靠字段下的红字提醒。过期同样出红字，并且拦住下一步和保存。 */
    function dueSubject(field) {
        return field.dueLabel || (String(field.label || '').replace(/到期日$/, '') + '是否临期');
    }

    function expiredSentence(field) {
        return metricLine({ label: dueSubject(field), rule: { type: 'due' } }, '已过期') || ((field && field.label) ? field.label + '已过期' : '已过期');
    }

    function sceneGroupOf(root) {
        var node = root && root.closest ? (root.closest('[data-as-scene]') || root) : root;
        var scene = sceneOf(node && node.getAttribute && node.getAttribute('data-as-scene'));
        return scene ? scene.group : '';
    }

    function hostExpired(root, field) {
        if (!field || !field.remindDue || !isDateField(field)) return '';
        var group = sceneGroupOf(root);
        var scopes = field.scopes || [];
        if (group && scopes.length && scopes.indexOf(group) < 0) return '';
        var host = metricHost(root, field);
        if (!host) return '';
        if (host.getAttribute('data-as-off') === '1') return '';
        if (host.style && host.style.display === 'none') return '';
        if (host.getAttribute('data-as-depend-hide') === '1') return '';
        var value = readHostValue(host);
        if (!value || foreverValue(value)) return '';
        if (dueText(value, 30) !== '已过期') return '';
        return expiredSentence(field);
    }

    function markExpired(root) {
        var message = '';
        read().fields.forEach(function (field) {
            var sentence = hostExpired(root, field);
            if (!sentence) return;
            message = message || sentence;
            var host = metricHost(root, field);
            if (!host) return;
            host.classList.add('is-error');
            var hinted = false;
            host.querySelectorAll('[data-as-metric-hint], [data-as-err]').forEach(function (node) {
                if (node.textContent === sentence) hinted = true;
            });
            if (hinted) return;
            var tip = global.document.createElement('div');
            tip.className = 'subj-wiz__err';
            tip.setAttribute('data-as-err', '1');
            tip.setAttribute('data-as-expired', '1');
            tip.textContent = sentence;
            var parent = host.querySelector('.store-form__control, .mdm-people-control, .mdm-bd-control') || host;
            parent.appendChild(tip);
        });
        return message;
    }

    function dayText(date) {
        function p(n) { return n < 10 ? '0' + n : String(n); }
        return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate());
    }

    function dueText(dateText, days) {
        if (!dateText) return '未填写';
        var end = new Date(String(dateText).slice(0, 10) + 'T00:00:00');
        if (isNaN(end.getTime())) return '未填写';
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        var diff = Math.round((end.getTime() - today.getTime()) / 86400000);
        if (diff < 0) return '已过期';
        if (diff <= Number(days || 0)) return '临期';
        return '未临期';
    }

    function mathText(left, op, right) {
        var a = Number(left);
        var b = Number(right);
        if (!isFinite(a) || !isFinite(b)) return null;
        var value = null;
        if (op === '+') value = a + b;
        else if (op === '-') value = a - b;
        else if (op === '*') value = a * b;
        else if (op === '/' && b) value = a / b;
        else return null;
        return String(Math.round(value * 100) / 100);
    }

    function evalMetric(metric, values) {
        var rule = metric.rule || {};
        if (rule.type === 'due') return dueText(values[rule.fieldId], rule.days);
        if (rule.type === 'empty') return String(values[rule.fieldId] || '').trim() ? '已填写' : '为空';
        return '';
    }

    function evaluateMetrics(ids, values) {
        var ready = {};
        var pending = (ids || []).slice();
        var guard = 0;
        while (pending.length && guard < 20) {
            guard += 1;
            var next = [];
            pending.forEach(function (id) {
                var metric = metricOf(id);
                if (!metric) return;
                var text = evalMetric(metric, values);
                if (text == null) next.push(id);
                else ready[id] = { id: id, label: metric.label, text: text };
            });
            if (next.length === pending.length) {
                next.forEach(function (id) {
                    var metric = metricOf(id);
                    ready[id] = { id: id, label: metric ? metric.label : id, text: '无法计算' };
                });
                break;
            }
            pending = next;
        }
        return (ids || []).map(function (id) { return ready[id]; }).filter(Boolean);
    }

    function snaps() {
        try {
            var data = JSON.parse(global.localStorage.getItem(SNAP_KEY) || '{}');
            return data && typeof data === 'object' ? data : {};
        } catch (e) {
            return {};
        }
    }

    function recordName(root, values) {
        var i;
        for (i = 0; i < NAME_LABELS.length; i++) {
            var fromValue = values['sys:' + NAME_LABELS[i]];
            if (fromValue && String(fromValue).trim()) return String(fromValue).trim();
        }
        if (!root) return '';
        var nodes = root.querySelectorAll('.store-form__row, .modal-form-group');
        for (i = 0; i < nodes.length; i++) {
            var lab = labelText(nodes[i]);
            if (NAME_LABELS.indexOf(lab) < 0 && lab.indexOf('姓名') < 0 && lab.indexOf('名称') < 0) continue;
            var input = nodes[i].querySelector('input, select, textarea');
            if (input && String(input.value || '').trim()) return String(input.value).trim();
        }
        return '';
    }

    function capture(root, sceneId) {
        if (!root || !sceneId) return;
        var tpl = templateOf(sceneId);
        var values = {};
        root.querySelectorAll('[data-as-input], [data-as-derived]').forEach(function (node) {
            var id = node.getAttribute('data-as-input') || node.getAttribute('data-as-derived');
            if (id) values[id] = String(node.value || '');
        });
        root.querySelectorAll('[data-as-widget]').forEach(function (node) {
            var id = node.getAttribute('data-as-widget');
            if (id) values[id] = widgetValue(node);
        });
        var name = recordName(root, values);
        var rec = {
            sceneId: sceneId,
            name: name,
            at: nowText(),
            values: values,
            metrics: evaluateMetrics(tpl && tpl.metrics, values)
        };
        var all = snaps();
        if (name) all[sceneId + '|' + name] = rec;
        all[sceneId + '|__latest'] = rec;
        global.localStorage.setItem(SNAP_KEY, JSON.stringify(all));
    }

    function snapOf(sceneId, name) {
        var all = snaps();
        if (name && all[sceneId + '|' + name]) return all[sceneId + '|' + name];
        return null;
    }

    function ensureMetricStyle() {
        if (global.document.getElementById('as-metric-style')) return;
        var style = global.document.createElement('style');
        style.id = 'as-metric-style';
        style.textContent = '.subj-wiz__err[data-as-metric-hint]{display:block;margin-top:4px;color:#ff4d4f;font-size:12px;line-height:1.4;font-weight:400;}';
        global.document.head.appendChild(style);
    }

    function metricLine(metric, text) {
        var rule = (metric && metric.rule) || {};
        if (rule.type === 'due') {
            var name = String(metric.label || '');
            var subject = name.slice(-4) === '是否临期' ? name.slice(0, -4) : '';
            if (text === '临期' && subject) return subject + '已临期';
            if (text === '已过期' && subject) return subject + '已过期';
            return '';
        }
        if (rule.type === 'empty' && text === '为空') {
            var field = fieldOf(rule.fieldId);
            return field && field.label ? field.label + '未填写' : '';
        }
        return '';
    }

    function normLabel(text) {
        return String(text || '').replace(/\*/g, '').replace(/\s+/g, '').trim();
    }

    function rowLabel(node) {
        if (!node) return '';
        var lab = node.querySelector('.em-field__label, .store-form__label, .audit-detail-row__label, .h5-lab, label');
        return normLabel(lab ? lab.textContent : '');
    }

    /* 证照到期日在营业执照表单上的填写位是「证照有效期截止日期」。 */
    function labelAliases(label) {
        if (label === '证照到期日') return ['证照有效期截止日期'];
        if (label === '证照有效期截止日期') return ['证照到期日'];
        return [];
    }

    function hostIsReal(node) {
        if (!node) return false;
        if (node.querySelector('input[type="date"], input[type="datetime-local"], input[type="time"], [data-as-input], [data-em]')) return true;
        var input = node.querySelector('input, select, textarea');
        return !!(input && input.type !== 'hidden');
    }

    function innermost(list) {
        return list.filter(function (node) {
            return !list.some(function (other) { return other !== node && node.contains(other); });
        });
    }

    function metricHost(root, field) {
        var exact = [];
        var aliased = [];
        var aliases = labelAliases(field.label);
        root.querySelectorAll('[data-as-field], .em-field, .store-form__row, .modal-form-group, .audit-detail-row').forEach(function (node) {
            if (node.getAttribute('data-as-off') === '1' || (node.style && node.style.display === 'none')) return;
            var id = node.getAttribute('data-as-field') || '';
            var lab = rowLabel(node);
            if (id === field.id || lab === field.label) exact.push(node);
            else if (aliases.indexOf(lab) >= 0) aliased.push(node);
        });
        exact = innermost(exact);
        aliased = innermost(aliased);
        var real = exact.filter(hostIsReal);
        if (real.length) return real[0];
        var aliasReal = aliased.filter(hostIsReal);
        if (aliasReal.length) return aliasReal[0];
        if (exact.length) return exact[0];
        if (aliased.length) return aliased[0];
        return null;
    }

    function foreverValue(value) {
        var raw = String(value || '').trim();
        return raw === '长期有效' || raw === '长期' || raw === '永久有效';
    }

    function readHostValue(host) {
        if (!host) return '';
        var marked = host.querySelector('[data-em]');
        if (marked) return String(marked.value || '').trim();
        var dated = host.querySelector('input[type="date"], input[type="datetime-local"], input[type="time"]');
        if (dated) return String(dated.value || '').trim();
        var box = host.querySelector('[data-as-input], [data-as-derived]');
        if (box) return String(box.value || '').trim();
        var text = host.querySelector('.audit-detail-row__value, .supplier-detail-cell__body');
        if (text && !text.querySelector('input, select, textarea')) {
            var shown = text.textContent.replace(/\s+/g, ' ').trim();
            if (!shown || shown === '—' || shown === '-') return '';
            return shown;
        }
        return '';
    }

    function emptySentence(field, host) {
        var label = rowLabel(host) || (field && field.label) || '';
        var upload = (field && field.formType === 'file') || !!host.querySelector('[data-em-upload], input[type="file"]') || label.indexOf('上传') === 0;
        if (upload) return '请上传' + label.replace(/^上传/, '');
        var selectish = !!(field && (field.formType === 'date' || field.formType === 'datetime' || field.formType === 'time' || field.formType === 'select' || field.formType === 'radio' || field.dataType === 'date' || field.dataType === 'datetime' || field.dataType === 'time')) || !!host.querySelector('input[type="date"], input[type="datetime-local"], input[type="time"], select');
        if (selectish && host.querySelector('.unified-onboard-id-valid-forever')) return '请选择' + label + '或勾选长期有效';
        if (selectish) return '请选择' + label;
        return '请填写' + label;
    }

    function metricSentence(metric, field, host, value) {
        var rule = (metric && metric.rule) || {};
        var raw = String(value || '').trim();
        var forever = foreverValue(raw);
        if (rule.type === 'due') {
            if (!raw || forever) return '';
            return metricLine(metric, dueText(raw, rule.days));
        }
        if (rule.type === 'empty') {
            if (raw || forever) return '';
            return emptySentence(field, host);
        }
        return '';
    }

    function metricValue(host, field, snap) {
        var live = readHostValue(host);
        if (hostIsReal(host)) return live;
        if (live) return live;
        if (snap && snap.values && snap.values[field.id] != null) return String(snap.values[field.id] || '');
        return '';
    }

    function paintMetricHints(root, sceneId, name) {
        if (!root) return;
        if (root.closest && root.closest('[data-as-no-metric="1"]')) {
            root.querySelectorAll('[data-as-metric-hint]').forEach(function (node) { node.remove(); });
            return;
        }
        sceneId = sceneId || root.getAttribute('data-as-scene') || '';
        name = name || root.getAttribute('data-as-record-name') || '';
        root.querySelectorAll('[data-as-metric-hint]').forEach(function (node) { node.remove(); });
        var scene = sceneOf(sceneId);
        var snap = snapOf(sceneId, name);
        ensureMetricStyle();
        read().fields.forEach(function (field) {
            var scopes = field.scopes || [];
            if (scene && scopes.length && scopes.indexOf(scene.group) < 0) return;
            remindersOf(field).forEach(function (metric) {
                var host = metricHost(root, field);
                if (!host) return;
                var sentence = metricSentence(metric, field, host, metricValue(host, field, snap));
                if (!sentence) return;
                var tip = global.document.createElement('div');
                tip.className = 'subj-wiz__err';
                tip.setAttribute('data-as-metric-hint', metric.id);
                tip.textContent = sentence;
                var parent = host.querySelector('.store-form__control, .mdm-people-control, .mdm-bd-control') || host;
                var note = parent.querySelector('.em-tip');
                if (note) parent.insertBefore(tip, note);
                else parent.appendChild(tip);
            });
        });
    }

    function isDateField(field) {
        if (!field) return false;
        return field.formType === 'date' || field.formType === 'datetime' || field.dataType === 'date' || field.dataType === 'datetime';
    }

    /* 必填、临期写在字段上。红字仍贴在字段下面，不看模板勾选了哪些指标。 */
    function remindersOf(field) {
        var list = [];
        if (!field) return list;
        if (field.remindRequired) {
            list.push({ id: 'req:' + field.id, label: field.label, rule: { type: 'empty', fieldId: field.id } });
        }
        if (field.remindDue && isDateField(field)) {
            var subject = field.dueLabel || (String(field.label || '').replace(/到期日$/, '') + '是否临期');
            list.push({
                id: 'due:' + field.id,
                label: subject,
                rule: { type: 'due', fieldId: field.id, days: 30 }
            });
        }
        return list;
    }

    function metricBlock() {
        return null;
    }

    function mountPeopleMetrics(modal) {
        if (!modal) return;
        var old = modal.querySelector('[data-as-metrics]');
        if (old) old.remove();
        modal.querySelectorAll('[data-as-metric-hint]').forEach(function (node) { node.remove(); });
    }

    function tipOf(id) {
        var data = read();
        var i;
        for (i = 0; i < (data.tips || []).length; i++) if (data.tips[i].id === id) return data.tips[i];
        return null;
    }

    function tipInner(tip) {
        var text = String((tip && tip.text) || '');
        var mark = String((tip && tip.strong) || '');
        if (mark && text.indexOf(mark) >= 0) {
            var at = text.indexOf(mark);
            return esc(text.slice(0, at)) + '<strong>' + esc(mark) + '</strong>' + esc(text.slice(at + mark.length));
        }
        return esc(text);
    }

    function tipMarkup(tip) {
        if (!tip) return '';
        return '<div class="mdm-biz-tip" role="note" data-as-tip="' + esc(tip.id) + '">' + tipInner(tip) + '</div>';
    }

    function noticesHtml(sceneId, stepIndex) {
        var tpl = templateOf(sceneId);
        if (!tpl) return '';
        var html = '';
        (tpl.notices || []).forEach(function (notice) {
            if (!notice || notice.hidden || !String(notice.text || '').trim()) return;
            if (stepIndex != null && (notice.step || 0) !== stepIndex) return;
            html += tipMarkup({
                id: notice.id || ('n_' + (notice.step || 0)),
                text: notice.text,
                strong: notice.strong
            });
        });
        return html;
    }

    function paintStepNotices(grid, sceneId, stepIndex) {
        var html = noticesHtml(sceneId, stepIndex);
        if (grid && html) grid.insertAdjacentHTML('afterbegin', html);
    }

    function managedTip(node) {
        var text = node && node.textContent ? node.textContent : '';
        return text.indexOf('合同签约的控件填充字段') >= 0 || text.indexOf('以下为首个') >= 0 || text.indexOf('这里只填这家') >= 0;
    }

    function tipUsages(tipId) {
        var data = read();
        var hits = [];
        data.templates.forEach(function (tpl) {
            var scene = sceneOf(tpl.id);
            (tpl.notices || []).forEach(function (notice) {
                if (notice.tipId !== tipId) return;
                hits.push({
                    sceneId: tpl.id,
                    sceneName: scene ? scene.name : tpl.id,
                    step: notice.step || 0,
                    hidden: !!notice.hidden
                });
            });
        });
        return hits;
    }

    function saveTip(tip, usages) {
        var data = read();
        var found = false;
        var i;
        data.tips = Array.isArray(data.tips) ? data.tips : [];
        for (i = 0; i < data.tips.length; i++) {
            if (data.tips[i].id === tip.id) {
                tip.createdAt = data.tips[i].createdAt;
                data.tips[i] = tip;
                found = true;
            }
        }
        if (!found) {
            if (!tip.createdAt) tip.createdAt = nowText();
            data.tips.unshift(tip);
        }
        var useMap = {};
        (usages || []).forEach(function (row) {
            if (!row || !row.sceneId) return;
            useMap[row.sceneId] = { tipId: tip.id, step: Number(row.step) || 0, hidden: !!row.hidden };
        });
        data.templates.forEach(function (tpl) {
            tpl.notices = (tpl.notices || []).filter(function (notice) { return notice.tipId !== tip.id; });
            if (useMap[tpl.id]) tpl.notices.push(useMap[tpl.id]);
        });
        write(data);
    }

    function removeTip(id) {
        var data = read();
        data.tips = (data.tips || []).filter(function (tip) { return tip.id !== id; });
        data.templates.forEach(function (tpl) {
            tpl.notices = (tpl.notices || []).filter(function (notice) { return notice.tipId !== id; });
        });
        write(data);
    }

    function surfacesOf(sceneId) {
        return {
            'subject.store': ['BD端门店进件', 'H5门店注册', '进件审核（门店）'],
            'subject.supplier': ['进件审核（供应商）']
        }[sceneId] || [];
    }

    var SURFACE_ALIAS = {
        '门店主体': '主体名称',
        '绑定BD': '绑定BD',
        '入驻方名称': '门店名称',
        '老板/联系人姓名': '联系人',
        '老板/负责人联系电话': '手机号码',
        '短信验证码': '验证码'
    };

    function canonLabel(text) {
        return String(text || '').replace(/\s/g, '').replace(/\*/g, '');
    }

    function writeSurfaceLabel(node, text, required) {
        var lab = node.querySelector('.h5-lab, .audit-detail-row__label, .shop-h5-field-hd span');
        if (!lab) return;
        if (lab.closest('.shop-h5-field-hd')) {
            lab.textContent = text;
            if (required === true) lab.classList.add('shop-h5-req');
            if (required === false) lab.classList.remove('shop-h5-req');
            return;
        }
        var star = lab.querySelector('.req, .audit-req');
        var showStar = required === true || (required == null && !!star);
        lab.textContent = '';
        if (showStar) {
            var mark = global.document.createElement('span');
            mark.className = lab.classList.contains('audit-detail-row__label') ? 'audit-req' : 'req';
            mark.textContent = '*';
            lab.appendChild(mark);
        }
        lab.appendChild(global.document.createTextNode(text));
    }

    function paramLabels(field) {
        var rule = field && field.rule;
        if (!rule) return [];
        var ids = [];
        if (rule.type === 'math') {
            (rule.math || []).forEach(function (step) {
                if (step && step.fieldId) ids.push(step.fieldId);
            });
        } else if (rule.type === 'map' && rule.sourceId) {
            ids.push(rule.sourceId);
        } else if (rule.type === 'api') {
            apiBindings(rule).forEach(function (item) { ids.push(item.fieldId); });
        } else if (rule.fieldId) {
            ids.push(rule.fieldId);
        }
        var labels = [];
        ids.forEach(function (id) {
            var src = fieldOf(id);
            var label = src ? src.label : '';
            if (label && labels.indexOf(label) < 0) labels.push(label);
        });
        return labels;
    }

    function auditFilledValue(record, field) {
        if (!record || !field) return '';
        var extra = record.archiveExtra || {};
        if (extra[field.id]) return String(extra[field.id]);
        var key = {
            '主体名称': 'subjectName',
            '主体类型': 'subjectType',
            '联系人': 'contact',
            '联系人姓名': 'contact',
            '手机号码': 'phone',
            '绑定BD': 'bd',
            '门店名称': 'storeName',
            '门店简称': 'shortName',
            '供应商名称': 'storeName',
            '贸易商名称': 'storeName',
            '服务商名称': 'storeName',
            '详细地址': 'address',
            '配送仓库': 'warehouse',
            '门店合作类型': 'partnerDivision',
            '门店类型': 'storeType'
        }[field.label];
        if (!key || record[key] == null || record[key] === '—') return '';
        return String(record[key]);
    }

    function shownFieldLabel(root, label) {
        var want = canonLabel(label);
        var nodes = root.querySelectorAll('.audit-detail-row__label, .h5-lab');
        var i;
        for (i = 0; i < nodes.length; i++) {
            if (canonLabel(nodes[i].textContent) === want) return true;
        }
        return false;
    }

    function syncSurface(root, sceneId, opts) {
        if (!root) return;
        var tpl = templateOf(sceneId);
        if (!tpl) return;
        opts = opts || {};
        root.setAttribute('data-as-scene', sceneId);
        var surfaceRows = placementsFor(sceneId, opts.subjectEdit ? 'edit' : 'create');
        var placed = {};
        surfaceRows.forEach(function (row) { placed[row.fieldId] = row; });
        root.querySelectorAll('[data-as-surface]').forEach(function (node) { node.remove(); });
        root.querySelectorAll('[data-entry-materials]').forEach(function (node) {
            var host = node.closest('[data-as-bind]') || node;
            if (!host.getAttribute('data-as-bind')) host.setAttribute('data-as-bind', '证照材料');
        });
        root.querySelectorAll('[data-as-bind]').forEach(function (node) {
            var bind = canonLabel(node.getAttribute('data-as-bind'));
            var name = SURFACE_ALIAS[bind] || bind;
            var field = fieldOf('sys:' + name);
            if (!field) return;
            var place = placed[field.id];
            if (!place) {
                node.setAttribute('data-as-off', '1');
                node.style.display = 'none';
                return;
            }
            node.setAttribute('data-as-field', field.id);
            node.style.display = '';
            node.removeAttribute('data-as-off');
            node.removeAttribute('data-as-depend-hide');
            if (node.hasAttribute('data-entry-materials') || node.querySelector('[data-entry-materials]')) return;
            writeSurfaceLabel(node, field.label, fieldIsRequired(field, place.required));
        });
        var tipHtml = opts.step == null ? noticesHtml(sceneId) : noticesHtml(sceneId, opts.step);
        if (tipHtml) {
            var tipBox = global.document.createElement('div');
            tipBox.setAttribute('data-as-surface', 'tips');
            tipBox.innerHTML = tipHtml;
            root.insertBefore(tipBox, root.firstChild);
        }
        var extraHtml = '';
        var lastReadSection = '';
        surfaceRows.forEach(function (place) {
            var field = fieldOf(place.fieldId);
            if (!field || field.formType === 'widget') return;
            if (String(sceneId).indexOf('audit.') === 0) {
                if (root.querySelector('[data-as-field="' + field.id + '"]') || shownFieldLabel(root, field.label)) return;
                if (place.section && place.section !== lastReadSection) {
                    extraHtml += '<div class="supplier-detail-section-title">' + esc(place.section) + '</div>';
                    lastReadSection = place.section;
                }
                var params = paramLabels(field);
                var fromSystem = !place.linked;
                var shown = fromSystem ? (auditFilledValue(opts.record, field) || '系统填入') : (auditFilledValue(opts.record, field) || '—');
                var note = '';
                if (fromSystem && shown !== '系统填入') note = '系统填入';
                if (params.length) note = note ? (note + '；参数：' + params.join('、')) : ('参数：' + params.join('、'));
                extraHtml += '<div class="audit-detail-row" data-as-field="' + esc(field.id) + '" data-as-readonly="1">' +
                    '<span class="audit-detail-row__label">' + esc(field.label) + '</span>' +
                    '<span class="audit-detail-row__value">' + esc(shown) +
                    (note ? '<div>' + esc(note) + '</div>' : '') +
                    '</span></div>';
                return;
            }
            if (field.origin === 'system') {
                if (!place.linked || root.querySelector('[data-as-field="' + field.id + '"]')) return;
            }
            var value = opts.record && opts.record.archiveExtra ? opts.record.archiveExtra[field.id] : '';
            var required = fieldIsRequired(field, place.required);
            var control;
            if (opts.mode === 'detail') control = esc(value || '—');
            else if (field.kind === 'derived') {
                control = controlHtml(field, required, 'as_' + field.id);
                if (value) control = control.replace('value=""', 'value="' + esc(value) + '"');
            } else if (field.formType === 'radio' || field.formType === 'check') {
                control = controlHtml(field, required, 'as_' + field.id);
            } else {
                control = '<input class="erp-input h5-input shop-h5-input" data-as-extra-input data-as-input="' + esc(field.id) + '" value="' + esc(value || '') + '">';
            }
            extraHtml += '<div class="audit-detail-row h5-field shop-h5-field" data-as-extra="' + esc(field.id) + '" data-as-field="' + esc(field.id) + '"' +
                (required ? ' data-as-required="1"' : '') + '>' +
                '<span class="audit-detail-row__label h5-lab">' + (required ? '<span class="audit-req">*</span>' : '') + esc(field.label) + '</span>' +
                '<span class="audit-detail-row__value">' + control + '</span></div>';
        });
        if (extraHtml) {
            var extraBox = global.document.createElement('div');
            extraBox.setAttribute('data-as-surface', 'fields');
            extraBox.innerHTML = extraHtml;
            root.appendChild(extraBox);
        }
        bindLive(root);
    }

    function readSurfaceExtras(root, record) {
        if (!root || !record) return '';
        var extra = record.archiveExtra || {};
        var missing = '';
        root.querySelectorAll('[data-as-extra]').forEach(function (node) {
            if (node.style.display === 'none' || node.getAttribute('data-as-depend-hide') === '1') return;
            var id = node.getAttribute('data-as-extra');
            var value = readControlValue(root, id);
            if (!value) {
                var input = node.querySelector('[data-as-extra-input], [data-as-input]');
                if (input) value = String(input.value || '').trim();
            }
            if (!value && node.getAttribute('data-as-required') === '1') {
                var lab = node.querySelector('.audit-detail-row__label, .h5-lab');
                missing = missing || ('请填写' + (lab ? lab.textContent.replace(/\*/g, '').trim() : ''));
            }
            extra[id] = value;
        });
        record.archiveExtra = extra;
        var expired = '';
        read().fields.forEach(function (field) {
            expired = expired || hostExpired(root, field);
        });
        return missing || expired;
    }

    function extraFilterControl(field) {
        var label = field ? field.label : '';
        if (field && (field.formType === 'radio' || field.formType === 'select' || field.formType === 'check') && (field.options || []).length) {
            return '<select><option value="">全部</option>' +
                (field.options || []).map(function (opt) {
                    var val = typeof opt === 'string' ? opt : (opt.value || opt.label || '');
                    var text = typeof opt === 'string' ? opt : (opt.label || opt.value || '');
                    return '<option value="' + esc(val) + '">' + esc(text) + '</option>';
                }).join('') + '</select>';
        }
        var type = 'text';
        if (field && (field.formType === 'date' || field.dataType === 'date' || field.formType === 'datetime' || field.dataType === 'datetime')) type = 'date';
        else if (field && (field.formType === 'time' || field.dataType === 'time')) type = 'time';
        return '<div class="input-wrapper"><input type="' + type + '" placeholder="请输入' + esc(label) + '"><span class="clear-btn">×</span></div>';
    }

    function ensureExtraFilter(form, actions, fieldId) {
        var exist = form.querySelector('[data-as-list-extra="' + fieldId + '"]');
        if (exist) return exist;
        var field = fieldOf(fieldId);
        var group = global.document.createElement('div');
        group.className = 'form-group';
        group.setAttribute('data-as-list-extra', fieldId);
        group.innerHTML = '<label>' + esc(field ? field.label : fieldId) + '</label>' + extraFilterControl(field);
        if (actions) form.insertBefore(group, actions);
        else form.appendChild(group);
        return group;
    }

    function dressListFilters(sceneId) {
        var form = global.document.querySelector('.search-form');
        if (!form || !sceneId) return;
        var actions = form.querySelector('.form-actions');
        sysFiltersOf(sceneId).forEach(function (item) {
            var el = global.document.getElementById(item.id);
            if (!el) return;
            var group = el.closest('.form-group');
            if (!group) return;
            group.setAttribute('data-as-sys-filter', item.id);
            var lab = group.querySelector('label');
            if (lab) lab.textContent = filterLabel(sceneId, item);
        });
        var configured = filtersOf(sceneId);
        var visible = {};
        configured.forEach(function (row) {
            if (row.hidden) return;
            visible[row.id] = row;
            if (row.kind === 'field') ensureExtraFilter(form, actions, row.id);
        });
        form.querySelectorAll('[data-as-sys-filter]').forEach(function (group) {
            var id = group.getAttribute('data-as-sys-filter');
            if (!visible[id] || visible[id].kind === 'field') {
                group.style.display = 'none';
                var input = group.querySelector('input, select');
                if (input) input.value = '';
            } else {
                group.style.display = '';
            }
        });
        form.querySelectorAll('[data-as-list-extra]').forEach(function (group) {
            var id = group.getAttribute('data-as-list-extra');
            if (!visible[id] || visible[id].kind !== 'field') group.remove();
        });
        configured.forEach(function (row) {
            if (row.hidden) return;
            var group = row.kind === 'field'
                ? form.querySelector('[data-as-list-extra="' + row.id + '"]')
                : form.querySelector('[data-as-sys-filter="' + row.id + '"]');
            if (group && actions) form.insertBefore(group, actions);
        });
    }

    function queryText(input) {
        if (!input || !String(input.value || '').trim()) return '';
        if (input.tagName === 'SELECT') {
            var opt = input.options[input.selectedIndex];
            return String((opt && opt.text) || input.value || '').trim();
        }
        return String(input.value || '').trim();
    }

    function rowExtra(tr) {
        try { return JSON.parse(tr.getAttribute('data-archive-extra') || '{}'); } catch (e) { return {}; }
    }

    function writeRowExtra(tr, extra) {
        tr.setAttribute('data-archive-extra', JSON.stringify(extra || {}));
    }

    function cellTextByBiz(tr, index) {
        var cell = tr.querySelector('[data-as-biz-index="' + index + '"]');
        return cell ? String(cell.textContent || '').replace(/\s+/g, ' ').trim() : '';
    }

    function fieldFilterValue(tr, field) {
        if (!field) return '';
        var table = tr.closest('table');
        var head = table ? table.querySelector('[data-as-sys-col="col:' + field.label + '"]') : null;
        if (head) {
            var fromCol = cellTextByBiz(tr, head.getAttribute('data-as-biz-index'));
            if (fromCol) return fromCol;
        }
        var own = tr.querySelector('[data-as-field="' + field.id + '"]');
        if (own && String(own.textContent || '').trim()) return String(own.textContent || '').replace(/\s+/g, ' ').trim();
        var extra = rowExtra(tr);
        return String(extra[field.id] || extra[field.code] || '').trim();
    }

    function rowMatchesExtraFilters(tr) {
        var groups = global.document.querySelectorAll('[data-as-list-extra]');
        var i;
        for (i = 0; i < groups.length; i++) {
            var input = groups[i].querySelector('input, select');
            var q = queryText(input);
            if (!q) continue;
            var field = fieldOf(groups[i].getAttribute('data-as-list-extra'));
            var val = fieldFilterValue(tr, field);
            if (!val || (val !== q && val.indexOf(q) < 0)) return false;
        }
        return true;
    }

    function domCells(row) {
        var out = [];
        var child = row.firstElementChild;
        while (child) {
            if (child.tagName === 'TD' || child.tagName === 'TH') out.push(child);
            child = child.nextElementSibling;
        }
        return out;
    }

    function isSerialCell(cell) {
        return cell.classList.contains('lf-row-no-td') || cell.classList.contains('lf-row-no-th');
    }

    function isExtraCell(cell) {
        return cell.classList.contains('as-list-extra-td') || cell.classList.contains('as-list-extra-th');
    }

    function headerPlain(cell) {
        return String(cell.textContent || '').replace(/\s+/g, '').replace(/[:：*]/g, '');
    }

    function fieldKind(field) {
        return field ? (field.formType || field.dataType || '') : '';
    }

    function demoFieldValue(field, index) {
        var opts = (field && field.options) || [];
        if (opts.length) {
            var opt = opts[index % opts.length];
            return typeof opt === 'string' ? opt : String(opt.label || opt.value || '');
        }
        var kind = fieldKind(field);
        var n = (index % 3) + 1;
        if (kind === 'date') return '2026-03-0' + n;
        if (kind === 'datetime') return '2026-03-0' + n + 'T09:00';
        if (kind === 'time') return ['09:00', '12:00', '18:00'][index % 3];
        return '示例' + n;
    }

    function keepFieldValue(field, val) {
        if (!val) return false;
        var kind = fieldKind(field);
        if (kind === 'date' || kind === 'datetime') return /^\d{4}-\d{2}-\d{2}/.test(val);
        if (kind === 'time') return /^\d{2}:\d{2}/.test(val);
        return true;
    }

    function stampListTable(table) {
        var header = table.tHead && table.tHead.rows[0];
        if (!header) return;
        if (header.getAttribute('data-as-stamped') !== '1') {
            var biz = 0;
            domCells(header).forEach(function (cell) {
                if (isSerialCell(cell) || isExtraCell(cell)) return;
                cell.setAttribute('data-as-biz-index', String(biz));
                if (headerPlain(cell) === '操作') cell.setAttribute('data-as-op', '1');
                else cell.setAttribute('data-as-sys-col', 'col:' + headerPlain(cell));
                biz += 1;
            });
            header.setAttribute('data-as-stamped', '1');
        }
        var headByIndex = {};
        domCells(header).forEach(function (cell) {
            if (isSerialCell(cell) || isExtraCell(cell)) return;
            headByIndex[cell.getAttribute('data-as-biz-index')] = cell;
        });
        Array.prototype.forEach.call(table.tBodies[0].rows, function (tr) {
            if (tr.getAttribute('data-as-stamped') === '1') return;
            if (tr.querySelector('td[colspan]')) return;
            var cells = domCells(tr).filter(function (cell) { return !isSerialCell(cell) && !isExtraCell(cell); });
            if (!cells.length) return;
            cells.forEach(function (cell, index) {
                var head = headByIndex[String(index)];
                if (!head) return;
                cell.setAttribute('data-as-biz-index', head.getAttribute('data-as-biz-index'));
                if (head.getAttribute('data-as-op') === '1') cell.setAttribute('data-as-op', '1');
                else cell.setAttribute('data-as-sys-col', head.getAttribute('data-as-sys-col') || '');
            });
            tr.setAttribute('data-as-stamped', '1');
        });
    }

    function layoutListRow(row, columns, sceneId, rowIndex) {
        var serial = null;
        var op = null;
        var byCol = {};
        domCells(row).forEach(function (cell) {
            if (isSerialCell(cell)) { serial = cell; return; }
            if (isExtraCell(cell)) { cell.remove(); return; }
            if (cell.getAttribute('data-as-op') === '1') op = cell;
            var id = cell.getAttribute('data-as-sys-col');
            if (id) byCol[id] = cell;
        });
        var visible = {};
        (columns || []).forEach(function (col) {
            if (col.kind !== 'field') visible[col.id] = true;
        });
        Object.keys(byCol).forEach(function (id) {
            byCol[id].style.display = visible[id] ? '' : 'none';
        });
        var isHeader = row.tagName === 'TR' && row.parentElement && row.parentElement.tagName === 'THEAD';
        (columns || []).forEach(function (col) {
            if (col.kind !== 'field') {
                if (byCol[col.id]) row.appendChild(byCol[col.id]);
                return;
            }
            var field = fieldOf(col.id);
            var cell = global.document.createElement(isHeader ? 'th' : 'td');
            cell.className = isHeader ? 'as-list-extra-th' : 'as-list-extra-td';
            cell.setAttribute('data-as-field', col.id);
            if (isHeader) cell.textContent = columnLabel(sceneId, col);
            else {
                var extra = rowExtra(row);
                var val = keepFieldValue(field, extra[col.id]) ? extra[col.id] : demoFieldValue(field, rowIndex);
                if (extra[col.id] !== val) {
                    extra[col.id] = val;
                    writeRowExtra(row, extra);
                }
                cell.textContent = val;
            }
            row.appendChild(cell);
        });
        Object.keys(byCol).forEach(function (id) {
            if (!visible[id]) row.appendChild(byCol[id]);
        });
        if (op) row.appendChild(op);
        if (serial && row.firstElementChild !== serial) row.insertBefore(serial, row.firstElementChild);
    }

    function seedFilterOnlyValues(sceneId, table) {
        var configured = filtersOf(sceneId);
        var rows = table.tBodies[0] ? table.tBodies[0].rows : [];
        configured.forEach(function (item) {
            if (item.kind !== 'field') return;
            var field = fieldOf(item.id);
            if (!field) return;
            var head = table.querySelector('[data-as-sys-col="col:' + field.label + '"]');
            if (head) return;
            Array.prototype.forEach.call(rows, function (tr, index) {
                if (tr.querySelector('td[colspan]')) return;
                var extra = rowExtra(tr);
                if (keepFieldValue(field, extra[item.id])) return;
                extra[item.id] = demoFieldValue(field, index);
                writeRowExtra(tr, extra);
            });
        });
    }

    function dressListColumns(sceneId) {
        var table = global.document.querySelector('.table-section table');
        if (!table || !table.tHead || !table.tBodies[0] || !sceneId) return;
        stampListTable(table);
        var columns = columnsOf(sceneId);
        layoutListRow(table.tHead.rows[0], columns, sceneId, 0);
        Array.prototype.forEach.call(table.tBodies[0].rows, function (tr, index) {
            if (!tr.getAttribute('data-as-stamped')) return;
            layoutListRow(tr, columns, sceneId, index);
        });
        seedFilterOnlyValues(sceneId, table);
        table.setAttribute('data-as-col-layout', '1');
    }

    function applyExtraListFilters(pm) {
        var file = String(global.location && global.location.pathname || '').split('/').pop() || '';
        var sceneId = LIST_PAGES[file.replace(/\.html$/i, '')];
        if (sceneId) dressListColumns(sceneId);
        var tbody = global.document.getElementById((pm && pm.config && pm.config.tableBodyId) || 'tableBody');
        if (!tbody) return;
        tbody.querySelectorAll('tr').forEach(function (tr) {
            if (tr.style.display === 'none') return;
            if (tr.querySelector('td[colspan]')) return;
            if (!rowMatchesExtraFilters(tr)) tr.style.display = 'none';
        });
        if (pm && typeof pm.refreshPagination === 'function') pm.refreshPagination();
    }

    function clearExtraListFilters() {
        global.document.querySelectorAll('[data-as-list-extra] input, [data-as-list-extra] select').forEach(function (el) {
            el.value = '';
        });
    }

    function bootListFilters() {
        var file = String(global.location && global.location.pathname || '').split('/').pop() || '';
        var page = file.replace(/\.html$/i, '');
        var sceneId = LIST_PAGES[page];
        if (!sceneId) return;
        function run() {
            dressListColumns(sceneId);
            dressListFilters(sceneId);
        }
        run();
        global.setTimeout(run, 0);
        global.setTimeout(run, 500);
    }

    if (global.document) {
        if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', bootListFilters);
        else bootListFilters();
    }

    global.LfArchiveSchema = {
        groups: GROUPS,
        scenes: SCENES,
        apis: APIS,
        apiParamRequired: apiParamRequired,
        apiBindings: apiBindings,
        matches: MATCHES,
        formLabel: FORM_LABEL,
        typeLabel: TYPE_LABEL,
        isNumericType: isNumericType,
        read: read,
        sceneOf: sceneOf,
        fieldOf: fieldOf,
        fieldIsRequired: fieldIsRequired,
        metricOf: metricOf,
        templateOf: templateOf,
        templateForEdit: templateForEdit,
        templateLive: templateLive,
        discardScheme: discardScheme,
        menus: MENUS,
        entries: ENTRIES,
        entryOf: entryOf,
        saveTemplate: saveTemplate,
        publishTemplate: publishTemplate,
        archiveSceneOf: archiveSceneOf,
        linkSourcesOf: linkSourcesOf,
        groupNamesOf: function (sceneId) {
            var tpl = templateOf(sceneId);
            return tpl ? ownGroupNames(tpl) : [];
        },
        groupFields: groupFields,
        placementsFor: placementsFor,
        tipOf: tipOf,
        saveTip: saveTip,
        removeTip: removeTip,
        tipUsages: tipUsages,
        surfacesOf: surfacesOf,
        syncSurface: syncSurface,
        readSurfaceExtras: readSurfaceExtras,
        saveField: saveField,
        removeField: removeField,
        saveMetric: saveMetric,
        removeMetric: removeMetric,
        sysFiltersOf: sysFiltersOf,
        defaultFilters: defaultFilters,
        filtersOf: filtersOf,
        filterLabel: filterLabel,
        sysColumnsOf: sysColumnsOf,
        defaultColumns: defaultColumns,
        columnsOf: columnsOf,
        columnLabel: columnLabel,
        listPageLabel: listPageLabel,
        dressListFilters: dressListFilters,
        applyExtraListFilters: applyExtraListFilters,
        clearExtraListFilters: clearExtraListFilters,
        fieldsForScene: fieldsForScene,
        enumFields: enumFields,
        enumOptionsOf: enumOptionsOf,
        mountWizard: mountWizard,
        mountPeople: mountPeople,
        layoutWizard: layoutWizard,
        layoutPeople: layoutPeople,
        validateHost: validateHost,
        capture: capture,
        metricBlock: metricBlock,
        paintMetricHints: paintMetricHints,
        mountPeopleMetrics: mountPeopleMetrics,
        reset: function () {
            write(decorateSeed(seed()));
        }
    };
})(window);
