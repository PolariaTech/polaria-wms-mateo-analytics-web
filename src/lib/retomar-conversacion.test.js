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
    assert.equal(flujos[0].sugerencias[0].texto, '¿Cuánto vendimos en la última semana?');
    assert.equal(flujos[0].sugerencias[1].texto, '¿Cuánto vendimos en el último mes?');
    assert.equal(flujos[0].sugerencias[2].texto, '¿Cuáles son los 10 clientes con más facturas del mes en curso?');
    assert.equal(flujos[0].sugerencias[3].texto, '¿Cuáles son los 10 productos más vendidos este mes, en cantidad y en valor?');
    assert.equal(flujos[0].sugerencias[4].texto, '¿Cuáles son los 10 productos con mayor margen bruto este mes?');
    assert.equal(flujos[0].sugerencias.some((item) => /stock/i.test(item.texto)), false);
    assert.equal(flujos[0].sugerencias.some((item) => /excel/i.test(item.texto)), false);
    assert.equal(flujos[1].sugerencias[0].texto, '¿Cuántas órdenes de venta y cuántas órdenes de tarea van hoy?');
    assert.equal(flujos[1].sugerencias[1].texto, '¿Cuántos pedidos van en la última semana?');
    assert.equal(flujos[1].sugerencias[2].texto, '¿Cuántos pedidos van en el último mes?');
    assert.equal(flujos[0].texto, 'Ventas');
    assert.equal(flujos[1].texto, 'Pedidos');
  });

  it('la primera sugerencia de Ventas es la última semana, de hoy hacia atrás', () => {
    const primera = flujosDeSugerencia()[0].sugerencias[0];
    assert.equal(primera.id, 'ventas-ultima-semana');
    assert.equal(primera.texto, '¿Cuánto vendimos en la última semana?');
    assert.equal(/esta semana/i.test(primera.texto), false);
  });

  it('la tercera sugerencia de Ventas pide las facturas del mes en curso', () => {
    const tercera = flujosDeSugerencia()[0].sugerencias[2];
    assert.equal(tercera.id, 'ventas-top-facturas');
    assert.equal(tercera.texto, '¿Cuáles son los 10 clientes con más facturas del mes en curso?');
    assert.equal(/facturación/i.test(tercera.texto), false);
  });

  it('las tres primeras de Pedidos usan el mismo molde que Ventas', () => {
    const pedidos = flujosDeSugerencia()[1].sugerencias;
    assert.equal(pedidos[0].id, 'pedidos-ov-ot');
    assert.equal(pedidos[0].texto, '¿Cuántas órdenes de venta y cuántas órdenes de tarea van hoy?');
    assert.equal(/esta semana/i.test(pedidos[0].texto), false);
    assert.equal(pedidos[1].texto, '¿Cuántos pedidos van en la última semana?');
    assert.equal(pedidos[2].texto, '¿Cuántos pedidos van en el último mes?');
    assert.equal(pedidos[3].texto, '¿Cuáles son los 10 clientes con más pedidos del mes en curso?');
    assert.equal(pedidos[4].texto, '¿Cuáles son las 10 órdenes de tarea con más productos este mes?');
  });

  it('la segunda sugerencia de Ventas es el último mes del reporte, no el mes pasado', () => {
    const segunda = flujosDeSugerencia()[0].sugerencias[1];
    assert.equal(segunda.id, 'ventas-ultimo-mes');
    assert.equal(segunda.texto, '¿Cuánto vendimos en el último mes?');
    assert.equal(/mes pasado/i.test(segunda.texto), false);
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
