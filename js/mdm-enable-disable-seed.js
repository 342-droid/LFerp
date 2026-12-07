/* 档案演示数据快照；状态由共享申请记录维护。 */
window.MdmEnableDisableRequestSeed = [
  {
    id: 'ED-DEMO-STORE-DISABLE',
    entityKey: 'store:SHA00001',
    kind: 'store',
    name: 'DDD',
    entityId: 'SHA00001',
    mode: 'disable',
    reason: '演示：门店经营调整，停用待档案审核员通过',
    applicant: '运营人员',
    createdAt: '2026-12-04 09:18:00',
    assigned: '档案审核员',
    review: 'pending',
    execution: 'none',
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: false, blocks: [] },
    logs: [{ at: '2026-12-04 09:18:00', text: '运营人员提交停用申请，对象状态保持不变' }]
  },
  {
    id: 'ED-DEMO-STORE-ENABLE',
    entityKey: 'store:BJS00001',
    kind: 'store',
    name: '测试通知',
    entityId: 'BJS00001',
    mode: 'enable',
    reason: '演示：恢复门店营业，启用待审核',
    applicant: '运营人员',
    createdAt: '2026-12-04 09:12:00',
    assigned: '档案审核员',
    review: 'pending',
    execution: 'none',
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: true, blocks: [] },
    logs: [{ at: '2026-12-04 09:12:00', text: '运营人员提交启用申请，对象状态保持不变' }]
  },
  {
    id: 'ED-DEMO-WH-DISABLE',
    entityKey: 'warehouse:WH005',
    kind: 'warehouse',
    name: '备用履约仓',
    entityId: 'WH005',
    mode: 'disable',
    reason: '演示：仓库停用待档案审核员通过',
    applicant: '运营人员',
    createdAt: '2026-12-04 09:05:00',
    assigned: '档案审核员',
    review: 'pending',
    execution: 'none',
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: false, blocks: [] },
    logs: [{ at: '2026-12-04 09:05:00', text: '运营人员提交停用申请，对象状态保持不变' }]
  },
  {
    id: 'ED-DEMO-PARTY-ENABLE',
    entityKey: 'party:STORE-SUB-003',
    kind: 'party',
    name: '张江快闪店',
    entityId: 'STORE-SUB-003',
    mode: 'enable',
    reason: '演示：主体启用须由主体审核员处理',
    applicant: '运营人员',
    createdAt: '2026-12-04 08:56:00',
    assigned: '主体审核员',
    review: 'pending',
    execution: 'none',
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: true, blocks: [] },
    logs: [{ at: '2026-12-04 08:56:00', text: '运营人员提交启用申请，对象状态保持不变' }]
  },
  {
    id: 'ED-DEMO-PARTY-DISABLE',
    entityKey: 'party:SUP-SUB-003',
    kind: 'party',
    name: '华东辅料仓配',
    entityId: 'SUP-SUB-003',
    mode: 'disable',
    reason: '演示：主体停用审核中，审核期间新增档案不可选该主体',
    applicant: '运营人员',
    createdAt: '2026-12-07 10:20:00',
    assigned: '主体审核员',
    review: 'pending',
    execution: 'none',
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: false, blocks: [] },
    logs: [{ at: '2026-12-07 10:20:00', text: '运营人员提交停用申请，对象状态保持不变' }]
  },
  {
    id: 'ED-DEMO-SUP-REJECT',
    entityKey: 'supplier:SUP20188303',
    kind: 'supplier',
    name: '珠宝集采中心',
    entityId: 'SUP20188303',
    mode: 'disable',
    reason: '演示：供应商停用申请已被驳回',
    applicant: '运营人员',
    createdAt: '2026-12-03 16:40:00',
    assigned: '档案审核员',
    review: 'rejected',
    execution: 'none',
    reviewer: '档案审核员',
    reviewedAt: '2026-12-03 17:10:00',
    note: '仍有在途供货义务，暂不通过',
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: false, blocks: [] },
    logs: [
      { at: '2026-12-03 16:40:00', text: '运营人员提交停用申请，对象状态保持不变' },
      { at: '2026-12-03 17:10:00', text: '档案审核员审核驳回：仍有在途供货义务，暂不通过' }
    ]
  },
  {
    id: 'ED-DEMO-WH-FAILED',
    entityKey: 'warehouse:WH004',
    kind: 'warehouse',
    name: '同城周转仓',
    entityId: 'WH004',
    mode: 'disable',
    reason: '演示：审核通过后复检失败（库存阻断）',
    applicant: '运营人员',
    createdAt: '2026-12-03 14:20:00',
    assigned: '档案审核员',
    review: 'approved',
    execution: 'failed',
    reviewer: '档案审核员',
    reviewedAt: '2026-12-03 15:01:00',
    note: '',
    checkedAt: '2026-12-03 15:01:00',
    latestBlocks: ['实物库存 12，冻结 4，须先清库或调拨'],
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: false, blocks: [] },
    logs: [
      { at: '2026-12-03 14:20:00', text: '运营人员提交停用申请，对象状态保持不变' },
      { at: '2026-12-03 15:01:00', text: '档案审核员审核通过' },
      { at: '2026-12-03 15:01:00', text: '执行失败：实物库存 12，冻结 4，须先清库或调拨' }
    ]
  },
  {
    id: 'ED-DEMO-STORE-DONE',
    entityKey: 'store:HGH00003',
    kind: 'store',
    name: '张三',
    entityId: 'HGH00003',
    mode: 'disable',
    reason: '演示：停用已生效',
    applicant: '运营人员',
    createdAt: '2026-12-02 11:00:00',
    assigned: '档案审核员',
    review: 'approved',
    execution: 'success',
    reviewer: '档案审核员',
    reviewedAt: '2026-12-02 11:30:00',
    executedAt: '2026-12-02 11:30:00',
    note: '',
    checkedAt: '2026-12-02 11:30:00',
    latestBlocks: [],
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: false, blocks: [] },
    logs: [
      { at: '2026-12-02 11:00:00', text: '运营人员提交停用申请，对象状态保持不变' },
      { at: '2026-12-02 11:30:00', text: '档案审核员审核通过' },
      { at: '2026-12-02 11:30:00', text: '执行成功，实际状态变更为停用' }
    ]
  },
  {
    id: 'ED-DEMO-WH-CLOSED',
    entityKey: 'warehouse:WH-ONS-88303',
    kind: 'warehouse',
    name: '合作仓-苏州',
    entityId: 'WH-ONS-88303',
    mode: 'enable',
    reason: '演示：执行失败后结束申请',
    applicant: '运营人员',
    createdAt: '2026-12-01 10:00:00',
    assigned: '档案审核员',
    review: 'approved',
    execution: 'closed',
    reviewer: '档案审核员',
    reviewedAt: '2026-12-01 10:20:00',
    note: '',
    checkedAt: '2026-12-01 10:20:00',
    latestBlocks: ['检查失败或结果未知，请稍后重试'],
    contracts: [],
    contractPlan: [],
    snapshot: { disabled: true, blocks: [] },
    logs: [
      { at: '2026-12-01 10:00:00', text: '运营人员提交启用申请，对象状态保持不变' },
      { at: '2026-12-01 10:20:00', text: '档案审核员审核通过' },
      { at: '2026-12-01 10:20:00', text: '执行失败：检查失败或结果未知，请稍后重试' },
      { at: '2026-12-01 10:35:00', text: '档案审核员结束失败申请，实际状态保持不变' }
    ]
  }
];
window.MdmEnableDisableSeed = [
  {
    "kind": "store",
    "id": "HGH00002",
    "name": "中心店01",
    "subjectName": "冷丰",
    "disabled": false,
    "attrs": {
      "data-region": "浙江省/杭州市/西湖区",
      "data-address": "杭州市西湖区绿城西溪世纪中心1号楼",
      "data-latlng": "120.07,30.28",
      "data-phone": "15312349562",
      "data-withdraw": "153****9562",
      "data-settle-cycle": "自然周",
      "data-split": "已开通",
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "store",
    "id": "HGH00001",
    "name": "鲜丰水果文一西路店",
    "subjectName": "杭州鲜丰水果有限公司",
    "disabled": false,
    "attrs": {
      "data-region": "浙江省/杭州市/余杭区",
      "data-address": "杭州市余杭区文一西路969号",
      "data-latlng": "120.02,30.28",
      "data-phone": "13856782201",
      "data-withdraw": "138****2201",
      "data-settle-cycle": "自然周",
      "data-split": "已开通",
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "store",
    "id": "BJS00001",
    "name": "测试通知",
    "subjectName": "冷丰演示门店",
    "disabled": true,
    "attrs": {
      "data-region": "北京市/市辖区/东城区",
      "data-address": "地下车库",
      "data-latlng": "—",
      "data-withdraw": "—",
      "data-settle-cycle": "—",
      "data-split": "未开通",
      "data-warehouse-id": "__unconfigured__"
    }
  },
  {
    "kind": "store",
    "id": "TSN00001",
    "name": "111",
    "subjectName": "冷丰演示门店",
    "disabled": false,
    "attrs": {
      "data-region": "天津市/市辖区/河东区",
      "data-address": "长三角珠宝产业园A3栋",
      "data-latlng": "117.25,39.12",
      "data-phone": "13812342211",
      "data-withdraw": "138****2211",
      "data-settle-cycle": "自然周",
      "data-split": "开启",
      "data-warehouse-id": "__unconfigured__"
    }
  },
  {
    "kind": "store",
    "id": "SHA00001",
    "name": "DDD",
    "subjectName": "五角场体验店",
    "disabled": false,
    "attrs": {
      "data-region": "上海市/市辖区/浦东新区",
      "data-address": "张江路88号",
      "data-latlng": "121.58,31.20",
      "data-phone": "18612349001",
      "data-withdraw": "186****9001",
      "data-settle-cycle": "自然月",
      "data-split": "关闭",
      "data-warehouse-id": "__unconfigured__"
    }
  },
  {
    "kind": "warehouse",
    "id": "WH001",
    "name": "主仓库",
    "subjectName": "沪南一号仓",
    "disabled": false,
    "attrs": {
      "data-disable-blocks": "refStores:1",
      "data-disable-warns": "stock:0",
      "data-ref-stores": "中心店01"
    }
  },
  {
    "kind": "warehouse",
    "id": "WH304550231884821504",
    "name": "前置仓-华东一号库演示超长名称",
    "subjectName": "合作仓-苏州",
    "disabled": false,
    "attrs": {
      "data-disable-blocks": "inbound:1,task:1",
      "data-disable-warns": "stock:0"
    }
  },
  {
    "kind": "warehouse",
    "id": "WH-ONS-88303",
    "name": "合作仓-苏州",
    "subjectName": "自建仓-杭州",
    "disabled": true,
    "attrs": {
      "data-disable-blocks": "",
      "data-disable-warns": "stock:0"
    }
  },
  {
    "kind": "warehouse",
    "id": "WH004",
    "name": "同城周转仓",
    "subjectName": "同城周转仓主体",
    "disabled": false,
    "attrs": {
      "data-disable-blocks": "",
      "data-disable-warns": "stock:12,frozen:4"
    }
  },
  {
    "kind": "supplier",
    "id": "SUP20188301",
    "name": "超管创建仓库042402",
    "subjectName": "小牛供应链",
    "disabled": false,
    "attrs": {
      "data-short-name": "超管仓"
    }
  },
  {
    "kind": "supplier",
    "id": "SUP20188302",
    "name": "小牛供应链",
    "subjectName": "小牛供应链",
    "disabled": false,
    "attrs": {
      "data-short-name": ""
    }
  },
  {
    "kind": "supplier",
    "id": "SUP20188303",
    "name": "珠宝集采中心",
    "subjectName": "珠宝集采中心",
    "disabled": false,
    "attrs": {
      "data-short-name": "珠宝集采"
    }
  },
  {
    "kind": "carrier",
    "id": "CAR20199001",
    "name": "顺丰同城承运",
    "subjectName": "顺丰同城承运",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "carrier",
    "id": "CAR20199002",
    "name": "德邦干线承运",
    "subjectName": "德邦干线承运",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "carrier",
    "id": "CAR20199003",
    "name": "区域城配联盟",
    "subjectName": "区域城配联盟",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "live_room",
    "id": "LR-883001",
    "name": "品牌日播间-A · 早场",
    "subjectName": "品牌日播间-A",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "live_room",
    "id": "LR-883002",
    "name": "区域直播-沪南 · 晚高峰",
    "subjectName": "区域直播-沪南",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "live_room",
    "id": "LR-883003",
    "name": "工厂溯源专场 · 溯源日",
    "subjectName": "工厂溯源专场",
    "disabled": true,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "STORE-SUB-001",
    "name": "冷丰演示门店",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "STORE-SUB-002",
    "name": "五角场体验店",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "STORE-SUB-003",
    "name": "张江快闪店",
    "subjectName": "",
    "disabled": true,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUP-SUB-001",
    "name": "小牛供应链",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUP-SUB-002",
    "name": "珠宝集采中心",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUP-SUB-003",
    "name": "华东辅料仓配",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "TRD-SUB-001",
    "name": "杭州鲜达贸易有限公司",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "TRD-SUB-002",
    "name": "上海冷链融资租赁有限公司",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "PRV-SUB-001",
    "name": "冷丰",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "PRV-SUB-002",
    "name": "宁波海丰商业保理有限公司",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "WH-SUB-001",
    "name": "沪南一号仓",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "WH-SUB-002",
    "name": "合作仓-苏州",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "WH-SUB-003",
    "name": "自建仓-杭州",
    "subjectName": "",
    "disabled": true,
    "attrs": {}
  },
  {
    "kind": "supplier",
    "id": "sup-ss",
    "name": "斯斯供应商商家",
    "subjectName": "斯斯供应商商家",
    "disabled": false,
    "attrs": {
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "supplier",
    "id": "sup-mq",
    "name": "南京马群枢纽供应商",
    "subjectName": "南京马群枢纽供应商",
    "disabled": false,
    "attrs": {
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "supplier",
    "id": "supplier-lengfeng",
    "name": "冷丰优选供应链",
    "subjectName": "冷丰优选供应链",
    "disabled": false,
    "attrs": {
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "supplier",
    "id": "supplier-huadong",
    "name": "华东冷链供应商",
    "subjectName": "华东冷链供应商",
    "disabled": false,
    "attrs": {
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "supplier",
    "id": "supplier-jiangnan",
    "name": "江南果蔬批发",
    "subjectName": "江南果蔬批发",
    "disabled": false,
    "attrs": {
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "supplier",
    "id": "supplier-xianfeng",
    "name": "鲜丰蔬菜批发",
    "subjectName": "鲜丰蔬菜批发",
    "disabled": false,
    "attrs": {
      "data-warehouse-id": "WH001"
    }
  },
  {
    "kind": "party",
    "id": "SUB-sup-ss",
    "name": "斯斯供应商商家",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUB-sup-mq",
    "name": "南京马群枢纽供应商",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUB-supplier-lengfeng",
    "name": "冷丰优选供应链",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUB-supplier-huadong",
    "name": "华东冷链供应商",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUB-supplier-jiangnan",
    "name": "江南果蔬批发",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "party",
    "id": "SUB-supplier-xianfeng",
    "name": "鲜丰蔬菜批发",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  },
  {
    "kind": "store",
    "id": "HGH00003",
    "name": "张三",
    "subjectName": "张江快闪店",
    "disabled": true,
    "attrs": {
      "data-warehouse-id": "__unconfigured__"
    }
  },
  {
    "kind": "warehouse",
    "id": "WH005",
    "name": "备用履约仓",
    "subjectName": "备用仓主体",
    "disabled": false,
    "attrs": {
      "data-disable-blocks": "",
      "data-disable-warns": "stock:0"
    }
  },
  {
    "kind": "party",
    "id": "WH-SUB-005",
    "name": "备用仓主体",
    "subjectName": "",
    "disabled": false,
    "attrs": {}
  }
];
