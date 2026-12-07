(function (global) {
  var supplierAliasExample = new URLSearchParams(global.location.search).get('supplierAliasExample') === '1';
  var CART_KEY = supplierAliasExample ? 'ua_supplier_alias_example_cart_v1' : 'ua_shop_cart_v2';
  var LIVE_CART_KEY = 'ua_live_cart_v1';
  var CHECKOUT_SNAPSHOT_KEY = 'ua_checkout_snapshot_v1';
  var CHECKOUT_TOAST_KEY = 'ua_checkout_sale_toast_v1';
  var CONFIRM_SHIPPING_ADDR_KEY = 'ua_order_confirm_shipping_address';
  var INVALID_GOODS_REASON = '商品不可售';
  var CHECKOUT_MSG_STORE_REST = '当前门店休息中，商品暂不可售';
  var SALE_DIALOG_PARTIAL_TITLE = '部分商品不可售';
  var SALE_DIALOG_ALL_TITLE = '商品不可售';
  var SALE_DIALOG_PARTIAL_CART =
    '部分商品库存不足或已不可售，已为你剔除不可售商品，可继续下单';
  var SALE_DIALOG_PARTIAL_CONFIRM =
    '部分商品库存不足或已不可售，已为你剔除不可售商品，可继续支付';
  var SALE_DIALOG_ALL = '商品库存不足或已不可售，需要重新挑选产品';
  var SALE_DIALOG_MS = 2000;
  var DEFAULT_SHIPPING_ADDRESS = {
    contact: '武者',
    phone: '181****4215',
    full: '四川省成都市武侯区天府大道中段666号天府软件园A区'
  };
  var STORE = {
    id: 'store-prod-verify',
    name: '生产验证门店',
    avatar: '../assets/restock/me-shop-avatar.svg',
    address: '上海市市辖区青浦区上海市青浦区华新镇纪鹤公路1301号7幢1层121室',
    contact: '斯斯 159****4315',
    meta: '4.9分 · 距您180m',
    distance: '180m',
    pickupBadge: '后天可提'
  };

  var SUPPLIER_LENGFENG = {
    id: 'supplier-lengfeng',
    name: '冷丰优选供应链',
    avatar: '../assets/restock/me-shop-avatar.svg',
    meta: '4.9分 · 月销2100单',
    warehouse: '冷丰中央仓',
    deliveryText: '预计3天内发货'
  };

  var SUPPLIER_TEST = {
    id: 'supplier-prod-test',
    name: '生产测试商',
    avatar: '../assets/shop/cat-test.svg',
    meta: '4.8分 · 月销860单',
    warehouse: '生产验证仓',
    deliveryText: '预计2-3天送达'
  };

  /** 供应商展示名：档案别名优先，无别名则用全称（仅供应商标题，不改商品名称） */
  function getSupplierDisplayName(supplier) {
    if (
      window.MdmSupplierArchiveStore &&
      typeof window.MdmSupplierArchiveStore.getDisplayName === 'function'
    ) {
      return window.MdmSupplierArchiveStore.getDisplayName(supplier);
    }
    if (!supplier) return '';
    return String(supplier.shortName || supplier.alias || supplier.name || '').trim();
  }

  if (supplierAliasExample) {
    SUPPLIER_LENGFENG = Object.assign({}, SUPPLIER_LENGFENG, {
      id: 'SUP20188301',
      name: '超管创建仓库042402'
    });
    SUPPLIER_TEST = Object.assign({}, SUPPLIER_TEST, {
      id: 'SUP20188302',
      name: '小牛供应链'
    });
  }

  var PRODUCTS = {
    'beef-tendon': {
      id: 'beef-tendon',
      name: '精选金钱牛腱子肉 软嫩弹牙',
      shortName: '精选金钱牛腱子肉',
      spec: '1kg',
      price: 96.8,
      originPrice: 196.8,
      sold: 888,
      serviceText: '坏了包退 三天内到货',
      img: '../assets/shop/beef-hero.svg',
      detailImg: '../assets/shop/beef-detail.svg',
      heroTags: ['精选新鲜牛后腿肉', '大块整切 拒绝合成'],
      fulfillType: 'pickup',
      category: '肉禽蛋品',
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '后天可提',
      store: STORE,
      specs: [
        '精选金钱牛腱子肉 500g',
        '精选金钱牛腱子肉 1kg',
        '精选金钱牛腱子肉 1.5kg',
        '精选金钱牛腱子肉 2kg',
        '精选金钱牛腱子肉 礼盒装'
      ],
      defaultSpec: '精选金钱牛腱子肉 1kg',
      reviewCount: 1906,
      watermark: false
    },
    'wonton-corn': {
      id: 'wonton-corn',
      name: '黑猪肉玉米云吞',
      shortName: '黑猪肉玉米云吞',
      spec: '12',
      price: 12,
      purchasePrice: 11.2,
      livePrice: 6,
      liveStock: 66,
      liveSpecs: [{ label: '12', price: 6 }],
      originPrice: 18,
      sold: 326,
      serviceText: '坏了包退 三天内到货',
      img: '../assets/shop/product-wonton-corn.svg',
      detailImg: '../assets/shop/product-wonton-corn.svg',
      heroTags: ['冷丰特选', '新鲜速冻'],
      fulfillType: 'express',
      category: '粮油调味',
      supplier: SUPPLIER_LENGFENG,
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '后天可提',
      specs: ['黑猪肉玉米云吞 12只', '黑猪肉玉米云吞 24只'],
      defaultSpec: '黑猪肉玉米云吞 12只',
      reviewCount: 128,
      watermark: false
    },
    dumpling: {
      id: 'dumpling',
      name: '饺子',
      shortName: '饺子',
      spec: '60',
      price: 16,
      livePrice: 30,
      liveStock: 66,
      liveSpecs: [{ label: '60', price: 30 }],
      originPrice: 26,
      sold: 512,
      serviceText: '坏了包退 三天内到货',
      img: '../assets/shop/product-dumpling.svg',
      detailImg: '../assets/shop/product-dumpling.svg',
      heroTags: ['生产验证商品', '请勿下单'],
      fulfillType: 'express',
      category: '粮油调味',
      supplier: SUPPLIER_TEST,
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '后天可提',
      specs: ['饺子 30只', '饺子 60只'],
      defaultSpec: '饺子 60只',
      reviewCount: 86,
      watermark: true
    },
    'wonton-pork': {
      id: 'wonton-pork',
      name: '猪肉雪菜笋丁云吞',
      shortName: '猪肉雪菜笋丁云吞',
      spec: '12',
      price: 12,
      livePrice: 6,
      liveStock: 66,
      liveSpecs: [{ label: '12', price: 6 }],
      originPrice: 18,
      sold: 268,
      serviceText: '坏了包退 三天内到货',
      img: '../assets/shop/product-wonton-pork.svg',
      detailImg: '../assets/shop/product-wonton-pork.svg',
      heroTags: ['门店现货', '鲜香入味'],
      fulfillType: 'pickup',
      skipDemandSummary: true,
      productTags: ['不走订货单'],
      category: '肉禽蛋品',
      store: STORE,
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '支付后可提',
      specs: ['猪肉雪菜笋丁云吞 12只', '猪肉雪菜笋丁云吞 24只'],
      defaultSpec: '猪肉雪菜笋丁云吞 12只',
      reviewCount: 204,
      watermark: false
    },
    'duck-mix': {
      id: 'duck-mix',
      name: '鸭杂复合包',
      shortName: '鸭杂复合包',
      spec: '1',
      price: 3,
      livePrice: 3,
      liveStock: 66,
      liveSpecs: [{ label: '1', price: 3 }],
      originPrice: 5,
      sold: 990,
      serviceText: '坏了包退 三天内到货',
      img: '../assets/shop/product-duck-mix.svg',
      detailImg: '../assets/shop/product-duck-mix.svg',
      heroTags: ['冷丰特选', '煲汤优选'],
      fulfillType: 'express',
      category: '肉禽蛋品',
      supplier: SUPPLIER_LENGFENG,
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '后天可提',
      specs: ['鸭杂复合包 1份', '鸭杂复合包 3份'],
      defaultSpec: '鸭杂复合包 1份',
      reviewCount: 66,
      watermark: false
    },
    'steak-eye': {
      id: 'steak-eye',
      name: '澳洲眼肉牛排',
      shortName: '澳洲眼肉牛排',
      price: 68,
      originPrice: 88,
      sold: 246,
      serviceText: '坏了包退 三天内到货',
      img: '../assets/shop/beef-hero.svg',
      detailImg: '../assets/shop/beef-detail.svg',
      heroTags: ['原切牛排', '多规格演示'],
      fulfillType: 'pickup',
      category: '肉禽蛋品',
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '后天可提',
      store: STORE,
      specGroups: [
        { name: '部位', clientSort: 10, values: ['眼肉', '西冷', '菲力'] },
        { name: '重量', clientSort: 30, values: ['200g', '300g', '500g'] }
      ],
      reviewCount: 86,
      watermark: false
    },
    'veg-box': {
      id: 'veg-box',
      name: '冷鲜时蔬礼盒',
      shortName: '冷鲜时蔬礼盒',
      price: 29.9,
      originPrice: 39.9,
      sold: 158,
      serviceText: '坏了包退 当日达',
      img: '../assets/shop/cat-veg.svg',
      detailImg: '../assets/shop/cat-veg.svg',
      heroTags: ['三规格演示', '按客户端排序'],
      fulfillType: 'express',
      category: '蔬菜水果',
      supplier: SUPPLIER_LENGFENG,
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '后天可提',
      specGroups: [
        { name: '品种', clientSort: 5, values: ['菠菜', '生菜', '西兰花'] },
        { name: '规格', clientSort: 20, values: ['1份', '3份', '家庭装'] },
        { name: '包装', clientSort: 40, values: ['袋装', '箱装'] }
      ],
      reviewCount: 42,
      watermark: false
    },
    'tissue': {
      id: 'tissue',
      name: '厨房纸巾',
      shortName: '厨房纸巾',
      price: 19.9,
      originPrice: 25,
      sold: 640,
      serviceText: '坏了包退 三天内到货',
      img: '../assets/shop/cat-daily.svg',
      detailImg: '../assets/shop/cat-daily.svg',
      heroTags: ['短规格值', '并排演示'],
      fulfillType: 'express',
      category: '日用百货',
      supplier: SUPPLIER_LENGFENG,
      pickupStore: '生产验证门店',
      distance: '180m',
      pickupBadge: '后天可提',
      specGroups: [
        { name: '层数', clientSort: 8, values: ['3层', '4层'] },
        { name: '包装', clientSort: 15, values: ['6包', '12包', '24包'] }
      ],
      reviewCount: 210,
      watermark: false
    }
  };

  Object.keys(PRODUCTS).forEach(function (id) {
    var product = PRODUCTS[id];
    var groups = sortedSpecGroups(product);
    if (!groups.length) return;
    var combos = [''];
    groups.forEach(function (group) {
      var next = [];
      combos.forEach(function (prefix) {
        group.values.forEach(function (value) {
          next.push(prefix ? prefix + ' ' + value : value);
        });
      });
      combos = next;
    });
    product.specs = combos;
    product.defaultSpec = combos[0] || '';
    product.spec = product.defaultSpec;
  });

  var LIVE_PRODUCT_IDS = ['dumpling', 'wonton-pork', 'wonton-corn', 'duck-mix'];

  /** 售罄验收：默认把「饺子」标为补货中。浏览列表隐藏，购物车/搜索/结算/直播间商品列表仍可见。 */
  var RESTOCK_DEMO_KEY = 'ua_mall_restock_demo_v1';
  var RESTOCK_GOODS_ID = 'dumpling';
  var RESTOCK_LABEL = '补货中';

  function isRestockDemoOn() {
    try {
      var v = localStorage.getItem(RESTOCK_DEMO_KEY);
      if (v === 'off' || v === '0') return false;
    } catch (e) {}
    return true;
  }

  function isRestocking(idOrProduct) {
    if (!isRestockDemoOn()) return false;
    var id = idOrProduct && typeof idOrProduct === 'object' ? idOrProduct.id : idOrProduct;
    return String(id || '') === RESTOCK_GOODS_ID;
  }

  function restockMaskHtml() {
    return '<span class="ua-restock-mask">补货中</span>';
  }

  /* 详情主图不盖「补货中」，只在商品列表小图上显示。 */
  function syncHeroRestockMask() {
    document.querySelectorAll('.ua-gd-hero').forEach(function (hero) {
      hero.classList.remove('is-restocking');
      hero.querySelectorAll('.ua-restock-mask').forEach(function (mask) {
        mask.remove();
      });
    });
  }

  function mountRestockDemo() {
    if (document.getElementById('uaRestockDemo')) return;
    var on = isRestockDemoOn();
    var panel = document.createElement('div');
    panel.id = 'uaRestockDemo';
    panel.className = 'ua-rg-demo ua-restock-demo';
    panel.innerHTML =
      '<div class="ua-rg-demo__title">售罄验收开关</div>' +
      '<label class="ua-rg-demo__row">饺子' +
      '<select id="uaRestockDemoMode">' +
      '<option value="on"' +
      (on ? ' selected' : '') +
      '>售罄</option>' +
      '<option value="off"' +
      (on ? '' : ' selected') +
      '>在售</option></select></label>' +
      '<p class="ua-restock-demo__tip">售罄后商城、分类等列表隐藏；购物车、搜索、结算和直播间商品列表仍可见。</p>' +
      '<button type="button" class="ua-rg-demo__apply" id="uaRestockDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    panel.querySelector('#uaRestockDemoApply').addEventListener('click', function () {
      var sel = document.getElementById('uaRestockDemoMode');
      var next = sel && sel.value === 'off' ? 'off' : 'on';
      try {
        localStorage.setItem(RESTOCK_DEMO_KEY, next);
      } catch (e) {}
      global.location.reload();
    });
  }
  var LIVE_SALE_MODE_KEY = 'ua_live_sale_mode_v1';
  var LIVE_PREVIEW_PRICE_KEY = 'ua_live_preview_price_v1';
  var LIVE_EXPLAIN_KEY = 'ua_live_explain_v1';
  var LIVE_C_STATE_KEY = 'lf_live_c_state_v1';
  var LIVE_LIKE_REPORT_KEY = 'lf_live_like_reports_v1';
  var LIVE_QC_KEY = 'lf_live_quick_comments_by_session_v1';
  var LIVE_QC_LEGACY_KEY = 'lf_live_quick_comments_v1';
  var LIVE_QC_DEMO_KEY = 'ua_live_qc_demo_v1';
  var LIVE_QC_MAX = 10;
  var LIVE_QC_MAX_LEN = 20;
  var LIVE_QC_DEFAULTS = [
    { id: 'qc-1', text: '已拍已拍' },
    { id: 'qc-2', text: '给力给力' },
    { id: 'qc-3', text: '满意满意' },
    { id: 'qc-4', text: '爱了爱了' }
  ];
  var LIVE_QC_TEN = [
    '已拍已拍',
    '给力给力',
    '满意满意',
    '爱了爱了',
    '冲冲冲',
    '支持支持',
    '主播好棒',
    '买它买它',
    '真香真香',
    '再来一波'
  ];
  var LIVE_VIEWER_KEY = 'ua_live_viewer_v1';
  var LIVE_VIEWER_OPTIONS = [
    { id: 'u-guozi', name: '果子狸' },
    { id: 'u-anan', name: '阿南' },
    { id: 'u-xiaoman', name: '小满' },
    { id: 'u-laozhang', name: '老张' },
    { id: 'u-xiaomei', name: '小美' }
  ];
  var liveLocalComments = [];
  var LIVE_DANMU_FALLBACK = [
    { id: 'c1', userId: 'u-guozi', user: '果子狸', text: '西红柿还有吗？', pinned: true },
    { id: 'c2', userId: 'u-anchor', user: '主播小丰', text: '有的，讲解中这款还有库存～', isAnchor: true },
    { id: 'c3', userId: 'u-anan', user: '阿南', text: '五花肉包邮吗' },
    { id: 'c4', userId: 'u-xiaoman', user: '小满', text: '来个福袋！' },
    { id: 'c5', userId: 'u-xikui', user: '希奎', text: '火龙果什么时候讲' }
  ];

  function readLiveCState() {
    try {
      var raw = localStorage.getItem(LIVE_C_STATE_KEY);
      var data = raw ? JSON.parse(raw) : null;
      return data && typeof data === 'object' ? data : {};
    } catch (e) {
      return {};
    }
  }

  function patchLiveCState(patch) {
    var st = readLiveCState();
    Object.keys(patch || {}).forEach(function (k) {
      st[k] = patch[k];
    });
    try {
      localStorage.setItem(LIVE_C_STATE_KEY, JSON.stringify(st));
    } catch (e) {}
    return st;
  }

  function liveQuickCommentSessionId() {
    return String(readLiveCState().sessionId || '').trim() || '_demo';
  }

  function readLiveQuickCommentMap() {
    try {
      var raw = localStorage.getItem(LIVE_QC_KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch (e) {}
    return {};
  }

  function parseLiveQuickCommentState(data) {
    if (!data || !Array.isArray(data.items)) return { items: [], selectedIds: [] };
    var items = data.items
      .filter(function (it) {
        return it && String(it.text || '').trim();
      })
      .slice(0, LIVE_QC_MAX)
      .map(function (it, i) {
        return {
          id: String(it.id || 'qc-' + (i + 1)),
          text: String(it.text || '')
            .trim()
            .slice(0, LIVE_QC_MAX_LEN)
        };
      });
    var idMap = {};
    items.forEach(function (it) {
      idMap[it.id] = true;
    });
    var selectedIds = (Array.isArray(data.selectedIds) ? data.selectedIds : [])
      .map(String)
      .filter(function (id) {
        return !!idMap[id];
      });
    return { items: items, selectedIds: selectedIds };
  }

  function readLiveQuickCommentStore() {
    var sid = liveQuickCommentSessionId();
    var parsed = parseLiveQuickCommentState(readLiveQuickCommentMap()[sid]);
    if (parsed.items.length) return parsed;
    if (sid === '_demo') {
      try {
        var raw = localStorage.getItem(LIVE_QC_LEGACY_KEY);
        return parseLiveQuickCommentState(raw ? JSON.parse(raw) : null);
      } catch (e) {}
    }
    return { items: [], selectedIds: [] };
  }

  function writeLiveQuickCommentStore(state) {
    var map = readLiveQuickCommentMap();
    map[liveQuickCommentSessionId()] = {
      items: (state.items || []).map(function (it) {
        return { id: it.id, text: it.text };
      }),
      selectedIds: (state.selectedIds || []).slice()
    };
    try {
      localStorage.setItem(LIVE_QC_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function liveQuickCommentTexts() {
    var st = readLiveCState();
    if (Array.isArray(st.quickComments)) {
      return st.quickComments
        .map(function (t) {
          return String(t || '').trim();
        })
        .filter(Boolean)
        .slice(0, LIVE_QC_MAX);
    }
    var store = readLiveQuickCommentStore();
    var map = {};
    store.items.forEach(function (it) {
      map[it.id] = it.text;
    });
    return store.selectedIds
      .map(function (id) {
        return map[id];
      })
      .filter(Boolean);
  }

  function applyLiveQuickCommentPreset(mode) {
    var items;
    var selectedIds;
    if (mode === 'none') {
      items = LIVE_QC_DEFAULTS.map(function (it) {
        return { id: it.id, text: it.text };
      });
      selectedIds = [];
    } else if (mode === 'ten') {
      items = LIVE_QC_TEN.map(function (text, i) {
        return { id: 'qc-' + (i + 1), text: text };
      });
      selectedIds = items.map(function (it) {
        return it.id;
      });
    } else {
      items = LIVE_QC_DEFAULTS.map(function (it) {
        return { id: it.id, text: it.text };
      });
      selectedIds = items.map(function (it) {
        return it.id;
      });
    }
    writeLiveQuickCommentStore({ items: items, selectedIds: selectedIds });
    var texts = items
      .filter(function (it) {
        return selectedIds.indexOf(it.id) >= 0;
      })
      .map(function (it) {
        return it.text;
      });
    patchLiveCState({ quickComments: texts });
    try {
      localStorage.setItem(LIVE_QC_DEMO_KEY, mode);
    } catch (e) {}
  }

  function renderLiveQuickComments() {
    var box = document.getElementById('liveQuickComments');
    var room = document.querySelector('.ua-live-room');
    if (!box) return;
    var list = liveQuickCommentTexts();
    if (!list.length) {
      box.hidden = true;
      box.innerHTML = '';
      if (room) room.classList.remove('has-quick-comments');
      return;
    }
    box.hidden = false;
    box.innerHTML = list
      .map(function (text) {
        return (
          '<button type="button" class="ua-live-quick-comments__item" data-qc-text="' +
          escapeLiveText(text) +
          '">' +
          escapeLiveText(text) +
          '</button>'
        );
      })
      .join('');
    if (room) room.classList.add('has-quick-comments');
  }

  function readLiveViewer() {
    try {
      var raw = localStorage.getItem(LIVE_VIEWER_KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (data && data.id && data.name) return data;
    } catch (e) {}
    return { id: 'u-guozi', name: '果子狸' };
  }

  function writeLiveViewer(id, name) {
    localStorage.setItem(LIVE_VIEWER_KEY, JSON.stringify({ id: id, name: name }));
  }

  function escapeLiveText(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function liveDanmuList() {
    var st = readLiveCState();
    var remote = Array.isArray(st.chatMessages) ? st.chatMessages : LIVE_DANMU_FALLBACK;
    return remote.concat(liveLocalComments).filter(function (m) {
      return m && !m.blocked;
    });
  }

  function renderLiveDanmu() {
    var box = document.getElementById('liveDanmuList');
    if (!box) return;
    var msgs = liveDanmuList().slice(-8);
    box.innerHTML = msgs
      .map(function (m) {
        var levelHtml =
          global.MdmLiveCommentLevel && typeof global.MdmLiveCommentLevel.badgeHtml === 'function'
            ? global.MdmLiveCommentLevel.badgeHtml(m, 'dark')
            : '';
        return (
          '<div class="ua-live-danmu__item">' +
          levelHtml +
          '<b>' +
          escapeLiveText(m.user || '观众') +
          '</b> ' +
          escapeLiveText(m.text || '') +
          '</div>'
        );
      })
      .join('');
    renderLiveDanmuPin();
  }

  function renderLiveDanmuPin() {
    var box = document.getElementById('liveDanmuPin');
    if (!box) return;
    var msgs = liveDanmuList();
    var pin = null;
    msgs.forEach(function (m) {
      if (m && m.pinned) pin = m;
    });
    if (!pin) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    var pinLevel =
      global.MdmLiveCommentLevel && typeof global.MdmLiveCommentLevel.badgeHtml === 'function'
        ? global.MdmLiveCommentLevel.badgeHtml(pin, 'light')
        : '';
    box.innerHTML =
      '<span class="ua-live-danmu-pin__bar"></span><span class="ua-live-danmu-pin__body"><span class="ua-live-danmu-pin__user">' +
      pinLevel +
      '@' +
      escapeLiveText(pin.user || '观众') +
      '</span><span class="ua-live-danmu-pin__text">' +
      escapeLiveText(pin.text || '') +
      '</span></span>';
  }

  var pendingLiveLikes = 0;
  var liveLikeFlushTimer = null;

  function formatLiveNow() {
    var d = new Date();
    function pad(n) {
      return n < 10 ? '0' + n : String(n);
    }
    return (
      d.getFullYear() +
      '-' +
      pad(d.getMonth() + 1) +
      '-' +
      pad(d.getDate()) +
      ' ' +
      pad(d.getHours()) +
      ':' +
      pad(d.getMinutes()) +
      ':' +
      pad(d.getSeconds())
    );
  }

  function readLiveLikeReports() {
    try {
      var raw = localStorage.getItem(LIVE_LIKE_REPORT_KEY);
      var data = raw ? JSON.parse(raw) : null;
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function writeLiveLikeReports(list) {
    try {
      localStorage.setItem(LIVE_LIKE_REPORT_KEY, JSON.stringify(list || []));
    } catch (e) {}
  }

  function queuedLiveLikeCount() {
    var sid = liveQuickCommentSessionId();
    var sum = 0;
    readLiveLikeReports().forEach(function (r) {
      if (!r) return;
      if (r.sessionId && r.sessionId !== sid) return;
      sum += Math.max(0, Math.floor(Number(r.count) || 0));
    });
    return sum;
  }

  function localLiveLikeExtra() {
    return pendingLiveLikes + queuedLiveLikeCount();
  }

  function flushLiveLikes() {
    liveLikeFlushTimer = null;
    if (pendingLiveLikes <= 0) return;
    var n = pendingLiveLikes;
    pendingLiveLikes = 0;
    var me = readLiveViewer();
    var list = readLiveLikeReports();
    list.push({
      id: 'lr-' + Date.now(),
      sessionId: liveQuickCommentSessionId(),
      userId: me.id || '',
      nickname: me.name || '匿名用户',
      count: n,
      time: formatLiveNow()
    });
    writeLiveLikeReports(list);
    renderLiveViewerCount();
  }

  function queueLiveLike() {
    pendingLiveLikes += 1;
    renderLiveViewerCount();
    if (liveLikeFlushTimer) return;
    liveLikeFlushTimer = window.setTimeout(flushLiveLikes, 3000);
  }

  function renderLiveViewerCount() {
    var el = document.getElementById('liveViewerCount');
    if (!el) return;
    var st = readLiveCState();
    var Demo = global.MdmLiveDemo;
    var viewer = String(st.cViewerPart || st.cViewerText || '')
      .replace(/·\d+次点赞$/, '')
      .replace(/人正在观看/g, '人观看');
    var likeCount = 0;
    if (st.cLike && Demo && typeof Demo.resolveCLikeFromPayload === 'function') {
      likeCount = Demo.resolveCLikeFromPayload(st.cLike);
    } else if (st.cLike && st.cLike.realLikes != null) {
      likeCount = Math.max(0, Math.floor(Number(st.cLike.realLikes) || 0) + Math.floor(Number(st.cLike.initial) || 0));
    } else if (Demo && Array.isArray(Demo.sessions)) {
      var sess = null;
      var i;
      for (i = 0; i < Demo.sessions.length; i++) {
        if (Demo.sessions[i] && Demo.sessions[i].status === 'live') {
          sess = Demo.sessions[i];
          break;
        }
      }
      if (!sess) sess = Demo.sessions[0];
      if (sess) {
        var metrics = (Demo.controlMetrics && Demo.controlMetrics[sess.id]) || {};
        var cfg = Demo.normalizeCViewerConfig ? Demo.normalizeCViewerConfig(sess) : { display: 'online' };
        if (!viewer && Demo.formatCViewerText && Demo.resolveCViewerCount) {
          viewer = Demo.formatCViewerText(Demo.resolveCViewerCount(sess, metrics), cfg.display);
        }
        if (Demo.resolveCLikeCount) likeCount = Demo.resolveCLikeCount(sess, metrics);
      }
    }
    if (!viewer) viewer = '1人观看';
    likeCount += localLiveLikeExtra();
    var likeText =
      Demo && typeof Demo.formatCLikeText === 'function'
        ? Demo.formatCLikeText(likeCount)
        : likeCount + '次点赞';
    el.textContent = viewer + '·' + likeText;
  }

  var liveGoodsListRenderer = null;

  function readBLiveCartProducts() {
    var st = readLiveCState();
    return Array.isArray(st.cartProducts) ? st.cartProducts : [];
  }

  function hasBLiveCart() {
    return readBLiveCartProducts().length > 0;
  }

  function findBLiveProduct(id) {
    if (!id) return null;
    var list = readBLiveCartProducts();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }

  function resolveLiveProduct(id) {
    return findBLiveProduct(id) || PRODUCTS[id] || null;
  }

  function isLiveProductPreview(p) {
    if (!p) return false;
    if (p.saleMode === 'preview' || p.liveStatus === 'preview') return true;
    if (hasBLiveCart()) return false;
    return isLivePreview();
  }

  function refreshLiveRoomOverlay() {
    renderLiveDanmu();
    renderLiveViewerCount();
    renderLiveExplainCard();
    renderLiveQuickComments();
    if (typeof liveGoodsListRenderer === 'function') liveGoodsListRenderer();
    var demo = document.getElementById('uaLiveGoodsDemo');
    if (demo) demo.hidden = hasBLiveCart();
  }

  function liveMuteReason() {
    var st = readLiveCState();
    var me = readLiveViewer();
    if (st.muted) return 'room';
    var ids = Array.isArray(st.mutedUserIds) ? st.mutedUserIds : ['u-laozhang', 'u-xiaomei'];
    if (ids.indexOf(me.id) >= 0 || ids.indexOf(me.name) >= 0) return 'user';
    return '';
  }

  function mountLiveDanmuDemo() {
    if (document.getElementById('uaLiveDanmuDemo')) return;
    var me = readLiveViewer();
    var panel = document.createElement('div');
    panel.id = 'uaLiveDanmuDemo';
    panel.className = 'ua-live-danmu-demo';
    panel.innerHTML =
      '<div class="ua-live-danmu-demo__title">弹幕验收开关</div>' +
      '<label class="ua-live-goods-demo__row">当前身份' +
      '<select id="uaLiveDanmuViewer">' +
      LIVE_VIEWER_OPTIONS.map(function (opt) {
        return (
          '<option value="' +
          opt.id +
          '"' +
          (me.id === opt.id ? ' selected' : '') +
          '>' +
          opt.name +
          '</option>'
        );
      }).join('') +
      '</select></label>' +
      '<button type="button" class="ua-live-goods-demo__apply" id="uaLiveDanmuDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var apply = document.getElementById('uaLiveDanmuDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        var sel = document.getElementById('uaLiveDanmuViewer');
        var id = sel ? sel.value : 'u-guozi';
        var found = LIVE_VIEWER_OPTIONS.filter(function (o) {
          return o.id === id;
        })[0];
        writeLiveViewer(id, found ? found.name : '果子狸');
        window.location.reload();
      });
    }
  }

  function mountLiveQuickCommentDemo() {
    if (document.getElementById('uaLiveQcDemo')) return;
    var mode = 'none';
    try {
      var saved = localStorage.getItem(LIVE_QC_DEMO_KEY);
      if (saved === 'none' || saved === 'four' || saved === 'ten') mode = saved;
      else {
        var n = liveQuickCommentTexts().length;
        if (n >= 10) mode = 'ten';
        else if (n > 0) mode = 'four';
      }
    } catch (e) {}
    var panel = document.createElement('div');
    panel.id = 'uaLiveQcDemo';
    panel.className = 'ua-live-qc-demo';
    panel.innerHTML =
      '<div class="ua-live-qc-demo__title">一键评论验收开关</div>' +
      '<label class="ua-live-goods-demo__row">展示条数' +
      '<select id="uaLiveQcDemoMode">' +
      '<option value="none"' +
      (mode === 'none' ? ' selected' : '') +
      '>不展示</option>' +
      '<option value="four"' +
      (mode === 'four' ? ' selected' : '') +
      '>4条</option>' +
      '<option value="ten"' +
      (mode === 'ten' ? ' selected' : '') +
      '>10条可滑动</option>' +
      '</select></label>' +
      '<button type="button" class="ua-live-goods-demo__apply" id="uaLiveQcDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var apply = document.getElementById('uaLiveQcDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        var sel = document.getElementById('uaLiveQcDemoMode');
        applyLiveQuickCommentPreset(sel ? sel.value : 'four');
        window.location.reload();
      });
    }
  }

  function mountLiveSensitiveDemo() {
    if (document.getElementById('uaLiveSwDemo')) return;
    var api = global.MdmLiveSensitiveWords;
    var mode = 'lexicon';
    try {
      var saved = localStorage.getItem(api && api.demoKey ? api.demoKey : 'ua_live_sw_demo_v1');
      if (saved === 'hit' || saved === 'pass' || saved === 'lexicon') mode = saved;
    } catch (e) {}
    var panel = document.createElement('div');
    panel.id = 'uaLiveSwDemo';
    panel.className = 'ua-live-sw-demo';
    panel.innerHTML =
      '<div class="ua-live-sw-demo__title">敏感词验收开关</div>' +
      '<label class="ua-live-goods-demo__row">风控结果' +
      '<select id="uaLiveSwDemoMode">' +
      '<option value="lexicon"' +
      (mode === 'lexicon' ? ' selected' : '') +
      '>按词库拦截</option>' +
      '<option value="hit"' +
      (mode === 'hit' ? ' selected' : '') +
      '>强制命中</option>' +
      '<option value="pass"' +
      (mode === 'pass' ? ' selected' : '') +
      '>强制放行</option>' +
      '</select></label>' +
      '<button type="button" class="ua-live-goods-demo__apply" id="uaLiveSwDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var apply = document.getElementById('uaLiveSwDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        var sel = document.getElementById('uaLiveSwDemoMode');
        var next = sel ? sel.value : 'lexicon';
        try {
          localStorage.setItem(api && api.demoKey ? api.demoKey : 'ua_live_sw_demo_v1', next);
        } catch (e) {}
        window.location.reload();
      });
    }
  }

  var liveLeftDemoTimer = 0;
  var LIVE_LEFT_DEMO_SELECTORS = [
    '.ua-live-mkt-demo',
    '.ua-live-sw-demo',
    '.ua-watch-reward-demo',
    '.ua-live-bag-demo',
    '.ua-live-signin-demo',
    '.ua-live-rain-demo',
    '.ua-live-limit-demo',
    '.ua-live-cond-demo',
    '.ua-live-qc-demo',
    '.ua-live-invite-demo',
    '.ua-bl-demo',
    '#uaRestockDemo'
  ];

  var CART_LEFT_DEMO_SELECTORS = [
    '#uaStoreBindDemo',
    '.ua-sale-time-demo--cart',
    '.ua-sk-demo--cart',
    '.ua-live-invite-demo',
    '#uaBlDemo',
    '#uaSupplierAliasDemo',
    '#uaRestockDemo'
  ];

  function leftDemoSelectors() {
    if (document.querySelector('.ua-live-room-page')) return LIVE_LEFT_DEMO_SELECTORS;
    if (document.querySelector('.ua-cart-page')) return CART_LEFT_DEMO_SELECTORS;
    return null;
  }

  function layoutLiveRoomLeftDemos() {
    var selectors = leftDemoSelectors();
    if (!selectors) return;
    var nodes = selectors.map(function (sel) {
      return document.querySelector(sel);
    }).filter(Boolean);
    if (!nodes.length) return;
    var host = document.getElementById('uaLiveLeftDemos');
    if (!host) {
      host = document.createElement('div');
      host.id = 'uaLiveLeftDemos';
      host.setAttribute('aria-label', '直播间验收开关');
      document.body.appendChild(host);
    }
    nodes.forEach(function (el) {
      el.style.position = 'relative';
      el.style.left = 'auto';
      el.style.right = 'auto';
      el.style.top = 'auto';
      el.style.bottom = 'auto';
      el.style.transform = 'none';
      el.style.zIndex = '1';
      el.style.pointerEvents = 'auto';
      el.style.flex = 'none';
      if (el.parentNode !== host) host.appendChild(el);
    });
  }

  function scheduleLiveRoomLeftDemos() {
    if (!leftDemoSelectors()) return;
    if (liveLeftDemoTimer) clearTimeout(liveLeftDemoTimer);
    liveLeftDemoTimer = setTimeout(layoutLiveRoomLeftDemos, 0);
  }

  /* 首页验收开关分左右两列排开。售罄开关只在有商品列表的页面出现。 */
  var homeDemoObserver = null;
  function layoutHomeDemoPanels() {
    if (!document.querySelector('.ua-home-page')) return;
    function stack(id, side, selectors) {
      var nodes = [];
      selectors.forEach(function (sel) {
        var el = document.querySelector(sel);
        if (el) nodes.push(el);
      });
      if (!nodes.length) return;
      var host = document.getElementById(id);
      if (!host) {
        host = document.createElement('div');
        host.id = id;
        host.className = 'ua-home-demo-stack ua-home-demo-stack--' + side;
        document.body.appendChild(host);
      }
      nodes.forEach(function (el) {
        if (el.parentNode !== host) host.appendChild(el);
      });
    }
    stack('uaHomeDemoLeft', 'left', ['#uaBlDemo', '#uaLiveInviteDemo']);
    stack('uaHomeDemoRight', 'right', ['#uaRgDemo', '#uaStoreBindDemo']);
    if (!homeDemoObserver && window.MutationObserver) {
      homeDemoObserver = new MutationObserver(function () {
        layoutHomeDemoPanels();
      });
      homeDemoObserver.observe(document.body, { childList: true });
    }
  }

  function readLiveSaleMode() {
    try {
      var v = localStorage.getItem(LIVE_SALE_MODE_KEY);
      return v === 'preview' ? 'preview' : 'selling';
    } catch (e) {
      return 'selling';
    }
  }

  function writeLiveSaleMode(mode) {
    localStorage.setItem(LIVE_SALE_MODE_KEY, mode === 'preview' ? 'preview' : 'selling');
  }

  function isLivePreview() {
    return readLiveSaleMode() === 'preview';
  }

  function readPreviewPriceMode() {
    try {
      var v = localStorage.getItem(LIVE_PREVIEW_PRICE_KEY);
      if (v === 'question' || v === 'market' || v === 'sale') return v;
    } catch (e) {}
    var st = readLiveCState();
    if (st.previewPriceMode === 'question' || st.previewPriceMode === 'market' || st.previewPriceMode === 'sale') {
      return st.previewPriceMode;
    }
    return 'sale';
  }

  function writePreviewPriceMode(mode) {
    localStorage.setItem(
      LIVE_PREVIEW_PRICE_KEY,
      mode === 'question' || mode === 'market' ? mode : 'sale'
    );
  }

  function readExplainFlag() {
    try {
      return localStorage.getItem(LIVE_EXPLAIN_KEY);
    } catch (e) {
      return null;
    }
  }

  function writeExplainFlag(on) {
    localStorage.setItem(LIVE_EXPLAIN_KEY, on ? 'on' : 'off');
  }

  function isLiveExplainOn() {
    var flag = readExplainFlag();
    if (flag === 'on') return true;
    if (flag === 'off') return false;
    return !!readLiveCState().explaining;
  }

  function liveQuestionMarksHtml() {
    return '<span class="ua-live-goods__price-q">???</span>';
  }

  function hasStrikePrice(val) {
    return val != null && val !== '' && Number(val) > 0;
  }

  function livePreviewPriceInner(p, mode) {
    if (mode === 'question') return liveQuestionMarksHtml();
    if (mode === 'market') {
      var m =
        p &&
        (hasStrikePrice(p.originPrice)
          ? p.originPrice
          : hasStrikePrice(p.marketPrice)
            ? p.marketPrice
            : null);
      if (!hasStrikePrice(m)) return liveQuestionMarksHtml();
      return '<small>¥</small>' + Number(m).toFixed(2);
    }
    return '<small>¥</small>' + Number(getLivePrice(p)).toFixed(2);
  }

  function liveGoodsPriceHtml(p) {
    if (!isLiveProductPreview(p)) {
      return '<small>¥</small>' + Number(getLivePrice(p)).toFixed(2);
    }
    var mode = (p && p.previewPriceMode) || readPreviewPriceMode();
    return livePreviewPriceInner(p, mode);
  }

  function getLiveExplainPayload() {
    var st = readLiveCState();
    var hint = st && st.explaining;
    if (hint && hint.id) {
      var fromCart = findBLiveProduct(hint.id);
      if (fromCart) return fromCart;
    }
    if (hint && (hint.id || hint.name)) return hint;
    if (hasBLiveCart()) return null;
    var flag = readExplainFlag();
    if (flag === 'off') return null;
    if (flag !== 'on') return null;
    var p = PRODUCTS[LIVE_PRODUCT_IDS[0]];
    if (!p) return null;
    return {
      id: p.id,
      name: p.shortName || p.name,
      price: getLivePrice(p),
      marketPrice: p.originPrice,
      originPrice: p.originPrice,
      previewPriceMode: readPreviewPriceMode(),
      saleMode: readLiveSaleMode(),
      img: p.img
    };
  }

  function mountLiveGoodsDemo(opts) {
    if (document.getElementById('uaLiveGoodsDemo')) return;
    opts = opts || {};
    var panel = document.createElement('div');
    panel.id = 'uaLiveGoodsDemo';
    panel.className = 'ua-live-goods-demo' + (opts.offsetFooter ? ' ua-live-goods-demo--gd' : '');
    var cur = readLiveSaleMode();
    var priceMode = readPreviewPriceMode();
    var explainOn = isLiveExplainOn();
    var explainHtml =
      opts.includeExplain === false
        ? ''
        : '<label class="ua-live-goods-demo__row">讲解卡片' +
          '<select id="uaLiveGoodsDemoExplain">' +
          '<option value="off"' +
          (explainOn ? '' : ' selected') +
          '>关闭</option>' +
          '<option value="on"' +
          (explainOn ? ' selected' : '') +
          '>开启</option></select></label>';
    panel.innerHTML =
      '<div class="ua-live-goods-demo__title">直播商品验收开关</div>' +
      '<label class="ua-live-goods-demo__row">商品状态' +
      '<select id="uaLiveGoodsDemoMode">' +
      '<option value="selling"' +
      (cur === 'selling' ? ' selected' : '') +
      '>上架</option>' +
      '<option value="preview"' +
      (cur === 'preview' ? ' selected' : '') +
      '>预告</option></select></label>' +
      '<label class="ua-live-goods-demo__row">预告价格' +
      '<select id="uaLiveGoodsDemoPrice">' +
      '<option value="question"' +
      (priceMode === 'question' ? ' selected' : '') +
      '>问号</option>' +
      '<option value="market"' +
      (priceMode === 'market' ? ' selected' : '') +
      '>划线价</option>' +
      '<option value="sale"' +
      (priceMode === 'sale' ? ' selected' : '') +
      '>售价</option></select></label>' +
      explainHtml +
      '<button type="button" class="ua-live-goods-demo__apply" id="uaLiveGoodsDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var apply = document.getElementById('uaLiveGoodsDemoApply');
    if (apply) {
      apply.addEventListener('click', function () {
        var sel = document.getElementById('uaLiveGoodsDemoMode');
        var priceSel = document.getElementById('uaLiveGoodsDemoPrice');
        var explainSel = document.getElementById('uaLiveGoodsDemoExplain');
        writeLiveSaleMode(sel ? sel.value : 'selling');
        writePreviewPriceMode(priceSel ? priceSel.value : 'sale');
        if (explainSel) writeExplainFlag(explainSel.value === 'on');
        window.location.reload();
      });
    }
  }

  function liveExplainPriceHtml(info) {
    return liveGoodsPriceHtml(info);
  }

  function renderLiveExplainCard() {
    var card = document.getElementById('liveExplainCard');
    if (!card) return;
    var info = getLiveExplainPayload();
    if (!info) {
      card.hidden = true;
      return;
    }
    var preview = isLiveProductPreview(info);
    var nameEl = document.getElementById('liveExplainName');
    var priceEl = document.getElementById('liveExplainPrice');
    var thumbEl = document.getElementById('liveExplainThumb');
    var buyBtn = document.getElementById('liveExplainBuy');
    if (nameEl) nameEl.textContent = info.name || '讲解商品';
    if (priceEl) priceEl.innerHTML = liveExplainPriceHtml(info);
    var restocking = isRestocking(info);
    if (thumbEl) {
      var badge = preview ? '<span class="ua-live-goods__preview-badge">预告中</span>' : '';
      var mask = restocking ? restockMaskHtml() : '';
      if (info.img) {
        thumbEl.innerHTML = badge + mask + '<img src="' + info.img + '" alt="">';
      } else {
        var ch = String(info.name || '商').charAt(0);
        thumbEl.innerHTML = badge + mask + '<span>' + ch + '</span>';
      }
    }
    if (buyBtn) {
      buyBtn.disabled = preview || restocking;
      buyBtn.classList.toggle('is-soon', preview && !restocking);
      buyBtn.classList.toggle('is-restocking', restocking);
      buyBtn.textContent = restocking ? RESTOCK_LABEL : preview ? '即将开售' : '去抢购';
      buyBtn.setAttribute('data-live-explain-id', info.id || '');
    }
    card.classList.toggle('is-preview', preview);
    card.hidden = false;
  }

  if (supplierAliasExample) {
    PRODUCTS['wonton-pork'].fulfillType = 'express';
    PRODUCTS['wonton-pork'].supplier = {
      id: 'SUP20188303',
      name: '珠宝集采中心',
      avatar: SUPPLIER_LENGFENG.avatar
    };
  }

  function readCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return data && typeof data === 'object' ? data : null;
    } catch (e) {
      return null;
    }
  }

  function writeCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    syncBadges();
    global.dispatchEvent(new CustomEvent('ua-shop-cart-change', { detail: cart }));
  }

  function ensureCart() {
    var cart = readCart();
    if (cart && Array.isArray(cart.items) && cart.items.length) {
      purgeOnlineStorePickup(cart);
      normalizeCartItems(cart);
      return ensureRestockDemoLine(cart);
    }
    cart = {
      store: STORE,
      items: [
        { id: 'beef-tendon', qty: 1, checked: true, source: 'mall' },
        { id: 'wonton-pork', qty: 1, checked: true, source: 'mall' },
        { id: 'wonton-corn', qty: 1, checked: true, source: 'mall' },
        { id: 'dumpling', qty: 1, checked: true, source: 'mall' }
      ]
    };
    if (supplierAliasExample) {
      cart.items = [
        { id: 'wonton-corn', qty: 1, checked: true, source: 'mall' },
        { id: 'dumpling', qty: 1, checked: true, source: 'mall' },
        { id: 'wonton-pork', qty: 1, checked: true, source: 'mall' }
      ];
    }
    normalizeCartItems(cart);
    purgeOnlineStorePickup(cart);
    if (!cart.items.length) return cart; /* 种子全被移除时不再写回，避免角标刷新反复重建 */
    writeCart(cart);
    return ensureRestockDemoLine(cart);
  }

  /* 售罄验收时，购物车里必须能看到这件历史加购，避免被旧购物车数据漏掉。 */
  function ensureRestockDemoLine(cart) {
    if (!isRestockDemoOn() || !cart || !Array.isArray(cart.items)) return cart;
    var has = cart.items.some(function (it) {
      return it && it.id === RESTOCK_GOODS_ID;
    });
    if (has) return cart;
    cart.items.unshift({ id: RESTOCK_GOODS_ID, qty: 1, checked: true, source: 'mall' });
    normalizeCartItems(cart);
    writeCart(cart);
    return cart;
  }

  function isPointsExchangeItem(item) {
    return !!(item && (item.isPointsExchange || String(item.id || '').indexOf('points:') === 0));
  }

  function resolveCartAsset(src) {
    src = String(src || '');
    if (!src) return '';
    if (/^(data:|https?:|\/\/)/i.test(src)) return src;
    if (src.indexOf('../user-app/') === 0) return src.replace('../user-app/', '../');
    if (src.indexOf('user-app/') === 0) return '../' + src.slice('user-app/'.length);
    return src;
  }

  function formatPointsExchangePrice(item) {
    if (global.UaPointsMallOrder && global.UaPointsMallOrder.formatExchangeLabel) {
      return global.UaPointsMallOrder.formatExchangeLabel(item.points, item.money);
    }
    var pts = Number(item && item.points) || 0;
    var cash = Number(item && item.money) || 0;
    if (cash > 0) return pts + '积分 + ' + formatMoney(cash);
    return pts + '积分';
  }

  function getCartItemMerchantInfo(item) {
    if (isPointsExchangeItem(item)) {
      var supplierId = item.supplierId || String(item.merchantId || '').replace(/^supplier:/, '') || '斯斯供应商商家';
      var supplierNameRaw = item.supplierName || item.merchantName || supplierId;
      var supplierName =
        getSupplierDisplayName({ id: supplierId, name: supplierNameRaw }) || supplierNameRaw;
      var pointsFulfill = item.fulfillType === 'express' ? 'express' : 'pickup';
      if (pointsFulfill === 'express') {
        return {
          fulfillType: 'express',
          merchantId: 'supplier:' + supplierId,
          merchantName: supplierName,
          merchantAvatar: ''
        };
      }
      return {
        fulfillType: 'pickup',
        merchantId: STORE.id,
        merchantName: STORE.name,
        merchantAvatar: STORE.avatar || ''
      };
    }
    var p = PRODUCTS[item && item.id];
    var fulfillType =
      (p && getProductFulfillType(p)) || (item && item.fulfillType) || 'pickup';
    if (fulfillType === 'express') {
      var supplier = (item && item.merchantId && p && p.supplier && p.supplier.id === item.merchantId
        ? p.supplier
        : null) || (p && p.supplier) || SUPPLIER_LENGFENG;
      return {
        fulfillType: 'express',
        merchantId: supplier.id,
        merchantName: getSupplierDisplayName(supplier) || supplier.name,
        merchantAvatar: supplier.avatar
      };
    }
    var store =
      (p && p.store) ||
      STORE;
    return {
      fulfillType: 'pickup',
      merchantId: store.id,
      merchantName: store.name,
      merchantAvatar: store.avatar
    };
  }

  function enrichCartItem(item) {
    if (!item) return item;
    if (isPointsExchangeItem(item)) {
      item.isPointsExchange = true;
      var info = getCartItemMerchantInfo(item);
      item.fulfillType = info.fulfillType;
      item.merchantId = info.merchantId;
      item.merchantName = info.merchantName;
      item.price = Number(item.money) || 0;
      return item;
    }
    if (!PRODUCTS[item.id]) return item;
    var mallInfo = getCartItemMerchantInfo(item);
    item.fulfillType = mallInfo.fulfillType;
    item.merchantId = mallInfo.merchantId;
    item.merchantName = mallInfo.merchantName;
    return item;
  }

  function normalizeCartItems(cart) {
    if (!cart || !Array.isArray(cart.items)) return cart;
    cart.items.forEach(enrichCartItem);
    return cart;
  }

  function groupCartItems(cart) {
    var groups = [];
    var map = {};
    (cart.items || []).forEach(function (item) {
      if (!isPointsExchangeItem(item) && !PRODUCTS[item.id]) return;
      var info = getCartItemMerchantInfo(item);
      var key = info.fulfillType + ':' + info.merchantId;
      if (!map[key]) {
        map[key] = {
          key: key,
          fulfillType: info.fulfillType,
          merchantId: info.merchantId,
          merchantName: info.merchantName,
          merchantAvatar: info.merchantAvatar,
          isPointsGroup: false,
          items: []
        };
        groups.push(map[key]);
      }
      map[key].items.push(item);
    });
    groups.sort(function (a, b) {
      if (a.fulfillType === b.fulfillType) return a.merchantName.localeCompare(b.merchantName, 'zh');
      return a.fulfillType === 'pickup' ? -1 : 1;
    });
    /* 售罄验收的历史加购放到购物车最上面，避免被底栏和开关挡住。 */
    if (isRestockDemoOn()) {
      groups.forEach(function (group) {
        group.items.sort(function (a, b) {
          return (isRestocking(a) ? 0 : 1) - (isRestocking(b) ? 0 : 1);
        });
      });
      groups.sort(function (a, b) {
        var ar = a.items.some(isRestocking) ? 0 : 1;
        var br = b.items.some(isRestocking) ? 0 : 1;
        return ar - br;
      });
    }
    return groups;
  }

  function toggleGroup(merchantKey, checked) {
    var cart = ensureCart();
    var groups = groupCartItems(cart);
    var group = groups.find(function (g) {
      return g.key === merchantKey;
    });
    if (!group) return cart;
    group.items.forEach(function (item) {
      if (!isPointsExchangeItem(item) && !isCartLineSaleableNow(item)) {
        item.checked = false;
        return;
      }
      item.checked = !!checked;
    });
    writeCart(cart);
    return cart;
  }

  function itemUnitPrice(item) {
    if (isPointsExchangeItem(item)) return Number(item.money) || 0;
    if (item && item.source !== 'live' && global.UaSeckill && typeof global.UaSeckill.unitPrice === 'function') {
      var skPrice = global.UaSeckill.unitPrice(item);
      if (skPrice != null) return Number(skPrice);
    }
    if (item && item.source === 'live' && item.price != null) return Number(item.price);
    var p = PRODUCTS[item && item.id];
    if (p) return Number(p.price) || 0;
    if (item && item.price != null) return Number(item.price);
    return 0;
  }

  function matchProductSpec(product, raw) {
    var specs = mallProductSpecs(product);
    var text = raw == null ? '' : String(raw).trim();
    if (!specs.length) return text || (product && (product.defaultSpec || product.spec)) || '';
    if (specs.indexOf(text) >= 0) return text;
    var hits = text
      ? specs.filter(function (spec) {
          return spec.indexOf(text) >= 0;
        })
      : [];
    var preferred = product && product.defaultSpec ? String(product.defaultSpec) : '';
    if (hits.length) {
      if (hits.indexOf(preferred) >= 0) return preferred;
      hits.sort(function (a, b) {
        return a.length - b.length;
      });
      return hits[0];
    }
    if (specs.indexOf(preferred) >= 0) return preferred;
    return specs[0];
  }

  function itemSpecText(item) {
    if (isPointsExchangeItem(item)) return String(item.spec || '默认');
    var p = PRODUCTS[item && item.id];
    if (p) {
      var raw =
        item && item.spec != null && item.spec !== '' ? item.spec : p.defaultSpec || p.spec;
      return matchProductSpec(p, raw);
    }
    if (item && item.spec != null && item.spec !== '') return String(item.spec);
    return '';
  }

  /** 与直播间商品列表一致：快递 / 自提 */
  function fulfillTypeLabel(fulfillType) {
    return fulfillType === 'express' ? '快递' : '自提';
  }

  function cartItemFulfillLabel(item) {
    return fulfillTypeLabel(getCartItemMerchantInfo(item).fulfillType);
  }

  function cartItemHasMultiSpec(item) {
    if (isPointsExchangeItem(item)) return false;
    var p = PRODUCTS[item && item.id];
    return mallProductSpecs(p).length > 1;
  }

  function cartItemSpecRowHtml(item) {
    var text = escapeQuickSpec(itemSpecText(item));
    var specHtml = cartItemHasMultiSpec(item)
      ? '<button type="button" class="ua-cart-item__spec ua-cart-item__spec--pick" data-cart-spec="' +
        escapeQuickSpec(item.id) +
        '"><span class="ua-cart-item__spec-text">' +
        text +
        '</span></button>'
      : '<span class="ua-cart-item__spec">' + text + '</span>';
    return (
      '<div class="ua-cart-item__meta">' +
      '<span class="ua-cart-item__fulfill">' +
      cartItemFulfillLabel(item) +
      '</span>' +
      specHtml +
      '</div>'
    );
  }

  function getCartCount(cart) {
    cart = cart || ensureCart();
    return (cart.items || []).reduce(function (sum, item) {
      if (!isPointsExchangeItem(item) && !PRODUCTS[item.id]) return sum;
      return sum + (item.qty || 0);
    }, 0);
  }

  function readLiveCart() {
    try {
      var raw = localStorage.getItem(LIVE_CART_KEY);
      if (!raw) return { items: [] };
      var data = JSON.parse(raw);
      return data && Array.isArray(data.items) ? data : { items: [] };
    } catch (e) {
      return { items: [] };
    }
  }

  function writeLiveCart(liveCart) {
    localStorage.setItem(LIVE_CART_KEY, JSON.stringify(liveCart || { items: [] }));
  }

  function findLiveItem(liveCart, id) {
    return ((liveCart && liveCart.items) || []).find(function (it) {
      return it.id === id;
    });
  }

  function syncLiveItemToMallCart(liveItem) {
    if (!liveItem) return;
    var cart = ensureCart();
    var item = findItem(cart, liveItem.id);
    if (item) {
      if (item.fromLive) item.qty = liveItem.qty;
      else item.qty = Math.max(item.qty || 0, liveItem.qty || 0);
      item.checked = true;
      item.price = liveItem.price;
      item.spec = liveItem.spec;
      item.fromLive = true;
    } else {
      cart.items.push({
        id: liveItem.id,
        qty: liveItem.qty,
        checked: true,
        price: liveItem.price,
        spec: liveItem.spec,
        fromLive: true,
        source: 'mall'
      });
    }
    writeCart(cart);
  }

  function getLiveCartItems() {
    return readLiveCart().items.filter(function (item) {
      return PRODUCTS[item.id];
    });
  }

  function getLiveCartSummary() {
    var total = 0;
    var count = 0;
    getLiveCartItems().forEach(function (item) {
      total += Number(item.price || 0) * (item.qty || 0);
      count += item.qty || 0;
    });
    return { total: total, count: count };
  }

  function getCheckedSummary(cart) {
    cart = cart || ensureCart();
    var total = 0;
    var count = 0;
    var points = 0;
    var hasPoints = false;
    (cart.items || []).forEach(function (item) {
      if (!item.checked) return;
      if (isPointsExchangeItem(item)) {
        hasPoints = true;
        total += itemUnitPrice(item) * item.qty;
        points += (Number(item.points) || 0) * (item.qty || 0);
        count += item.qty;
        return;
      }
      var p = PRODUCTS[item.id];
      if (!p) return;
      if (!isProductSaleableNow(p)) return;
      total += itemUnitPrice(item) * item.qty;
      count += item.qty;
    });
    return { total: total, count: count, points: points, hasPoints: hasPoints };
  }

  function formatMoney(n) {
    return '¥' + Number(n || 0).toFixed(2);
  }

  function formatPriceLabel(n) {
    var num = Number(n || 0);
    if (num % 1 === 0) return String(num);
    return String(Math.round(num * 10) / 10);
  }

  function getProduct(id) {
    var live = findBLiveProduct(id);
    if (live) return live;
    return PRODUCTS[id] || PRODUCTS['beef-tendon'];
  }

  function syncBadges() {
    var count = getCartCount();
    document.querySelectorAll('[data-ua-cart-badge]').forEach(function (el) {
      if (count > 0) {
        el.hidden = false;
        el.textContent = String(count > 99 ? '99+' : count);
      } else {
        el.hidden = true;
        el.textContent = '';
      }
    });
  }

  function findItem(cart, id) {
    return (cart.items || []).find(function (it) {
      return it.id === id;
    });
  }

  function isProductSaleableNow(product) {
    if (!product) return false;
    if (global.UaProductSaleTime && typeof global.UaProductSaleTime.isSaleableNow === 'function') {
      return !!global.UaProductSaleTime.isSaleableNow(product);
    }
    return true;
  }

  function readSaleDemoForce() {
    if (!global.UaProductSaleTime || typeof global.UaProductSaleTime.readDemo !== 'function') {
      return 'auto';
    }
    return global.UaProductSaleTime.readDemo().force;
  }

  function readSaleDemoApplied() {
    if (!global.UaProductSaleTime || typeof global.UaProductSaleTime.readDemo !== 'function') {
      return 'all';
    }
    var applied = global.UaProductSaleTime.readDemo().applied;
    if (applied === 'on') return 'all';
    if (applied === 'off') return 'none';
    if (!applied) return 'all';
    return applied;
  }

  function writeSaleDemoApplied(applied) {
    if (!global.UaProductSaleTime || typeof global.UaProductSaleTime.writeDemo !== 'function') {
      return;
    }
    var v = applied === 'on' ? 'all' : applied === 'off' ? 'none' : applied;
    if (!v) v = 'all';
    global.UaProductSaleTime.writeDemo({ applied: v });
  }

  function stashCheckoutToast(msg) {
    try {
      if (msg) sessionStorage.setItem(CHECKOUT_TOAST_KEY, msg);
    } catch (e) {
      /* ignore */
    }
  }

  function consumeCheckoutToast() {
    try {
      var msg = sessionStorage.getItem(CHECKOUT_TOAST_KEY);
      if (!msg) return;
      sessionStorage.removeItem(CHECKOUT_TOAST_KEY);
      showToast(msg);
    } catch (e) {
      /* ignore */
    }
  }

  /**
   * 购物车/确认订单展示：仅「点立即下单/确认订单时勾选且校验失败」的行进失效；
   * 未勾选商品保持可售。点按钮按 force 校验勾选项。
   * asCheckout：确认页行可能没有 PRODUCTS（新人专区等），缺品仍视为可售。
   */
  function readInvalidIds() {
    if (!global.UaProductSaleTime || typeof global.UaProductSaleTime.readDemo !== 'function') {
      return [];
    }
    var ids = global.UaProductSaleTime.readDemo().invalidIds;
    return Array.isArray(ids) ? ids.map(String) : [];
  }

  function addInvalidIds(items) {
    if (!global.UaProductSaleTime || typeof global.UaProductSaleTime.writeDemo !== 'function') {
      return;
    }
    var ids = readInvalidIds();
    (items || []).forEach(function (it) {
      var id = String((it && it.id) || '');
      if (id && ids.indexOf(id) === -1) ids.push(id);
    });
    global.UaProductSaleTime.writeDemo({ invalidIds: ids });
  }

  function isMarkedInvalid(item) {
    return readInvalidIds().indexOf(String((item && item.id) || '')) !== -1;
  }

  function isLineSaleableByScene(item, scene, asCheckout) {
    if (!item) return false;
    if (isPointsExchangeItem(item) || item.isPointsExchange) return true;
    if (scene === 'all' || scene === 'on') return true;
    if (scene === 'none' || scene === 'off' || scene === 'storeRest') return false;
    if (scene === 'partial') {
      if (!PRODUCTS[item.id] && !item.id) return !!asCheckout;
      return isPartialLineSaleable(item);
    }
    var p = PRODUCTS[item.id];
    if (p) return isProductSaleableNow(p);
    return !!asCheckout;
  }

  function isCartLineSaleableNow(item) {
    if (isMarkedInvalid(item)) return false;
    return isLineSaleableByScene(item, 'all', false);
  }

  var partialSiblingOverride = null;

  function lineFulfillType(item) {
    if (item && (item.fulfillType === 'express' || item.fulfillType === 'pickup')) {
      return item.fulfillType;
    }
    var p = item && PRODUCTS[item.id];
    return p && p.fulfillType === 'express' ? 'express' : 'pickup';
  }

  /** 部分可售：有自提+快递时自提可售、快递失效；否则按行间隔拆，避免整单倒向一侧 */
  function listPartialShopLines(siblings) {
    var source = siblings || partialSiblingOverride || (ensureCart().items || []);
    var seen = [];
    var lines = [];
    (source || []).forEach(function (it) {
      if (!it || isPointsExchangeItem(it) || it.isPointsExchange) return;
      var id = String(it.id || '');
      if (!id) return;
      if (seen.indexOf(id) !== -1) return;
      seen.push(id);
      lines.push(it);
    });
    return lines;
  }

  function isPartialLineSaleable(item, siblings) {
    var lines = listPartialShopLines(siblings);
    var id = String((item && item.id) || '');
    var idx = -1;
    for (var i = 0; i < lines.length; i++) {
      if (String(lines[i].id) === id) {
        idx = i;
        break;
      }
    }
    if (idx < 0) return false;
    if (lines.length <= 1) return false;
    var hasPickup = false;
    var hasExpress = false;
    lines.forEach(function (it) {
      if (lineFulfillType(it) === 'express') hasExpress = true;
      else hasPickup = true;
    });
    if (hasPickup && hasExpress) return lineFulfillType(item) === 'pickup';
    return idx % 2 === 0;
  }

  function isCheckoutLineSaleableNow(item) {
    if (isMarkedInvalid(item)) return false;
    return isLineSaleableByScene(item, 'all', true);
  }

  function isLineSaleableByCheckoutForce(item) {
    /* 按商品自身窗口校验；店休息只让「跟随门店/平台」的商品不可售，快递24h/自定义/类目仍可过 */
    return isLineSaleableByScene(item, readSaleDemoForce(), true);
  }

  function lineDependsOnStoreHours(item) {
    if (!item) return true;
    if (readSaleDemoForce() === 'storeRest') return true;
    if (isPointsExchangeItem(item) || item.isPointsExchange) return false;
    var p = PRODUCTS[item.id];
    if (
      p &&
      global.UaProductSaleTime &&
      typeof global.UaProductSaleTime.dependsOnStoreHours === 'function'
    ) {
      return !!global.UaProductSaleTime.dependsOnStoreHours(p);
    }
    return true;
  }

  function commitUnsaleableApplied(result) {
    addInvalidIds(result.unsaleable);
    uncheckUnsaleableCartItems(result.unsaleable);
  }

  function showSaleDialog(opts) {
    opts = opts || {};
    var host = document.querySelector('.ua-mobile-shell') || document.body;
    var wrap = document.getElementById('uaSaleDialog');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'uaSaleDialog';
      wrap.className = 'ua-sale-dialog';
      host.appendChild(wrap);
    }
    wrap.innerHTML =
      '<div class="ua-sale-dialog__card" role="alertdialog" aria-modal="true">' +
      '<div class="ua-sale-dialog__title">' +
      (opts.title || '') +
      '</div>' +
      '<div class="ua-sale-dialog__text">' +
      (opts.text || '') +
      '</div>' +
      (opts.okText
        ? '<button type="button" class="ua-sale-dialog__ok" data-sale-dialog-ok>' +
          opts.okText +
          '</button>'
        : '') +
      '</div>';
    wrap.hidden = false;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      wrap.hidden = true;
      if (typeof opts.onDone === 'function') opts.onDone();
    }
    var ok = wrap.querySelector('[data-sale-dialog-ok]');
    if (ok) {
      /* 有确定按钮：只能手点关闭；未传 onDone 则刷新当页 */
      ok.addEventListener('click', function () {
        finish();
        if (typeof opts.onDone !== 'function') {
          global.location.reload();
        }
      });
      clearTimeout(showSaleDialog._t);
      return;
    }
    clearTimeout(showSaleDialog._t);
    showSaleDialog._t = setTimeout(finish, opts.duration || SALE_DIALOG_MS);
  }

  function allUnsaleableDialogText(unsaleable) {
    var list = unsaleable || [];
    var allFollowStore = !list.length || list.every(lineDependsOnStoreHours);
    if (isStoreRestingNow() && allFollowStore) return CHECKOUT_MSG_STORE_REST;
    return SALE_DIALOG_ALL;
  }

  function getCartCheckoutCandidates() {
    var cart = ensureCart();
    return (cart.items || []).filter(function (it) {
      if (!(isPointsExchangeItem(it) || PRODUCTS[it.id])) return false;
      return !!it.checked && isCartLineSaleableNow(it);
    });
  }

  function splitBySaleable(list, pred) {
    var saleable = [];
    var unsaleable = [];
    (list || []).forEach(function (item) {
      if (pred(item)) saleable.push(item);
      else unsaleable.push(item);
    });
    return { saleable: saleable, unsaleable: unsaleable };
  }

  function isStoreRestingNow() {
    if (global.UaProductSaleTime && typeof global.UaProductSaleTime.readDemo === 'function') {
      if (global.UaProductSaleTime.readDemo().force === 'storeRest') return true;
    }
    if (global.UaProductSaleTime && typeof global.UaProductSaleTime.isStoreOpenNowRaw === 'function') {
      return !global.UaProductSaleTime.isStoreOpenNowRaw();
    }
    return false;
  }

  function checkoutUnsaleableToast(saleableCount, unsaleableCount, unsaleable) {
    if (!unsaleableCount) return '';
    if (!saleableCount) return allUnsaleableDialogText(unsaleable);
    return SALE_DIALOG_PARTIAL_CART;
  }

  function writeCheckoutSnapshot(items) {
    try {
      sessionStorage.setItem(
        CHECKOUT_SNAPSHOT_KEY,
        JSON.stringify(
          (items || []).map(function (it) {
            return { id: it.id };
          })
        )
      );
    } catch (e) {
      /* ignore */
    }
  }

  function readCheckoutSnapshotIds() {
    try {
      var raw = sessionStorage.getItem(CHECKOUT_SNAPSHOT_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return (arr || [])
        .map(function (x) {
          return x && x.id;
        })
        .filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function uncheckUnsaleableCartItems(unsaleableItems) {
    var ids = {};
    (unsaleableItems || []).forEach(function (it) {
      if (it && it.id) ids[it.id] = true;
    });
    if (!Object.keys(ids).length) return ensureCart();
    var cart = ensureCart();
    var dirty = false;
    (cart.items || []).forEach(function (it) {
      if (ids[it.id] && it.checked) {
        it.checked = false;
        dirty = true;
      }
    });
    if (dirty) writeCart(cart);
    return cart;
  }

  function invalidGoodsDisplay(item) {
    if (!item) return { id: '', name: '', img: '' };
    if (item.isPointsExchange || isPointsExchangeItem(item)) {
      return {
        id: item.id,
        name: item.name || '',
        img: resolveCartAsset(item.img)
      };
    }
    var p = PRODUCTS[item.id] || {};
    return {
      id: item.id,
      name: item.name || p.shortName || p.name || '',
      img: item.img || p.img || ''
    };
  }

  function renderInvalidGoodsSection(items) {
    items = items || [];
    if (!items.length) return '';
    return (
      '<section class="ua-invalid-goods">' +
      '<div class="ua-invalid-goods__head">失效宝贝' +
      items.length +
      '件</div>' +
      items
        .map(function (item) {
          var d = invalidGoodsDisplay(item);
          return (
            '<article class="ua-invalid-goods__item">' +
            '<span class="ua-invalid-goods__mark">失效</span>' +
            '<div class="ua-invalid-goods__thumb"><img src="' +
            d.img +
            '" alt=""></div>' +
            '<div class="ua-invalid-goods__body">' +
            '<div class="ua-invalid-goods__name">' +
            d.name +
            '</div>' +
            '<div class="ua-invalid-goods__reason">' +
            INVALID_GOODS_REASON +
            '</div></div></article>'
          );
        })
        .join('') +
      '</section>'
    );
  }

  /** 商城卡片：商品自身窗口未到即展示「商品不可售」 */
  function shouldShowProductUnsaleableBadge(product) {
    if (!product) return false;
    if (
      global.UaProductSaleTime &&
      typeof global.UaProductSaleTime.shouldShowUnsaleableBadge === 'function'
    ) {
      return !!global.UaProductSaleTime.shouldShowUnsaleableBadge(product);
    }
    return !isProductSaleableNow(product);
  }

  function unsaleableLabel() {
    return (
      (global.UaProductSaleTime && global.UaProductSaleTime.UNSALEABLE_LABEL) || '商品不可售'
    );
  }

  function guardProductSaleable(product) {
    if (isProductSaleableNow(product)) return true;
    showToast(unsaleableLabel());
    return false;
  }

  function lowMarginBlock(product) {
    if (!window.LfLowMargin || !product) return '';
    var storeName = STORE.name;
    var storeId = STORE.id;
    if (window.UaStoreSwitch && typeof window.UaStoreSwitch.resolveCurrentStore === 'function') {
      var current = window.UaStoreSwitch.resolveCurrentStore();
      if (current && current.name) storeName = current.name;
      if (current && current.id) storeId = current.id;
    }
    return window.LfLowMargin.orderBlock({
      storeName: storeName,
      storeId: storeId,
      purchasePrice: product.purchasePrice,
      salePrice: product.price,
      category: product.category,
      productTags: product.productTags || product.tags || []
    });
  }

  function supplierMetaOfProduct(p) {
    if (getProductFulfillType(p) !== 'express') return null;
    var merchant = getProductMerchant(p || {});
    if (!merchant || !merchant.id) return null;
    var id = String(merchant.id || '').replace(/^supplier:/, '');
    if (!id) return null;
    return { id: id, name: merchant.name || id };
  }

  function blockIfSupplierDisabled(meta, silent) {
    if (!meta || !global.LfSupplierAvailability) return false;
    if (typeof global.LfSupplierAvailability.isDisabled === 'function' && !global.LfSupplierAvailability.isDisabled(meta)) {
      return false;
    }
    if (!silent && typeof global.LfSupplierAvailability.guard === 'function') {
      global.LfSupplierAvailability.guard(meta);
    } else if (!silent) {
      showToast('该供应商已停用，暂不可新增供货订单');
    }
    return true;
  }

  /* ============ 线上店（系统默认门店）不支持自提 ============
   * 用户当前门店是系统默认门店时，只能买快递商品：
   * - 商城 / 分类 / 搜索 / 详情：自提商品不展示
   * - 加购：自提商品拦截提示
   * - 购物车：自提商品自动移除，并提示可扫码进店
   * - 确认订单：含自提商品则整单拦截，关闭后回购物车 */
  var ONLINE_PICKUP_PURGED_KEY = 'ua_online_pickup_purged_v1';
  var ONLINE_PICKUP_BLOCKED_KEY = 'ua_online_pickup_blocked_v1';
  var suppressPickupPurge = false;
  var ONLINE_PICKUP_TITLE = '线上店暂不支持自提';
  var ONLINE_PICKUP_TIP = '当前为线上店，仅支持快递到家商品。如需购买自提商品，请扫码进入线下门店。';

  function onlineStoreBlocksPickup() {
    var api = global.UaStoreSwitch;
    if (!api || typeof api.isCurrentSystemDefault !== 'function') return false;
    try {
      return !!api.isCurrentSystemDefault();
    } catch (e) {
      return false;
    }
  }

  function isPickupBlockedProduct(p) {
    return !!p && getProductFulfillType(p) === 'pickup' && onlineStoreBlocksPickup();
  }

  function isPickupBlockedLine(item) {
    return !!item && lineFulfillType(item) === 'pickup' && onlineStoreBlocksPickup();
  }

  /** 购物车里的自提商品在线上店下直接移除（只写本地存储，不触发角标刷新，避免与 ensureCart 递归） */
  function purgeOnlineStorePickup(cart) {
    if (!cart || !Array.isArray(cart.items) || !cart.items.length) return 0;
    if (suppressPickupPurge || !onlineStoreBlocksPickup()) return 0;
    var kept = cart.items.filter(function (it) {
      return !(it && lineFulfillType(it) === 'pickup');
    });
    var removed = cart.items.length - kept.length;
    if (!removed) return 0;
    cart.items = kept;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      var prev = Number(sessionStorage.getItem(ONLINE_PICKUP_PURGED_KEY) || 0) || 0;
      sessionStorage.setItem(ONLINE_PICKUP_PURGED_KEY, String(prev + removed));
    } catch (e) {}
    return removed;
  }

  /**
   * 线上店不支持自提的提示弹窗。
   * opts.from 扫码后返回页；opts.backHref 有值时：弹窗内「返回购物车」与点遮罩关闭都会跳回该页。
   */
  function showOnlinePickupNotice(opts) {
    opts = opts || {};
    var from = opts.from || 'cart.html';
    var scanUrl =
      global.UaStoreSwitch && typeof global.UaStoreSwitch.scanHref === 'function'
        ? global.UaStoreSwitch.scanHref(from)
        : 'scan-store.html?from=' + encodeURIComponent(from);
    var backHref = opts.backHref || '';
    var ed = global.MdmArchiveEnableDisable;
    if (!ed || typeof ed.showUserNotice !== 'function') {
      showToast(ONLINE_PICKUP_TIP);
      if (backHref) setTimeout(function () { global.location.href = backHref; }, 1200);
      return;
    }
    /* 稍晚于「已切换至默认门店」那条弹窗，由本弹窗接替，避免被它盖掉 */
    setTimeout(function () {
      ed.showUserNotice({
        title: ONLINE_PICKUP_TITLE,
        message: opts.message || ONLINE_PICKUP_TIP,
        /* 主操作（橙色、右侧）：返回 / 我知道了；次操作（左侧描边）：扫码进店 */
        primaryText: backHref ? opts.backText || '返回购物车' : '我知道了',
        secondaryText: '扫码进店',
        onPrimary: backHref
          ? function () {
              global.location.href = backHref;
            }
          : null,
        onSecondary: function () {
          global.location.href = scanUrl;
        },
        onDismiss: backHref
          ? function () {
              global.location.href = backHref;
            }
          : null
      });
    }, 60);
  }

  function addToCart(id, qty, opts) {
    opts = opts || {};
    var addQty = qty || 1;
    var p = resolveLiveProduct(id) || PRODUCTS[id];
    if (isPickupBlockedProduct(p)) {
      if (!opts.silent) showToast(ONLINE_PICKUP_TITLE + '，请扫码进入线下门店后购买');
      return null;
    }
    if (p && isRestocking(p)) {
      if (!opts.silent) showToast(RESTOCK_LABEL);
      return null;
    }
    if (p && !isProductSaleableNow(p)) {
      if (!opts.silent) showToast(unsaleableLabel());
      return null;
    }
    var marginMsg = lowMarginBlock(p);
    if (marginMsg) {
      if (!opts.silent) showToast(marginMsg);
      return null;
    }
    if (blockIfSupplierDisabled(supplierMetaOfProduct(p), opts.silent)) return null;
    var price = opts.price != null ? opts.price : p ? p.price : 0;
    var spec = opts.spec != null ? opts.spec : p ? p.spec : '';

    if (opts.source === 'live') {
      var liveCart = readLiveCart();
      var liveItem = findLiveItem(liveCart, id);
      if (liveItem) {
        liveItem.qty += addQty;
        liveItem.price = price;
        liveItem.spec = spec;
      } else {
        liveCart.items.push({ id: id, qty: addQty, price: price, spec: spec });
        liveItem = findLiveItem(liveCart, id);
      }
      writeLiveCart(liveCart);
      syncLiveItemToMallCart(liveItem);
      return ensureCart();
    }

    var cart = ensureCart();
    var item = findItem(cart, id);
    var fulfillType = getProductFulfillType(p);
    var merchant = getProductMerchant(p || {});
    if (item) {
      item.qty += addQty;
      if (opts.spec != null) item.spec = spec;
      enrichCartItem(item);
    } else {
      cart.items.push(
        enrichCartItem({
          id: id,
          qty: addQty,
          checked: true,
          source: 'mall',
          price: price,
          spec: spec,
          fulfillType: fulfillType,
          merchantId: merchant && merchant.id,
          merchantName: merchant && merchant.name
        })
      );
    }
    writeCart(cart);
    return cart;
  }

  function setQty(id, qty) {
    var cart = ensureCart();
    var item = findItem(cart, id);
    if (!item) return cart;
    if (!isPointsExchangeItem(item)) {
      if (!isCartLineSaleableNow(item) && qty > (item.qty || 0)) {
        showToast(unsaleableLabel());
        return cart;
      }
    }
    var min = isPointsExchangeItem(item)
      ? Math.max(1, Math.round(Number(item.minSaleQty) || 1))
      : 1;
    item.qty = Math.max(min, qty);
    writeCart(cart);
    if (isPointsExchangeItem(item) && global.UaPointsMallOrder && global.UaPointsMallOrder.setCartLineQty) {
      global.UaPointsMallOrder.setCartLineQty(item.pointsCode, item.skuCode, item.qty);
    }
    return cart;
  }

  function removeCartItem(id) {
    var cart = ensureCart();
    var removing = findItem(cart, id);
    cart.items = (cart.items || []).filter(function (it) {
      return it.id !== id;
    });
    writeCart(cart);
    if (removing && isPointsExchangeItem(removing) && global.UaPointsMallOrder) {
      global.UaPointsMallOrder.removeFromShopCart(removing.pointsCode, removing.skuCode);
    }
    return cart;
  }

  function setLiveItemQty(id, qty, meta) {
    meta = meta || {};
    var liveCart = readLiveCart();
    var liveItem = findLiveItem(liveCart, id);
    var p = resolveLiveProduct(id);
    if (qty > 0 && p && !isProductSaleableNow(p)) {
      showToast(unsaleableLabel());
      return liveCart;
    }
    if (qty <= 0) {
      liveCart.items = liveCart.items.filter(function (it) {
        return it.id !== id;
      });
      writeLiveCart(liveCart);
      return liveCart;
    }
    if (liveItem) {
      liveItem.qty = qty;
      if (meta.price != null) liveItem.price = meta.price;
      if (meta.spec != null) liveItem.spec = meta.spec;
    } else {
      liveItem = {
        id: id,
        qty: qty,
        price: meta.price != null ? meta.price : getLivePrice(p),
        spec: meta.spec != null ? meta.spec : (getLiveSpecs(p)[0] && getLiveSpecs(p)[0].label) || (p && p.spec)
      };
      liveCart.items.push(liveItem);
    }
    writeLiveCart(liveCart);
    syncLiveItemToMallCart(liveItem);
    return liveCart;
  }

  function toggleItem(id, checked) {
    var cart = ensureCart();
    var item = findItem(cart, id);
    if (!item) return cart;
    if (!isPointsExchangeItem(item) && !isCartLineSaleableNow(item)) {
      item.checked = false;
      writeCart(cart);
      showToast(unsaleableLabel());
      return cart;
    }
    item.checked = !!checked;
    writeCart(cart);
    return cart;
  }

  function toggleAll(checked) {
    var cart = ensureCart();
    (cart.items || []).forEach(function (item) {
      if (!isPointsExchangeItem(item) && !isCartLineSaleableNow(item)) {
        item.checked = false;
        return;
      }
      item.checked = !!checked;
    });
    writeCart(cart);
    return cart;
  }

  function clearCart() {
    var cart = ensureCart();
    cart.items = [];
    writeCart(cart);
    try {
      global.sessionStorage.removeItem('ua_points_mall_cart_v1');
    } catch (e) { /* ignore */ }
    return cart;
  }

  function getCheckoutItems(opts) {
    opts = opts || {};
    /* 新人专区：立即购买草稿优先（不走购物车） */
    if (global.UaNewcomerZoneOrder && typeof global.UaNewcomerZoneOrder.getCheckoutItems === 'function') {
      var newcomerItems = global.UaNewcomerZoneOrder.getCheckoutItems();
      if (newcomerItems && newcomerItems.length) return newcomerItems;
    }
    var cart = ensureCart();
    var snapshotIds = opts && opts.fromSnapshot ? readCheckoutSnapshotIds() : [];
    return (cart.items || [])
      .filter(function (item) {
        if (!(isPointsExchangeItem(item) || PRODUCTS[item.id])) return false;
        if (snapshotIds.length) return snapshotIds.indexOf(item.id) !== -1;
        if (!item.checked) return false;
        if (opts && opts.includeUnsaleable) return true;
        if (isPointsExchangeItem(item)) return true;
        return isProductSaleableNow(PRODUCTS[item.id]);
      })
      .map(function (item) {
        if (isPointsExchangeItem(item)) {
          var info = getCartItemMerchantInfo(item);
          return {
            id: item.id,
            name: item.name,
            fullName: item.name,
            spec: itemSpecText(item),
            price: itemUnitPrice(item),
            img: resolveCartAsset(item.img),
            watermark: false,
            qty: item.qty,
            fulfillType: info.fulfillType,
            merchantId: info.merchantId,
            merchantName: info.merchantName,
            isPointsExchange: true,
            points: Number(item.points) || 0,
            money: Number(item.money) || 0,
            exchangeType: item.exchangeType,
            pointsCode: item.pointsCode,
            skuCode: item.skuCode,
            category: item.category || '',
            deliveryText:
              info.fulfillType === 'express' ? '预计2-3天送达' : '按履约方式配送'
          };
        }
        var p = PRODUCTS[item.id];
        var mallInfo = getCartItemMerchantInfo(item);
        return {
          id: p.id,
          name: p.shortName || p.name,
          fullName: p.name,
          spec: itemSpecText(item),
          price: itemUnitPrice(item),
          img: p.img,
          watermark: p.watermark,
          qty: item.qty,
          fulfillType: mallInfo.fulfillType,
          merchantId: mallInfo.merchantId,
          merchantName: mallInfo.merchantName,
          isPointsExchange: false,
          category: p.category || '',
          skipDemandSummary: !!(p.skipDemandSummary || (p.productTags && p.productTags.indexOf('不走订货单') >= 0)),
          productTags: p.productTags || [],
          deliveryText:
            mallInfo.fulfillType === 'express'
              ? (p.supplier && p.supplier.deliveryText) || '预计2-3天送达'
              : p.pickupBadge || STORE.pickupBadge || '后天可提'
        };
      });
  }

  function isSpotDirectCheckoutItem(item) {
    if (!item) return false;
    if ((item.fulfillType || '') === 'express') return false;
    if (item.skipDemandSummary || item.spotDirectVerify) return true;
    var tags = item.productTags || item.tags || [];
    if (tags.indexOf && tags.indexOf('不走订货单') >= 0) return true;
    var p = PRODUCTS[item.id];
    if (!p) return false;
    if (p.skipDemandSummary) return true;
    var pt = p.productTags || [];
    return pt.indexOf('不走订货单') >= 0;
  }

  function buildConfirmSplitOrders(items) {
    var groups = [];
    var map = {};
    (items || []).forEach(function (item) {
      var spot = isSpotDirectCheckoutItem(item);
      var key =
        item.fulfillType +
        ':' +
        item.merchantId +
        (item.fulfillType === 'pickup' ? (spot ? ':spot' : ':wh') : '');
      if (!map[key]) {
        map[key] = {
          key: key,
          fulfillType: item.fulfillType,
          merchantId: item.merchantId,
          merchantName: item.merchantName,
          spotDirect: !!(item.fulfillType === 'pickup' && spot),
          items: []
        };
        groups.push(map[key]);
      }
      map[key].items.push(item);
    });
    groups.sort(function (a, b) {
      if (a.fulfillType !== b.fulfillType) {
        return a.fulfillType === 'pickup' ? -1 : 1;
      }
      if (a.spotDirect !== b.spotDirect) return a.spotDirect ? -1 : 1;
      return String(a.merchantName).localeCompare(String(b.merchantName), 'zh');
    });
    return groups.map(function (group, index) {
      var qty = group.items.reduce(function (sum, it) {
        return sum + (it.qty || 0);
      }, 0);
      var packageLabel = '门店自提';
      if (group.fulfillType === 'express') packageLabel = '快递发货';
      else if (group.spotDirect) packageLabel = '现货自提';
      else packageLabel = '到店自提';
      return {
        key: group.key,
        fulfillType: group.fulfillType,
        merchantId: group.merchantId,
        merchantName: group.merchantName,
        spotDirect: !!group.spotDirect,
        packageNo: index + 1,
        packageLabel: packageLabel,
        timeText: group.items[0] ? group.items[0].deliveryText : '',
        items: group.items,
        totalQty: qty
      };
    });
  }

  /** 直播确认单行 → 与全页确认订单一致的 checkout item */
  function mapProductLineToCheckoutItem(p, line) {
    line = line || {};
    if (!p) return null;
    var fulfillType = getProductFulfillType(p);
    var merchant = getProductMerchant(p);
    var merchantName =
      fulfillType === 'express'
        ? getSupplierDisplayName(merchant) || (merchant && merchant.name) || ''
        : (merchant && merchant.name) || STORE.name;
    return {
      id: p.id,
      name: p.shortName || p.name,
      fullName: p.name,
      spec: line.spec != null ? String(line.spec) : String(p.spec || ''),
      price: Number(line.price != null ? line.price : getLivePrice(p)),
      img: p.img,
      watermark: !!p.watermark,
      qty: Number(line.qty) > 0 ? Number(line.qty) : 1,
      fulfillType: fulfillType,
      merchantId: merchant && merchant.id ? merchant.id : STORE.id,
      merchantName: merchantName,
      isPointsExchange: false,
      skipDemandSummary: !!(p.skipDemandSummary || (p.productTags && p.productTags.indexOf('不走订货单') >= 0)),
      productTags: p.productTags || [],
      deliveryText:
        fulfillType === 'express'
          ? (merchant && merchant.deliveryText) || '预计2-3天送达'
          : p.pickupBadge || STORE.pickupBadge || '后天可提'
    };
  }

  /** 确认订单金额/积分抵扣（全页与直播半遮罩共用） */
  function computeOrderConfirmPricing(items) {
    items = items || [];
    var splits = buildConfirmSplitOrders(items);
    var hasExpress = splits.some(function (s) {
      return s.fulfillType === 'express';
    });
    var hasPickup = splits.some(function (s) {
      return s.fulfillType === 'pickup';
    });
    var isNewcomerCheckout = items.some(function (it) {
      return !!it.isNewcomerExclusive;
    });
    var mallGoodsTotal = 0;
    var pointsExchangeCash = 0;
    var pointsExchangePts = 0;
    items.forEach(function (it) {
      if (it.isPointsExchange) {
        pointsExchangeCash += (Number(it.money) || 0) * (it.qty || 0);
        pointsExchangePts += (Number(it.points) || 0) * (it.qty || 0);
      } else {
        mallGoodsTotal += (Number(it.price) || 0) * (it.qty || 0);
      }
    });
    mallGoodsTotal = Math.round(mallGoodsTotal * 100) / 100;
    pointsExchangeCash = Math.round(pointsExchangeCash * 100) / 100;
    var goodsTotal = Math.round((mallGoodsTotal + pointsExchangeCash) * 100) / 100;
    var freight = 0;
    var cfg = global.MdmPointsMallConfig;
    var availablePts = (cfg && cfg.AVAILABLE_POINTS_DEMO) || 161;
    var ptsLeftForDeduct = Math.max(0, availablePts - pointsExchangePts);
    var deductInfo = isNewcomerCheckout
      ? {
          enabled: false,
          deductAmount: 0,
          pointsUsed: 0,
          eligibleAmount: 0,
          tip: '新人专区商品不支持积分抵扣'
        }
      : cfg && cfg.calcCashDeduction
        ? cfg.calcCashDeduction(
            items.filter(function (it) {
              return !it.isPointsExchange && !it.isNewcomerExclusive;
            }),
            ptsLeftForDeduct
          )
        : {
            enabled: false,
            deductAmount: 0,
            pointsUsed: 0,
            eligibleAmount: 0,
            tip: ''
          };
    if (pointsExchangePts > 0 && deductInfo.enabled) {
      deductInfo.tip =
        (deductInfo.deductAmount > 0
          ? '兑换已占 ' +
            pointsExchangePts +
            ' 积分，剩余可抵 ¥' +
            Number(deductInfo.deductAmount).toFixed(2)
          : '兑换已占 ' +
            pointsExchangePts +
            ' 积分，剩余积分不足抵现') +
        '（可用共 ' +
        availablePts +
        '）';
    }
    var masterOn = !(cfg && typeof cfg.isMasterEnabled === 'function') || cfg.isMasterEnabled();
    var hasMemberDiscount = !!(
      global.UAProfile &&
      typeof global.UAProfile.hasMemberDiscountBenefit === 'function' &&
      global.UAProfile.hasMemberDiscountBenefit()
    );
    if (!masterOn) {
      deductInfo = {
        enabled: false,
        hidden: true,
        deductAmount: 0,
        pointsUsed: 0,
        eligibleAmount: 0,
        tip: (cfg && cfg.POINTS_OFFLINE_TIP) || '积分能力已下线'
      };
    }
    var hidePointsCash =
      !masterOn || (!isNewcomerCheckout && mallGoodsTotal <= 0 && pointsExchangePts > 0);
    var couponBlockedReason = '';
    if (isNewcomerCheckout) couponBlockedReason = '新人专区商品不支持用券';
    else if (pointsExchangePts > 0) couponBlockedReason = '积分兑换商品不可与优惠券同享';
    else if (hasMemberDiscount) couponBlockedReason = '已享会员折扣，不可与优惠券同享';

    return {
      items: items,
      splits: splits,
      hasExpress: hasExpress,
      hasPickup: hasPickup,
      isNewcomerCheckout: isNewcomerCheckout,
      hasMemberDiscount: hasMemberDiscount,
      hidePointsCash: hidePointsCash,
      couponBlockedReason: couponBlockedReason,
      mallGoodsTotal: mallGoodsTotal,
      pointsExchangeCash: pointsExchangeCash,
      pointsExchangePts: pointsExchangePts,
      goodsTotal: goodsTotal,
      freight: freight,
      availablePts: availablePts,
      deductInfo: deductInfo,
      usePointsDeduct: !hidePointsCash && !isNewcomerCheckout && !!deductInfo.enabled
    };
  }

  function formatConfirmPointsPrice(item) {
    var pts = Number(item.points) || 0;
    var cash = Number(item.money) || 0;
    if (cash > 0) return pts + '积分 + ' + formatMoney(cash);
    return pts + '积分';
  }

  function calcConfirmPayable(pricing, usePointsDeduct) {
    var d =
      usePointsDeduct && pricing.deductInfo && pricing.deductInfo.enabled
        ? pricing.deductInfo
        : { deductAmount: 0 };
    return Math.max(
      0,
      Math.round((pricing.goodsTotal + pricing.freight - (d.deductAmount || 0)) * 100) /
        100
    );
  }

  function checkoutItemGoodsAmount(it) {
    if (it && it.isPointsExchange) {
      return Math.round((Number(it.money) || 0) * (it.qty || 1) * 100) / 100;
    }
    return Math.round((Number(it.price) || 0) * (it.qty || 1) * 100) / 100;
  }

  function mapCheckoutLineToOrderItem(it) {
    return {
      id: it.id,
      name: it.name,
      spec: it.spec || '',
      img: it.img || '',
      qty: it.isNewcomerExclusive ? 1 : it.qty,
      price: Number(it.price) || 0,
      points: Number(it.points) || 0,
      money: Number(it.money) || 0,
      isPointsExchange: !!it.isPointsExchange,
      isNewcomerExclusive: !!it.isNewcomerExclusive,
      newcomerCode: it.newcomerCode || '',
      pointsCode: it.pointsCode || '',
      skuCode: it.skuCode || '',
      fulfillType: it.fulfillType || '',
      skipDemandSummary: isSpotDirectCheckoutItem(it)
    };
  }

  /**
   * 用户 APP 零售拆单：自提按门店配送仓合并（现货直核仍单独一单）；快递仍按供应商拆。
   * 进货商城不走本函数。
   */
  function persistSplitUnpaidOrders(opts) {
    opts = opts || {};
    var allItems = opts.items || [];
    var pricing = opts.pricing || {};
    var usePointsDeduct = !!opts.usePointsDeduct;
    var d = opts.deduct || { pointsUsed: 0, deductAmount: 0 };
    var extra = opts.extra || {};
    var splitViews = buildConfirmSplitOrders(allItems);
    var groups = splitViews.length
      ? splitViews.map(function (g) {
          return {
            kind: g.spotDirect ? 'spot' : g.fulfillType === 'express' ? 'express' : 'wh',
            fulfillType: g.fulfillType,
            merchantId: g.merchantId,
            merchantName: g.merchantName,
            items: g.items
          };
        })
      : [{ kind: 'normal', fulfillType: '', merchantId: '', merchantName: '', items: allItems }];
    var totalGoods = allItems.reduce(function (s, it) {
      return s + checkoutItemGoodsAmount(it);
    }, 0);
    var freightTotal = Number(pricing.freight) || 0;
    var deductPts = usePointsDeduct ? Number(d.pointsUsed) || 0 : 0;
    var deductAmt = usePointsDeduct ? Number(d.deductAmount) || 0 : 0;
    var groupId = global.UaOrdersStore ? global.UaOrdersStore.genOrderNo() : String(Date.now());
    var nos = groups.map(function (_, i) {
      return global.UaOrdersStore ? global.UaOrdersStore.genOrderNo() : String(Date.now() + i);
    });
    var remainFreight = freightTotal;
    var remainDeductAmt = deductAmt;
    var remainDeductPts = deductPts;
    var saved = [];
    groups.forEach(function (group, idx) {
      var goodsTotal = Math.round(
        group.items.reduce(function (s, it) {
          return s + checkoutItemGoodsAmount(it);
        }, 0) * 100
      ) / 100;
      var last = idx === groups.length - 1;
      var share = totalGoods > 0 ? goodsTotal / totalGoods : 1 / groups.length;
      var freight = 0;
      if (group.kind !== 'spot') {
        freight = last ? remainFreight : Math.round(freightTotal * share * 100) / 100;
        remainFreight = Math.round((remainFreight - freight) * 100) / 100;
      } else if (last) {
        freight = remainFreight;
        remainFreight = 0;
      }
      var thisDeductAmt = last
        ? remainDeductAmt
        : Math.round(deductAmt * share * 100) / 100;
      remainDeductAmt = Math.round((remainDeductAmt - thisDeductAmt) * 100) / 100;
      var thisDeductPts = last ? remainDeductPts : Math.round(deductPts * share);
      remainDeductPts -= thisDeductPts;
      var exchangePts = group.items.reduce(function (s, it) {
        return s + (it.isPointsExchange ? (Number(it.points) || 0) * (it.qty || 1) : 0);
      }, 0);
      var payable = Math.round((goodsTotal + freight - thisDeductAmt) * 100) / 100;
      if (payable < 0) payable = 0;
      var siblingNos = nos.filter(function (n) {
        return n !== nos[idx];
      });
      var payload = Object.assign(
        {
          orderNo: nos[idx],
          status: 'unpaid',
          store: {id:STORE.id,name:STORE.name,address:STORE.address},
          requiresStoreWork: group.fulfillType !== 'express',
          fulfillmentValid: true,
          createdAt: global.UaOrdersStore ? global.UaOrdersStore.nowText() : '',
          exchangePoints: exchangePts,
          deductPoints: thisDeductPts,
          deductAmount: thisDeductAmt,
          goodsTotal: goodsTotal,
          freight: freight,
          payable: payable,
          payLabel:
            exchangePts > 0 && payable > 0
              ? exchangePts + '积分 + ¥' + payable.toFixed(2)
              : exchangePts > 0
                ? exchangePts + '积分'
                : '¥' + payable.toFixed(2),
          items: group.items.map(mapCheckoutLineToOrderItem),
          splitGroupId: groups.length > 1 ? groupId : '',
          siblingOrderNo: siblingNos[0] || '',
          siblingOrderNos: siblingNos,
          splitKind: group.kind,
          fulfillType: group.fulfillType || '',
          supplierName: group.fulfillType === 'express' ? group.merchantName || '' : ''
        },
        extra
      );
      saved.push(global.UaOrdersStore ? global.UaOrdersStore.upsert(payload) : payload);
    });
    return saved;
  }

  function markSplitOrdersPaid(first) {
    var seen = {};
    var list = [];
    function pushOrder(order) {
      if (!order || !order.orderNo || seen[order.orderNo]) return;
      seen[order.orderNo] = true;
      list.push(order);
    }
    pushOrder(first);
    ((first && first.siblingOrderNos) || []).forEach(function (no) {
      if (global.UaOrdersStore && global.UaOrdersStore.getByNo) {
        pushOrder(global.UaOrdersStore.getByNo(no));
      }
    });
    if (!list.length && first) list = [first];
    return list.map(function (order) {
      var nextStatus = order.splitKind === 'spot' ? 'pickup' : 'shipping';
      var one = null;
      if (global.UaOrdersStore && order.orderNo) {
        one = global.UaOrdersStore.updateStatus(order.orderNo, nextStatus);
      }
      if (!one) {
        one = Object.assign({}, order, { status: nextStatus });
        if (global.UaOrdersStore && one.orderNo) one = global.UaOrdersStore.upsert(one);
      }
      return one;
    });
  }

  function hrefAfterSplitPay(paidList) {
    if (paidList && paidList.length > 1) return 'orders.html';
    var paid = paidList && paidList[0];
    if (global.UaOrdersStore && global.UaOrdersStore.buildDetailHref && paid) {
      return global.UaOrdersStore.buildDetailHref(paid);
    }
    return (
      'order-detail.html?status=' +
      encodeURIComponent((paid && paid.status) || 'shipping') +
      '&orderNo=' +
      encodeURIComponent((paid && paid.orderNo) || '')
    );
  }

  function getConfirmDeductDisplay(pricing, usePointsDeduct) {
    var deductInfo = pricing.deductInfo || {};
    var pointsExchangePts = pricing.pointsExchangePts || 0;
    var d =
      usePointsDeduct && deductInfo.enabled
        ? deductInfo
        : { deductAmount: 0, pointsUsed: 0 };
    var text = '未使用';
    var muted = true;
    if (!deductInfo.enabled || !(deductInfo.eligibleAmount > 0)) {
      text = deductInfo.tip || '不可用';
      muted = true;
    } else if (usePointsDeduct && d.deductAmount > 0) {
      text =
        pointsExchangePts > 0
          ? '已抵 ¥' +
            d.deductAmount.toFixed(2) +
            '（兑换已占' +
            pointsExchangePts +
            '积分）'
          : '已抵 ' + d.pointsUsed + '积分（-¥' + d.deductAmount.toFixed(2) + '）';
      muted = false;
    } else {
      text =
        pointsExchangePts > 0 && deductInfo.tip ? deductInfo.tip : '不使用抵扣';
      muted = true;
    }
    return {
      text: text,
      muted: muted,
      deductAmount: d.deductAmount || 0,
      pointsUsed: d.pointsUsed || 0,
      payable: calcConfirmPayable(pricing, usePointsDeduct)
    };
  }

  function formatConfirmPayLabel(pricing, payable) {
    var pts = pricing.pointsExchangePts || 0;
    if (pts > 0 && payable > 0) return pts + '积分 + ' + formatMoney(payable);
    if (pts > 0) return pts + '积分';
    return formatMoney(payable);
  }

  function escapeConfirmHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function maskShippingPhone(phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (digits.length >= 7) {
      return digits.slice(0, 3) + '****' + digits.slice(-4);
    }
    return String(phone || '');
  }

  function readConfirmShippingAddress() {
    try {
      var raw = sessionStorage.getItem(CONFIRM_SHIPPING_ADDR_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.full) {
          return {
            contact: parsed.contact || DEFAULT_SHIPPING_ADDRESS.contact,
            phone: parsed.phone || DEFAULT_SHIPPING_ADDRESS.phone,
            full: parsed.full
          };
        }
      }
    } catch (e) {
      /* ignore */
    }
    return {
      contact: DEFAULT_SHIPPING_ADDRESS.contact,
      phone: DEFAULT_SHIPPING_ADDRESS.phone,
      full: DEFAULT_SHIPPING_ADDRESS.full
    };
  }

  function writeConfirmShippingAddress(addr) {
    if (!addr || !addr.full) return;
    try {
      sessionStorage.setItem(
        CONFIRM_SHIPPING_ADDR_KEY,
        JSON.stringify({
          contact: addr.contact || DEFAULT_SHIPPING_ADDRESS.contact,
          phone: addr.phone || DEFAULT_SHIPPING_ADDRESS.phone,
          full: addr.full
        })
      );
    } catch (e) {
      /* ignore */
    }
  }

  function applyPickedAddressForConfirm() {
    try {
      var raw = sessionStorage.getItem('ua_refund_picked_address');
      if (!raw) return false;
      var picked = JSON.parse(raw);
      sessionStorage.removeItem('ua_refund_picked_address');
      if (!picked || !picked.full) return false;
      writeConfirmShippingAddress({
        contact: picked.contact || DEFAULT_SHIPPING_ADDRESS.contact,
        phone:
          maskShippingPhone(picked.phone) ||
          picked.phone ||
          DEFAULT_SHIPPING_ADDRESS.phone,
        full: picked.full
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function openConfirmAddressBook() {
    var returnTo = 'order-confirm.html' + (window.location.search || '');
    window.location.href =
      'order-refund-address-book.html?addrFrom=order_confirm&from=' +
      encodeURIComponent(returnTo);
  }

  /**
   * 确认订单共用内容（全页 / 直播半遮罩）
   * @returns {{ html: string, pricing: object, payable: number, splits: array, hasExpress: boolean, hasPickup: boolean }}
   */
  function buildSharedOrderConfirmView(items, remarks, pricing, usePointsDeduct, invalidItems) {
    remarks = remarks || {};
    items = items || [];
    invalidItems = invalidItems || [];
    pricing = pricing || computeOrderConfirmPricing(items);
    if (usePointsDeduct == null) usePointsDeduct = pricing.usePointsDeduct;
    var splits = pricing.splits;
    var hasExpress = pricing.hasExpress;
    var hasPickup = pricing.hasPickup;
    var freight = pricing.freight;
    var goodsTotal = pricing.goodsTotal;
    var pointsExchangePts = pricing.pointsExchangePts || 0;
    var deductDisp = getConfirmDeductDisplay(pricing, usePointsDeduct);
    var payable = deductDisp.payable;
    var couponText = pricing.couponBlockedReason
      ? pricing.couponBlockedReason
      : pricing.isNewcomerCheckout
        ? '新人专区不可用券'
        : '暂无可用优惠券';
    var shippingAddr = readConfirmShippingAddress();

    var shopIcon =
      '<svg class="ua-confirm-split__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M9 22V12h6v10"/></svg>';
    var chevron =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>';
    var rowChevron =
      '<svg class="ua-confirm-row__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>';

    function renderItemRow(item) {
      var nameHtml = item.isNewcomerExclusive
        ? '<span class="ua-cart-item__tag">新人专享</span>' + item.name
        : item.isPointsExchange
          ? '<span class="ua-cart-item__tag">积分兑换</span>' + item.name
          : item.name;
      var priceHtml = item.isPointsExchange
        ? formatConfirmPointsPrice(item)
        : formatMoney(item.price);
      return (
        '<div class="ua-confirm-item' +
        (item.isPointsExchange ? ' ua-confirm-item--points' : '') +
        (item.isNewcomerExclusive ? ' ua-confirm-item--newcomer' : '') +
        '">' +
        '<div class="ua-confirm-item__thumb">' +
        '<img src="' +
        item.img +
        '" alt="">' +
        (isRestocking(item) ? restockMaskHtml() : '') +
        (item.watermark
          ? '<span class="ua-shop-watermark ua-shop-watermark--sm">生产验证商品<br>请勿下单</span>'
          : '') +
        '</div>' +
        '<div class="ua-confirm-item__body">' +
        '<div class="ua-confirm-item__name">' +
        nameHtml +
        '</div>' +
        '<span class="ua-confirm-item__spec">' +
        item.spec +
        '</span>' +
        '<div class="ua-confirm-item__bottom">' +
        '<span class="ua-confirm-item__price' +
        (item.isPointsExchange ? ' ua-confirm-item__price--points' : '') +
        '">' +
        priceHtml +
        '</span>' +
        '<span class="ua-confirm-item__qty">x' +
        item.qty +
        '</span></div></div></div>'
      );
    }

    function renderPkgBody(split) {
      if (split.items.length === 1) return renderItemRow(split.items[0]);
      var thumbs = split.items
        .slice(0, 4)
        .map(function (item) {
          return (
            '<div class="ua-confirm-pkg__thumb"><img src="' +
            item.img +
            '" alt="">' +
            (isRestocking(item) ? restockMaskHtml() : '') +
            '</div>'
          );
        })
        .join('');
      return (
        '<div class="ua-confirm-pkg__multi">' +
        '<div class="ua-confirm-pkg__thumbs">' +
        thumbs +
        '</div>' +
        '<button type="button" class="ua-confirm-pkg__count" data-expand-split="' +
        split.key +
        '">共' +
        split.totalQty +
        '件' +
        chevron +
        '</button></div>' +
        '<div class="ua-confirm-pkg__detail" data-split-detail="' +
        split.key +
        '" hidden>' +
        split.items.map(renderItemRow).join('') +
        '</div>'
      );
    }

    var pickupStoreHtml = hasPickup
      ? '<div class="ua-confirm-split__store">' +
        '<div class="ua-confirm-split__store-label">自提门店</div>' +
        '<div class="ua-confirm-split__store-name">' +
        STORE.name +
        '</div>' +
        '<p class="ua-confirm-split__store-addr">' +
        STORE.address +
        '</p>' +
        '<div class="ua-confirm-split__store-meta">' +
        STORE.contact +
        ' · 距您' +
        (STORE.distance || '180m') +
        '</div></div>'
      : '';

    var pickupStoreShown = false;
    var splitsHtml = splits
      .map(function (split) {
        var tagClass =
          split.fulfillType === 'express'
            ? 'ua-confirm-split__tag--express'
            : split.spotDirect
              ? 'ua-confirm-split__tag--spot'
              : 'ua-confirm-split__tag--pickup';
        var tagText =
          split.fulfillType === 'express'
            ? '快递到家'
            : split.spotDirect
              ? '现货自提'
              : '门店自提';
        var storeBlock = '';
        if (split.fulfillType === 'pickup' && !pickupStoreShown) {
          storeBlock = pickupStoreHtml;
          pickupStoreShown = true;
        }
        return (
          '<section class="ua-confirm-split" data-split-key="' +
          split.key +
          '">' +
          '<div class="ua-confirm-split__head">' +
          shopIcon +
          '<span class="ua-confirm-split__name">' +
          split.merchantName +
          '</span>' +
          '<span class="ua-confirm-split__tag ' +
          tagClass +
          '">' +
          tagText +
          '</span></div>' +
          storeBlock +
          '<div class="ua-confirm-pkg">' +
          '<div class="ua-confirm-pkg__head">' +
          '<span class="ua-confirm-pkg__label">包裹' +
          split.packageNo +
          '（' +
          split.packageLabel +
          '）</span>' +
          '<span class="ua-confirm-pkg__time">' +
          split.timeText +
          ' · 包邮' +
          '</span></div>' +
          renderPkgBody(split) +
          '<div class="ua-confirm-pkg__remark">' +
          '<span class="ua-confirm-pkg__remark-label">备注</span>' +
          '<input type="text" class="ua-confirm-pkg__remark-input" data-remark-split="' +
          split.key +
          '" placeholder="填写备注（50字以内）" maxlength="50" value="' +
          (remarks[split.key] || '') +
          '">' +
          '</div></div></section>'
        );
      })
      .join('');

    var addressHtml = hasExpress
      ? '<button type="button" class="ua-confirm-card ua-confirm-address" data-confirm-address aria-label="变更收货地址">' +
        '<span class="ua-confirm-address__pin" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 00-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 00-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"/></svg>' +
        '</span>' +
        '<div class="ua-confirm-address__body">' +
        '<div class="ua-confirm-address__user"><span>' +
        escapeConfirmHtml(shippingAddr.contact) +
        '</span><span>' +
        escapeConfirmHtml(shippingAddr.phone) +
        '</span></div>' +
        '<p class="ua-confirm-address__text">' +
        escapeConfirmHtml(shippingAddr.full) +
        '</p>' +
        '</div>' +
        '<svg class="ua-confirm-address__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>' +
        '</button>'
      : '';

    var optionsHtml =
      '<section class="ua-confirm-card ua-confirm-options">' +
      '<button type="button" class="ua-confirm-row" data-confirm-invoice>' +
      '<span class="ua-confirm-row__label">发票抬头</span>' +
      '<span class="ua-confirm-row__value">不开发票</span>' +
      rowChevron +
      '</button>' +
      '<button type="button" class="ua-confirm-row" data-confirm-coupon>' +
      '<span class="ua-confirm-row__label">优惠券</span>' +
      '<span class="ua-confirm-row__value ua-confirm-row__value--muted" data-confirm-coupon-text>' +
      couponText +
      '</span>' +
      rowChevron +
      '</button>' +
      '<button type="button" class="ua-confirm-row" data-confirm-points' +
      (pricing.hidePointsCash ? ' hidden' : '') +
      '>' +
      '<span class="ua-confirm-row__label">积分抵扣</span>' +
      '<span class="ua-confirm-row__value' +
      (deductDisp.muted ? ' ua-confirm-row__value--muted' : '') +
      '" data-confirm-points-text>' +
      deductDisp.text +
      '</span>' +
      rowChevron +
      '</button></section>';

    var summaryHtml =
      '<section class="ua-confirm-card ua-confirm-summary">' +
      '<div class="ua-confirm-summary__row"><span>商品总价</span><span data-confirm-goods-total>' +
      formatMoney(goodsTotal) +
      '</span></div>' +
      '<div class="ua-confirm-summary__row" data-confirm-exchange-row' +
      (pointsExchangePts > 0 ? '' : ' hidden') +
      '><span>积分兑换</span><span data-confirm-exchange-pts>' +
      pointsExchangePts +
      '积分</span></div>' +
      '<div class="ua-confirm-summary__row"><span class="ua-confirm-summary__label">运费' +
      '<button type="button" class="ua-confirm-summary__help" data-confirm-freight-help aria-label="运费说明">i</button></span>' +
      '<span data-confirm-freight>' +
      (freight > 0 ? formatMoney(freight) : '免运费') +
      '</span></div>' +
      '<div class="ua-confirm-summary__row"><span>优惠券</span><span class="ua-confirm-summary__discount" data-confirm-coupon-discount>-¥0.00</span></div>' +
      '<div class="ua-confirm-summary__row" data-confirm-deduct-summary-row' +
      (deductDisp.deductAmount > 0 ? '' : ' hidden') +
      '><span>积分抵扣</span><span class="ua-confirm-summary__discount" data-confirm-deduct-amount>-¥' +
      Number(deductDisp.deductAmount || 0).toFixed(2) +
      '</span></div>' +
      '<div class="ua-confirm-summary__row ua-confirm-summary__row--total"><span>合计</span><strong data-confirm-sum>' +
      formatConfirmPayLabel(pricing, payable) +
      '</strong></div></section>';

    var agreeHtml =
      '<label class="ua-confirm-agree">' +
      '<button type="button" class="ua-shop-check is-checked" data-confirm-agree aria-checked="true"></button>' +
      '<span>我已阅读并同意《交易服务协议》</span></label>';

    return {
      html:
        addressHtml +
        splitsHtml +
        renderInvalidGoodsSection(invalidItems) +
        optionsHtml +
        summaryHtml +
        agreeHtml,
      pricing: pricing,
      goodsTotal: goodsTotal,
      freight: freight,
      payable: payable,
      usePointsDeduct: usePointsDeduct,
      hasExpress: hasExpress,
      hasPickup: hasPickup,
      splits: splits
    };
  }

  function syncSharedOrderConfirmAmounts(host, pricing, usePointsDeduct, payEls) {
    if (!host || !pricing) return calcConfirmPayable(pricing, usePointsDeduct);
    var disp = getConfirmDeductDisplay(pricing, usePointsDeduct);
    var payable = disp.payable;
    var goodsEl = host.querySelector('[data-confirm-goods-total]');
    if (goodsEl) goodsEl.textContent = formatMoney(pricing.goodsTotal);
    var freightEl = host.querySelector('[data-confirm-freight]');
    if (freightEl) {
      freightEl.textContent =
        pricing.freight > 0 ? formatMoney(pricing.freight) : '免运费';
    }
    var couponEl = host.querySelector('[data-confirm-coupon-discount]');
    if (couponEl) couponEl.textContent = '-¥0.00';
    var exchangeRow = host.querySelector('[data-confirm-exchange-row]');
    var exchangePtsEl = host.querySelector('[data-confirm-exchange-pts]');
    if (exchangeRow) exchangeRow.hidden = !(pricing.pointsExchangePts > 0);
    if (exchangePtsEl) {
      exchangePtsEl.textContent = (pricing.pointsExchangePts || 0) + '积分';
    }
    var deductRow = host.querySelector('[data-confirm-deduct-summary-row]');
    var deductAmt = host.querySelector('[data-confirm-deduct-amount]');
    if (deductRow) deductRow.hidden = !(disp.deductAmount > 0);
    if (deductAmt) {
      deductAmt.textContent = '-¥' + Number(disp.deductAmount || 0).toFixed(2);
    }
    var deductText = host.querySelector('[data-confirm-points-text]');
    if (deductText) {
      deductText.textContent = disp.text;
      deductText.classList.toggle('ua-confirm-row__value--muted', disp.muted);
    }
    var sumEl = host.querySelector('[data-confirm-sum]');
    if (sumEl) sumEl.textContent = formatConfirmPayLabel(pricing, payable);
    var payLabel = formatConfirmPayLabel(pricing, payable);
    (payEls || []).forEach(function (el) {
      if (!el) return;
      el.innerHTML = payLabel;
    });
    var sheetAmount = document.getElementById('confirmPaySheetAmount');
    if (sheetAmount) {
      var pts = pricing.pointsExchangePts || 0;
      sheetAmount.textContent =
        pts > 0 && payable > 0
          ? '扣 ' + pts + '积分，付 ' + formatMoney(payable)
          : payable > 0
            ? formatMoney(payable)
            : pts > 0
              ? '扣除 ' + pts + '积分'
              : formatMoney(0);
    }
    return payable;
  }

  function bindSharedOrderConfirmInteractions(host, view, remarks, hooks) {
    if (!host || !view) return;
    remarks = remarks || {};
    hooks = hooks || {};
    host.querySelectorAll('[data-remark-split]').forEach(function (input) {
      input.addEventListener('input', function () {
        remarks[input.getAttribute('data-remark-split')] = input.value || '';
      });
    });
    host.querySelectorAll('[data-expand-split]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-expand-split');
        var detail = host.querySelector('[data-split-detail="' + key + '"]');
        if (!detail) return;
        var open = detail.hidden;
        detail.hidden = !open;
        var group = (view.splits || []).find(function (s) {
          return s.key === key;
        });
        var chevron =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>';
        btn.innerHTML =
          (open ? '收起' : '共' + (group ? group.totalQty : '') + '件') + chevron;
      });
    });
    var addr = host.querySelector('[data-confirm-address]');
    if (addr) {
      addr.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (hooks.onAddress) {
          hooks.onAddress();
          return;
        }
        openConfirmAddressBook();
      });
    }
    var invoice = host.querySelector('[data-confirm-invoice]');
    if (invoice) {
      invoice.addEventListener('click', function () {
        showToast('发票设置（演示）');
      });
    }
    var coupon = host.querySelector('[data-confirm-coupon]');
    if (coupon) {
      coupon.addEventListener('click', function () {
        if (hooks.onCoupon) hooks.onCoupon();
        else if (view.pricing && view.pricing.couponBlockedReason) {
          showToast(view.pricing.couponBlockedReason);
        } else showToast('暂无可用优惠券');
      });
    }
    var points = host.querySelector('[data-confirm-points]');
    if (points) {
      points.addEventListener('click', function () {
        if (hooks.onPointsDeduct) hooks.onPointsDeduct();
        else showToast('积分抵扣（演示）');
      });
    }
    var freightHelp = host.querySelector('[data-confirm-freight-help]');
    if (freightHelp) {
      freightHelp.addEventListener('click', function () {
        showToast('零售自提、快递均包邮，不收取运费');
      });
    }
    var agree = host.querySelector('[data-confirm-agree]');
    if (agree) {
      agree.addEventListener('click', function () {
        var next = !agree.classList.contains('is-checked');
        agree.classList.toggle('is-checked', next);
        agree.setAttribute('aria-checked', next ? 'true' : 'false');
      });
    }
  }

  function getLivePrice(p) {
    if (!p) return 0;
    return p.livePrice != null ? p.livePrice : p.price;
  }

  function getLiveSpecs(p) {
    if (p && p.liveSpecs && p.liveSpecs.length) return p.liveSpecs;
    return [{ label: String(p.spec || ''), price: getLivePrice(p) }];
  }

  function showToast(msg) {
    var el = document.getElementById('uaShopToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'uaShopToast';
      el.className = 'ua-shop-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.hidden = true;
    }, 1600);
  }

  var LIVE_MARKETING_DENY = '当前门店不支持';
  var LIVE_MARKETING_DEMO_KEY = 'ua_live_marketing_store_demo_v1';

  function currentLiveStoreRef() {
    try {
      var api = window.UaStoreSwitch;
      if (api) {
        var current = null;
        if (typeof api.readBind === 'function' && typeof api.resolveCurrentStore === 'function') {
          var bind = api.readBind();
          if (bind) current = api.resolveCurrentStore(bind);
        }
        if (!current && typeof api.getSystemDefaultStore === 'function') current = api.getSystemDefaultStore();
        if (current && (current.name || current.id)) {
          return { storeId: current.id || '', name: current.name || current.homeName || '' };
        }
      }
    } catch (e) {}
    return { storeId: STORE.id, name: STORE.name };
  }

  /** 营销选店限制开启且当前门店未同时满足合同已签署、保证金达到应保有。 */
  function marketingLiveDenied() {
    try {
      var demo = localStorage.getItem(LIVE_MARKETING_DEMO_KEY);
      if (demo === 'allow') return false;
      if (demo === 'deny') return true;
    } catch (e) {}
    if (!window.LfLowMargin || typeof window.LfLowMargin.marketingReleased !== 'function') return false;
    return !window.LfLowMargin.marketingReleased(currentLiveStoreRef());
  }

  function blockLiveMarketing() {
    if (!marketingLiveDenied()) return false;
    showToast(LIVE_MARKETING_DENY);
    return true;
  }

  function mountLiveMarketingDemo() {
    if (!document.querySelector('.ua-live-room') || document.getElementById('uaLiveMktDemo')) return;
    var mode = 'follow';
    try {
      var saved = localStorage.getItem(LIVE_MARKETING_DEMO_KEY);
      if (saved === 'allow' || saved === 'deny') mode = saved;
    } catch (e) {}
    var panel = document.createElement('div');
    panel.className = 'ua-live-goods-demo ua-live-mkt-demo';
    panel.id = 'uaLiveMktDemo';
    panel.innerHTML =
      '<div class="ua-live-goods-demo__title">营销参与验收开关</div>' +
      '<label class="ua-live-goods-demo__row">参与状态' +
      '<select id="uaLiveMktDemoMode">' +
      '<option value="follow"' + (mode === 'follow' ? ' selected' : '') + '>跟随门店</option>' +
      '<option value="deny"' + (mode === 'deny' ? ' selected' : '') + '>当前门店不支持</option>' +
      '<option value="allow"' + (mode === 'allow' ? ' selected' : '') + '>当前门店支持</option>' +
      '</select></label>' +
      '<button type="button" class="ua-live-goods-demo__apply" id="uaLiveMktDemoApply">应用并刷新</button>';
    document.body.appendChild(panel);
    var apply = document.getElementById('uaLiveMktDemoApply');
    if (!apply) return;
    apply.addEventListener('click', function () {
      var sel = document.getElementById('uaLiveMktDemoMode');
      var next = sel ? sel.value : 'follow';
      try {
        if (next === 'allow' || next === 'deny') localStorage.setItem(LIVE_MARKETING_DEMO_KEY, next);
        else localStorage.removeItem(LIVE_MARKETING_DEMO_KEY);
      } catch (err) {}
      window.location.reload();
    });
  }

  var MALL_CATEGORIES = [
    { id: 'daily', name: '日用百货', img: '../assets/shop/cat-daily.svg', products: ['beef-tendon'] },
    { id: 'meat', name: '肉禽蛋品', img: '../assets/shop/cat-meat.svg', products: ['beef-tendon', 'duck-mix'] },
    { id: 'dairy', name: '乳品烘焙', img: '../assets/shop/cat-dairy.svg', products: ['wonton-corn', 'dumpling'] },
    { id: 'seafood', name: '水产生鲜', img: '../assets/shop/cat-seafood.svg', products: ['wonton-pork', 'duck-mix'] },
    { id: 'veg', name: '蔬菜水果', img: '../assets/shop/cat-veg.svg', products: ['wonton-pork', 'wonton-corn'] },
    { id: 'snack', name: '休闲零食', img: '../assets/shop/cat-snack.svg', products: ['dumpling', 'wonton-corn'] },
    { id: 'grain', name: '粮油调味', img: '../assets/shop/cat-grain.svg', products: ['duck-mix', 'dumpling'] },
    {
      id: 'test',
      name: '生产测试商',
      img: '../assets/shop/cat-test.svg',
      products: ['steak-eye', 'veg-box', 'tissue', 'dumpling', 'wonton-pork', 'wonton-corn', 'duck-mix']
    }
  ];

  function getMallCategory(id) {
    return (
      MALL_CATEGORIES.find(function (c) {
        return c.id === id;
      }) || MALL_CATEGORIES[MALL_CATEGORIES.length - 1]
    );
  }

  var quickSpecState = {
    product: null,
    spec: '',
    picks: {},
    qty: 1,
    view: 'list',
    views: {},
    onConfirm: null
  };

  function sortedSpecGroups(product) {
    var groups = product && product.specGroups;
    if (!groups || !groups.length) return [];
    return groups
      .map(function (group, index) {
        return {
          name: String(group.name || '规格'),
          clientSort: Number(group.clientSort) || 0,
          values: (group.values || []).map(function (value) {
            return String(value);
          }).filter(Boolean),
          order: index
        };
      })
      .filter(function (group) {
        return group.values.length;
      })
      .sort(function (a, b) {
        if (b.clientSort !== a.clientSort) return b.clientSort - a.clientSort;
        return a.order - b.order;
      });
  }

  function joinSpecPicks(groups, picks) {
    return (groups || [])
      .map(function (group) {
        return (picks && picks[group.name]) || group.values[0] || '';
      })
      .filter(Boolean)
      .join(' ');
  }

  function parseSpecPicks(product, text) {
    var groups = sortedSpecGroups(product);
    var picks = {};
    var raw = String(text || '');
    groups.forEach(function (group) {
      var values = group.values.slice().sort(function (a, b) {
        return b.length - a.length;
      });
      var matched = group.values[0];
      values.some(function (value) {
        if (raw.indexOf(value) >= 0) {
          matched = value;
          return true;
        }
        return false;
      });
      picks[group.name] = matched;
    });
    return picks;
  }

  function mallProductSpecs(product) {
    if (!product) return [];
    if (product.specs && product.specs.length) return product.specs.slice();
    if (product.defaultSpec) return [String(product.defaultSpec)];
    if (product.spec) return [String(product.spec)];
    return [];
  }

  function escapeQuickSpec(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  function quickSpecIcon(kind) {
    if (kind === 'list') {
      return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    }
    return '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.6" y="1.6" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9.2" y="1.6" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="1.6" y="9.2" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9.2" y="9.2" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
  }

  function closeQuickSpecSheet() {
    var sheet = document.getElementById('mallSpecSheet');
    if (sheet) sheet.hidden = true;
  }

  function renderQuickSpecQty() {
    quickSpecState.qty = Math.max(1, quickSpecState.qty || 1);
    var qtyEl = document.getElementById('mallSkuQty');
    if (qtyEl) qtyEl.textContent = String(quickSpecState.qty);
    var minus = document.getElementById('mallSkuMinus');
    if (minus) minus.disabled = quickSpecState.qty <= 1;
  }

  function renderQuickSpecSummary() {
    var product = quickSpecState.product;
    if (!product) return;
    var thumb = document.getElementById('mallSkuThumb');
    if (thumb) {
      if (product.img) thumb.src = product.img;
      else thumb.removeAttribute('src');
      thumb.alt = product.name || '';
    }
    var priceEl = document.getElementById('mallSkuPrice');
    if (priceEl) {
      var amount = Number(product.price);
      var cash = isNaN(amount) ? '0.00' : amount.toFixed(2);
      var points = Number(product.points || product.pointPrice || 0);
      priceEl.innerHTML =
        '<span class="ua-gd-sku__cash"><small>¥</small>' +
        cash +
        '</span>' +
        (points > 0 ? '<span class="ua-gd-sku__plus">+' + points + '积分</span>' : '');
    }
    var nameEl = document.getElementById('mallSkuName');
    if (nameEl) {
      var title = product.name || '';
      if (Number(product.points || product.pointPrice || 0) > 0) title = '【积分兑换】' + title;
      nameEl.textContent = title;
    }
    var picked = document.getElementById('mallSkuPicked');
    if (picked) picked.textContent = '已选 ' + (quickSpecState.spec || '');
  }

  function specChoiceHtml(value, active, gallery, img, attrs) {
    var picture = img ? '<img src="' + escapeQuickSpec(img) + '" alt="">' : '';
    return (
      '<button type="button" class="' +
      (gallery ? 'ua-gd-sku__card' : 'ua-gd-sku__chip') +
      (active ? ' is-active' : '') +
      '" ' +
      attrs +
      '>' +
      picture +
      '<span>' +
      escapeQuickSpec(value) +
      '</span></button>'
    );
  }

  function specSectionHtml(title, values, selected, gallery, img, groupName, showView) {
    var viewBtn = showView
      ? '<button type="button" class="ua-gd-sku__view" data-mall-spec-view>' +
        (gallery ? quickSpecIcon('list') + '<span>列表</span>' : quickSpecIcon('gallery') + '<span>大图</span>') +
        '</button>'
      : '';
    var chips = values
      .map(function (value) {
        return specChoiceHtml(
          value,
          value === selected,
          gallery,
          img,
          'data-mall-spec="' +
            escapeQuickSpec(value) +
            '" data-mall-spec-group="' +
            escapeQuickSpec(groupName) +
            '"'
        );
      })
      .join('');
    return (
      '<div class="ua-gd-sku__section">' +
      '<div class="ua-gd-sku__section-head">' +
      '<div class="ua-gd-sku__label">' +
      escapeQuickSpec(title) +
      '</div>' +
      viewBtn +
      '</div>' +
      '<div class="ua-gd-sku__specs' +
      (gallery ? ' is-gallery' : '') +
      '">' +
      chips +
      '</div></div>'
    );
  }

  function renderQuickSpecOptions() {
    var host = document.getElementById('mallSpecSections');
    if (!host) return;
    var product = quickSpecState.product;
    var groups = sortedSpecGroups(product);
    var img = (product && product.img) || '';
    if (groups.length) {
      var anyMulti = groups.some(function (group) {
        return group.values.length > 1;
      });
      if (!anyMulti) quickSpecState.view = 'list';
      var gallery = anyMulti && quickSpecState.view === 'gallery';
      quickSpecState.spec = joinSpecPicks(groups, quickSpecState.picks);
      host.innerHTML = groups
        .map(function (group, index) {
          var title = groups.length > 1 ? group.name : '规格';
          return specSectionHtml(
            title,
            group.values,
            quickSpecState.picks[group.name],
            gallery,
            index === 0 ? img : '',
            group.name,
            index === 0 && anyMulti
          );
        })
        .join('');
      return;
    }
    var specs = mallProductSpecs(product);
    var multi = specs.length > 1;
    if (!multi) quickSpecState.view = 'list';
    host.innerHTML = specSectionHtml(
      '规格',
      specs,
      quickSpecState.spec,
      multi && quickSpecState.view === 'gallery',
      img,
      '',
      multi
    );
  }

  function ensureQuickSpecSheet() {
    if (document.getElementById('mallSpecSheet')) return;
    var host = document.querySelector('.ua-mobile-shell') || document.body;
    var sheet = document.createElement('div');
    sheet.className = 'ua-gd-sheet ua-gd-sheet--sku';
    sheet.id = 'mallSpecSheet';
    sheet.hidden = true;
    sheet.innerHTML =
      '<div class="ua-gd-sheet__mask" data-mall-spec-close></div>' +
      '<div class="ua-gd-sheet__panel ua-gd-sku" role="dialog" aria-modal="true" aria-label="选择规格">' +
      '  <button type="button" class="ua-gd-sku__close" data-mall-spec-close aria-label="关闭">×</button>' +
      '  <div class="ua-gd-sku__head">' +
      '    <img class="ua-gd-sku__thumb" id="mallSkuThumb" src="" alt="">' +
      '    <div class="ua-gd-sku__meta">' +
      '      <div class="ua-gd-sku__price" id="mallSkuPrice"></div>' +
      '      <div class="ua-gd-sku__name" id="mallSkuName"></div>' +
      '      <div class="ua-gd-sku__picked" id="mallSkuPicked">已选</div>' +
      '    </div>' +
      '  </div>' +
      '  <div id="mallSpecSections"></div>' +
      '  <div class="ua-gd-sku__qty-row">' +
      '    <div class="ua-gd-sku__label">购买数量</div>' +
      '    <div class="ua-gd-sku__stepper">' +
      '      <button type="button" id="mallSkuMinus" aria-label="减少">−</button>' +
      '      <span id="mallSkuQty">1</span>' +
      '      <button type="button" id="mallSkuPlus" aria-label="增加">+</button>' +
      '    </div>' +
      '  </div>' +
      '  <button type="button" class="ua-gd-sku__buy" id="mallSpecConfirm">加入购物车</button>' +
      '</div>';
    host.appendChild(sheet);
    sheet.addEventListener('click', function (e) {
      if (e.target.closest('[data-mall-spec-close]')) {
        closeQuickSpecSheet();
        return;
      }
      if (e.target.closest('[data-mall-spec-view]')) {
        quickSpecState.view = quickSpecState.view === 'gallery' ? 'list' : 'gallery';
        renderQuickSpecOptions();
        return;
      }
      var specBtn = e.target.closest('[data-mall-spec]');
      if (specBtn) {
        var groupName = specBtn.getAttribute('data-mall-spec-group') || '';
        var specValue = specBtn.getAttribute('data-mall-spec');
        if (groupName && sortedSpecGroups(quickSpecState.product).length) {
          quickSpecState.picks[groupName] = specValue;
          quickSpecState.spec = joinSpecPicks(sortedSpecGroups(quickSpecState.product), quickSpecState.picks);
        } else {
          quickSpecState.spec = specValue;
        }
        renderQuickSpecOptions();
        renderQuickSpecSummary();
        return;
      }
      if (e.target.closest('#mallSkuMinus')) {
        if (quickSpecState.qty > 1) quickSpecState.qty -= 1;
        renderQuickSpecQty();
        return;
      }
      if (e.target.closest('#mallSkuPlus')) {
        if (quickSpecState.qty < 99) quickSpecState.qty += 1;
        renderQuickSpecQty();
        return;
      }
      if (e.target.closest('#mallSpecConfirm')) {
        if (!quickSpecState.spec) {
          showToast('请选择规格');
          return;
        }
        var done = quickSpecState.onConfirm;
        var spec = quickSpecState.spec;
        var qty = quickSpecState.qty;
        closeQuickSpecSheet();
        if (typeof done === 'function') done(spec, qty);
      }
    });
  }

  function openQuickSpecSheet(product, onConfirm, opts) {
    opts = opts || {};
    ensureQuickSpecSheet();
    var specs = mallProductSpecs(product);
    var groups = sortedSpecGroups(product);
    var preferred = opts.spec || product.defaultSpec || product.spec || specs[0] || '';
    if (groups.length) {
      quickSpecState.picks = parseSpecPicks(product, preferred);
      preferred = joinSpecPicks(groups, quickSpecState.picks);
    } else if (specs.indexOf(preferred) < 0) {
      preferred = specs[0] || preferred;
    }
    var qty = Math.round(Number(opts.qty) || 1);
    if (qty < 1) qty = 1;
    if (qty > 99) qty = 99;
    quickSpecState.product = product;
    quickSpecState.spec = preferred;
    quickSpecState.qty = qty;
    quickSpecState.onConfirm = onConfirm;
    var confirmBtn = document.getElementById('mallSpecConfirm');
    if (confirmBtn) confirmBtn.textContent = opts.confirmText || '加入购物车';
    renderQuickSpecSummary();
    renderQuickSpecQty();
    renderQuickSpecOptions();
    var sheet = document.getElementById('mallSpecSheet');
    if (sheet) sheet.hidden = false;
  }

  function promptMallAdd(id, after) {
    var prod = PRODUCTS[id];
    if (!prod) return;
    if (isRestocking(prod)) {
      showToast(RESTOCK_LABEL);
      return;
    }
    if (!guardProductSaleable(prod)) return;
    var specs = mallProductSpecs(prod);
    function finish(spec, qty) {
      if (addToCart(id, qty || 1, { spec: spec }) == null) return;
      showToast('已加入购物车');
      if (typeof after === 'function') after();
    }
    if (specs.length <= 1) {
      finish(specs[0] || prod.defaultSpec || prod.spec || '', 1);
      return;
    }
    openQuickSpecSheet(prod, finish);
  }

  function initMallPage() {
    ensureCart();
    syncBadges();

    var scroll = document.getElementById('mallScroll');
    var head = document.getElementById('mallHead');
    var page = document.querySelector('.ua-mall-page');
    if (scroll && head) {
      var onScroll = function () {
        var compact = scroll.scrollTop > 40;
        head.classList.toggle('is-compact', compact);
        if (page) page.classList.toggle('is-compact', compact);
      };
      scroll.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    document.querySelectorAll('.ua-mall-subtab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.ua-mall-subtab').forEach(function (t) {
          t.classList.remove('is-active');
        });
        tab.classList.add('is-active');
      });
    });

    document.querySelectorAll('.ua-mall-cat[data-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-cat') || 'test';
        window.location.href = 'category.html?cat=' + encodeURIComponent(cat);
      });
    });

    document.querySelectorAll('[data-add-product]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var id = btn.getAttribute('data-add-product');
        promptMallAdd(id, syncMallAddButtons);
      });
    });

    syncMallAddButtons();
    applyMallSaleableState();
    mountRestockDemo();
    if (global.UaProductSaleTime && global.UaProductSaleTime.mountDemoPanel) {
      global.UaProductSaleTime.mountDemoPanel({ className: 'ua-sale-time-demo--mall' });
    }

    document.querySelectorAll('[data-goods-id]').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-add-product]')) return;
        var id = card.getAttribute('data-goods-id');
        window.location.href = 'goods-detail.html?id=' + encodeURIComponent(id);
      });
    });

    var searchInput = document.querySelector('.ua-mall-search__input');
    function goMallSearch() {
      var kw = searchInput ? String(searchInput.value || '').trim() : '';
      if (!kw) {
        showToast('请输入商品名称');
        return;
      }
      window.location.href = 'category.html?q=' + encodeURIComponent(kw);
    }
    var searchBtn = document.getElementById('mallSearchBtn');
    if (searchBtn) searchBtn.addEventListener('click', goMallSearch);
    if (searchInput) {
      searchInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          goMallSearch();
        }
      });
    }
  }

  function initCategoryPage() {
    ensureCart();
    syncBadges();

    var params = new URLSearchParams(window.location.search);
    var state = {
      catId: params.get('cat') || 'test',
      sort: 'default',
      priceDir: 'asc',
      keyword: params.get('q') || ''
    };

    var topnav = document.getElementById('catTopnav');
    var allGrid = document.getElementById('catAllGrid');
    var listEl = document.getElementById('catProductList');
    var emptyEl = document.getElementById('catEmpty');
    var titleEl = document.getElementById('catTitle');
    var salesBtn = document.getElementById('catSortSales');
    var priceBtn = document.getElementById('catSortPrice');
    var searchInput = document.getElementById('catSearchInput');
    if (searchInput && state.keyword) searchInput.value = state.keyword;
    var allPanel = document.getElementById('catAllPanel');
    var cartTotalEl = document.getElementById('catCartTotal');
    var checkoutBtn = document.getElementById('catCheckoutBtn');
    var backEl = document.getElementById('catBack');
    if (backEl) backEl.setAttribute('href', 'mall.html');

    var cartIconSvg =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.2 11h9.6L19 8H7"/></svg>';

    function syncCartBar() {
      var cart = ensureCart();
      var total = 0;
      var count = 0;
      (cart.items || []).forEach(function (item) {
        if (!PRODUCTS[item.id]) return;
        total += itemUnitPrice(item) * (item.qty || 0);
        count += item.qty || 0;
      });
      if (cartTotalEl) cartTotalEl.textContent = formatMoney(total);
      if (checkoutBtn) checkoutBtn.disabled = count <= 0;
      syncBadges();
    }

    function formatCatPrice(price) {
      var n = Number(price || 0).toFixed(2);
      var parts = n.split('.');
      return (
        '<small>¥</small>' +
        parts[0] +
        '<span class="ua-cat-item__decimal">.' +
        parts[1] +
        '</span>'
      );
    }

    function getCategoryProducts() {
      var kw = String(state.keyword || '').trim().toLowerCase();
      var list;
      if (kw) {
        /* 搜索结果：全库匹配，不可售仍展示并打标；线上店下自提商品不展示 */
        list = Object.keys(PRODUCTS)
          .map(function (id) {
            return PRODUCTS[id];
          })
          .filter(function (p) {
            return (
              !!p &&
              !isPickupBlockedProduct(p) &&
              String(p.shortName || p.name || '')
                .toLowerCase()
                .indexOf(kw) >= 0
            );
          });
      } else {
        /* 分类浏览：不可售下架不展示 */
        var cat = getMallCategory(state.catId);
        list = (cat.products || [])
          .map(function (id) {
            return PRODUCTS[id];
          })
          .filter(function (p) {
            return !!p && isProductSaleableNow(p) && !isRestocking(p) && !isPickupBlockedProduct(p);
          });
      }
      if (state.sort === 'price') {
        list = list.slice().sort(function (a, b) {
          var d = Number(a.price) - Number(b.price);
          return state.priceDir === 'desc' ? -d : d;
        });
      } else if (state.sort === 'sales') {
        list = list.slice().sort(function (a, b) {
          return Number(b.sold || 0) - Number(a.sold || 0);
        });
      }
      return list;
    }

    function renderTopnav() {
      if (!topnav) return;
      topnav.innerHTML = MALL_CATEGORIES.map(function (cat) {
        return (
          '<button type="button" class="ua-cat-topitem' +
          (cat.id === state.catId ? ' is-active' : '') +
          '" data-cat="' +
          cat.id +
          '" role="tab" aria-selected="' +
          (cat.id === state.catId ? 'true' : 'false') +
          '">' +
          '<img class="ua-cat-topitem__img" src="' +
          cat.img +
          '" alt="">' +
          '<span class="ua-cat-topitem__label">' +
          cat.name +
          '</span></button>'
        );
      }).join('');
      topnav.querySelectorAll('[data-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectCategory(btn.getAttribute('data-cat'));
        });
      });
      var active = topnav.querySelector('.ua-cat-topitem.is-active');
      if (active && typeof active.scrollIntoView === 'function') {
        active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      }
    }

    function renderAllGrid() {
      if (!allGrid) return;
      allGrid.innerHTML = MALL_CATEGORIES.map(function (cat) {
        return (
          '<button type="button" class="ua-cat-all-panel__item' +
          (cat.id === state.catId ? ' is-active' : '') +
          '" data-cat="' +
          cat.id +
          '">' +
          '<img src="' +
          cat.img +
          '" alt="">' +
          '<span>' +
          cat.name +
          '</span></button>'
        );
      }).join('');
      allGrid.querySelectorAll('[data-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectCategory(btn.getAttribute('data-cat'));
          closeAllPanel();
        });
      });
    }

    function renderProducts() {
      var cat = getMallCategory(state.catId);
      var searching = !!String(state.keyword || '').trim();
      if (titleEl) titleEl.textContent = searching ? '搜索结果' : cat.name;
      document.title = searching
        ? '搜索结果 · 用户 APP'
        : cat.name + ' · 分类 · 用户 APP';
      var list = getCategoryProducts();
      var cart = ensureCart();
      if (emptyEl) emptyEl.hidden = list.length > 0;
      if (!listEl) return;
      listEl.innerHTML = list
        .map(function (p) {
          var item = findItem(cart, p.id);
          var qty = item && item.qty ? item.qty : 0;
          var restocking = isRestocking(p);
          var unsaleable = !restocking && !isProductSaleableNow(p);
          var marginMsg = restocking ? '' : lowMarginBlock(p);
          var blocked = unsaleable || !!marginMsg;
          var blockLabel = unsaleable ? unsaleableLabel() : '低利润不可下单';
          return (
            '<article class="ua-cat-item' +
            (restocking ? ' is-restocking' : '') +
            (blocked ? ' is-unsaleable' : '') +
            '" data-goods-id="' +
            p.id +
            '">' +
            '<div class="ua-cat-item__img">' +
            '<img src="' +
            p.img +
            '" alt="' +
            (p.shortName || p.name) +
            '">' +
            (restocking ? restockMaskHtml() : '') +
            (blocked
              ? '<span class="ua-sale-unsaleable-badge">' + blockLabel + '</span>'
              : '') +
            (p.watermark
              ? '<span class="ua-shop-watermark ua-shop-watermark--sm">生产验证商品<br>请勿下单</span>'
              : '') +
            '</div>' +
            '<div class="ua-cat-item__body">' +
            '<h3 class="ua-cat-item__name">' +
            (p.shortName || p.name) +
            '</h3>' +
            '<div class="ua-cat-item__foot">' +
            '<span class="ua-cat-item__price">' +
            formatCatPrice(p.price) +
            '</span>' +
            (restocking
              ? '<button type="button" class="ua-cat-item__add is-restocking" disabled aria-label="' +
                RESTOCK_LABEL +
                '">' +
                cartIconSvg +
                '</button>'
              : blocked
              ? '<button type="button" class="ua-cat-item__add is-unsaleable" disabled aria-label="' +
                blockLabel +
                '">' +
                cartIconSvg +
                '</button>'
              : '<button type="button" class="ua-cat-item__add' +
                (qty > 0 ? ' is-qty' : '') +
                '" data-add-product="' +
                p.id +
                '" aria-label="加入购物车">' +
                (qty > 0 ? 'x' + qty : cartIconSvg) +
                '</button>') +
            '</div></div></article>'
          );
        })
        .join('');

      listEl.querySelectorAll('[data-add-product]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var id = btn.getAttribute('data-add-product');
          promptMallAdd(id, function () {
            renderProducts();
            syncCartBar();
          });
        });
      });
      listEl.querySelectorAll('[data-goods-id]').forEach(function (row) {
        row.addEventListener('click', function (e) {
          if (e.target.closest('[data-add-product]')) return;
          var id = row.getAttribute('data-goods-id');
          window.location.href =
            'goods-detail.html?id=' + encodeURIComponent(id) + '&from=category.html%3Fcat%3D' + encodeURIComponent(state.catId);
        });
      });
    }

    function syncSortUI() {
      if (salesBtn) salesBtn.classList.toggle('is-active', state.sort === 'sales');
      if (priceBtn) {
        priceBtn.classList.toggle('is-active', state.sort === 'price');
        if (state.sort === 'price') priceBtn.setAttribute('data-price-dir', state.priceDir);
        else priceBtn.removeAttribute('data-price-dir');
      }
    }

    function selectCategory(catId) {
      state.catId = catId || state.catId;
      if (!getMallCategory(state.catId)) state.catId = 'test';
      var url = new URL(window.location.href);
      url.searchParams.set('cat', state.catId);
      window.history.replaceState({}, '', url.toString());
      renderTopnav();
      renderAllGrid();
      renderProducts();
    }

    function openAllPanel() {
      if (allPanel) allPanel.hidden = false;
      renderAllGrid();
    }

    function closeAllPanel() {
      if (allPanel) allPanel.hidden = true;
    }

    if (salesBtn) {
      salesBtn.addEventListener('click', function () {
        state.sort = 'sales';
        syncSortUI();
        renderProducts();
      });
    }
    if (priceBtn) {
      priceBtn.addEventListener('click', function () {
        if (state.sort === 'price') {
          state.priceDir = state.priceDir === 'asc' ? 'desc' : 'asc';
        } else {
          state.sort = 'price';
          state.priceDir = 'asc';
        }
        syncSortUI();
        renderProducts();
      });
    }
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.keyword = searchInput.value || '';
        renderProducts();
      });
    }
    document.getElementById('catAllBtn') &&
      document.getElementById('catAllBtn').addEventListener('click', openAllPanel);
    document.getElementById('catAllClose') &&
      document.getElementById('catAllClose').addEventListener('click', closeAllPanel);
    document.getElementById('catAllMask') &&
      document.getElementById('catAllMask').addEventListener('click', closeAllPanel);
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', function () {
        if (checkoutBtn.disabled) {
          showToast('请先添加商品');
          return;
        }
        window.location.href = 'cart.html';
      });
    }

    window.addEventListener('ua-shop-cart-change', function () {
      renderProducts();
      syncCartBar();
    });

    renderTopnav();
    renderAllGrid();
    syncSortUI();
    renderProducts();
    syncCartBar();
    mountRestockDemo();
    if (global.UaProductSaleTime && global.UaProductSaleTime.mountDemoPanel) {
      global.UaProductSaleTime.mountDemoPanel({ className: 'ua-sale-time-demo--cat' });
    }
  }

  function getProductFulfillType(product) {
    if (!fromLiveSafe() && product && global.UaSeckill && typeof global.UaSeckill.resolve === 'function') {
      var hit = global.UaSeckill.resolve(product, { spec: product.defaultSpec || product.spec });
      if (hit && hit.showSeckill && hit.deliveryMode === 'express') return 'express';
      if (hit && hit.showSeckill && hit.deliveryMode === 'pickup') return 'pickup';
    }
    return product && product.fulfillType === 'express' ? 'express' : 'pickup';
  }

  function fromLiveSafe() {
    try {
      if (String(window.location.pathname || '').indexOf('live-room') >= 0) return true;
      var from = new URLSearchParams(window.location.search || '').get('from') || '';
      return from.indexOf('live-room') >= 0;
    } catch (e) {
      return false;
    }
  }

  function getProductMerchant(product) {
    if (getProductFulfillType(product) === 'express') {
      return product.supplier || SUPPLIER_LENGFENG;
    }
    return product.store || STORE;
  }

  function mergeGoodsDetailProduct(p) {
    if (!p) return p;
    var base = PRODUCTS[p.id] || {};
    var specs = p.specs && p.specs.length ? p.specs : base.specs;
    if ((!specs || !specs.length) && p.liveSpecs && p.liveSpecs.length) {
      specs = p.liveSpecs.map(function (s) {
        return s.label;
      });
    }
    return Object.assign({}, base, p, {
      specs: specs || [],
      defaultSpec: p.defaultSpec || p.spec || base.defaultSpec || (specs && specs[0]) || '',
      heroTags: p.heroTags && p.heroTags.length ? p.heroTags : base.heroTags || [],
      detailImg: p.detailImg || base.detailImg || p.img || '',
      reviewCount: p.reviewCount != null ? p.reviewCount : base.reviewCount || 0,
      serviceText: p.serviceText || base.serviceText || '坏了包退 三天内到货',
      sold: p.sold != null ? p.sold : base.sold || 0
    });
  }

  function bindGoodsDetailPage(options) {
    options = options || {};
    var embedded = !!options.embedded;
    var fromLive = !!options.fromLive || embedded;
    var product = null;
    var selectedSpec = '';
    var sheetIntent = 'pick';
    var specQty = 1;
    var specView = 'list';
    var specViews = {};
    var specPicks = {};
    var fulfillType = 'pickup';
    var merchant = STORE;
    var livePreview = false;
    var bound = false;

    function setText(id, text) {
      var el = document.getElementById(id);
      if (el) el.textContent = text;
    }

    function openSheet(name) {
      var sheet = document.getElementById(
        name === 'fulfill' ? 'goodsDetailFulfillSheet' : 'goodsDetailSpecSheet'
      );
      if (sheet) sheet.hidden = false;
    }

    function closeSheet(name) {
      if (!name || name === 'spec') {
        var specSheet = document.getElementById('goodsDetailSpecSheet');
        if (specSheet) specSheet.hidden = true;
        sheetIntent = 'pick';
      }
      if (!name || name === 'fulfill') {
        var fulfillSheet = document.getElementById('goodsDetailFulfillSheet');
        if (fulfillSheet) fulfillSheet.hidden = true;
      }
    }

    function renderFulfillSheet() {
      var list = document.getElementById('goodsDetailFulfillList');
      if (!list) return;
      var items =
        fulfillType === 'express'
          ? [
              {
                title: '快递配送',
                desc:
                  '本商品由供应商发货，经快递送达。发货仓：' +
                  (merchant.warehouse || '冷丰中央仓') +
                  '；' +
                  (merchant.deliveryText || '预计3天内发货') +
                  '。'
              },
              {
                title: '供应商',
                desc:
                  (getSupplierDisplayName(merchant) || merchant.name || '供应商') +
                  '（' +
                  (merchant.meta || '') +
                  '）负责备货与发货。'
              },
              {
                title: '售后说明',
                desc: '签收后如有质量问题，可按订单售后流程申请退换货。'
              }
            ]
          : [
              {
                title: '门店自提',
                desc:
                  '本商品支持到店自提。提货点：' +
                  (merchant.name || product.pickupStore || STORE.name) +
                  '；' +
                  (product.pickupBadge || merchant.pickupBadge || '后天可提') +
                  '。'
              },
              {
                title: '门店信息',
                desc:
                  (merchant.address || STORE.address) +
                  '；联系人 ' +
                  (merchant.contact || STORE.contact) +
                  '。'
              },
              {
                title: '提货说明',
                desc: '下单成功后按提货时间到店核销取货，请携带下单手机号或提货码。'
              }
            ];
      list.innerHTML = items
        .map(function (item) {
          return (
            '<div class="ua-gd-fulfill-item">' +
            '<div class="ua-gd-fulfill-item__title">' +
            item.title +
            '</div>' +
            '<div class="ua-gd-fulfill-item__desc">' +
            item.desc +
            '</div></div>'
          );
        })
        .join('');
    }

    function renderMerchant() {
      var avatar = document.getElementById('goodsDetailMerchantAvatar');
      if (avatar) avatar.src = merchant.avatar || STORE.avatar;
      setText(
        'goodsDetailMerchantName',
        fulfillType === 'express'
          ? getSupplierDisplayName(merchant) || merchant.name || '供应商'
          : merchant.name || '门店'
      );
      setText(
        'goodsDetailMerchantMeta',
        merchant.meta ||
          (fulfillType === 'express'
            ? '平台严选供应商'
            : '4.9分 · 距您' + (product.distance || STORE.distance || '180m'))
      );
    }

    function renderFulfillBlocks() {
      var badge = product.pickupBadge || STORE.pickupBadge || '后天可提';
      if (fulfillType === 'express') {
        setText('goodsDetailFulfillText', '快递 · ' + (merchant.deliveryText || '预计3天内发货'));
      } else {
        setText('goodsDetailFulfillText', '自提 · ' + badge);
      }
      renderMerchant();
    }

    function renderBase() {
      if (!embedded) document.title = (product.shortName || product.name) + ' · 用户 APP';
      var heroImg = document.getElementById('goodsDetailHero');
      if (heroImg) {
        if (product.img) heroImg.src = product.img;
        else heroImg.removeAttribute('src');
      }
      var detailImg = document.getElementById('goodsDetailDetailImg');
      if (detailImg) {
        var dsrc = product.detailImg || product.img || '';
        if (dsrc) detailImg.src = dsrc;
        else detailImg.removeAttribute('src');
      }

      var tags = document.getElementById('goodsDetailTags');
      if (tags) {
        var heroTags = product.heroTags || [];
        if (fromLive) {
          heroTags = heroTags.filter(function (t) {
            return t !== '生产验证商品' && t !== '请勿下单';
          });
        }
        tags.innerHTML = heroTags
          .map(function (t) {
            return '<span class="ua-gd-hero__tag"><i></i>' + t + '</span>';
          })
          .join('');
      }

      var priceEl = document.getElementById('goodsDetailPrice');
      if (priceEl) {
        priceEl.innerHTML = fromLive
          ? liveGoodsPriceHtml(product)
          : '<small>¥</small>' + formatPriceLabel(product.price);
      }
      var originEl = document.getElementById('goodsDetailOrigin');
      if (originEl) {
        if (fromLive) {
          originEl.hidden = true;
        } else if (product.originPrice) {
          originEl.hidden = false;
          originEl.textContent = '¥' + formatPriceLabel(product.originPrice);
        } else {
          originEl.hidden = true;
        }
      }
      var previewBadge = document.getElementById('goodsDetailPreviewBadge');
      if (previewBadge) previewBadge.hidden = !livePreview;
      var seckillHit =
        !fromLive && global.UaSeckill && typeof global.UaSeckill.resolve === 'function'
          ? global.UaSeckill.resolve(product, { spec: selectedSpec })
          : null;
      if (seckillHit && seckillHit.showSeckill && seckillHit.specs && seckillHit.specs.length) {
        if (seckillHit.specs.indexOf(selectedSpec) < 0) selectedSpec = seckillHit.specs[0];
        if (seckillHit.deliveryMode === 'express' || seckillHit.deliveryMode === 'pickup') {
          fulfillType = seckillHit.deliveryMode;
          merchant = getProductMerchant(Object.assign({}, product, { fulfillType: fulfillType }));
        }
      }
      var seckillDeny = !!(seckillHit && seckillHit.deny);
      var restocking = isRestocking(product);
      var soldOut = fromLive && !restocking && product.liveStatus === 'sold_out';
      var unsaleable = !livePreview && !soldOut && !restocking && !isProductSaleableNow(product);
      var blocked = livePreview || soldOut || unsaleable || seckillDeny;
      var unsaleableBadge = document.getElementById('goodsDetailUnsaleableBadge');
      if (unsaleableBadge) {
        unsaleableBadge.hidden = restocking || (!unsaleable && !soldOut && !seckillDeny);
        unsaleableBadge.textContent = soldOut
          ? '已售罄'
          : seckillDeny
            ? '不支持购买'
            : unsaleableLabel();
      }
      syncHeroRestockMask();
      var hero = document.querySelector('.ua-gd-hero');
      if (hero) hero.classList.toggle('is-unsaleable', (unsaleable || soldOut) && !restocking);
      var pageRoot = document.querySelector('.ua-gd-page') || document.querySelector('.ua-live-gd');
      if (pageRoot) pageRoot.classList.toggle('is-unsaleable', (unsaleable || soldOut) && !restocking);
      var cartBtn = document.getElementById('goodsDetailCartBtn');
      var addBtn = document.getElementById('goodsDetailAddCart');
      var buyBtn = document.getElementById('goodsDetailBuyNow');
      var soonBtn = document.getElementById('goodsDetailSoon');
      if (fromLive && cartBtn) cartBtn.hidden = true;
      if (addBtn) addBtn.hidden = fromLive || blocked || restocking;
      if (buyBtn) {
        if (restocking) {
          buyBtn.hidden = false;
          buyBtn.disabled = true;
          buyBtn.textContent = RESTOCK_LABEL;
          buyBtn.classList.add('is-restocking');
        } else {
          buyBtn.hidden = blocked;
          buyBtn.disabled = false;
          buyBtn.textContent = '立即购买';
          buyBtn.classList.remove('is-restocking');
        }
      }
      if (soonBtn) {
        if (restocking) {
          soonBtn.hidden = true;
        } else if (livePreview) {
          soonBtn.hidden = false;
          soonBtn.textContent = '即将开售';
        } else if (soldOut) {
          soonBtn.hidden = false;
          soonBtn.textContent = '已售罄';
        } else if (seckillDeny) {
          soonBtn.hidden = false;
          soonBtn.textContent = '不支持购买';
        } else if (unsaleable) {
          soonBtn.hidden = false;
          soonBtn.textContent = unsaleableLabel();
        } else {
          soonBtn.hidden = true;
        }
      }
      setText('goodsDetailSold', '已售' + (product.sold || 0));
      var soldOutHint = document.getElementById('goodsDetailSoldOut');
      if (soldOutHint) {
        soldOutHint.hidden = !(fromLive && (restocking || product.liveStatus === 'sold_out'));
      }
      setText('goodsDetailTitle', product.name);
      setText('goodsDetailService', product.serviceText || '坏了包退 三天内到货');
      if (!fromLive && global.UaSeckill && typeof global.UaSeckill.applyGoodsDetail === 'function') {
        global.UaSeckill.applyGoodsDetail(product, selectedSpec);
      }
      var specList =
        seckillHit && seckillHit.showSeckill && seckillHit.specs && seckillHit.specs.length
          ? seckillHit.specs
          : product.specs || [];
      setText('goodsDetailSpecValue', selectedSpec);
      setText('goodsDetailSpecCount', String(specList.length || 1));
      setText('goodsDetailReviewCount', String(product.reviewCount || 0));
      renderFulfillBlocks();
    }

    function visibleSpecs() {
      if (!fromLive && global.UaSeckill && typeof global.UaSeckill.resolve === 'function') {
        var hit = global.UaSeckill.resolve(product, { spec: selectedSpec });
        if (hit && hit.showSeckill && hit.specs && hit.specs.length) return hit.specs;
      }
      return product.specs || [selectedSpec];
    }

    function escapeSpecText(value) {
      return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/"/g, '&quot;');
    }

    function sheetUnitPrice() {
      if (fromLive) return getLivePrice(product);
      if (global.UaSeckill && typeof global.UaSeckill.resolve === 'function') {
        var hit = global.UaSeckill.resolve(product, { spec: selectedSpec });
        if (hit && hit.showSeckill && !hit.useOriginPrice && hit.price != null) return hit.price;
      }
      return product.price;
    }

    function renderSkuSummary() {
      var thumb = document.getElementById('goodsDetailSkuThumb');
      if (thumb) {
        if (product.img) thumb.src = product.img;
        else thumb.removeAttribute('src');
        thumb.alt = product.name || '';
      }
      var priceEl = document.getElementById('goodsDetailSkuPrice');
      if (priceEl) {
        var amount = Number(sheetUnitPrice());
        var cash = isNaN(amount) ? '0.00' : amount.toFixed(2);
        var points = Number(product.points || product.pointPrice || 0);
        priceEl.innerHTML =
          '<span class="ua-gd-sku__cash"><small>¥</small>' +
          cash +
          '</span>' +
          (points > 0 ? '<span class="ua-gd-sku__plus">+' + points + '积分</span>' : '');
      }
      var nameEl = document.getElementById('goodsDetailSkuName');
      if (nameEl) {
        var title = product.name || '';
        if (pointsLabel(product)) title = '【积分兑换】' + title;
        nameEl.textContent = title;
      }
      setText('goodsDetailSkuPicked', '已选 ' + (selectedSpec || ''));
    }

    function pointsLabel(item) {
      return Number(item && (item.points || item.pointPrice) || 0) > 0;
    }

    function renderSkuQty() {
      specQty = Math.max(1, specQty || 1);
      setText('goodsDetailSkuQty', String(specQty));
      var minus = document.getElementById('goodsDetailSkuMinus');
      if (minus) minus.disabled = specQty <= 1;
    }

    function specViewIcon(kind) {
      if (kind === 'list') {
        return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
      }
      return '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.6" y="1.6" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9.2" y="1.6" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="1.6" y="9.2" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9.2" y="9.2" width="5.2" height="5.2" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
    }

    function renderSpecOptions() {
      var host = document.getElementById('goodsDetailSpecSections');
      if (!host) return;
      var groups = sortedSpecGroups(product);
      var img = product.img || '';
      if (groups.length) {
        var anyMulti = groups.some(function (group) {
          return group.values.length > 1;
        });
        if (!anyMulti) specView = 'list';
        var groupGallery = anyMulti && specView === 'gallery';
        selectedSpec = joinSpecPicks(groups, specPicks);
        host.innerHTML = groups
          .map(function (group, index) {
            var title = groups.length > 1 ? group.name : '规格';
            var showImage = index === 0 && img;
            var viewBtn =
              index === 0 && anyMulti
                ? '<button type="button" class="ua-gd-sku__view" data-gd-spec-view>' +
                  (groupGallery ? specViewIcon('list') + '<span>列表</span>' : specViewIcon('gallery') + '<span>大图</span>') +
                  '</button>'
                : '';
            var chips = group.values
              .map(function (value) {
                var picture = showImage ? '<img src="' + escapeSpecText(img) + '" alt="">' : '';
                return (
                  '<button type="button" class="' +
                  (groupGallery ? 'ua-gd-sku__card' : 'ua-gd-sku__chip') +
                  (specPicks[group.name] === value ? ' is-active' : '') +
                  '" data-gd-spec-group="' +
                  escapeSpecText(group.name) +
                  '" data-gd-spec-value="' +
                  escapeSpecText(value) +
                  '">' +
                  picture +
                  '<span>' +
                  escapeSpecText(value) +
                  '</span></button>'
                );
              })
              .join('');
            return (
              '<div class="ua-gd-sku__section"><div class="ua-gd-sku__section-head"><div class="ua-gd-sku__label">' +
              escapeSpecText(title) +
              '</div>' +
              viewBtn +
              '</div><div class="ua-gd-sku__specs' +
              (groupGallery ? ' is-gallery' : '') +
              '">' +
              chips +
              '</div></div>'
            );
          })
          .join('');
        host.querySelectorAll('[data-gd-spec-view]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            specView = specView === 'gallery' ? 'list' : 'gallery';
            renderSpecOptions();
          });
        });
        host.querySelectorAll('[data-gd-spec-value]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            specPicks[btn.getAttribute('data-gd-spec-group')] = btn.getAttribute('data-gd-spec-value');
            selectedSpec = joinSpecPicks(groups, specPicks);
            renderSpecOptions();
            renderSkuSummary();
          });
        });
        return;
      }
      var specs = visibleSpecs();
      var count = specs.length || 0;
      var multi = count > 1;
      if (!multi) specView = 'list';
      var gallery = multi && specView === 'gallery';
      var viewBtn = multi
        ? '<button type="button" class="ua-gd-sku__view" id="goodsDetailSpecView">' +
          (gallery ? specViewIcon('list') + '<span>列表</span>' : specViewIcon('gallery') + '<span>大图</span>') +
          '</button>'
        : '';
      var chips = specs
        .map(function (spec) {
          var picture = img ? '<img src="' + escapeSpecText(img) + '" alt="">' : '';
          return (
            '<button type="button" class="' +
            (gallery ? 'ua-gd-sku__card' : 'ua-gd-sku__chip') +
            (spec === selectedSpec ? ' is-active' : '') +
            '" data-spec="' +
            escapeSpecText(spec) +
            '">' +
            picture +
            '<span>' +
            escapeSpecText(spec) +
            '</span></button>'
          );
        })
        .join('');
      host.innerHTML =
        '<div class="ua-gd-sku__section"><div class="ua-gd-sku__section-head"><div class="ua-gd-sku__label">规格</div>' +
        viewBtn +
        '</div><div class="ua-gd-sku__specs' +
        (gallery ? ' is-gallery' : '') +
        '">' +
        chips +
        '</div></div>';
      var toggle = document.getElementById('goodsDetailSpecView');
      if (toggle) {
        toggle.addEventListener('click', function () {
          specView = specView === 'gallery' ? 'list' : 'gallery';
          renderSpecOptions();
        });
      }
      host.querySelectorAll('[data-spec]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedSpec = btn.getAttribute('data-spec');
          renderSpecOptions();
          renderSkuSummary();
        });
      });
    }

    function openSpecSheet(intent) {
      sheetIntent = intent || 'pick';
      specQty = 1;
      renderSkuSummary();
      renderSkuQty();
      renderSpecOptions();
      var confirmBtn = document.getElementById('goodsDetailSpecConfirm');
      if (confirmBtn) {
        if (sheetIntent === 'cart') confirmBtn.textContent = '加入购物车';
        else if (sheetIntent === 'buy') confirmBtn.textContent = '立即下单';
        else confirmBtn.textContent = '确定';
      }
      openSheet('spec');
    }

    function addCurrentToCart() {
      if (!guardProductSaleable(product)) return;
      if (global.UaSeckill && !global.UaSeckill.guardPurchase(product, selectedSpec)) return;
      if (addToCart(product.id, 1, { spec: selectedSpec }) == null) return;
      syncBadges();
      showToast('已加入购物车');
    }

    function load(nextProduct) {
      product = mergeGoodsDetailProduct(nextProduct);
      if (!product) return;
      specPicks = parseSpecPicks(product, product.defaultSpec || product.spec || '');
      selectedSpec = sortedSpecGroups(product).length
        ? joinSpecPicks(sortedSpecGroups(product), specPicks)
        : product.defaultSpec || (product.specs && product.specs[0]) || product.spec || '';
      sheetIntent = 'pick';
      fulfillType = getProductFulfillType(product);
      merchant = getProductMerchant(product);
      livePreview = fromLive && isLiveProductPreview(product);
      renderBase();
    }

    function bind() {
      if (bound) return;
      bound = true;
      var back = document.getElementById('goodsDetailBack');
      if (back && embedded) {
        back.addEventListener('click', function (e) {
          e.preventDefault();
          if (typeof options.onClose === 'function') options.onClose();
        });
      }

      document.getElementById('goodsDetailFulfillRow') &&
        document.getElementById('goodsDetailFulfillRow').addEventListener('click', function () {
          renderFulfillSheet();
          openSheet('fulfill');
        });

      document.getElementById('goodsDetailSpecRow') &&
        document.getElementById('goodsDetailSpecRow').addEventListener('click', function () {
          openSpecSheet('pick');
        });

      document.querySelectorAll('[data-gd-close]').forEach(function (el) {
        el.addEventListener('click', function () {
          closeSheet(el.getAttribute('data-gd-close'));
        });
      });

      document.getElementById('goodsDetailSkuMinus') &&
        document.getElementById('goodsDetailSkuMinus').addEventListener('click', function () {
          if (specQty <= 1) return;
          specQty -= 1;
          renderSkuQty();
        });

      document.getElementById('goodsDetailSkuPlus') &&
        document.getElementById('goodsDetailSkuPlus').addEventListener('click', function () {
          if (specQty >= 99) return;
          specQty += 1;
          renderSkuQty();
        });

      document.getElementById('goodsDetailSpecConfirm') &&
        document.getElementById('goodsDetailSpecConfirm').addEventListener('click', function () {
          setText('goodsDetailSpecValue', selectedSpec);
          var intent = sheetIntent;
          var qty = specQty;
          closeSheet('spec');
          if (livePreview) return;
          if (!guardProductSaleable(product)) return;
          if (global.UaSeckill && !global.UaSeckill.guardPurchase(product, selectedSpec)) return;
          if (intent === 'cart') {
            if (addToCart(product.id, qty, { spec: selectedSpec }) == null) return;
            syncBadges();
            showToast('已加入购物车');
          } else if (intent === 'buy') {
            if (typeof options.onBuy === 'function') {
              options.onBuy(product, selectedSpec, qty);
              return;
            }
            var cart = addToCart(product.id, qty, { spec: selectedSpec });
            if (!cart) return;
            (cart.items || []).forEach(function (it) {
              it.checked = it.id === product.id;
            });
            writeCart(cart);
            writeCheckoutSnapshot(
              (cart.items || []).filter(function (it) {
                return it.id === product.id;
              })
            );
            window.location.href = 'order-confirm.html';
          }
        });

      document.getElementById('goodsDetailAddCart') &&
        document.getElementById('goodsDetailAddCart').addEventListener('click', function () {
          if (fromLive || livePreview) return;
          if (isRestocking(product)) {
            showToast(RESTOCK_LABEL);
            return;
          }
          if (!guardProductSaleable(product)) return;
          if (global.UaSeckill && !global.UaSeckill.guardPurchase(product, selectedSpec)) return;
          openSpecSheet('cart');
        });

      document.getElementById('goodsDetailBuyNow') &&
        document.getElementById('goodsDetailBuyNow').addEventListener('click', function () {
          if (livePreview) return;
          if (isRestocking(product)) return;
          if (fromLive && product.liveStatus === 'sold_out') {
            showToast('该商品已售罄');
            return;
          }
          if (!guardProductSaleable(product)) return;
          if (global.UaSeckill && !global.UaSeckill.guardPurchase(product, selectedSpec)) return;
          openSpecSheet('buy');
        });

      document.getElementById('goodsDetailServiceBtn') &&
        document.getElementById('goodsDetailServiceBtn').addEventListener('click', function () {
          showToast('联系客服（演示）');
        });

      document.getElementById('goodsDetailReviewMore') &&
        document.getElementById('goodsDetailReviewMore').addEventListener('click', function () {
          showToast('更多评价（演示）');
        });
    }

    return { load: load, bind: bind };
  }

  function initGoodsDetailPage() {
    ensureCart();
    syncBadges();
    var params = new URLSearchParams(window.location.search);
    var from = params.get('from') || 'mall.html';
    var fromLive = String(from).indexOf('live-room') >= 0;
    var back = document.getElementById('goodsDetailBack');
    if (back) back.setAttribute('href', from);
    var detailProduct = getProduct(params.get('id') || 'beef-tendon');
    /* 线上店不支持自提：自提商品详情不展示，提示后回上一页，可扫码进店 */
    if (isPickupBlockedProduct(detailProduct)) {
      var detailMain = document.getElementById('goodsDetailScroll');
      if (detailMain) detailMain.style.display = 'none';
      var detailFooter = document.querySelector('.ua-gd-footer');
      if (detailFooter) detailFooter.style.display = 'none';
      showOnlinePickupNotice({
        from: 'goods-detail.html?id=' + encodeURIComponent(detailProduct.id || ''),
        message: '该商品为自提商品，' + ONLINE_PICKUP_TIP,
        backHref: from,
        backText: '返回上一页'
      });
      return;
    }
    var ctl = bindGoodsDetailPage({ fromLive: fromLive, embedded: false });
    ctl.bind();
    ctl.load(detailProduct);
    if (fromLive) mountLiveGoodsDemo({ includeExplain: false, offsetFooter: true });
    mountRestockDemo();
    if (global.UaProductSaleTime && global.UaProductSaleTime.mountDemoPanel) {
      global.UaProductSaleTime.mountDemoPanel({
        className: fromLive ? 'ua-sale-time-demo--gd-live' : 'ua-sale-time-demo--gd'
      });
    }
    if (!fromLive && global.UaSeckill && typeof global.UaSeckill.mountDemoPanel === 'function') {
      global.UaSeckill.mountDemoPanel({ className: 'ua-sk-demo--gd' });
    }
  }

  function syncMallAddButtons() {
    var cart = ensureCart();
    document.querySelectorAll('[data-add-product]').forEach(function (btn) {
      var id = btn.getAttribute('data-add-product');
      var prod = PRODUCTS[id];
      if (prod && isRestocking(prod)) {
        btn.disabled = true;
        btn.classList.add('is-restocking');
        btn.classList.remove('is-unsaleable', 'is-qty');
        btn.innerHTML =
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.2 11h9.6L19 8H7"/></svg>';
        btn.setAttribute('aria-label', RESTOCK_LABEL);
        return;
      }
      btn.classList.remove('is-restocking');
      if (prod && !isProductSaleableNow(prod)) {
        btn.disabled = true;
        btn.classList.add('is-unsaleable');
        btn.classList.remove('is-qty');
        btn.innerHTML = '';
        btn.setAttribute('aria-label', unsaleableLabel());
        return;
      }
      btn.disabled = false;
      btn.classList.remove('is-unsaleable');
      var item = findItem(cart, id);
      if (item && item.qty > 0) {
        btn.classList.add('is-qty');
        btn.textContent = 'x' + item.qty;
      } else {
        btn.classList.remove('is-qty');
        btn.innerHTML =
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.2 11h9.6L19 8H7"/></svg>';
      }
    });
  }

  function hideUnsaleableBrowseCards(selector) {
    document.querySelectorAll(selector).forEach(function (card) {
      var id = card.getAttribute('data-goods-id');
      var prod = PRODUCTS[id];
      /* 首页/商城浏览流：不可售、售罄（补货中）下架不展示 */
      /* 线上店（系统默认门店）不支持自提：自提商品同样不展示 */
      card.hidden = !!(
        prod &&
        (!isProductSaleableNow(prod) || isRestocking(prod) || isPickupBlockedProduct(prod))
      );
      card.classList.remove('is-unsaleable');
      var badge = card.querySelector('.ua-sale-unsaleable-badge');
      if (badge) badge.remove();
    });
  }

  function applyMallSaleableState() {
    hideUnsaleableBrowseCards('.ua-mall-product[data-goods-id]');
  }

  global.addEventListener('ua-store-auto-switched',function(event){showToast(event.detail.message);});

  function refreshServiceStore() {
    if (!global.UaStoreSwitch || !localStorage.getItem('ua_store_bind_v1')) return false;
    var bind = global.UaStoreSwitch.readBind();
    var previous = bind.currentStoreId;
    var store = global.UaStoreSwitch.resolveCurrentStore(bind);
    if (!store) return true;
    Object.assign(STORE,{id:store.id,name:store.name,address:store.addr,contact:store.leader,avatar:store.avatar||STORE.avatar});
    return previous !== store.id;
  }

  global.addEventListener('storage',function(event){
    if (event.key === 'lferp_store_disabled_v1' && /cart|order-confirm/.test(global.location.pathname)) global.location.reload();
  });

  function initCartPage() {
    refreshServiceStore();
    var aliasPanel = document.createElement('div');
    aliasPanel.id = 'uaSupplierAliasDemo';
    aliasPanel.className = 'ua-bl-demo';
    aliasPanel.innerHTML =
      '<div class="ua-bl-demo__title">供应商别名验收开关</div>' +
      '<p class="ua-bl-demo__hint">有别名显示别名，无别名显示供应商名称。示例为超管仓、小牛供应链、珠宝集采。</p>' +
      '<label class="ua-bl-demo__row ua-bl-demo__row--master"><input type="checkbox" id="uaSupplierAliasDemoOn"' +
      (supplierAliasExample ? ' checked' : '') + '> 启用别名示例</label>' +
      '<button type="button" class="ua-bl-demo__apply" id="uaSupplierAliasDemoApply">应用并刷新</button>';
    document.body.appendChild(aliasPanel);
    aliasPanel.querySelector('#uaSupplierAliasDemoApply').addEventListener('click', function () {
      var url = new URL(global.location.href);
      if (aliasPanel.querySelector('#uaSupplierAliasDemoOn').checked) url.searchParams.set('supplierAliasExample', '1');
      else url.searchParams.delete('supplierAliasExample');
      global.location.href = url.href;
    });
    ensureCart();
    renderCart();
    syncBadges();
    consumeCheckoutToast();
    /* 线上店：购物车里的自提商品已被移除，告知用户并给扫码进店入口 */
    var purgedPickup = 0;
    try {
      purgedPickup = Number(sessionStorage.getItem(ONLINE_PICKUP_PURGED_KEY) || 0) || 0;
      if (purgedPickup > 0) sessionStorage.removeItem(ONLINE_PICKUP_PURGED_KEY);
    } catch (e) {}
    var fromConfirmBlock = false;
    try {
      fromConfirmBlock = sessionStorage.getItem(ONLINE_PICKUP_BLOCKED_KEY) === '1';
      sessionStorage.removeItem(ONLINE_PICKUP_BLOCKED_KEY);
    } catch (e) {}
    if (purgedPickup > 0) {
      if (fromConfirmBlock) {
        /* 刚在确认订单页看过完整提示，这里只轻提示，避免连弹两次 */
        showToast('自提商品已从购物车移除');
      } else {
        showOnlinePickupNotice({
          from: 'cart.html',
          message: '当前为线上店，不支持自提，购物车中的自提商品已移除。如需购买自提商品，请扫码进入线下门店。'
        });
      }
    }
    if (global.UaProductSaleTime && global.UaProductSaleTime.mountDemoPanel) {
      global.UaProductSaleTime.mountDemoPanel({
        className: 'ua-sale-time-demo--cart',
        variant: 'checkout'
      });
    }
    if (global.UaSeckill && typeof global.UaSeckill.mountDemoPanel === 'function') {
      global.UaSeckill.mountDemoPanel({ className: 'ua-sk-demo--cart' });
    }
    if (global.UaStoreSwitch && typeof global.UaStoreSwitch.mountDemoPanel === 'function') {
      global.UaStoreSwitch.mountDemoPanel('ua-store-demo--cart');
    }
    mountRestockDemo();
    layoutLiveRoomLeftDemos();
    scheduleLiveRoomLeftDemos();
    setTimeout(layoutLiveRoomLeftDemos, 300);
    if (window.MutationObserver && document.body && !document.body.getAttribute('data-left-demos-watch')) {
      document.body.setAttribute('data-left-demos-watch', '1');
      var cartLeftObserver = new MutationObserver(scheduleLiveRoomLeftDemos);
      cartLeftObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    }

    document.getElementById('cartClearBtn') &&
      document.getElementById('cartClearBtn').addEventListener('click', function () {
        if (!confirm('确认清空购物车？')) return;
        clearCart();
        renderCart();
      });

    document.getElementById('cartSelectAll') &&
      document.getElementById('cartSelectAll').addEventListener('click', function () {
        var cart = ensureCart();
        var selectable = (cart.items || []).filter(isCartLineSaleableNow);
        var allChecked =
          selectable.length > 0 &&
          selectable.every(function (it) {
            return it.checked;
          });
        toggleAll(!allChecked);
        /* 不可售商品保持未勾选 */
        var next = ensureCart();
        (next.items || []).forEach(function (it) {
          if (!isCartLineSaleableNow(it)) it.checked = false;
        });
        writeCart(next);
        renderCart();
      });

    document.getElementById('cartCheckoutBtn') &&
      document.getElementById('cartCheckoutBtn').addEventListener('click', function () {
        /* 立即下单必须当场校验（确认页还会再校验一次） */
        var candidates = getCartCheckoutCandidates();
        if (!candidates.length) {
          var shopItems = (ensureCart().items || []).filter(function (it) {
            return isPointsExchangeItem(it) || PRODUCTS[it.id];
          });
          var hasSaleable = shopItems.some(isCartLineSaleableNow);
          if (shopItems.length && !hasSaleable) {
            showSaleDialog({
              title: SALE_DIALOG_ALL_TITLE,
              text: allUnsaleableDialogText(shopItems),
              okText: '确定'
            });
            return;
          }
          showToast('请选择商品');
          return;
        }
        partialSiblingOverride = candidates;
        var result = splitBySaleable(candidates, isLineSaleableByCheckoutForce);
        if (!result.unsaleable.length) {
          writeCheckoutSnapshot(result.saleable);
          window.location.href = 'order-confirm.html';
          return;
        }
        commitUnsaleableApplied(result);
        renderCart();
        if (!result.saleable.length) {
          showSaleDialog({
            title: SALE_DIALOG_ALL_TITLE,
            text: allUnsaleableDialogText(result.unsaleable),
            okText: '确定'
          });
          return;
        }
        writeCheckoutSnapshot(result.saleable.concat(result.unsaleable));
        showSaleDialog({
          title: SALE_DIALOG_PARTIAL_TITLE,
          text: SALE_DIALOG_PARTIAL_CART,
          onDone: function () {
            window.location.href = 'order-confirm.html';
          }
        });
      });
  }

  function renderCart() {
    var cart = ensureCart();
    var listEl = document.getElementById('cartGroupList');
    var selectAll = document.getElementById('cartSelectAll');
    var totalEl = document.getElementById('cartTotal');
    var checkoutBtn = document.getElementById('cartCheckoutBtn');
    var emptyEl = document.getElementById('cartEmpty');
    if (!listEl) return;

    var cartDirty = false;
    (cart.items || []).forEach(function (it) {
      if (isPointsExchangeItem(it) || !it.checked) return;
      if (!isCartLineSaleableNow(it)) {
        it.checked = false;
        cartDirty = true;
      }
    });
    if (cartDirty) writeCart(cart);

    var invalidItems = (cart.items || []).filter(function (it) {
      if (isPointsExchangeItem(it) || !PRODUCTS[it.id]) return false;
      return !isCartLineSaleableNow(it);
    });
    var groups = groupCartItems(cart)
      .map(function (group) {
        var saleable = group.items.filter(isCartLineSaleableNow);
        if (!saleable.length) return null;
        return Object.assign({}, group, { items: saleable });
      })
      .filter(Boolean);
    var shopIcon =
      '<svg class="ua-cart-group__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M9 22V12h6v10"/></svg>';

    if (!groups.length && !invalidItems.length) {
      listEl.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
      if (totalEl) totalEl.textContent = '¥0.00';
      if (checkoutBtn) checkoutBtn.textContent = '立即下单(0)';
      if (selectAll) {
        selectAll.classList.remove('is-checked');
        selectAll.setAttribute('aria-checked', 'false');
      }
      syncBadges();
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    var selectable = (cart.items || []).filter(function (it) {
      return isCartLineSaleableNow(it);
    });
    var allChecked =
      selectable.length > 0 &&
      selectable.every(function (it) {
        return it.checked;
      });
    if (selectAll) {
      selectAll.classList.toggle('is-checked', allChecked);
      selectAll.setAttribute('aria-checked', allChecked ? 'true' : 'false');
    }

    listEl.innerHTML = groups
      .map(function (group) {
        var saleableItems = group.items.filter(function (it) {
          return isCartLineSaleableNow(it);
        });
        if (!saleableItems.length) return '';
        var groupChecked =
          saleableItems.length > 0 &&
          saleableItems.every(function (it) {
            return it.checked;
          });
        var itemsHtml = group.items
          .map(function (item) {
            if (isPointsExchangeItem(item)) {
              var detailHref =
                'points-product-detail.html?code=' +
                encodeURIComponent(item.pointsCode || '') +
                '&from=cart.html';
              return (
                '<article class="ua-cart-item ua-cart-item--points" data-id="' +
                item.id +
                '">' +
                '<div class="ua-cart-item__check">' +
                '<button type="button" class="ua-shop-check' +
                (item.checked ? ' is-checked' : '') +
                '" data-cart-check="' +
                item.id +
                '" aria-label="选择"></button></div>' +
                '<div class="ua-cart-item__thumb">' +
                '<a href="' +
                detailHref +
                '">' +
                '<img src="' +
                resolveCartAsset(item.img) +
                '" alt="">' +
                '</a></div>' +
                '<div class="ua-cart-item__body">' +
                '<a class="ua-cart-item__name" href="' +
                detailHref +
                '">' +
                '<span class="ua-cart-item__tag">积分兑换</span>' +
                (item.name || '') +
                '</a>' +
                cartItemSpecRowHtml(item) +
                '<div class="ua-cart-item__bottom">' +
                '<div class="ua-cart-item__price ua-cart-item__price--points">' +
                formatPointsExchangePrice(item) +
                '</div>' +
                '<div class="ua-cart-stepper">' +
                '<button type="button" class="ua-cart-stepper__btn" data-cart-minus="' +
                item.id +
                '">−</button>' +
                '<span class="ua-cart-stepper__num">' +
                item.qty +
                '</span>' +
                '<button type="button" class="ua-cart-stepper__btn ua-cart-stepper__btn--plus" data-cart-plus="' +
                item.id +
                '">+</button>' +
                '</div></div></div></article>'
              );
            }
            var p = PRODUCTS[item.id];
            if (!p) return '';
            return (
              '<article class="ua-cart-item' +
              (isRestocking(p) ? ' is-restocking' : '') +
              '" data-id="' +
              p.id +
              '">' +
              '<div class="ua-cart-item__check">' +
              '<button type="button" class="ua-shop-check' +
              (item.checked ? ' is-checked' : '') +
              '" data-cart-check="' +
              p.id +
              '" aria-label="选择"></button></div>' +
              '<div class="ua-cart-item__thumb">' +
              '<a href="goods-detail.html?id=' +
              encodeURIComponent(p.id) +
              '&from=cart.html">' +
              '<img src="' +
              p.img +
              '" alt="">' +
              (isRestocking(p) ? restockMaskHtml() : '') +
              (p.watermark
                ? '<span class="ua-shop-watermark ua-shop-watermark--sm">生产验证商品<br>请勿下单</span>'
                : '') +
              '</a></div>' +
              '<div class="ua-cart-item__body">' +
              '<a class="ua-cart-item__name" href="goods-detail.html?id=' +
              encodeURIComponent(p.id) +
              '&from=cart.html">' +
              (global.UaSeckill && global.UaSeckill.cartTagHtml ? global.UaSeckill.cartTagHtml(item) : '') +
              (p.shortName || p.name) +
              '</a>' +
              cartItemSpecRowHtml(item) +
              '<div class="ua-cart-item__bottom">' +
              '<div class="ua-cart-item__price">' +
              formatMoney(itemUnitPrice(item)) +
              '</div>' +
              '<div class="ua-cart-stepper">' +
              '<button type="button" class="ua-cart-stepper__btn" data-cart-minus="' +
              p.id +
              '">−</button>' +
              '<span class="ua-cart-stepper__num">' +
              item.qty +
              '</span>' +
              '<button type="button" class="ua-cart-stepper__btn ua-cart-stepper__btn--plus' +
              (isRestocking(p) ? ' is-restocking' : '') +
              '" data-cart-plus="' +
              p.id +
              '"' +
              (isRestocking(p) ? ' disabled aria-label="补货中"' : '') +
              '>+</button>' +
              '</div></div></div></article>'
            );
          })
          .join('');

        return (
          '<section class="ua-cart-group" data-group-key="' +
          group.key +
          '">' +
          '<div class="ua-cart-group__head">' +
          '<button type="button" class="ua-shop-check' +
          (groupChecked ? ' is-checked' : '') +
          '" data-group-check="' +
          group.key +
          '" aria-label="全选' +
          group.merchantName +
          '"></button>' +
          shopIcon +
          '<span class="ua-cart-group__name">' +
          group.merchantName +
          '</span></div>' +
          itemsHtml +
          '</section>'
        );
      })
      .join('') + renderInvalidGoodsSection(invalidItems);

    listEl.querySelectorAll('[data-group-check]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-group-check');
        var group = groupCartItems(ensureCart()).find(function (g) {
          return g.key === key;
        });
        if (!group) return;
        var next = !group.items.every(function (it) {
          return it.checked;
        });
        toggleGroup(key, next);
        renderCart();
      });
    });

    listEl.querySelectorAll('[data-cart-check]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cart-check');
        var item = findItem(ensureCart(), id);
        toggleItem(id, !(item && item.checked));
        renderCart();
      });
    });

    listEl.querySelectorAll('[data-cart-minus]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cart-minus');
        var item = findItem(ensureCart(), id);
        if (!item) return;
        var min = isPointsExchangeItem(item)
          ? Math.max(1, Math.round(Number(item.minSaleQty) || 1))
          : 1;
        if (item.qty <= min) removeCartItem(id);
        else setQty(id, item.qty - 1);
        renderCart();
      });
    });

    listEl.querySelectorAll('[data-cart-plus]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled || isRestocking(btn.getAttribute('data-cart-plus'))) return;
        var id = btn.getAttribute('data-cart-plus');
        var item = findItem(ensureCart(), id);
        setQty(id, (item ? item.qty : 0) + 1);
        renderCart();
      });
    });

    listEl.querySelectorAll('[data-cart-spec]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var id = btn.getAttribute('data-cart-spec');
        var item = findItem(ensureCart(), id);
        var product = PRODUCTS[id];
        if (!item || !product || !cartItemHasMultiSpec(item)) return;
        openQuickSpecSheet(
          product,
          function (spec, qty) {
            var cart = ensureCart();
            var line = findItem(cart, id);
            if (!line) return;
            line.spec = spec;
            var nextQty = Math.max(1, Math.min(99, Math.round(Number(qty) || 1)));
            if (isRestocking(product)) nextQty = item.qty || line.qty || 1;
            line.qty = nextQty;
            writeCart(cart);
            if (line.fromLive) {
              var liveCart = readLiveCart();
              var liveItem = findLiveItem(liveCart, id);
              if (liveItem) {
                liveItem.spec = spec;
                liveItem.qty = line.qty;
                writeLiveCart(liveCart);
              }
            }
            renderCart();
          },
          {
            spec: itemSpecText(item),
            qty: item.qty || 1,
            confirmText: '确定'
          }
        );
      });
    });

    var summary = getCheckedSummary(cart);
    if (totalEl) {
      if (summary.hasPoints && summary.points > 0) {
        totalEl.innerHTML =
          summary.total > 0
            ? '<span class="ua-cart-footer__mix">' +
              summary.points +
              '积分 + ' +
              formatMoney(summary.total) +
              '</span>'
            : '<span class="ua-cart-footer__mix">' + summary.points + '积分</span>';
      } else {
        totalEl.textContent = formatMoney(summary.total);
      }
    }
    if (checkoutBtn) checkoutBtn.textContent = '立即下单(' + summary.count + ')';
    syncBadges();
  }

  function initOrderConfirmPage() {
    refreshServiceStore();
    /* 确认页先不清自提行：含自提商品要整单拦截，返回购物车后再统一移除 */
    suppressPickupPurge = true;
    ensureCart();
    applyPickedAddressForConfirm();
    var rawItems = getCheckoutItems({ fromSnapshot: true, includeUnsaleable: true });
    if (!rawItems.length) {
      rawItems = getCheckoutItems({ includeUnsaleable: true });
    }
    if (!rawItems.length) {
      window.location.href = 'cart.html';
      return;
    }
    /* 线上店不支持自提：订单里有自提商品则整单拦截，关闭后回购物车，可扫码进店 */
    if (rawItems.some(isPickupBlockedLine)) {
      try {
        sessionStorage.setItem(ONLINE_PICKUP_BLOCKED_KEY, '1');
      } catch (e) {}
      var blockedPayBtn = document.getElementById('confirmPayBtn');
      if (blockedPayBtn) blockedPayBtn.disabled = true;
      showOnlinePickupNotice({
        from: 'cart.html',
        message: ONLINE_PICKUP_TIP + '本单未提交，请返回购物车。',
        backHref: 'cart.html',
        backText: '返回购物车'
      });
      return;
    }
    partialSiblingOverride = rawItems;
    var classified = splitBySaleable(rawItems, isCheckoutLineSaleableNow);
    var items = classified.saleable;
    var invalidItems = classified.unsaleable;
    uncheckUnsaleableCartItems(invalidItems);
    if (!items.length && !invalidItems.length) {
      window.location.href = 'cart.html';
      return;
    }

    var body = document.getElementById('confirmBody');
    var payEl = document.getElementById('confirmPayAmount');
    var paySheet = document.getElementById('confirmPaySheet');
    var payMethod = 'wechat';
    var remarks = {};
    var pricing = computeOrderConfirmPricing(items);
    var usePointsDeduct = pricing.usePointsDeduct;
    var view = null;
    var pendingOrder = null;

    function currentDeduct() {
      if (!usePointsDeduct || !pricing.deductInfo.enabled) {
        return { deductAmount: 0, pointsUsed: 0 };
      }
      return pricing.deductInfo;
    }

    function calcPayable() {
      return calcConfirmPayable(pricing, usePointsDeduct);
    }

    function syncAmounts() {
      return syncSharedOrderConfirmAmounts(
        body,
        pricing,
        usePointsDeduct,
        [payEl]
      );
    }

    function renderConfirmBody() {
      if (!body) return;
      view = buildSharedOrderConfirmView(
        items,
        remarks,
        pricing,
        usePointsDeduct,
        invalidItems
      );
      body.innerHTML = view.html;
      bindSharedOrderConfirmInteractions(body, view, remarks, {
        onCoupon: function () {
          if (pricing.couponBlockedReason) {
            showToast(pricing.couponBlockedReason);
            return;
          }
          showToast('暂无可用优惠券');
        },
        onPointsDeduct: function () {
          if (pricing.hidePointsCash) {
            showToast(pricing.deductInfo.tip || '积分兑换不可与积分抵现同享');
            return;
          }
          if (pricing.isNewcomerCheckout) {
            showToast('新人专区商品不支持积分抵扣');
            return;
          }
          if (!pricing.deductInfo.enabled || !(pricing.deductInfo.eligibleAmount > 0)) {
            showToast(pricing.deductInfo.tip || '当前订单无可抵扣的普通商品');
            return;
          }
          usePointsDeduct = !usePointsDeduct;
          syncAmounts();
          showToast(usePointsDeduct ? '已使用积分抵扣（仅普通商品）' : '已取消积分抵扣');
        }
      });
      syncAmounts();
    }

    mountRestockDemo();
    if (global.UaProductSaleTime && global.UaProductSaleTime.mountDemoPanel) {
      global.UaProductSaleTime.mountDemoPanel({
        className: 'ua-sale-time-demo--confirm',
        variant: 'checkout'
      });
    }
    if (global.UaStoreSwitch && typeof global.UaStoreSwitch.mountDemoPanel === 'function') {
      global.UaStoreSwitch.mountDemoPanel('ua-store-demo--confirm');
    }

    renderConfirmBody();
    consumeCheckoutToast();

    function clearCheckoutCart() {
      items.forEach(function (it) {
        if (it.isPointsExchange && global.UaPointsMallOrder) {
          global.UaPointsMallOrder.removeFromShopCart(it.pointsCode, it.skuCode);
        }
      });
      if (global.UaNewcomerZoneOrder && typeof global.UaNewcomerZoneOrder.clearCheckout === 'function') {
        var hasNewcomer = items.some(function (it) {
          return !!it.isNewcomerExclusive;
        });
        if (hasNewcomer) global.UaNewcomerZoneOrder.clearCheckout();
      }
      var cart = ensureCart();
      var remainIds = {};
      items.forEach(function (it) {
        remainIds[it.id] = true;
      });
      cart.items = (cart.items || []).filter(function (it) {
        return !remainIds[it.id];
      });
      writeCart(cart);
    }

    function validateNewcomerCheckout() {
      var newcomerLines = items.filter(function (it) {
        return !!it.isNewcomerExclusive;
      });
      if (!newcomerLines.length) return { ok: true };
      if (!global.UaNewcomerZoneOrder) {
        return { ok: false, message: '新人专区校验组件未加载' };
      }
      /* 支付前只卡「是否仍是新人 / 是否已买过」；待支付同商品由下单入口拦截 */
      var gate = global.UaNewcomerZoneOrder.assertNewcomerForCheckout();
      if (!gate.ok) return gate;
      for (var i = 0; i < newcomerLines.length; i++) {
        var line = newcomerLines[i];
        var code = line.newcomerCode || '';
        if (Number(line.qty) !== 1) {
          return { ok: false, message: '新人专区商品每人限购 1 件' };
        }
        if (
          (global.UaNewcomerZoneOrder.hasPaidNewcomerOrder &&
            global.UaNewcomerZoneOrder.hasPaidNewcomerOrder()) ||
          (code && global.UaNewcomerZoneOrder.hasBoughtNewcomerProduct(code))
        ) {
          return {
            ok: false,
            message: '新人专区限购一单，您已购买过'
          };
        }
      }
      return { ok: true };
    }

    /** 提交订单（接口动作）：生成待支付订单，成功后由调用方唤起支付 */
    function createUnpaidOrder() {
      if (!applyConfirmSaleableGuard()) return null;
      if (!items.length) {
        showSaleDialog({
          title: SALE_DIALOG_ALL_TITLE,
          text: allUnsaleableDialogText(invalidItems),
          okText: '确定',
          onDone: function () {
            window.location.href = 'cart.html';
          }
        });
        return null;
      }
      /* 线上店不支持自提：提交时再校验，含自提商品整单拦截 */
      if (items.some(isPickupBlockedLine)) {
        showOnlinePickupNotice({
          from: 'cart.html',
          message: ONLINE_PICKUP_TIP + '本单未提交，请返回购物车。',
          backHref: 'cart.html'
        });
        return null;
      }
      /* 【940】提交时再校验：门店停用／供应商停用不可创建新单 */
      if (
        global.UaStoreSwitch &&
        typeof global.UaStoreSwitch.resolveCurrentStore === 'function' &&
        typeof global.UaStoreSwitch.isStoreDisabled === 'function'
      ) {
        var curStore = global.UaStoreSwitch.resolveCurrentStore(
          global.UaStoreSwitch.readBind ? global.UaStoreSwitch.readBind() : null
        );
        if (curStore && global.UaStoreSwitch.isStoreDisabled(curStore)) {
          showToast('当前门店已停用，暂不可下单，请先切换门店');
          return null;
        }
      }
      for (var si = 0; si < items.length; si++) {
        var it = items[si];
        var sid = String(it.merchantId || it.supplierId || '').replace(/^supplier:/, '');
        if (sid && blockIfSupplierDisabled({ id: sid, name: it.merchantName || it.supplierName || sid }, false)) {
          return null;
        }
      }
      var newcomerCheck = validateNewcomerCheckout();
      if (!newcomerCheck.ok) {
        showToast(newcomerCheck.message || '暂无法购买新人专区商品');
        return null;
      }
      var savedList = persistSplitUnpaidOrders({
        items: items,
        pricing: pricing,
        usePointsDeduct: usePointsDeduct,
        deduct: currentDeduct()
      });
      var saved = savedList[0] || null;
      try {
        var snapItems = [];
        savedList.forEach(function (ord) {
          (ord.items || []).forEach(function (it) {
            snapItems.push({
              id: it.id,
              name: it.name,
              isPointsExchange: !!it.isPointsExchange,
              pointsCode: it.pointsCode || '',
              points: Number(it.points) || 0,
              money: Number(it.money) || 0,
              qty: it.qty
            });
          });
        });
        global.sessionStorage.setItem('ua_last_order_items_v1', JSON.stringify(snapItems));
      } catch (e) { /* ignore */ }
      clearCheckoutCart();
      pendingOrder = saved;
      pendingOrder._splitList = savedList;
      return saved;
    }

    function goPaidOrderDetail(order) {
      var first = order || pendingOrder;
      if (first && pendingOrder && pendingOrder._splitList && pendingOrder._splitList[0]) {
        first = pendingOrder._splitList[0];
        first.siblingOrderNos = pendingOrder._splitList.slice(1).map(function (o) {
          return o.orderNo;
        });
      }
      var paidList = markSplitOrdersPaid(first);
      window.location.replace(hrefAfterSplitPay(paidList));
    }

    function openPaySheet() {
      syncAmounts();
      if (paySheet) paySheet.hidden = false;
    }

    function closePaySheet() {
      if (paySheet) paySheet.hidden = true;
    }

    function syncPayMethodUI() {
      document.querySelectorAll('[data-pay-method]').forEach(function (btn) {
        var active = btn.getAttribute('data-pay-method') === payMethod;
        btn.classList.toggle('is-active', active);
        var check = btn.querySelector('.ua-shop-check');
        if (check) check.classList.toggle('is-checked', active);
      });
    }

    document.getElementById('confirmServiceBtn') &&
      document.getElementById('confirmServiceBtn').addEventListener('click', function () {
        showToast('联系客服（演示）');
      });

    /**
     * 确认订单必须再校验一次（购物车「立即下单」已校过）。
     * 避免停留期间门店打烊或商品窗口结束。
     */
    function applyConfirmSaleableGuard() {
      partialSiblingOverride = items;
      var again = splitBySaleable(items, isLineSaleableByCheckoutForce);
      if (!again.unsaleable.length) {
        if (!items.length) {
          showSaleDialog({
            title: SALE_DIALOG_ALL_TITLE,
            text: allUnsaleableDialogText(invalidItems),
            okText: '确定',
            onDone: function () {
              window.location.href = 'cart.html';
            }
          });
          return false;
        }
        return true;
      }
      commitUnsaleableApplied(again);
      items = again.saleable;
      invalidItems = invalidItems.concat(again.unsaleable);
      pricing = computeOrderConfirmPricing(items);
      usePointsDeduct = pricing.usePointsDeduct;
      renderConfirmBody();
      if (!again.saleable.length) {
        showSaleDialog({
          title: SALE_DIALOG_ALL_TITLE,
          text: allUnsaleableDialogText(again.unsaleable),
          okText: '确定',
          onDone: function () {
            window.location.href = 'cart.html';
          }
        });
        return false;
      }
      showSaleDialog({
        title: SALE_DIALOG_PARTIAL_TITLE,
        text: SALE_DIALOG_PARTIAL_CONFIRM
      });
      return false;
    }

    document.getElementById('confirmPayBtn') &&
      document.getElementById('confirmPayBtn').addEventListener('click', function () {
        if (refreshServiceStore()) { setTimeout(function(){global.location.reload();},100); return; }
        /* 黑名单禁用「下单」：确认订单提交拦截 */
        if (global.UaBlacklistGuard && global.UaBlacklistGuard.guardOrderSubmit()) return;
        if (!applyConfirmSaleableGuard()) return;
        if (!items.length) {
          showSaleDialog({
            title: SALE_DIALOG_ALL_TITLE,
            text: allUnsaleableDialogText(invalidItems),
            okText: '确定',
            onDone: function () {
              window.location.href = 'cart.html';
            }
          });
          return;
        }
        var agreeCheck = body && body.querySelector('[data-confirm-agree]');
        if (agreeCheck && !agreeCheck.classList.contains('is-checked')) {
          showToast('请先同意交易服务协议');
          return;
        }
        if (pricing.pointsExchangePts > pricing.availablePts) {
          showToast('可用积分不足，无法兑换');
          return;
        }
        var dNeed = currentDeduct();
        if (
          usePointsDeduct &&
          dNeed.pointsUsed > 0 &&
          pricing.pointsExchangePts + dNeed.pointsUsed > pricing.availablePts
        ) {
          showToast('可用积分不足（兑换与抵扣合计超出）');
          return;
        }
        var ncCheck = validateNewcomerCheckout();
        if (!ncCheck.ok) {
          showToast(ncCheck.message || '暂无法购买新人专区商品');
          return;
        }
        if (!pendingOrder) {
          var created = createUnpaidOrder();
          if (!created) return;
          showToast(
            created.siblingOrderNo ? '已拆成2笔订单，请一并支付' : '订单已生成，请支付'
          );
        }
        openPaySheet();
      });

    document.querySelectorAll('[data-confirm-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        closePaySheet();
        if (pendingOrder) {
          showToast('可稍后在订单列表完成支付');
        }
      });
    });

    document.querySelectorAll('[data-pay-method]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        payMethod = btn.getAttribute('data-pay-method');
        syncPayMethodUI();
      });
    });

    document.getElementById('confirmPaySubmit') &&
      document.getElementById('confirmPaySubmit').addEventListener('click', function () {
        if (global.LfStoreServiceRules && global.UaOrdersStore && pendingOrder) {
          var ids=[pendingOrder.orderNo].concat(pendingOrder.siblingOrderNos||[]);
          var blocked=ids.some(function(id){var order=global.UaOrdersStore.getByNo(id);return order && !global.LfStoreServiceRules.decision(order).allowed;});
          if (blocked) {
            ids.forEach(function(id){var order=global.UaOrdersStore.getByNo(id);if(order && order.status==='unpaid')global.UaOrdersStore.updateStatus(id,'closed',{closedReason:'system',reservationsReleased:true});});
            closePaySheet();showToast('订单已关闭，请重新选购');return;
          }
        }
        var payNcCheck = validateNewcomerCheckout();
        if (!payNcCheck.ok) {
          showToast(payNcCheck.message || '您已有支付成功的订单，无法继续支付新人专区订单');
          closePaySheet();
          return;
        }
        closePaySheet();
        var order = pendingOrder;
        if (!order && global.UaOrdersStore) order = global.UaOrdersStore.getLatest();
        showToast('支付成功（演示）');
        setTimeout(function () {
          goPaidOrderDetail(order);
        }, 500);
      });
  }

  function initHomePage() {
    ensureCart();
    syncBadges();
    if (global.UaSwitchAddress && typeof global.UaSwitchAddress.syncHomeLocate === 'function') {
      global.UaSwitchAddress.syncHomeLocate();
    }
    var enterBtn = document.getElementById('homeEnterLiveBtn');
    var card = document.getElementById('homeLiveCard');
    function enterLive(e) {
      if (e) e.preventDefault();
      function go(fromPrompt) {
        if (fromPrompt && window.UaWxPayAuth) window.UaWxPayAuth.markEnterPrompted();
        window.location.href = 'live-room.html';
      }
      /* 进直播间前：未授权先弹出微信支付收款半屏。关掉后仍进入，当天再进不再弹。 */
      if (window.UaWxPayAuth && !window.UaWxPayAuth.isAuthorized()) {
        window.UaWxPayAuth.ensure({
          scene: 'live',
          onDone: function () {
            go(true);
          },
          onCancel: function () {
            go(true);
          }
        });
        return;
      }
      go(false);
    }
    if (enterBtn) enterBtn.addEventListener('click', enterLive);
    if (card) card.addEventListener('click', enterLive);
    hideUnsaleableBrowseCards('.ua-home-page [data-goods-id], .ua-home-page .ua-mall-product');
    setTimeout(layoutHomeDemoPanels, 0);
  }

  function initLiveRoomPage() {
    ensureCart();
    /* 黑名单禁用「观看直播」：不拉流，页内提示 */
    if (global.UaBlacklistGuard) global.UaBlacklistGuard.applyLiveWatchBan();
    var state = {
      keyword: '',
      skuProductId: '',
      skuSpecIndex: 0,
      skuQty: 1,
      detailProductId: '',
      confirmItems: null
    };

    function sendLiveComment(text) {
      if (global.UaBlacklistGuard && global.UaBlacklistGuard.guardLiveComment()) return false;
      var mute = liveMuteReason();
      if (mute === 'room') {
        showToast('主播已开启全员禁言');
        return false;
      }
      if (mute === 'user') {
        showToast('本场直播你已被禁言');
        return false;
      }
      text = String(text || '').trim();
      if (!text) {
        showToast('请输入内容');
        return false;
      }
      var sw = global.MdmLiveSensitiveWords;
      if (sw && typeof sw.check === 'function') {
        var swHit = sw.check(text);
        if (swHit && swHit.blocked) {
          showToast(swHit.message || '内容包含敏感词，请修改后再试');
          return false;
        }
      }
      var me = readLiveViewer();
      liveLocalComments.push({
        id: 'lc-' + Date.now(),
        userId: me.id,
        user: me.name,
        text: text
      });
      renderLiveDanmu();
      showToast('发送成功');
      return true;
    }

    function openSheet(name) {
      var map = {
        goods: 'liveGoodsSheet',
        detail: 'liveDetailSheet',
        sku: 'liveSkuSheet',
        confirm: 'liveConfirmSheet'
      };
      var el = document.getElementById(map[name]);
      if (el) el.hidden = false;
    }

    function closeSheet(name) {
      var map = {
        goods: 'liveGoodsSheet',
        detail: 'liveDetailSheet',
        sku: 'liveSkuSheet',
        confirm: 'liveConfirmSheet'
      };
      var el = document.getElementById(map[name]);
      if (el) el.hidden = true;
      if (name === 'detail') {
        var specSheet = document.getElementById('goodsDetailSpecSheet');
        var fulfillSheet = document.getElementById('goodsDetailFulfillSheet');
        if (specSheet) specSheet.hidden = true;
        if (fulfillSheet) fulfillSheet.hidden = true;
      }
    }

    var goodsDetailCtl = bindGoodsDetailPage({
      embedded: true,
      fromLive: true,
      onClose: function () {
        closeSheet('detail');
      },
      onBuy: function (p, spec, qty) {
        var specs = getLiveSpecs(p);
        var found = null;
        for (var i = 0; i < specs.length; i++) {
          if (specs[i].label === spec) {
            found = specs[i];
            break;
          }
        }
        var line = mapProductLineToCheckoutItem(p, {
          spec: spec,
          price: found ? found.price : getLivePrice(p),
          qty: qty || 1
        });
        if (!line) return;
        renderConfirmSheet([line]);
        openSheet('confirm');
      }
    });
    goodsDetailCtl.bind();

    function refreshOpenLiveDetail() {
      if (!state.detailProductId) return;
      var detailEl = document.getElementById('liveDetailSheet');
      if (!detailEl || detailEl.hidden) return;
      var dp = resolveLiveProduct(state.detailProductId);
      if (dp) goodsDetailCtl.load(dp);
    }

    function updateLiveFooter() {
      var summary = getLiveCartSummary();
      var totalEl = document.getElementById('liveGoodsTotal');
      if (totalEl) totalEl.textContent = formatMoney(summary.total);
    }

    function getFilteredLiveProducts() {
      var kw = String(state.keyword || '').trim().toLowerCase();
      var fromB = readBLiveCartProducts();
      var products = fromB.length
        ? fromB
        : LIVE_PRODUCT_IDS.map(function (id) {
            return PRODUCTS[id];
          }).filter(Boolean);
      return products.filter(function (p) {
        if (!p) return false;
        if (!kw) return true;
        var name = String(p.shortName || p.name || '').toLowerCase();
        return name.indexOf(kw) !== -1;
      });
    }

    function renderLiveGoodsList() {
      var listEl = document.getElementById('liveGoodsList');
      if (!listEl) return;
      var products = getFilteredLiveProducts();
      if (!products.length) {
        listEl.innerHTML = '<div class="ua-live-goods__empty">暂无直播商品</div>';
        updateLiveFooter();
        refreshOpenLiveDetail();
        return;
      }
      listEl.innerHTML = products
        .map(function (p, index) {
          var preview = isLiveProductPreview(p);
          var restocking = isRestocking(p);
          var soldOut = !preview && (restocking || p.liveStatus === 'sold_out');
          var unsaleable = !preview && !soldOut && !isProductSaleableNow(p);
          var actions;
          if (preview) {
            actions =
              '<div class="ua-live-goods__ops">' +
              '<button type="button" class="ua-live-goods__buy is-soon" disabled>即将开售</button></div>';
          } else if (soldOut) {
            actions =
              '<div class="ua-live-goods__ops">' +
              '<button type="button" class="ua-live-goods__buy is-soldout" disabled>售罄</button></div>';
          } else if (unsaleable) {
            actions =
              '<div class="ua-live-goods__ops">' +
              '<button type="button" class="ua-live-goods__buy is-unsaleable" disabled>' +
              unsaleableLabel() +
              '</button></div>';
          } else {
            actions =
              '<div class="ua-live-goods__ops">' +
              '<button type="button" class="ua-live-goods__buy" data-live-rush="' +
              p.id +
              '">去抢购</button></div>';
          }
          var thumbInner = p.img
            ? '<img src="' + p.img + '" alt="">'
            : '<span class="ua-live-goods__thumb-ph">' + String(p.shortName || p.name || '商').charAt(0) + '</span>';
          return (
            '<article class="ua-live-goods__item' +
            (preview ? ' is-preview' : '') +
            (soldOut ? ' is-soldout' : '') +
            (unsaleable ? ' is-unsaleable' : '') +
            '" data-live-goods-id="' +
            p.id +
            '" role="link" tabindex="0">' +
            '<div class="ua-live-goods__thumb">' +
            '<span class="ua-live-goods__rank"' +
            (preview ? ' hidden' : '') +
            '>' +
            (index + 1) +
            '</span>' +
            thumbInner +
            (soldOut ? restockMaskHtml() : '') +
            (preview ? '<span class="ua-live-goods__preview-badge">预告中</span>' : '') +
            (unsaleable
              ? '<span class="ua-live-goods__unsaleable-badge">' + unsaleableLabel() + '</span>'
              : '') +
            (p.watermark
              ? '<span class="ua-shop-watermark ua-shop-watermark--sm">生产验证商品<br>请勿下单</span>'
              : '') +
            '</div>' +
            '<div class="ua-live-goods__info">' +
            '<div class="ua-live-goods__name">' +
            (p.shortName || p.name) +
            '</div>' +
            '<div class="ua-live-goods__fulfill">' +
            (getProductFulfillType(p) === 'express' ? '快递' : '自提') +
            '</div>' +
            '<div class="ua-live-goods__bottom">' +
            '<div class="ua-live-goods__price">' +
            liveGoodsPriceHtml(p) +
            '</div>' +
            actions +
            '</div></div></article>'
          );
        })
        .join('');
      updateLiveFooter();
      refreshOpenLiveDetail();
    }

    function openLiveDetail(productId) {
      var p = resolveLiveProduct(productId);
      if (!p) return;
      state.detailProductId = p.id;
      goodsDetailCtl.load(p);
      var scroll = document.getElementById('goodsDetailScroll');
      if (scroll) scroll.scrollTop = 0;
      openSheet('detail');
    }

    function openSkuSheet(productId) {
      var p = resolveLiveProduct(productId);
      if (!p) return;
      if (isLiveProductPreview(p)) {
        showToast('该商品为预告，暂不可购买');
        return;
      }
      if (isRestocking(p)) {
        showToast(RESTOCK_LABEL);
        return;
      }
      if (p.liveStatus === 'sold_out') {
        showToast('该商品已售罄');
        return;
      }
      if (!guardProductSaleable(p)) return;
      var specs = getLiveSpecs(p);
      state.skuProductId = productId;
      state.skuSpecIndex = 0;
      state.skuQty = 1;
      var thumb = document.getElementById('liveSkuThumb');
      var nameEl = document.getElementById('liveSkuName');
      if (thumb) {
        if (p.img) thumb.src = p.img;
        else thumb.removeAttribute('src');
      }
      if (nameEl) nameEl.textContent = p.shortName || p.name;
      renderSkuSheet();
      openSheet('sku');
    }

    function currentSku() {
      var p = resolveLiveProduct(state.skuProductId);
      if (!p) return null;
      var specs = getLiveSpecs(p);
      var spec = specs[state.skuSpecIndex] || specs[0];
      return { product: p, spec: spec, qty: state.skuQty };
    }

    function renderSkuSheet() {
      var cur = currentSku();
      if (!cur) return;
      var priceEl = document.getElementById('liveSkuPrice');
      var pickedEl = document.getElementById('liveSkuPicked');
      var qtyEl = document.getElementById('liveSkuQty');
      var specsEl = document.getElementById('liveSkuSpecs');
      if (priceEl) priceEl.textContent = formatMoney(cur.spec.price);
      if (pickedEl) pickedEl.textContent = '已选 ' + cur.spec.label;
      if (qtyEl) qtyEl.textContent = String(cur.qty);
      if (specsEl) {
        var specs = getLiveSpecs(cur.product);
        specsEl.innerHTML = specs
          .map(function (spec, i) {
            return (
              '<button type="button" class="ua-live-sku__chip' +
              (i === state.skuSpecIndex ? ' is-active' : '') +
              '" data-sku-spec="' +
              i +
              '">' +
              '<img src="' +
              cur.product.img +
              '" alt="">' +
              '<span>' +
              spec.label +
              '</span></button>'
            );
          })
          .join('');
      }
    }

    var confirmRemarks = {};
    var confirmPricing = null;
    var confirmUsePointsDeduct = true;
    var confirmPendingOrder = null;
    var confirmPayMethod = 'wechat';
    var confirmPaySheet = document.getElementById('confirmPaySheet');

    function syncLiveConfirmAmounts() {
      var body = document.getElementById('liveConfirmBody');
      var payEl = document.getElementById('liveConfirmPay');
      if (!confirmPricing) return 0;
      var payable = syncSharedOrderConfirmAmounts(
        body,
        confirmPricing,
        confirmUsePointsDeduct,
        [payEl]
      );
      state.confirmPayable = payable;
      return payable;
    }

    function renderConfirmSheet(checkoutItems) {
      state.confirmItems = checkoutItems || [];
      var body = document.getElementById('liveConfirmBody');
      if (!body) return;
      confirmRemarks = {};
      confirmPendingOrder = null;
      confirmPricing = computeOrderConfirmPricing(state.confirmItems);
      confirmUsePointsDeduct = confirmPricing.usePointsDeduct;
      var view = buildSharedOrderConfirmView(
        state.confirmItems,
        confirmRemarks,
        confirmPricing,
        confirmUsePointsDeduct
      );
      body.innerHTML = view.html;
      bindSharedOrderConfirmInteractions(body, view, confirmRemarks, {
        onCoupon: function () {
          if (confirmPricing.couponBlockedReason) {
            showToast(confirmPricing.couponBlockedReason);
            return;
          }
          showToast('暂无可用优惠券');
        },
        onPointsDeduct: function () {
          if (confirmPricing.hidePointsCash) {
            showToast(confirmPricing.deductInfo.tip || '积分兑换不可与积分抵现同享');
            return;
          }
          if (!confirmPricing.deductInfo.enabled || !(confirmPricing.deductInfo.eligibleAmount > 0)) {
            showToast(confirmPricing.deductInfo.tip || '当前订单无可抵扣的普通商品');
            return;
          }
          confirmUsePointsDeduct = !confirmUsePointsDeduct;
          syncLiveConfirmAmounts();
          showToast(confirmUsePointsDeduct ? '已使用积分抵扣（仅普通商品）' : '已取消积分抵扣');
        }
      });
      syncLiveConfirmAmounts();
    }

    function clearLiveConfirmCart() {
      var ids = {};
      (state.confirmItems || []).forEach(function (it) {
        ids[it.id] = true;
      });
      var liveCart = readLiveCart();
      liveCart.items = (liveCart.items || []).filter(function (it) {
        return !ids[it.id];
      });
      writeLiveCart(liveCart);
      var shopCart = ensureCart();
      shopCart.items = (shopCart.items || []).filter(function (it) {
        return !ids[it.id];
      });
      writeCart(shopCart);
      syncBadges();
      renderLiveGoodsList();
    }

    function createLiveUnpaidOrder() {
      if (!confirmPricing) return null;
      var savedList = persistSplitUnpaidOrders({
        items: state.confirmItems || [],
        pricing: confirmPricing,
        usePointsDeduct: confirmUsePointsDeduct,
        deduct:
          confirmUsePointsDeduct && confirmPricing.deductInfo.enabled
            ? confirmPricing.deductInfo
            : { deductAmount: 0, pointsUsed: 0 },
        extra: { source: 'live' }
      });
      var saved = savedList[0] || null;
      clearLiveConfirmCart();
      confirmPendingOrder = saved;
      if (confirmPendingOrder) confirmPendingOrder._splitList = savedList;
      return saved;
    }

    function openLivePaySheet() {
      syncLiveConfirmAmounts();
      if (confirmPaySheet) confirmPaySheet.hidden = false;
    }

    function closeLivePaySheet() {
      if (confirmPaySheet) confirmPaySheet.hidden = true;
    }

    function goLivePaidOrderDetail(order) {
      var first = order || confirmPendingOrder;
      if (first && confirmPendingOrder && confirmPendingOrder._splitList && confirmPendingOrder._splitList[0]) {
        first = confirmPendingOrder._splitList[0];
        first.siblingOrderNos = confirmPendingOrder._splitList.slice(1).map(function (o) {
          return o.orderNo;
        });
      }
      var paidList = markSplitOrdersPaid(first);
      window.location.href = hrefAfterSplitPay(paidList);
    }

    function openConfirmWithLiveCart() {
      var items = getLiveCartItems()
        .map(function (item) {
          var p = resolveLiveProduct(item.id);
          if (!p || isLiveProductPreview(p) || p.liveStatus === 'sold_out') return null;
          return mapProductLineToCheckoutItem(p, {
            spec: item.spec || (p && p.spec) || '',
            price: item.price,
            qty: item.qty
          });
        })
        .filter(Boolean);
      if (!items.length) {
        showToast('请先选择可购买的商品');
        return;
      }
      renderConfirmSheet(items);
      openSheet('confirm');
    }

    function openConfirmWithSku() {
      var cur = currentSku();
      if (!cur) return;
      var line = mapProductLineToCheckoutItem(cur.product, {
        spec: cur.spec.label,
        price: cur.spec.price,
        qty: cur.qty
      });
      if (!line) return;
      renderConfirmSheet([line]);
      closeSheet('sku');
      openSheet('confirm');
    }

    document.getElementById('liveCartBtn') &&
      document.getElementById('liveCartBtn').addEventListener('click', function () {
        state.keyword = '';
        var search = document.getElementById('liveGoodsSearch');
        if (search) search.value = '';
        renderLiveGoodsList();
        openSheet('goods');
      });

    document.querySelectorAll('[data-live-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        var name = el.getAttribute('data-live-close');
        if (name === 'detail') {
          var spec = document.getElementById('goodsDetailSpecSheet');
          var fulfill = document.getElementById('goodsDetailFulfillSheet');
          if (spec && !spec.hidden) {
            spec.hidden = true;
            return;
          }
          if (fulfill && !fulfill.hidden) {
            fulfill.hidden = true;
            return;
          }
        }
        closeSheet(name);
      });
    });

    document.getElementById('liveGoodsSearch') &&
      document.getElementById('liveGoodsSearch').addEventListener('input', function (e) {
        state.keyword = e.target.value || '';
        renderLiveGoodsList();
      });

    document.getElementById('liveGoodsList') &&
      document.getElementById('liveGoodsList').addEventListener('click', function (e) {
        var rushBtn = e.target.closest('[data-live-rush]');
        if (rushBtn) {
          var rushId = rushBtn.getAttribute('data-live-rush');
          openSkuSheet(rushId);
          return;
        }
        var card = e.target.closest('[data-live-goods-id]');
        if (card) {
          var goodsId = card.getAttribute('data-live-goods-id');
          if (goodsId) openLiveDetail(goodsId);
        }
      });

    document.getElementById('liveSkuSpecs') &&
      document.getElementById('liveSkuSpecs').addEventListener('click', function (e) {
        var chip = e.target.closest('[data-sku-spec]');
        if (!chip) return;
        state.skuSpecIndex = parseInt(chip.getAttribute('data-sku-spec'), 10) || 0;
        renderSkuSheet();
      });

    document.getElementById('liveSkuMinus') &&
      document.getElementById('liveSkuMinus').addEventListener('click', function () {
        state.skuQty = Math.max(1, state.skuQty - 1);
        renderSkuSheet();
      });
    document.getElementById('liveSkuPlus') &&
      document.getElementById('liveSkuPlus').addEventListener('click', function () {
        state.skuQty = Math.min(99, state.skuQty + 1);
        renderSkuSheet();
      });

    document.getElementById('liveSkuBuyNow') &&
      document.getElementById('liveSkuBuyNow').addEventListener('click', function () {
        openConfirmWithSku();
      });

    document.getElementById('liveGoodsCheckout') &&
      document.getElementById('liveGoodsCheckout').addEventListener('click', function () {
        openConfirmWithLiveCart();
      });

    document.getElementById('liveConfirmPayBtn') &&
      document.getElementById('liveConfirmPayBtn').addEventListener('click', function () {
        /* 黑名单禁用「下单」：直播确认订单提交拦截 */
        if (global.UaBlacklistGuard && global.UaBlacklistGuard.guardOrderSubmit()) return;
        var body = document.getElementById('liveConfirmBody');
        var agree = body && body.querySelector('[data-confirm-agree]');
        if (agree && !agree.classList.contains('is-checked')) {
          showToast('请先同意交易服务协议');
          return;
        }
        if (!confirmPendingOrder) {
          var created = createLiveUnpaidOrder();
          if (!created) return;
          showToast(
            created.siblingOrderNo ? '已拆成2笔订单，请一并支付' : '订单已生成，请支付'
          );
        }
        openLivePaySheet();
      });

    document.querySelectorAll('[data-confirm-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        closeLivePaySheet();
        if (confirmPendingOrder) {
          showToast('可稍后在订单列表完成支付');
        }
      });
    });

    document.querySelectorAll('[data-pay-method]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        confirmPayMethod = btn.getAttribute('data-pay-method');
        document.querySelectorAll('[data-pay-method]').forEach(function (b) {
          var active = b.getAttribute('data-pay-method') === confirmPayMethod;
          b.classList.toggle('is-active', active);
          var check = b.querySelector('.ua-shop-check');
          if (check) check.classList.toggle('is-checked', active);
        });
      });
    });

    document.getElementById('confirmPaySubmit') &&
      document.getElementById('confirmPaySubmit').addEventListener('click', function () {
        if (global.UaBlacklistGuard && global.UaBlacklistGuard.guardOrderSubmit()) return;
        closeLivePaySheet();
        var order = confirmPendingOrder;
        if (!order && global.UaOrdersStore) order = global.UaOrdersStore.getLatest();
        showToast('支付成功（演示）');
        setTimeout(function () {
          goLivePaidOrderDetail(order);
        }, 500);
      });

    document.getElementById('liveCouponBtn') &&
      document.getElementById('liveCouponBtn').addEventListener('click', function () {
        if (blockLiveMarketing()) return;
        showToast('暂无可用优惠券');
      });
    document.getElementById('liveOrderBtn') &&
      document.getElementById('liveOrderBtn').addEventListener('click', function () {
        showToast('订单功能演示');
      });

    document.getElementById('liveReportBtn') &&
      document.getElementById('liveReportBtn').addEventListener('click', function () {
        if (global.UaLiveReport && typeof global.UaLiveReport.open === 'function') {
          global.UaLiveReport.open();
          return;
        }
        showToast('已提交举报（演示）');
      });
    document.getElementById('liveLikeBtn') &&
      document.getElementById('liveLikeBtn').addEventListener('click', function () {
        queueLiveLike();
        showToast('点赞成功');
      });
    document.getElementById('liveShareBtn') &&
      document.getElementById('liveShareBtn').addEventListener('click', function () {
        showToast('分享功能演示');
      });
    document.getElementById('liveSendBtn') &&
      document.getElementById('liveSendBtn').addEventListener('click', function () {
        var input = document.getElementById('liveCommentInput');
        var text = input && String(input.value || '').trim();
        if (sendLiveComment(text) && input) input.value = '';
      });
    var qcBox = document.getElementById('liveQuickComments');
    if (qcBox) {
      qcBox.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-qc-text]');
        if (!btn) return;
        sendLiveComment(btn.getAttribute('data-qc-text') || '');
      });
    }

    liveGoodsListRenderer = renderLiveGoodsList;

    var explainBuy = document.getElementById('liveExplainBuy');
    if (explainBuy) {
      explainBuy.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var info = getLiveExplainPayload();
        if (!info) return;
        if (isLiveProductPreview(info)) {
          showToast('该商品为预告，暂不可购买');
          return;
        }
        if (isRestocking(info)) {
          if (info.id) openLiveDetail(info.id);
          return;
        }
        if (!info.id) return;
        openSkuSheet(info.id);
      });
    }
    var explainCard = document.getElementById('liveExplainCard');
    if (explainCard) {
      explainCard.addEventListener('click', function (ev) {
        if (ev.target.closest('#liveExplainBuy')) return;
        var info = getLiveExplainPayload();
        if (!info || !info.id) return;
        if (isLiveProductPreview(info)) {
          showToast('该商品为预告，暂不可购买');
          return;
        }
        if (isRestocking(info)) {
          openLiveDetail(info.id);
          return;
        }
        openSkuSheet(info.id);
      });
    }

    mountRestockDemo();
    mountLiveGoodsDemo();
    mountLiveDanmuDemo();
    mountLiveQuickCommentDemo();
    mountLiveSensitiveDemo();
    layoutLiveRoomLeftDemos();
    mountLiveMarketingDemo();
    scheduleLiveRoomLeftDemos();
    setTimeout(layoutLiveRoomLeftDemos, 300);
    if (window.MutationObserver && document.body) {
      var liveLeftObserver = new MutationObserver(scheduleLiveRoomLeftDemos);
      liveLeftObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    }
    if (global.UaProductSaleTime && global.UaProductSaleTime.mountDemoPanel) {
      global.UaProductSaleTime.mountDemoPanel({ className: 'ua-sale-time-demo--live' });
    }
    refreshLiveRoomOverlay();
    window.addEventListener('storage', function (ev) {
      if (
        ev.key === LIVE_C_STATE_KEY ||
        ev.key === LIVE_QC_KEY ||
        ev.key === LIVE_QC_LEGACY_KEY ||
        ev.key === LIVE_LIKE_REPORT_KEY
      ) {
        refreshLiveRoomOverlay();
      }
    });
    window.addEventListener('pagehide', flushLiveLikes);
    window.setInterval(refreshLiveRoomOverlay, 2000);

    renderLiveExplainCard();

    /* 进场特效：进入直播间自动播放；右侧可切换演示三种样式 */
    (function bindLiveEntryFx() {
      var host = document.getElementById('liveEntryFxHost');
      var demo = document.getElementById('liveFxDemo');
      if (!host || !window.UaLiveEntryFx) return;

      function playType(type) {
        if (demo) {
          demo.querySelectorAll('[data-fx]').forEach(function (btn) {
            btn.classList.toggle('is-active', btn.getAttribute('data-fx') === type);
          });
        }
        window.UaLiveEntryFx.play(host, type);
      }

      var initial = window.UaLiveEntryFx.resolveEffectType();
      window.setTimeout(function () {
        playType(initial);
      }, 350);

      if (demo) {
        demo.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-fx]');
          if (!btn) return;
          playType(btn.getAttribute('data-fx'));
        });
      }
    })();
  }

  global.UAShop = {
    PRODUCTS: PRODUCTS,
    STORE: STORE,
    MALL_CATEGORIES: MALL_CATEGORIES,
    ensureCart: ensureCart,
    addToCart: addToCart,
    syncBadges: syncBadges,
    initHomePage: initHomePage,
    initLiveRoomPage: initLiveRoomPage,
    scheduleLiveRoomLeftDemos: scheduleLiveRoomLeftDemos,
    marketingLiveDenied: marketingLiveDenied,
    blockLiveMarketing: blockLiveMarketing,
    initMallPage: initMallPage,
    initCategoryPage: initCategoryPage,
    initCartPage: initCartPage,
    initOrderConfirmPage: initOrderConfirmPage,
    initGoodsDetailPage: initGoodsDetailPage,
    formatMoney: formatMoney,
    getCheckedSummary: getCheckedSummary,
    showToast: showToast
  };
})(window);
