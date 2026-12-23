(function () {
  'use strict';

  const arrival = window.LfArrival;
  const purchases = window.LfArrivalPurchases;
  const element = (id) => document.getElementById(id);
  const stores = window.UaStoreSwitch.CATALOG;
  const orderDialog = element('orderDialog');
  const orderColumns = [
    '服务单号', '门店', '用户预约时间', '来源卡标识', '会员标识', '手机号', '卡种',
    '权益卡名称', '服务项目', '服务状态', '服务次数', '服务时间', '服务操作人',
    '取消时间', '取消人', '取消原因', '购卡订单号'
  ];
  const recordColumns = ['服务单号', '购卡订单号', '门店', '用户预约时间', '手机号', '权益卡名称', '服务项目', '服务状态', '服务时间'];
  let selectedId = '';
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
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(rows), '服务明细');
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

  function recordFields(order, cardsById) {
    const services = arrival.orderServices(order);
    return {
      服务单号: order.id,
      门店: storeName(order.storeId),
      用户预约时间: arrival.appointmentTime(order),
      来源卡标识: order.cardId,
      会员标识: order.memberId,
      手机号: order.phone,
      卡种: order.cardType,
      权益卡名称: order.cardName,
      服务项目: services.join('、'),
      服务状态: arrival.statuses[order.status],
      服务次数: order.verified && services.length ? 1 : '',
      服务时间: arrival.timestamp(order.verified?.time),
      服务操作人: order.verified?.operator,
      取消时间: arrival.timestamp(order.cancelled?.time),
      取消人: order.cancelled?.operator,
      取消原因: order.cancelled?.reason,
      购卡订单号: order.sourceOrder || cardsById.get(order.cardId)?.sourceOrder
    };
  }

  function renderRecords() {
    const data = arrival.read();
    const storesAsOptions = stores.map(({ id, name }) => [id, name]);
    const orders = arrival.serviceOrders(data);
    const cardsById = new Map(data.cards.map((card) => [card.id, card]));
    const unique = (values) => Array.from(new Set(values.filter(Boolean))).map((value) => [value, value]);
    setOptions('filterStore', storesAsOptions);
    setOptions('filterType', unique([...data.cards.map((card) => card.type), ...orders.map((order) => order.cardType)]));
    setOptions('filterService', unique([arrival.mainService, ...orders.flatMap((order) => arrival.orderServices(order))]));
    setOptions('filterStatus', Object.entries(arrival.statuses));
    filtered = orders.filter((order) =>
      (!filters.store || order.storeId === filters.store) &&
      (!filters.start || order.date >= filters.start) &&
      (!filters.end || order.date <= filters.end) &&
      (!filters.type || order.cardType === filters.type) &&
      (!filters.service || arrival.orderServices(order).includes(filters.service)) &&
      (!filters.status || order.status === filters.status) &&
      (!filters.purchaseId || (order.sourceOrder || cardsById.get(order.cardId)?.sourceOrder || '').toLowerCase().includes(filters.purchaseId))
    );
    const rows = filtered.map((order) => {
      const fields = recordFields(order, cardsById);
      return [linkButton(order.id, () => openRecord(order.id)), ...recordColumns.slice(1).map((column) => fields[column])];
    });
    element('recordCount').textContent = '共 ' + rows.length + ' 条记录';
    element('exportOrders').disabled = rows.length === 0;
    paintTable('recordTable', recordColumns, rows);
  }

  function openRecord(id) {
    selectedId = id;
    renderOrderDetails();
    orderDialog.showModal();
  }

  function renderOrderDetails() {
    const data = arrival.read();
    const order = arrival.serviceOrders(data).find((item) => item.id === selectedId);
    if (!order) return;
    const details = element('orderDetail');
    details.replaceChildren();
    const values = recordFields(order, new Map(data.cards.map((card) => [card.id, card])));
    const fields = orderColumns.map((column) => [column, values[column]]);
    fields.splice(fields.findIndex(([heading]) => heading === '手机号'), 0, ['姓名', order.name]);
    fields.push(['提交时间', arrival.timestamp(order.submittedAt)]);
    for (const [heading, value] of fields) {
      const label = document.createElement('dt');
      label.textContent = heading;
      const content = document.createElement('dd');
      content.textContent = value === '' || value == null ? '—' : value;
      details.append(label, content);
    }
  }

  function copyableOrderNumber(number) {
    const entry = document.createElement('span');
    entry.className = 'arrival-copyable';
    const label = document.createElement('span');
    label.textContent = number;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'arrival-copy-button';
    copy.textContent = '复制';
    copy.setAttribute('aria-label', '复制订单号 ' + number);
    copy.addEventListener('click', async () => {
      const status = element('copyMessage');
      try {
        await navigator.clipboard.writeText(number);
        status.textContent = '已复制订单号 ' + number;
      } catch {
        status.textContent = '无法自动复制，请选择订单号后复制。';
      }
    });
    entry.append(label, copy);
    return entry;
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
        (!purchaseFilters.state || order.state === purchaseFilters.state);
    }).sort((first, second) => new Date(second.paidAt || 0) - new Date(first.paidAt || 0));
    element('purchaseCount').textContent = '共 ' + filtered.length + ' 笔';
    paintTable('purchaseTable', ['食亨订单号', '购卡门店', '手机号', '购卡商品', '数量', '实付金额', '支付时间', '到期时间', '交易状态'],
      filtered.map((order) => [
        copyableOrderNumber(order.id), storeName(order.storeId), order.phone,
        order.items.map((item) => item.name).join('、'), order.items.reduce((total, item) => total + item.quantity, 0),
        order.amount == null ? '' : '¥' + order.amount.toFixed(2), arrival.timestamp(order.paidAt),
        purchases.expiryLabel(order), purchases.statuses[order.state]
      ]));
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
      service: element('filterService').value, status: element('filterStatus').value,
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
    const headings = orderColumns.map((column) => column === '手机号' ? '脱敏手机号' : column);
    const rows = filtered.map((order) => {
      const fields = recordFields(order, cardsById);
      return orderColumns.map((column) => column === '手机号' ? arrival.maskPhone(order.phone) : fields[column] ?? '');
    });
    exportWorkbook('到店服务明细-' + arrival.clock().date, [headings, ...rows]);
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
      type: element('purchaseType').value, state: element('purchaseState').value
    };
    renderPurchases();
  });

  element('queryPurchases').addEventListener('reset', () => {
    purchaseFilters = {};
    renderPurchases();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== arrival.storageKey) return;
    renderRecords();
    renderPurchases();
    if (orderDialog.open) renderOrderDetails();
  });

  const storeOptions = stores.map(({ id, name }) => [id, name]);
  setOptions('purchaseStore', storeOptions);
  setOptions('purchaseType', purchases.products.map(({ type }) => [type, type]));
  setOptions('purchaseState', Object.entries(purchases.statuses));
  renderRecords();
  renderPurchases();
  purchases.initialize().then(() => {
    renderPurchases();
    renderRecords();
  }).catch((error) => {
    element('purchaseCount').textContent = error.message;
  });
})();
