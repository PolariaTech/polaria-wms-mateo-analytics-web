import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { columnasSabana, filasSabana } from './sabana-pedidos.js';

const LINEA = {
  orden_venta: 'OV-00001553',
  estado: 'confirmada',
  cliente: 'Hotelera Chicome',
  orden_compra: 'OC-1',
  fecha_pedido: '2026-11-06',
  fecha_creacion: '2026-11-06T18:21:00.000Z',
  fecha_entrega: '2026-23-10',
  orden_trabajo: 'OT-003632',
  almacen: 'Almacen de Mercancia en Consignacion',
  producto: 'Limón persa',
  codigo_producto: '115001400',
  cantidad: 10,
  importe: 500,
};

const CLAVES_COMPLETAS = [
  'numero', 'fecha', 'estado', 'orden_compra', 'centro', 'comprador', 'cliente',
  'id', 'creacion', 'entrega', 'cantidad', 'importe', 'total', 'producto', 'unidad', 'precio',
];

describe('sábana para Excel', () => {
  it('traduce el pedido corto a los encabezados de la sábana', () => {
    const filas = filasSabana([LINEA], ['id', 'cliente', 'creacion', 'entrega', 'total']);
    assert.deepEqual(Object.keys(filas[0]), [
      'Orden de venta',
      'Cliente',
      'Fecha de creación',
      'Fecha de entrega',
      'Valor total',
    ]);
    assert.equal(filas[0]['Orden de venta'], 'OV-00001553');
    assert.equal(filas[0]['Fecha de creación'], '06/11/2026 13:21');
    assert.equal(filas[0]['Fecha de entrega'], '2026-23-10');
    assert.equal(filas[0]['Valor total'], 500);
  });

  it('agrupa por orden de venta cuando piden la cantidad de órdenes de trabajo', () => {
    const otra = { ...LINEA, orden_trabajo: 'OT-003633', producto: 'Aguacate', codigo_producto: '115001009', importe: 200 };
    const filas = filasSabana([LINEA, otra], ['id', 'cliente', 'cantidad_ot', 'total']);
    assert.equal(filas.length, 1);
    assert.equal(filas[0]['Cantidad de órdenes de trabajo'], 2);
    assert.equal(filas[0]['Valor total'], 700);
  });

  it('deja la cantidad en unidades cuando piden el producto', () => {
    const filas = filasSabana([LINEA], ['producto', 'cantidad', 'importe']);
    assert.equal(filas[0].Cantidad, 10);
    assert.equal(filas[0].Importe, 500);
  });

  it('arma la hoja completa sin las columnas de trabajo ni el número de pedido', () => {
    const columnas = columnasSabana(CLAVES_COMPLETAS);
    ['Orden de trabajo', 'Tipo de orden de trabajo', 'Estado de la orden de trabajo', 'Fecha de creación de la orden de trabajo', 'Número de pedido'].forEach((etiqueta) => {
      assert.equal(columnas.some((columna) => columna.etiqueta === etiqueta), false);
    });
    assert.equal(columnas.some((columna) => columna.etiqueta === 'Fecha del pedido'), true);
    assert.equal(columnas.some((columna) => columna.etiqueta === 'Fecha de creación'), true);
    assert.equal(columnas.some((columna) => columna.etiqueta === 'Fecha de entrega'), true);
    assert.equal(columnas.some((columna) => columna.etiqueta === 'Código del producto'), true);
  });

  it('deja la orden de trabajo y el número de pedido si los piden', () => {
    const columnas = columnasSabana(['numero', 'referencia', 'numero_pedido']);
    assert.equal(columnas.some((columna) => columna.etiqueta === 'Orden de trabajo'), true);
    assert.equal(columnas.some((columna) => columna.etiqueta === 'Número de pedido'), true);
  });

  it('muestra la fecha del pedido como día, sin correrla de huso', () => {
    const filas = filasSabana([{ ...LINEA, fecha_entrega: '2026-11-07' }], ['fecha', 'entrega']);
    assert.equal(filas[0]['Fecha del pedido'], '06/11/2026');
    assert.equal(filas[0]['Fecha de entrega'], '07/11/2026');
  });

  it('llama centro de consumo al almacén del correo y marca el vacío', () => {
    const filas = filasSabana([
      { ...LINEA, almacen: 'COCINA' },
      { ...LINEA, orden_venta: 'OV-2', almacen: '' },
    ], ['numero', 'centro', 'producto']);
    assert.equal(filas[0]['Centro de consumo'], 'COCINA');
    assert.equal(filas[1]['Centro de consumo'], 'sin asignar');
  });
});
