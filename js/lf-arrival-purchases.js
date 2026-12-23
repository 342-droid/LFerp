(function () {
  'use strict';

  const arrival = window.LfArrival;
  const products = [
    { sku: 'HY-MONTH', name: '汉言月卡', type: '月卡', months: 1, opening: 30 },
    { sku: 'HY-QUARTER', name: '汉言季卡', type: '季卡', months: 3, opening: 60 },
    { sku: 'HY-YEAR', name: '汉言年卡', type: '年卡', months: 12, opening: 90 }
  ];
  const statuses = { paid: '已支付', partial: '部分退款', refunded: '全额退款', imported: '待核实' };
  const syncLabels = { linked: '已建卡', review: '待核对', refunded: '已停用', imported: '历史导入' };

  function demoOrders() {
    const today = arrival.clock().date;
    const at = (time) => today + 'T' + time + ':00+08:00';
    const storeId = arrival.sampleStore;
    const buyer = { memberId: 'SH-DEMO-001', name: '陈晓', phone: arrival.demoPhones.matched };
    const order = (id, item, amount, time, overrides = {}) => ({
      id, storeId, ...buyer, paidAt: at(time), amount, state: 'paid', items: [item], ...overrides
    });
    const item = (product, quantity = 1) => ({ sku: product.sku, name: product.name, quantity });
    const [month, quarter, year] = products;
    return [
      order('SH-ORDER-HAN-30', item(month), 299, '08:00'),
      order('SH-ORDER-HAN-60', item(quarter), 699, '08:10'),
      order('SH-ORDER-HAN-90', item(year), 1999, '08:20'),
      order('SH-HAN-POS-004', item(month, 2), 598, '09:20', {
        memberId: 'SH-POS-004', name: '周宁', phone: '13800000004'
      }),
      order('SH-HAN-POS-005', item(quarter), 699, '09:40', {
        memberId: 'SH-POS-005', name: '林一', phone: ''
      }),
      order('SH-HAN-POS-006', { sku: 'HY-UNMAPPED', name: '汉言开业权益卡', quantity: 1 }, 299, '10:10', {
        memberId: 'SH-POS-006', name: '王悦', phone: '13800000006'
      }),
      order('SH-HAN-POS-007', item(month), 299, '10:20', {
        memberId: 'SH-POS-007', name: '徐佳', phone: '13800000007', state: 'refunded'
      }),
      order('SH-HAN-POS-008', item(quarter, 2), 1398, '10:30', {
        memberId: 'SH-POS-008', name: '张晨', phone: '13800000008', state: 'partial'
      })
    ];
  }

  function cardsFor(data, order) {
    return data.cards.filter((card) => card.sourceOrder === order.id && card.storeId === order.storeId);
  }

  function list(data) {
    const purchases = data.purchases || [];
    const historical = new Map();
    for (const card of data.cards) {
      if (!card.sourceOrder || purchases.some((order) => order.id === card.sourceOrder && order.storeId === card.storeId)) continue;
      const key = card.storeId + '/' + card.sourceOrder;
      if (!historical.has(key)) {
        const member = data.members.find((candidate) => candidate.id === card.memberId);
        historical.set(key, {
          id: card.sourceOrder, storeId: card.storeId, name: member?.name || '', phone: member?.phone || '',
          paidAt: '', state: 'imported', result: 'imported', items: []
        });
      }
      const items = historical.get(key).items;
      const item = items.find((candidate) => candidate.name === card.name);
      if (item) item.quantity++;
      else items.push({ name: card.name, quantity: 1 });
    }
    return [...purchases, ...historical.values()];
  }

  function expiryOf(paidAt, months) {
    const [year, month, day] = arrival.clock(new Date(paidAt)).date.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
    return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
  }

  function productFor(item, order) {
    return products.find((product) => product.sku === item.sku)
      ?? products.find((product) => product.name === item.name)
      ?? products.find((product) => product.sku === order.cardMapping);
  }

  function buyerFor(data, order) {
    const sameId = data.members.find((member) => member.id === order.memberId);
    const matches = data.members.filter((member) => member.phone === order.phone);
    if (matches.length > 1 || (sameId && sameId.phone !== order.phone) ||
        (matches.length === 1 && matches[0].id !== order.memberId)) return null;
    if (sameId) return sameId;
    const member = { id: order.memberId, name: order.name, phone: order.phone };
    data.members.push(member);
    return member;
  }

  function applyOrder(data, order) {
    order.result = 'review';
    order.note = '';
    const cards = cardsFor(data, order);
    if (order.state === 'refunded') {
      for (const card of cards) card.status = '失效';
      order.result = 'refunded';
      return;
    }
    if (!/^1\d{10}$/.test(order.phone)) {
      order.note = '缺少购卡手机号';
      return;
    }
    if (order.items.some((item) => !productFor(item, order))) {
      order.note = '商品未匹配卡种';
      return;
    }
    const buyer = buyerFor(data, order);
    if (!buyer) {
      order.note = '手机号与会员归属存在冲突';
      return;
    }
    if (order.state === 'partial' && !order.refundedCardId) {
      for (const card of cards) {
        if (card.status === '有效') card.status = '待核对';
      }
      order.note = '部分退款待定位卡实例';
      return;
    }

    for (const item of order.items) {
      const product = productFor(item, order);
      const existing = cards.filter((card) => card.name === product.name && card.memberId === buyer.id);
      for (let i = existing.length; i < item.quantity; i++) {
        const id = [order.storeId, order.id, item.sku, i + 1].join('-');
        if (data.cards.some((card) => card.id === id)) continue;
        data.cards.push({
          id, name: product.name, type: product.type, sourceOrder: order.id, storeId: order.storeId, memberId: buyer.id,
          expiry: expiryOf(order.paidAt, product.months), status: '有效', opening: product.opening,
          services: ['水卡', '主服务内容']
        });
      }
    }
    if (order.refundedCardId) {
      for (const card of cardsFor(data, order)) {
        if (card.id === order.refundedCardId) card.status = '失效';
        else if (card.status === '待核对') card.status = '有效';
      }
    }
    order.result = 'linked';
  }

  function sync(storeId, orderId = '', initialize = false) {
    return arrival.change((data) => {
      if (initialize && data.purchases) return;
      const source = demoOrders().filter((order) => order.storeId === storeId && (!orderId || order.id === orderId));
      if (!source.length) throw new Error('当前门店未找到该演示订单。');
      data.purchases ??= [];
      data.purchaseBatches ??= [];
      for (const item of source) {
        const saved = data.purchases.find((order) => order.id === item.id && order.storeId === item.storeId);
        const order = saved || item;
        if (!saved) data.purchases.push(order);
        if (order.id === 'SH-HAN-POS-008' && !order.refundedCardId && !cardsFor(data, order).length) {
          // The sample shows a refund arriving after the original purchase was synchronized.
          order.state = 'paid';
          applyOrder(data, order);
          order.state = 'partial';
        }
        applyOrder(data, order);
        order.syncedAt = new Date().toISOString();
      }
      const reviewCount = data.purchases.filter((order) =>
        order.storeId === storeId && source.some((item) => item.id === order.id) && order.result === 'review').length;
      const batch = { time: new Date().toISOString(), storeId, orderId, count: source.length, reviewCount };
      data.purchaseBatches.unshift(batch);
      return batch;
    });
  }

  function resolve(storeId, orderId, value) {
    return arrival.change((data) => {
      const order = data.purchases.find((candidate) => candidate.storeId === storeId && candidate.id === orderId);
      if (!order || order.result !== 'review') throw new Error('订单状态已更新，请重新查看。');
      if (order.note === '缺少购卡手机号') {
        if (!/^1\d{10}$/.test(value)) throw new Error('请输入已核实的 11 位购卡手机号。');
        order.phone = value;
      } else if (order.note === '商品未匹配卡种') {
        if (!products.some((product) => product.sku === value)) throw new Error('请选择对应卡种。');
        order.cardMapping = value;
      } else if (order.note === '部分退款待定位卡实例') {
        if (!cardsFor(data, order).some((card) => card.id === value)) throw new Error('请选择已确认退款的卡。');
        order.refundedCardId = value;
      }
      applyOrder(data, order);
      return order.note;
    });
  }

  window.LfArrivalPurchases = { products, statuses, syncLabels, cardsFor, list, sync, resolve };
})();
