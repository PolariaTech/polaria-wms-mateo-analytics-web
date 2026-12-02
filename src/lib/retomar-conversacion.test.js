import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sortConversaciones } from './chat-session.js';
import {
  SUGERENCIAS_CHAT,
  asignarModo,
  conservarModoLocal,
  flujosDeSugerencia,
  idConversacionARetomar,
  modoExplicito,
  prepararEnvio,
} from './retomar-conversacion.js';

describe('retomar conversacion', () => {
  it('elige la conversación actualizada más reciente', () => {
    const ordenadas = sortConversaciones([
      { idConversacion: 'vieja', updatedAt: '2026-01-01T00:00:00Z' },
      { idConversacion: 'reciente', updatedAt: '2026-06-01T00:00:00Z' },
    ]);
    assert.equal(idConversacionARetomar(ordenadas), 'reciente');
  });

  it('no elige nada si no hay conversaciones', () => {
    assert.equal(idConversacionARetomar([]), null);
    assert.equal(idConversacionARetomar(null), null);
  });
});

describe('flujos de sugerencia', () => {
  it('separa Ventas y Pedidos, y cada uno se puede elegir sin una frase', () => {
    const flujos = flujosDeSugerencia();
    assert.deepEqual(flujos.map((flujo) => flujo.titulo), ['Ventas', 'Pedidos']);
    assert.equal(flujos[0].sugerencias.length, 5);
    assert.equal(flujos[1].sugerencias.length, 5);
    assert.equal(flujos[0].sugerencias[0].texto, '¿Cómo van las ventas de esta semana?');
    assert.equal(flujos[0].sugerencias[2].texto, '¿Cuáles son los 10 clientes con más facturación este mes?');
    assert.equal(flujos[0].sugerencias[4].texto, '¿Cuáles son los 10 productos con mayor margen bruto este mes?');
    assert.equal(flujos[0].sugerencias.some((item) => /stock/i.test(item.texto)), false);
    assert.equal(flujos[0].sugerencias.some((item) => /excel/i.test(item.texto)), false);
    assert.equal(flujos[1].sugerencias[2].texto, '¿Cuáles son los 10 clientes con más pedidos esta semana?');
    assert.equal(flujos[0].texto, 'Ventas');
    assert.equal(flujos[1].texto, 'Pedidos');
  });
});

describe('mensajes sugeridos', () => {
  it('cada frase lleva su tipo y no cuenta como solo elegir ruta', () => {
    for (const sugerencia of SUGERENCIAS_CHAT) {
      const preparado = prepararEnvio({
        texto: sugerencia.texto,
        mensajes: [],
        modoActual: '',
        existente: false,
        modoForzado: sugerencia.modo,
      });
      assert.equal(preparado.modo, sugerencia.modo);
      assert.equal(preparado.soloRuta, false);
      assert.equal(preparado.rutaConfirmada, true);
    }
  });

  it('el Excel de pedidos no se toma como Ventas', () => {
    const texto = '¿Me das el Excel de las ventas de este mes?';
    assert.equal(prepararEnvio({
      texto,
      mensajes: [],
      modoActual: '',
      existente: false,
      modoForzado: 'PEDIDOS',
    }).modo, 'PEDIDOS');
    assert.equal(prepararEnvio({
      texto,
      mensajes: [],
      modoActual: '',
      existente: false,
    }).modo, 'PEDIDOS');
  });

  it('Ventas sin pregunta previa sigue siendo solo la elección de ruta', () => {
    const preparado = prepararEnvio({
      texto: 'Ventas',
      mensajes: [],
      modoActual: '',
      existente: false,
    });
    assert.equal(preparado.modo, 'VENTAS');
    assert.equal(preparado.soloRuta, true);
  });
});

describe('marca de ventas o pedidos', () => {
  it('usa la marca guardada en el mensaje y no asume Ventas', () => {
    assert.equal(modoExplicito([
      { tipo: 'usuario', texto: '¿Cuántos pedidos van esta semana?' },
      { tipo: 'ia', texto: 'Hoy van 4.', modoRuta: 'PEDIDOS' },
    ]), 'PEDIDOS');
    assert.equal(modoExplicito([
      { tipo: 'usuario', texto: 'hola' },
    ]), '');
  });

  it('conserva el tipo local si el listado todavía no lo trae', () => {
    const siguientes = conservarModoLocal(
      [{ idConversacion: 'conv-1', modo: 'VENTAS' }],
      [{ idConversacion: 'conv-1', modo: '' }],
    );
    assert.equal(siguientes[0].modo, 'VENTAS');
    assert.equal(asignarModo(siguientes, 'conv-1', 'PEDIDOS')[0].modo, 'PEDIDOS');
  });
});
