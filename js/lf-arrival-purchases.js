(function () {
  'use strict';

  const arrival = window.LfArrival;
  const products = [
    { sku: 'HY-MONTH', name: '汉言月卡', type: '月卡' },
    { sku: 'HY-QUARTER', name: '汉言季卡', type: '季卡' },
    { sku: 'HY-YEAR', name: '汉言年卡', type: '年卡' }
  ];
  const statuses = { paid: '已支付', partial: '部分退款', refunded: '全额退款' };

  function demoOrders(data) {
    const today = arrival.clock().date;
    const at = (time) => today + 'T' + time + ':00+08:00';
    const storeId = arrival.sampleStore;
    const buyer = { memberId: 'SH-DEMO-001', name: '陈晓', phone: arrival.demoPhones.matched };
    const order = (id, item, amount, time, overrides = {}) => ({
      id, storeId, ...buyer, paidAt: at(time), amount, state: 'paid', items: [item], ...overrides
    });
    const item = (product, quantity = 1) => ({ sku: product.sku, name: product.name, quantity });
    const [month, quarter, year] = products;
    const existingOrder = (id, product, amount, time) => {
      const card = data.cards.find((candidate) => candidate.sourceOrder === id && candidate.storeId === storeId);
      const member = data.members.find((candidate) => candidate.id === card?.memberId);
      return order(id, item(product), amount, time, member ? {
        memberId: member.id, name: member.name, phone: member.phone, paidAt: card.paidAt || at(time)
      } : {});
    };
    return [
      existingOrder('SH-ORDER-HAN-30', month, 299, '08:00'),
      existingOrder('SH-ORDER-HAN-60', quarter, 699, '08:10'),
      existingOrder('SH-ORDER-HAN-90', year, 1999, '08:20'),
      order('SH-HAN-POS-004', item(month), 299, '09:20', {
        memberId: 'SH-POS-004', name: '周宁', phone: '13800000004'
      }),
      order('SH-HAN-POS-005', item(quarter), 699, '09:40', {
        memberId: 'SH-POS-005', name: '林一', phone: ''
      }),
      order('SH-HAN-POS-006', item(month), 299, '10:10', {
        memberId: 'SH-POS-006', name: '王悦', phone: '13800000006'
      }),
      order('SH-HAN-POS-007', item(month), 299, '10:20', {
        memberId: 'SH-POS-007', name: '徐佳', phone: '13800000007', state: 'refunded'
      }),
      order('SH-HAN-POS-008', item(quarter), 699, '10:30', {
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
          paidAt: card.paidAt || '', items: []
        });
      }
      const items = historical.get(key).items;
      const item = items.find((candidate) => candidate.name === card.name);
      if (item) item.quantity++;
      else items.push({ name: card.name, quantity: 1 });
    }
    return [...purchases, ...historical.values()];
  }

  function productFor(item, order) {
    return products.find((product) => product.sku === item.sku)
      ?? products.find((product) => product.name === item.name)
      ?? products.find((product) => product.sku === order.cardMapping);
  }

  function expiryLabel(order) {
    if (order.state !== 'paid') return '';
    const expiries = order.items.map((item) =>
      arrival.timestamp(arrival.expiryFromPayment(order.paidAt, productFor(item, order)?.type))
    );
    return [...new Set(expiries.filter(Boolean))].join('、');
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

  function linkDemoCard(data, order) {
    if (order.state !== 'paid' || order.items.length !== 1 || !/^1\d{10}$/.test(order.phone)) return;
    const [item] = order.items;
    const product = productFor(item, order);
    if (item.quantity !== 1 || !product) return;
    const buyer = buyerFor(data, order);
    if (!buyer) return;
    if (!cardsFor(data, order).length) {
      if (data.cards.some((card) => card.memberId === buyer.id && arrival.available(data, card))) return;
      data.cards.push({
        id: [order.storeId, order.id, item.sku, 1].join('-'),
        name: product.name, type: product.type, sourceOrder: order.id, storeId: order.storeId, memberId: buyer.id,
        paidAt: order.paidAt, status: '有效', services: [arrival.mainService]
      });
    }
    order.result = 'linked';
  }

  function initialize() {
    return arrival.change((data) => {
      if (!data.purchases) {
        data.purchases = demoOrders(data);
        data.purchases.forEach((order) => linkDemoCard(data, order));
        return;
      }
      const oldDemoOrder = data.purchases.find((order) =>
        order.storeId === arrival.sampleStore && order.id === 'SH-HAN-POS-006' &&
        order.items.length === 1 && order.items[0].sku === 'HY-UNMAPPED' && !order.cardMapping
      );
      if (oldDemoOrder) {
        const month = products[0];
        oldDemoOrder.items[0] = { sku: month.sku, name: month.name, quantity: 1 };
        linkDemoCard(data, oldDemoOrder);
      }
    });
  }

  window.LfArrivalPurchases = { products, statuses, cardsFor, list, initialize, expiryLabel };
})();
