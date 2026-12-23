(function () {
  'use strict';

  const arrival = window.LfArrival;
  const element = (id) => document.getElementById(id);
  const staff = arrival.staff();
  if (!staff || !arrival.enabled(staff.storeId)) {
    element('unavailable').hidden = false;
    return;
  }

  const store = arrival.storeById(staff.storeId);
  const orderTabs = element('orderTabs');
  const statusFromUrl = new URLSearchParams(location.search).get('tab');
  let tab = ['pending', 'verified'].includes(statusFromUrl) ? statusFromUrl : 'all';

  function addText(parent, tag, text, className) {
    const node = document.createElement(tag);
    node.className = className || '';
    node.textContent = text;
    parent.append(node);
    return node;
  }

  function renderList() {
    const orders = arrival.read().orders.filter((order) => order.storeId === store.id);
    const shown = orders.filter((order) => tab === 'all' || order.status === tab);
    const list = element('orderList');
    for (const button of orderTabs.querySelectorAll('button')) {
      const active = button.dataset.status === tab;
      button.setAttribute('aria-current', String(active));
      button.classList.toggle('is-active', active);
      const count = orders.filter((order) => button.dataset.status === 'all' || order.status === button.dataset.status).length;
      button.textContent = (arrival.statuses[button.dataset.status] || '全部') + ' ' + count;
    }
    element('listMessage').textContent = shown.length ? '' : '暂无' + (arrival.statuses[tab] || '') + '记录';
    list.replaceChildren();
    for (const order of shown) {
      const item = document.createElement('li');
      const open = addText(item, 'a', '', 'arrival-card arrival-record');
      open.href = 'arrival-verification-detail.html?' + new URLSearchParams({ orderId: order.id, tab });
      const row = addText(open, 'span', '', 'arrival-row');
      addText(row, 'strong', order.name + ' · ' + arrival.maskPhone(order.phone));
      const status = addText(row, 'span', arrival.statuses[order.status], 'arrival-status');
      status.dataset.status = order.status;
      addText(open, 'span', arrival.orderServices(order).join('、') || '请店员协助确认服务');
      addText(open, 'span', order.date + ' ' + order.slot + ' · ' + order.id, 'arrival-meta');
      if (order.manual) addText(open, 'span', '未匹配持卡数据', 'arrival-flag');
      list.append(item);
    }
  }

  orderTabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-status]');
    if (!button) return;
    tab = button.dataset.status;
    const url = new URL(location.href);
    url.searchParams.set('tab', tab);
    history.replaceState(null, '', url);
    renderList();
    orderTabs.querySelector('[aria-current="true"]').focus();
  });

  element('openCode').addEventListener('click', () => {
    const url = new URL('../../user-app/h5/arrival-verification.html', location.href);
    url.searchParams.set('storeId', store.id);
    element('codeStore').textContent = store.name;
    const mount = element('qrMount');
    mount.replaceChildren();
    new window.QRCode(mount, { text: url.href, width: 192, height: 192, correctLevel: window.QRCode.CorrectLevel.M });
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 224;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 224, 224);
    context.drawImage(mount.querySelector('canvas'), 16, 16);
    const image = canvas.toDataURL('image/png');
    element('qrImage').src = image;
    element('downloadCode').href = image;
    element('downloadCode').download = store.name + '-到店核销码.png';
    element('codeDialog').showModal();
  });

  window.addEventListener('storage', (event) => {
    if (event.key === arrival.storageKey) renderList();
    if (event.key === window.BusinessTagPrototypeStore.STORAGE_KEY && !arrival.enabled(store.id)) location.reload();
  });

  element('openCode').hidden = false;
  element('storeWorkspace').hidden = false;
  renderList();
})();
