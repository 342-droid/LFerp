/* 新增门店选主体：PC 与门店注册 H5 共用停用申请状态判断。 */
(function (global) {
  'use strict';
  var DEMO_KEY = 'lferp_subject_availability_demo_v1';
  var DEMO_SUBJECT = '五角场体验店';
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function snapshot() {
    var legacy = read('lferp_enable_disable_workflow_v1') || {};
    var entities = read('lferp_enable_disable_workflow_v1__entities') || legacy.entities;
    var requests = read('lferp_enable_disable_workflow_v1__requests') || legacy.requests;
    return {
      entities: entities || Object.fromEntries((global.MdmEnableDisableSeed || []).filter(function (e) {
        return e && e.kind === 'party';
      }).map(function (e) { return ['party:' + e.id, e]; })),
      requests: requests || global.MdmEnableDisableRequestSeed || [],
      archiveStatus: read('mdm_archive_status_v1') || {}
    };
  }
  function status(name) {
    var subjectName = String(name || '').trim();
    if (!subjectName) return { state: 'available', tag: '' };
    var data = snapshot();
    var entry = Object.keys(data.entities).map(function (key) { return data.entities[key]; }).find(function (e) {
      return e && e.kind === 'party' && String(e.name || '').trim() === subjectName;
    });
    if (!entry) return { state: 'available', tag: '' };
    var key = 'party:' + entry.id;
    if (entry.disabled || ['已禁用', '已停用', '停用', '禁用'].indexOf(data.archiveStatus[key]) >= 0) {
      return { state: 'disabled', tag: '（已停用）', entry: entry };
    }
    var request = data.requests.find(function (r) {
      return r && r.mode === 'disable' && (r.entityKey === key || (r.kind === 'party' && r.name === subjectName)) &&
        (r.review === 'pending' || (r.review === 'approved' && ['running', 'failed', 'none'].indexOf(r.execution) >= 0));
    });
    if (request) {
      var tag = request.review === 'pending' ? '（停用审核中）' : request.execution === 'failed' ? '（停用执行失败）' : '（停用执行中）';
      return { state: 'inFlight', tag: tag, entry: entry };
    }
    if (subjectName === DEMO_SUBJECT) {
      var demo = demoMode();
      if (demo === 'pending') return { state: 'inFlight', tag: '（停用审核中）', entry: entry };
      if (demo === 'disabled') return { state: 'disabled', tag: '（已停用）', entry: entry };
    }
    return { state: 'available', tag: '', entry: entry };
  }
  function demoMode() {
    var mode = read(DEMO_KEY);
    if (mode == null) return 'pending';
    return mode === 'pending' || mode === 'disabled' ? mode : 'actual';
  }
  function mountDemoPanel(host, onApply) {
    if (!host) return;
    var panel = document.createElement('aside');
    panel.className = 'lf-duplicate-demo mdm-subject-demo';
    panel.setAttribute('aria-label', '主体停用验收开关');
    var title = document.createElement('strong');
    title.textContent = '主体停用验收开关';
    var row = document.createElement('label');
    row.textContent = '验收场景';
    var select = document.createElement('select');
    select.setAttribute('aria-label', '主体停用验收场景');
    [['actual', '按实际状态'], ['pending', '停用申请中'], ['disabled', '已停用']].forEach(function (item) {
      var option = document.createElement('option');
      option.value = item[0];
      option.textContent = item[1];
      select.appendChild(option);
    });
    select.value = demoMode();
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = '应用并刷新';
    var hint = document.createElement('p');
    function renderHint() {
      var mode = demoMode();
      hint.textContent = mode === 'pending'
        ? DEMO_SUBJECT + ' 标注「停用审核中」且不可选；张江快闪店已停用，不在候选列表。'
        : mode === 'disabled'
          ? DEMO_SUBJECT + ' 从候选列表移除；输入同名也不能提交。'
          : '按实际申请和停用状态展示；验收场景只影响原型，不修改主体状态。';
    }
    button.addEventListener('click', function () {
      try { localStorage.setItem(DEMO_KEY, JSON.stringify(select.value)); } catch (e) {}
      renderHint();
      if (typeof onApply === 'function') onApply();
    });
    row.appendChild(select);
    panel.appendChild(title);
    panel.appendChild(row);
    panel.appendChild(hint);
    panel.appendChild(button);
    host.appendChild(panel);
    renderHint();
    return panel;
  }
  function storeSubjects() {
    var data = snapshot();
    return Object.keys(data.entities).map(function (key) { return data.entities[key]; }).filter(function (e) {
      return e && e.kind === 'party' && /^STORE-SUB-/.test(String(e.id || '')) && status(e.name).state !== 'disabled';
    }).map(function (e) { return { name: e.name, availability: status(e.name) }; });
  }
  global.MdmSubjectAvailability = { status: status, storeSubjects: storeSubjects, mountDemoPanel: mountDemoPanel };
})(window);
