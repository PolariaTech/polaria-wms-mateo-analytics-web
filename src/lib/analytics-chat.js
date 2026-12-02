import { createHash } from 'node:crypto';

const AGENTE_WEB = 'polaria-wms-mateo-analytics-web';
const MARCA_RUTA = /\[\[RUTA:[^\]]*\]\]/g;

export function historialParaApi(filas, mensajeActual) {
  const vigentes = (Array.isArray(filas) ? filas : []).filter((fila) => fila?.estado === 'ok');
  const sinActual = quitarMensajeActual(vigentes, mensajeActual);
  return sinActual.slice(-12).map(turnoDe).filter(Boolean);
}

export function payloadDeApi({ cuerpo, usuario, schema, historial }) {
  return {
    message: String(cuerpo?.message || ''),
    idConversacion: String(cuerpo?.idConversacion || ''),
    modo: String(cuerpo?.modo || ''),
    soloRuta: cuerpo?.soloRuta === true,
    conversacionExistente: cuerpo?.conversacionExistente === true,
    schema,
    usuario: {
      username: usuario?.username,
      idUsuario: usuario?.idUsuario,
      codigoEmpresa: usuario?.codigoEmpresa,
      nombre: usuario?.nombre || '',
    },
    historial,
  };
}

export function leerUrlDeAnalytics() {
  const configurada = String(process.env.MATEO_ANALYTICS_URL || '').trim();
  if (configurada) return configurada;
  return String(process.env.MATEO_ANALYTICS_API_URL || '').trim();
}

export function urlDeChat() {
  const base = leerUrlDeAnalytics().replace(/\/$/, '');
  if (!base) return '';
  return base.endsWith('/chat') ? base : `${base}/chat`;
}

export async function reenviarApi(payload, fetchImpl = fetch) {
  const destino = urlDeChat();
  if (!destino) {
    return { status: 503, texto: JSON.stringify({ output: 'Falta la URL de la API.' }), tipo: 'application/json' };
  }
  const cuerpo = JSON.stringify(payload);
  const respuesta = await fetchImpl(destino, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': AGENTE_WEB,
      'x-api-key': process.env.MATEO_ANALYTICS_API_KEY || '',
      'x-amz-content-sha256': createHash('sha256').update(cuerpo).digest('hex'),
    },
    body: cuerpo,
    signal: AbortSignal.timeout(115000),
  });
  return {
    status: respuesta.status,
    texto: await respuesta.text(),
    tipo: respuesta.headers.get('content-type') || 'application/json',
  };
}

function quitarMensajeActual(filas, mensajeActual) {
  const texto = String(mensajeActual || '').trim();
  let quitar = -1;
  filas.forEach((fila, indice) => {
    if (fila?.rol === 'user' && String(fila.contenido || '').trim() === texto) quitar = indice;
  });
  if (quitar < 0) return filas;
  return filas.filter((_, indice) => indice !== quitar);
}

function turnoDe(fila) {
  const role = fila.rol === 'assistant' ? 'assistant' : (fila.rol === 'user' ? 'user' : '');
  const content = String(fila.contenido || '').replace(MARCA_RUTA, '').trim();
  if (!role || !content) return null;
  return { role, content };
}
