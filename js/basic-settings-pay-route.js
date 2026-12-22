/**
 * 基础设置 · 支付路由配置。
 * 支付产品就是收单，挂在渠道商户号下。通道、商户号、支付产品、支付渠道、费率本页不能改。
 * 两张表：支付产品只做停用/启用；应用配置同一张表列出生产、UAT、DEV。
 * 应用配置列：环境、应用、支付渠道、支付产品、通道、商户号、费率、状态、操作（配置/修改、停用）。
 * 支付产品被生产使用后，不能再配给 UAT、DEV；被 UAT 或 DEV 使用后，不能再配给生产。停用不放开这条产品。
 * 未配置不能启用。停用或未配置时 C 端不展示该支付方式。C 端按生产环境的配置展示。
 * 哪条产品拉起支付，钱进这条产品所挂商户号的延迟户。
 * 停用、启用先二次确认。产品仍被启用中的应用配置使用时不能停用，需先停用对应应用配置。
 * 确认后的停用、启用和配置产品写入本页操作日志。
 */
(function (global) {
  var KEY = 'lf_pay_route_proto_v1';
  var SCENE_POLICY = '20261216-product-is-acquiring';
  var ENVS = ['生产', 'UAT', 'DEV'];
  var APPS = [
    { name: '丰银宝app', scenes: ['支付宝支付', '微信支付'] },
    { name: '冷丰特选app', scenes: ['支付宝支付', '微信支付'] },
    { name: '冷丰特选小程序', scenes: ['微信支付'] }
  ];
  var query = {};
  var appQuery = {};

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function nowText() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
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
      routes: seedRoutes(),
      logs: [],
      scenePolicy: SCENE_POLICY
    };
  }

  function seedRoutes() {
    var bound = [
      { id: 'R1002', app: '丰银宝app', scene: '支付宝支付', productId: 'P1004' },
      { id: 'R1003', app: '丰银宝app', scene: '微信支付', productId: 'P1002' },
      { id: 'R1005', app: '冷丰特选app', scene: '支付宝支付', productId: 'P1003' },
      { id: 'R1006', app: '冷丰特选app', scene: '微信支付', productId: 'P1001' },
      { id: 'R1008', app: '冷丰特选小程序', scene: '微信支付', productId: 'P2001' }
    ].map(function (row) {
      return {
        id: row.id,
        env: '生产',
        app: row.app,
        scene: row.scene,
        productId: row.productId,
        sceneOn: true,
        effectiveAt: '2025-12-12 18:00',
        version: 1,
        modifier: '—'
      };
    });
    var n = 2000;
    ['UAT', 'DEV'].forEach(function (env) {
      APPS.forEach(function (app) {
        app.scenes.forEach(function (scene) {
          n += 1;
          bound.push({
            id: 'R' + n,
            env: env,
            app: app.name,
            scene: scene,
            productId: '',
            sceneOn: false,
            effectiveAt: '2025-12-12 18:00',
            version: 1,
            modifier: '—'
          });
        });
      });
    });
    return bound;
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
    return { product: product, merchant: merchant, channel: channel };
  }

  function sceneOf(product) {
    return product && product.payChannel === '支付宝' ? '支付宝支付' : '微信支付';
  }

  function payChannelOfScene(scene) {
    return scene === '支付宝支付' ? '支付宝' : '微信';
  }

  function routeState(route) {
    if (!route || !route.productId) return 'empty';
    return route.sceneOn === false ? 'off' : 'on';
  }

  function activeUses(data, productId) {
    return (data.routes || []).filter(function (route) {
      return route.productId === productId && route.sceneOn !== false;
    });
  }

  function activeUseText(routes) {
    return routes.map(function (route) {
      return (route.env || '生产') + '的' + route.app + '的' + payChannelOfScene(route.scene);
    }).join('、');
  }

  function routeOf(data, env, app, scene) {
    var found = null;
    (data.routes || []).forEach(function (route) {
      if ((route.env || '生产') === env && route.app === app && route.scene === scene) found = route;
    });
    return found;
  }

  function usageSide(data, productId) {
    var side = '';
    (data.routes || []).forEach(function (route) {
      if (!route.productId || route.productId !== productId) return;
      var next = (route.env || '生产') === '生产' ? 'prod' : 'other';
      if (!side) side = next;
      else if (side !== next) side = 'both';
    });
    return side;
  }

  function otherSameEnvUses(data, productId, env, app, scene) {
    return (data.routes || []).filter(function (route) {
      return route.productId === productId && (route.env || '生产') === env && !(route.app === app && route.scene === scene);
    });
  }

  function blockReason(data, productId, env) {
    var side = usageSide(data, productId);
    var want = env === '生产' ? 'prod' : 'other';
    if (!side || side === want) return '';
    return want === 'prod'
      ? '已用于 UAT 或 DEV，不能再配给生产'
      : '已用于生产，不能再配给 UAT、DEV';
  }

  function productUsable(data, product) {
    if (!product) return false;
    var view = viewOf(data, product);
    return !!(product.enabled && view.merchant.enabled && view.channel.enabled);
  }

  function showScene(data, app, scene) {
    var route = routeOf(data, '生产', app, scene);
    if (!route || route.sceneOn === false) return false;
    return productUsable(data, productOf(data, route.productId));
  }

  function applyScenePolicy(data) {
    var preset = seed().routes;
    if (data.scenePolicy === SCENE_POLICY) {
      var added = false;
      preset.forEach(function (row) {
        var found = (data.routes || []).some(function (route) {
          return route.app === row.app && route.scene === row.scene && (route.env || '生产') === (row.env || '生产');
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

  function ensureScenes(data) {
    var changed = false;
    if (!data.logs) {
      data.logs = [];
      changed = true;
    }
    (data.routes || []).forEach(function (route) {
      if (!route.env) {
        route.env = '生产';
        changed = true;
      }
    });
    ENVS.forEach(function (env) {
      APPS.forEach(function (app) {
        app.scenes.forEach(function (scene) {
          var route = routeOf(data, env, app.name, scene);
          if (!route) {
            data.routes.push({
              id: nextId(data.routes, 'R'),
              env: env,
              app: app.name,
              scene: scene,
              productId: '',
              sceneOn: false,
              effectiveAt: nowText(),
              version: 1,
              modifier: '—'
            });
            changed = true;
          } else if (route.sceneOn == null) {
            route.sceneOn = !!route.productId;
            changed = true;
          }
        });
      });
    });
    return changed;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (!data || !data.channels || !data.merchants || !data.products || !data.routes) data = seed();
      var dirty = applyScenePolicy(data);
      if (ensureScenes(data)) dirty = true;
      if (dirty) save(data);
      return data;
    } catch (err) {
      return seed();
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function bump(row) {
    row.version = (Number(row.version) || 1) + 1;
    row.effectiveAt = nowText();
    row.modifier = '管理员';
  }

  function addLog(data, content) {
    data.logs = data.logs || [];
    data.logs.unshift({
      id: nextId(data.logs, 'L'),
      time: nowText(),
      operator: '管理员',
      content: content,
      result: '成功'
    });
  }

  function rateText(rate) {
    var num = String(rate == null ? '' : rate).replace(/%/g, '');
    if (!num) return '—';
    return num + '%';
  }

  function statusHtml(on, onText, offText) {
    return on
      ? '<span class="pr-st is-on">' + esc(onText || '启用') + '</span>'
      : '<span class="pr-st is-off">' + esc(offText || '停用') + '</span>';
  }

  function toast(message, type) {
    if (typeof showToast === 'function') showToast(message, type || 'error');
  }

  function productName(data, id) {
    var product = productOf(data, id);
    return product ? product.name : '未指定';
  }

  global.LfPayRoute = {
    showScene: function (app, scene) {
      return showScene(load(), app, scene);
    }
  };

  if (!document.getElementById('prBody')) return;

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
      node.addEventListener('click', function () {
        closeDialog();
      });
    });
    document.getElementById('prOk').addEventListener('click', function () {
      if (onOk() !== false) closeDialog();
    });
  }

  function confirmDialog(message, onOk) {
    var mask = document.getElementById('prMask');
    mask.innerHTML =
      '<div class="erp-modal-backdrop mdm-people-warm-confirm-backdrop" data-pr-close="1">' +
        '<div class="erp-modal erp-modal--confirm" role="dialog" aria-modal="true" aria-label="温馨提示">' +
          '<div class="erp-modal__header">' +
            '<h2 class="erp-modal__title">温馨提示</h2>' +
            '<div class="erp-modal__header-actions">' +
              '<button type="button" class="erp-modal__header-btn" data-pr-close="1" aria-label="关闭">&times;</button>' +
            '</div>' +
          '</div>' +
          '<div class="erp-modal__body">' +
            '<div class="erp-modal-confirm__row">' +
              '<div class="erp-modal-confirm__icon">!</div>' +
              '<div class="erp-modal-confirm__msg">' + esc(message) + '</div>' +
            '</div>' +
          '</div>' +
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
      node.addEventListener('click', function () {
        closeDialog();
      });
    });
    document.getElementById('prOk').addEventListener('click', function () {
      closeDialog();
      onOk();
    });
  }

  function alertDialog(message) {
    var mask = document.getElementById('prMask');
    mask.innerHTML =
      '<div class="erp-modal-backdrop mdm-people-warm-confirm-backdrop" data-pr-close="1">' +
        '<div class="erp-modal erp-modal--confirm" role="dialog" aria-modal="true" aria-label="温馨提示">' +
          '<div class="erp-modal__header">' +
            '<h2 class="erp-modal__title">温馨提示</h2>' +
            '<div class="erp-modal__header-actions">' +
              '<button type="button" class="erp-modal__header-btn" data-pr-close="1" aria-label="关闭">&times;</button>' +
            '</div>' +
          '</div>' +
          '<div class="erp-modal__body">' +
            '<div class="erp-modal-confirm__row">' +
              '<div class="erp-modal-confirm__icon">!</div>' +
              '<div class="erp-modal-confirm__msg">' + esc(message) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="erp-modal__footer">' +
            '<button type="button" class="erp-btn erp-btn--primary" data-pr-close="1">知道了</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    mask.querySelector('.erp-modal').addEventListener('click', function (event) {
      event.stopPropagation();
    });
    mask.querySelectorAll('[data-pr-close]').forEach(function (node) {
      node.addEventListener('click', function () {
        closeDialog();
      });
    });
  }

  function field(label, control) {
    return '<div class="form-group"><label>' + label + '</label>' + control + '</div>';
  }

  function infoCell(label, value, wide) {
    return '<div class="pr-info__cell' + (wide ? ' pr-info__cell--wide' : '') + '"><div class="pr-info__k">' + esc(label) + '</div><div class="pr-info__v">' + esc(value) + '</div></div>';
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

  function sceneRows() {
    var rows = [];
    ENVS.forEach(function (env) {
      APPS.forEach(function (app) {
        app.scenes.forEach(function (scene) {
          rows.push({ env: env, app: app.name, scene: scene });
        });
      });
    });
    return rows.filter(function (row) {
      if (appQuery.env && row.env !== appQuery.env) return false;
      if (appQuery.app && row.app !== appQuery.app) return false;
      if (appQuery.payChannel && payChannelOfScene(row.scene) !== appQuery.payChannel) return false;
      return true;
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
      field('状态:', '<select id="qEnabled"><option value="">全部</option><option value="on"' + (query.enabled === 'on' ? ' selected' : '') + '>启用</option><option value="off"' + (query.enabled === 'off' ? ' selected' : '') + '>停用</option></select>') +
      '<div class="form-actions"><button type="button" class="btn btn-secondary" id="qReset">重置</button><button type="button" class="btn btn-primary" id="qSearch">查询</button></div>';
    document.getElementById('qSearch').addEventListener('click', function () {
      query.keyword = (document.getElementById('qKeyword') || {}).value || '';
      query.channel = (document.getElementById('qChannel') || {}).value || '';
      query.payChannel = (document.getElementById('qPay') || {}).value || '';
      query.enabled = (document.getElementById('qEnabled') || {}).value || '';
      render();
    });
    document.getElementById('qReset').addEventListener('click', function () {
      query = {};
      render();
    });
  }

  function renderAppFilter() {
    var form = document.getElementById('prAppFilter');
    form.innerHTML =
      field('环境:', '<select id="qEnv"><option value="">全部</option>' + ENVS.map(function (env) {
        return '<option value="' + esc(env) + '"' + (appQuery.env === env ? ' selected' : '') + '>' + esc(env) + '</option>';
      }).join('') + '</select>') +
      field('应用:', '<select id="qApp"><option value="">全部</option>' + APPS.map(function (app) {
        return '<option value="' + esc(app.name) + '"' + (appQuery.app === app.name ? ' selected' : '') + '>' + esc(app.name) + '</option>';
      }).join('') + '</select>') +
      field('支付渠道:', '<select id="qPayChannel"><option value="">全部</option><option value="支付宝"' + (appQuery.payChannel === '支付宝' ? ' selected' : '') + '>支付宝</option><option value="微信"' + (appQuery.payChannel === '微信' ? ' selected' : '') + '>微信</option></select>') +
      field('状态:', '<select id="qStatus"><option value="">全部</option><option value="on"' + (appQuery.status === 'on' ? ' selected' : '') + '>启用</option><option value="off"' + (appQuery.status === 'off' ? ' selected' : '') + '>停用</option><option value="empty"' + (appQuery.status === 'empty' ? ' selected' : '') + '>未配置</option></select>') +
      '<div class="form-actions"><button type="button" class="btn btn-secondary" id="qAppReset">重置</button><button type="button" class="btn btn-primary" id="qAppSearch">查询</button></div>';
    document.getElementById('qAppSearch').addEventListener('click', function () {
      appQuery.env = (document.getElementById('qEnv') || {}).value || '';
      appQuery.app = (document.getElementById('qApp') || {}).value || '';
      appQuery.payChannel = (document.getElementById('qPayChannel') || {}).value || '';
      appQuery.status = (document.getElementById('qStatus') || {}).value || '';
      render();
    });
    document.getElementById('qAppReset').addEventListener('click', function () {
      appQuery = {};
      render();
    });
  }

  function renderProducts(data) {
    document.getElementById('prHead').innerHTML =
      '<tr><th>序号</th><th>通道</th><th>商户号</th><th>所属公司</th><th>支付产品</th><th>支付渠道</th><th>费率</th><th>状态</th><th>操作</th></tr>';
    var rows = filteredProducts(data);
    document.getElementById('prBody').innerHTML = rows.map(function (product, index) {
      var view = viewOf(data, product);
      var usable = productUsable(data, product);
      return '<tr>' +
        '<td>' + (index + 1) + '</td>' +
        '<td>' + esc(view.channel.name || '—') + '</td>' +
        '<td>' + esc(view.merchant.merchantNo || '—') + '</td>' +
        '<td>' + esc(view.merchant.company || '—') + '</td>' +
        '<td>' + esc(product.name) + '</td>' +
        '<td>' + esc(product.payChannel) + '</td>' +
        '<td>' + esc(rateText(product.rate)) + '</td>' +
        '<td>' + (usable ? statusHtml(true) : statusHtml(false)) + '</td>' +
        '<td><a href="#" data-pr-toggle="' + esc(product.id) + '">' + (usable ? '停用' : '启用') + '</a></td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="9">没有支付产品</td></tr>';
    document.getElementById('prCount').textContent = '共 ' + rows.length + ' 条。停用后不再取这条产品的参数值。';
  }

  function renderApps(data) {
    document.getElementById('prAppHead').innerHTML =
      '<tr><th>环境</th><th>应用</th><th>支付渠道</th><th>支付产品</th><th>通道</th><th>商户号</th><th>费率</th><th>状态</th><th>操作</th></tr>';
    var rows = sceneRows().filter(function (row) {
      if (!appQuery.status) return true;
      var route = routeOf(data, row.env, row.app, row.scene);
      return routeState(route) === appQuery.status;
    });
    var envSpan = [];
    var cursor = 0;
    while (cursor < rows.length) {
      var span = 1;
      while (cursor + span < rows.length && rows[cursor + span].env === rows[cursor].env) span += 1;
      envSpan[cursor] = span;
      cursor += span;
    }
    document.getElementById('prAppBody').innerHTML = rows.map(function (row, index) {
      var route = routeOf(data, row.env, row.app, row.scene) || { env: row.env, app: row.app, scene: row.scene, productId: '', sceneOn: false };
      var product = productOf(data, route.productId);
      var view = product ? viewOf(data, product) : { merchant: {}, channel: {} };
      var state = routeState(route);
      var statusCell = state === 'on'
        ? statusHtml(true, '启用')
        : statusHtml(false, '', state === 'empty' ? '未配置' : '停用');
      var toggle = state === 'empty'
        ? '<span class="pr-op-disabled" title="未配置，不能启用">启用</span>'
        : '<a href="#" data-pr-scene-toggle="' + esc(row.app) + '" data-pr-scene="' + esc(row.scene) + '" data-pr-env="' + esc(row.env) + '">' + (state === 'on' ? '停用' : '启用') + '</a>';
      var envCell = envSpan[index]
        ? '<td class="pr-env-cell" rowspan="' + envSpan[index] + '">' + esc(row.env) + '</td>'
        : '';
      return '<tr>' +
        envCell +
        '<td>' + esc(row.app) + '</td>' +
        '<td>' + esc(payChannelOfScene(row.scene)) + '</td>' +
        '<td>' + esc(product ? product.name : '—') + '</td>' +
        '<td>' + esc(product ? (view.channel.name || '—') : '—') + '</td>' +
        '<td>' + esc(product ? (view.merchant.merchantNo || '—') : '—') + '</td>' +
        '<td>' + esc(product ? rateText(product.rate) : '—') + '</td>' +
        '<td>' + statusCell + '</td>' +
        '<td><a href="#" data-pr-pick="' + esc(row.app) + '" data-pr-scene="' + esc(row.scene) + '" data-pr-env="' + esc(row.env) + '">' + (state === 'empty' ? '配置' : '修改') + '</a> ' + toggle + '</td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="9">没有应用配置</td></tr>';
    document.getElementById('prAppCount').textContent = '共 ' + rows.length + ' 条。同一环境里，一条产品可以配给多个应用。已用于生产的产品不能再配给 UAT、DEV。停用或未配置时，C端不展示该支付方式。';
  }

  function render() {
    var data = load();
    renderFilter(data);
    renderProducts(data);
    renderAppFilter();
    renderApps(data);
  }

  function savePick(env, app, scene, productId) {
    var data = load();
    var route = routeOf(data, env, app, scene);
    if (!route) return false;
    var channelName = payChannelOfScene(scene);
    var before = productName(data, route.productId);
    var wasEmpty = !route.productId;
    var next = productId || '';
    if ((route.productId || '') === next) {
      toast('产品没有变化');
      return false;
    }
    var blocked = next ? blockReason(data, next, env) : '';
    if (blocked && next !== (route.productId || '')) {
      toast(blocked);
      return false;
    }
    route.productId = next;
    if (!next) route.sceneOn = false;
    else if (wasEmpty) route.sceneOn = true;
    bump(route);
    var after = productName(data, next);
    addLog(data, next
      ? (wasEmpty ? '为' : '将') + env + '的' + app + '的' + channelName + (wasEmpty ? '配置为「' + after + '」' : '从「' + before + '」改为「' + after + '」')
      : '取消' + env + '的' + app + '的' + channelName + '所用产品，改为未配置');
    save(data);
    render();
    toast(next ? '已' + (wasEmpty ? '配置' : '修改') + env + '的' + app + '的' + channelName : '已改为未配置，不能启用', 'success');
    return true;
  }

  function openPick(env, app, scene) {
    var data = load();
    var route = routeOf(data, env, app, scene);
    var currentId = route && route.productId ? route.productId : '';
    var products = data.products.filter(function (product) {
      return sceneOf(product) === scene;
    });
    var rows = products.map(function (product) {
      var view = viewOf(data, product);
      var meta = (view.channel.name || '—') + ' · ' + (view.merchant.merchantNo || '—') + ' · ' + rateText(product.rate);
      var reason = blockReason(data, product.id, env);
      var others = otherSameEnvUses(data, product.id, env, app, scene);
      if (!productUsable(data, product)) meta += ' · 已停用，指定后 C 端仍不展示';
      if (reason) meta += ' · ' + reason;
      else if (others.length) meta += ' · 本环境已用于' + others.map(function (route) {
        return route.app + '的' + payChannelOfScene(route.scene);
      }).join('、') + '，可以同时配给本应用';
      var locked = !!reason && product.id !== currentId;
      return '<label class="pr-assign__row' + (locked ? ' is-locked' : '') + '"><input type="radio" name="fProduct" value="' + esc(product.id) + '"' + (product.id === currentId ? ' checked' : '') + (locked ? ' disabled' : '') + '>' +
        '<span class="pr-assign__main"><span class="pr-assign__name">' + esc(product.name) + '</span><span class="pr-assign__meta">' + esc(meta) + '</span></span></label>';
    }).join('');
    openDialog(currentId ? '修改' : '配置',
      '<div class="pr-info">' + infoCell('环境', env) + infoCell('应用', app, true) + infoCell('支付渠道', payChannelOfScene(scene)) + '</div>' +
      '<div class="mdm-biz-tip" role="note">同一环境里，一条产品可以配给多个应用。同一应用的<strong>' + esc(payChannelOfScene(scene)) + '</strong>只使用一条。已用于生产的产品不能再配给 UAT、DEV。</div>' +
      '<div class="pr-assign-title">支付产品</div><div class="pr-assign">' + rows + '</div>',
      function () {
        var picked = document.querySelector('input[name="fProduct"]:checked');
        if (!picked || !picked.value || picked.disabled) {
          toast('请选择支付产品');
          return false;
        }
        return savePick(env, app, scene, picked.value);
      }
    );
  }

  function openLog() {
    var data = load();
    var host = document.getElementById('prLog');
    var rows = (data.logs || []).map(function (row) {
      return '<tr><td>' + esc(row.time) + '</td><td>' + esc(row.content) + '</td><td>' + esc(row.operator) + '</td><td>' + esc(row.result) + '</td></tr>';
    }).join('');
    host.innerHTML =
      '<div class="pr-log">' +
        '<div class="pr-log__mask" data-pr-log-close="1"></div>' +
        '<aside class="pr-log__panel" role="dialog" aria-label="操作日志">' +
          '<div class="pr-log__header"><h2>操作日志</h2><button type="button" class="erp-modal__header-btn" data-pr-log-close="1" aria-label="关闭">&times;</button></div>' +
          '<div class="pr-log__body">' +
            (rows
              ? '<table class="table"><thead><tr><th>操作时间</th><th>操作内容</th><th>操作人</th><th>结果</th></tr></thead><tbody>' + rows + '</tbody></table>'
              : '<p class="pr-note">还没有操作记录。</p>') +
          '</div>' +
        '</aside>' +
      '</div>';
    host.querySelectorAll('[data-pr-log-close]').forEach(function (node) {
      node.addEventListener('click', function (event) {
        if (event.currentTarget === node) host.innerHTML = '';
      });
    });
  }

  document.getElementById('prBody').addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link || !link.hasAttribute('data-pr-toggle')) return;
    event.preventDefault();
    var productId = link.getAttribute('data-pr-toggle');
    var data = load();
    var product = productOf(data, productId);
    if (!product) return;
    var turnOn = !productUsable(data, product);
    if (!turnOn) {
      var uses = activeUses(data, productId);
      if (uses.length) {
        alertDialog('支付产品「' + product.name + '」正被' + activeUseText(uses) + '使用，请先停用对应的应用配置。');
        return;
      }
    }
    confirmDialog(
      turnOn
        ? '确定启用支付产品「' + product.name + '」？'
        : '确定停用支付产品「' + product.name + '」？停用后不再取这条的参数值。',
      function () {
        var latest = load();
        var row = productOf(latest, productId);
        if (!row) return;
        var still = !turnOn ? activeUses(latest, productId) : [];
        if (still.length) {
          alertDialog('支付产品「' + row.name + '」正被' + activeUseText(still) + '使用，请先停用对应的应用配置。');
          return;
        }
        var view = viewOf(latest, row);
        row.enabled = turnOn;
        if (turnOn) {
          if (view.merchant) view.merchant.enabled = true;
          if (view.channel) view.channel.enabled = true;
        }
        bump(row);
        addLog(latest, (turnOn ? '启用' : '停用') + '支付产品「' + row.name + '」，' + (turnOn ? '重新取这条的参数值' : '不再取这条的参数值'));
        save(latest);
        render();
        toast(turnOn ? '已启用，重新取这条支付产品的参数值' : '已停用，不再取这条支付产品的参数值', 'success');
      }
    );
  });

  document.getElementById('prAppBody').addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    var env = link.getAttribute('data-pr-env') || '生产';
    var app = link.getAttribute('data-pr-pick') || link.getAttribute('data-pr-scene-toggle');
    var scene = link.getAttribute('data-pr-scene');
    if (link.hasAttribute('data-pr-pick')) {
      openPick(env, app, scene);
      return;
    }
    if (!link.hasAttribute('data-pr-scene-toggle')) return;
    var data = load();
    var route = routeOf(data, env, app, scene);
    if (!route) return;
    if (!route.productId) {
      toast('未配置，不能启用');
      return;
    }
    var channelName = payChannelOfScene(scene);
    var turnOn = route.sceneOn === false;
    confirmDialog(
      turnOn
        ? '确定启用' + env + '的' + app + '的' + channelName + '？'
        : '确定停用' + env + '的' + app + '的' + channelName + '？停用后 C 端不展示该支付方式。',
      function () {
        var latest = load();
        var current = routeOf(latest, env, app, scene);
        if (!current || !current.productId) {
          toast('未配置，不能启用');
          return;
        }
        current.sceneOn = turnOn;
        bump(current);
        addLog(latest, (turnOn ? '启用' : '停用') + env + '的' + app + '的' + channelName);
        save(latest);
        render();
        toast(turnOn ? '已启用' : '已停用', 'success');
      }
    );
  });

  document.querySelector('.content-tabs').addEventListener('click', function (event) {
    var btn = event.target.closest('[data-pr-tab]');
    if (!btn) return;
    var name = btn.getAttribute('data-pr-tab');
    document.querySelectorAll('[data-pr-panel]').forEach(function (panel) {
      var on = panel.getAttribute('data-pr-panel') === name;
      panel.hidden = !on;
    });
    document.querySelectorAll('[data-pr-tab]').forEach(function (tab) {
      var on = tab === btn;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  });

  document.getElementById('prLogBtn').addEventListener('click', openLog);
  render();
})(window);
