import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildWmsSsoUrl, resolveWmsLoginUrl, WMS_LOGIN_URL } from './auth-config.js';

const WMS_AWS = 'https://app.polaria.tech/';

describe('resolveWmsLoginUrl', () => {
  it('usa el ingreso de app.polaria.tech cuando no hay variable', () => {
    assert.equal(resolveWmsLoginUrl(undefined), WMS_AWS);
    assert.equal(resolveWmsLoginUrl(''), WMS_AWS);
    assert.equal(resolveWmsLoginUrl('   '), WMS_AWS);
  });

  it('respeta la URL configurada', () => {
    assert.equal(resolveWmsLoginUrl('https://app.polaria.tech/'), WMS_AWS);
    assert.equal(resolveWmsLoginUrl(' http://localhost:3000/ '), 'http://localhost:3000/');
  });
});

describe('buildWmsSsoUrl', () => {
  it('arma el canje SSO sobre la base configurada', () => {
    const base = WMS_LOGIN_URL.replace(/\/$/, '');
    assert.equal(buildWmsSsoUrl('abc 123'), `${base}/auth/sso?code=abc%20123`);
  });
});
