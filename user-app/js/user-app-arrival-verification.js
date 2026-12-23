(function () {
  'use strict';

  const arrival = window.LfArrival;
  const store = arrival.storeById(new URLSearchParams(location.search).get('storeId'));
  const element = (id) => document.getElementById(id);
  if (!store || !arrival.enabled(store.id)) {
    const notice = element('invalidStore');
    if (store) notice.textContent = '该门店暂未开通到店核销，请联系店员。';
    notice.hidden = false;
    return;
  }

  element('storeName').textContent = store.name;
  element('storeAddress').textContent = store.addr;
  element('storeLabel').closest('section').hidden = false;

  const demoCode = '123456';
  const sessionKey = 'lf-arrival-h5-demo-session';
  const dayInMilliseconds = 24 * 60 * 60 * 1000;
  const loginForm = element('loginForm');
  const serviceForm = element('serviceForm');
  const phoneInput = element('loginPhone');
  const codeInput = element('loginCode');
  const loginMessage = element('loginMessage');
  const serviceMessage = element('serviceMessage');
  const cardSelect = element('card');
  const serviceChoices = element('serviceChoices');
  const demoPanel = element('arrivalDemo');
  const demoSelect = element('demoScene');
  const demoKey = 'lf-arrival-h5-demo-scene';
  const viewTabs = element('historyTabs');
  let view = 'form';
  let scene = store.id === arrival.sampleStore ? sessionStorage.getItem(demoKey) : null;
  const slotSelect = element('serviceSlot');
  const submitButton = element('submitArrival');
  let session = readSession();
  let codeSentTo = '';
  let options = [];
  let scheduleDate = '';
  let cardUnavailable = false;
  let submitting = false;

  function readSession() {
    try {
      if (arrival.demoPhones[scene]) {
        return { phone: arrival.demoPhones[scene], expiresAt: Infinity, demo: scene };
      }
      const saved = JSON.parse(localStorage.getItem(sessionKey));
      return saved?.expiresAt > Date.now() ? saved : null;
    } catch {
      return null;
    }
  }

  function updateSchedule() {
    const now = new Date();
    const date = arrival.clock(now).date;
    const selection = date === scheduleDate ? slotSelect.value : '';
    const slots = arrival.slots(now);
    scheduleDate = date;
    element('serviceDate').dateTime = date;
    element('serviceDate').textContent = new Intl.DateTimeFormat('zh-CN', {
      dateStyle: 'long', timeZone: arrival.timezone
    }).format(now);
    if (slots.join(',') !== Array.from(slotSelect.options).slice(1).map((option) => option.value).join(',') ||
        slotSelect.options.length === 0) {
      arrival.replaceOptions(slotSelect, slots.length ? '请选择服务时段' : '今日暂无可选时段',
        slots.map((slot) => [slot, slot]));
    }
    slotSelect.value = slots.includes(selection) ? selection : '';
    slotSelect.disabled = slots.length === 0;
    element('slotNotice').textContent = slots.length ? '' : '今日可选时段已结束，请联系店员。';
    submitButton.disabled = slotSelect.disabled || cardUnavailable || submitting;
  }

  function updateServices(selection = []) {
    const card = options.find((item) => item.value === cardSelect.value);
    const data = arrival.read();
    const choices = arrival.serviceChoices(data, card);
    arrival.renderServices(serviceChoices, choices, selection);
    element('serviceField').hidden = !card;
    const details = element('cardDetails');
    details.hidden = !card;
    details.textContent = card?.expiry ? '到期日 ' + card.expiry : '到期日由店员核验';
    if (card?.id && !choices.some((choice) => choice.hint)) {
      details.textContent += ' · 剩余 ' + arrival.remaining(data, card) + ' 次';
    }
  }

  function renderHistory() {
    const orders = arrival.read().orders.filter((order) => order.phone === session.phone)
      .sort((first, second) => second.submittedAt.localeCompare(first.submittedAt));
    const list = element('historyList');
    list.replaceChildren();
    element('historyEmpty').hidden = orders.length > 0;
    for (const order of orders) {
      const item = document.createElement('li');
      const head = document.createElement('div');
      head.className = 'arrival-history__head';
      const storeName = document.createElement('strong');
      storeName.textContent = arrival.storeById(order.storeId)?.name ?? order.storeId;
      const status = document.createElement('span');
      status.textContent = order.status === 'pending' ? '待店员确认' : arrival.statuses[order.status];
      head.append(storeName, status);
      const appointment = document.createElement('p');
      appointment.textContent = order.date + ' ' + order.slot;
      const services = document.createElement('p');
      services.textContent = [order.cardName, ...arrival.orderServices(order)].filter(Boolean).join(' · ') || '由店员协助确认';
      const number = document.createElement('small');
      number.className = 'arrival-note';
      number.textContent = order.id;
      item.append(head, appointment, services);
      const events = [
        ['核销时间', order.verified?.time],
        ['取消时间', order.cancelled?.time],
        ['撤销时间', order.reversed?.time]
      ].filter(([, value]) => value);
      if (events.length) {
        const times = document.createElement('dl');
        times.className = 'arrival-history__times';
        for (const [label, value] of events) {
          const term = document.createElement('dt');
          term.textContent = label;
          const detail = document.createElement('dd');
          const time = document.createElement('time');
          time.dateTime = value;
          time.textContent = arrival.timestamp(value);
          detail.append(time);
          times.append(term, detail);
        }
        item.append(times);
      }
      item.append(number);
      list.append(item);
    }
  }

  function showView() {
    loginForm.hidden = Boolean(session);
    element('account').hidden = !session;
    viewTabs.hidden = !session;
    serviceForm.hidden = !session || view !== 'form';
    element('history').hidden = !session || view !== 'history';
    element('result').hidden = !session || view !== 'result';
    for (const tab of viewTabs.querySelectorAll('button')) {
      const active = tab.dataset.view === (view === 'result' ? 'form' : view);
      tab.setAttribute('aria-current', String(active));
      tab.classList.toggle('is-active', active);
    }
    if (session && view === 'history') renderHistory();
  }

  function renderSession(preserveForm = false) {
    showView();
    if (!session) return;

    const name = element('memberName');
    const selected = preserveForm ? cardSelect.value : '';
    const selectedServices = preserveForm ? arrival.checkedServices(serviceChoices) : [];
    const data = arrival.read();
    const { member, ownedCards, cards } = arrival.lookup(
      data, store.id, session.phone, session.demo === 'unmatched'
    );
    const manual = ownedCards.length === 0;
    cardUnavailable = !manual && cards.length === 0;
    element('maskedPhone').textContent = arrival.maskPhone(session.phone);
    if (!preserveForm || !name.value) name.value = member?.name ?? '';
    const notice = element('manualNotice');
    notice.hidden = !manual && !cardUnavailable;
    notice.textContent = manual
      ? '暂未查到与你手机号关联的权益卡。你可以手动选择，提交后由店员现场核对。'
      : '已找到你的权益卡，当前没有有效且有余次的卡。';
    options = manual
      ? arrival.cardTypes(data, store.id).map((card) => ({ ...card, value: card.name }))
      : cards.map((card) => ({ ...card, value: card.id }));
    arrival.replaceOptions(cardSelect, '请选择权益卡', options.map((card) => [card.value, card.expiry ? card.name + ' · ' + card.expiry + ' 到期' : card.name]));
    if (manual) cardSelect.add(new Option('不确定，请店员协助', 'help'));
    if (Array.from(cardSelect.options).some((option) => option.value === selected && selected)) {
      cardSelect.value = selected;
    } else if (!manual && options.length === 1) {
      cardSelect.value = options[0].value;
    }
    serviceMessage.textContent = '';
    updateServices(selectedServices);
    updateSchedule();
  }

  element('sendCode').addEventListener('click', () => {
    if (!phoneInput.reportValidity()) return;
    codeSentTo = phoneInput.value;
    loginMessage.textContent = '演示验证码 ' + demoCode;
    codeInput.focus();
  });

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (codeSentTo !== phoneInput.value || codeInput.value !== demoCode) {
      loginMessage.textContent = '请获取并输入当前手机号的演示验证码。';
      return;
    }
    session = { phone: phoneInput.value, expiresAt: Date.now() + dayInMilliseconds };
    localStorage.setItem(sessionKey, JSON.stringify(session));
    view = 'form';
    renderSession();
  });

  element('logout').addEventListener('click', () => {
    localStorage.removeItem(sessionKey);
    scene = null;
    sessionStorage.removeItem(demoKey);
    view = 'form';
    renderDemo();
    session = null;
    codeSentTo = '';
    loginForm.reset();
    loginMessage.textContent = '';
    renderSession();
    phoneInput.focus();
  });

  function renderDemo() {
    demoPanel.hidden = store.id !== arrival.sampleStore;
    demoSelect.value = scene ?? '';
  }

  demoPanel.addEventListener('submit', (event) => {
    event.preventDefault();
    if (demoSelect.value) sessionStorage.setItem(demoKey, demoSelect.value);
    else sessionStorage.removeItem(demoKey);
    location.reload();
  });

  viewTabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (!button) return;
    if (view === 'result' && button.dataset.view === 'form') {
      view = 'form';
      slotSelect.value = '';
      renderSession();
    } else {
      view = button.dataset.view;
      if (view === 'form') renderSession(true);
      else showView();
    }
  });

  cardSelect.addEventListener('change', () => updateServices());
  serviceForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;
    if (session.expiresAt <= Date.now()) {
      element('logout').click();
      loginMessage.textContent = '登录已过期，请重新验证手机号。';
      return;
    }
    const name = element('memberName').value.trim();
    if (!name) {
      serviceMessage.textContent = '请输入姓名。';
      return;
    }
    submitting = true;
    submitButton.disabled = true;
    try {
      const needsHelp = cardSelect.value === 'help';
      const order = await arrival.submit({
        storeId: store.id, date: scheduleDate, slot: slotSelect.value, phone: session.phone, name,
        card: needsHelp ? '' : cardSelect.value, services: arrival.checkedServices(serviceChoices),
        forceUnmatched: session.demo === 'unmatched'
      });
      element('resultSlot').textContent = '服务时段 ' + order.date + ' ' + order.slot;
      element('resultService').hidden = needsHelp;
      element('resultService').textContent = [order.cardName, ...arrival.orderServices(order)].filter(Boolean).join(' · ');
      element('resultNote').hidden = !order.manual;
      element('resultNote').textContent = needsHelp ? '请联系店员协助确认权益卡和服务。' : '请向店员出示权益卡，现场核对本次服务。';
      view = 'result';
      showView();
      element('result').querySelector('h2').focus();
    } catch (error) {
      serviceMessage.textContent = error.message;
    } finally {
      submitting = false;
      if (!serviceForm.hidden) updateSchedule();
    }
  });

  window.setInterval(() => {
    if (!session) return;
    if (session.expiresAt <= Date.now()) {
      element('logout').click();
      loginMessage.textContent = '登录已过期，请重新验证手机号。';
    } else if (!serviceForm.hidden && !submitting) {
      updateSchedule();
    }
  }, 15000);
  window.addEventListener('storage', (event) => {
    if (event.key === sessionKey && !scene) {
      session = readSession();
      view = 'form';
      renderSession();
    } else if (event.key === arrival.storageKey && session && !submitting) {
      if (view === 'history') renderHistory();
      if (view === 'form') renderSession(true);
    }
  });
  renderDemo();
  renderSession();
})();
