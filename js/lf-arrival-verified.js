(function () {
  'use strict';

  const storageKey = 'lf-arrival-prototype-v1';
  const tagId = 'store-arrival-verification';
  const sampleStore = 'LF-LFGT-26080001';
  const matchedPhone = '13800000000';
  const unmatchedPhone = '19900009999';
  const water = '水卡';
  const mainService = '主服务内容';
  const hanCards = [
    { name: '汉言月卡', type: '月卡', waterLimit: 30, months: 1 },
    { name: '汉言季卡', type: '季卡', waterLimit: 60, months: 3 },
    { name: '汉言年卡', type: '年卡', waterLimit: 90, months: 12 }
  ];
  const timezone = 'Asia/Shanghai';
  const statuses = { pending: '待核销', verified: '已核销', cancelled: '已取消', reversed: '已撤销' };
  const sampleType = { type: '体验卡', name: '到店体验卡', services: ['基础服务', '门店体验'] };

  function clock(now = new Date()) {
    const fields = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(now).map(({ type, value }) => [type, value]));
    return { date: [fields.year, fields.month, fields.day].join('-'),
      minute: Number(fields.hour) * 60 + Number(fields.minute) + Number(fields.second) / 60 + now.getMilliseconds() / 60000 };
  }

  function slots(now = new Date()) {
    const { minute } = clock(now);
    const label = (value) => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
    const items = [];
    for (let start = Math.max(8 * 60, Math.ceil(minute / 30) * 30); start + 30 <= 22 * 60; start += 30) {
      items.push(label(start) + '–' + label(start + 30));
    }
    return items;
  }

  function timestamp(value) {
    return value ? new Intl.DateTimeFormat('sv-SE', {
      timeZone: timezone, dateStyle: 'short', timeStyle: 'short'
    }).format(new Date(value)) : '';
  }

  function seedDemo(data) {
    if (data.hanDemoSeeded) return data;
    const today = clock().date;
    const member = data.members.find((item) => item.phone === matchedPhone) ??
      { id: 'SH-DEMO-001', name: '陈晓', phone: matchedPhone };
    if (!data.members.includes(member)) data.members.push(member);
    for (const rule of hanCards) {
      const [year, month, day] = today.split('-').map(Number);
      const lastDay = new Date(Date.UTC(year, month + rule.months, 0)).getUTCDate();
      const expiry = new Date(Date.UTC(year, month - 1 + rule.months, Math.min(day, lastDay))).toISOString().slice(0, 10);
      data.cards.push({ name: rule.name, type: rule.type, id: 'SH-HAN-' + rule.waterLimit,
        sourceOrder: 'SH-ORDER-HAN-' + rule.waterLimit, memberId: member.id, storeId: sampleStore,
        expiry, status: '有效', opening: rule.waterLimit, services: [water, mainService] });
    }
    const operation = { time: today + 'T09:00:00+08:00', operator: '牛店长' };
    const scenes = [
      { code: '01', slot: '19:00–19:30', status: 'pending', limit: 30, services: [water, mainService] },
      { code: '02', slot: '19:30–20:00', status: 'pending', manual: true, services: [] },
      { code: '03', slot: '08:00–08:30', status: 'verified', limit: 60, services: [water, mainService],
        verified: operation, deducted: 1 },
      { code: '04', slot: '08:30–09:00', status: 'verified', limit: 90, services: [mainService],
        verified: operation, deducted: 0 },
      { code: '05', slot: '09:00–09:30', status: 'cancelled', limit: 30, services: [mainService],
        cancelled: { ...operation, reason: '用户临时取消' } },
      { code: '06', slot: '09:30–10:00', status: 'reversed', limit: 60, services: [water],
        verified: operation, deducted: 1, reversed: { ...operation, reason: '门店核对后撤销' } }
    ];
    for (const scene of scenes) {
      const rule = hanCards.find((item) => item.waterLimit === scene.limit);
      const { code, limit, ...details } = scene;
      data.orders.push({ id: 'DD-DEMO-' + code, storeId: sampleStore, date: today,
        phone: scene.manual ? unmatchedPhone : member.phone, name: scene.manual ? '林一' : member.name,
        memberId: scene.manual ? '' : member.id, manual: false,
        cardId: rule ? 'SH-HAN-' + limit : '', cardName: rule?.name ?? '', cardType: rule?.type ?? '',
        originalCard: rule?.name ?? '', originalServices: scene.services,
        submittedAt: today + 'T07:50:00+08:00', edits: [], ...details });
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

  function hanRule(card) {
    return hanCards.find((rule) => rule.name === card?.name);
  }

  function remaining(data, card) {
    const used = data.orders
      .filter((order) => order.cardId === card.id && order.status === 'verified')
      .reduce((total, order) => total + (order.deducted ?? 0), 0);
    const limit = hanRule(card)?.waterLimit ?? card.opening;
    return Math.max(0, Math.min(card.opening, limit) - used);
  }

  function cardServices(card) {
    return hanRule(card) ? [water, mainService] : (card?.services ?? []);
  }

  function serviceChoices(data, card) {
    if (!card) return [];
    const rule = hanRule(card);
    const balance = card.id ? remaining(data, card) : null;
    return cardServices(card).map((name) => {
      const unlimited = rule && name === mainService;
      let hint = '';
      if (unlimited) hint = '不限次数';
      else if (rule) hint = balance === null ? '上限 ' + rule.waterLimit + ' 次'
        : '剩余 ' + balance + ' 次 / 上限 ' + rule.waterLimit + ' 次';
      return { name, hint, disabled: !unlimited && balance === 0 };
    });
  }

  function available(data, card) {
    return card.status === '有效' && card.expiry >= clock().date &&
      serviceChoices(data, card).some((service) => !service.disabled);
  }

  function orderServices(order, original = false) {
    const values = original ? order.originalServices : order.services;
    const legacy = original ? order.originalService : order.service;
    return values ?? (legacy ? [legacy] : []);
  }

  function checkedServices(container) {
    return Array.from(container.querySelectorAll('input:checked'), (input) => input.value);
  }

  function renderServices(container, choices, selection) {
    container.replaceChildren();
    for (const choice of choices) {
      const label = document.createElement('label');
      label.className = 'arrival-service-option';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = choice.name;
      input.disabled = choice.disabled;
      input.checked = !choice.disabled && selection.includes(choice.name);
      const title = document.createElement('span');
      title.textContent = choice.name;
      label.append(input, title);
      if (choice.hint) {
        const hint = document.createElement('small');
        hint.textContent = choice.hint;
        label.append(hint);
      }
      container.append(label);
    }
  }

  function validateServices(data, card, names) {
    const selected = Array.from(new Set(names));
    const choices = serviceChoices(data, card);
    if (!selected.length || selected.some((name) => !choices.some((choice) => choice.name === name && !choice.disabled))) {
      throw new Error('请选择可用的服务项目。');
    }
    return choices.filter((choice) => selected.includes(choice.name)).map((choice) => choice.name);
  }

  function lookup(data, storeId, phone, forceUnmatched = false) {
    if (phone === unmatchedPhone && forceUnmatched) return { member: null, ambiguous: false, ownedCards: [], cards: [] };
    const matches = data.members.filter((member) => member.phone === phone);
    const member = matches.length === 1 ? matches[0] : null;
    const ownedCards = member ? data.cards.filter((card) => card.memberId === member.id && card.storeId === storeId) : [];
    return { member, ambiguous: matches.length > 1, ownedCards, cards: ownedCards.filter((card) => available(data, card)) };
  }

  function cardTypes(data, storeId) {
    const catalog = new Map();
    const sources = storeId === sampleStore
      ? [...hanCards, sampleType] : [];
    for (const item of [...sources, ...data.cards.filter((card) => card.storeId === storeId)]) {
      const existing = catalog.get(item.name);
      const services = Array.from(new Set([...(existing?.services ?? []), ...cardServices(item)]));
      catalog.set(item.name, { name: item.name, type: item.type, services });
    }
    return Array.from(catalog.values());
  }

  function submit(input) {
    return change((data) => {
      const now = new Date();
      if (!enabled(input.storeId)) throw new Error('该门店暂未开通到店核销。');
      if (input.date !== clock(now).date || !slots(now).includes(input.slot)) throw new Error('该服务时段已过，请重新选择。');
      const match = lookup(data, input.storeId, input.phone, input.forceUnmatched === true);
      let card;
      let services = [];
      if (match.cards.length) {
        card = match.cards.find((item) => item.id === input.card);
        services = validateServices(data, card, input.services);
      } else if (match.ownedCards.length) {
        throw new Error('当前门店的权益卡暂无可用权益。');
      } else if (input.card) {
        card = cardTypes(data, input.storeId).find((item) => item.name === input.card);
        services = validateServices(data, card, input.services);
      }

      const order = {
        id: 'DD' + input.date.replaceAll('-', '') + '-' + String(data.orders.length + 1).padStart(4, '0'),
        storeId: input.storeId, date: input.date, slot: input.slot, phone: input.phone, name: input.name,
        memberId: match.member?.id ?? '', manual: !match.cards.length, status: 'pending',
        cardId: match.cards.length ? card.id : '', cardName: card?.name ?? '',
        cardType: card?.type ?? '', services,
        originalCard: card?.name ?? '', originalServices: services, submittedAt: now.toISOString(),
        edits: []
      };
      data.orders.unshift(order);
      return order;
    });
  }

  function processOrder(id, identity, action, input) {
    return change((data) => {
      const order = data.orders.find((item) => item.id === id && item.storeId === identity.storeId);
      if (!order || !enabled(identity.storeId)) throw new Error('当前门店无法处理此记录。');
      if (order.status !== 'pending') throw new Error('这条记录已处理，请刷新列表。');
      const operation = { time: new Date().toISOString(), operator: identity.staffName };
      if (action === 'cancel') {
        order.status = 'cancelled';
        order.cancelled = { ...operation, reason: input.reason };
        return;
      }

      const match = lookup(data, order.storeId, order.phone);
      if (order.manual && match.ambiguous) {
        throw new Error('手机号对应多个来源会员，请先在 PC 核对会员档案。');
      }
      let selected = match.cards.find((card) => card.id === input.card);
      if (order.manual && !selected) {
        selected = cardTypes(data, order.storeId).find((card) => card.name === input.card);
      }
      const services = validateServices(data, selected, input.services);
      const rule = hanRule(selected);
      const deducted = rule ? Number(services.includes(water)) : 1;
      if (!selected.id) {
        const sourceId = input.sourceId.trim();
        const opening = Number(input.opening);
        if (!sourceId || input.expiry < clock().date || input.opening === '' ||
            !Number.isSafeInteger(opening) || opening < deducted || opening > (rule?.waterLimit ?? Infinity)) {
          throw new Error('请填写核验后的来源卡标识、有效期和剩余次数。');
        }
        if (data.cards.some((card) => card.id === sourceId)) throw new Error('来源卡标识已存在，请核对归属后选用已有卡。');
        const member = match.member ?? { id: 'MANUAL-' + order.id, phone: order.phone, name: order.name };
        if (!match.member) data.members.push(member);
        selected = { ...selected, id: sourceId, memberId: member.id, storeId: order.storeId,
          expiry: input.expiry, opening, status: '有效', sourceOrder: '' };
        data.cards.push(selected);
        order.memberId = member.id;
        order.manualVerification = { expiry: input.expiry, opening };
      }

      if (order.cardName !== selected.name || orderServices(order).join('、') !== services.join('、') ||
          order.cardId !== (selected.id ?? '')) {
        order.edits.push({ ...operation, card: selected.name, services });
      }
      Object.assign(order, {
        cardId: selected.id ?? '', cardName: selected.name, cardType: selected.type,
        services
      });
      order.memberId = selected.memberId;
      order.status = 'verified';
      order.verified = operation;
      order.deducted = deducted;
      return order;
    });
  }

  function reverse(id, reason) {
    return change((data) => {
      const order = data.orders.find((item) => item.id === id);
      if (order?.status !== 'verified') throw new Error('这条记录当前无法撤销。');
      order.status = 'reversed';
      order.reversed = { time: new Date().toISOString(), operator: '平台运营', reason };
    });
  }

  function replaceOptions(select, placeholder, values) {
    select.replaceChildren(new Option(placeholder, ''), ...values.map(([value, label]) => new Option(label, value)));
  }

  function maskPhone(phone) {
    return phone ? phone.slice(0, 3) + '****' + phone.slice(-4) : '';
  }

  window.LfArrival = {
    storageKey, statuses, timezone, clock, slots, timestamp, read, change, storeById, enabled, staff,
    remaining, lookup, cardTypes, submit, processOrder, reverse, replaceOptions, maskPhone,
    sampleStore, demoPhones: { matched: matchedPhone, unmatched: unmatchedPhone },
    cardServices, serviceChoices, orderServices, checkedServices, renderServices
  };
})();
