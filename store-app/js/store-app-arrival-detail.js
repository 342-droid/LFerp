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
  const confirmService = element('confirmService');
  const detailMessage = element('detailMessage');

  function addText(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
  }

  function showResult(message) {
    detailMessage.textContent = message;
    detailMessage.focus();
  }

  function renderDetails() {
    const data = arrival.read();
    const order = arrival.serviceOrders(data).find((item) => item.id === selectedId && item.storeId === store.id);
    if (!order) {
      element('missingOrder').hidden = false;
      element('detailContent').hidden = true;
      return;
    }
    element('missingOrder').hidden = true;
    element('detailContent').hidden = false;
    const card = data.cards.find((item) => item.id === order.cardId);
    const fields = [
      ['服务单号', order.id], ['状态', arrival.statuses[order.status]],
      ['门店', store.name], ['用户预约时间', arrival.appointmentTime(order)],
      ['姓名', order.name], ['手机号', order.phone], ['会员标识', order.memberId],
      ['权益卡名称', order.cardName], ['到期时间', card && arrival.expiryLabel(data, card)],
      ['购卡订单号', card?.sourceOrder || order.sourceOrder], ['来源卡标识', order.cardId], ['提交时间', arrival.timestamp(order.submittedAt)]
    ];
    if (order.verified) fields.push(['服务确认时间', arrival.timestamp(order.verified.time)], ['确认人', order.verified.operator]);
    if (order.cancelled) fields.push(['取消原因', order.cancelled.reason], ['取消操作', order.cancelled.operator + ' · ' + arrival.timestamp(order.cancelled.time)]);
    const details = element('orderDetails');
    details.replaceChildren();
    for (const [label, value] of fields) {
      addText(details, 'dt', label);
      addText(details, 'dd', value === '' || value == null ? '—' : value);
    }

    handleOrder.hidden = order.status !== 'pending';
    const canConfirm = !handleOrder.hidden && Boolean(arrival.availableOrderCard(data, order)) && arrival.orderServices(order).length > 0;
    element('cardUnavailable').hidden = canConfirm;
    confirmService.disabled = !canConfirm;
  }

  handleOrder.addEventListener('submit', async (event) => {
    event.preventDefault();
    confirmService.disabled = true;
    try {
      await arrival.processOrder(selectedId, staff, 'verify');
      showResult('已确认服务。');
    } catch (error) {
      detailMessage.textContent = error.message;
    } finally {
      renderDetails();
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
      await arrival.processOrder(selectedId, staff, 'cancel', reason);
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
    if (event.key === arrival.storageKey) renderDetails();
  });

  renderDetails();
})();
