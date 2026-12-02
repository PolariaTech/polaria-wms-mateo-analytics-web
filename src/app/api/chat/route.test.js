import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { POST } from './route.js';

const WEBHOOK_N8N = 'https://polariatech.app.n8n.cloud/webhook/polaria';
const CHAT_ANALYTICS_LOCAL = 'http://127.0.0.1:8787/chat';
const CUERPO = JSON.stringify({
  message: 'cuántos pedidos van este mes',
  idConversacion: 'conv-1',
  conversacionExistente: false,
  modo: 'PEDIDOS',
  soloRuta: false,
  schema: 'emp_jbr_cygnus_y9ihz',
  usuario: {
    username: 'mateo',
    idUsuario: 'usr-1',
    codigoEmpresa: 'Y9IHZ',
    nombre: 'Mateo',
  },
});

const fetchOriginal = globalThis.fetch;
const analyticsUrlOriginal = process.env.MATEO_ANALYTICS_API_URL;
const analyticsUrlNuevaOriginal = process.env.MATEO_ANALYTICS_URL;

function solicitud(host, cuerpo = CUERPO) {
  return {
    headers: {
      get(nombre) {
        if (String(nombre).toLowerCase() === 'host') return host;
        return null;
      },
    },
    text() {
      return Promise.resolve(cuerpo);
    },
  };
}

function mockFetch(status = 200, texto = '{"output":"listo","tokensUsados":1}') {
  const llamada = {};
  globalThis.fetch = async (url, opciones) => {
    const direccion = String(url);
    if (direccion.endsWith('/salud')) {
      return new Response(JSON.stringify({ estado: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    llamada.url = direccion;
    llamada.cuerpo = opciones.body;
    llamada.cabeceras = opciones.headers;
    return new Response(texto, {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return llamada;
}

describe('POST /api/chat', () => {
  before(() => {
    delete process.env.MATEO_ANALYTICS_API_URL;
    delete process.env.MATEO_ANALYTICS_URL;
  });

  after(() => {
    globalThis.fetch = fetchOriginal;
    if (analyticsUrlOriginal === undefined) delete process.env.MATEO_ANALYTICS_API_URL;
    else process.env.MATEO_ANALYTICS_API_URL = analyticsUrlOriginal;
    if (analyticsUrlNuevaOriginal === undefined) delete process.env.MATEO_ANALYTICS_URL;
    else process.env.MATEO_ANALYTICS_URL = analyticsUrlNuevaOriginal;
  });

  it('en un host local reenvía el cuerpo a la API de analytics', async () => {
    const llamada = mockFetch();
    const respuesta = await POST(solicitud('localhost:3000'));

    assert.equal(llamada.url, CHAT_ANALYTICS_LOCAL);
    assert.equal(llamada.cuerpo, CUERPO);
    assert.equal(llamada.cabeceras['User-Agent'], 'polaria-wms-mateo-analytics-web');
    assert.equal(
      llamada.cabeceras['x-amz-content-sha256'],
      createHash('sha256').update(CUERPO).digest('hex'),
    );
    assert.equal(respuesta.status, 200);
    assert.equal(await respuesta.text(), '{"output":"listo","tokensUsados":1}');
  });

  it('en otro host reenvía el mismo cuerpo al webhook de n8n', async () => {
    const llamada = mockFetch();
    const respuesta = await POST(solicitud('chatbot-mateo.vercel.app'));

    assert.equal(llamada.url, WEBHOOK_N8N);
    assert.equal(llamada.cuerpo, CUERPO);
    assert.equal(llamada.cabeceras['User-Agent'], 'polaria-wms-mateo-analytics-web');
    assert.equal(respuesta.status, 200);
  });

  it('MATEO_ANALYTICS_URL gana sobre el host y sobre la variable vieja', async () => {
    process.env.MATEO_ANALYTICS_URL = 'https://mateo-analytics-api.polaria.tech';
    process.env.MATEO_ANALYTICS_API_URL = 'http://127.0.0.1:8787';
    const llamada = mockFetch();
    const respuesta = await POST(solicitud('localhost:3000'));

    assert.equal(llamada.url, 'https://mateo-analytics-api.polaria.tech/chat');
    assert.equal(respuesta.status, 200);
    delete process.env.MATEO_ANALYTICS_URL;
    delete process.env.MATEO_ANALYTICS_API_URL;
  });

  it('MATEO_ANALYTICS_API_URL gana sobre el host y reenvía el cuerpo igual', async () => {
    delete process.env.MATEO_ANALYTICS_URL;
    process.env.MATEO_ANALYTICS_API_URL = 'https://analytics.example/chat';
    const llamada = mockFetch();
    const respuesta = await POST(solicitud('localhost:3000'));

    assert.equal(llamada.url, 'https://analytics.example/chat');
    assert.equal(llamada.cuerpo, CUERPO);
    assert.equal(llamada.cabeceras['User-Agent'], 'polaria-wms-mateo-analytics-web');
    assert.equal(respuesta.status, 200);
    delete process.env.MATEO_ANALYTICS_API_URL;
  });

  it('avisa y no reenvía el chat si la API no contesta', async () => {
    const llamadas = [];
    globalThis.fetch = async (url, opciones) => {
      llamadas.push({ url: String(url), agente: opciones?.headers?.['User-Agent'] });
      throw new Error('connect ECONNREFUSED 127.0.0.1:8787');
    };

    const respuesta = await POST(solicitud('127.0.0.1:3000'));
    assert.deepEqual(llamadas, [{
      url: 'http://127.0.0.1:8787/salud',
      agente: 'polaria-wms-mateo-analytics-web',
    }]);
    assert.equal(respuesta.status, 502);
    assert.deepEqual(await respuesta.json(), {
      output: 'No hay conexión con la API. Comprueba que esté encendida y vuelve a intentar.',
      tokensUsados: null,
    });
  });

  it('avisa si la salud no responde a tiempo', async () => {
    globalThis.fetch = (_url, opciones) => new Promise((_resolve, reject) => {
      opciones.signal.addEventListener('abort', () => reject(opciones.signal.reason));
    });

    const inicio = Date.now();
    const respuesta = await POST(solicitud('localhost:3000'));
    assert.equal(respuesta.status, 502);
    assert.equal((await respuesta.json()).output.includes('No hay conexión'), true);
    assert.equal(Date.now() - inicio < 5000, true);
  });
});
