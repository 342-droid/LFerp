(function () {
  'use strict';

  const storageKey = 'lf-arrival-prototype-v1';
  const tagId = 'store-arrival-verification';
  const sampleStore = 'LF-LFGT-26080001';
  const matchedPhone = '13800000000';
  const unmatchedPhone = '19900009999';
  const mainService = '主服务内容';
  const validityDays = { 月卡: 30, 季卡: 90, 年卡: 365 };
  const demoCards = [
    { code: 30, type: '月卡', time: '08:00', id: 'SH-DEMO-MONTH', name: '王月', phone: '13800000030' },
    { code: 60, type: '季卡', time: '08:10', id: 'SH-DEMO-QUARTER', name: '赵季', phone: '13800000060' },
    { code: 90, type: '年卡', time: '08:20', id: 'SH-DEMO-001', name: '陈晓', phone: matchedPhone }
  ];
  const timezone = 'Asia/Shanghai';
  const businessHours = { opens: 10 * 60, closes: 19 * 60, slotLength: 30 };
  const statuses = { pending: '待服务', verified: '已服务', cancelled: '已取消' };

  function clock(now = new Date()) {
    const fields = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23'
    }).formatToParts(now).map(({ type, value }) => [type, value]));
    return { date: [fields.year, fields.month, fields.day].join('-'), closed: fields.weekday === 'Sun',
      minute: Number(fields.hour) * 60 + Number(fields.minute) + Number(fields.second) / 60 + now.getMilliseconds() / 60000 };
  }

  function slots(now = new Date()) {
    const { minute, closed } = clock(now);
    if (closed) return [];
    const { opens, closes, slotLength } = businessHours;
    const nextStart = (Math.floor(minute / slotLength) + 1) * slotLength;
    const label = (value) => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
    const items = [];
    for (let start = Math.max(opens, nextStart); start + slotLength <= closes; start += slotLength) {
      items.push(label(start) + '–' + label(start + slotLength));
    }
    return items;
  }

  function timestamp(value) {
    return value ? new Intl.DateTimeFormat('sv-SE', {
      timeZone: timezone, dateStyle: 'short', timeStyle: 'short'
    }).format(new Date(value)) : '';
  }

  function appointmentTime(order) {
    return [order.date, order.slot].filter(Boolean).join(' ');
  }

  function serviceOrders(data) {
    return data.orders.filter((order) => order.cardId && !order.manual && Object.hasOwn(statuses, order.status));
  }

  function seedDemo(data) {
    if (data.hanDemoSeeded) return data;
    const now = new Date();
    const currentDay = clock(now);
    const today = currentDay.closed ? clock(new Date(now.getTime() - 86400000)).date : currentDay.date;
    const membersByCode = new Map();
    for (const rule of demoCards) {
      const { id, name, phone } = rule;
      const member = data.members.find((item) => item.phone === phone) ?? { id, name, phone };
      if (!data.members.includes(member)) data.members.push(member);
      membersByCode.set(rule.code, member);
      const paidAt = today + 'T' + rule.time + ':00+08:00';
      data.cards.push({ name: '汉言' + rule.type, type: rule.type, id: 'SH-HAN-' + rule.code,
        sourceOrder: 'SH-ORDER-HAN-' + rule.code, memberId: member.id, storeId: sampleStore,
        paidAt, status: '有效', services: [mainService] });
    }
    const operation = { time: today + 'T11:30:00+08:00', operator: '牛店长' };
    const scenes = [
      { code: '01', slot: '18:30–19:00', status: 'pending', limit: 30, services: [mainService] },
      { code: '03', slot: '10:00–10:30', status: 'verified', limit: 60, services: [mainService],
        verified: operation, deducted: 0 },
      { code: '04', slot: '10:30–11:00', status: 'verified', limit: 90, services: [mainService],
        verified: operation, deducted: 0 },
      { code: '05', slot: '11:00–11:30', status: 'cancelled', limit: 30, services: [mainService],
        cancelled: { ...operation, reason: '用户临时取消' } }
    ];
    for (const scene of scenes) {
      const rule = demoCards.find((item) => item.code === scene.limit);
      const member = membersByCode.get(scene.limit);
      const { code, limit, ...details } = scene;
      data.orders.push({ id: 'DD-DEMO-' + code, storeId: sampleStore, date: today,
        phone: member.phone, name: member.name, memberId: member.id,
        cardId: 'SH-HAN-' + limit, cardName: '汉言' + rule.type, cardType: rule.type,
        submittedAt: today + 'T07:50:00+08:00', ...details });
    }
    data.hanDemoSeeded = true;
    return data;
  }

  function read() {
    const saved = localStorage.getItem(storageKey);
    const data = saved ? JSON.parse(saved) : { members: [], cards: [], orders: [], batches: [] };
    if (!data.hanDemoSeeded) {
      seedDemo(data);
      localStorage.setItem(storageKey, JSON.stringify(data));
    }
    return data;
  }

  function change(update) {
    const apply = () => {
      const data = read();
      const result = update(data);
      localStorage.setItem(storageKey, JSON.stringify(data));
      return result;
    };
    return navigator.locks ? navigator.locks.request(storageKey, apply) : Promise.resolve().then(apply);
  }

  function storeById(id) {
    return window.UaStoreSwitch.CATALOG.find((store) => store.id === id);
  }

  function enabled(storeId) {
    return Boolean(storeById(storeId) && window.BusinessTagPrototypeStore.tagsFor('STORE', storeId)
      .some((tag) => tag.id === tagId));
  }

  function staff() {
    const identity = window.SaLivePromoSession.identity();
    return window.FybOrg?.isSupplier() || identity.role === 'bd' || window.SaLivePromoSession.isCurrentStoreDisabled()
      ? null : identity;
  }

  function purchaseFor(data, card) {
    return (data.purchases || []).find((item) => item.id === card.sourceOrder && item.storeId === card.storeId);
  }

  function paymentTime(data, card) {
    const paidAt = purchaseFor(data, card)?.paidAt || card.paidAt;
    return paidAt ? new Date(paidAt).getTime() : NaN;
  }

  function expiryFromPayment(paidAt, type) {
    const paid = paidAt ? new Date(paidAt).getTime() : NaN;
    const days = validityDays[type];
    return Number.isFinite(paid) && days ? new Date(paid + days * 86400000).toISOString() : '';
  }

  function cardExpiry(data, card) {
    const purchase = purchaseFor(data, card);
    if (purchase && purchase.state !== 'paid') return '';
    return expiryFromPayment(purchase ? purchase.paidAt : card.paidAt, card.type);
  }

  function expiryLabel(data, card) {
    return timestamp(cardExpiry(data, card));
  }

  function available(data, card) {
    if (!card.sourceOrder || card.status !== '有效' || !(Date.parse(cardExpiry(data, card)) > Date.now())) return false;
    const purchase = purchaseFor(data, card);
    return !purchase || purchase.result === 'linked';
  }

  function orderServices(order) {
    return (order.services ?? (order.service ? [order.service] : [])).filter((name) => name !== '水卡');
  }

  function lookup(data, storeId, phone) {
    const matches = data.members.filter((member) => member.phone === phone);
    const member = matches.length === 1 ? matches[0] : null;
    const ownedCards = member
      ? data.cards.filter((card) => card.memberId === member.id && card.storeId === storeId && card.sourceOrder)
      : [];
    const cards = ownedCards.filter((card) => available(data, card))
      .sort((first, second) => (paymentTime(data, second) || 0) - (paymentTime(data, first) || 0) ||
        first.id.localeCompare(second.id));
    return { member, ownedCards, cards: cards.slice(0, 1) };
  }

  function availableOrderCard(data, order) {
    const { ownedCards } = lookup(data, order.storeId, order.phone);
    return ownedCards.find((card) => card.id === order.cardId &&
      (!order.sourceOrder || card.sourceOrder === order.sourceOrder) && available(data, card));
  }

  function submit(input) {
    return change((data) => {
      const now = new Date();
      if (!enabled(input.storeId)) throw new Error('该门店暂未开通年卡服务。');
      if (input.date !== clock(now).date || !slots(now).includes(input.slot)) throw new Error('该服务时段不可用，请重新选择。');
      if (!/^1\d{10}$/.test(input.phone)) throw new Error('请输入正确的购卡手机号。');
      const match = lookup(data, input.storeId, input.phone);
      const card = match.cards.find((item) => item.id === input.card);
      if (!card) throw new Error('未查到本店可用的权益卡订单，请核对购卡手机号。');

      const order = {
        id: 'DD' + input.date.replaceAll('-', '') + '-' + String(data.orders.length + 1).padStart(4, '0'),
        storeId: input.storeId, date: input.date, slot: input.slot, phone: input.phone, name: match.member.name,
        memberId: match.member.id, status: 'pending', sourceOrder: card.sourceOrder,
        cardId: card.id, cardName: card.name, cardType: card.type, services: [mainService],
        submittedAt: now.toISOString()
      };
      data.orders.unshift(order);
      return order;
    });
  }

  function processOrder(id, identity, action, reason = '') {
    return change((data) => {
      const order = data.orders.find((item) => item.id === id && item.storeId === identity.storeId);
      if (!order?.cardId || order.manual || !enabled(identity.storeId)) throw new Error('当前门店无法处理此记录。');
      if (order.status !== 'pending') throw new Error('这条记录已处理，请刷新列表。');
      const operation = { time: new Date().toISOString(), operator: identity.staffName };
      if (action === 'cancel') {
        if (!reason.trim()) throw new Error('请输入取消原因。');
        order.status = 'cancelled';
        order.cancelled = { ...operation, reason: reason.trim() };
        return order;
      }

      if (!availableOrderCard(data, order) || !orderServices(order).length) {
        throw new Error('该服务单当前无法确认，请核对权益卡。');
      }
      order.status = 'verified';
      order.verified = operation;
      return order;
    });
  }

  function replaceOptions(select, placeholder, values) {
    select.replaceChildren(new Option(placeholder, ''), ...values.map(([value, label]) => new Option(label, value)));
  }

  function maskPhone(phone) {
    return phone ? phone.slice(0, 3) + '****' + phone.slice(-4) : '';
  }

  window.LfArrival = {
    storageKey, statuses, timezone, clock, slots, timestamp, appointmentTime, serviceOrders, read, change, storeById, enabled, staff,
    lookup, submit, processOrder, replaceOptions, maskPhone, orderServices, mainService, available, availableOrderCard, expiryFromPayment, expiryLabel,
    sampleStore, demoPhones: { matched: matchedPhone, unmatched: unmatchedPhone }
  };
})();
