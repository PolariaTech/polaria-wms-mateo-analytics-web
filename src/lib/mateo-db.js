import { leerEleccionRuta, leerRutaGuardada, modoDesdeTexto } from './route-choice';
import { leerDescargaOv } from './descarga-ov';
import { leerDescargaOt } from './descarga-ot';

export function mapConversacion(row) {
  return {
    idConversacion: row.id_conversacion,
    titulo: row.titulo,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function conversacionesConModo(conversaciones, filas) {
  const modos = new Map();
  for (const fila of filas || []) {
    const modo = leerRutaGuardada(fila.contenido);
    if (modo === 'VENTAS' || modo === 'PEDIDOS') modos.set(fila.id_conversacion, modo);
  }
  return (conversaciones || []).map((conversacion) => ({
    ...conversacion,
    modo: modos.get(conversacion.idConversacion) || modoDesdeTexto(conversacion.titulo) || '',
  }));
}

export function mapMensaje(row) {
  const modoRuta = leerRutaGuardada(row.contenido);
  const descargaOt = leerDescargaOt(row.contenido);
  const descargado = leerDescargaOv(descargaOt.texto);
  const { texto, elegirRuta } = leerEleccionRuta(descargado.texto);
  return {
    idHistorial: row.id_historial,
    tipo: row.rol === 'assistant' ? 'ia' : 'usuario',
    texto,
    elegirRuta,
    descarga: descargaOt.pedido || descargado.pedido,
    modoRuta,
    estado: row.estado,
    createdAt: row.created_at,
  };
}

export async function listConversaciones(supabase, idUsuario) {
  return supabase
    .from('mateo_conversacion')
    .select('id_conversacion, titulo, created_at, updated_at')
    .eq('id_usuario', idUsuario)
    .eq('esta_activa', true)
    .order('updated_at', { ascending: false });
}

export async function listMarcasRuta(supabase, idUsuario) {
  return supabase
    .from('mateo_historial')
    .select('id_conversacion, contenido, secuencia')
    .eq('id_usuario', idUsuario)
    .or('contenido.like.%[[RUTA:VENTAS]]%,contenido.like.%[[RUTA:PEDIDOS]]%')
    .order('secuencia', { ascending: true });
}

export async function createConversacion(supabase, { idUsuario, codigoEmpresa }) {
  return supabase
    .from('mateo_conversacion')
    .insert({
      id_usuario: idUsuario,
      codigo_empresa: codigoEmpresa ?? null,
    })
    .select('id_conversacion, titulo, created_at, updated_at')
    .single();
}

export async function getConversacionForUser(supabase, idConversacion, idUsuario) {
  return supabase
    .from('mateo_conversacion')
    .select('id_conversacion, titulo, created_at, updated_at')
    .eq('id_conversacion', idConversacion)
    .eq('id_usuario', idUsuario)
    .eq('esta_activa', true)
    .maybeSingle();
}

export async function updateTituloConversacion(supabase, idConversacion, idUsuario, titulo) {
  return supabase
    .from('mateo_conversacion')
    .update({ titulo })
    .eq('id_conversacion', idConversacion)
    .eq('id_usuario', idUsuario)
    .eq('esta_activa', true)
    .select('id_conversacion, titulo, created_at, updated_at')
    .maybeSingle();
}

export async function deactivateConversacion(supabase, idConversacion, idUsuario) {
  return supabase
    .from('mateo_conversacion')
    .update({ esta_activa: false })
    .eq('id_conversacion', idConversacion)
    .eq('id_usuario', idUsuario)
    .eq('esta_activa', true)
    .select('id_conversacion')
    .maybeSingle();
}

export async function listMensajes(supabase, idConversacion) {
  return supabase
    .from('mateo_historial')
    .select('id_historial, rol, contenido, estado, created_at, secuencia')
    .eq('id_conversacion', idConversacion)
    .order('secuencia', { ascending: true });
}

export async function createMensaje(
  supabase,
  { idConversacion, idUsuario, rol, contenido, estado = 'ok', tokensUsados = null },
) {
  return supabase
    .from('mateo_historial')
    .insert({
      id_conversacion: idConversacion,
      id_usuario: idUsuario,
      rol,
      contenido,
      estado,
      tokens_usados: tokensUsados,
    })
    .select('id_historial, rol, contenido, estado, created_at, secuencia')
    .single();
}
