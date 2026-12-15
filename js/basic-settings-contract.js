/**
 * 基础设置 · 合同管理（法大大电子签原型）
 * 演示数据写入 localStorage，刷新后仍可验收。
 */
(function (global) {
  'use strict';

  var STORE_KEY = 'lf_contract_proto_v1';
  var wp = global.wmsPath || { page: function (f) { return f; } };

  var STORE_PARTNER_TYPES = ['加盟店', '联营店', '直营店'];

  var CATALOG_VERSION = 'fdd-20261109-one-tpl';

  var SCENES = [
    { id: 'store', name: '门店合作', partyType: '门店', partyKind: 'corp', partyHint: '企业/个体户', fill: ['门店名称', '统一社会信用代码', '经营负责人', '门店地址', '联系电话'] },
    { id: 'supplier', name: '供应商合作', partyType: '供应商', partyKind: 'corp', partyHint: '企业/个体户', fill: ['供应商名称', '统一社会信用代码', '法定代表人', '注册地址', '联系电话'] },
    { id: 'trader', name: '贸易商合作', partyType: '贸易商', partyKind: 'corp', partyHint: '企业/个体户', fill: ['贸易商名称', '统一社会信用代码', '法定代表人', '注册地址', '联系电话'] },
    { id: 'demand', name: 'RBT需求签署', partyType: '需求双方', partyKind: 'corp', partyHint: '按合同区分', manual: false, fill: ['需求单号', '门店名称', '贸易商名称', '商品金额'] },
    { id: 'provider', name: '服务商合作', partyType: '服务商', partyKind: 'corp', partyHint: '企业/个体户', fill: ['服务商名称', '统一社会信用代码', '法定代表人', '注册地址', '联系电话'] }
  ];

  var FILL_CODES = {
    '门店名称': 'store_name',
    '统一社会信用代码': 'credit_code',
    '经营负责人': 'manager_name',
    '门店地址': 'store_address',
    '联系电话': 'mobile',
    '供应商名称': 'supplier_name',
    '贸易商名称': 'trader_name',
    '法定代表人': 'legal_person',
    '注册地址': 'reg_address',
    '结款方式': 'pay_method',
    '结算策略': 'settle_strategy',
    '结算起算节点': 'settle_trigger',
    '结算周期': 'settle_cycle',
    '零售结算策略': 'retail_settle_strategy',
    '零售起算节点': 'retail_settle_trigger',
    '零售结算周期': 'retail_settle_cycle',
    '代采结算策略': 'procure_settle_strategy',
    '代采起算节点': 'procure_settle_trigger',
    '代采结算周期': 'procure_settle_cycle',
    '需求单号': 'demand_code',
    '商品金额': 'goods_amount'
  };

  var SEALS = [
    { id: 'SEAL-LF-001', name: '冷丰合同专用章' },
    { id: 'SEAL-LF-002', name: '冷丰财务专用章' }
  ];

  function corpActors(partyRole) {
    return [
      { actorId: '甲方', role: '平台方', actorType: 'corp', signMode: 'auto', keyword: '甲方签署' },
      { actorId: '乙方', role: partyRole, actorType: 'corp', signMode: 'manual', keyword: '乙方签署' }
    ];
  }

  /** 法大大一份签署任务模板。多份合同是这份模板里的文档，不能把多个模板合成一条任务。 */
  var REMOTE_TEMPLATES = [
    {
      id: 'STPL-ST-JOIN', name: '冷丰加盟门店合作签署模板', scene: 'store', launch: 'auto', signInOrder: true,
      partnerTypes: ['加盟店'], actors: corpActors('门店'),
      fill: ['门店名称', '统一社会信用代码', '经营负责人', '门店地址', '联系电话'],
      docs: [
        { id: 'DOC-ST-BRAND', name: '冷丰品牌合作合同', bodyId: 'TPL001' },
        { id: 'DOC-ST-CLEAR', name: '冷丰加盟门店资金清分结算合同', bodyId: 'TPL002' }
      ],
      /* 法大大签署模板详情：文档 → 角色 → 控件。签署顺序按 orderNo。 */
      controls: [
        {
          docId: '21111219',
          docName: '冷丰品牌合作合同_副本.docx',
          actors: [
            {
              actorId: '门店', actorType: 'corp', orderNo: 1, permissions: ['operator_sign'], identName: '杭州万达店',
              fields: [
                { fieldId: '4753638504', fieldName: '签名1', fieldType: 'person_sign', pageNo: 2 },
                { fieldId: '6268297093', fieldName: '签署日期2', fieldType: 'date_sign', pageNo: 2 }
              ]
            },
            {
              actorId: '平台方', actorType: 'corp', orderNo: 2, permissions: ['sign'], identName: '冷丰合同测试',
              fields: [
                { fieldId: '3137903264', fieldName: '印章1', fieldType: 'corp_seal', pageNo: 2 },
                { fieldId: '2487032433', fieldName: '签署日期1', fieldType: 'date_sign', pageNo: 2 }
              ]
            }
          ]
        },
        {
          docId: '6180616',
          docName: '冷丰品牌_副本.docx',
          actors: [
            {
              actorId: '门店', actorType: 'corp', orderNo: 1, permissions: ['operator_sign'], identName: '杭州万达店',
              fields: [
                { fieldId: '1982514207', fieldName: '签名2', fieldType: 'person_sign', pageNo: 2 },
                { fieldId: '6448609846', fieldName: '签署日期3', fieldType: 'date_sign', pageNo: 2 }
              ]
            },
            {
              actorId: '平台方', actorType: 'corp', orderNo: 2, permissions: ['sign'], identName: '冷丰合同测试',
              fields: [
                { fieldId: '4934640989', fieldName: '印章3', fieldType: 'corp_seal', pageNo: 2 },
                { fieldId: '8029769827', fieldName: '签署日期4', fieldType: 'date_sign', pageNo: 2 }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'STPL-ST-BRAND', name: '冷丰门店品牌合作签署模板', scene: 'store', launch: 'auto', signInOrder: true,
      partnerTypes: ['联营店', '直营店'], actors: corpActors('门店'),
      fill: ['门店名称', '统一社会信用代码', '经营负责人', '门店地址', '联系电话'],
      docs: [
        { id: 'DOC-ST-BRAND', name: '冷丰品牌合作合同', bodyId: 'TPL001' }
      ]
    },
    {
      id: 'STPL-SUP-IN', name: '冷丰平台供应商入驻签署模板', scene: 'supplier', launch: 'auto', signInOrder: true,
      actors: corpActors('供应商'),
      fill: ['供应商名称', '统一社会信用代码', '法定代表人', '注册地址', '联系电话'],
      docs: [
        { id: 'DOC-SUP-IN', name: '冷丰平台供应商入驻合作协议', bodyId: 'TPL003' },
        { id: 'DOC-SUP-CLEAR', name: '冷丰平台供应商资金清分结算合同', bodyId: 'TPL004' }
      ]
    },
    {
      id: 'STPL-SUP-MAN', name: '冷丰平台供应商补充合作确认书', scene: 'supplier', launch: 'manual', signInOrder: false,
      actors: corpActors('供应商'),
      fill: ['供应商名称', '统一社会信用代码', '联系电话'],
      docs: [
        { id: 'DOC-SUP-MAN', name: '冷丰平台供应商补充合作确认书', bodyId: '' }
      ]
    },
    {
      id: 'STPL-SUP-003', name: '冷丰平台供应商结算信息变更补充协议', scene: 'supplier', launch: 'supplement', signInOrder: true,
      actors: corpActors('供应商'),
      fill: ['供应商名称', '统一社会信用代码', '法定代表人', '注册地址', '联系电话', '结款方式', '零售结算策略', '零售起算节点', '零售结算周期', '代采结算策略', '代采起算节点', '代采结算周期'],
      docs: [
        { id: 'DOC-SUP-SETTLE', name: '冷丰平台供应商结算信息变更补充协议', bodyId: 'TPL007' }
      ]
    },
    {
      id: 'STPL-TRD-IN', name: '冷丰平台贸易商入驻签署模板', scene: 'trader', launch: 'auto', signInOrder: true,
      actors: corpActors('贸易商'),
      fill: ['贸易商名称', '统一社会信用代码', '法定代表人', '注册地址', '联系电话'],
      docs: [
        { id: 'DOC-TRD-IN', name: '冷丰平台贸易商入驻合作协议', bodyId: 'TPL009' }
      ]
    },
    {
      id: 'STPL-RBT-SALE', name: '销售合同签署模板', scene: 'demand', launch: 'confirm', signInOrder: true,
      actors: [
        { actorId: '门店', role: '门店', actorType: 'corp', signMode: 'manual', keyword: '甲方签署' },
        { actorId: '贸易商', role: '贸易商', actorType: 'corp', signMode: 'manual', keyword: '乙方签署' }
      ],
      fill: ['需求单号', '门店名称', '贸易商名称', '商品金额'],
      docs: [
        { id: 'DOC-RBT-SALE', name: '销售合同', bodyId: 'TPL001' }
      ]
    },
    {
      id: 'STPL-RBT-BUY', name: '采购合同签署模板', scene: 'demand', launch: 'confirm', signInOrder: true,
      actors: [
        { actorId: '贸易商', role: '贸易商', actorType: 'corp', signMode: 'manual', keyword: '甲方签署' },
        { actorId: '冷丰供应链', role: '冷丰供应链', actorType: 'corp', signMode: 'auto', keyword: '乙方签署' }
      ],
      fill: ['需求单号', '贸易商名称', '商品金额'],
      docs: [
        { id: 'DOC-RBT-BUY', name: '采购合同', bodyId: 'TPL004' }
      ]
    }
  ];

  var TASK_STATUS = {
    wait_auth: { label: '待对方授权', cls: 'ct-tag--warn' },
    sign_progress: { label: '签署中', cls: 'ct-tag--info' },
    sign_completed: { label: '已完成', cls: 'ct-tag--ok' },
    overdue: { label: '已逾期', cls: 'ct-tag--danger' },
    cancelled: { label: '已撤销', cls: 'ct-tag--muted' },
    terminated: { label: '已终止', cls: 'ct-tag--danger' },
    voiding: { label: '作废中', cls: 'ct-tag--warn' },
    voided: { label: '已作废', cls: 'ct-tag--muted' }
  };

  var AUTH_STATUS = {
    none: { label: '未授权', cls: 'ct-tag--muted' },
    pending: { label: '授权中', cls: 'ct-tag--warn' },
    done: { label: '已授权', cls: 'ct-tag--ok' },
    expired: { label: '已失效', cls: 'ct-tag--danger' }
  };

  var IDENT_STATUS = {
    none: { label: '未实名', cls: 'ct-tag--muted' },
    done: { label: '已实名', cls: 'ct-tag--ok' }
  };

  function sceneOf(id) {
    return SCENES.filter(function (s) { return s.id === id; })[0] || SCENES[0];
  }

  function defaultActors(sceneId) {
    return corpActors(sceneOf(sceneId).partyType);
  }

  function remoteOfId(remoteId) {
    return REMOTE_TEMPLATES.filter(function (item) { return item.id === remoteId; })[0] || null;
  }

  function cloneRemote(remote) {
    return {
      name: remote.name,
      scene: remote.scene,
      remoteId: remote.id,
      remoteName: remote.name,
      status: 'on',
      autoStart: remote.launch === 'auto',
      autoStartOnboard: false,
      autoStartConfirm: remote.launch === 'confirm',
      kind: remote.launch === 'supplement' ? 'supplement' : '',
      signInOrder: !!remote.signInOrder,
      actors: (remote.actors || []).map(function (actor) { return Object.assign({}, actor); }),
      docs: (remote.docs || []).map(function (doc) { return Object.assign({}, doc); }),
      fill: (remote.fill || []).slice(),
      storePartnerTypes: remote.partnerTypes ? remote.partnerTypes.slice() : [],
      storePartnerType: remote.partnerTypes && remote.partnerTypes[0] ? remote.partnerTypes[0] : '',
      bizLines: [],
      brandNames: [],
      updatedAt: '2026-11-09 13:40'
    };
  }

  function seed() {
    return {
      config: {
        env: 'uat',
        appId: '80001234',
        appSecret: 'demo-secret-****',
        openCorpId: 'OC-LENGFENG-001',
        serverUrl: 'https://uat-api.fadada.com/api/v5',
        callbackUrl: 'https://erp.lengfeng.example/api/contract/fadada/callback',
        corpName: '浙江冷丰供应链科技有限公司',
        corpIdentNo: '91330000MA2XXXXX1X',
        corpAuthStatus: 'done',
        businessId: 'BIZ-LF-COOP-001',
        sealId: 'SEAL-LF-001',
        sealName: '冷丰合同专用章',
        platformSubjects: [{
          id: 'PS001',
          corpName: '浙江冷丰供应链科技有限公司',
          corpIdentNo: '91330000MA2XXXXX1X',
          corpAuthStatus: 'done',
          businessId: 'BIZ-LF-COOP-001',
          sealId: 'SEAL-LF-001',
          sealName: '冷丰合同专用章'
        }],
        connectedAt: '2026-08-20 10:12:00'
      },
      catalogVersion: CATALOG_VERSION,
      templates: [
        Object.assign({ id: 'TPL001' }, cloneRemote(remoteOfId('STPL-ST-JOIN'))),
        Object.assign({ id: 'TPL002' }, cloneRemote(remoteOfId('STPL-ST-BRAND'))),
        Object.assign({ id: 'TPL003' }, cloneRemote(remoteOfId('STPL-SUP-IN'))),
        Object.assign({ id: 'TPL008' }, cloneRemote(remoteOfId('STPL-SUP-MAN'))),
        Object.assign({ id: 'TPL007' }, cloneRemote(remoteOfId('STPL-SUP-003'))),
        Object.assign({ id: 'TPL009' }, cloneRemote(remoteOfId('STPL-TRD-IN'))),
        Object.assign({ id: 'TPL010' }, cloneRemote(remoteOfId('STPL-RBT-SALE'))),
        Object.assign({ id: 'TPL011' }, cloneRemote(remoteOfId('STPL-RBT-BUY')))
      ],
      parties: [
        { id: 'P001', type: 'store', partnerDivision: '加盟店', name: '鲜丰水果文一西路店', identNo: '91330106MA2A11111A', contact: '周敏 138****2201', identStatus: 'done', authStatus: 'done', fadadaId: 'C-XF-001', authAt: '2026-08-18 11:20' },
        { id: 'P002', type: 'store', partnerDivision: '联营店', name: '老城烧烤武林店', identNo: '91330105MA2B22222B', contact: '马东 139****8832', identStatus: 'done', authStatus: 'none', fadadaId: '', authAt: '' },
        { id: 'P003', type: 'supplier', name: '杭州鲜达供应链有限公司', identNo: '91330100MA2C33333C', contact: '陈可 137****6608', identStatus: 'done', authStatus: 'done', fadadaId: 'C-XD-003', authAt: '2026-08-15 09:02' },
        { id: 'P004', type: 'supplier', name: '宁波绿源食品有限公司', identNo: '91330200MA2D44444D', contact: '林悦 136****4410', identStatus: 'done', authStatus: 'pending', fadadaId: '', authAt: '2026-08-25 18:10' },
        { id: 'P011', type: 'store', partnerDivision: '直营店', name: '中心店01', identNo: '91330106MA2E55555E', contact: '牛店长 13812348001', identStatus: 'done', authStatus: 'none', fadadaId: '', authAt: '' },
        { id: 'P012', type: 'store', partnerDivision: '加盟店', name: '蒋村公交站店', identNo: '91330106MA2F66666F', contact: '赵启 13700001111', identStatus: 'done', authStatus: 'done', fadadaId: 'C-JC-012', authAt: '2026-10-12 11:00' },
        { id: 'P013', type: 'store', partnerDivision: '联营店', name: '西溪湿地南门店', identNo: '91330106MA2G77777G', contact: '陈夏 13600002222', identStatus: 'done', authStatus: 'done', fadadaId: 'C-XX-013', authAt: '2026-10-08 10:12' },
        { id: 'P014', type: 'supplier', name: '华东辅料仓配', identNo: '91330100MA2H88888H', contact: '周宁 13500003333', identStatus: 'done', authStatus: 'done', fadadaId: 'C-HD-014', authAt: '2026-09-20 09:00' },
        { id: 'P901', type: 'store', name: '西湖中心生鲜店', identNo: '91330106MA2J99999J', contact: '喻巧 13800002023', identStatus: 'done', authStatus: 'done', fadadaId: 'C-XH-901', authAt: '2026-10-18 09:20' },
        { id: 'P902', type: 'trader', name: '杭州鲜达贸易有限公司', identNo: '91330100MA2K10101K', contact: '鲜达 13800001001', identStatus: 'done', authStatus: 'done', fadadaId: 'C-XD-902', authAt: '2026-10-18 10:00' },
        { id: 'P101', type: 'store', partnerDivision: '直营店', name: '冷丰演示门店', identNo: '91330106MA2L20201L', contact: '赵小九 138****2211', identStatus: 'done', authStatus: 'done', fadadaId: 'C-LF-101', authAt: '2026-04-24 10:30' },
        { id: 'P102', type: 'store', partnerDivision: '加盟店', name: '五角场体验店', identNo: '91310110MA2L20202L', contact: '孙丽 188****7765', identStatus: 'done', authStatus: 'done', fadadaId: 'C-WJ-102', authAt: '2026-04-23 15:20' },
        { id: 'P103', type: 'store', partnerDivision: '联营店', name: '张江快闪店', identNo: '91310115MA2L20203L', contact: '陈晨 186****9001', identStatus: 'done', authStatus: 'pending', fadadaId: '', authAt: '' },
        { id: 'P104', type: 'supplier', name: '小牛供应链', identNo: '91330100MA2L20204L', contact: '牛强 159****7788', identStatus: 'done', authStatus: 'done', fadadaId: 'C-XN-104', authAt: '2026-04-24 08:40' },
        { id: 'P105', type: 'supplier', name: '珠宝集采中心', identNo: '91330100MA2L20205L', contact: '钱多多 177****9271', identStatus: 'done', authStatus: 'done', fadadaId: 'C-ZB-105', authAt: '2026-04-23 12:30' },
        { id: 'P106', type: 'trader', name: '上海冷链融资租赁有限公司', identNo: '91310000MA2L20206L', contact: '李航 138****1002', identStatus: 'done', authStatus: 'done', fadadaId: 'C-LL-106', authAt: '2026-11-07 15:30' },
        { id: 'P107', type: 'provider', name: '冷丰', identNo: '91330000MA2L20207L', contact: '林夏 138****1000', identStatus: 'done', authStatus: 'done', fadadaId: 'C-LF-107', authAt: '2026-01-06 09:10' },
        { id: 'P108', type: 'provider', name: '宁波海丰商业保理有限公司', identNo: '91330200MA2L20208L', contact: '陈可 138****1003', identStatus: 'done', authStatus: 'done', fadadaId: 'C-HF-108', authAt: '2026-11-06 10:00' }
      ],
      tasks: [
        { id: 'CT20260826001', name: '鲜丰水果文一西路店 · 冷丰品牌合作合同、冷丰加盟门店资金清分结算合同', scene: 'store', templateId: 'TPL001', storePartnerType: '加盟店', partyId: 'P001', status: 'sign_completed', platformSign: 'signed', signedDocIds: ['DOC-ST-BRAND', 'DOC-ST-CLEAR'], initiator: '李泽峰', createdAt: '2026-08-18 14:02', deadline: '2026-08-25 14:02', finishedAt: '2026-08-18 16:20', fadadaTaskId: 'ST-88001', signUrl: '' },
        { id: 'CT20260826002', name: '老城烧烤武林店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '联营店', partyId: 'P002', status: 'sign_progress', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-08-25 10:16', deadline: '2026-09-01 10:16', finishedAt: '', fadadaTaskId: 'ST-88002', signUrl: '' },
        { id: 'CT20260826003', name: '杭州鲜达供应链有限公司 · 冷丰平台供应商入驻合作协议、冷丰平台供应商资金清分结算合同', scene: 'supplier', templateId: 'TPL003', partyId: 'P003', status: 'sign_progress', platformSign: 'signed', signedDocIds: ['DOC-SUP-IN'], initiator: '采购-周宁', createdAt: '2026-08-24 09:40', deadline: '2026-11-30 09:40', finishedAt: '', fadadaTaskId: 'ST-88003', signUrl: '' },
        { id: 'CT20260826007', name: '宁波绿源食品有限公司 · 冷丰平台供应商入驻合作协议、冷丰平台供应商资金清分结算合同', scene: 'supplier', templateId: 'TPL003', partyId: 'P004', status: 'terminated', platformSign: 'signed', signedDocIds: [], initiator: '采购-周宁', createdAt: '2026-08-20 16:30', deadline: '2026-08-27 16:30', finishedAt: '2026-08-21 10:02', fadadaTaskId: 'ST-88007', signUrl: '' },
        { id: 'CT20261027001', name: '中心店01 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '直营店', partyId: 'P011', status: 'sign_progress', platformSign: 'failed', signedDocIds: [], initiator: '李泽峰', createdAt: '2026-10-26 09:30', deadline: '2026-11-16 09:30', finishedAt: '', fadadaTaskId: 'ST-88011', signUrl: '' },
        { id: 'CT20261027002', name: '蒋村公交站店 · 冷丰品牌合作合同、冷丰加盟门店资金清分结算合同', scene: 'store', templateId: 'TPL001', storePartnerType: '加盟店', partyId: 'P012', status: 'cancelled', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-10-12 11:20', deadline: '2026-10-19 11:20', finishedAt: '2026-10-13 16:05', fadadaTaskId: 'ST-88012', signUrl: '' },
        { id: 'CT20261027003', name: '西溪湿地南门店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '联营店', partyId: 'P013', status: 'voiding', platformSign: 'signed', signedDocIds: ['DOC-ST-BRAND'], initiator: '李泽峰', createdAt: '2026-10-08 14:10', deadline: '2026-10-15 14:10', finishedAt: '', fadadaTaskId: 'ST-88013', signUrl: '', abolishTaskId: '' },
        { id: 'CT20261027004', name: '华东辅料仓配 · 冷丰平台供应商入驻合作协议、冷丰平台供应商资金清分结算合同', scene: 'supplier', templateId: 'TPL003', partyId: 'P014', status: 'voided', platformSign: 'signed', signedDocIds: ['DOC-SUP-IN', 'DOC-SUP-CLEAR'], initiator: '采购-周宁', createdAt: '2026-09-28 10:00', deadline: '2026-10-05 10:00', finishedAt: '2026-10-18 09:40', fadadaTaskId: 'ST-88014', signUrl: '' },
        { id: 'CT20261128001', name: 'XQ00023 · 采购合同', scene: 'demand', templateId: 'TPL011', agreementNames: '采购合同', partyId: 'P902', partyNames: '杭州鲜达贸易有限公司、冷丰供应链', actorParties: { '贸易商': '杭州鲜达贸易有限公司', '冷丰供应链': '冷丰供应链' }, demandCode: 'XQ00023', storeCode: 'LF-LFGT-26080001', status: 'sign_completed', platformSign: 'signed', signedDocIds: ['DOC-RBT-BUY'], initiator: '确认签约', createdAt: '2026-10-20 11:20:00', deadline: '2026-10-27 11:20:00', finishedAt: '2026-10-20 11:26:33', fadadaTaskId: 'ST-RBT23002', signUrl: '', bizRef: 'rbt-demand:XQ00023:purchase' },
        { id: 'CT20261128002', name: 'XQ00023 · 销售合同', scene: 'demand', templateId: 'TPL010', agreementNames: '销售合同', partyId: 'P901', partyNames: '西湖中心生鲜店、杭州鲜达贸易有限公司', actorParties: { '门店': '西湖中心生鲜店', '贸易商': '杭州鲜达贸易有限公司' }, demandCode: 'XQ00023', storeCode: 'LF-LFGT-26080001', status: 'sign_completed', platformSign: 'signed', signedDocIds: ['DOC-RBT-SALE'], initiator: '确认签约', createdAt: '2026-10-20 11:20:00', deadline: '2026-10-27 11:20:00', finishedAt: '2026-10-20 11:26:33', fadadaTaskId: 'ST-RBT23001', signUrl: '', bizRef: 'rbt-demand:XQ00023:sale' },
        { id: 'CT20261204001', name: '冷丰演示门店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '直营店', partyId: 'P101', status: 'sign_progress', platformSign: 'pending', signedDocIds: [], initiator: '李泽峰', createdAt: '2026-12-01 09:20', deadline: '2026-12-20 09:20', finishedAt: '', fadadaTaskId: 'ST-91201', signUrl: '' },
        { id: 'CT20261204002', name: '冷丰演示门店 · 冷丰加盟门店资金清分结算合同', scene: 'store', templateId: 'TPL001', storePartnerType: '直营店', partyId: 'P101', status: 'sign_completed', platformSign: 'signed', signedDocIds: ['DOC-ST-CLEAR'], initiator: '李泽峰', createdAt: '2026-11-18 14:06', deadline: '2026-11-25 14:06', finishedAt: '2026-11-18 17:22', fadadaTaskId: 'ST-91202', signUrl: '' },
        { id: 'CT20261204003', name: '冷丰演示门店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '直营店', partyId: 'P101', status: 'sign_progress', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-11-02 11:08', deadline: '2026-11-09 11:08', finishedAt: '', fadadaTaskId: 'ST-91203', signUrl: '' },
        { id: 'CT20261204004', name: '冷丰演示门店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '直营店', partyId: 'P101', status: 'voiding', platformSign: 'signed', signedDocIds: ['DOC-ST-BRAND'], initiator: '李泽峰', createdAt: '2026-10-26 16:40', deadline: '2026-11-02 16:40', finishedAt: '', fadadaTaskId: 'ST-91204', signUrl: '', abolishTaskId: '' },
        { id: 'CT20261204005', name: '冷丰演示门店 · 冷丰加盟门店资金清分结算合同', scene: 'store', templateId: 'TPL001', storePartnerType: '直营店', partyId: 'P101', status: 'voided', platformSign: 'signed', signedDocIds: ['DOC-ST-CLEAR'], initiator: '李泽峰', createdAt: '2026-10-12 10:15', deadline: '2026-10-19 10:15', finishedAt: '2026-10-28 09:33', fadadaTaskId: 'ST-91205', signUrl: '' },
        { id: 'CT20261204006', name: '冷丰演示门店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '直营店', partyId: 'P101', status: 'cancelled', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-09-30 09:05', deadline: '2026-10-07 09:05', finishedAt: '2026-10-01 11:18', fadadaTaskId: 'ST-91206', signUrl: '' },
        { id: 'CT20261204007', name: '冷丰演示门店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '直营店', partyId: 'P101', status: 'terminated', platformSign: 'failed', signedDocIds: [], initiator: '李泽峰', createdAt: '2026-09-16 15:22', deadline: '2026-09-23 15:22', finishedAt: '2026-09-18 10:06', fadadaTaskId: 'ST-91207', signUrl: '' },
        { id: 'CT20261204011', name: '五角场体验店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '加盟店', partyId: 'P102', status: 'sign_progress', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-11-28 10:16', deadline: '2026-12-18 10:16', finishedAt: '', fadadaTaskId: 'ST-91211', signUrl: '' },
        { id: 'CT20261204012', name: '五角场体验店 · 冷丰加盟门店资金清分结算合同', scene: 'store', templateId: 'TPL001', storePartnerType: '加盟店', partyId: 'P102', status: 'voiding', platformSign: 'signed', signedDocIds: ['DOC-ST-CLEAR'], initiator: '李泽峰', createdAt: '2026-10-22 13:40', deadline: '2026-10-29 13:40', finishedAt: '', fadadaTaskId: 'ST-91212', signUrl: '', abolishTaskId: '' },
        { id: 'CT20261204013', name: '张江快闪店 · 冷丰品牌合作合同', scene: 'store', templateId: 'TPL002', storePartnerType: '联营店', partyId: 'P103', status: 'cancelled', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-10-06 09:12', deadline: '2026-10-13 09:12', finishedAt: '2026-10-07 16:20', fadadaTaskId: 'ST-91213', signUrl: '' },
        { id: 'CT20261204021', name: '小牛供应链 · 冷丰平台供应商入驻合作协议', scene: 'supplier', templateId: 'TPL003', partyId: 'P104', status: 'sign_completed', platformSign: 'signed', signedDocIds: ['DOC-SUP-IN', 'DOC-SUP-CLEAR'], initiator: '采购-周宁', createdAt: '2026-11-12 09:30', deadline: '2026-11-19 09:30', finishedAt: '2026-11-12 15:08', fadadaTaskId: 'ST-91221', signUrl: '' },
        { id: 'CT20261204022', name: '小牛供应链 · 冷丰平台供应商资金清分结算合同', scene: 'supplier', templateId: 'TPL003', partyId: 'P104', status: 'sign_progress', platformSign: 'signed', signedDocIds: ['DOC-SUP-IN'], initiator: '采购-周宁', createdAt: '2026-12-02 11:05', deadline: '2026-12-22 11:05', finishedAt: '', fadadaTaskId: 'ST-91222', signUrl: '' },
        { id: 'CT20261204023', name: '珠宝集采中心 · 冷丰平台供应商入驻合作协议', scene: 'supplier', templateId: 'TPL003', partyId: 'P105', status: 'terminated', platformSign: 'signed', signedDocIds: [], initiator: '采购-周宁', createdAt: '2026-09-08 16:18', deadline: '2026-09-15 16:18', finishedAt: '2026-09-09 10:42', fadadaTaskId: 'ST-91223', signUrl: '' },
        { id: 'CT20261204024', name: '华东辅料仓配 · 冷丰平台供应商补充合作确认书', scene: 'supplier', templateId: 'TPL008', partyId: 'P014', status: 'sign_progress', platformSign: 'pending', signedDocIds: [], initiator: '采购-周宁', createdAt: '2026-12-03 09:10', deadline: '2026-12-24 09:10', finishedAt: '', fadadaTaskId: 'ST-91224', signUrl: '' },
        { id: 'CT20261204031', name: '杭州鲜达贸易有限公司 · 冷丰平台贸易商入驻合作协议', scene: 'trader', templateId: 'TPL009', partyId: 'P902', status: 'sign_completed', platformSign: 'signed', signedDocIds: ['DOC-TRD-IN'], initiator: '李泽峰', createdAt: '2026-11-08 10:40', deadline: '2026-11-15 10:40', finishedAt: '2026-11-08 18:02', fadadaTaskId: 'ST-91231', signUrl: '' },
        { id: 'CT20261204032', name: '杭州鲜达贸易有限公司 · 冷丰平台贸易商入驻合作协议', scene: 'trader', templateId: 'TPL009', partyId: 'P902', status: 'voiding', platformSign: 'signed', signedDocIds: ['DOC-TRD-IN'], initiator: '李泽峰', createdAt: '2026-10-30 14:22', deadline: '2026-11-06 14:22', finishedAt: '', fadadaTaskId: 'ST-91232', signUrl: '', abolishTaskId: '' },
        { id: 'CT20261204033', name: '上海冷链融资租赁有限公司 · 冷丰平台贸易商入驻合作协议', scene: 'trader', templateId: 'TPL009', partyId: 'P106', status: 'sign_progress', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-11-01 09:48', deadline: '2026-11-08 09:48', finishedAt: '', fadadaTaskId: 'ST-91233', signUrl: '' },
        { id: 'CT20261204041', name: '冷丰 · 冷丰平台服务商合作协议', scene: 'provider', templateId: 'TPL009', partyId: 'P107', status: 'sign_completed', platformSign: 'signed', signedDocIds: ['DOC-TRD-IN'], initiator: '李泽峰', createdAt: '2026-11-16 10:00', deadline: '2026-11-23 10:00', finishedAt: '2026-11-16 16:18', fadadaTaskId: 'ST-91241', signUrl: '', docs: [{ id: 'DOC-PRV-IN', name: '冷丰平台服务商合作协议', bodyId: '' }] },
        { id: 'CT20261204042', name: '冷丰 · 冷丰平台服务商合作协议', scene: 'provider', templateId: 'TPL009', partyId: 'P107', status: 'sign_progress', platformSign: 'pending', signedDocIds: [], initiator: '李明', createdAt: '2026-12-02 15:30', deadline: '2026-12-20 15:30', finishedAt: '', fadadaTaskId: 'ST-91242', signUrl: '', docs: [{ id: 'DOC-PRV-IN', name: '冷丰平台服务商合作协议', bodyId: '' }] },
        { id: 'CT20261204043', name: '宁波海丰商业保理有限公司 · 冷丰平台服务商合作协议', scene: 'provider', templateId: 'TPL009', partyId: 'P108', status: 'terminated', platformSign: 'failed', signedDocIds: [], initiator: '李泽峰', createdAt: '2026-10-18 11:26', deadline: '2026-10-25 11:26', finishedAt: '2026-10-19 09:14', fadadaTaskId: 'ST-91243', signUrl: '', docs: [{ id: 'DOC-PRV-IN', name: '冷丰平台服务商合作协议', bodyId: '' }] }
      ]
    };
  }

  /** 用户注册、隐私政策不进合同，注册页也不再打开协议。 */
  function registerAgreements() {
    return [];
  }

  function isUserContractRecord(row) {
    if (!row) return false;
    if (row.scene === 'user' || row.type === 'user' || row.signChannel === 'checkbox') return true;
    if (row.id === 'TPL005' || row.id === 'TPL006' || row.remoteId === 'STPL-USER-001' || row.remoteId === 'STPL-USER-002') return true;
    return String(row.bizRef || '').indexOf('user-reg:') === 0;
  }

  function partnerTypesOf(tpl) {
    if (!tpl) return [];
    var raw = Array.isArray(tpl.storePartnerTypes) ? tpl.storePartnerTypes.slice() : [];
    if (!raw.length && tpl.storePartnerType) raw = String(tpl.storePartnerType).split(/[、,，]/);
    raw = raw.map(function (item) { return String(item || '').trim(); }).filter(Boolean);
    if (raw.indexOf(SCOPE_ALL) >= 0) return [SCOPE_ALL];
    return STORE_PARTNER_TYPES.filter(function (t) { return raw.indexOf(t) >= 0; });
  }

  function partnerTypeLabel(tpl) {
    if (!tpl || tpl.scene !== 'store') return '—';
    var types = partnerTypesOf(tpl);
    return types.length ? types.join('、') : '—';
  }

  function scopeExtraLabel(tpl) {
    if (tpl && tpl.scene === 'demand') {
      return '<div class="ct-field-tip" style="margin:2px 0 0">确认签约后</div>';
    }
    if (!tpl || tpl.scene !== 'store') return '';
    var bits = [];
    var lines = nameList(tpl.bizLines);
    var brands = nameList(tpl.brandNames);
    if (lines.length) bits.push(lines.join('、'));
    if (brands.length) bits.push(brands.join('、'));
    var launch = [];
    if (tpl.autoStart === false && tpl.autoStartOnboard) launch.push('进件成功后');
    else if (tpl.kind !== 'supplement') launch.push('入驻审核后');
    if (!launch.length && tpl.kind !== 'supplement') launch.push('手动发起');
    if (launch.length) bits.push(launch.join('、'));
    return bits.length ? '<div class="ct-field-tip" style="margin:2px 0 0">' + esc(bits.join(' · ')) + '</div>' : '';
  }

  function readPartnerTypes() {
    var picked = Array.prototype.map.call(document.querySelectorAll('#ctStorePartnerType input:checked'), function (el) {
      return el.value;
    });
    if (picked.indexOf(SCOPE_ALL) >= 0) return [SCOPE_ALL];
    return picked.filter(function (item) { return STORE_PARTNER_TYPES.indexOf(item) >= 0; });
  }

  function writePartnerTypes(types) {
    var set = types && types.length ? types : ['加盟店'];
    document.querySelectorAll('#ctStorePartnerType input').forEach(function (el) {
      el.checked = set.indexOf(el.value) >= 0;
    });
  }

  function readChecked(boxId) {
    return Array.prototype.map.call(document.querySelectorAll('#' + boxId + ' input:checked'), function (el) {
      return el.value;
    });
  }

  function writeChecked(boxId, values) {
    var set = values || [];
    document.querySelectorAll('#' + boxId + ' input').forEach(function (el) {
      el.checked = set.indexOf(el.value) >= 0;
    });
  }

  function nameList(value) {
    if (!Array.isArray(value)) return [];
    return value.map(function (item) { return String(item || '').trim(); }).filter(Boolean);
  }

  var SCOPE_ALL = '全部';

  function checkLabel(value) {
    return '<label class="pts-rule-check-label"><input type="checkbox" value="' + esc(value) + '"> ' + esc(value) + '</label>';
  }

  function scopeChoice(list) {
    var names = nameList(list);
    if (!names.length || names.indexOf(SCOPE_ALL) >= 0) return [SCOPE_ALL];
    return names;
  }

  function readScope(boxId) {
    var picked = readChecked(boxId);
    if (picked.indexOf(SCOPE_ALL) >= 0) return [SCOPE_ALL];
    return picked;
  }

  function applyExclusiveAll(box, target) {
    if (!box || !target || target.type !== 'checkbox') return;
    var inputs = box.querySelectorAll('input[type="checkbox"]');
    if (target.value === SCOPE_ALL) {
      if (target.checked) {
        inputs.forEach(function (el) {
          if (el !== target) el.checked = false;
        });
      }
      return;
    }
    if (target.checked) {
      inputs.forEach(function (el) {
        if (el.value === SCOPE_ALL) el.checked = false;
      });
    }
  }

  function renderBizLineChecks() {
    var box = document.getElementById('ctBizLine');
    if (!box) return;
    var prev = readChecked('ctBizLine');
    var lines = window.StoreBizStructure ? window.StoreBizStructure.lines() : [];
    box.innerHTML = lines.length
      ? checkLabel(SCOPE_ALL) + lines.map(checkLabel).join('')
      : '<span class="ct-field-tip">没有事业线枚举</span>';
    writeChecked('ctBizLine', prev);
  }

  function renderBrandChecks() {
    var box = document.getElementById('ctBrandName');
    if (!box || !window.StoreBizStructure) return;
    var picked = readChecked('ctBizLine').filter(function (line) { return line && line !== SCOPE_ALL; });
    var prev = readChecked('ctBrandName');
    var lines = picked.length ? picked : window.StoreBizStructure.lines();
    var brands = [];
    lines.forEach(function (line) {
      window.StoreBizStructure.brands(line).forEach(function (name) {
        if (brands.indexOf(name) < 0) brands.push(name);
      });
    });
    box.innerHTML = checkLabel(SCOPE_ALL) + brands.map(checkLabel).join('');
    writeChecked('ctBrandName', prev);
  }

  function paintTplName(sceneId, preferred) {
    var sel = document.getElementById('ctTplName');
    if (!sel) return;
    var names = [];
    REMOTE_TEMPLATES.forEach(function (item) {
      if (sceneId && item.scene !== sceneId) return;
      if (item.name && names.indexOf(item.name) < 0) names.push(item.name);
    });
    var current = preferred != null ? preferred : sel.value;
    if (current === SCOPE_ALL) current = '';
    if (current && names.indexOf(current) < 0) names.push(current);
    var options = names.map(function (name) {
      return { value: name, label: name };
    });
    var next = current && options.some(function (item) { return item.value === current; })
      ? current
      : (names[0] || '');
    fillSelect(sel, options, next);
  }

  function scopeHit(selected, value) {
    if (!selected || !selected.length || selected.indexOf(SCOPE_ALL) >= 0) return true;
    return selected.indexOf(String(value || '').trim()) >= 0;
  }

  function migrateStoreContracts(data) {
    if (data.catalogVersion !== CATALOG_VERSION) {
      var fresh = seed();
      data.templates = fresh.templates;
      data.parties = fresh.parties;
      data.tasks = fresh.tasks;
      data.catalogVersion = CATALOG_VERSION;
      saveStore(data);
    }
    return stripRetiredAgreements(stripUserRegisterScene(ensureRbtDemandTemplates(ensureTraderCoopTemplate(ensureSettleSupplementTemplate(data)))));
  }

  /** 仓储合作协议已取消。清掉仓库场景的模板、主体和签署任务，不影响门店和供应商。 */
  function isWarehouseContractRecord(row) {
    if (!row) return false;
    if (row.scene === 'warehouse' || row.type === 'warehouse') return true;
    var name = String(row.name || '');
    if (name.indexOf('冷丰仓储服务合作协议') >= 0) return true;
    var docs = row.docs || [];
    return docs.some(function (doc) {
      return doc && String(doc.name || '').indexOf('冷丰仓储服务合作协议') >= 0;
    });
  }

  function stripRetiredAgreements(data) {
    if (!data) return data;
    var templates = (data.templates || []).filter(function (row) { return !isWarehouseContractRecord(row); });
    var parties = (data.parties || []).filter(function (row) { return !isWarehouseContractRecord(row); });
    var tasks = (data.tasks || []).filter(function (row) { return !isWarehouseContractRecord(row); });
    var changed = templates.length !== (data.templates || []).length
      || parties.length !== (data.parties || []).length
      || tasks.length !== (data.tasks || []).length;
    data.templates = templates;
    data.parties = parties;
    data.tasks = tasks;
    if (changed) saveStore(data);
    return data;
  }

  /** 用户注册已不走合同管理：清掉历史模板、主体和签署任务，不影响门店、供应商数据。 */
  function stripUserRegisterScene(data) {
    if (!data) return data;
    var templates = (data.templates || []).filter(function (row) { return !isUserContractRecord(row); });
    var parties = (data.parties || []).filter(function (row) { return !isUserContractRecord(row); });
    var tasks = (data.tasks || []).filter(function (row) { return !isUserContractRecord(row); });
    var changed = templates.length !== (data.templates || []).length
      || parties.length !== (data.parties || []).length
      || tasks.length !== (data.tasks || []).length;
    data.templates = templates;
    data.parties = parties;
    data.tasks = tasks;
    if (changed) saveStore(data);
    return data;
  }

  /** 已落库环境补齐结算变更补充协议模板，不整包重置签署任务 */
  function ensureSettleSupplementTemplate(data) {
    if (!data || !Array.isArray(data.templates)) return data;
    var has = data.templates.some(function (t) {
      return t && (t.id === 'TPL007' || t.remoteId === 'STPL-SUP-003');
    });
    if (has) return data;
    var remote = remoteOfId('STPL-SUP-003');
    if (!remote) return data;
    data.templates.push(Object.assign({ id: 'TPL007' }, cloneRemote(remote)));
    saveStore(data);
    return data;
  }

  /** 已落库环境补上 RBT 两份需求合同。销售、采购签署方不同，各一份模板。不重置已有任务。 */
  function ensureRbtDemandTemplates(data) {
    if (!data || !Array.isArray(data.templates)) return data;
    var changed = false;
    [
      { id: 'TPL010', remoteId: 'STPL-RBT-SALE' },
      { id: 'TPL011', remoteId: 'STPL-RBT-BUY' }
    ].forEach(function (item) {
      var has = data.templates.some(function (tpl) {
        return tpl && (tpl.id === item.id || tpl.remoteId === item.remoteId);
      });
      if (has) return;
      var remote = remoteOfId(item.remoteId);
      if (!remote) return;
      data.templates.push(Object.assign({ id: item.id }, cloneRemote(remote)));
      changed = true;
    });
    data.templates.forEach(function (tpl) {
      if (!tpl || tpl.scene !== 'demand') return;
      if (!tpl.signInOrder) {
        tpl.signInOrder = true;
        changed = true;
      }
      if (tpl.remoteId === 'STPL-RBT-SALE' || tpl.id === 'TPL010') {
        (tpl.actors || []).forEach(function (actor) {
          if (!actor || actor.actorId !== '门店' || actor.role === '门店') return;
          actor.role = '门店';
          changed = true;
        });
      }
      if (tpl.remoteId !== 'STPL-RBT-BUY' && tpl.id !== 'TPL011') return;
      (tpl.actors || []).forEach(function (actor) {
        if (!actor || (actor.actorId !== '冷丰供应链' && actor.role !== '冷丰供应链')) return;
        if (actor.signMode === 'auto') return;
        actor.signMode = 'auto';
        changed = true;
      });
    });
    if (!Array.isArray(data.tasks)) data.tasks = [];
    if (changed) saveStore(data);
    return data;
  }

  /** 贸易商入驻审核通过后要能匹配到合作协议。只补模板，不重置已有签署任务。 */
  function ensureTraderCoopTemplate(data) {
    if (!data || !Array.isArray(data.templates)) return data;
    var has = data.templates.some(function (t) {
      return t && (t.id === 'TPL009' || t.remoteId === 'STPL-TRD-IN');
    });
    if (has) return data;
    var remote = remoteOfId('STPL-TRD-IN');
    if (!remote) return data;
    data.templates.push(Object.assign({ id: 'TPL009' }, cloneRemote(remote)));
    saveStore(data);
    return data;
  }

  function loadStore() {
    try {
      var raw = global.localStorage.getItem(STORE_KEY);
      if (!raw) return ensureDemoStoreCodes(seed());
      var parsed = JSON.parse(raw);
      var base = seed();
      var parsedCfg = parsed.config || {};
      var data = {
        config: Object.assign({}, base.config, parsedCfg),
        catalogVersion: parsed.catalogVersion || '',
        templates: parsed.templates && parsed.templates.length ? parsed.templates : base.templates,
        parties: parsed.parties && parsed.parties.length ? parsed.parties : base.parties,
        tasks: parsed.tasks && parsed.tasks.length ? parsed.tasks : base.tasks
      };
      if (!Array.isArray(parsedCfg.platformSubjects) || !parsedCfg.platformSubjects.length) {
        delete data.config.platformSubjects;
      }
      return ensureDemoStoreCodes(stripUserRegisterScene(ensureDemoTaskStatuses(migrateStoreContracts(ensurePlatformSubjects(data)))));
    } catch (e) {
      return seed();
    }
  }

  function ensureDemoTaskStatuses(data) {
    if (!data || !Array.isArray(data.tasks)) return data;
    var changed = false;
    data.tasks.forEach(function (task) {
      if (task && task.status === 'rejected') {
        task.status = 'terminated';
        changed = true;
      }
    });
    var fresh = seed();
    var partyIds = {};
    (data.parties || []).forEach(function (party) { partyIds[party.id] = true; });
    fresh.parties.forEach(function (party) {
      if (partyIds[party.id]) return;
      data.parties.push(party);
      changed = true;
    });
    data.tasks.forEach(function (task) {
      if (!task || task.scene !== 'demand' || !task.partyNames) return;
      var first = String(task.partyNames).split('、')[0];
      var type = String(task.bizRef || '').indexOf(':purchase') >= 0 ? 'trader' : 'store';
      var party = (data.parties || []).filter(function (item) {
        return item && item.type === type && item.name === first;
      })[0];
      if (party && task.partyId !== party.id) {
        task.partyId = party.id;
        changed = true;
      }
    });
    var taskIds = {};
    data.tasks.forEach(function (task) { taskIds[task.id] = true; });
    fresh.tasks.forEach(function (task) {
      if (taskIds[task.id]) return;
      if (String(task.id).indexOf('CT20261027') !== 0 && String(task.id).indexOf('CT20261128') !== 0 && String(task.id).indexOf('CT20261204') !== 0) return;
      if (data.tasks.some(function (row) { return row && row.bizRef && row.bizRef === task.bizRef; })) return;
      data.tasks.push(task);
      changed = true;
    });
    data.tasks.forEach(function (task) {
      if (!state || !state.templates) return;
      if (!task || isUserContractRecord(task)) return;
      var before = task.signUrl;
      var beforeMap = JSON.stringify(task.actorSignUrls || {});
      syncTaskSignUrls(task);
      if (task.signUrl !== before || JSON.stringify(task.actorSignUrls || {}) !== beforeMap) changed = true;
    });
    if (changed) saveStore(data);
    return data;
  }

  function saveStore(data) {
    global.localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  var state;

  function toast(msg, type) {
    if (typeof global.showToast === 'function') global.showToast(msg, type || 'success');
    else global.alert(msg);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function contractBodyOf(tpl) {
    var bag = global.LF_CONTRACT_BODIES || {};
    var names = global.LF_CONTRACT_BODY_NAMES || {};
    if (!tpl) return '';
    if (bag[tpl.id]) return bag[tpl.id];
    if (tpl.remoteId && bag[tpl.remoteId]) return bag[tpl.remoteId];
    var name = String(tpl.name || tpl.remoteName || '');
    if (names[name] && bag[names[name]]) return bag[names[name]];
    var hit = Object.keys(names).filter(function (key) {
      return name && (name.indexOf(key) >= 0 || key.indexOf(name) >= 0);
    }).sort(function (a, b) { return b.length - a.length; })[0];
    return hit ? (bag[names[hit]] || '') : '';
  }

  function fillContractParty(text, party) {
    if (!text || !party || !party.name) return text || '';
    var lines = String(text).split('\n');
    var end = lines.findIndex(function (line) {
      return line.indexOf('鉴于') === 0 || line.indexOf('第一条') === 0 || line.indexOf('第一章') === 0;
    });
    if (end < 0) end = Math.min(lines.length, 24);
    var identFilled = false;
    var phoneFilled = false;
    var addressFilled = false;
    var person = String(party.contact || '').split(/\s+/)[0] || '';
    for (var i = 0; i < end; i++) {
      var line = lines[i];
      if (/^乙方(（[^）]*）)?：\s*$/.test(line.trim())) {
        lines[i] = line.replace(/：\s*$/, '：' + party.name);
        continue;
      }
      if (!identFilled && /^统一社会信用代码(（[^）]*）|\/个体工商户注册号)?：\s*$/.test(line.trim())) {
        lines[i] = line.replace(/：\s*$/, '：' + (party.identNo || ''));
        identFilled = true;
        continue;
      }
      if (!phoneFilled && /^联系电话：\s*$/.test(line.trim())) {
        lines[i] = line.replace(/：\s*$/, '：' + (party.contact || ''));
        phoneFilled = true;
        continue;
      }
      if (!addressFilled && /(地址|住所)：\s*$/.test(line.trim()) && party.address) {
        lines[i] = line.replace(/：\s*$/, '：' + party.address);
        addressFilled = true;
        continue;
      }
      if (person && /^(实际经营负责人|法定代表人|经营负责人)：\s*$/.test(line.trim())) {
        lines[i] = line.replace(/：\s*$/, '：' + person);
      }
    }
    return lines.join('\n');
  }

  /*
   * 合同编号在生成签署任务时写入。三个合作场景里只能有一份不填后缀，编号等于档案编码；其余是档案编码-两位后缀。
   * 门店用门店编码；供应商、贸易商、服务商用各自档案编号。需求单上的销售、采购合同仍用门店编码。
   * 后缀由操作员在合同模板上填写，不按业务场景自动匹配。
   * 须为 01–99 的两位整数，且不能和其他合同已经占用的后缀重复。
   * 模板上改了后缀，已经生成的任务仍用签发时记下的整段编号。
   * builtin / extra 只用于把改规则之前已经发出的任务编号冻住，不再给新任务取号。
   */
  var EXTRA_CONTRACT_KEY = 'lf_contract_no_extra_v2';
  /* 档案页上已有的编号。杭州鲜达供应链、宁波绿源只在签署演示里，按供应商号段补了编号。 */
  var DEMO_PARTY_CODES = {
    '小牛供应链': 'SUP20188302',
    '珠宝集采中心': 'SUP20188303',
    '华东辅料仓配': 'SUP-SUB-003',
    '杭州鲜达供应链有限公司': 'SUP20188211',
    '宁波绿源食品有限公司': 'SUP20188212',
    '杭州鲜达贸易有限公司': 'TRD20190001',
    '上海冷链融资租赁有限公司': 'TRD20190002',
    '冷丰': 'PRV20190001',
    '宁波海丰商业保理有限公司': 'PRV20190002'
  };
  var DEMO_STORE_CODES = {
    '鲜丰水果文一西路店': 'LF-LFGT-26080002',
    '老城烧烤武林店': 'LF-LFGT-26080005',
    '中心店01': 'LF-LFGT-26080001',
    '蒋村公交站店': 'LF-LFGT-26080003',
    '西溪湿地南门店': 'LF-LFGT-26080004',
    '西湖中心生鲜店': 'LF-LFGT-26080001',
    '冷丰演示门店': 'LF-HY-26120001',
    '五角场体验店': 'LF-HY-26120002',
    '张江快闪店': 'LF-HY-26120003'
  };

  function padSuffix(n) {
    var s = String(parseInt(n, 10) || '');
    if (!s) return '';
    return s.length >= 2 ? s : ('0' + s);
  }

  function normalizeSuffix(value) {
    var raw = String(value == null ? '' : value).trim().replace(/^-+/, '');
    if (!/^\d{1,2}$/.test(raw)) return '';
    var n = parseInt(raw, 10);
    if (!n || n > 99) return '';
    return padSuffix(n);
  }

  function actorRoleText(spec) {
    var parts = [];
    (spec && spec.actors || []).forEach(function (actor) {
      if (!actor) return;
      if (actor.role) parts.push(actor.role);
      if (actor.actorId) parts.push(actor.actorId);
    });
    return parts.join(' ');
  }

  function builtinContractSuffix(spec) {
    spec = spec || {};
    var name = String(spec.name || spec.title || '');
    var key = String(spec.key || '');
    var scene = String(spec.scene || '');
    var roles = actorRoleText(spec);
    var storeAndTrader = (name.indexOf('门店') >= 0 && name.indexOf('贸易商') >= 0 && name.indexOf('入驻') < 0)
      || (roles.indexOf('门店') >= 0 && roles.indexOf('贸易商') >= 0);
    var traderAndLf = (name.indexOf('贸易商') >= 0 && (name.indexOf('冷丰') >= 0 || name.indexOf('供应链') >= 0) && name.indexOf('入驻') < 0 && name.indexOf('合作协议') < 0)
      || (roles.indexOf('贸易商') >= 0 && roles.indexOf('门店') < 0 && (roles.indexOf('冷丰供应链') >= 0 || roles.indexOf('冷丰') >= 0));
    if (key === 'sale' || name.indexOf('销售合同') >= 0 || storeAndTrader) return '01';
    if (name.indexOf('清分') >= 0 && name.indexOf('供应商') < 0 && scene !== 'supplier' && scene !== 'trader' && scene !== 'provider') return '03';
    if (key === 'purchase' || name.indexOf('采购合同') >= 0 || traderAndLf) return '02';
    var storeCoop = name.indexOf('品牌合作') >= 0
      || (scene === 'store' && name.indexOf('合作') >= 0)
      || (!scene && name.indexOf('合作') >= 0 && name.indexOf('供应商') < 0 && name.indexOf('贸易商') < 0);
    if (storeCoop && name.indexOf('清分') < 0) return '04';
    return '';
  }

  function readExtraMap() {
    try { return JSON.parse(localStorage.getItem(EXTRA_CONTRACT_KEY) || '{}') || {}; } catch (e) { return {}; }
  }

  function writeExtraMap(map) {
    try { localStorage.setItem(EXTRA_CONTRACT_KEY, JSON.stringify(map || {})); } catch (e) {}
  }

  function usedSuffixSet() {
    var used = { '01': 1, '02': 1, '03': 1, '04': 1 };
    var map = readExtraMap();
    Object.keys(map).forEach(function (key) {
      var n = normalizeSuffix(map[key]);
      if (n) used[n] = 1;
    });
    (state && state.templates || []).forEach(function (tpl) {
      docsOfTpl(tpl).forEach(function (doc) {
        var n = normalizeSuffix(doc && doc.noSuffix);
        if (n) used[n] = 1;
      });
    });
    return used;
  }

  function extraContractSuffix(name) {
    var label = String(name || '').trim();
    if (!label) return '';
    var map = readExtraMap();
    if (map[label]) return normalizeSuffix(map[label]);
    var used = usedSuffixSet();
    var n = 5;
    while (used[padSuffix(n)]) n += 1;
    var suffix = padSuffix(n);
    map[label] = suffix;
    writeExtraMap(map);
    return suffix;
  }

  function warmExtraSuffixes() {
    var names = [];
    REMOTE_TEMPLATES.forEach(function (remote) {
      var key = '';
      if (remote.scene === 'demand') key = remote.id === 'STPL-RBT-BUY' ? 'purchase' : 'sale';
      (remote.docs || []).forEach(function (doc) {
        if (!doc || !doc.name || names.indexOf(doc.name) >= 0) return;
        var built = builtinContractSuffix({ name: doc.name, scene: remote.scene, actors: remote.actors, key: key });
        if (!built) names.push(doc.name);
      });
    });
    names.sort();
    names.forEach(extraContractSuffix);
  }

  function suffixFromTemplates(spec) {
    if (!state || !state.templates) return '';
    spec = spec || {};
    var templateId = String(spec.templateId || '');
    if (!templateId) return '';
    var name = String(spec.name || spec.title || '');
    var id = String(spec.id || spec.docId || '');
    var found = '';
    state.templates.forEach(function (tpl) {
      if (found || tpl.id !== templateId) return;
      docsOfTpl(tpl).forEach(function (doc) {
        if (found || !doc || !doc.noSuffix) return;
        if ((id && doc.id === id) || (name && doc.name === name)) found = normalizeSuffix(doc.noSuffix);
      });
    });
    return found;
  }

  function legacySuffix(spec) {
    spec = spec || {};
    var chosen = normalizeSuffix(spec.suffix || spec.noSuffix);
    if (chosen) return chosen;
    var saved = suffixFromTemplates(spec);
    if (saved) return saved;
    var built = builtinContractSuffix(spec);
    if (built) return built;
    return extraContractSuffix(spec.name || spec.title || '');
  }

  function configuredSuffixByName(name, docId) {
    var label = String(name || '').trim();
    var id = String(docId || '');
    if ((!label && !id) || !state || !state.templates) return '';
    var found = '';
    state.templates.forEach(function (tpl) {
      docsOfTpl(tpl).forEach(function (doc) {
        if (found || !doc) return;
        var same = (id && doc.id === id) || (label && doc.name === label);
        if (!same) return;
        found = normalizeSuffix(doc.noSuffix);
      });
    });
    return found;
  }

  function contractSuffix(spec) {
    spec = spec || {};
    var chosen = normalizeSuffix(spec.suffix || spec.noSuffix);
    if (chosen) return chosen;
    var saved = suffixFromTemplates(spec);
    if (saved) return saved;
    return configuredSuffixByName(spec.name || spec.title || '', spec.id || spec.docId || '');
  }

  function exactSuffix(value) {
    var raw = String(value == null ? '' : value).trim();
    if (!/^\d{2}$/.test(raw)) return '';
    var n = parseInt(raw, 10);
    if (n < 1 || n > 99) return '';
    return raw;
  }

  /* 已被其他合同占用的后缀。同一份文档（同一 docId）改回自己的旧后缀不算重复。正在编辑的模板以表单里的新值为准。 */
  function suffixUsedByOther(suffix, docId, editingTplId) {
    var owner = '';
    function consider(doc) {
      if (owner || !doc) return;
      if (docId && doc.id === docId) return;
      if (normalizeSuffix(doc.noSuffix) !== suffix) return;
      owner = doc.name || suffix;
    }
    (state && state.templates || []).forEach(function (tpl) {
      if (editingTplId && tpl.id === editingTplId) return;
      docsOfTpl(tpl).forEach(consider);
    });
    (state && state.tasks || []).forEach(function (task) {
      (task.docs || []).forEach(consider);
    });
    return owner;
  }

  function contractNo(storeCode, spec) {
    var base = String(storeCode || '').trim();
    if (!base) return '';
    var suffix = contractSuffix(spec || {});
    return suffix ? (base + '-' + suffix) : '';
  }

  function partyStoreCode(party) {
    if (!party || party.type !== 'store') return '';
    return String(party.storeCode || DEMO_STORE_CODES[party.name] || '').trim();
  }

  function demandSiblingStoreCode(task, tasks, parties) {
    if (!task || !task.demandCode) return '';
    var list = tasks || (state && state.tasks) || [];
    var partyList = parties || (state && state.parties) || [];
    var found = '';
    list.forEach(function (other) {
      if (found || !other || other === task || other.id === task.id) return;
      if (other.demandCode !== task.demandCode) return;
      var code = String(other.storeCode || '').trim();
      if (!code) {
        var party = partyList.filter(function (item) { return item.id === other.partyId; })[0];
        code = partyStoreCode(party);
      }
      if (code) found = code;
    });
    return found;
  }

  function resolveStoreCode(task) {
    if (!task) return '';
    var direct = String(task.storeCode || '').trim();
    if (direct) return direct;
    var party = findParty(task.partyId);
    var fromParty = partyStoreCode(party);
    if (fromParty) return fromParty;
    var storeName = task.actorParties && task.actorParties['门店'];
    if (storeName && DEMO_STORE_CODES[storeName]) return DEMO_STORE_CODES[storeName];
    if (task.scene === 'demand') return demandSiblingStoreCode(task);
    return '';
  }

  function issuedSuffixOf(task, doc) {
    doc = doc || {};
    var saved = normalizeSuffix(doc.noSuffix);
    if (saved || !task || !Array.isArray(task.docs)) return saved;
    task.docs.forEach(function (item) {
      if (saved || !item) return;
      if ((doc.id && item.id === doc.id) || (!doc.id && doc.name && item.name === doc.name)) {
        saved = normalizeSuffix(item.noSuffix);
      }
    });
    return saved;
  }

  function partyArchiveCode(party) {
    if (!party || party.type === 'store') return '';
    return String(party.archiveCode || DEMO_PARTY_CODES[party.name] || '').trim();
  }

  /* 门店、需求单用门店编码。供应商、贸易商、服务商入驻用对方档案编号。 */
  function resolveContractBase(task) {
    var store = resolveStoreCode(task);
    if (store) return store;
    if (!task || task.scene === 'store' || task.scene === 'demand') return '';
    return partyArchiveCode(findParty(task.partyId));
  }

  function composeContractNo(base, suffix) {
    base = String(base || '').trim();
    suffix = normalizeSuffix(suffix);
    return base && suffix ? (base + '-' + suffix) : '';
  }

  function storedContractNo(task, doc) {
    doc = doc || {};
    var direct = String(doc.contractNo || '').trim();
    if (direct) return direct;
    var found = '';
    (task && task.docs || []).forEach(function (item) {
      if (found || !item || !item.contractNo) return;
      if ((doc.id && item.id === doc.id) || (!doc.id && doc.name && item.name === doc.name)) {
        found = String(item.contractNo).trim();
      }
    });
    return found;
  }

  function coopBlankScene(scene) {
    return scene === 'store' || scene === 'trader' || scene === 'supplier';
  }

  function clearingContract(doc) {
    return !!(doc && String(doc.name || '').indexOf('清分') >= 0);
  }

  function usesPlainCode(doc, scene) {
    if (!doc || !coopBlankScene(scene)) return false;
    if (doc.suffixMode === 'manual') return false;
    if (doc.suffixMode === 'code') return true;
    return !normalizeSuffix(doc.noSuffix);
  }

  function contractNoOf(task, doc) {
    var base = resolveContractBase(task);
    var suffix = issuedSuffixOf(task, doc);
    if (base && suffix) return base + '-' + suffix;
    if (base && usesPlainCode(doc, task && task.scene)) return base;
    var stored = storedContractNo(task, doc);
    if (stored) return stored;
    return '';
  }

  /* 生成任务时把整段编号写上。选了取编码、无后缀的那一份，编号就是档案编码。已写下的编号不再改。 */
  function stampTaskContractNos(task) {
    if (!task || !Array.isArray(task.docs)) return false;
    var base = resolveContractBase(task);
    var changed = false;
    task.docs.forEach(function (doc) {
      if (!doc || String(doc.contractNo || '').trim()) return;
      var suffix = normalizeSuffix(doc.noSuffix);
      var no = '';
      if (base && suffix) no = base + '-' + suffix;
      else if (base && usesPlainCode(doc, task.scene)) no = base;
      if (!no) return;
      doc.contractNo = no;
      changed = true;
    });
    return changed;
  }

  function contractNoForDemand(demandCode, key, storeCode) {
    var purchase = key === 'purchase';
    var name = purchase ? '采购合同' : '销售合同';
    var docId = purchase ? 'DOC-RBT-BUY' : 'DOC-RBT-SALE';
    var bizRef = 'rbt-demand:' + String(demandCode || '') + ':' + (purchase ? 'purchase' : 'sale');
    var existing = (state.tasks || []).filter(function (task) {
      return task && task.bizRef === bizRef;
    })[0];
    if (existing) {
      var issued = contractNoOf(existing, { id: docId, name: name });
      if (issued) return issued;
    }
    return contractNo(storeCode, { name: name, id: docId, key: purchase ? 'purchase' : 'sale' });
  }

  function taskContractNoHtml(task) {
    var nos = taskContractNos(task);
    if (!nos.length) return '—';
    return '<div class="ct-no-cell">' + nos.map(function (no) {
      return '<div class="ct-no-cell__line">' + esc(no) + '</div>';
    }).join('') + '</div>';
  }

  function taskContractNos(task) {
    if (!task) return [];
    var docs = taskDocs(task);
    if (!docs.length) docs = [{ id: '', name: task.name || '' }];
    var nos = [];
    var seen = {};
    docs.forEach(function (doc) {
      var no = contractNoOf(task, doc);
      if (!no || seen[no]) return;
      seen[no] = true;
      nos.push(no);
    });
    return nos;
  }

  function ensureDemoStoreCodes(data) {
    if (!data) return data;
    var changed = false;
    var byId = {};
    (data.parties || []).forEach(function (party) {
      if (!party) return;
      byId[party.id] = party;
      if (party.type === 'store' && !party.storeCode && DEMO_STORE_CODES[party.name]) {
        party.storeCode = DEMO_STORE_CODES[party.name];
        changed = true;
      }
      if (party.type !== 'store' && !party.archiveCode && DEMO_PARTY_CODES[party.name]) {
        party.archiveCode = DEMO_PARTY_CODES[party.name];
        changed = true;
      }
    });
    (data.tasks || []).forEach(function (task) {
      if (!task || task.storeCode || (task.scene !== 'store' && task.scene !== 'demand')) return;
      var party = byId[task.partyId];
      var code = partyStoreCode(party);
      if (!code && task.actorParties) code = DEMO_STORE_CODES[task.actorParties['门店']] || '';
      if (!code && task.scene === 'demand') code = demandSiblingStoreCode(task, data.tasks, data.parties);
      if (!code) return;
      task.storeCode = code;
      changed = true;
    });
    if (changed) saveStore(data);
    return data;
  }

  /* 把已经发出的任务后缀抄到任务上。之后改模板，这些任务不再跟着变。 */
  function freezeIssuedSuffixes(data) {
    if (!data || !Array.isArray(data.tasks)) return data;
    var changed = false;
    data.tasks.forEach(function (task) {
      if (!task || task.suffixFrozen) return;
      var source = Array.isArray(task.docs) && task.docs.length ? task.docs : taskDocs(task);
      var tpl = findTpl(task.templateId);
      task.docs = (source || []).map(function (doc) {
        var copy = {
          id: (doc && doc.id) || '',
          name: (doc && doc.name) || '',
          bodyId: (doc && doc.bodyId) || '',
          noSuffix: normalizeSuffix(doc && doc.noSuffix)
        };
        if (!copy.noSuffix && task.scene !== 'store') {
          var key = '';
          if (task.scene === 'demand') {
            key = copy.name === '采购合同' || (tpl && demandKindOf(tpl) === 'purchase') ? 'purchase' : 'sale';
          }
          copy.noSuffix = legacySuffix({
            name: copy.name,
            id: copy.id,
            templateId: task.templateId,
            scene: task.scene,
            actors: (tpl && tpl.actors) || [],
            key: key
          });
        }
        return copy;
      });
      task.suffixFrozen = true;
      changed = true;
    });
    if (changed) saveStore(data);
    return data;
  }

  /* 已经生成的任务把整段合同编号记下来。缺后缀的老任务仍按当时的冻结合同补一次，新任务不走这里。 */
  function freezeIssuedContractNos(data) {
    if (!data || !Array.isArray(data.tasks)) return data;
    var changed = false;
    data.tasks.forEach(function (task) {
      if (!task) return;
      var tpl = findTpl(task.templateId);
      if (!Array.isArray(task.docs) || !task.docs.length) {
        var source = taskDocs(task);
        if (!source.length) return;
        task.docs = source.map(function (doc) {
          return {
            id: (doc && doc.id) || '',
            name: (doc && doc.name) || '',
            bodyId: (doc && doc.bodyId) || '',
            noSuffix: normalizeSuffix(doc && doc.noSuffix)
          };
        });
        changed = true;
      }
      task.docs.forEach(function (doc) {
        if (!doc || doc.noSuffix || doc.contractNo) return;
        var key = '';
        if (task.scene === 'demand') {
          key = doc.name === '采购合同' || (tpl && demandKindOf(tpl) === 'purchase') ? 'purchase' : 'sale';
        }
        doc.noSuffix = legacySuffix({
          name: doc.name,
          id: doc.id,
          templateId: task.templateId,
          scene: task.scene,
          actors: (tpl && tpl.actors) || [],
          key: key
        });
        if (doc.noSuffix) changed = true;
      });
      if (stampTaskContractNos(task)) changed = true;
    });
    if (changed) saveStore(data);
    return data;
  }

  /*
   * 后缀全部手填。门店合作、贸易商合作、供应商合作里，只能有一份合同不填后缀，
   * 这一份的编号等于档案编码。清分合同的后缀是 03。其余合同都要有唯一的两位序号。
   */
  var SUFFIX_POLICY = '20261215-manual-blank';
  var SUFFIX_MODE_POLICY = '20261215-suffix-mode';

  function usedSuffixMap(data) {
    var used = {};
    function mark(doc) {
      var suffix = normalizeSuffix(doc && doc.noSuffix);
      if (!suffix || !doc) return;
      var key = doc.id || doc.name || suffix;
      if (!used[suffix] || used[suffix] === key) used[suffix] = key;
    }
    (data.templates || []).forEach(function (tpl) {
      docsOfTpl(tpl).forEach(mark);
    });
    (data.tasks || []).forEach(function (task) {
      (task.docs || []).forEach(mark);
    });
    return used;
  }

  function nextOpenSuffix(used, selfKey) {
    var n;
    for (n = 1; n <= 99; n++) {
      var suffix = padSuffix(n);
      if (!used[suffix] || used[suffix] === selfKey) return suffix;
    }
    return '';
  }

  function mutableTplDocs(tpl) {
    if (!tpl) return [];
    if (!Array.isArray(tpl.docs) || !tpl.docs.length) {
      var remote = remoteOfId(tpl.remoteId);
      tpl.docs = ((remote && remote.docs) || []).map(function (doc) {
        return {
          id: (doc && doc.id) || '',
          name: (doc && doc.name) || '',
          bodyId: (doc && doc.bodyId) || '',
          noSuffix: normalizeSuffix(doc && doc.noSuffix)
        };
      });
    }
    return tpl.docs;
  }

  function applyManualBlankPolicy(data) {
    if (!data || data.suffixPolicy === SUFFIX_POLICY || data.suffixPolicy === SUFFIX_MODE_POLICY) return data;
    var changed = false;
    (data.templates || []).forEach(function (tpl) {
      if (!tpl || tpl.scene !== 'store') return;
      mutableTplDocs(tpl).forEach(function (doc) {
        if (!doc) return;
        var next = clearingContract(doc) ? '03' : '';
        if (doc.noSuffix !== next) {
          doc.noSuffix = next;
          changed = true;
        }
      });
    });
    (data.tasks || []).forEach(function (task) {
      if (!task || task.scene !== 'store' || !Array.isArray(task.docs)) return;
      var base = resolveContractBase(task);
      task.docs.forEach(function (doc) {
        if (!doc) return;
        if (clearingContract(doc)) {
          if (doc.noSuffix !== '03') {
            doc.noSuffix = '03';
            changed = true;
          }
          var numbered = base ? (base + '-03') : '';
          if (numbered && doc.contractNo !== numbered) {
            doc.contractNo = numbered;
            changed = true;
          }
          return;
        }
        if (doc.noSuffix) {
          doc.noSuffix = '';
          changed = true;
        }
        if (base && doc.contractNo !== base) {
          doc.contractNo = base;
          changed = true;
        }
      });
    });
    var used = usedSuffixMap(data);
    used['03'] = 'DOC-ST-CLEAR';
    (data.templates || []).forEach(function (tpl) {
      if (!tpl || tpl.scene === 'store') return;
      mutableTplDocs(tpl).forEach(function (doc) {
        if (!doc || clearingContract(doc)) return;
        if (normalizeSuffix(doc.noSuffix) !== '03') return;
        var suffix = nextOpenSuffix(used, doc.id || doc.name);
        doc.noSuffix = suffix;
        if (suffix) used[suffix] = doc.id || doc.name || suffix;
        changed = true;
      });
    });
    data.suffixPolicy = SUFFIX_POLICY;
    changed = true;
    if (changed) saveStore(data);
    return data;
  }

  /* 每种合作场景最多一份「取编码、无后缀」。多出来的空后缀改为手动输入，门店清分仍用 03。 */
  function applySuffixModePolicy(data) {
    if (!data || data.suffixPolicy === SUFFIX_MODE_POLICY) return data;
    ['store', 'supplier', 'trader'].forEach(function (scene) {
      var groups = {};
      (data.templates || []).forEach(function (tpl) {
        if (!tpl || tpl.scene !== scene) return;
        mutableTplDocs(tpl).forEach(function (doc) {
          if (!doc) return;
          var key = doc.id || doc.name;
          if (!key) return;
          if (!groups[key]) groups[key] = [];
          groups[key].push(doc);
        });
      });
      var emptyIds = [];
      Object.keys(groups).forEach(function (key) {
        var suffix = '';
        groups[key].forEach(function (doc) {
          var saved = normalizeSuffix(doc.noSuffix);
          if (saved && !suffix) suffix = saved;
        });
        if (suffix) {
          groups[key].forEach(function (doc) {
            doc.noSuffix = suffix;
            doc.suffixMode = 'manual';
          });
          return;
        }
        emptyIds.push(key);
      });
      var codeId = '';
      if (scene === 'store') {
        emptyIds.forEach(function (key) {
          if (codeId || clearingContract(groups[key][0])) return;
          codeId = key;
        });
      } else if (emptyIds.length === 1) {
        codeId = emptyIds[0];
      }
      emptyIds.forEach(function (key) {
        groups[key].forEach(function (doc) {
          if (key === codeId) {
            doc.noSuffix = '';
            doc.suffixMode = 'code';
            return;
          }
          doc.suffixMode = 'manual';
          if (scene === 'store' && clearingContract(doc)) doc.noSuffix = '03';
        });
      });
    });
    (data.templates || []).forEach(function (tpl) {
      if (!tpl || coopBlankScene(tpl.scene)) return;
      mutableTplDocs(tpl).forEach(function (doc) {
        if (!doc) return;
        doc.suffixMode = 'manual';
      });
    });
    data.suffixPolicy = SUFFIX_MODE_POLICY;
    saveStore(data);
    return data;
  }

  state = loadStore();
  warmExtraSuffixes();
  freezeIssuedSuffixes(state);
  freezeIssuedContractNos(state);
  applyManualBlankPolicy(state);
  applySuffixModePolicy(state);

  function splitContractPaper(body, no) {
    var lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
    var title = '';
    var titleAt = -1;
    var numberLine = -1;
    var embedded = '';
    var i;
    for (i = 0; i < lines.length; i++) {
      if (!title && lines[i].trim()) {
        title = lines[i].trim();
        titleAt = i;
      }
      if (/^合同编号\s*[：:]/.test(lines[i].trim())) {
        numberLine = i;
        embedded = lines[i].trim().replace(/^合同编号\s*[：:]\s*/, '');
        break;
      }
    }
    var rest = lines.filter(function (line, index) {
      return index !== titleAt && index !== numberLine;
    });
    while (rest.length && !rest[0].trim()) rest.shift();
    return { title: title || '合同', no: String(no || embedded || '').trim(), rest: rest.join('\n') };
  }

  function paperShell(parts, innerHtml) {
    return '<div class="ct-paper-title">' + esc(parts.title || '合同') + '</div>' +
      (parts.no ? '<div class="ct-paper-no">合同编号：' + esc(parts.no) + '</div>' : '') +
      '<div class="ct-paper-body">' + innerHtml + '</div>';
  }

  function renderContractPaper(body, no) {
    var parts = splitContractPaper(body, no);
    return paperShell(parts, esc(parts.rest));
  }

  function cnDate(raw) {
    var m = String(raw || '').match(/(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[1] + '年' + m[2] + '月' + m[3] + '日') : '';
  }

  function companyOnLine(text, role) {
    var lines = String(text || '').split('\n');
    var i;
    var line;
    var matched;
    var name;
    var fallback = '';
    for (i = 0; i < lines.length; i++) {
      line = lines[i].trim();
      if (line.indexOf(role) !== 0) continue;
      matched = line.match(/：\s*(.*)$/);
      if (!matched) continue;
      name = matched[1].replace(/[_\s　]+$/g, '').trim();
      if (!name) continue;
      if (line.indexOf('盖章') >= 0) return name;
      if (!fallback) fallback = name;
    }
    return fallback;
  }

  function signerName(party) {
    if (!party) return '';
    if (party.type === 'user') return party.name || '';
    return String(party.contact || '').split(/\s+/)[0] || '';
  }

  function sealModel(task, party, tpl, body) {
    var signedAt = (task.templateSignedAt && tpl && task.templateSignedAt[tpl.id]) || task.finishedAt || '';
    var partyA = companyOnLine(body, '甲方');
    if (!partyA) {
      var subject = String(body || '').match(/适用主体：([^\n]+)/);
      partyA = subject ? subject[1].trim() : '';
    }
    return {
      partyA: partyA,
      partyB: party && party.type !== 'user' ? (party.name || '') : '',
      person: signerName(party),
      phone: party && party.type === 'user' ? (party.contact || party.name || '') : '',
      dateA: cnDate(task.createdAt),
      dateB: cnDate(signedAt || task.finishedAt || task.createdAt),
      timeB: signedAt || task.finishedAt || '',
      user: task.scene === 'user'
    };
  }

  function sealMark(name, index) {
    var uid = 'ctSealArc' + index + String(Math.random()).slice(2, 8);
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

  function fillSignDate(raw, date) {
    if (!date) return raw;
    if (/年/.test(raw) && /月/.test(raw) && /日/.test(raw)) {
      return raw.replace(/^(\s*日期：).*/, '$1' + date);
    }
    return raw.replace(/：\s*$/, '：' + date);
  }

  function signLineHtml(raw, extra) {
    return '<span class="ct-signline">' + esc(raw) + (extra || '') + '</span>';
  }

  function renderSealedContract(text, seal) {
    var lines = String(text || '').split('\n');
    var inPage = false;
    var hadPage = false;
    var dateSlot = 0;
    var sealIndex = 0;
    var html = lines.map(function (raw) {
      var trimmed = raw.trim();
      if (trimmed.indexOf('以下无正文') >= 0) {
        inPage = true;
        hadPage = true;
      }
      if (inPage && trimmed.indexOf('附件') === 0) inPage = false;
      if (!inPage || trimmed.indexOf('以下无正文') >= 0) return esc(raw);
      if (/甲方/.test(trimmed) && /盖章/.test(trimmed)) {
        sealIndex += 1;
        return signLineHtml(raw, seal.partyA ? sealMark(seal.partyA, sealIndex) : '');
      }
      if (/乙方/.test(trimmed) && /盖章|签字/.test(trimmed)) {
        var shown = raw;
        if (seal.partyB && /：\s*[_＿\s　]*$/.test(trimmed)) {
          shown = raw.replace(/：\s*[_＿\s　]*$/, '：' + seal.partyB);
        }
        sealIndex += 1;
        return signLineHtml(shown, seal.partyB ? sealMark(seal.partyB, sealIndex) : '');
      }
      if (/授权代表签字/.test(trimmed)) {
        var platformLine = raw.replace(/[_\s　]+$/g, '');
        if (!/：$/.test(platformLine.trim())) platformLine = platformLine.replace(/：.*$/, '：');
        return signLineHtml(platformLine, '<span class="ct-sign-note">平台自动盖章</span>');
      }
      if (/签字/.test(trimmed)) {
        var personLine = raw.replace(/[_\s　]+$/g, '');
        if (!/：$/.test(personLine.trim())) personLine = personLine.replace(/：.*$/, '：');
        return signLineHtml(personLine, seal.person ? '<span class="ct-sign-name">' + esc(seal.person) + '</span>' : '');
      }
      if (/^日期/.test(trimmed)) {
        dateSlot += 1;
        return esc(fillSignDate(raw, dateSlot === 1 ? seal.dateA : seal.dateB));
      }
      return esc(raw);
    });
    if (!hadPage && seal.user) {
      html.push('');
      html.push(signLineHtml('平台方（盖章）：' + (seal.partyA || ''), seal.partyA ? sealMark(seal.partyA, 1) : ''));
      html.push(signLineHtml('用户署名：', seal.person ? '<span class="ct-sign-name">' + esc(seal.person) + '</span>' : ''));
      if (seal.phone) html.push(esc('手机号：' + seal.phone));
      html.push(esc('签署时间：' + (seal.timeB || seal.dateB || '')));
      html.push(esc('签署方式：注册时勾选同意'));
    }
    return html.join('\n');
  }

  function renderSealedContractPaper(body, no, seal) {
    var parts = splitContractPaper(body, no);
    return paperShell(parts, renderSealedContract(parts.rest, seal));
  }

  function ensureContractViewer() {
    var mask = document.getElementById('ctDocMask');
    if (mask && document.getElementById('ctDocSide')) return mask;
    if (mask) mask.remove();
    mask = document.createElement('div');
    mask.id = 'ctDocMask';
    mask.className = 'ct-doc-mask';
    mask.hidden = true;
    mask.innerHTML =
      '<div class="ct-doc" role="dialog" aria-modal="true" aria-labelledby="ctDocTitle">' +
      '<div class="ct-doc__head"><div><div class="ct-doc__eyebrow" id="ctDocEyebrow"></div>' +
      '<div class="ct-doc__title" id="ctDocTitle"></div><div class="ct-doc__meta" id="ctDocMeta"></div></div>' +
      '<button type="button" class="ct-doc__close" data-ct-doc-close>关闭</button></div>' +
      '<div class="ct-doc__tabs" id="ctDocTabs"></div>' +
      '<div class="ct-doc__layout">' +
      '<div class="ct-doc__paper" id="ctDocBody"></div>' +
      '<aside class="ct-doc__side" id="ctDocSide" hidden><div class="ct-doc__side-title">详情</div>' +
      '<div id="ctDocDetail"></div></aside></div></div>';
    document.body.appendChild(mask);
    mask.addEventListener('click', function (e) {
      var copyBtn = e.target.closest('[data-ct-copy]');
      if (!copyBtn) return;
      copyText(copyBtn.getAttribute('data-ct-copy') || '').then(function () {
        toast('已复制', 'success');
      });
    });
    mask.addEventListener('click', function (e) {
      if (e.target === mask || e.target.closest('[data-ct-doc-close]')) closeContractViewer();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mask.hidden) closeContractViewer();
    });
    return mask;
  }

  function closeContractViewer() {
    var mask = document.getElementById('ctDocMask');
    if (mask) mask.hidden = true;
    document.body.style.overflow = '';
  }

  function openContractDocs(opts) {
    var docs = (opts && opts.docs) || [];
    var mask = ensureContractViewer();
    var tabs = document.getElementById('ctDocTabs');
    var eyebrow = document.getElementById('ctDocEyebrow');
    var title = document.getElementById('ctDocTitle');
    var meta = document.getElementById('ctDocMeta');
    var paper = document.getElementById('ctDocBody');
    var index = opts && opts.index > 0 ? opts.index : 0;
    if (index >= docs.length) index = 0;
    function show(i) {
      index = i;
      var doc = docs[i] || { name: '合同', body: '' };
      if (eyebrow) eyebrow.textContent = opts.eyebrow || '合同正文';
      if (title) title.textContent = doc.name || '合同';
      if (meta) meta.textContent = opts.meta || '';
      if (tabs) {
        tabs.innerHTML = docs.length > 1 ? docs.map(function (item, n) {
          return '<button type="button" class="ct-doc__tab' + (n === i ? ' is-active' : '') + '" data-ct-doc-tab="' + n + '">' + esc(item.name) + '</button>';
        }).join('') : '';
      }
      if (paper) {
        paper.classList.add('is-laid');
        paper.style.whiteSpace = 'normal';
        if (doc.seal) paper.innerHTML = renderSealedContractPaper(doc.body || '', doc.contractNo, doc.seal);
        else paper.innerHTML = renderContractPaper(doc.body || '', doc.contractNo);
        paper.scrollTop = 0;
      }
      paintContractDetail(opts, doc);
    }
    if (tabs) {
      tabs.onclick = function (e) {
        var btn = e.target.closest('[data-ct-doc-tab]');
        if (!btn) return;
        show(Number(btn.getAttribute('data-ct-doc-tab')) || 0);
      };
    }
    show(index);
    mask.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function readDocs(docs, fallbackName, fallbackId) {
    var shown = docs && docs.length ? docs : [{ name: fallbackName || '合同', bodyId: fallbackId || '' }];
    return shown.map(function (doc) {
      var body = contractBodyOf({ id: doc.bodyId, name: doc.name });
      return { name: doc.name, body: body || '这份文档的正文在法大大模板中，本系统不维护条款。' };
    });
  }

  function openTemplateContract(tpl) {
    if (!tpl) return;
    openContractDocs({
      eyebrow: '合同模板 · ' + sceneOf(tpl.scene).name,
      meta: '模板正文，乙方留空，只供查阅',
      docs: readDocs(docsOfTpl(tpl), tpl.name, tpl.id)
    });
  }

  function openTaskContract(task, activeId) {
    openTaskContractLocal(task, activeId);
  }

  function docContractBody(doc) {
    var body = contractBodyOf({
      id: (doc && (doc.bodyId || doc.id)) || '',
      name: doc && doc.name,
      remoteId: doc && doc.remoteId
    });
    return body || '这份文档的正文在法大大模板中，本系统不维护条款。';
  }

  function openTaskContractLocal(task, activeId) {
    if (!task) return;
    var party = findParty(task.partyId);
    var tpls = taskTemplates(task);
    var docs = (tpls.length ? tpls : [{ id: task.templateId, name: task.name || '合同' }]).map(function (tpl) {
      var body = fillContractParty(docContractBody(tpl), party);
      var signed = isTemplateSigned(task, tpl.id);
      return {
        id: tpl.id,
        name: tpl.name || '合同',
        body: body,
        contractNo: contractNoOf(task, { id: tpl.id, name: tpl.name || '' }),
        seal: signed ? sealModel(task, party, tpl, body) : null
      };
    });
    var index = 0;
    if (activeId) {
      docs.forEach(function (doc, i) {
        if (doc.id === activeId) index = i;
      });
    }
    var status = (TASK_STATUS[displayStatus(task)] || {}).label || '';
    openContractDocs({
      eyebrow: '签署任务 · ' + task.id,
      meta: [sceneOf(task.scene).name, party ? party.name : '', status].filter(Boolean).join(' · '),
      docs: docs,
      index: index,
      task: task,
      party: party
    });
  }

  function senderOfBody(body) {
    var lines = String(body || '').split('\n');
    var i;
    var line;
    var matched;
    var name;
    var sealed = '';
    for (i = 0; i < lines.length; i++) {
      line = lines[i].trim();
      if (line.indexOf('甲方') !== 0) continue;
      matched = line.match(/：\s*(.*)$/);
      if (!matched) continue;
      name = matched[1].replace(/[_\s　]+$/g, '').trim();
      if (!name) continue;
      if (line.indexOf('盖章') >= 0) {
        if (!sealed) sealed = name;
        continue;
      }
      return name;
    }
    return sealed || ((String(body || '').match(/适用主体：([^\n]+)/) || [])[1] || '').trim();
  }

  function signerState(done, task) {
    if (done) return '已签署';
    var shown = displayStatus(task);
    if (shown === 'overdue') return '已逾期';
    if (shown === 'cancelled' || shown === 'terminated' || shown === 'voiding' || shown === 'voided') {
      return (TASK_STATUS[shown] || {}).label || '待签署';
    }
    if (task && task.platformSign === 'failed') return '自动签失败';
    return '待签署';
  }

  function detailLine(label, value, extra) {
    return '<div class="ct-side-line"><span>' + esc(label) + '</span><b>' + esc(value || '—') + (extra || '') + '</b></div>';
  }

  function signerCard(orderLabel, name, stateLabel, doneAt) {
    var done = stateLabel === '已签署';
    return '<section class="ct-side-sign">' +
      '<div class="ct-side-sign__top"><span>签署</span><span>' + esc(orderLabel) + '</span></div>' +
      '<div class="ct-side-sign__who"><span>' + esc(name || '—') + '</span>' +
      '<em class="' + (done ? 'is-done' : '') + '">' + esc(stateLabel) + '</em></div>' +
      detailLine('完成时间', doneAt || '—') +
      detailLine('IP属地', '上海') +
      '</section>';
  }

  function paintContractDetail(opts, doc) {
    var side = document.getElementById('ctDocSide');
    var box = document.getElementById('ctDocDetail');
    var dialog = document.querySelector('#ctDocMask .ct-doc');
    var task = opts && opts.task;
    if (!side || !box || !dialog) return;
    if (!task) {
      side.hidden = true;
      dialog.classList.remove('ct-doc--with-side');
      return;
    }
    var party = opts.party;
    var shown = displayStatus(task);
    var statusMeta = TASK_STATUS[shown] || { label: shown || '—', cls: 'ct-tag--muted' };
    var tpl = findTpl(task.templateId);
    var orderLabel = tpl && tpl.signInOrder ? '顺序签署' : '无序签署';
    var sender = senderOfBody(doc && doc.body) || (state.config && state.config.corpName) || '—';
    var taskNo = task.fadadaTaskId || task.id || '';
    var platformDone = task.platformSign === 'signed' || task.status === 'sign_completed';
    var partyDone = !!(doc && doc.id && isTemplateSigned(task, doc.id));
    var partyDoneAt = partyDone ? ((task.templateSignedAt && task.templateSignedAt[doc.id]) || task.finishedAt || '') : '';
    var dotCls = shown === 'sign_completed' ? 'is-ok' : (shown === 'overdue' || shown === 'terminated' || shown === 'voided' ? 'is-bad' : (shown === 'sign_progress' || shown === 'voiding' ? 'is-info' : 'is-warn'));
    box.innerHTML =
      detailLine('主题', task.name || (doc && doc.name) || '—') +
      '<div class="ct-side-line"><span>状态</span><b><i class="ct-side-dot ' + dotCls + '"></i>' + esc(statusMeta.label) + '</b></div>' +
      detailLine('任务编号', taskNo, taskNo ? '<button type="button" class="ct-side-copy" data-ct-copy="' + esc(taskNo) + '">复制</button>' : '') +
      (doc && doc.contractNo ? detailLine('合同编号', doc.contractNo, '<button type="button" class="ct-side-copy" data-ct-copy="' + esc(doc.contractNo) + '">复制</button>') : '') +
      detailLine('发件人', sender) +
      detailLine('创建者', task.initiator || '—') +
      detailLine('发起时间', task.createdAt || '—') +
      detailLine('截止时间', deadlineText(task)) +
      detailLine('定稿方式', '自动定稿') +
      detailLine('IP属地', '上海') +
      signerCard(orderLabel, sender, platformDone ? '已签署' : (task.platformSign === 'failed' ? '自动签失败' : '待自动签'), platformDone ? (task.createdAt || '') : '') +
      signerCard(orderLabel, party ? party.name : '—', signerState(partyDone, task), partyDoneAt);
    side.hidden = false;
    dialog.classList.add('ct-doc--with-side');
  }

  function qs(name) {
    var p = new URLSearchParams(global.location.search);
    return p.get(name) || '';
  }

  function go(file, query) {
    var url = wp.page(file);
    if (query) url += (url.indexOf('?') >= 0 ? '&' : '?') + query;
    global.location.href = url;
  }

  function nowText() {
    var d = new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /** 发起时未填签署截止，按发起时间顺延 7 天。 */
  function addDaysText(raw, days) {
    var matched = String(raw || '').match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    if (!matched) return '';
    var date = new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3]), Number(matched[4] || 0), Number(matched[5] || 0));
    date.setDate(date.getDate() + days);
    function p(n) { return String(n).padStart(2, '0'); }
    return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) + ' ' + p(date.getHours()) + ':' + p(date.getMinutes());
  }

  function normalizeDeadline(value) {
    var text = String(value || '').trim();
    if (!text) return '';
    var matched = text.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    return matched ? (matched[1] + '-' + matched[2] + '-' + matched[3] + ' ' + matched[4] + ':' + matched[5]) : text;
  }

  function deadlineText(task) {
    if (!task) return '—';
    return normalizeDeadline(task.deadline) || addDaysText(task.createdAt, 7) || '—';
  }

  function deadlinePassed(task) {
    var matched = deadlineText(task).match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
    if (!matched) return false;
    var at = new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3]), Number(matched[4]), Number(matched[5]));
    return at.getTime() < Date.now();
  }

  /** 签署中超过法大大截止时间后，展示为已逾期。待对方授权不是法大大任务状态。 */
  function displayStatus(task) {
    if (!task) return '';
    var status = task.status === 'rejected' ? 'terminated' : (task.status || '');
    if (status === 'wait_auth' || status === 'draft') status = 'sign_progress';
    if (status === 'sign_progress' && deadlinePassed(task)) return 'overdue';
    return status;
  }

  function taskIsClosed(status) {
    return status === 'cancelled' || status === 'rejected' || status === 'terminated' || status === 'voided' || status === 'voiding' || status === 'draft';
  }

  function nextTaskId() {
    var n = state.tasks.reduce(function (max, t) {
      var m = String(t.id || '').match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 20260826000);
    return 'CT' + (n + 1);
  }

  function nextTplId() {
    var n = state.templates.reduce(function (max, t) {
      var m = String(t.id || '').match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    return 'TPL' + String(n + 1).padStart(3, '0');
  }

  function findParty(id) {
    return state.parties.filter(function (p) { return p.id === id; })[0];
  }

  function findTpl(id) {
    return state.templates.filter(function (t) { return t.id === id; })[0];
  }

  function docsOfTpl(tpl) {
    if (!tpl) return [];
    if (Array.isArray(tpl.docs) && tpl.docs.length) return tpl.docs;
    var remote = remoteOfId(tpl.remoteId);
    return remote && remote.docs ? remote.docs : [];
  }

  function taskDocs(task) {
    if (!task) return [];
    if (Array.isArray(task.docs) && task.docs.length) return task.docs;
    return docsOfTpl(findTpl(task.templateId));
  }

  function issuedDocs(tpl) {
    var scene = tpl && tpl.scene;
    return docsOfTpl(tpl).map(function (doc) {
      var suffix = normalizeSuffix(doc && doc.noSuffix);
      var mode = doc && (doc.suffixMode === 'code' || doc.suffixMode === 'manual')
        ? doc.suffixMode
        : (suffix ? 'manual' : (coopBlankScene(scene) ? 'code' : 'manual'));
      return {
        id: (doc && doc.id) || '',
        name: (doc && doc.name) || '',
        bodyId: (doc && doc.bodyId) || '',
        noSuffix: mode === 'code' ? '' : suffix,
        suffixMode: mode
      };
    });
  }

  function findTask(id) {
    return state.tasks.filter(function (t) { return t.id === id; })[0];
  }

  function tagHtml(map, key) {
    var item = map[key] || { label: key || '—', cls: 'ct-tag--muted' };
    return '<span class="ct-tag ' + item.cls + '">' + esc(item.label) + '</span>';
  }

  function partyTypeLabel(type) {
    var s = SCENES.filter(function (x) { return x.id === type; })[0];
    return s ? s.partyType : type;
  }

  function refreshRowNo() {
    global.dispatchEvent(new Event('lf-table-row-no:refresh'));
  }

  function bindQueryReset(form, onQuery, onReset) {
    if (!form) return;
    var q = form.querySelector('[data-ct-query]');
    var r = form.querySelector('[data-ct-reset]');
    if (q) q.addEventListener('click', onQuery);
    if (r) r.addEventListener('click', onReset);
  }

  /* ---------- 接入配置 · 平台签署主体（可多家，字段与原来相同） ---------- */
  function copyPlatformSubject(row) {
    row = row || {};
    var seal = row.sealId ? SEALS.filter(function (item) { return item.id === row.sealId; })[0] : null;
    return {
      id: row.id || '',
      corpName: row.corpName || '',
      corpIdentNo: row.corpIdentNo || '',
      corpAuthStatus: row.corpAuthStatus || 'none',
      businessId: row.businessId || '',
      sealId: seal ? seal.id : (row.sealId || ''),
      sealName: seal ? seal.name : (row.sealName || '')
    };
  }

  function legacyPlatformSubject(cfg) {
    cfg = cfg || {};
    return copyPlatformSubject({
      id: 'PS001',
      corpName: cfg.corpName,
      corpIdentNo: cfg.corpIdentNo,
      corpAuthStatus: cfg.corpAuthStatus,
      businessId: cfg.businessId,
      sealId: cfg.sealId,
      sealName: cfg.sealName
    });
  }

  function mirrorFirstPlatformSubject(list, cfg) {
    cfg = cfg || (state && state.config);
    var first = list && list[0];
    if (!first || !cfg) return;
    cfg.corpName = first.corpName || '';
    cfg.corpIdentNo = first.corpIdentNo || '';
    cfg.corpAuthStatus = first.corpAuthStatus || 'none';
    cfg.businessId = first.businessId || '';
    cfg.sealId = first.sealId || '';
    cfg.sealName = first.sealName || '';
  }

  function ensurePlatformSubjects(data) {
    if (!data || !data.config) return data;
    var cfg = data.config;
    if (Array.isArray(cfg.platformSubjects) && cfg.platformSubjects.length) {
      cfg.platformSubjects = cfg.platformSubjects.map(function (item, index) {
        var copy = copyPlatformSubject(item);
        if (!copy.id) copy.id = 'PS' + String(index + 1).padStart(3, '0');
        return copy;
      });
      mirrorFirstPlatformSubject(cfg.platformSubjects, cfg);
      return data;
    }
    cfg.platformSubjects = [legacyPlatformSubject(cfg)];
    return data;
  }

  function platformSubjects() {
    var cfg = (state && state.config) || {};
    if (Array.isArray(cfg.platformSubjects) && cfg.platformSubjects.length) {
      return cfg.platformSubjects.map(copyPlatformSubject);
    }
    return [legacyPlatformSubject(cfg)];
  }

  function findPlatformSubject(id) {
    if (!id) return null;
    var found = null;
    platformSubjects().forEach(function (item) {
      if (!found && item.id === id) found = item;
    });
    return found;
  }

  function isPlatformPartyA(actor) {
    return !!(actor && actor.actorId === '甲方' && actor.role === '平台方');
  }

  function platformCorpName(actor) {
    var found = actor && findPlatformSubject(actor.platformSubjectId);
    if (found && found.corpName) return found.corpName;
    if (actor && actor.platformCorpName) return actor.platformCorpName;
    var list = platformSubjects();
    return (state.config && state.config.corpName) || (list[0] && list[0].corpName) || '平台方';
  }

  function nextPlatformSubjectId(list) {
    var n = 0;
    (list || []).forEach(function (item) {
      var matched = String(item && item.id || '').match(/^PS(\d+)$/);
      if (matched) n = Math.max(n, Number(matched[1]));
    });
    return 'PS' + String(n + 1).padStart(3, '0');
  }

  function readPlatformDraft() {
    var rows = document.querySelectorAll('#ctPlatformSubjects [data-ps-row]');
    if (!rows.length) return platformSubjects();
    return Array.prototype.map.call(rows, function (row) {
      return copyPlatformSubject({
        id: row.getAttribute('data-ps-id'),
        corpName: (row.querySelector('[data-ps-name]') || {}).value,
        corpIdentNo: (row.querySelector('[data-ps-ident]') || {}).value,
        corpAuthStatus: row.getAttribute('data-ps-auth') || 'none',
        businessId: row.getAttribute('data-ps-biz') || '',
        sealId: row.getAttribute('data-ps-seal') || '',
        sealName: row.getAttribute('data-ps-seal-name') || ''
      });
    });
  }

  function platformSubjectRowHtml(item, total) {
    var remove = total > 1 ? '<button type="button" class="ct-link" data-ps-remove>删除</button>' : '';
    return '<tr data-ps-row data-ps-id="' + esc(item.id) + '" data-ps-auth="' + esc(item.corpAuthStatus || 'none') + '" data-ps-biz="' + esc(item.businessId || '') + '" data-ps-seal="' + esc(item.sealId || '') + '" data-ps-seal-name="' + esc(item.sealName || '') + '">' +
      '<td><input class="erp-input" data-ps-name value="' + esc(item.corpName) + '" placeholder="冷丰在法大大授权的企业名称"></td>' +
      '<td><input class="erp-input" data-ps-ident maxlength="32" value="' + esc(item.corpIdentNo) + '"></td>' +
      '<td><span data-ps-auth-tag>' + tagHtml(AUTH_STATUS, item.corpAuthStatus) + '</span></td>' +
      '<td><span class="ct-ops"><button type="button" class="ct-link" data-ps-auth-btn>发起企业授权</button>' + remove + '</span></td>' +
      '</tr>';
  }

  function renderPlatformSubjects(list) {
    var box = document.getElementById('ctPlatformSubjects');
    if (!box) return;
    list = (list && list.length) ? list : platformSubjects();
    box.innerHTML = '<table class="ct-ps-table"><thead><tr>' +
      '<th><span class="erp-req">*</span>企业名称</th>' +
      '<th><span class="erp-req">*</span>统一社会信用代码</th>' +
      '<th>授权状态</th>' +
      '<th>操作</th>' +
      '</tr></thead><tbody>' +
      list.map(function (item) { return platformSubjectRowHtml(item, list.length); }).join('') +
      '</tbody></table>';
  }

  function persistPlatformDraft(list) {
    list = (list || []).map(function (item, index) {
      var copy = copyPlatformSubject(item);
      copy.corpName = String(copy.corpName || '').trim();
      copy.corpIdentNo = String(copy.corpIdentNo || '').trim();
      copy.businessId = String(copy.businessId || '').trim();
      if (!copy.id) copy.id = 'PS' + String(index + 1).padStart(3, '0');
      return copy;
    });
    state.config.platformSubjects = list;
    mirrorFirstPlatformSubject(list);
    saveStore(state);
    return list;
  }

  function validatePlatformDraft(list) {
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var nth = i + 1;
      if (!String(item.corpName || '').trim()) return '请填写第 ' + nth + ' 行的企业名称';
      if (!String(item.corpIdentNo || '').trim()) return '请填写第 ' + nth + ' 行的统一社会信用代码';
      var name = String(item.corpName).trim();
      if (seen[name]) return '企业名称不能重复';
      seen[name] = true;
    }
    return '';
  }

  function paintConfig() {
    var cfg = state.config || {};
    var setVal = function (id, v) {
      var el = document.getElementById(id);
      if (el) el.value = v == null ? '' : v;
    };
    setVal('ctEnv', cfg.env);
    setVal('ctAppId', cfg.appId);
    setVal('ctAppSecret', cfg.appSecret);
    setVal('ctOpenCorpId', cfg.openCorpId);
    setVal('ctServerUrl', cfg.serverUrl);
    setVal('ctCallbackUrl', cfg.callbackUrl);
    renderPlatformSubjects(platformSubjects());
    var conn = document.getElementById('ctConnected');
    if (conn) {
      conn.innerHTML = cfg.connectedAt
        ? '<span class="ct-status-dot is-ok">已连通 · 最近一次 ' + esc(cfg.connectedAt) + '</span>'
        : '<span class="ct-status-dot is-off">未连通</span>';
    }
  }

  /* ---------- 接入配置 ---------- */
  function initConfig() {
    paintConfig();
    var box = document.getElementById('ctPlatformSubjects');
    if (box && !box.getAttribute('data-bound')) {
      box.setAttribute('data-bound', '1');
      box.addEventListener('click', function (event) {
        var authBtn = event.target.closest('[data-ps-auth-btn]');
        if (authBtn) {
          var authCard = authBtn.closest('[data-ps-row]');
          if (authCard) authCard.setAttribute('data-ps-auth', 'done');
          persistPlatformDraft(readPlatformDraft());
          paintConfig();
          toast('已打开企业授权页并完成授权（演示 getCorpAuthUrl）', 'success');
          return;
        }
        var removeBtn = event.target.closest('[data-ps-remove]');
        if (!removeBtn) return;
        var list = readPlatformDraft();
        if (list.length < 2) {
          toast('至少保留一家平台签署主体', 'error');
          return;
        }
        var card = removeBtn.closest('[data-ps-row]');
        var id = card && card.getAttribute('data-ps-id');
        renderPlatformSubjects(list.filter(function (item) { return item.id !== id; }));
      });
    }
    var addBtn = document.getElementById('ctAddPlatformSubject');
    if (addBtn && !addBtn.getAttribute('data-bound')) {
      addBtn.setAttribute('data-bound', '1');
      addBtn.addEventListener('click', function () {
        var list = readPlatformDraft();
        list.push(copyPlatformSubject({
          id: nextPlatformSubjectId(list),
          corpAuthStatus: 'none'
        }));
        renderPlatformSubjects(list);
      });
    }
    var ping = document.getElementById('ctPingBtn');
    if (ping && !ping.getAttribute('data-bound')) {
      ping.setAttribute('data-bound', '1');
      ping.addEventListener('click', function () {
        state.config.connectedAt = nowText();
        saveStore(state);
        paintConfig();
        toast('已获取服务访问凭证（演示 getAccessToken）', 'success');
      });
    }
    var saveBtn = document.getElementById('ctSaveBtn');
    if (saveBtn && !saveBtn.getAttribute('data-bound')) {
      saveBtn.setAttribute('data-bound', '1');
      saveBtn.addEventListener('click', function () {
        var appId = (document.getElementById('ctAppId') || {}).value || '';
        var callback = (document.getElementById('ctCallbackUrl') || {}).value || '';
        if (!String(appId).trim()) return toast('请填写 AppId', 'error');
        if (!String(callback).trim()) return toast('请填写事件回调地址', 'error');
        var draft = readPlatformDraft();
        var invalid = validatePlatformDraft(draft);
        if (invalid) return toast(invalid, 'error');
        state.config.env = document.getElementById('ctEnv').value;
        state.config.appId = String(appId).trim();
        state.config.appSecret = document.getElementById('ctAppSecret').value;
        state.config.openCorpId = document.getElementById('ctOpenCorpId').value;
        state.config.serverUrl = document.getElementById('ctServerUrl').value;
        state.config.callbackUrl = String(callback).trim();
        persistPlatformDraft(draft);
        paintConfig();
        toast('接入配置已保存', 'success');
      });
    }
    var cancelBtn = document.getElementById('ctCancelBtn');
    if (cancelBtn && !cancelBtn.getAttribute('data-bound')) {
      cancelBtn.setAttribute('data-bound', '1');
      cancelBtn.addEventListener('click', function () {
        paintConfig();
        toast('已还原未保存修改', 'success');
      });
    }
  }

  /* ---------- 合同模板 ---------- */
  /* 场景卡片只排一行，多出来的左右滑动，不换行铺开。超出时让下一张露出一截。 */
  function syncSceneCardOverflow(box) {
    if (!box) return;
    box.classList.remove('is-overflow');
    var overflow = box.scrollWidth > box.clientWidth + 1;
    box.classList.toggle('is-overflow', overflow);
  }

  function bindSceneCardScroll(box) {
    if (!box || box.getAttribute('data-scroll-bound') === '1') return;
    box.setAttribute('data-scroll-bound', '1');
    var dragging = false;
    var moved = false;
    var startX = 0;
    var startLeft = 0;
    box.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startLeft = box.scrollLeft;
    });
    box.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      if (!moved) return;
      box.scrollLeft = startLeft - dx;
      box.classList.add('is-dragging');
    });
    function endDrag() {
      dragging = false;
      box.classList.remove('is-dragging');
    }
    box.addEventListener('pointerup', function () {
      endDrag();
      setTimeout(function () { moved = false; }, 0);
    });
    box.addEventListener('pointerleave', endDrag);
    box.addEventListener('pointercancel', endDrag);
    box.addEventListener('click', function (e) {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }, true);
    box.addEventListener('wheel', function (e) {
      if (box.scrollWidth <= box.clientWidth + 1) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      box.scrollLeft += e.deltaY;
      e.preventDefault();
    }, { passive: false });
    global.addEventListener('resize', function () { syncSceneCardOverflow(box); });
  }

  function renderSceneCards() {
    var box = document.getElementById('ctSceneCards');
    if (!box) return;
    box.innerHTML = SCENES.map(function (s) {
      var list = state.templates.filter(function (t) { return t.scene === s.id && t.status === 'on'; });
      var names = list.map(function (t) {
        var mark = t.kind === 'supplement' ? '（补充协议，单独发起）' : '';
        return '· ' + t.name + '（' + docsOfTpl(t).length + ' 份文档）' + mark;
      }).join('<br>');
      return '<div class="ct-scene-card" data-scene="' + esc(s.id) + '" role="button" tabindex="0" title="点击筛选该场景模板">' +
        '<div class="ct-scene-card__name">' + esc(s.name) + '</div>' +
        '<div class="ct-scene-card__meta">相对方：' + esc(s.partyType) + '（' + esc(s.partyHint) + '）<br>启用签署模板 <strong>' + list.length + '</strong> 份' +
        (names ? '<div class="ct-scene-card__list">' + names + '</div>' : '') +
        '</div></div>';
    }).join('');
    bindSceneCardScroll(box);
    syncSceneCardOverflow(box);
    box.querySelectorAll('.ct-scene-card[data-scene]').forEach(function (card) {
      card.addEventListener('click', function () {
        var sceneSel = document.getElementById('qTplScene');
        if (!sceneSel) return;
        sceneSel.value = card.getAttribute('data-scene') || '';
        renderTemplateTable();
      });
    });
  }

  function renderTemplateTable() {
    var qName = ((document.getElementById('qTplName') || {}).value || '').trim();
    var qScene = (document.getElementById('qTplScene') || {}).value || '';
    var qStatus = (document.getElementById('qTplStatus') || {}).value || '';
    var rows = state.templates.filter(function (t) {
      if (isUserContractRecord(t)) return false;
      if (qName && String(t.name).indexOf(qName) < 0 && String(t.remoteId).indexOf(qName) < 0) return false;
      if (qScene && t.scene !== qScene) return false;
      if (qStatus && t.status !== qStatus) return false;
      return true;
    });
    var tb = document.getElementById('ctTplBody');
    if (!tb) return;
    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="9" class="ct-empty">没有符合条件的签署模板</td></tr>';
      refreshRowNo();
      return;
    }
    tb.innerHTML = rows.map(function (t) {
      var actors = (t.actors || []).map(function (a) {
        var role = a.role || '';
        if (isPlatformPartyA(a)) {
          var corp = platformCorpName(a);
          if (corp) role = '平台方（' + corp + '）';
        }
        return role + '·' + (a.signMode === 'auto' ? '自动签' : '手动签');
      }).join('；');
      var st = t.status === 'on'
        ? '<span class="ct-tag ct-tag--ok">启用</span>'
        : '<span class="ct-tag ct-tag--muted">停用</span>';
      var kindTag = t.kind === 'supplement'
        ? ' <span class="ct-tag ct-tag--info" title="结算信息变更后单独下发，不与入驻一并发起">补充协议</span>'
        : '';
      var toggle = t.status === 'on' ? '停用' : '启用';
      return '<tr data-id="' + esc(t.id) + '"' + (t.kind === 'supplement' ? ' class="ct-tpl-row--sup"' : '') + '>' +
        '<td><button type="button" class="ct-link" data-act="detail">' + esc(t.name) + '</button>' + kindTag + '</td>' +
        '<td>' + esc(sceneOf(t.scene).name) + '</td>' +
        '<td>' + esc(partnerTypeLabel(t)) + scopeExtraLabel(t) + '</td>' +
        '<td>' + esc(t.remoteId) + '<div class="ct-field-tip" style="margin:2px 0 0">' + esc(t.remoteName) + '</div></td>' +
        '<td>' + esc(docsOfTpl(t).map(function (doc) {
          var suffix = normalizeSuffix(doc && doc.noSuffix);
          return (doc.name || '—') + (suffix ? '（' + suffix + '）' : '');
        }).join('、') || '—') + '</td>' +
        '<td>' + esc(actors) + '</td>' +
        '<td>' + st + '</td>' +
        '<td>' + esc(t.updatedAt) + '</td>' +
        '<td class="erp-actions-cell"><span class="ct-ops">' +
        '<button type="button" class="ct-link" data-act="detail">详情</button>' +
        '<button type="button" class="ct-link" data-act="edit">编辑</button>' +
        '<button type="button" class="ct-link" data-act="toggle">' + toggle + '</button>' +
        '</span></td></tr>';
    }).join('');
    refreshRowNo();
  }

  function initTemplateList() {
    renderSceneCards();
    var sceneSel = document.getElementById('qTplScene');
    if (sceneSel && !sceneSel.getAttribute('data-filled')) {
      sceneSel.innerHTML = '<option value="">全部</option>' + SCENES.map(function (s) {
        return '<option value="' + s.id + '">' + esc(s.name) + '</option>';
      }).join('');
      sceneSel.setAttribute('data-filled', '1');
    }
    renderTemplateTable();
    bindQueryReset(document.getElementById('ctTplFilter'), renderTemplateTable, function () {
      document.getElementById('qTplName').value = '';
      document.getElementById('qTplScene').value = '';
      document.getElementById('qTplStatus').value = '';
      renderTemplateTable();
    });
    var addBtn = document.getElementById('ctTplAddBtn');
    if (addBtn) addBtn.addEventListener('click', function () { go('basic_settings_contract_template_form.html'); });
    var syncBtn = document.getElementById('ctTplSyncBtn');
    if (syncBtn) {
      syncBtn.addEventListener('click', function () {
        toast('已从法大大同步签署模板列表（演示 getSignTemplateList）', 'success');
      });
    }
    var tb = document.getElementById('ctTplBody');
    if (tb) {
      tb.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-act]');
        if (!btn) return;
        var tr = btn.closest('tr');
        var id = tr && tr.getAttribute('data-id');
        var tpl = findTpl(id);
        if (!tpl) return;
        if (btn.getAttribute('data-act') === 'detail') {
          go('basic_settings_contract_template_form.html', 'id=' + encodeURIComponent(id) + '&view=1');
          return;
        }
        if (btn.getAttribute('data-act') === 'edit') {
          go('basic_settings_contract_template_form.html', 'id=' + encodeURIComponent(id));
          return;
        }
        tpl.status = tpl.status === 'on' ? 'off' : 'on';
        tpl.updatedAt = nowText();
        saveStore(state);
        toast(tpl.status === 'on' ? '模板已启用' : '模板已停用', 'success');
        renderSceneCards();
        renderTemplateTable();
      });
    }
  }

  function fillSelect(el, options, value) {
    if (!el) return;
    el.innerHTML = options.map(function (o) {
      return '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>';
    }).join('');
    if (value != null) el.value = value;
  }

  function actorRowHtml(actor, selectedSubjectId) {
    actor = actor || { actorId: '', role: '', actorType: 'corp', signMode: 'manual', keyword: '' };
    var roleCell = esc(actor.role || '—');
    if (isPlatformPartyA(actor)) {
      var subjects = platformSubjects().filter(function (item) { return item.corpName; });
      var chosen = selectedSubjectId;
      if (!chosen || !subjects.some(function (item) { return item.id === chosen; })) {
        chosen = subjects[0] ? subjects[0].id : '';
      }
      var options = subjects.map(function (item) {
        return '<option value="' + esc(item.id) + '"' + (item.id === chosen ? ' selected' : '') + '>' + esc(item.corpName) + '</option>';
      }).join('');
      if (!options) options = '<option value="">请先在接入配置新增平台签署主体</option>';
      roleCell = '<div class="ct-platform-role"><span>平台方</span><select class="erp-select" data-platform-subject aria-label="平台签署主体">' + options + '</select></div>';
    }
    return '<tr>' +
      '<td>' + esc(actor.actorId || '—') + '</td>' +
      '<td>' + roleCell + '</td>' +
      '<td>' + (actor.actorType === 'person' ? '个人' : '企业') + '</td>' +
      '<td>' + (actor.signMode === 'auto' ? '自动签' : '手动签') + '</td>' +
      '<td>' + esc(actor.keyword || '—') + '</td>' +
      '</tr>';
  }

  var FIELD_TYPE_LABEL = {
    corp_seal: '企业印章',
    person_sign: '个人签名',
    date_sign: '签署日期',
    text_single_line: '单行文本',
    text_multi_line: '多行文本'
  };

  function fieldTypeLabel(type) {
    return FIELD_TYPE_LABEL[type] || type || '—';
  }

  function sortedControlActors(actors) {
    return (actors || []).slice().sort(function (a, b) {
      var left = a && a.orderNo != null ? Number(a.orderNo) : 99;
      var right = b && b.orderNo != null ? Number(b.orderNo) : 99;
      return left - right;
    });
  }

  /* 没有法大大控件明细时，把档案填充字段挂到参与方下，仍按文档、参与方、字段三级展示。 */
  function controlTree(remote) {
    if (!remote) return [];
    if (remote.controls && remote.controls.length) return remote.controls;
    var actors = remote.actors || [];
    var party = null;
    actors.forEach(function (actor) {
      if (!party && actor.role !== '平台方' && actor.actorId !== '甲方') party = actor;
    });
    party = party || actors[0];
    var fields = (remote.fill || []).map(function (name) {
      return {
        fieldId: FILL_CODES[name] || name,
        fieldName: name,
        fieldType: 'text_single_line',
        pageNo: null
      };
    });
    return (remote.docs || []).map(function (doc) {
      return {
        docId: doc.id,
        docName: doc.name,
        actors: party ? [{
          actorId: party.actorId,
          actorType: party.actorType || 'corp',
          orderNo: null,
          permissions: party.signMode === 'auto' ? ['sign'] : ['operator_sign'],
          identName: '',
          fields: fields
        }] : []
      };
    });
  }

  /* 控件上的参与方对齐签署方标识。门店、平台方是角色，这里显示甲方、乙方。 */
  function participantLabel(actor, remote) {
    if (!actor) return '—';
    var actors = (remote && remote.actors) || [];
    var id = actor.actorId || '';
    var matched = null;
    actors.forEach(function (item) {
      if (matched || !item || !item.actorId) return;
      if (item.actorId === id) matched = item;
    });
    if (!matched) {
      actors.forEach(function (item) {
        if (matched || !item || !item.role) return;
        if (item.role === id || item.role === actor.role) matched = item;
      });
    }
    if (matched && matched.actorId) return matched.actorId;
    if (id === '平台方') return '甲方';
    if (id === '门店' || id === '供应商') return '乙方';
    return id || '—';
  }

  /* 签名、印章、签署日期不从档案取值。文本控件取平台档案字段。 */
  function platformFieldOf(field) {
    if (!field) return '—';
    if (field.platformField) return field.platformField;
    if (field.fieldType === 'text_single_line' || field.fieldType === 'text_multi_line') {
      return field.fieldName || '—';
    }
    return '—';
  }

  function controlFieldCells(field) {
    if (!field) {
      return '<td class="ct-ctrl-muted" colspan="3">该参与方在本文档没有控件字段</td>';
    }
    return '<td>' + esc(field.fieldName || '—') + '</td>' +
      '<td>' + esc(fieldTypeLabel(field.fieldType)) + '</td>' +
      '<td>' + esc(platformFieldOf(field)) + '</td>';
  }

  function renderControlTree(remote) {
    var box = document.getElementById('ctFillList');
    var tip = document.getElementById('ctFillTip');
    if (!box) return;
    var fromApi = !!(remote && remote.controls && remote.controls.length);
    if (tip) {
      tip.hidden = fromApi;
      tip.textContent = fromApi
        ? ''
        : '该模板尚未返回逐份文档的签署控件。档案填充字段挂在参与方下，发起时按平台关联字段写入。';
    }
    var docs = controlTree(remote);
    if (!docs.length) {
      box.innerHTML = '<div class="ct-field-tip">该模板没有控件字段</div>';
      return;
    }
    var body = docs.map(function (doc) {
      var actors = sortedControlActors(doc.actors);
      var lines = [];
      if (!actors.length) {
        lines.push({ actor: null, field: null, actorSpan: 1 });
      } else {
        actors.forEach(function (actor) {
          var fields = actor.fields && actor.fields.length ? actor.fields : [null];
          fields.forEach(function (field, index) {
            lines.push({ actor: actor, field: field, actorSpan: index === 0 ? fields.length : 0 });
          });
        });
      }
      return lines.map(function (line, index) {
        var docCell = index === 0
          ? '<td class="ct-ctrl-span" rowspan="' + lines.length + '">' +
            '<div class="ct-ctrl-strong">' + esc(doc.docName || '—') + '</div>' +
            '<div class="ct-ctrl-meta">' + esc(doc.docId || '—') + '</div></td>'
          : '';
        var partyCell = line.actorSpan
          ? '<td class="ct-ctrl-span" rowspan="' + line.actorSpan + '">' +
            esc(line.actor ? participantLabel(line.actor, remote) : '—') +
            '</td>'
          : '';
        var fieldCells = line.actor
          ? controlFieldCells(line.field)
          : '<td class="ct-ctrl-muted" colspan="3">该文档没有参与方控件</td>';
        return '<tr>' + docCell + partyCell + fieldCells + '</tr>';
      }).join('');
    }).join('');
    box.innerHTML = '<table class="ct-ctrl-table"><thead><tr>' +
      '<th>合同文档</th><th>参与方</th><th>控件名称</th><th>控件类型</th><th>平台关联字段</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table>';
  }

  function savedDocSuffix(remote, doc) {
    var id = qs('id');
    var tpl = id ? findTpl(id) : null;
    if (!tpl || !remote || !doc || tpl.remoteId !== remote.id) return '';
    var found = '';
    docsOfTpl(tpl).forEach(function (item) {
      if (found || !item) return;
      if (item.id === doc.id || item.name === doc.name) found = normalizeSuffix(item.noSuffix);
    });
    return found;
  }

  function defaultDocSuffix(remote, doc) {
    return savedDocSuffix(remote, doc);
  }

  function plainCodeLabel(scene) {
    if (scene === 'supplier') return '取供应商编码，无后缀';
    if (scene === 'trader') return '取贸易商编码，无后缀';
    return '取门店编码，无后缀';
  }

  function docSuffixMode(doc, scene) {
    if (!doc) return 'manual';
    if (doc.suffixMode === 'code' || doc.suffixMode === 'manual') return doc.suffixMode;
    if (normalizeSuffix(doc.noSuffix)) return 'manual';
    return coopBlankScene(scene) ? 'code' : 'manual';
  }

  function savedDocRecord(remote, doc) {
    var id = qs('id');
    var tpl = id ? findTpl(id) : null;
    if (!tpl || !remote || !doc || tpl.remoteId !== remote.id) return null;
    var found = null;
    docsOfTpl(tpl).forEach(function (item) {
      if (found || !item) return;
      if (item.id === doc.id || item.name === doc.name) found = item;
    });
    return found;
  }

  function plainOwnerDocId(scene, editingTplId, releasedIds) {
    var owner = '';
    (state && state.templates || []).forEach(function (tpl) {
      if (owner || !tpl || tpl.scene !== scene) return;
      if (editingTplId && tpl.id === editingTplId) return;
      docsOfTpl(tpl).forEach(function (doc) {
        if (owner || !doc || docSuffixMode(doc, scene) !== 'code') return;
        var key = doc.id || doc.name || '';
        if (releasedIds && releasedIds[key]) return;
        owner = key;
      });
    });
    return owner;
  }

  /* 当前表单里选了「手动输入」的合同，不再占着无后缀名额。操作者可以改选另一份。 */
  function formPlainOwner(box) {
    var sceneId = box._remoteScene || '';
    var selects = box.querySelectorAll('[data-suffix-mode]');
    var released = {};
    var chosen = '';
    Array.prototype.forEach.call(selects, function (sel) {
      var id = sel.getAttribute('data-suffix-mode') || '';
      if (!id) return;
      if (sel.value === 'code') {
        if (!chosen) chosen = id;
      } else {
        released[id] = true;
      }
    });
    if (chosen) return chosen;
    return plainOwnerDocId(sceneId, qs('id'), released);
  }

  function validateManualSuffixes(scene, docs, editingTplId) {
    var seen = {};
    var blanks = [];
    var i;
    for (i = 0; i < docs.length; i++) {
      var doc = docs[i];
      var label = (doc && doc.name) || '文档';
      var mode = docSuffixMode(doc, scene);
      if (mode === 'code') {
        if (!coopBlankScene(scene)) return { error: '请为「' + label + '」填写合同编号后缀' };
        blanks.push(doc);
        continue;
      }
      var raw = String(doc && doc.noSuffix || '').trim();
      if (!raw) return { error: '请为「' + label + '」填写合同编号后缀' };
      var suffix = exactSuffix(raw);
      if (!suffix) return { error: '「' + label + '」的合同编号后缀须为两位正整数，如 03' };
      if (seen[suffix]) return { error: '同一模板里每份合同的合同编号后缀不能重复' };
      var owner = suffixUsedByOther(suffix, doc.id, editingTplId);
      if (owner) return { error: '合同编号后缀 ' + suffix + ' 已被「' + owner + '」使用' };
      seen[suffix] = true;
      doc.noSuffix = suffix;
      doc.suffixMode = 'manual';
    }
    if (coopBlankScene(scene) && blanks.length) {
      var ids = {};
      var released = {};
      docs.forEach(function (item) {
        if (docSuffixMode(item, scene) !== 'manual') return;
        var key = item.id || item.name;
        if (key) released[key] = true;
      });
      blanks.forEach(function (doc) {
        var key = doc.id || doc.name;
        if (key) ids[key] = true;
      });
      var outside = plainOwnerDocId(scene, editingTplId, released);
      if (outside && !ids[outside]) ids[outside] = true;
      if (Object.keys(ids).length > 1) return { error: '同一业务场景只能有一份合同取编码、无后缀' };
    }
    return { docs: docs };
  }

  function readDocSuffixes(remote) {
    var docs = (remote && remote.docs) || [];
    var sceneId = (document.getElementById('ctTplScene') || {}).value || '';
    var editingId = qs('id');
    var list = [];
    var i;
    for (i = 0; i < docs.length; i++) {
      var doc = docs[i];
      var sel = document.querySelector('#ctDocList [data-suffix-mode="' + doc.id + '"]');
      var input = document.querySelector('#ctDocList [data-no-suffix="' + doc.id + '"]');
      var mode = sel && sel.value === 'code' && coopBlankScene(sceneId) ? 'code' : 'manual';
      var raw = mode === 'code' ? '' : String(input && input.value || '').trim();
      list.push(Object.assign({}, doc, { noSuffix: raw, suffixMode: mode }));
    }
    return validateManualSuffixes(sceneId, list, editingId);
  }

  function syncSuffixModes(box) {
    if (!box) return;
    var sceneId = box._remoteScene || '';
    if (!coopBlankScene(sceneId)) return;
    var selects = box.querySelectorAll('[data-suffix-mode]');
    var owner = formPlainOwner(box);
    Array.prototype.forEach.call(selects, function (sel) {
      var id = sel.getAttribute('data-suffix-mode') || '';
      var blocked = !!(owner && owner !== id);
      var codeOpt = sel.querySelector('option[value="code"]');
      if (codeOpt) codeOpt.disabled = blocked;
      if (blocked && sel.value === 'code') sel.value = 'manual';
      var input = box.querySelector('[data-no-suffix="' + id + '"]');
      if (input) input.hidden = sel.value !== 'manual';
      sel.title = blocked ? '本业务场景已有合同选择取编码、无后缀' : '';
    });
  }

  function suffixCellHtml(sceneId, doc, mode, suffix, taken) {
    if (!coopBlankScene(sceneId)) {
      return '<input class="erp-input ct-suffix-input" data-no-suffix="' + esc(doc.id) + '" value="' + esc(suffix) + '" maxlength="2" inputmode="numeric" placeholder="01" autocomplete="off" aria-label="' + esc((doc.name || '') + '合同编号后缀') + '">';
    }
    var label = plainCodeLabel(sceneId);
    return '<div class="ct-suffix-edit">' +
      '<select class="erp-select ct-suffix-mode" data-suffix-mode="' + esc(doc.id) + '" aria-label="' + esc((doc.name || '') + '合同编号后缀') + '">' +
      '<option value="code"' + (mode === 'code' ? ' selected' : '') + (taken ? ' disabled' : '') + '>' + esc(label) + '</option>' +
      '<option value="manual"' + (mode === 'code' ? '' : ' selected') + '>手动输入</option>' +
      '</select>' +
      '<input class="erp-input ct-suffix-input" data-no-suffix="' + esc(doc.id) + '" value="' + esc(mode === 'code' ? '' : suffix) + '" maxlength="2" inputmode="numeric" placeholder="03" autocomplete="off"' + (mode === 'code' ? ' hidden' : '') + ' aria-label="' + esc((doc.name || '') + '两位序号') + '">' +
      '</div>';
  }

  function renderRemoteDocs(remote) {
    var box = document.getElementById('ctDocList');
    if (!box) return;
    var docs = remote && remote.docs ? remote.docs : [];
    var sceneId = (document.getElementById('ctTplScene') || {}).value || (remote && remote.scene) || '';
    box._remoteDocs = docs;
    box._remoteScene = sceneId;
    if (!docs.length) {
      box.innerHTML = '<span class="ct-field-tip">该签署模板没有文档</span>';
    } else {
      var formOwner = plainOwnerDocId(sceneId, qs('id'));
      box.innerHTML = '<table class="ct-doc-suffix-table"><thead><tr><th>合同文档</th><th>合同编号后缀</th></tr></thead><tbody>' +
        docs.map(function (doc, index) {
          var saved = savedDocRecord(remote, doc);
          var mode = 'manual';
          var suffix = saved ? (normalizeSuffix(saved.noSuffix) || '') : '';
          if (coopBlankScene(sceneId)) {
            mode = saved ? docSuffixMode(saved, sceneId) : 'manual';
            if (!saved) suffix = '';
            var key = doc.id || doc.name;
            if (mode === 'code' && formOwner && formOwner !== key) mode = 'manual';
            if (mode === 'code') formOwner = key;
          }
          var taken = !!(coopBlankScene(sceneId) && formOwner && formOwner !== (doc.id || doc.name));
          return '<tr><td><button type="button" class="ct-link" data-remote-doc="' + index + '">' + esc(doc.name) + '</button>' +
            '<div class="ct-field-tip">' + esc(doc.id) + '</div></td>' +
            '<td>' + suffixCellHtml(sceneId, doc, mode, suffix, taken) + '</td></tr>';
        }).join('') +
        '</tbody></table>';
      syncSuffixModes(box);
    }
    if (!box.getAttribute('data-bound')) {
      box.setAttribute('data-bound', '1');
      box.addEventListener('change', function (event) {
        if (!event.target || !event.target.hasAttribute('data-suffix-mode')) return;
        syncSuffixModes(box);
      });
      box.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-remote-doc]');
        if (!btn) return;
        var list = box._remoteDocs || [];
        if (!list.length) return;
        openContractDocs({
          eyebrow: '合同模板 · ' + sceneOf(box._remoteScene).name,
          meta: '模板正文，乙方留空，只供查阅',
          index: Number(btn.getAttribute('data-remote-doc')) || 0,
          docs: readDocs(list)
        });
      });
    }
  }

  function fitPlatformSubjectSelects(root) {
    var selects = (root || document).querySelectorAll('[data-platform-subject]');
    if (!selects.length) return;
    var probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;';
    document.body.appendChild(probe);
    Array.prototype.forEach.call(selects, function (sel) {
      var cs = window.getComputedStyle(sel);
      probe.style.font = cs.font;
      var max = 0;
      Array.prototype.forEach.call(sel.options, function (opt) {
        probe.textContent = opt.textContent || '';
        if (probe.offsetWidth > max) max = probe.offsetWidth;
      });
      sel.style.width = (max + 56) + 'px';
    });
    if (probe.parentNode) probe.parentNode.removeChild(probe);
  }

  function savedPlatformSubjectIds(remoteId) {
    var id = qs('id');
    var tpl = id ? findTpl(id) : null;
    if (!tpl || (remoteId && tpl.remoteId !== remoteId)) return [];
    return (tpl.actors || []).filter(isPlatformPartyA).map(function (actor) {
      return actor.platformSubjectId || '';
    });
  }

  function paintRemote(remoteId) {
    var remote = remoteOfId(remoteId);
    var actors = remote ? remote.actors : [];
    var actorBody = document.getElementById('ctActorBody');
    if (actorBody) {
      var savedIds = savedPlatformSubjectIds(remote && remote.id);
      var cursor = 0;
      actorBody.innerHTML = actors.map(function (actor) {
        var selected = '';
        if (isPlatformPartyA(actor)) {
          selected = savedIds[cursor] || '';
          cursor += 1;
        }
        return actorRowHtml(actor, selected);
      }).join('');
      fitPlatformSubjectSelects(actorBody);
    }
    renderControlTree(remote);
    renderRemoteDocs(remote);
    var order = document.getElementById('ctSignOrder');
    if (order) {
      order.checked = !!(remote && remote.signInOrder);
      order.disabled = true;
    }
    var auto = document.getElementById('ctAutoStart');
    var onboard = document.getElementById('ctAutoStartOnboard');
    var confirmLaunchBox = document.getElementById('ctAutoStartConfirm');
    var supplement = !!(remote && remote.launch === 'supplement');
    var confirmLaunch = !!(remote && remote.launch === 'confirm');
    var sceneId = (document.getElementById('ctTplScene') || {}).value || '';
    if (order && (sceneId === 'demand' || confirmLaunch)) {
      order.checked = true;
      order.disabled = true;
    }
    syncStoreLaunchInputs(sceneId, supplement || confirmLaunch);
    if (auto && remote && !supplement && !confirmLaunch && sceneId === 'store') {
      auto.checked = true;
    } else if (auto && remote) {
      auto.checked = remote.launch === 'auto';
      auto.disabled = supplement || confirmLaunch;
    }
    if (onboard && remote && (supplement || confirmLaunch)) {
      onboard.checked = false;
      onboard.disabled = true;
    }
    if (confirmLaunchBox && remote) {
      confirmLaunchBox.checked = confirmLaunch;
      confirmLaunchBox.disabled = !confirmLaunch;
    }
    var launchReq = document.getElementById('ctLaunchReq');
    var launchTip = document.getElementById('ctLaunchTip');
    if (launchReq) launchReq.hidden = supplement;
    if (launchTip) {
      launchTip.textContent = supplement
        ? '补充协议在结算信息变更确认后发起，不在这里勾选。'
        : (confirmLaunch
          ? '确认签约且贸易商余额覆盖商品金额后，销售合同、采购合同各生成一条签署任务。余额不足不生成。'
          : (sceneId === 'store' ? '以上两项选一项。' : '入驻审核后、进件成功后至少选一项。'));
    }
    syncDemandLaunch(confirmLaunch);
  }

  /* 门店合作的两条发起规则只能留一条。其它场景仍可两项都勾。 */
  function syncStoreLaunchInputs(sceneId, locked) {
    var auto = document.getElementById('ctAutoStart');
    var onboard = document.getElementById('ctAutoStartOnboard');
    if (!auto || !onboard) return;
    var exclusive = sceneId === 'store' && !locked;
    auto.type = exclusive ? 'radio' : 'checkbox';
    onboard.type = exclusive ? 'radio' : 'checkbox';
    if (exclusive) {
      auto.name = 'ctLaunchWhen';
      onboard.name = 'ctLaunchWhen';
      auto.disabled = false;
      onboard.disabled = false;
    } else {
      auto.removeAttribute('name');
      onboard.removeAttribute('name');
    }
  }

  function paintSavedLaunch(tpl) {
    var auto = document.getElementById('ctAutoStart');
    var onboard = document.getElementById('ctAutoStartOnboard');
    var sceneId = (document.getElementById('ctTplScene') || {}).value || '';
    if (!auto || !onboard || !tpl || sceneId !== 'store') return;
    if (tpl.autoStart === false && tpl.autoStartOnboard) onboard.checked = true;
    else auto.checked = true;
  }

  function syncDemandLaunch(confirmLaunch) {
    var auditLabel = document.getElementById('ctAutoStartLabel');
    var onboardLabel = document.getElementById('ctAutoStartOnboardLabel');
    var confirmLabel = document.getElementById('ctAutoStartConfirmLabel');
    if (auditLabel) auditLabel.hidden = !!confirmLaunch;
    if (onboardLabel) onboardLabel.hidden = !!confirmLaunch;
    if (confirmLabel) confirmLabel.hidden = !confirmLaunch;
  }

  function applySceneDefaults(sceneId, keepRemote) {
    var remoteSel = document.getElementById('ctRemoteTpl');
    var options = REMOTE_TEMPLATES.filter(function (item) { return item.scene === sceneId; }).map(function (item) {
      return { value: item.id, label: item.name + '（' + item.id + '）' };
    });
    if (!options.length) options = [{ value: '', label: '该场景暂无法大大模板' }];
    var next = keepRemote || options[0].value;
    fillSelect(remoteSel, options, next);
    paintRemote(next);
  }

  function initTemplateForm() {
    var id = qs('id');
    var viewMode = qs('view') === '1' && !!id;
    var tpl = id ? findTpl(id) : null;
    if (viewMode && !tpl) viewMode = false;
    var title = document.getElementById('ctFormTitle');
    if (title) title.textContent = viewMode ? '合同模板绑定详情' : (tpl ? '编辑合同模板' : '新增合同模板绑定');
    if (viewMode) document.title = '冷丰WMS - 合同模板绑定详情';
    fillSelect(document.getElementById('ctTplScene'), SCENES.map(function (s) {
      return { value: s.id, label: s.name };
    }), tpl ? tpl.scene : 'store');
    document.getElementById('ctAutoStart').checked = tpl ? !!tpl.autoStart : true;
    var onboardBox = document.getElementById('ctAutoStartOnboard');
    if (onboardBox) onboardBox.checked = tpl ? !!tpl.autoStartOnboard : false;
    var confirmBox = document.getElementById('ctAutoStartConfirm');
    if (confirmBox) confirmBox.checked = tpl ? !!tpl.autoStartConfirm : false;
    document.getElementById('ctSignOrder').checked = tpl ? !!tpl.signInOrder : true;
    var statusOn = document.getElementById('ctTplOn');
    var statusOff = document.getElementById('ctTplOff');
    if (tpl && tpl.status === 'off') statusOff.checked = true;
    else statusOn.checked = true;
    applySceneDefaults(tpl ? tpl.scene : 'store', tpl ? tpl.remoteId : '');
    paintTplName(tpl ? tpl.scene : 'store', tpl ? tpl.name : '');
    if ((tpl ? tpl.scene : 'store') === 'store') paintSavedLaunch(tpl || { autoStart: true, autoStartOnboard: false });
    else {
      if (tpl && tpl.autoStart === false) document.getElementById('ctAutoStart').checked = false;
      if (onboardBox && tpl) onboardBox.checked = !!tpl.autoStartOnboard;
    }
    if (confirmBox && tpl) confirmBox.checked = !!tpl.autoStartConfirm;
    renderBizLineChecks();
    writeChecked('ctBizLine', scopeChoice(tpl ? tpl.bizLines : []));
    renderBrandChecks();
    writeChecked('ctBrandName', scopeChoice(tpl ? tpl.brandNames : []));
    var bizBox = document.getElementById('ctBizLine');
    var brandBox = document.getElementById('ctBrandName');
    if (bizBox && !bizBox.getAttribute('data-bound')) {
      bizBox.setAttribute('data-bound', '1');
      bizBox.addEventListener('change', function (e) {
        applyExclusiveAll(bizBox, e.target);
        renderBrandChecks();
      });
    }
    if (brandBox && !brandBox.getAttribute('data-bound')) {
      brandBox.setAttribute('data-bound', '1');
      brandBox.addEventListener('change', function (e) {
        applyExclusiveAll(brandBox, e.target);
      });
    }
    writePartnerTypes(tpl ? partnerTypesOf(tpl) : (remoteOfId(document.getElementById('ctRemoteTpl').value) || {}).partnerTypes || ['加盟店']);
    var partnerBox = document.getElementById('ctStorePartnerType');
    if (partnerBox && !partnerBox.getAttribute('data-bound')) {
      partnerBox.setAttribute('data-bound', '1');
      partnerBox.addEventListener('change', function (e) {
        applyExclusiveAll(partnerBox, e.target);
      });
    }
    function syncPartnerTypeRow(sceneId) {
      var row = document.getElementById('ctPartnerTypeRow');
      var bizRow = document.getElementById('ctBizLineRow');
      var brandRow = document.getElementById('ctBrandRow');
      var show = sceneId === 'store';
      if (row) row.style.display = show ? '' : 'none';
      if (bizRow) bizRow.style.display = show ? '' : 'none';
      if (brandRow) brandRow.style.display = show ? '' : 'none';
    }
    syncPartnerTypeRow(tpl ? tpl.scene : 'store');
    document.getElementById('ctTplScene').addEventListener('change', function () {
      var sceneId = this.value;
      syncPartnerTypeRow(sceneId);
      applySceneDefaults(sceneId);
      paintTplName(sceneId, tpl ? document.getElementById('ctTplName').value : '');
      var picked = remoteOfId(document.getElementById('ctRemoteTpl').value);
      if (picked && picked.partnerTypes) writePartnerTypes(picked.partnerTypes);
    });
    var addActor = document.getElementById('ctAddActor');
    if (addActor) addActor.style.display = 'none';
    document.getElementById('ctRemoteTpl').addEventListener('change', function () {
      paintRemote(this.value);
      var remote = remoteOfId(this.value);
      if (remote && remote.partnerTypes) writePartnerTypes(remote.partnerTypes);
      if (remote) paintTplName(document.getElementById('ctTplScene').value, remote.name);
    });
    document.getElementById('ctTplName').addEventListener('change', function () {
      var sceneId = (document.getElementById('ctTplScene') || {}).value || '';
      var name = this.value;
      if (!name || name === SCOPE_ALL) return;
      var remote = REMOTE_TEMPLATES.filter(function (item) {
        return item.scene === sceneId && item.name === name;
      })[0];
      if (!remote) return;
      var remoteSel = document.getElementById('ctRemoteTpl');
      if (remoteSel && remoteSel.value !== remote.id) remoteSel.value = remote.id;
      paintRemote(remote.id);
      if (remote.partnerTypes) writePartnerTypes(remote.partnerTypes);
    });
    if (viewMode) {
      document.querySelectorAll('#ctTplScene, #ctTplName, #ctRemoteTpl, #ctTplOn, #ctTplOff, #ctAutoStart, #ctAutoStartOnboard, #ctAutoStartConfirm, #ctSignOrder').forEach(function (el) {
        el.disabled = true;
      });
      document.querySelectorAll('#ctStorePartnerType input, #ctBizLine input, #ctBrandName input, #ctActorBody input, #ctActorBody select, #ctFillList input, #ctDocList input, #ctDocList select').forEach(function (el) {
        el.disabled = true;
      });
      document.querySelectorAll('[data-act="del-actor"]').forEach(function (btn) { btn.style.display = 'none'; });
      var remoteSel = document.getElementById('ctRemoteTpl');
      var remote = REMOTE_TEMPLATES.filter(function (r) { return r.id === (tpl.remoteId || remoteSel.value); })[0];
      var link = document.createElement('button');
      link.type = 'button';
      link.className = 'ct-link';
      link.id = 'ctRemoteTplLink';
      link.style.fontSize = '14px';
      link.style.lineHeight = '36px';
      link.textContent = remote ? (remote.name + '（' + remote.id + '）') : (tpl.remoteName || tpl.name);
      remoteSel.style.display = 'none';
      remoteSel.parentNode.insertBefore(link, remoteSel);
      var tip = document.getElementById('ctRemoteTplTip');
      if (tip) tip.style.display = 'none';
      link.addEventListener('click', function () {
        openTemplateContract(tpl);
      });
      var saveBtn = document.getElementById('ctTplSave');
      if (saveBtn) {
        saveBtn.textContent = '编辑';
        saveBtn.addEventListener('click', function (e) {
          e.stopImmediatePropagation();
          go('basic_settings_contract_template_form.html', 'id=' + encodeURIComponent(id));
        }, true);
      }
      var cancelBtn = document.getElementById('ctTplCancel');
      if (cancelBtn) cancelBtn.textContent = '返回';
    }
    document.getElementById('ctTplCancel').addEventListener('click', function () {
      go('basic_settings_contract_template.html');
    });
    document.getElementById('ctTplSave').addEventListener('click', function () {
      if (viewMode) return;
      var name = String(document.getElementById('ctTplName').value || '').trim();
      var scene = document.getElementById('ctTplScene').value;
      var remoteId = document.getElementById('ctRemoteTpl').value;
      if (!name) return toast('请填写模板名称', 'error');
      if (!remoteId) return toast('请选择法大大签署模板', 'error');
      var storePartnerTypes = scene === 'store' ? readPartnerTypes() : [];
      if (scene === 'store' && !storePartnerTypes.length) return toast('请选择适用合作类型', 'error');
      var bizLines = scene === 'store' ? readScope('ctBizLine') : [];
      var brandNames = scene === 'store' ? readScope('ctBrandName') : [];
      if (scene === 'store' && !bizLines.length) return toast('请选择事业线', 'error');
      if (scene === 'store' && !brandNames.length) return toast('请选择品牌名称', 'error');
      var remote = remoteOfId(remoteId);
      var confirmLaunch = !!(remote && remote.launch === 'confirm');
      var auditOn = !!(document.getElementById('ctAutoStart') || {}).checked;
      var onboardOn = !!(document.getElementById('ctAutoStartOnboard') || {}).checked;
      if (scene === 'store' && remote && !confirmLaunch && remote.launch !== 'supplement') {
        if (auditOn === onboardOn) return toast('以上两项选一项', 'error');
      } else if (remote && !confirmLaunch && remote.launch !== 'supplement') {
        if (!auditOn && !onboardOn) return toast('请选择发起规则', 'error');
      }
      if (confirmLaunch && !(document.getElementById('ctAutoStartConfirm') || {}).checked) {
        return toast('请选择发起规则', 'error');
      }
      if (!remote || !remote.docs || !remote.docs.length) return toast('该签署模板没有文档，无法保存', 'error');
      var suffixPack = readDocSuffixes(remote);
      if (suffixPack.error) return toast(suffixPack.error, 'error');
      if ((remote.actors || []).some(function (actor) { return !actor.actorId; })) {
        return toast('参与方标识与法大大模板不一致，无法保存', 'error');
      }
      var platformSelects = Array.prototype.slice.call(document.querySelectorAll('#ctActorBody [data-platform-subject]'));
      var platformCursor = 0;
      var missingPlatform = false;
      var actors = (remote.actors || []).map(function (actor) {
        var copy = Object.assign({}, actor);
        if (!isPlatformPartyA(copy)) return copy;
        var sel = platformSelects[platformCursor];
        platformCursor += 1;
        var subject = findPlatformSubject(sel && sel.value);
        if (!subject || !subject.corpName) {
          missingPlatform = true;
          return copy;
        }
        copy.platformSubjectId = subject.id;
        copy.platformCorpName = subject.corpName;
        return copy;
      });
      if (missingPlatform) return toast('请选择平台签署主体', 'error');
      var payload = {
        name: name,
        scene: scene,
        remoteId: remoteId,
        remoteName: remote.name,
        status: document.getElementById('ctTplOn').checked ? 'on' : 'off',
        autoStart: scene === 'store' ? auditOn : (remote.launch === 'supplement' || remote.launch === 'confirm' ? false : auditOn),
        autoStartOnboard: scene === 'store' ? (onboardOn && !auditOn) : (remote.launch === 'supplement' || remote.launch === 'confirm' ? false : onboardOn),
        autoStartConfirm: remote.launch === 'confirm' ? !!(document.getElementById('ctAutoStartConfirm') || {}).checked : false,
        kind: remote.launch === 'supplement' ? 'supplement' : '',
        signInOrder: !!remote.signInOrder,
        actors: actors,
        docs: suffixPack.docs,
        fill: remote.fill.slice(),
        storePartnerTypes: storePartnerTypes,
        storePartnerType: storePartnerTypes[0] || '',
        bizLines: bizLines,
        brandNames: brandNames,
        updatedAt: nowText()
      };
      if (tpl) Object.assign(tpl, payload);
      else {
        payload.id = nextTplId();
        state.templates.unshift(payload);
      }
      var savedDocs = payload.docs || [];
      var savedById = {};
      savedDocs.forEach(function (doc) {
        if (doc && doc.id) savedById[doc.id] = doc;
      });
      (state.templates || []).forEach(function (item) {
        if (!item || item.scene !== scene || item === payload || (tpl && item === tpl)) return;
        mutableTplDocs(item).forEach(function (doc) {
          var next = doc && savedById[doc.id];
          if (!next || next === doc) return;
          doc.suffixMode = next.suffixMode;
          doc.noSuffix = next.suffixMode === 'code' ? '' : (next.noSuffix || '');
        });
      });
      saveStore(state);
      toast(tpl ? '模板绑定已保存' : '已新增模板绑定', 'success');
      go('basic_settings_contract_template.html');
    });
  }

  /* ---------- 签署主体 ---------- */
  function renderPartyTable() {
    var tab = (document.querySelector('.ct-tabs__item.is-active') || {}).getAttribute('data-type') || '';
    var qName = ((document.getElementById('qPartyName') || {}).value || '').trim();
    var qAuth = (document.getElementById('qPartyAuth') || {}).value || '';
    var rows = state.parties.filter(function (p) {
      if (isUserContractRecord(p)) return false;
      if (tab && p.type !== tab) return false;
      if (qName && String(p.name).indexOf(qName) < 0 && String(p.identNo).indexOf(qName) < 0) return false;
      if (qAuth && p.authStatus !== qAuth) return false;
      return true;
    });
    var tb = document.getElementById('ctPartyBody');
    if (!tb) return;
    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="8" class="ct-empty">没有符合条件的签署主体</td></tr>';
      refreshRowNo();
      return;
    }
    tb.innerHTML = rows.map(function (p) {
      var canAuth = p.authStatus !== 'done';
      var authBtn = canAuth
        ? '<button type="button" class="ct-link" data-act="auth">发起授权</button>'
        : '<button type="button" class="ct-link" data-act="unbind">解除授权</button>';
      return '<tr data-id="' + esc(p.id) + '">' +
        '<td>' + esc(p.name) + '</td>' +
        '<td>' + esc(partyTypeLabel(p.type)) + '</td>' +
        '<td>' + esc(p.identNo) + '</td>' +
        '<td>' + esc(p.contact) + '</td>' +
        '<td>' + tagHtml(IDENT_STATUS, p.identStatus) + '</td>' +
        '<td>' + tagHtml(AUTH_STATUS, p.authStatus) + '</td>' +
        '<td>' + esc(p.fadadaId || '—') + '</td>' +
        '<td>' + esc(p.authAt || '—') + '</td>' +
        '<td class="erp-actions-cell"><span class="ct-ops">' + authBtn + '</span></td></tr>';
    }).join('');
    refreshRowNo();
  }

  function initParty() {
    document.querySelectorAll('.ct-tabs__item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.ct-tabs__item').forEach(function (x) { x.classList.remove('is-active'); });
        btn.classList.add('is-active');
        renderPartyTable();
      });
    });
    bindQueryReset(document.getElementById('ctPartyFilter'), renderPartyTable, function () {
      document.getElementById('qPartyName').value = '';
      document.getElementById('qPartyAuth').value = '';
      renderPartyTable();
    });
    renderPartyTable();
    document.getElementById('ctPartyBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var id = btn.closest('tr').getAttribute('data-id');
      var p = findParty(id);
      if (!p) return;
      if (btn.getAttribute('data-act') === 'auth') {
        p.identStatus = 'done';
        p.authStatus = 'done';
        p.authAt = nowText();
        var person = sceneOf(p.type).partyKind === 'person';
        p.fadadaId = p.fadadaId || ((person ? 'U-' : 'C-') + p.id);
        saveStore(state);
        toast(person ? '已完成个人授权（演示 getUserAuthUrl）' : '已完成企业授权（演示 getCorpAuthUrl）', 'success');
      } else {
        p.authStatus = 'none';
        p.fadadaId = '';
        p.authAt = '';
        saveStore(state);
        toast('已解除授权。已发起的任务不受影响，下次要用企业身份识别时再重新授权', 'success');
      }
      renderPartyTable();
    });
  }

  /* ---------- 签署任务 ---------- */
  function renderTaskTable() {
    var tab = (document.querySelector('.ct-tabs__item.is-active') || {}).getAttribute('data-status') || '';
    var qKw = ((document.getElementById('qTaskKw') || {}).value || '').trim();
    var qScene = (document.getElementById('qTaskScene') || {}).value || '';
    var rows = state.tasks.filter(function (t) {
      if (isUserContractRecord(t)) return false;
      if (tab && displayStatus(t) !== tab) return false;
      if (qScene && t.scene !== qScene) return false;
      if (qKw) {
        var party = findParty(t.partyId);
        var blob = [t.id, t.name, t.fadadaTaskId, t.partyNames, t.demandCode, party && party.name, taskPartyList(t).join(' '), taskContractNos(t).join(' ')].join(' ');
        if (blob.indexOf(qKw) < 0) return false;
      }
      return true;
    });
    var tb = document.getElementById('ctTaskBody');
    if (!tb) return;
    closeTaskQr();
    closeActorLinkPop();
    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="11" class="ct-empty">没有符合条件的签署任务</td></tr>';
      refreshRowNo();
      return;
    }
    tb.innerHTML = rows.map(function (t) {
      return '<tr data-id="' + esc(t.id) + '">' +
        '<td><button type="button" class="ct-link" data-act="view">' + esc(t.id) + '</button></td>' +
        '<td><button type="button" class="ct-link" data-act="read">' + esc(t.name) + '</button></td>' +
        '<td class="ct-no-col">' + taskContractNoHtml(t) + '</td>' +
        '<td>' + esc(sceneOf(t.scene).name) + '</td>' +
        '<td class="ct-party-col">' + taskPartyHtml(t) + '</td>' +
        '<td>' + tagHtml(TASK_STATUS, displayStatus(t)) + '</td>' +
        '<td>' + esc(t.initiator) + '</td>' +
        '<td>' + esc(t.createdAt) + '</td>' +
        '<td>' + esc(deadlineText(t)) + '</td>' +
        '<td>' + esc(t.finishedAt || '—') + '</td>' +
        '<td class="erp-actions-cell"><span class="ct-ops">' + taskOpsHtml(t) + '</span></td></tr>';
    }).join('');
    refreshRowNo();
  }

  function taskPartyList(task) {
    if (!task) return [];
    var actors = taskActors(task);
    var party = findParty(task.partyId);
    var seen = {};
    var names = [];
    function push(name) {
      name = String(name || '').trim();
      if (!name || seen[name]) return;
      seen[name] = true;
      names.push(name);
    }
    actors.forEach(function (actor) {
      var named = task.actorParties && (task.actorParties[actor.actorId] || task.actorParties[actor.role]);
      if (named) {
        push(named);
        return;
      }
      if (actor.actorId === '冷丰供应链' || actor.role === '冷丰供应链') {
        push('冷丰供应链');
        return;
      }
      if (isPlatformPartyA(actor)) {
        push(platformCorpName(actor));
        return;
      }
      if (actor.signMode === 'auto' || actor.actorId === '甲方' || actor.role === '平台方') {
        push((state.config && state.config.corpName) || '平台方');
        return;
      }
      if (party) push(party.name);
      else push(actor.role);
    });
    if (!names.length && task.partyNames) String(task.partyNames).split('、').forEach(push);
    if (!names.length && party) push(party.name);
    return names;
  }

  function taskPartyHtml(task) {
    var names = taskPartyList(task);
    if (!names.length) return '—';
    return '<div class="ct-party-cell">' + names.map(function (name) {
      return '<div class="ct-party-cell__name">' + esc(name) + '</div>';
    }).join('') + '</div>';
  }

  function taskPartyText(task) {
    var names = taskPartyList(task);
    return names.length ? names.join('、') : '—';
  }

  function taskOpsHtml(task) {
    var shown = displayStatus(task);
    var ops = [
      '<button type="button" class="ct-link" data-act="read">查看合同</button>',
      '<button type="button" class="ct-link" data-act="view">任务详情</button>'
    ];
    if (shown === 'sign_progress') {
      ops.push('<button type="button" class="ct-link" data-act="urge">催签</button>');
      ops.push('<button type="button" class="ct-link" data-act="copy">复制链接</button>');
      ops.push('<button type="button" class="ct-link" data-act="qr">二维码</button>');
      ops.push('<button type="button" class="ct-link is-danger" data-act="cancel">撤销</button>');
    }
    if (shown === 'overdue') ops.push('<button type="button" class="ct-link" data-act="postpone">延期</button>');
    if (shown === 'sign_completed') {
      ops.push('<button type="button" class="ct-link" data-act="copy">复制链接</button>');
      ops.push('<button type="button" class="ct-link" data-act="qr">二维码</button>');
      ops.push('<button type="button" class="ct-link" data-act="download">下载</button>');
      ops.push('<button type="button" class="ct-link" data-act="abolish">发起作废</button>');
    }
    if (shown === 'cancelled' || shown === 'terminated' || shown === 'voided') {
      ops.push('<button type="button" class="ct-link" data-act="retry">重新发起</button>');
    }
    return ops.join('');
  }

  function updateTaskTabs() {
    document.querySelectorAll('.ct-tabs__item[data-status]').forEach(function (btn) {
      var st = btn.getAttribute('data-status');
      var pool = state.tasks.filter(function (t) { return !isUserContractRecord(t); });
      var count = st ? pool.filter(function (t) { return displayStatus(t) === st; }).length : pool.length;
      var label = btn.getAttribute('data-label');
      btn.textContent = label + ' ' + count;
    });
  }

  function closeTaskQr() {
    var pop = document.getElementById('ctQrPop');
    if (pop) pop.remove();
  }

  function closeActorLinkPop() {
    var pop = document.getElementById('ctActorLinkPop');
    if (pop) pop.remove();
  }

  function copyActorLink(task, actorId) {
    var actors = taskActors(task);
    var actor = actors.filter(function (item) { return item.actorId === actorId; })[0] || { actorId: actorId, role: '' };
    syncTaskSignUrls(task);
    saveStore(state);
    var url = fadadaSignUrl(task, actor.actorId);
    copyText(url).then(function () {
      toast('已复制「' + actor.actorId + ' · ' + (actor.role || '签署方') + '」的专属签署短链，一年内有效', 'success');
    });
  }

  function openActorLinkPop(anchor, task) {
    var existing = document.getElementById('ctActorLinkPop');
    if (existing && existing.getAttribute('data-task') === task.id) {
      closeActorLinkPop();
      return;
    }
    closeTaskQr();
    closeActorLinkPop();
    ensureOverlayBound();
    syncTaskSignUrls(task);
    saveStore(state);
    var actors = taskActors(task);
    var pop = document.createElement('div');
    pop.id = 'ctActorLinkPop';
    pop.className = 'ct-qr-pop ct-actor-pop';
    pop.setAttribute('data-task', task.id);
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '按角色复制专属链接');
    pop.innerHTML =
      '<div class="ct-qr-pop__body">' +
      '<i class="ct-qr-pop__caret"></i>' +
      '<div class="ct-qr-pop__card">' +
      '<div class="ct-actor-pop__title">按角色复制专属链接</div>' +
      actors.map(function (actor) {
        return '<div class="ct-actor-link">' +
          '<div class="ct-actor-link__who"><strong>' + esc(actor.actorId) + '</strong> · ' + esc(actor.role || '签署方') +
          '<span class="ct-field-tip"> · ' + (actor.signMode === 'auto' ? '自动签' : '手动签') + '</span></div>' +
          '<div class="ct-actor-link__row">' +
          '<code class="ct-actor-link__url">' + esc(fadadaSignUrl(task, actor.actorId)) + '</code>' +
          '<button type="button" class="ct-actor-link__copy" data-copy-actor="' + esc(actor.actorId) + '" aria-label="复制">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>' +
          '</button></div></div>';
      }).join('') +
      '</div></div>';
    pop._qrAnchor = anchor;
    document.body.appendChild(pop);
    placeTaskQr(pop, anchor, true);
    pop.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-copy-actor]');
      if (!btn) return;
      e.stopPropagation();
      copyActorLink(task, btn.getAttribute('data-copy-actor'));
    });
  }

  function downloadTaskQr(task) {
    var canvas = document.querySelector('#ctQrMount canvas');
    if (!canvas) {
      toast('二维码还没生成', 'error');
      return;
    }
    var link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    var mount = document.getElementById('ctQrMount');
    var actorId = mount ? (mount.getAttribute('data-actor') || '') : '';
    link.download = '签署链接-' + task.id + (actorId ? '-' + actorId : '') + '.png';
    link.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast('二维码已开始下载', 'success');
  }

  function placeTaskQr(pop, anchor, allowScroll) {
    if (!pop || !anchor || !anchor.isConnected) {
      closeTaskQr();
      return;
    }
    var rect = anchor.getBoundingClientRect();
    var width = pop.offsetWidth || 248;
    var height = pop.offsetHeight || 300;
    if (allowScroll && (rect.bottom + height + 12 > global.innerHeight || rect.top < 0 || rect.right > global.innerWidth - 8)) {
      anchor.scrollIntoView({ block: 'center', inline: 'nearest' });
      rect = anchor.getBoundingClientRect();
    }
    var left = rect.left + rect.width / 2 - width / 2;
    var top = rect.bottom + 6;
    var above = top + height > global.innerHeight - 8 && rect.top - height - 6 > 8;
    if (above) top = rect.top - height - 6;
    pop.classList.toggle('is-above', above);
    var maxLeft = Math.max(8, global.innerWidth - width - 8);
    if (left > maxLeft) left = maxLeft;
    if (left < 8) left = 8;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    var caret = pop.querySelector('.ct-qr-pop__caret');
    if (caret) {
      var caretLeft = rect.left + rect.width / 2 - left - 7;
      caret.style.left = Math.max(18, Math.min(width - 30, caretLeft)) + 'px';
      caret.style.marginLeft = '0';
    }
  }

  function paintTaskQr(task, actorId) {
    var mount = document.getElementById('ctQrMount');
    var caption = document.getElementById('ctQrCaption');
    if (!mount || !global.QRCode) return;
    var actors = taskActors(task);
    var actor = actors.filter(function (item) { return item.actorId === actorId; })[0] || counterpartyActor(task);
    var url = fadadaSignUrl(task, actor.actorId);
    mount.innerHTML = '';
    mount.setAttribute('data-actor', actor.actorId);
    new global.QRCode(mount, {
      text: url,
      width: 220,
      height: 220,
      colorDark: '#111111',
      colorLight: '#ffffff',
      correctLevel: global.QRCode.CorrectLevel.M
    });
    mount.removeAttribute('title');
    if (caption) caption.textContent = actor.actorId + ' · ' + (actor.role || '签署方') + ' 的专属签署码';
    document.querySelectorAll('#ctQrActors button').forEach(function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-qr-actor') === actor.actorId);
    });
  }

  function openTaskQr(anchor, task) {
    var existing = document.getElementById('ctQrPop');
    if (existing && existing.getAttribute('data-task') === task.id) {
      closeTaskQr();
      return;
    }
    closeTaskQr();
    closeActorLinkPop();
    ensureOverlayBound();
    if (!global.QRCode) {
      toast('二维码组件未加载', 'error');
      return;
    }
    syncTaskSignUrls(task);
    saveStore(state);
    var actors = taskActors(task);
    var current = counterpartyActor(task).actorId;
    var pop = document.createElement('div');
    pop.id = 'ctQrPop';
    pop.className = 'ct-qr-pop';
    pop.setAttribute('data-task', task.id);
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '签署二维码');
    pop.innerHTML =
      '<div class="ct-qr-pop__body">' +
      '<i class="ct-qr-pop__caret"></i>' +
      '<div class="ct-qr-pop__card">' +
      '<div class="ct-qr-actors" id="ctQrActors">' +
      actors.map(function (actor) {
        return '<button type="button" data-qr-actor="' + esc(actor.actorId) + '">' + esc(actor.actorId) + '</button>';
      }).join('') +
      '</div>' +
      '<div id="ctQrMount"></div>' +
      '<div class="ct-qr-pop__caption" id="ctQrCaption"></div>' +
      '</div></div>';
    pop._qrAnchor = anchor;
    document.body.appendChild(pop);
    paintTaskQr(task, current);
    placeTaskQr(pop, anchor, true);
    pop.addEventListener('click', function (e) {
      var actorBtn = e.target.closest('[data-qr-actor]');
      if (actorBtn) {
        e.stopPropagation();
        paintTaskQr(task, actorBtn.getAttribute('data-qr-actor'));
        placeTaskQr(pop, anchor);
        return;
      }
      if (e.target.closest('#ctQrMount')) downloadTaskQr(task);
    });
  }

  function handleTaskAct(act, task, btn) {
    if (!task) return;
    if (act === 'view') {
      go('basic_settings_contract_task_detail.html', 'id=' + encodeURIComponent(task.id));
      return;
    }
    if (act === 'read') {
      openTaskContract(task);
      return;
    }
    if (act === 'urge') {
      if (displayStatus(task) !== 'sign_progress') return toast('已逾期的任务不能催签，请先延期', 'error');
      toast('已向对方发送催签通知（演示 urge）', 'success');
      return;
    }
    if (act === 'postpone') {
      task.deadline = addDaysText(nowText(), 7);
      saveStore(state);
      toast('已延期 7 天，任务回到签署中', 'success');
      if (document.getElementById('ctTaskBody')) {
        updateTaskTabs();
        renderTaskTable();
      }
      return;
    }
    if (act === 'abolish') {
      if (task.status !== 'sign_completed') return toast('只有已完成的任务可以发起作废', 'error');
      if (!global.confirm('作废需原签署方再签一份解除协议。签完后原任务才变为已作废。确定发起？')) return;
      var createdAt = nowText();
      var abolish = {
        id: nextTaskId(),
        name: '解除协议 · ' + task.name,
        scene: task.scene,
        kind: 'abolish',
        templateId: '',
        docs: [{ id: 'DOC-ABOLISH', name: '解除协议', bodyId: '', noSuffix: configuredSuffixByName('解除协议', 'DOC-ABOLISH') }],
        suffixFrozen: true,
        partyId: task.partyId,
        storeCode: task.storeCode || '',
        demandCode: task.demandCode || '',
        actorParties: task.actorParties || null,
        status: 'sign_progress',
        platformSign: 'pending',
        signedDocIds: [],
        initiator: '当前用户',
        createdAt: createdAt,
        deadline: addDaysText(createdAt, 7),
        finishedAt: '',
        fadadaTaskId: 'ST-ABO' + Date.now().toString().slice(-6),
        signUrl: '',
        originalTaskId: task.id
      };
      syncTaskSignUrls(abolish);
      stampTaskContractNos(abolish);
      task.status = 'voiding';
      task.abolishTaskId = abolish.id;
      state.tasks.unshift(abolish);
      saveStore(state);
      toast('已发起作废。解除协议进入签署中，原任务变为作废中', 'success');
      if (document.getElementById('ctTaskBody')) {
        updateTaskTabs();
        renderTaskTable();
      }
      return;
    }
    if (act === 'copy') {
      openActorLinkPop(btn, task);
      return;
    }
    if (act === 'qr') {
      openTaskQr(btn, task);
      return;
    }
    if (act === 'download') {
      if (task.status !== 'sign_completed') return toast('签署完成后才可下载', 'error');
      toast('已获取签署文档下载地址（演示 get-download-url）', 'success');
      return;
    }
    if (act === 'cancel') {
      if (!global.confirm('撤销后任务将终止，确定撤销该签署任务？')) return;
      task.status = 'cancelled';
      task.finishedAt = nowText();
      saveStore(state);
      toast('签署任务已撤销', 'success');
      if (document.getElementById('ctTaskBody')) {
        updateTaskTabs();
        renderTaskTable();
      }
      return;
    }
    if (act === 'retry') {
      go('basic_settings_contract_task_form.html', 'retry=' + encodeURIComponent(task.id));
    }
  }

  function initTaskList() {
    var sceneSel = document.getElementById('qTaskScene');
    if (sceneSel && !sceneSel.getAttribute('data-filled')) {
      sceneSel.innerHTML = '<option value="">全部</option>' + SCENES.map(function (s) {
        return '<option value="' + s.id + '">' + esc(s.name) + '</option>';
      }).join('');
      sceneSel.setAttribute('data-filled', '1');
    }
    updateTaskTabs();
    renderTaskTable();
    document.querySelectorAll('.ct-tabs__item[data-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.ct-tabs__item[data-status]').forEach(function (x) { x.classList.remove('is-active'); });
        btn.classList.add('is-active');
        renderTaskTable();
      });
    });
    bindQueryReset(document.getElementById('ctTaskFilter'), renderTaskTable, function () {
      document.getElementById('qTaskKw').value = '';
      var scene = document.getElementById('qTaskScene');
      if (scene) scene.value = '';
      renderTaskTable();
    });
    var addBtn = document.getElementById('ctTaskAddBtn');
    if (addBtn) addBtn.addEventListener('click', function () { go('basic_settings_contract_task_form.html'); });
    document.getElementById('ctTaskBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      handleTaskAct(btn.getAttribute('data-act'), findTask(btn.closest('tr').getAttribute('data-id')), btn);
    });
    ensureOverlayBound();
  }

  function ensureOverlayBound() {
    if (document.body.getAttribute('data-ct-qr-bound')) return;
    document.body.setAttribute('data-ct-qr-bound', '1');
    document.addEventListener('click', function (e) {
      var qr = document.getElementById('ctQrPop');
      var linkPop = document.getElementById('ctActorLinkPop');
      if (qr && !qr.contains(e.target) && !(e.target.closest && e.target.closest('[data-act="qr"]'))) closeTaskQr();
      if (linkPop && !linkPop.contains(e.target) && !(e.target.closest && e.target.closest('[data-act="copy"]'))) closeActorLinkPop();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeTaskQr();
        closeActorLinkPop();
      }
    });
    document.addEventListener('scroll', function () {
      var qr = document.getElementById('ctQrPop');
      var linkPop = document.getElementById('ctActorLinkPop');
      if (qr && qr._qrAnchor) placeTaskQr(qr, qr._qrAnchor);
      if (linkPop && linkPop._qrAnchor) placeTaskQr(linkPop, linkPop._qrAnchor);
    }, true);
    global.addEventListener('resize', function () {
      closeTaskQr();
      closeActorLinkPop();
    });
  }

  function taskDocIds(task) {
    return taskDocs(task).map(function (doc) { return doc.id; });
  }

  function taskTemplates(task) {
    var kind = '';
    var tpl = task && findTpl(task.templateId);
    if (tpl) kind = tpl.kind || '';
    if (task && task.kind) kind = task.kind;
    return taskDocs(task).map(function (doc) {
      return { id: doc.id, name: doc.name, bodyId: doc.bodyId || '', kind: kind };
    });
  }

  function isSettleConfirmTpl(tpl) {
    return !!(tpl && tpl.kind === 'supplement');
  }

  /* 未设任何自动触发、且不是结算变更确认后下发的协议，才在发起页标成手动发起。 */
  function isManualOnlyTpl(tpl) {
    return !!(tpl && tpl.autoStart === false && !tpl.autoStartOnboard && !tpl.autoStartConfirm && !isSettleConfirmTpl(tpl));
  }

  /* 入驻审核通过，或进件成功，按模板上的发起规则各取一份。 */
  function templatesForSign(sceneId, partnerType, extra) {
    extra = extra || {};
    var trigger = extra.trigger || 'audit';
    return state.templates.filter(function (t) {
      if (t.scene !== sceneId || t.status !== 'on') return false;
      if (isSettleConfirmTpl(t)) return false;
      if (sceneId === 'demand') return trigger === 'confirm' && !!t.autoStartConfirm;
      if (trigger === 'confirm') return false;
      if (trigger === 'onboard') {
        if (!t.autoStartOnboard) return false;
      } else if (t.autoStart === false) return false;
      if (sceneId !== 'store') return true;
      var partnerTypes = partnerTypesOf(t);
      if (partnerTypes.indexOf(SCOPE_ALL) < 0 && partnerTypes.indexOf(partnerType || '加盟店') < 0) return false;
      if (!scopeHit(nameList(t.bizLines), extra.bizLine)) return false;
      if (!scopeHit(nameList(t.brandNames), extra.brandName)) return false;
      return true;
    });
  }

  /* 手动发起页：该场景已从法大大同步并启用的协议都列出，含未设自动触发的。 */
  function templatesForManual(sceneId, partnerType) {
    return state.templates.filter(function (t) {
      if (t.scene !== sceneId || t.status !== 'on') return false;
      if (sceneId !== 'store') return true;
      var partnerTypes = partnerTypesOf(t);
      return partnerTypes.indexOf(SCOPE_ALL) >= 0 || partnerTypes.indexOf(partnerType || '加盟店') >= 0;
    });
  }

  function createBlockReason(tpl) {
    var remote = tpl && remoteOfId(tpl.remoteId);
    var docs = docsOfTpl(tpl);
    var actors = (tpl && tpl.actors && tpl.actors.length) ? tpl.actors : (remote && remote.actors) || [];
    if (!remote || !docs.length) return '该签署模板没有文档，任务未创建';
    var suffixError = validateManualSuffixes(tpl.scene, docs, tpl.id);
    if (suffixError.error) return suffixError.error;
    if (!actors.length || actors.some(function (actor) { return !actor.actorId; })) {
      return '参与方标识与法大大模板不一致，任务未创建';
    }
    var needsAuto = actors.some(function (actor) { return actor.signMode === 'auto'; });
    if (needsAuto && (!state.config.businessId || !state.config.sealId)) {
      return '平台自动签未配置场景码或印章，任务未创建';
    }
    return '';
  }

  function findSettleSupplementTpl() {
    return state.templates.filter(function (t) {
      return t && t.status === 'on' && (t.id === 'TPL007' || t.remoteId === 'STPL-SUP-003' || t.kind === 'supplement');
    })[0] || null;
  }

  /**
   * 供应商结算信息变更后下发补充协议。同一供应商只展示一条未关闭记录。
   * 任务已提交后不能改控件，再次发放会撤销旧法大大任务并新建。
   */
  function issueSupplierSettleSupplement(opts) {
    opts = opts || {};
    var partyName = String(opts.name || '').trim();
    if (!partyName) return null;
    ensureSettleSupplementTemplate(state);
    var tpl = findSettleSupplementTpl();
    if (!tpl) {
      toast('未配置结算信息变更补充协议模板', 'error');
      return null;
    }
    var block = createBlockReason(tpl);
    if (block) {
      toast(block, 'error');
      return null;
    }
    var bizRef = opts.bizRef || ('supplier-settle-sup:' + (opts.supplierId || partyName));
    var existing = state.tasks.filter(function (t) {
      return t && t.bizRef === bizRef && !taskIsClosed(t.status);
    })[0];
    if (existing) {
      var oldFadadaId = existing.fadadaTaskId;
      existing.status = 'sign_progress';
      existing.finishedAt = '';
      existing.signedDocIds = [];
      existing.templateSignedAt = {};
      existing.platformSign = 'pending';
      existing.settleSnapshot = opts.settleSnapshot || existing.settleSnapshot || null;
      existing.updatedAt = nowText();
      existing.deadline = addDaysText(nowText(), 7);
      existing.replacedFadadaTaskId = oldFadadaId;
      existing.fadadaTaskId = 'ST-SUP' + Date.now().toString().slice(-6);
      existing.signUrl = '';
      syncTaskSignUrls(existing);
      existing.reissueNote = '已撤销法大大任务 ' + (oldFadadaId || '（无任务号）') + '，按新结算快照重新创建';
      saveStore(state);
      return existing;
    }
    var party = upsertParty({
      type: 'supplier',
      name: partyName,
      identNo: opts.identNo || '',
      contact: opts.contact || '',
      address: opts.address || '',
      authStatus: 'done'
    });
    var createdAt = nowText();
    var task = {
      id: nextTaskId(),
      name: party.name + ' · ' + tpl.name,
      scene: 'supplier',
      kind: 'settle_supplement',
      templateId: tpl.id,
      agreementNames: docsOfTpl(tpl).map(function (doc) { return doc.name; }).join('、') || tpl.name,
      docs: issuedDocs(tpl),
      suffixFrozen: true,
      partyId: party.id,
      status: 'sign_progress',
      platformSign: 'pending',
      signedDocIds: [],
      initiator: opts.initiator || '供应商档案·结算变更',
      createdAt: createdAt,
      deadline: addDaysText(createdAt, 7),
      finishedAt: '',
      fadadaTaskId: 'ST-SUP' + Date.now().toString().slice(-6),
      signUrl: '',
      bizRef: bizRef,
      settleSnapshot: opts.settleSnapshot || null,
      sms: true,
      pushApp: true
    };
    syncTaskSignUrls(task);
    stampTaskContractNos(task);
    state.tasks.unshift(task);
    saveStore(state);
    return task;
  }

  function demandKindOf(tpl) {
    if (!tpl || tpl.scene !== 'demand') return '';
    if (tpl.remoteId === 'STPL-RBT-BUY') return 'purchase';
    var docs = docsOfTpl(tpl);
    if (docs.some(function (doc) { return doc && doc.name === '采购合同'; })) return 'purchase';
    return 'sale';
  }

  function showTaskRow(id, on) {
    var row = document.getElementById(id);
    if (row) row.style.display = on ? '' : 'none';
  }

  function fillTypedParty(selectId, type, selected, emptyLabel) {
    var sel = document.getElementById(selectId);
    if (!sel) return;
    var seen = {};
    var list = state.parties.filter(function (party) {
      if (!party || party.type !== type || seen[party.name]) return false;
      seen[party.name] = true;
      return true;
    });
    fillSelect(sel, [{ value: '', label: emptyLabel }].concat(list.map(function (party) {
      var mark = party.authStatus === 'done' ? '已授权' : ((AUTH_STATUS[party.authStatus] || AUTH_STATUS.none).label);
      return { value: party.id, label: party.name + '（' + mark + '）' };
    })), selected || '');
  }

  function partyIdByName(type, name) {
    var found = state.parties.filter(function (party) {
      return party && party.type === type && party.name === name;
    })[0];
    return found ? found.id : '';
  }

  function readTaskTemplateId() {
    var picked = document.querySelector('#ctTaskTpl input:checked');
    return picked ? picked.value : '';
  }

  function fillPartyOptions(sceneId, selected) {
    var sel = document.getElementById('ctTaskParty');
    var list = state.parties.filter(function (p) { return p.type === sceneId; });
    fillSelect(sel, [{ value: '', label: '请选择' + sceneOf(sceneId).partyType }].concat(list.map(function (p) {
      var mark = p.authStatus === 'done' ? '已授权' : ((AUTH_STATUS[p.authStatus] || AUTH_STATUS.none).label);
      return { value: p.id, label: p.name + '（' + mark + '）' };
    })), selected || '');
  }

  function paintTaskDocs(tpl) {
    var box = document.getElementById('ctTaskDocs');
    if (!box) return;
    var docs = docsOfTpl(tpl);
    box.textContent = docs.length
      ? ('纳入本任务的文档：' + docs.map(function (doc) { return doc.name; }).join('、'))
      : '该模板没有文档，不能发起';
  }

  function launchTagHtml(item) {
    var tags = [];
    if (item && item.autoStartConfirm) tags.push('<span class="ct-tag ct-tag--ok">确认签约后</span>');
    if (item && item.autoStart !== false && !item.autoStartConfirm) tags.push('<span class="ct-tag ct-tag--ok">入驻审核后</span>');
    if (item && item.autoStartOnboard) tags.push('<span class="ct-tag ct-tag--ok">进件成功后</span>');
    if (!tags.length) tags.push('<span class="ct-tag ct-tag--muted">手动发起</span>');
    return tags.join('');
  }

  function fillTplOptions(sceneId, selectedId) {
    var box = document.getElementById('ctTaskTpl');
    if (!box) return;
    var partnerType = sceneId === 'store' ? ((document.getElementById('ctTaskPartner') || {}).value || '加盟店') : '';
    var list = templatesForManual(sceneId, partnerType);
    var fallback = list.filter(function (item) { return !isManualOnlyTpl(item) && !isSettleConfirmTpl(item); })[0];
    var selected = selectedId || (fallback ? fallback.id : (list[0] && list[0].id));
    if (!list.length) {
      box.innerHTML = '<span class="ct-field-tip">该场景暂无已启用的法大大签署模板</span>';
      paintTaskDocs(null);
      return;
    }
    box.innerHTML = list.map(function (item) {
      var checked = item.id === selected ? ' checked' : '';
      /* 手动发起不看确认签约有没有点过，需求模板不带「确认签约后」标记。 */
      var tag = sceneId === 'demand'
        ? ''
        : (isSettleConfirmTpl(item)
          ? '<span class="ct-tag ct-tag--info">变更确认后触发</span>'
          : launchTagHtml(item));
      return '<label class="pts-rule-check-label"><input type="radio" name="ctTaskTplPick" value="' + esc(item.id) + '"' + checked + '> ' + esc(item.name) + tag + '</label>';
    }).join('');
    paintTaskDocs(findTpl(selected));
  }

  function updatePartyHint() {
    var box = document.getElementById('ctPartyHint');
    if (!box) return;
    var party = findParty(document.getElementById('ctTaskParty').value);
    if (!party) {
      box.innerHTML = '';
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    if (party.authStatus === 'done') {
      box.className = 'mdm-biz-tip';
      box.innerHTML = '当前主体 <strong>已授权</strong>，法大大 ID：' + esc(party.fadadaId) + '。授权用于识别企业，不是发起前置。';
    } else {
      box.className = 'mdm-biz-tip';
      box.innerHTML = '当前主体尚未企业授权，仍可发起。对方打开签署链接时在法大大完成实名。';
    }
  }

  function currentTaskParty() {
    return findParty(document.getElementById('ctTaskParty').value);
  }

  function findDemandRecord(code) {
    var typed = String(code || '').trim();
    if (!typed) return null;
    var lower = typed.toLowerCase();
    function match(list) {
      var found = null;
      (list || []).some(function (item) {
        if (item && String(item.code || '').toLowerCase() === lower) {
          found = item;
          return true;
        }
        return false;
      });
      return found;
    }
    try {
      var raw = sessionStorage.getItem('rbt_h5_fund_demand_v2');
      if (raw) return match(JSON.parse(raw));
    } catch (e) {}
    var api = window.RbtDemandData;
    if (api && typeof api.list === 'function') return match(api.list());
    return null;
  }

  function demandContractSigned(demand, kind) {
    if (!demand || demand.status === '已作废') return false;
    var api = window.RbtDemandData;
    var signedOnDemand = false;
    if (api && typeof api.signContracts === 'function') {
      api.signContracts(demand).some(function (contract) {
        if (contract && contract.key === kind && contract.signStatus === '已签署') signedOnDemand = true;
      });
    }
    var ref = 'rbt-demand:' + demand.code + ':' + kind;
    var signedTask = state.tasks.some(function (task) {
      return task && task.bizRef === ref && displayStatus(task) === 'sign_completed';
    });
    return signedOnDemand || signedTask;
  }

  function demandContractProgress(demand, kind) {
    if (!demand || demandContractSigned(demand, kind)) return null;
    var ref = 'rbt-demand:' + demand.code + ':' + kind;
    return state.tasks.filter(function (task) {
      if (!task || task.bizRef !== ref) return false;
      var shown = displayStatus(task);
      return shown === 'sign_progress' || shown === 'overdue' || shown === 'voiding';
    })[0] || null;
  }

  function lockDemandParty(selectId, type, name, emptyLabel) {
    var sel = document.getElementById(selectId);
    fillTypedParty(selectId, type, '', emptyLabel);
    if (!sel) return null;
    sel.disabled = true;
    if (!name) return null;
    var existing = state.parties.filter(function (party) {
      return party.type === type && party.name === name;
    })[0];
    if (existing) {
      fillTypedParty(selectId, type, existing.id, emptyLabel);
      sel.value = existing.id;
      sel.disabled = true;
      return existing;
    }
    var opt = document.createElement('option');
    opt.value = 'demand-name';
    opt.textContent = name;
    sel.appendChild(opt);
    sel.value = opt.value;
    return { id: '', name: name, type: type, pending: true };
  }

  function paintDemandTip(text, tone) {
    var tip = document.getElementById('ctTaskDemandTip');
    if (!tip) return;
    tip.textContent = text || '';
    tip.style.color = tone === 'bad' ? '#cf1322' : (tone === 'ok' ? '#389e0d' : '#999');
  }

  function syncTaskName() {
    var tpl = findTpl(readTaskTemplateId());
    var names = docsOfTpl(tpl).map(function (doc) { return doc.name; });
    var input = document.getElementById('ctTaskName');
    if (!input || !names.length) return;
    if (tpl && tpl.scene === 'demand') {
      var code = String((document.getElementById('ctTaskDemandCode') || {}).value || '').trim();
      input.value = (code || '需求') + ' · ' + names.join('、');
      return;
    }
    var party = currentTaskParty();
    if (!party) return;
    input.value = party.name + ' · ' + names.join('、');
  }

  function initTaskForm() {
    var retryId = qs('retry');
    var retry = retryId ? findTask(retryId) : null;
    fillSelect(document.getElementById('ctTaskScene'), SCENES.map(function (s) {
      return { value: s.id, label: s.name };
    }), retry ? retry.scene : 'store');
    var partnerSel = document.getElementById('ctTaskPartner');
    if (partnerSel) partnerSel.value = retry && retry.storePartnerType ? retry.storePartnerType : '加盟店';
    var prefill = retry && retry.scene === 'demand' ? {
      code: retry.demandCode || '',
      store: partyIdByName('store', (retry.actorParties || {})['门店'] || ''),
      trader: partyIdByName('trader', (retry.actorParties || {})['贸易商'] || '')
    } : { code: '', store: '', trader: '' };
    var demandCode = document.getElementById('ctTaskDemandCode');
    if (demandCode) demandCode.value = prefill.code;
    function syncDemandRows(sceneId) {
      var demand = sceneId === 'demand';
      var purchase = demand && demandKindOf(findTpl(readTaskTemplateId())) === 'purchase';
      showTaskRow('ctTaskPartnerRow', sceneId === 'store');
      showTaskRow('ctTaskPartyRow', !demand);
      showTaskRow('ctTaskDemandRow', demand);
      showTaskRow('ctTaskStoreRow', demand && !purchase);
      showTaskRow('ctTaskTraderRow', demand);
      showTaskRow('ctTaskSupplyRow', purchase);
      var tip = document.getElementById('ctTaskTplTip');
      if (tip) {
        tip.textContent = demand
          ? '销售合同由门店与贸易商签。采购合同由贸易商手动签，冷丰供应链自动签。输入需求单号后带出门店和贸易商；该份合同没有生效中的已签订合同时可以发起。'
          : '一次只选一份模板。自动触发默认选中。补充协议标为变更确认后触发，也可以在这里改选后补发。';
      }
    }
    function refreshByScene(selectedIds) {
      var sceneId = document.getElementById('ctTaskScene').value;
      fillTplOptions(sceneId, selectedIds);
      syncDemandRows(sceneId);
      if (sceneId === 'demand') {
        fillTypedParty('ctTaskStore', 'store', prefill.store, '请选择门店');
        fillTypedParty('ctTaskTrader', 'trader', prefill.trader, '请选择贸易商');
      } else {
        fillPartyOptions(sceneId, retry && retry.scene === sceneId ? retry.partyId : '');
      }
      updatePartyHint();
      syncTaskName();
      if (sceneId === 'demand') applyDemandLookup();
    }
    function applyDemandLookup() {
      if (document.getElementById('ctTaskScene').value !== 'demand') return null;
      var code = String((demandCode || {}).value || '').trim();
      var purchase = demandKindOf(findTpl(readTaskTemplateId())) === 'purchase';
      var label = purchase ? '采购合同' : '销售合同';
      if (!code) {
        lockDemandParty('ctTaskStore', 'store', '', '输入需求单号后带出');
        lockDemandParty('ctTaskTrader', 'trader', '', '输入需求单号后带出');
        prefill.store = '';
        prefill.trader = '';
        paintDemandTip('');
        return null;
      }
      var demand = findDemandRecord(code);
      if (!demand) {
        lockDemandParty('ctTaskStore', 'store', '', '输入需求单号后带出');
        lockDemandParty('ctTaskTrader', 'trader', '', '输入需求单号后带出');
        prefill.store = '';
        prefill.trader = '';
        paintDemandTip('需求单不存在', 'bad');
        return { missing: true };
      }
      var parties = {
        storeName: String(demand.storeName || '').trim(),
        traderName: String(demand.traderName || '').trim()
      };
      var storeParty = lockDemandParty('ctTaskStore', 'store', parties.storeName, '输入需求单号后带出');
      var trader = lockDemandParty('ctTaskTrader', 'trader', parties.traderName, '输入需求单号后带出');
      prefill.store = storeParty ? storeParty.id : '';
      prefill.trader = trader ? trader.id : '';
      var who = '门店：' + (parties.storeName || '—') + '；贸易商：' + (parties.traderName || '—');
      if (demandContractSigned(demand, purchase ? 'purchase' : 'sale')) {
        paintDemandTip('该需求的' + label + '已签订，生效中，不能再发起。' + who, 'bad');
        return { demand: demand, blocked: 'signed', storeParty: storeParty, trader: trader };
      }
      if (demandContractProgress(demand, purchase ? 'purchase' : 'sale')) {
        paintDemandTip('该需求的' + label + '正在签署，不能再发起。' + who, 'bad');
        return { demand: demand, blocked: 'progress', storeParty: storeParty, trader: trader };
      }
      if (!parties.traderName || (!purchase && !parties.storeName)) {
        paintDemandTip('需求单存在，尚未签订生效中的' + label + '。' + who, 'bad');
        return { demand: demand, blocked: 'party', storeParty: storeParty, trader: trader };
      }
      paintDemandTip('需求单存在，尚未签订生效中的' + label + '，可以发起。' + who, 'ok');
      return { demand: demand, storeParty: storeParty, trader: trader };
    }
    refreshByScene(retry ? retry.templateId : '');
    if (retry) {
      document.getElementById('ctTaskName').value = retry.name.replace(/（重新发起）$/, '') + '（重新发起）';
    }
    document.getElementById('ctTaskScene').addEventListener('change', function () {
      retry = null;
      prefill = { code: '', store: '', trader: '' };
      if (demandCode) demandCode.value = '';
      document.getElementById('ctTaskName').value = '';
      refreshByScene('');
    });
    if (partnerSel) {
      partnerSel.addEventListener('change', function () {
        fillTplOptions(document.getElementById('ctTaskScene').value, '');
        syncTaskName();
      });
    }
    document.getElementById('ctTaskTpl').addEventListener('change', function () {
      paintTaskDocs(findTpl(readTaskTemplateId()));
      syncDemandRows(document.getElementById('ctTaskScene').value);
      if (document.getElementById('ctTaskScene').value === 'demand') applyDemandLookup();
      syncTaskName();
    });
    if (demandCode) {
      var demandTimer = 0;
      function queueDemandLookup() {
        prefill.code = demandCode.value;
        window.clearTimeout(demandTimer);
        demandTimer = window.setTimeout(function () {
          applyDemandLookup();
          syncTaskName();
        }, 200);
      }
      demandCode.addEventListener('input', queueDemandLookup);
      demandCode.addEventListener('change', function () {
        window.clearTimeout(demandTimer);
        prefill.code = demandCode.value;
        applyDemandLookup();
        syncTaskName();
      });
    }
    ['ctTaskStore', 'ctTaskTrader'].forEach(function (id) {
      var sel = document.getElementById(id);
      if (!sel) return;
      sel.addEventListener('change', function () {
        if (id === 'ctTaskStore') prefill.store = sel.value;
        if (id === 'ctTaskTrader') prefill.trader = sel.value;
        syncTaskName();
      });
    });
    document.getElementById('ctTaskParty').addEventListener('change', function () {
      var party = findParty(this.value);
      if (party && party.partnerDivision && partnerSel && document.getElementById('ctTaskScene').value === 'store') {
        partnerSel.value = party.partnerDivision;
        fillTplOptions('store', '');
      }
      updatePartyHint();
      syncTaskName();
    });
    document.getElementById('ctTaskCancel').addEventListener('click', function () {
      go('basic_settings_contract_task.html');
    });
    document.getElementById('ctTaskSave').addEventListener('click', function () {
      var scene = document.getElementById('ctTaskScene').value;
      var templateId = readTaskTemplateId();
      var tpl = findTpl(templateId);
      if (!tpl) return toast('请选择一份签署模板', 'error');
      var block = createBlockReason(tpl);
      if (block) return toast(block, 'error');
      var docs = docsOfTpl(tpl);
      var agreementLabel = docs.map(function (doc) { return doc.name; }).join('、');
      var demand = scene === 'demand';
      var purchase = demand && demandKindOf(tpl) === 'purchase';
      var party = null;
      var actorParties = null;
      var partyNames = '';
      var demandNo = '';
      var bizRef = '';
      if (demand) {
        demandNo = String((document.getElementById('ctTaskDemandCode') || {}).value || '').trim();
        if (!demandNo) return toast('请填写需求单号', 'error');
        var looked = applyDemandLookup();
        if (!looked || looked.missing || !looked.demand) return toast('需求单不存在', 'error');
        if (looked.blocked === 'signed') return toast('该需求的' + agreementLabel + '已签订，生效中，不能再发起', 'error');
        if (looked.blocked === 'progress') return toast('该需求的' + agreementLabel + '正在签署，不能再发起', 'error');
        var trader = looked.trader && looked.trader.pending
          ? upsertParty({ type: 'trader', name: looked.trader.name, authStatus: 'done' })
          : looked.trader;
        if (!trader) return toast('该需求单还没有贸易商', 'error');
        var storeParty = purchase ? null : looked.storeParty;
        if (storeParty && storeParty.pending) {
          storeParty = upsertParty({ type: 'store', name: storeParty.name, authStatus: 'done' });
        }
        if (!purchase && !storeParty) return toast('该需求单没有门店', 'error');
        var key = purchase ? 'purchase' : 'sale';
        bizRef = 'rbt-demand:' + looked.demand.code + ':' + key;
        demandNo = looked.demand.code;
        actorParties = purchase
          ? { '贸易商': trader.name, '冷丰供应链': '冷丰供应链' }
          : { '门店': storeParty.name, '贸易商': trader.name };
        if (purchase && looked.storeParty && looked.storeParty.name) actorParties['门店'] = looked.storeParty.name;
        partyNames = purchase ? (trader.name + '、冷丰供应链') : (storeParty.name + '、' + trader.name);
        party = purchase ? trader : storeParty;
      } else {
        var partyId = document.getElementById('ctTaskParty').value;
        if (!partyId) return toast('请选择签署相对方', 'error');
        party = findParty(partyId);
        if (!party) return toast('请选择签署相对方', 'error');
      }
      var name = String(document.getElementById('ctTaskName').value || '').trim();
      if (!name && demand) name = demandNo + ' · ' + agreementLabel;
      if (!name && party) name = party.name + ' · ' + agreementLabel;
      if (!name) return toast('请填写合同名称', 'error');
      document.getElementById('ctTaskName').value = name;
      var sms = document.getElementById('ctTaskSms').checked;
      var deadlineInput = normalizeDeadline(document.getElementById('ctTaskDeadline').value);
      var createdAt = nowText();
      var createdTask = {
        id: nextTaskId(),
        name: name,
        scene: scene,
        templateId: tpl.id,
        agreementNames: agreementLabel,
        docs: issuedDocs(tpl),
        suffixFrozen: true,
        storePartnerType: scene === 'store' && partnerSel ? partnerSel.value : '',
        partyId: party.id,
        partyNames: partyNames,
        actorParties: actorParties,
        demandCode: demandNo,
        storeCode: demand
          ? partyStoreCode(looked && looked.storeParty)
          : (scene === 'store' ? partyStoreCode(party) : ''),
        status: 'sign_progress',
        platformSign: 'pending',
        signedDocIds: [],
        initiator: demand ? '手动发起' : '当前用户',
        createdAt: createdAt,
        deadline: deadlineInput || addDaysText(createdAt, 7),
        finishedAt: '',
        fadadaTaskId: 'ST-' + Date.now().toString().slice(-6),
        signUrl: '',
        bizRef: bizRef,
        sms: sms,
        notifyType: sms ? ['start'] : []
      };
      if (tpl.kind === 'supplement') {
        createdTask.kind = 'settle_supplement';
        createdTask.pushApp = true;
      }
      syncTaskSignUrls(createdTask);
      stampTaskContractNos(createdTask);
      state.tasks.unshift(createdTask);
      saveStore(state);
      toast('已发起 1 条签署任务，包含 ' + docs.length + ' 份文档', 'success');
      go('basic_settings_contract_task.html');
    });
  }

  function initTaskDetail() {
    var task = findTask(qs('id'));
    if (!task) {
      toast('签署任务不存在', 'error');
      go('basic_settings_contract_task.html');
      return;
    }
    var party = findParty(task.partyId);
    var tpl = findTpl(task.templateId);
    var docs = taskDocs(task);
    var set = function (id, html) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = html;
    };
    set('ctDetailTitle', esc(task.name));
    set('ctDetailStatus', tagHtml(TASK_STATUS, displayStatus(task)));
    set('ctKvId', esc(task.id));
    set('ctKvFdd', esc(task.fadadaTaskId || '尚未同步'));
    set('ctKvScene', esc(sceneOf(task.scene).name));
    set('ctKvTpl', esc((tpl ? tpl.name : '—') + (docs.length ? '（' + docs.map(function (doc) { return doc.name; }).join('、') + '）' : '')));
    set('ctKvParty', esc(task.partyNames || (party ? party.name : '—')));
    set('ctKvInitiator', esc(task.initiator));
    set('ctKvCreated', esc(task.createdAt));
    set('ctKvDeadline', esc(deadlineText(task)));
    set('ctKvFinished', esc(task.finishedAt || '—'));
    var actors = (tpl && tpl.actors) ? tpl.actors : defaultActors(task.scene);
    var shown = displayStatus(task);
    var actorHtml = actors.map(function (actor) {
      var isPlatform = actor.signMode === 'auto' || actor.actorId === '甲方';
      var st;
      if (isPlatform) {
        if (task.platformSign === 'failed') st = '<span class="ct-tag ct-tag--danger">自动签失败</span>';
        else if (task.platformSign === 'signed' || task.status === 'sign_completed') st = '<span class="ct-tag ct-tag--ok">已自动签署</span>';
        else st = '<span class="ct-tag ct-tag--warn">待自动签</span>';
      } else if (shown === 'sign_completed') st = tagHtml(TASK_STATUS, 'sign_completed');
      else if (shown === 'cancelled' || shown === 'terminated' || shown === 'voided' || shown === 'voiding' || shown === 'overdue') st = tagHtml(TASK_STATUS, shown);
      else st = '<span class="ct-tag ct-tag--info">待签署</span>';
      var named = task.actorParties && task.actorParties[actor.actorId];
      var who = named || (isPlatformPartyA(actor) ? platformCorpName(actor) : (isPlatform ? state.config.corpName : (party ? party.name : actor.role)));
      var mode = actor.signMode === 'auto' ? '自动签' : '手动签';
      var canCopy = shown === 'sign_progress' || shown === 'sign_completed';
      var linkCell = canCopy
        ? '<button type="button" class="ct-link" data-copy-actor="' + esc(actor.actorId) + '">复制</button>'
        : '—';
      return '<tr><td>' + esc((actor.actorId ? actor.actorId + ' · ' : '') + actor.role) + '</td><td>' + esc(who) + '</td><td>' + (actor.actorType === 'person' ? '个人' : '企业') + '</td><td>' + mode + '</td><td>' + st + '</td><td>' + linkCell + '</td></tr>';
    }).join('');
    set('ctActorDetailBody', actorHtml);
    var actorBody = document.getElementById('ctActorDetailBody');
    if (actorBody) {
      actorBody.addEventListener('click', function (e) {
        var copyBtn = e.target.closest('[data-copy-actor]');
        if (!copyBtn) return;
        copyActorLink(task, copyBtn.getAttribute('data-copy-actor'));
      });
    }
    var fileHtml = (docs.length ? docs : [{ id: '', name: '合同' }]).map(function (doc) {
      var signed = doc.id && isTemplateSigned(task, doc.id);
      var canDl = task.status === 'sign_completed';
      return '<div class="ct-file-row"><div>' + esc(doc.name) + '.pdf<div class="ct-field-tip">' + (signed ? '已签' : '待签') + '</div></div>' +
        '<span class="ct-ops"><button type="button" class="ct-link" data-act="read">查看合同</button>' +
        (canDl ? '<button type="button" class="ct-link" data-act="download">下载</button>' : '<span class="ct-tag ct-tag--muted">签署完成后可下载</span>') +
        '</span></div>';
    }).join('');
    if (task.status === 'sign_completed') {
      var evidence = task.evidenceStatus === 'pending'
        ? '<span class="ct-tag ct-tag--warn">生成中</span>'
        : (task.evidenceStatus === 'ready'
          ? '<button type="button" class="ct-link" data-act="download">下载</button>'
          : '<button type="button" class="ct-link" data-act="evidence">申请证据报告</button>');
      fileHtml += '<div class="ct-file-row"><div>证据报告<div class="ct-field-tip">申请后等待生成，不随签署完成立即出具</div></div><span class="ct-ops">' + evidence + '</span></div>';
    }
    set('ctFileList', fileHtml);
    var logs = [
      { t: task.createdAt, d: '创建签署任务' + (task.fadadaTaskId ? '，法大大任务号 ' + task.fadadaTaskId : '') + '（回调 sign-task-start）' }
    ];
    var autoSignWho = ((tpl && tpl.actors) || []).filter(function (actor) {
      return actor.signMode === 'auto';
    }).map(function (actor) {
      var namedWho = task.actorParties && task.actorParties[actor.actorId];
      if (namedWho) return namedWho;
      if (isPlatformPartyA(actor)) return platformCorpName(actor);
      if (actor.actorId === '甲方' || actor.role === '平台方') return '平台方';
      return actor.role || '平台方';
    }).join('、');
    if (autoSignWho && task.platformSign === 'failed') logs.push({ t: task.createdAt, d: autoSignWho + '自动签失败（回调 sign-task-sign-failed）' });
    else if (autoSignWho && (task.platformSign === 'signed' || task.status === 'sign_completed')) logs.push({ t: task.createdAt, d: autoSignWho + '自动签成功（回调 sign-task-signed）' });
    else if (autoSignWho) logs.push({ t: task.createdAt, d: '等待' + autoSignWho + '自动签回调，创建成功时不视为已签署' });
    if (task.reissueNote) logs.push({ t: task.updatedAt || task.createdAt, d: task.reissueNote });
    if (task.status === 'sign_completed') logs.push({ t: task.finishedAt, d: '全部文档签署完成（回调 sign-task-finished）' });
    if (task.status === 'terminated' || task.status === 'rejected') logs.push({ t: task.finishedAt, d: '对方拒签，任务已终止（回调 sign-task-sign-rejected）' });
    if (task.status === 'cancelled') logs.push({ t: task.finishedAt, d: '发起方撤销任务（回调 sign-task-canceled）' });
    if (task.status === 'voiding') logs.push({ t: task.updatedAt || nowText(), d: '已发起作废，等待原签署方签署解除协议' + (task.abolishTaskId ? '（' + task.abolishTaskId + '）' : '') });
    if (task.status === 'voided') logs.push({ t: task.finishedAt, d: '解除协议签署完成，原任务已作废（回调 sign-task-abolish）' });
    if (shown === 'overdue') logs.push({ t: deadlineText(task), d: '超过截止时间，任务已逾期（回调 sign-task-expire）' });
    set('ctTimeline', logs.map(function (x) {
      return '<li><div class="ct-timeline__t">' + esc(x.t) + '</div>' + esc(x.d) + '</li>';
    }).join(''));

    document.getElementById('ctDetailBack').addEventListener('click', function () {
      go('basic_settings_contract_task.html');
    });
    document.getElementById('ctDetailOps').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'download') {
        if (task.status !== 'sign_completed') return toast('签署完成后才可下载', 'error');
      }
      var beforeStatus = task.status;
      var beforeDeadline = task.deadline;
      handleTaskAct(act, task, btn);
      if (act === 'cancel' && task.status === 'cancelled') go('basic_settings_contract_task.html');
      if (act === 'postpone' && task.deadline !== beforeDeadline) global.location.reload();
      if (act === 'abolish' && task.status !== beforeStatus) global.location.reload();
    });
    var fileList = document.getElementById('ctFileList');
    if (fileList) {
      fileList.addEventListener('click', function (e) {
        var read = e.target.closest('[data-act="read"]');
        if (read) {
          openTaskContract(task);
          return;
        }
        var evidence = e.target.closest('[data-act="evidence"]');
        if (evidence) {
          task.evidenceStatus = 'pending';
          saveStore(state);
          evidence.outerHTML = '<span class="ct-tag ct-tag--warn">生成中</span>';
          toast('已申请证据报告，生成后由回调通知', 'success');
          return;
        }
        var btn = e.target.closest('[data-act="download"]');
        if (!btn) return;
        handleTaskAct('download', task);
      });
    }
    var shownNow = displayStatus(task);
    var urge = document.querySelector('#ctDetailOps [data-act="urge"]');
    var copy = document.querySelector('#ctDetailOps [data-act="copy"]');
    var dl = document.querySelector('#ctDetailOps [data-act="download"]');
    var cancel = document.querySelector('#ctDetailOps [data-act="cancel"]');
    var postpone = document.querySelector('#ctDetailOps [data-act="postpone"]');
    var abolish = document.querySelector('#ctDetailOps [data-act="abolish"]');
    if (urge) urge.style.display = shownNow === 'sign_progress' ? '' : 'none';
    if (copy) copy.style.display = (shownNow === 'sign_progress' || shownNow === 'sign_completed') ? '' : 'none';
    if (dl) dl.style.display = task.status === 'sign_completed' ? '' : 'none';
    if (cancel) cancel.style.display = shownNow === 'sign_progress' ? '' : 'none';
    if (postpone) postpone.style.display = shownNow === 'overdue' ? '' : 'none';
    if (abolish) abolish.style.display = task.status === 'sign_completed' ? '' : 'none';
  }

  function htmlPageUrl(query) {
    return global.location.origin + '/SCM/contract_sign.html?' + query;
  }

  function ensureFadadaTaskId(task) {
    if (!task) return '';
    if (!task.fadadaTaskId) {
      var digits = String(task.id || '').replace(/\D/g, '');
      task.fadadaTaskId = 'ST-' + (digits.slice(-6) || String(Date.now()).slice(-6));
    }
    return task.fadadaTaskId;
  }

  function taskActors(task) {
    if (!task) return [];
    var tpl = findTpl(task.templateId);
    var source = (tpl && tpl.actors && tpl.actors.length) ? tpl.actors : defaultActors(task.scene);
    return source.map(function (actor) { return Object.assign({}, actor); });
  }

  function counterpartyActor(task) {
    var actors = taskActors(task);
    return actors.filter(function (actor) { return actor.signMode !== 'auto'; })[0]
      || actors[actors.length - 1]
      || { actorId: '乙方', role: '签署方', actorType: 'corp', signMode: 'manual' };
  }

  function actorUrlToken(actorId) {
    var text = String(actorId || '');
    var n = 2166136261;
    var i;
    for (i = 0; i < text.length; i++) {
      n ^= text.charCodeAt(i);
      n = Math.imul(n, 16777619);
    }
    return (n >>> 0).toString(36).slice(0, 4);
  }

  /** 法大大 sign-task/actor/get-url：每个参与方一条专属短链，一年有效。不传角色时取手动签署的对方。 */
  function fadadaSignUrl(task, actorId) {
    var taskId = ensureFadadaTaskId(task);
    if (!taskId) return '';
    var actor = actorId || counterpartyActor(task).actorId;
    var base = String(taskId).replace(/[^A-Za-z0-9]/g, '').slice(-8);
    return 'https://test.fddurl.cn/' + base + actorUrlToken(actor);
  }

  function syncTaskSignUrls(task) {
    if (!task || isUserContractRecord(task)) return;
    var map = {};
    taskActors(task).forEach(function (actor) {
      if (!actor.actorId) return;
      map[actor.actorId] = fadadaSignUrl(task, actor.actorId);
    });
    task.actorSignUrls = map;
    var party = counterpartyActor(task);
    task.signUrl = map[party.actorId] || fadadaSignUrl(task, party.actorId);
  }

  /** App 内打开时按当前签署角色当场再取嵌入链接，不复用短链。 */
  function fadadaEmbedUrl(task, actorId) {
    var taskId = ensureFadadaTaskId(task);
    if (!taskId) return '';
    var actor = actorId || counterpartyActor(task).actorId;
    return 'https://uat-sign.fadada.com/connect/sign?signTaskId=' + encodeURIComponent(taskId) + '&actorId=' + encodeURIComponent(actor) + '&ticket=' + Date.now();
  }

  function fadadaPreviewUrl(task) {
    var taskId = ensureFadadaTaskId(task);
    if (!taskId) return '';
    return 'https://uat-sign.fadada.com/preview?signTaskId=' + encodeURIComponent(taskId);
  }

  function htmlSignUrl(task, tplId) {
    var query = 'task=' + encodeURIComponent(task && task.id ? task.id : '');
    if (tplId) query += '&tpl=' + encodeURIComponent(tplId);
    return htmlPageUrl(query);
  }

  function htmlTplUrl(tplId) {
    return htmlPageUrl('tpl=' + encodeURIComponent(tplId || ''));
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      function finish() { resolve(text); }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', 'readonly');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { document.execCommand('copy'); } catch (err) {}
        ta.remove();
        finish();
      }
      if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(text).then(finish, fallback);
      } else fallback();
    });
  }

  function nextPartyId() {
    var n = state.parties.reduce(function (max, p) {
      var m = String(p.id || '').match(/(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    return 'P' + String(n + 1).padStart(3, '0');
  }

  function upsertParty(spec) {
    var name = String(spec.name || '').trim();
    var found = state.parties.filter(function (p) {
      return p.type === spec.type && p.name === name;
    })[0];
    if (found) {
      if (spec.partnerDivision) found.partnerDivision = spec.partnerDivision;
      if (spec.identNo) found.identNo = spec.identNo;
      if (spec.contact) found.contact = spec.contact;
      if (spec.address) found.address = spec.address;
      if (spec.authStatus === 'done' && found.authStatus !== 'done') {
        found.authStatus = 'done';
        found.authAt = nowText();
      }
      return found;
    }
    var party = {
      id: nextPartyId(),
      type: spec.type,
      name: name,
      partnerDivision: spec.partnerDivision || '',
      identNo: spec.identNo || '',
      contact: spec.contact || '',
      address: spec.address || '',
      storeCode: spec.type === 'store' ? (DEMO_STORE_CODES[name] || '') : '',
      archiveCode: spec.type === 'store' ? '' : (DEMO_PARTY_CODES[name] || ''),
      identStatus: 'done',
      authStatus: spec.authStatus || 'done',
      fadadaId: '',
      authAt: nowText()
    };
    state.parties.unshift(party);
    return party;
  }

  /* 入驻审核通过或进件成功：按场景和发起规则带出已启用协议，生成一条法大大签署任务。用户注册不进合同管理。 */
  function generateCoopTask(opts) {
    opts = opts || {};
    var scene = opts.scene;
    var partyName = String(opts.name || '').trim();
    if (!scene || scene === 'user' || scene === 'warehouse' || !partyName) return null;
    var bizRef = opts.bizRef || '';
    if (bizRef) {
      var existing = state.tasks.filter(function (t) {
        return t.bizRef === bizRef && !taskIsClosed(t.status);
      })[0];
      if (existing) {
        if (!existing.agreementNames) {
          existing.agreementNames = taskDocs(existing).map(function (doc) { return doc.name; }).join('、');
        }
        var keptUrl = fadadaSignUrl(existing);
        var taskDirty = false;
        if (scene === 'store' && opts.storeCode && !existing.storeCode) {
          existing.storeCode = String(opts.storeCode).trim();
          if (opts.brandName) existing.brandName = opts.brandName;
          taskDirty = true;
        }
        if (existing.signUrl !== keptUrl || !existing.actorSignUrls) {
          syncTaskSignUrls(existing);
          taskDirty = true;
        }
        if (taskDirty) saveStore(state);
        return existing;
      }
    }
    var partnerType = scene === 'store' ? (opts.partnerType || '加盟店') : '';
    var tpl = templatesForSign(scene, partnerType, {
      trigger: opts.trigger || 'audit',
      bizLine: opts.bizLine || '',
      brandName: opts.brandName || ''
    })[0];
    if (!tpl) return null;
    var block = createBlockReason(tpl);
    if (block) {
      toast(block, 'error');
      return null;
    }
    var party = upsertParty({
      type: scene,
      name: partyName,
      partnerDivision: partnerType,
      identNo: opts.identNo || '',
      contact: opts.contact || opts.phone || '',
      address: opts.address || '',
      authStatus: opts.authStatus || 'none'
    });
    var names = docsOfTpl(tpl).map(function (doc) { return doc.name; });
    var status = opts.status || 'sign_progress';
    var createdAt = nowText();
    var task = {
      id: nextTaskId(),
      name: party.name + ' · ' + names.join('、'),
      scene: scene,
      templateId: tpl.id,
      agreementNames: names.join('、'),
      docs: issuedDocs(tpl),
      suffixFrozen: true,
      storePartnerType: partnerType,
      partyId: party.id,
      status: status,
      platformSign: status === 'sign_completed' ? 'signed' : 'pending',
      signedDocIds: status === 'sign_completed' ? docsOfTpl(tpl).map(function (doc) { return doc.id; }) : [],
      initiator: opts.initiator || '系统',
      createdAt: createdAt,
      deadline: addDaysText(createdAt, 7),
      finishedAt: status === 'sign_completed' ? createdAt : '',
      fadadaTaskId: 'ST-' + Date.now().toString().slice(-6),
      signUrl: '',
      bizRef: bizRef,
      storeCode: scene === 'store' ? String(opts.storeCode || '').trim() : '',
      brandName: opts.brandName || '',
      sms: true,
      notifyType: ['start']
    };
    syncTaskSignUrls(task);
    stampTaskContractNos(task);
    state.tasks.unshift(task);
    saveStore(state);
    return task;
  }

  function signUserByRegister() {
    return null;
  }

  function listStoreTasks(storeName) {
    var name = String(storeName || '').trim();
    return state.tasks.filter(function (t) {
      if (t.scene !== 'store') return false;
      if (taskIsClosed(t.status)) return false;
      if (!name) return true;
      var party = findParty(t.partyId);
      return !!(party && party.name === name);
    });
  }

  function listSupplierTasks(supplierName) {
    var name = String(supplierName || '').trim();
    return state.tasks.filter(function (t) {
      if (t.scene !== 'supplier') return false;
      if (taskIsClosed(t.status)) return false;
      if (!name) return true;
      var party = findParty(t.partyId);
      return !!(party && party.name === name);
    });
  }

  function templatesOfScene(sceneId) {
    return state.templates.filter(function (t) {
      return t.scene === sceneId && t.status === 'on';
    });
  }

  function syncSignedBiz(task) {
    if (!task || task.status !== 'sign_completed' || !task.bizRef) return;
    if (task.bizRef.indexOf('bd-store:') !== 0) return;
    try {
      var raw = sessionStorage.getItem('lf_bd_stores_v1');
      if (!raw) return;
      var list = JSON.parse(raw);
      if (!Array.isArray(list)) return;
      var id = task.bizRef.slice('bd-store:'.length);
      list.forEach(function (item) {
        if (!item || String(item.id) !== String(id)) return;
        item.companyAgreementStatus = '已签署';
        item.companyAgreementSignUrl = task.signUrl;
        item.companyAgreementTaskId = task.id;
      });
      sessionStorage.setItem('lf_bd_stores_v1', JSON.stringify(list));
    } catch (err) {}
  }

  function signedTemplateIdsOf(task) {
    var ids = taskDocIds(task);
    if (!task) return [];
    var signed = Array.isArray(task.signedDocIds) ? task.signedDocIds : [];
    if (task.status === 'sign_completed' && !signed.length) return ids;
    return signed.filter(function (id) { return ids.indexOf(id) >= 0; });
  }

  function isTemplateSigned(task, tplId) {
    return !!(task && tplId && signedTemplateIdsOf(task).indexOf(tplId) >= 0);
  }

  /** 已签 1/2；全部签完才是已签署。 */
  function signProgressLabel(task) {
    if (!task) return '待签署';
    var ids = taskDocIds(task);
    var signed = signedTemplateIdsOf(task);
    if (!ids.length) return task.status === 'sign_completed' ? '已签署' : '待签署';
    if (signed.length >= ids.length) return '已签署';
    if (!signed.length) return '待签署';
    return '已签 ' + signed.length + '/' + ids.length;
  }

  function markTemplateSigned(taskId, tplId) {
    var task = findTask(taskId);
    if (!task || !tplId) return null;
    if (taskIsClosed(task.status)) return task;
    var ids = taskDocIds(task);
    if (ids.indexOf(tplId) < 0) return task;
    if (isTemplateSigned(task, tplId)) return task;
    var signed = signedTemplateIdsOf(task).slice();
    signed.push(tplId);
    task.signedDocIds = signed;
    task.templateSignedAt = task.templateSignedAt || {};
    task.templateSignedAt[tplId] = nowText();
    if (ids.every(function (id) { return signed.indexOf(id) >= 0; })) {
      task.status = 'sign_completed';
      task.finishedAt = nowText();
      /* 解除协议签完后，原作废中合同才变为已作废 */
      if (task.kind === 'abolish' && task.originalTaskId) {
        var original = state.tasks.find(function (t) { return t.id === task.originalTaskId; });
        if (original && original.status === 'voiding') {
          original.status = 'voided';
          original.finishedAt = task.finishedAt;
        }
      }
      var party = findParty(task.partyId);
      if (party && party.authStatus !== 'done') {
        party.authStatus = 'done';
        party.authAt = task.finishedAt;
      }
      syncSignedBiz(task);
    }
    saveStore(state);
    return task;
  }

  function markTaskSigned(taskId, tplId) {
    if (tplId) return markTemplateSigned(taskId, tplId);
    var task = findTask(taskId);
    if (!task) return null;
    var pendingId = '';
    taskDocIds(task).forEach(function (id) {
      if (!pendingId && !isTemplateSigned(task, id)) pendingId = id;
    });
    if (!pendingId) return task;
    return markTemplateSigned(taskId, pendingId);
  }

  function partyTasks(scene, name) {
    var partyName = String(name || '').trim();
    return state.tasks.filter(function (task) {
      if (isUserContractRecord(task) || task.scene !== scene) return false;
      var party = findParty(task.partyId);
      return !!(party && party.name === partyName);
    }).sort(function (a, b) {
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  function partyContractStatus(scene, name) {
    var list = partyTasks(scene, name);
    if (!list.length) return '未发起';
    return (TASK_STATUS[displayStatus(list[0])] || {}).label || '未发起';
  }

  function storeContractCompleted(name) {
    return partyTasks('store', name).some(function (task) {
      return displayStatus(task) === 'sign_completed';
    });
  }

  function storeCommerceLabel(name, storeId) {
    var ref = name && typeof name === 'object' ? name : { name: name, storeId: storeId };
    if (window.LfLowMargin && typeof window.LfLowMargin.commerceLabel === 'function') {
      return window.LfLowMargin.commerceLabel(ref);
    }
    return { text: '受限', title: '分佣代收、指定商品不可购买、营销受限' };
  }

  function renderPartyTaskPanel(scene, name) {
    var wrap = document.createElement('div');
    wrap.className = 'supplier-detail-tab';
    var gate = scene === 'store' ? storeCommerceLabel(name) : null;
    if (gate) {
      var note = document.createElement('p');
      note.className = 'erp-page__note mdm-detail-note';
      note.textContent = '经营限制状态：' + gate.text + '。' + gate.title;
      wrap.appendChild(note);
    }
    var table = document.createElement('table');
    table.className = 'table no-last-column-freeze ct-party-task-table';
    table.setAttribute('data-lf-row-no', 'off');
    var tasks = partyTasks(scene, name);
    var body = tasks.length
      ? tasks.map(function (task) {
        var shown = displayStatus(task);
        return '<tr data-id="' + esc(task.id) + '">' +
          '<td>' + esc(task.id) + '</td>' +
          '<td>' + esc(task.name) + '</td>' +
          '<td class="ct-no-col">' + taskContractNoHtml(task) + '</td>' +
          '<td>' + tagHtml(TASK_STATUS, shown) + '</td>' +
          '<td>' + esc(task.createdAt || '—') + '</td>' +
          '<td class="erp-actions-cell"><span class="ct-ops">' + taskOpsHtml(task) + '</span></td>' +
          '</tr>';
      }).join('')
      : '<tr><td colspan="6">还没有推送签署任务</td></tr>';
    table.innerHTML = '<thead><tr><th>任务编号</th><th>合同</th><th>合同编号</th><th>任务状态</th><th>创建时间</th><th>操作</th></tr></thead><tbody>' + body + '</tbody>';
    table.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var row = btn.closest('tr');
      handleTaskAct(btn.getAttribute('data-act'), findTask(row && row.getAttribute('data-id')), btn);
    });
    wrap.appendChild(table);
    return wrap;
  }

  function demandTasksOf(code) {
    var prefix = 'rbt-demand:' + String(code || '').trim() + ':';
    if (prefix === 'rbt-demand::') return [];
    return state.tasks.filter(function (task) {
      return task && String(task.bizRef || '').indexOf(prefix) === 0;
    });
  }

  /* 确认签约成功后生成两条签署任务。销售合同和采购合同签署方不同，不能合成一条。 */
  function generateDemandSignTasks(opts) {
    opts = opts || {};
    var code = String(opts.code || '').trim();
    var storeName = String(opts.storeName || '').trim();
    var traderName = String(opts.traderName || '').trim();
    var storeCode = String(opts.storeCode || '').trim();
    if (!code || !storeName || !traderName) return [];
    ensureRbtDemandTemplates(state);
    var specs = [
      {
        remoteId: 'STPL-RBT-SALE',
        key: 'sale',
        title: '销售合同',
        templateId: 'TPL010',
        partyType: 'store',
        partyName: storeName,
        partyNames: storeName + '、' + traderName,
        actorParties: { '门店': storeName, '贸易商': traderName },
        docId: 'DOC-RBT-SALE'
      },
      {
        remoteId: 'STPL-RBT-BUY',
        key: 'purchase',
        title: '采购合同',
        templateId: 'TPL011',
        partyType: 'trader',
        partyName: traderName,
        partyNames: traderName + '、冷丰供应链',
        actorParties: { '贸易商': traderName, '冷丰供应链': '冷丰供应链' },
        docId: 'DOC-RBT-BUY'
      }
    ];
    var made = [];
    specs.forEach(function (spec) {
      var bizRef = 'rbt-demand:' + code + ':' + spec.key;
      var existing = state.tasks.filter(function (task) {
        return task && task.bizRef === bizRef && !taskIsClosed(task.status);
      })[0];
      if (existing) {
        if (storeCode && !existing.storeCode) existing.storeCode = storeCode;
        made.push(existing);
        return;
      }
      var tpl = state.templates.filter(function (item) {
        return item && item.status === 'on' && item.remoteId === spec.remoteId && item.autoStartConfirm;
      })[0];
      if (!tpl) return;
      var block = createBlockReason(tpl);
      if (block) {
        toast(block, 'error');
        return;
      }
      var party = upsertParty({
        type: spec.partyType,
        name: spec.partyName,
        authStatus: 'done'
      });
      var createdAt = nowText();
      var task = {
        id: nextTaskId(),
        name: code + ' · ' + spec.title,
        scene: 'demand',
        templateId: tpl.id || spec.templateId,
        agreementNames: spec.title,
        docs: issuedDocs(tpl),
        suffixFrozen: true,
        partyId: party.id,
        partyNames: spec.partyNames,
        actorParties: spec.actorParties,
        demandCode: code,
        storeCode: storeCode,
        status: 'sign_progress',
        platformSign: 'pending',
        signedDocIds: [],
        initiator: '确认签约',
        createdAt: createdAt,
        deadline: addDaysText(createdAt, 7),
        finishedAt: '',
        fadadaTaskId: 'ST-RBT' + Date.now().toString().slice(-6),
        signUrl: '',
        bizRef: bizRef,
        sms: true,
        notifyType: ['start']
      };
      syncTaskSignUrls(task);
      stampTaskContractNos(task);
      state.tasks.unshift(task);
      made.push(task);
    });
    if (made.length) saveStore(state);
    return made;
  }

  function completeDemandSignTasks(code) {
    var changed = false;
    demandTasksOf(code).forEach(function (task) {
      if (!task || task.status === 'sign_completed' || taskIsClosed(task.status)) return;
      task.status = 'sign_completed';
      task.platformSign = 'signed';
      task.finishedAt = nowText();
      task.signedDocIds = taskDocs(task).map(function (doc) { return doc.id; });
      changed = true;
    });
    if (changed) saveStore(state);
  }

  function voidDemandSignTasks(code) {
    var changed = false;
    demandTasksOf(code).forEach(function (task) {
      if (!task || task.status === 'voided' || task.status === 'sign_completed') return;
      if (task.status !== 'sign_progress' && task.status !== 'overdue') return;
      task.status = 'voided';
      task.finishedAt = nowText();
      changed = true;
    });
    if (changed) saveStore(state);
  }

  /* 档案启停：按签署主体关联任务，生成预览清单（不改库） */
  function archiveContractPlan(entity, mode) {
    /* 主体没有合同内容，停用清单只针对门店、供应商 */
    if (!entity || ['store', 'supplier'].indexOf(entity.kind) < 0) return [];
    var partyIds = state.parties.filter(function (p) {
      return p.archiveId === entity.id || p.subjectId === entity.id || p.id === entity.id || p.name === entity.name;
    }).map(function (p) { return p.id; });
    return state.tasks.filter(function (task) {
      return task.kind !== 'abolish' && (partyIds.indexOf(task.partyId) >= 0 || task.archiveId === entity.id || task.subjectId === entity.id);
    }).map(function (task) {
      var shown = displayStatus(task);
      var meta = TASK_STATUS[shown];
      var beforeLabel = meta ? meta.label : (shown || '状态未知');
      var action = 'keep';
      var actionLabel = '保持原状态';
      var targetStatus = task.status;
      var targetLabel = beforeLabel;
      var finalLabel = beforeLabel;
      if (mode === 'disable') {
        if (task.status === 'sign_completed') {
          action = 'abolish';
          actionLabel = '发起作废';
          targetStatus = 'voiding';
          targetLabel = '作废中';
          finalLabel = '已作废（解除协议签完后）';
        } else if (['sign_progress', 'overdue', 'draft', 'wait_auth'].indexOf(task.status) >= 0) {
          action = 'cancel';
          actionLabel = '撤销签署任务';
          targetStatus = 'cancelled';
          targetLabel = '已撤销';
          finalLabel = '已撤销';
        } else if (task.status === 'voiding') {
          actionLabel = '沿用已有作废流程';
          finalLabel = '已作废（解除协议签完后）';
        } else if (['cancelled', 'terminated', 'voided'].indexOf(task.status) >= 0) {
          actionLabel = '保留记录，不重复处理';
        } else {
          action = 'verify';
          actionLabel = '核实合同状态后处理';
          targetLabel = '待核实';
          finalLabel = '待核实';
        }
      }
      var abolish = task.abolishTaskId && state.tasks.find(function (t) { return t.id === task.abolishTaskId; });
      var party = state.parties.find(function (p) { return p.id === task.partyId; });
      return {
        id: task.id,
        name: task.name,
        partyName: party ? party.name : entity.name,
        beforeStatus: task.status,
        beforeLabel: beforeLabel,
        action: action,
        actionLabel: actionLabel,
        targetStatus: targetStatus,
        targetLabel: targetLabel,
        finalLabel: finalLabel,
        abolishTaskId: task.abolishTaskId || '',
        abolishStatus: abolish ? abolish.status : '',
        abolishLabel: abolish ? ((TASK_STATUS[displayStatus(abolish)] || {}).label || abolish.status) : ''
      };
    }).sort(function (a, b) { return a.id.localeCompare(b.id); });
  }

  global.LfContract = {
    previewArchiveChange: function (entity, mode) {
      state = loadStore();
      return archiveContractPlan(entity, mode);
    },
    listArchiveTaskHistory: function (name) {
      state = loadStore();
      var ids = state.parties.filter(function (p) { return p.name === name; }).map(function (p) { return p.id; });
      return state.tasks.filter(function (t) { return ids.indexOf(t.partyId) >= 0; });
    },
    /* 档案停用：撤销未签完任务，已签完发起解除协议；重复调用不重复创建作废任务 */
    deactivateArchive: function (entity, requestId) {
      state = loadStore();
      var plan = archiveContractPlan(entity, 'disable');
      if (plan.some(function (p) { return p.action === 'verify'; })) throw Error('存在状态未核实的合同，请核实后重试');
      var results = [];
      plan.forEach(function (item) {
        var task = state.tasks.find(function (t) { return t.id === item.id; });
        if (item.action === 'abolish') {
          if (task.status === 'voiding' && task.abolishTaskId) {
            /* 已发起作废则复用 */
          } else {
            var at = nowText();
            var abolish = {
              id: nextTaskId(),
              name: '解除协议 · ' + task.name,
              scene: task.scene,
              kind: 'abolish',
              templateId: '',
              docs: [{ id: 'DOC-ABOLISH', name: '解除协议', bodyId: '', noSuffix: configuredSuffixByName('解除协议', 'DOC-ABOLISH') }],
              suffixFrozen: true,
              partyId: task.partyId,
              storeCode: task.storeCode || '',
              demandCode: task.demandCode || '',
              actorParties: task.actorParties || null,
              status: 'sign_progress',
              platformSign: 'pending',
              signedDocIds: [],
              initiator: '档案停用审核',
              createdAt: at,
              deadline: addDaysText(at, 7),
              finishedAt: '',
              fadadaTaskId: 'ST-ABO' + Date.now().toString().slice(-6),
              signUrl: '',
              originalTaskId: task.id,
              archiveRequestId: requestId
            };
            syncTaskSignUrls(abolish);
            stampTaskContractNos(abolish);
            task.status = 'voiding';
            task.abolishTaskId = abolish.id;
            state.tasks.unshift(abolish);
          }
        } else if (item.action === 'cancel') {
          task.status = 'cancelled';
          task.finishedAt = nowText();
          task.signUrl = '';
          task.actorSignUrls = {};
        }
        task.archiveRequestIds = Array.from(new Set((task.archiveRequestIds || []).concat(requestId)));
        results.push(Object.assign({}, item, {
          status: task.status,
          statusLabel: (TASK_STATUS[displayStatus(task)] || {}).label || task.status,
          abolishTaskId: task.abolishTaskId || '',
          processedAt: nowText()
        }));
      });
      saveStore(state);
      return results;
    },
    htmlSignUrl: htmlSignUrl,
    fadadaSignUrl: fadadaSignUrl,
    fadadaEmbedUrl: fadadaEmbedUrl,
    fadadaPreviewUrl: fadadaPreviewUrl,
    htmlTplUrl: htmlTplUrl,
    htmlSceneUrl: function (sceneId) { return htmlPageUrl('scene=' + encodeURIComponent(sceneId || '')); },
    copyText: copyText,
    generateCoopTask: generateCoopTask,
    generateDemandSignTasks: generateDemandSignTasks,
    completeDemandSignTasks: completeDemandSignTasks,
    voidDemandSignTasks: voidDemandSignTasks,
    issueSupplierSettleSupplement: issueSupplierSettleSupplement,
    signUserByRegister: signUserByRegister,
    listStoreTasks: listStoreTasks,
    listSupplierTasks: listSupplierTasks,
    templatesOfScene: templatesOfScene,
    markTaskSigned: markTaskSigned,
    markTemplateSigned: markTemplateSigned,
    isTemplateSigned: isTemplateSigned,
    signProgressLabel: signProgressLabel,
    findTask: findTask,
    findParty: findParty,
    findTpl: findTpl,
    partyContractStatus: partyContractStatus,
    storeContractCompleted: storeContractCompleted,
    storeCommerceLabel: storeCommerceLabel,
    renderPartyTaskPanel: renderPartyTaskPanel,
    registerAgreements: registerAgreements,
    taskTemplates: taskTemplates,
    contractBodyOf: contractBodyOf,
    fillContractParty: fillContractParty,
    contractNo: contractNo,
    contractNoOf: contractNoOf,
    contractNoForDemand: contractNoForDemand,
    contractSuffix: contractSuffix,
    splitContractPaper: splitContractPaper,
    renderContractPaper: renderContractPaper,
    renderSealedContractPaper: renderSealedContractPaper
  };

  function init() {
    var page = document.body.getAttribute('data-ct-page');
    if (page === 'config') initConfig();
    else if (page === 'template') initTemplateList();
    else if (page === 'template-form') initTemplateForm();
    else if (page === 'party') initParty();
    else if (page === 'task') initTaskList();
    else if (page === 'task-form') initTaskForm();
    else if (page === 'task-detail') initTaskDetail();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
