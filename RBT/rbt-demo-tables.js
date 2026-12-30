/* RBF 列表演示数据。付款、每日付款、结款台账、异常付款直接用这里的默认行，打开页面时不按需求单、日账、风控规则重算。 */
(function (global) {
    var TIER = [{ label: '金额阶梯' }];

    function pay(row) {
        return Object.assign({
            repayCycle: '日结',
            repayMethod: '比例付',
            settleRatios: [],
            settleRatioTiers: TIER,
            hasRatioSubs: false,
            providerName: row.providerName || '',
            guarantorStoreName: row.guarantorStoreName || '',
            guarantorStoreCode: row.guarantorStoreCode || '',
            fulfillBaseline: row.fulfillBaseline || '静态基准 ¥168.00 · 12个月',
            fulfillProgress: row.fulfillProgress || '—',
            triggerText: row.triggerText || '',
            guaranteeOverlay: !!row.guaranteeOverlay
        }, row);
    }

    var PAY_ROWS = [
        pay({
            ledger: 'FK00026', code: 'XQ00026', installmentName: '开业铺货日结',
            storeCode: 'ONS00001', storeName: '西湖中心生鲜店',
            traderName: '杭州鲜达贸易有限公司', amount: '60480.00',
            fulfilledAmount: '0.00', fulfillGap: '60480.00', arrears: '0.00', streak: 0,
            riskGrade: '正常', status: '平台履约中', fulfillPhase: '付款中',
            updatedAt: '2026-11-23 09:18:40'
        }),
        pay({
            ledger: 'FK00031', code: 'XQ00031', installmentName: '开业铺货日结',
            storeCode: 'ONS00001', storeName: '西湖中心生鲜店',
            traderName: '杭州鲜达贸易有限公司', amount: '60480.00',
            fulfilledAmount: '0.00', fulfillGap: '60480.00', arrears: '0.00', streak: 0,
            riskGrade: '正常', status: '平台履约中', fulfillPhase: '付款中',
            updatedAt: '2026-12-21 10:30:00'
        }),
        pay({
            ledger: 'FK00023', code: 'XQ00023', installmentName: '开业铺货日结',
            storeCode: 'ONS00001', storeName: '西湖中心生鲜店',
            traderName: '杭州鲜达贸易有限公司', providerName: '宁波海丰商业保理有限公司',
            amount: '60480.00', fulfilledAmount: '838.71', fulfillGap: '59641.29',
            arrears: '186.40', streak: 3, fulfillProgress: '¥59.91',
            riskGrade: '异常', status: '门店付款中', fulfillPhase: '付款中',
            updatedAt: '2026-11-02 10:28:16'
        }),
        pay({
            ledger: 'FK00024', code: 'XQ00024', installmentName: '开业铺货日结',
            storeCode: 'ONS00001', storeName: '西湖中心生鲜店',
            traderName: '杭州鲜达贸易有限公司', providerName: '宁波海丰商业保理有限公司',
            amount: '60480.00', fulfilledAmount: '1274.46', fulfillGap: '59205.54',
            arrears: '412.80', streak: 7, fulfillProgress: '¥42.18',
            riskGrade: '异常', status: '门店付款中', fulfillPhase: '付款中',
            updatedAt: '2026-11-12 17:20:08'
        }),
        pay({
            ledger: 'FK00016', code: 'XQ00016', installmentName: '门店形象日结',
            storeCode: 'ONS00002', storeName: '东城和平里生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '上海冷链融资租赁有限公司', providerName: '宁波海丰商业保理有限公司',
            amount: '48384.00', fulfilledAmount: '960.00', fulfillGap: '47424.00',
            arrears: '80.00', streak: 3, fulfillProgress: '¥68.40',
            fulfillBaseline: '静态基准 ¥134.40 · 12个月',
            triggerText: '未达触发',
            riskGrade: '预警', status: '门店付款中', fulfillPhase: '付款中',
            updatedAt: '2026-11-12 17:20:08'
        }),
        pay({
            ledger: 'FK00027', code: 'XQ00027', installmentName: '门店形象日结',
            storeCode: 'ONS00004', storeName: '五角场体验店',
            traderName: '杭州鲜达贸易有限公司', providerName: '宁波海丰商业保理有限公司',
            amount: '48384.00', fulfilledAmount: '48384.00', fulfillGap: '0.00',
            arrears: '0.00', streak: 0, fulfillProgress: '¥152.00',
            riskGrade: '正常', status: '已完成', fulfillPhase: '已完成',
            updatedAt: '2026-11-16 18:06:40'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB04', code: 'XQDB04', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00007', storeName: '拱墅运河生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '8000.00',
            fulfilledAmount: '320.60', fulfillGap: '7679.40', arrears: '0.00', streak: 0,
            fulfillProgress: '¥80.15', triggerText: '未达触发', riskGrade: '正常',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 16:20:00'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB13', code: 'XQDB13', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00007', storeName: '拱墅运河生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '8000.00',
            fulfilledAmount: '350.00', fulfillGap: '7650.00', arrears: '210.00', streak: 3,
            fulfillProgress: '¥50.00', triggerText: '已生成代偿单', riskGrade: '关注',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 18:10:00'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB03', code: 'XQDB03', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00009', storeName: '萧山市心生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '20000.00',
            fulfilledAmount: '110.60', fulfillGap: '19889.40', arrears: '210.60', streak: 3,
            fulfillProgress: '¥27.65', triggerText: '已生成代偿单', riskGrade: '关注',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 17:10:00'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB08', code: 'XQDB08', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00007', storeName: '拱墅运河生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '8000.00',
            fulfilledAmount: '320.00', fulfillGap: '7680.00', arrears: '0.00', streak: 0,
            fulfillProgress: '¥80.00', triggerText: '代偿单已关闭', riskGrade: '关注',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 17:20:00'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB01', code: 'XQDB01', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00007', storeName: '拱墅运河生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '8000.00',
            fulfilledAmount: '320.00', fulfillGap: '7680.00', arrears: '0.00', streak: 0,
            fulfillProgress: '¥80.00', triggerText: '已生成代偿单', riskGrade: '关注',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 16:10:00'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB02', code: 'XQDB02', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00008', storeName: '上城钱江生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '20000.00',
            fulfilledAmount: '401.20', fulfillGap: '19598.80', arrears: '0.00', streak: 0,
            fulfillProgress: '¥80.24', triggerText: '已生成代偿单', riskGrade: '关注',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 16:40:00'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB06', code: 'XQDB06', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00009', storeName: '萧山市心生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '8000.00',
            fulfilledAmount: '320.00', fulfillGap: '7680.00', arrears: '0.00', streak: 0,
            fulfillProgress: '¥80.00', triggerText: '已生成代偿单', riskGrade: '关注',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 16:50:00'
        }),
        pay({
            guaranteeOverlay: true,
            ledger: 'FKDB14', code: 'XQDB14', installmentName: '金额阶梯日结示例',
            storeCode: 'ONS00010', storeName: '临平银泰生鲜店',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            traderName: '杭州鲜达贸易有限公司', amount: '20000.00',
            fulfilledAmount: '472.20', fulfillGap: '19527.80', arrears: '0.00', streak: 0,
            fulfillProgress: '¥118.05', triggerText: '已生成代偿单', riskGrade: '关注',
            status: '门店付款中', fulfillPhase: '付款中', updatedAt: '2026-11-06 16:25:00'
        })
    ];

    function daily(row) {
        return Object.assign({
            payeeRole: '贸易商',
            channel: row.payWay || '自动扣款',
            payMethod: row.payWay === '手动付款' ? '手动付款' : '营业收入自动扣款',
            ratioMode: '金额阶梯',
            ratioPos: '10.00%',
            ratioLive: '10.00%',
            ratioMall: '10.00%',
            installmentName: row.installmentName || '',
            guarantorStoreName: row.guarantorStoreName || '',
            guarantorStoreCode: row.guarantorStoreCode || ''
        }, row);
    }

    var DAILY_ROWS = [
        daily({
            id: 'XQ00016:day:2026-11-22', date: '2026-11-22',
            storeName: '东城和平里生鲜店', storeCode: 'ONS00002',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            demandCode: 'XQ00016', installmentName: '门店形象日结',
            payNo: 'FK000162611221', settleStatus: '在途', channelFlow: '',
            payeeName: '上海冷链融资租赁有限公司', payWay: '自动扣款',
            payAccount: 'HF-ONS00002', payeeAccount: '6666000219007102',
            turnover: '1175.00', commission: '117.50', incomePos: '62.10', incomeLive: '29.70', incomeMall: '25.70',
            due: '80.00', duePos: '43.78', dueLive: '21.62', dueMall: '14.60',
            actual: '', settleAmount: '', arrears: ''
        }),
        daily({
            id: 'XQ00023:day:2026-11-22', date: '2026-11-22',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            demandCode: 'XQ00023', installmentName: '开业铺货日结',
            payNo: 'FK000232611221', settleStatus: '在途', channelFlow: '',
            payeeName: '杭州鲜达贸易有限公司', payWay: '自动扣款',
            payAccount: 'HF-ONS00001', payeeAccount: '6666000219007101',
            turnover: '1025.00', commission: '102.50', incomePos: '55.14', incomeLive: '27.06', incomeMall: '20.30',
            due: '55.52', duePos: '30.12', dueLive: '14.80', dueMall: '10.60',
            actual: '', settleAmount: '', arrears: ''
        }),
        daily({
            id: 'XQ00024:day:2026-11-22', date: '2026-11-22',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            demandCode: 'XQ00024', installmentName: '开业铺货日结',
            payNo: 'FK000242611221', settleStatus: '在途', channelFlow: '',
            payeeName: '杭州鲜达贸易有限公司', payWay: '自动扣款',
            payAccount: 'HF-ONS00001', payeeAccount: '6666000219007101',
            turnover: '1100.00', commission: '110.00', incomePos: '59.57', incomeLive: '28.40', incomeMall: '22.03',
            due: '59.57', duePos: '32.40', dueLive: '15.67', dueMall: '11.50',
            actual: '', settleAmount: '', arrears: ''
        }),
        daily({
            id: 'XQ00023:day:2026-11-20', date: '2026-11-20',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            demandCode: 'XQ00023', installmentName: '开业铺货日结',
            payNo: 'FK000232611201', settleStatus: '已结款', channelFlow: '003100TOP3B20261121002301',
            payeeName: '杭州鲜达贸易有限公司', payWay: '自动扣款',
            payAccount: 'HF-ONS00001', payeeAccount: '6666000219007101',
            turnover: '1150.00', commission: '115.00', incomePos: '62.76', incomeLive: '29.40', incomeMall: '22.84',
            due: '62.76', duePos: '34.20', dueLive: '16.16', dueMall: '12.40',
            actual: '62.76', settleAmount: '62.76', arrears: '0.00'
        }),
        daily({
            id: 'XQ00016:day:2026-11-20', date: '2026-11-20',
            storeName: '东城和平里生鲜店', storeCode: 'ONS00002',
            guarantorStoreName: '滨江星光生鲜店', guarantorStoreCode: 'ONS00006',
            demandCode: 'XQ00016', installmentName: '门店形象日结',
            payNo: 'FK000162611201', settleStatus: '已结款', channelFlow: '003100TOP3B20261121001601',
            payeeName: '上海冷链融资租赁有限公司', payWay: '自动扣款',
            payAccount: 'HF-ONS00002', payeeAccount: '6666000219007102',
            turnover: '1280.00', commission: '128.00', incomePos: '68.00', incomeLive: '32.00', incomeMall: '28.00',
            due: '80.00', duePos: '44.00', dueLive: '20.00', dueMall: '16.00',
            actual: '80.00', settleAmount: '80.00', arrears: '0.00'
        }),
        daily({
            id: 'XQ00024:day:2026-11-20', date: '2026-11-20',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            demandCode: 'XQ00024', installmentName: '开业铺货日结',
            payNo: 'FK000242611201', settleStatus: '已结款', channelFlow: '003100TOP3B20261121002401',
            payeeName: '杭州鲜达贸易有限公司', payWay: '自动扣款',
            payAccount: 'HF-ONS00001', payeeAccount: '6666000219007101',
            turnover: '1240.00', commission: '124.00', incomePos: '67.37', incomeLive: '31.20', incomeMall: '25.43',
            due: '67.37', duePos: '36.50', dueLive: '17.27', dueMall: '13.60',
            actual: '67.37', settleAmount: '67.37', arrears: '0.00'
        }),
        daily({
            id: 'XQ00023:day:2026-11-23', date: '2026-11-23',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            demandCode: 'XQ00023', installmentName: '开业铺货日结',
            payNo: 'FK000232611231', settleStatus: '已结款', channelFlow: '003100TOP3B20261124002302',
            payeeName: '杭州鲜达贸易有限公司', payWay: '手动付款',
            payAccount: 'HF-ONS00001', payeeAccount: '6666000219007101',
            turnover: '', commission: '', incomePos: '', incomeLive: '', incomeMall: '',
            due: '100.00', duePos: '', dueLive: '', dueMall: '',
            actual: '100.00', settleAmount: '100.00', arrears: '0.00',
            ratioMode: '—', ratioPos: '—', ratioLive: '—', ratioMall: '—'
        }),
        daily({
            id: 'XQ00023:day:2026-11-23-fail', date: '2026-11-23',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            demandCode: 'XQ00023', installmentName: '开业铺货日结',
            payNo: 'FK000232611232', settleStatus: '结款失败', channelFlow: '',
            payeeName: '杭州鲜达贸易有限公司', payWay: '手动付款',
            payAccount: 'HF-ONS00001', payeeAccount: '6666000219007101',
            turnover: '', commission: '', incomePos: '', incomeLive: '', incomeMall: '',
            due: '50.00', duePos: '', dueLive: '', dueMall: '',
            actual: '', settleAmount: '', arrears: '50.00',
            failReason: '付款账户余额不足',
            ratioMode: '—', ratioPos: '—', ratioLive: '—', ratioMall: '—'
        }),
        daily({
            id: 'XQ00027:day:2026-11-16', date: '2026-11-16',
            storeName: '五角场体验店', storeCode: 'ONS00004',
            demandCode: 'XQ00027', installmentName: '门店形象日结',
            payNo: 'FK000272611161', settleStatus: '已结款', channelFlow: '003100TOP3B20261117002701',
            payeeName: '杭州鲜达贸易有限公司', payWay: '自动扣款',
            payAccount: 'HF-ONS00004', payeeAccount: '6666000219007101',
            turnover: '980.00', commission: '98.00', incomePos: '52.00', incomeLive: '26.00', incomeMall: '20.00',
            due: '48.00', duePos: '26.00', dueLive: '12.00', dueMall: '10.00',
            actual: '48.00', settleAmount: '48.00', arrears: '0.00'
        })
    ];

    function ledger(row) {
        return Object.assign({
            payerAccountName: row.payerName || '',
            payerAccount: row.payerAccount || 'HF-DEMO',
            payeeAccountName: row.payeeName || '',
            payeeAccount: row.payeeAccount || 'HF-DEMO',
            payNo: row.payNo || '',
            poNo: row.poNo || '',
            source: row.source || '',
            remark: '',
            voucherTitle: row.needVoucher ? (row.voucherTitle || '付款凭证') : '',
            voucher: row.voucher || null,
            vouchers: row.vouchers || [],
            purchaseId: row.purchaseId || '',
            date: row.time ? String(row.time).slice(0, 10) : ''
        }, row);
    }

    var LEDGER_ROWS = [
        ledger({
            id: 'XQ00026:online:PO202612180026', code: 'JK00026XS', kind: 'purchase', bizType: '货款',
            demandCode: 'XQ00026', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '冷丰供应链', payeeName: '浙北农产品合作社', amount: '12000.00',
            payWay: '线上支付', status: '结款中', time: '2026-12-18 11:20:00',
            payNo: 'FK00026', poNo: 'PO202612180026', source: '线上采购', needVoucher: false, canUpload: false
        }),
        ledger({
            id: 'XQ00026:goods', code: 'JK00026HK', kind: 'goods', bizType: '货款',
            demandCode: 'XQ00026', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '杭州鲜达贸易有限公司', payeeName: '冷丰供应链', amount: '62222.22',
            payWay: '线上支付', status: '已结款', time: '2026-11-23 09:18:40',
            payNo: 'FK00026', needVoucher: false, canUpload: false
        }),
        ledger({
            id: 'XQ00016:goods', code: 'JK00016HK', kind: 'goods', bizType: '货款',
            demandCode: 'XQ00016', storeName: '东城和平里生鲜店', storeCode: 'ONS00002',
            payerName: '上海冷链融资租赁有限公司', payeeName: '冷丰供应链', amount: '49777.78',
            payWay: '线下转账', status: '已结款', time: '2026-11-07 09:30:05',
            payNo: 'FK00016', needVoucher: true, canUpload: false
        }),
        ledger({
            id: 'XQ00027:online:PO202612180027', code: 'JK00027XS', kind: 'purchase', bizType: '货款',
            demandCode: 'XQ00027', storeName: '五角场体验店', storeCode: 'ONS00004',
            payerName: '冷丰供应链', payeeName: '上海鲜达供应链', amount: '44800.00',
            payWay: '线上支付', status: '已结款', time: '2026-11-03 10:12:00',
            payNo: 'FK00027', poNo: 'PO202612180027', source: '线上采购', needVoucher: false, canUpload: false
        }),
        ledger({
            id: 'XQ00023:supplement', code: 'JK00023BJ', kind: 'supplement', bizType: '货款补缴',
            demandCode: 'XQ00023', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '西湖中心生鲜店', payeeName: '杭州鲜达贸易有限公司', amount: '2000.00',
            payWay: '线下转账', status: '已结款', time: '2026-11-03 09:16:40',
            payNo: 'FK00023', needVoucher: true, canUpload: false, voucherTitle: '补缴凭证'
        }),
        ledger({
            id: 'XQ00023:goods', code: 'JK00023HK', kind: 'goods', bizType: '货款',
            demandCode: 'XQ00023', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '杭州鲜达贸易有限公司', payeeName: '冷丰供应链', amount: '62222.22',
            payWay: '线下转账', status: '已结款', time: '2026-11-02 10:20:16',
            payNo: 'FK00023', needVoucher: true, canUpload: false
        }),
        ledger({
            id: 'XQ00027:fee', code: 'JK00027FW', kind: 'fee', bizType: '服务费',
            demandCode: 'XQ00027', storeName: '五角场体验店', storeCode: 'ONS00004',
            payerName: '冷丰供应链', payeeName: '宁波海丰商业保理有限公司', amount: '995.56',
            payWay: '线上支付', status: '结款失败', time: '2026-11-02 09:40:18',
            payNo: 'FK00027', needVoucher: false, canUpload: false
        }),
        ledger({
            id: 'XQ00027:goods', code: 'JK00027HK', kind: 'goods', bizType: '货款',
            demandCode: 'XQ00027', storeName: '五角场体验店', storeCode: 'ONS00004',
            payerName: '杭州鲜达贸易有限公司', payeeName: '冷丰供应链', amount: '49777.78',
            payWay: '线上支付', status: '已结款', time: '2026-11-02 09:40:18',
            payNo: 'FK00027', needVoucher: false, canUpload: false
        }),
        ledger({
            id: 'XQ00024:fee', code: 'JK00024FW', kind: 'fee', bizType: '服务费',
            demandCode: 'XQ00024', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '冷丰供应链', payeeName: '宁波海丰商业保理有限公司', amount: '1244.44',
            payWay: '线下转账', status: '已结款', time: '2025-12-18 17:08:26',
            payNo: 'FK00024', needVoucher: true, canUpload: false
        }),
        ledger({
            id: 'XQ00024:goods', code: 'JK00024HK', kind: 'goods', bizType: '货款',
            demandCode: 'XQ00024', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '杭州鲜达贸易有限公司', payeeName: '冷丰供应链', amount: '62222.22',
            payWay: '线下转账', status: '已结款', time: '2025-12-18 16:20:08',
            payNo: 'FK00024', needVoucher: true, canUpload: false
        }),
        ledger({
            id: 'XQ00016:fee', code: 'JK00016FW', kind: 'fee', bizType: '服务费',
            demandCode: 'XQ00016', storeName: '东城和平里生鲜店', storeCode: 'ONS00002',
            payerName: '冷丰供应链', payeeName: '宁波海丰商业保理有限公司', amount: '995.56',
            payWay: '线下转账', status: '待结款', time: '',
            payNo: 'FK00016', needVoucher: true, canUpload: true
        }),
        ledger({
            id: 'XQ00023:fee', code: 'JK00023FW', kind: 'fee', bizType: '服务费',
            demandCode: 'XQ00023', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '冷丰供应链', payeeName: '宁波海丰商业保理有限公司', amount: '1244.44',
            payWay: '线下转账', status: '待结款', time: '',
            payNo: 'FK00023', needVoucher: true, canUpload: true
        }),
        ledger({
            id: 'XQ00031:goods', code: 'JK00031HK', kind: 'goods', bizType: '货款',
            demandCode: 'XQ00031', storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            payerName: '杭州鲜达贸易有限公司', payeeName: '冷丰供应链', amount: '62222.22',
            payWay: '线下转账', status: '待结款', time: '',
            payNo: 'FK00031', needVoucher: true, canUpload: true
        })
    ];

    function abnormal(row) {
        return Object.assign({
            source: '当前台账',
            scene: '当前台账',
            handleStatus: '待处置',
            handleCount: 0,
            handleHandler: '',
            handleNote: '',
            handleMeasure: '',
            handleResult: '',
            handlePause: false,
            handleAt: '',
            firstHit: row.gradeSince || '',
            lastMiss: row.gradeSince || '—',
            progress: row.progress || '—',
            baseline: row.baseline || '静态基准 ¥168.00 · 12个月'
        }, row);
    }

    var ABNORMAL_ROWS = [
        abnormal({
            id: 'ledger:XQ00023', handleId: 'ledger:XQ00023',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            ledger: 'FK00023', demandCode: 'XQ00023', installmentName: '开业铺货日结',
            grade: '异常', streak: 3, arrearsDays: 3, arrears: '186.40',
            due: '1025.11', actual: '838.71', gap: '59641.29', progress: '¥59.91',
            gradeSince: '2026-11-20', firstHit: '2026-11-08',
            handleStatus: '处置中', handleCount: 2, handleHandler: '李强',
            alert: '西湖中心生鲜店 XQ00023 连续未付款 3 天，剩余付款额 ¥59641.29。'
        }),
        abnormal({
            id: 'ledger:XQ00024', handleId: 'ledger:XQ00024',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            ledger: 'FK00024', demandCode: 'XQ00024', installmentName: '开业铺货日结',
            grade: '异常', streak: 7, arrearsDays: 7, arrears: '412.80',
            due: '1687.26', actual: '1274.46', gap: '59205.54', progress: '¥42.18',
            gradeSince: '2025-12-22', firstHit: '2025-12-22',
            handleStatus: '待处置', handleCount: 1, handleHandler: '王丽',
            alert: '西湖中心生鲜店 XQ00024 连续未付款 7 天，剩余付款额 ¥59205.54。'
        }),
        abnormal({
            id: 'ledger:XQ00016', handleId: 'ledger:XQ00016',
            storeName: '东城和平里生鲜店', storeCode: 'ONS00002',
            ledger: 'FK00016', demandCode: 'XQ00016', installmentName: '门店形象日结',
            grade: '预警', streak: 3, arrearsDays: 1, arrears: '80.00',
            due: '1040.00', actual: '960.00', gap: '47424.00', progress: '¥68.40',
            baseline: '静态基准 ¥134.40 · 12个月',
            gradeSince: '2026-11-20', firstHit: '2026-11-18',
            handleStatus: '待处置', handleCount: 0,
            alert: '东城和平里生鲜店 XQ00016 连续未付款 3 天，日均付款低于静态基准。'
        }),
        abnormal({
            id: 'ledger:XQDB13', handleId: 'ledger:XQDB13',
            storeName: '拱墅运河生鲜店', storeCode: 'ONS00007',
            ledger: 'FKDB13', demandCode: 'XQDB13', installmentName: '金额阶梯日结示例',
            guaranteeOverlay: true,
            grade: '关注', streak: 0, arrearsDays: 3, arrears: '210.00',
            due: '560.00', actual: '350.00', gap: '7650.00', progress: '¥50.00',
            gradeSince: '2026-11-12', firstHit: '2026-11-12',
            handleStatus: '已关闭', handleCount: 1, handleHandler: '周倩',
            alert: '拱墅运河生鲜店 XQDB13 连续欠款 3 天，欠款 ¥210.00。'
        }),
        abnormal({
            id: 'sample:XQ00023:1', handleId: 'ledger:XQ00023',
            storeName: '西湖中心生鲜店', storeCode: 'ONS00001',
            ledger: 'FK00023', demandCode: 'XQ00023', installmentName: '开业铺货日结',
            source: '持续未付款样例', scene: '连续 3 天未付款',
            grade: '预警', streak: 3, arrearsDays: 0, arrears: '0.00',
            due: '180.00', actual: '0.00', gap: '60480.00', progress: '¥0.00',
            gradeSince: '2026-11-20', firstHit: '2026-11-18',
            handleStatus: '处置中', handleCount: 2, handleHandler: '李强',
            alert: '样例：连续 3 天未付款，进入预警。'
        })
    ];

    var ALERT_HISTORY = {
        XQ00023: [
            { start: '2026-11-20', end: '2026-11-22', grade: '异常', streak: 3, progress: '¥59.91', gap: '59641.29' },
            { start: '2026-11-08', end: '2026-11-19', grade: '预警', streak: 1, progress: '¥72.10', gap: '60104.77' }
        ],
        XQ00024: [
            { start: '2025-12-22', end: '2026-11-22', grade: '异常', streak: 7, progress: '¥42.18', gap: '59205.54' }
        ],
        XQ00016: [
            { start: '2026-11-20', end: '2026-11-22', grade: '预警', streak: 3, progress: '¥68.40', gap: '47424.00' },
            { start: '2026-11-18', end: '2026-11-19', grade: '关注', streak: 1, progress: '¥80.00', gap: '47504.00' }
        ],
        XQDB13: [
            { start: '2026-11-12', end: '2026-11-14', grade: '关注', streak: 0, progress: '¥70.00', gap: '7650.00' }
        ],
        XQDB03: [
            { start: '2026-11-11', end: '2026-11-12', grade: '异常', streak: 3, progress: '¥48.00', gap: '19520.00' }
        ]
    };

    function copy(list) {
        return (list || []).map(function (row) { return Object.assign({}, row); });
    }

    function payRows() {
        return copy(PAY_ROWS);
    }

    function dailyRows() {
        return copy(DAILY_ROWS);
    }

    function ledgerRows() {
        return copy(LEDGER_ROWS);
    }

    function abnormalRows() {
        return copy(ABNORMAL_ROWS);
    }

    function liveRows() {
        return PAY_ROWS.filter(function (row) { return row.fulfillPhase === '付款中' || row.status === '门店付款中'; }).map(function (row) {
            return {
                id: row.code,
                storeName: row.storeName,
                storeCode: row.storeCode,
                demandCode: row.code,
                ledger: row.ledger,
                guaranteeOverlay: !!row.guaranteeOverlay,
                streak: row.streak,
                arrears: row.arrears,
                arrearsDays: row.streak,
                due: row.fulfilledAmount,
                actual: row.fulfilledAmount,
                gap: row.fulfillGap,
                progress: row.fulfillProgress,
                baseline: row.fulfillBaseline,
                grade: row.riskGrade,
                alert: row.storeName + ' ' + row.code + ' 付款风险等级 ' + row.riskGrade
            };
        });
    }

    function payOf(code) {
        var key = String(code || '');
        var found = null;
        PAY_ROWS.forEach(function (row) {
            if (row.code === key || row.ledger === key) found = row;
        });
        return found ? Object.assign({}, found) : null;
    }

    function dailyOf(code) {
        var key = String(code || '');
        return DAILY_ROWS.filter(function (row) { return row.demandCode === key; }).map(function (row) {
            return Object.assign({}, row);
        });
    }

    function alertHistoryOf(code) {
        return copy(ALERT_HISTORY[code] || []);
    }

    function gradeOf(code) {
        var row = payOf(code);
        return row && row.riskGrade ? row.riskGrade : '—';
    }

    global.RbtDemoTables = {
        payRows: payRows,
        dailyRows: dailyRows,
        ledgerRows: ledgerRows,
        abnormalRows: abnormalRows,
        liveRows: liveRows,
        payOf: payOf,
        dailyOf: dailyOf,
        alertHistoryOf: alertHistoryOf,
        gradeOf: gradeOf
    };
})(window);
