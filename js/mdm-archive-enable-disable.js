/**
 * 门店档案 / 仓库档案 · 启停预检弹窗（原型）
 * 门店：暂停营业 / 重新营业（软暂停：已付履约继续，禁新下单）
 * 仓库：停用 / 启用（未处理内容硬阻断）
 * 共享状态：
 * - lferp_store_disabled_v1：供 C 端选店拦截（disabled=暂停营业）
 * - lferp_warehouse_disabled_v1：业务伙伴仓库档案权威启停，仓储侧履约副本同步读取
 */
(function (global) {
  'use strict';

  var STORE_DISABLED_KEY = 'lferp_store_disabled_v1';
  var WAREHOUSE_DISABLED_KEY = 'lferp_warehouse_disabled_v1';
  var REASON_OPTIONS = ['违规整改', '经营调整', '装修迁址', '暂停经营', '其他'];

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var data = JSON.parse(raw);
      return data && typeof data === 'object' ? data : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      /* ignore */
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readStoreDisabledMap() {
    return readJson(STORE_DISABLED_KEY, {});
  }

  function setStoreDisabled(entry) {
    var map = readStoreDisabledMap();
    var id = String((entry && entry.id) || '').trim();
    var name = String((entry && entry.name) || '').trim();
    if (!id && !name) return map;
    var key = id || name;
    if (entry && entry.disabled) {
      map[key] = {
        id: id,
        name: name,
        disabled: true,
        at: new Date().toISOString()
      };
      if (name && name !== key) {
        map[name] = map[key];
      }
    } else {
      delete map[key];
      if (name) delete map[name];
    }
    writeJson(STORE_DISABLED_KEY, map);
    return map;
  }

  function isStoreDisabledByMeta(meta) {
    var map = readStoreDisabledMap();
    if (!meta) return false;
    var id = String(meta.id || meta.storeId || '').trim();
    var name = String(meta.name || '').trim();
    if (id && map[id] && map[id].disabled) return true;
    if (name && map[name] && map[name].disabled) return true;
    return false;
  }

  function readWarehouseDisabledMap() {
    return readJson(WAREHOUSE_DISABLED_KEY, {});
  }

  function setWarehouseDisabled(entry) {
    var map = readWarehouseDisabledMap();
    var id = String((entry && entry.id) || '').trim();
    var name = String((entry && entry.name) || '').trim();
    if (!id && !name) return map;
    var key = id || name;
    if (entry && entry.disabled) {
      map[key] = {
        id: id,
        name: name,
        disabled: true,
        at: new Date().toISOString()
      };
      if (name && name !== key) map[name] = map[key];
    } else {
      delete map[key];
      if (name) delete map[name];
    }
    writeJson(WAREHOUSE_DISABLED_KEY, map);
    try {
      global.dispatchEvent(
        new CustomEvent('lferp-warehouse-disabled-changed', { detail: { map: map, entry: entry || null } })
      );
    } catch (e) {
      /* ignore */
    }
    return map;
  }

  function isWarehouseDisabledByMeta(meta) {
    var map = readWarehouseDisabledMap();
    if (!meta) return false;
    var id = String(meta.id || meta.code || meta.warehouseId || '').trim();
    var name = String(meta.name || '').trim();
    if (id && map[id] && map[id].disabled) return true;
    if (name && map[name] && map[name].disabled) return true;
    return false;
  }

  /**
   * 按 localStorage 启停态回写表格状态列（业务伙伴仓库档案 / 仓储·仓库共用）
   * opts: { codeCol, nameCol, statusCol, enabledLabel, disabledLabel, pageManager }
   */
  function applyWarehouseDisabledToTable(tbody, opts) {
    opts = opts || {};
    if (!tbody) return 0;
    var codeCol = opts.codeCol != null ? opts.codeCol : 0;
    var nameCol = opts.nameCol != null ? opts.nameCol : 2;
    var statusCol = opts.statusCol != null ? opts.statusCol : 11;
    var enabledLabel = opts.enabledLabel || '启用';
    var disabledLabel = opts.disabledLabel || '停用';
    var pm = opts.pageManager || null;
    var changed = 0;
    tbody.querySelectorAll('tr').forEach(function (tr) {
      var cells = tr.querySelectorAll('td');
      if (!cells[codeCol] || !cells[statusCol]) return;
      var id = String(cells[codeCol].textContent || '').trim();
      var name = cells[nameCol] ? String(cells[nameCol].textContent || '').trim() : '';
      /* 仅同步业务伙伴档案仓：显式标记，或仓库编号以 WH 开头，避免误改仓储自建示例行 */
      var archiveLinked = tr.getAttribute('data-archive-wh') === '1' || /^WH/i.test(id);
      if (!archiveLinked) return;
      var shouldOff = isWarehouseDisabledByMeta({ id: id, warehouseId: id, code: id, name: name });
      var stSpan = cells[statusCol].querySelector('.status');
      var cur = stSpan
        ? String(stSpan.textContent || '').trim()
        : String(cells[statusCol].textContent || '').trim();
      var nowOff = cur === '停用' || cur === '禁用' || cur === '关闭';
      if (shouldOff === nowOff) return;
      var next = shouldOff ? disabledLabel : enabledLabel;
      if (pm && typeof pm.updateTableRow === 'function') {
        var patch = {};
        patch[statusCol] = { value: next, isStatus: true };
        pm.updateTableRow(tr, patch);
        if (typeof pm.refreshDisableToggleLabel === 'function') {
          pm.refreshDisableToggleLabel(tr);
        }
      } else if (stSpan) {
        stSpan.textContent = next;
        stSpan.className = 'status ' + (shouldOff ? 'inactive' : 'active');
      } else {
        cells[statusCol].innerHTML =
          '<span class="status ' + (shouldOff ? 'inactive' : 'active') + '">' + escapeHtml(next) + '</span>';
      }
      changed += 1;
    });
    return changed;
  }

  function parseCountMap(raw) {
    var out = {};
    String(raw || '')
      .split(',')
      .forEach(function (part) {
        var pair = String(part || '').trim();
        if (!pair) return;
        var idx = pair.indexOf(':');
        if (idx < 0) return;
        var k = pair.slice(0, idx).trim();
        var n = Number(pair.slice(idx + 1).trim());
        if (!k || isNaN(n)) return;
        out[k] = n;
      });
    return out;
  }

  function buildStorePrecheck(tr) {
    var blocksRaw = tr.getAttribute('data-disable-blocks') || '';
    var warnsRaw = tr.getAttribute('data-disable-warns') || '';
    /* 软暂停：已付履约/代采/售后/提现不硬阻断；默认演示写入影响提示 */
    if (!tr.hasAttribute('data-disable-blocks')) {
      blocksRaw = '';
    }
    if (!tr.hasAttribute('data-disable-warns')) {
      warnsRaw = 'pendingPay:1,fulfill:1,proxy:0,aftersale:0,withdraw:0,bind:36,balance:128.5';
    }
    var blocks = parseCountMap(blocksRaw);
    var warns = parseCountMap(warnsRaw);
    var hardBlocks = [];
    var warnings = [];
    /* 兼容旧演示属性：retail/proxy 等改作影响提示，不再硬阻断 */
    var fulfill = Number(warns.fulfill || blocks.retail || 0);
    var proxy = Number(warns.proxy || blocks.proxy || 0);
    var aftersale = Number(warns.aftersale || blocks.aftersale || 0);
    var withdraw = Number(warns.withdraw || blocks.withdraw || 0);
    if (warns.pendingPay > 0) {
      warnings.push({
        code: 'W-pay',
        message:
          '存在 ' +
          warns.pendingPay +
          ' 笔待支付订单：暂停成功后自提单系统关闭并告知用户；原链路有效的快递到家订单可继续支付'
      });
    }
    if (fulfill > 0) {
      warnings.push({
        code: 'W-fulfill',
        message:
          '仍有 ' +
          fulfill +
          ' 笔已付未完结零售（待接单及之后）：暂停后继续履约，不阻断暂停营业'
      });
    }
    if (proxy > 0) {
      warnings.push({
        code: 'W-proxy',
        message: '仍有 ' + proxy + ' 笔未完结代采：暂停后可继续处理'
      });
    }
    if (aftersale > 0) {
      warnings.push({
        code: 'W-as',
        message: '仍有 ' + aftersale + ' 笔未完结售后：暂停后可继续处理'
      });
    }
    if (withdraw > 0) {
      warnings.push({
        code: 'W-wd',
        message: '仍有 ' + withdraw + ' 笔处理中提现：暂停后可继续'
      });
    }
    if (warns.bind > 0) {
      warnings.push({
        code: 'W-bind',
        message:
          '仍有 ' +
          warns.bind +
          ' 名绑定客户；暂停后引导用户自选其他已绑定营业中门店，无可选门店时切至系统默认门店并告知'
      });
    }
    if (warns.balance > 0) {
      warnings.push({
        code: 'W-bal',
        message: '钱包可用余额 ¥' + warns.balance + '：暂停后可充值、提现与余额支付；用户不可再经本店新下单'
      });
    }
    warnings.push({
      code: 'W-biz',
      message: '暂停后禁止新零售/代采/直播下单及扫码进店；工作台不可开直播、不可进货；履约/核销/充值/提现保留'
    });
    warnings.push({
      code: 'W-wh',
      message: '关联仓库不会因本店暂停营业而关闭'
    });
    return {
      canDisable: hardBlocks.length === 0,
      hardBlocks: hardBlocks,
      warnings: warnings
    };
  }

  function buildWarehousePrecheck(tr) {
    var blocksRaw = tr.getAttribute('data-disable-blocks') || '';
    var warnsRaw = tr.getAttribute('data-disable-warns') || '';
    if (!tr.hasAttribute('data-disable-blocks')) {
      blocksRaw = 'refStores:1,outbound:0,inbound:0,transfer:0,task:0';
    }
    if (!tr.hasAttribute('data-disable-warns')) {
      warnsRaw = 'stock:80';
    }
    var blocks = parseCountMap(blocksRaw);
    var warns = parseCountMap(warnsRaw);
    var hardBlocks = [];
    var warnings = [];
    var refNames = String(tr.getAttribute('data-ref-stores') || '')
      .split(/[,，]/)
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
    /* 引用门店：仅「营业中」计入阻断；均已暂停营业或已改绑则不阻断 */
    var activeRefNames = refNames.filter(function (n) {
      return !isStoreDisabledByMeta({ name: n });
    });
    var activeRefCount = refNames.length ? activeRefNames.length : Number(blocks.refStores || 0);
    if (activeRefCount > 0) {
      hardBlocks.push({
        code: 'W-H0',
        message:
          '仍有 ' +
          activeRefCount +
          ' 家营业中门店引用该仓库' +
          (activeRefNames.length
            ? '（' + activeRefNames.slice(0, 3).join('、') + (activeRefNames.length > 3 ? '…' : '') + '）'
            : '') +
          '，请先暂停相关门店或改绑履约仓后再停用仓库',
        count: activeRefCount,
        jumpHint: '门店档案'
      });
    } else if (refNames.length && refNames.length > activeRefNames.length) {
      warnings.push({
        code: 'W-ref-paused',
        message:
          '引用门店均已暂停营业（' +
          refNames.slice(0, 3).join('、') +
          (refNames.length > 3 ? '…' : '') +
          '），不阻断停仓；停店不会自动停仓'
      });
    }
    if (blocks.outbound > 0) {
      hardBlocks.push({
        code: 'W-H1',
        message: '存在 ' + blocks.outbound + ' 笔未完结出库单，无法停用',
        count: blocks.outbound,
        jumpHint: '出库单'
      });
    }
    if (blocks.inbound > 0) {
      hardBlocks.push({
        code: 'W-H2',
        message: '存在 ' + blocks.inbound + ' 笔未完结入库单，无法停用',
        count: blocks.inbound,
        jumpHint: '入库单'
      });
    }
    if (blocks.transfer > 0) {
      hardBlocks.push({
        code: 'W-H3',
        message: '存在 ' + blocks.transfer + ' 笔未完结调拨单，无法停用',
        count: blocks.transfer,
        jumpHint: '调拨单'
      });
    }
    if (blocks.task > 0) {
      hardBlocks.push({
        code: 'W-H5',
        message: '存在 ' + blocks.task + ' 项进行中作业任务，无法停用',
        count: blocks.task,
        jumpHint: '作业任务'
      });
    }
    var dimensions = { stock: '当前实物库存', occupied: 'WMS 占用', frozen: '冻结库存', outboundReserved: '出库预占', returnReserved: '退货预占', transit: '在途库存', transitDocs: '在途单据', difference: '未处理收货差异', abnormal: '库存异常', rooms: '启用仓间', internal: '未完成库内作业', wave: '未完成波次', obligation: '待处理退货／补送义务' };
    Object.keys(dimensions).forEach(function (key) {
      var n = Number(blocks[key] || warns[key] || 0);
      if (n !== 0) hardBlocks.push({ code: 'W-' + key, message: dimensions[key] + '：' + n + '，请清理后再停用', count: n });
    });
    if (tr.getAttribute('data-check-failed') === '1') hardBlocks.push({ code: 'W-UNKNOWN', message: '库存／作业检查未完成，请稍后重试' });
    return {
      canDisable: hardBlocks.length === 0,
      hardBlocks: hardBlocks,
      warnings: warnings
    };
  }

  function ensureModal() {
    var el = document.getElementById('mdmArchiveEnableDisableModal');
    if (el) return el;
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="mdmArchiveEnableDisableModal" class="modal" style="display:none;z-index:12000">' +
        '<div class="modal-content" style="width:560px;max-width:94vw">' +
        '<div class="modal-header">' +
        '<h2 class="modal-title" id="mdmArchEdTitle">停用</h2>' +
        '<span class="close" id="mdmArchEdCloseX">&times;</span>' +
        '</div>' +
        '<div class="modal-body" style="padding:16px 20px;line-height:1.65;color:#333;max-height:70vh;overflow:auto">' +
        '<p id="mdmArchEdLead" style="margin:0 0 12px;color:#555;font-size:13px"></p>' +
        '<div id="mdmArchEdHard" style="display:none;margin-bottom:12px;padding:10px 12px;border:1px solid #ffccc7;background:#fff2f0;border-radius:6px"></div>' +
        '<div id="mdmArchEdWarn" style="display:none;margin-bottom:12px;padding:10px 12px;border:1px solid #ffe58f;background:#fffbe6;border-radius:6px"></div>' +
        '<div id="mdmArchEdForm" style="display:none">' +
        '<div class="form-group" style="margin-bottom:12px">' +
        '<label style="display:block;margin-bottom:6px;font-size:13px"><span id="mdmArchEdReasonLabel">停用原因</span> <span style="color:#f5222d">*</span></label>' +
        '<select id="mdmArchEdReason" style="width:100%;height:36px;border:1px solid #ddd;border-radius:4px;padding:0 8px"></select>' +
        '</div>' +
        '<div class="form-group" id="mdmArchEdReasonOtherWrap" style="display:none;margin-bottom:12px">' +
        '<label style="display:block;margin-bottom:6px;font-size:13px">说明</label>' +
        '<input id="mdmArchEdReasonOther" type="text" maxlength="100" placeholder="请补充说明" style="width:100%;height:36px;border:1px solid #ddd;border-radius:4px;padding:0 8px;box-sizing:border-box">' +
        '</div>' +
        '<label style="display:flex;gap:8px;align-items:flex-start;margin-bottom:12px;font-size:13px;cursor:pointer">' +
        '<input type="checkbox" id="mdmArchEdAck" style="margin-top:3px">' +
        '<span id="mdmArchEdAckText">我已知晓停用影响，并确认已评估上述风险</span>' +
        '</label>' +
        '<div class="form-group" style="margin-bottom:0">' +
        '<label style="display:block;margin-bottom:6px;font-size:13px">输入名称确认 <span style="color:#f5222d">*</span></label>' +
        '<input id="mdmArchEdNameConfirm" type="text" autocomplete="off" placeholder="" style="width:100%;height:36px;border:1px solid #ddd;border-radius:4px;padding:0 8px;box-sizing:border-box">' +
        '<div style="margin-top:4px;font-size:12px;color:#999">请输入「<span id="mdmArchEdNameHint"></span>」以确认</div>' +
        '</div>' +
        '</div>' +
        '<div id="mdmArchEdEnableBody" style="display:none;font-size:13px;color:#555"></div>' +
        '</div>' +
        '<div class="modal-footer">' +
        '<button type="button" class="btn btn-secondary" id="mdmArchEdCancel">取消</button>' +
        '<button type="button" class="btn btn-primary" id="mdmArchEdOk">确认</button>' +
        '</div></div></div>'
    );
    el = document.getElementById('mdmArchiveEnableDisableModal');
    function hide() {
      el.style.display = 'none';
    }
    document.getElementById('mdmArchEdCancel').addEventListener('click', hide);
    document.getElementById('mdmArchEdCloseX').addEventListener('click', hide);
    el.addEventListener('click', function (e) {
      if (e.target === el) hide();
    });
    var reasonSel = document.getElementById('mdmArchEdReason');
    reasonSel.innerHTML = REASON_OPTIONS.map(function (r) {
      return '<option value="' + escapeHtml(r) + '">' + escapeHtml(r) + '</option>';
    }).join('');
    reasonSel.addEventListener('change', function () {
      document.getElementById('mdmArchEdReasonOtherWrap').style.display =
        reasonSel.value === '其他' ? 'block' : 'none';
    });
    return el;
  }

  function listHtml(title, items, tone) {
    if (!items || !items.length) return '';
    var color = tone === 'hard' ? '#a8071a' : '#ad6800';
    return (
      '<div style="font-weight:600;margin-bottom:6px;color:' +
      color +
      '">' +
      escapeHtml(title) +
      '</div><ul style="margin:0;padding-left:18px;font-size:13px">' +
      items
        .map(function (it) {
          return (
            '<li style="margin-bottom:4px">' +
            escapeHtml(it.message) +
            (it.jumpHint
              ? ' <span style="color:#999">[' + escapeHtml(it.jumpHint) + ']</span>'
              : '') +
            '</li>'
          );
        })
        .join('') +
      '</ul>'
    );
  }

  /**
   * @param {{
   *   mode: 'disable'|'enable',
   *   entityType: 'store'|'warehouse',
   *   entityName: string,
   *   precheck?: {canDisable:boolean,hardBlocks:Array,warnings:Array},
   *   lead?: string,
   *   onConfirm: function(payload):void
   * }} opts
   */
  function openDialog(opts) {
    opts = opts || {};
    var modal = ensureModal();
    var titleEl = document.getElementById('mdmArchEdTitle');
    var leadEl = document.getElementById('mdmArchEdLead');
    var hardEl = document.getElementById('mdmArchEdHard');
    var warnEl = document.getElementById('mdmArchEdWarn');
    var formEl = document.getElementById('mdmArchEdForm');
    var enableBody = document.getElementById('mdmArchEdEnableBody');
    var okBtn = document.getElementById('mdmArchEdOk');
    var nameInput = document.getElementById('mdmArchEdNameConfirm');
    var nameHint = document.getElementById('mdmArchEdNameHint');
    var ack = document.getElementById('mdmArchEdAck');
    var reasonSel = document.getElementById('mdmArchEdReason');
    var reasonOther = document.getElementById('mdmArchEdReasonOther');
    var entityName = String(opts.entityName || '').trim();
    var isDisable = opts.mode !== 'enable';
    var isStore = opts.entityType === 'store';
    var pauseVerb = isStore ? '暂停营业' : '停用';
    var resumeVerb = isStore ? '重新营业' : '启用';
    document.getElementById('mdmArchEdCancel').style.display = '';
    var precheck = opts.precheck || { canDisable: true, hardBlocks: [], warnings: [] };
    var reasonLabel = document.getElementById('mdmArchEdReasonLabel');
    var ackText = document.getElementById('mdmArchEdAckText');
    if (reasonLabel) reasonLabel.textContent = isStore ? '暂停原因' : '停用原因';
    if (ackText) {
      ackText.textContent = isStore
        ? '我已知晓暂停营业影响，并确认已评估上述风险'
        : '我已知晓停用影响，并确认已评估上述风险';
    }

    titleEl.textContent = isDisable
      ? opts.entityType === 'warehouse'
        ? '停用仓库'
        : '暂停营业'
      : opts.entityType === 'warehouse'
        ? '启用仓库'
        : '重新营业';

    if (!isDisable) {
      leadEl.textContent =
        opts.lead ||
        (isStore
          ? '确认「' + entityName + '」重新营业？恢复后用户可再次通过本店下单；不会自动把已切走的用户切回。'
          : '确认启用「' + entityName + '」？启用后恢复经营/作业能力。');
      hardEl.style.display = 'none';
      warnEl.style.display = 'none';
      formEl.style.display = 'none';
      enableBody.style.display = 'block';
      enableBody.textContent = '';
      okBtn.disabled = false;
      okBtn.textContent = '确认' + resumeVerb;
      okBtn.onclick = function () {
        modal.style.display = 'none';
        if (typeof opts.onConfirm === 'function') opts.onConfirm({ mode: 'enable' });
      };
      modal.style.display = 'block';
      return;
    }

    leadEl.textContent =
      opts.lead ||
      (opts.entityType === 'warehouse'
        ? '停用后该仓不再承接新的分配/出入库；仓储侧履约仓库同步为停用；仅当无营业中门店引用（引用门店均已暂停或已改绑）且无未处理内容时可停仓。'
        : '暂停营业后用户不可再经本店新下单；已付订单继续履约；可充值/提现/余额支付；待支付自提单系统关闭并告知用户；关联仓库不联动停用。');

    hardEl.innerHTML = listHtml('无法' + pauseVerb + '，请先处理：', precheck.hardBlocks, 'hard');
    hardEl.style.display = precheck.hardBlocks.length ? 'block' : 'none';
    warnEl.innerHTML = listHtml('请确认以下影响：', precheck.warnings, 'warn');
    warnEl.style.display = precheck.warnings.length ? 'block' : 'none';
    enableBody.style.display = 'none';

    var blocked = !precheck.canDisable;
    if (blocked) { warnEl.style.display = 'none'; document.getElementById('mdmArchEdCancel').style.display = 'none'; }
    formEl.style.display = blocked ? 'none' : 'block';
    okBtn.textContent = blocked ? '关闭' : '确认' + pauseVerb;
    okBtn.disabled = false;
    if (blocked) {
      okBtn.onclick = function () {
        modal.style.display = 'none';
      };
      modal.style.display = 'block';
      return;
    }

    reasonSel.value = REASON_OPTIONS[0];
    document.getElementById('mdmArchEdReasonOtherWrap').style.display = 'none';
    reasonOther.value = '';
    ack.checked = false;
    nameHint.textContent = entityName;
    nameInput.value = '';
    nameInput.placeholder = '请输入 ' + entityName;
    okBtn.onclick = function () {
      if (!ack.checked) {
        if (typeof showToast === 'function') showToast('请勾选已知晓' + pauseVerb + '影响', 'error');
        return;
      }
      if (String(nameInput.value || '').trim() !== entityName) {
        if (typeof showToast === 'function') showToast('请正确输入名称以确认', 'error');
        return;
      }
      var reason = reasonSel.value;
      if (reason === '其他') {
        var other = String(reasonOther.value || '').trim();
        if (!other) {
          if (typeof showToast === 'function') showToast('请补充' + pauseVerb + '说明', 'error');
          return;
        }
        reason = '其他：' + other;
      }
      if (typeof opts.recheck === 'function') {
        var latest = opts.recheck();
        if (!latest.canDisable) {
          hardEl.innerHTML = listHtml('检查结果已变化，请先处理：', latest.hardBlocks, 'hard');
          hardEl.style.display = 'block';
          return;
        }
      }
      modal.style.display = 'none';
      if (typeof opts.onConfirm === 'function') {
        opts.onConfirm({ mode: 'disable', reason: reason });
      }
    };
    modal.style.display = 'block';
  }

  /** 面向 C 端用户的可读文案（不展示暂停原因） */
  function userFacingDisabledCopy(storeName) {
    var name = String(storeName || '该门店').trim() || '该门店';
    return {
      title: '门店已暂停营业',
      scan:
        '「' +
        name +
        '」已暂停营业，暂时无法进入。请选择其他门店继续购物。',
      switch:
        '「' +
        name +
        '」已暂停营业，无法切换到这家店。请选择其他门店。',
      current:
        '您当前所在的「' +
        name +
        '」已暂停营业。请选择其他已绑定门店继续购物。',
      choose:
        '「' +
        name +
        '」已暂停营业。请选择其他已绑定门店下单。',
      fallbackDefault:
        '「' +
        name +
        '」已暂停营业，暂无其他可选门店，已为您切换至默认门店。',
      retryLater: '暂时无法完成切店，请稍后重试。',
      staffBanner:
        '本门店已暂停营业：不可开直播、不可进货；履约/核销/充值/提现仍可操作；用户端不可经本店新下单。',
      bdBanner: '当前切入的门店已暂停营业。用户无法进入该店；请切换到其他营业中的门店开展业务。'
    };
  }

  function showUserNotice(opts) {
    opts = opts || {};
    var existing = document.getElementById('lferpStoreDisabledNotice');
    if (existing) existing.remove();
    var copy = userFacingDisabledCopy(opts.storeName);
    var title = opts.title || copy.title;
    var message = opts.message || copy.scan;
    var primaryText = opts.primaryText || '我知道了';
    var secondaryText = opts.secondaryText || '';
    var storeOptions = Array.isArray(opts.storeOptions) ? opts.storeOptions : [];
    var requireStorePick = !!opts.requireStorePick && storeOptions.length > 0;
    var listHtml =
      storeOptions.length > 0
        ? '<div id="lferpStoreDisabledNoticeList" style="margin:0 0 4px;max-height:220px;overflow:auto;border:1px solid #f0f0f0;border-radius:10px">' +
          storeOptions
            .map(function (s, idx) {
              var sid = escapeHtml(s && s.id);
              var sname = escapeHtml((s && (s.homeName || s.name)) || '门店');
              var saddr = escapeHtml((s && s.addr) || '');
              var tag =
                s && s.isSystemDefault
                  ? '<span style="display:inline-block;margin-left:6px;padding:1px 6px;border-radius:3px;background:#fff7e6;color:#d46b08;font-size:11px;font-weight:600;vertical-align:middle;line-height:16px">默认</span>'
                  : '';
              return (
                '<button type="button" class="lferp-store-pick" data-store-id="' +
                sid +
                '" style="display:block;width:100%;text-align:left;padding:12px 12px;border:none;border-bottom:' +
                (idx === storeOptions.length - 1 ? 'none' : '1px solid #f5f5f5') +
                ';background:#fff;cursor:pointer">' +
                '<div style="font-size:14px;font-weight:600;color:#1f1f1f;line-height:1.4">' +
                sname +
                tag +
                '</div>' +
                (saddr
                  ? '<div style="margin-top:4px;font-size:12px;color:#8c8c8c;line-height:1.4">' + saddr + '</div>'
                  : '') +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '';
    /* 强制选店：不展示「稍后再说 / 我知道了」，只能点门店列表 */
    var footerHtml = requireStorePick
      ? ''
      : '<div style="display:flex;gap:10px;margin-top:14px">' +
        (secondaryText
          ? '<button type="button" id="lferpStoreDisabledNoticeSec" style="flex:1;height:40px;border:1px solid #d9d9d9;border-radius:8px;background:#fff;color:#595959;font-size:15px">' +
            escapeHtml(secondaryText) +
            '</button>'
          : '') +
        '<button type="button" id="lferpStoreDisabledNoticeOk" style="flex:1;height:40px;border:none;border-radius:8px;background:#ff7019;color:#fff;font-size:15px;font-weight:600">' +
        escapeHtml(primaryText) +
        '</button>' +
        '</div>';
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="lferpStoreDisabledNotice" style="position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box">' +
        '<div role="dialog" aria-modal="true" style="width:100%;max-width:320px;background:#fff;border-radius:14px;padding:20px 18px 16px;box-shadow:0 12px 40px rgba(0,0,0,.18)">' +
        '<div style="font-size:17px;font-weight:600;color:#1f1f1f;text-align:center;margin-bottom:10px">' +
        escapeHtml(title) +
        '</div>' +
        '<div style="font-size:14px;line-height:1.65;color:#595959;text-align:center;margin-bottom:' +
        (storeOptions.length ? '12' : '18') +
        'px">' +
        escapeHtml(message) +
        '</div>' +
        listHtml +
        footerHtml +
        '</div></div>'
    );
    var root = document.getElementById('lferpStoreDisabledNotice');
    function close() {
      if (root) root.remove();
    }
    var ok = document.getElementById('lferpStoreDisabledNoticeOk');
    var sec = document.getElementById('lferpStoreDisabledNoticeSec');
    if (ok) {
      ok.addEventListener('click', function () {
        close();
        if (typeof opts.onPrimary === 'function') opts.onPrimary();
      });
    }
    if (sec) {
      sec.addEventListener('click', function () {
        close();
        if (typeof opts.onSecondary === 'function') opts.onSecondary();
      });
    }
    root.querySelectorAll('.lferp-store-pick').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-store-id');
        close();
        if (typeof opts.onSelectStore === 'function') opts.onSelectStore(id);
      });
    });
    root.addEventListener('click', function (e) {
      /* 必须选店时点遮罩不可关闭 */
      if (e.target === root && !requireStorePick) close();
    });
  }

  global.MdmArchiveEnableDisable = {
    STORE_DISABLED_KEY: STORE_DISABLED_KEY,
    WAREHOUSE_DISABLED_KEY: WAREHOUSE_DISABLED_KEY,
    readStoreDisabledMap: readStoreDisabledMap,
    setStoreDisabled: setStoreDisabled,
    isStoreDisabledByMeta: isStoreDisabledByMeta,
    readWarehouseDisabledMap: readWarehouseDisabledMap,
    setWarehouseDisabled: setWarehouseDisabled,
    isWarehouseDisabledByMeta: isWarehouseDisabledByMeta,
    applyWarehouseDisabledToTable: applyWarehouseDisabledToTable,
    buildStorePrecheck: buildStorePrecheck,
    buildWarehousePrecheck: buildWarehousePrecheck,
    openDialog: openDialog,
    userFacingDisabledCopy: userFacingDisabledCopy,
    showUserNotice: showUserNotice
  };
})(typeof window !== 'undefined' ? window : this);
