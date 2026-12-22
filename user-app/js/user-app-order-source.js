/* 原型中的客户端来源与会员身份。订单来源按下单时的渠道及标识保存。 */
(function (global) {
  'use strict';
  var sources = {
    app: { appName: '冷丰app', clientMode: 'app', channel: 'USER-APP', appId: '' },
    mini: { appName: '冷丰特选', clientMode: 'mini', channel: 'MINI_PROGRAM', appId: 'wx0000000000000001' },
    yuJun: { appName: '育峻贸易', clientMode: 'yuJun', channel: 'MINI_PROGRAM', appId: 'wx0000000000000003' }
  };
  function mode() {
    try {
      var value = global.localStorage.getItem('ua_client_mode');
      return Object.prototype.hasOwnProperty.call(sources, value) ? value : 'app';
    } catch (err) { return 'app'; }
  }
  function memberId() {
    try {
      var session = JSON.parse(global.localStorage.getItem('ua_user_session_v1') || 'null');
      var identity = session && (session.memberId || session.phone);
      return identity === '13812342211' ? 'U10001' : String(identity || 'U10001');
    } catch (err) { return 'U10001'; }
  }
  function sourceForMode(value) { return Object.assign({}, sources[value] || sources.app); }
  function current() { return sourceForMode(mode()); }
  function visible(order) {
    if (!order || String(order.memberId || 'U10001') !== memberId()) return false;
    var client = current();
    return mode() === 'app' || (order.channel === 'MINI_PROGRAM' && order.appId === client.appId);
  }
  function mountSelector() {
    if (document.getElementById('uaOrderSourceDemo')) return;
    var panel = document.createElement('div');
    panel.id = 'uaOrderSourceDemo';
    panel.style.cssText = 'position:fixed;right:8px;top:12px;z-index:10001;background:#fff;border:1px solid #ddd;border-radius:6px;padding:8px;box-shadow:0 2px 8px #0002;font:12px sans-serif;color:#303133;';
    var label = document.createElement('label');
    label.textContent = '当前应用 ';
    var select = document.createElement('select');
    select.setAttribute('aria-label', '当前应用');
    [['app','冷丰app'],['mini','冷丰特选小程序'],['yuJun','育峻贸易小程序']].forEach(function (entry) {
      select.add(new Option(entry[1], entry[0]));
    });
    select.value = mode();
    select.addEventListener('change', function () {
      global.localStorage.setItem('ua_client_mode', select.value);
      global.location.reload();
    });
    label.appendChild(select);
    panel.appendChild(label);
    document.body.appendChild(panel);
  }
  global.UaOrderSource = { mode: mode, memberId: memberId, sourceForMode: sourceForMode,
    current: current, visible: visible, mountSelector: mountSelector };
})(window);
