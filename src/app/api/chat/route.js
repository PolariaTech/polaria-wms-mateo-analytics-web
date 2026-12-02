import { NextResponse } from 'next/server';
import { resolveWebhookUrl } from '../../../lib/chat-session';

export const dynamic = 'force-dynamic';

const AVISO_SIN_CONEXION = 'No hay conexión con la API. Comprueba que esté encendida y vuelve a intentar.';
const ESPERA_CONEXION_MS = 3000;

function respuestaError(mensaje, status) {
  return new NextResponse(mensaje, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

function avisoSinConexion() {
  return NextResponse.json(
    { output: AVISO_SIN_CONEXION, tokensUsados: null },
    { status: 502 },
  );
}

function urlDeSalud(destino) {
  try {
    const url = new URL(destino);
    if (url.pathname.startsWith('/webhook/')) return null;
    url.pathname = '/salud';
    url.search = '';
    url.hash = '';
    return url;
  } catch {
    return null;
  }
}

async function apiDisponible(destino) {
  const salud = urlDeSalud(destino);
  if (!salud) return true;

  try {
    const respuesta = await fetch(salud, { signal: AbortSignal.timeout(ESPERA_CONEXION_MS) });
    if (!respuesta.ok) return false;
    const cuerpo = await respuesta.json();
    return cuerpo?.estado === 'ok';
  } catch {
    return false;
  }
}

export async function POST(request) {
  let cuerpo;
  try {
    cuerpo = await request.text();
  } catch (error) {
    return respuestaError(error?.message || 'No se pudo leer el mensaje.', 400);
  }

  const destino = resolveWebhookUrl(
    request.headers.get('host'),
    process.env.MATEO_ANALYTICS_API_URL,
  );

  if (!(await apiDisponible(destino))) return avisoSinConexion();

  try {
    const respuesta = await fetch(destino, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: cuerpo,
    });
    const texto = await respuesta.text();
    return new NextResponse(texto, {
      status: respuesta.status,
      headers: {
        'Content-Type': respuesta.headers.get('content-type') || 'application/json',
      },
    });
  } catch {
    return avisoSinConexion();
  }
}
