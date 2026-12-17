import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ajustarDescargas, pedidoDelTurno, pedidoDesdeConversacion, pedidoDesdeTexto } from './descarga-ov-pedido.js';

function conservaLaMarcaDeHoy() {
  const marca = {
    todo: false,
    inicio: '2026-12-17',
    fin: '2026-12-17',
    fecha: 'pedido',
    columnas: ['numero', 'estado', 'cliente', 'fecha', 'total', 'cantidad_ot', 'creacion', 'entrega'],
    desconocidas: [],
  };
  const pedido = pedidoDelTurno(marca, 'dame todas las OV en excel', [
    { tipo: 'usuario', texto: 'hoy' },
    { tipo: 'ia', texto: 'Van 4 órdenes de venta.' },
  ], new Date(2026, 11, 17));
  assert.equal(pedido.inicio, '2026-12-17');
  assert.equal(pedido.fin, '2026-12-17');
  assert.equal(pedido.columnas.includes('cantidad_ot'), true);
  assert.equal(pedido.columnas.includes('producto'), false);
}

function conservaElBotonTrasLaFecha() {
  const marca = {
    todo: false,
    inicio: '2026-12-01',
    fin: '2026-12-31',
    fecha: 'pedido',
    columnas: ['numero', 'cliente', 'fecha', 'total'],
    desconocidas: [],
  };
  const pedido = pedidoDelTurno(marca, 'diciembre', [
    { tipo: 'usuario', texto: 'dame todas las OV' },
    { tipo: 'ia', texto: '¿De qué fechas lo vemos? Por ejemplo, este mes, hace dos meses o noviembre.' },
    { tipo: 'usuario', texto: 'diciembre' },
    { tipo: 'ia', texto: '' },
  ], hoy);
  assert.equal(pedido.inicio, '2026-12-01');
  assert.equal(pedido.fin, '2026-12-31');
}

function conservaElRango() {
  const hoy = new Date('2026-12-16T12:00:00Z');
  const marca = {
    todo: false,
    inicio: '2026-12-01',
    fin: '2026-12-31',
    fecha: 'pedido',
    columnas: ['numero', 'cliente', 'fecha', 'total'],
    desconocidas: [],
  };
  const pedido = pedidoDelTurno(marca, 'de diciembre', [
    { tipo: 'usuario', texto: 'hazme un excel de las OV' },
    { tipo: 'ia', texto: '¿Quieres que genere todas las órdenes de venta? Se va a demorar.' },
  ], hoy);
  assert.equal(pedido.inicio, '2026-12-01');
  assert.equal(pedido.fin, '2026-12-31');
  assert.equal(pedidoDelTurno(marca, 'de diciembre', [
    { tipo: 'usuario', texto: 'cuántos pedidos hay' },
    { tipo: 'ia', texto: 'Van 4 órdenes.' },
  ], hoy), null);
}

const hoy = new Date(2026, 10, 6);

describe('pedido de descarga desde el texto', () => {
  it('arma el archivo aunque Mateo no deje la marca', () => {
    const pedido = pedidoDesdeTexto('dame el excel de las OV del 22 al 29 de octubre', hoy);
    assert.equal(pedido.inicio, '2026-10-22');
    assert.equal(pedido.fin, '2026-10-29');
    assert.equal(pedido.fecha, 'pedido');
    assert.equal(pedido.todo, false);
    const seguimiento = pedidoDesdeConversacion('dame el archivo', [
      { tipo: 'usuario', texto: 'dame todas las OV del 22 al 29 de octubre' },
    ], hoy);
    assert.equal(seguimiento.inicio, '2026-10-22');
    assert.equal(pedidoDesdeTexto('cuántas órdenes hubo hoy', hoy), null);
  });

  it('pregunta las fechas cuando no dice todas ni da un periodo', () => {
    assert.equal(pedidoDesdeTexto('extrae un csv de las órdenes', hoy), null);
  });

  it('no arma Excel si piden un pedido OT por número', () => {
    const pregunta = 'Dame el listado de todos los pedido OT número 4502991496';
    assert.equal(pedidoDesdeTexto(pregunta, hoy), null);
    const marca = {
      todo: false,
      inicio: '2000-01-01',
      fin: '2099-12-31',
      fecha: 'creacion',
      columnas: ['numero', 'cliente'],
      desconocidas: [],
    };
    assert.equal(pedidoDelTurno(marca, pregunta, [], hoy), null);
  });

  it('toma todas las órdenes desde el 1 de enero de 2000', () => {
    assert.equal(pedidoDesdeTexto('dame todas las órdenes', hoy), null);
    assert.equal(pedidoDesdeTexto('quiero las OV de noviembre', hoy), null);
    assert.equal(pedidoDesdeTexto('dame el excel de todas las órdenes', hoy), null);
    const pedido = pedidoDesdeTexto('dame el excel de las órdenes desde siempre', hoy);
    assert.equal(pedido.inicio, '2000-01-01');
    assert.equal(pedido.fin, '2099-12-31');
    assert.equal(pedido.todo, false);
    const conFechas = pedidoDesdeTexto('dame el excel de las OV del 22 al 29 de octubre', hoy);
    assert.equal(conFechas.inicio, '2026-10-22');
    assert.equal(conFechas.fin, '2026-10-29');
  });

  it('filtra por la fecha del pedido y deja solo las columnas pedidas', () => {
    const texto = 'extraer un csv donde salga el ID de la OV, cliente, el timestamp de creación, la fecha de entrega solicitada, el valor total del pedido, para todos los pedidos creados en octubre';
    const pedido = pedidoDesdeTexto(texto, hoy);
    assert.equal(pedido.inicio, '2026-10-01');
    assert.equal(pedido.fin, '2026-10-31');
    assert.equal(pedido.fecha, 'pedido');
    assert.deepEqual(pedido.columnas, ['numero', 'cliente', 'fecha', 'total', 'id', 'creacion', 'entrega']);
  });

  it('diciembre con la cantidad de OT es el Excel de la orden, no el detallado', () => {
    const pedido = pedidoDesdeTexto('de diciembre e incluye la cantidad de ot en el excel', hoy);
    assert.equal(pedido.inicio, '2026-12-01');
    assert.equal(pedido.fin, '2026-12-31');
    assert.deepEqual(pedido.columnas, ['numero', 'estado', 'cliente', 'fecha', 'total', 'cantidad_ot', 'creacion', 'entrega']);
    assert.equal(pedido.columnas.includes('producto'), false);
  });

  it('el Excel de pedidos con cantidad de OT trae cliente, entrega y valor total', () => {
    const texto = 'hazme un excel donde salga el ID de la OV, cliente, la cantidad de OT, el timestamp de creación, la fecha de entrega solicitada, el valor total del pedido, para todos los pedidos creados en noviembre';
    const pedido = pedidoDesdeTexto(texto, hoy);
    assert.equal(pedido.fecha, 'pedido');
    assert.equal(pedido.inicio, '2026-11-01');
    assert.equal(pedido.fin, '2026-11-30');
    assert.deepEqual(pedido.columnas, ['numero', 'cliente', 'fecha', 'total', 'id', 'creacion', 'entrega', 'cantidad_ot']);
  });

  it('un Excel con columnas nombradas igual trae las tres fechas', () => {
    const pedido = pedidoDesdeTexto('excel de noviembre con el cliente y el producto', hoy);
    assert.equal(pedido.columnas.includes('fecha'), true);
    assert.equal(pedido.columnas.includes('creacion'), true);
    assert.equal(pedido.columnas.includes('entrega'), true);
  });

  it('agrega el centro de consumo cuando el Excel por OT trae el detalle', () => {
    const texto = 'dame un excel de noviembre por OT con la cantidad de productos cada OT';
    const pedido = pedidoDesdeTexto(texto, hoy);
    assert.equal(pedido.columnas.includes('centro'), true);
    assert.equal(pedido.columnas.includes('producto'), true);
    assert.equal(pedido.columnas.includes('creacion'), true);
    assert.equal(pedido.columnas.includes('entrega'), true);
    assert.deepEqual(pedido.columnas.slice(0, 5), ['numero', 'cliente', 'fecha', 'total', 'centro']);
  });

  it('sigue en la fecha del pedido aunque digan para entregar', () => {
    const pedido = pedidoDesdeTexto('excel de los pedidos para entregar en noviembre', hoy);
    assert.equal(pedido.inicio, '2026-11-01');
    assert.equal(pedido.fin, '2026-11-30');
    assert.equal(pedido.fecha, 'pedido');
  });

  it('usa el año en curso si no lo escriben y respeta el año que sí escriben', () => {
    const anio = hoy.getFullYear();
    const sinAnio = pedidoDesdeTexto('extrae un excel de diciembre', hoy);
    assert.equal(sinAnio.inicio, `${anio}-12-01`);
    assert.equal(sinAnio.fin, `${anio}-12-31`);
    const conAnio = pedidoDesdeTexto('extrae un excel de octubre de 2024', hoy);
    assert.equal(conAnio.inicio, '2024-10-01');
    assert.equal(conAnio.fin, '2024-10-31');
    const marca = {
      todo: false,
      inicio: '2024-10-01',
      fin: '2024-10-31',
      fecha: 'creacion',
      columnas: ['id', 'cliente', 'creacion', 'entrega', 'total'],
      desconocidas: [],
    };
    const pedido = pedidoDelTurno(marca, 'extrae un csv de los pedidos creados en octubre', [], hoy);
    assert.equal(pedido.inicio, `${anio}-10-01`);
    assert.equal(pedido.fin, `${anio}-10-31`);
    assert.equal(pedido.fecha, 'pedido');
    const conAnioGana = pedidoDelTurno(
      { ...marca, inicio: `${anio}-10-01`, fin: `${anio}-10-31` },
      'extrae un excel de octubre de 2024',
      [],
      hoy,
    );
    assert.equal(conAnioGana.inicio, '2024-10-01');
    assert.equal(conAnioGana.fin, '2024-10-31');
  });

  it('acepta cualquier mes o rango y no conserva el año que Mateo inventa', () => {
    const anio = hoy.getFullYear();
    const mes = pedidoDesdeTexto('excel de las OV de noviembre', hoy);
    assert.equal(mes.inicio, `${anio}-11-01`);
    assert.equal(mes.fin, `${anio}-11-30`);
    const rango = pedidoDesdeTexto('excel del 1 al 15 de marzo', hoy);
    assert.equal(rango.inicio, `${anio}-03-01`);
    assert.equal(rango.fin, `${anio}-03-15`);
    assert.equal(pedidoDesdeTexto('las ordenes del 1 al 15 de marzo de 2025', hoy), null);
    const rangoAnio = pedidoDesdeTexto('excel de las ordenes del 1 al 15 de marzo de 2025', hoy);
    assert.equal(rangoAnio.inicio, '2025-03-01');
    assert.equal(rangoAnio.fin, '2025-03-15');
    const barras = pedidoDesdeTexto('excel del 01/11/2025 al 15/11/2025', hoy);
    assert.equal(barras.inicio, '2025-11-01');
    assert.equal(barras.fin, '2025-11-15');
    const marca = {
      todo: false,
      inicio: '2024-11-01',
      fin: '2024-11-30',
      fecha: 'creacion',
      columnas: ['id', 'cliente', 'creacion', 'entrega', 'total'],
      desconocidas: [],
    };
    const confirmado = pedidoDelTurno(marca, 'si por favor', [
      { tipo: 'usuario', texto: 'excel de las OV de noviembre' },
    ], hoy);
    assert.equal(confirmado.inicio, `${anio}-11-01`);
    assert.equal(confirmado.fin, `${anio}-11-30`);
    assert.deepEqual(confirmado.columnas, ['id', 'cliente', 'creacion', 'entrega', 'total']);
    const cargado = ajustarDescargas([
      { tipo: 'usuario', texto: 'excel de las OV de noviembre' },
      { tipo: 'usuario', texto: 'si por favor' },
      { tipo: 'ia', texto: 'Listo', descarga: marca },
    ], hoy);
    assert.equal(cargado[2].descarga.inicio, `${anio}-11-01`);
    assert.equal(cargado[2].descarga.fin, `${anio}-11-30`);
  });

  it('una marca de hoy no se abre a todo el historial', conservaLaMarcaDeHoy);

  it('conserva el botón si contestan el rango sin volver a decir excel', conservaElRango);

  it('conserva el botón si diciembre sigue a la pregunta de fechas', conservaElBotonTrasLaFecha);
});
