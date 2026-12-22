(function () {
  var MARKETING_TYPES = ['普通售卖', '拉新赠品', '福袋奖品', '积分兑换'];

  function readMarketingFromRow(row) {
    if (!row) return '普通售卖';
    var el = row.querySelector('.order-tag--sale');
    return el ? el.textContent.trim() : '普通售卖';
  }

  function marketingTagHtml(label) {
    return '<span class="order-tag order-tag--sale">' + (label || '普通售卖') + '</span>';
  }

  function isProxyOrderPage() {
    return document.body && document.body.getAttribute('data-order-page') === 'proxy';
  }

  function isRetailOrderPage() {
    return document.body && document.body.getAttribute('data-order-page') === 'retail';
  }

  /** 个人视图可能调整列顺序，优先按列标记读，再退回单元格 class。 */
  function readListColumnText(row, key, className) {
    if (!row) return '';
    var cell = key ? row.querySelector('[data-lf-view-column-key="' + key + '"]') : null;
    if (!cell && className) cell = row.querySelector('.' + className);
    if (!cell) return '';
    return String(cell.textContent || '').replace(/\s+/g, ' ').trim();
  }

  /** C 端 / 门店 APP 的商品图相对路径，改写成 MDM 页可用 */
  function resolveMdmGoodsImg(src) {
    var raw = String(src || '').trim();
    var fallback = '../user-app/assets/order-product-1.svg';
    if (!raw) return fallback;
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (raw.indexOf('../user-app/assets/') === 0) return raw;
    if (raw.indexOf('/user-app/assets/') === 0) return '..' + raw;
    var m = raw.match(/(?:(?:\.\.\/)+)?(?:user-app\/)?assets\/(.+)$/);
    if (m && m[1]) return '../user-app/assets/' + m[1];
    if (raw.indexOf('/') < 0) return '../user-app/assets/' + raw;
    return raw;
  }

  /** 门店钱包/混合支付相关单据字段：仅代采订单页生效，零售订单保持原样 */
  function isProxyWalletPayFeature() {
    return isProxyOrderPage();
  }

  function getListDataCells(row) {
    if (!row) return [];
    return Array.prototype.filter.call(row.querySelectorAll('td'), function (td) {
      return (
        !td.classList.contains('order-live-table__check-col') &&
        !td.classList.contains('lf-row-no-td')
      );
    });
  }

  function getListCellIndices(row) {
    var sceneEl = row ? row.querySelector('.order-scene') : null;
    var hasDeliveryCol = !!(row && (row.getAttribute('data-delivery-mode') || row.querySelector('.order-delivery-mode')));
    if (isProxyOrderPage()) {
      return { goods: 7, discount: 8, paid: 12, payChannel: 13 };
    }
    if (sceneEl) {
      // 有履约方式列时：…场景(14) 履约(15) 应用(16) 通道(17) 支付(18)
      return {
        goods: 8,
        discount: 9,
        paid: 13,
        payChannel: hasDeliveryCol ? 18 : 15
      };
    }
    return { goods: 8, discount: 9, paid: 13, payChannel: 14 };
  }

  function retailDeliveryLabel(typeOrLabel) {
    var v = String(typeOrLabel || '').trim();
    if (v === 'EXPRESS' || v === 'express' || v === '快递') return '快递';
    if (v === 'SELF_PICKUP' || v === 'pickup' || v === '自提') return '自提';
    if (v === 'PROXY') return '-';
    return v || '自提';
  }

  function readDeliveryModeFromRow(row) {
    if (!row) return '自提';
    var el = row.querySelector('.order-delivery-mode');
    if (el) return retailDeliveryLabel(el.textContent);
    var attr = row.getAttribute('data-delivery-mode');
    if (attr) return retailDeliveryLabel(attr);
    return '自提';
  }

  var DETAILS = {
    'ORD-3212689201598341': {
      displayId: 'ORD-321268920159834112',
      progress: {
        completedSteps: 1,
        outcome: 'failed',
        status: '已关闭',
        submitTime: '2026-06-05 20:47',
        payTime: '2026-06-05 20:47',
        finishTime: '2026-06-05 20:48'
      },
      goods: [{
        name: '小龙虾',
        tempLayer: '冷冻',
        spec: '大小：小龙虾',
        img: '../user-app/assets/order-product-1.svg',
        spu: 'SPU-3208…',
        sku: 'SKU-3208…',
        weight: '-',
        price: '¥1.20',
        qty: '1',
        subtotal: '¥1.20',
        marketing: '普通售卖',
        aftersaleTag: '全额退款'
      }],
      amounts: {
        goods: '¥1.20',
        discount: '-¥1.19',
        shipping: '¥0.00',
        payable: '¥0.01',
        paid: '¥0.01',
        merchant: '¥0.00',
        refund: '¥0.01'
      },
      paymentCount: 2,
      listPayNo: '4200009201598341',
      payments: [
        {
          flowNo: 'RF-83410119102',
          direction: '退款',
          channel: 'APP收银台',
          status: '成功',
          amount: '¥0.01',
          channelNo: '',
          payNo: '',
          payTime: '2026-06-05 20:48'
        },
        {
          flowNo: 'PAY-8341563657',
          direction: '收款',
          channel: 'APP收银台',
          status: '成功',
          amount: '¥0.01',
          channelNo: '53209201598341',
          payNo: '4200009201598341',
          payTime: '2026-06-05 20:47'
        }
      ],
      /* 售后明细：一条售后单一行；状态与售后单一致 */
      aftersales: [{
        id: 'AS-8341-1',
        productName: '小龙虾',
        type: '仅退款',
        status: '已完成',
        returnQty: 1,
        refundAmount: '¥0.01',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }],
      customer: { nickname: '宋雨琦', phone: '15236806537', userId: '318605592681791488' },
      delivery: {
        type: 'SELF_PICKUP',
        name: '宋雨琦',
        phone: '15236806537',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '直播',
        payChannel: '-',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-06-05 20:47', title: '订单已创建', desc: '订单创建，金额 ¥0.01' },
        { time: '2026-06-05 20:48', title: '订单已关闭', desc: '订单已取消，交易失败' }
      ],
      clearingEmpty: true
    },
    /* 自采已入库 + 不走订货单：支付截单后现货直核，跳过订货单，直接待核销 */
    'ORD-3212689201599501': {
      displayId: 'ORD-3212689201599501',
      spotDirectVerify: true,
      cutoffSource: 'after_pay',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待核销',
        submitTime: '2026-09-13 09:18',
        payTime: '2026-09-13 09:18'
      },
      goods: [{
        id: 'g1',
        name: '门店现货·有机上海青 500g',
        spec: '规格：500g',
        img: '../user-app/assets/order-product-1.svg',
        spu: 'SPU-9501…',
        sku: 'SKU-9501…',
        barcode: '6901009501001',
        weight: '0.50',
        price: '¥6.80',
        qty: '2',
        subtotal: '¥13.60',
        marketing: '普通售卖',
        skipDemandSummary: true,
        productTags: ['不走订货单'],
        fulfillTag: '现货直核',
        spotDirectVerify: true
      }],
      amounts: {
        goods: '¥13.60',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥13.60',
        paid: '¥13.60',
        merchant: '¥13.60',
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '赵金芝', phone: '13800009501', userId: '318605592681791601' },
      delivery: {
        type: 'SELF_PICKUP',
        deliveryMode: '自提',
        name: '赵金芝',
        phone: '13800009501',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-13 09:18', title: '订单已创建', desc: '订单创建，金额 ¥13.60' },
        { time: '2026-09-13 09:18', title: '支付成功并截单', desc: '命中「不走订货单」支付后截单，不生成门店订货单' },
        { time: '2026-09-13 09:18', title: '现货直核', desc: '自采商品已在门店入库，商品行打标现货直核，订单进入待核销' }
      ],
      clearingEmpty: true
    },
    /* 混单拆单：现货直核一单 */
    'ORD-3212689201599601': {
      displayId: 'ORD-3212689201599601',
      siblingOrderNo: 'ORD-3212689201599602',
      splitKind: 'spot',
      spotDirectVerify: true,
      cutoffSource: 'after_pay',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待核销',
        submitTime: '2026-09-14 10:22',
        payTime: '2026-09-14 10:22'
      },
      goods: [{
        id: 'g1',
        name: '门店现货·有机上海青 500g',
        spec: '规格：500g',
        img: '../user-app/assets/order-product-1.svg',
        spu: 'SPU-9601…',
        sku: 'SKU-9601…',
        barcode: '6901009601001',
        weight: '0.50',
        price: '¥6.80',
        qty: '2',
        subtotal: '¥13.60',
        marketing: '普通售卖',
        skipDemandSummary: true,
        productTags: ['不走订货单'],
        fulfillTag: '现货直核',
        spotDirectVerify: true
      }],
      amounts: {
        goods: '¥13.60',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥13.60',
        paid: '¥13.60',
        merchant: '¥13.60',
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '赵金芝', phone: '13800009601', userId: '318605592681791601' },
      delivery: {
        type: 'SELF_PICKUP',
        deliveryMode: '自提',
        name: '赵金芝',
        phone: '13800009601',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-14 10:22', title: '订单已拆单', desc: '购物车同时含现货与需走订货商品，拆出本单（现货直核）' },
        { time: '2026-09-14 10:22', title: '支付成功并截单', desc: '命中「不走订货单」支付后截单，不生成门店订货单' },
        { time: '2026-09-14 10:22', title: '现货直核', desc: '商品行打标现货直核，订单进入待核销' }
      ],
      clearingEmpty: true
    },
    /* 混单拆单：需走订货/采购的一单 */
    'ORD-3212689201599602': {
      displayId: 'ORD-3212689201599602',
      siblingOrderNo: 'ORD-3212689201599601',
      splitKind: 'wh',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待发货',
        submitTime: '2026-09-14 10:22',
        payTime: '2026-09-14 10:22'
      },
      goods: [{
        id: 'g1',
        name: '精选金钱牛腱子肉 1kg',
        spec: '规格：1kg',
        img: '../user-app/assets/order-product-2.svg',
        spu: 'SPU-9602…',
        sku: 'SKU-9602…',
        barcode: '6901009602001',
        weight: '1.00',
        price: '¥96.80',
        qty: '1',
        subtotal: '¥96.80',
        marketing: '普通售卖'
      }],
      amounts: {
        goods: '¥96.80',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥96.80',
        paid: '¥96.80',
        merchant: '¥96.80',
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '赵金芝', phone: '13800009601', userId: '318605592681791601' },
      delivery: {
        type: 'SELF_PICKUP',
        deliveryMode: '自提',
        name: '赵金芝',
        phone: '13800009601',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-14 10:22', title: '订单已拆单', desc: '购物车同时含现货与需走订货商品，拆出本单（进门店订货汇总）' },
        { time: '2026-09-14 10:22', title: '支付成功并截单', desc: '已截单，商品进入门店订货汇总，待生成订货单' }
      ],
      clearingEmpty: true
    },
    /* 代采配送：多供应商按门店配送仓合并一单 */
    'ORD-3212689201599701': {
      displayId: 'ORD-3212689201599701',
      siblingOrderNo: 'ORD-3212689201599702',
      siblingOrderNos: ['ORD-3212689201599702'],
      splitKind: 'delivery',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待发货',
        submitTime: '2026-09-15 09:18',
        payTime: '2026-09-15 09:18'
      },
      goods: [
        {
          id: 'g1',
          name: '长茄子 广茄',
          spec: '规格：5斤',
          img: '../user-app/assets/restock/product-eggplant-long.svg',
          spu: 'SPU-9701A…',
          sku: 'SKU-9701A…',
          weight: '2.50',
          tempLayer: '常温',
          price: '¥21.00',
          qty: '1',
          subtotal: '¥21.00',
          marketing: '普通售卖'
        },
        {
          id: 'g2',
          name: '油麦菜【菜鲜】',
          spec: '规格：10斤',
          img: '../user-app/assets/order-product-2.svg',
          spu: 'SPU-9701B…',
          sku: 'SKU-9701B…',
          weight: '5.00',
          tempLayer: '常温',
          price: '¥30.00',
          qty: '1',
          subtotal: '¥30.00',
          marketing: '普通售卖'
        }
      ],
      amounts: {
        goods: '¥51.00',
        discount: '¥0.00',
        shipping: '¥12.00',
        payable: '¥63.00',
        paid: '¥63.00',
        merchant: '¥63.00',
        refund: '¥0.00'
      },
      /* 实收运费按计价类目拆开，便于退运费按总额 / 按类目演示 */
      freight: { original: 12, refunded: 0, ambient: 8, cold: 0, insure: 2, deliver: 2, upstairs: 0 },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '张店长', phone: '13800138000', userId: '318605592681791701' },
      delivery: {
        type: 'DELIVERY',
        deliveryMode: '配送',
        name: '张店长',
        phone: '13800138000',
        address: '浙江省杭州市萧山区建设一路88号',
        store: '悠悠生鲜超市',
        hasElevator: true,
        floor: 2,
        upstairs: { hasElevator: true, floor: 2 }
      },
      tags: {
        channel: 'STORE_APP',
        orderScene: '代采',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-15 09:18', title: '订单已拆单', desc: '配送按门店对应配送仓（W002 嘉兴仓）合并，江南/鲜丰商品落在同一单' },
        { time: '2026-09-15 09:18', title: '支付成功', desc: '支付成功，金额 ¥63.00' }
      ],
      clearingEmpty: true
    },
    /* 代采快递：仍按供应商拆 */
    'ORD-3212689201599702': {
      displayId: 'ORD-3212689201599702',
      siblingOrderNo: 'ORD-3212689201599701',
      siblingOrderNos: ['ORD-3212689201599701'],
      splitKind: 'express',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待发货',
        submitTime: '2026-09-15 09:18',
        payTime: '2026-09-15 09:18'
      },
      goods: [{
        id: 'g1',
        name: '[可口可乐]摩登罐汽水330ml',
        spec: '规格：24罐',
        img: '../user-app/assets/restock/product-cola.svg',
        spu: 'SPU-9702…',
        sku: 'SKU-9702…',
        weight: '8.00',
        price: '¥52.00',
        qty: '1',
        subtotal: '¥52.00',
        marketing: '普通售卖'
      }],
      amounts: {
        goods: '¥52.00',
        discount: '¥0.00',
        shipping: '¥8.00',
        payable: '¥60.00',
        paid: '¥60.00',
        merchant: '¥60.00',
        refund: '¥0.00'
      },
      freight: { original: 8, refunded: 0, ambient: 5, cold: 0, insure: 1, deliver: 1, upstairs: 1 },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '张店长', phone: '13800138000', userId: '318605592681791701' },
      delivery: {
        type: 'EXPRESS',
        deliveryMode: '快递',
        name: '张店长',
        phone: '13800138000',
        address: '浙江省杭州市萧山区建设一路88号',
        store: '悠悠生鲜超市',
        hasElevator: true,
        floor: 2,
        upstairs: { hasElevator: true, floor: 2 }
      },
      tags: {
        channel: 'STORE_APP',
        orderScene: '代采',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-15 09:18', title: '订单已拆单', desc: '快递仍按供应商拆出本单（冷丰优选供应链）' },
        { time: '2026-09-15 09:18', title: '支付成功', desc: '与配送单同一笔支付' }
      ],
      clearingEmpty: true
    },
    /* 零售自提：按门店配送仓合并，不按供应商拆 */
    'ORD-3212689201599801': {
      displayId: 'ORD-3212689201599801',
      siblingOrderNo: 'ORD-3212689201599802',
      siblingOrderNos: ['ORD-3212689201599802', 'ORD-3212689201599803'],
      splitKind: 'wh',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待发货',
        submitTime: '2026-09-15 11:06',
        payTime: '2026-09-15 11:06'
      },
      goods: [
        {
          id: 'g1',
          name: '阳光番茄 500g',
          spec: '规格：500g',
          img: '../user-app/assets/order-product-1.svg',
          price: '¥9.90',
          qty: '2',
          subtotal: '¥19.80',
          marketing: '普通售卖'
        },
        {
          id: 'g2',
          name: '黄瓜 500g',
          spec: '规格：500g',
          img: '../user-app/assets/order-product-2.svg',
          price: '¥5.80',
          qty: '1',
          subtotal: '¥5.80',
          marketing: '普通售卖'
        }
      ],
      amounts: {
        goods: '¥25.60',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥25.60',
        paid: '¥25.60',
        merchant: '¥25.60',
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '周晓棠', phone: '13800009801', userId: '318605592681791801' },
      delivery: {
        type: 'SELF_PICKUP',
        deliveryMode: '自提',
        name: '周晓棠',
        phone: '13800009801',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-15 11:06', title: '订单已拆单', desc: '自提按门店对应配送仓合并一单，不按供应商拆' },
        { time: '2026-09-15 11:06', title: '支付成功', desc: '同一购物车的快递商品已拆到关联单' }
      ],
      clearingEmpty: true
    },
    'ORD-3212689201599802': {
      displayId: 'ORD-3212689201599802',
      siblingOrderNo: 'ORD-3212689201599801',
      siblingOrderNos: ['ORD-3212689201599801', 'ORD-3212689201599803'],
      splitKind: 'express',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待发货',
        submitTime: '2026-09-15 11:06',
        payTime: '2026-09-15 11:06'
      },
      goods: [{
        id: 'g1',
        name: '微辣萝卜干 500g',
        spec: '规格：500g',
        img: '../user-app/assets/order-product-2.svg',
        price: '¥0.90',
        qty: '1',
        subtotal: '¥0.90',
        marketing: '普通售卖'
      }],
      amounts: {
        goods: '¥0.90',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥0.90',
        paid: '¥0.90',
        merchant: '¥0.90',
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '周晓棠', phone: '13800009801', userId: '318605592681791801' },
      delivery: {
        type: 'EXPRESS',
        deliveryMode: '快递',
        name: '周晓棠',
        phone: '13800009801',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北',
        homeAddress: '浙江省杭州市上城区望江街道望江路16号'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-15 11:06', title: '订单已拆单', desc: '快递仍按供应商拆出本单' },
        { time: '2026-09-15 11:06', title: '支付成功', desc: '与自提单同一笔支付' }
      ],
      clearingEmpty: true
    },
    'ORD-3212689201599803': {
      displayId: 'ORD-3212689201599803',
      siblingOrderNo: 'ORD-3212689201599801',
      siblingOrderNos: ['ORD-3212689201599801', 'ORD-3212689201599802'],
      splitKind: 'express',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待发货',
        submitTime: '2026-09-15 11:06',
        payTime: '2026-09-15 11:06'
      },
      goods: [{
        id: 'g1',
        name: '赣南脐橙 果大皮薄 5斤装',
        spec: '规格：5斤',
        img: '../user-app/assets/order-product-3.svg',
        price: '¥18.06',
        qty: '1',
        subtotal: '¥18.06',
        marketing: '普通售卖'
      }],
      amounts: {
        goods: '¥18.06',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥18.06',
        paid: '¥18.06',
        merchant: '¥18.06',
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: '周晓棠', phone: '13800009801', userId: '318605592681791801' },
      delivery: {
        type: 'EXPRESS',
        deliveryMode: '快递',
        name: '周晓棠',
        phone: '13800009801',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北',
        homeAddress: '浙江省杭州市上城区望江街道望江路16号'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-09-15 11:06', title: '订单已拆单', desc: '快递仍按供应商拆出本单' },
        { time: '2026-09-15 11:06', title: '支付成功', desc: '与自提单同一笔支付' }
      ],
      clearingEmpty: true
    },
    'ORD-3212689201588561': {
      displayId: 'ORD-3212689201588561',
      progress: {
        completedSteps: 1,
        outcome: null,
        status: '待发货',
        submitTime: '2026-06-05 20:46',
        payTime: '2026-06-05 20:46'
      },
      goods: [{
        id: 'g1',
        name: '微辣萝卜干 500g 4号…',
        tempLayer: '常温',
        spec: '规格：500g',
        img: '../user-app/assets/order-product-2.svg',
        spu: 'SPU-2101…',
        sku: 'SKU-2101…',
        barcode: '6901001001001',
        weight: '0.50',
        price: '¥0.90',
        qty: '1',
        subtotal: '¥0.90',
        marketing: '拉新赠品'
      }],
      amounts: {
        goods: '¥0.90',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥0.90',
        paid: '¥0.90',
        merchant: '¥0.90',
        refund: '¥0.00'
      },
      paymentCount: 1,
      /* 演示：处理中仅退款，零售/代采取消订单需拦截 */
      aftersales: [{
        id: 'AS-8561-1',
        productName: '微辣萝卜干 500g 4号…',
        type: '仅退款',
        status: '待审批',
        returnQty: 1,
        refundAmount: '¥0.90',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }],
      customer: { nickname: '赵金芝', phone: '13800001987', userId: '318605592681791401' },
      delivery: {
        type: 'EXPRESS',
        name: '刘十九',
        phone: '13800001987',
        address: '浙江省杭州市西湖区文三路168号',
        homeAddress: '浙江省杭州市西湖区文三路168号1幢502室',
        store: '悠悠生鲜超市'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '-',
        marketing: '拉新赠品',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-06-05 20:46', title: '订单已创建', desc: '订单创建，金额 ¥0.90' }
      ],
      clearingEmpty: true
    },
    'ORD-3212689201599001': {
      displayId: 'ORD-3212689201599001',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待收货',
        submitTime: '2026-06-04 14:20'
      },
      goods: [{
        id: 'g1',
        name: '冷丰优选3J智利车厘子 3斤装',
        tempLayer: '冷藏',
        spec: '规格：3斤',
        img: '../user-app/assets/order-detail-cherry.svg',
        spu: 'SPU-1001…',
        sku: 'SKU-1001…',
        barcode: '6901002002002',
        weight: '1.50',
        price: '¥128.18',
        qty: '2',
        subtotal: '¥256.36',
        marketing: '积分兑换',
        aftersaleTag: '部分退款'
      }],
      amounts: {
        goods: '¥256.36',
        discount: '-¥10.00',
        shipping: '¥0.00',
        payable: '¥246.36',
        paid: '¥246.36',
        merchant: '¥246.36',
        refund: '¥118.18'
      },
      paymentCount: 1,
      aftersales: [{
        id: 'AS-9001-1',
        productName: '冷丰优选3J智利车厘子 3斤装',
        type: '仅退款',
        status: '已完成',
        returnQty: 1,
        refundAmount: '¥118.18',
        refundCoupon: '¥0.00',
        refundPoints: 50,
        adjustAmount: '¥0.00'
      }],
      customer: { nickname: '宁静致远', phone: '155****9061', userId: '318605592681791501' },
      delivery: {
        type: 'EXPRESS',
        name: '宁静致远',
        phone: '155****9061',
        address: '浙江省杭州市上城区望江街道望江路16号',
        homeAddress: '浙江省杭州市上城区望江街道望江路16号2单元801',
        store: '悠悠生鲜超市'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '直播',
        payChannel: '微信',
        marketing: '积分兑换',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-06-04 14:20', title: '订单已创建', desc: '订单创建，金额 ¥118.18' },
        { time: '2026-06-05 09:30', title: '商家已发货', desc: '快递已发出，配送至用户收货地址' }
      ],
      /* 支付成功且结算已配置门店佣金比例 → 生成清分（门店明细） */
      storeCommissionRate: 0.1,
      clearingEmpty: false,
      clearing: {
        storeRows: [
          {
            party: '门店',
            name: '悠悠生鲜超市',
            rate: '10%',
            amount: '¥12.82',
            status: '已生成',
            remark: '支付成功即时清分'
          }
        ]
      }
    },
    'ORD-3212689201599002': {
      displayId: 'ORD-3212689201599002',
      progress: {
        completedSteps: 3,
        outcome: null,
        status: '待提货',
        submitTime: '2026-06-04 11:35'
      },
      goods: [{
        id: 'g1',
        name: '赣南脐橙 果大皮薄 5斤装',
        tempLayer: '常温',
        spec: '规格：5斤',
        img: '../user-app/assets/order-product-2.svg',
        spu: 'SPU-1002…',
        sku: 'SKU-1002…',
        weight: '2.50',
        price: '¥18.06',
        qty: '3',
        pickedQty: 2,
        subtotal: '¥54.18',
        marketing: '普通售卖',
        aftersaleTag: '退款中'
      }],
      amounts: {
        goods: '¥54.18',
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: '¥54.18',
        paid: '¥54.18',
        merchant: '¥54.18',
        refund: '¥0.00'
      },
      paymentCount: 1,
      /* 仅退款已通过审核（退款中）：自提单不可核销；补货待收货不拦截核销规则 */
      aftersales: [{
        id: 'AS-9002-2',
        productName: '赣南脐橙 果大皮薄 5斤装',
        type: '仅退款',
        status: '退款中',
        returnQty: 1,
        refundAmount: '¥18.06',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }, {
        id: 'AS-9002-1',
        productName: '赣南脐橙 果大皮薄 5斤装',
        type: '补货',
        status: '待收货',
        applyRestockQty: 1,
        actualRestockQty: '-'
      }],
      customer: { nickname: '宋雨琦', phone: '15236806537', userId: '318605592681791488' },
      delivery: {
        type: 'SELF_PICKUP',
        name: '宋雨琦',
        phone: '15236806537',
        address: '浙江省杭州市上城区望江街道望江路16号',
        store: '华强北'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '直播',
        payChannel: '支付宝',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-06-04 11:35', type: 'create', title: '订单已创建', desc: '订单创建，金额 ¥54.18' },
        { time: '2026-06-05 08:15', type: 'arrival', title: '商品已到提货点', desc: '请尽快前往门店提货' },
        {
          time: '2026-06-05 15:30',
          type: 'pickup',
          title: '商品提货',
          desc: '赣南脐橙 果大皮薄 5斤装 提货 2 件（累计已提 2/3）',
          pickup: {
            productName: '赣南脐橙 果大皮薄 5斤装',
            sku: 'SKU-1002…',
            spu: 'SPU-1002…',
            qty: 2,
            pickedQty: 2,
            totalQty: 3,
            operator: '门店核销员'
          }
        },
        {
          time: '2026-06-05 15:30',
          type: 'pickup_partial',
          title: '部分提货',
          desc: '订单尚有商品待提：赣南脐橙 果大皮薄 5斤装（剩 1 件）'
        }
      ],
      storeCommissionRate: 0.15,
      clearingEmpty: false,
      clearing: {
        storeRows: [
          {
            party: '门店',
            name: '华强北',
            rate: '15%',
            amount: '¥8.13',
            status: '已生成',
            remark: '支付成功即时清分'
          }
        ]
      }
    },
    'ORD-3212689201599003': {
      displayId: 'ORD-3212689201599003',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待收货',
        submitTime: '2026-06-03 16:48'
      },
      goods: [{
        id: 'g1',
        name: '新鲜红颜草莓 香甜多汁 500g装',
        tempLayer: '冷藏',
        spec: '规格：500g',
        img: '../user-app/assets/order-product-1.svg',
        spu: 'SPU-1003…',
        sku: 'SKU-1003…',
        barcode: '6901003001003',
        weight: '0.50',
        price: '¥19.59',
        qty: '2',
        pickedQty: 0,
        subtotal: '¥39.18',
        marketing: '拉新赠品',
        aftersaleTag: '退款中'
      }, {
        id: 'g2',
        name: '进口香蕉 香甜软糯 3斤装',
        tempLayer: '常温',
        spec: '规格：3斤',
        img: '../user-app/assets/order-detail-orange.svg',
        spu: 'SPU-1004…',
        sku: 'SKU-1004…',
        barcode: '6901003001004',
        weight: '1.50',
        price: '¥12.00',
        qty: '1',
        pickedQty: 0,
        subtotal: '¥12.00',
        marketing: '拉新赠品',
        aftersaleTag: '退款中'
      }],
      amounts: {
        goods: '¥51.18',
        discount: '-¥5.00',
        shipping: '¥0.00',
        payable: '¥46.18',
        paid: '¥46.18',
        merchant: '¥46.18',
        refund: '¥0.00'
      },
      /* 混合支付演示仅代采订单页消费；零售打开同单号不展示钱包拆分 */
      payLegs: [
        { name: '微信', amount: 30 },
        { name: '钱包余额', amount: 16.18 }
      ],
      paymentCount: 2,
      /* 含仅退款 / 退货退款 / 补货；退款额拆分字段仅代采售后明细使用 */
      aftersales: [{
        id: 'AS-9003-1',
        productName: '新鲜红颜草莓 香甜多汁 500g装',
        type: '退货退款',
        status: '待收货',
        returnQty: 1,
        refundAmount: '¥19.59',
        refundAlipay: '¥0.00',
        refundWechat: '¥12.00',
        refundWallet: '¥7.59',
        refundCoupon: '¥2.50',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }, {
        id: 'AS-9003-2',
        productName: '进口香蕉 香甜软糯 3斤装',
        type: '仅退款',
        status: '退款中',
        returnQty: 1,
        refundAmount: '¥12.00',
        refundAlipay: '¥0.00',
        refundWechat: '¥8.00',
        refundWallet: '¥4.00',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '-¥1.00'
      }, {
        id: 'AS-9003-3',
        productName: '新鲜红颜草莓 香甜多汁 500g装',
        type: '补货',
        /* 零售快递补货：供应商待寄出 */
        status: '待发货',
        applyRestockQty: 1,
        actualRestockQty: '-'
      }],
      customer: { nickname: '赵金芝', phone: '18715449646', userId: '318605592681791502' },
      delivery: {
        type: 'EXPRESS',
        deliveryMode: '快递',
        name: '杜建锋',
        phone: '18715449646',
        address: '萧山区经济开发区鸿兴路158号',
        homeAddress: '浙江省杭州市萧山区鸿兴路158号锦绣家园3幢1201',
        store: '悠悠生鲜超市'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '直播、商城',
        payChannel: '微信',
        marketing: '拉新赠品',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-06-03 16:48', title: '订单已创建', desc: '订单创建，金额 ¥46.18' },
        { time: '2026-06-04 10:00', title: '商家已发货', desc: '快递已发出，配送至用户收货地址' }
      ],
      /*
       * 已支付，但结算未配置门店佣金比例：
       * 仍生成供应商结算 + 平台分佣；不生成门店/商户清分项
       */
      storeCommissionRate: null,
      clearingEmpty: false,
      clearing: {
        summary: { skuCount: 2, itemCount: 4, pending: 0, cleared: 4, abnormal: 0 },
        orderReceivable: '¥23.46',
        orderClearedText: '4/4 已清分',
        orderAbnormal: 0,
        skus: [
          {
            name: '新鲜红颜草莓 香甜多汁 500g装',
            paid: '¥34.18',
            roleCommission: '¥0.34',
            supplierCost: '¥18.00',
            marginRate: '47.34%',
            receivable: '¥18.34',
            clearedCount: 2,
            totalCount: 2,
            abnormalCount: 0,
            rows: [
              {
                payee: '上海冷丰科技有限公司',
                role: '平台',
                account: '6666****6395',
                method: '按比例 1%',
                strategyDefault: true,
                strategyName: '商城结算策略',
                receivable: '¥0.34',
                received: '¥0.00',
                clearStatus: '已清分',
                settleStatus: '待结算',
                bookStatus: '待入账'
              },
              {
                payee: '上海恒业智汇贸易有限公司',
                role: '供应商',
                account: '-',
                method: '采购成本',
                strategyDefault: true,
                strategyName: '商城结算策略',
                receivable: '¥18.00',
                received: '¥0.00',
                clearStatus: '已清分',
                settleStatus: '待结算',
                bookStatus: '待入账'
              }
            ]
          },
          {
            name: '进口香蕉 香甜软糯 3斤装',
            paid: '¥12.00',
            roleCommission: '¥0.12',
            supplierCost: '¥5.00',
            marginRate: '58.33%',
            receivable: '¥5.12',
            clearedCount: 2,
            totalCount: 2,
            abnormalCount: 0,
            rows: [
              {
                payee: '上海冷丰科技有限公司',
                role: '平台',
                account: '6666****6395',
                method: '按比例 1%',
                strategyDefault: true,
                strategyName: '商城结算策略',
                receivable: '¥0.12',
                received: '¥0.00',
                clearStatus: '已清分',
                settleStatus: '待结算',
                bookStatus: '待入账'
              },
              {
                payee: '上海恒业智汇贸易有限公司',
                role: '供应商',
                account: '-',
                method: '采购成本',
                strategyDefault: true,
                strategyName: '商城结算策略',
                receivable: '¥5.00',
                received: '¥0.00',
                clearStatus: '已清分',
                settleStatus: '待结算',
                bookStatus: '待入账'
              }
            ]
          }
        ]
      }
    },
    'ORD-3212689201560682': {
      displayId: 'ORD-3212689201560682',
      progress: {
        completedSteps: 3,
        outcome: 'success',
        status: '已完成',
        submitTime: '2026-06-02 18:03',
        finishTime: '2026-06-03 11:20'
      },
      goods: [{
        id: 'g1',
        name: '精品牛腩 500g',
        tempLayer: '冷藏',
        spec: '规格：500g',
        img: '../user-app/assets/order-product-2.svg',
        spu: 'SPU-3301…',
        sku: 'SKU-3301…',
        weight: '0.50',
        price: '¥18.00',
        qty: '1',
        subtotal: '¥18.00',
        marketing: '福袋奖品',
        aftersaleTag: '已补发'
      }],
      amounts: {
        goods: '¥18.00',
        discount: '-¥3.00',
        shipping: '¥10.00',
        payable: '¥25.00',
        paid: '¥25.00',
        merchant: '¥21.00',
        refund: '¥4.00'
      },
      freight: { original: 10, refunded: 4, cold: 10 },
      paymentCount: 1,
      aftersales: [{
        id: 'AS-0682-1',
        productName: '精品牛腩 500g',
        type: '补货',
        status: '已完成',
        applyRestockQty: 1,
        actualRestockQty: 1
      }],
      customer: { nickname: '赵金芝', phone: '13800001234', userId: '318605592681791499' },
      delivery: {
        type: 'EXPRESS',
        name: '李四',
        phone: '13800001234',
        address: '浙江省杭州市上城区望江街道望江路16号',
        homeAddress: '浙江省杭州市上城区望江街道望江路28号阳光公寓5-602',
        store: '悠悠生鲜超市'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '直播',
        payChannel: '支付宝',
        marketing: '福袋奖品',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: '2026-06-02 18:03', type: 'create', title: '订单已创建', desc: '订单创建，金额 ¥25.00' },
        { time: '2026-06-03 09:00', type: 'ship', title: '商家已发货', desc: '快递已发出，配送至用户收货地址' },
        { time: '2026-06-03 11:20', type: 'success', title: '交易成功', desc: '用户已签收，订单已完成' }
      ],
      storeCommissionRate: 0.12,
      clearingEmpty: false,
      clearing: {
        storeRows: [
          {
            party: '门店',
            name: '悠悠生鲜超市',
            rate: '12%',
            amount: '¥1.80',
            status: '已生成',
            remark: '支付成功即时清分'
          }
        ]
      }
    },
    /* 清分明细演示：SKU 维度分佣 + 供应商采购成本（采购价×售卖系数×下单数量） */
    'ORD-3212689201599201': {
      displayId: 'ORD-3212689201599201',
      progress: {
        completedSteps: 2,
        outcome: null,
        status: '待提货',
        submitTime: '2026-08-07 15:20'
      },
      goods: [{
        id: 'g1',
        name: '哈密瓜-自提',
        spec: '规格：500g',
        img: '../user-app/assets/order-product-1.svg',
        spu: 'SPU-9201…',
        sku: 'SKU-9201…',
        barcode: '6901009201001',
        weight: '0.50',
        price: '¥0.20',
        qty: '1',
        subtotal: '¥0.20',
        marketing: '普通售卖',
        aftersaleTag: '退款中'
      }, {
        id: 'g2',
        name: '无糖酸奶-快递配送',
        spec: '规格：无糖希腊酸奶 400g / 桶装',
        img: '../user-app/assets/order-product-2.svg',
        spu: 'SPU-9202…',
        sku: 'SKU-9202…',
        barcode: '6901009201002',
        weight: '0.40',
        price: '¥0.20',
        qty: '1',
        subtotal: '¥0.20',
        marketing: '普通售卖',
        aftersaleTag: '部分退款'
      }],
      amounts: {
        goods: '¥0.40',
        discount: '¥0.00',
        shipping: '¥6.00',
        payable: '¥6.40',
        paid: '¥6.40',
        merchant: '¥6.40',
        refund: '¥0.00'
      },
      paymentCount: 4,
      /* 收款明细演示：已关闭收款 + 成功收款 + 两笔退款，通道为 APP 收银台 */
      payments: [
        {
          flowNo: 'RF-3526313281910218',
          direction: '退款',
          channel: 'APP收银台',
          status: '成功',
          amount: '¥0.01',
          channelNo: '',
          payNo: '',
          payTime: '2026-08-31 09:51'
        },
        {
          flowNo: 'RF-3526312861011844',
          direction: '退款',
          channel: 'APP收银台',
          status: '成功',
          amount: '¥0.40',
          channelNo: '',
          payNo: '',
          payTime: '2026-08-31 09:50'
        },
        {
          flowNo: 'PAY-3526305636579021',
          direction: '收款',
          channel: 'APP收银台',
          status: '成功',
          amount: '¥0.62',
          channelNo: '5320260831230456',
          payNo: '4200003526305636',
          payTime: '2026-08-31 09:48'
        },
        {
          flowNo: 'PAY-3526303924791108',
          direction: '收款',
          channel: 'APP收银台',
          status: '已关闭',
          amount: '¥0.62',
          channelNo: 'H2026083109478821',
          payNo: '',
          payTime: '-'
        }
      ],
      customer: { nickname: '赵金芝', phone: '13800009201', userId: '318605592681792201' },
      delivery: {
        type: 'SELF_PICKUP',
        deliveryMode: '自提',
        name: '赵金芝',
        phone: '13800009201',
        address: '浙江省湖州市德清县乾元镇天恩路1号',
        store: '德清乾元天恩冷丰店'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: '商城',
        payChannel: '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '待结算',
        commissionStatus: '已清分'
      },
      logs: [
        { time: '2026-08-07 15:20', title: '订单已创建', desc: '订单创建，金额 ¥0.40' },
        { time: '2026-08-07 15:21', title: '支付成功', desc: '已生成清分明细' },
        { time: '2026-08-07 16:00', title: '商品已到提货点', desc: '请尽快前往门店提货' }
      ],
      storeCommissionRate: 0.01,
      clearingEmpty: false,
      clearing: {
        /* 商品分佣项 4 + 承运商运费清分项 1 */
        summary: { skuCount: 1, freightCount: 1, itemCount: 5, pending: 0, cleared: 5, abnormal: 0 },
        orderReceivable: '¥6.02',
        orderClearedText: '5/5 已清分',
        orderAbnormal: 0,
        skus: [{
          name: '哈密瓜-自提',
          paid: '¥0.40',
          roleCommission: '¥0.00',
          /* 供应商采购成本 = 采购价 × 售卖系数 × 下单数量 */
          supplierCost: '¥0.02',
          marginRate: '95.00%',
          receivable: '¥0.02',
          clearedCount: 4,
          totalCount: 4,
          abnormalCount: 0,
          rows: [
            {
              payee: '上海冷丰科技有限公司',
              role: '平台',
              subRole: 'BD扶商',
              account: '6666****6395',
              method: '按比例 1%',
              strategyDefault: true,
              strategyName: '商城结算策略',
              receivable: '¥0.00',
              received: '¥0.00',
              clearStatus: '已清分',
              settleStatus: '待结算',
              bookStatus: '待入账'
            },
            {
              payee: '上海沁香商品供应链管理有限公司',
              role: '商户',
              account: '6666****7448',
              method: '按比例 5%',
              strategyDefault: true,
              strategyName: '商城结算策略',
              receivable: '¥0.00',
              received: '¥0.00',
              clearStatus: '已清分',
              settleStatus: '待结算',
              bookStatus: '待入账'
            },
            {
              payee: '德清乾元天恩冷丰店',
              role: '门店',
              account: '6666****7448',
              method: '按比例 1%',
              strategyDefault: true,
              strategyName: '商城结算策略',
              receivable: '¥0.00',
              received: '¥0.00',
              clearStatus: '已清分',
              settleStatus: '待结算',
              bookStatus: '待入账'
            },
            {
              payee: '上海恒业智汇贸易有限公司',
              role: '供应商',
              account: '-',
              method: '采购成本',
              strategyDefault: true,
              strategyName: '商城结算策略',
              receivable: '¥0.02',
              received: '¥0.00',
              clearStatus: '已清分',
              settleStatus: '待结算',
              bookStatus: '待入账'
            }
          ]
        }],
        /* 运费不参与商品分佣，单独清分至承运商基本账户（平台结算账户 → 承运商） */
        freight: {
          name: '订单运费',
          carrier: '顺丰速运',
          waybillNo: 'SF10992881001',
          paid: '¥6.00',
          receivable: '¥6.00',
          clearedCount: 1,
          totalCount: 1,
          abnormalCount: 0,
          rows: [
            {
              payee: '顺丰速运',
              role: '承运商',
              subRole: '运费结算',
              account: '6666****1100',
              method: '运费全额结算',
              strategyDefault: false,
              strategyName: '承运商运费结算',
              receivable: '¥6.00',
              received: '¥0.00',
              clearStatus: '已清分',
              settleStatus: '待结算',
              bookStatus: '待入账'
            }
          ]
        }
      }
    }
  };

  /**
   * 自提核销 × 售后状态演示单（列表见 mdm_order_retail.html）
   * 用于对照：待审批可确认关闭后核销；已过审禁核销；补货/终态不拦截
   */
  function buildPickupVerifyDemo(cfg) {
    var qty = cfg.qty != null ? cfg.qty : 2;
    var unitPrice = cfg.unitPrice || '¥29.90';
    var subtotal = cfg.subtotal || '¥59.80';
    var good = {
      id: 'g1',
      name: cfg.product,
      spec: cfg.spec || '规格：见包装',
      img: cfg.img || '../user-app/assets/order-product-1.svg',
      spu: cfg.spu || 'SPU-DEMO…',
      sku: cfg.sku || 'SKU-DEMO…',
      barcode: cfg.barcode || '6901999000001',
      weight: cfg.weight || '1.00',
      price: unitPrice,
      qty: String(qty),
      pickedQty: cfg.pickedQty != null ? cfg.pickedQty : 0,
      subtotal: subtotal,
      marketing: cfg.marketing || '普通售卖'
    };
    if (cfg.aftersaleTag) good.aftersaleTag = cfg.aftersaleTag;
    return {
      displayId: cfg.id,
      progress: {
        completedSteps: 3,
        outcome: null,
        status: '待提货',
        submitTime: cfg.submitTime
      },
      goods: [good],
      amounts: {
        goods: subtotal,
        discount: '¥0.00',
        shipping: '¥0.00',
        payable: subtotal,
        paid: subtotal,
        merchant: subtotal,
        refund: cfg.refundAmount || '¥0.00'
      },
      paymentCount: 1,
      listPayNo: cfg.payNo || '',
      payments: [
        {
          flowNo: 'PAY-' + String(cfg.id || '').replace(/\D/g, '').slice(-12) + '01',
          direction: '收款',
          channel: 'APP收银台',
          status: '成功',
          amount: subtotal,
          channelNo: '5320' + String(cfg.id || '').replace(/\D/g, '').slice(-10),
          payNo: cfg.payNo || '',
          payTime: cfg.submitTime
        }
      ],
      aftersales: cfg.aftersales || [],
      customer: {
        nickname: cfg.nickname || '演示用户',
        phone: cfg.phone || '13800000000',
        userId: cfg.userId || '318605592681799000'
      },
      delivery: {
        type: 'SELF_PICKUP',
        name: cfg.nickname || '演示用户',
        phone: cfg.phone || '13800000000',
        address: cfg.address || '浙江省杭州市西湖区文三路 90 号',
        store: cfg.store || '华强北'
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: cfg.scene || '商城',
        payChannel: cfg.payChannel || '微信',
        marketing: cfg.marketing || '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        {
          time: cfg.submitTime,
          type: 'create',
          title: '订单已创建',
          desc: '订单创建，金额 ' + subtotal + (cfg.demoNote ? '（' + cfg.demoNote + '）' : '')
        },
        {
          time: cfg.arriveTime || cfg.submitTime,
          type: 'arrival',
          title: '商品已到提货点',
          desc: '请尽快前往门店提货'
        }
      ],
      clearingEmpty: true
    };
  }

  var PICKUP_VERIFY_DEMOS = [
    {
      id: 'ORD-3212689201599101',
      demoNote: '售后待审批·可核销并关闭售后',
      product: '阳光番茄 500g',
      img: '../user-app/assets/order-product-1.svg',
      submitTime: '2026-06-06 09:10',
      arriveTime: '2026-06-06 14:00',
      nickname: '林小满',
      phone: '13700001101',
      payChannel: '微信',
      payNo: '4200009201599101',
      aftersaleTag: '退款中',
      aftersales: [{
        id: 'AS-9101-1',
        productName: '阳光番茄 500g',
        type: '仅退款',
        status: '待审批',
        returnQty: 1,
        refundAmount: '¥29.90',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    },
    {
      id: 'ORD-3212689201599102',
      demoNote: '退货退款待退货·已过审禁核销',
      product: '高山娃娃菜 400g',
      img: '../user-app/assets/order-product-2.svg',
      submitTime: '2026-06-06 09:22',
      arriveTime: '2026-06-06 14:10',
      nickname: '周可欣',
      phone: '13700001102',
      payChannel: '支付宝',
      payNo: '2026083101599102',
      aftersaleTag: '退款中',
      aftersales: [{
        id: 'AS-9102-1',
        productName: '高山娃娃菜 400g',
        type: '退货退款',
        status: '待退货',
        returnQty: 1,
        refundAmount: '¥29.90',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    },
    {
      id: 'ORD-3212689201599103',
      demoNote: '退货退款待收货·已过审禁核销',
      product: '紫薯 1kg',
      img: '../user-app/assets/order-product-3.svg',
      submitTime: '2026-06-06 09:35',
      arriveTime: '2026-06-06 14:20',
      nickname: '韩冬梅',
      phone: '13700001103',
      payChannel: '微信',
      payNo: '4200009201599103',
      aftersaleTag: '退款中',
      aftersales: [{
        id: 'AS-9103-1',
        productName: '紫薯 1kg',
        type: '退货退款',
        status: '待收货',
        returnQty: 1,
        refundAmount: '¥29.90',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    },
    {
      id: 'ORD-3212689201599104',
      demoNote: '仅退款退款异常·已过审禁核销',
      product: '西兰花 600g',
      img: '../user-app/assets/order-detail-orange.svg',
      submitTime: '2026-06-06 09:48',
      arriveTime: '2026-06-06 14:30',
      nickname: '陈晓东',
      phone: '13700001104',
      payChannel: '支付宝',
      payNo: '2026083101599104',
      aftersaleTag: '退款中',
      aftersales: [{
        id: 'AS-9104-1',
        productName: '西兰花 600g',
        type: '仅退款',
        status: '退款异常',
        returnQty: 1,
        refundAmount: '¥29.90',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    },
    {
      id: 'ORD-3212689201599105',
      demoNote: '仅补货待收货·不拦截核销',
      product: '奶油生菜 300g',
      img: '../user-app/assets/order-product-1.svg',
      submitTime: '2026-06-06 10:05',
      arriveTime: '2026-06-06 15:00',
      nickname: '顾清清',
      phone: '13700001105',
      payChannel: '微信',
      payNo: '4200009201599105',
      aftersaleTag: '补发中',
      aftersales: [{
        id: 'AS-9105-1',
        productName: '奶油生菜 300g',
        type: '补货',
        status: '待收货',
        applyRestockQty: 1,
        actualRestockQty: '-'
      }]
    },
    {
      id: 'ORD-3212689201599106',
      demoNote: '无售后·正常核销',
      product: '黄瓜 500g',
      img: '../user-app/assets/order-product-2.svg',
      submitTime: '2026-06-06 10:18',
      arriveTime: '2026-06-06 15:10',
      nickname: '马文博',
      phone: '13700001106',
      payChannel: '支付宝',
      payNo: '2026083101599106',
      aftersales: []
    },
    {
      id: 'ORD-3212689201599107',
      demoNote: '退款已完成部分·不拦截核销',
      product: '红颜草莓 250g',
      img: '../user-app/assets/order-product-1.svg',
      qty: 3,
      unitPrice: '¥19.90',
      subtotal: '¥59.70',
      submitTime: '2026-06-06 10:30',
      arriveTime: '2026-06-06 15:20',
      nickname: '许念慈',
      phone: '13700001107',
      payChannel: '微信',
      payNo: '4200009201599107',
      aftersaleTag: '部分退款',
      refundAmount: '¥19.90',
      aftersales: [{
        id: 'AS-9107-1',
        productName: '红颜草莓 250g',
        type: '仅退款',
        status: '已完成',
        returnQty: 1,
        refundAmount: '¥19.90',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    },
    {
      id: 'ORD-3212689201599108',
      demoNote: '售后已拒绝·不拦截核销',
      product: '甜玉米 2根',
      img: '../user-app/assets/order-product-3.svg',
      submitTime: '2026-06-06 10:42',
      arriveTime: '2026-06-06 15:30',
      nickname: '沈若兰',
      phone: '13700001108',
      payChannel: '支付宝',
      payNo: '2026083101599108',
      aftersales: [{
        id: 'AS-9108-1',
        productName: '甜玉米 2根',
        type: '仅退款',
        status: '已拒绝',
        returnQty: 1,
        refundAmount: '¥29.90',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    }
  ];

  PICKUP_VERIFY_DEMOS.forEach(function (cfg) {
    DETAILS[cfg.id] = buildPickupVerifyDemo(cfg);
  });

  /** 批量退款演示：近 7 天内、可售后的多 SKU 订单；多单共用「阳光番茄 500g」方便按商品搜 */
  function buildBatchRefundMultiSkuDemo(cfg) {
    var goods = (cfg.goods || []).map(function (g, i) {
      var qty = g.qty || 1;
      var unit = parseFloat(String(g.price || '0').replace(/[^\d.-]/g, '')) || 0;
      return {
        id: 'g' + (i + 1),
        name: g.name,
        spec: g.spec || '规格：见包装',
        img: g.img || '../user-app/assets/order-product-1.svg',
        spu: g.spu || ('SPU-93' + (i + 1) + '…'),
        sku: g.sku || ('SKU-93' + (i + 1) + '…'),
        barcode: g.barcode || ('69019993000' + (i + 1)),
        weight: g.weight || '0.50',
        price: g.price,
        qty: String(qty),
        subtotal: '¥' + (unit * qty).toFixed(2),
        marketing: '普通售卖'
      };
    });
    return {
      displayId: cfg.id,
      progress: {
        completedSteps: cfg.mode === 'express' ? 2 : 3,
        outcome: null,
        status: cfg.status,
        submitTime: cfg.submitTime
      },
      goods: goods,
      amounts: {
        goods: cfg.goodsAmt,
        discount: cfg.discount || '¥0.00',
        coupon: cfg.coupon || '¥0.00',
        points: cfg.points || 0,
        pointsDiscount: cfg.pointsDiscount || '¥0.00',
        shipping: '¥0.00',
        payable: cfg.paid,
        paid: cfg.paid,
        merchant: cfg.paid,
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: cfg.aftersales || [],
      customer: { nickname: cfg.nickname, phone: cfg.phone, userId: cfg.userId },
      delivery: {
        type: cfg.mode === 'warehouse' || cfg.mode === 'delivery'
          ? 'DELIVERY'
          : cfg.mode === 'express'
            ? 'EXPRESS'
            : 'SELF_PICKUP',
        deliveryMode: cfg.mode === 'warehouse' || cfg.mode === 'delivery'
          ? '配送'
          : cfg.mode === 'express'
            ? '快递'
            : '自提',
        name: cfg.receiver || cfg.nickname,
        phone: cfg.phone,
        address: cfg.address || '浙江省杭州市西湖区文三路168号',
        store: cfg.store
      },
      tags: {
        channel: 'MINI_PROGRAM',
        orderScene: cfg.scene || '商城',
        payChannel: cfg.pay === 'alipay' ? '支付宝' : '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        { time: cfg.submitTime, title: '订单已创建', desc: '订单创建，金额 ' + cfg.paid },
        { time: cfg.submitTime, title: '支付成功', desc: '支付成功' }
      ],
      clearingEmpty: true
    };
  }

  [
    {
      id: 'ORD-3212689201599301',
      mode: 'pickup',
      status: '待提货',
      submitTime: '2026-09-11 20:15',
      nickname: '周晓棠',
      receiver: '周晓棠',
      phone: '13800009301',
      userId: '318605592681793001',
      store: '华强北',
      pay: 'wechat',
      scene: '商城',
      goodsAmt: '¥25.60',
      coupon: '¥5.00',
      points: 0,
      pointsDiscount: '¥0.00',
      discount: '-¥5.00',
      paid: '¥20.60',
      goods: [
        { name: '阳光番茄 500g', spec: '规格：500g', price: '¥9.90', qty: 2, sku: 'SKU-TOMATO', img: '../user-app/assets/order-product-1.svg' },
        { name: '黄瓜 500g', spec: '规格：500g', price: '¥5.80', qty: 1, sku: 'SKU-CUCUMBER', img: '../user-app/assets/order-product-2.svg' }
      ],
      aftersales: [{
        id: 'AS-9301-1',
        productName: '黄瓜 500g',
        type: '仅退款',
        status: '待审批',
        returnQty: 1,
        refundAmount: '¥5.80',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    },
    {
      id: 'ORD-3212689201599302',
      mode: 'express',
      status: '待发货',
      submitTime: '2026-09-11 14:08',
      nickname: '陈予安',
      receiver: '陈予安',
      phone: '13600009302',
      userId: '318605592681793002',
      store: '悠悠生鲜超市',
      pay: 'wechat',
      scene: '商城',
      address: '浙江省杭州市上城区望江街道望江路16号',
      goodsAmt: '¥27.96',
      coupon: '¥3.00',
      points: 200,
      pointsDiscount: '¥2.00',
      discount: '-¥5.00',
      paid: '¥22.96',
      goods: [
        { name: '阳光番茄 500g', spec: '规格：500g', price: '¥9.90', qty: 1, sku: 'SKU-TOMATO', img: '../user-app/assets/order-product-1.svg' },
        { name: '赣南脐橙 果大皮薄 5斤装', spec: '规格：5斤', price: '¥18.06', qty: 1, sku: 'SKU-ORANGE', img: '../user-app/assets/order-product-2.svg' }
      ]
    },
    {
      id: 'ORD-3212689201599303',
      mode: 'pickup',
      status: '待提货',
      submitTime: '2026-09-10 19:42',
      nickname: '何清和',
      receiver: '何清和',
      phone: '13700009303',
      userId: '318605592681793003',
      store: '德清乾元天恩冷丰店',
      pay: 'alipay',
      scene: '直播',
      goodsAmt: '¥47.70',
      coupon: '¥8.00',
      points: 500,
      pointsDiscount: '¥5.00',
      discount: '-¥13.00',
      paid: '¥34.70',
      goods: [
        { name: '阳光番茄 500g', spec: '规格：500g', price: '¥9.90', qty: 3, sku: 'SKU-TOMATO', img: '../user-app/assets/order-product-1.svg' },
        { name: '精品牛腩 500g', spec: '规格：500g', price: '¥18.00', qty: 1, sku: 'SKU-BEEF', img: '../user-app/assets/order-product-3.svg' }
      ]
    },
    {
      id: 'ORD-3212689201599304',
      mode: 'express',
      status: '待发货',
      submitTime: '2026-09-10 11:20',
      nickname: '苏晚晴',
      receiver: '苏晚晴',
      phone: '13500009304',
      userId: '318605592681793004',
      store: '华强北',
      pay: 'wechat',
      scene: '商城',
      address: '浙江省杭州市西湖区文三路168号1幢502室',
      goodsAmt: '¥17.50',
      coupon: '¥1.50',
      points: 50,
      pointsDiscount: '¥0.50',
      discount: '-¥2.00',
      paid: '¥15.50',
      goods: [
        { name: '黄瓜 500g', spec: '规格：500g', price: '¥5.80', qty: 2, sku: 'SKU-CUCUMBER', img: '../user-app/assets/order-product-2.svg' },
        { name: '新鲜鲫鱼 300g', spec: '规格：300g', price: '¥5.90', qty: 1, sku: 'SKU-FISH', img: '../user-app/assets/order-product-4.svg' }
      ]
    },
    {
      id: 'ORD-3212689201599401',
      mode: 'warehouse',
      status: '待发货',
      submitTime: '2026-09-11 19:20',
      nickname: '江晚宁',
      receiver: '江晚宁',
      phone: '13800009401',
      userId: '318605592681794001',
      store: '华强北',
      pay: 'wechat',
      scene: '商城',
      goodsAmt: '¥25.60',
      coupon: '¥4.00',
      points: 0,
      pointsDiscount: '¥0.00',
      discount: '-¥4.00',
      paid: '¥21.60',
      goods: [
        { name: '阳光番茄 500g', spec: '规格：500g', price: '¥9.90', qty: 2, sku: 'SKU-TOMATO', img: '../user-app/assets/order-product-1.svg' },
        { name: '黄瓜 500g', spec: '规格：500g', price: '¥5.80', qty: 1, sku: 'SKU-CUCUMBER', img: '../user-app/assets/order-product-2.svg' }
      ],
      aftersales: [{
        id: 'AS-9401-1',
        productName: '黄瓜 500g',
        type: '仅退款',
        status: '待审批',
        returnQty: 1,
        refundAmount: '¥5.80',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }]
    },
    {
      id: 'ORD-3212689201599402',
      mode: 'express',
      status: '待发货',
      submitTime: '2026-09-11 13:05',
      nickname: '陆承安',
      receiver: '陆承安',
      phone: '13600009402',
      userId: '318605592681794002',
      store: '悠悠生鲜超市',
      pay: 'alipay',
      scene: '商城',
      address: '浙江省杭州市上城区望江街道望江路16号',
      goodsAmt: '¥27.96',
      coupon: '¥2.50',
      points: 180,
      pointsDiscount: '¥1.80',
      discount: '-¥4.30',
      paid: '¥23.66',
      goods: [
        { name: '阳光番茄 500g', spec: '规格：500g', price: '¥9.90', qty: 1, sku: 'SKU-TOMATO', img: '../user-app/assets/order-product-1.svg' },
        { name: '赣南脐橙 果大皮薄 5斤装', spec: '规格：5斤', price: '¥18.06', qty: 1, sku: 'SKU-ORANGE', img: '../user-app/assets/order-product-2.svg' }
      ]
    },
    {
      id: 'ORD-3212689201599403',
      mode: 'warehouse',
      status: '待发货',
      submitTime: '2026-09-10 18:40',
      nickname: '沈清晏',
      receiver: '沈清晏',
      phone: '13700009403',
      userId: '318605592681794003',
      store: '德清乾元天恩冷丰店',
      pay: 'wechat',
      scene: '直播',
      goodsAmt: '¥47.70',
      coupon: '¥6.00',
      points: 400,
      pointsDiscount: '¥4.00',
      discount: '-¥10.00',
      paid: '¥37.70',
      goods: [
        { name: '阳光番茄 500g', spec: '规格：500g', price: '¥9.90', qty: 3, sku: 'SKU-TOMATO', img: '../user-app/assets/order-product-1.svg' },
        { name: '精品牛腩 500g', spec: '规格：500g', price: '¥18.00', qty: 1, sku: 'SKU-BEEF', img: '../user-app/assets/order-product-3.svg' }
      ]
    },
    {
      id: 'ORD-3212689201599404',
      mode: 'express',
      status: '待发货',
      submitTime: '2026-09-10 10:12',
      nickname: '顾知夏',
      receiver: '顾知夏',
      phone: '13500009404',
      userId: '318605592681794004',
      store: '华强北',
      pay: 'alipay',
      scene: '商城',
      address: '浙江省杭州市西湖区文三路168号1幢502室',
      goodsAmt: '¥17.50',
      coupon: '¥1.20',
      points: 80,
      pointsDiscount: '¥0.80',
      discount: '-¥2.00',
      paid: '¥15.50',
      goods: [
        { name: '黄瓜 500g', spec: '规格：500g', price: '¥5.80', qty: 2, sku: 'SKU-CUCUMBER', img: '../user-app/assets/order-product-2.svg' },
        { name: '新鲜鲫鱼 300g', spec: '规格：300g', price: '¥5.90', qty: 1, sku: 'SKU-FISH', img: '../user-app/assets/order-product-4.svg' }
      ]
    }
  ].forEach(function (cfg) {
    DETAILS[cfg.id] = buildBatchRefundMultiSkuDemo(cfg);
  });

  var MID_STEPS = ['提交订单', '待接单', '待发货', '待收货', '待提货'];
  var PROXY_MID_STEPS = ['提交订单', '待接单', '待发货', '待收货'];
  /* 自提不走订货单：支付截单后跳过待发货/待收货，直接待核销 */
  var SPOT_MID_STEPS = ['提交订单', '待接单', '待核销'];

  function isRetailExpressDetail(detail, row) {
    if (isProxyOrderPage()) return false;
    if (detail && detail.delivery) {
      var typeLabel = retailDeliveryLabel(detail.delivery.type || detail.delivery.deliveryMode);
      if (typeLabel === '快递') return true;
    }
    if (row) {
      if ((row.getAttribute('data-delivery-mode') || '') === 'express') return true;
      if (readDeliveryModeFromRow(row) === '快递') return true;
    }
    return false;
  }

  function usesExpressProgress(detail, row) {
    return isProxyOrderPage() || isRetailExpressDetail(detail, row);
  }

  function isSpotDirectVerifyDetail(detail) {
    if (!detail || isProxyOrderPage()) return false;
    if (detail.spotDirectVerify) return true;
    var goods = detail.goods || [];
    if (!goods.length) return false;
    return goods.every(function (g) {
      return !!(g && (g.fulfillTag === '现货直核' || g.spotDirectVerify || g.skipDemandSummary));
    });
  }

  function applySpotDirectVerifyDetail(detail) {
    if (isProxyOrderPage()) return detail;
    var api = window.OrderCutoffRuntime;
    if (!api || typeof api.applySpotDirectVerify !== 'function') return detail;
    return api.applySpotDirectVerify(detail);
  }

  function getMidSteps(detail, row) {
    if (usesExpressProgress(detail, row)) return PROXY_MID_STEPS;
    if (isSpotDirectVerifyDetail(detail)) return SPOT_MID_STEPS;
    return MID_STEPS;
  }

  function normalizeProgressByMode(progress, isExpress) {
    if (!progress) return progress;
    var p = Object.assign({}, progress);
    var midLen = isExpress ? PROXY_MID_STEPS.length : MID_STEPS.length;
    if (isExpress && (p.status === '待提货' || p.status === '部分提货')) {
      p.status = '待收货';
    }
    /* 自提：提交订单 → 待接单 → 待发货 → 待收货 → 待提货 → 交易成功
       快递：提交订单 → 待接单 → 待发货 → 待收货 → 交易成功 */
    if (p.status === '待接单') {
      p.completedSteps = 1;
    } else if (p.status === '待发货' || p.status === '已支付') {
      p.completedSteps = 2;
    } else if (p.status === '待收货') {
      p.completedSteps = 3;
    } else if (p.status === '待核销') {
      p.completedSteps = isExpress ? 3 : 2;
    } else if (p.status === '待提货' || p.status === '部分提货') {
      p.completedSteps = 4;
    } else if (p.status === '已完成' || p.status === '交易成功' || p.outcome === 'success') {
      p.completedSteps = midLen;
    } else if (p.status === '已关闭' || p.status === '交易失败' || p.outcome === 'failed') {
      p.completedSteps = Math.min(p.completedSteps || 1, midLen);
    }
    return p;
  }

  function normalizeProxyProgress(progress) {
    return normalizeProgressByMode(progress, true);
  }

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function resolveProgress(progress, row) {
    if (progress && progress.status) return progress;
    return inferProgressFromRow(row);
  }

  function inferProgressFromRow(row) {
    var statusEl = row
      ? row.querySelector('.order-status-cell .order-tag') ||
        row.querySelector('.order-tag:not(.order-tag--sale):not(.order-tag--scene)')
      : null;
    var statusText = statusEl ? statusEl.textContent.trim() : '';
    var cells = row ? row.querySelectorAll('td') : [];
    var submitTime = cells[1] ? cells[1].textContent.trim() : '';
    var base = {
      completedSteps: 1,
      outcome: null,
      status: '待接单',
      submitTime: submitTime
    };

    if (statusText === '已关闭' || statusText === '已取消' || statusText === '交易失败') {
      return {
        completedSteps: 1,
        outcome: 'failed',
        status: statusText === '交易失败' ? '交易失败' : '已关闭',
        submitTime: submitTime,
        finishTime: submitTime
      };
    }
    if (statusText === '已完成' || statusText === '交易成功') {
      return {
        completedSteps: MID_STEPS.length,
        outcome: 'success',
        status: statusText === '交易成功' ? '交易成功' : '已完成',
        submitTime: submitTime,
        finishTime: submitTime
      };
    }
    if (statusText === '待支付' || statusText === '已创建') {
      return {
        completedSteps: 0,
        outcome: null,
        status: statusText === '待支付' ? '待支付' : '已创建',
        submitTime: submitTime
      };
    }
    if (statusText === '待接单') {
      return {
        completedSteps: 1,
        outcome: null,
        status: '待接单',
        submitTime: submitTime
      };
    }
    if (statusText === '待发货' || statusText === '已支付') {
      return {
        completedSteps: 2,
        outcome: null,
        status: statusText === '已支付' ? '已支付' : '待发货',
        submitTime: submitTime
      };
    }
    if (statusText === '待核销') {
      return {
        completedSteps: 2,
        outcome: null,
        status: '待核销',
        submitTime: submitTime
      };
    }
    if (statusText === '待提货') {
      return {
        completedSteps: 4,
        outcome: null,
        status: '待提货',
        submitTime: submitTime
      };
    }
    if (statusText === '部分提货') {
      return {
        completedSteps: 4,
        outcome: null,
        status: '待提货',
        submitTime: submitTime
      };
    }
    if (statusText === '待收货') {
      return {
        completedSteps: 3,
        outcome: null,
        status: '待收货',
        submitTime: submitTime
      };
    }
    return base;
  }

  function buildSteps(detail) {
    var progress = detail.progress || {};
    var wrap = el('div', 'order-detail-steps');
    var completedSteps = progress.completedSteps || 0;
    var outcome = progress.outcome || null;
    var midSteps = getMidSteps(detail);

    midSteps.forEach(function (label, index) {
      var step = el('div', 'order-detail-step');
      if (index < completedSteps) step.classList.add('is-done');
      if (!outcome && index === completedSteps) step.classList.add('is-current');
      var icon = el('div', 'order-detail-step__icon', String(index + 1));
      step.appendChild(icon);
      step.appendChild(el('div', 'order-detail-step__label', label));
      if (index === 0 && progress.submitTime) {
        step.appendChild(el('div', 'order-detail-step__time', progress.submitTime));
      }
      wrap.appendChild(step);
    });

    var finalStep = el('div', 'order-detail-step');
    var finalLabel = '交易成功';
    if (outcome === 'failed') {
      finalLabel = '交易失败';
      finalStep.classList.add('is-done', 'is-failed');
    } else if (outcome === 'success') {
      finalStep.classList.add('is-done', 'is-success');
    }
    var finalIcon = el('div', 'order-detail-step__icon', String(midSteps.length + 1));
    finalStep.appendChild(finalIcon);
    finalStep.appendChild(el('div', 'order-detail-step__label', finalLabel));
    if (progress.finishTime && outcome) {
      finalStep.appendChild(el('div', 'order-detail-step__time', progress.finishTime));
    }
    wrap.appendChild(finalStep);
    return wrap;
  }

  function getProgressStatusClass(status) {
    if (window.OrderRetailStatus && window.OrderRetailStatus.isSuccess(status)) return 'order-detail-status--completed';
    if (window.OrderRetailStatus && window.OrderRetailStatus.isFailed(status)) return 'order-detail-status--closed';
    if (status === '已完成' || status === '交易成功') return 'order-detail-status--completed';
    if (status === '已关闭' || status === '交易失败') return 'order-detail-status--closed';
    if (status === '部分提货') return 'order-detail-status--partial';
    return 'order-detail-status--progress';
  }

  function buildProgressStatusTag(status) {
    var label = status;
    if (window.OrderRetailStatus) {
      label = window.OrderRetailStatus.display(status);
    }
    return el('span', 'order-detail-status ' + getProgressStatusClass(status), label);
  }

  function parsePrice(str) {
    if (typeof str === 'number') return str;
    if (!str) return 0;
    return parseFloat(String(str).replace(/[¥,\s]/g, '')) || 0;
  }

  /** 代采商品温层 → 费率表物流类型：冷藏/冷冻走冷链 */
  function resolveGoodLogisticsType(g) {
    var api = window.TmsLogisticsRate;
    var temp = (g && g.tempLayer) || '';
    if (!temp && api && typeof api.resolveTempLayer === 'function') {
      temp = api.resolveTempLayer({
        title: g.name,
        name: g.name,
        id: g.sku || g.id,
        tempLayer: g.tempLayer
      });
    }
    if (!temp) {
      var name = (g && g.name) || '';
      if (/冷冻/.test(name)) temp = '冷冻';
      else if (/冷藏|车厘子|草莓|小龙虾|牛腩|鲫鱼|虾|猪心/.test(name)) temp = '冷藏';
      else temp = '常温';
    }
    if (api && typeof api.logisticsTypeFromTemp === 'function') {
      return api.logisticsTypeFromTemp(temp);
    }
    return temp === '冷藏' || temp === '冷冻' ? '冷链' : '常温';
  }

  function classifyProxyGoods(goods) {
    var hasAmbient = false;
    var hasCold = false;
    (goods || []).forEach(function (g) {
      if (resolveGoodLogisticsType(g) === '冷链') hasCold = true;
      else hasAmbient = true;
    });
    return { hasAmbient: hasAmbient, hasCold: hasCold };
  }

  function readProxyUpstairsPref() {
    try {
      var raw = localStorage.getItem('ua_checkout_upstairs_v1');
      if (raw) {
        var pref = JSON.parse(raw);
        return {
          hasElevator: !pref || pref.hasElevator !== false,
          floor: pref && pref.floor != null && pref.floor !== '' ? pref.floor : 2
        };
      }
    } catch (e) {
      /* ignore */
    }
    return { hasElevator: true, floor: 2 };
  }

  function resolveProxyFreightSplit(detail, amounts) {
    var freight = detail && detail.freight;
    var goods = (detail && detail.goods) || [];
    var types = classifyProxyGoods(goods);
    var ambient = null;
    var cold = null;
    var insure = freight && freight.insure != null ? Number(freight.insure) : (freight && freight.insureFee != null ? Number(freight.insureFee) : null);
    var deliver = freight && freight.deliver != null ? Number(freight.deliver) : (freight && freight.deliverFee != null ? Number(freight.deliverFee) : null);
    var upstairs = freight && freight.upstairs != null ? Number(freight.upstairs) : (freight && freight.upstairsFee != null ? Number(freight.upstairsFee) : null);
    if (freight && (freight.ambient != null || freight.cold != null)) {
      ambient = Number(freight.ambient) || 0;
      cold = Number(freight.cold) || 0;
    }
    if (ambient == null || cold == null || insure == null || deliver == null || upstairs == null) {
      var api = window.TmsLogisticsRate;
      if (api && typeof api.quoteOrder === 'function') {
        var destAddr = (detail && detail.delivery && (detail.delivery.homeAddress || detail.delivery.address)) || '';
        var quote = api.quoteOrder({
          channel: api.CHANNEL_PROXY,
          fulfill: 'platform',
          address: destAddr,
          items: goods.map(function (g) {
            return {
              name: g.name,
              title: g.name,
              qty: parseInt(g.qty, 10) || 1,
              price: parsePrice(g.price),
              gross: parseFloat(g.weight) || 0,
              tempLayer: g.tempLayer
            };
          }),
          services: { insure: true, deliver: true, upstairs: true },
          upstairs: (freight && freight.upstairsPref) || readProxyUpstairsPref()
        });
        var summary = quote.serviceSummary || {};
        if (ambient == null) ambient = quote.ambient.empty ? 0 : (quote.ambient.amount || 0);
        if (cold == null) cold = quote.cold.empty ? 0 : (quote.cold.amount || 0);
        types.hasAmbient = !quote.ambient.empty;
        types.hasCold = !quote.cold.empty;
        if (insure == null) insure = summary.insure && summary.insure.available ? summary.insure.amount : 0;
        if (deliver == null) deliver = summary.deliver && summary.deliver.available ? summary.deliver.amount : 0;
        if (upstairs == null) upstairs = summary.upstairs && summary.upstairs.available ? summary.upstairs.amount : 0;
      }
    }
    if (ambient == null && cold == null) {
      var shipping = parsePrice(amounts && amounts.shipping);
      if (types.hasCold && !types.hasAmbient) {
        ambient = 0;
        cold = shipping;
      } else if (types.hasAmbient && !types.hasCold) {
        ambient = shipping;
        cold = 0;
      } else {
        ambient = shipping;
        cold = 0;
      }
    }
    if (!types.hasAmbient && !types.hasCold) types.hasAmbient = true;
    ambient = ambient || 0;
    cold = cold || 0;
    insure = Number(insure) || 0;
    deliver = Number(deliver) || 0;
    upstairs = Number(upstairs) || 0;
    var total = freight && freight.total != null
      ? Number(freight.total) || 0
      : Math.round((ambient + cold + insure + deliver + upstairs) * 100) / 100;
    return {
      hasAmbient: types.hasAmbient,
      hasCold: types.hasCold,
      ambient: ambient,
      cold: cold,
      insure: insure,
      deliver: deliver,
      upstairs: upstairs,
      total: total
    };
  }

  function isProxyDeliveryOrder(detail) {
    if (!isProxyOrderPage()) return false;
    var mode = '';
    if (detail && detail.delivery) {
      mode = detail.delivery.deliveryMode || detail.delivery.type || detail.delivery.mode || '';
    }
    if (!String(mode).trim()) return true;
    var label = retailDeliveryLabel(mode);
    if (label === '快递' || label === '自提') return false;
    if (mode === 'express' || mode === 'EXPRESS' || mode === 'store' || mode === 'pickup' || mode === 'SELF_PICKUP') return false;
    return true;
  }

  function buildFreightRowsHtml(detail, amounts) {
    var freight = detail && detail.freight ? detail.freight : {};
    var refunded = parsePrice(freight.refunded);
    if (!isProxyDeliveryOrder(detail)) {
      var original = parsePrice(freight.original != null ? freight.original : freight.total);
      if (!(original > 0) && amounts) original = parsePrice(amounts.shipping);
      var net = Math.max(0, Math.round((original - refunded) * 100) / 100);
      return (
        '<div class="order-detail-amount-row"><span>+ 运费</span><span>' +
        (net > 0 ? formatMoney(net) : '免运费') +
        '</span></div>'
      );
    }
    var split = resolveProxyFreightSplit(detail, amounts);
    var ratio = split.total > 0 ? Math.max(0, split.total - refunded) / split.total : 0;
    function scaleFreight(n) {
      return Math.round((Number(n) || 0) * ratio * 100) / 100;
    }
    var lines = [];
    if (split.hasAmbient) lines.push({ name: '常温运费', amount: scaleFreight(split.ambient) });
    if (split.hasCold) lines.push({ name: '冷链运费', amount: scaleFreight(split.cold) });
    if (split.insure > 0) lines.push({ name: '保价费', amount: scaleFreight(split.insure) });
    if (split.deliver > 0) lines.push({ name: '派送费', amount: scaleFreight(split.deliver) });
    if (split.upstairs > 0) lines.push({ name: '上楼费', amount: scaleFreight(split.upstairs) });
    var netTotal = Math.max(0, Math.round((split.total - refunded) * 100) / 100);
    var totalText = netTotal > 0 ? formatMoney(netTotal) : '免运费';
    if (!lines.length || netTotal <= 0) {
      return (
        '<div class="order-detail-amount-row"><span>+ 运费</span><span>' +
        totalText +
        '</span></div>'
      );
    }
    var legs = lines
      .map(function (line) {
        return (
          '<div class="order-detail-pay-leg-row">' +
          '<span class="order-detail-pay-leg-name">' +
          line.name +
          '</span>' +
          '<span class="order-detail-freight-leg-amount">' +
          formatMoney(line.amount) +
          '</span></div>'
        );
      })
      .join('');
    return (
      '<div class="order-detail-amount-row order-detail-amount-row--freight">' +
      '<span>+ 运费</span>' +
      '<span class="order-detail-freight-wrap">' +
      '<span class="order-detail-freight-line">' +
      '<span>' +
      totalText +
      '</span>' +
      '<button type="button" class="order-detail-pay-legs-toggle" data-freight-legs-toggle aria-expanded="false" aria-label="展开运费明细">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<path d="M6 9l6 6 6-6"/></svg>' +
      '</button></span>' +
      '<div class="order-detail-pay-legs" data-freight-legs hidden>' +
      legs +
      '</div></span></div>'
    );
  }

  function isFreightRefundAftersale(item) {
    return !!(
      item &&
      (item.refundScene === 'ORDER_FREIGHT' || item.type === '退运费' || item.reason === '退运费')
    );
  }

  function allocateMoneyByWeights(total, weights) {
    var n = (weights || []).length;
    var out = [];
    var sum = 0;
    var i;
    for (i = 0; i < n; i++) sum += Math.max(0, Number(weights[i]) || 0);
    if (!(total > 0) || !(sum > 0) || !n) {
      for (i = 0; i < n; i++) out.push(0);
      return out;
    }
    var used = 0;
    for (i = 0; i < n; i++) {
      var part =
        i === n - 1
          ? Math.round((total - used) * 100) / 100
          : Math.round(((total * (Number(weights[i]) || 0)) / sum) * 100) / 100;
      if (part < 0) part = 0;
      out.push(part);
      used += part;
    }
    return out;
  }

  function syncGoodsFreightRemain(detail) {
    if (!detail) return;
    var goods = detail.goods || [];
    var freight = detail.freight || {};
    var original = parsePrice(freight.original != null ? freight.original : freight.total);
    if (!(original > 0) && detail.amounts) original = parsePrice(detail.amounts.shipping);
    var refunded = parsePrice(freight.refunded);
    var remain = Math.max(0, Math.round((original - refunded) * 100) / 100);
    if (!(original > 0) || !goods.length) return;
    var hasAlloc = goods.some(function (g) {
      return Number(g && g.allocatedFreight) > 0;
    });
    var weights = goods.map(function (g) {
      if (hasAlloc) return Number(g && g.allocatedFreight) || 0;
      return parsePrice(g && (g.subtotal || g.price)) || 1;
    });
    var parts = allocateMoneyByWeights(remain, weights);
    goods.forEach(function (g, idx) {
      if (!g) return;
      g.remainFreight = parts[idx] || 0;
    });
  }

  function goodsShowFreightCol(goods) {
    return (goods || []).some(function (g) {
      return g && (g.remainFreight != null || Number(g.allocatedFreight) > 0);
    });
  }

  function formatMoney(n) {
    return '¥' + n.toFixed(2);
  }

  function formatNow() {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function normalizeGood(item, index) {
    var qty = parseInt(item.qty, 10) || 1;
    var pickedQty = item.pickedQty || 0;
    var unitPrice = item.unitPrice != null ? item.unitPrice : parsePrice(item.price);
    return {
      id: item.id || ('g' + (index + 1)),
      name: item.name,
      spec: item.spec,
      img: resolveMdmGoodsImg(item.img),
      spu: item.spu,
      sku: item.sku,
      weight: item.weight,
      price: item.price || formatMoney(unitPrice),
      qty: qty,
      pickedQty: pickedQty,
      unitPrice: unitPrice,
      subtotal: item.subtotal || formatMoney(unitPrice * qty),
      marketing: item.marketing,
      tempLayer: item.tempLayer || '',
      fulfillTag: item.fulfillTag || '',
      skipDemandSummary: !!item.skipDemandSummary,
      spotDirectVerify: !!item.spotDirectVerify,
      productTags: item.productTags || item.tags || [],
      allocatedFreight: item.allocatedFreight != null ? Number(item.allocatedFreight) || 0 : null,
      remainFreight: item.remainFreight != null ? Number(item.remainFreight) : null
    };
  }

  function isPickupOrder(status, detail, row) {
    if (isProxyOrderPage()) return false;
    if (isRetailExpressDetail(detail, row)) return false;
    if (window.OrderRetailStatus && typeof window.OrderRetailStatus.isVerifyReady === 'function') {
      return window.OrderRetailStatus.isVerifyReady(status);
    }
    return status === '待提货' || status === '待核销' || status === '部分提货';
  }

  function hasPartialPickup(goods) {
    return goods.some(function (g) {
      return g.pickedQty > 0 && getGoodRemaining(g) > 0;
    });
  }

  function getGoodRemaining(g) {
    return Math.max(0, g.qty - g.pickedQty);
  }

  function getGoodPickupTag(g) {
    var remaining = getGoodRemaining(g);
    if (remaining === 0) return { text: '已提货', cls: 'order-tag--done' };
    if (g.pickedQty > 0) return { text: '部分提货（已提' + g.pickedQty + '件）', cls: 'order-tag--partial' };
    return { text: '待提货', cls: 'order-tag--pickup' };
  }

  function computeOrderPickupProgress(goods, prevStatus) {
    var allDone = goods.every(function (g) { return getGoodRemaining(g) === 0; });
    var spot = prevStatus === '待核销' || (goods || []).some(function (g) {
      return g && (g.fulfillTag === '现货直核' || g.spotDirectVerify);
    });
    if (allDone) {
      return {
        status: '已完成',
        outcome: 'success',
        completedSteps: spot ? SPOT_MID_STEPS.length : MID_STEPS.length,
        finishTime: formatNow()
      };
    }
    return {
      status: spot ? '待核销' : '待提货',
      outcome: null,
      completedSteps: spot ? 2 : 4
    };
  }

  function inferLogType(log) {
    if (log.type) return log.type;
    var title = log.title || '';
    if (title.indexOf('提货') >= 0 && title !== '商品已到提货点') return 'pickup';
    if (title === '部分提货') return 'pickup_partial';
    if (title === '交易成功') return 'success';
    if (title === '商品已到提货点') return 'arrival';
    if (title.indexOf('创建') >= 0) return 'create';
    if (title.indexOf('关闭') >= 0) return 'closed';
    return 'default';
  }

  function countPickupLogs(logs) {
    return logs.filter(function (log) {
      var type = inferLogType(log);
      return type === 'pickup' || type === 'pickup_partial' || type === 'pickup_batch' || type === 'pickup_whole';
    }).length;
  }

  function buildVerifyLogPayload(applied, options) {
    var title = options.title || '批量核销';
    var type = options.type || 'pickup_batch';
    var summary = applied.map(function (item) {
      return item.good.name + ' ×' + item.qty;
    }).join('、');
    var totalQty = applied.reduce(function (sum, item) { return sum + item.qty; }, 0);
    var desc = (options.descPrefix || '批量核销：') + summary;
    if (options.orderCompleted) {
      desc += '，全部商品已核销，订单已完成';
    }
    return {
      time: formatNow(),
      type: type,
      title: title,
      desc: desc,
      pickup: {
        productName: applied.length > 1 ? ('共 ' + applied.length + ' 种商品') : applied[0].good.name,
        sku: '-',
        qty: totalQty,
        pickedQty: totalQty,
        totalQty: totalQty,
        itemsSummary: summary,
        operator: '门店核销员'
      }
    };
  }

  function buildPickupLogEntry(good, qty) {
    return {
      time: formatNow(),
      type: 'pickup',
      title: '商品提货',
      desc: good.name + ' 提货 ' + qty + ' 件（累计已提 ' + good.pickedQty + '/' + good.qty + '）',
      pickup: {
        productName: good.name,
        sku: good.sku,
        spu: good.spu,
        qty: qty,
        pickedQty: good.pickedQty,
        totalQty: good.qty,
        operator: '门店核销员'
      }
    };
  }

  function buildTimelineItem(log) {
    var li = el('li');
    var type = inferLogType(log);
    li.classList.add('order-detail-timeline__item--' + type);

    li.appendChild(el('div', 'order-detail-timeline__time', log.time));
    li.appendChild(el('div', 'order-detail-timeline__title', log.title));

    if ((type === 'pickup' || type === 'pickup_batch' || type === 'pickup_whole') && log.pickup) {
      var p = log.pickup;
      var qtyLabel = (type === 'pickup_batch' || type === 'pickup_whole') ? '本次核销' : '本次提货';
      var box = el('div', 'order-detail-timeline__pickup');
      box.innerHTML =
        '<div class="order-detail-timeline__pickup-row">' +
          '<span class="order-detail-timeline__pickup-label">商品</span>' +
          '<span class="order-detail-timeline__pickup-value">' + p.productName + '</span>' +
        '</div>' +
        (p.sku && p.sku !== '-'
          ? '<div class="order-detail-timeline__pickup-row">' +
              '<span class="order-detail-timeline__pickup-label">' + (isProxyOrderPage() ? '条形码' : '条码') + '</span>' +
              '<span class="order-detail-timeline__pickup-value">' + p.sku + '</span>' +
            '</div>'
          : '') +
        '<div class="order-detail-timeline__pickup-row">' +
          '<span class="order-detail-timeline__pickup-label">' + qtyLabel + '</span>' +
          '<span class="order-detail-timeline__pickup-value order-detail-timeline__pickup-qty">+' + p.qty + ' 件</span>' +
        '</div>' +
        '<div class="order-detail-timeline__pickup-row">' +
          '<span class="order-detail-timeline__pickup-label">累计进度</span>' +
          '<span class="order-detail-timeline__pickup-value">' + p.pickedQty + ' / ' + p.totalQty + ' 件</span>' +
        '</div>' +
        (p.itemsSummary
          ? '<div class="order-detail-timeline__pickup-row">' +
              '<span class="order-detail-timeline__pickup-label">明细</span>' +
              '<span class="order-detail-timeline__pickup-value">' + p.itemsSummary + '</span>' +
            '</div>'
          : '') +
        (p.operator
          ? '<div class="order-detail-timeline__pickup-row">' +
              '<span class="order-detail-timeline__pickup-label">操作人</span>' +
              '<span class="order-detail-timeline__pickup-value">' + p.operator + '</span>' +
            '</div>'
          : '');
      li.appendChild(box);
    } else if (type === 'pickup_partial') {
      var partial = el('div', 'order-detail-timeline__desc order-detail-timeline__desc--partial', log.desc || '');
      li.appendChild(partial);
    } else {
      li.appendChild(el('div', 'order-detail-timeline__desc', log.desc || ''));
    }
    return li;
  }

  function renderTimeline(timeline, logs) {
    timeline.innerHTML = '';
    logs.forEach(function (log) {
      timeline.appendChild(buildTimelineItem(log));
    });
  }

  function updateLogToggleBadge(toggle, logs) {
    if (!toggle) return;
    var badge = toggle.querySelector('.order-detail-log-badge');
    var pickupCount = countPickupLogs(logs);
    if (pickupCount > 0) {
      if (!badge) {
        badge = el('span', 'order-detail-log-badge', pickupCount + ' 条提货');
        var label = toggle.querySelector('.order-detail-log-toggle__label');
        if (label) label.appendChild(badge);
      } else {
        badge.textContent = pickupCount + ' 条提货';
      }
      badge.hidden = false;
    } else if (badge) {
      badge.hidden = true;
    }
  }

  /** 商品售后标签：退款中 / 部分退款 / 全额退款 / 补发中 / 已补发 */
  var GOODS_AS_TAG_CLASS = {
    '退款中': 'is-refunding',
    '部分退款': 'is-partial',
    '全额退款': 'is-full',
    '补发中': 'is-restocking',
    '已补发': 'is-restocked',
    '现货直核': 'is-spot-direct'
  };

  function goodsAftersaleTagHtml(tag) {
    if (!tag || !GOODS_AS_TAG_CLASS[tag]) return '';
    return '<span class="order-detail-goods-as-tag ' + GOODS_AS_TAG_CLASS[tag] + '">' + tag + '</span>';
  }

  /**
   * 由售后明细推导商品标签（未显式配置 aftersaleTag 时）。
   * 仅退款 / 退货退款均扣减商品数量：退款数 < 购买数 → 部分退款，否则全额退款。
   */
  function resolveGoodsAftersaleTag(item, aftersales) {
    if (item && item.aftersaleTag) return item.aftersaleTag;
    var list = (aftersales || []).filter(function (a) {
      if (isFreightRefundAftersale(a)) return false;
      return a.productName === item.name || a.goodId === item.id;
    });
    if (!list.length) return '';
    var refundOpen = ['待审批', '退款中', '待退货', '待收货', '退款异常'];
    var restockOpen = ['待审批', '待收货'];
    var hasRefundOpen = list.some(function (a) {
      return (a.type === '仅退款' || a.type === '退货退款') && refundOpen.indexOf(a.status) >= 0;
    });
    if (hasRefundOpen) return '退款中';
    var refundDone = list.filter(function (a) {
      return (a.type === '仅退款' || a.type === '退货退款') && a.status === '已完成';
    });
    if (refundDone.length) {
      var buyQty = parseInt(item.qty, 10) || 0;
      var returned = refundDone.reduce(function (s, a) {
        return s + (parseInt(a.returnQty, 10) || 0);
      }, 0);
      if (buyQty > 0 && returned > 0 && returned < buyQty) return '部分退款';
      return '全额退款';
    }
    if (list.some(function (a) {
      return a.type === '补货' && restockOpen.indexOf(a.status) >= 0;
    })) return '补发中';
    if (list.some(function (a) { return a.type === '补货' && a.status === '已完成'; })) {
      return '已补发';
    }
    return '';
  }

  function goodsFulfillTagHtml(item) {
    if (isProxyOrderPage()) return '';
    var tag = item && item.fulfillTag;
    if (tag !== '现货直核' && !(item && item.spotDirectVerify)) return '';
    return goodsAftersaleTagHtml('现货直核');
  }

  function buildGoodsProductCell(item, aftersales) {
    var tag = resolveGoodsAftersaleTag(item, aftersales);
    return '<td><div class="order-detail-goods-product">' +
      '<img src="' + resolveMdmGoodsImg(item.img) + '" alt="">' +
      '<div><div class="order-detail-goods-product__name">' + item.name +
      goodsFulfillTagHtml(item) +
      goodsAftersaleTagHtml(tag) + '</div>' +
      '<div class="order-detail-goods-product__spec">' + item.spec + '</div></div>' +
      '</div></td>';
  }

  function buildPickupQtyControl(goodId, remaining, value) {
    var val = value != null
      ? Math.min(Math.max(1, value), remaining)
      : remaining;
    return '<div class="order-pickup-qty" data-good-id="' + goodId + '">' +
      '<button type="button" class="js-pickup-minus" aria-label="减少"' + (val <= 1 ? ' disabled' : '') + '>−</button>' +
      '<input type="number" class="js-pickup-qty-input" min="1" max="' + remaining + '" value="' + val + '">' +
      '<button type="button" class="js-pickup-plus" aria-label="增加"' + (val >= remaining ? ' disabled' : '') + '>+</button>' +
      '</div>';
  }

  function buildGoodsTableBody(goods, pickupMode, aftersales) {
    var tbody = el('tbody');
    var verifyBlocked = pickupMode && aftersalesHaveApprovedRefund(aftersales);
    goods.forEach(function (item) {
      var remaining = getGoodRemaining(item);
      var tr = document.createElement('tr');
      tr.setAttribute('data-good-id', item.id);
      if (remaining === 0) tr.classList.add('is-picked');

      var selectCell = '';
      var pickupCells = '';
      if (pickupMode) {
        var canPick = remaining > 0 && !verifyBlocked;
        var checkbox = canPick
          ? '<input type="checkbox" class="js-pickup-row-check" data-good-id="' + item.id + '">'
          : '';
        var qtyCtrl = canPick
          ? buildPickupQtyControl(item.id, remaining)
          : '—';
        var action;
        if (remaining <= 0) {
          action = '<span style="color:#c0c4cc">—</span>';
        } else if (verifyBlocked) {
          action =
            '<button type="button" class="order-pickup-line-btn js-pickup-line-confirm" data-good-id="' +
            item.id +
            '" disabled title="订单售后已通过审核，无法核销">核销</button>';
        } else {
          action =
            '<button type="button" class="order-pickup-line-btn js-pickup-line-confirm" data-good-id="' +
            item.id +
            '">核销</button>';
        }
        selectCell = '<td class="order-pickup-check-cell">' + checkbox + '</td>';
        pickupCells =
          '<td>' + item.pickedQty + '</td>' +
          '<td>' + remaining + '</td>' +
          '<td><div class="order-pickup-cell">' + qtyCtrl + action + '</div></td>';
      }

      var freightCell = goodsShowFreightCol(goods)
        ? '<td>' +
          formatMoney(
            item.remainFreight != null ? Number(item.remainFreight) || 0 : Number(item.allocatedFreight) || 0
          ) +
          '</td>'
        : '';
      tr.innerHTML =
        selectCell +
        buildGoodsProductCell(item, aftersales) +
        '<td>' + item.spu + '</td>' +
        '<td>' + (item.barcode || item.sku) + '</td>' +
        '<td>' + item.weight + '</td>' +
        '<td>' + item.price + '</td>' +
        '<td>' + item.qty + '</td>' +
        '<td>' + item.subtotal + '</td>' +
        freightCell +
        (isProxyOrderPage() ? '' : '<td>' + marketingTagHtml(item.marketing) + '</td>') +
        pickupCells;
      tbody.appendChild(tr);
    });
    return tbody;
  }

  function buildPickupToolbar(aftersales) {
    var toolbar = el('div', 'order-pickup-toolbar');
    var verifyBlocked = aftersalesHaveApprovedRefund(aftersales);
    toolbar.innerHTML =
      '<label class="order-pickup-toolbar__select">' +
        '<input type="checkbox" class="js-pickup-select-all"' +
        (verifyBlocked ? ' disabled' : '') +
        '> 全选待提商品' +
      '</label>' +
      '<span class="order-pickup-toolbar__summary">已选 <em class="js-pickup-selected-count">0</em> 种商品</span>' +
      '<div class="order-pickup-toolbar__actions">' +
        '<button type="button" class="order-detail-btn order-detail-btn--primary js-pickup-batch"' +
        (verifyBlocked ? ' disabled title="订单售后已通过审核，无法核销"' : '') +
        '>批量核销</button>' +
      '</div>';
    if (verifyBlocked) {
      var tip = el('p', 'order-pickup-toolbar__block-tip');
      tip.textContent = '订单售后已通过审核，无法核销';
      toolbar.appendChild(tip);
    }
    return toolbar;
  }

  function buildGoodsTableHeadRow(pickupMode, goods) {
    var barcodeCol = isProxyOrderPage() ? '条形码' : '条码';
    var headCols = '<th>商品</th><th>编码</th><th>' + barcodeCol + '</th><th>重量(kg)</th><th>单价</th><th>数量</th><th>小计</th>';
    if (goodsShowFreightCol(goods)) headCols += '<th>分摊运费</th>';
    if (!isProxyOrderPage()) headCols += '<th>营销</th>';
    if (pickupMode) {
      headCols = '<th class="order-pickup-check-head">选择</th>' + headCols + '<th>已提</th><th>待提</th><th>操作</th>';
    }
    return '<tr>' + headCols + '</tr>';
  }

  function buildGoodsPanel(goods, pickupMode, aftersales) {
    var wrap = el('div', 'order-detail-goods-panel');
    if (pickupMode) wrap.appendChild(buildPickupToolbar(aftersales));

    var table = el('table', 'order-detail-goods-table');
    table.innerHTML = '<thead>' + buildGoodsTableHeadRow(pickupMode, goods) + '</thead>';
    table.appendChild(buildGoodsTableBody(goods, pickupMode, aftersales));
    wrap.appendChild(table);
    return wrap;
  }

  function buildGoodsTable(goods) {
    return buildGoodsPanel(goods, false);
  }

  /** 售后状态：一状态一色（与售后单列表共用语义色） */
  var AFTERSALE_STATUS_MOD = {
    '待审批': 'pending',
    '退款中': 'refunding',
    '已拒绝': 'rejected',
    '待退货': 'return',
    '待收货': 'receive',
    '退款异常': 'exception',
    '已完成': 'done',
    '已取消': 'cancelled'
  };

  var AFTERSALE_TYPE_MOD = {
    '仅退款': 'refund-only',
    '退货退款': 'return-refund',
    '补货': 'restock'
  };

  function aftersaleStatusTagHtml(status) {
    var s = status || '-';
    var mod = AFTERSALE_STATUS_MOD[s] || 'info';
    return '<span class="order-detail-as-status order-detail-as-status--' + mod + '">' + s + '</span>';
  }

  var ORDER_AS_STATUS_PRIORITY = ['退款异常', '待审批', '退款中', '待退货', '待收货', '已拒绝', '已完成', '已取消'];

  function resolveOrderAftersaleStatus(aftersales) {
    var list = Array.isArray(aftersales) ? aftersales : [];
    var best = '';
    var bestIdx = 999;
    list.forEach(function (a) {
      if (!a || !a.status) return;
      var i = ORDER_AS_STATUS_PRIORITY.indexOf(a.status);
      if (i >= 0 && i < bestIdx) {
        bestIdx = i;
        best = a.status;
      }
    });
    return best;
  }

  function escapeText(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function displayGoodsName(name) {
    return String(name || '').replace(/\s等\d+种$/, '');
  }

  function formatGoodsSpec(spec) {
    return String(spec || '').replace(/^规格：/, '') || '-';
  }

  function goodsQtyOf(item) {
    var n = parseInt(item && item.qty, 10);
    return n > 0 ? n : 0;
  }

  function formatGoodsPriceQty(item) {
    var price = item && item.price ? String(item.price) : '¥0.00';
    if (price && price.indexOf('¥') !== 0 && /^\d/.test(price)) price = '¥' + price;
    var qty = goodsQtyOf(item) || 1;
    return price + ' × ' + qty;
  }

  var goodsPopEl = null;
  var goodsPopHideTimer = null;
  var goodsPopAnchor = null;

  function ensureGoodsPop() {
    if (goodsPopEl) return goodsPopEl;
    goodsPopEl = document.createElement('div');
    goodsPopEl.className = 'order-goods-pop';
    goodsPopEl.hidden = true;
    goodsPopEl.setAttribute('role', 'tooltip');
    document.body.appendChild(goodsPopEl);
    goodsPopEl.addEventListener('mouseenter', function () {
      clearTimeout(goodsPopHideTimer);
    });
    goodsPopEl.addEventListener('mouseleave', scheduleHideGoodsPop);
    return goodsPopEl;
  }

  function scheduleHideGoodsPop() {
    clearTimeout(goodsPopHideTimer);
    goodsPopHideTimer = setTimeout(hideGoodsPop, 140);
  }

  function hideGoodsPop() {
    clearTimeout(goodsPopHideTimer);
    goodsPopHideTimer = null;
    if (goodsPopAnchor) goodsPopAnchor.classList.remove('is-open');
    goodsPopAnchor = null;
    if (goodsPopEl) goodsPopEl.hidden = true;
  }

  function buildGoodsPopHtml(goods, aftersales) {
    var items = Array.isArray(goods) ? goods : [];
    var html = '<div class="order-goods-pop__title">订单商品明细 (' + items.length + ' 项)</div>';
    items.forEach(function (item) {
      var tag = resolveGoodsAftersaleTag(item, aftersales);
      html +=
        '<div class="order-goods-pop__item">' +
        '<img class="order-goods-pop__thumb" src="' + escapeText(resolveMdmGoodsImg(item.img)) + '" alt="">' +
        '<div class="order-goods-pop__body">' +
        '<div class="order-goods-pop__name">' + escapeText(displayGoodsName(item.name)) +
        goodsAftersaleTagHtml(tag) + '</div>' +
        '<div class="order-goods-pop__spec">' + escapeText(formatGoodsSpec(item.spec)) + '</div>' +
        '<div class="order-goods-pop__price">' + escapeText(formatGoodsPriceQty(item)) + '</div>' +
        '</div></div>';
    });
    return html;
  }

  function positionGoodsPop(anchor) {
    var pop = ensureGoodsPop();
    var rect = anchor.getBoundingClientRect();
    var popW = pop.offsetWidth || 280;
    var popH = pop.offsetHeight || 120;
    var gap = 10;
    var left = rect.right + gap;
    var flip = false;
    if (left + popW > window.innerWidth - 8) {
      left = rect.left - popW - gap;
      flip = true;
    }
    if (left < 8) left = 8;
    var top = rect.top + rect.height / 2 - 22;
    if (top + popH > window.innerHeight - 8) top = window.innerHeight - popH - 8;
    if (top < 8) top = 8;
    var arrowTop = Math.max(10, Math.min(popH - 20, rect.top + rect.height / 2 - top - 5));
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.style.setProperty('--arrow-top', arrowTop + 'px');
    pop.classList.toggle('is-left', flip);
  }

  function showGoodsPop(anchor) {
    var row = anchor.closest('tr[data-order-id]');
    if (!row) return;
    var orderId = row.getAttribute('data-order-id');
    var detail = DETAILS[orderId] || fallbackDetail(orderId, row);
    var goods = detail.goods || [];
    if (goods.length < 2) return;
    clearTimeout(goodsPopHideTimer);
    if (goodsPopAnchor && goodsPopAnchor !== anchor) goodsPopAnchor.classList.remove('is-open');
    goodsPopAnchor = anchor;
    anchor.classList.add('is-open');
    var pop = ensureGoodsPop();
    pop.innerHTML = buildGoodsPopHtml(goods, detail.aftersales || []);
    pop.hidden = false;
    positionGoodsPop(anchor);
  }

  function initListGoodsPopover() {
    if (document.body && document.body.getAttribute('data-order-goods-pop') === '1') return;
    if (document.body) document.body.setAttribute('data-order-goods-pop', '1');
    document.addEventListener('mouseover', function (e) {
      var trigger = e.target.closest('.js-order-goods-pop');
      if (trigger) showGoodsPop(trigger);
    });
    document.addEventListener('mouseout', function (e) {
      var trigger = e.target.closest('.js-order-goods-pop');
      if (!trigger) return;
      var to = e.relatedTarget;
      if (to && (trigger.contains(to) || (goodsPopEl && goodsPopEl.contains(to)))) return;
      scheduleHideGoodsPop();
    });
    document.addEventListener('focusin', function (e) {
      var trigger = e.target.closest('.js-order-goods-pop');
      if (trigger) showGoodsPop(trigger);
    });
    document.addEventListener('focusout', function (e) {
      if (e.target && e.target.closest && e.target.closest('.js-order-goods-pop')) {
        scheduleHideGoodsPop();
      }
    });
    window.addEventListener('scroll', hideGoodsPop, true);
    window.addEventListener('resize', hideGoodsPop);
  }

  function renderListProductCell(row, goods, aftersales) {
    var cell = row.querySelector('.order-product-cell');
    if (!cell) return;
    var items = Array.isArray(goods) ? goods : [];
    var first = items[0];
    if (!first) return;
    var thumbEl = cell.querySelector('.order-product-cell__thumb');
    var thumbSrc = first.img || (thumbEl && thumbEl.getAttribute('src')) || '../user-app/assets/order-product-1.svg';
    var tag = resolveGoodsAftersaleTag(first, aftersales);
    var totalQty = items.reduce(function (sum, item) { return sum + goodsQtyOf(item); }, 0);
    var skuCount = items.length;
    var html =
      '<img class="order-product-cell__thumb" src="' + escapeText(thumbSrc) + '" alt="">' +
      '<div class="order-product-cell__meta">' +
      '<div class="order-product-cell__name-row">' +
      '<span class="order-product-cell__name">' + escapeText(displayGoodsName(first.name)) + '</span>' +
      goodsAftersaleTagHtml(tag) +
      '</div>';
    if (skuCount > 1) {
      html +=
        '<button type="button" class="order-product-cell__sku js-order-goods-pop">' +
        '共 ' + totalQty + ' 件 / ' + skuCount + ' 个 SKU</button>';
    }
    html += '</div>';
    cell.innerHTML = html;
    cell.classList.toggle('is-multi', skuCount > 1);
  }

  function syncRetailListAftersaleUI(scopeRow) {
    var rows = scopeRow
      ? [scopeRow]
      : Array.prototype.slice.call(document.querySelectorAll('.order-live-table tbody tr[data-order-id]'));
    rows.forEach(function (row) {
      if (!row) return;
      var orderId = row.getAttribute('data-order-id');
      var detail = DETAILS[orderId] || fallbackDetail(orderId, row);
      mergeExtraAftersales(orderId, detail);
      renderListProductCell(row, detail.goods || [], detail.aftersales || []);
    });
  }

  function aftersaleTypeTagHtml(type) {
    var t = type || '-';
    var mod = AFTERSALE_TYPE_MOD[t] || 'info';
    return '<span class="order-detail-as-type order-detail-as-type--' + mod + '">' + t + '</span>';
  }

  function aftersaleCellText(v) {
    return v == null || v === '' ? '-' : String(v);
  }

  function formatAftersaleMoney(v) {
    if (v == null || v === '') return '¥0.00';
    if (typeof v === 'number') return '¥' + Number(v).toFixed(2);
    var s = String(v).trim();
    if (!s || s === '-') return '¥0.00';
    if (s.indexOf('¥') >= 0) return s;
    var n = Number(s);
    if (!isNaN(n)) return '¥' + n.toFixed(2);
    return s;
  }

  /** 退款额二级：小计 / 支付宝 / 微信 / 钱包（缺省时小计归微信，其余为 0） */
  function resolveAftersaleRefundBreakdown(item) {
    var subtotal =
      item && (item.refundSubtotal != null ? item.refundSubtotal : item.refundAmount);
    var hasParts =
      item &&
      (item.refundAlipay != null || item.refundWechat != null || item.refundWallet != null);
    if (!hasParts) {
      return {
        subtotal: formatAftersaleMoney(subtotal),
        alipay: '¥0.00',
        wechat: formatAftersaleMoney(subtotal),
        wallet: '¥0.00'
      };
    }
    return {
      subtotal: formatAftersaleMoney(subtotal),
      alipay: formatAftersaleMoney(item.refundAlipay),
      wechat: formatAftersaleMoney(item.refundWechat),
      wallet: formatAftersaleMoney(item.refundWallet)
    };
  }

  /**
   * 单据明细 · 售后明细：一条售后单一行；展示仅退款/退货退款/补货。
   * 订单运费退款仍属于仅退款，通过订单运费场景标识展示关联售后单。
   * 代采：退款额一级下挂二级小计/支付宝/微信/钱包；零售：退款额单列，不受钱包字段影响。
   */
  function isSupplierOrderView() {
    return !!(window.LFSupplierOrderView && window.LFSupplierOrderView.isActive());
  }

  function isExpressFulfillmentDetail(detail, row) {
    if (isProxyOrderPage()) {
      var fulfill = row && row.getAttribute('data-fulfillment-mode');
      if (fulfill === 'express' || fulfill === 'store') return true;
      if (fulfill === 'warehouse' || fulfill === 'delivery' || fulfill === 'platform') return false;
    }
    return isRetailExpressDetail(detail, row);
  }

  /** 供应商在售后明细上可点的动作（仅快递退回/补发落本商家时） */
  function supplierAftersaleActionHtml(item, detail, row) {
    if (!item || !isSupplierOrderView()) return '';
    var express = isExpressFulfillmentDetail(detail, row);
    var id = item.id || '';
    var btns = [];
    if (express && item.type === '退货退款' && item.status === '待收货') {
      btns.push(
        '<button type="button" class="order-detail-btn order-detail-btn--primary js-sup-as-receive" data-as-id="' +
          escapeText(id) +
          '">确认收货</button>'
      );
      btns.push(
        '<button type="button" class="order-detail-btn js-sup-as-reject" data-as-id="' +
          escapeText(id) +
          '">拒收</button>'
      );
    } else if (express && item.type === '补货' && (item.status === '待发货' || item.status === '待寄出')) {
      btns.push(
        '<button type="button" class="order-detail-btn order-detail-btn--primary js-sup-as-restock-ship" data-as-id="' +
          escapeText(id) +
          '">上传补货快递单</button>'
      );
    } else if (express && item.type === '补货' && item.status === '待收货') {
      btns.push('<span class="order-detail-supplier-ops__hint">补货在途，待用户签收</span>');
    } else if (!express && (item.type === '退货退款' || item.type === '补货')) {
      btns.push('<span class="order-detail-supplier-ops__hint">自提/配送由门店或仓库处理</span>');
    } else if (item.type === '仅退款') {
      btns.push('<span class="order-detail-supplier-ops__hint">仅退款无需收货</span>');
    }
    if (!btns.length) return '—';
    return '<div class="order-detail-supplier-ops__btns">' + btns.join('') + '</div>';
  }

  function buildAftersalePanel(aftersales, detail, row) {
    var list = (Array.isArray(aftersales) ? aftersales : []).filter(function (a) {
      return a && (
        a.type === '仅退款' ||
        a.type === '退货退款' ||
        a.type === '补货'
      );
    });
    if (!list.length) return buildEmptyState('暂无售后明细');

    var hasRefundType = list.some(function (a) {
      return a.type === '仅退款' || a.type === '退货退款';
    });
    var hasRestock = list.some(function (a) {
      return a.type === '补货';
    });
    var supplierOps = isSupplierOrderView();
    var walletSplit = isProxyWalletPayFeature();

    /* 代采有退款类时两级表头；零售保持退款额单列 */
    var headRows = walletSplit && hasRefundType ? 2 : 1;
    var topCols = [
      { key: 'product', label: '商品', align: 'left', rowspan: headRows },
      { key: 'type', label: '售后类型', align: 'center', rowspan: headRows },
      { key: 'status', label: '售后状态', align: 'center', rowspan: headRows }
    ];
    var bodyKeys = ['product', 'type', 'status'];
    if (hasRefundType) {
      topCols.push({ key: 'returnQty', label: '退货数', align: 'center', rowspan: headRows });
      if (walletSplit) {
        topCols.push({
          key: 'refundAmount',
          label: '退款额',
          align: 'center',
          colspan: 4,
          group: true
        });
        bodyKeys = bodyKeys.concat([
          'returnQty',
          'refundSubtotal',
          'refundAlipay',
          'refundWechat',
          'refundWallet'
        ]);
      } else {
        topCols.push({ key: 'refundAmount', label: '退款额', align: 'center', rowspan: headRows });
        bodyKeys = bodyKeys.concat(['returnQty', 'refundAmount']);
      }
      topCols = topCols.concat([
        { key: 'refundCoupon', label: '退券', align: 'center', rowspan: headRows },
        { key: 'refundPoints', label: '退积分', align: 'center', rowspan: headRows },
        { key: 'adjustAmount', label: '多退少补', align: 'center', rowspan: headRows }
      ]);
      bodyKeys = bodyKeys.concat(['refundCoupon', 'refundPoints', 'adjustAmount']);
    }
    if (hasRestock) {
      topCols = topCols.concat([
        { key: 'applyRestockQty', label: '申请补货数', align: 'center', rowspan: headRows },
        { key: 'actualRestockQty', label: '实际补货数', align: 'center', rowspan: headRows }
      ]);
      bodyKeys = bodyKeys.concat(['applyRestockQty', 'actualRestockQty']);
    }
    if (supplierOps) {
      topCols.push({ key: 'supplierOps', label: '供应商操作', align: 'center', rowspan: headRows });
      bodyKeys.push('supplierOps');
    }

    var refundSubHeads = walletSplit
      ? [
          { key: 'refundSubtotal', label: '小计' },
          { key: 'refundAlipay', label: '支付宝' },
          { key: 'refundWechat', label: '微信' },
          { key: 'refundWallet', label: '钱包' }
        ]
      : [];

    function cellHtml(item, key) {
      var isRefund = item.type === '仅退款' || item.type === '退货退款';
      var isRestock = item.type === '补货';
      if (key === 'supplierOps') return supplierAftersaleActionHtml(item, detail, row);
      if (key === 'product') {
        if (isFreightRefundAftersale(item) && item.id) {
          var freightHref =
            'mdm_aftersale_ticket_detail.html?id=' +
            encodeURIComponent(item.id) +
            '&status=' +
            encodeURIComponent(item.status || '退款中') +
            '&type=' +
            encodeURIComponent('仅退款') +
            '&refundScene=' +
            encodeURIComponent('ORDER_FREIGHT');
          return (
            '<span class="order-detail-aftersale-ref">' +
            aftersaleCellText(item.productName) +
            '<a class="order-live-table__link" data-freight-aftersale-link href="' +
            freightHref +
            '">关联售后单 ' +
            escapeText(item.id) +
            '</a></span>'
          );
        }
        return aftersaleCellText(item.productName);
      }
      if (key === 'type') return aftersaleTypeTagHtml(item.type);
      if (key === 'status') return aftersaleStatusTagHtml(item.status);
      if (key === 'returnQty') {
        if (item.type === '仅退款' || item.type === '退货退款') {
          return aftersaleCellText(item.returnQty);
        }
        return '-';
      }
      if (key === 'refundAmount') {
        return isRefund ? aftersaleCellText(item.refundAmount) : '-';
      }
      if (
        key === 'refundSubtotal' ||
        key === 'refundAlipay' ||
        key === 'refundWechat' ||
        key === 'refundWallet'
      ) {
        if (!isRefund) return '-';
        var br = resolveAftersaleRefundBreakdown(item);
        if (key === 'refundSubtotal') return aftersaleCellText(br.subtotal);
        if (key === 'refundAlipay') return aftersaleCellText(br.alipay);
        if (key === 'refundWechat') return aftersaleCellText(br.wechat);
        return aftersaleCellText(br.wallet);
      }
      if (key === 'refundCoupon' || key === 'refundPoints' || key === 'adjustAmount') {
        return isRefund ? aftersaleCellText(item[key]) : '-';
      }
      if (key === 'applyRestockQty' || key === 'actualRestockQty') {
        return isRestock ? aftersaleCellText(item[key]) : '-';
      }
      return '-';
    }

    var wrap = el('div', 'order-detail-aftersale-panel');
    var table = el('table', 'order-detail-aftersale-table');
    var head1 =
      '<tr>' +
      topCols
        .map(function (c) {
          if (c.group) {
            return (
              '<th class="is-center is-group" colspan="' +
              c.colspan +
              '">' +
              c.label +
              '</th>'
            );
          }
          return (
            '<th class="is-' +
            c.align +
            '" rowspan="' +
            (c.rowspan || 1) +
            '">' +
            c.label +
            '</th>'
          );
        })
        .join('') +
      '</tr>';
    var head2 = '';
    if (walletSplit && hasRefundType) {
      head2 =
        '<tr>' +
        refundSubHeads
          .map(function (c) {
            return '<th class="is-center is-sub">' + c.label + '</th>';
          })
          .join('') +
        '</tr>';
    }
    table.innerHTML = '<thead>' + head1 + head2 + '</thead>';
    var tbody = el('tbody');
    list.forEach(function (item) {
      var tr = document.createElement('tr');
      if (item.id) tr.setAttribute('data-aftersale-id', item.id);
      if (item.type) tr.setAttribute('data-aftersale-type', item.type);
      if (item.status) tr.setAttribute('data-aftersale-status', item.status);
      if (item.refundScene) tr.setAttribute('data-refund-scene', item.refundScene);
      tr.innerHTML = bodyKeys
        .map(function (key) {
          var align =
            key === 'product' ? 'left' : 'center';
          return '<td class="is-' + align + '">' + cellHtml(item, key) + '</td>';
        })
        .join('');
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function getRowPickupQty(tr) {
    var input = tr.querySelector('.js-pickup-qty-input');
    if (!input) return 1;
    var remaining = parseInt(input.getAttribute('max'), 10) || 1;
    var val = parseInt(input.value, 10);
    if (isNaN(val) || val < 1) val = remaining;
    return Math.min(val, remaining);
  }

  function closeDetailVerifyConfirm() {
    var backdrop = document.getElementById('orderVerifyConfirmBackdrop');
    if (backdrop) backdrop.remove();
    if (!document.getElementById('orderDetailBackdrop')) {
      document.body.style.overflow = '';
    } else {
      document.body.style.overflow = 'hidden';
    }
  }

  /** 详情内核销：存在进行中退款售后时弹出与列表一致的确认窗 */
  function showDetailRefundVerifyConfirm(onConfirm) {
    if (window.OrderVerifyUI && typeof window.OrderVerifyUI.showConfirm === 'function') {
      window.OrderVerifyUI.showConfirm('', onConfirm, { variant: 'refund' });
      return;
    }
    closeDetailVerifyConfirm();
    var backdrop = document.createElement('div');
    backdrop.className = 'order-verify-confirm-backdrop';
    backdrop.id = 'orderVerifyConfirmBackdrop';
    backdrop.innerHTML =
      '<div class="order-verify-confirm order-verify-confirm--refund" role="dialog" aria-labelledby="orderVerifyConfirmTitle">' +
        '<h3 id="orderVerifyConfirmTitle" class="order-verify-confirm__title">确认核销</h3>' +
        '<p class="order-verify-confirm__message">当前商品存在退款申请，核销后将关闭退款，是否已与客户确认？</p>' +
        '<div class="order-verify-confirm__actions">' +
          '<button type="button" class="order-detail-btn order-detail-btn--ghost js-order-verify-cancel">取消</button>' +
          '<button type="button" class="order-detail-btn order-detail-btn--primary js-order-verify-ok">确认核销</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(backdrop);
    document.body.style.overflow = 'hidden';
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeDetailVerifyConfirm();
    });
    backdrop.querySelector('.js-order-verify-cancel').addEventListener('click', closeDetailVerifyConfirm);
    backdrop.querySelector('.js-order-verify-ok').addEventListener('click', function () {
      closeDetailVerifyConfirm();
      onConfirm();
    });
  }

  /**
   * 详情核销 / 批量核销：
   * - 仅退款/退货退款已通过审核 → 禁止核销
   * - 仅有待审批退款售后 → 二次确认后关闭售后再核销
   */
  function guardPickupVerify(drawer, pickups, options) {
    options = options || {};
    if (!drawer || !pickups || !pickups.length) return;
    var orderId = drawer._orderId;
    if (hasApprovedRefundAftersale(orderId, drawer._sourceRow)) {
      if (typeof showToast === 'function') showToast('订单售后已通过审核，无法核销', 'warning');
      return;
    }
    var hasOpen = hasOpenRefundAftersale(orderId, drawer._sourceRow);

    function proceed() {
      var closed = [];
      if (hasOpen) {
        closed = closeOpenRefundAftersalesOnVerify(orderId);
        if (drawer._pickupRefs && DETAILS[orderId]) {
          drawer._pickupRefs.aftersales = (DETAILS[orderId].aftersales || []).slice();
        }
        if (closed.length && drawer._pickupState && DETAILS[orderId] && DETAILS[orderId].logs) {
          var closeLog = DETAILS[orderId].logs[0];
          if (closeLog && closeLog.type === 'aftersale_close') {
            drawer._pickupState.logs.unshift(Object.assign({}, closeLog));
          }
          // 同步商品标签（去掉退款中）
          if (DETAILS[orderId].goods) {
            drawer._pickupState.goods.forEach(function (g) {
              var src = DETAILS[orderId].goods.find(function (x) {
                return x.id === g.id || x.name === g.name;
              });
              if (src && src.aftersaleTag !== '退款中') delete g.aftersaleTag;
              else if (g.aftersaleTag === '退款中') delete g.aftersaleTag;
            });
          }
        }
      }
      performPickup(drawer, pickups, Object.assign({}, options, { closedAftersales: closed }));
    }

    if (hasOpen) {
      showDetailRefundVerifyConfirm(proceed);
    } else {
      proceed();
    }
  }

  function performPickup(drawer, pickups, options) {
    options = options || {};
    var state = drawer._pickupState;
    if (!state || !pickups.length) return;

    var prevStatus = state.progress.status;
    var hadAnyPickedBefore = state.goods.some(function (g) { return g.pickedQty > 0; });
    var isBatchVerify = !!options.batch;
    var applied = [];

    pickups.forEach(function (pick) {
      var good = state.goods.find(function (g) { return g.id === pick.id; });
      if (!good) return;
      var remaining = getGoodRemaining(good);
      var qty = Math.min(Math.max(1, pick.qty), remaining);
      if (qty <= 0) return;
      good.pickedQty += qty;
      applied.push({ good: good, qty: qty });
    });

    if (!applied.length) return;

    var progress = computeOrderPickupProgress(state.goods, prevStatus);
    Object.assign(state.progress, progress);

    if (isBatchVerify) {
      state.logs.unshift(buildVerifyLogPayload(applied, {
        title: '批量核销',
        type: 'pickup_batch',
        descPrefix: '批量核销：',
        orderCompleted: progress.outcome === 'success'
      }));
    } else {
      state.logs.unshift(buildPickupLogEntry(applied[0].good, applied[0].qty));
      if (progress.outcome === 'success' && prevStatus !== '已完成' && prevStatus !== '交易成功') {
        state.logs.unshift({
          time: state.progress.finishTime || formatNow(),
          type: 'success',
          title: '交易成功',
          desc: '全部商品核销完成，订单已完成'
        });
      } else if (!hadAnyPickedBefore && hasPartialPickup(state.goods)) {
        var pendingDesc = state.goods
          .filter(function (g) { return getGoodRemaining(g) > 0; })
          .map(function (g) { return g.name + '（剩 ' + getGoodRemaining(g) + ' 件）'; })
          .join('、');
        state.logs.unshift({
          time: formatNow(),
          type: 'pickup_partial',
          title: '部分提货',
          desc: '订单尚有商品待提：' + pendingDesc
        });
      }
    }

    // 同步回 DETAILS，保证再次打开抽屉数据一致
    if (drawer._orderId && DETAILS[drawer._orderId]) {
      DETAILS[drawer._orderId].goods = state.goods.map(function (g) {
        return Object.assign({}, g);
      });
      DETAILS[drawer._orderId].logs = state.logs.slice();
      DETAILS[drawer._orderId].progress = Object.assign({}, state.progress);
    }

    refreshPickupDrawer(drawer);
    if (typeof showToast === 'function') {
      var closedCount = options.closedAftersales ? options.closedAftersales.length : 0;
      var msg = progress.outcome === 'success' ? '全部商品已核销，订单已完成' : '核销成功';
      if (closedCount > 0) {
        msg += '，已自动关闭 ' + closedCount + ' 笔退款售后（订单核销，自动关闭）';
      }
      showToast(msg, 'success');
    }
  }

  function updatePickupSelectionSummary(drawer) {
    var panel = drawer._pickupRefs && drawer._pickupRefs.goodsPanel;
    if (!panel) return;
    var checked = panel.querySelectorAll('.js-pickup-row-check:checked');
    var countEl = panel.querySelector('.js-pickup-selected-count');
    if (countEl) countEl.textContent = String(checked.length);
    var selectAll = panel.querySelector('.js-pickup-select-all');
    var rowChecks = panel.querySelectorAll('.js-pickup-row-check');
    if (selectAll && rowChecks.length) {
      selectAll.checked = checked.length === rowChecks.length;
      selectAll.indeterminate = checked.length > 0 && checked.length < rowChecks.length;
    }
  }

  function refreshPickupDrawer(drawer) {
    var state = drawer._pickupState;
    var refs = drawer._pickupRefs;
    if (!state || !refs) return;

    var status = state.progress.status;
    var pickupMode = isPickupOrder(status, { delivery: drawer._deliveryMeta }, drawer._sourceRow);

    refs.statusTag.textContent = status;
    refs.statusTag.className = 'order-detail-status ' + getProgressStatusClass(status);

    var newSteps = buildSteps({
      progress: state.progress,
      delivery: drawer._deliveryMeta,
      spotDirectVerify: state.spotDirectVerify,
      goods: state.goods
    });
    refs.stepsContainer.replaceWith(newSteps);
    refs.stepsContainer = newSteps;

    if (refs.pickupToolbar) {
      if (pickupMode) {
        refs.pickupToolbar.hidden = false;
      } else {
        refs.pickupToolbar.remove();
        refs.pickupToolbar = null;
      }
    }

    var thead = refs.goodsTable.querySelector('thead');
    if (thead) thead.innerHTML = buildGoodsTableHeadRow(pickupMode);

    var newBody = buildGoodsTableBody(state.goods, pickupMode, refs.aftersales || []);
    refs.goodsTable.querySelector('tbody').replaceWith(newBody);

    renderTimeline(refs.timeline, state.logs);
    updateLogToggleBadge(refs.logToggle, state.logs);

    updatePickupSelectionSummary(drawer);
  }

  function bindPickupEvents(drawer) {
    var panel = drawer._pickupRefs && drawer._pickupRefs.goodsPanel;
    if (!panel) return;

    panel.addEventListener('click', function (e) {
      var minus = e.target.closest('.js-pickup-minus');
      var plus = e.target.closest('.js-pickup-plus');
      var lineBtn = e.target.closest('.js-pickup-line-confirm');
      var batchBtn = e.target.closest('.js-pickup-batch');
      var selectAll = e.target.closest('.js-pickup-select-all');

      if (minus || plus) {
        var qtyWrap = e.target.closest('.order-pickup-qty');
        if (!qtyWrap) return;
        var input = qtyWrap.querySelector('.js-pickup-qty-input');
        var max = parseInt(input.getAttribute('max'), 10) || 1;
        var val = parseInt(input.value, 10) || 1;
        if (minus) val = Math.max(1, val - 1);
        if (plus) val = Math.min(max, val + 1);
        input.value = String(val);
        minus.disabled = val <= 1;
        plus.disabled = val >= max;
        return;
      }

      if (lineBtn) {
        var goodId = lineBtn.getAttribute('data-good-id');
        var tr = lineBtn.closest('tr');
        guardPickupVerify(drawer, [{ id: goodId, qty: getRowPickupQty(tr) }]);
        return;
      }

      if (batchBtn) {
        var pickups = [];
        panel.querySelectorAll('.js-pickup-row-check:checked').forEach(function (cb) {
          var row = cb.closest('tr');
          pickups.push({
            id: cb.getAttribute('data-good-id'),
            qty: getRowPickupQty(row)
          });
        });
        if (!pickups.length) {
          if (typeof showToast === 'function') showToast('请先选择待核销商品', 'warning');
          return;
        }
        guardPickupVerify(drawer, pickups, { batch: true });
        return;
      }

      if (selectAll) {
        var checked = selectAll.checked;
        panel.querySelectorAll('.js-pickup-row-check').forEach(function (cb) {
          cb.checked = checked;
        });
        updatePickupSelectionSummary(drawer);
      }
    });

    panel.addEventListener('change', function (e) {
      if (e.target.matches('.js-pickup-row-check')) {
        updatePickupSelectionSummary(drawer);
      }
    });

    panel.addEventListener('input', function (e) {
      if (!e.target.matches('.js-pickup-qty-input')) return;
      var input = e.target;
      var max = parseInt(input.getAttribute('max'), 10) || 1;
      var val = parseInt(input.value, 10) || 1;
      val = Math.min(Math.max(1, val), max);
      input.value = String(val);
      var wrap = input.closest('.order-pickup-qty');
      if (wrap) {
        var minus = wrap.querySelector('.js-pickup-minus');
        var plus = wrap.querySelector('.js-pickup-plus');
        if (minus) minus.disabled = val <= 1;
        if (plus) plus.disabled = val >= max;
      }
    });
  }

  /** 收款明细·支付方式枚举：支付宝 / 微信 / 钱包余额 */
  function normalizeRetailPayMethod(name) {
    var n = String(name || '');
    if (/支付宝|alipay/i.test(n)) return '支付宝';
    if (/微信|wechat/i.test(n)) return '微信';
    if (/钱包|余额|balance/i.test(n)) return '钱包余额';
    return '';
  }

  function shortFlowId(s, keep) {
    var str = String(s || '');
    var n = keep || 16;
    if (str.length <= n) return str;
    return str.slice(0, n) + '…';
  }

  function formatMoneyYuan(n) {
    return '¥' + (Number(n) || 0).toFixed(2);
  }

  function cashPayLegsOf(detail) {
    /* 零售订单不消费混合支付腿，避免串改买家实付 */
    if (!isProxyWalletPayFeature()) return [];
    var legs = [];
    if (detail && Array.isArray(detail.payLegs)) legs = detail.payLegs;
    else if (detail && detail.amounts && Array.isArray(detail.amounts.payLegs)) {
      legs = detail.amounts.payLegs;
    }
    return legs.filter(function (leg) {
      if (!leg || !leg.name || !(Number(leg.amount) > 0)) return false;
      return !!normalizeRetailPayMethod(leg.name);
    });
  }

  function parseYuanAmount(value) {
    return Number(String(value == null ? '' : value).replace(/[¥,\s]/g, '')) || 0;
  }

  function readListPayNo(row, detail) {
    if (detail && detail.listPayNo) return String(detail.listPayNo).trim();
    if (row) {
      var attr = (row.getAttribute('data-pay-no') || '').trim();
      if (attr && attr !== '-') return attr;
      var cell = row.querySelector('.order-pay-no');
      if (cell) {
        var text = cell.textContent.replace(/\s+/g, '');
        if (text && text !== '-') return text;
      }
    }
    return '';
  }

  function isRetailUnpaid(detail) {
    var st = (detail && detail.progress && detail.progress.status) || '';
    /* 仅待支付为空；已创建但已有实付/流水按已支付补收款明细 */
    if (st === '待支付') return true;
    if (st === '已创建') {
      var paid = parseYuanAmount(detail.amounts && detail.amounts.paid);
      return paid <= 0 && !readListPayNo(null, detail);
    }
    return false;
  }

  function payTagClass(kind, text) {
    var t = String(text || '');
    if (kind === 'direction') {
      if (t === '退款') return 'order-detail-pay-tag order-detail-pay-tag--refund';
      return 'order-detail-pay-tag order-detail-pay-tag--in';
    }
    if (t === '已关闭' || t === '关闭') return 'order-detail-pay-tag order-detail-pay-tag--closed';
    return 'order-detail-pay-tag order-detail-pay-tag--ok';
  }

  function flowCell(value, cls) {
    var raw = value == null ? '' : String(value);
    if (!raw || raw === '—') {
      return '<td class="' + cls + '"></td>';
    }
    return (
      '<td class="' +
      cls +
      '" title="' +
      raw.replace(/"/g, '&quot;') +
      '">' +
      raw +
      '</td>'
    );
  }

  function normalizePaymentRow(p, isRetail) {
    var amount = p.amount;
    if (amount == null && p.amountNum != null) amount = formatMoneyYuan(p.amountNum);
    return {
      flowNo: p.flowNo || p.id || '',
      direction: p.direction || '收款',
      channel: p.channel || (isRetail ? 'APP收银台' : '汇付'),
      payMethod: normalizeRetailPayMethod(p.payMethod || p.method) || p.payMethod || '',
      status: p.status || '成功',
      amount: amount || '¥0.00',
      channelNo: p.channelNo != null ? p.channelNo : p.channelFlowNo || '',
      payNo: p.payNo != null ? p.payNo : p.payFlowNo || p.paymentNo || '',
      payTime: p.payTime != null ? p.payTime : p.time || '-'
    };
  }

  function buildRetailPayments(detail) {
    var listPayNo = readListPayNo(null, detail);
    if (Array.isArray(detail.payments) && detail.payments.length) {
      return detail.payments.map(function (p) {
        var row = normalizePaymentRow(p, true);
        if (row.direction === '收款' && row.status === '成功' && !row.payNo && listPayNo) {
          row.payNo = listPayNo;
        }
        return row;
      });
    }
    if (isRetailUnpaid(detail)) return [];
    var paid = parseYuanAmount(detail.amounts && detail.amounts.paid);
    var st = (detail.progress && detail.progress.status) || '';
    var closed = st === '已关闭' || st === '交易失败';
    var payTime =
      (detail.progress && (detail.progress.payTime || detail.progress.submitTime)) || '-';
    var seed = String(detail.displayId || detail.id || '352630').replace(/\D/g, '').slice(-12);
    if (!seed) seed = '352630563657';
    var receiptPayNo = listPayNo || '42' + seed + '01';
    var list = [];
    /* 支付成功后收款明细必有一条成功收款，并带支付流水 */
    if (paid > 0 || listPayNo || !closed) {
      list.push({
        flowNo: 'PAY-' + seed + '563657',
        direction: '收款',
        channel: 'APP收银台',
        status: '成功',
        amount: formatMoneyYuan(paid || 0),
        channelNo: '5320' + seed.slice(-10),
        payNo: receiptPayNo,
        payTime: payTime
      });
    }
    (detail.aftersales || []).forEach(function (as, idx) {
      var amt = parseYuanAmount(as.refundAmount);
      if (!amt || as.type === '补货') return;
      if (/待审批|已拒绝|已取消/.test(as.status || '')) return;
      list.unshift({
        flowNo: 'RF-' + seed + ('0' + (idx + 1)).slice(-2) + '19102',
        direction: '退款',
        channel: 'APP收银台',
        status: '成功',
        amount: formatMoneyYuan(amt),
        channelNo: '',
        payNo: '',
        payTime: payTime
      });
    });
    return list;
  }

  /**
   * 代采：通道汇付 + 支付方式（含钱包余额）
   * 零售：通道 APP 收银台，无支付方式列；已支付单展示收款/退款流水
   */
  function ensureDetailPayments(detail) {
    if (!detail) return [];
    if (!isProxyWalletPayFeature()) return buildRetailPayments(detail);
    if (Array.isArray(detail.payments) && detail.payments.length) {
      return detail.payments.map(function (p) {
        return normalizePaymentRow(
          {
            flowNo: p.flowNo || p.id,
            direction: p.direction || '收款',
            channel: p.channel || '汇付',
            payMethod: p.payMethod || p.method,
            status: p.status || '成功',
            amount: p.amount,
            amountNum: p.amountNum,
            channelNo: p.channelNo || p.channelFlowNo || '—',
            payNo: p.payNo || p.payFlowNo || '',
            payTime: p.payTime || p.time || '—'
          },
          false
        );
      });
    }
    var legs = cashPayLegsOf(detail);
    var payTime =
      (detail.progress && (detail.progress.payTime || detail.progress.submitTime)) || '—';
    var seed = String(detail.displayId || detail.id || 'PAY').replace(/\D/g, '').slice(-10);
    if (legs.length) {
      return legs.map(function (leg, idx) {
        var method = normalizeRetailPayMethod(leg.name) || '微信';
        return normalizePaymentRow(
          {
            flowNo: 'PAY-' + seed + ('0' + (idx + 1)).slice(-2) + '926528',
            direction: '收款',
            channel: '汇付',
            payMethod: method,
            status: '成功',
            amount: formatMoneyYuan(leg.amount),
            channelNo: '5620' + seed + String(idx + 3) + '230',
            payNo: '42' + seed + String(idx + 1),
            payTime: payTime
          },
          false
        );
      });
    }
    var tagPay = detail.tags && detail.tags.payChannel;
    var method =
      normalizeRetailPayMethod(tagPay) ||
      (tagPay && tagPay !== '-' ? normalizeRetailPayMethod(tagPay) : '') ||
      '微信';
    if (!normalizeRetailPayMethod(method)) method = '微信';
    return [
      normalizePaymentRow(
        {
          flowNo: 'PAY-' + seed + '344719926528',
          direction: '收款',
          channel: '汇付',
          payMethod: method,
          status: '成功',
          amount: (detail.amounts && detail.amounts.paid) || '¥0.00',
          channelNo: '5620' + seed + '9230',
          payNo: '42' + seed + '88',
          payTime: payTime
        },
        false
      )
    ];
  }

  function buildPaymentPanel(payments) {
    var list = payments || [];
    if (!list.length) return buildEmptyState('暂无收款明细');
    var retail = !isProxyWalletPayFeature();
    var wrap = el('div', 'order-detail-payment');
    var table = el('table', 'order-detail-payment-table');
    table.innerHTML =
      '<thead><tr>' +
      '<th>流水号</th>' +
      '<th class="is-dir">方向</th>' +
      '<th>通道</th>' +
      (retail ? '' : '<th>支付方式</th>') +
      '<th class="is-status">状态</th>' +
      '<th class="is-amount">金额</th>' +
      '<th>通道流水</th>' +
      '<th>支付流水</th>' +
      '<th>支付时间</th>' +
      '</tr></thead>';
    var tbody = document.createElement('tbody');
    list.forEach(function (p) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        flowCell(p.flowNo, 'is-flow') +
        '<td class="is-dir"><span class="' +
        payTagClass('direction', p.direction) +
        '">' +
        (p.direction || '收款') +
        '</span></td>' +
        '<td>' +
        (p.channel || (retail ? 'APP收银台' : '汇付')) +
        '</td>' +
        (retail ? '' : '<td>' + (p.payMethod || '—') + '</td>') +
        '<td class="is-status"><span class="' +
        payTagClass('status', p.status) +
        '">' +
        (p.status || '成功') +
        '</span></td>' +
        '<td class="is-amount">' +
        (p.amount || '—') +
        '</td>' +
        flowCell(p.channelNo, 'is-flow') +
        flowCell(p.payNo, 'is-flow') +
        '<td>' +
        (p.payTime || '-') +
        '</td>';
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function buildAmounts(amounts, payLegs, freight, aftersales, onOpenPendingRefund, detail) {
    var box = el('div', 'order-detail-amount-box');
    var legs = (payLegs || []).filter(function (leg) {
      return leg && leg.name && Number(leg.amount) > 0 && normalizeRetailPayMethod(leg.name);
    });
    var paidHtml;
    if (legs.length >= 2) {
      var legsRows = legs
        .map(function (leg) {
          return (
            '<div class="order-detail-pay-leg-row">' +
            '<span class="order-detail-pay-leg-name">' +
            normalizeRetailPayMethod(leg.name) +
            '</span>' +
            '<span class="order-detail-pay-leg-amount">-¥' +
            Number(leg.amount).toFixed(2) +
            '</span>' +
            '</div>'
          );
        })
        .join('');
      paidHtml =
        '<div class="order-detail-amount-row order-detail-amount-row--paid order-detail-amount-row--paid-mixed">' +
        '<span>买家实付</span>' +
        '<span class="order-detail-paid-wrap">' +
        '<span class="order-detail-paid-line">' +
        '<span class="order-detail-paid-amount">' +
        amounts.paid +
        '</span>' +
        '<button type="button" class="order-detail-pay-legs-toggle" aria-expanded="false" aria-label="展开支付明细">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
        '<path d="M6 9l6 6 6-6"/></svg>' +
        '</button>' +
        '</span>' +
        '<div class="order-detail-pay-legs" hidden>' +
        legsRows +
        '</div>' +
        '</span>' +
        '</div>';
    } else {
      paidHtml =
        '<div class="order-detail-amount-row order-detail-amount-row--paid"><span>买家实付</span><span>' +
        amounts.paid +
        '</span></div>';
    }
    var refundTotal = Math.max(0, parsePrice(amounts.refund));
    var freightRefunded = freight ? Math.max(0, Number(freight.refunded) || 0) : 0;
    freightRefunded = Math.min(refundTotal, freightRefunded);
    var goodsRefunded = Math.max(
      0,
      Math.round((refundTotal - freightRefunded) * 100) / 100
    );
    var freightPending = (Array.isArray(aftersales) ? aftersales : []).reduce(
      function (total, item) {
        if (!isFreightRefundAftersale(item) || item.status !== '退款中') return total;
        return total + parsePrice(item.refundSubtotal != null ? item.refundSubtotal : item.refundAmount);
      },
      0
    );
    freightPending = Math.max(0, Math.round(freightPending * 100) / 100);
    var pendingAmountText = '¥' + freightPending.toFixed(2);
    var pendingRowHtml = freightPending > 0
      ? '<button type="button" class="order-detail-refund-breakdown__row is-pending is-link" aria-label="查看退款处理中 ' +
        pendingAmountText +
        '"><span>退款处理中</span><strong>' +
        pendingAmountText +
        '</strong></button>'
      : '<span class="order-detail-refund-breakdown__row is-pending"><span>退款处理中</span><strong>' +
        pendingAmountText +
        '</strong></span>';
    var refundSummaryHtml =
      '<span class="order-detail-refund-wrap">' +
      '<span class="order-detail-refund-line"><span>退款</span><strong>¥' +
      refundTotal.toFixed(2) +
      '</strong><button type="button" class="order-detail-refund-toggle" aria-expanded="false" aria-label="展开退款明细">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
      '</button></span>' +
      '<span class="order-detail-refund-breakdown" hidden>' +
      '<span class="order-detail-refund-breakdown__row"><span>商品退款</span><strong>¥' +
      goodsRefunded.toFixed(2) +
      '</strong></span>' +
      '<span class="order-detail-refund-breakdown__row"><span>运费退还</span><strong>¥' +
      freightRefunded.toFixed(2) +
      '</strong></span>' +
      pendingRowHtml +
      '<small>处理中金额不计入退款合计</small>' +
      '</span></span>';
    var supplierView = window.LFSupplierOrderView && window.LFSupplierOrderView.isActive();
    var footMerchantHtml = supplierView
      ? ''
      : '<span>商家实收 ' + amounts.merchant + '</span>';
    box.innerHTML =
      '<div class="order-detail-amount-row"><span>商品金额</span><span>' +
      amounts.goods +
      '</span></div>' +
      '<div class="order-detail-amount-row"><span>优惠（促销+券+积分抵扣）</span><span>' +
      amounts.discount +
      '</span></div>' +
      buildFreightRowsHtml(detail || { freight: freight, goods: [] }, amounts) +
      '<div class="order-detail-amount-row order-detail-amount-row--due"><span>应付金额</span><span>' +
      amounts.payable +
      '</span></div>' +
      paidHtml +
      '<div class="order-detail-amount-foot">' +
      footMerchantHtml +
      refundSummaryHtml +
      '</div>';

    var freightToggle = box.querySelector('[data-freight-legs-toggle]');
    var freightLegs = box.querySelector('[data-freight-legs]');
    if (freightToggle && freightLegs) {
      freightToggle.addEventListener('click', function () {
        var expanded = freightToggle.getAttribute('aria-expanded') === 'true';
        var next = !expanded;
        freightToggle.setAttribute('aria-expanded', next ? 'true' : 'false');
        freightToggle.setAttribute('aria-label', next ? '收起运费明细' : '展开运费明细');
        freightToggle.classList.toggle('is-expanded', next);
        freightLegs.hidden = !next;
      });
    }
    var toggle = box.querySelector('.order-detail-pay-legs-toggle:not([data-freight-legs-toggle])');
    var legsEl = box.querySelector('.order-detail-pay-legs:not([data-freight-legs])');
    if (toggle && legsEl) {
      toggle.addEventListener('click', function () {
        var expanded = toggle.getAttribute('aria-expanded') === 'true';
        var next = !expanded;
        toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
        toggle.setAttribute('aria-label', next ? '收起支付明细' : '展开支付明细');
        toggle.classList.toggle('is-expanded', next);
        legsEl.hidden = !next;
      });
    }
    var refundToggle = box.querySelector('.order-detail-refund-toggle');
    var refundBreakdown = box.querySelector('.order-detail-refund-breakdown');
    if (refundToggle && refundBreakdown) {
      refundToggle.addEventListener('click', function () {
        var expanded = refundToggle.getAttribute('aria-expanded') === 'true';
        var next = !expanded;
        refundToggle.setAttribute('aria-expanded', next ? 'true' : 'false');
        refundToggle.setAttribute('aria-label', next ? '收起退款明细' : '展开退款明细');
        refundToggle.classList.toggle('is-expanded', next);
        refundBreakdown.hidden = !next;
      });
    }
    var pendingRefundLink = box.querySelector('.order-detail-refund-breakdown__row.is-pending.is-link');
    if (pendingRefundLink && typeof onOpenPendingRefund === 'function') {
      pendingRefundLink.addEventListener('click', onOpenPendingRefund);
    }
    return box;
  }

  function buildEmptyState(text) {
    return el('div', 'order-detail-empty', '<div class="order-detail-empty__icon" aria-hidden="true"></div>' + text);
  }

  function clearingTag(text, tone) {
    return (
      '<span class="order-clearing-tag order-clearing-tag--' +
      (tone || 'muted') +
      '">' +
      text +
      '</span>'
    );
  }

  function clearingSummaryText(summary) {
    var s = summary || {};
    var freightPart =
      s.freightCount != null && Number(s.freightCount) > 0
        ? ' · ' + s.freightCount + ' 运费'
        : '';
    return (
      '共 ' +
      (s.skuCount != null ? s.skuCount : 0) +
      ' SKU' +
      freightPart +
      ' · ' +
      (s.itemCount != null ? s.itemCount : 0) +
      ' 个清分项 · 待清分 ' +
      (s.pending != null ? s.pending : 0) +
      ' · 已清分 ' +
      (s.cleared != null ? s.cleared : 0) +
      ' · 异常 ' +
      (s.abnormal != null ? s.abnormal : 0)
    );
  }

  function buildClearingRowsTable(rows) {
    var tableWrap = el('div', 'order-clearing-table-wrap');
    var table = el('table', 'order-clearing-table');
    table.innerHTML =
      '<colgroup>' +
      '<col class="order-clearing-table__col order-clearing-table__col--payee">' +
      '<col class="order-clearing-table__col order-clearing-table__col--account">' +
      '<col class="order-clearing-table__col order-clearing-table__col--method">' +
      '<col class="order-clearing-table__col order-clearing-table__col--strategy">' +
      '<col class="order-clearing-table__col order-clearing-table__col--amount">' +
      '<col class="order-clearing-table__col order-clearing-table__col--amount">' +
      '<col class="order-clearing-table__col order-clearing-table__col--status">' +
      '<col class="order-clearing-table__col order-clearing-table__col--book">' +
      '</colgroup>' +
      '<thead>' +
      '<tr>' +
      '<th rowspan="2">收款方</th>' +
      '<th rowspan="2">账户</th>' +
      '<th colspan="2" class="order-clearing-table__group">分佣规则</th>' +
      '<th colspan="2" class="order-clearing-table__group">金额（元）</th>' +
      '<th colspan="2" class="order-clearing-table__group">流转状态</th>' +
      '</tr>' +
      '<tr>' +
      '<th>分佣方式</th><th>命中策略</th>' +
      '<th>应收</th><th>实收</th>' +
      '<th>清分 / 结算</th><th>入账 / 异常</th>' +
      '</tr>' +
      '</thead>';
    var tbody = document.createElement('tbody');
    (rows || []).forEach(function (row) {
      var tr = document.createElement('tr');
      var roleHtml = row.role
        ? '<span class="order-clearing-payee__role">' + row.role + '</span>'
        : '';
      var subRoleHtml = row.subRole
        ? '<span class="order-clearing-payee__sub">' + row.subRole + '</span>'
        : '';
      var strategyHtml =
        '<div class="order-clearing-strategy">' +
        (row.strategyDefault ? clearingTag('默认策略', 'warning-outline') : '') +
        (row.strategyName ? clearingTag(row.strategyName, 'muted-outline') : '') +
        '</div>';
      tr.innerHTML =
        '<td class="order-clearing-table__td--payee">' +
        '<div class="order-clearing-payee">' +
        '<div class="order-clearing-payee__name">' +
        (row.payee || '—') +
        '</div>' +
        '<div class="order-clearing-payee__meta">' +
        roleHtml +
        subRoleHtml +
        '</div>' +
        '</div>' +
        '</td>' +
        '<td class="order-clearing-table__td--account">' +
        (row.account || '—') +
        '</td>' +
        '<td class="order-clearing-table__td--method">' +
        (row.method || '—') +
        '</td>' +
        '<td class="order-clearing-table__td--strategy">' +
        strategyHtml +
        '</td>' +
        '<td class="order-clearing-table__td--amount">' +
        (row.receivable || '¥0.00') +
        '</td>' +
        '<td class="order-clearing-table__td--amount">' +
        (row.received || '¥0.00') +
        '</td>' +
        '<td class="order-clearing-table__td--status">' +
        clearingTag(row.clearStatus || '待清分', row.clearStatus === '已清分' ? 'success' : 'muted') +
        clearingTag(row.settleStatus || '待结算', 'muted') +
        '</td>' +
        '<td class="order-clearing-table__td--status">' +
        clearingTag(row.bookStatus || '待入账', 'muted') +
        '</td>';
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    return tableWrap;
  }

  /**
   * SKU 维度清分明细（对齐订单详情截图：收款方/账户/分佣规则/金额/清分结算/入账）
   * 供应商采购成本 = 采购价 × 售卖系数 × 用户单品下单数量
   * 运费单独一块：收款方类型=承运商，不参与商品分佣
   */
  function buildSkuClearingBody(clearing) {
    var wrap = el('div', 'order-detail-clearing order-detail-clearing--sku');
    var skus = clearing.skus || [];
    skus.forEach(function (sku) {
      var block = el('div', 'order-clearing-sku');
      var head = el('div', 'order-clearing-sku__head');
      head.innerHTML =
        '<div class="order-clearing-sku__title">' +
        '<span class="order-clearing-sku__badge">SKU</span>' +
        '<span class="order-clearing-sku__name">' +
        (sku.name || '—') +
        '</span>' +
        '</div>' +
        '<div class="order-clearing-sku__metrics">' +
        '<span>实付 <em>' +
        (sku.paid || '¥0.00') +
        '</em></span>' +
        '<span>角色分佣 <em>' +
        (sku.roleCommission || '¥0.00') +
        '</em></span>' +
        '<span>供应商采购成本 <em>' +
        (sku.supplierCost || '¥0.00') +
        '</em></span>' +
        '<span>毛利率 ' +
        clearingTag(sku.marginRate || '0.00%', 'success-soft') +
        '</span>' +
        '</div>';
      block.appendChild(head);
      block.appendChild(buildClearingRowsTable(sku.rows));

      var foot = el('div', 'order-clearing-sku__foot');
      foot.innerHTML =
        '<span class="order-clearing-sku__foot-label">SKU 小计</span>' +
        '<span>应收 <em>' +
        (sku.receivable || '¥0.00') +
        '</em></span>' +
        '<span>' +
        (sku.clearedCount != null ? sku.clearedCount : 0) +
        '/' +
        (sku.totalCount != null ? sku.totalCount : 0) +
        ' 已清分 · ' +
        (sku.abnormalCount != null ? sku.abnormalCount : 0) +
        ' 异常</span>';
      block.appendChild(foot);
      wrap.appendChild(block);
    });

    var freight = clearing.freight;
    if (freight && (freight.rows || []).length) {
      var freightBlock = el('div', 'order-clearing-sku order-clearing-sku--freight');
      var freightHead = el('div', 'order-clearing-sku__head');
      freightHead.innerHTML =
        '<div class="order-clearing-sku__title">' +
        '<span class="order-clearing-sku__badge order-clearing-sku__badge--freight">运费</span>' +
        '<span class="order-clearing-sku__name">' +
        (freight.name || '订单运费') +
        '</span>' +
        '</div>' +
        '<div class="order-clearing-sku__metrics">' +
        '<span>承运商 <em>' +
        (freight.carrier || '—') +
        '</em></span>' +
        (freight.waybillNo
          ? '<span>运单号 <em>' + freight.waybillNo + '</em></span>'
          : '') +
        '<span>运费实付 <em>' +
        (freight.paid || '¥0.00') +
        '</em></span>' +
        '</div>';
      freightBlock.appendChild(freightHead);
      freightBlock.appendChild(buildClearingRowsTable(freight.rows));
      var freightFoot = el('div', 'order-clearing-sku__foot');
      freightFoot.innerHTML =
        '<span class="order-clearing-sku__foot-label">运费小计</span>' +
        '<span>应收 <em>' +
        (freight.receivable || '¥0.00') +
        '</em></span>' +
        '<span>' +
        (freight.clearedCount != null ? freight.clearedCount : 0) +
        '/' +
        (freight.totalCount != null ? freight.totalCount : 0) +
        ' 已清分 · ' +
        (freight.abnormalCount != null ? freight.abnormalCount : 0) +
        ' 异常</span>';
      freightBlock.appendChild(freightFoot);
      wrap.appendChild(freightBlock);
    }

    var orderFoot = el('div', 'order-clearing-order-total');
    orderFoot.innerHTML =
      '<span class="order-clearing-order-total__label">订单清分合计</span>' +
      '<span>应收 <em>' +
      (clearing.orderReceivable || '¥0.00') +
      '</em></span>' +
      '<span>' +
      (clearing.orderClearedText || '0/0 已清分') +
      ' · ' +
      (clearing.orderAbnormal != null ? clearing.orderAbnormal : 0) +
      ' 异常</span>';
    wrap.appendChild(orderFoot);
    return wrap;
  }

  /**
   * 结算规则：用户支付后即生成清分明细。
   * - 未配置门店佣金比例：仍有供应商结算 + 平台分佣，不生成门店/商户清分项
   * - 已配置门店佣金比例：含门店（及策略内其他角色）清分项
   * 优先渲染 SKU 维度清分（clearing.skus），否则回退门店明细表。
   */
  function buildClearingBody(detail) {
    var clearing = detail.clearing || {};
    if (!detail.clearingEmpty && clearing.skus && clearing.skus.length) {
      return buildSkuClearingBody(clearing);
    }

    var storeRows = clearing.storeRows || detail.clearingStoreRows || [];
    var rateConfigured =
      detail.storeCommissionRate != null && detail.storeCommissionRate !== '';
    var hasStoreClearing = !detail.clearingEmpty && storeRows.length > 0 && rateConfigured;

    if (!hasStoreClearing) {
      return buildEmptyState(detail.clearingEmptyReason || '暂无清分明细');
    }

    var wrap = el('div', 'order-detail-clearing');
    wrap.appendChild(el('div', 'order-detail-clearing__subtitle', '门店明细'));
    var table = el('table', 'order-detail-goods-table order-detail-clearing-table');
    table.innerHTML =
      '<thead><tr>' +
      '<th>分账方</th><th>名称</th><th>佣金比例</th><th>清分金额</th><th>状态</th><th>说明</th>' +
      '</tr></thead>';
    var tbody = document.createElement('tbody');
    storeRows.forEach(function (row) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' +
        (row.party || '门店') +
        '</td><td>' +
        (row.name || '—') +
        '</td><td>' +
        (row.rate || '—') +
        '</td><td>' +
        (row.amount || '—') +
        '</td><td>' +
        (row.status || '已生成') +
        '</td><td>' +
        (row.remark || '—') +
        '</td>';
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function buildKv(rows) {
    var dl = el('dl', 'order-detail-kv');
    Object.keys(rows).forEach(function (label) {
      dl.appendChild(el('dt', '', label));
      var value = rows[label];
      if (label === '营销类型') {
        dl.appendChild(el('dd', '', marketingTagHtml(value)));
      } else if (label === '订单场景') {
        dl.appendChild(el('dd', '', '<span class="order-tag order-tag--scene">' + value + '</span>'));
      } else {
        dl.appendChild(el('dd', '', value));
      }
    });
    return dl;
  }

  function buildSupplierForwardOpsCard(detail, drawer) {
    if (!isSupplierOrderView()) return null;
    var row = drawer && drawer._sourceRow;
    var status = (detail.progress && detail.progress.status) || '';
    var express = isExpressFulfillmentDetail(detail, row);
    if (!express || (status !== '待发货' && status !== '待接单')) return null;
    var card = el('div', 'order-detail-card order-detail-supplier-ops');
    var head = el('div', 'order-detail-card__head');
    head.appendChild(el('h3', 'order-detail-card__title', '供应商履约'));
    card.appendChild(head);
    var body = el('div', 'order-detail-card-body');
    body.innerHTML =
      '<p class="order-detail-supplier-ops__desc">本单为快递直发/到店，需由本商家寄出并上传物流。</p>' +
      '<div class="order-detail-supplier-ops__btns">' +
      '<button type="button" class="order-detail-btn order-detail-btn--primary js-sup-order-ship">上传快递单</button>' +
      '</div>';
    card.appendChild(body);
    return card;
  }

  function buildDrawerContent(detail, drawer) {
    var layout = el('div', 'order-detail-layout');
    var state = drawer && drawer._pickupState;
    var goods = state ? state.goods : detail.goods;
    var logs = state ? state.logs : detail.logs;
    var progress = state ? state.progress : detail.progress;
    /* 供应商不承担门店核销 */
    var pickupMode =
      state &&
      isPickupOrder(progress.status, detail, drawer && drawer._sourceRow) &&
      !isSupplierOrderView();

    var main = el('div', 'order-detail-main');

    var supplierForward = buildSupplierForwardOpsCard(detail, drawer);
    if (supplierForward) main.appendChild(supplierForward);

    var progressCard = el('div', 'order-detail-card');
    var progressHead = el('div', 'order-detail-progress-head');
    progressHead.appendChild(el('h3', 'order-detail-card__title', '订单进度'));
    var statusTag = buildProgressStatusTag(progress.status || '待接单');
    progressHead.appendChild(statusTag);
    progressCard.appendChild(progressHead);
    var stepsEl = buildSteps({
      progress: progress,
      delivery: detail.delivery,
      spotDirectVerify: detail.spotDirectVerify,
      goods: detail.goods
    });
    progressCard.appendChild(stepsEl);
    main.appendChild(progressCard);

    var payments = ensureDetailPayments(detail);
    var payLegs = cashPayLegsOf(detail);
    var paymentCount = payments.length || Number(detail.paymentCount) || 0;
    var docCard = el('div', 'order-detail-card');
    docCard.appendChild(el('h3', 'order-detail-card__title', '单据明细'));
    var tabs = el('div', 'order-detail-doc-tabs');
    var tabDefs = [
      { id: 'goods', label: '商品明细' },
      { id: 'payment', label: '收款明细 (' + paymentCount + ')' },
      { id: 'discount', label: '折扣明细' },
      { id: 'aftersale', label: '售后明细' }
    ];
    var panels = {};
    tabDefs.forEach(function (tab, index) {
      var btn = el('button', 'order-detail-doc-tab' + (index === 0 ? ' is-active' : ''), tab.label);
      btn.type = 'button';
      btn.setAttribute('data-doc-tab', tab.id);
      tabs.appendChild(btn);
      var panel = el('div', 'order-detail-doc-panel');
      panel.setAttribute('data-doc-panel', tab.id);
      if (index !== 0) panel.hidden = true;
      if (tab.id === 'goods') {
        var goodsPanel = buildGoodsPanel(goods, pickupMode, detail.aftersales);
        panel.appendChild(goodsPanel);
        panel.appendChild(
          buildAmounts(
            detail.amounts || {},
            payLegs,
            detail.freight,
            detail.aftersales,
            function () {
              var aftersaleTab = tabs.querySelector('[data-doc-tab="aftersale"]');
              if (aftersaleTab) aftersaleTab.click();
              var target = panels.aftersale && panels.aftersale.querySelector(
                'tr[data-refund-scene="ORDER_FREIGHT"][data-aftersale-status="退款中"]'
              );
              if (!target) return;
              target.classList.add('is-refund-target');
              if (typeof target.scrollIntoView === 'function') {
                target.scrollIntoView({ block: 'center', behavior: 'smooth' });
              }
            },
            detail
          )
        );
        if (drawer && pickupMode) {
          drawer._pickupRefs = drawer._pickupRefs || {};
          drawer._pickupRefs.goodsPanel = goodsPanel;
          drawer._pickupRefs.goodsTable = goodsPanel.querySelector('.order-detail-goods-table');
          drawer._pickupRefs.pickupToolbar = goodsPanel.querySelector('.order-pickup-toolbar');
          drawer._pickupRefs.statusTag = statusTag;
          drawer._pickupRefs.stepsContainer = stepsEl;
          drawer._pickupRefs.aftersales = detail.aftersales || [];
        }
      } else if (tab.id === 'payment') {
        panel.appendChild(buildPaymentPanel(payments));
      } else if (tab.id === 'aftersale') {
        panel.appendChild(buildAftersalePanel(detail.aftersales, detail, drawer && drawer._sourceRow));
      } else {
        panel.appendChild(buildEmptyState('暂无' + tab.label));
      }
      panels[tab.id] = panel;
      docCard.appendChild(panel);
    });
    docCard.insertBefore(tabs, docCard.children[1]);
    tabs.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-doc-tab]');
      if (!btn) return;
      var id = btn.getAttribute('data-doc-tab');
      tabs.querySelectorAll('.order-detail-doc-tab').forEach(function (el) {
        el.classList.toggle('is-active', el === btn);
      });
      Object.keys(panels).forEach(function (key) {
        panels[key].hidden = key !== id;
      });
    });
    main.appendChild(docCard);

    /* 供应商组织不展示清分明细（平台分佣/采购成本等） */
    if (!(window.LFSupplierOrderView && window.LFSupplierOrderView.isActive())) {
      var clearingCard = el('div', 'order-detail-card');
      var clearingHead = el('div', 'order-detail-card__head');
      clearingHead.appendChild(el('h3', 'order-detail-card__title', '清分明细'));
      var hasSkuClearing =
        !detail.clearingEmpty &&
        detail.clearing &&
        detail.clearing.skus &&
        detail.clearing.skus.length;
      if (hasSkuClearing) {
        clearingHead.appendChild(
          el('div', 'order-clearing-summary', clearingSummaryText(detail.clearing.summary))
        );
      } else {
        var recalcBtn = el('button', 'order-detail-btn order-detail-btn--primary', '重算分佣');
        recalcBtn.type = 'button';
        recalcBtn.addEventListener('click', function () {
          if (typeof showToast === 'function') showToast('重算分佣已提交（演示）', 'success');
        });
        clearingHead.appendChild(recalcBtn);
      }
      clearingCard.appendChild(clearingHead);
      clearingCard.appendChild(buildClearingBody(detail));
      main.appendChild(clearingCard);
    }

    var logCard = el('div', 'order-detail-card');
    var logToggle = el('button', 'order-detail-log-toggle');
    logToggle.type = 'button';
    var logToggleLabel = el('span', 'order-detail-log-toggle__label', '操作日志');
    logToggle.appendChild(logToggleLabel);
    updateLogToggleBadge(logToggle, logs);
    logToggle.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>');
    var logBody = el('div', 'order-detail-log-body');
    var timeline = el('ul', 'order-detail-timeline');
    renderTimeline(timeline, logs);
    logBody.appendChild(timeline);
    if (drawer) {
      drawer._pickupRefs = drawer._pickupRefs || {};
      drawer._pickupRefs.timeline = timeline;
      drawer._pickupRefs.logToggle = logToggle;
    }
    logToggle.addEventListener('click', function () {
      var collapsed = logToggle.classList.toggle('is-collapsed');
      logBody.hidden = collapsed;
    });
    logCard.appendChild(logToggle);
    if (window.MdmOperationLog) {
      var queryLog = el('button', 'erp-btn', '查询操作日志');
      queryLog.type = 'button';
      queryLog.addEventListener('click', function () {
        window.MdmOperationLog.open('订单', state ? state.logs : logs, { business: detail.displayId, types: isProxyOrderPage() ? ['订单已创建', '订单已支付', '订单已发货', '售后·已申请', '售后·已通过', '退款·已创建', '售后·已发起退款'] : ['订单已创建', '订单已支付', '订单已发货', '商品提货', '售后·已申请', '售后·已拒绝'] });
      });
      logCard.appendChild(queryLog);
    }
    logCard.appendChild(logBody);
    main.appendChild(logCard);

    var aside = el('div', 'order-detail-aside');

    var customerCard = el('div', 'order-detail-card');
    customerCard.appendChild(el('h3', 'order-detail-card__title', '客户信息'));
    customerCard.appendChild(buildKv({
      '昵称': detail.customer.nickname,
      '手机': detail.customer.phone,
      '用户ID': detail.customer.userId
    }));
    aside.appendChild(customerCard);

    var deliveryCard;
    var useExpressCard = window.OrderProxyExpress && (
      isProxyOrderPage() || isRetailExpressDetail(detail, drawer && drawer._sourceRow)
    );
    if (useExpressCard) {
      var expressOpts = {
        context: isProxyOrderPage() ? undefined : 'retail',
        goods: detail.goods,
        onRefresh: function () {
          if (!drawer) return;
          var orderId = drawer._orderId;
          var row = drawer._sourceRow;
          closeDrawer();
          openDrawer(orderId, row);
        }
      };
      if (!isProxyOrderPage()) {
        expressOpts.onUpload = function () {
          if (!drawer) return;
          OrderProxyExpress.openUploadModal(drawer._orderId, detail.goods, function () {
            var orderId = drawer._orderId;
            var row = drawer._sourceRow;
            closeDrawer();
            openDrawer(orderId, row);
          });
        };
      }
      deliveryCard = OrderProxyExpress.buildDeliveryCard(
        detail,
        drawer && drawer._orderId,
        drawer && drawer._sourceRow,
        expressOpts
      );
    } else {
      deliveryCard = el('div', 'order-detail-card');
      deliveryCard.appendChild(el('h3', 'order-detail-card__title', '收货 / 自提信息'));
      var deliveryRows = {
        '履约方式': retailDeliveryLabel(detail.delivery.deliveryMode || detail.delivery.type),
        '收货人': detail.delivery.name,
        '电话': detail.delivery.phone,
        '地址': detail.delivery.address,
        '门店': detail.delivery.store
      };
      var siblingNos = [];
      if (detail.siblingOrderNo) siblingNos.push(detail.siblingOrderNo);
      (detail.siblingOrderNos || []).forEach(function (n) {
        if (n && siblingNos.indexOf(n) < 0) siblingNos.push(n);
      });
      var rowSibling =
        drawer && drawer._sourceRow && drawer._sourceRow.getAttribute('data-sibling-order');
      if (rowSibling && siblingNos.indexOf(rowSibling) < 0) siblingNos.push(rowSibling);
      if (siblingNos.length) {
        deliveryRows['关联拆单'] = siblingNos
          .map(function (n) {
            return (
              '<a href="#" class="order-live-table__link js-split-sibling" data-order-id="' +
              n +
              '">' +
              n +
              '</a>'
            );
          })
          .join('、');
      }
      deliveryCard.appendChild(buildKv(deliveryRows));
    }
    aside.appendChild(deliveryCard);
    if (isProxyOrderPage()) {
      var proxySibs = [];
      if (detail.siblingOrderNo) proxySibs.push(detail.siblingOrderNo);
      (detail.siblingOrderNos || []).forEach(function (n) {
        if (n && proxySibs.indexOf(n) < 0) proxySibs.push(n);
      });
      var rowSib = drawer && drawer._sourceRow && drawer._sourceRow.getAttribute('data-sibling-order');
      if (rowSib && proxySibs.indexOf(rowSib) < 0) proxySibs.push(rowSib);
      if (proxySibs.length) {
        var sibCard = el('div', 'order-detail-card');
        sibCard.appendChild(el('h3', 'order-detail-card__title', '关联拆单'));
        var sibRows = {};
        proxySibs.forEach(function (n, i) {
          sibRows[proxySibs.length > 1 ? '拆单 ' + (i + 1) : '关联拆单'] =
            '<a href="#" class="order-live-table__link js-split-sibling" data-order-id="' +
            n +
            '">' +
            n +
            '</a>';
        });
        sibCard.appendChild(buildKv(sibRows));
        aside.appendChild(sibCard);
      }
    }

    var tagCard = el('div', 'order-detail-card');
    tagCard.appendChild(el('h3', 'order-detail-card__title', '订单标记'));
    var tagRows = {};
    if (isRetailOrderPage()) {
      var appSource = drawer && drawer._sourceRow;
      var appName = readListColumnText(appSource, 'appname', 'order-app-name')
        || (appSource && appSource.getAttribute('data-app-name'))
        || '—';
      var payRoute = readListColumnText(appSource, 'payroute', 'order-pay-route')
        || (appSource && appSource.getAttribute('data-pay-route'))
        || '—';
      tagRows['应用名称'] = appName;
      tagRows['通道'] = payRoute;
      if (payRoute === '微信') {
        tagRows['结算方式'] = '微信商户号 → 公司银行卡 → 线下汇款';
      } else if (payRoute === '汇付') {
        tagRows['结算方式'] = '汇付划拨';
      }
    }
    tagRows['渠道'] = detail.tags.channel;
    tagRows['支付渠道'] = detail.tags.payChannel;
    tagRows['BD'] = detail.tags.bd;
    if (!(window.LFSupplierOrderView && window.LFSupplierOrderView.isActive())) {
      tagRows['结算状态'] = detail.tags.settleStatus;
      tagRows['分佣状态'] = detail.tags.commissionStatus;
    }
    if (!isProxyOrderPage()) {
      tagRows['订单场景'] = detail.tags.orderScene || '直播';
      tagRows['营销类型'] = detail.tags.marketing;
      tagRows['直播时段'] = detail.tags.livePeriod;
    }
    tagCard.appendChild(buildKv(tagRows));
    aside.appendChild(tagCard);

    layout.appendChild(main);
    layout.appendChild(aside);
    return layout;
  }

  function fallbackDetail(orderId, row) {
    var productImg = row ? row.querySelector('.order-product-cell__thumb') : null;
    var productName = row ? row.querySelector('.order-product-cell__name') : null;
    var cells = getListDataCells(row);
    var sceneEl = row ? row.querySelector('.order-scene') : null;
    var cellIdx = getListCellIndices(row);
    var marketingLabel = isProxyOrderPage() ? null : readMarketingFromRow(row);
    var progress = inferProgressFromRow(row);
    var statusText = progress.status;
    var logs = [
      {
        time: progress.submitTime || '',
        title: '订单已创建',
        desc: '订单创建，金额 ' + (cells[cellIdx.paid] ? cells[cellIdx.paid].textContent.trim() : '')
      }
    ];
    if (progress.outcome === 'failed') {
      logs.push({
        time: progress.finishTime || progress.submitTime || '',
        title: '订单已关闭',
        desc: '订单已取消或全额退款，交易失败'
      });
    } else if (progress.outcome === 'success') {
      logs.push({
        time: progress.finishTime || progress.submitTime || '',
        title: '交易成功',
        desc: isRetailExpressDetail(null, row)
          ? '用户已签收，订单已完成'
          : '全部商品核销完成，订单已完成'
      });
    }
    return {
      displayId: orderId,
      progress: progress,
      goods: [{
        name: displayGoodsName(productName ? productName.textContent.trim() : '商品'),
        tempLayer: '',
        spec: '规格：默认',
        img: resolveMdmGoodsImg(productImg ? productImg.getAttribute('src') : ''),
        spu: 'SPU-0001…',
        sku: 'SKU-0001…',
        weight: '-',
        price: cells[cellIdx.goods] ? cells[cellIdx.goods].textContent.trim() : '¥0.00',
        qty: '1',
        subtotal: cells[cellIdx.goods] ? cells[cellIdx.goods].textContent.trim() : '¥0.00',
        marketing: marketingLabel || '普通售卖',
        aftersaleTag: progress.outcome === 'failed' ? '全额退款' : ''
      }],
      amounts: {
        goods: cells[cellIdx.goods] ? cells[cellIdx.goods].textContent.trim() : '¥0.00',
        discount: cells[cellIdx.discount] ? cells[cellIdx.discount].textContent.trim() : '¥0.00',
        shipping: '¥0.00',
        payable: cells[cellIdx.paid] ? cells[cellIdx.paid].textContent.trim() : '¥0.00',
        paid: cells[cellIdx.paid] ? cells[cellIdx.paid].textContent.trim() : '¥0.00',
        merchant: cells[cellIdx.paid] ? cells[cellIdx.paid].textContent.trim() : '¥0.00',
        refund: '¥0.00'
      },
      paymentCount: 1,
      listPayNo: readListPayNo(row, null),
      aftersales: progress.outcome === 'failed' ? [{
        id: 'AS-fallback-1',
        productName: productName ? productName.textContent.trim() : '商品',
        type: '仅退款',
        status: '已完成',
        returnQty: 1,
        refundAmount: cells[cellIdx.paid] ? cells[cellIdx.paid].textContent.trim() : '¥0.00',
        refundCoupon: '¥0.00',
        refundPoints: 0,
        adjustAmount: '¥0.00'
      }] : [],
      customer: {
        nickname: cells[2] ? cells[2].textContent.trim() : '-',
        phone: cells[4] ? cells[4].textContent.trim() : '-',
        userId: '318605592681791488'
      },
      delivery: {
        type: isProxyOrderPage() ? 'PROXY' : (isRetailExpressDetail(null, row) ? 'EXPRESS' : 'SELF_PICKUP'),
        deliveryMode: isProxyOrderPage() ? '-' : readDeliveryModeFromRow(row),
        name: cells[3] ? cells[3].textContent.trim() : '-',
        phone: cells[4] ? cells[4].textContent.trim() : '-',
        address: isRetailExpressDetail(null, row)
          ? '浙江省杭州市西湖区文三路168号1幢502室'
          : '浙江省杭州市上城区望江街道望江路16号',
        store: (row && row.getAttribute('data-store')) || '悠悠生鲜超市',
        hasElevator: (readProxyUpstairsPref() || {}).hasElevator !== false,
        floor: (readProxyUpstairsPref() || {}).floor,
        upstairs: readProxyUpstairsPref()
      },
      tags: {
        channel: (row && row.getAttribute('data-order-channel')) || (isProxyOrderPage() ? 'STORE_APP' : 'MINI_PROGRAM'),
        orderScene: sceneEl ? sceneEl.textContent.trim() : '直播',
        payChannel: cells[cellIdx.payChannel] ? cells[cellIdx.payChannel].textContent.trim() : '-',
        marketing: marketingLabel || '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: logs,
      clearingEmpty: true
    };
  }

  function closeDrawer() {
    var backdrop = document.getElementById('orderDetailBackdrop');
    var drawer = document.getElementById('orderDetailDrawer');
    if (backdrop) backdrop.remove();
    if (drawer) drawer.remove();
    document.body.style.overflow = '';
  }

  function findDetailAftersale(detail, asId) {
    var list = (detail && detail.aftersales) || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) === String(asId)) return list[i];
    }
    return null;
  }

  function refreshSupplierDrawer(drawer) {
    if (!drawer) return;
    var orderId = drawer._orderId;
    var row = drawer._sourceRow;
    var detail = DETAILS[orderId] || fallbackDetail(orderId, row);
    closeDrawer();
    openDrawer(orderId, row);
  }

  function bindSupplierDetailActions(drawer, detail) {
    if (!drawer || !detail) return;
    drawer.addEventListener('click', function (e) {
      var shipBtn = e.target.closest && e.target.closest('.js-sup-order-ship');
      if (shipBtn) {
        e.preventDefault();
        if (window.OrderProxyExpress && typeof window.OrderProxyExpress.openUploadModal === 'function') {
          window.OrderProxyExpress.openUploadModal(drawer._orderId, detail.goods || [], function () {
            if (detail.progress) detail.progress.status = '待收货';
            if (typeof showToast === 'function') showToast('快递单已上传，订单待收货（演示）', 'success');
            refreshSupplierDrawer(drawer);
          });
        } else if (typeof showToast === 'function') {
          showToast('请填写快递单号后寄出（演示）', 'success');
        }
        return;
      }

      var receiveBtn = e.target.closest && e.target.closest('.js-sup-as-receive');
      if (receiveBtn) {
        e.preventDefault();
        var recvItem = findDetailAftersale(detail, receiveBtn.getAttribute('data-as-id'));
        if (!recvItem) return;
        confirmSupplierAftersaleAction({
          title: '确认收货',
          message: '确认已收到用户退回商品？确认后将继续退款流程，此操作不可撤销。',
          okLabel: '确认收货',
          onConfirm: function () {
            recvItem.status = '退款中';
            if (typeof showToast === 'function') {
              showToast('已确认收货，系统将发起退款（演示）', 'success');
            }
            refreshSupplierDrawer(drawer);
          }
        });
        return;
      }

      var rejectBtn = e.target.closest && e.target.closest('.js-sup-as-reject');
      if (rejectBtn) {
        e.preventDefault();
        var rejectItem = findDetailAftersale(detail, rejectBtn.getAttribute('data-as-id'));
        if (!rejectItem) return;
        confirmSupplierAftersaleAction({
          title: '确认拒收',
          message: '确认拒收该退货？拒收后需选择原路退回或重新寄回用户。',
          okLabel: '确认拒收',
          onConfirm: function () {
            var way = window.prompt('拒收处理：输入 1=原路退回用户，2=重新寄回并填写物流单号', '1');
            if (way === null) return;
            if (String(way).trim() === '2') {
              var no = window.prompt('请输入退回用户的物流单号', 'SF' + String(Date.now()).slice(-10));
              if (!no) return;
              rejectItem.rejectLogisticsNo = no;
              rejectItem.status = '待退货';
              if (typeof showToast === 'function') {
                showToast('已拒收并登记退回物流 ' + no + '（演示）', 'warning');
              }
            } else {
              rejectItem.status = '已拒绝';
              if (typeof showToast === 'function') showToast('已拒收，原路退回用户（演示）', 'warning');
            }
            refreshSupplierDrawer(drawer);
          }
        });
        return;
      }

      var restockBtn = e.target.closest && e.target.closest('.js-sup-as-restock-ship');
      if (restockBtn) {
        e.preventDefault();
        var restockItem = findDetailAftersale(detail, restockBtn.getAttribute('data-as-id'));
        if (!restockItem) return;
        confirmSupplierAftersaleAction({
          title: '确认补货发货',
          message: '确认已备好补货商品并上传快递单？提交后售后状态将变为待用户收货。',
          okLabel: '确认上传',
          onConfirm: function () {
            if (window.OrderProxyExpress && typeof window.OrderProxyExpress.openUploadModal === 'function') {
              window.OrderProxyExpress.openUploadModal(drawer._orderId, detail.goods || [], function () {
                restockItem.status = '待收货';
                restockItem.actualRestockQty = restockItem.applyRestockQty || 1;
                if (typeof showToast === 'function') showToast('补货快递单已上传（演示）', 'success');
                refreshSupplierDrawer(drawer);
              });
            } else {
              var shipNo = window.prompt('请输入补货快递单号', 'YT' + String(Date.now()).slice(-10));
              if (!shipNo) return;
              restockItem.restockLogisticsNo = shipNo;
              restockItem.status = '待收货';
              restockItem.actualRestockQty = restockItem.applyRestockQty || 1;
              if (typeof showToast === 'function') showToast('补货已寄出 ' + shipNo + '（演示）', 'success');
              refreshSupplierDrawer(drawer);
            }
          }
        });
        return;
      }
    });
  }

  /** 供应商处理售后二次确认 */
  function confirmSupplierAftersaleAction(opts) {
    opts = opts || {};
    var exist = document.getElementById('supAsConfirmBackdrop');
    if (exist) exist.remove();
    var backdrop = document.createElement('div');
    backdrop.className = 'order-verify-confirm-backdrop';
    backdrop.id = 'supAsConfirmBackdrop';
    backdrop.innerHTML =
      '<div class="order-verify-confirm" role="dialog" aria-modal="true">' +
      '<h3 class="order-verify-confirm__title">' +
      (opts.title || '确认操作') +
      '</h3>' +
      '<p class="order-verify-confirm__message">' +
      (opts.message || '确认继续处理该售后？') +
      '</p>' +
      '<div class="order-verify-confirm__actions">' +
      '<button type="button" class="order-detail-btn js-sup-as-confirm-cancel">取消</button>' +
      '<button type="button" class="order-detail-btn order-detail-btn--primary js-sup-as-confirm-ok">' +
      (opts.okLabel || '确认') +
      '</button></div></div>';
    document.body.appendChild(backdrop);
    function close() {
      backdrop.remove();
    }
    backdrop.addEventListener('click', function (ev) {
      if (ev.target === backdrop) close();
    });
    backdrop.querySelector('.js-sup-as-confirm-cancel').addEventListener('click', close);
    backdrop.querySelector('.js-sup-as-confirm-ok').addEventListener('click', function () {
      close();
      if (typeof opts.onConfirm === 'function') opts.onConfirm();
    });
  }

  function openDrawer(orderId, row) {
    if (window.LFSupplierOrderView && window.LFSupplierOrderView.isActive()) {
      if (!row || !window.LFSupplierOrderView.ownsRow(row)) {
        if (typeof showToast === 'function') showToast('无权查看：非本商家供货订单', 'warning');
        return;
      }
    }
    closeDrawer();
    var detail = DETAILS[orderId] || fallbackDetail(orderId, row);
    if (row) {
      detail.listPayNo = readListPayNo(row, detail);
      var sceneEl = row.querySelector('.order-scene');
      if (sceneEl) {
        detail.tags = detail.tags || {};
        detail.tags.orderScene = sceneEl.textContent.trim();
      }
      /* 支付渠道与列表一致：微信 / 支付宝 / - */
      var cellIdx = getListCellIndices(row);
      var cells = getListDataCells(row);
      var payFromList = isRetailOrderPage() ? readListColumnText(row, 'paymentchannel') : '';
      if (payFromList || cells[cellIdx.payChannel]) {
        detail.tags = detail.tags || {};
        detail.tags.payChannel = payFromList || cells[cellIdx.payChannel].textContent.trim() || '-';
      }
      var marketingLabel = isProxyOrderPage() ? null : readMarketingFromRow(row);
      if (!isProxyOrderPage()) {
        detail.tags = detail.tags || {};
        detail.tags.marketing = marketingLabel;
        if (detail.goods && detail.goods.length) {
          detail.goods = detail.goods.map(function (g) {
            return Object.assign({}, g, { marketing: marketingLabel });
          });
        }
        var modeLabel = readDeliveryModeFromRow(row);
        detail.delivery = detail.delivery || {};
        detail.delivery.deliveryMode = modeLabel;
        if (modeLabel === '快递') {
          detail.delivery.type = 'EXPRESS';
          if (detail.delivery.homeAddress) {
            detail.delivery.address = detail.delivery.homeAddress;
          }
        } else if (modeLabel === '自提') {
          detail.delivery.type = 'SELF_PICKUP';
        }
      } else {
        var fulfill = row.getAttribute('data-fulfillment-mode') || '';
        detail.delivery = detail.delivery || {};
        if (fulfill === 'warehouse' || fulfill === 'delivery' || fulfill === 'platform') {
          detail.delivery.deliveryMode = '配送';
          detail.delivery.type = 'DELIVERY';
        } else if (fulfill === 'express' || fulfill === 'store') {
          detail.delivery.deliveryMode = '快递';
          detail.delivery.type = 'EXPRESS';
        }
      }
    }
    detail.progress = resolveProgress(detail.progress, row);
    applySpotDirectVerifyDetail(detail);
    detail.progress = normalizeProgressByMode(detail.progress, usesExpressProgress(detail, row));

    var backdrop = el('div', 'store-drawer-backdrop');
    backdrop.id = 'orderDetailBackdrop';
    backdrop.addEventListener('click', closeDrawer);

    var drawer = el('aside', 'store-drawer store-drawer--interactive order-detail-drawer');
    drawer.id = 'orderDetailDrawer';
    drawer._orderId = orderId;
    drawer._sourceRow = row;
    drawer._deliveryMeta = detail.delivery;

    var header = el('div', 'store-drawer__header');
    header.appendChild(el('h2', 'store-drawer__title', '订单详情 · ' + detail.displayId));
    var closeBtn = el('button', 'store-drawer__close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.addEventListener('click', closeDrawer);
    header.appendChild(closeBtn);
    drawer.appendChild(header);

    if (!isSupplierOrderView() && isPickupOrder(detail.progress.status, detail, row)) {
      drawer._pickupState = {
        goods: detail.goods.map(normalizeGood),
        logs: detail.logs.slice(),
        progress: Object.assign({}, detail.progress),
        spotDirectVerify: !!detail.spotDirectVerify
      };
    }

    var body = el('div', 'store-drawer__body');
    body.appendChild(buildDrawerContent(detail, drawer));
    drawer.appendChild(body);

    if (
      drawer._pickupState &&
      !isSupplierOrderView() &&
      isPickupOrder(drawer._pickupState.progress.status, detail, row)
    ) {
      bindPickupEvents(drawer);
    }
    if (isSupplierOrderView()) bindSupplierDetailActions(drawer, detail);

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);
    document.body.style.overflow = 'hidden';
    drawer.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('.js-split-sibling');
      if (!link) return;
      e.preventDefault();
      var sid = link.getAttribute('data-order-id');
      if (!sid) return;
      var srow = document.querySelector('tr[data-order-id="' + sid + '"]');
      closeDrawer();
      openDrawer(sid, srow);
    });

    document.addEventListener('keydown', onEsc);
    function onEsc(e) {
      if (e.key === 'Escape') {
        if (window.OrderProxyExpress && document.getElementById('orderProxyTrackDrawer')) {
          window.OrderProxyExpress.closeTrackingDrawer();
          return;
        }
        closeDrawer();
        document.removeEventListener('keydown', onEsc);
      }
    }
  }

  function initViewLinks() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('.js-order-view');
      if (!link) return;
      e.preventDefault();
      var row = link.closest('tr');
      var orderId = link.getAttribute('data-order-id') || (row && row.getAttribute('data-order-id'));
      if (!orderId) return;
      openDrawer(orderId, row);
    });
  }

  /**
   * 待审批的退款类售后：核销时可二次确认并自动关闭。
   * 已通过审核的状态见 APPROVED_REFUND_STATUSES，禁止核销。
   */
  var OPEN_REFUND_STATUSES = ['待审批'];

  /** 仅退款 / 退货退款已通过审核、仍在履约中的状态（禁止核销） */
  var APPROVED_REFUND_STATUSES = ['退款中', '待退货', '待收货', '退款异常'];

  function isRefundAftersaleType(item) {
    return !!item && (item.type === '仅退款' || item.type === '退货退款');
  }

  function isOpenRefundAftersale(item) {
    return isRefundAftersaleType(item) && OPEN_REFUND_STATUSES.indexOf(item.status) >= 0;
  }

  function isApprovedRefundAftersale(item) {
    return isRefundAftersaleType(item) && APPROVED_REFUND_STATUSES.indexOf(item.status) >= 0;
  }

  function aftersalesHaveApprovedRefund(aftersales) {
    return (Array.isArray(aftersales) ? aftersales : []).some(isApprovedRefundAftersale);
  }

  /** 订单是否存在待审批的退款类售后（仅退款 / 退货退款） */
  function getOpenRefundAftersales(orderId, row) {
    var detail = DETAILS[orderId] || (row ? fallbackDetail(orderId, row) : null);
    if (!detail || !Array.isArray(detail.aftersales)) return [];
    return detail.aftersales.filter(isOpenRefundAftersale);
  }

  function hasOpenRefundAftersale(orderId, row) {
    return getOpenRefundAftersales(orderId, row).length > 0;
  }

  function getApprovedRefundAftersales(orderId, row) {
    var detail = DETAILS[orderId] || (row ? fallbackDetail(orderId, row) : null);
    if (!detail || !Array.isArray(detail.aftersales)) return [];
    return detail.aftersales.filter(isApprovedRefundAftersale);
  }

  function hasApprovedRefundAftersale(orderId, row) {
    return getApprovedRefundAftersales(orderId, row).length > 0;
  }

  /**
   * 核销时自动关闭进行中的退款类售后单
   * 关闭原因：订单核销，自动关闭
   */
  function closeOpenRefundAftersalesOnVerify(orderId) {
    var detail = DETAILS[orderId];
    if (!detail || !Array.isArray(detail.aftersales)) return [];
    var closed = [];
    var now = formatNow();
    detail.aftersales.forEach(function (a) {
      if (!isOpenRefundAftersale(a)) return;
      a.status = '已取消';
      a.closeReason = '订单核销，自动关闭';
      a.closedAt = now;
      closed.push(a);
    });
    if (closed.length && detail.goods) {
      detail.goods = detail.goods.map(function (g) {
        var next = Object.assign({}, g);
        if (next.aftersaleTag === '退款中') delete next.aftersaleTag;
        return next;
      });
    }
    if (closed.length) {
      detail.logs = detail.logs || [];
      detail.logs.unshift({
        time: now,
        type: 'aftersale_close',
        title: '售后单自动关闭',
        desc: '订单核销，自动关闭（共 ' + closed.length + ' 笔退款类售后）'
      });
    }
    return closed;
  }

  function verifyWholeOrder(orderId, options) {
    options = options || {};
    var detail = DETAILS[orderId];
    if (!detail || !detail.progress) return false;
    if (!isPickupOrder(detail.progress.status, detail)) return false;
    if (hasApprovedRefundAftersale(orderId)) {
      return { ok: false, blocked: true, reason: 'approved_refund' };
    }

    var closedAftersales = [];
    if (options.closeOpenRefunds !== false) {
      closedAftersales = closeOpenRefundAftersalesOnVerify(orderId);
    }

    var goods = detail.goods.map(normalizeGood);
    var pickupItems = [];
    goods.forEach(function (g) {
      var remaining = getGoodRemaining(g);
      if (remaining > 0) {
        g.pickedQty = g.qty;
        pickupItems.push({ name: g.name, qty: remaining });
      }
    });
    detail.goods = goods;

    detail.progress = Object.assign({}, detail.progress, {
      status: '已完成',
      outcome: 'success',
      completedSteps: MID_STEPS.length,
      finishTime: formatNow()
    });

    if (pickupItems.length) {
      var applied = pickupItems.map(function (item) {
        return {
          good: { name: item.name },
          qty: item.qty
        };
      });
      detail.logs.unshift(buildVerifyLogPayload(applied, {
        title: '整单核销',
        type: 'pickup_whole',
        descPrefix: '整单核销：',
        orderCompleted: true
      }));
    }

    syncDrawerAfterWholeVerify(orderId);
    return { ok: true, closedAftersales: closedAftersales };
  }

  function syncDrawerAfterWholeVerify(orderId) {
    var drawer = document.getElementById('orderDetailDrawer');
    if (!drawer || drawer._orderId !== orderId || !drawer._pickupState) return;

    var detail = DETAILS[orderId];
    if (!detail) return;

    drawer._pickupState.goods = detail.goods.map(normalizeGood);
    drawer._pickupState.logs = detail.logs.slice();
    drawer._pickupState.progress = Object.assign({}, detail.progress);
    refreshPickupDrawer(drawer);
  }

  var CANCEL_BLOCK_AFTERSALE_TYPES = ['仅退款', '退货退款', '补货', '换货'];
  var AFTERSALE_FINISHED_STATUSES = ['已完成', '已取消', '已拒绝'];

  function isCancelBlockAftersale(item) {
    return (
      !!item &&
      CANCEL_BLOCK_AFTERSALE_TYPES.indexOf(item.type) >= 0 &&
      AFTERSALE_FINISHED_STATUSES.indexOf(item.status) < 0
    );
  }

  /** 仅退款 / 退货退款 / 补货 / 换货未完结时，各端均不可取消订单 */
  function hasOpenAftersaleBlockingCancel(orderId, row) {
    var detail = DETAILS[orderId] || (row ? fallbackDetail(orderId, row) : null);
    if (!detail || !Array.isArray(detail.aftersales)) return false;
    return detail.aftersales.some(isCancelBlockAftersale);
  }

  window.OrderLivePickup = {
    verifyWholeOrder: verifyWholeOrder,
    hasOpenRefundAftersale: hasOpenRefundAftersale,
    getOpenRefundAftersales: getOpenRefundAftersales,
    hasApprovedRefundAftersale: hasApprovedRefundAftersale,
    getApprovedRefundAftersales: getApprovedRefundAftersales,
    closeOpenRefundAftersalesOnVerify: closeOpenRefundAftersalesOnVerify,
    hasOpenAftersaleBlockingCancel: hasOpenAftersaleBlockingCancel
  };

  function confirmProxyReceipt(orderId) {
    var detail = DETAILS[orderId];
    if (!detail || !detail.progress) return false;
    if (detail.progress.status !== '待收货' && detail.progress.status !== '待提货') return false;

    detail.progress = Object.assign({}, detail.progress, {
      status: '已完成',
      outcome: 'success',
      completedSteps: 4,
      finishTime: formatNow()
    });
    detail.logs.unshift({
      time: formatNow(),
      type: 'success',
      title: '确认收货',
      desc: '商家已确认收货，订单已完成'
    });

    var drawer = document.getElementById('orderDetailDrawer');
    if (drawer && drawer._orderId === orderId) {
      closeDrawer();
      openDrawer(orderId, drawer._sourceRow);
    }
    return true;
  }

  if (isProxyOrderPage()) {
    window.OrderProxyReceipt = {
      confirmOrder: confirmProxyReceipt
    };
  }

  var EXTRA_AFTERSALES = {};

  function mergeExtraAftersales(orderId, detail) {
    if (!orderId || !detail) return detail;
    var extras = EXTRA_AFTERSALES[orderId];
    if (!extras || !extras.length) return detail;
    var existing = detail.aftersales || [];
    extras.forEach(function (item) {
      if (!existing.some(function (a) { return a && a.id === item.id; })) {
        existing.push(item);
      }
    });
    detail.aftersales = existing;
    return detail;
  }

  function appendGoodsAftersale(orderId, row, item) {
    if (!orderId || !item) return;
    if (!EXTRA_AFTERSALES[orderId]) EXTRA_AFTERSALES[orderId] = [];
    EXTRA_AFTERSALES[orderId].push(item);
    if (DETAILS[orderId]) {
      mergeExtraAftersales(orderId, DETAILS[orderId]);
      (DETAILS[orderId].goods || []).forEach(function (g) {
        if (g && item.productName && g.name === item.productName) delete g.aftersaleTag;
      });
    }
    if (row) {
      row.setAttribute('data-as-status', item.status || '待审批');
      syncRetailListAftersaleUI(row);
    }
  }

  window.OrderLiveDetail = {
    resolveDetail: function (orderId, row) {
      var detail = DETAILS[orderId] || fallbackDetail(orderId, row);
      mergeExtraAftersales(orderId, detail);
      if (row && !isProxyOrderPage()) {
        var modeLabel = readDeliveryModeFromRow(row);
        detail.delivery = detail.delivery || {};
        detail.delivery.deliveryMode = modeLabel;
        if (modeLabel === '快递') {
          detail.delivery.type = 'EXPRESS';
          if (detail.delivery.homeAddress) {
            detail.delivery.address = detail.delivery.homeAddress;
          }
        } else if (modeLabel === '自提') {
          detail.delivery.type = 'SELF_PICKUP';
        }
      }
      detail.progress = resolveProgress(detail.progress, row);
      applySpotDirectVerifyDetail(detail);
      detail.progress = normalizeProgressByMode(detail.progress, usesExpressProgress(detail, row));
      syncGoodsFreightRemain(detail);
      return detail;
    },
    openDrawer: openDrawer,
    syncRetailListAftersaleUI: syncRetailListAftersaleUI,
    getOrderAftersaleStatus: function (orderId, row) {
      var detail = DETAILS[orderId] || (row ? fallbackDetail(orderId, row) : null);
      mergeExtraAftersales(orderId, detail);
      return resolveOrderAftersaleStatus(detail && detail.aftersales);
    },
    hasOpenAftersaleBlockingCancel: hasOpenAftersaleBlockingCancel,
    appendGoodsAftersale: appendGoodsAftersale,
    resolveFreightSplit: resolveProxyFreightSplit,
    resolveGoodsImg: resolveMdmGoodsImg
  };

  function openFromQuery() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var orderId = params.get('orderId');
      if (!orderId) return;
      var row = document.querySelector('tr[data-order-id="' + orderId.replace(/"/g, '') + '"]');
      if (!row) {
        document.querySelectorAll('tr[data-order-id]').forEach(function (tr) {
          if (row) return;
          var id = tr.getAttribute('data-order-id') || '';
          if (id === orderId || id.indexOf(orderId) === 0 || orderId.indexOf(id) === 0) row = tr;
        });
      }
      setTimeout(function () {
        openDrawer(orderId, row || null);
      }, 80);
    } catch (e) { /* ignore */ }
  }

  function moneyText(n) {
    return '¥' + (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);
  }

  function recFulfillMeta(rec) {
    var f = String((rec && (rec.fulfill || rec.splitKind || rec.fulfillType)) || '');
    if (f === 'express' || f === 'store') {
      return { proxyAttr: 'store', proxyLabel: '快递', retailAttr: 'express', retailLabel: '快递' };
    }
    if (f === 'delivery' || f === 'platform' || f === 'warehouse' || f === '配送') {
      return { proxyAttr: 'warehouse', proxyLabel: '配送', retailAttr: 'pickup', retailLabel: '自提' };
    }
    if (f === 'pickup' || f === 'spot' || f === 'wh') {
      return { proxyAttr: 'warehouse', proxyLabel: '配送', retailAttr: 'pickup', retailLabel: '自提' };
    }
    return { proxyAttr: 'warehouse', proxyLabel: '配送', retailAttr: 'pickup', retailLabel: '自提' };
  }

  function recStatusMeta(rec) {
    var s = String((rec && rec.status) || 'shipping');
    if (s === 'unpaid') return { cls: 'order-tag--pending-pay', text: '待支付' };
    if (s === 'pickup' || s === 'verify' || s === '待核销') {
      return { cls: 'order-tag--pickup', text: isProxyOrderPage() ? '待收货' : '待核销' };
    }
    if (s === 'completed' || s === 'success') return { cls: 'order-tag--success', text: '交易成功' };
    if (s === 'closed' || s === 'failed') return { cls: 'order-tag--failed', text: '交易失败' };
    if (s === 'receipt') return { cls: 'order-tag--receipt', text: '待收货' };
    return { cls: 'order-tag--pending-ship', text: '待发货' };
  }

  function registerCendDetail(rec) {
    if (!rec || !rec.orderNo) return;
    if (DETAILS[rec.orderNo]) {
      var exist = DETAILS[rec.orderNo];
      exist.freight = exist.freight || {};
      exist.freight.original = Number(rec.freight) || exist.freight.original || 0;
      exist.freight.refunded = Math.max(
        Number(exist.freight.refunded) || 0,
        Number(rec.freightRefunded) || 0
      );
      exist.freight.remaining = Math.max(
        0,
        Math.round((exist.freight.original - exist.freight.refunded) * 100) / 100
      );
      if (exist.amounts && exist.amounts.shipping && exist.freight.original > 0) {
        exist.amounts.shipping = moneyText(exist.freight.original);
      }
      return;
    }
    var meta = recFulfillMeta(rec);
    var goods = (rec.goods || []).map(function (g, i) {
      var price = Number(g.price) || 0;
      var qty = Number(g.qty) || 1;
      return {
        id: 'g' + (i + 1),
        name: g.name || '商品',
        spec: g.spec || '',
        img: resolveMdmGoodsImg(g.img),
        price: moneyText(price),
        qty: String(qty),
        subtotal: moneyText(price * qty),
        marketing: '普通售卖'
      };
    });
      var isProxy = rec.channel === 'proxy';
      var created = rec.createdAt || '';
      var upstairs = rec.upstairs || null;
      var hasElevator = !upstairs || upstairs.hasElevator !== false;
      var floor = upstairs && upstairs.floor != null && upstairs.floor !== '' ? upstairs.floor : 2;
    DETAILS[rec.orderNo] = {
      displayId: rec.orderNo,
      siblingOrderNo: (rec.siblingOrderNos || [])[0] || '',
      siblingOrderNos: rec.siblingOrderNos || [],
      splitKind: rec.splitKind || '',
      progress: {
        completedSteps: rec.status === 'unpaid' ? 1 : 2,
        outcome: null,
        status: recStatusMeta(rec).text,
        submitTime: created,
        payTime: rec.status === 'unpaid' ? '' : created
      },
      goods: goods,
      amounts: {
        goods: moneyText(rec.goodsTotal),
        discount: '¥0.00',
        shipping: moneyText(rec.freight),
        payable: moneyText(rec.payable),
        paid: moneyText(rec.payable),
        merchant: moneyText(rec.payable),
        refund: '¥0.00'
      },
      paymentCount: 1,
      aftersales: [],
      customer: { nickname: isProxy ? '张店长' : '演示用户', phone: '13800138000', userId: '318605592681791888' },
      delivery: {
        type: isProxy
          ? meta.proxyLabel === '快递' ? 'EXPRESS' : 'DELIVERY'
          : meta.retailLabel === '快递' ? 'EXPRESS' : 'SELF_PICKUP',
        deliveryMode: isProxy ? meta.proxyLabel : meta.retailLabel,
        name: isProxy ? '张店长' : '演示用户',
        phone: '13800138000',
        address: isProxy ? '浙江省杭州市萧山区建设一路88号' : '浙江省杭州市上城区望江街道望江路16号',
        store: rec.storeName || (isProxy ? '悠悠生鲜超市' : '华强北'),
        hasElevator: hasElevator,
        floor: floor,
        upstairs: { hasElevator: hasElevator, floor: floor }
      },
      tags: {
        channel: isProxy ? 'STORE_APP' : 'MINI_PROGRAM',
        orderScene: isProxy ? '代采' : '商城',
        payChannel: rec.payMethod || '微信',
        marketing: '普通售卖',
        livePeriod: '-',
        bd: '1',
        settleStatus: '-',
        commissionStatus: '-'
      },
      logs: [
        {
          time: created,
          title: '订单已拆单',
          desc: isProxy
            ? meta.proxyLabel === '配送'
              ? '配送按门店对应配送仓合并，不按供应商拆'
              : '快递仍按供应商拆出本单'
            : meta.retailLabel === '自提'
              ? '自提按门店对应配送仓合并，不按供应商拆'
              : '快递仍按供应商拆出本单'
        },
        { time: created, title: rec.status === 'unpaid' ? '待支付' : '支付成功', desc: '金额 ' + moneyText(rec.payable) }
      ],
      freight: {
        original: Number(rec.freight) || 0,
        refunded: Number(rec.freightRefunded) || 0,
        ambient: rec.ambientFee != null ? Number(rec.ambientFee) : Number(rec.freight) || 0,
        cold: rec.coldFee != null ? Number(rec.coldFee) : 0,
        insure: Number(rec.insureFee) || 0,
        deliver: Number(rec.deliverFee) || 0,
        upstairs: Number(rec.upstairsFee) || 0
      },
      clearingEmpty: true
    };
  }

  var STORE_SUBJECT = {
    '华强北': { storeId: 'ONS303445581210', orgName: '冷丰演示门店' },
    '悠悠生鲜超市': { storeId: 'ONS303445581211', orgName: '五角场体验店' },
    '德清乾元天恩冷丰店': { storeId: 'ONS303445581212', orgName: '张江快闪店' }
  };

  function storeSubjectOf(storeName) {
    return STORE_SUBJECT[storeName] || { storeId: '-', orgName: '-' };
  }

  function injectCendSplitRows() {
    var tbody = document.querySelector('.order-live-table tbody');
    if (!tbody) return;
    var want = isProxyOrderPage() ? 'proxy' : 'retail';
    var list = [];
    try {
      list = JSON.parse(localStorage.getItem('lf_mdm_cend_split_orders_v1') || '[]');
    } catch (e) {
      list = [];
    }
    if (!Array.isArray(list) || !list.length) return;
    var html = '';
    list.forEach(function (rec) {
      if (!rec || rec.channel !== want || !rec.orderNo) return;
      if (document.querySelector('tr[data-order-id="' + rec.orderNo.replace(/"/g, '') + '"]')) return;
      registerCendDetail(rec);
      var meta = recFulfillMeta(rec);
      var st = recStatusMeta(rec);
      var goods = rec.goods || [];
      var first = goods[0] || {};
      var qty = goods.reduce(function (s, g) {
        return s + (Number(g.qty) || 0);
      }, 0) || 1;
      var skuBtn =
        goods.length > 1
          ? '<button type="button" class="order-product-cell__sku js-order-goods-pop">共 ' +
            qty +
            ' 件 / ' +
            goods.length +
            ' 个 SKU</button>'
          : '';
      var productCell =
        '<div class="order-product-cell">' +
        '<img class="order-product-cell__thumb" src="' +
        escapeText(resolveMdmGoodsImg(first.img)) +
        '" alt="">' +
        (skuBtn
          ? '<div class="order-product-cell__meta"><div class="order-product-cell__name-row"><span class="order-product-cell__name">' +
            escapeText(first.name || '商品') +
            '</span></div>' +
            skuBtn +
            '</div>'
          : '<span class="order-product-cell__name">' + escapeText(first.name || '商品') + '</span>') +
        '</div>';
      var day = String(rec.createdAt || '').slice(0, 10);
      var sib = (rec.siblingOrderNos || [])[0] || '';
      var payNo = rec.payNo || '';
      var storeName = rec.storeName || (isProxyOrderPage() ? '悠悠生鲜超市' : '华强北');
      var subject = storeSubjectOf(storeName);
      var storeIdCells =
        '<td>' + escapeText(subject.storeId) + '</td><td>' + escapeText(subject.orgName) + '</td>';
      var checkTd = isProxyOrderPage()
        ? '<td class="order-live-table__check-col"><input type="checkbox" class="table-checkbox js-order-proxy-check" aria-label="选择订单"></td>'
        : '<td class="order-live-table__check-col"><input type="checkbox" class="table-checkbox js-order-retail-check" aria-label="选择订单"></td>';
      if (isProxyOrderPage()) {
        html +=
          '<tr data-order-id="' +
          escapeText(rec.orderNo) +
          '" data-fulfillment-mode="' +
          meta.proxyAttr +
          '" data-pay-channel="wechat" data-store="' +
          escapeText(storeName) +
          '" data-store-id="' +
          escapeText(subject.storeId) +
          '" data-org-id="' +
          escapeText(subject.orgName) +
          '" data-pay-no="' +
          escapeText(payNo) +
          '" data-ordered-at="' +
          escapeText(day) +
          '"' +
          (sib ? ' data-sibling-order="' + escapeText(sib) + '"' : '') +
          '>' +
          checkTd +
          '<td><a href="#" class="order-live-table__link js-order-view" data-order-id="' +
          escapeText(rec.orderNo) +
          '">' +
          escapeText(rec.orderNo) +
          '</a></td>' +
          '<td>' +
          escapeText(rec.createdAt || '') +
          '</td>' +
          '<td>张店长</td><td>张店长</td><td>13800138000</td>' +
          '<td>' +
          productCell +
          '</td>' +
          '<td>× ' +
          qty +
          '</td>' +
          '<td>' +
          moneyText(rec.payable != null ? rec.payable : rec.goodsTotal) +
          '</td>' +
          '<td>¥0.00</td><td>¥0.00</td><td>-</td><td>¥0.00</td>' +
          '<td>' +
          moneyText(rec.payable) +
          '</td>' +
          '<td>微信</td>' +
          '<td><span class="order-tag order-tag--scene">' +
          meta.proxyLabel +
          '</span></td>' +
          '<td>' +
          escapeText(storeName) +
          '</td>' +
          storeIdCells +
          '<td class="order-pay-no">' +
          escapeText(payNo || '-') +
          '</td>' +
          '<td class="order-status-cell"><span class="order-tag ' +
          st.cls +
          '">' +
          st.text +
          '</span></td>' +
          '<td class="order-live-table__sticky-col"><div class="order-live-table__actions"><a href="#" class="order-live-table__link js-order-view" data-order-id="' +
          escapeText(rec.orderNo) +
          '">查看</a></div></td></tr>';
      } else {
        html +=
          '<tr data-order-id="' +
          escapeText(rec.orderNo) +
          '" data-delivery-mode="' +
          meta.retailAttr +
          '" data-pay-channel="wechat" data-store="' +
          escapeText(storeName) +
          '" data-store-id="' +
          escapeText(subject.storeId) +
          '" data-org-id="' +
          escapeText(subject.orgName) +
          '" data-pay-no="' +
          escapeText(payNo) +
          '" data-ordered-at="' +
          escapeText(day) +
          '"' +
          (sib ? ' data-sibling-order="' + escapeText(sib) + '"' : '') +
          '>' +
          checkTd +
          '<td><a href="#" class="order-live-table__link js-order-view" data-order-id="' +
          escapeText(rec.orderNo) +
          '">' +
          escapeText(rec.orderNo) +
          '</a></td>' +
          '<td>' +
          escapeText(rec.createdAt || '') +
          '</td>' +
          '<td>演示用户</td><td>演示用户</td><td>13800138000</td>' +
          '<td>' +
          productCell +
          '</td>' +
          '<td>× ' +
          qty +
          '</td>' +
          '<td><span class="order-tag order-tag--sale">普通售卖</span></td>' +
          '<td>' +
          moneyText(rec.goodsTotal) +
          '</td>' +
          '<td>¥0.00</td><td>¥0.00</td><td>-</td><td>¥0.00</td>' +
          '<td>' +
          moneyText(rec.payable) +
          '</td>' +
          '<td><span class="order-scene">商城</span></td>' +
          '<td><span class="order-tag order-tag--scene order-delivery-mode">' +
          meta.retailLabel +
          '</span></td>' +
          '<td>微信</td>' +
          '<td>' +
          escapeText(storeName) +
          '</td>' +
          storeIdCells +
          '<td class="order-pay-no">' +
          escapeText(payNo || '-') +
          '</td>' +
          '<td class="order-status-cell"><span class="order-tag ' +
          st.cls +
          '">' +
          st.text +
          '</span></td>' +
          '<td class="order-live-table__sticky-col"><div class="order-live-table__actions"><a href="#" class="order-live-table__link js-order-view" data-order-id="' +
          escapeText(rec.orderNo) +
          '">查看</a></div></td></tr>';
      }
    });
    if (html) {
      tbody.insertAdjacentHTML('afterbegin', html);
      if (window.OrderLiveListPage && typeof window.OrderLiveListPage.ensureRowChecks === 'function') {
        window.OrderLiveListPage.ensureRowChecks();
      }
      if (window.OrderProxyList && typeof window.OrderProxyList.refreshActionLayout === 'function') {
        window.OrderProxyList.refreshActionLayout();
      }
      try {
        window.dispatchEvent(new Event('lf-table-row-no:refresh'));
      } catch (eRefresh) {
        /* ignore */
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      injectCendSplitRows();
      initViewLinks();
      initListGoodsPopover();
      syncRetailListAftersaleUI();
      openFromQuery();
    });
  } else {
    injectCendSplitRows();
    initViewLinks();
    initListGoodsPopover();
    syncRetailListAftersaleUI();
    openFromQuery();
  }
})();
