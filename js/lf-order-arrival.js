(function () {
  'use strict';

  const arrival = window.LfArrival;
  const purchases = window.LfArrivalPurchases;
  const element = (id) => document.getElementById(id);
  const stores = window.UaStoreSwitch.CATALOG;
  const purchaseDialog = element('purchaseDialog');
  const orderDialog = element('orderDialog');
  const orderColumns = [
    '核销单号', '门店', '服务日期', '服务时段', '来源卡标识', '会员标识', '脱敏手机号', '卡种',
    '权益卡名称', '服务项目', '持卡匹配', '核销状态', '扣减数量', '核销时间', '核销操作人',
    '取消时间', '取消人', '取消原因', '撤销时间', '撤销人', '撤销原因', '购卡订单号'
  ];
  let selectedId = '';
  let selectedPurchase = null;
  let purchaseFilters = {};
  let filtered = [];
  let filters = {};

  function paintTable(table, headings, rows) {
    if (typeof table === 'string') table = element(table);
    table.replaceChildren();
    const head = table.createTHead().insertRow();
    for (const heading of headings) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = heading;
      head.appendChild(cell);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const line = body.insertRow();
      for (const value of row) {
        const cell = line.insertCell();
        if (value instanceof HTMLElement) cell.append(value);
        else cell.textContent = value === '' || value == null ? '—' : value;
      }
    }
    if (!rows.length) {
      const empty = body.insertRow().insertCell();
      empty.colSpan = headings.length;
      empty.className = 'arrival-empty';
      empty.textContent = '暂无数据';
    }
  }

  function setOptions(id, values) {
    const select = element(id);
    const previous = select.value;
    arrival.replaceOptions(select, '全部', values);
    if (values.some(([value]) => value === previous)) select.value = previous;
  }

  function storeName(id) {
    return arrival.storeById(id)?.name || id;
  }

  function exportWorkbook(name, rows) {
    const xlsx = window.XLSX;
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(rows), '核销明细');
    xlsx.writeFile(book, name + '.xlsx');
  }

  function linkButton(text, action) {
    const button = document.createElement('button');
    button.className = 'arrival-link';
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', action);
    return button;
  }

  function exportRow(order, cardsById) {
    return [
      order.id, storeName(order.storeId), order.date, order.slot, order.cardId, order.memberId,
      arrival.maskPhone(order.phone), order.cardType, order.cardName, arrival.orderServices(order).join('、'),
      order.manual ? '未匹配持卡数据' : '已匹配', arrival.statuses[order.status], order.deducted ?? '',
      arrival.timestamp(order.verified?.time), order.verified?.operator ?? '',
      arrival.timestamp(order.cancelled?.time), order.cancelled?.operator ?? '', order.cancelled?.reason ?? '',
      arrival.timestamp(order.reversed?.time), order.reversed?.operator ?? '', order.reversed?.reason ?? '', cardsById.get(order.cardId)?.sourceOrder || ''
    ];
  }

  function renderRecords() {
    const data = arrival.read();
    const storesAsOptions = stores.map(({ id, name }) => [id, name]);
    const orders = data.orders;
    const cardsById = new Map(data.cards.map((card) => [card.id, card]));
    const unique = (values) => Array.from(new Set(values.filter(Boolean))).map((value) => [value, value]);
    setOptions('filterStore', storesAsOptions);
    setOptions('filterType', unique([...data.cards.map((card) => card.type), ...orders.map((order) => order.cardType)]));
    setOptions('filterService', unique([...data.cards.flatMap(arrival.cardServices), ...orders.flatMap((order) => arrival.orderServices(order))]));
    setOptions('filterStatus', Object.entries(arrival.statuses));
    filtered = orders.filter((order) =>
      (!filters.store || order.storeId === filters.store) &&
      (!filters.start || order.date >= filters.start) &&
      (!filters.end || order.date <= filters.end) &&
      (!filters.type || order.cardType === filters.type) &&
      (!filters.service || arrival.orderServices(order).includes(filters.service)) &&
      (!filters.status || order.status === filters.status) &&
      (!filters.match || order.manual === (filters.match === 'manual')) &&
      (!filters.purchaseId || cardsById.get(order.cardId)?.sourceOrder?.toLowerCase().includes(filters.purchaseId))
    );
    const rows = filtered.map((order) => {
      const fields = exportRow(order, cardsById);
      return [linkButton(order.id, () => openRecord(order.id)), ...[21, 1, 2, 3, 6, 8, 9, 11, 13].map((index) => fields[index])];
    });
    element('recordCount').textContent = '共 ' + rows.length + ' 条记录';
    element('exportOrders').disabled = rows.length === 0;
    paintTable('recordTable', [0, 21, 1, 2, 3, 6, 8, 9, 11, 13]
      .map((index) => index === 6 ? '手机号' : orderColumns[index]), rows);
  }

  function openRecord(id) {
    selectedId = id;
    renderOrderDetails();
    orderDialog.showModal();
  }

  function renderOrderDetails() {
    const data = arrival.read();
    const order = data.orders.find((item) => item.id === selectedId);
    if (!order) return;
    const details = element('orderDetail');
    details.replaceChildren();
    const values = exportRow(order, new Map(data.cards.map((card) => [card.id, card])));
    const fields = orderColumns.map((column, index) => [index === 6 ? '手机号' : column, values[index]]);
    fields.splice(6, 0, ['姓名', order.name]);
    if (order.manualVerification) {
      fields.push(['现场核验有效期至', order.manualVerification.expiry],
        ['核销前登记余次', order.manualVerification.opening]);
    }
    fields.push(
      ['提交时间', arrival.timestamp(order.submittedAt)],
      ['用户原选', [order.originalCard, ...arrival.orderServices(order, true)].filter(Boolean).join(' · ') || '请店员协助'],
      ['服务修改记录', order.edits.map((edit) => [arrival.timestamp(edit.time), edit.operator, edit.card, arrival.orderServices(edit).join('、')].join(' · ')).join(' / ')]
    );
    for (const [heading, value] of fields) {
      const label = document.createElement('dt');
      label.textContent = heading;
      const content = document.createElement('dd');
      content.textContent = value === '' ? '—' : value;
      details.append(label, content);
    }
    element('reverseForm').hidden = order.status !== 'verified';
    element('reverseForm').reset();
    element('reverseMessage').textContent = '';
  }

  function showPurchase(order) {
    selectedPurchase = { storeId: order.storeId, id: order.id };
    element('purchaseMessage').textContent = '';
    renderPurchaseDetails();
    purchaseDialog.showModal();
  }

  function syncStatus(order) {
    const badge = document.createElement('span');
    badge.className = 'status-' + order.result;
    badge.textContent = purchases.syncLabels[order.result];
    return badge;
  }

  function renderPurchases() {
    const data = arrival.read();
    const list = purchases.list(data);
    const filtered = list.filter((order) => {
      const date = order.paidAt ? arrival.clock(new Date(order.paidAt)).date : '';
      const cardTypes = purchases.cardsFor(data, order).map((card) => card.type);
      const itemTypes = order.items.map((item) => purchases.products.find((product) => product.sku === item.sku)?.type);
      return (!purchaseFilters.store || order.storeId === purchaseFilters.store) &&
        (!purchaseFilters.start || date >= purchaseFilters.start) &&
        (!purchaseFilters.end || (date && date <= purchaseFilters.end)) &&
        (!purchaseFilters.keyword || [order.id, order.phone].some((value) => value.toLowerCase().includes(purchaseFilters.keyword))) &&
        (!purchaseFilters.type || [...cardTypes, ...itemTypes].includes(purchaseFilters.type)) &&
        (!purchaseFilters.state || order.state === purchaseFilters.state) &&
        (!purchaseFilters.result || order.result === purchaseFilters.result);
    }).sort((first, second) => second.paidAt.localeCompare(first.paidAt));
    element('purchaseCount').textContent = '共 ' + filtered.length + ' 笔';
    paintTable('purchaseTable', ['食亨订单号', '购卡门店', '手机号', '购卡商品', '数量', '实付金额', '支付时间', '交易状态', '同步状态'],
      filtered.map((order) => [
        linkButton(order.id, () => showPurchase(order)), storeName(order.storeId), arrival.maskPhone(order.phone),
        order.items.map((item) => item.name).join('、'), order.items.reduce((total, item) => total + item.quantity, 0),
        order.amount == null ? '' : '¥' + order.amount.toFixed(2), arrival.timestamp(order.paidAt), purchases.statuses[order.state], syncStatus(order)
      ]));
    paintTable('issueTable', ['食亨订单号', '门店', '待核对原因', '最近同步'],
      list.filter((order) => order.result === 'review').map((order) => [
        linkButton(order.id, () => showPurchase(order)), storeName(order.storeId), order.note, arrival.timestamp(order.syncedAt)
      ]));
    paintTable('batchTable', ['时间', '同步门店', '订单号', '同步笔数', '待核对'],
      (data.purchaseBatches || []).map((batch) => [
        arrival.timestamp(batch.time), storeName(batch.storeId), batch.orderId || '全部演示订单', batch.count, batch.reviewCount
      ]));
  }

  function appendText(parent, type, text, className) {
    const child = document.createElement(type);
    child.textContent = text;
    if (className) child.className = className;
    parent.append(child);
    return child;
  }

  function renderResolution(order, cards) {
    const field = element('resolveField');
    field.replaceChildren();
    const form = element('resolvePurchase');
    form.hidden = true;
    let control;
    if (order.note === '缺少购卡手机号') {
      field.append('已核实的购卡手机号');
      control = document.createElement('input');
      control.type = 'tel';
      control.pattern = '1[0-9]{10}';
      control.maxLength = 11;
    } else if (order.note === '商品未匹配卡种' || order.note === '部分退款待定位卡实例') {
      const refund = order.note === '部分退款待定位卡实例';
      field.append(refund ? '已核实的退款卡实例' : '对应卡种');
      control = document.createElement('select');
      const options = refund ? cards.map((card) => [card.id, card.name + ' · ' + card.id])
        : purchases.products.map((product) => [product.sku, product.name]);
      arrival.replaceOptions(control, '请选择', options);
    } else {
      return;
    }
    control.name = 'resolution';
    control.required = true;
    field.append(control);
    form.hidden = false;
  }

  function renderPurchaseDetails() {
    const data = arrival.read();
    const order = purchases.list(data).find((item) => item.id === selectedPurchase.id && item.storeId === selectedPurchase.storeId);
    if (!order) return;
    const details = element('purchaseDetail');
    details.replaceChildren();
    for (const [label, value] of [
      ['食亨订单号', order.id], ['购卡门店', storeName(order.storeId)], ['购卡人', order.name],
      ['手机号', arrival.maskPhone(order.phone)], ['支付时间', arrival.timestamp(order.paidAt)],
      ['购卡商品', order.items.map((item) => item.name + ' × ' + item.quantity).join('、')],
      ['实付金额', order.amount == null ? '' : '¥' + order.amount.toFixed(2)], ['交易状态', purchases.statuses[order.state]],
      ['同步状态', purchases.syncLabels[order.result]], ['待核对原因', order.note]
    ]) {
      if (!value && label === '待核对原因') continue;
      appendText(details, 'dt', label);
      appendText(details, 'dd', value || '—');
    }
    const area = element('purchaseCards');
    const openIds = new Set(Array.from(area.querySelectorAll('details[open]'), (item) => item.dataset.cardId));
    area.replaceChildren();
    const cards = purchases.cardsFor(data, order);
    renderResolution(order, cards);
    if (!cards.length) {
      appendText(area, 'p', '暂无持卡记录', 'arrival-subtle');
      return;
    }
    for (const card of cards) {
      const section = appendText(area, 'details', '', 'purchase-card');
      section.dataset.cardId = card.id;
      section.open = cards.length === 1 || openIds.has(card.id);
      const state = card.status === '有效' && card.expiry < arrival.clock().date ? '已过期' : card.status;
      appendText(section, 'summary', card.name + ' · ' + state);
      appendText(section, 'p', '卡实例 ' + card.id + ' · 有效期至 ' + card.expiry + ' · 水卡余次 ' + arrival.remaining(data, card), 'arrival-subtle');
      const table = document.createElement('table');
      table.className = 'arrival-table';
      table.setAttribute('aria-label', card.name + '到店核销记录');
      const tableWrap = appendText(section, 'div', '', 'arrival-table-wrap');
      tableWrap.append(table);
      const rows = data.orders.filter((record) => record.cardId === card.id).map((record) => [
        linkButton(record.id, () => openRecord(record.id)), record.date + ' ' + record.slot,
        arrival.orderServices(record).join('、'), arrival.statuses[record.status], record.deducted,
        arrival.timestamp(record.verified?.time), record.verified?.operator
      ]);
      paintTable(table, ['核销单号', '服务时段', '服务项目', '状态', '扣减次数', '确认时间', '操作人'], rows);
    }
  }

  element('adminTabs').addEventListener('click', (event) => {
    const selected = event.target.closest('[data-panel]');
    if (!selected) return;
    for (const button of event.currentTarget.querySelectorAll('button')) {
      const active = selected === button;
      button.setAttribute('aria-current', String(active));
      element(button.dataset.panel).hidden = !active;
    }
  });

  element('queryOrders').addEventListener('submit', (event) => {
    event.preventDefault();
    const start = element('filterStart').value;
    const end = element('filterEnd').value;
    if (start && end && start > end) {
      element('recordCount').textContent = '服务日期止应晚于或等于服务日期起。';
      return;
    }
    filters = {
      store: element('filterStore').value, start, end, type: element('filterType').value,
      service: element('filterService').value, status: element('filterStatus').value, match: element('filterMatch').value,
      purchaseId: element('filterPurchaseId').value.trim().toLowerCase()
    };
    renderRecords();
  });

  element('queryOrders').addEventListener('reset', () => {
    filters = {};
    setTimeout(renderRecords, 0);
  });

  element('exportOrders').addEventListener('click', () => {
    const data = arrival.read();
    const cardsById = new Map(data.cards.map((card) => [card.id, card]));
    exportWorkbook('到店核销明细-' + arrival.clock().date, [orderColumns, ...filtered.map((order) => exportRow(order, cardsById))]);
  });

  element('reverseForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const reason = element('reverseReason').value.trim();
    if (!reason) {
      element('reverseMessage').textContent = '请输入撤销原因。';
      return;
    }
    const button = event.submitter;
    button.disabled = true;
    try {
      await arrival.reverse(selectedId, reason);
      renderRecords();
      if (purchaseDialog.open) renderPurchaseDetails();
      renderOrderDetails();
      element('reverseMessage').textContent = '已撤销核销，权益已恢复。';
    } catch (error) {
      element('reverseMessage').textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  element('queryPurchases').addEventListener('submit', (event) => {
    event.preventDefault();
    const start = element('purchaseStart').value;
    const end = element('purchaseEnd').value;
    if (start && end && start > end) {
      element('purchaseCount').textContent = '购卡日期止应晚于或等于购卡日期起。';
      return;
    }
    purchaseFilters = {
      store: element('purchaseStore').value, start, end, keyword: element('purchaseKeyword').value.trim().toLowerCase(),
      type: element('purchaseType').value, state: element('purchaseState').value, result: element('purchaseResult').value
    };
    renderPurchases();
  });

  element('queryPurchases').addEventListener('reset', () => {
    purchaseFilters = {};
    renderPurchases();
  });

  element('syncForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    const message = element('syncMessage');
    try {
      const batch = await purchases.sync(element('syncStore').value, element('syncOrder').value.trim());
      renderPurchases();
      renderRecords();
      message.textContent = '已同步 ' + batch.count + ' 笔，其中 ' + batch.reviewCount + ' 笔待核对。';
    } catch (error) {
      message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  element('resolvePurchase').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    const value = new FormData(event.currentTarget).get('resolution');
    const { storeId, id } = selectedPurchase;
    try {
      const issue = await purchases.resolve(storeId, id, value);
      renderPurchases();
      renderRecords();
      renderPurchaseDetails();
      element('purchaseMessage').textContent = issue || '订单已核对，持卡状态已更新。';
    } catch (error) {
      element('purchaseMessage').textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== arrival.storageKey) return;
    renderRecords();
    renderPurchases();
    if (purchaseDialog.open) renderPurchaseDetails();
    if (orderDialog.open) renderOrderDetails();
  });

  const storeOptions = stores.map(({ id, name }) => [id, name]);
  setOptions('purchaseStore', storeOptions);
  setOptions('purchaseType', purchases.products.map(({ type }) => [type, type]));
  setOptions('purchaseState', Object.entries(purchases.statuses));
  setOptions('purchaseResult', Object.entries(purchases.syncLabels));
  arrival.replaceOptions(element('syncStore'), '请选择门店', storeOptions);
  element('syncStore').value = arrival.sampleStore;
  renderRecords();
  renderPurchases();
  purchases.sync(arrival.sampleStore, '', true).then(() => {
    renderPurchases();
    renderRecords();
  }).catch((error) => {
    element('purchaseCount').textContent = error.message;
  });
})();
