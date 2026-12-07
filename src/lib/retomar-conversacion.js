import { esEleccionRuta, modoDesdeTexto } from './route-choice.js';
import { recordarModo } from './chat-session.js';

export const SUGERENCIAS_CHAT = [
  { id: 'ventas-ultima-semana', texto: '¿Cuánto vendimos en la última semana?', modo: 'VENTAS' },
  { id: 'ventas-ultimo-mes', texto: '¿Cuánto vendimos en el último mes?', modo: 'VENTAS' },
  { id: 'ventas-top-facturas', texto: '¿Cuáles son los 10 clientes con más facturas del mes en curso?', modo: 'VENTAS' },
  { id: 'ventas-top-productos', texto: '¿Cuáles son los 10 productos más vendidos este mes, en cantidad y en valor?', modo: 'VENTAS' },
  { id: 'ventas-top-margen', texto: '¿Cuáles son los 10 productos con mayor margen bruto este mes?', modo: 'VENTAS' },
  { id: 'pedidos-ov-ot', texto: '¿Cuántas órdenes de venta y cuántas órdenes de tarea van hoy?', modo: 'PEDIDOS' },
  { id: 'pedidos-ultima-semana', texto: '¿Cuántos pedidos van en la última semana?', modo: 'PEDIDOS' },
  { id: 'pedidos-ultimo-mes', texto: '¿Cuántos pedidos van en el último mes?', modo: 'PEDIDOS' },
  { id: 'pedidos-top-clientes', texto: '¿Cuáles son los 10 clientes con más pedidos del mes en curso?', modo: 'PEDIDOS' },
  { id: 'pedidos-top-tareas', texto: '¿Cuáles son las 10 órdenes de tarea con más productos este mes?', modo: 'PEDIDOS' },
];

export function flujosDeSugerencia() {
  return [
    { modo: 'VENTAS', titulo: 'Ventas', texto: 'Ventas', clase: 'ventas' },
    { modo: 'PEDIDOS', titulo: 'Pedidos', texto: 'Pedidos', clase: 'pedidos' },
  ].map((flujo) => ({
    ...flujo,
    sugerencias: SUGERENCIAS_CHAT.filter((item) => item.modo === flujo.modo),
  }));
}

export function idConversacionARetomar(conversaciones) {
  const lista = Array.isArray(conversaciones) ? conversaciones : [];
  return lista[0]?.idConversacion || null;
}

export function modoExplicito(mensajes) {
  const lista = Array.isArray(mensajes) ? mensajes : [];
  for (const mensaje of lista) {
    if (mensaje?.modoRuta === 'VENTAS' || mensaje?.modoRuta === 'PEDIDOS') return mensaje.modoRuta;
  }
  for (const mensaje of lista) {
    if (mensaje?.tipo !== 'usuario') continue;
    return modoDesdeTexto(mensaje.texto) || '';
  }
  return '';
}

export function asignarModo(conversaciones, idConversacion, modo) {
  if (modo !== 'VENTAS' && modo !== 'PEDIDOS') return conversaciones;
  return conversaciones.map((conversacion) => (
    conversacion.idConversacion === idConversacion
      ? { ...conversacion, modo }
      : conversacion
  ));
}

export function conservarModoLocal(anteriores, siguientes) {
  const locales = new Map();
  for (const conversacion of anteriores || []) {
    if (conversacion.modo === 'VENTAS' || conversacion.modo === 'PEDIDOS') {
      locales.set(conversacion.idConversacion, conversacion.modo);
    }
  }
  return (siguientes || []).map((conversacion) => ({
    ...conversacion,
    modo: conversacion.modo || locales.get(conversacion.idConversacion) || '',
  }));
}

export function leerEnvio(textoOverride, inputValue) {
  if (textoOverride && typeof textoOverride === 'object') {
    const modo = textoOverride.modo;
    return {
      texto: String(textoOverride.texto || '').trim(),
      modoForzado: modo === 'VENTAS' || modo === 'PEDIDOS' ? modo : '',
    };
  }
  const texto = typeof textoOverride === 'string' ? textoOverride : inputValue;
  return { texto: String(texto || '').trim(), modoForzado: '' };
}

export function prepararEnvio({ texto, mensajes, modoActual, existente, modoForzado = '' }) {
  if (texto === '¿Me das el Excel de las ventas de este mes?' && modoForzado !== 'VENTAS') {
    return { modo: 'PEDIDOS', soloRuta: false, rutaConfirmada: true };
  }
  const sugerencia = SUGERENCIAS_CHAT.find((item) => (
    item.texto === texto && (!modoForzado || item.modo === modoForzado)
  ));
  const elegido = sugerencia?.modo || modoDesdeTexto(texto);
  const hayPreguntaPrevia = (mensajes || []).some(
    (mensaje) => mensaje.tipo === 'usuario' && !esEleccionRuta(mensaje.texto),
  );
  const soloRuta = Boolean(modoDesdeTexto(texto)) && !sugerencia && !existente && !hayPreguntaPrevia;
  if (sugerencia) {
    return { modo: sugerencia.modo, soloRuta: false, rutaConfirmada: true };
  }
  if (elegido && modoActual !== 'VENTAS' && modoActual !== 'PEDIDOS') {
    return { modo: elegido, soloRuta, rutaConfirmada: true };
  }
  const modo = recordarModo(modoActual, mensajes, existente);
  return {
    modo,
    soloRuta,
    rutaConfirmada: modo === 'VENTAS' || modo === 'PEDIDOS',
  };
}
