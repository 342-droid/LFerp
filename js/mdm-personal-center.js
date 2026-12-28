/* 个人中心复用工作台上下文、演示员工、组织、消息与 PRD 浮球。 */
(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('view') !== 'personal') return;
  const $ = (id) => document.getElementById(id);
  const home = wmsPath.page('mdm_workbench.html');
  const active = (key) => (['profile', 'org', 'preference'].includes(key) ? key : 'profile');
  let section = active(params.get('tab'));
  // 与 mdm_work_rules.html 的 roles 对齐。登录名、联系方式为本地样例。
  const employees = new Map([
    ['林澄', ['lincheng', '138****0617', 'li***@example.com', ['财务']]],
    ['周岚', ['zhoulan', '139****0173', 'zh***@example.com', ['财务', '售后']]],
    ['顾衡', ['guheng', '137****0925', '', ['售后', '仓库管理员', '系统管理员']]],
    ['江宁', ['jiangning', '139****0320', '', ['财务', '仓库管理员', '系统管理员']]],
    ['王丽', ['wangli', '136****0338', '', ['财务']]],
    ['陈璐', ['chenlu', '138****0609', '', ['财务']]],
    ['苏敏', ['sumin', '158****1367', '', []]],
  ]);
  let person, modal, host;
  const org = () => getCurrentHeaderOrg();
  const role = () => (org().role === 'supplier' ? '—' : employees.get(person)[3].join('、') || '—');
  function who() {
    const name = $('workPerson')?.value;
    return employees.has(name) ? name : '林澄';
  }
  const block = (title, html) =>
    '<section class="pts-rule-card"><div class="pts-rule-card__title">' +
    title +
    '</div><div class="pts-rule-card__body">' +
    html +
    '</div></section>';
  const details = (data) =>
    '<dl class="store-detail-grid">' +
    data
      .map(
        ([k, v]) =>
          '<div class="store-detail-grid__item"><dt>' + k + '</dt><dd>' + (v || '—') + '</dd></div>',
      )
      .join('') +
    '</dl>';
  function profile() {
    const [name, phone, email] = employees.get(person);
    return (
      block(
        '基本信息',
        details([
          ['姓名', person],
          ['登录账号', name],
          ['手机号', phone],
          ['邮箱', email],
        ]) + '<div class="pts-rule-tip">如需更正姓名或联系方式，请联系组织管理员。</div>',
      ) +
      block(
        '当前身份',
        '<div class="pc-context">' +
          details([
            ['当前组织', org().name],
            ['当前生效角色', role()],
          ]) +
          '<button class="aftersale-link" data-section="org">查看任职组织</button></div>',
      ) +
      block(
        '账号安全',
        '<div class="pc-safe"><div><b>登录密码</b><div class="pc-description">同一员工账号在各组织共用登录密码。修改后，管理端和丰银宝均需重新登录。</div></div>' +
          '<button class="erp-btn erp-btn--primary" id="changeLoginPassword">修改登录密码</button></div>' +
          '<div class="pc-safe"><div><b>忘记原密码</b><div class="pc-description">请联系有重置权限的管理员核实身份。</div></div>' +
          '<button class="aftersale-link" id="showResetHelp" aria-expanded="false">查看处理方法</button></div>' +
          '<div class="mdm-biz-tip" role="note" id="resetHelp" hidden>请管理员在<strong>组织用户</strong>中核对姓名和登录账号后重置密码。用新密码登录，再到个人中心修改。请勿向他人提供密码或验证码。</div>',
      )
    );
  }
  function orgs() {
    const current = org(),
      data = [
        ['当前组织', current.name],
        ['当前生效角色', role()],
      ];
    if (current.role === 'supplier') data.push(['当前供应商', current.name]);
    else if (employees.get(person)[3].includes('仓库管理员'))
      data.push(
        ['当前仓库', WMSConfig.warehouses[0].name],
        [
          '可访问仓库',
          WMSConfig.warehouses
            .slice(0, 2)
            .map((w) => w.name)
            .join('、'),
        ],
      );
    const options = getHeaderOrgList();
    return (
      block('当前身份', details(data)) +
      block(
        '我的任职组织',
        '<div class="mdm-biz-tip" role="note">切换组织后将返回<strong>工作台</strong>，角色和菜单随组织更新。可访问的门店或仓库不代表本人在该组织任职。</div>' +
          '<div class="erp-table-scroll"><table class="erp-table"><thead><tr><th>序号</th><th>组织名称</th><th>操作</th></tr></thead><tbody>' +
          options
            .map(
              (item, i) =>
                '<tr><td>' +
                (i + 1) +
                '</td><td>' +
                item.name +
                '</td><td>' +
                (item.id === current.id
                  ? '<span class="erp-tag erp-tag--on">当前组织</span>'
                  : '<button class="aftersale-link" data-pick="' + item.id + '">切换组织</button>') +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table></div>',
      )
    );
  }
  function preference() {
    const choice = (name, title, values, tip) =>
      '<div class="pts-rule-field"><div class="pts-rule-field__label">' +
      title +
      '</div><div class="pts-rule-field__control"><div class="pts-rule-check-row" role="radiogroup" aria-label="' +
      title +
      '">' +
      values
        .map(
          ([value, label]) =>
            '<label class="pts-rule-check-label"><input type="radio" class="erp-input-radio" name="' +
            name +
            '" value="' +
            value +
            '" ' +
            (value === prefs[name] ? 'checked' : '') +
            '> ' +
            label +
            '</label>',
        )
        .join('') +
      '</div><div class="pts-rule-tip">' +
      tip +
      '</div></div></div>';
    return (
      block(
        '界面设置',
        choice(
          'mode',
          '外观',
          [
            ['light', '浅色'],
            ['dark', '深色'],
          ],
          '仅对当前浏览器生效。',
        ) +
          choice(
            'density',
            '显示密度',
            [
              ['normal', '正常'],
              ['compact', '紧凑'],
            ],
            '紧凑模式缩小控件高度和间距，文字保持 14px。',
          ),
      ) +
      block(
        '表格设置',
        '<div class="mdm-biz-tip" role="note">在对应业务列表中设置<strong>显示列、列顺序和筛选项</strong>。已支持个人视图的列表按租户和账号保存。</div>',
      )
    );
  }
  const selected = (key) => localStorage.getItem('lf.personal.' + key);
  const prefs = {
    mode: selected('mode') === 'dark' ? 'dark' : 'light',
    density: selected('density') === 'compact' ? 'compact' : 'normal',
  };
  function paint(mode, density) {
    document.body.classList.toggle('pc-dark', mode === 'dark');
    document.body.classList.toggle('pc-compact', density === 'compact');
  }
  function render() {
    person = who();
    if (org().role === 'supplier')
      document.querySelector('#userMenu .user-name').textContent = '演示员工 · ' + person;
    const nav = [
      ['profile', '资料与安全'],
      ['org', '组织与岗位'],
      ['preference', '界面偏好'],
    ];
    host.innerHTML =
      '<section class="box erp-page__card"><div class="pad lineup spread work-top"><div class="nav" aria-label="个人中心">' +
      nav
        .map(
          ([key, label]) =>
            '<button type="button" data-section="' +
            key +
            '" aria-pressed="' +
            (section === key) +
            '">' +
            label +
            '</button>',
        )
        .join('') +
      '</div></div><div class="pad pc-content">' +
      { profile, org: orgs, preference }[section]() +
      '</div></section>';
    $('pcSaveBar').hidden = section !== 'preference';
    document.querySelector('main.main-content').classList.toggle('mdm-edit-page', section === 'preference');
    paint(prefs.mode, prefs.density);
  }
  function start() {
    const main = document.querySelector('main.main-content');
    document.title = '冷丰MDM - 个人中心';
    main.classList.add('personal-page');
    main.querySelector('.content-tabs').innerHTML =
      '<button type="button" id="workHome">工作台</button><button type="button" class="active" aria-current="page">个人中心</button>';
    $('workHome').onclick = () => location.assign(home);
    $('desk').insertAdjacentHTML('beforeend', '<div class="board" id="personalCenter"></div>');
    host = $('personalCenter');
    main.insertAdjacentHTML(
      'beforeend',
      '<div class="pts-rule-actions mdm-edit-page__footer" id="pcSaveBar" hidden><button type="button" class="btn btn-secondary" id="cancelPreference">取消</button><button type="button" class="btn btn-primary" id="savePreference">保存配置</button></div>',
    );
    $('cancelPreference').onclick = () => {
      change('profile');
    };
    $('savePreference').onclick = () => {
      for (const key of ['mode', 'density']) {
        prefs[key] = host.querySelector('input[name="' + key + '"]:checked').value;
        localStorage.setItem('lf.personal.' + key, prefs[key]);
      }
      paint(prefs.mode, prefs.density);
      showToast('保存成功', 'success');
    };
    host.addEventListener('change', () => {
      if (section === 'preference')
        paint(
          host.querySelector('[name=mode]:checked').value,
          host.querySelector('[name=density]:checked').value,
        );
    });
    function change(key) {
      section = active(key);
      const url = new URL(location.href);
      if (section === 'profile') url.searchParams.delete('tab');
      else url.searchParams.set('tab', section);
      url.searchParams.delete('action');
      history.replaceState(null, '', url);
      render();
    }
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.section) change(b.dataset.section);
      if (b.id === 'changeLoginPassword') modal.openModal('add');
      if (b.id === 'showResetHelp') {
        const p = $('resetHelp');
        p.hidden = !p.hidden;
        b.setAttribute('aria-expanded', String(!p.hidden));
        b.textContent = p.hidden ? '查看处理方法' : '收起处理方法';
      }
      if (
        b.dataset.pick &&
        getHeaderOrgList().some((o) => o.id === b.dataset.pick) &&
        b.dataset.pick !== org().id
      )
        setCurrentHeaderOrg(b.dataset.pick);
    });
    render();
    modal = makePasswordDialog();
    $('workPerson')?.addEventListener('change', () => {
      modal.closeAllModals();
      render();
    });
    window.addEventListener('lf-org-change', () => {
      modal.closeAllModals();
      location.replace(home);
    });
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        modal.closeAllModals();
        render();
      }
    });
    window.addEventListener('storage', (e) => {
      if (e.key === LF_ORG_STORAGE_KEY || e.key === null) {
        modal.closeAllModals();
        location.replace(home);
      }
    });
    if (params.get('action') === 'password') {
      change('profile');
      modal.openModal('add');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  function makePasswordDialog() {
    const fields = [
      ['pcOld', '原密码', '请输入原密码'],
      ['pcNew', '新密码', '请输入新密码'],
      ['pcRepeat', '确认新密码', '请再次输入新密码'],
    ].map(([id, label, placeholder]) => ({
      id,
      label,
      placeholder,
      required: true,
      type: 'text',
      width: '100%',
    }));
    const sample = 'Lf8k3m';
    const manager = new PageManager({
      entityName: '登录密码',
      labelWidth: '8em',
      modalWidth: 'min(35rem,94vw)',
      fields,
      addModal: {
        modalId: 'pcPassword',
        triggerBtnId: 'pcPasswordDirect',
        title: '修改登录密码',
        cancelBtnId: 'pcCancel',
        saveBtnId: 'pcSave',
        validations: fields.map((f) => ({ id: f.id, message: f.placeholder, required: true })),
        onOpen() {
          reset();
          requestAnimationFrame(() => $('pcOld').focus());
        },
        onSave() {
          const old = $('pcOld').value,
            next = $('pcNew').value,
            repeat = $('pcRepeat').value;
          function wrong(id, message) {
            showToast(message);
            $(id).focus();
            return false;
          }
          if (old.length > 64) return wrong('pcOld', '原密码最多 64 位');
          if (old !== sample) return wrong('pcOld', '原密码错误，请使用演示原密码');
          const warning = StoreAppLoginPwd.validateNewPassword(next, old);
          if (warning) return wrong('pcNew', warning);
          if (next !== repeat) return wrong('pcRepeat', '两次输入的新密码不一致');
          reset();
          form.hidden = true;
          $('pcResult').hidden = false;
          $('pcCancel').textContent = '关闭';
          $('pcSave').hidden = true;
          $('pcGoLogin').hidden = false;
          $('pcGoLogin').focus();
          return false;
        },
      },
    });
    manager.initModals();
    manager.initEscapeKey();
    const dialog = $('pcPassword'),
      form = dialog.querySelector('form');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', '修改登录密码');
    form.autocomplete = 'off';
    form.onsubmit = (e) => {
      e.preventDefault();
      $('pcSave').click();
    };
    form.insertAdjacentHTML(
      'afterbegin',
      '<div class="mdm-biz-tip" role="note">修改后，本账号在<strong>管理端和丰银宝</strong>均需重新登录。<br>仅用于原型演示，请勿输入真实密码。<button class="aftersale-link" type="button" id="pcFill">填入示例</button></div>',
    );
    for (const { id } of fields) {
      const input = $(id);
      input.type = 'password';
      input.autocomplete = 'new-password';
      input.setAttribute('aria-required', 'true');
      input.closest('.modal-form-group').querySelector('label').htmlFor = id;
      const clear = input.parentElement.querySelector('.clear-btn');
      clear.remove();
      const eye = document.createElement('button');
      eye.type = 'button';
      eye.className = 'aftersale-link pc-eye';
      eye.textContent = '显示';
      const label = input.labels[0].textContent.replace('*', '').trim();
      eye.setAttribute('aria-label', label + '可见');
      eye.setAttribute('aria-pressed', 'false');
      input.after(eye);
      eye.onclick = () => {
        input.type = input.type === 'password' ? 'text' : 'password';
        eye.textContent = input.type === 'password' ? '显示' : '隐藏';
        eye.setAttribute('aria-pressed', String(input.type === 'text'));
      };
    }
    $('pcNew')
      .closest('.modal-form-group')
      .insertAdjacentHTML(
        'afterend',
        '<div class="pts-rule-tip" id="pcRule">6～16 位，英文字母、数字及符号 !@#$%^&amp;*()_-+= 至少两类。不能与原密码相同。禁止连续 4 个相同字符，或连续 4 位递增、递减的数字、大写字母或小写字母。</div>',
      );
    form.insertAdjacentHTML(
      'afterend',
      '<div id="pcResult" hidden role="status"><b>修改成功，请重新登录</b><p>当前为演示结果，未修改真实账号密码。</p></div>',
    );
    $('pcSave').insertAdjacentHTML(
      'afterend',
      '<button class="btn btn-primary" type="button" id="pcGoLogin" hidden>重新登录</button>',
    );
    $('pcGoLogin').onclick = () => {
      manager.closeAllModals();
      location.assign(wmsPath.page('login.html'));
    };
    $('pcFill').onclick = () => {
      $('pcOld').value = sample;
      $('pcNew').value = 'M7p@a94x!R6kw';
      $('pcRepeat').value = $('pcNew').value;
    };
    function reset() {
      for (const f of fields) {
        $(f.id).value = '';
        $(f.id).type = 'password';
      }
      dialog.querySelectorAll('.pc-eye').forEach((x) => {
        x.textContent = '显示';
        x.setAttribute('aria-pressed', 'false');
      });
      form.hidden = false;
      $('pcResult').hidden = true;
      $('pcGoLogin').hidden = true;
      $('pcSave').hidden = false;
      $('pcCancel').textContent = '取消';
    }
    const close = manager.closeModal.bind(manager);
    manager.closeModal = (name) => {
      close(name);
      reset();
    };
    window.addEventListener('pagehide', reset);
    return manager;
  }
})();
