import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { authBaseForHost, PROXY_AUTH_LOCAL, rewritesDeDesarrollo } from './auth-proxy.js';

const API_AWS = 'https://api.polaria.tech';

describe('authBaseForHost', () => {
  it('en localhost el navegador usa el proxy del mismo origen', () => {
    assert.equal(authBaseForHost('localhost', API_AWS), PROXY_AUTH_LOCAL);
    assert.equal(authBaseForHost('127.0.0.1', API_AWS), PROXY_AUTH_LOCAL);
    assert.equal(authBaseForHost('[::1]', API_AWS), PROXY_AUTH_LOCAL);
  });

  it('fuera de localhost sigue llamando a la API directa', () => {
    assert.equal(authBaseForHost('', API_AWS), API_AWS);
    assert.equal(authBaseForHost('chatbot-mateo.vercel.app', API_AWS), API_AWS);
  });
});

describe('rewritesDeDesarrollo', () => {
  it('solo existe mientras se desarrolla', () => {
    assert.deepEqual(rewritesDeDesarrollo('production', API_AWS), []);
    assert.deepEqual(rewritesDeDesarrollo('development', API_AWS), [
      {
        source: '/api/polaria/:path*',
        destination: 'https://api.polaria.tech/:path*',
      },
    ]);
  });
});
