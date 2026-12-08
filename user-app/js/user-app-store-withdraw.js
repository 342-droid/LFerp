(function () {
  var api = window.StoreWalletDemo;
  if (!api) return;

  var state = {
    amount: '',
    balance: 0,
    settle: null,
    keypadOpen: false,
    replaceOnNextDigit: false,
    payPwd: '',
    payBusy: false
  };

  function toast(msg, ms) {
    var shell = document.querySelector('.ua-wd-page');
    var el = document.querySelector('.ua-wd-pay-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'ua-wd-pay-toast';
      (shell || document.body).appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () {
      el.hidden = true;
    }, ms || 1800);
  }

  function $(id) {
    return document.getElementById(id);
  }

  function moneyPlain(n) {
    return Number(n || 0).toFixed(2);
  }

  /* 整额：没有角分就只写元。输入框预填这笔，打开就能点提现。 */
  function wholeYuan(n) {
    var num = Math.round(Number(n || 0) * 100) / 100;
    if (!(num > 0)) return '';
    if (Math.abs(num - Math.round(num)) < 0.001) return String(Math.round(num));
    return num.toFixed(2);
  }

  /* 可提现被提光后原型无法继续操作，补回演示用的整额。 */
  function usableSnapshot() {
    var snap = api.snapshot();
    if (Number(snap.withdrawable) > 0) return snap;
    if (typeof api.load !== 'function' || typeof api.save !== 'function') return snap;
    var data = api.load();
    data.withdrawable = 3000;
    api.save(data);
    return api.snapshot();
  }

  function bankShort(name) {
    var n = String(name || '');
    if (n.indexOf('建设') >= 0) return '建';
    if (n.indexOf('工商') >= 0) return '工';
    if (n.indexOf('农业') >= 0) return '农';
    if (n.indexOf('中国银行') >= 0 || n === '中行') return '中';
    if (n.indexOf('交通') >= 0) return '交';
    if (n.indexOf('招商') >= 0) return '招';
    return n.slice(0, 1) || '公';
  }

  function cardTail(settle) {
    if (!settle) return '----';
    if (settle.cardTail) return String(settle.cardTail);
    var s = String(settle.cardNo || '').replace(/\s/g, '');
    return s.slice(-4) || '----';
  }

  function settleLabel(settle) {
    if (!settle) return '对公账户';
    return settle.bankName + '(' + cardTail(settle) + ')';
  }

  function parseAmount(str) {
    if (!str) return 0;
    var n = Number(str);
    return isFinite(n) ? n : 0;
  }

  function syncSettleUi() {
    var settle = state.settle || {};
    var icon = $('wdBankIcon');
    var name = $('wdBankName');
    if (icon) icon.textContent = bankShort(settle.bankName);
    if (name) name.textContent = settleLabel(settle);
  }

  function sanitizeAmount(raw) {
    var s = String(raw == null ? '' : raw).replace(/[^\d.]/g, '');
    var dot = s.indexOf('.');
    if (dot >= 0) {
      s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '');
    }
    var parts = s.split('.');
    parts[0] = parts[0].slice(0, 8);
    if (parts[0].length > 1) parts[0] = parts[0].replace(/^0+/, '') || '0';
    if (parts.length > 1) return parts[0] + '.' + parts[1].slice(0, 2);
    return parts[0];
  }

  function reconcileHref() {
    var from = 'store-app';
    try {
      from = new URLSearchParams(window.location.search).get('from') || 'store-app';
    } catch (err) { /* 没有地址参数时回到门店工作台来源 */ }
    return 'store-reconcile.html?from=' + encodeURIComponent(from) + '&return=withdraw';
  }

  function holdState() {
    var confirmApi = window.StoreWithdrawConfirm;
    if (!confirmApi || typeof confirmApi.holdState !== 'function') return null;
    return confirmApi.holdState();
  }

  /** 今天还没提示过的未确认对账单。点提现先走引导，不看可提现是否已被冻成 0。 */
  function needsFirstPrompt() {
    var hold = holdState();
    return !!(hold && hold.lines && hold.lines.length && !hold.confirmed && !hold.prompted);
  }

  function paintBalance(snap) {
    snap = snap || api.snapshot();
    state.balance = Number(snap.withdrawable || 0);
    var balEl = $('wdBalance');
    if (balEl) balEl.textContent = moneyPlain(state.balance);
    var freezeEl = $('wdFreezeHint');
    var dispute = Number(snap.disputeFrozen || 0);
    var bill = Number(snap.billFrozen || 0);
    var total = Math.round((dispute + bill) * 100) / 100;
    var hold = holdState();
    var canConfirm = !!(hold && hold.lines && hold.lines.length && !hold.confirmed);
    if (freezeEl) {
      var show = total > 0.001;
      freezeEl.hidden = !show;
      if (!show) {
        freezeEl.innerHTML = '';
      } else {
        var html = '冻结¥' + moneyPlain(total);
        if (canConfirm) {
          html += '<button type="button" class="ua-wd-amount__confirm" id="wdFreezeConfirm">去确认</button>';
        }
        html += '，账单确认后可提现';
        if (!canConfirm && dispute > 0.001) {
          html += '<a href="' + reconcileHref() + '">去对账记录</a>';
        }
        freezeEl.innerHTML = html;
      }
    }
    if (state.replaceOnNextDigit) state.amount = wholeYuan(state.balance);
    syncAmountUi();
  }

  function syncAmountUi() {
    var valueEl = $('wdAmountValue');
    var err = $('wdErr');
    var submit = $('wdSubmit');
    var focusRow = $('wdAmountFocus');
    if (valueEl && valueEl.value !== state.amount) valueEl.value = state.amount;
    if (focusRow) focusRow.classList.toggle('is-focus', state.keypadOpen);

    var amt = parseAmount(state.amount);
    var msg = '';
    if (state.amount && amt <= 0) msg = '请输入正确的提现金额';
    else if (amt > state.balance + 0.001) msg = '提现金额不能超过可提现金额';
    if (err) {
      err.hidden = !msg;
      err.textContent = msg;
    }
    if (submit) {
      submit.disabled = needsFirstPrompt() ? false : !(amt > 0 && amt <= state.balance + 0.001 && !msg);
    }
  }

  function setKeypad(open) {
    state.keypadOpen = open;
    var pad = $('wdKeypad');
    if (pad) pad.hidden = !open;
    syncAmountUi();
  }

  function selectAmount() {
    var input = $('wdAmountValue');
    if (!input) return;
    input.focus();
    if (!input.value) return;
    try { input.setSelectionRange(0, input.value.length); } catch (e) {}
    state.replaceOnNextDigit = true;
  }

  function appendKey(key) {
    var s = state.amount;
    if (state.replaceOnNextDigit && key !== 'del') {
      state.replaceOnNextDigit = false;
      s = '';
    } else if (key !== 'del') {
      state.replaceOnNextDigit = false;
    }
    if (key === 'del') {
      state.replaceOnNextDigit = false;
      state.amount = s.slice(0, -1);
      syncAmountUi();
      return;
    }
    if (key === '.') {
      if (!s) state.amount = '0.';
      else if (s.indexOf('.') < 0) state.amount = s + '.';
      syncAmountUi();
      return;
    }
    if (!/^\d$/.test(key)) return;
    if (s === '0') {
      state.amount = key;
      syncAmountUi();
      return;
    }
    var parts = s.split('.');
    if (parts[1] && parts[1].length >= 2) return;
    if (!parts[1] && parts[0].length >= 8) return;
    state.amount = s + key;
    syncAmountUi();
  }

  function walletQuery(extra) {
    var params = new URLSearchParams(window.location.search);
    var from = params.get('from') || '';
    var q = new URLSearchParams();
    if (from) q.set('from', from);
    if (extra) {
      Object.keys(extra).forEach(function (k) {
        if (extra[k] != null && extra[k] !== '') q.set(k, extra[k]);
      });
    }
    var s = q.toString();
    return s ? '?' + s : '';
  }

  function setupLinks() {
    var back = $('wdBack');
    var records = $('wdRecordsLink');
    if (back) back.setAttribute('href', 'store-wallet.html' + walletQuery());
    if (records) {
      records.setAttribute(
        'href',
        'store-wallet.html' + walletQuery({ tab: 'out', bizType: '提现申请' })
      );
    }
  }

  function bind() {
    var gate = window.StoreOnboardingGate;
    if (gate && typeof gate.ensureDemoApproved === 'function') {
      gate.ensureDemoApproved(true);
    }
    if (gate && !gate.canWithdraw()) {
      var wMsg = gate.withdrawBlockMessage() || '商户进件未完成，暂无法提现';
      gate.blockAndGoOnboarding(wMsg, {
        from: 'store-app',
        returnUrl: 'store-wallet.html?from=store-app'
      });
      return;
    }

    setupLinks();

    var freezeHint = $('wdFreezeHint');
    if (freezeHint) {
      freezeHint.addEventListener('click', function (e) {
        var btn = e.target.closest('#wdFreezeConfirm');
        if (!btn) return;
        e.preventDefault();
        setKeypad(false);
        var confirmApi = window.StoreWithdrawConfirm;
        if (!confirmApi || typeof confirmApi.open !== 'function') return;
        confirmApi.open({
          manual: true,
          stay: true,
          onPass: function () { setKeypad(false); },
          onCancel: function () { setKeypad(true); }
        });
      });
    }

    var snap = usableSnapshot();
    state.settle = snap.settleAccount || null;
    state.replaceOnNextDigit = true;
    paintBalance(snap);
    syncSettleUi();
    setKeypad(true);

    var amountInput = $('wdAmountValue');
    if (amountInput) {
      amountInput.addEventListener('focus', function () {
        setKeypad(true);
        if (state.replaceOnNextDigit && amountInput.value) {
          try { amountInput.setSelectionRange(0, amountInput.value.length); } catch (e) {}
        }
      });
      amountInput.addEventListener('input', function () {
        var next = sanitizeAmount(amountInput.value);
        var pos = amountInput.selectionStart;
        state.replaceOnNextDigit = false;
        if (next !== amountInput.value) {
          amountInput.value = next;
          try { amountInput.setSelectionRange(pos, pos); } catch (e) {}
        }
        state.amount = next;
        syncAmountUi();
      });
    }

    var focus = $('wdAmountFocus');
    if (focus) {
      focus.addEventListener('click', function (e) {
        if (!amountInput || e.target === amountInput) return;
        amountInput.focus();
      });
    }

    var pad = $('wdKeypad');
    if (pad) {
      pad.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-key]');
        if (!btn) return;
        appendKey(btn.getAttribute('data-key'));
      });
    }

    var allBtn = $('wdAllBtn');
    if (allBtn) {
      allBtn.addEventListener('click', function () {
        state.amount = wholeYuan(state.balance);
        state.replaceOnNextDigit = true;
        syncAmountUi();
        setKeypad(true);
        selectAmount();
      });
    }

    function syncPayPwdUi() {
      var host = $('wdPayPwd');
      if (!host) return;
      var spans = host.querySelectorAll('span');
      for (var i = 0; i < spans.length; i++) {
        spans[i].classList.toggle('filled', i < state.payPwd.length);
      }
    }

    function closePaySheet() {
      var sheet = $('wdPaySheet');
      if (sheet) sheet.hidden = true;
      state.payPwd = '';
      state.payBusy = false;
      syncPayPwdUi();
      setKeypad(true);
    }

    function openPaySheet(amt) {
      state.payPwd = '';
      state.payBusy = false;
      var hint = $('wdPayAmountHint');
      if (hint) hint.textContent = '¥' + moneyPlain(amt);
      syncPayPwdUi();
      setKeypad(false);
      var sheet = $('wdPaySheet');
      if (sheet) sheet.hidden = false;
    }

    function submitWithdrawAfterPwd() {
      var pending = window.StorePayPassword && window.StorePayPassword.getPending();
      var amt = pending ? Number(pending.amount) : parseAmount(state.amount);
      var settle = (pending && pending.settle) || state.settle || {};
      if (window.StorePayPassword) window.StorePayPassword.clearPending();
      var result = api.applyWithdraw(amt, settle);
      if (!result || result.ok === false) {
        toast((result && result.message) || '提现失败，请稍后重试');
        closePaySheet();
        return;
      }
      toast('提交成功，预计 T+1 到账');
      setTimeout(function () {
        window.location.href = 'store-wallet.html' + walletQuery({ tab: 'out', bizType: '提现申请' });
      }, 800);
    }

    function tryVerifyPayPwd() {
      if (state.payBusy || state.payPwd.length !== 6) return;
      var payApi = window.StorePayPassword;
      if (!payApi) return;
      state.payBusy = true;
      var res = payApi.verify(state.payPwd);
      if (!res.ok) {
        toast(res.message || '支付密码错误');
        state.payPwd = '';
        syncPayPwdUi();
        state.payBusy = false;
        if (res.locked) {
          var params = new URLSearchParams(window.location.search);
          var appFrom = params.get('from') || '';
          var guard = window.StorePayPasswordGuard;
          setTimeout(function () {
            if (!guard) return;
            window.location.href = guard.buildPayPasswordUrl({
              step: 'sms',
              from: 'withdraw',
              returnUrl: 'store-withdraw.html' + walletQuery(),
              appFrom: appFrom
            });
          }, 1000);
        }
        return;
      }
      submitWithdrawAfterPwd();
    }

    var submit = $('wdSubmit');
    if (submit) {
      submit.addEventListener('click', function () {
        var amt = parseAmount(state.amount);
        snap = api.snapshot();
        var firstPrompt = needsFirstPrompt();
        if (!firstPrompt && !(amt > 0)) return;
        if (Number(snap.depositGap || 0) > 0 && !snap.depositGapFillSuppressed) {
          window.alert('保证金存在缺口 ' + api.money(snap.depositGap) + '，请先补齐后再提现。');
          return;
        }
        if (!firstPrompt && amt > Number(snap.withdrawable || 0) + 0.001) {
          window.alert('冻结金额需账单确认后才可提现');
          return;
        }
        if (typeof api.applyWithdraw !== 'function') {
          window.alert('提现功能暂不可用');
          return;
        }
        /* 平台提现须校验支付密码；已设密则半屏弹框输入。先完成对账确认再进密码。 */
        function continueToPay() {
          var settle = state.settle || snap.settleAccount || {};
          var params = new URLSearchParams(window.location.search);
          var appFrom = params.get('from') || '';
          var returnUrl = 'store-withdraw.html' + walletQuery();
          var guard = window.StorePayPasswordGuard;
          if (!guard) {
            window.alert('支付密码模块未加载');
            setKeypad(true);
            return;
          }
          var gate = guard.gatePayPassword(
            { from: 'withdraw', returnUrl: returnUrl, appFrom: appFrom, inlineVerify: true },
            { action: 'withdraw', amount: amt, settle: settle }
          );
          if (gate === 'verify') openPaySheet(amt);
          else if (gate !== 'redirect') setKeypad(true);
        }

        setKeypad(false);
        var confirmApi = window.StoreWithdrawConfirm;
        if (confirmApi && typeof confirmApi.open === 'function') {
          confirmApi.open({
            guide: true,
            onPass: continueToPay,
            onCancel: function () {
              setKeypad(true);
            }
          });
          return;
        }
        continueToPay();
      });
    }

    document.querySelectorAll('[data-wd-pay-close]').forEach(function (el) {
      el.addEventListener('click', closePaySheet);
    });

    var payPad = $('wdPayKeypad');
    if (payPad) {
      payPad.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-pay-key]');
        if (!btn || state.payBusy) return;
        var key = btn.getAttribute('data-pay-key');
        if (key === 'del') {
          state.payPwd = state.payPwd.slice(0, -1);
          syncPayPwdUi();
          return;
        }
        if (!/^\d$/.test(key) || state.payPwd.length >= 6) return;
        state.payPwd += key;
        syncPayPwdUi();
        if (state.payPwd.length === 6) {
          setTimeout(tryVerifyPayPwd, 80);
        }
      });
    }

    var reconcileNow = new URLSearchParams(window.location.search).get('reconcile');
    if (reconcileNow === '1' && window.StoreWithdrawConfirm) {
      var backUrl = 'store-reconcile.html?from=' + encodeURIComponent(new URLSearchParams(window.location.search).get('from') || 'store-app');
      window.StoreWithdrawConfirm.open({
        manual: true,
        onPass: function () { window.location.href = backUrl; },
        onCancel: function () { window.location.href = backUrl; }
      });
    }

    if (window.StoreWithdrawConfirm && typeof window.StoreWithdrawConfirm.syncHold === 'function') {
      window.StoreWithdrawConfirm.syncHold();
    }

    var forgot = $('wdPayForgot');
    if (forgot) {
      forgot.addEventListener('click', function () {
        var params = new URLSearchParams(window.location.search);
        var appFrom = params.get('from') || '';
        var guard = window.StorePayPasswordGuard;
        if (!guard) return;
        window.location.href = guard.buildPayPasswordUrl({
          step: 'sms',
          from: 'withdraw',
          returnUrl: 'store-withdraw.html' + walletQuery(),
          appFrom: appFrom
        });
      });
    }
  }

  window.StoreWithdrawPage = {
    refreshBalance: function () { paintBalance(api.snapshot()); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
