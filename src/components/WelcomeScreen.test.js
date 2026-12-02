import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';

describe('bienvenida', () => {
  it('deja el saludo y quita la frase de elegir', () => {
    const pantalla = readFileSync(new URL('./WelcomeScreen.js', import.meta.url), 'utf8');
    assert.equal(pantalla.includes('Hola'), true);
    assert.equal(pantalla.includes('Soy Mateo'), false);
    assert.equal(pantalla.includes('Elige Ventas o Pedidos'), false);
  });
});
