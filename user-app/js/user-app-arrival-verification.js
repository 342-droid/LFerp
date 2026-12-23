(function () {
  'use strict';

  const arrival = window.LfArrival;
  const store = arrival.storeById(new URLSearchParams(location.search).get('storeId'));
  const element = (id) => document.getElementById(id);
  if (!store || !arrival.enabled(store.id)) {
    const notice = element('invalidStore');
    if (store) notice.textContent = '该门店暂未开通到店服务，请联系店员。';
    notice.hidden = false;
    return;
  }

  element('storeName').textContent = store.name;
  element('storeAddress').textContent = store.addr;
  element('storeLabel').closest('section').hidden = false;

  const form = element('serviceForm');
  const phone = element('purchasePhone');
  const slot = element('serviceSlot');
  const submit = element('submitArrival');
  const message = element('serviceMessage');
  let queriedPhone = '';
  let matchedCard = null;
  let serviceDate = '';
  let submitting = false;

  function updateSchedule() {
    const now = new Date();
    const { date, closed } = arrival.clock(now);
    const slots = arrival.slots(now);
    const selected = serviceDate === date ? slot.value : '';
    serviceDate = date;
    element('serviceDate').dateTime = date;
    element('serviceDate').textContent = new Intl.DateTimeFormat('zh-CN', {
      dateStyle: 'long', timeZone: arrival.timezone
    }).format(now);

    const previous = Array.from(slot.options).slice(1).map((item) => item.value);
    if (!slot.options.length || previous.join(',') !== slots.join(',')) {
      arrival.replaceOptions(slot, slots.length ? '请选择服务时段' : '今日暂无可选时段',
        slots.map((item) => [item, item]));
    }
    slot.value = slots.includes(selected) ? selected : '';
    slot.disabled = !matchedCard || !slots.length;
    element('slotNotice').textContent = closed ? '今日休息，请在营业日到店。'
      : slots.length ? '' : '今日可选时段已结束，请联系店员。';
    submit.disabled = submitting || slot.disabled || phone.value.trim() !== queriedPhone;
  }

  function queryCards() {
    if (!phone.reportValidity()) return;
    queriedPhone = phone.value.trim();
    const data = arrival.read();
    const { cards, ownedCards } = arrival.lookup(data, store.id, queriedPhone);
    matchedCard = cards[0] || null;
    message.textContent = '';
    element('cardNotice').textContent = matchedCard ? '' : ownedCards.length
      ? '该手机号在本店的权益卡当前不可用，请联系店员。'
      : '未查到本店可用的权益卡订单，请核对购卡手机号或联系店员。';
    element('serviceFields').hidden = !matchedCard;
    element('cardName').textContent = matchedCard?.name || '';
    element('cardDetails').textContent = matchedCard ? '到期时间 ' + arrival.expiryLabel(data, matchedCard) : '';
    updateSchedule();
  }

  phone.addEventListener('input', () => {
    queriedPhone = '';
    matchedCard = null;
    slot.disabled = true;
    slot.value = '';
    element('serviceFields').hidden = true;
    element('cardNotice').textContent = '';
    message.textContent = '';
    submit.disabled = true;
  });

  element('lookupCards').addEventListener('click', queryCards);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    submitting = true;
    submit.disabled = true;
    try {
      const record = await arrival.submit({
        storeId: store.id, phone: queriedPhone, card: matchedCard.id, date: serviceDate, slot: slot.value
      });
      element('resultSlot').textContent = record.date + ' ' + record.slot;
      element('resultService').textContent = record.cardName;
      form.hidden = true;
      const result = element('result');
      result.hidden = false;
      result.querySelector('h2').focus();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      submitting = false;
      if (!form.hidden) updateSchedule();
    }
  });

  const demo = element('arrivalDemo');
  const demoScene = element('demoScene');
  const demoKey = 'lf-arrival-service-demo-scene';
  demo.hidden = store.id !== arrival.sampleStore;
  if (!demo.hidden) {
    demoScene.value = sessionStorage.getItem(demoKey) || '';
    demo.addEventListener('submit', (event) => {
      event.preventDefault();
      if (demoScene.value) sessionStorage.setItem(demoKey, demoScene.value);
      else sessionStorage.removeItem(demoKey);
      location.reload();
    });
  }

  form.hidden = false;
  const demoPhone = !demo.hidden && arrival.demoPhones[demoScene.value];
  if (demoPhone) {
    phone.value = demoPhone;
    queryCards();
  }
  window.setInterval(() => {
    if (!form.hidden && !submitting && matchedCard) updateSchedule();
  }, 15000);
  window.addEventListener('storage', (event) => {
    if (event.key === arrival.storageKey && queriedPhone && !form.hidden && !submitting) queryCards();
  });
})();
