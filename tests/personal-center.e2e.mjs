import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test, { after, before } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = 5217;
const origin = 'http://127.0.0.1:' + port;
let server, browser;
before(async () => {
  server = spawn(process.execPath, ['tools/preview-server.mjs'], {
    cwd: root,
    env: { ...process.env, LFERP_PREVIEW_PORT: String(port), LFERP_PREVIEW_HOST: '127.0.0.1' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    const health = await fetch(origin + '/__lferp_preview_health')
      .then((r) => r.json())
      .catch(() => null);
    if (health?.ok) {
      assert.equal(resolve(health.root), resolve(root), '预览端口被其他项目占用');
      browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
      return;
    }
    await delay(100);
  }
  throw Error('原型预览未就绪');
});
after(async () => {
  await browser?.close();
  server?.kill();
});

test('个人中心共用改密弹窗，保存密度时保持字号，跨组织保留工作台进度', async (t) => {
  const page = await browser.newPage();
  t.after(() => page.close());

  const home = origin + '/MDM/mdm_workbench.html';
  const visit = async (suffix) => {
    await page.goto(home + suffix, { waitUntil: 'domcontentloaded' });
    await page.locator('#workPerson').waitFor({ state: 'attached', timeout: 3000 });
  };
  const click = (selector) => page.click(selector, { timeout: 5000 });

  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1366, height: 840 });
  await visit('');
  assert.ok(await page.locator('#workDesk').isVisible(), '工作台入口');
  await click('#userMenuTrigger');
  await page.selectOption('#workPerson', { label: '顾衡' });
  await click('#userMenuTrigger');
  await click('#userMenuDropdown [href$="action=password"]');
  await page.locator('#pcFill').waitFor({ timeout: 2500 });
  await click('#pcFill');
  await click('#pcPassword .pc-eye');
  assert.ok(
    (await page.locator('#pcPassword input').evaluateAll((xs) => xs.map((x) => x.type).join())) ===
      'text,password,password',
    '密码显隐',
  );
  await page.keyboard.press('Escape');
  await page.locator('#pcPassword').waitFor({ state: 'hidden', timeout: 2000 });
  await click('#changeLoginPassword');
  assert.ok(
    await page
      .locator('#pcPassword input')
      .evaluateAll((xs) => xs.length === 3 && xs.every((x) => !x.value && x.type === 'password')),
    '关闭后清空',
  );
  for (const [value, field] of [
    ['abcd7!', 'pcNew'],
    ['DCBA7!', 'pcNew'],
    ['x4321Y!', 'pcNew'],
    ['aaaa7!', 'pcNew'],
    ['!!!!7Z', 'pcNew'],
    ['Q7y.Lm', 'pcNew'],
    ['Lf8k3m', 'pcNew'],
    ['Q7'.repeat(8) + 'X', 'pcNew'],
    ['aBcD7!', 'pcOld'],
    ['aBcD7!', 'pcRepeat'],
  ]) {
    await click('#pcFill');
    await page.fill('#pcNew', value);
    await page.fill('#pcRepeat', field === 'pcRepeat' ? 'Q7y7u2' : value);
    if (field === 'pcOld') await page.fill('#pcOld', 'wrong7');
    await click('#pcSave');
    assert.ok(
      (await page.locator('#pcResult').isHidden()) &&
        (await page.evaluate(() => document.activeElement.id)) === field,
      '校验 ' + value + ' ' + field,
    );
  }
  await click('#pcFill');
  await page.fill('#pcNew', 'aBcD7!');
  await page.fill('#pcRepeat', 'aBcD7!');
  await click('#pcSave');
  assert.ok(await page.locator('#pcResult').isVisible(), '混合大小写应通过');
  await click('#pcCancel');
  await click('.nav [data-section=preference]');
  for (const d of ['normal', 'compact']) {
    await click('[value=' + d + ']');
    const sizes = await page
      .locator('.pts-rule-check-label,.pts-rule-field__label,#pcSaveBar .btn')
      .evaluateAll((xs) => xs.map((x) => getComputedStyle(x).fontSize));
    assert.ok(sizes.length >= 6 && sizes.every((x) => x === '14px'), d + ' 字号');
    assert.equal(
      await page.locator('#savePreference').evaluate((x) => x.offsetHeight),
      d === 'normal' ? 36 : 28,
    );
  }
  await click('[value=dark]');
  await click('#cancelPreference');
  assert.ok(await page.evaluate(() => !document.body.matches('.pc-compact,.pc-dark')), '预览取消');
  await click('.nav [data-section=preference]');
  await click('[value=compact]');
  await click('[value=dark]');
  await click('#savePreference');
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.ok(await page.evaluate(() => document.body.matches('.pc-compact.pc-dark')), '保存刷新');
  await click('.nav [data-section=profile]');
  await click('#changeLoginPassword');
  assert.ok(
    await page
      .locator('#pcPassword input,#pcPassword label,#pcPassword .btn,#pcPassword .pc-eye')
      .evaluateAll((xs) => xs.every((x) => getComputedStyle(x).fontSize === '14px')),
    '弹窗字号',
  );
  await click('#pcCancel');
  await click('.nav [data-section=org]');
  assert.ok((await page.locator('#personalCenter').innerText()).includes('可访问仓库'), '仓库范围');
  await click('#headerOrgTrigger');
  await click('#headerOrgDropdown [aria-selected=true]');
  assert.ok(page.url().includes('tab=org'), '重复选择不跳转');
  await page.evaluate(() => {
    const key = 'lf1117.business.v5';
    const data = JSON.parse(sessionStorage.getItem(key));
    data.serial = 576;
    sessionStorage.setItem(key, JSON.stringify(data));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await click('[data-pick=sup-ss]');
  await page.waitForURL(home, { timeout: 5000 });
  await visit('?view=personal&tab=org');
  assert.ok((await page.locator('#personalCenter').innerText()).includes('当前供应商'), '供应商身份');
  await click('[data-pick=org-platform]');
  await page.waitForURL(home, { timeout: 5000 });
  await page.locator('#workDesk').waitFor({ timeout: 2500 });
  const state = await page.evaluate(() => [
    document.querySelector('#workPerson').value,
    JSON.parse(sessionStorage.getItem('lf1117.business.v5')).serial,
  ]);
  assert.ok(state.join() === '顾衡,576', '切回平台后状态 ' + state);
  assert.ok(errors.length === 0, errors.join());
});

test('丰银宝登录密码切换键盘后保持焦点，支付密码仍使用数字键盘', async (t) => {
  const page = await browser.newPage();
  t.after(() => page.close());

  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto(origin + '/store-app/h5/password-edit.html?kind=login', { waitUntil: 'load' });
  const result = await page.evaluate(() => {
    const field = (idx) => document.querySelector('[data-field-idx="' + idx + '"]').click();
    const key = (k) => document.querySelector('#pwdKeypad [data-key="' + k + '"]').click();
    field(0);
    for (let i = 0; i < 65; i++) key('q');
    field(1);
    for (let i = 0; i < 17; i++) key('h');
    return [...document.querySelectorAll('.sa-pwd-text-input')].map((x) => x.value.length);
  });
  assert.deepEqual(result, [64, 16, 0]);
  await page.reload({ waitUntil: 'load' });
  const msg = await page.evaluate(() => {
    const key = (k) => document.querySelector('#pwdKeypad [data-key="' + k + '"]').click();
    const type = (idx, s) => {
      document.querySelector('[data-field-idx="' + idx + '"]').click();
      for (const ch of s) {
        if (/[A-Z]/.test(ch)) key('shift');
        if (/[0-9]/.test(ch)) key('to-number');
        key(ch);
        if (/[0-9]/.test(ch)) key('to-letter');
      }
    };
    type(0, 'Lf8k3m');
    type(1, 'abcd7z');
    type(2, 'abcd7z');
    document.querySelector('#pwdSubmit').click();
    return document.querySelector('.sa-pwd-toast')?.innerText;
  });
  assert.match(msg, /连续/);
  await page.goto(origin + '/store-app/h5/password-edit.html?kind=pay');
  const pay = await page.evaluate(() => [
    document.title,
    document.querySelectorAll('.sa-pwd-text-input').length,
    document.querySelectorAll('#pwdKeypad [data-key]').length,
  ]);
  assert.match(pay[0], /支付/);
  assert.equal(pay[1], 0);
  assert.ok(pay[2] >= 10);
});
