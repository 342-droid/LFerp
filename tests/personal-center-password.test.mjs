import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = new URL('../store-app/js/store-app-login-pwd.js', import.meta.url);
const window = {};
runInNewContext(readFileSync(source, 'utf8'), { window }, { filename: source.pathname });
const { validateNewPassword } = window.StoreAppLoginPwd;

function check(value, valid) {
  const result = validateNewPassword(value);
  if (valid) assert.equal(result, '', value);
  else assert.match(result, /\S/, value);
}

test('新密码允许 6～16 位，含超过 12 位的输入', () => {
  for (const [length, valid] of [
    [5, false],
    [6, true],
    [13, true],
    [16, true],
    [17, false],
  ]) {
    check('Q7'.repeat(9).slice(0, length), valid);
  }
});

test('英文字母、数字、指定符号至少两类，大小写同属字母', () => {
  for (const value of ['Q7y2Lm', 'Q!y@Lm', '37!502']) check(value, true);
  for (const value of ['QyLmRt', '375029', '!@#$%^', 'Q7y.Lm', 'Q7y Lm', 'Q7y中Lm']) {
    check(value, false);
  }
  for (const symbol of '!@#$%^&*()_-+=') check('37' + symbol + '502', true);
});

test('同类数字或同大小写字母连续升降满 4 位才拒绝，变向或切换大小写中断', () => {
  for (const value of ['x123Y!', 'abc7!Z', '123321x', 'aBcD7!', 'aBcDeF7!', 'DcBa7!']) {
    check(value, true);
  }
  for (const value of ['x1234Y!', 'x4321Y!', 'abcd7!', 'DCBA7!', 'x123456Y!']) {
    check(value, false);
  }
});

test('连续 4 个相同字符拒绝，区分大小写，不累计间隔出现的字符', () => {
  for (const value of ['aaa7!Z', 'aAaA7!', 'a1a2a3a4']) check(value, true);
  for (const value of ['aaaa7!', 'x1111Y!', '!!!!7Z']) check(value, false);
});

test('改密时新旧密码不能完全相同，单参数调用只校验新密码', () => {
  const old = 'Q7y!2m';
  assert.equal(validateNewPassword(old), '');
  assert.match(validateNewPassword(old, old), /\S/);
  assert.equal(validateNewPassword('q7y!2m', old), '');
});
