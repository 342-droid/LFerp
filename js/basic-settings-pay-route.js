/**
 * 基础设置 · 支付路由配置。
 * 只维护本页自己的配置，不改订单、结算、策略里已经在用的通道和支付渠道。
 * 产品编号是最小颗粒。商户号相同也可以有多条产品。
 * 同一条产品可以配给多个应用。同一个应用、同一个支付渠道同时只启用一条。
 */
(function () {
  var KEY = 'lf_pay_route_proto_v1';
  var tab = 'products';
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
        { id: 'R1001', app: '冷丰特选', productId: 'P1001', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' },
        { id: 'R1002', app: '冷丰特选', productId: 'P1004', enabled: true, effectiveAt: '2025-12-12 18:00', version: 1, modifier: '—' }
      ]
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (!data || !data.channels || !data.merchants || !data.products || !data.routes) {
        data = seed();
        localStorage.setItem(KEY, JSON.stringify(data));
      }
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
      '<div class="pr-mask" data-pr-close="1">' +
        '<div class="pr-dialog" role="dialog">' +
          '<h3>' + esc(title) + '</h3>' +
          body +
          '<div class="form-actions">' +
            '<button type="button" class="btn btn-secondary" data-pr-close="1">取消</button>' +
            '<button type="button" class="btn btn-primary" id="prOk">确定</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    mask.querySelectorAll('[data-pr-close]').forEach(function (node) {
      node.addEventListener('click', function (event) {
        if (event.target === node) closeDialog();
      });
    });
    document.getElementById('prOk').addEventListener('click', function () {
      if (onOk() !== false) closeDialog();
    });
  }

  function field(label, control) {
    return '<div class="form-group"><label>' + label + '</label>' + control + '</div>';
  }

  function bump(row) {
    row.version = (Number(row.version) || 1) + 1;
    row.effectiveAt = nowText();
    row.modifier = '管理员';
  }

  function setTab(next) {
    tab = next;
    query = {};
    document.querySelectorAll('[data-pr-tab]').forEach(function (node) {
      node.classList.toggle('is-active', node.getAttribute('data-pr-tab') === tab);
    });
    render();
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
      var blob = [product.id, product.name, view.merchant.merchantNo, view.merchant.currentUser, view.merchant.company].join(' ');
      return blob.indexOf(text) >= 0;
    });
  }

  function renderFilter(data) {
    var form = document.getElementById('prFilter');
    var section = form.closest('.search-section');
    var create = document.getElementById('prCreate');
    if (tab === 'channels') {
      form.innerHTML = '';
      if (section) section.style.display = 'none';
      create.style.display = 'none';
      return;
    }
    if (section) section.style.display = '';
    create.style.display = '';
    if (tab === 'products') {
      create.textContent = '新增支付产品';
      form.innerHTML =
        field('支付产品:', '<input id="qKeyword" placeholder="产品、商户号、公司" value="' + esc(query.keyword || '') + '">') +
        field('通道:', '<select id="qChannel"><option value="">全部</option>' + data.channels.map(function (row) {
          return '<option value="' + esc(row.id) + '"' + (query.channel === row.id ? ' selected' : '') + '>' + esc(row.name) + '</option>';
        }).join('') + '</select>') +
        field('支付渠道:', '<select id="qPay"><option value="">全部</option><option value="微信"' + (query.payChannel === '微信' ? ' selected' : '') + '>微信</option><option value="支付宝"' + (query.payChannel === '支付宝' ? ' selected' : '') + '>支付宝</option></select>') +
        field('启用状态:', '<select id="qEnabled"><option value="">全部</option><option value="on"' + (query.enabled === 'on' ? ' selected' : '') + '>启用</option><option value="off"' + (query.enabled === 'off' ? ' selected' : '') + '>停用</option></select>') +
        '<div class="form-actions"><button type="button" class="btn btn-secondary" id="qReset">重置</button><button type="button" class="btn btn-primary" id="qSearch">查询</button></div>';
    } else if (tab === 'merchants') {
      create.textContent = '新增商户号';
      form.innerHTML =
        field('商户号:', '<input id="qKeyword" placeholder="商户号、公司" value="' + esc(query.keyword || '') + '">') +
        field('通道:', '<select id="qChannel"><option value="">全部</option>' + data.channels.map(function (row) {
          return '<option value="' + esc(row.id) + '"' + (query.channel === row.id ? ' selected' : '') + '>' + esc(row.name) + '</option>';
        }).join('') + '</select>') +
        '<div class="form-actions"><button type="button" class="btn btn-secondary" id="qReset">重置</button><button type="button" class="btn btn-primary" id="qSearch">查询</button></div>';
    } else {
      create.textContent = '配置到应用';
      form.innerHTML =
        field('应用:', '<input id="qKeyword" placeholder="应用名称" value="' + esc(query.keyword || '') + '">') +
        field('支付渠道:', '<select id="qPay"><option value="">全部</option><option value="微信"' + (query.payChannel === '微信' ? ' selected' : '') + '>微信</option><option value="支付宝"' + (query.payChannel === '支付宝' ? ' selected' : '') + '>支付宝</option></select>') +
        '<div class="form-actions"><button type="button" class="btn btn-secondary" id="qReset">重置</button><button type="button" class="btn btn-primary" id="qSearch">查询</button></div>';
    }
    var search = document.getElementById('qSearch');
    var reset = document.getElementById('qReset');
    if (search) search.addEventListener('click', function () {
      query.keyword = (document.getElementById('qKeyword') || {}).value || '';
      query.channel = (document.getElementById('qChannel') || {}).value || '';
      query.payChannel = (document.getElementById('qPay') || {}).value || '';
      query.enabled = (document.getElementById('qEnabled') || {}).value || '';
      render();
    });
    if (reset) reset.addEventListener('click', function () {
      query = {};
      render();
    });
  }

  function renderProducts(data) {
    document.getElementById('prHead').innerHTML =
      '<tr><th>序号</th><th>产品编号</th><th>支付产品</th><th>支付渠道</th><th>费率</th><th>通道</th><th>当前用户</th><th>所属公司</th><th>商户号</th><th>启用状态</th><th>生效时间</th><th>配置版本</th><th>最近修改人</th><th>操作</th></tr>';
    var rows = filteredProducts(data);
    document.getElementById('prBody').innerHTML = rows.map(function (product, index) {
      var view = viewOf(data, product);
      return '<tr>' +
        '<td>' + (index + 1) + '</td>' +
        '<td class="pr-id">' + esc(product.id) + '</td>' +
        '<td>' + esc(product.name) + '</td>' +
        '<td>' + esc(product.payChannel) + '</td>' +
        '<td>' + esc(rateText(product.rate)) + '</td>' +
        '<td>' + esc(view.channel.name || '—') + '</td>' +
        '<td>' + esc(view.merchant.currentUser || '—') + '</td>' +
        '<td>' + esc(view.merchant.company || '—') + '</td>' +
        '<td>' + esc(view.merchant.merchantNo || '—') + '</td>' +
        '<td>' + statusHtml(product.enabled) + '</td>' +
        '<td>' + esc(product.effectiveAt || '—') + '</td>' +
        '<td>' + esc(product.version || 1) + '</td>' +
        '<td>' + esc(product.modifier || '—') + '</td>' +
        '<td><a href="#" data-pr-edit="' + esc(product.id) + '">编辑</a> <a href="#" data-pr-toggle="' + esc(product.id) + '">' + (product.enabled ? '停用' : '启用') + '</a></td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="14">没有支付产品</td></tr>';
    document.getElementById('prCount').textContent = '共 ' + rows.length + ' 条';
  }

  function renderMerchants(data) {
    document.getElementById('prHead').innerHTML =
      '<tr><th>序号</th><th>商户编号</th><th>通道</th><th>商户号</th><th>当前用户</th><th>所属公司</th><th>启用状态</th><th>支付产品</th><th>操作</th></tr>';
    var rows = data.merchants.filter(function (merchant) {
      if (query.channel && merchant.channelId !== query.channel) return false;
      var text = query.keyword ? String(query.keyword).trim() : '';
      if (!text) return true;
      return [merchant.merchantNo, merchant.currentUser, merchant.company, merchant.id].join(' ').indexOf(text) >= 0;
    });
    document.getElementById('prBody').innerHTML = rows.map(function (merchant, index) {
      var channel = channelOf(data, merchant.channelId) || {};
      var count = data.products.filter(function (product) { return product.merchantId === merchant.id; }).length;
      return '<tr>' +
        '<td>' + (index + 1) + '</td>' +
        '<td class="pr-id">' + esc(merchant.id) + '</td>' +
        '<td>' + esc(channel.name || '—') + '</td>' +
        '<td>' + esc(merchant.merchantNo) + '</td>' +
        '<td>' + esc(merchant.currentUser) + '</td>' +
        '<td>' + esc(merchant.company) + '</td>' +
        '<td>' + statusHtml(merchant.enabled) + '</td>' +
        '<td>' + count + '</td>' +
        '<td><a href="#" data-pr-merchant="' + esc(merchant.id) + '">编辑</a></td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="9">没有商户号</td></tr>';
    document.getElementById('prCount').textContent = '共 ' + rows.length + ' 条。同一个通道下，商户号不重复。';
  }

  function renderChannels(data) {
    document.getElementById('prHead').innerHTML =
      '<tr><th>序号</th><th>通道</th><th>启用状态</th><th>商户号</th><th>支付产品</th><th>操作</th></tr>';
    document.getElementById('prBody').innerHTML = data.channels.map(function (channel, index) {
      var merchants = data.merchants.filter(function (row) { return row.channelId === channel.id; });
      var products = data.products.filter(function (product) {
        var merchant = merchantOf(data, product.merchantId);
        return merchant && merchant.channelId === channel.id;
      });
      return '<tr>' +
        '<td>' + (index + 1) + '</td>' +
        '<td>' + esc(channel.name) + '</td>' +
        '<td>' + statusHtml(channel.enabled) + '</td>' +
        '<td>' + merchants.length + '</td>' +
        '<td>' + products.length + '</td>' +
        '<td><a href="#" data-pr-channel="' + esc(channel.id) + '">' + (channel.enabled ? '停用' : '启用') + '</a></td>' +
        '</tr>';
    }).join('');
    document.getElementById('prCount').textContent = '通道固定为汇付、微信，不能新增或改名。';
  }

  function renderRoutes(data) {
    document.getElementById('prHead').innerHTML =
      '<tr><th>序号</th><th>应用</th><th>支付渠道</th><th>产品编号</th><th>支付产品</th><th>费率</th><th>通道</th><th>商户号</th><th>当前用户</th><th>所属公司</th><th>启用状态</th><th>生效时间</th><th>配置版本</th><th>最近修改人</th><th>操作</th></tr>';
    var rows = data.routes.filter(function (route) {
      var product = productOf(data, route.productId);
      if (!product) return false;
      if (query.payChannel && product.payChannel !== query.payChannel) return false;
      var text = query.keyword ? String(query.keyword).trim() : '';
      if (text && String(route.app).indexOf(text) < 0) return false;
      return true;
    });
    document.getElementById('prBody').innerHTML = rows.map(function (route, index) {
      var product = productOf(data, route.productId) || {};
      var view = viewOf(data, product);
      return '<tr>' +
        '<td>' + (index + 1) + '</td>' +
        '<td>' + esc(route.app) + '</td>' +
        '<td>' + esc(product.payChannel || '—') + '</td>' +
        '<td class="pr-id">' + esc(product.id || '—') + '</td>' +
        '<td>' + esc(product.name || '—') + '</td>' +
        '<td>' + esc(rateText(product.rate)) + '</td>' +
        '<td>' + esc(view.channel.name || '—') + '</td>' +
        '<td>' + esc(view.merchant.merchantNo || '—') + '</td>' +
        '<td>' + esc(view.merchant.currentUser || '—') + '</td>' +
        '<td>' + esc(view.merchant.company || '—') + '</td>' +
        '<td>' + statusHtml(route.enabled) + '</td>' +
        '<td>' + esc(route.effectiveAt || '—') + '</td>' +
        '<td>' + esc(route.version || 1) + '</td>' +
        '<td>' + esc(route.modifier || '—') + '</td>' +
        '<td>' + (route.enabled ? '<a href="#" data-pr-switch="' + esc(route.id) + '">切换</a>' : '—') + '</td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="15">还没有配置到应用</td></tr>';
    document.getElementById('prCount').textContent = '共 ' + rows.length + ' 条。同一个应用、同一个支付渠道只启用一条。';
  }

  function render() {
    var data = load();
    renderFilter(data);
    if (tab === 'products') renderProducts(data);
    else if (tab === 'merchants') renderMerchants(data);
    else if (tab === 'channels') renderChannels(data);
    else renderRoutes(data);
  }

  function merchantOptions(data, channelId, selected) {
    return data.merchants.filter(function (merchant) {
      return !channelId || merchant.channelId === channelId;
    }).map(function (merchant) {
      var channel = channelOf(data, merchant.channelId) || {};
      return '<option value="' + esc(merchant.id) + '"' + (merchant.id === selected ? ' selected' : '') + '>' +
        esc((channel.name || '') + ' ' + merchant.merchantNo + ' ' + merchant.company) + '</option>';
    }).join('');
  }

  function productOptions(data, payChannel, selected, excludeId) {
    return data.products.filter(function (product) {
      if (!product.enabled) return false;
      if (excludeId && product.id === excludeId) return false;
      if (payChannel && product.payChannel !== payChannel) return false;
      var view = viewOf(data, product);
      return view.merchant.enabled && view.channel.enabled;
    }).map(function (product) {
      var view = viewOf(data, product);
      return '<option value="' + esc(product.id) + '"' + (product.id === selected ? ' selected' : '') + '>' +
        esc(product.id + ' ' + product.name + ' / ' + (view.channel.name || '') + ' / ' + (view.merchant.merchantNo || '')) + '</option>';
    }).join('');
  }

  function openProduct(id) {
    var data = load();
    var row = id ? productOf(data, id) : null;
    var merchant = row ? merchantOf(data, row.merchantId) : data.merchants[0];
    var channelId = merchant ? merchant.channelId : 'huifu';
    openDialog(row ? '编辑支付产品' : '新增支付产品',
      field('通道', '<select id="fChannel">' + data.channels.map(function (channel) {
        return '<option value="' + esc(channel.id) + '"' + (channel.id === channelId ? ' selected' : '') + '>' + esc(channel.name) + '</option>';
      }).join('') + '</select>') +
      field('商户号', '<select id="fMerchant">' + merchantOptions(data, channelId, row && row.merchantId) + '</select>') +
      field('支付产品', '<input id="fName" value="' + esc(row ? row.name : '') + '" placeholder="如微信直连、支付宝托管收银">') +
      field('支付渠道', '<select id="fPay"><option value="微信"' + (!row || row.payChannel === '微信' ? ' selected' : '') + '>微信</option><option value="支付宝"' + (row && row.payChannel === '支付宝' ? ' selected' : '') + '>支付宝</option></select>') +
      field('费率', '<input id="fRate" value="' + esc(row ? row.rate : '') + '" placeholder="如 0.60，单位是百分比">') +
      '<p class="pr-note">产品编号保存后生成。同一商户下，支付产品名称不重复。商户号一样、产品不同，编号也不同。</p>',
      function () {
        var name = document.getElementById('fName').value.trim();
        var rate = document.getElementById('fRate').value.trim().replace(/%/g, '');
        var merchantId = document.getElementById('fMerchant').value;
        var payChannel = document.getElementById('fPay').value;
        if (!name) {
          toast('请填写支付产品');
          return false;
        }
        if (rate === '' || !isFinite(Number(rate)) || Number(rate) < 0) {
          toast('请填写费率');
          return false;
        }
        var dup = data.products.some(function (product) {
          return product.merchantId === merchantId && product.name === name && (!row || product.id !== row.id);
        });
        if (dup) {
          toast('该商户下已有这个支付产品');
          return false;
        }
        if (row) {
          var changed = row.name !== name || String(row.rate) !== rate || row.payChannel !== payChannel || row.merchantId !== merchantId;
          row.name = name;
          row.rate = rate;
          row.payChannel = payChannel;
          row.merchantId = merchantId;
          if (changed) bump(row);
        } else {
          data.products.unshift({
            id: nextId(data.products, 'P'),
            merchantId: merchantId,
            name: name,
            payChannel: payChannel,
            rate: rate,
            enabled: true,
            effectiveAt: nowText(),
            version: 1,
            modifier: '管理员'
          });
        }
        save(data);
        render();
        toast(row ? '已保存支付产品' : '已新增支付产品', 'success');
      }
    );
    document.getElementById('fChannel').addEventListener('change', function () {
      document.getElementById('fMerchant').innerHTML = merchantOptions(load(), this.value, '');
    });
  }

  function openMerchant(id) {
    var data = load();
    var row = id ? merchantOf(data, id) : null;
    openDialog(row ? '编辑商户号' : '新增商户号',
      field('通道', '<select id="fChannel">' + data.channels.map(function (channel) {
        return '<option value="' + esc(channel.id) + '"' + (row && row.channelId === channel.id ? ' selected' : '') + '>' + esc(channel.name) + '</option>';
      }).join('') + '</select>') +
      field('商户号', '<input id="fNo" value="' + esc(row ? row.merchantNo : '') + '">') +
      field('当前用户', '<input id="fUser" value="' + esc(row ? row.currentUser : '') + '">') +
      field('所属公司', '<input id="fCompany" value="' + esc(row ? row.company : '') + '">') +
      field('启用状态', '<select id="fEnabled"><option value="1"' + (!row || row.enabled ? ' selected' : '') + '>启用</option><option value="0"' + (row && !row.enabled ? ' selected' : '') + '>停用</option></select>'),
      function () {
        var channelId = document.getElementById('fChannel').value;
        var merchantNo = document.getElementById('fNo').value.trim();
        var currentUser = document.getElementById('fUser').value.trim();
        var company = document.getElementById('fCompany').value.trim();
        var enabled = document.getElementById('fEnabled').value === '1';
        if (!merchantNo || !currentUser || !company) {
          toast('请把商户号、当前用户、所属公司填完整');
          return false;
        }
        var dup = data.merchants.some(function (merchant) {
          return merchant.channelId === channelId && merchant.merchantNo === merchantNo && (!row || merchant.id !== row.id);
        });
        if (dup) {
          toast('这个通道下已有该商户号');
          return false;
        }
        if (row) {
          row.channelId = channelId;
          row.merchantNo = merchantNo;
          row.currentUser = currentUser;
          row.company = company;
          row.enabled = enabled;
          if (!enabled) disableRoutes(data, function (product) { return product.merchantId === row.id; });
        } else {
          data.merchants.unshift({
            id: nextId(data.merchants, 'M'),
            channelId: channelId,
            merchantNo: merchantNo,
            currentUser: currentUser,
            company: company,
            enabled: enabled
          });
        }
        save(data);
        render();
        toast(row ? '已保存商户号' : '已新增商户号', 'success');
      }
    );
  }

  function knownApps(data) {
    var map = { '冷丰特选': true };
    data.routes.forEach(function (route) { map[route.app] = true; });
    return Object.keys(map);
  }

  function disableRoutes(data, matchProduct) {
    data.routes.forEach(function (route) {
      if (!route.enabled) return;
      var product = productOf(data, route.productId);
      if (product && matchProduct(product)) route.enabled = false;
    });
  }

  function assignRoute(app, productId) {
    var data = load();
    var product = productOf(data, productId);
    if (!product || !product.enabled) {
      toast('请选择已启用的支付产品');
      return false;
    }
    var view = viewOf(data, product);
    if (!view.merchant.enabled || !view.channel.enabled) {
      toast('这条产品所在的商户号或通道已停用');
      return false;
    }
    app = String(app || '').trim();
    if (!app) {
      toast('请填写应用');
      return false;
    }
    var existing = null;
    data.routes.forEach(function (route) {
      if (route.app === app && route.productId === productId) existing = route;
    });
    if (existing && existing.enabled) {
      toast('这个应用已经在用这条支付产品');
      return false;
    }
    var version = 1;
    var replaced = false;
    data.routes.forEach(function (route) {
      var other = productOf(data, route.productId);
      if (!(route.app === app && other && other.payChannel === product.payChannel)) return;
      if (route.enabled) {
        route.enabled = false;
        replaced = true;
      }
      if (Number(route.version) >= version) version = Number(route.version) + 1;
    });
    if (existing) {
      existing.enabled = true;
      existing.version = version;
      existing.effectiveAt = nowText();
      existing.modifier = '管理员';
    } else {
      data.routes.unshift({
        id: nextId(data.routes, 'R'),
        app: app,
        productId: productId,
        enabled: true,
        effectiveAt: nowText(),
        version: version,
        modifier: '管理员'
      });
    }
    save(data);
    render();
    toast(replaced
      ? '已配置到「' + app + '」。同应用同支付渠道的上一条已停用。'
      : '已配置到「' + app + '」。', 'success');
    return true;
  }

  function openAssign(routeId) {
    var data = load();
    var current = routeId ? byId(data.routes, routeId) : null;
    var currentProduct = current ? productOf(data, current.productId) : null;
    var apps = knownApps(data).map(function (name) {
      return '<option value="' + esc(name) + '"></option>';
    }).join('');
    var options = productOptions(data, currentProduct && currentProduct.payChannel, '', current && current.productId);
    if (!options) options = '<option value="">没有可切换的支付产品</option>';
    openDialog(current ? '切换支付产品' : '配置到应用',
      field('应用', '<input id="fApp" list="fAppList" value="' + esc(current ? current.app : '冷丰特选') + '"><datalist id="fAppList">' + apps + '</datalist>') +
      field('支付产品', '<select id="fProduct">' + options + '</select>') +
      '<p class="pr-note">' + (current
        ? '只列出这个应用当前支付渠道下、已经启用的其他产品。确定后停用现在这条，新的配置版本加一。'
        : '同一条支付产品可以再配给别的应用。同一个应用里，微信或支付宝同时只启用一条。') + '</p>',
      function () {
        return assignRoute(document.getElementById('fApp').value, document.getElementById('fProduct').value);
      }
    );
    if (current) document.getElementById('fApp').setAttribute('readonly', 'readonly');
  }

  document.querySelectorAll('[data-pr-tab]').forEach(function (node) {
    node.addEventListener('click', function () {
      setTab(node.getAttribute('data-pr-tab'));
    });
  });

  document.getElementById('prCreate').addEventListener('click', function () {
    if (tab === 'merchants') openMerchant('');
    else if (tab === 'routes') openAssign('');
    else openProduct('');
  });

  document.getElementById('prBody').addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    var data = load();
    if (link.hasAttribute('data-pr-edit')) {
      openProduct(link.getAttribute('data-pr-edit'));
      return;
    }
    if (link.hasAttribute('data-pr-toggle')) {
      var product = productOf(data, link.getAttribute('data-pr-toggle'));
      if (!product) return;
      product.enabled = !product.enabled;
      bump(product);
      if (!product.enabled) disableRoutes(data, function (item) { return item.id === product.id; });
      save(data);
      render();
      return;
    }
    if (link.hasAttribute('data-pr-merchant')) {
      openMerchant(link.getAttribute('data-pr-merchant'));
      return;
    }
    if (link.hasAttribute('data-pr-channel')) {
      var channel = channelOf(data, link.getAttribute('data-pr-channel'));
      if (!channel) return;
      channel.enabled = !channel.enabled;
      if (!channel.enabled) {
        disableRoutes(data, function (product) {
          var merchant = merchantOf(data, product.merchantId);
          return merchant && merchant.channelId === channel.id;
        });
      }
      save(data);
      render();
      return;
    }
    if (link.hasAttribute('data-pr-switch')) {
      openAssign(link.getAttribute('data-pr-switch'));
    }
  });

  render();
})();
