/**
 * 门店钱包演示数据（H5 钱包 / 进货收银台 / PC 门店档案共用）
 * 余额账户资金规则：
 * - 货款：不可提现，仅用于门店进货支付
 * - 可提款：当前可发起提现的资金（入账即可提，不含货款、不含在途）
 * - 在途：提现已发起、待 T+1 到账的资金，不可再提、不可进货
 * - 支出口径：账户=对手方；付款方式=出款钱包（二者不可相同）
 * - 售后/责任类扣款：账户=平台；付款方式可为余额账户或保证金账户
 * - 佣金回退 / 进货支付：付款方式=余额账户；不扣货款
 * - 进货支付底层扣款顺序：货款 → 余额(可提现) → 支付宝/微信
 * - 未确认账单、收入异议只占用可提现，不占用进货
 * - 冲减只扣这笔收入自己的冻结；不够则整笔不成
 * - 手动调账不能动已冻结金额
 * 同一商户号下门店与贸易商复用资金时：资金池同一套，应收应付、核销、红冲按归属方记账，各端只看自己的账本。当前演示两套钱包尚未并池。
 * - 混合支付：先冻结积分+余额，先验三方回调，再解冻划拨余额、扣减积分
 * - 保证金补缴出双分录：余额账户支出 + 保证金账户划拨入账
 */
(function (global) {
  var STORAGE_KEY = 'lf_store_wallet_demo_v27';
  /* 演示商户（供应商全称，展示时经档案取别名）：收入·佣金结算 / 支出·佣金回退 */
  var DEMO_MERCHANT_SHORT = '冷丰优选供应链';
  /* 零售：售后/责任类扣款（余额账户付款）/ 佣金回退 —— 不扣货款，扣余额剩余层 */
  var NON_GOODS_BALANCE_EXPENSE = {
    售后赔付: true,
    '售后/责任类扣款': true,
    佣金回退: true
  };

  var DEFAULT = {
    storeName: '悠悠生鲜超市',
    merchantNo: 'LF-QT-26080001',
    balancePayStatus: '已开通',
    ruleSnapshot: { D: 2000, L: 8000, version: '加盟资金规则-v2026.07' },
    depositRequired: 2000,
    depositActual: 2000,
    /* 余额 = 货款 + 可提现 + 在途。未确认账单和收入异议只压可提现，不压进货。 */
    goodsQuota: 6000,
    /* 货款已缴（累计入货款层，消费不减少）；需补 = 应缴 - 已缴 */
    goodsQuotaPaid: 8000,
    goodsQuotaRequired: 8000,
    withdrawable: 3000,
    /* 提现已发起、待 T+1 到账（不可再提、不可进货） */
    pending: 1000,
    /* 混合支付冻结占用（演示） */
    frozenGoodsQuota: 0,
    frozenWithdrawable: 0,
    frozenPending: 0,
    /* 对账收入异议冻结：不进可提现，异议处理完毕后清零 */
    disputeFrozen: 0,
    /* 未确认对账单占用的可提现。确认对账单后清零，不并进异议冻结 */
    billFrozen: 0,
    freezeRecord: null,
    commissionTotal: 3260.5,
    /* 已完成首次充值（含保证金划拨） */
    firstRechargeDone: true,
    /* 已禁用门店完成保证金解冻后：缺口补齐 / 缺口禁提 均无效 */
    depositGapFillSuppressed: false,
    /* 充值额度：单笔 5000 / 单日 5 万 */
    rechargeSingleLimit: 5000,
    rechargeDailyLimit: 50000,
    rechargeDailyUsed: 0,
    rechargeDailyDate: '',
    /* 门店汇付开户对公结算账户（提现到账） */
    settleAccount: {
      settleType: '对公',
      accountName: '悠悠生鲜超市',
      bankName: '中国建设银行',
      bankBranch: '杭州西湖支行',
      cardNo: '33050161663700000992',
      cardTail: '0992',
      arriveTip: '汇付开户对公账户，提现后预计 T+1 到账'
    }
  };

  function round2(n) {
    return Math.round(Number(n) * 100) / 100;
  }

  /** 支付方式仅：支付宝 / 微信 / 银行名称(卡号后四位) */
  function formatPayMethod(channel, settle, meta) {
    var ch = String(channel || '').trim();
    if (ch === '支付宝' || ch === '微信') return ch;
    if (meta && meta.methodId === 'alipay') return '支付宝';
    if (meta && meta.methodId === 'wechat') return '微信';
    var s = settle || {};
    var bank = String(s.bankName || (meta && meta.bankName) || '').trim();
    var tail = String(s.cardTail || (meta && meta.bankTail) || '').trim();
    if (bank && tail) return bank + '(' + tail + ')';
    if (bank) return bank;
    if (ch && ch !== '对公账户' && ch !== '对公') return ch;
    return '—';
  }

  /** 保证金补缴双分录：余额账户支出 + 保证金账户划拨入账 */
  function pushDepositFillPair(d, spec) {
    var amt = round2((spec && spec.amount) || 0);
    if (!(amt > 0) || !d || !Array.isArray(d.ledgers)) return;
    var now = (spec && spec.time) || formatNow();
    var bizNo = (spec && spec.bizNo) || '';
    var channelNo = (spec && spec.channelNo) || '';
    var idBase = (spec && spec.idBase) || String(Date.now());
    d.ledgers.unshift({
      id: (spec && spec.idIn) || 'DF' + idBase + 'I',
      time: now,
      type: '保证金补齐',
      dir: 'lock',
      amount: amt,
      account: '保证金',
      bizNo: bizNo,
      channelNo: channelNo,
      payMethod: '余额账户',
      remark: (spec && spec.remarkIn) || '从余额账户划入补缴保证金'
    });
    d.ledgers.unshift({
      id: (spec && spec.idOut) || 'DF' + idBase + 'O',
      time: now,
      type: '保证金补齐',
      dir: 'out',
      amount: amt,
      account: '余额',
      bizNo: bizNo,
      channelNo: channelNo,
      payMethod: '保证金账户',
      remark: (spec && spec.remarkOut) || '从余额账户划出补缴保证金'
    });
  }

  function demoAdjustAsset(file) {
    var rel = 'assets/demo/store-adjust/' + file;
    if (typeof window !== 'undefined' && window.wmsPath && typeof window.wmsPath.asset === 'function') {
      return window.wmsPath.asset(rel);
    }
    return '../' + rel;
  }

  function demoAdjustMedia(items) {
    return (items || []).map(function (it) {
      return {
        kind: it.kind === 'video' ? 'video' : 'image',
        name: it.name,
        url: demoAdjustAsset(it.file),
        size: Number(it.size || 0)
      };
    });
  }

  /** 演示用手动调账：带备注、图片、视频，列表新在前靠发生时间排 */
  function demoManualAdjustLedgers() {
    return [
      {
        id: 'ADJ-DEMO-01',
        time: '2026-09-10 16:28:41',
        type: '其他(手工补录)',
        dir: 'in',
        amount: 500,
        account: '余额账户',
        bizNo: 'ADJ-20260910-01',
        channelNo: '',
        payMethod: '平台基本户',
        operator: '超级管理员 / admin',
        manualAdjust: true,
        remark: '手工补录一笔入账，已与门店核对到账凭证。',
        media: demoAdjustMedia([
          { kind: 'image', name: '到账回单.png', file: 'voucher-recharge.png', size: 503 },
          { kind: 'image', name: '银行回执.png', file: 'voucher-bank.png', size: 291 },
          { kind: 'video', name: '沟通说明.mp4', file: 'adjust-note.mp4', size: 1128375 }
        ])
      },
      {
        id: 'ADJ-DEMO-02',
        time: '2026-09-10 11:06:12',
        type: '充值',
        dir: 'in',
        amount: 800,
        account: '余额账户',
        bizNo: 'ADJ-20260910-02',
        channelNo: '',
        payMethod: '平台基本户',
        operator: '李运营 / liyunying',
        manualAdjust: true,
        remark: '对公转账凭证已核对，补记平台基本户充值。',
        media: demoAdjustMedia([
          { kind: 'image', name: '充值凭证.png', file: 'voucher-recharge.png', size: 503 },
          { kind: 'image', name: '到账截图.png', file: 'voucher-bank.png', size: 291 },
          { kind: 'image', name: '核对备注.png', file: 'voucher-deposit.png', size: 359 }
        ])
      },
      {
        id: 'ADJ-DEMO-03',
        time: '2026-09-09 15:42:08',
        type: '保证金入账',
        dir: 'in',
        amount: 300,
        account: '保证金账户',
        bizNo: 'ADJ-20260909-03',
        channelNo: '',
        payMethod: '平台基本户',
        operator: '超级管理员 / admin',
        manualAdjust: true,
        remark: '新店保证金入账，附件为汇款回单。',
        media: demoAdjustMedia([
          { kind: 'image', name: '保证金回单.png', file: 'voucher-deposit.png', size: 359 },
          { kind: 'image', name: '银行回执.png', file: 'voucher-bank.png', size: 291 }
        ])
      },
      {
        id: 'ADJ-DEMO-04',
        time: '2026-09-08 09:18:33',
        type: '售后/责任类扣款',
        dir: 'out',
        amount: 150,
        account: '余额账户',
        bizNo: 'ADJ-20260908-04',
        channelNo: '',
        payMethod: '平台基本户',
        operator: '李运营 / liyunying',
        manualAdjust: true,
        remark: '客诉破损赔付，现场照片与沟通录像已附。',
        media: demoAdjustMedia([
          { kind: 'image', name: '破损现场.png', file: 'photo-damage.png', size: 286 },
          { kind: 'video', name: '沟通录像.mp4', file: 'adjust-note.mp4', size: 1128375 }
        ])
      }
    ];
  }

  function defaultLedgers() {
    /* 首次充值 10000→余额，再自动划拨 2000 至保证金（出账+入账） */
    return demoManualAdjustLedgers().concat([
      {
        id: 'L001-A',
        time: '2026-07-28 10:12:03',
        type: '首次充值',
        dir: 'in',
        amount: 10000,
        account: '余额',
        bizNo: 'FI-20260728-001',
        channelNo: 'HF-IN-8899001',
        payMethod: '中国建设银行(0992)',
        bankName: '中国建设银行',
        bankTail: '0992',
        remark: '首次充值 10000 至余额账户'
      },
      {
        id: 'L001-B',
        time: '2026-07-28 10:12:04',
        type: '售后/责任类扣款',
        dir: 'out',
        amount: 2000,
        account: '平台',
        bizNo: 'FI-20260728-001',
        channelNo: 'HF-IN-8899001',
        payMethod: '余额账户',
        remark: '售后/责任类扣款·账户平台·余额账户付款 2000'
      },
      {
        id: 'L001-C',
        time: '2026-07-28 10:12:04',
        type: '保证金划拨入账',
        dir: 'in',
        amount: 2000,
        account: '保证金',
        bizNo: 'FI-20260728-001',
        channelNo: 'HF-IN-8899001',
        payMethod: '余额账户',
        remark: '保证金划拨入账 2000（不可提现）'
      },
      {
        /* 进货支出：账户=平台，付款方式=余额账户；仅记钱包变动 */
        id: 'L004',
        time: '2026-07-30 14:22:11',
        type: '余额支付',
        dir: 'out',
        amount: 3000,
        account: '平台',
        bizNo: 'PO-20260730-8821',
        channelNo: 'BAL-DELAY-3001',
        payMethod: '余额账户',
        remark: '进货支付·账户平台·余额账户付款（仅记钱包变动）'
      },
      {
        id: 'L004B',
        time: '2026-08-04 15:36:22',
        type: '余额支付',
        dir: 'out',
        amount: 240,
        account: '平台',
        bizNo: 'PO-20260804-6612',
        channelNo: 'BAL-DELAY-6612',
        payMethod: '余额账户',
        remark: '进货混合支付·钱包腿¥240·账户平台（三方渠道腿不记入）'
      },
      {
        /* 支付失败：整笔流水状态失败，未入账（收入无「支付退回」） */
        id: 'L005',
        time: '2026-07-31 11:08:20',
        type: '充值',
        dir: 'in',
        amount: 500,
        account: '余额',
        bizNo: 'CZ-20260731-12',
        channelNo: 'HF-FAIL-12',
        payMethod: '微信',
        ledgerStatus: '失败',
        remark: '充值失败·通道未到账，资金未入账'
      },
      {
        id: 'L006',
        time: '2026-08-01 09:18:44',
        type: '平台佣金',
        dir: 'in',
        amount: 860.5,
        account: '余额',
        bizNo: 'CM-20260801-1102',
        channelNo: 'SPLIT-1102',
        payMethod: DEMO_MERCHANT_SHORT,
        thawStatus: 'ready',
        settleTag: '已入账',
        remark: '零售订单佣金结算·来自商户' + DEMO_MERCHANT_SHORT + '（计入可提现）'
      },
      {
        id: 'L007',
        time: '2026-08-01 16:05:02',
        type: '充值',
        dir: 'in',
        amount: 1000,
        account: '余额',
        bizNo: 'CZ-20260801-55',
        channelNo: 'WX-PAY-77881',
        payMethod: '微信',
        thawStatus: 'ready',
        remark: '门店后续充值（计入可提现；有缺口时先补保证金）'
      },
      {
        id: 'L007B',
        time: '2026-08-03 14:22:08',
        type: '平台佣金',
        dir: 'in',
        amount: 320,
        account: '余额',
        bizNo: 'CM-20260803-3301',
        channelNo: 'SPLIT-3301',
        payMethod: DEMO_MERCHANT_SHORT,
        thawStatus: 'ready',
        settleTag: '已入账',
        remark: '当日佣金结算·来自商户' + DEMO_MERCHANT_SHORT + '（计入可提现）'
      },
      {
        /* 售后/责任类扣款：账户=平台，付款方式=余额账户 */
        id: 'L008',
        time: '2026-08-02 11:30:18',
        type: '售后/责任类扣款',
        dir: 'out',
        amount: 200,
        account: '平台',
        bizNo: 'AS-20260802-09',
        channelNo: 'ADJ-09',
        payMethod: '余额账户',
        settleTag: '已入账',
        remark: '售后/责任类扣款·账户平台·余额账户付款（不扣货款）'
      },
      {
        /* 售后/责任类扣款：账户=平台，付款方式=保证金账户 */
        id: 'L009',
        time: '2026-08-02 14:05:00',
        type: '售后/责任类扣款',
        dir: 'out',
        amount: 300,
        account: '平台',
        bizNo: 'DP-OUT-20260802-12',
        channelNo: 'ADJ-12',
        payMethod: '保证金账户',
        settleTag: '已入账',
        remark: '售后/责任类扣款·账户平台·保证金账户付款'
      },
      {
        /* 佣金回退：账户=商户，付款方式=余额账户 */
        id: 'L010',
        time: '2026-08-02 15:10:00',
        type: '佣金回退',
        dir: 'out',
        amount: 120,
        account: DEMO_MERCHANT_SHORT,
        bizNo: 'CM-R-20260802-03',
        channelNo: 'SPLIT-R-03',
        payMethod: '余额账户',
        settleTag: '已入账',
        remark: '从余额账户将佣金回退给' + DEMO_MERCHANT_SHORT + '（不扣货款）'
      },
      {
        id: 'L011',
        time: '2026-08-02 18:40:00',
        type: '平台佣金',
        dir: 'in',
        amount: 400,
        account: '余额',
        bizNo: 'CM-20260802-2201',
        channelNo: 'SPLIT-2201',
        payMethod: DEMO_MERCHANT_SHORT,
        settleTag: '已入账',
        remark: '佣金结算入账优先补齐保证金缺口 300，剩余进可提现'
      },
      {
        id: 'L012-OUT',
        time: '2026-08-02 18:40:00',
        type: '保证金补齐',
        dir: 'out',
        amount: 300,
        account: '余额',
        bizNo: 'CM-20260802-2201',
        channelNo: 'FILL-300',
        payMethod: '保证金账户',
        remark: '从余额账户划出补缴保证金缺口 300'
      },
      {
        id: 'L012',
        time: '2026-08-02 18:40:00',
        type: '保证金补齐',
        dir: 'lock',
        amount: 300,
        account: '保证金',
        bizNo: 'CM-20260802-2201',
        channelNo: 'FILL-300',
        payMethod: '余额账户',
        remark: '平台佣金入账自动补齐保证金缺口'
      },
      {
        /* 提现：账户=银行(后四位)，付款方式=余额账户（出款钱包） */
        id: 'L013',
        time: '2026-08-02 20:05:33',
        type: '提现申请',
        dir: 'out',
        amount: 1000,
        account: '中国建设银行(0992)',
        bizNo: 'WD-20260802-01',
        channelNo: 'WD-PEND-01',
        payMethod: '余额账户',
        bankName: '中国建设银行',
        bankTail: '0992',
        ledgerStatus: '处理中',
        withdrawStatus: 'pending',
        remark: '从余额账户提现至中国建设银行(0992)，计入在途，预计 T+1 到账'
      },
      {
        id: 'L014',
        time: '2026-08-03 09:12:00',
        type: '提现申请',
        dir: 'out',
        amount: 150,
        account: '中国建设银行(0992)',
        bizNo: 'WD-20260803-02',
        channelNo: 'WD-FAIL-02',
        payMethod: '余额账户',
        bankName: '中国建设银行',
        bankTail: '0992',
        ledgerStatus: '失败',
        withdrawStatus: 'failed',
        remark: '提现失败·银行退回，资金未生效'
      },
      {
        /* 提现一经发起不可撤销；状态仅：成功 / 处理中 / 失败 */
        id: 'L015',
        time: '2026-08-03 11:40:18',
        type: '提现申请',
        dir: 'out',
        amount: 80,
        account: '中国建设银行(0992)',
        bizNo: 'WD-20260803-03',
        channelNo: 'WD-OK-03',
        payMethod: '余额账户',
        bankName: '中国建设银行',
        bankTail: '0992',
        ledgerStatus: '成功',
        withdrawStatus: 'success',
        remark: '从余额账户提现成功·已到账中国建设银行(0992)'
      },
      {
        /* 收入·退款：原路退回钱包的金额计入账户明细 */
        id: 'L016',
        time: '2026-08-04 11:08:40',
        type: '退款',
        dir: 'in',
        amount: 180,
        account: '余额',
        bizNo: 'RF-20260804-8821',
        channelNo: 'RF-WALLET-8821',
        payMethod: '平台',
        thawStatus: 'ready',
        remark: '进货订单退款·由平台退回钱包（计入可提现）'
      },
      {
        id: 'L017',
        time: '2026-08-05 09:42:15',
        type: '退款',
        dir: 'in',
        amount: 96.5,
        account: '余额',
        bizNo: 'RF-20260805-1108',
        channelNo: 'RF-WALLET-1108',
        payMethod: '平台',
        thawStatus: 'ready',
        remark: '进货售后仅退款·由平台退回钱包（计入可提现）'
      },
      {
        id: 'L018',
        time: '2026-12-06 18:20:00',
        type: '平台佣金',
        dir: 'in',
        amount: 186.4,
        account: '余额',
        bizNo: 'CM-20261206-8810',
        channelNo: '',
        payMethod: DEMO_MERCHANT_SHORT,
        settleTag: '待结款',
        remark: '已生成结算单，打款前为待结款，金额已锁定可统计'
      },
      {
        id: 'L019',
        time: '2026-12-07 09:10:00',
        type: '平台佣金',
        dir: 'in',
        amount: 428.6,
        account: '余额',
        bizNo: 'CM-20261207-1028',
        channelNo: 'SPLIT-1028',
        payMethod: DEMO_MERCHANT_SHORT,
        settleTag: '已入账',
        remark: '零售订单佣金已入账'
      }
    ]);
  }

  function ensureSettleTags(parsed) {
    if (!parsed || !Array.isArray(parsed.ledgers)) return false;
    var changed = false;
    parsed.ledgers.forEach(function (row) {
      if (!row) return;
      if (row.id === 'L018' || row.settleTag === '待结算') {
        if (row.settleTag !== '待结款') {
          row.settleTag = '待结款';
          row.remark = '已生成结算单，打款前为待结款，金额已锁定可统计';
          changed = true;
        }
        return;
      }
      if (row.settleTag) return;
      var type = row.type || '';
      if (type === '平台佣金' || type === '佣金入账' || type === '订单佣金' || type === '佣金结算') {
        row.settleTag = '已入账';
        changed = true;
      } else if (type === '售后/责任类扣款' || type === '佣金回退' || type === '售后赔付') {
        row.settleTag = '已入账';
        changed = true;
      }
    });
    if (!parsed.ledgers.some(function (row) { return row && row.id === 'L019'; })) {
      parsed.ledgers.unshift({
        id: 'L019',
        time: '2026-12-07 09:10:00',
        type: '平台佣金',
        dir: 'in',
        amount: 428.6,
        account: '余额',
        bizNo: 'CM-20261207-1028',
        channelNo: 'SPLIT-1028',
        payMethod: DEMO_MERCHANT_SHORT,
        settleTag: '已入账',
        remark: '零售订单佣金已入账'
      });
      changed = true;
    }
    if (!parsed.ledgers.some(function (row) { return row && row.id === 'L018'; })) {
      parsed.ledgers.unshift({
        id: 'L018',
        time: '2026-12-06 18:20:00',
        type: '平台佣金',
        dir: 'in',
        amount: 186.4,
        account: '余额',
        bizNo: 'CM-20261206-8810',
        channelNo: '',
        payMethod: DEMO_MERCHANT_SHORT,
        settleTag: '待结款',
        remark: '已生成结算单，打款前为待结款，金额已锁定可统计'
      });
      changed = true;
    }
    return changed;
  }

  /** 已打开过的原型里，这一笔演示调账改成手工补录。 */
  function migrateDemoAdjustCopy(parsed) {
    var changed = false;
    (parsed.ledgers || []).forEach(function (row) {
      if (!row || row.id !== 'ADJ-DEMO-01') return;
      var type = String(row.type || '');
      var remark = String(row.remark || '');
      if (type.indexOf('店庆') === -1 && remark.indexOf('店庆') === -1) return;
      row.type = '其他(手工补录)';
      row.remark = '手工补录一笔入账，已与门店核对到账凭证。';
      (row.media || []).forEach(function (item) {
        if (item && String(item.name || '').indexOf('店庆') !== -1) item.name = '到账回单.png';
      });
      changed = true;
    });
    return changed;
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          /* 原型迭代：旧缓存缺新流水类型时重置演示台账 */
          if (!Array.isArray(parsed.ledgers) || parsed.ledgers.length < 8) {
            parsed.ledgers = defaultLedgers();
            parsed.depositActual = DEFAULT.depositActual;
            parsed.goodsQuota = DEFAULT.goodsQuota;
            parsed.withdrawable = DEFAULT.withdrawable;
            parsed.pending = DEFAULT.pending;
            parsed.commissionTotal = DEFAULT.commissionTotal;
            save(parsed);
          }
          if (ensureSettleTags(parsed)) save(parsed);
          if (migrateDemoAdjustCopy(parsed)) save(parsed);
          if (migrateDisputeLedgers(parsed)) save(parsed);
          return Object.assign({}, DEFAULT, parsed);
        }
      }
    } catch (e) {
      /* ignore */
    }
    var fresh = Object.assign({}, DEFAULT, { ledgers: defaultLedgers() });
    save(fresh);
    return fresh;
  }

  /** 手动调账附件 blob/dataURL 不落盘，仅本页会话内回显缩略图 */
  var LEDGER_MEDIA_MEMO = {};

  function memoLedgerMedia(id, media) {
    if (id) LEDGER_MEDIA_MEMO[id] = Array.isArray(media) ? media.slice() : [];
  }

  function persistableMedia(list) {
    return (list || []).map(function (m) {
      return {
        kind: m.kind === 'video' ? 'video' : 'image',
        name: String((m && m.name) || ''),
        size: Number((m && m.size) || 0)
      };
    });
  }

  function withMemoMedia(ledgers) {
    return (ledgers || []).map(function (row) {
      var memo = LEDGER_MEDIA_MEMO[row.id];
      if (memo && memo.length) return Object.assign({}, row, { media: memo });
      return row;
    });
  }

  function save(data) {
    try {
      var clone = JSON.parse(
        JSON.stringify(data, function (key, val) {
          if (key === 'url' && typeof val === 'string' && /^(blob:|data:)/i.test(val)) {
            return '';
          }
          return val;
        })
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clone));
    } catch (e) {
      /* ignore */
    }
  }

  function isStoreServiceDisabled(meta) {
    meta = meta || {};
    try {
      var session = JSON.parse(localStorage.getItem('sa_live_promo_session_v1') || '{}') || {};
      var wallet = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
      var params = new URLSearchParams(global.location ? global.location.search || '' : '');
      var id = meta.storeId || params.get('storeId') || session.storeId || wallet.storeId || '';
      var name = meta.storeName || wallet.storeName || DEFAULT.storeName;
      var map = JSON.parse(localStorage.getItem('lferp_store_disabled_v1') || '{}') || {};
      return !!((map[id] && map[id].disabled) || (map[name] && map[name].disabled));
    } catch (e) { return false; }
  }

  function snapshot(data) {
    var d = data || load();
    var gap = round2(Math.max(0, d.depositRequired - d.depositActual));
    var pending = round2(d.pending || 0);
    var fq = round2(d.frozenGoodsQuota || 0);
    var fw = round2(d.frozenWithdrawable || 0);
    var fp = round2(d.frozenPending || 0);
    var dw = round2(d.disputeFrozen || 0);
    var bf = round2(d.billFrozen || 0);
    var goodsQuota = round2(Math.max(0, Number(d.goodsQuota || 0) - fq));
    /* 支付冻结占用可提现。未确认账单、收入异议只再压提现，不压进货、不压账面余额。 */
    var withdrawableBook = round2(Math.max(0, Number(d.withdrawable || 0) - fw));
    var withdrawable = round2(Math.max(0, withdrawableBook - dw - bf));
    var pendingAvail = round2(Math.max(0, pending - fp));
    /* 余额含在途（资金仍在钱包）；进货不含在途，也不扣未确认账单和收入异议 */
    var restockAvailable = isStoreServiceDisabled() ? 0 : round2(goodsQuota + withdrawableBook);
    var available = round2(goodsQuota + withdrawableBook + pendingAvail);
    var settle = Object.assign({}, DEFAULT.settleAccount, d.settleAccount || {});
    return {
      storeName: d.storeName,
      merchantNo: d.merchantNo,
      balancePayStatus: d.balancePayStatus,
      ruleSnapshot: d.ruleSnapshot,
      depositRequired: d.depositRequired,
      depositActual: d.depositActual,
      depositGap: gap,
      depositGapFillSuppressed: !!d.depositGapFillSuppressed,
      goodsQuota: goodsQuota,
      goodsQuotaPaid: round2(d.goodsQuotaPaid != null ? d.goodsQuotaPaid : goodsQuota),
      goodsQuotaRequired: round2(
        d.goodsQuotaRequired != null ? d.goodsQuotaRequired : d.ruleSnapshot && d.ruleSnapshot.L
      ),
      goodsNeedFill: round2(
        Math.max(
          0,
          Number(d.goodsQuotaRequired != null ? d.goodsQuotaRequired : 0) -
            Number(d.goodsQuotaPaid != null ? d.goodsQuotaPaid : goodsQuota)
        )
      ),
      withdrawable: withdrawable,
      available: available,
      restockAvailable: restockAvailable,
      pending: pendingAvail,
      inTransit: pendingAvail,
      frozenAmount: round2(fq + fw + fp + dw + bf),
      disputeFrozen: dw,
      billFrozen: bf,
      freezeRecord: d.freezeRecord || null,
      /* 货款不可提现，仅可用于门店进货 */
      goodsQuotaWithdrawable: 0,
      commissionTotal: round2(d.commissionTotal || 0),
      rechargeSingleLimit: Number(d.rechargeSingleLimit || DEFAULT.rechargeSingleLimit),
      rechargeDailyLimit: Number(d.rechargeDailyLimit || DEFAULT.rechargeDailyLimit),
      rechargeDailyRemain: rechargeDailyRemain(d),
      settleAccount: settle,
      ledgers: withMemoMedia((d.ledgers || []).slice())
    };
  }

  function formatNow() {
    var t = new Date();
    function p(n) {
      return n < 10 ? '0' + n : String(n);
    }
    return (
      t.getFullYear() +
      '-' +
      p(t.getMonth() + 1) +
      '-' +
      p(t.getDate()) +
      ' ' +
      p(t.getHours()) +
      ':' +
      p(t.getMinutes()) +
      ':' +
      p(t.getSeconds())
    );
  }

  function todayKey() {
    var t = new Date();
    function p(n) {
      return n < 10 ? '0' + n : String(n);
    }
    return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate());
  }

  function normalizeRechargeDaily(d) {
    var day = todayKey();
    if (d.rechargeDailyDate !== day) {
      d.rechargeDailyDate = day;
      d.rechargeDailyUsed = 0;
    }
    if (d.rechargeSingleLimit == null) d.rechargeSingleLimit = DEFAULT.rechargeSingleLimit;
    if (d.rechargeDailyLimit == null) d.rechargeDailyLimit = DEFAULT.rechargeDailyLimit;
    return d;
  }

  function rechargeDailyRemain(data) {
    var d = data || load();
    var day = todayKey();
    var used = d.rechargeDailyDate === day ? Number(d.rechargeDailyUsed || 0) : 0;
    var limit = Number(
      d.rechargeDailyLimit != null ? d.rechargeDailyLimit : DEFAULT.rechargeDailyLimit
    );
    return round2(Math.max(0, limit - used));
  }

  /** 充值演示：优先补齐保证金缺口，其余进可提现（入账即可提）。停用后仍可充值／提现（【940】）。 */
  function applyRecharge(amount, meta) {
    var amt = round2(amount);
    var d = normalizeRechargeDaily(load());
    var singleLimit = Number(d.rechargeSingleLimit || 5000);
    var dailyRemain = rechargeDailyRemain(d);
    if (!(amt > 0)) {
      return { ok: false, message: '请输入正确的充值金额', snapshot: snapshot(d), filledGap: 0, toPending: 0 };
    }
    if (amt > singleLimit + 0.001) {
      return {
        ok: false,
        message: '单笔最高可充值¥' + singleLimit,
        snapshot: snapshot(d),
        filledGap: 0,
        toPending: 0
      };
    }
    if (amt > dailyRemain + 0.001) {
      return {
        ok: false,
        message: '超过单日剩余额度¥' + dailyRemain.toFixed(2),
        snapshot: snapshot(d),
        filledGap: 0,
        toPending: 0
      };
    }
    var channel = (meta && (meta.channel || meta.bankName)) || '对公账户';
    var settle = Object.assign({}, DEFAULT.settleAccount, d.settleAccount || {});
    var payMethod = formatPayMethod(channel, settle, meta);
    var gapSuppressed = !!d.depositGapFillSuppressed;
    var gap = gapSuppressed
      ? 0
      : round2(Math.max(0, d.depositRequired - d.depositActual));
    var fill = Math.min(gap, amt);
    var rest = round2(amt - fill);
    var bizNo = 'CZ-' + Date.now().toString().slice(-8);
    var channelNo = 'RC-' + Date.now().toString().slice(-6);
    var now = formatNow();
    d.rechargeDailyUsed = round2(Number(d.rechargeDailyUsed || 0) + amt);

    /* 首次充值：全额入余额 → 自动划拨保证金（出账+入账）→ 剩余计入货款 */
    if (!d.firstRechargeDone) {
      d.firstRechargeDone = true;
      if (fill > 0) {
        d.depositActual = round2(d.depositActual + fill);
        d.ledgers.unshift({
          id: 'R' + Date.now() + 'C',
          time: now,
          type: '保证金划拨入账',
          dir: 'in',
          amount: fill,
          account: '保证金',
          bizNo: bizNo,
          channelNo: channelNo,
          payMethod: '余额账户',
          remark: '保证金划拨入账 ' + fill + '（不可提现）'
        });
        d.ledgers.unshift({
          id: 'R' + Date.now() + 'B',
          time: now,
          type: '售后/责任类扣款',
          dir: 'out',
          amount: fill,
          account: '平台',
          bizNo: bizNo,
          channelNo: channelNo,
          payMethod: '余额账户',
          remark: '售后/责任类扣款·账户平台·余额账户付款 ' + fill
        });
      }
      d.ledgers.unshift({
        id: 'R' + Date.now() + 'A',
        time: now,
        type: '首次充值',
        dir: 'in',
        amount: amt,
        account: '余额',
        bizNo: bizNo,
        channelNo: channelNo,
        bankName: settle.bankName,
        bankTail: settle.cardTail,
        channel: channel,
        payMethod: payMethod,
        remark: '首次充值 ' + amt + ' 至余额账户'
      });
      if (rest > 0) {
        d.goodsQuota = round2((d.goodsQuota || 0) + rest);
        d.goodsQuotaPaid = round2(Number(d.goodsQuotaPaid || 0) + rest);
        if (d.goodsQuotaRequired == null) d.goodsQuotaRequired = rest;
      }
      save(d);
      return {
        ok: true,
        snapshot: snapshot(d),
        filledGap: fill,
        toPending: 0,
        toGoodsQuota: rest,
        firstRecharge: true
      };
    }

    /* 后续充值：正常门店有缺口先补齐；已禁用已解冻则不补缺口，全额进可提现 */
    if (fill > 0) {
      d.depositActual = round2(d.depositActual + fill);
      pushDepositFillPair(d, {
        amount: fill,
        time: now,
        bizNo: bizNo,
        channelNo: 'RC-FILL-' + Date.now().toString().slice(-4),
        idBase: String(Date.now()),
        remarkIn: '充值优先从余额账户补齐保证金缺口',
        remarkOut: '充值入账后从余额账户划出补缴保证金缺口'
      });
    }
    if (amt > 0 && (rest > 0 || fill > 0)) {
      if (rest > 0) d.withdrawable = round2((d.withdrawable || 0) + rest);
      d.ledgers.unshift({
        id: 'R' + Date.now(),
        time: now,
        type: '充值',
        dir: 'in',
        amount: amt,
        account: '余额',
        bizNo: bizNo,
        channelNo: channelNo,
        bankName: settle.bankName,
        bankTail: settle.cardTail,
        channel: channel,
        payMethod: payMethod,
        thawStatus: 'ready',
        remark: gapSuppressed
          ? payMethod + '充值·已禁用已解冻不补保证金·计入可提现'
          : fill > 0
            ? payMethod + '充值 ' + amt + '·其中补缴保证金 ' + fill + '·剩余计入可提现'
            : payMethod + '充值·计入可提现'
      });
    }
    save(d);
    return {
      ok: true,
      snapshot: snapshot(d),
      filledGap: fill,
      toPending: 0,
      toWithdrawable: rest
    };
  }

  /** 提现演示：可提现划入在途，T+1 到账前仍在钱包 */
  function applyWithdraw(amount, meta) {
    var amt = round2(amount);
    var d = load();
    if (!(amt > 0)) {
      return { ok: false, message: '请输入正确的提现金额', snapshot: snapshot(d) };
    }
    var gap = round2(Math.max(0, d.depositRequired - d.depositActual));
    if (gap > 0 && !d.depositGapFillSuppressed) {
      return { ok: false, message: '保证金存在缺口，请先补齐后再提现', snapshot: snapshot(d) };
    }
    var canWithdraw = round2(
      Math.max(0, Number(d.withdrawable || 0) - Number(d.frozenWithdrawable || 0) - Number(d.disputeFrozen || 0) - Number(d.billFrozen || 0))
    );
    if (amt > canWithdraw + 0.001) {
      return { ok: false, message: '提现金额不能超过可提现余额（货款不可提现）', snapshot: snapshot(d) };
    }
    var settle = Object.assign({}, DEFAULT.settleAccount, d.settleAccount || {}, meta || {});
    var bankName = settle.bankName || '对公账户';
    var bankTail = settle.cardTail || '';
    var accountName = settle.accountName || d.storeName || '';
    d.withdrawable = round2(d.withdrawable - amt);
    d.pending = round2(Number(d.pending || 0) + amt);
    var bankAccount = formatPayMethod('对公账户', settle, meta);
    d.ledgers.unshift({
      id: 'W' + Date.now(),
      time: formatNow(),
      type: '提现申请',
      dir: 'out',
      amount: amt,
      account: bankAccount,
      bizNo: 'WD-' + Date.now().toString().slice(-8),
      channelNo: 'HF-' + (bankTail || Date.now().toString().slice(-4)),
      bankName: bankName,
      bankTail: bankTail,
      accountName: accountName,
      payMethod: '余额账户',
      settleType: settle.settleType || '对公',
      ledgerStatus: '处理中',
      withdrawStatus: 'pending',
      remark:
        '从余额账户提现至' +
        bankAccount +
        (accountName ? '·' + accountName : '') +
        '，计入在途，预计 T+1 到账'
    });
    save(d);
    return { ok: true, snapshot: snapshot(d) };
  }

  /** 按进货顺序拆分扣款：货款 → 余额(可提现)；在途不可扣 */
  function splitRestockDebit(d, amount) {
    var amt = round2(amount);
    var q = round2(Math.max(0, Number(d.goodsQuota || 0) - Number(d.frozenGoodsQuota || 0)));
    var w = round2(Math.max(0, Number(d.withdrawable || 0) - Number(d.frozenWithdrawable || 0)));
    var avail = round2(q + w);
    if (amt > avail + 0.001) amt = avail;
    var left = amt;
    var fromQ = Math.min(q, left);
    left = round2(left - fromQ);
    var fromW = left;
    return {
      amount: amt,
      fromGoodsQuota: round2(fromQ),
      fromWithdrawable: round2(fromW),
      fromPending: 0
    };
  }

  /**
   * 混合支付：冻结积分+余额占用（先验三方回调，再 commit 解冻划拨）
   * meta: { balanceAmount, pointsAmount, channel }
   */
  function freezeRestockPay(meta) {
    if (isStoreServiceDisabled(meta) && Number((meta || {}).balanceAmount) > 0) return {ok:false,message:'本门店已停用，暂不可使用余额支付',snapshot:snapshot()};
    var d = load();
    if (d.freezeRecord) {
      return { ok: false, message: '存在未完成的支付冻结', snapshot: snapshot(d) };
    }
    var balanceAmount = round2((meta && meta.balanceAmount) || 0);
    var pointsAmount = Number((meta && meta.pointsAmount) || 0) || 0;
    var split = splitRestockDebit(d, balanceAmount);
    d.frozenGoodsQuota = round2(split.fromGoodsQuota);
    d.frozenWithdrawable = round2(split.fromWithdrawable);
    d.frozenPending = round2(split.fromPending);
    d.freezeRecord = {
      id: 'FZ' + Date.now(),
      time: formatNow(),
      balanceAmount: split.amount,
      pointsAmount: pointsAmount,
      fromGoodsQuota: split.fromGoodsQuota,
      fromWithdrawable: split.fromWithdrawable,
      fromPending: split.fromPending,
      channel: (meta && meta.channel) || '',
      status: 'frozen'
    };
    save(d);
    return { ok: true, freeze: d.freezeRecord, snapshot: snapshot(d) };
  }

  /** 三方回调成功后：解冻并划拨余额、记流水（积分由收银台侧扣减） */
  function commitRestockPayFreeze(meta) {
    if (isStoreServiceDisabled(meta) && Number((meta || {}).balanceAmount) > 0) return {ok:false,message:'本门店已停用，暂不可使用余额支付',snapshot:snapshot()};
    var d = load();
    var rec = d.freezeRecord;
    if (!rec) {
      var amt = round2((meta && meta.balanceAmount) || 0);
      return { ok: true, snapshot: applyRestockPay(amt, meta), mode: 'direct' };
    }
    var fromQ = round2(rec.fromGoodsQuota || 0);
    var fromW = round2(rec.fromWithdrawable || 0);
    var fromP = round2(rec.fromPending || 0);
    var amt = round2(rec.balanceAmount || 0);
    d.goodsQuota = round2(Number(d.goodsQuota || 0) - fromQ);
    d.withdrawable = round2(Number(d.withdrawable || 0) - fromW);
    d.pending = round2(Number(d.pending || 0) - fromP);
    d.frozenGoodsQuota = 0;
    d.frozenWithdrawable = 0;
    d.frozenPending = 0;
    /* 账户明细仅记钱包变动；纯三方支付不写流水 */
    if (amt > 0.001) {
      d.ledgers.unshift({
        id: 'L' + Date.now(),
        time: formatNow(),
        type: '余额支付',
        dir: 'out',
        amount: amt,
        account: '平台',
        bizNo: 'PO-' + Date.now().toString().slice(-8),
        channelNo: 'BAL-DELAY-' + Date.now().toString().slice(-4),
        payMethod: '余额账户',
        remark:
          '进货支付·账户平台·余额账户付款¥' +
          amt.toFixed(2) +
          '（货款¥' +
          fromQ.toFixed(2) +
          '+余额¥' +
          round2(fromW + fromP).toFixed(2) +
          '；三方渠道腿不记入）' +
          (rec.pointsAmount > 0 ? '·积分' + rec.pointsAmount : '')
      });
    }
    d.freezeRecord = null;
    save(d);
    return {
      ok: true,
      snapshot: snapshot(d),
      mode: 'commit',
      pointsAmount: Number(rec.pointsAmount) || 0,
      split: { fromGoodsQuota: fromQ, fromWithdrawable: fromW, fromPending: fromP }
    };
  }

  /** 三方失败 / 取消：释放冻结 */
  function releaseRestockPayFreeze() {
    var d = load();
    if (!d.freezeRecord) return { ok: true, snapshot: snapshot(d) };
    d.frozenGoodsQuota = 0;
    d.frozenWithdrawable = 0;
    d.frozenPending = 0;
    d.freezeRecord = null;
    save(d);
    return { ok: true, snapshot: snapshot(d) };
  }

  /**
   * 进货支付演示：扣减余额
   * 顺序：货款 → 余额(可提现)；渠道腿由收银台走支付宝/微信
   */
  function applyRestockPay(balanceAmount, meta) {
    if (isStoreServiceDisabled(meta) && Number(balanceAmount) > 0) return Object.assign(snapshot(),{ok:false,message:'本门店已停用，暂不可使用余额支付'});
    var amt = round2(balanceAmount);
    if (amt <= 0) return snapshot();
    var d = load();
    var split = splitRestockDebit(d, amt);
    d.goodsQuota = round2(Number(d.goodsQuota || 0) - split.fromGoodsQuota);
    d.withdrawable = round2(Number(d.withdrawable || 0) - split.fromWithdrawable);
    d.pending = round2(Number(d.pending || 0) - split.fromPending);
    if (split.amount > 0.001) {
      d.ledgers.unshift({
        id: 'L' + Date.now(),
        time: formatNow(),
        type: '余额支付',
        dir: 'out',
        amount: split.amount,
        account: '平台',
        bizNo: 'PO-' + Date.now().toString().slice(-8),
        channelNo: 'BAL-DELAY-' + Date.now().toString().slice(-4),
        payMethod: '余额账户',
        remark:
          '进货支付·账户平台·余额账户付款¥' +
          split.amount.toFixed(2) +
          '（货款¥' +
          split.fromGoodsQuota.toFixed(2) +
          '+余额¥' +
          round2(split.fromWithdrawable + split.fromPending).toFixed(2) +
          '；三方渠道腿不记入）'
      });
    }
    save(d);
    return snapshot(d);
  }

  /**
   * 进货退款等：由平台退回钱包金额记入收入明细（仅钱包变动）
   * 入账即可提现（计入可提款）
   */
  function applyWalletRefund(amount, meta) {
    var amt = round2(amount);
    if (!(amt > 0)) {
      return { ok: false, message: '退款金额无效', snapshot: snapshot() };
    }
    var d = load();
    d.withdrawable = round2(Number(d.withdrawable || 0) + amt);
    d.ledgers.unshift({
      id: 'RF' + Date.now(),
      time: formatNow(),
      type: '退款',
      dir: 'in',
      amount: amt,
      account: '余额',
      bizNo: (meta && meta.bizNo) || 'RF-' + Date.now().toString().slice(-8),
      channelNo: (meta && meta.channelNo) || 'RF-WALLET-' + Date.now().toString().slice(-4),
      payMethod: '平台',
      thawStatus: 'ready',
      remark: (meta && meta.remark) || '进货订单退款·由平台退回钱包（计入可提现）'
    });
    save(d);
    return { ok: true, snapshot: snapshot(d) };
  }

  /** 平台账户配置影响历史：同步演示钱包应保有 / 货款应缴 */
  function applyPlatformAccountRule(rule) {
    var d = load();
    var dep = round2(rule && rule.depositRequired);
    var goodsReq = round2(rule && rule.goodsQuotaRequired);
    if (dep >= 0) {
      d.depositRequired = dep;
      if (d.ruleSnapshot) d.ruleSnapshot = Object.assign({}, d.ruleSnapshot, { D: dep });
    }
    if (goodsReq >= 0) {
      d.goodsQuotaRequired = goodsReq;
      if (d.ruleSnapshot) d.ruleSnapshot = Object.assign({}, d.ruleSnapshot, { L: goodsReq });
    }
    save(d);
    return { ok: true, snapshot: snapshot(d) };
  }

  /**
   * 门店个性化重置保证金应保有：按重置金额计算需补，缺口 = 应保有 - 实有
   */
  function applyStoreDepositRequired(amount) {
    var d = load();
    var dep = round2(amount);
    if (!(dep >= 0) || Number.isNaN(dep)) {
      return { ok: false, message: '请输入有效的应保有金额', snapshot: snapshot(d) };
    }
    d.depositRequired = dep;
    if (d.ruleSnapshot) d.ruleSnapshot = Object.assign({}, d.ruleSnapshot, { D: dep });
    /* 解冻抑制时仅改应保有展示；否则恢复需补齐逻辑由 gap 自然体现 */
    save(d);
    var snap = snapshot(d);
    return {
      ok: true,
      snapshot: snap,
      needFill: snap.depositGap
    };
  }

  /**
   * 门店个性化重置货款应缴：需补足 = 应缴 - 已缴
   */
  function applyStoreGoodsQuotaRequired(amount) {
    var d = load();
    var req = round2(amount);
    if (!(req >= 0) || Number.isNaN(req)) {
      return { ok: false, message: '请输入有效的货款应缴金额', snapshot: snapshot(d) };
    }
    d.goodsQuotaRequired = req;
    if (d.ruleSnapshot) d.ruleSnapshot = Object.assign({}, d.ruleSnapshot, { L: req });
    if (d.goodsQuotaPaid == null) {
      d.goodsQuotaPaid = round2(Number(d.goodsQuota || 0));
    }
    save(d);
    var snap = snapshot(d);
    return {
      ok: true,
      snapshot: snap,
      needFill: snap.goodsNeedFill,
      paid: snap.goodsQuotaPaid,
      required: snap.goodsQuotaRequired
    };
  }

  /**
   * 已禁用门店：解冻保证金 → 余额账户可提现
   * - 应保有不变，需补金额展示随缺口增加
   * - 解冻后 depositGapFillSuppressed=true：缺口补齐 / 缺口禁提 均无效
   */
  function unfreezeDeposit(amount, meta) {
    var d = load();
    var depositAvail = round2(Math.max(0, Number(d.depositActual || 0)));
    var amt =
      amount == null || amount === ''
        ? depositAvail
        : round2(amount);
    if (!(amt > 0)) {
      return { ok: false, message: '暂无保证金余额可解冻', snapshot: snapshot(d) };
    }
    if (amt > depositAvail + 0.001) {
      return {
        ok: false,
        message: '解冻金额不能超过保证金余额（当前¥' + depositAvail.toFixed(2) + '）',
        snapshot: snapshot(d)
      };
    }
    d.depositActual = round2(depositAvail - amt);
    d.withdrawable = round2(Number(d.withdrawable || 0) + amt);
    d.depositGapFillSuppressed = true;
    d.ledgers.unshift({
      id: 'U' + Date.now(),
      time: formatNow(),
      type: '保证金解冻',
      dir: 'unlock',
      amount: amt,
      account: '余额账户',
      bizNo: (meta && meta.bizNo) || 'DP-UF-' + Date.now().toString().slice(-8),
      channelNo: (meta && meta.channelNo) || '',
      payMethod: '保证金账户',
      remark:
        (meta && meta.remark) ||
        '已禁用门店解冻保证金¥' + amt.toFixed(2) + '至可提现（缺口补齐逻辑已关闭）'
    });
    save(d);
    return { ok: true, amount: amt, snapshot: snapshot(d) };
  }

  /**
   * 售后/责任类扣款：账户=平台，付款方式=保证金账户；保证金不足则失败
   */
  function applyDepositExpense(amount, meta) {
    var amt = round2(amount);
    var d = load();
    var depositAvail = round2(Math.max(0, Number(d.depositActual || 0)));
    if (!(amt > 0)) {
      return { ok: false, message: '金额无效', snapshot: snapshot(d) };
    }
    if (amt > depositAvail + 0.001) {
      return {
        ok: false,
        message: '保证金不足，出账失败（当前保证金¥' + depositAvail.toFixed(2) + '）',
        snapshot: snapshot(d)
      };
    }
    d.depositActual = round2(depositAvail - amt);
    d.ledgers.unshift({
      id: 'E' + Date.now(),
      time: formatNow(),
      type: '售后/责任类扣款',
      dir: 'out',
      amount: amt,
      account: '平台',
      bizNo: (meta && meta.bizNo) || 'DP-OUT-' + Date.now().toString().slice(-8),
      channelNo: (meta && meta.channelNo) || '',
      payMethod: '保证金账户',
      remark: (meta && meta.remark) || '售后/责任类扣款·账户平台·保证金账户付款'
    });
    save(d);
    return {
      ok: true,
      snapshot: snapshot(d),
      split: { fromWithdrawable: 0, fromPending: 0, fromDeposit: amt, fromGoodsQuota: 0 }
    };
  }

  /**
   * 零售支出：售后/责任类扣款（余额账户付款）/ 佣金回退
   * - 佣金回退：账户=商户（供应商简称），付款方式=余额账户
   *   → 从余额账户把佣金回退给该商户
   * - 售后/责任类扣款：账户=平台，付款方式=余额账户（默认）
   * - 不扣货款；扣「余额 − 货款 − 在途」= 可提现
   * - meta.payFromDeposit / type=保证金出账 → 走保证金账户付款
   */
  function applyNonGoodsBalanceExpense(type, amount, meta) {
    var expenseType = String(type || '').trim();
    if (expenseType === '售后赔付' || expenseType === '售后问责') {
      expenseType = '售后/责任类扣款';
    }
    if (expenseType === '保证金出账' || (meta && meta.payFromDeposit)) {
      return applyDepositExpense(amount, meta);
    }
    if (expenseType !== '佣金回退' && expenseType !== '售后/责任类扣款') {
      return { ok: false, message: '该支出类型不走余额剩余层扣款', snapshot: snapshot() };
    }
    var amt = round2(amount);
    var d = load();
    var w = round2(Math.max(0, Number(d.withdrawable || 0) - Number(d.frozenWithdrawable || 0)));
    var pool = w;
    if (!(amt > 0)) {
      return { ok: false, message: '金额无效', snapshot: snapshot(d) };
    }
    if (amt > pool + 0.001) {
      return {
        ok: false,
        message: '余额剩余不足（不含货款与在途，当前可扣¥' + pool.toFixed(2) + '）',
        snapshot: snapshot(d)
      };
    }
    var fromW = amt;
    var fromP = 0;
    d.withdrawable = round2(Number(d.withdrawable || 0) - fromW);
    var account =
      (meta && meta.account) ||
      (expenseType === '佣金回退' ? DEMO_MERCHANT_SHORT : '平台');
    d.ledgers.unshift({
      id: 'E' + Date.now(),
      time: formatNow(),
      type: expenseType,
      dir: 'out',
      amount: amt,
      account: account,
      bizNo: (meta && meta.bizNo) || 'EX-' + Date.now().toString().slice(-8),
      channelNo: (meta && meta.channelNo) || '',
      payMethod: (meta && meta.payMethod) || '余额账户',
      remark:
        (meta && meta.remark) ||
        (expenseType === '佣金回退'
          ? '从余额账户将佣金回退给' + account + '¥' + amt.toFixed(2) + '（不扣货款）'
          : expenseType +
            '·账户' +
            account +
            '·余额账户付款¥' +
            amt.toFixed(2) +
            '（不扣货款）')
    });
    save(d);
    return {
      ok: true,
      snapshot: snapshot(d),
      split: {
        fromWithdrawable: fromW,
        fromPending: fromP,
        fromDeposit: 0,
        fromGoodsQuota: 0
      }
    };
  }

  /** @deprecated 旧名兼容 */
  function applyGoodsQuotaExpense(type, amount, meta) {
    return applyNonGoodsBalanceExpense(type, amount, meta);
  }

  var disputeLedgerSeq = 0;

  /**
   * 对账异议里真正有资金进出的处理，记余额账户账变。
   * 不走手动调账，所以账变方向是收入或支出，不是划拨。
   * direction: 增加 | 减少
   * meta.bizType: 异议补款 / 异议退回 / 异议补差 / 佣金回退 / 异议冲减
   * meta.bizNo: 异议单号
   * meta.counterparty: 资金来源或去向，默认平台
   */
  function applyDisputeFund(direction, amount, meta) {
    var dir = String(direction || '').trim();
    var amt = round2(amount);
    var d = load();
    meta = meta || {};
    var bizType = String(meta.bizType || '').trim();
    if (dir !== '增加' && dir !== '减少') {
      return { ok: false, message: '请选择资金方向', snapshot: snapshot(d) };
    }
    if (!(amt > 0)) {
      return { ok: false, message: '金额无效', snapshot: snapshot(d) };
    }
    if (!bizType) {
      return { ok: false, message: '缺少账变类型', snapshot: snapshot(d) };
    }
    var rawW = round2(Math.max(0, Number(d.withdrawable || 0)));
    if (dir === '减少') {
      /* 冲减只承接这笔收入自己冻在可提现里的金额。不够就整笔不成，不动货款、不动在途、不记欠款。 */
      var lineCover = round2(Math.max(0, Number(meta.lineCover != null ? meta.lineCover : amt)));
      if (Math.abs(amt - lineCover) > 0.001) {
        return {
          ok: false,
          message: '没有部分扣回，须按这笔收入的整笔金额冲减。整笔仍待核。',
          snapshot: snapshot(d)
        };
      }
      var held = round2(Math.min(lineCover, Math.max(0, Number(d.disputeFrozen || 0))));
      var otherHold = round2(
        Number(d.frozenWithdrawable || 0) + Math.max(0, Number(d.disputeFrozen || 0) - held)
      );
      var cover = round2(Math.min(held, Math.max(0, rawW - otherHold)));
      if (amt > cover + 0.001) {
        return {
          ok: false,
          message: '这笔收入的冻结不够冲减整笔（可承接¥' + cover.toFixed(2) + '）。没有部分扣回，整笔仍待核，不动货款和在途。',
          snapshot: snapshot(d)
        };
      }
      d.withdrawable = round2(rawW - amt);
    } else {
      d.withdrawable = round2(Number(d.withdrawable || 0) + amt);
    }
    if (!Array.isArray(d.ledgers)) d.ledgers = [];
    var party = String(meta.counterparty || '').trim() || '平台';
    disputeLedgerSeq += 1;
    var stamp = Date.now().toString().slice(-10) + disputeLedgerSeq;
    var ledgerId = 'YYF' + stamp;
    d.ledgers.unshift({
      id: ledgerId,
      time: formatNow(),
      type: bizType,
      dir: dir === '增加' ? 'in' : 'out',
      amount: amt,
      account: dir === '增加' ? '余额账户' : party,
      bizNo: meta.bizNo || 'YY-' + stamp,
      channelNo: 'YY-' + stamp,
      payMethod: dir === '增加' ? party : '余额账户',
      operator: String(meta.operator || '').trim() || '财务 / caiwu',
      remark: String(meta.remark || '').trim().slice(0, 100)
    });
    save(d);
    return { ok: true, snapshot: snapshot(d), amount: amt, id: ledgerId };
  }

  /** 早期异议入账记成了「其他」划拨，打开钱包时改成对应的收入或支出类型。 */
  function migrateDisputeLedgers(d) {
    if (!d || !Array.isArray(d.ledgers)) return false;
    var changed = false;
    d.ledgers.forEach(function (row) {
      if (!row || !row.manualAdjust) return;
      var type = String(row.type || '');
      if (type.indexOf('其他(') !== 0 || type.charAt(type.length - 1) !== ')') return;
      var inner = type.slice(3, -1);
      var biz = '';
      if (inner.indexOf('手动补款') === 0) biz = '异议补款';
      else if (inner.indexOf('资金原路退回') === 0) biz = '异议退回';
      else if (inner.indexOf('手动补差') === 0) biz = '异议补差';
      else if (inner.indexOf('冲减收入') === 0) biz = inner.indexOf('佣金') >= 0 ? '佣金回退' : '异议冲减';
      if (!biz) return;
      row.type = biz;
      row.manualAdjust = false;
      if (!row.remark) row.remark = '异议处理 · ' + inner;
      if (row.dir === 'out') {
        row.account = '平台';
        row.payMethod = '余额账户';
      } else {
        row.dir = 'in';
        row.account = '余额账户';
        row.payMethod = '平台';
      }
      if (!row.operator) row.operator = '财务 / caiwu';
      changed = true;
    });
    return changed;
  }


  /**
   * 运营手动调账：金额为平台基本户与所选门店账户之间划拨
   * 增加：平台基本户 → 所选账户入账；减少：所选账户出账 → 平台基本户
   * 已冻结金额不能调出。未确认账单、收入异议、支付冻结都留在原账户。操作人取实际后台账号
   * accountType: 余额账户 | 保证金账户
   * direction: 增加 | 减少
   * meta.reason: 该账户该方向的账变类型，或「其他」
   * meta.reasonDetail: 选「其他」时必填的具体原因
   */
  function applyManualAdjust(accountType, direction, amount, meta) {
    var acct = String(accountType || '').trim();
    var dir = String(direction || '').trim();
    var amt = round2(amount);
    var d = load();
    meta = meta || {};
    if (acct !== '余额账户' && acct !== '保证金账户') {
      return { ok: false, message: '请选择调账账户', snapshot: snapshot(d) };
    }
    if (dir !== '增加' && dir !== '减少') {
      return { ok: false, message: '请选择调账方向', snapshot: snapshot(d) };
    }
    if (!(amt > 0)) {
      return { ok: false, message: '请输入正确的调账金额', snapshot: snapshot(d) };
    }
    var reason = String(meta.reason || '').trim();
    if (!reason) {
      return { ok: false, message: '请选择调账原因', snapshot: snapshot(d) };
    }
    var reasonDetail = String(meta.reasonDetail || '').trim();
    if (reason === '其他' && !reasonDetail) {
      return { ok: false, message: '请写明具体调账原因', snapshot: snapshot(d) };
    }
    var media = Array.isArray(meta.media) ? meta.media : [];
    var imgN = 0;
    var vidN = 0;
    media.forEach(function (m) {
      if (m && m.kind === 'video') vidN += 1;
      else if (m) imgN += 1;
    });
    if (imgN > 9) {
      return { ok: false, message: '图片最多 9 张', snapshot: snapshot(d) };
    }
    if (vidN > 1) {
      return { ok: false, message: '视频只能上传 1 个', snapshot: snapshot(d) };
    }

    if (acct === '保证金账户') {
      var depositAvail = round2(Math.max(0, Number(d.depositActual || 0)));
      if (dir === '减少') {
        if (amt > depositAvail + 0.001) {
          return {
            ok: false,
            message: '调减金额不能超过保证金余额（当前¥' + depositAvail.toFixed(2) + '）',
            snapshot: snapshot(d)
          };
        }
        d.depositActual = round2(depositAvail - amt);
      } else {
        d.depositActual = round2(depositAvail + amt);
      }
    } else {
      /* 只调未冻结部分。已冻结的可提现、货款、在途保持不动。 */
      var rawW = round2(Math.max(0, Number(d.withdrawable || 0)));
      var rawG = round2(Math.max(0, Number(d.goodsQuota || 0)));
      var rawP = round2(Math.max(0, Number(d.pending || 0)));
      var availW = round2(Math.max(0, rawW - Number(d.frozenWithdrawable || 0) - Number(d.disputeFrozen || 0) - Number(d.billFrozen || 0)));
      var availG = round2(Math.max(0, rawG - Number(d.frozenGoodsQuota || 0)));
      var availP = round2(Math.max(0, rawP - Number(d.frozenPending || 0)));
      var availTotal = round2(availW + availG + availP);
      if (dir === '减少') {
        if (amt > availTotal + 0.001) {
          return {
            ok: false,
            message: '已冻结金额不能调账。可调减未冻结余额¥' + availTotal.toFixed(2),
            snapshot: snapshot(d)
          };
        }
        var left = amt;
        var takeW = Math.min(availW, left);
        d.withdrawable = round2(rawW - takeW);
        left = round2(left - takeW);
        if (left > 0) {
          var takeG = Math.min(availG, left);
          d.goodsQuota = round2(rawG - takeG);
          left = round2(left - takeG);
        }
        if (left > 0) {
          d.pending = round2(rawP - Math.min(availP, left));
        }
      } else {
        d.withdrawable = round2(Number(d.withdrawable || 0) + amt);
      }
    }

    var extraRemark = String(meta.remark || '').trim().slice(0, 100);
    var bizType = reason === '其他' ? '其他(' + reasonDetail + ')' : reason;
    var operator = String(meta.operator || '').trim() || '超级管理员 / admin';
    if (!Array.isArray(d.ledgers)) d.ledgers = [];
    var ledgerId = 'ADJ' + Date.now();
    memoLedgerMedia(ledgerId, media);
    d.ledgers.unshift({
      id: ledgerId,
      time: formatNow(),
      type: bizType,
      dir: dir === '增加' ? 'in' : 'out',
      amount: amt,
      account: acct,
      bizNo: meta.bizNo || 'ADJ-' + Date.now().toString().slice(-8),
      channelNo: '',
      payMethod: '平台基本户',
      operator: operator,
      manualAdjust: true,
      media: persistableMedia(media),
      remark: extraRemark
    });
    save(d);
    return { ok: true, snapshot: snapshot(d), amount: amt };
  }

  /** 对账收入异议占用的可提现金额。扣款异议不进这里。 */
  function setDisputeFrozen(amount) {
    var d = load();
    d.disputeFrozen = round2(Math.max(0, Number(amount) || 0));
    save(d);
    return snapshot(d);
  }

  /** 未确认对账单占用的可提现金额。确认对账单后由提现页清零。 */
  function setBillFrozen(amount) {
    var d = load();
    d.billFrozen = round2(Math.max(0, Number(amount) || 0));
    save(d);
    return snapshot(d);
  }

  function money(n) {
    return '¥' + round2(n).toFixed(2);
  }

  function resetDemo() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* ignore */
    }
    LEDGER_MEDIA_MEMO = {};
    return snapshot();
  }

  global.StoreWalletDemo = {
    load: load,
    save: save,
    snapshot: snapshot,
    isStoreServiceDisabled: isStoreServiceDisabled,
    applyRestockPay: applyRestockPay,
    freezeRestockPay: freezeRestockPay,
    commitRestockPayFreeze: commitRestockPayFreeze,
    releaseRestockPayFreeze: releaseRestockPayFreeze,
    applyWalletRefund: applyWalletRefund,
    applyDepositExpense: applyDepositExpense,
    unfreezeDeposit: unfreezeDeposit,
    applyPlatformAccountRule: applyPlatformAccountRule,
    applyStoreDepositRequired: applyStoreDepositRequired,
    applyStoreGoodsQuotaRequired: applyStoreGoodsQuotaRequired,
    applyNonGoodsBalanceExpense: applyNonGoodsBalanceExpense,
    applyGoodsQuotaExpense: applyGoodsQuotaExpense,
    NON_GOODS_BALANCE_EXPENSE: NON_GOODS_BALANCE_EXPENSE,
    DEMO_MERCHANT_SHORT: DEMO_MERCHANT_SHORT,
    applyWithdraw: applyWithdraw,
    setDisputeFrozen: setDisputeFrozen,
    setBillFrozen: setBillFrozen,
    applyManualAdjust: applyManualAdjust,
    applyDisputeFund: applyDisputeFund,
    applyRecharge: applyRecharge,
    rechargeDailyRemain: rechargeDailyRemain,
    money: money,
    resetDemo: resetDemo,
    STORAGE_KEY: STORAGE_KEY
  };
})(typeof window !== 'undefined' ? window : this);
