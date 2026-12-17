import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pedidoOtDelTurno, pedidoOtDesdeTexto } from './descarga-ot-pedido.js';

describe('pedido OT desde texto', () => {
  const hoy = new Date('2026-11-09T12:00:00Z');

  it('parsea un solo día con productos y monto', () => {
    const pedido = pedidoOtDesdeTexto(
      'me puedes entregar un excel con la informacion del 31 de octubre de 2026, quiero que me entregue todas las ordenes de tarea y que incluya los siguientes campos : orden de venta , productos vendidos, y monto total',
      hoy,
    );
    assert.deepEqual(pedido, {
      tipo: 'ot',
      inicio: '2026-10-31',
      fin: '2026-10-31',
      columnas: ['numero', 'fecha', 'creacion', 'entrega', 'producto', 'importe'],
      desconocidas: [],
    });
  });

  it('parsea orden de venta y estado actual', () => {
    const pedido = pedidoOtDesdeTexto(
      'excel del 31 de octubre de 2026 con todas las ordenes de trabajo: orden de venta y el estado actual',
      hoy,
    );
    assert.equal(pedido.inicio, '2026-10-31');
    assert.equal(pedido.fin, '2026-10-31');
    assert.deepEqual(pedido.columnas, ['numero', 'fecha', 'creacion', 'entrega', 'estado']);
  });

  it('sin campos nombrados deja el consolidado, sin productos', () => {
    const pedido = pedidoOtDesdeTexto(
      'entregame un excel con todas las ordenes de trabajo del 31 de octubre de 2026',
      hoy,
    );
    assert.equal(pedido.inicio, '2026-10-31');
    assert.deepEqual(pedido.columnas, ['numero', 'referencia', 'fecha', 'estado_ot', 'almacen', 'importe', 'creacion', 'entrega']);
    assert.equal(pedido.columnas.includes('producto'), false);
  });

  it('no arma Excel si piden un pedido OT por número', () => {
    const pregunta = 'Dame el listado de todos los pedido OT número 4502991496';
    assert.equal(pedidoOtDesdeTexto(pregunta, hoy), null);
    const marca = {
      tipo: 'ot',
      inicio: '2000-01-01',
      fin: '2099-12-31',
      columnas: ['numero', 'referencia'],
      desconocidas: [],
    };
    assert.equal(pedidoOtDelTurno(marca, pregunta, hoy), null);
  });

  it('incluye la cantidad de OT en el excel de diciembre y no arma el de tarea', () => {
    const texto = 'de diciembre e incluye la cantidad de ot en el excel';
    assert.equal(pedidoOtDesdeTexto(texto, hoy), null);
    assert.equal(pedidoOtDelTurno(null, texto, hoy), null);
  });

  it('un Excel de pedidos con cantidad de OT no es archivo de órdenes de trabajo', () => {
    const texto = 'hazme un excel donde salga el ID de la OV, cliente, la cantidad de OT, el timestamp de creación, la fecha de entrega solicitada, el valor total del pedido, para todos los pedidos creados en noviembre';
    const marca = {
      tipo: 'ot',
      inicio: '2026-11-01',
      fin: '2026-11-30',
      columnas: ['numero', 'fecha', 'importe', 'cantidad_ot'],
      desconocidas: [],
    };
    assert.equal(pedidoOtDesdeTexto(texto, hoy), null);
    assert.equal(pedidoOtDelTurno(marca, texto, hoy), null);
  });

  it('respeta la marca del agente si el usuario no pide archivo OT', () => {
    const marca = {
      tipo: 'ot',
      inicio: '2026-10-31',
      fin: '2026-10-31',
      columnas: ['numero', 'estado'],
      desconocidas: [],
    };
    assert.equal(pedidoOtDelTurno(marca, 'gracias', hoy), null);
    const deDiciembre = pedidoOtDelTurno({
      tipo: 'ot',
      inicio: '2026-12-01',
      fin: '2026-12-31',
      columnas: ['numero', 'referencia', 'fecha', 'estado_ot', 'almacen', 'importe', 'creacion', 'entrega'],
      desconocidas: [],
    }, 'diciembre', hoy);
    assert.equal(deDiciembre.inicio, '2026-12-01');
    assert.equal(deDiciembre.fin, '2026-12-31');
    assert.equal(deDiciembre.columnas.includes('producto'), false);
    const pedido = pedidoOtDelTurno(marca, 'excel de las órdenes de trabajo del 31 de octubre de 2026', hoy);
    assert.equal(pedido.inicio, '2026-10-31');
  });
});
