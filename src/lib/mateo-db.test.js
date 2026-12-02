import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { conversacionesConModo, mapMensaje } from './mateo-db.js';

describe('conversacionesConModo', () => {
  it('deja el tipo de la marca más reciente y vacío si no hay marca', () => {
    const conversaciones = conversacionesConModo(
      [{ idConversacion: 'conv-1' }, { idConversacion: 'conv-2' }],
      [
        { id_conversacion: 'conv-1', contenido: 'Antes.\n[[RUTA:VENTAS]]' },
        { id_conversacion: 'conv-1', contenido: 'Ahora.\n[[RUTA:PEDIDOS]]' },
      ],
    );
    assert.equal(conversaciones[0].modo, 'PEDIDOS');
    assert.equal(conversaciones[1].modo, '');
  });

  it('si no hay marca, toma el título Ventas o Pedidos', () => {
    const conversaciones = conversacionesConModo(
      [
        { idConversacion: 'ventas', titulo: 'Ventas' },
        { idConversacion: 'pedidos', titulo: 'Pedidos' },
        { idConversacion: 'pregunta', titulo: 'hola' },
      ],
      [],
    );
    assert.equal(conversaciones[0].modo, 'VENTAS');
    assert.equal(conversaciones[1].modo, 'PEDIDOS');
    assert.equal(conversaciones[2].modo, '');
  });
});

describe('mapMensaje', () => {
  it('guarda la descarga y no muestra la marca', () => {
    const mensaje = mapMensaje({
      id_historial: 4,
      rol: 'assistant',
      contenido: 'Archivo listo.\n[[DESCARGAR_OV inicio=2026-10-22 fin=2026-10-29 columnas=numero]]',
      estado: 'ok',
      created_at: '2026-10-29T12:00:00Z',
    });
    assert.equal(mensaje.texto, 'Archivo listo.');
    assert.deepEqual(mensaje.descarga, {
      todo: false,
      inicio: '2026-10-22',
      fin: '2026-10-29',
      fecha: 'pedido',
      columnas: ['numero'],
      desconocidas: [],
    });
  });
});
