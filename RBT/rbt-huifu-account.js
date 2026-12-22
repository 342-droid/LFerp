/* RBT 收付款账户：钱先进各方汇付商户号，提现才到银行卡。
   付款账户、收款账户按结算中心口径展示汇付商户号。 */
(function (global) {
    var ACCOUNTS = {
        '杭州鲜达贸易有限公司': { party: '杭州鲜达贸易有限公司', accountName: '杭州鲜达贸易有限公司', accountNo: '6666000219007101' },
        '上海冷链融资租赁有限公司': { party: '上海冷链融资租赁有限公司', accountName: '上海冷链融资租赁有限公司', accountNo: '6666000219007102' },
        '宁波海丰商业保理有限公司': { party: '宁波海丰商业保理有限公司', accountName: '宁波海丰商业保理有限公司', accountNo: '6666000219007103' },
        '冷丰供应链': { party: '冷丰供应链', accountName: '上海冷丰科技有限公司', accountNo: '6666000202016395' },
        /* 线上采购单的具体供应商已进件，收款账户就是汇付商户号。线下采购供应商不在这里。 */
        '上海鲜达供应链': { party: '上海鲜达供应链', accountName: '上海鲜达供应链', accountNo: '6666000219007201' },
        '浙北农产品合作社': { party: '浙北农产品合作社', accountName: '浙北农产品合作社', accountNo: '6666000219007202' },
        '上海冷丰科技有限公司': { party: '上海冷丰科技有限公司', accountName: '上海冷丰科技有限公司', accountNo: '6666000202016395' },
        '冷丰': { party: '冷丰', accountName: '上海冷丰科技有限公司', accountNo: '6666000202016395' }
    };
    /* 结算账户是进件绑定的银行卡，提现到账用。充值页在汇付商户号下面同时列出。 */
    var SETTLE_ACCOUNTS = {
        '杭州鲜达贸易有限公司': { accountName: '杭州鲜达贸易有限公司', bankName: '杭州银行', accountNo: '6230610210001001007' },
        '上海冷链融资租赁有限公司': { accountName: '上海冷链融资租赁有限公司', bankName: '浦发银行', accountNo: '6217920210001002008' },
        '宁波海丰商业保理有限公司': { accountName: '宁波海丰商业保理有限公司', bankName: '工商银行', accountNo: '6222080210001003009' }
    };

    function blank(value) {
        return value == null || String(value).trim() === '' || String(value).trim() === '—';
    }

    function ofParty(name) {
        var key = String(name || '').trim();
        if (key && ACCOUNTS[key]) return Object.assign({}, ACCOUNTS[key]);
        return { party: key, accountName: '', accountNo: '' };
    }

    function settleOf(name) {
        var key = String(name || '').trim();
        if (key && SETTLE_ACCOUNTS[key]) return Object.assign({}, SETTLE_ACCOUNTS[key]);
        return { accountName: '', bankName: '', accountNo: '' };
    }

    function ofStore(storeCode) {
        var api = global.RbtStoreData;
        var store = api && typeof api.get === 'function' ? api.get(storeCode) : null;
        var onboard = store && store.onboard ? store.onboard : null;
        var no = onboard && !blank(onboard.merchantNo) ? String(onboard.merchantNo) : '';
        var name = (store && (store.subjectName || store.name)) || '';
        return {
            party: name,
            accountName: (onboard && onboard.receiptName && onboard.receiptName !== '—' ? onboard.receiptName : name) || '',
            accountNo: no
        };
    }

    global.RbtHuifuAccount = {
        ofParty: ofParty,
        ofStore: ofStore,
        settleOf: settleOf
    };
})(window);
