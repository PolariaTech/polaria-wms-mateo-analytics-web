import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, describe, it } from 'node:test';
import { historialParaApi, payloadDeApi, reenviarApi } from './analytics-chat.js';

const urlOriginal = process.env.MATEO_ANALYTICS_API_URL;
const urlNuevaOriginal = process.env.MATEO_ANALYTICS_URL;
const claveOriginal = process.env.MATEO_ANALYTICS_API_KEY;

function filasDe(cantidad) {
  return Array.from({ length: cantidad }, (_, indice) => ({
    rol: indice % 2 === 0 ? 'user' : 'assistant',
    contenido: `turno ${indice + 1}`,
    estado: 'ok',
  }));
}

function conservaVeinticuatro() {
  const historial = historialParaApi(filasDe(25), 'mensaje nuevo');
  assert.equal(historial.length, 24);
  assert.equal(historial[0].content, 'turno 2');
  assert.equal(historial.at(-1).content, 'turno 25');
}

describe('historialParaApi', () => {
  it('conserva los últimos 24 turnos', conservaVeinticuatro);

  it('deja los últimos 24 en ok, sin la marca de ruta ni el mensaje actual', () => {
    const filas = [
      { rol: 'user', contenido: 'pregunta [[RUTA:VENTAS]]', estado: 'ok' },
      { rol: 'assistant', contenido: 'respuesta', estado: 'error' },
      { rol: 'user', contenido: 'el mensaje de ahora', estado: 'ok' },
    ];
    assert.deepEqual(historialParaApi(filas, 'el mensaje de ahora'), [
      { role: 'user', content: 'pregunta' },
    ]);
  });
});

describe('reenviarApi', () => {
  after(() => {
    if (urlOriginal === undefined) delete process.env.MATEO_ANALYTICS_API_URL;
    else process.env.MATEO_ANALYTICS_API_URL = urlOriginal;
    if (urlNuevaOriginal === undefined) delete process.env.MATEO_ANALYTICS_URL;
    else process.env.MATEO_ANALYTICS_URL = urlNuevaOriginal;
    if (claveOriginal === undefined) delete process.env.MATEO_ANALYTICS_API_KEY;
    else process.env.MATEO_ANALYTICS_API_KEY = claveOriginal;
  });

  it('firma el cuerpo y envía User-Agent y la clave', async () => {
    delete process.env.MATEO_ANALYTICS_URL;
    process.env.MATEO_ANALYTICS_API_URL = 'https://mateo-analytics-api.polaria.tech';
    process.env.MATEO_ANALYTICS_API_KEY = 'prueba';
    const payload = { message: 'hola' };
    let cabeceras;
    let destino;
    const resultado = await reenviarApi(payload, async (url, opciones) => {
      destino = url;
      cabeceras = opciones.headers;
      assert.equal(opciones.signal instanceof AbortSignal, true);
      return new Response('{"output":"ok"}', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    const cuerpo = JSON.stringify(payload);
    assert.equal(destino, 'https://mateo-analytics-api.polaria.tech/chat');
    assert.equal(cabeceras['User-Agent'], 'polaria-wms-mateo-analytics-web');
    assert.equal(cabeceras['x-api-key'], 'prueba');
    assert.equal(cabeceras['x-amz-content-sha256'], createHash('sha256').update(cuerpo).digest('hex'));
    assert.equal(resultado.status, 200);
  });

  it('MATEO_ANALYTICS_URL gana sobre la variable vieja y acepta la API local', async () => {
    process.env.MATEO_ANALYTICS_URL = 'https://mateo-analytics-api.polaria.tech';
    process.env.MATEO_ANALYTICS_API_URL = 'http://127.0.0.1:8787';
    let destino;
    await reenviarApi({ message: 'hola' }, async (url) => {
      destino = url;
      return new Response('{"output":"ok"}', { status: 200 });
    });
    assert.equal(destino, 'https://mateo-analytics-api.polaria.tech/chat');

    process.env.MATEO_ANALYTICS_URL = 'http://127.0.0.1:8787';
    await reenviarApi({ message: 'hola' }, async (url) => {
      destino = url;
      return new Response('{"output":"ok"}', { status: 200 });
    });
    assert.equal(destino, 'http://127.0.0.1:8787/chat');
  });

  it('no duplica /chat si la URL ya lo trae', async () => {
    delete process.env.MATEO_ANALYTICS_URL;
    process.env.MATEO_ANALYTICS_API_URL = 'https://mateo-analytics-api.polaria.tech/chat';
    let destino;
    await reenviarApi({ message: 'hola' }, async (url) => {
      destino = url;
      return new Response('{"output":"ok"}', { status: 200 });
    });
    assert.equal(destino, 'https://mateo-analytics-api.polaria.tech/chat');
  });
});

describe('payloadDeApi', () => {
  it('usa la empresa de la sesión e ignora la del navegador', () => {
    const payload = payloadDeApi({
      cuerpo: { message: 'hoy', schema: 'public', usuario: { idUsuario: 'otro' }, modo: 'VENTAS' },
      usuario: { username: 'mateo', idUsuario: 'usr-1', codigoEmpresa: 'Y9IHZ', nombre: 'Mateo' },
      schema: 'emp_demo_1xz77',
      historial: [],
    });
    assert.equal(payload.schema, 'emp_demo_1xz77');
    assert.equal(payload.usuario.idUsuario, 'usr-1');
    assert.equal(payload.usuario.nombre, 'Mateo');
  });
});
