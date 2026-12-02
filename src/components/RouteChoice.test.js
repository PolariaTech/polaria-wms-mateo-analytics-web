import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { RUTA_OPCIONES } from '../lib/route-choice.js';

describe('opciones de ruta', () => {
  it('pinta Ventas y Pedidos con la clase de su color', () => {
    const botones = readFileSync(new URL('./RouteChoice.js', import.meta.url), 'utf8');
    assert.deepEqual(RUTA_OPCIONES.map((opcion) => opcion.id), ['VENTAS', 'PEDIDOS']);
    assert.equal(botones.includes('route-choice__btn--${opcion.id.toLowerCase()}'), true);
  });
});
