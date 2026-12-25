/**
 * LFerp 业务标签原型数据层。
 *
 * 原型约束：
 * 1. 系统管理员只负责按业务模块开通能力；
 * 2. 门店、商品、售后分别维护自己的标签库；会员标签复用会员域现有能力；
 * 3. 颜色是可选展示属性，不参与标签身份；
 * 4. 售后只读消费统一会员标签，不创建平行的会员标签模型。
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'lferp_business_tags_v1';
  var DEFAULTS = {
    modules: {
      STORE_TAG: true,
      MEMBER_TAG: true,
      MDM_PRODUCT_TAG: true,
      AFTER_SALE_TAG: true
    },
    catalogs: {
      STORE: [
        tag('store-focus', '重点门店', '#fa8c16', 2),
        tag('store-delivery', '配送关注', '#1677ff', 1),
        tag('store-new', '新开门店', '', 1)
      ],
      RBT_STORE: [
        tag('rbt-open-stock', '开业铺货', '#ff7019', 3),
        tag('rbt-store-image', '门店形象', '#1677ff', 1),
        tag('rbt-open-ops', '开业运营', '#52c41a', 1)
      ],
      AFTER_SALE: [
        tag('after-priority', '优先处理', '#ff4d4f', 6),
        tag('after-follow', '重点跟进', '#fa8c16', 8),
        tag('after-material', '待补资料', '', 4)
      ],
      PRODUCT_PACKAGE: []
    },
    bindings: {
      STORE: {
        'LF-HY-26040001': ['store-focus'],
        'LF-LFTX-26040001': ['store-delivery'],
        'LF-LFST-26040001': ['store-focus', 'store-new']
      },
      RBT_STORE: {
        ONS00001: ['rbt-open-stock'],
        ONS00004: ['rbt-open-stock'],
        ONS00005: ['rbt-open-stock'],
        ONS00002: ['rbt-store-image'],
        ONS00003: ['rbt-open-ops']
      },
      AFTER_SALE: {},
      PRODUCT_PACKAGE: {}
    }
  };

  function tag(id, name, color, usage) {
    return {
      id: id,
      name: name,
      color: color || '',
      source: '手动创建',
      enabled: true,
      usage: usage || 0,
      updatedAt: '2026-08-29 10:30'
    };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeColor(value) {
    var color = String(value || '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : '';
  }

  function normalize(data) {
    var next = data && typeof data === 'object' ? data : {};
    var modules = next.modules && typeof next.modules === 'object' ? next.modules : {};
    var legacy = next.capabilities && typeof next.capabilities === 'object' ? next.capabilities : {};
    if (!Object.prototype.hasOwnProperty.call(modules, 'STORE_TAG') &&
        Object.prototype.hasOwnProperty.call(legacy, 'STORE_MANAGEMENT:SELF')) {
      modules.STORE_TAG = legacy['STORE_MANAGEMENT:SELF'];
    }
    if (!Object.prototype.hasOwnProperty.call(modules, 'MEMBER_TAG')) {
      if (Object.prototype.hasOwnProperty.call(legacy, 'MEMBER_MANAGEMENT:SELF')) {
        modules.MEMBER_TAG = legacy['MEMBER_MANAGEMENT:SELF'];
      } else if (Object.prototype.hasOwnProperty.call(legacy, 'CONSUMER_MANAGEMENT:SELF')) {
        modules.MEMBER_TAG = legacy['CONSUMER_MANAGEMENT:SELF'];
      }
    }
    if (!Object.prototype.hasOwnProperty.call(modules, 'MDM_PRODUCT_TAG') &&
        Object.prototype.hasOwnProperty.call(legacy, 'MDM_PRODUCT_MANAGEMENT:SELF')) {
      modules.MDM_PRODUCT_TAG = legacy['MDM_PRODUCT_MANAGEMENT:SELF'];
    }
    if (!Object.prototype.hasOwnProperty.call(modules, 'AFTER_SALE_TAG') &&
        Object.prototype.hasOwnProperty.call(legacy, 'AFTER_SALE_MANAGEMENT:SELF')) {
      modules.AFTER_SALE_TAG = legacy['AFTER_SALE_MANAGEMENT:SELF'];
    }
    next.modules = Object.assign({}, DEFAULTS.modules, modules);
    delete next.capabilities;
    next.catalogs = next.catalogs || {};
    next.bindings = next.bindings || {};
    delete next.catalogs.CONSUMER;
    delete next.bindings.CONSUMER;
    ['STORE', 'RBT_STORE', 'AFTER_SALE', 'PRODUCT_PACKAGE'].forEach(function (type) {
      if (!Array.isArray(next.catalogs[type])) next.catalogs[type] = clone(DEFAULTS.catalogs[type]);
      next.catalogs[type].forEach(function (item) {
        item.color = normalizeColor(item.color);
      });
      if (!next.bindings[type] || typeof next.bindings[type] !== 'object') {
        next.bindings[type] = clone(DEFAULTS.bindings[type]);
      } else if (type === 'STORE' && window.MdmStoreCode && window.MdmStoreCode.migrateMapKeys) {
        window.MdmStoreCode.migrateMapKeys(next.bindings.STORE);
      }
    });
    restoreArchiveStoreTags(next);
    repairStoreDemoBindings(next);
    if (!next.__arrivalStoreTagSeeded) {
      var arrivalTag = tag('store-arrival-verification', '年卡服务', '#226143', 1);
      var arrivalStoreId = 'LF-LFGT-26080001';
      next.catalogs.STORE.push(arrivalTag);
      var tags = next.bindings.STORE[arrivalStoreId] || [];
      next.bindings.STORE[arrivalStoreId] = tags.concat(arrivalTag.id);
      next.__arrivalStoreTagSeeded = true;
      next.__arrivalStoreTagPending = true;
    }
    var arrivalServiceTag = next.catalogs.STORE.find(function (item) {
      return item.id === 'store-arrival-verification' && ['到店核销', '到店服务'].indexOf(item.name) !== -1;
    });
    if (arrivalServiceTag) {
      arrivalServiceTag.name = '年卡服务';
      next.__arrivalStoreTagPending = true;
    }
    clearRbtStoreDemo(next);
    ensureRbtStoreDemo(next);
    return next;
  }

  /* 补齐准入门店演示标签。
     已有打标不覆盖；本地残留的空打标只在首次补演示时写入，之后手动清空保留。 */
  function ensureRbtStoreDemo(next) {
    var SEED_VERSION = 2;
    var demoTags = [
      tag('rbt-open-stock', '开业铺货', '#ff7019', 0),
      tag('rbt-store-image', '门店形象', '#1677ff', 0),
      tag('rbt-open-ops', '开业运营', '#52c41a', 0),
      tag('rbt-guarantor-store', '提供担保门店', '#722ed1', 0),
      tag('rbt-guarantee-required-store', '被担保门店', '#eb2f96', 0)
    ];
    var demoBind = {
      ONS00001: ['rbt-open-stock'],
      ONS00004: ['rbt-open-stock'],
      ONS00005: ['rbt-open-stock'],
      ONS00002: ['rbt-store-image'],
      ONS00003: ['rbt-open-ops'],
      ONS00006: ['rbt-guarantor-store'],
      ONS00007: ['rbt-guarantee-required-store'],
      ONS00008: ['rbt-guarantee-required-store'],
      ONS00009: ['rbt-guarantee-required-store'],
      ONS00010: ['rbt-guarantee-required-store']
    };
    var catalog = next.catalogs.RBT_STORE || [];
    var ids = {};
    var changed = false;
    var legacyNames = { 'rbt-guarantor-store': '担保门店', 'rbt-guarantee-required-store': '需担保门店' };
    catalog.forEach(function (item) {
      if (item && item.id) ids[item.id] = item;
    });
    demoTags.forEach(function (item) {
      var current = ids[item.id];
      if (current) {
        if (current.name === legacyNames[item.id]) {
          current.name = item.name;
          changed = true;
        }
        return;
      }
      catalog.push(clone(item));
      changed = true;
    });
    next.catalogs.RBT_STORE = catalog;
    var bindings = next.bindings.RBT_STORE || {};
    var seedEmpty = next.__rbtStoreDemoSeedVersion !== SEED_VERSION;
    Object.keys(demoBind).forEach(function (code) {
      var current = bindings[code];
      var missing = !Object.prototype.hasOwnProperty.call(bindings, code);
      if (!missing && !(seedEmpty && (!current || !current.length))) return;
      bindings[code] = demoBind[code].slice();
      changed = true;
    });
    if (seedEmpty) {
      next.__rbtStoreDemoSeedVersion = SEED_VERSION;
      changed = true;
    }
    next.bindings.RBT_STORE = bindings;
    catalog.forEach(function (item) {
      var usage = Object.keys(bindings).filter(function (resourceId) {
        return (bindings[resourceId] || []).indexOf(item.id) >= 0;
      }).length;
      if (item.usage !== usage) {
        item.usage = usage;
        changed = true;
      }
    });
    if (changed) next.__rbtStoreDemoEnsured = true;
  }

  /* 清除早期演示使用的标签 ID 和打标，保留手动新增的标签。 */
  function clearRbtStoreDemo(next) {
    var demoIds = { 'rbt-store-guarantee': true, 'rbt-store-demand': true };
    var catalog = next.catalogs.RBT_STORE || [];
    var bindings = next.bindings.RBT_STORE || {};
    var hadDemo = catalog.some(function (item) { return demoIds[item.id]; });
    Object.keys(bindings).some(function (resourceId) {
      if ((bindings[resourceId] || []).some(function (id) { return demoIds[id]; })) hadDemo = true;
      return hadDemo;
    });
    if (!hadDemo) return;
    next.catalogs.RBT_STORE = catalog.filter(function (item) { return !demoIds[item.id]; });
    Object.keys(bindings).forEach(function (resourceId) {
      var nextIds = (bindings[resourceId] || []).filter(function (id) { return !demoIds[id]; });
      if (nextIds.length) bindings[resourceId] = nextIds;
      else delete bindings[resourceId];
    });
    next.catalogs.RBT_STORE.forEach(function (item) {
      item.usage = Object.keys(bindings).filter(function (resourceId) {
        return (bindings[resourceId] || []).indexOf(item.id) >= 0;
      }).length;
    });
    next.__rbtStoreDemoCleared = true;
  }

  /* 担保门店、需求门店只属于 RBT。若本地已把它们写进门店档案标签库，改回重点门店、配送关注、新开门店。 */
  function restoreArchiveStoreTags(next) {
    var rbtIds = { 'store-guarantee': 'store-focus', 'store-demand': 'store-delivery' };
    var catalog = next.catalogs.STORE || [];
    var bindings = next.bindings.STORE || {};
    var hasRbt = catalog.some(function (item) { return rbtIds[item.id]; });
    var bindingHasRbt = Object.keys(bindings).some(function (resourceId) {
      return (bindings[resourceId] || []).some(function (id) { return rbtIds[id]; });
    });
    if (!hasRbt && !bindingHasRbt) return;
    var kept = catalog.filter(function (item) { return !rbtIds[item.id]; });
    var merged = [];
    var seen = {};
    clone(DEFAULTS.catalogs.STORE).concat(kept).forEach(function (item) {
      if (seen[item.id]) return;
      seen[item.id] = true;
      merged.push(item);
    });
    next.catalogs.STORE = merged;
    Object.keys(bindings).forEach(function (resourceId) {
      if (/^ONS\d+$/.test(resourceId)) {
        delete bindings[resourceId];
        return;
      }
      var nextIds = [];
      (bindings[resourceId] || []).forEach(function (id) {
        var mapped = rbtIds[id] || id;
        if (nextIds.indexOf(mapped) < 0 && merged.some(function (item) { return item.id === mapped; })) nextIds.push(mapped);
      });
      bindings[resourceId] = nextIds;
    });
    merged.forEach(function (item) {
      item.usage = Object.keys(bindings).filter(function (resourceId) {
        return (bindings[resourceId] || []).indexOf(item.id) >= 0;
      }).length;
    });
    Object.keys(DEFAULTS.bindings.STORE).forEach(function (code) {
      bindings[code] = clone(DEFAULTS.bindings.STORE[code]);
    });
    next.__archiveStoreTagsRestored = true;
  }

  /* 拆分之后，被清空的档案示例绑定重新交给页面按原规则补。只处理一次。 */
  function repairStoreDemoBindings(next) {
    if (next.__storeDemoRepaired) return;
    var names = (next.catalogs.STORE || []).map(function (item) { return item.name; });
    if (names.indexOf('重点门店') < 0 || names.indexOf('担保门店') >= 0) return;
    var bindings = next.bindings.STORE || {};
    Object.keys(DEFAULTS.bindings.STORE).forEach(function (code) {
      bindings[code] = clone(DEFAULTS.bindings.STORE[code]);
    });
    Object.keys(bindings).forEach(function (code) {
      if (!bindings[code] || !bindings[code].length) delete bindings[code];
    });
    (next.catalogs.STORE || []).forEach(function (item) {
      item.usage = Object.keys(bindings).filter(function (resourceId) {
        return (bindings[resourceId] || []).indexOf(item.id) >= 0;
      }).length;
    });
    next.__storeDemoRepaired = true;
    next.__storeDemoRepairPending = true;
  }

  function read() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var data = normalize(raw ? JSON.parse(raw) : clone(DEFAULTS));
      if (data.__archiveStoreTagsRestored || data.__storeDemoRepairPending || data.__rbtStoreDemoCleared || data.__rbtStoreDemoEnsured || data.__arrivalStoreTagPending) {
        delete data.__archiveStoreTagsRestored;
        delete data.__storeDemoRepairPending;
        delete data.__rbtStoreDemoCleared;
        delete data.__rbtStoreDemoEnsured;
        delete data.__arrivalStoreTagPending;
        write(data);
      }
      return data;
    } catch (e) {
      return normalize(clone(DEFAULTS));
    }
  }

  function write(data, detail) {
    var normalized = normalize(data);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch (e) {
      // 原型在隐私模式下仍允许本页继续交互。
    }
    window.dispatchEvent(
      new CustomEvent('business-tags:changed', { detail: detail || { scope: 'all' } })
    );
    return normalized;
  }

  function isModuleEnabled(moduleCode) {
    return read().modules[moduleCode] !== false;
  }

  function setModuleEnabled(moduleCode, enabled) {
    var data = read();
    data.modules[moduleCode] = !!enabled;
    write(data, { scope: 'module', moduleCode: moduleCode, enabled: !!enabled });
  }

  function listTags(type, includeDisabled) {
    if (type === 'MEMBER') {
      return window.MemberTagProjection ? window.MemberTagProjection.listTags(includeDisabled) : [];
    }
    var list = read().catalogs[type] || [];
    return list.filter(function (item) {
      return includeDisabled || item.enabled !== false;
    });
  }

  function makeId(type, name) {
    var seed = String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 18);
    return String(type || 'tag').toLowerCase() + '-' + (seed || 'tag') + '-' + Date.now().toString(36);
  }

  function addTag(type, values) {
    if (type === 'MEMBER') throw new Error('会员标签请在会员管理中维护');
    var data = read();
    var name = String((values && values.name) || '').trim();
    var rawColor = String((values && values.color) || '').trim();
    if (!name) throw new Error('请输入标签名称');
    if (rawColor && !normalizeColor(rawColor)) throw new Error('标签颜色仅支持 6 位十六进制色值');
    var duplicated = data.catalogs[type].some(function (item) {
      return item.name === name;
    });
    if (duplicated) throw new Error('标签名称已存在');
    var item = {
      id: makeId(type, name),
      name: name,
      color: normalizeColor(rawColor),
      source: '手动创建',
      enabled: true,
      usage: 0,
      updatedAt: '2026-08-29 ' + new Date().toTimeString().slice(0, 5)
    };
    data.catalogs[type].unshift(item);
    write(data, { scope: 'catalog', type: type, action: 'add', id: item.id });
    return item;
  }

  function toggleTag(type, id) {
    if (type === 'MEMBER') return null;
    var data = read();
    var item = (data.catalogs[type] || []).find(function (candidate) {
      return candidate.id === id;
    });
    if (!item) return null;
    item.enabled = item.enabled === false;
    item.updatedAt = '2026-08-29 ' + new Date().toTimeString().slice(0, 5);
    write(data, { scope: 'catalog', type: type, action: 'toggle', id: id });
    return item;
  }

  function getBinding(type, resourceId) {
    if (type === 'MEMBER') {
      return window.MemberTagProjection ? window.MemberTagProjection.tagIdsFor(resourceId) : [];
    }
    var data = read();
    return ((data.bindings[type] || {})[String(resourceId)] || []).slice();
  }

  function saveBinding(type, resourceIds, tagIds) {
    if (type === 'MEMBER') throw new Error('会员标签请在会员管理中维护');
    var data = read();
    var ids = Array.isArray(resourceIds) ? resourceIds : [resourceIds];
    var activeIds = (data.catalogs[type] || []).map(function (item) { return item.id; });
    var normalizedTags = (tagIds || []).filter(function (id) {
      return activeIds.indexOf(id) >= 0;
    });
    ids.forEach(function (resourceId) {
      data.bindings[type][String(resourceId)] = normalizedTags.slice();
    });
    (data.catalogs[type] || []).forEach(function (item) {
      item.usage = Object.keys(data.bindings[type]).filter(function (resourceId) {
        return (data.bindings[type][resourceId] || []).indexOf(item.id) >= 0;
      }).length;
    });
    write(data, { scope: 'binding', type: type, resourceIds: ids.map(String) });
  }

  function tagsFor(type, resourceId) {
    if (type === 'MEMBER') {
      return window.MemberTagProjection ? window.MemberTagProjection.tagsFor(resourceId) : [];
    }
    var selected = getBinding(type, resourceId);
    return listTags(type, true).filter(function (item) {
      return item.enabled !== false && selected.indexOf(item.id) >= 0;
    });
  }

  function matches(type, resourceId, selectedIds, mode) {
    if (type === 'MEMBER') {
      return window.MemberTagProjection
        ? window.MemberTagProjection.matches(resourceId, selectedIds, mode)
        : !(selectedIds || []).length;
    }
    var selected = selectedIds || [];
    if (!selected.length) return true;
    var bound = getBinding(type, resourceId);
    if (mode === 'ALL') {
      return selected.every(function (id) { return bound.indexOf(id) >= 0; });
    }
    return selected.some(function (id) { return bound.indexOf(id) >= 0; });
  }

  function ensureDemoBinding(type, resourceId, rowIndex) {
    var id = String(resourceId || '');
    if (!id) return [];
    var data = read();
    var bindings = data.bindings[type] || {};
    if (Object.prototype.hasOwnProperty.call(bindings, id)) return (bindings[id] || []).slice();
    var index = Number(rowIndex || 0);
    var demo;
    if (type === 'AFTER_SALE') {
      demo = index % 4 === 0
        ? ['after-priority', 'after-follow']
        : index % 4 === 1
          ? ['after-follow']
          : index % 4 === 2
            ? ['after-priority']
            : ['after-material'];
    } else if (type === 'STORE') {
      demo = index % 3 === 0
        ? ['store-focus']
        : index % 3 === 1
          ? ['store-delivery']
          : ['store-focus', 'store-new'];
    } else {
      return [];
    }
    saveBinding(type, id, demo);
    return demo;
  }

  window.BusinessTagPrototypeStore = {
    STORAGE_KEY: STORAGE_KEY,
    read: read,
    isModuleEnabled: isModuleEnabled,
    setModuleEnabled: setModuleEnabled,
    listTags: listTags,
    addTag: addTag,
    toggleTag: toggleTag,
    getBinding: getBinding,
    saveBinding: saveBinding,
    tagsFor: tagsFor,
    matches: matches,
    ensureDemoBinding: ensureDemoBinding
  };
})();
