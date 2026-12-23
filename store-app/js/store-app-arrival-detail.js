(function () {
  'use strict';

  const arrival = window.LfArrival;
  const element = (id) => document.getElementById(id);
  const staff = arrival.staff();
  const params = new URLSearchParams(location.search);
  const tab = params.get('tab');
  if (tab === 'pending' || tab === 'verified') {
    element('detailBack').href = 'arrival-verification.html?tab=' + tab;
  }
  if (!staff || !arrival.enabled(staff.storeId)) {
    element('unavailable').hidden = false;
    return;
  }

  const store = arrival.storeById(staff.storeId);
  const selectedId = params.get('orderId');
  const cancelDialog = element('cancelDialog');
  const handleOrder = element('handleOrder');
  const cardSelect = element('verifiedCard');
  const serviceChoices = element('verifiedServiceChoices');
  const detailMessage = element('detailMessage');
  let cards = [];

  function addText(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
  }

  function showResult(message) {
    detailMessage.textContent = message;
    detailMessage.focus();
  }

  function updateServices(selection) {
    const card = cards.find((item) => item.value === cardSelect.value);
    const choices = arrival.serviceChoices(arrival.read(), card);
    arrival.renderServices(serviceChoices, choices, selection);
    element('verifiedServices').hidden = !card;
    element('manualFields').hidden = !card || Boolean(card.id);
    const water = choices.find((choice) => choice.name === '水卡' && choice.hint);
    element('verifiedOpeningLabel').textContent = water ? '核销前水卡剩余次数（' + water.hint + '）' : '核销前剩余次数';
  }

  function renderDetails() {
    const data = arrival.read();
    const order = data.orders.find((item) => item.id === selectedId && item.storeId === store.id);
    if (!order) {
      element('missingOrder').hidden = false;
      element('detailContent').hidden = true;
      return;
    }
    element('detailContent').hidden = false;
    element('manualFlag').hidden = !order.manual;
    const fields = [
      ['核销单号', order.id], ['状态', arrival.statuses[order.status]],
      ['门店', store.name], ['服务日期', order.date], ['服务时段', order.slot],
      ['姓名', order.name], ['手机号', arrival.maskPhone(order.phone)], ['会员标识', order.memberId],
      ['用户原选', [order.originalCard, ...arrival.orderServices(order, true)].filter(Boolean).join(' · ') || '请店员协助'],
      ['当前服务', [order.cardName, ...arrival.orderServices(order)].filter(Boolean).join(' · ')],
      ['来源卡标识', order.cardId], ['提交时间', arrival.timestamp(order.submittedAt)]
    ];
    if (order.verified) fields.push(['核销时间', arrival.timestamp(order.verified.time)], ['核销操作人', order.verified.operator], ['扣减数量', order.deducted]);
    if (order.manualVerification) fields.push(['核验有效期至', order.manualVerification.expiry], ['核销前登记余次', order.manualVerification.opening]);
    if (order.cancelled) fields.push(['取消原因', order.cancelled.reason], ['取消操作', order.cancelled.operator + ' · ' + arrival.timestamp(order.cancelled.time)]);
    if (order.reversed) fields.push(['撤销原因', order.reversed.reason], ['撤销操作', order.reversed.operator + ' · ' + arrival.timestamp(order.reversed.time)]);
    if (order.edits.length) fields.push(['服务修改记录', order.edits.map((edit) =>
      [arrival.timestamp(edit.time), edit.operator, edit.card, arrival.orderServices(edit).join('、')].join(' · ')).join(' / ')]);
    const details = element('orderDetails');
    details.replaceChildren();
    for (const [label, value] of fields) {
      addText(details, 'dt', label);
      addText(details, 'dd', value === '' || value == null ? '—' : value);
    }

    handleOrder.reset();
    handleOrder.hidden = order.status !== 'pending';
    detailMessage.textContent = '';
    if (handleOrder.hidden) return;
    const match = arrival.lookup(data, store.id, order.phone);
    cards = match.cards.map((card) => ({ ...card, value: card.id,
      label: card.name + ' · ' + card.id + ' · ' + card.expiry + ' 到期' }));
    if (order.manual) cards.push(...arrival.cardTypes(data, store.id).map((card) => ({ ...card,
      value: card.name, label: card.name + '（现场核验）' })));
    arrival.replaceOptions(cardSelect, '请选择权益卡', cards.map((card) => [card.value, card.label]));
    const suggested = cards.find((card) => card.value === order.cardId) || cards.find((card) => card.name === order.cardName);
    if (suggested) cardSelect.value = suggested.value;
    updateServices(arrival.orderServices(order));
  }

  cardSelect.addEventListener('change', () => updateServices(arrival.checkedServices(serviceChoices)));

  handleOrder.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    try {
      const order = await arrival.processOrder(selectedId, staff, 'verify', {
        card: cardSelect.value, services: arrival.checkedServices(serviceChoices), sourceId: element('verifiedSourceId').value,
        expiry: element('verifiedExpiry').value, opening: element('verifiedOpening').value
      });
      renderDetails();
      showResult(order.manualVerification ? '核销成功，持卡信息已同步至 PC 端。' : '已确认核销。');
    } catch (error) {
      detailMessage.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  element('openCancel').addEventListener('click', () => {
    element('cancelOrder').reset();
    element('cancelMessage').textContent = '';
    cancelDialog.showModal();
  });

  element('cancelOrder').addEventListener('submit', async (event) => {
    event.preventDefault();
    const reason = element('cancelReason').value.trim();
    if (!reason) {
      element('cancelMessage').textContent = '请输入取消原因。';
      return;
    }
    const button = event.submitter;
    button.disabled = true;
    try {
      await arrival.processOrder(selectedId, staff, 'cancel', { reason });
      cancelDialog.close();
      renderDetails();
      showResult('已取消服务。');
    } catch (error) {
      element('cancelMessage').textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === window.BusinessTagPrototypeStore.STORAGE_KEY && !arrival.enabled(store.id)) location.reload();
    if (event.key === arrival.storageKey) {
      const order = arrival.read().orders.find((item) => item.id === selectedId);
      if (order?.status !== 'pending') renderDetails();
    }
  });

  renderDetails();
})();
