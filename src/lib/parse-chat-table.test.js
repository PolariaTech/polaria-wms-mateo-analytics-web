import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseChatBlocks } from './parse-chat-table.js';

const TABLA_ORDENES = [
  'Por la fecha del pedido, hoy van 31 órdenes de venta.',
  '',
  '| Orden de venta | Estado | Orden de trabajo |',
  '| --- | --- | --- |',
  '| OV-00003652 | Por confirmar | BARRA |',
  '| OV-00003675 | Por confirmar | BANQUETES FRIA | BIO | CHIBALI | CUEVAS |',
  '| OV-00003676 | Por confirmar | (por asignar) |',
  '| OV-00003677 | Por confirmar | AZUL | BAJA | CAFETECA |',
].join('\n');

describe('tabla del chat', () => {
  it('deja en la última columna los almacenes separados con pleca', () => {
    const bloques = parseChatBlocks(TABLA_ORDENES);
    const tabla = bloques.find((bloque) => bloque.type === 'table');

    assert.equal(bloques.filter((bloque) => bloque.type === 'table').length, 1);
    assert.deepEqual(tabla.headers, ['Orden de venta', 'Estado', 'Orden de trabajo']);
    assert.equal(tabla.rows.length, 4);
    assert.equal(tabla.rows[1][2], 'BANQUETES FRIA | BIO | CHIBALI | CUEVAS');
    assert.equal(tabla.rows[3][2], 'AZUL | BAJA | CAFETECA');
    assert.equal(bloques.some((bloque) => bloque.type === 'paragraph' && bloque.text.includes('OV-00003675')), false);
  });

  it('corta la tabla si una línea suelta trae más plecas que columnas', () => {
    const texto = [
      '| Orden | Estado |',
      '| --- | --- |',
      '| OV-1 | Por confirmar |',
      'sigo | con | texto | que | no | es | fila',
    ].join('\n');
    const tabla = parseChatBlocks(texto).find((bloque) => bloque.type === 'table');

    assert.equal(tabla.rows.length, 1);
    assert.equal(tabla.rows[0][0], 'OV-1');
  });
});
