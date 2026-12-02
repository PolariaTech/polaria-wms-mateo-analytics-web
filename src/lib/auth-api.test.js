import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveApiBase } from './auth-api.js';

const API_AWS = 'https://api.polaria.tech';

describe('resolveApiBase', () => {
  it('usa la API de AWS cuando no hay variable', () => {
    assert.equal(resolveApiBase(undefined), API_AWS);
    assert.equal(resolveApiBase(''), API_AWS);
    assert.equal(resolveApiBase('   '), API_AWS);
    assert.equal(resolveApiBase('/'), API_AWS);
  });

  it('usa la API de AWS cuando el valor no es una URL http', () => {
    assert.equal(resolveApiBase('no-es-url'), API_AWS);
    assert.equal(resolveApiBase('ftp://api.polaria.tech'), API_AWS);
  });

  it('se queda con el origen de una URL http valida', () => {
    assert.equal(resolveApiBase('https://api.polaria.tech/v1'), API_AWS);
    assert.equal(resolveApiBase('http://localhost:3001/auth'), 'http://localhost:3001');
  });
});
