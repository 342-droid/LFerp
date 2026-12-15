/**
 * 基础设置 · 支付路由配置。
 * 只维护本页自己的配置，不改订单、结算、策略里已经在用的通道和支付渠道。
 * 通道、商户号、支付产品、支付渠道、费率在通道商户号下已经确定，本页不能改。
 * 平台只能停用或启用：停用后不再取这条的参数值。
 * 支付产品就是收单，挂在渠道商户号下。本页一张表：产品参数只读，平台停用启用，并指定用于哪些应用。
 * 哪条产品拉起支付，钱进这条产品所挂商户号的延迟户。同一应用、同一支付场景只启用一条。
 */
(function () {
  var KEY = 'lf_pay_route_proto_v1';
  var SCENE_POLICY = '20261216-product-is-acquiring';
  var APPS = [
    { name: '丰银宝app', scenes: ['支付宝支付', '微信支付'] },
    { name: '冷丰特选app', scenes: ['支付宝支付', '微信支付'] },
    { name: '冷丰特选小程序', scenes: ['微信支付'] }
  ];
  var query = {};

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function nowText() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function seed() {
    return {
      channels: [
        { id: 'huifu', name: '汇付', enabled: true },
        { id: 'wechat', name: '微信', enabled: true }
      ],
      merchants: [
        { id: 'M1001', channelId: 'huifu', merchantNo: '6666000123005882', currentUser: '武汉冷丰供应链有限公司', company: '武汉冷丰供应链有限公司', enabled: true },
        { id: 'M1002', channelId: 'huifu', merchantNo: '6666000022916388', currentUser: '上海冷丰科技有限公司', company: '上海冷丰科技有限公司', enabled: true },
        { id: 'M2001', channelId: 'wechat', merchantNo: '168000088990001', currentUser: '浙江冷丰供应链科技有限公司', company: '浙江冷丰供应链科技有限公司', enabled: true }
      ],
      products: [
        { id: 'P1001', merchantId: 'M1001', name: '微信支付(原生支付)', payChannel: '微信', rate: '0.60', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'P1002', merchantId: 'M1002', name: '微信托管收银', payChannel: '微信', rate: '0.38', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'P1003', merchantId: 'M1002', name: '支付宝扫码收银', payChannel: '支付宝', rate: '0.60', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'P1004', merchantId: 'M1002', name: '支付宝托管收银', payChannel: '支付宝', rate: '0.38', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'P1005', merchantId: 'M1002', name: '微信(托管支付)', payChannel: '微信', rate: '0.38', enabled: true, effectiveAt: '2025-12-17 18:00', version: 1, modifier: '—' },
        { id: 'P1006', merchantId: 'M1002', name: '支付宝', payChannel: '支付宝', rate: '0.60', enabled: true, effectiveAt: '2025-12-17 18:00', version: 1, modifier: '—' },
        { id: 'P2001', merchantId: 'M2001', name: '微信直连', payChannel: '微信', rate: '0.60', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' }
      ],
      routes: [
        { id: 'R1002', app: '丰银宝app', scene: '支付宝支付', productId: 'P1004', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'R1003', app: '丰银宝app', scene: '微信支付', productId: 'P1002', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'R1005', app: '冷丰特选app', scene: '支付宝支付', productId: 'P1003', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'R1006', app: '冷丰特选app', scene: '微信支付', productId: 'P1001', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'R1008', app: '冷丰特选小程序', scene: '微信支付', productId: 'P2001', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' }
      ],
      scenePolicy: SCENE_POLICY
    };
  }

  function applyScenePolicy(data) {
    var preset = seed().routes;
    if (data.scenePolicy === SCENE_POLICY) {
      var added = false;
      preset.forEach(function (row) {
        var found = (data.routes || []).some(function (route) {
          return route.app === row.app && route.scene === row.scene;
        });
        if (!found) {
          data.routes.push(Object.assign({}, row, { id: nextId(data.routes, 'R') }));
          added = true;
        }
      });
      return added;
    }
    data.routes = preset.map(function (row) { return Object.assign({}, row); });
    data.scenePolicy = SCENE_POLICY;
    return true;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (!data || !data.channels || !data.merchants || !data.products || !data.routes) data = seed();
      if (applyScenePolicy(data)) save(data);
      return data;
    } catch (err) {
      return seed();
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function nextId(list, prefix) {
    var max = 0;
    (list || []).forEach(function (row) {
      var num = parseInt(String(row.id || '').replace(/\D/g, ''), 10);
      if (num > max) max = num;
    });
    return prefix + (max + 1);
  }

  function byId(list, id) {
    var found = null;
    (list || []).forEach(function (row) {
      if (row.id === id) found = row;
    });
    return found;
  }

  function channelOf(data, id) {
    return byId(data.channels, id);
  }

  function merchantOf(data, id) {
    return byId(data.merchants, id);
  }

  function productOf(data, id) {
    return byId(data.products, id);
  }

  function viewOf(data, product) {
    var merchant = merchantOf(data, product.merchantId) || {};
    var channel = channelOf(data, merchant.channelId) || {};
    return {
      product: product,
      merchant: merchant,
      channel: channel
    };
  }

  function statusHtml(on) {
    return on
      ? '<span class="pr-st is-on">启用</span>'
      : '<span class="pr-st is-off">停用</span>';
  }

  function rateText(rate) {
    var num = String(rate == null ? '' : rate).replace(/%/g, '');
    if (!num) return '—';
    return num + '%';
  }

  function toast(message, type) {
    if (typeof showToast === 'function') showToast(message, type || 'error');
  }

  function closeDialog() {
    var mask = document.getElementById('prMask');
    if (mask) mask.innerHTML = '';
  }

  function openDialog(title, body, onOk) {
    var mask = document.getElementById('prMask');
    mask.innerHTML =
      '<div class="erp-modal-backdrop" data-pr-close="1">' +
        '<div class="erp-modal pr-assign-modal" role="dialog" aria-modal="true">' +
          '<div class="erp-modal__header">' +
            '<h2 class="erp-modal__title">' + esc(title) + '</h2>' +
            '<div class="erp-modal__header-actions">' +
              '<button type="button" class="erp-modal__header-btn" data-pr-close="1" aria-label="关闭">&times;</button>' +
            '</div>' +
          '</div>' +
          '<div class="erp-modal__body">' + body + '</div>' +
          '<div class="erp-modal__footer">' +
            '<button type="button" class="erp-btn" data-pr-close="1">取消</button>' +
            '<button type="button" class="erp-btn erp-btn--primary" id="prOk">确定</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    mask.querySelector('.erp-modal').addEventListener('click', function (event) {
      event.stopPropagation();
    });
    mask.querySelectorAll('[data-pr-close]').forEach(function (node) {
      node.addEventListener('click', function (event) {
        if (event.currentTarget === node) closeDialog();
      });
    });
    document.getElementById('prOk').addEventListener('click', function () {
      if (onOk() !== false) closeDialog();
    });
  }

  function field(label, control) {
    return '<div class="form-group"><label>' + label + '</label>' + control + '</div>';
  }

  function infoCell(label, value, wide) {
    return '<div class="pr-info__cell' + (wide ? ' pr-info__cell--wide' : '') + '"><div class="pr-info__k">' + esc(label) + '</div><div class="pr-info__v">' + esc(value) + '</div></div>';
  }

  function assignMeta(kind, currentName, checked, scene) {
    if (checked) {
      if (kind === 'other') return '将从「' + currentName + '」改用本产品';
      if (kind === 'self') return '继续使用本产品';
      return '指定后，该应用的' + scene + '使用本产品';
    }
    if (kind === 'self') return '取消后，该应用的' + scene + '暂时不收款';
    if (kind === 'other') return '当前使用「' + currentName + '」';
    return '当前未指定';
  }

  function paintAssignMeta(scene) {
    document.querySelectorAll('.pr-assign__row').forEach(function (row) {
      var box = row.querySelector('input');
      var meta = row.querySelector('.pr-assign__meta');
      if (!box || !meta) return;
      meta.textContent = assignMeta(box.getAttribute('data-kind'), box.getAttribute('data-current') || '', box.checked, scene);
    });
  }

  function bump(row) {
    row.version = (Number(row.version) || 1) + 1;
    row.effectiveAt = nowText();
    row.modifier = '管理员';
  }

  function sceneOf(product) {
    return product && product.payChannel === '支付宝' ? '支付宝支付' : '微信支付';
  }

  function appsFor(product) {
    var scene = sceneOf(product);
    return APPS.filter(function (app) {
      return app.scenes.indexOf(scene) >= 0;
    });
  }

  function filteredProducts(data) {
    return data.products.filter(function (product) {
      var view = viewOf(data, product);
      if (query.channel && view.channel.id !== query.channel) return false;
      if (query.payChannel && product.payChannel !== query.payChannel) return false;
      if (query.enabled === 'on' && !product.enabled) return false;
      if (query.enabled === 'off' && product.enabled) return false;
      var text = query.keyword ? String(query.keyword).trim() : '';
      if (!text) return true;
      var blob = [product.id, product.name, view.merchant.merchantNo, view.merchant.company].join(' ');
      return blob.indexOf(text) >= 0;
    });
  }

  function renderFilter(data) {
    var form = document.getElementById('prFilter');
    form.innerHTML =
      field('支付产品:', '<input id="qKeyword" placeholder="产品、商户号、公司" value="' + esc(query.keyword || '') + '">') +
      field('通道:', '<select id="qChannel"><option value="">全部</option>' + data.channels.map(function (row) {
        return '<option value="' + esc(row.id) + '"' + (query.channel === row.id ? ' selected' : '') + '>' + esc(row.name) + '</option>';
      }).join('') + '</select>') +
      field('支付渠道:', '<select id="qPay"><option value="">全部</option><option value="微信"' + (query.payChannel === '微信' ? ' selected' : '') + '>微信</option><option value="支付宝"' + (query.payChannel === '支付宝' ? ' selected' : '') + '>支付宝</option></select>') +
      field('启用状态:', '<select id="qEnabled"><option value="">全部</option><option value="on"' + (query.enabled === 'on' ? ' selected' : '') + '>启用</option><option value="off"' + (query.enabled === 'off' ? ' selected' : '') + '>停用</option></select>') +
      field('用于应用:', '<select id="qApp"><option value="">全部</option>' + APPS.map(function (app) {
        return '<option value="' + esc(app.name) + '"' + (query.app === app.name ? ' selected' : '') + '>' + esc(app.name) + '</option>';
      }).join('') + '</select>') +
      '<div class="form-actions"><button type="button" class="btn btn-secondary" id="qReset">重置</button><button type="button" class="btn btn-primary" id="qSearch">查询</button></div>';
    document.getElementById('qSearch').addEventListener('click', function () {
      query.keyword = (document.getElementById('qKeyword') || {}).value || '';
      query.channel = (document.getElementById('qChannel') || {}).value || '';
      query.payChannel = (document.getElementById('qPay') || {}).value || '';
      query.enabled = (document.getElementById('qEnabled') || {}).value || '';
      query.app = (document.getElementById('qApp') || {}).value || '';
      render();
    });
    document.getElementById('qReset').addEventListener('click', function () {
      query = {};
      render();
    });
  }

  function routeOf(data, app, scene) {
    var found = null;
    (data.routes || []).forEach(function (route) {
      if (route.app === app && route.scene === scene) found = route;
    });
    return found;
  }

  function productUsable(data, product) {
    var view = viewOf(data, product);
    return !!(product.enabled && view.merchant.enabled && view.channel.enabled);
  }

  function usedApps(data, product) {
    var scene = sceneOf(product);
    var names = [];
    appsFor(product).forEach(function (app) {
      var route = routeOf(data, app.name, scene);
      if (route && route.productId === product.id) names.push(app.name);
    });
    return names;
  }

  function missingScenes(data) {
    var missing = [];
    APPS.forEach(function (app) {
      app.scenes.forEach(function (scene) {
        var route = routeOf(data, app.name, scene);
        var product = route && productOf(data, route.productId);
        if (!product || !productUsable(data, product)) missing.push(app.name + ' ' + scene);
      });
    });
    return missing;
  }

  function renderTable(data) {
    document.getElementById('prHead').innerHTML =
      '<tr><th>序号</th><th>通道</th><th>商户号</th><th>所属公司</th><th>支付产品</th><th>支付渠道</th><th>费率</th><th>启用状态</th><th>用于应用</th><th>操作</th></tr>';
    var rows = filteredProducts(data).filter(function (product) {
      if (!query.app) return true;
      return usedApps(data, product).indexOf(query.app) >= 0;
    });
    document.getElementById('prBody').innerHTML = rows.map(function (product, index) {
      var view = viewOf(data, product);
      var usable = productUsable(data, product);
      var apps = usedApps(data, product);
      return '<tr>' +
        '<td>' + (index + 1) + '</td>' +
        '<td>' + esc(view.channel.name || '—') + '</td>' +
        '<td>' + esc(view.merchant.merchantNo || '—') + '</td>' +
        '<td>' + esc(view.merchant.company || '—') + '</td>' +
        '<td>' + esc(product.name) + '</td>' +
        '<td>' + esc(product.payChannel) + '</td>' +
        '<td>' + esc(rateText(product.rate)) + '</td>' +
        '<td>' + (usable ? statusHtml(true) : '<span class="pr-st is-off">停用，不再取值</span>') + '</td>' +
        '<td>' + esc(apps.length ? apps.join('、') : '—') + '</td>' +
        '<td><a href="#" data-pr-toggle="' + esc(product.id) + '">' + (usable ? '停用' : '启用') + '</a> <a href="#" data-pr-apps="' + esc(product.id) + '">指定应用</a></td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="10">没有支付产品</td></tr>';
    var missing = missingScenes(data);
    document.getElementById('prCount').textContent = '共 ' + rows.length + ' 条。同一应用、同一支付场景只启用一条。' +
      (missing.length ? '未在用启用产品：' + missing.join('、') + '。' : '');
  }

  function render() {
    var data = load();
    renderFilter(data);
    renderTable(data);
  }

  function fixedSnapshot(data, refId) {
    var product = productOf(data, refId) || {};
    var view = product.merchantId ? viewOf(data, product) : { channel: {}, merchant: {} };
    return {
      channel: view.channel.name || '—',
      merchantNo: view.merchant.merchantNo || '—',
      company: view.merchant.company || '—',
      product: product.name || '—',
      pay: product.payChannel || '—',
      rate: product.id ? rateText(product.rate) : '—'
    };
  }

  function saveApps(productId, chosen) {
    var data = load();
    var product = productOf(data, productId);
    if (!product) return false;
    var scene = sceneOf(product);
    var changed = false;
    appsFor(product).forEach(function (app) {
      var route = routeOf(data, app.name, scene);
      if (!route) return;
      var want = !!chosen[app.name];
      if (want && route.productId !== productId) {
        route.productId = productId;
        route.enabled = true;
        bump(route);
        changed = true;
      } else if (!want && route.productId === productId) {
        route.productId = '';
        bump(route);
        changed = true;
      }
    });
    if (!changed) {
      toast('应用没有变化');
      return false;
    }
    save(data);
    render();
    toast('已更新「' + product.name + '」用于的应用', 'success');
    return true;
  }

  function openApps(productId) {
    var data = load();
    var product = productOf(data, productId);
    if (!product) return;
    var snap = fixedSnapshot(data, productId);
    var scene = sceneOf(product);
    var checks = appsFor(product).map(function (app) {
      var route = routeOf(data, app.name, scene);
      var current = route && productOf(data, route.productId);
      var kind = !current ? 'none' : (current.id === product.id ? 'self' : 'other');
      return '<label class="pr-assign__row">' +
        '<input type="checkbox" name="fApp" value="' + esc(app.name) + '"' +
          (kind === 'self' ? ' checked' : '') +
          ' data-kind="' + kind + '" data-current="' + esc(current ? current.name : '') + '">' +
        '<span class="pr-assign__main"><span class="pr-assign__name">' + esc(app.name) + '</span><span class="pr-assign__meta"></span></span>' +
      '</label>';
    }).join('');
    var warn = productUsable(data, product)
      ? ''
      : '<p class="pr-assign-warn">这条产品已停用，指定了也不会取值。启用后才按这里收款。</p>';
    openDialog('指定应用',
      '<div class="pr-info">' +
        infoCell('支付产品', snap.product, true) +
        infoCell('通道', snap.channel) +
        infoCell('商户号', snap.merchantNo) +
        infoCell('所属公司', snap.company) +
        infoCell('支付渠道', snap.pay) +
        infoCell('费率', snap.rate) +
      '</div>' +
      warn +
      '<div class="mdm-biz-tip" role="note">同一应用的<strong>' + esc(scene) + '</strong>只启用一条。勾选后改用本产品；取消勾选后，该应用这个场景暂时不收款。</div>' +
      '<div class="pr-assign-title">用于应用</div>' +
      '<div class="pr-assign">' + checks + '</div>',
      function () {
        var chosen = {};
        document.querySelectorAll('input[name="fApp"]:checked').forEach(function (box) {
          chosen[box.value] = true;
        });
        return saveApps(product.id, chosen);
      }
    );
    paintAssignMeta(scene);
    document.querySelectorAll('.pr-assign__row input').forEach(function (box) {
      box.addEventListener('change', function () {
        paintAssignMeta(scene);
      });
    });
  }

  document.getElementById('prBody').addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    var data = load();
    if (link.hasAttribute('data-pr-toggle')) {
      var product = productOf(data, link.getAttribute('data-pr-toggle'));
      if (!product) return;
      var view = viewOf(data, product);
      var turnOn = !productUsable(data, product);
      product.enabled = turnOn;
      if (turnOn) {
        if (view.merchant) view.merchant.enabled = true;
        if (view.channel) view.channel.enabled = true;
      }
      bump(product);
      save(data);
      render();
      toast(turnOn ? '已启用，重新取这条支付产品的参数值' : '已停用，不再取这条支付产品的参数值', 'success');
      return;
    }
    if (link.hasAttribute('data-pr-apps')) openApps(link.getAttribute('data-pr-apps'));
  });

  render();
})();
