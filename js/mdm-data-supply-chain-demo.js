(function () {
  'use strict';

  // 固定日期与业务记录，便于用同一组样例复核筛选和下钻。
  var asOf = '2026-12-02';
  var suppliers = ['鲜达食材', '浙冷供应', '丰谷粮油', '海湾冻品', '清禾食品'];
  var warehouses = [
    { name: '杭州仓', owner: '冷丰自营', stores: ['ST-BJ-01', 'ST-BJ-02'], products: [
      ['SKU-HZ031', '冷冻玉米粒', 180, 15], ['SKU-HZ042', '冷鲜鸡腿肉', 10, 2],
      ['SKU-HZ057', '鱼丸组合装', 90, 10], ['SKU-HZ069', '薄皮锅贴', 60, 7]
    ] },
    { name: '武汉仓', owner: '积分商城', stores: [''], products: [
      ['SKU-WH061', '积分礼盒·厨房纸', 365, 30], ['SKU-WH075', '积分礼盒·玻璃杯', null, null],
      ['SKU-WH081', '积分礼盒·山核桃', 120, 20], ['SKU-WH096', '积分礼盒·花生酥', 90, 10]
    ] },
    { name: '温州仓', owner: '康美', stores: ['ST-HZ-01', 'ST-HZ-03'], products: [
      ['SKU-WZ011', '鲜切果蔬包', 7, 2], ['SKU-WZ026', '冷冻鸡胸肉', 120, 14],
      ['SKU-WZ039', '杂粮燕麦包', 180, 20], ['SKU-WZ052', '菌菇汤料包', 30, null]
    ] }
  ];

  var dates = [
    ['09', [2, 5, 8, 11, 14, 17, 20, 23, 26, 29]],
    ['10', [2, 5, 8, 11, 14, 17, 20, 23, 25, 27, 29, 31]],
    ['11', [2, 5, 8, 11, 14, 17, 20, 23, 26]],
    ['12', [1, 2]]
  ].flatMap(function (month) {
    return month[1].map(function (day) {
      return '2026-' + month[0] + '-' + String(day).padStart(2, '0');
    });
  });

  function shift(day, offset) {
    var date = new Date(day + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function timestamp(day, time) {
    return day <= asOf ? day + ' ' + time : '';
  }

  function makePurchase(warehouse, product, supplier, day, id, variant) {
    var qty = 36 + variant * 7;
    var firstQty = variant === 2 ? Math.floor(qty / 2) : qty;
    var pickup = variant === 3 ? day + ' 11:10' : shift(day, -1) + ' 14:20';
    var batches = variant === 1 ? [] : [{
      pkg: 'IN-' + id + '-1', waybill: 'DEMO-IN-' + id + '-1', qty: firstQty,
      pickupAt: pickup, status: variant === 3 ? '超时' : '及时',
      track: '承运方已揽收，发生时间 ' + pickup
    }];
    if (variant === 2) {
      batches.push({
        pkg: 'IN-' + id + '-2', waybill: 'DEMO-IN-' + id + '-2', qty: qty - firstQty,
        pickupAt: day + ' 10:30', status: '超时', track: '承运方已揽收，发生时间 ' + day + ' 10:30'
      });
    }
    var confirmAt = shift(day, 1);
    var confirmed = confirmAt <= asOf && (variant === 4 || variant === 5);
    var shortQty = confirmed && variant === 4 ? 3 : 0;
    var wrongQty = confirmed && variant === 5 ? 2 : 0;
    return {
      id: 'PO-D' + id, supplier: supplier, warehouse: warehouse.name, skuCode: product[0], sku: product[1],
      orderAt: shift(day, -2) + ' 09:00', deadline: day + ' 09:00', qty: qty, cancelled: 0,
      batches: batches, received: variant === 1 || confirmAt > asOf ? 0 : qty - shortQty, pendingTrack: variant === 1 ? qty : 0,
      shortQty: shortQty, wrongQty: wrongQty, confirmDiffAt: confirmed ? confirmAt : ''
    };
  }

  function makeFulfillment(warehouse, product, supplier, day, id, variant, direct, storeId) {
    var live = !direct && warehouse.name !== '武汉仓' && variant !== 6;
    var deadline = direct ? day + ' 09:00' : live ? day + ' 08:00' : '';
    var readyAt = direct ? shift(day, -2) + ' 09:00' : shift(day, -1) + ' 17:00';
    var pendingTrack = variant === 1;
    var signedAt = variant === 1 || variant === 4 ? '' : timestamp(shift(day, 1), '11:40');
    var twoParcels = variant === 2 || variant === 5;
    var parcels = Array.from({ length: twoParcels ? 2 : 1 }, function (_, idx) {
      var isLate = variant === 3 || (variant === 2 && idx === 1);
      return {
        pkg: 'PKG-' + id + '-' + (idx + 1), waybill: pendingTrack ? '' : 'DEMO-' + id + '-' + (idx + 1),
        pickupAt: pendingTrack ? '' : day + (isLate ? ' 10:10' : ' 07:35'),
        timely: deadline ? !pendingTrack && !isLate : null,
        signedAt: variant === 5 && idx === 1 ? '' : signedAt,
        items: [{ sku: product[1], qty: twoParcels ? [6, 4][idx] : 10 }]
      };
    });
    var signed = parcels.every(function (parcel) { return Boolean(parcel.signedAt); });
    var partSigned = parcels.some(function (parcel) { return Boolean(parcel.signedAt); });
    var confirmAt = shift(day, 2);
    var affected = signed && variant === 6 && confirmAt <= asOf;
    return {
      id: 'FF-D' + id, type: direct ? 'direct' : 'platform', storeId: storeId,
      orderType: direct ? '供应商直配' : live ? '直播会员' : warehouse.name === '武汉仓' ? '积分商城' : '商城订单',
      warehouse: direct ? '' : warehouse.name, supplier: direct ? supplier : '',
      mode: direct || variant === 6 && warehouse.name !== '武汉仓' ? '送门店' : '快递',
      createdAt: readyAt.slice(0, 10) + ' 08:30', readyAt: readyAt, deadline: deadline, shippedAt: day,
      status: '已发货', timely: deadline ? parcels.every(function (parcel) { return parcel.timely; }) : null,
      pendingTrack: pendingTrack, signed: signed, signStatus: signed ? '已签收' : partSigned ? '部分签收' : pendingTrack ? '暂无签收记录' : '在途',
      packages: parcels, affected: affected,
      short: affected ? [{ sku: product[1], qty: 1, confirmAt: confirmAt }] : [],
      wrong: affected ? [{ sku: '错发商品·蔬菜包', qty: 1, confirmAt: confirmAt, expectSku: product[1] }] : []
    };
  }

  var purchases = [];
  var fulfillment = [];
  var operations = [];
  dates.forEach(function (day, dateIndex) {
    warehouses.forEach(function (warehouse, warehouseIndex) {
      var variant = (dateIndex + warehouseIndex * 2) % 7;
      var product = warehouse.products[(dateIndex + warehouseIndex) % warehouse.products.length];
      var supplier = suppliers[(dateIndex + warehouseIndex * 2) % suppliers.length];
      var id = day.slice(5).replace('-', '') + '-' + (warehouseIndex + 1);
      var storeId = warehouse.stores[dateIndex % warehouse.stores.length];
      purchases.push(makePurchase(warehouse, product, supplier, day, id, variant));
      fulfillment.push(makeFulfillment(warehouse, product, supplier, day, id + 'P', variant, false, storeId));
      if (warehouse.name !== '武汉仓' && dateIndex % 2 === 0) {
        fulfillment.push(makeFulfillment(warehouse, product, supplier, day, id + 'S', (variant + 3) % 7, true, storeId));
      }
      var plan = 60 + variant * 9;
      var shortQty = variant === 2 || variant === 4 ? 4 + warehouseIndex : 0;
      operations.push({
        wh: warehouse.name, owner: warehouse.owner, sku: product[1], skuCode: product[0],
        inboundAt: shift(day, -1), outboundAt: day, inbound: plan + 12 - warehouseIndex * 2,
        planOut: plan, actualOut: plan - shortQty, short: shortQty, billId: 'OUT-D' + id
      });
    });
    if (day >= '2026-10-20' && dateIndex % 3 === 0) {
      var directExample = warehouses[0];
      var item = directExample.products[dateIndex % directExample.products.length];
      var directId = day.slice(5).replace('-', '') + '-4S';
      fulfillment.push(makeFulfillment(directExample, item, suppliers[dateIndex % suppliers.length],
        day, directId, dateIndex % 7, true, 'ST-SH-01'));
    }
  });

  var batches = [];
  var safety = [];
  warehouses.forEach(function (warehouse, warehouseIndex) {
    warehouse.products.forEach(function (product, productIndex) {
      var [skuCode, sku, days, threshold] = product;
      var common = { wh: warehouse.name, owner: warehouse.owner, sku: sku, skuCode: skuCode };
      var remaining = [productIndex * 2 - 2, 4 + warehouseIndex * 3 + productIndex * 2];
      var quantities = remaining.map(function (remain, index) {
        var qty = 18 + warehouseIndex * 7 + productIndex * 4 + index * 11;
        var expire = days == null ? '' : shift(asOf, remain);
        batches.push(Object.assign({}, common, {
          lot: 'LOT-' + skuCode + '-' + (index + 1), produce: expire ? shift(expire, -days) : '',
          shelfDays: days, expire: expire, remain: expire ? remain : null, qty: qty,
          grade: !expire ? '效期待核' : remain < 0 ? '已过期' : threshold != null && remain <= threshold ? '临期' : '',
          predictLeft: expire ? Math.max(0, qty - (index ? remaining[1] - Math.max(0, remaining[0]) : Math.max(0, remain)) * 4) : null
        }));
        return qty;
      });
      var available = quantities[0] + quantities[1] - 10;
      var min = [70, 0, null, 52][(productIndex + warehouseIndex) % 4];
      safety.push(Object.assign({}, common, {
        min: min, available: available, gap: min == null ? null : Math.max(0, min - available), below: min != null && available < min
      }));
    });
  });

  var settlements = suppliers.map(function (supplier, supplierIndex) {
    return {
      supplier: supplier,
      bills: dates.filter(function (_, index) { return index % 4 === supplierIndex % 4; }).map(function (day, index) {
        var stage = (index + supplierIndex) % 6;
        var amount = 420000 + supplierIndex * 95000 + index * 138000;
        var paymentDay = shift(day, 1);
        var payAt = stage < 2 ? timestamp(paymentDay, '15:20') : '';
        var paid = !payAt ? 0 : stage === 1 ? amount / 2 : amount;
        var statusEvents = [];
        if (payAt) statusEvents.push({ at: payAt, status: stage === 1 ? '部分结款' : '已结款' });
        if (stage === 2 && paymentDay <= asOf) {
          statusEvents.push({ at: timestamp(paymentDay, '16:10'), status: '结款异常', reason: '付款通道返回失败' });
        }
        if (stage === 4 && paymentDay <= asOf) {
          statusEvents.push({ at: timestamp(paymentDay, '10:10'), status: '结款中' });
        }
        if (stage === 5 && paymentDay <= asOf) {
          statusEvents.push({ at: timestamp(paymentDay, '14:10'), status: '结款异常', reason: '收款账户异常' });
        }
        // 演示日期范围内使用工作日。预计日期允许晚于数据截止日。
        var expected = shift(paymentDay, 1);
        while ([0, 6].includes(new Date(expected + 'T00:00:00Z').getUTCDay()) || /^2026-10-0[1-7]$/.test(expected)) {
          expected = shift(expected, 1);
        }
        var orderNo = 'ORD-DEMO-' + (supplierIndex + 1) + '-' + day.slice(5);
        var orderNos = stage === 0 || stage === 2 ? [orderNo + '-1', orderNo + '-2'] : [orderNo];
        return {
          id: 'ST-D' + (supplierIndex + 1) + '-' + day.slice(5), issuedAt: day,
          orderNos: orderNos,
          amount: amount, paid: paid, payAt: payAt, statusEvents: statusEvents,
          expectBank: payAt ? expected : ''
        };
      })
    };
  });

  window.MdmSupplyChainDemo = {
    asOf: asOf, purchases: purchases, fulfillment: fulfillment,
    operations: operations, batches: batches, safety: safety, settlements: settlements
  };
})();
