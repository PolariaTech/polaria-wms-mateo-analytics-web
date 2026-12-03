import { NextResponse } from 'next/server';
import { historialParaApi, payloadDeApi, reenviarApi } from '../../../../lib/analytics-chat';
import { requireMateoUser } from '../../../../lib/mateo-auth';
import { getConversacionForUser, listMensajes } from '../../../../lib/mateo-db';
import { schemaDeLaSesion } from '../../../../lib/schema-empresa';
import { getSupabaseAdmin, isSupabaseConfigured } from '../../../../lib/supabase-server';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ output: 'Supabase no está configurado.' }, { status: 503 });
  }
  const auth = await requireMateoUser(request);
  if (auth.error) return NextResponse.json({ output: auth.error }, { status: auth.status });

  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ output: 'El cuerpo del mensaje no es válido.' }, { status: 400 });
  }

  const preparado = await preparar(auth.user, cuerpo);
  if (preparado.error) return NextResponse.json({ output: preparado.error }, { status: preparado.status });

  try {
    const respuesta = await reenviarApi(preparado.payload);
    return new NextResponse(respuesta.texto, {
      status: respuesta.status,
      headers: { 'Content-Type': respuesta.tipo },
    });
  } catch {
    return NextResponse.json({ output: 'No pude obtener respuesta. Intenta de nuevo.' }, { status: 502 });
  }
}

async function preparar(usuario, cuerpo) {
  const idConversacion = String(cuerpo?.idConversacion || '').trim();
  const propia = await conversacionPropia(idConversacion, usuario.idUsuario);
  if (propia.error) return propia;
  let schema;
  try {
    schema = await schemaDeLaSesion(usuario.codigoEmpresa);
  } catch {
    return { error: 'No se pudo leer la empresa.', status: 500 };
  }
  const historial = await historialDe(idConversacion, cuerpo?.message);
  if (historial.error) return historial;
  return { payload: payloadDeApi({ cuerpo, usuario, schema, historial: historial.turnos }) };
}

async function conversacionPropia(idConversacion, idUsuario) {
  if (!idConversacion) return {};
  const { data, error } = await getConversacionForUser(getSupabaseAdmin(), idConversacion, idUsuario);
  if (error) return { error: 'No se pudo leer la conversación.', status: 500 };
  if (!data) return { error: 'No existe esa conversación.', status: 404 };
  return {};
}

async function historialDe(idConversacion, mensaje) {
  if (!idConversacion) return { turnos: [] };
  const { data, error } = await listMensajes(getSupabaseAdmin(), idConversacion);
  if (error) return { error: 'No se pudo leer el historial.', status: 500 };
  return { turnos: historialParaApi(data, mensaje) };
}
