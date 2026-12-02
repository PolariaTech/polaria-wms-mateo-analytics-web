import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { POST, maxDuration } from './route.js';

describe('POST /api/mateo/chat', () => {
  it('reserva 120 segundos y pide sesión', async () => {
    assert.equal(maxDuration, 120);
    const respuesta = await POST({
      headers: { get: () => null },
      json: async () => ({ message: 'hola' }),
    });
    assert.equal(respuesta.status === 401 || respuesta.status === 503, true);
  });
});
