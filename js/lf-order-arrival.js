(function () {
  'use strict';

  const arrival = window.LfArrival;
  const importer = window.LfArrivalImport;
  const element = (id) => document.getElementById(id);
  const stores = window.UaStoreSwitch.CATALOG;
  const importType = element('importType');
  const importFile = element('importFile');
  const importMessage = element('importMessage');
  const orderDialog = element('orderDialog');
  const orderColumns = [
    '核销单号', '门店', '服务日期', '服务时段', '来源卡标识', '会员标识', '脱敏手机号', '卡种',
    '权益卡名称', '服务项目', '持卡匹配', '核销状态', '扣减数量', '核销时间', '核销操作人',
    '取消时间', '取消人', '取消原因', '撤销时间', '撤销人', '撤销原因'
  ];
  let selectedId = '';
  let preview = null;
  let filtered = [];
  let filters = {};

  function paintTable(id, headings, rows) {
    const table = element(id);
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

  function exportRow(order) {
    return [
      order.id, storeName(order.storeId), order.date, order.slot, order.cardId, order.memberId,
      arrival.maskPhone(order.phone), order.cardType, order.cardName, arrival.orderServices(order).join('、'),
      order.manual ? '未匹配持卡数据' : '已匹配', arrival.statuses[order.status], order.deducted ?? '',
      arrival.timestamp(order.verified?.time), order.verified?.operator ?? '',
      arrival.timestamp(order.cancelled?.time), order.cancelled?.operator ?? '', order.cancelled?.reason ?? '',
      arrival.timestamp(order.reversed?.time), order.reversed?.operator ?? '', order.reversed?.reason ?? ''
    ];
  }

  function renderRecords() {
    const data = arrival.read();
    const storesAsOptions = stores.map(({ id, name }) => [id, name]);
    const orders = data.orders;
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
      (!filters.match || order.manual === (filters.match === 'manual'))
    );
    const rows = filtered.map((order) => {
      const button = document.createElement('button');
      button.className = 'arrival-link';
      button.type = 'button';
      button.textContent = order.id;
      button.addEventListener('click', () => {
        selectedId = order.id;
        renderOrderDetails();
        orderDialog.showModal();
      });
      const fields = exportRow(order);
      return [button, ...[1, 2, 3, 6, 8, 9, 10, 11, 13, 14].map((index) => fields[index])];
    });
    element('recordCount').textContent = '共 ' + rows.length + ' 条记录';
    element('exportOrders').disabled = rows.length === 0;
    paintTable('recordTable', [0, 1, 2, 3, 6, 8, 9, 10, 11, 13, 14]
      .map((index) => index === 6 ? '手机号' : orderColumns[index]), rows);
  }

  function renderOrderDetails() {
    const order = arrival.read().orders.find((item) => item.id === selectedId);
    if (!order) return;
    const details = element('orderDetail');
    details.replaceChildren();
    const values = exportRow(order);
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

  function cardLines(values) {
    const list = document.createElement('div');
    for (const value of values.length ? values : ['—']) {
      const line = document.createElement('div');
      line.textContent = value;
      list.append(line);
    }
    return list;
  }

  function renderSource() {
    const data = arrival.read();
    const type = element('sourceType').value;
    const store = element('sourceStore').value;
    const query = element('sourceKeyword').value.trim().toLowerCase();
    const matches = (texts) => texts.some((text) => String(text ?? '').toLowerCase().includes(query));
    if (type === 'cards') {
      const rows = data.cards
        .filter((card) => !store || card.storeId === store)
        .flatMap((card) => {
          const member = data.members.find((item) => item.id === card.memberId);
          return matches([card.id, card.memberId, member?.phone, card.sourceOrder]) ? [[
            card.id, card.sourceOrder, card.memberId, arrival.maskPhone(member?.phone), storeName(card.storeId), card.type, card.name,
            card.expiry, card.status, arrival.cardServices(card).join('、'), card.opening, arrival.remaining(data, card)
          ]] : [];
        });
      paintTable('sourceTable', ['来源卡标识', '来源订单号', '来源会员 ID', '手机号', '购卡门店', '卡种', '权益卡名称', '有效期至', '卡状态', '可用服务', '登记余次', '剩余次数'], rows);
    } else if (type === 'batches') {
      paintTable('sourceTable', ['导入时间', '导入类型', '文件名', '已导入', '失败'], data.batches.map((batch) => [
        arrival.timestamp(batch.time), batch.type === 'members' ? '会员档案' : '持卡关系', batch.file, batch.passed, batch.failed
      ]));
    } else {
      const rows = data.members.flatMap((member) => {
        const cards = data.cards.filter((card) => card.memberId === member.id && (!store || card.storeId === store));
        return (!store || cards.length) && matches([member.id, member.phone, member.name, ...cards.flatMap((card) => [card.id, card.name])])
          ? [[member.id, member.name, arrival.maskPhone(member.phone), cards.length,
            cardLines(cards.map((card) => card.name)), cardLines(cards.map((card) => card.expiry))]] : [];
      });
      paintTable('sourceTable', ['来源会员 ID', '姓名', '手机号', '持卡数量', '持有权益卡名称', '有效期至'], rows);
    }
  }

  function showPreview(results) {
    const passed = results.filter((item) => item.passed).length;
    element('preview').hidden = false;
    element('previewTitle').textContent = '校验结果 · ' + passed + ' 条通过，' + (results.length - passed) + ' 条失败';
    element('applyImport').hidden = false;
    element('applyImport').disabled = !passed;
    paintTable('previewTable', ['文件行号', '来源标识', '校验结果'], results.map((item) => [item.row, item.id, item.message]));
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
      service: element('filterService').value, status: element('filterStatus').value, match: element('filterMatch').value
    };
    renderRecords();
  });

  element('queryOrders').addEventListener('reset', () => {
    filters = {};
    setTimeout(renderRecords, 0);
  });

  element('exportOrders').addEventListener('click', () => importer.exportWorkbook(
    '到店核销明细-' + arrival.clock().date, '核销明细', [orderColumns, ...filtered.map(exportRow)]
  ));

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
      renderSource();
      renderOrderDetails();
      element('reverseMessage').textContent = '已撤销核销，权益已恢复。';
    } catch (error) {
      element('reverseMessage').textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  element('querySource').addEventListener('submit', (event) => {
    event.preventDefault();
    renderSource();
  });

  element('sourceType').addEventListener('change', () => {
    const batchView = element('sourceType').value === 'batches';
    element('sourceStore').disabled = batchView;
    element('sourceKeyword').disabled = batchView;
    renderSource();
  });

  element('template').addEventListener('click', () => {
    const name = importType.value === 'members' ? '食亨会员导入模板' : '食亨持卡关系导入模板';
    importer.exportWorkbook(name, '导入数据', [importer.columns[importType.value]]);
  });

  function clearPreview() {
    preview = null;
    element('preview').hidden = true;
    importMessage.textContent = '';
  }

  importType.addEventListener('change', clearPreview);
  importFile.addEventListener('change', clearPreview);

  element('importForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearPreview();
    const file = importFile.files[0];
    const type = importType.value;
    try {
      const rows = await importer.readFile(file, type);
      if (importFile.files[0] !== file || importType.value !== type) return;
      const results = importer.checkRows(arrival.read(), type, rows);
      preview = { rows, type, file: file.name, results };
      showPreview(results);
    } catch (error) {
      importMessage.textContent = '读取失败。' + error.message;
    }
  });

  element('applyImport').addEventListener('click', async (event) => {
    if (!preview) return;
    const current = preview;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const allowed = new Set(current.results.filter((item) => item.passed).map((item) => item.row));
      const result = await arrival.change((data) => {
        const checked = importer.checkRows(data, current.type, current.rows.filter((item) => allowed.has(item.row)));
        const passed = checked.filter((item) => item.passed).length;
        const failed = current.rows.length - passed;
        data.batches.unshift({ type: current.type, file: current.file, passed, failed, time: new Date().toISOString() });
        return { checked, passed, failed };
      });
      if (preview === current) {
        preview = null;
        element('preview').hidden = result.failed === 0;
        if (!element('preview').hidden) {
          const applied = new Map(result.checked.map((item) => [item.row, item]));
          showPreview(current.results.map((item) => applied.get(item.row) || item));
          button.hidden = true;
        }
        importMessage.textContent = '已导入 ' + result.passed + ' 条，未导入 ' + result.failed + ' 条。';
      }
      element('sourceType').value = current.type;
      element('sourceType').dispatchEvent(new Event('change'));
      renderRecords();
    } catch (error) {
      importMessage.textContent = error.message;
      if (preview === current) button.disabled = false;
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== arrival.storageKey) return;
    renderRecords();
    renderSource();
  });

  setOptions('sourceStore', stores.map(({ id, name }) => [id, name]));
  renderRecords();
  renderSource();
})();
